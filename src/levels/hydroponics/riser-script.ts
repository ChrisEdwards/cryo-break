// The end of the level (docs/level-2/script.md, section 5; docs/level-2/rooms.md, 11 and 12).
//   the main unlocks → the climb, in silence → out into the tank → the door shuts → a rattle → the pipes burst → the water
//   goes down as the robots do → quiet → the plan, on the way up → the crank → the last climb → the report
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { audio } from '../../audio';
import type { Eel } from '../../game/eel';
import type { Game, Lamp } from '../../game/game';
import type { V3 } from '../../game/level';
import { flowWet } from '../../render/materials/wet-steel';
import { wetStreaks } from '../../render/materials/wet-streaks';
import { StillWater, waterLight, waterPlan } from '../../render/still-water';
import { T } from '../../tuning';
import { tube } from '../shared/blockout-round';
import { groundNavigation } from './ground-navigation';
import { PipePort } from './pipe-port';
import type { Part } from '../kit/round';
import { guardLeaf, hatchLeaf, movingMesh, shutterLeaf } from './tank-core';
import { CONFESSION_DONE, HEART, MAIN, MAIN_DECK, MAIN_FOOT } from './heart-layout';
import { HEART_CONFESSED } from './heart-script';
import {
  around, DECKS, dishHeight, facing, HIGH_SHELF, INSPECTION, LADDERS, LAST_CLIMB, LOW_LAMPS, LAST_TOP, MOUTHS, outward, PLAN_TOLD, RECOVERY, RISER, SIDE_HATCH,
  TANK, TANK_CHECKPOINT, TANK_DOOR, TANK_DRIPS, TANK_FIGHT_CLEAR, TANK_FLOOR, TANK_R, TANK_ROUTES, TOP_HATCH, TOP_HATCH_OPEN, WALL_FOOT, WAY_UP, mouthEnds,
} from './riser-layout';

/** Dev only: in the main's side hatch, with the garden behind; just out of the main in the tank; the tank with its fight won. */
export const RISER_VISIT = 'riser', TANK_VISIT = 'tank', TANK_WON = 'tank-won';

const K = T.headerTank;
const PLAN = 'tank-plan', DECIDE = 'tank-decide', CLIMB = 'tank-climb';
const UP = new THREE.Vector3(0, 1, 0);
const vec = (p: V3) => new THREE.Vector3(...p);
/** A lens at full, bright enough to read as the lamp and not as a patch on the wall. */
const LENS = 4.5;
const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** A curved shutter that turns round the main to cover an opening in it. `open` is 0 shut to 1 clear of the way. */
function shutter(g: Game, { angle, floor, height }: typeof TANK_DOOR, part: Part, zoneAt: V3) {
  const root = new THREE.Group(), leaf = movingMesh(part, g.mats);
  leaf.rotation.y = -angle * Math.PI / 180;
  root.add(leaf);
  root.position.set(MAIN.x, 0, MAIN.z);
  g.scene.add(root);
  g.tagZone(root, vec(zoneAt));
  const barrier = { center: vec(around(2.02, angle, floor + height / 2)), half: new THREE.Vector3(0.1, height / 2, 0.98), turn: new THREE.Quaternion().setFromAxisAngle(UP, -angle * Math.PI / 180) };
  let collider: ReturnType<Game['physics']['addStaticBox']> | undefined;
  return {
    set(open: number) { root.rotation.y = -open * K.shutterTurn; },
    block(on: boolean) {
      if (on && !collider) collider = g.physics.addStaticBox(barrier.center, barrier.half, barrier.turn);
      if (!on && collider) { g.physics.world.removeCollider(collider, false); collider = undefined; }
    },
  };
}

/** What is left in the tank: a sheet over the whole dish. As it drains its shore closes in on the main by itself, and
 *  what it leaves behind are puddles and runs. Light off it plays on the walls, harder the more it is stirred. */
function standingWater(g: Game) {
  const n = 96, rings = Array.from({ length: n }, (_, i): [number, number] => { const [x, , z] = around(TANK_R - 0.05, -i * 360 / n, 0); return [x, z]; });
  const drips = TANK_DRIPS.map(([deg, r], i) => { const [x, , z] = around(r, deg, 0); return { x, z, period: 1.3 + (deg % 7) * 0.23, phase: i * 0.37, strength: 1.1 }; });
  const water = new StillWater({
    name: 'Tank water', plan: waterPlan(rings, [MAIN.x, MAIN.z], 26, 1.95 / (TANK_R - 0.05)), level: TANK_FLOOR + K.water.arrive, drips,
    bed: (x, z) => dishHeight(Math.hypot(x - MAIN.x, z - MAIN.z)), chop: 0.3, caustics: 0.8, causticColor: 0xcfeae2, puddles: 0.62,
    absorb: { x: 1.9, y: 0.7, z: 0.8 }, body: 0x0d1b1b, murk: 0.6, drain: { x: MAIN.x, z: MAIN.z },
  });
  g.scene.add(water.mesh);
  g.tagZone(water.mesh, vec(TANK_CHECKPOINT));
  const wall = waterLight(tube(MAIN, TANK_R - 0.03, WALL_FOOT, TANK_FLOOR + 5, 72, 'in', MOUTHS.map((angle) => ({ angle, facets: 2, y0: WALL_FOOT, y1: WALL_FOOT + 2.3 }))),
    { y: TANK_FLOOR + 0.3, reach: 4.6, color: 0xbfe6dc, strength: 0.1, scale: 2.6, soft: true, round: { x: MAIN.x, z: MAIN.z, r: TANK_R } });
  g.scene.add(wall.mesh);
  g.tagZone(wall.mesh, vec(TANK_CHECKPOINT));
  // Every lamp in the room, drawn out long across the wet floor.
  const bed = waterPlan(rings, [MAIN.x, MAIN.z], 14, 2.2 / (TANK_R - 0.05)), at = bed.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setY(i, dishHeight(Math.hypot(at.getX(i) - MAIN.x, at.getZ(i) - MAIN.z)));
  const spot = (r: number, deg: number, y: number) => { const [x, h, z] = around(r, deg, y); return { x, y: h, z }; };
  const streaks = wetStreaks(bed, {
    floor: TANK_FLOOR + 0.2, block: { x: MAIN.x, z: MAIN.z, r: MAIN.r + 0.1 }, rills: 1,
    lamps: [
      ...INSPECTION.map(([deg, y]) => ({ pos: spot(TANK_R - 0.15, deg, y), color: 0xcfeae2, strength: 1.5, width: 0.8 })),
      { pos: spot(2.4, TOP_HATCH.angle, HIGH_SHELF + 2.8), color: 0xff9d3a, strength: 1.5, width: 0.9 },
      ...LOW_LAMPS.map(({ deg, color }) => ({ pos: spot(TANK_R - 0.1, deg, WALL_FOOT + 0.6), color, strength: color === 0xffa648 ? 1.9 : 1.1, width: 0.42 })),
    ],
  });
  g.scene.add(streaks.mesh);
  g.tagZone(streaks.mesh, vec(TANK_CHECKPOINT));
  let depth: number = K.water.arrive;
  return {
    get depth() { return depth; },
    /** Inspection lamp `i` burns at this share of full. */
    lamp: streaks.set,
    update(dt: number, want: number, churn: number) {
      depth += (want - depth) * (1 - Math.exp(-dt / (want > depth ? K.water.rise : K.water.fall)));
      water.level = TANK_FLOOR + depth;
      water.stir(0.18 + churn * 0.75, 0.25 + churn * 0.9);
      water.update(dt, g.player.pos);
      wall.strength = Math.min(1, Math.max(0.12, depth * 5)) * (0.09 + 0.13 * churn);
      wall.update(dt * (0.6 + churn));
      streaks.update(dt, churn, water.level);
    },
  };
}

export function endingBeats(g: Game) {
  let phase: 'below' | 'out' | 'shut' | 'fight' | 'won' = 'below';
  let here: string | undefined, outSince = 0;
  let guardAt = Infinity, guardDown = 0, doorOpen = 1, doorShutting = false;
  let clearedAt = Infinity, told = 0, deciding = Infinity, fade = -1, churn = 0.15, waded = 0, nextCheck = 0, drained = false;
  const gushes: { mouth: THREE.Vector3; into: THREE.Vector3; until: number }[] = [];
  const lastFeet = new THREE.Vector3();

  // ---- What moves.
  const first = LADDERS[0], guard = movingMesh(guardLeaf(), g.mats, false);
  const guardHome = vec([MAIN.x + 0.3, first.from + 1.65, MAIN.z - 3.2]);
  guard.position.copy(guardHome);
  g.scene.add(guard);
  g.tagZone(guard, guardHome);
  let guardBody: ReturnType<Game['physics']['addStaticBox']> | undefined = g.physics.addStaticBox(guardHome, new THREE.Vector3(0.06, 1.65, 1.15));

  const door = shutter(g, TANK_DOOR, shutterLeaf(), TANK_CHECKPOINT), hatch = shutter(g, TOP_HATCH, hatchLeaf(), TANK_CHECKPOINT);
  door.set(1);
  hatch.set(0);
  hatch.block(true);
  const water = standingWater(g);
  const ports = MOUTHS.map((degrees) => new PipePort(g, mouthEnds(degrees), TANK_CHECKPOINT));

  // Inspection lamps round the wall, in the order the way up passes them. A few burn low; the rest wake after the fight.
  const lamps = INSPECTION.map(([degrees, y], i) => {
    const glass = new THREE.MeshStandardMaterial({ color: 0x0c1212, emissive: 0xd3ece4, emissiveIntensity: 0 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.15, 0.9, 2, 0.02).rotateY(-degrees * Math.PI / 180), glass);
    body.position.set(...around(TANK_R - 0.1, degrees, y));
    g.scene.add(body);
    g.tagZone(body, vec(TANK_CHECKPOINT));
    const lamp = g.addLamp({ pos: around(TANK_R - 1.7, degrees, y + 0.15), color: 0xcfeae2, intensity: 82, dist: 16 });
    lamp.gain = i % 2 ? K.lampsLow : K.lampsLow * 0.6;
    glass.emissiveIntensity = lamp.gain * LENS;
    water.lamp(i, lamp.gain);
    return { lamp, glass, low: lamp.gain };
  });
  const sparkLamp: Lamp = g.addLamp({ pos: around(3, 90, HIGH_SHELF + 2), color: 0xa4ffd9, intensity: 15, dist: 9 });
  sparkLamp.on = false;

  // ---- The robots. Something runs along behind the wall before each one, and says where it is headed.
  const navigate = groundNavigation(g.physics, TANK_ROUTES);
  const units: { robot: Eel; anchor: THREE.Vector3; idle: number }[] = [];
  const total = K.surges.reduce((sum, pipes) => sum + pipes.length, 0);
  let surge = -1, coming = 0, surgedAt = 0, moving = false, swell = 0;
  const left = () => units.filter(({ robot }) => !robot.dead);

  function emerge(pipe: number) {
    coming--;
    const port = ports[pipe], degrees = MOUTHS[pipe];
    const robot = g.spawnEnemy('eel', vec(port.mouth.lip), false, undefined, false) as Eel;
    let next = 0, way: THREE.Vector3 | null = null;
    robot.chasePoint = (from) => {
      if (g.time.now >= next) {
        way = navigate(from, g.player.pos, true);
        next = g.time.now + K.navRefresh;
      }
      return way;
    };
    port.lurk(robot, [vec(around(9.3, degrees, dishHeight(9.3)))]);
    robot.emerge();
    units.push({ robot, anchor: robot.pos.clone(), idle: 0 });
  }

  /** Something runs along behind the lining, shaking water off it as it goes. */
  function rattle(from: number, to: number, knocks: number, high: number, then: () => void) {
    for (let i = 0; i < knocks; i++) g.after(i * K.knockGap, () => {
      const t = i / (knocks - 1), at = vec(around(TANK_R - 0.25, from + (to - from) * t, TANK_FLOOR + high + (1.6 - high) * t));
      audio.play('impact_metal', { pos: at, volume: 0.45 + 0.5 * t, pitch: 0.84 - 0.22 * t });
      const inward = vec([MAIN.x, at.y, MAIN.z]).sub(at).setLength(1.4);
      for (let k = 0; k < 14; k++) g.fx.smoke.spawn(at.clone().add(new THREE.Vector3(rnd(-0.6, 0.6), rnd(-0.4, 0.4), rnd(-0.6, 0.6))),
        inward.clone().multiplyScalar(rnd(0.3, 1.3)), new THREE.Color(0.68, 0.84, 0.84), rnd(0.1, 0.26), rnd(0.5, 0.95), 7, 0.3, 0.25, 0.6);
      g.fx.addTrauma(0.03 + 0.05 * t);
    });
    g.after(knocks * K.knockGap + 0.12, then);
  }

  function nextSurge() {
    const was = surge < 0 ? undefined : MOUTHS[K.surges[surge][0]];
    surge++;
    moving = true;
    const pipes = K.surges[surge];
    pipes.forEach((pipe, i) => {
      // The first starts over the top hatch. Later ones set out from the pipe the last ones used, or split and run both ways.
      ports[pipe].arm();
      const to = MOUTHS[pipe], from = was === undefined ? 350 : pipes.length > 1 ? 285 : was;
      rattle(from, pipes.length > 1 && to < 90 ? to + 360 : to, was === undefined ? K.knocks : K.warnKnocks, was === undefined ? 6.8 : 2.6, () => { burst(pipe); if (i === 0) moving = false; });
    });
    coming += pipes.length;
  }

  function shutDoor() {
    phase = 'shut';
    doorShutting = true;
    door.block(true);
    audio.play('port_close', { pos: vec(around(2.2, TANK_DOOR.angle, TANK_FLOOR + 1.2)), volume: 0.8, pitch: 0.9 });
    g.after(K.hush, () => audio.play('hull_groan', { pos: vec(around(11, 350, TANK_FLOOR + 7.5)), volume: 0.95, pitch: 0.9 }));
    g.after(K.hush + K.groan, nextSurge);
  }

  function burst(pipe: number) {
    const port = ports[pipe], first = !port.open;
    if (phase === 'shut') {
      phase = 'fight';
      g.flags.add('told_stragglers'); // nobody speaks in here, and one Eel at a time is the plan, not a leftover
      audio.setMusicCue('cold');
      audio.startMusic();
    }
    port.burst();
    audio.play('coolant_jet', { pos: port.centre, volume: 0.8, pitch: 0.7 });
    gushes.push({ mouth: port.centre, into: port.out, until: g.time.now + K.gush * (first ? 1 : 0.6) });
    swell = 1;
    surgedAt = g.time.now;
    emerge(pipe);
  }

  function win() {
    phase = 'won';
    clearedAt = g.time.now;
    g.emit(TANK_FIGHT_CLEAR);
    g.after(K.settle, () => audio.setMusicCue('aftermath'));
    lamps.forEach(({ lamp, glass }, i) => g.after(K.settle + 0.5 + i * K.lampGap, () => {
      lamp.gain = 1;
      glass.emissiveIntensity = LENS;
      water.lamp(i, 1);
      audio.play('lift_clack', { pos: lamp.pos, volume: 0.4, pitch: 1.2 + i * 0.05 });
    }));
    // Queued together, so the pauses count from one line to the next.
    g.after(K.planAfter, () => {
      const count = { priority: 'story' as const, group: PLAN, onStart: () => { told++; } };
      g.say('spark', "The transmitter has no power. Only the reactor can charge it. And that's at the top of the station.", count);
      g.say('player', "The reactor. Aren't we trying to avoid heat?", { ...count, pause: 0.3 });
      g.say('spark', "I know. But it's as far from the sleepers as you can get.", { ...count, pause: 0.25 });
      g.say('player', 'And if we do nothing?', { ...count, pause: 0.8 });
      g.say('spark', 'Then they never wake up.', { ...count, pause: 0.45 });
    });
  }

  /** How far the crank will turn. It creeps as the plan is told, so a player who ran is working and never stuck, and the
   *  Engineer's answer frees the rest. */
  function crankLimit() {
    if (phase !== 'won') return 0.06;
    const { current } = g.dialogue, spoken = current ? Math.min(1, current.t / (g.dialogue.readTime(current.text) * 0.8)) : 0;
    if (deciding < Infinity) return g.dialogue.pending(DECIDE) === 0 || g.time.now - deciding > K.decideLimit ? 1 : 0.76 + (current?.opts.group === DECIDE ? 0.16 * spoken : 0);
    if (g.flags.has(PLAN_TOLD)) return 0.76;
    const lines = Math.max(0, told - 1) + (told && current?.opts.group === PLAN ? spoken : told ? 1 : 0);
    return 0.12 + 0.12 * lines;
  }

  function plan() {
    if (phase !== 'won') return;
    if (!g.flags.has(PLAN_TOLD) && told > 0 && g.dialogue.pending(PLAN) === 0) g.emit(PLAN_TOLD);
    if (g.flags.has(PLAN_TOLD) && deciding === Infinity && g.handGear.engaged && g.handGear.turned(TOP_HATCH_OPEN) > 0.1) {
      deciding = g.time.now;
      g.say('player', '…Get us there. We decide when we see it.', { priority: 'story', group: DECIDE, pause: K.decidePause });
    }
  }

  /** Nothing moves a robot that is stuck out of reach but this. */
  function recover() {
    if (g.time.now < nextCheck || g.player.dead) return;
    nextCheck = g.time.now + 0.5;
    for (const unit of left()) {
      const { robot } = unit;
      if (robot.hold || robot.frozen > 0 || robot.mode !== 'hunt' || robot.pos.distanceTo(unit.anchor) > 1.8 || robot.canSee()) {
        unit.anchor.copy(robot.pos);
        unit.idle = 0;
      } else if ((unit.idle += 0.5) >= K.idleLimit) {
        robot.warp(furthest(robot.pos));
        unit.idle = 0;
        unit.anchor.copy(robot.pos);
      }
    }
  }
  const furthest = (near: THREE.Vector3) => RECOVERY.map(vec).filter((p) => p.distanceTo(g.player.pos) > K.recoveryGap)
    .sort((a, b) => a.distanceToSquared(near) - b.distanceToSquared(near))[0] ?? vec(RECOVERY[0]);

  function spray(dt: number) {
    for (const { mouth, into, until } of gushes) if (g.time.now < until) {
      const force = Math.min(1, (until - g.time.now) / K.gush * 1.6);
      for (let i = 0; i < Math.ceil(dt * 240 * force); i++) g.fx.smoke.spawn(
        mouth.clone().add(new THREE.Vector3(rnd(-0.5, 0.5), rnd(-0.85, 0.2), rnd(-0.5, 0.5))),
        into.clone().multiplyScalar(rnd(4, 9) * force).add(new THREE.Vector3(rnd(-1, 1), rnd(0, 1.6), rnd(-1, 1))),
        new THREE.Color(0.6, 0.78, 0.8), rnd(0.12, 0.34), rnd(0.5, 0.95), 11, 0.4, 0.7, 0.42);
    }
    // Wading.
    const p = g.player.pos, deep = TANK_FLOOR + water.depth - p.y;
    if (here === TANK && deep > 0.05 && g.player.grounded) {
      waded += Math.hypot(p.x - lastFeet.x, p.z - lastFeet.z);
      if (waded > 2.1) {
        waded = 0;
        audio.play('drip', { pos: p, volume: 0.35 + deep, pitch: rnd(0.5, 0.68) });
        for (let i = 0; i < 10; i++) g.fx.smoke.spawn(p.clone().add(new THREE.Vector3(rnd(-0.3, 0.3), deep, rnd(-0.3, 0.3))), new THREE.Vector3(rnd(-1.6, 1.6), rnd(1, 2.6), rnd(-1.6, 1.6)),
          new THREE.Color(0.66, 0.82, 0.83), rnd(0.05, 0.12), rnd(0.3, 0.5), 9, 0.5, 0.1, 0.55);
      }
    }
    lastFeet.copy(p);
  }

  // ---- SPARK goes ahead once the way is clear, and his lamp with him.
  const line = WAY_UP.map(([x, y, z]) => new THREE.Vector3(x, y + 1.95, z)), marks = [0];
  for (let i = 1; i < line.length; i++) marks.push(marks[i - 1] + line[i].distanceTo(line[i - 1]));
  const end = marks[marks.length - 1];
  let ahead = 0, leading = false;
  const spot = new THREE.Vector3(), look = new THREE.Vector3(), faced = new THREE.Vector3();
  function alongWay(s: number, into: THREE.Vector3) {
    const i = Math.max(1, marks.findIndex((m) => m >= s));
    return into.copy(line[i - 1]).lerp(line[i], (s - marks[i - 1]) / (marks[i] - marks[i - 1] || 1));
  }
  function progress() {
    const eye = g.player.eye();
    let best = Infinity, at = 0;
    line.forEach((p, i) => { const d = p.distanceTo(eye); if (d < best) [best, at] = [d, marks[i]]; });
    return at;
  }
  function placeSpark(dt: number) {
    const { player, spark } = g, t = g.time.now;
    const lead = here === TANK && phase === 'won' && g.time.now - clearedAt > K.leadAfter;
    const inPipe = here === LAST_CLIMB || (here === RISER && player.climb.active);
    sparkLamp.on = here === TANK || here === RISER || here === LAST_CLIMB;
    sparkLamp.pos.copy(spark.position).y += 0.2;
    if (!lead && !inPipe) { leading = false; return false; }
    if (!leading) { leading = true; faced.copy(player.eye()); }
    if (inPipe) {
      const [roof, up] = here === RISER ? [TANK_FLOOR + 1.4, 2.6] : [LAST_TOP - 1.3, 4.4];
      spot.set(...around(0.5, here === RISER ? 20 : TOP_HATCH.angle + 20, Math.min(roof, player.pos.y + T.player.eye + up)));
      look.copy(player.eye());
    } else {
      const want = Math.min(end, Math.max(ahead, progress() + K.leadBy));
      const move = Math.min(want - ahead, K.leadSpeed * dt);
      ahead += move;
      alongWay(ahead, spot);
      if (move > 0.01) alongWay(Math.min(end, ahead + 3), look);
      else look.copy(player.eye());
      if (g.flags.has(TOP_HATCH_OPEN)) { spot.set(...around(0.5, TOP_HATCH.angle, HIGH_SHELF + 2.1)); look.copy(player.eye()); }
    }
    spot.y += Math.sin(t * 2.4) * 0.05;
    spark.position.lerp(spot, 1 - Math.exp(-dt * 6));
    faced.lerp(look, 1 - Math.exp(-dt * 6));
    spark.lookAt(faced);
    // The model's eye is on its -Z side.
    spark.rotateY(Math.PI);
    return true;
  }

  function standAt(point: V3, yaw: number) {
    g.checkpoint.pos.set(...point);
    g.checkpoint.yaw = yaw;
  }

  return {
    update(dt: number) {
      flowWet(dt); // the main is wet inside and out, so water runs wherever it is climbed
      for (const port of ports) port.update(dt);
      const p = g.player.pos, zone = g.zone?.id, r = Math.hypot(p.x - MAIN.x, p.z - MAIN.z);
      if (zone !== here) {
        // Stepping back out on to the top deck is no reason to start the garden again.
        if (zone === HEART && here === RISER) standAt(MAIN_FOOT, facing(90));
        if (zone === TANK && phase === 'below') { phase = 'out'; outSince = g.time.now; }
        here = zone;
      }
      if (g.time.now >= guardAt && guardDown < 1) {
        guardDown = Math.min(1, guardDown + dt / K.guardTime);
        guard.position.y = guardHome.y - smooth(guardDown) * 3.45;
        if (guardDown === 1) {
          guard.visible = false;
          if (guardBody) { g.physics.world.removeCollider(guardBody, false); guardBody = undefined; }
        }
      }
      if (phase === 'out' && !g.player.dead && r > K.doorGap && (r > K.doorClear || g.time.now - outSince > K.linger)) shutDoor();
      if (doorShutting) {
        doorOpen = Math.max(0, doorOpen - dt / K.doorTime);
        door.set(smooth(doorOpen));
        if (doorOpen === 0) {
          doorShutting = false;
          audio.play('bulkhead_slam', { pos: vec(around(2.1, TANK_DOOR.angle, TANK_FLOOR + 1.1)), volume: 0.7, pitch: 1.15 });
          g.fx.addTrauma(0.12);
        }
      }
      if (phase === 'fight') {
        const out = left().length + coming;
        if (surge < K.surges.length - 1) {
          if (!moving && !g.player.dead && coming === 0 && (out <= K.nextAt || g.time.now - surgedAt > K.nextAfter)) nextSurge();
        } else if (out === 0 && !g.player.dead) win();
        if (phase === 'fight') recover();
      }
      if (here === TANK || here === RISER) {
        const { arrive, flood } = K.water;
        // Each burst lifts it, and it goes down with the robots.
        const gone = units.length - left().length;
        swell = Math.max(0, swell - dt / K.gush);
        const want = phase === 'won' ? -0.04 : phase === 'fight' ? flood * Math.min(1, 1 - 0.8 * gone / total + 0.35 * swell) : arrive;
        churn += ((phase === 'fight' ? 1 : phase === 'won' ? 0.7 : 0.2) - churn) * (1 - Math.exp(-dt * 2));
        water.update(dt, want, churn);
        if (!drained && phase === 'won' && water.depth < 0.02) {
          drained = true;
          for (const [i, pitch] of [0.45, 0.38, 0.5, 0.33].entries()) g.after(i * 0.16, () => audio.play('drip', { pos: vec(around(2.6, 200, TANK_FLOOR)), volume: 1, pitch }));
        }
        spray(dt);
      }
      plan();
      g.handGear.limit(TOP_HATCH_OPEN, crankLimit());
      // The hatch turns with the crank, so every bit of slack the plan gives it lets more light out.
      hatch.set(smooth(g.handGear.turned(TOP_HATCH_OPEN) ** 1.5));

      if (fade < 0 && here === LAST_CLIMB && p.y > K.fadeAbove + TANK_FLOOR && g.flags.has(TOP_HATCH_OPEN) && g.dialogue.pending(CLIMB) === 0) {
        fade = 0;
        g.stats.end = g.time.now;
        audio.stopMusic();
      }
      if (fade >= 0 && !g.finished) {
        fade += dt;
        g.hud.fade(Math.min(1, fade / K.fade));
        if (fade > K.fade + K.black) g.finishLevel();
      }
    },
    placeSpark,
    onEmit(id: string): false | void {
      if (id === CONFESSION_DONE) {
        guardAt = g.time.now + K.guardAfter;
        g.after(K.guardAfter, () => audio.play('gear_latch', { pos: guardHome, volume: 0.8, pitch: 0.8 }));
      }
      if (id === TOP_HATCH_OPEN) {
        if (crankLimit() < 1) return false;
        hatch.block(false);
        audio.play('port_open', { pos: vec(around(2.2, TOP_HATCH.angle, HIGH_SHELF + 1.2)), volume: 0.7, pitch: 1.1 });
        g.say('spark', 'Up the pipe, then. Climb.', { priority: 'story', group: CLIMB, pause: 0.45 });
      }
      if (id !== RISER_VISIT && id !== TANK_VISIT && id !== TANK_WON) return;
      g.emit(HEART_CONFESSED);
      if (id === RISER_VISIT) g.player.teleport(vec(around(3.3, 12, DECKS[2])), facing(SIDE_HATCH.angle + 180));
      else g.player.teleport(vec(around(2.7, TANK_DOOR.angle, TANK_FLOOR)), facing(TANK_DOOR.angle));
      if (id === TANK_WON) {
        phase = 'shut';
        doorOpen = 0;
        door.set(0);
        door.block(true);
        for (const port of ports) port.clear();
        g.after(0.2, win);
      }
      return false;
    },
    roster() { return phase === 'fight' ? left().map(({ robot }) => robot) : null; },
    onRespawn() {
      for (const unit of left()) {
        const { robot } = unit;
        if (robot.hold || robot.pos.distanceTo(g.player.pos) > K.recoveryGap) continue;
        robot.warp(furthest(robot.pos));
        robot.cooldown = Math.max(robot.cooldown, 1.8);
      }
    },
    objective() {
      if (here === HEART) return g.player.pos.y > MAIN_DECK + 4 ? 'Follow the decks round the main to the open hatch.' : 'Climb the main.';
      if (here === RISER) return 'Climb the inside of the main.';
      if (here === LAST_CLIMB) return 'Climb to the Foundry.';
      if (phase === 'below' || phase === 'out' || phase === 'shut') return 'Find the way back into the main, under the amber lamp.';
      if (phase === 'fight') return 'Destroy the Eels in the water tank.';
      if (g.flags.has(TOP_HATCH_OPEN)) return 'Climb the main to the Foundry.';
      return g.player.pos.y > HIGH_SHELF - 0.5 ? 'Hold E at the crank to open the top hatch.' : 'Follow the shelves round the wall, up to the amber lamp.';
    },
  };
}
