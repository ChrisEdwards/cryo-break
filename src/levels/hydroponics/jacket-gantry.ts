// The gantry from outside, hung in the corner of the Tower Hall: ribbed sheet on a steel cradle, carried back to the hull
// on two struts. The hall is at its budget, so this is one material and stays in one cell of it.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { GANTRY, GANTRY_ROOF, GANTRY_WALLS, LANE_FLOOR, LANE_HALL_ENTRY, LANE_HALL_PORTAL } from './jacket-layout';
import { fringe, rime } from '../kit/ice';
import { bulkhead, JADE } from '../kit/fixtures';
import { Part, type Paint } from '../kit/paint';
import { hexBolt, panel } from '../kit/panels';
import { box, plate, rod, type V2 } from '../kit/shape';

const BOTTOM = LANE_FLOOR - 0.45, TOP = GANTRY_ROOF + 0.35, HEIGHT = TOP - BOTTOM;
/** The cradle's outline, without the two corners that go into the hull. */
const SHELL: Outline = GANTRY.filter((_, i) => i !== 4 && i !== 5);
const coat = { slide: true as const, frost: 0.1 };

/** An I-beam from a to c, `w` across the flanges and `d` deep, standing up. */
function joist(p: Part, a: V3, c: V3, w: number, d: number, paint: Paint) {
  const A = new THREE.Vector3(...a), x = new THREE.Vector3(...c).sub(A), l = x.length(), side = x.clone().normalize().cross(new THREE.Vector3(0, 1, 0)).normalize(), up = side.clone().cross(x.normalize()), q = new Part();
  for (const k of [-1, 1]) q.add(paint, box(l, 0.022, w, 0.004).translate(l / 2, k * (d / 2 - 0.011), 0), coat);
  q.add(paint, box(l, d - 0.044, 0.018, 0.003).translate(l / 2, 0, 0), coat);
  p.mergeAt(q, new THREE.Matrix4().makeBasis(x, up, side).setPosition(A));
}

export function dressGantry(b: LevelBuilder) {
  const p = new Part(), mid = GANTRY.reduce(([x, z], [px, pz]) => [x + px / GANTRY.length, z + pz / GANTRY.length], [0, 0]);
  for (const i of GANTRY_WALLS) {
    let a = GANTRY[i]!, c = GANTRY[(i + 1) % GANTRY.length]!;
    // Read from outside, x to the right and z out of the wall.
    if ((c[1] - a[1]) * (a[0] - mid[0]) - (c[0] - a[0]) * (a[1] - mid[1]) > 0) [a, c] = [c, a];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]), x = new THREE.Vector3((c[0] - a[0]) / l, 0, (c[1] - a[1]) / l), z = new THREE.Vector3(-x.z, 0, x.x), q = new Part();
    const n = Math.max(1, Math.round(l / 1.45)), step = l / n, face = 0.275;
    q.add('charcoal', box(l + 0.16, HEIGHT, 0.03, 0.004, { open: ['-z'] }).translate(l / 2, HEIGHT / 2, face - 0.012), { shadow: true });
    for (let k = 0; k < n; k++) {
      const x0 = k * step + 0.05, x1 = (k + 1) * step - 0.05, o = { metal: 'stainless' as const, frost: 0.1, seed: i * 7 + k };
      panel(q, 'ribbed', x0, x1, 1.2, HEIGHT - 0.3, face, { ...o, paint: 'galv' });
      panel(q, 'plain', x0, x1, 0.36, 1.16, face, { ...o, paint: 'galvDark', seed: i + k * 3 });
    }
    for (let k = 0; k <= n; k++) {
      const at = Math.min(l - 0.02, Math.max(0.02, k * step));
      q.add('aluminiumDark', box(0.1, HEIGHT - 0.5, 0.13, 0.006, { open: ['-z'] }).translate(at, HEIGHT / 2, face + 0.055), coat);
      for (let y = 0.5; y < HEIGHT - 0.3; y += 0.62) q.add('stainless', hexBolt(0.02).translate(at, y, face + 0.12), {});
    }
    // Head and foot: a folded cap that has caught the frost, and the cradle's own channel.
    q.add('aluminiumDark', box(l + 0.3, 0.26, 0.2, 0.012, { open: ['-z'] }).translate(l / 2, HEIGHT - 0.13, face + 0.08), coat);
    q.add('aluminiumDark', box(l + 0.3, 0.05, 0.26, 0.008, { open: ['-z'] }).translate(l / 2, 0.03, face + 0.09), coat).add('aluminiumDark', box(l + 0.3, 0.05, 0.26, 0.008, { open: ['-z'] }).translate(l / 2, 0.31, face + 0.09), coat);
    q.add('steelDark', box(l + 0.2, 0.24, 0.05, 0.004, { open: ['-z'] }).translate(l / 2, 0.17, face + 0.03), coat);
    rime(q, [0, HEIGHT + 0.005, face + 0.1], [l, HEIGHT + 0.005, face + 0.1], { r: 0.03, seed: i, cover: 0.7, needles: 4 });
    fringe(q, [0.05, 0.004, face + 0.2], [l - 0.05, 0.004, face + 0.2], { max: 0.4, seed: i * 3 + 1, cover: 0.45, far: true });
    if (i === 0 || i === 1) q.decal({ kind: 'stencil', text: i ? 'JACKET LANE' : 'NO LIFTING', size: i ? 0.25 : 0.15, color: 0xc9cdc6, worn: 0.4 }, (Math.floor(n / 2) + 0.5) * step, 0.76, face + 0.052);
    p.mergeAt(q, new THREE.Matrix4().makeBasis(x, new THREE.Vector3(0, 1, 0), z).setPosition(a[0], BOTTOM, a[1]));
  }
  underside(p);
  overDoor(p);
  p.place(b, [0, 0, 0]);
}

/** What you see from the hall's floor: a soffit on joists, and one lamp somebody left on. */
function underside(p: Part) {
  const y = BOTTOM - 0.02, flat: V2[] = SHELL.map(([x, z]): V2 => [x, z]);
  p.add('galvDark', plate(flat, 0.03, { c: 0.002 }).rotateX(Math.PI / 2).translate(0, y, 0), { ...coat, shade: 0.9 });
  // Joists cross it square to the run toward the hull, cut to the outline.
  const hits = (z: number) => { const xs: number[] = []; SHELL.forEach(([ax, az], i) => { const [cx, cz] = SHELL[(i + 1) % SHELL.length]!; if ((az - z) * (cz - z) < 0) xs.push(ax + (cx - ax) * (z - az) / (cz - az)); }); return xs.sort((m, n) => m - n); };
  for (let z = -89.7; z < -81.5; z += 0.95) { const [x0, x1] = hits(z); if (x1 !== undefined && x1 - x0! > 0.6) joist(p, [x0! - 0.2, y - 0.13, z], [x1 + 0.2, y - 0.13, z], 0.13, 0.2, 'aluminiumDark'); }
  // Two mains and the struts' cross-heads run the other way, below the joists.
  joist(p, [68.3, y - 0.36, -89.6], [71.4, y - 0.36, -81.8], 0.18, 0.26, 'steelDark');
  joist(p, [70.4, y - 0.36, -88.9], [72.7, y - 0.36, -82.4], 0.18, 0.26, 'steelDark');
  const line = (paint: Paint, x: number, r: number) => { const a = new THREE.Vector3(x - 0.24, y - 0.34, -90), c = new THREE.Vector3(x + 2.76, y - 0.34, -80.2), l = a.distanceTo(c); p.add(paint, rod(r, l, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize())).translate(a.x, a.y, a.z), coat); };
  line('pvcWhite', 69.15, 0.07); line('pvcTeal', 69.35, 0.04); line('copper', 69.47, 0.02);
  fringe(p, [68.4, y - 0.49, -89.3], [71.2, y - 0.49, -82.3], { max: 0.5, seed: 5, cover: 0.5, far: true });
  for (const [x, z] of [[71.6, -86.4], [69.9, -88.3], [71.9, -83.6]] as const) p.merge(bulkhead({ color: JADE, strength: 2.4, wash: [0.55, 1.5] }, 0.16), x, y - 0.03, z, 0, Math.PI / 2);
}

/** The bulkhead over the lane's door. The leaf slides up in front of it, so nothing here stands more than a hand proud. */
function overDoor(p: Part) {
  const [x, y] = LANE_HALL_ENTRY, { h } = LANE_HALL_PORTAL, q = new Part(), top = y + 6.86, low = y + h + 0.42, W = 2.52, n = 4, face = 0.002;
  for (let k = 0; k < n; k++) {
    const x0 = -W + k * W * 2 / n + 0.02, x1 = -W + (k + 1) * W * 2 / n - 0.02;
    panel(q, k % 3 ? 'plain' : 'pressed', x0, x1, low, low + 1.15, face, { paint: 'galvDark', metal: 'stainless', frost: 0.1, seed: k + 40 });
    panel(q, 'ribbed', x0, x1, low + 1.19, top, face, { paint: 'galv', metal: 'stainless', frost: 0.12, seed: k + 50 });
  }
  q.decal({ kind: 'stencil', text: 'JACKET LANE', size: 0.36, color: 0xd6dad2, worn: 0.25 }, 0, low + 0.58, 0.056);
  rime(q, [-W, top + 0.24, 0.04], [W, top + 0.24, 0.04], { r: 0.035, seed: 9, cover: 0.8, needles: 4 });
  // Its back, seen from the floor beside the drum.
  const r = new Part();
  for (let k = 0; k < n; k++) panel(r, 'ribbed', -W + k * W * 2 / n + 0.02, -W + (k + 1) * W * 2 / n - 0.02, GANTRY_ROOF + 0.5, top, face, { paint: 'galvDark', metal: 'stainless', frost: 0.1, seed: k + 60, far: true });
  p.merge(q, x + 0.22, 0, -90.455, Math.PI); p.merge(r, x + 0.22, 0, -90.145);
}
