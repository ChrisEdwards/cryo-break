// How a clump of Pollinators flies, with no game attached. Each drone follows a few simple rules about its nearest
// neighbours (keep apart, match heading, stay together) on top of a slow swirl round the clump's middle, so the whole
// thing turns and folds like starlings over a roof. `solid` lets it feel the room: the flock parts round a column.
import * as THREE from 'three';
import { T } from '../tuning';

type V = THREE.Vector3;
const K = T.pollinators;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** perch: standing on something. fly: with the flock. ring: held on the attack ring. dive: committed. fall: iced, or dead weight */
export type DroneMode = 'perch' | 'fly' | 'ring' | 'dive' | 'fall';
export interface Drone {
  p: V; v: V; a: V; q: THREE.Quaternion;
  mode: DroneMode; alive: boolean;
  /** s until it acts on what it was last told (a ripple through the flock, its turn in the stream) */
  wait: number;
  /** s in this mode */
  t: number;
  seed: number;
  /** the way out of whatever is in front of it, and how badly it needs to take it */
  shy: V; fear: number;
  spin: V; rest: boolean; stung: boolean; target: V; frost: number; glow: number;
}
export function makeDrone(p: V): Drone {
  return {
    p: p.clone(), v: new THREE.Vector3(rnd(-1, 1), rnd(-0.3, 0.3), rnd(-1, 1)), a: new THREE.Vector3(), q: new THREE.Quaternion(), mode: 'fly', alive: true, wait: 0, t: 0, seed: Math.random(),
    shy: new THREE.Vector3(), fear: 0, spin: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), rest: false, stung: false, target: new THREE.Vector3(), frost: 0, glow: 0,
  };
}

export interface FlockField {
  centre: V; drift: V;
  /** the swirl's axis (unit), its radius, and how fast it runs */
  axis: V; radius: number; swirl: number;
  /** what a straight line meets: how far along (m) and the surface's way out */
  solid?(from: V, dir: V, reach: number): { d: number; n: V } | null;
}

const _to = new THREE.Vector3(), _want = new THREE.Vector3(), _acc = new THREE.Vector3(), _side = new THREE.Vector3(), _n = new THREE.Vector3(), _mean = new THREE.Vector3();
const _from = new THREE.Vector3();
const near: { o: Drone; d: number }[] = [];
let turn = 0;

/** One step for every drone flying with the flock. */
export function flock(drones: readonly Drone[], f: FlockField, dt: number) {
  turn = (turn + 1) % 2;
  drones.forEach((b, i) => {
    if (!b.alive || b.mode !== 'fly') return;
    // the few nearest, not everyone within a distance: that is what holds a real murmuration together as it stretches
    near.length = 0;
    for (const o of drones) if (o !== b && o.alive && o.mode === 'fly') near.push({ o, d: o.p.distanceToSquared(b.p) });
    near.sort((x, y) => x.d - y.d);
    near.length = Math.min(near.length, K.neighbours);

    // the swirl: round the axis, pulled to its radius, and flattened toward its plane
    _to.copy(b.p).sub(f.centre);
    const up = _to.dot(f.axis);
    _side.copy(_to).addScaledVector(f.axis, -up);
    const r = Math.max(0.05, _side.length()); _side.divideScalar(r);
    const wide = f.radius * (0.55 + 0.75 * b.seed);
    _want.crossVectors(f.axis, _side).multiplyScalar(f.swirl).addScaledVector(_side, (wide - r) * 4.6).addScaledVector(f.axis, -up * 4.2 + Math.sin(b.t * 2.1 + b.seed * 40) * 0.8).add(f.drift);
    _acc.copy(_want).sub(b.v).multiplyScalar(6);

    if (near.length) {
      _mean.setScalar(0); _n.setScalar(0);
      for (const { o, d } of near) {
        _mean.add(o.v); _n.add(o.p);
        const gap = Math.sqrt(d), room = 0.38;
        if (gap < room) _acc.addScaledVector(_side.copy(b.p).sub(o.p).divideScalar(Math.max(gap, 0.02)), ((room - gap) / room) * 38);
      }
      _acc.addScaledVector(_mean.divideScalar(near.length).sub(b.v), 2.1).addScaledVector(_n.divideScalar(near.length).sub(b.p), 1.3);
    }
    // half of them look where they're going each frame, and any that has just seen a wall
    if (f.solid && (i % 2 === turn || b.fear > 0)) {
      const speed = b.v.length(), reach = 0.5 + speed * 0.3;
      const hit = speed > 0.1 ? f.solid(b.p, _to.copy(b.v).divideScalar(speed), reach) : null;
      b.fear = hit ? 1 - hit.d / reach : 0;
      if (hit) {
        // out from the wall, and on along it: the two halves of the flock take a side each
        b.shy.copy(hit.n);
        _side.crossVectors(hit.n, UP);
        if (_side.lengthSq() < 0.01) _side.set(1, 0, 0); // a floor or a roof
        const off = _to.copy(b.p).sub(f.centre).dot(_side);
        if ((Math.abs(off) > 0.12 ? off : b.seed - 0.5) < 0) _side.negate();
        b.shy.addScaledVector(_side.normalize(), 0.8).normalize();
        // its guards are touching: nothing more goes that way
        const into = b.v.dot(hit.n);
        if (hit.d < 0.16 && into < 0) b.v.addScaledVector(hit.n, -into);
      }
    }
    if (b.fear > 0) _acc.multiplyScalar(1 - 0.7 * b.fear).addScaledVector(b.shy, 58 * b.fear);
    _from.copy(b.p);
    move(b, _acc, K.speed + f.drift.length() * 0.5, dt);
    // whatever its neighbours were pushing for, a step never ends inside something
    if (f.solid) {
      const far = _to.copy(b.p).sub(_from).length(), wall = far > 1e-5 ? f.solid(_from, _to.divideScalar(far), far + 0.1) : null;
      if (wall) {
        b.p.copy(_from).addScaledVector(_to, Math.max(0, wall.d - 0.1));
        const into = b.v.dot(wall.n);
        if (into < 0) b.v.addScaledVector(wall.n, -into);
      }
    }
  });
}
const UP = new THREE.Vector3(0, 1, 0);

/** push a drone, within what its rotors can do */
export function move(b: Drone, acc: V, top: number, dt: number) {
  acc.clampLength(0, K.accel);
  b.a.lerp(acc, 1 - Math.exp(-14 * dt));
  b.v.addScaledVector(acc, dt).clampLength(0, top);
  b.p.addScaledVector(b.v, dt);
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), _u = new THREE.Vector3();
/** Point it where it's going (or at `look`), leaning its rotors into whatever it is doing about it. */
export function attitude(b: Drone, dt: number, look?: V) {
  if (look) _z.copy(b.p).sub(look); else _z.copy(b.v).negate();
  if (_z.lengthSq() < 0.01) return;
  _z.normalize();
  _u.set(b.a.x * 0.05, 1, b.a.z * 0.05).normalize();
  if (!look && b.mode !== 'dive') { _z.y *= 0.35; _z.normalize(); }
  _x.crossVectors(_u, _z);
  if (_x.lengthSq() < 1e-4) return;
  _x.normalize(); _u.crossVectors(_z, _x);
  b.q.slerp(_q.setFromRotationMatrix(_m.makeBasis(_x, _u, _z)), 1 - Math.exp(-13 * dt));
}

/** Iced or knocked out: it drops, clatters and lies still. `floor` is the height under it. Returns the speed it hit at, or 0 */
export function tumble(b: Drone, floor: number, dt: number, half = 0.055): number {
  if (b.rest) return 0;
  b.v.y -= 19 * dt;
  b.p.addScaledVector(b.v, dt);
  const w = b.spin.length();
  if (w > 0.01) b.q.premultiply(_q.setFromAxisAngle(_u.copy(b.spin).divideScalar(w), w * dt));
  if (b.p.y > floor + half) return 0;
  b.p.y = floor + half;
  const hit = -b.v.y;
  if (hit < 1.1) { b.rest = true; b.v.setScalar(0); return 0; }
  b.v.set(b.v.x * 0.55, hit * 0.36, b.v.z * 0.55);
  b.spin.multiplyScalar(0.6);
  return hit;
}

/** Slot `i` of `n` on a ring that faces along `facing`, turned by `angle`. */
export function ringSlot(centre: V, facing: V, i: number, n: number, radius: number, angle: number, out: V) {
  _x.crossVectors(UP, facing);
  if (_x.lengthSq() < 1e-4) _x.set(1, 0, 0);
  _x.normalize(); _u.crossVectors(facing, _x);
  const a = angle + (i / n) * Math.PI * 2;
  return out.copy(centre).addScaledVector(_x, Math.cos(a) * radius).addScaledVector(_u, Math.sin(a) * radius);
}
