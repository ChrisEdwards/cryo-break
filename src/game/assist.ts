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
