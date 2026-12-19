// The end of the level (docs/level-2/script.md, section 5; docs/level-2/rooms.md, 11 and 12).
//   the main unlocks → the climb, in silence → out into the tank → the door shuts → a rattle → the pipes burst → the water
//   goes down as the robots do → quiet → the plan, on the way up → the crank → the last climb → the report
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Crawler } from '../../game/crawler';
import type { Game, Lamp } from '../../game/game';
import type { V3 } from '../../game/level';
import { T } from '../../tuning';
import { blockoutMaterial, checkerUV, type BlockoutSurface } from '../shared/blockout';
import { sweep } from '../shared/blockout-round';
import { groundNavigation } from './ground-navigation';
import { CONFESSION_DONE, HEART, MAIN, MAIN_DECK, MAIN_FOOT } from './heart-layout';
import { HEART_CONFESSED } from './heart-script';
import {
  around, DECKS, dishHeight, FACET, facing, HIGH_SHELF, LADDERS, LAST_CLIMB, LAST_TOP, MOUTHS, outward, PLAN_TOLD, RECOVERY, RISER, SIDE_HATCH,
  TANK, TANK_CHECKPOINT, TANK_DOOR, TANK_FIGHT_CLEAR, TANK_FLOOR, TANK_R, TANK_ROUTES, TOP_HATCH, TOP_HATCH_OPEN, WALL_FOOT, WAY_UP, LOW_SHELF,
} from './riser-layout';

/** Dev only: in the main's side hatch, with the garden behind; just out of the main in the tank; the tank with its fight won. */
export const RISER_VISIT = 'riser', TANK_VISIT = 'tank', TANK_WON = 'tank-won';

const K = T.headerTank;
const PLAN = 'tank-plan', DECIDE = 'tank-decide', CLIMB = 'tank-climb';
const UP = new THREE.Vector3(0, 1, 0);
const vec = (p: V3) => new THREE.Vector3(...p);
const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** A curved shutter that turns round the main to cover an opening in it. `open` is 0 shut to 1 clear of the way. */
function shutter(g: Game, { angle, floor, height }: typeof TANK_DOOR, surface: BlockoutSurface, zoneAt: V3) {
  const half = FACET * 2 + 2.6, root = new THREE.Group();
  const leaf = checkerUV(sweep({ x: 0, z: 0 }, { inner: 2.03, outer: 2.1, from: angle - half, to: angle + half, y0: floor + height + 0.06, y1: floor + height + 0.06, foot: floor + 0.015 }));
  leaf.computeVertexNormals();
  root.add(new THREE.Mesh(leaf, g.mats[blockoutMaterial(surface)]));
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

/** What is left in the tank: a sheet lying in the dish, so as it drains its shore closes in on the main by itself. */
function standingWater(g: Game) {
  const n = 96, inner = 1.95, outer = 10.2, at: number[] = [], uv: number[] = [], index: number[] = [];
  for (let ring = 0; ring <= 6; ring++) for (let i = 0; i <= n; i++) {
    const r = inner + (outer - inner) * ring / 6, [x, , z] = around(r, i * 360 / n, 0);
    at.push(x - MAIN.x, 0, z - MAIN.z);
    // Streaks wind in toward the drain.
    uv.push(i / n * 7 + ring * 0.42, r / 5);
    if (ring < 6 && i < n) { const a = ring * (n + 1) + i, b = a + n + 1; index.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const size = 64, bytes = new Uint8Array(size * size * 4);
  for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
    const t = u / size * Math.PI * 2, w = v / size * Math.PI * 2;
    const foam = Math.max(0, Math.sin(t * 2 + Math.sin(w) * 1.3) * Math.sin(w * 3 + Math.sin(t) * 1.7)) ** 3;
    bytes.set([70 + foam * 150, 118 + foam * 125, 120 + foam * 120, 150 + foam * 95], (v * size + u) * 4);
  }
  const map = new THREE.DataTexture(bytes, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const sheet = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.16, metalness: 0.15 }));
  sheet.renderOrder = 2;
  g.scene.add(sheet);
  g.tagZone(sheet, vec(TANK_CHECKPOINT));
  let depth: number = K.water.arrive, spin = 0;
  return {
    get depth() { return depth; },
    update(dt: number, want: number, churn: number) {
      depth += (want - depth) * (1 - Math.exp(-dt / (want > depth ? K.water.rise : K.water.fall)));
      spin += dt * (0.05 + churn * 0.22);
      map.offset.set(spin, -spin * 0.4);
      sheet.position.set(MAIN.x, TANK_FLOOR + depth, MAIN.z);
      sheet.visible = depth > 0.012;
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
  const first = LADDERS[0], guard = new THREE.Mesh(checkerUV(new THREE.BoxGeometry(0.12, 3.3, 2.3)), g.mats[blockoutMaterial('seal')]);
  const guardHome = vec([MAIN.x + 0.3, first.from + 1.65, MAIN.z - 3.2]);
  guard.position.copy(guardHome);
  g.scene.add(guard);
  g.tagZone(guard, guardHome);
  let guardBody: ReturnType<Game['physics']['addStaticBox']> | undefined = g.physics.addStaticBox(guardHome, new THREE.Vector3(0.06, 1.65, 1.15));

  const door = shutter(g, TANK_DOOR, 'seal', TANK_CHECKPOINT), hatch = shutter(g, TOP_HATCH, 'interactive', TANK_CHECKPOINT);
  door.set(1);
  hatch.set(0);
  hatch.block(true);
  const water = standingWater(g);
  const caps = MOUTHS.map((degrees) => {
    const at = vec(around(12.5, degrees, WALL_FOOT + 0.98)), turn = new THREE.Quaternion().setFromAxisAngle(UP, outward(degrees) + Math.PI);
    const cap = new THREE.Mesh(checkerUV(new THREE.CylinderGeometry(0.98, 0.98, 0.14, 14).rotateX(Math.PI / 2)), g.mats[blockoutMaterial('seal')]);
    cap.position.copy(at);
    cap.quaternion.copy(turn);
    g.scene.add(cap);
    g.tagZone(cap, vec(TANK_CHECKPOINT));
    const body: ReturnType<Game['physics']['addStaticBox']> | undefined = g.physics.addStaticBox(at, new THREE.Vector3(0.98, 0.98, 0.08), turn);
    return { cap, at, into: vec(around(-1, degrees, 0)).sub(vec([MAIN.x, 0, MAIN.z])), body: body as typeof body | undefined };
  });

  // Inspection lamps round the wall, in the order the way up passes them. A few burn low; the rest wake after the fight.
  const lamps = ([[158, WALL_FOOT + 3.4], [112, LOW_SHELF + 2.3], [62, LOW_SHELF + 2.3], [12, LOW_SHELF + 2.4], [-42, HIGH_SHELF + 1.2], [-92, HIGH_SHELF + 1.75]] as const).map(([degrees, y], i) => {
    const glass = new THREE.MeshStandardMaterial({ color: 0x0c1212, emissive: 0xd3ece4, emissiveIntensity: 0 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.95).rotateY(-degrees * Math.PI / 180), glass);
    body.position.set(...around(TANK_R - 0.1, degrees, y));
    g.scene.add(body);
    g.tagZone(body, vec(TANK_CHECKPOINT));
    const lamp = g.addLamp({ pos: around(TANK_R - 0.9, degrees, y), color: 0xcfeae2, intensity: 88, dist: 15 });
    lamp.gain = i % 2 ? K.lampsLow : K.lampsLow * 0.6;
    return { lamp, glass, low: lamp.gain };
  });
  const sparkLamp: Lamp = g.addLamp({ pos: around(3, 90, HIGH_SHELF + 2), color: 0xa4ffd9, intensity: 15, dist: 9 });
  sparkLamp.on = false;

  // ---- The robots. They go back into the pipes between surges, the way Eels would, and the wall says where they are headed.
  const navigate = groundNavigation(g.physics, TANK_ROUTES);
  const units: { robot: Crawler; anchor: THREE.Vector3; idle: number }[] = [];
  const total = K.surges.reduce((sum, { pipes, each }) => sum + pipes.length * each, 0);
  let surge = -1, coming = 0, surgedAt = 0, moving = false, swell = 0;
  const left = () => units.filter(({ robot }) => !robot.dead);

  function emerge(pipe: number, place: number, each: number) {
    coming--;
    const robot = g.spawnEnemy('crawler', vec(around(15.6, MOUTHS[pipe], WALL_FOOT)), true, undefined, false) as Crawler;
    robot.teachCryo = false;
    robot.yaw = facing(MOUTHS[pipe] + 180);
    let next = 0, way: THREE.Vector3 | null = null;
    robot.chasePoint = (from) => {
      if (g.time.now >= next) {
        way = navigate(from, g.player.pos, true);
        next = g.time.now + K.navRefresh;
      }
      return way;
    };
    const side = (place - (each - 1) / 2) * 11;
    robot.egress = { path: [vec(around(12, MOUTHS[pipe], WALL_FOOT)), vec(around(9.3, MOUTHS[pipe] + side, dishHeight(9.3)))], speed: K.pipeSpeed, i: 0, stall: 0 };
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
    const was = surge < 0 ? undefined : MOUTHS[K.surges[surge].pipes[0]];
    surge++;
    moving = true;
    const { pipes } = K.surges[surge];
    pipes.forEach((pipe, i) => {
      // The first starts over the top hatch. Later ones set out from the pipe the last ones used, or split and run both ways.
      const to = MOUTHS[pipe], from = was === undefined ? 350 : pipes.length > 1 ? 285 : was;
      rattle(from, pipes.length > 1 && to < 90 ? to + 360 : to, was === undefined ? K.knocks : K.warnKnocks, was === undefined ? 6.8 : 2.6, () => { burst(pipe); if (i === 0) moving = false; });
    });
    coming += pipes.length * K.surges[surge].each;
  }

  function shutDoor() {
    phase = 'shut';
    doorShutting = true;
    door.block(true);
    audio.play('port_close', { pos: vec(around(2.2, TANK_DOOR.angle, TANK_FLOOR + 1.2)), volume: 0.8, pitch: 0.9 });
    g.after(K.hush, () => audio.play('hull_groan', { pos: vec(around(11, 350, TANK_FLOOR + 7.5)), volume: 0.95, pitch: 0.9 }));
    g.after(K.hush + K.groan, nextSurge);
  }

  function openPipe(pipe: number) {
    const held = caps[pipe];
    if (held.body) g.physics.world.removeCollider(held.body, false);
    held.body = undefined;
    held.cap.removeFromParent();
  }

  function burst(pipe: number) {
    const { cap, at, into, body } = caps[pipe], { each } = K.surges[surge];
    if (phase === 'shut') {
      phase = 'fight';
      audio.setMusicCue('cold');
      audio.startMusic();
    }
    if (body) {
      openPipe(pipe);
      const flying = new THREE.Mesh(cap.geometry, cap.material);
      flying.position.copy(at).addScaledVector(into, 0.5);
      flying.quaternion.copy(cap.quaternion);
      g.fx.addDebris(flying, new THREE.Vector3(1.5, 1.5, 0.14), into.clone().multiplyScalar(9).setY(3.4), 14, new THREE.Vector3(rnd(-4, 4), rnd(-2, 2), rnd(-4, 4)));
      g.fx.sparkBurst(at, into, 26, 0xffd2a0, 7);
    }
    audio.play(body ? 'door_burst' : 'impact_metal', { pos: at, volume: 0.95, pitch: 0.86 + pipe * 0.12 });
    audio.play('coolant_jet', { pos: at, volume: 0.8, pitch: 0.7 });
    g.fx.addTrauma(body ? 0.32 : 0.16);
    gushes.push({ mouth: at, into, until: g.time.now + K.gush });
    swell = 1;
    surgedAt = g.time.now;
    for (let place = 0; place < each; place++) g.after(place * K.unitGap, () => emerge(pipe, place, each));
  }

  function win() {
    phase = 'won';
    clearedAt = g.time.now;
    g.emit(TANK_FIGHT_CLEAR);
    g.after(K.settle, () => audio.setMusicCue('aftermath'));
    lamps.forEach(({ lamp, glass }, i) => g.after(K.settle + 0.5 + i * K.lampGap, () => {
      lamp.gain = 1;
      glass.emissiveIntensity = 2.4;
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
      if (robot.hold || robot.frozen > 0 || robot.mode !== 'skitter' || robot.pos.distanceTo(unit.anchor) > 1.8 || robot.canSee()) {
        unit.anchor.copy(robot.pos);
        unit.idle = 0;
      } else if ((unit.idle += 0.5) >= K.idleLimit) {
        robot.egress = null;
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
        caps.forEach((_, pipe) => openPipe(pipe));
        g.after(0.2, win);
      }
      return false;
    },
    roster() { return phase === 'fight' ? left().map(({ robot }) => robot) : null; },
    onRespawn() {
      for (const unit of left()) {
        const { robot } = unit;
        if (robot.hold || robot.pos.distanceTo(g.player.pos) > K.recoveryGap) continue;
        robot.egress = null;
        robot.warp(furthest(robot.pos));
        robot.cooldown = Math.max(robot.cooldown, 1.8);
      }
    },
    objective() {
      if (here === HEART) return g.player.pos.y > MAIN_DECK + 4 ? 'Follow the decks round the main to the open hatch.' : 'Climb the main.';
      if (here === RISER) return 'Climb the inside of the main.';
      if (here === LAST_CLIMB) return 'Climb to the Foundry.';
      if (phase === 'below' || phase === 'out' || phase === 'shut') return 'Find the way back into the main, under the amber lamp.';
      if (phase === 'fight') return 'Clear the crawlers from the water tank.';
      if (g.flags.has(TOP_HATCH_OPEN)) return 'Climb the main to the Foundry.';
      return g.player.pos.y > HIGH_SHELF - 0.5 ? 'Hold E at the crank to open the top hatch.' : 'Follow the shelves round the wall, up to the amber lamp.';
    },
  };
}
