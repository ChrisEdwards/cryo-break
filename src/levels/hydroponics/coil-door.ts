// The cold-store shutter between the Coil Vault and the Jacket Lane, dressed on both faces.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BufferGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { RING } from '../../render/materials/ring';
import { Part } from '../kit/paint';
import { hexBolt, panel } from '../kit/panels';
import { box, tube } from '../kit/shape';

/** A door leaf from ring paints, centred on its opening. */
export function laneDoor(w: number, h: number, t: number) {
  const p = new Part(), z = t / 2 - 0.05;
  p.add('castGrey', box(w - 0.02, h - 0.02, t - 0.1, 0.01), { slide: true, frost: 0.25 });
  for (const face of [0, Math.PI]) {
    const q = new Part(), W = w / 2 - 0.03, H = h / 2 - 0.03;
    // Three insulated slabs across, a deep belt with the pull bars at the middle, and a kick strip.
    [[-W, -W + 1.42], [-W + 1.46, W - 1.46], [W - 1.42, W]].forEach(([a, c], i) => {
      panel(q, i === 1 ? 'ribbed' : 'pressed', a!, c!, 0.2, H, z - 0.03, { paint: i === 1 ? 'white' : 'aluminium', metal: 'stainless', frost: 0.32, seed: i + 1 });
      panel(q, 'plain', a!, c!, -H + 0.3, -0.16, z - 0.03, { paint: i === 1 ? 'aluminium' : 'white', metal: 'stainless', frost: 0.42, seed: i + 5 });
    });
    q.add('stainless', box(2 * W, 0.28, 0.035, 0.008, { open: ['-z'] }).translate(0, -H + 0.14, z + 0.008), { slide: true, frost: 0.6 });
    q.add('aluminiumDark', box(2 * W, 0.32, 0.04, 0.012, { open: ['-z'] }).translate(0, 0.02, z + 0.012), { slide: true, frost: 0.3 });
    for (const s of [-1, 1]) {
      q.add('amber', tube([[s * 0.34, 0.02, z + 0.035], [s * 0.34, 0.02, z + 0.044], [s * 1.3, 0.02, z + 0.044], [s * 1.3, 0.02, z + 0.035]], 0.014, 8), {});
      for (const x of [0.16, 1.7, 2.2]) for (const y of [-0.08, 0.12]) q.add('stainless', hexBolt(0.018).translate(s * x, y, z + 0.032), {});
    }
    p.merge(q, 0, 0, 0, face);
  }
  const pieces: BufferGeometry[] = [];
  p.place({ geo: (mat: string, g: BufferGeometry) => { if (mat === RING) pieces.push(g.index ? g.toNonIndexed() : g); }, derive() {} } as unknown as LevelBuilder, [0, 0, 0]);
  return { mat: RING, geometry: mergeGeometries(pieces)! };
}
