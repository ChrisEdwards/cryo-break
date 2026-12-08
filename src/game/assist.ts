import * as THREE from 'three';

export interface FunnelDoor { axis: 'x' | 'z'; base: THREE.Vector3; open: number; halfWidth: number }

/**
 * Doorway funnel: running at an open door slightly off-centre would clip the jamb and stop you dead at full speed.
 * Returns a sideways velocity (m/s) that steers you into the opening, only while you're actually closing on it.
 * `base` is the door's centre (y = mid-height, 1.75 m above its floor).
 */
export function doorFunnel(doors: FunnelDoor[], pos: THREE.Vector3, vel: THREE.Vector3, radius: number, strength: number): THREE.Vector3 {
  const out = new THREE.Vector3();
  for (const d of doors) {
    if (d.open < 0.5 || Math.abs(pos.y - (d.base.y - 1.75)) > 1.2) continue;
    const alongX = d.axis === 'x'; // door spans x, its wall normal is z
    const n = alongX ? pos.z - d.base.z : pos.x - d.base.x;
    const lat = alongX ? pos.x - d.base.x : pos.z - d.base.z;
    const vn = alongX ? vel.z : vel.x;
    if (Math.abs(n) > 3.2 || Math.abs(n) < 0.05 || vn * n >= 0 || Math.abs(vn) < 2) continue;
    const free = d.halfWidth - radius - 0.12; // how far off-centre you can pass without touching a jamb
    if (Math.abs(lat) < free * 0.6 || Math.abs(lat) > d.halfWidth + 1.1) continue;
    const k = Math.min(1, (Math.abs(lat) - free * 0.6) / 0.6) * (1 - Math.abs(n) / 3.2);
    const push = -Math.sign(lat) * strength * k;
    if (alongX) out.x += push; else out.z += push;
  }
  return out;
}

/**
 * Closest approach of segment p0-p1 and segment q0-q1 (Ericson, Real-Time Collision Detection 5.1.9): s and t are the
 * fractions along each (0..1), d2 the squared distance between the two closest points. Shot-vs-capsule tests use it.
 */
export function segSegClosest(p0: THREE.Vector3, p1: THREE.Vector3, q0: THREE.Vector3, q1: THREE.Vector3): { s: number; t: number; d2: number } {
  const d1 = _a.subVectors(p1, p0), d2v = _b.subVectors(q1, q0), r = _c.subVectors(p0, q0);
  const a = d1.dot(d1), e = d2v.dot(d2v), f = d2v.dot(r), EPS = 1e-9;
  let s = 0, t = 0;
  if (a <= EPS && e <= EPS) { /* both points */ }
  else if (a <= EPS) t = clamp01(f / e);
  else {
    const c = d1.dot(r);
    if (e <= EPS) s = clamp01(-c / a);
    else {
      const b = d1.dot(d2v), den = a * e - b * b;
      s = den > EPS ? clamp01((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp01(-c / a); } else if (t > 1) { t = 1; s = clamp01((b - c) / a); }
    }
  }
  const cp = _c2.copy(p0).addScaledVector(d1, s), cq = _d.copy(q0).addScaledVector(d2v, t);
  return { s, t, d2: cp.distanceToSquared(cq) };
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _c2 = new THREE.Vector3(), _d = new THREE.Vector3();
