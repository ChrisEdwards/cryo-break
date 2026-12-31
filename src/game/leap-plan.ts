// Where a big robot can land on a ledge above it, where it can jump from, and the arc between the two. Physics only: it
// reads the room, so it works on any walk in any level.
import * as THREE from 'three';
import { Q_WORLD, type Physics } from './physics';

const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

/** the body that has to fit, in metres */
export interface Frame { height: number; /** heel behind its middle, chest and guard in front of it */ heel: number; front: number; /** how far its knees lift its feet in the air */ tuck: number }
/** a place to land on a ledge: facing the wall, back to the drop */
export interface Perch { at: THREE.Vector3; /** level, out over the drop */ drop: THREE.Vector3; yaw: number }

export const facing = (dir: THREE.Vector3) => Math.atan2(-dir.x, -dir.z);

/** the floor under a point, no more than `depth` down */
export function floorAt(ph: Physics, p: THREE.Vector3, depth: number, above = 0.5) {
  return ph.ray(_a.copy(p).setY(p.y + above), DOWN, depth + above, Q_WORLD);
}
/** how far along `dir` the ledge at `p` ends in a drop of `deep`, or Infinity if a wall comes first or it goes on past `max` */
function edge(ph: Physics, p: THREE.Vector3, dir: THREE.Vector3, deep: number, max: number) {
  const over = _b.copy(p).setY(p.y + 1.9), wall = ph.ray(over, dir, max + 1.5, Q_WORLD)?.dist ?? Infinity;
  const gone = (d: number) => !floorAt(ph, _a.copy(p).addScaledVector(dir, d), deep, 0.3);
  let near = 0;
  for (let d = 0.4; d <= max; d += 0.4) {
    if (d + 1.5 > wall) return Infinity;
    if (!gone(d)) { near = d; continue; }
    let far = d; for (let i = 0; i < 5; i++) { const m = (near + far) / 2; if (gone(m)) far = m; else near = m; }
    return gone(far + 1.4) ? far : Infinity;
  }
  return Infinity;
}
/** The landing nearest a point on a ledge: level floor, an open drop on one side, and room for the body between it and the wall. */
/** `hint`: the drop of the last one found: the edge is usually still that way, and looking all round costs most of this */
export function findPerch(ph: Physics, target: THREE.Vector3, body: Frame, hint?: THREE.Vector3, deep = 3): Perch | null {
  const floor = floorAt(ph, target, 0.8);
  if (!floor || floor.normal.y < 0.97) return null;
  const p = floor.point, dir = new THREE.Vector3(), drop = new THREE.Vector3();
  let least = Infinity, from = 0;
  const look = (a: number) => { const d = edge(ph, p, dir.set(Math.cos(a), 0, Math.sin(a)), deep, 4.4); if (d < least - 1e-3) { least = d; from = a; } };
  if (hint) look(Math.atan2(hint.z, hint.x));
  if (least === Infinity) for (let k = 0; k < 16; k++) look((k / 16) * Math.PI * 2);
  if (least === Infinity) return null;
  // square on to the edge: the straightest way out is the shortest
  for (const step of [0.2, 0.1, 0.05]) { const a = from; look(a - step); look(a + step); }
  drop.set(Math.cos(from), 0, Math.sin(from));
  const lip = p.clone().addScaledVector(drop, least), into = drop.clone().negate();
  let room = Infinity;
  for (const h of [0.3, 0.55, 0.8]) {
    const hit = ph.ray(_b.copy(lip).addScaledVector(into, 0.7).setY(p.y + body.height * h), into, 8, Q_WORLD);
    if (hit) room = Math.min(room, hit.dist + 0.7);
  }
  if (room < body.heel + body.front) return null;
  const at = lip.clone().addScaledVector(into, body.heel);
  const under = floorAt(ph, at, 0.4);
  if (!under || under.normal.y < 0.97 || ph.ray(_b.copy(at).setY(under.point.y + 0.4), UP, body.height, Q_WORLD)) return null;
  at.y = under.point.y;
  return { at, drop, yaw: facing(into) };
}

/** The same, or the nearest there is within `reach`: a rib or a column can leave no room for it exactly where you stand. */
export function perchNear(ph: Physics, target: THREE.Vector3, body: Frame, hint?: THREE.Vector3, reach = 2.8): Perch | null {
  const here = findPerch(ph, target, body, hint);
  if (here) return here;
  const floor = floorAt(ph, target, 0.8);
  if (!floor || floor.normal.y < 0.97) return null; // on a ramp or in the air
  const p = new THREE.Vector3();
  for (const r of [0.35, 0.57, 0.78, 1].map((q) => q * reach)) for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    p.set(target.x + Math.cos(a) * r, target.y, target.z + Math.sin(a) * r);
    const by = ph.los(target.clone().setY(target.y + 1), p.clone().setY(p.y + 1)) ? findPerch(ph, p, body, hint) : null;
    if (by && Math.abs(by.at.y - target.y) < 0.6) return by;
  }
  return null;
}

/** a jump under constant gravity between two pairs of feet */
export class Arc {
  readonly rise: number; readonly fall: number; readonly time: number; readonly run: THREE.Vector3;
  constructor(readonly from: THREE.Vector3, readonly to: THREE.Vector3, lift: number, readonly gravity: number) {
    const top = Math.max(from.y, to.y) + lift;
    this.rise = Math.sqrt(2 * gravity * (top - from.y)); this.fall = Math.sqrt(2 * gravity * (top - to.y));
    this.time = (this.rise + this.fall) / gravity;
    this.run = to.clone().sub(from).setY(0).divideScalar(this.time);
  }
  /** the same body, already moving at `vel`, with nothing left to steer it, down to a floor at `y` */
  static falling(from: THREE.Vector3, vel: THREE.Vector3, y: number, gravity: number): Arc {
    const time = (vel.y + Math.sqrt(vel.y ** 2 + 2 * gravity * Math.max(0, from.y - y))) / gravity;
    return Object.assign(Object.create(Arc.prototype) as Arc, { from: from.clone(), to: new THREE.Vector3(from.x + vel.x * time, y, from.z + vel.z * time), rise: vel.y, fall: gravity * time - vel.y, time, run: new THREE.Vector3(vel.x, 0, vel.z), gravity });
  }
  at(t: number, out = new THREE.Vector3()) {
    return out.set(this.from.x + this.run.x * t, this.from.y + this.rise * t - this.gravity * t * t / 2, this.from.z + this.run.z * t);
  }
}
/** Knocked out of its arc at `t`: most of its speed gone, it drops into the open under it. Null: there is only where it was going */
export function dropFrom(ph: Physics, arc: Arc, t: number, body: Frame): Arc | null {
  const from = arc.at(t), up = Math.min(1.5, (arc.rise - arc.gravity * t) * 0.2);
  for (const k of [0.4, 0.15, -0.1, -0.35, -0.6]) {
    const vel = new THREE.Vector3(arc.run.x * k, up, arc.run.z * k);
    // where the floor is depends on how long it falls, and the other way round
    let fall = Arc.falling(from, vel, from.y - 6, arc.gravity), floor = null as ReturnType<typeof floorAt>;
    for (let i = 0; i < 3; i++) { floor = floorAt(ph, _a.copy(fall.to).setY(from.y), 16); if (!floor) break; fall = Arc.falling(from, vel, floor.point.y, arc.gravity); }
    if (!floor || floor.normal.y < 0.85 || from.y - floor.point.y < 1.5) continue;
    const p = fall.to;
    if (ph.ballClear(_a.copy(p).setY(p.y + 1.35), _b.copy(p).setY(p.y + body.height - 1.1), 1.15) && arcClear(ph, fall, body)) return fall;
  }
  return null;
}
/** does the whole body clear the room all the way, feet tucked over the middle of it? */
export function arcClear(ph: Physics, arc: Arc, body: Frame) {
  const R = 0.95, STEPS = 14, a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  arc.at(0, a);
  for (let i = 1; i <= STEPS; i++) {
    const u = (i / STEPS) * 0.93, fold = (v: number) => body.tuck * Math.sin(Math.PI * Math.min(1, v * 1.15));
    arc.at(u * arc.time, b);
    const f0 = fold(u - 0.93 / STEPS), f1 = fold(u);
    for (const h of [0, 0.5, 1]) {
      const y0 = Math.max(R + 0.25 + f0, h * (body.height - R)), y1 = Math.max(R + 0.25 + f1, h * (body.height - R));
      if (!ph.ballClear(p.copy(a).setY(a.y + y0), q.copy(b).setY(b.y + y1), R)) return false;
    }
    a.copy(b);
  }
  return true;
}
/** the lowest jump that clears everything, or null */
export function planArc(ph: Physics, from: THREE.Vector3, to: THREE.Vector3, body: Frame, gravity: number, lifts: readonly number[]) {
  for (const lift of lifts) { const arc = new Arc(from.clone(), to.clone(), lift, gravity); if (arcClear(ph, arc, body)) return arc; }
  return null;
}
/** level ground to stand on `r` out from a perch, `a` round from straight out */
export function groundOff(ph: Physics, perch: Perch, r: number, a: number, body: Frame): THREE.Vector3 | null {
  const p = perch.at.clone().addScaledVector(_b.copy(perch.drop).applyAxisAngle(UP, a), r);
  const f = floorAt(ph, p, 14);
  if (!f || f.normal.y < 0.9 || perch.at.y - f.point.y < 2.5) return null;
  // nothing under the soles but floor, and room to stand
  if (!ph.ballClear(_a.copy(f.point).setY(f.point.y + 1.35), _b.copy(f.point).setY(f.point.y + body.height - 1.1), 1.05)) return null;
  return f.point;
}

/** open ground round a perch, and the jump that joins the two: the same curve either way, so good for going up and coming down */
export interface Spot { p: THREE.Vector3; lift: number }
const ROUND = [8, 5.7, 11, 13.5].flatMap((r) => [0, 0.4, -0.4, 0.8, -0.8].map((a) => [r, a] as const));
/** Finds them a few at a time: all at once is 20 ms of one frame. */
export class Survey {
  readonly spots: Spot[] = []; private i = 0;
  constructor(private ph: Physics, readonly perch: Perch, private body: Frame, private gravity: number, private lifts: readonly number[]) {}
  get done() { return this.i >= ROUND.length; }
  step() {
    if (this.done) return;
    const [r, a] = ROUND[this.i++]!, p = groundOff(this.ph, this.perch, r, a, this.body);
    if (!p) return;
    const lift = this.lifts.find((l) => arcClear(this.ph, new Arc(p, this.perch.at, l, this.gravity), this.body));
    if (lift !== undefined) this.spots.push({ p, lift });
  }
}
