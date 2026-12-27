import { Vector3, MathUtils } from 'three';
import { decks, hall, walks, wheel } from './layout';

// The loader stays on level steel. Follow the shorter arc until the last few metres,
// when it squares up to the edge. Never steer directly at a player across the pit.
const [cx, cz] = wheel(0, 0);
const [east] = hall(0),
  [, south] = hall(90);
const A = east - cx,
  B = south - cz;
/** its chassis, plus a hand's width so that it stops touching what it rams and not inside it */
const BODY = 2.1;

/** metres in from the hall's wall, and the angle, as `hall(angle, inset)` lays things out */
function inset(x: number, z: number) {
  let lo = 0,
    hi = B - 1;
  if ((x / A) ** 2 + (z / B) ** 2 >= 1) return { d: 0, t: angle(x / A, z / B) };
  for (let i = 0; i < 14; i++) {
    const d = (lo + hi) / 2;
    if ((x / (A - d)) ** 2 + (z / (B - d)) ** 2 < 1) lo = d;
    else hi = d;
  }
  return { d: lo, t: angle(x / (A - lo), z / (B - lo)) };
}
const angle = (c: number, s: number) => (MathUtils.radToDeg(Math.atan2(s, c)) + 360) % 360;
const within = (t: number, spans: number[][], pad: number) => spans.some(([a, b]) => t >= a - pad && t <= b + pad);

export type Lane = { length: number; stop: 'wall' | 'lip' | 'open' };

export const ring = {
  centre: new Vector3(cx, 0, cz),
  /** Slide away from the blow, turning along the ring when backed against a wall. */
  retreat(pos: Vector3, player: Vector3) {
    const away = pos.clone().sub(player).setY(0).normalize();
    const best = new Vector3();
    let score = 0;
    for (const angle of [0, 30, -30, 60, -60, 89, -89]) {
      const dir = away.clone().applyAxisAngle(new Vector3(0, 1, 0), MathUtils.degToRad(angle));
      const distance = this.lane(pos, dir, 9).length;
      const value = distance * (1 + dir.dot(away) * 0.5);
      if (value > score) { best.copy(dir).multiplyScalar(distance); score = value; }
    }
    return best;
  },
  /** which way to walk; `stand` holds it at that distance from the wheel, for a run-up */
  pursuit(pos: Vector3, goal: Vector3, stand?: number) {
    const x = pos.x - cx,
      z = pos.z - cz,
      a = Math.atan2(z, x);
    const dx = goal.x - cx,
      dz = goal.z - cz,
      b = Math.atan2(dz, dx);
    const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const ahead = a + MathUtils.clamp(turn, -0.32, 0.32);
    const radius = Math.abs(turn) > 0.42 ? 21 : (stand ?? MathUtils.clamp(Math.hypot(dx, dz), 16.6, 25.6));
    return new Vector3(Math.cos(ahead) * radius - x, 0, Math.sin(ahead) * radius - z);
  },
  // A body parked outside the ring (including the bay entrance) can always move back in.
  limit(pos: Vector3, step: Vector3) {
    const r = Math.hypot(pos.x - cx, pos.z - cz);
    const next = Math.hypot(pos.x + step.x - cx, pos.z + step.z - cz);
    if (next < Math.min(r, 16.1) || next > Math.max(r, 26.1)) step.x = step.z = 0;
  },
  /** where someone running round the ring will be: along the curve, since that is how the room makes you run */
  ahead(pos: Vector3, vel: Vector3, time: number) {
    const x = pos.x - cx,
      z = pos.z - cz,
      r = Math.max(1, Math.hypot(x, z));
    const k = Math.min(1, 11 / Math.max(0.01, Math.hypot(vel.x, vel.z))); // a dash doesn't last
    const out = ((vel.x * x + vel.z * z) / r) * k,
      round = ((vel.z * x - vel.x * z) / r) * k;
    const to = Math.atan2(z, x) + (round / r) * time,
      far = r > 14 ? MathUtils.clamp(r + out * time * 0.6, 14, Math.max(r, 29)) : r;
    return new Vector3(cx + Math.cos(to) * far, pos.y, cz + Math.sin(to) * far);
  },
  /** how far a straight charge gets, and what ends it: something to crash into, the trench's lip, or nothing */
  lane(pos: Vector3, dir: Vector3, max: number): Lane {
    for (let s = 0.25; s <= max; s += 0.25) {
      const x = pos.x + dir.x * s - cx,
        z = pos.z + dir.z * s - cz,
        r = Math.hypot(x, z);
      const polar = angle(x, z),
        trench = polar < 212 || polar > 328;
      if (r < (trench ? 13.5 : 9) + BODY) return { length: s - 0.25, stop: trench ? 'lip' : 'wall' };
      const { d, t } = inset(x, z);
      const built = within(t, walks, 9 + 4) ? 4 : within(t, decks, 4) ? 5 : 0;
      if (d < built + BODY) return { length: s - 0.25, stop: 'wall' };
    }
    return { length: max, stop: 'open' };
  },
};
