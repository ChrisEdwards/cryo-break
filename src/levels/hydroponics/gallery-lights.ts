// The lane's own light: cool panels between the frames, one of them warm where people used to stop, and amber round the
// bend to say which way is on. Everything else that glows (feet of the rack, tanks, grow strips) is painted on.
import * as THREE from 'three';
import { BEAM_FOOT } from './gallery-ceiling';
import { FRAMES, OUTER } from './gallery-lane';
import { AMBER, bulkhead, panelLight } from '../kit/fixtures';
import { fringe } from '../kit/ice';
import { Part } from '../kit/paint';
import { box } from '../kit/shape';
import { onSurface } from '../kit/surface';

const COOL = 0xe2efee, WARM = 0xffe3c0;

/** A panel slung between frame i and the next, `u` of the way across from the pipes. */
function overLane(p: Part, i: number, u: number, color: number, lamp?: [number, number], o: { strength?: number; wide?: number } = {}) {
  const a = FRAMES[i]!, c = FRAMES[i + 1]!, l = a.across(u, 0), r = c.across(u, 0), across = new THREE.Vector3(...a.across(1, 0)).sub(new THREE.Vector3(...a.across(0, 0))).normalize(), wide = o.wide ?? 1.5;
  const q = new Part(), y = BEAM_FOOT + 0.045;
  q.add('aluminiumDark', box(wide + 0.18, 0.44, 0.16, 0.02).translate(0, 0, -0.078), { slide: true, frost: 0.36 });
  for (const s of [-1, 1]) q.add('galv', box(0.05, 0.5, 0.05, 0.005).translate(s * wide * 0.34, 0, -0.17), { frost: 0.35 });
  q.merge(panelLight(wide, 0.26, { color, strength: o.strength ?? 2.3, frost: 0.22 }));
  // The lamp burns well under its lens: any nearer and it would only light the ceiling.
  if (lamp) q.lamp(0, 0, 0.85, color, ...lamp);
  const z = new THREE.Vector3(0, -1, 0), m = new THREE.Matrix4().makeBasis(across, z.clone().cross(across), z).setPosition((l[0] + r[0]) / 2, y, (l[2] + r[2]) / 2);
  p.mergeAt(q, m);
  const e = new THREE.Vector3((l[0] + r[0]) / 2, y - 0.03, (l[2] + r[2]) / 2), w = across.multiplyScalar(wide / 2);
  fringe(p, [e.x - w.x, e.y, e.z - w.z], [e.x + w.x, e.y, e.z + w.z], { max: 0.13, cover: 0.35, density: 8, seed: i + u });
}

export function galleryLights(p: Part) {
  overLane(p, 1, 0.5, COOL, [20, 9]);
  overLane(p, 4, 0.45, COOL, [22, 9.5]);
  overLane(p, 7, 0.52, WARM, [34, 11.5]);
  overLane(p, 9, 0.5, COOL, [22, 10]);
  overLane(p, 12, 0.7, COOL, undefined, { strength: 1.6 });
  overLane(p, 15, 0.74, WARM, [34, 12]);
  overLane(p, 18, 0.72, COOL, [30, 12]);
  overLane(p, 21, 0.5, COOL, undefined, { strength: 0.3 });
  overLane(p, 23, 0.46, COOL, [22, 9.5]);
  overLane(p, 25, 0.5, WARM, [24, 9]);
  // Amber at the mouths of the bay, on the frames you see round the bend.
  const lit = (side: typeof OUTER, s: number, t: number, lift: number, lamp?: [number, number]) => p.mergeAt(bulkhead({ color: 0xff8d24, strength: 1.6, frost: 0.15, lamp, wash: [0.8, 0.5] }, 0.13), onSurface(side.face, s, t, lift));
  lit(OUTER, FRAMES[11]!.outer, 2.14, 0.035, [22, 8.5]);
  lit(OUTER, FRAMES[22]!.outer, 2.14, 0.035, [18, 8]);
  lit(OUTER, FRAMES[1]!.outer, 2.14, 0.035);
}
