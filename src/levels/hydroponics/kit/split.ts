// A room that is one long mesh is drawn, and shadowed, whole from everywhere in it. Cut it up by place and the camera
// and each lamp only pay for the stretch they can see.
import * as THREE from 'three';
import type { LevelBuilder } from '../../../game/level';
import { Tiered } from '../../../render/tiers';

/** Run `build`, sending every triangle it draws to a batch of its own region. `region` names the place a triangle's
 * middle is in: three or four regions a room, each about as wide as the room is, is plenty. */
export function byRegion(b: LevelBuilder, region: (x: number, z: number) => string, build: () => void) {
  const geo = b.geo;
  b.geo = (mat, g, o) => {
    // A kit shape is culled by its own cells, and cutting it up would lose its coarse version (render/tiers.ts).
    if (g instanceof Tiered) return geo.call(b, mat, g, o);
    const flat = g.index ? g.toNonIndexed() : g, at = flat.getAttribute('position'), lots = new Map<string, number[]>();
    for (let i = 0; i < at.count; i += 3) {
      const key = region((at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3);
      let lot = lots.get(key); if (!lot) lots.set(key, (lot = [])); lot.push(i);
    }
    for (const [key, list] of lots) {
      const part = lots.size === 1 ? flat : new THREE.BufferGeometry();
      if (part !== flat) {
        for (const [name, a] of Object.entries(flat.attributes)) {
          const n = a.itemSize * 3, from = a.array, to = new (from.constructor as new (n: number) => THREE.TypedArray)(list.length * n);
          list.forEach((i, k) => { for (let j = 0; j < n; j++) to[k * n + j] = from[i * a.itemSize + j]!; });
          part.setAttribute(name, new THREE.BufferAttribute(to, a.itemSize, a.normalized));
        }
        part.userData = { ...flat.userData };
      }
      geo.call(b, mat, part, { ...o, batch: `${o?.batch ?? ''}@${key}` });
    }
  };
  try { build(); } finally { b.geo = geo; }
}
