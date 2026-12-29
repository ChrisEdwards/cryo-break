// The hardest fight in the level, in the room the player already knows (docs/level-2/rooms.md, 04 Tower Hall).
//   away → both valves turned, out of sight → set → the player is well inside → fight → last robot down → won
// Winning shows you the way on: a short cut to the garden door as SPARK opens it, then he waits there with a marker over it.
import { type BufferGeometry, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import { Harvester } from '../../game/harvester';
import { crane, type GuideHandle, type Shot } from '../../game/guided';
import type { V3 } from '../../game/level';
import { T } from '../../tuning';
import { JACKET_HALL_DOOR, JACKET_LANE, LANE_HALL_ENTRY } from './jacket-layout';
import { HEADER, HEADER_DOOR, HEADER_PORTAL } from './pump-layout';
import {
  BASIN_ICE, CHANNEL_RAMP, EAST_RAMP, GARDEN_OPEN, GARDEN_PORTAL, HALL_FLOOR, RETURN_CHECKPOINT, RETURN_POSTS, TENDING_DECK, TOWER_HALL, TOWER_RETURN_CLEAR, TOWER_SHUTTER,
  WEST_RAMP,
} from './tower-layout';
import { returnPatrols } from './tower-rails';
import { towerRobots } from './tower-robots';

const K = T.towerReturn;
export const HALL_EXITS = [TOWER_SHUTTER, HEADER_DOOR, JACKET_HALL_DOOR];
const DECK_DOORS = [
  { beyond: HEADER, at: new Vector3(HEADER_PORTAL.at[0] - 0.72, TENDING_DECK, HEADER_PORTAL.at[1]), in: new Vector3(-1, 0, 0) },
  { beyond: JACKET_LANE, at: new Vector3(...LANE_HALL_ENTRY), in: new Vector3(0, 0, -1) },
];
const floor = (x: number, z: number) => new Vector3(x, HALL_FLOOR, z);
/** High over the basin, clear of the checkpoint on the north deck. */
const SKY = new Vector3(100, HALL_FLOOR + 11, -106);
/** Open floor a lost robot can be put back on, all the way round the basin. */
const RECOVERY = [floor(82, -104), floor(82, -130.5), floor(100, -130.8), floor(120, -131), floor(120, -114), floor(119, -102.7), floor(105, -92)];

/** The rink, and the wedges under its ramps that are too low to stand in. */
export function freezeBasin(physics: Game['physics'], slab: BufferGeometry) {
  physics.addStaticTrimesh(slab);
  for (const [ramp, width] of [[WEST_RAMP, 3.5], [EAST_RAMP, 3.5], [CHANNEL_RAMP, 4]] as const) physics.fillUnderRamp(...ramp, width, BASIN_ICE);
}

/** Down the bridge to the garden door: the empty pipe beside it first, then in on the hatch as it lifts. */
const DOOR_SHOT: [Shot, Shot] = [
  { eye: new Vector3(102.8, TENDING_DECK + 2.9, -101.5), at: new Vector3(103.4, TENDING_DECK + 2.9, -84) },
  { eye: new Vector3(99.2, TENDING_DECK + 2, -92.6), at: new Vector3(100.2, TENDING_DECK + 2.1, -84) },
];
const DOOR_MARK = new Vector3(GARDEN_PORTAL.x, TENDING_DECK + 2.6, -84.4);
/** SPARK at the hatch, off the line you run. */
const DOOR_POST = new Vector3(GARDEN_PORTAL.x + 1.55, TENDING_DECK + 2.15, -86.3);
/** SPARK's green, as on the marker that leads to his dock. */
const SPARK_GREEN = '#3dffb0';

interface Unit { robot: Enemy; post: Vector3; group: number; out?: Vector3[]; anchor: Vector3; idle: number }

/** SPARK's warning about the hall's first Harvester. */
export const HARVESTER_INTRO = 'harvester-intro';

export function towerReturn(g: Game, onGrip: (from: Vector3, to: Vector3) => void, onDry: () => void) {
  let phase: 'away' | 'set' | 'fight' | 'won' = 'away';
  let units: Unit[] = [];
  const patrols: number[][] = [[], []];
  let wokenUp = false, startedAt = 0, released = 0, nextCheck = 0;
  const place = new Vector3(), look = new Vector3(), facing = new Vector3();
  const left = () => units.filter(({ robot }) => !robot.dead);
  /** At least `gap` metres clear of both deck doors, anywhere in the hall. */
  const inside = (gap: number) => g.zone?.id === TOWER_HALL
    && DECK_DOORS.every(({ at }) => Math.hypot(g.player.pos.x - at.x, g.player.pos.z - at.z) > gap);

  function stage() {
    const field = towerRobots(g, true, onGrip);
    const add = (robot: Enemy, post: Vector3, group: number, out?: Vector3[]) => units.push({ robot, post, group, out, anchor: post.clone(), idle: 0 });
    returnPatrols.forEach(([start], group) => {
      const harvester = field.harvester(start, patrols[group]);
      add(harvester, harvester.pos.clone(), group);
    });
    RETURN_POSTS.forEach(({ swarms, crawlers, out }, group) => {
      const point = (p: V3) => new Vector3(...p);
      swarms.forEach((p, i) => add(field.robot('pollinator', p), point(p), group, out?.[i].map(point)));
      for (const p of crawlers) add(field.robot('crawler', p), point(p), group);
    });
    phase = 'set';
  }

  function release() {
    for (const { robot, group, out } of units) if (group === released && !robot.dead) {
      robot.hold = false;
      if (out && robot.frozen <= 0) robot.egress = { path: out, speed: K.climbOut, i: 0, stall: 0 };
      robot.alert();
    }
    released++;
  }

  function begin() {
    wake();
    phase = 'fight';
    startedAt = g.time.now;
    g.seal(HALL_EXITS);
    g.checkpoint.pos.set(...RETURN_CHECKPOINT);
    g.checkpoint.yaw = Math.PI;
    audio.setMusicCue('purge');
    // Let the bulkheads land first.
    g.say('halcyon', 'There is no rest for you up there, Engineer.', { after: K.lineDelay, valid: () => phase === 'fight' });
    release();
  }

  function wake() {
    if (wokenUp) return;
    wokenUp = true;
    returnPatrols.forEach((grips, i) => patrols[i].push(...grips));
  }

  let clearedAt = Infinity, scene: GuideHandle | undefined, shownAt = 0, shown = false, marked = false, through = false, waiting = false;

  function win() {
    phase = 'won';
    g.emit(TOWER_RETURN_CLEAR);
    g.after(K.settle, () => {
      onDry();
      g.unseal(HALL_EXITS);
      audio.setMusicCue('cold');
      clearedAt = g.time.now;
    });
    // The way on never waits for a scene that could not play.
    g.after(K.hatchLimit, () => g.emit(GARDEN_OPEN));
  }

  /** Only once nothing is left to fight, with your feet on something. */
  const calm = () => !g.player.dead && g.zone?.id === TOWER_HALL && (g.player.grounded || g.time.now - clearedAt > 2)
    && !g.enemies.some((e) => !e.dead && e.alerted && !e.hold && e.pos.distanceTo(g.player.pos) < K.calmWithin);

  /** Which door, and that it's open: a cut, because the fight can end anywhere from the rink to the far stairs. */
  function showDoor() {
    scene = g.guided(DOOR_MARK, [{ who: 'spark', text: "Pipe's empty. Door's open. Inside, quick, before the heat gets out.",
      onStart: () => g.after(K.hatchDelay, () => g.emit(GARDEN_OPEN)) }], {
      id: 'garden-door', linger: K.doorLinger, maxHold: 14,
      camera: () => crane(...DOOR_SHOT, g.time.now - shownAt, K.doorCrane),
      valid: calm,
      onStart: () => {
        shownAt = g.time.now + T.guided.cutAfter;
        // A warning about a robot that is already scrap would hold up the door's line, and a quick skip would then lose it.
        g.dialogue.cut(HARVESTER_INTRO);
      },
      onEnd: (reason) => {
        scene = undefined;
        // Died in, or never started: it plays again when you're back on your feet.
        shown = reason !== 'died' && reason !== 'cancelled';
        if (shown) g.emit(GARDEN_OPEN);
      },
    });
  }

  /** The door keeps a marker until you have gone through it. */
  function lead() {
    if (phase !== 'won') return;
    if (g.player.pos.z > DOOR_MARK.z && g.zone?.id !== TOWER_HALL && g.flags.has(GARDEN_OPEN)) through = true;
    if (!shown && !scene && !through && calm() && g.time.now >= clearedAt) showDoor();
    const on = shown && !scene && !through && g.zone?.id === TOWER_HALL;
    if (on === marked) return;
    marked = on;
    g.hud.objective(on ? DOOR_MARK : null, SPARK_GREEN, 'GARDEN DOOR');
  }

  /** A robot that isn't moving and can't reach the player comes back by a way of its own. */
  function recover(unit: Unit) {
    const { robot } = unit, eye = g.player.eye();
    if (robot instanceof Harvester && robot.mode === 'rail') robot.warp(robot.pos); // lets go, and hunts on foot
    else {
      const spots = (robot.flying ? units.filter((u) => u.robot.flying && !u.out).map((u) => u.post) : RECOVERY)
        .filter((p) => p.distanceTo(g.player.pos) > K.recoveryGap)
        .sort((a, b) => { const to = robot.flying ? g.player.pos : robot.pos; return a.distanceToSquared(to) - b.distanceToSquared(to); });
      // Nothing appears in front of the player unless the fight would stall otherwise.
      const hidden = spots.find((p) => !g.physics.los(eye, p.clone().setY(p.y + 0.6)));
      const spot = hidden ?? (unit.idle < K.idleLimit * 3 ? undefined : spots[spots.length - 1]);
      if (!spot) return;
      robot.warp(spot);
    }
    unit.idle = 0;
    unit.anchor.copy(robot.pos);
  }

  return {
    get phase() { return phase; },
    stage,
    begin,
    left: () => left().map(({ robot }) => robot),
    remaining: () => left().length / units.length,
    update() {
      const p = g.player.pos;
      if (phase === 'set' && !g.player.dead) {
        if (!inside(K.doorway)) return;
        // Stepping through the door sets the hall moving. The first shot starts the fight early.
        wake();
        if (inside(K.lockGap) || units.some(({ robot }) => robot.dead || robot.alerted || robot.frost > 0 || robot.frozen > 0)) begin();
        return;
      }
      lead();
      if (phase !== 'fight') return;
      if (left().length === 0) { win(); return; }
      // A dash can beat a falling bulkhead. The player ends up on this side of it regardless.
      const out = DECK_DOORS.find(({ beyond }) => g.zone?.id === beyond);
      if (out) g.player.teleport(out.at.clone().addScaledVector(out.in, K.doorway), g.player.yaw);
      if (released < RETURN_POSTS.length) {
        const { at, after } = K.joins[released - 1];
        const fighting = left().filter(({ group }) => group < released).length;
        const found = left().some(({ robot, group }) => group === released
          && (robot.alerted || robot.frost > 0 || (robot.pos.distanceTo(p) < K.foundAt && robot.canSee())));
        if (fighting <= at || found || g.time.now - startedAt > after) release();
      }
      if (g.time.now < nextCheck || g.player.dead) return;
      nextCheck = g.time.now + 0.5;
      for (const unit of left()) {
        const { robot } = unit;
        // A clump never sits still, so moving about proves nothing: only finding the player does.
        if (robot.hold || robot.frozen > 0 || (!robot.flying && robot.pos.distanceTo(unit.anchor) > 2.2)
          || (robot.canSee() && robot.pos.distanceTo(p) < K.engaged)) {
          unit.anchor.copy(robot.pos);
          unit.idle = 0;
        } else if ((unit.idle += 0.5) >= (robot.flying ? K.flyingLimit : K.idleLimit)) recover(unit);
      }
    },
    /** From the cut until you come up to the door, SPARK is at it. */
    placeSpark(dt: number) {
      if (scene && g.guide.frame.shot && !waiting) { waiting = true; g.spark.position.copy(DOOR_POST); }
      if (!scene && (through || g.zone?.id !== TOWER_HALL || g.player.pos.distanceTo(DOOR_POST) < K.rejoin)) waiting = false;
      if (!waiting) return false;
      const { shot } = g.guide.frame, since = g.time.now - shownAt;
      place.copy(DOOR_POST).y += Math.sin(g.time.now * 2.4) * 0.06;
      g.spark.position.lerp(place, 1 - Math.exp(-dt * 5));
      // at the hatch until it moves, then back over his shoulder for you
      look.copy(shot && since < K.hatchDelay + 0.5 ? DOOR_MARK : shot ? place.set(shot.eye.x, shot.eye.y, shot.eye.z) : g.player.eye());
      facing.lerp(look, facing.lengthSq() ? 1 - Math.exp(-dt * 6) : 1);
      g.spark.lookAt(facing);
      g.spark.rotateY(Math.PI); // the model's eye is on its -Z side
      return true;
    },
    dispose() { if (marked) g.hud.objective(null); },
    onRespawn() {
      scene?.cancel();
      if (phase !== 'fight') return;
      for (const [i, { robot }] of left().entries()) {
        if (robot.hold || robot.pos.distanceTo(g.player.pos) > K.respawnGap) continue;
        robot.egress = null;
        const [west, east] = [RECOVERY[0], RECOVERY[5]];
        if (robot.flying) robot.warp(SKY.clone().setZ(SKY.z + (i % 3 - 1) * 2.4));
        else robot.warp(west.distanceTo(robot.pos) < east.distanceTo(robot.pos) ? west : east);
        robot.cooldown = Math.max(robot.cooldown, K.respawnGrace);
      }
    },
  };
}
