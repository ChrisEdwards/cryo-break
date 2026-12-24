// Finds places that hold the player for good. It floods out from known footing to everywhere a body can walk, and at
// every place where something stands in the way it does what players do by accident: sinks a few centimetres into the
// thing (the character controller lets corners in), and blunders at it, strafing and jumping. Then it tries to leave.
// Shared by tests/stuck.test.ts (the built level) and scripts/playtests/stuck.js (the running game, with its scripts' props).
import * as THREE from 'three';
import { Q_FOOTING, type Physics, type RAPIER } from '../game/physics';
import { T } from '../tuning';
import { yawFor, type Key, type Point, type Walker } from './playtest';

const CELL = 0.4, STEP_UP = 0.45, DROP = 6, FREE = 0.7;
const DOWN = new THREE.Vector3(0, -1, 0);
const AROUND = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);

/** a body that can also be put somewhere */
export interface Body extends Walker { place(feet: THREE.Vector3): void }
/** footing, and a direction from it in which something is in the way */
export interface Edge { feet: THREE.Vector3; dir: readonly [number, number] }
export interface Stuck { at: Point; how: 'sunk in' | 'walked in'; moved: number }

/** Everywhere reachable on foot from `seeds` (feet), as the places with something beside them. */
export function edges(physics: Physics, seeds: readonly Point[], body?: RAPIER.Collider): { cells: number; edges: Edge[] } {
  const { halfHeight, radius } = T.player, seen = new Set<string>(), found: Edge[] = [], queue: THREE.Vector3[] = [];
  const fits = (p: THREE.Vector3) => !physics.embedded(p, halfHeight, radius, Q_FOOTING, body, 0);
  const visit = (p: THREE.Vector3) => {
    const key = `${Math.round(p.x / CELL)},${Math.round(p.z / CELL)},${Math.round(p.y / 0.6)}`;
    if (!seen.has(key)) { seen.add(key); queue.push(p); }
  };
  const footing = (x: number, y: number, z: number) => {
    const hit = physics.ray(new THREE.Vector3(x, y + STEP_UP, z), DOWN, STEP_UP + DROP, Q_FOOTING, body);
    if (!hit || hit.normal.y < 0.7) return null;
    return hit.point.setY(hit.point.y + radius * (1 / hit.normal.y - 1) + 0.03);
  };
  for (const [x, y, z] of seeds) { const p = footing(x, y + 0.1, z); if (p && fits(p)) visit(p); }
  for (let at = queue.pop(); at; at = queue.pop()) for (const dir of AROUND) {
    // on the grid, so that two ways round to one place agree on it
    const x = (Math.round(at.x / CELL) + Math.round(dir[0])) * CELL, z = (Math.round(at.z / CELL) + Math.round(dir[1])) * CELL;
    const to = footing(x, at.y, z);
    if (to && fits(to)) visit(to); else found.push({ feet: at, dir });
  }
  return { cells: seen.size, edges: found };
}

/** Can't get FREE metres away, walking or jumping, whichever way it heads. Returns how far it got, or null if it got away. */
export function pinned(w: Walker): number | null {
  const o = { x: w.pos.x, y: w.pos.y, z: w.pos.z };
  let far = 0;
  for (const jump of [false, true]) for (const [dx, dz] of AROUND) for (let f = 0; f < (jump ? 36 : 14); f++) {
    if (w.held()) return null;
    w.frame(yawFor('KeyW', dx, dz), ['KeyW'], jump && f === 1 ? ['Space'] : []);
    far = Math.max(far, Math.hypot(w.pos.x - o.x, w.pos.y - o.y, w.pos.z - o.z));
    if (far > FREE) return null;
  }
  return +far.toFixed(2);
}

/** Tries every `every`th edge. `until` stops it early (a time limit); `tried` says how far it got. */
export function findStuck(physics: Physics, w: Body, all: readonly Edge[], o: { body?: RAPIER.Collider; every?: number; from?: number; seed?: number; until?: () => boolean } = {}) {
  const { halfHeight, radius } = T.player, stuck: Stuck[] = [];
  let s = o.seed ?? 7, tried = 0;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const check = (how: Stuck['how']) => {
    const at = [w.pos.x, w.pos.y, w.pos.z].map((v) => +v.toFixed(2)) as Point, moved = pinned(w);
    if (moved !== null && !stuck.some((k) => Math.hypot(k.at[0] - at[0], k.at[1] - at[1], k.at[2] - at[2]) < 0.5)) stuck.push({ at, how, moved });
  };
  for (let i = o.from ?? 0; i < all.length && !o.until?.(); i += o.every ?? 1) {
    const { feet, dir } = all[i]!, into = feet.clone();
    tried++;
    // sunk in: a few centimetres past where the controller should have stopped
    for (let d = 0; d < CELL * 1.5; d += 0.02) {
      into.set(feet.x + dir[0] * d, feet.y, feet.z + dir[1] * d);
      if (!physics.embedded(into, halfHeight, radius, Q_FOOTING, o.body)) continue;
      w.place(into); w.frame(0, []); check('sunk in');
      break;
    }
    // walked in: a few careless legs at it
    w.place(feet);
    const heading = Math.atan2(dir[1], dir[0]);
    for (let leg = 0; leg < 3; leg++) {
      const a = heading + (rnd() - 0.5) * 2, key: Key & ('KeyW' | 'KeyA' | 'KeyD') = (['KeyW', 'KeyW', 'KeyA', 'KeyD'] as const)[Math.floor(rnd() * 4)]!;
      const yaw = yawFor(key, Math.cos(a), Math.sin(a)), jump = rnd() < 0.35;
      for (let f = 0, n = 5 + Math.floor(rnd() * 14); f < n; f++) w.frame(yaw, [key], jump && f === 2 ? ['Space'] : []);
    }
    check('walked in');
  }
  return { tried, stuck };
}

/** Footing to start from: a level's checkpoints, its playtest routes and both sides of every door. */
export function seedsOf(level: { zones: readonly { checkpoint: Point }[]; doors: readonly { pos: Point; size: Point; axis: 'x' | 'z' }[] }, routes: Record<string, Point[]> = {}): Point[] {
  return [
    ...level.zones.map((z) => z.checkpoint), ...Object.values(routes).flat(),
    ...level.doors.flatMap(({ pos: [x, y, z], size, axis }) => [-1.2, 1.2].map((n): Point => [x + (axis === 'x' ? 0 : n), y - size[1] / 2 + 0.1, z + (axis === 'x' ? n : 0)])),
  ];
}
