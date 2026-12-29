import { Mesh, type BufferGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { crackBox, iceSheet, iceSlab, mergeIce, type Loop } from '../../render/ice-sheet';
import { lakeIce } from '../../render/materials/lake-ice';
import { refracts } from '../../render/scene-snapshot';
import { hash, Part } from '../kit/paint';
import { fringe, rime } from '../kit/ice';
import { channel, feet, WATERLINE as y } from './layout';

export function fallenLid(b: LevelBuilder) {
  const pieces: BufferGeometry[] = [], frost = new Part();
  for (const side of ['left', 'right'] as const) {
    const sign = side === 'left' ? 1 : -1;
    const ribs = channel.filter(r => y - r.y > 2.3);
    for (let i = 1; i < ribs.length; i++) {
      const a = ribs[i - 1], c = ribs[i], seed = i * 17 + sign;
      const [x, z] = a[side], dx = c[side][0] - x, dz = c[side][1] - z;
      const edge: Loop = [];
      for (let j = 0; j <= 6; j++) {
        const t = j / 6, w = (0.32 + hash(seed) ** 2 * 0.74 + hash(seed, j) * 0.37)
          * Math.min(1, (y - a.y - (c.y - a.y) * t - 2.3) * 1.5);
        edge.push([x + dx * t + sign * w, z + dz * t]);
      }
      const outline = [a[side], ...edge, c[side]];
      const sheet = iceSheet({ outline, y, thickness: 0.16, depthAt: () => 0.24, detail: 0.42,
        frost: [{ line: outline, reach: 0.32, amount: 0.86 }], stressAt: () => 0.58 });
      pieces.push(sheet.top, sheet.under);
      // The crust wraps the torn face. Follow the wall locally even where the bend reverses.
      for (let j = 1; j < edge.length; j++) {
        const u = feet(edge[j - 1], y - 0.08), v = feet(edge[j], y - 0.08);
        rime(frost, u, v, { r: 0.102, seed: seed + j, cover: 1, needles: 0 });
        if (i < ribs.length - 2 && hash(seed, j) > 0.57)
          fringe(frost, u, v, { max: 0.48, seed: seed + j, density: 12 });
      }
      rime(frost, feet(a[side], y + 0.06), feet(c[side], y + 0.06), { r: 0.15, seed, needles: 2 });
      if (a.y !== c.y || (i > 5 && hash(seed, 27) < 0.42) || i === 1) continue;
      const width = Math.min(1.95, (a.right[0] - a.left[0]) * 0.18);
      const { slabs } = crackBox(0, 0, width, dz, [1, 2], seed + 300);
      for (const [k, slab] of slabs.entries()) {
        const g = iceSlab(slab, 0, 0.16, 0.29, seed + k);
        // Tall edge leans into the wall. Sink the lowest corner into the deck.
        const tilt = 0.12 + hash(seed, k) ** 2 * 0.77;
        g.rotateZ(-sign * tilt);
        g.computeBoundingBox();
        g.translate(x + dx * slab.centre[1] / dz + (sign < 0 ? -width * Math.cos(tilt) : 0), a.y - g.boundingBox!.min.y - 0.055, z);
        pieces.push(g);
      }
    }
  }
  frost.place(b, [0, 0, 0], 0, { shadow: false });
  const lid = refracts(new Mesh(mergeIce(pieces), lakeIce({ deep: 0x153345, pale: 0x6996b4, below: 0x213949, milk: 0.34 })));
  lid.name = 'Broken quench ice';
  b.live(lid, [3, y, -46]);
}
