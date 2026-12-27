import { Vector3, MathUtils } from 'three';
import { wheel } from './layout';

// The loader stays on level steel. Follow the shorter arc until the last few metres,
// when it squares up to the edge. Never steer directly at a player across the pit.
const [cx, cz] = wheel(0, 0);
export const ring = {
  centre: new Vector3(cx, 0, cz),
  pursuit(pos: Vector3, goal: Vector3) {
    const x = pos.x - cx,
      z = pos.z - cz,
      a = Math.atan2(z, x);
    const dx = goal.x - cx,
      dz = goal.z - cz,
      b = Math.atan2(dz, dx);
    const angle = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const ahead = a + MathUtils.clamp(angle, -0.32, 0.32);
    const radius = Math.abs(angle) > 0.42 ? 21 : MathUtils.clamp(Math.hypot(dx, dz), 16.6, 25.6);
    return new Vector3(Math.cos(ahead) * radius - x, 0, Math.sin(ahead) * radius - z);
  },
  // Brake a straight charge before a foot can run off the ring. A body parked
  // outside it (including the bay entrance) can always move back in.
  limit(pos: Vector3, step: Vector3) {
    const r = Math.hypot(pos.x - cx, pos.z - cz);
    const next = Math.hypot(pos.x + step.x - cx, pos.z + step.z - cz);
    if (next < Math.min(r, 16.1) || next > Math.max(r, 26.1)) step.x = step.z = 0;
  },
};
