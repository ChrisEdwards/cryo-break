// Playtest driver: steps the game by hand and walks routes with the real movement keys, so a check needs no sleeps,
// no pointer lock and no visible tab. Dev only (?playtest). Driven by scripts/playtest.ts; how to use it and how to
// keep it cheap to use: .claude/skills/playtest/SKILL.md.
import * as THREE from 'three';
import type { Game } from '../game/game';
import { B, Controller } from '../game/controller';
import type { Input } from '../game/player';
import { T } from '../tuning';

export const STEP = 1 / 60;
export type Point = [number, number, number];
export type Key = 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD' | 'KeyE' | 'KeyF' | 'Space';

/** what a walk needs from a body; the game's player in the browser, a fake one in the tests */
export interface Walker {
  /** feet, live */
  readonly pos: { x: number; y: number; z: number };
  readonly grounded: boolean;
  /** face `yaw` and hold `keys` for one STEP; `press` are keys that go down this frame (a jump) */
  frame(yaw: number, keys: Key[], press?: Key[]): void;
  /** who is holding movement back (a guided moment, a lift), or null */
  held(): string | null;
}

export interface WalkResult {
  ok: boolean;
  /** time spent walking (held time not counted) */
  seconds: number;
  metres: number;
  /** longest time off the ground: a route meant to flow should have almost none */
  airtime: number;
  problem?: 'snag' | 'fell' | 'held' | 'timeout';
  at?: Point;
  /** the point it was heading for */
  waypoint?: number;
  to?: Point;
}

export interface Pass { name: string; points: Point[]; strafe?: 'KeyA' | 'KeyD' }

const REACH = 0.6, REACH_Y = 1.2, PROGRESS = 0.25, STALL = 1.2, HELD_LIMIT = 30, TIME_LIMIT = 120, FALL = 3;
/** how far off the line the off-centre passes run */
export const OFF_CENTRE = 0.5;

/** the yaw at which `key` moves you along (dx, dz), a unit vector: matches Player.update's forward and right */
export function yawFor(key: 'KeyW' | 'KeyA' | 'KeyD', dx: number, dz: number) {
  if (key === 'KeyD') return Math.atan2(-dz, dx);
  if (key === 'KeyA') return Math.atan2(dz, -dx);
  return Math.atan2(-dx, -dz);
}

/** the route shifted `off` metres to one side of its direction of travel */
export function offsetRoute(points: Point[], off: number): Point[] {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)]!, b = points[Math.max(1, i)] ?? p;
    const dx = b[0] - a[0], dz = b[2] - a[2], n = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / n) * off, p[1], p[2] + (dx / n) * off];
  });
}

/** every way AGENTS.md says a route must work: both directions, off-centre, and strafing */
export function passes(points: Point[]): Pass[] {
  const back = [...points].reverse();
  return [
    { name: 'there', points },
    { name: 'back', points: back },
    { name: 'left', points: offsetRoute(points, -OFF_CENTRE) },
    { name: 'right', points: offsetRoute(points, OFF_CENTRE) },
    { name: 'strafe', points, strafe: 'KeyD' },
    { name: 'strafe-back', points: back, strafe: 'KeyA' },
  ];
}

/** walk from where the body stands through points[1..]. Never jumps: a route that needs one shows up as a snag */
export function walk(w: Walker, points: Point[], strafe?: 'KeyA' | 'KeyD'): WalkResult {
  const key = strafe ?? 'KeyW', floor = Math.min(...points.map((p) => p[1])) - FALL;
  let i = 1, frames = 0, stall = 0, held = 0, air = 0, airtime = 0, metres = 0, best = Infinity;
  let lx = w.pos.x, lz = w.pos.z;
  const done = (problem?: WalkResult['problem']): WalkResult => ({
    ok: !problem, seconds: +(frames * STEP).toFixed(1), metres: Math.round(metres), airtime: +airtime.toFixed(2),
    ...(problem ? { problem, at: [+w.pos.x.toFixed(1), +w.pos.y.toFixed(1), +w.pos.z.toFixed(1)] as Point, waypoint: i, to: points[i] } : {}),
  });
  while (i < points.length) {
    const t = points[i]!, dx = t[0] - w.pos.x, dy = t[1] - w.pos.y, dz = t[2] - w.pos.z, flat = Math.hypot(dx, dz);
    if (flat < REACH && Math.abs(dy) < REACH_Y) { i++; best = Infinity; stall = 0; continue; }
    const yaw = yawFor(key, dx / (flat || 1), dz / (flat || 1));
    if (w.held()) {
      // a guided moment can be skipped by holding Space; anything else is waited out
      w.frame(yaw, ['Space']);
      held += STEP; stall = 0;
      if (held > HELD_LIMIT) return done('held');
      continue;
    }
    w.frame(yaw, [key]);
    frames++;
    metres += Math.hypot(w.pos.x - lx, w.pos.z - lz); lx = w.pos.x; lz = w.pos.z;
    air = w.grounded ? 0 : air + STEP; airtime = Math.max(airtime, air);
    const d = Math.hypot(t[0] - w.pos.x, t[1] - w.pos.y, t[2] - w.pos.z);
    if (d < best - PROGRESS) { best = d; stall = 0; } else stall += STEP;
    if (w.pos.y < floor) return done('fell');
    if (stall > STALL) return done('snag');
    if (frames * STEP > TIME_LIMIT) return done('timeout');
  }
  return done();
}

// ------------------------------------------------------------------ vaulting a railing

export interface VaultResult {
  ok: boolean;
  /** how high the feet got above the deck */
  rise: number;
  /** how far the feet ended below the deck */
  drop: number;
  problem?: 'blocked' | 'ceiling' | 'perched' | 'held' | 'snag';
  at?: Point;
}

/** the rise a clean jump reaches, less this, means the head hit something on the way up */
const BONK = 0.12;

/**
 * Run at a railing from where the body stands and jump it, the way a player leaves a balcony: full speed straight at
 * `over` (a point on the rail), jumping a body-width short of it, holding forward. Passes once the body is past the
 * rail and its feet below the deck. A failure says whether the jump was cut short (`ceiling`: no headroom above the
 * deck), reached full height and still met the guard (`blocked`), or got over and stood on something at deck
 * height beyond it (`perched`: a ledge nobody meant).
 */
export function vault(w: Walker, over: Point, jumpRise: number): VaultResult {
  const deck = w.pos.y, sx = w.pos.x, sz = w.pos.z;
  const dx = over[0] - sx, dz = over[2] - sz, n = Math.hypot(dx, dz) || 1, ux = dx / n, uz = dz / n;
  const yaw = yawFor('KeyW', ux, uz);
  let jumped = false, rise = 0, frames = 0;
  const along = () => (w.pos.x - sx) * ux + (w.pos.z - sz) * uz;
  const done = (problem?: VaultResult['problem']): VaultResult => ({
    ok: !problem, rise: +rise.toFixed(2), drop: +(deck - w.pos.y).toFixed(2),
    ...(problem ? { problem, at: [+w.pos.x.toFixed(1), +w.pos.y.toFixed(1), +w.pos.z.toFixed(1)] as Point } : {}),
  });
  let settled = 0;
  while (frames++ * STEP < 4) {
    if (w.held()) return done('held');
    const press: Key[] = !jumped && w.grounded && n - along() < 1.15 ? ['Space'] : [];
    if (press.length) jumped = true;
    w.frame(yaw, ['KeyW'], press);
    if (jumped) rise = Math.max(rise, w.pos.y - deck);
    if (along() > n + 0.6 && w.pos.y < deck - 0.3) return done(); // over the rail and off the deck
    // landed back at deck height and stayed there (a moment's catch sliding down a wall doesn't count)
    settled = jumped && w.grounded && w.pos.y > deck - 0.3 ? settled + STEP : 0;
    if (settled > 0.5) break;
  }
  if (!jumped) return done('snag');
  if (along() > n + 0.3) return done('perched');
  return done(rise < jumpRise - BONK ? 'ceiling' : 'blocked');
}

// ------------------------------------------------------------------ in the browser

export interface RouteReport { results: (WalkResult & { pass: string; near?: string })[] }

export function installPlaytest(deps: { game: () => Game; input: Input; render: () => void }) {
  const { input } = deps, game = deps.game;
  let lens: { from: Point; at: Point } | null = null;
  /** watch from anywhere until called with nothing: the player stays where they are, out of the picture */
  function camera(from?: Point, at?: Point) {
    lens = from && at ? { from, at } : null;
  }
  const render = () => {
    game().vmScene.visible = !lens;
    if (lens) { const c = game().camera; c.position.set(...lens.from); c.lookAt(...lens.at); c.updateMatrixWorld(true); }
    deps.render();
  };
  const v = (p: Point) => new THREE.Vector3(...p);

  const pad = new Controller();
  /** advance the simulation, holding `keys` (and fire) for the whole time */
  function step(seconds = STEP, opts: { keys?: Key[]; fire?: boolean; buttons?: (keyof typeof B)[]; axes?: number[] } = {}) {
    const held = opts.buttons?.map(name => B[name]);
    const buttons = Array.from({ length: 18 }, (_, i) => ({ pressed: !!held?.includes(i), touched: false, value: 0 }));
    const sample = { index: 0, connected: true, mapping: 'standard' as const, axes: opts.axes ?? [], buttons };
    if (!held && !opts.axes) pad.poll([]);
    const keys = opts.keys ?? [];
    for (const k of keys) { input.keys.add(k); input.pressed.add(k); }
    for (let i = Math.max(1, Math.round(seconds / STEP)); i > 0; i--) {
      input.fire = !!opts.fire;
      if (held || opts.axes) {
        pad.poll([sample]);
        pad.apply(input, STEP, game().settings.sensitivity);
      }
      game().update(STEP);
    }
    input.fire = false;
    for (const k of keys) input.keys.delete(k);
  }
  /** drop whatever has the camera: a guided moment in progress or queued */
  function release() { game().guide.cancelAll(); step(0.5); }
  /** past the opening: invulnerable, the cold open skipped, nothing holding the camera */
  function ready(thaw: () => void) { game().player.god = true; thaw(); step(2); release(); }
  function clearRobots() { const g = game(); for (const e of [...g.enemies]) g.removeEnemy(e); }

  /** stand at `from` (feet) and look at `at`, or along `yaw`; settles the zone's light and air first */
  function pose(from: Point, at?: Point, yaw = game().player.yaw) {
    const g = game(), p = g.player;
    p.teleport(v(from), yaw);
    step(1.5);
    g.guide.cancelAll();
    p.teleport(v(from), yaw);
    if (at) {
      const eye = p.eye(), dx = at[0] - eye.x, dy = at[1] - eye.y, dz = at[2] - eye.z;
      p.yaw = yawFor('KeyW', dx, dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    }
    step();
    render(); render();
  }

  /** hold E on the wheel, lever or crank for `signal`, from up to its `interaction` range away; false if it never gave. Moves you only
   *  as the game does: the last steps up to it */
  function work(signal: string, seconds = 8) {
    const g = game(), p = g.player, gear = g.level.handGear.find((d) => d.signal === signal);
    if (!gear) throw new Error(`no control for ${signal}`);
    for (let t = 0; t < seconds && !g.flags.has(signal); t += 0.05) {
      const eye = p.eye(), dx = gear.pos[0] - eye.x, dz = gear.pos[2] - eye.z;
      p.yaw = yawFor('KeyW', dx, dz); p.pitch = Math.atan2(gear.pos[1] + 0.2 - eye.y, Math.hypot(dx, dz));
      step(0.05, { keys: ['KeyE'] });
    }
    return g.flags.has(signal);
  }

  const walker: Walker = {
    get pos() { return game().player.pos; },
    get grounded() { return game().player.grounded; },
    frame(yaw, keys, press = []) {
      const g = game();
      if (!g.restraint.holding('guide')) g.player.yaw = yaw;
      for (const k of keys) input.keys.add(k);
      for (const k of press) { input.keys.add(k); input.pressed.add(k); }
      g.update(STEP);
      for (const k of [...keys, ...press]) input.keys.delete(k);
    },
    held() { const g = game(); return g.restraint.allows('move') ? null : g.restraint.who().join(', ') || 'held'; },
  };
  /** the door a failed pass stopped at, if any */
  function nearDoor(at: Point) {
    const d = game().doors.map((door) => ({ door, d: door.base.distanceTo(v(at)) })).filter((x) => x.d < 4).sort((a, b) => a.d - b.d)[0]?.door;
    if (!d) return undefined;
    const { id, card, lockedUntil, openOn } = d.def;
    return `door ${id} (${d.open > 0.9 ? 'open' : 'shut'}${game().sealed.has(id) ? ', sealed' : ''}${card ? `, needs ${card} card` : ''}${lockedUntil ? `, locked until ${lockedUntil}` : ''}${openOn ? `, opens on ${openOn}` : ''})`;
  }

  /** story locks off (cards, lockdowns, sealed bulkheads). Proximity doors still have to open in time on their own.
   *  Returns the undo */
  function unlock() {
    const g = game(), held = g.doors.filter((d) => d.def.openOn && !g.doorHolds.has(d.def.id)).map((d) => d.def.id);
    const restore = g.script.unlockTraversal?.();
    g.doorAllowed = () => true;
    for (const id of held) g.doorHolds.add(id);
    return () => { restore?.(); delete (g as { doorAllowed?: unknown }).doorAllowed; for (const id of held) g.doorHolds.delete(id); };
  }

  /** every pass of a route. Unless `fight`, robots are removed and doors unlocked, so a snag is the geometry's fault */
  function route(points: Point[], fight = false): RouteReport {
    const g = game(), results: RouteReport['results'] = [];
    g.player.god = true;
    const relock = fight ? undefined : unlock();
    for (const pass of passes(points)) {
      const [a, b] = [pass.points[0]!, pass.points[1]!];
      g.guide.cancelAll();
      if (!fight) { clearRobots(); g.unseal(); }
      g.player.teleport(v(a), yawFor(pass.strafe ?? 'KeyW', b[0] - a[0], b[2] - a[2]));
      step(0.25);
      const clearing: Walker = fight ? walker : {
        get pos() { return walker.pos; }, get grounded() { return walker.grounded; }, held: walker.held,
        frame(yaw, keys) { clearRobots(); g.sealed.clear(); walker.frame(yaw, keys); },
      };
      const r = walk(clearing, pass.points, pass.strafe);
      results.push({ ...r, pass: pass.name, ...(r.at ? { near: nearDoor(r.at) } : {}) });
    }
    relock?.();
    return { results };
  }

  /** run at a railing from `from` (feet, a few steps back on the deck) and jump it at `over` (a point on the rail) */
  function vaultFrom(from: Point, over: Point) {
    const g = game(), relock = unlock();
    g.player.god = true; g.guide.cancelAll(); clearRobots();
    g.player.teleport(v(from), yawFor('KeyW', over[0] - from[0], over[2] - from[2]));
    step(0.25);
    const r = vault(walker, over, T.player.jumpHeight);
    relock();
    return r;
  }

  /** look at where a pass stopped, from a few steps back along the way it was going */
  function snagView(at: Point, to: Point) {
    const dx = to[0] - at[0], dz = to[2] - at[2], n = Math.hypot(dx, dz) || 1, relock = unlock();
    clearRobots();
    pose([at[0] - (dx / n) * 3, at[1], at[2] - (dz / n) * 3], [at[0] + dx / n, at[1] + 0.6, at[2] + dz / n]);
    relock();
  }

  /** what there is to look at and walk to: for writing spots and routes */
  function info() {
    const g = game(), r = (a: readonly number[]) => a.map((n) => +n.toFixed(1)) as Point;
    return {
      at: r(g.player.pos.toArray()),
      zones: g.level.zones.map((z) => ({ id: z.id, name: z.name, checkpoint: r(z.checkpoint), yaw: +z.yaw.toFixed(2) })),
      doors: g.doors.map((d) => ({ id: d.def.id, pos: r(d.def.pos), card: d.def.card, lockedUntil: d.def.lockedUntil })),
    };
  }

  return { step, ready, release, pose, work, route, vaultFrom, snagView, unlock, info, render, camera, clearRobots };
}

export type Playtest = ReturnType<typeof installPlaytest>;
