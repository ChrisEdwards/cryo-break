// Where the gallery meets the Tool Crib: a store loft hung off the wall over the way through, and under it the shift's corner:
// lockers, coats and boots, a trough to wash at, the clock they stamped. Everything stands inside the blockout's colliders or in the
// dead corner beside the route.
import { BoxGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { fringe } from '../kit/ice';
import { collidersOnly, hash, Part, type Paint } from '../kit/paint';
import { foundryRail } from '../kit/foundry-fittings';
import { hexBolt, stud } from '../kit/panels';
import { ball, box, Faces, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { reflector } from './dispatch-shift';
import { coat } from './heat-coat';
import { nightShift } from './loft-hideaway';

const { PI, sin, cos, hypot, atan2 } = Math;
const DECK = 2;
/** The loft: its floor 3 to 3.35 m over the gallery's, from the wall out to the two girders. */
const L = { x0: -75, x1: -63.2, z0: 10.82, z1: 16.67, low: 5, top: 5.36 } as const;
/** The deck you stand on, and its collider's top. */
const FLOOR = 5.352;
/** Crates kept up here: x, z, width, height, depth, turn, seed. The row along the girder hides what is behind it. */
const CRATES = [[-64.4, 15.6, 1.0, 0.72, 0.8, 0.08, 1], [-64.5, 14.25, 0.86, 0.95, 0.94, -0.12, 2], [-64.45, 12.75, 1.1, 0.78, 1.0, PI / 2 + 0.06, 8], [-70.1, 15.7, 1.3, 0.6, 0.8, 0, 4], [-73.6, 15.5, 1.1, 0.85, 0.9, 0.05, 5], [-72.1, 15.6, 0.9, 0.55, 0.8, -0.1, 7]] as const;
/** The gap in the rail where the hoist set loads down, in line with the last rack. Its chain hangs from one post. */
const GAP = [-68.7, -66.4] as const;
const block = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, c = 0.005, wear = 1) => q.add(m, box(w, h, d, c).translate(x, y, z), { shade, wear });
const ring = (r: number, n = 14): V2[] => Array.from({ length: n }, (_, i): V2 => [r * cos((i / n) * PI * 2), r * sin((i / n) * PI * 2)]);

/** A built-up plate girder: x along it from 0, y about its middle. Web with lightening holes, angles, flanges, stiffeners, studs. */
function girder(long: number, tall: number, bay: number, blind = -1) {
  const q = new Part(), M: Paint = 'foundryOrange', h = tall / 2, n = Math.round(long / bay), step = long / n, hole = Math.min(0.17, h * 0.42);
  const holes = tall > 0.7 ? Array.from({ length: n }, (_, i) => i).filter((i) => i !== blind).map((i) => ring(hole).map(([x, y]): V2 => [x + (i + 0.5) * step, y])) : [];
  q.add(M, plate([[0.006, -h + 0.02], [long - 0.006, -h + 0.02], [long - 0.006, h - 0.02], [0.006, h - 0.02]], 0.02, { back: true, c: 0, holes }).translate(0, 0, 0.01), { shade: 0.62, wear: 0.4 });
  for (const s of [-1, 1]) {
    block(q, M, long / 2, s * (h - 0.016), 0, long, 0.032, 0.3, 0.86, 0.005);
    for (const f of [-1, 1]) {
      block(q, M, long / 2, s * (h - 0.066), f * 0.0175, long - 0.004, 0.106, 0.027, 0.78, 0.003);
      for (let x = 0.12; x < long; x += 0.24) q.add('steelDark', stud(0.014).rotateY(f > 0 ? 0 : PI).translate(x, s * (h - 0.08), f * 0.03), { shade: 0.7 });
    }
  }
  for (let i = 0; i <= n; i++) for (const f of [-1, 1]) {
    const x = Math.min(long - 0.02, Math.max(0.02, i * step));
    block(q, M, x, 0, f * 0.08, 0.018, tall - 0.04, 0.13, 0.72, 0.002);
    if (holes.length && i < n && i !== blind) q.add(M, turn([[hole, 0], [hole + 0.03, 0], [hole + 0.03, 0.012], [hole, 0.02], [hole, 0]], 18).rotateX(f > 0 ? PI / 2 : -PI / 2).translate(x + step / 2, 0, f * 0.01), { shade: 0.9 });
  }
  return q;
}

/** A guarded strip in a folded trough, lens down, centred: x along it. */
function trough(q: Part, long: number, color: number, power: number) {
  const f = new Faces(), a = long / 2, uv: [V2, V2, V2, V2] = [[0, 0], [long, 0], [long, 0.2], [0, 0.2]];
  // Outside, then the white lining that throws the light down.
  const side = (z0: number, y0: number, z1: number, y1: number, shade: number) => f.flat([-a, y0, z0], [a, y0, z0], [a, y1, z1], [-a, y1, z1], uv, shade);
  side(0.15, 0, 0.07, 0.13, 0.9); side(0.07, 0.13, -0.07, 0.13, 0.8); side(-0.07, 0.13, -0.15, 0, 0.9);
  q.add('hullBlack', f.build(), { wear: 1 });
  for (const s of [-1, 1]) q.add('hullBlack', plate(([[-0.15, 0], [0.15, 0], [0.07, 0.13], [-0.07, 0.13]] as V2[]), 0.012, { back: true, c: 0 }).rotateY((s * PI) / 2).translate(s * a, 0, 0), { shade: 0.9 });
  q.lens(box(long - 0.05, 0.03, 0.2, 0.01).translate(0, 0.02, 0), color, power);
  const n = Math.max(2, Math.round(long / 0.22));
  for (let i = 0; i <= n; i++) q.add('steel', tube([[-a + (long * i) / n, 0.02, -0.15], [-a + (long * i) / n, -0.03, -0.11], [-a + (long * i) / n, -0.03, 0.11], [-a + (long * i) / n, 0.02, 0.15]], 0.005, 5), { shade: 0.6 });
  for (const z of [-0.06, 0.06]) q.add('steel', rod(0.005, long, 5).rotateZ(PI / 2).translate(a, -0.033, z), { shade: 0.6 });
}

function loft(p: Part) {
  const wide = L.x1 - L.x0, deep = L.z1 - L.z0;
  // The deep girder over the way in, the lighter one along the rails' side, a channel closing the far edge.
  p.merge(girder(deep + 0.1, 1, 0.74, 1), L.x1, 4.89, L.z1 + 0.06, PI / 2);
  p.merge(girder(wide - 0.16, 0.5, 1.18), L.x0, 5.15, L.z1);
  block(p, 'hullBlack', L.x0, 5.16, (L.z0 + L.z1) / 2, 0.03, 0.42, deep - 0.05, 1); for (const y of [4.965, 5.355]) block(p, 'hullBlack', L.x0 + 0.05, y, (L.z0 + L.z1) / 2, 0.13, 0.024, deep - 0.05, 1.1);
  // Joists from the wall to the outer girder, each on a cleat; troughed sheet over them.
  for (let i = 1; i < 8; i++) {
    const x = L.x0 + (wide * i) / 8, z = (L.z0 + L.z1) / 2;
    block(p, 'hullBlack', x, 5.0, z, 0.02, 0.17, deep - 0.1, 1.2, 0); for (const y of [4.912, 5.085]) block(p, 'hullBlack', x, y, z, 0.14, 0.018, deep - 0.1, 1.5, 0.003);
    block(p, 'hullBlack', x, 4.9, L.z0 + 0.07, 0.22, 0.05, 0.2, 1.3); for (const s of [-1, 1]) { block(p, 'steelDark', x + s * 0.05, 5, L.z1 - 0.09, 0.08, 0.14, 0.014, 1.2, 0.002); p.add('steel', hexBolt(0.014).rotateY(PI).translate(x + s * 0.055, 5, L.z1 - 0.1), { shade: 0.7 }); }
  }
  block(p, 'hullBlack', (L.x0 + L.x1) / 2, 5.0, L.z0 + 0.02, wide, 0.2, 0.03, 1.1); 
  const sheet = new Faces(), pitch = 0.3, n = Math.floor(deep / pitch);
  for (let i = 0; i < n; i++) {
    const z = L.z0 + 0.03 + i * pitch, lo = 5.1, hi = 5.17;
    const step: V2[] = [[0, lo], [0.13, lo], [0.16, hi], [0.27, hi], [0.3, lo]];
    for (let k = 0; k < 4; k++) {
      const [a, ya] = step[k]!, [c, yc] = step[k + 1]!;
      sheet.flat([L.x0 + 0.02, ya, z + a], [L.x1 - 0.02, ya, z + a], [L.x1 - 0.02, yc, z + c], [L.x0 + 0.02, yc, z + c], [[0, z + a], [wide, z + a], [wide, z + c], [0, z + c]], [0.75, 0.62, 0.75, 0.62][k]);
    }
  }
  p.add('galvDark', sheet.build(), { wear: 0.8 });
  block(p, 'hullBlack', (L.x0 + L.x1) / 2, L.top - 0.024, (L.z0 + L.z1) / 2, wide - 0.1, 0.03, deep - 0.12, 1, 0);
  // Stays back to the wall: nothing stands on the floor the trolleys cross.
  for (const x of [L.x0 + 0.3, -69, L.x1 - 0.18]) {
    const a: V3 = [x, 9.05, L.z0 + 0.12], c: V3 = [x, L.top + 0.2, L.z1 - 0.12], l = hypot(c[1] - a[1], c[2] - a[2]), tilt = atan2(a[1] - c[1], c[2] - a[2]), at = (t: number): V3 => [x, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
    p.add('steelDark', tube([a, c], 0.024, 10), { shade: 1 });
    const turnbuckle = new Part(); for (const s of [-1, 1]) turnbuckle.add('steel', box(0.018, 0.02, 0.34, 0.004).translate(s * 0.042, 0, 0), { shade: 0.8 }); for (const s of [-1, 1]) turnbuckle.add('steel', rod(0.045, 0.05, 6).rotateX(PI / 2).translate(0, 0, s * 0.17 - 0.025), { shade: 0.75 });
    p.merge(turnbuckle, ...at(0.72), 0, tilt);
    for (const [q, s] of [[a, -1], [c, 1]] as const) { for (const e of [-1, 1]) p.add('steelDark', box(0.016, 0.13, 0.24, 0.01).rotateX(tilt).translate(q[0] + e * 0.034, q[1], q[2] - s * 0.04), { shade: 1.1 }); p.add('steel', rod(0.022, 0.11, 8).rotateZ(PI / 2).translate(q[0] + 0.055, q[1], q[2]), { shade: 0.8 }); }
    block(p, 'hullBlack', x, 9.05, L.z0 + 0.0, 0.42, 0.5, 0.05, 1.1); for (const u of [-0.15, 0.15]) for (const v of [-0.18, 0.18]) p.add('steel', hexBolt(0.022).translate(x + u, 9.05 + v, L.z0 + 0.025), { shade: 0.75 });
    block(p, 'foundryOrange', x, L.top + 0.09, L.z1 - 0.1, 0.05, 0.22, 0.26, 0.8);
  }
  // Rails on the two open edges, a chained gap where the hoist sets loads down.
  for (const [x, long] of [[L.x0 + 0.1, GAP[0] - L.x0 - 0.1], [GAP[1], L.x1 - 0.1 - GAP[1]]] as const) p.merge(foundryRail(long), x, L.top + 0.06, L.z1 - 0.02);
  p.merge(foundryRail(deep - 0.4), L.x1, L.top + 0.06, L.z1 - 0.1, PI / 2);
  for (const [y, long] of [[1.02, 0.94], [0.55, 0.5]] as const) {
    // Unhooked and left: every other link seen edge on, a snap hook at the end.
    const n = Math.round(long / 0.052), x = GAP[1] - 0.07;
    for (let k = 0; k < n; k++) p.add('steel', tube(Array.from({ length: 11 }, (_, i): V3 => [0.014 * cos((i * PI) / 5), 0.034 * sin((i * PI) / 5), 0]), 0.0058, 5).rotateY((k * PI) / 2 + 0.3).translate(x - 0.02 * sin(k * 0.25), L.top + 0.06 + y - 0.03 - k * 0.052, L.z1 - 0.02), { wear: 1.3 });
    p.add('steel', tube([[GAP[0], L.top + 0.06 + y, L.z1 - 0.02], [GAP[0] + 0.1, L.top + 0.06 + y, L.z1 - 0.02], [GAP[0] + 0.12, L.top + 0.03 + y, L.z1 - 0.02]], 0.007, 6));
  }
  // What is kept up there: patterns' crates, a tarpaulin roll, drums, a coil of rope on a peg.
  const crate = (x: number, z: number, w: number, h: number, d: number, yaw: number, seed: number) => {
    const q = new Part(); block(q, 'storeTimber', 0, h / 2, 0, w, h, d, 0.5 + 0.15 * hash(seed, 1), 0.006, 0.6);
    for (const f of [-1, 1]) { for (const y of [0.05, h - 0.05]) block(q, 'storeTimber', 0, y, f * (d / 2 + 0.012), w + 0.03, 0.1, 0.024, 0.75); for (const e of [-1, 1]) block(q, 'storeTimber', e * (w / 2 - 0.045), h / 2, f * (d / 2 + 0.014), 0.09, h - 0.2, 0.022, 0.7); }
    for (const e of [-1, 1]) for (const y of [0.05, h - 0.05]) block(q, 'storeTimber', e * (w / 2 + 0.012), y, 0, 0.024, 0.1, d, 0.7);
    p.merge(q, x, FLOOR, z, yaw);
  };
  for (const c of CRATES) crate(c[0], c[1], c[2], c[3], c[4], c[5], c[6]);
  // One small one on another's lid.
  { const q = new Part(); block(q, 'storeTimber', 0, 0.2, 0, 0.6, 0.38, 0.46, 0.6, 0.006, 0.8); for (const f of [-1, 1]) for (const y of [0.05, 0.35]) block(q, 'storeTimber', 0, y, f * 0.24, 0.62, 0.08, 0.02, 0.75); p.merge(q, -64.35, FLOOR + 0.79, 15.62, 0.3); }
  p.add('olive', tube([[-71.2, FLOOR + 0.2, 14.5], [-73.5, FLOOR + 0.2, 14.85]], 0.2, 14, { caps: true }), { shade: 0.6 });
  for (const t of [0.2, 0.75]) p.add('leatherDark', turn([[0.202, -0.025], [0.209, -0.02], [0.209, 0.02], [0.202, 0.025]], 16).rotateZ(PI / 2).rotateY(0.15).translate(-71.2 - 2.3 * t, FLOOR + 0.2, 14.5 + 0.35 * t));
  for (const [x, z] of [[-65.9, 13.6], [-65.5, 13.0]] as const) p.add('foundryBlue', turn([[0, 0], [0.28, 0], [0.29, 0.02], [0.28, 0.04], [0.28, 0.28], [0.293, 0.3], [0.28, 0.32], [0.28, 0.58], [0.293, 0.6], [0.28, 0.62], [0.28, 0.85], [0.29, 0.88], [0.26, 0.88], [0.26, 0.86], [0, 0.86]], 22).translate(x, L.top + 0.03, z), { shade: 1.2, wear: 1.2 });
  // Posts by the wall: rolled section on a cast foot, struck at bumper height.
  for (const x of [L.x0, L.x1 - 0.2]) {
    for (const s of [-1, 1]) block(p, 'hullBlack', x + s * 0.155, 3.46, 10.98, 0.026, 2.92, 0.26, 1.1); block(p, 'hullBlack', x, 3.46, 10.98, 0.3, 2.92, 0.022, 0.9, 0);
    block(p, 'castDark', x, 2.05, 10.99, 0.42, 0.1, 0.34, 0.9, 0.014); for (const s of [-1, 1]) p.add('steel', hexBolt(0.024).rotateX(-PI / 2).translate(x + s * 0.17, 2.1, 11.12), { shade: 0.7 });
    block(p, 'hullBlack', x, 4.93, 11, 0.44, 0.03, 0.34, 1.2); for (const s of [-1, 1]) p.decal({ kind: 'hazard', w: 0.62, h: 0.07 }, x + s * 0.155, 2.62, 11.11, 0, 0, PI / 2);
    for (const s of [-1, 1]) p.add('foundryOrange', plate(([[0, 0], [0, -0.4], [0.05, -0.4], [0.42, -0.04], [0.42, 0]] as V2[]).map(([a, c]): V2 => [s * a, c]), 0.016, { back: true, c: 0.002 }).translate(x + s * 0.17, 4.9, 11), { shade: 0.8 });
  }
  // The white strip that marks the way through, in three guarded lengths; one over the floor under the loft.
  for (const z of [12.05, 13.72, 15.39]) { const q = new Part(); trough(q, 1.5, 0xe6eeff, 2.6); p.merge(q, L.x1 + 0.17, 4.4, z, PI / 2, 0, 0); for (const e of [-0.55, 0.55]) block(p, 'hullBlack', L.x1 + 0.15, 4.56, z + e, 0.06, 0.2, 0.05, 1); }
  { const q = new Part(); trough(q, 2.2, 0xf2f4ff, 2.2); p.merge(q, -69, 4.86, 13.6, 0); for (const e of [-0.8, 0.8]) block(p, 'steelDark', -69 + e, 5.04, 13.6, 0.05, 0.12, 0.05, 1); }
  p.lamp(-62.8, 4.0, 13.8, 0xdfe8ff, 36, 13); p.lamp(-69, 3.9, 13.7, 0xe9edff, 44, 10);
  p.decal({ kind: 'plate', title: 'LOFT', lines: ['LOAD  500 KG / M²'], w: 0.56, h: 0.24 }, L.x1 + 0.013, 4.9, L.z1 + 0.06 - 1.5 * 0.743, PI / 2);
  for (const z of [11.6, 14.7]) p.decal({ kind: 'rust', w: 0.5, h: 0.72, seed: 3, strength: 0.7 }, L.x1 + 0.034, 4.92, z, PI / 2);
  // Cable from the wall to both lamps, clipped to a joist; the drain from the vault above, turned into the wall.
  p.add('rubber', tube([[-69.6, 4.84, 10.84], [-69.6, 4.84, 13.5], [-69.3, 4.95, 13.6]], 0.014, 6)); for (const z of [11.6, 12.6]) block(p, 'steel', -69.6, 4.85, z, 0.06, 0.03, 0.02, 0.7);
  p.add('galv', tube([[-71.6, 4.72, 10.72], [-71.6, 4.72, 11.2], [-71.7, 4.72, 11.4], [-74.4, 4.72, 11.4], [-74.8, 4.72, 11.4], [-74.95, 4.72, 11.2], [-74.95, 4.72, 10.7]], 0.075, 14), { shade: 0.6, wear: 0.8 });
  for (const x of [-72.6, -73.9]) { p.add('steelDark', turn([[0.078, -0.02], [0.088, -0.02], [0.088, 0.02], [0.078, 0.02]], 14).rotateZ(PI / 2).translate(x, 4.72, 11.4)); block(p, 'steelDark', x, 4.86, 11.4, 0.03, 0.14, 0.01, 1, 0); }
  fringe(p, [-74.6, 4.65, 11.4], [-71.9, 4.65, 11.4], { max: 0.24, cover: 0.45, seed: 31 });
}

/** Lockers in the partition that carries the loft's far corner, and the shift's board on its back. */
function lockers(p: Part) {
  const q = new Part(), n = 5, w = 0.57, deep = 0.32;
  // Local: x along, +z toward the way through. World z = 16.6 - z.
  for (const s of [-1, 1]) { block(q, 'hullBlack', s * 1.46, 1.5, 0, 0.09, 3.0, 0.3, 1.1); block(q, 'castDark', s * 1.46, 0.05, 0, 0.2, 0.1, 0.38, 0.9, 0.01); }
  block(q, 'hullBlack', 0, 2.95, 0, 3, 0.1, 0.3, 1.1); block(q, 'hullBlack', 0, 0.05, 0.0, 2.84, 0.1, 0.32, 0.8);
  block(q, 'hullBlack', 0, 1.06, -0.17, 2.84, 1.94, 0.02, 1.2, 0.002);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, open = i === 3, paint: Paint = i === 1 ? 'lockerBlue' : i === 4 ? 'coldSage' : 'coldSageDeep';
    for (const e of [-1, 1]) block(q, 'coldSageDeep', x + e * (w / 2 - 0.006), 1.06, 0.0, 0.012, 1.9, deep, 0.7, 0);
    block(q, 'coldSageDeep', x, 2.01, 0, w, 0.02, deep + 0.02, 0.8, 0.002); block(q, 'black', x, 1.05, -0.12, w - 0.03, 1.88, 0.02, 1, 0);
    const d = new Part(), dw = w - 0.03;
    d.add(paint, box(dw, 1.84, 0.02, 0.005).translate(dw / 2, 0, 0), { shade: 0.75 + 0.1 * hash(i, 3), wear: 1.6, slide: true });
    for (const y of [0.66, -0.78]) for (let j = 0; j < 5; j++) { block(d, 'black', dw / 2, y + j * 0.034, 0.011, 0.26, 0.012, 0.004, 1, 0); d.add(paint, box(0.27, 0.014, 0.02, 0.003).rotateX(0.5).translate(dw / 2, y + 0.012 + j * 0.034, 0.018), { shade: 0.8 }); }
    block(d, 'railSteel', dw - 0.07, 0.02, 0.022, 0.03, 0.14, 0.024, 0.8); for (const y of [-0.7, 0.7]) d.add('railSteel', rod(0.009, 0.09, 6).translate(0, y, 0.012));
    if (i !== 1) block(d, 'brass', dw / 2, 0.52, 0.012, 0.09, 0.04, 0.004, 0.8, 0.001);
    q.merge(d, x - dw / 2, 1.05, deep / 2 + 0.012, open ? -1.9 : i === 4 ? -0.09 : 0);
    if (open) { q.merge(coat(4, true), x, 1.72, 0.02); q.add('railSteel', rod(0.008, w - 0.03, 6).rotateZ(PI / 2).translate(x + w / 2 - 0.02, 1.78, 0.02)); for (const e of [-1, 1]) q.add('rubber', turn([[0.05, 0], [0.062, 0.02], [0.056, 0.1], [0.062, 0.3], [0.056, 0.3], [0.05, 0.12]], 12).scale(1, 1, 1.4).translate(x + e * 0.09, 0.11, 0.03), { shade: 0.8 }); }
  }
  // Kit on top: hard hats, a holdall, a roll of blankets; wire behind them.
  q.add('charcoal', plate([[-1.42, 2.05], [1.42, 2.05], [1.42, 2.9], [-1.42, 2.9]], 0.006, { back: true, c: 0 }).translate(0, 0, -0.14), { shade: 0.5 });
  for (const [x, m] of [[-1.12, 'foundryAmber'], [-0.8, 'whiteCool'], [0.62, 'foundryAmber']] as const) q.add(m, turn([[0.15, 0], [0.15, 0.008], [0.122, 0.014], [0.118, 0.07], [0.095, 0.12], [0.05, 0.145], [0, 0.15]], 22).scale(1, 1, 1.12).translate(x, 2.02, 0.02), { wear: 1.3, shade: 0.85 });
  q.add('olive', tube([[-0.36, 2.15, 0.02], [0.24, 2.15, 0.02]], (t) => 0.125 * (1 - 0.35 * (2 * t - 1) ** 8), 14, { caps: true }), { shade: 0.7 }); q.add('leatherDark', tube([[-0.2, 2.27, 0.02], [-0.16, 2.36, 0.04], [0.04, 2.36, 0.04], [0.08, 2.27, 0.02]], 0.01, 6));
  p.merge(q, -73.5, DECK, 16.6, PI);
  // Its back, toward the racks: a board of who had what on loan, and a broom.
  const o = new Part();
  block(o, 'storeTimber', -0.3, 1.5, 0.012, 1.7, 0.95, 0.03, 0.45); block(o, 'lockerBlue', -0.3, 1.5, 0.03, 1.6, 0.85, 0.008, 0.8, 0);
  o.decal({ kind: 'stencil', text: 'ON LOAN', size: 0.09, color: 0xe8dfc8, worn: 0.25 }, -0.3, 1.83, 0.035);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const x = -0.97 + k * 0.19, y = 1.66 - r * 0.24; o.add('brass', rod(0.004, 0.03, 5).rotateX(PI / 2).translate(x, y, 0.03)); if (hash(r, k, 5) > 0.42) { o.add(hash(r, k) > 0.75 ? 'red' : 'brass', turn([[0, 0], [0.03, 0], [0.03, 0.003], [0, 0.003]], 12).rotateX(PI / 2).translate(x, y - 0.026, 0.038 + 0.004 * hash(r, k, 1)), { shade: 0.8 }); } }
  o.add('storeTimber', rod(0.014, 1.5, 8).rotateZ(0.05).translate(1.08, 0.18, 0.08), { shade: 0.8 }); block(o, 'storeTimber', 1.08, 0.15, 0.08, 0.4, 0.06, 0.08, 0.6); block(o, 'black', 1.08, 0.075, 0.08, 0.4, 0.13, 0.07, 1.4, 0.01);
  p.merge(o, -73.5, DECK, 16.78, 0);
}

/** Pegs with oilskins, a slatted bench and boots under it. x along the wall, y from the deck, z out of it. */
function pegs() {
  const q = new Part(), W = 2.4;
  block(q, 'storeTimber', 0, 1.82, 0.02, W, 0.16, 0.035, 0.6); for (const x of [-1.1, 0, 1.1]) q.add('steel', hexBolt(0.014).translate(x, 1.86, 0.038), { shade: 0.7 });
  for (let i = 0; i < 7; i++) q.add('castDark', tube([[-1.05 + i * 0.35, 1.84, 0.03], [-1.05 + i * 0.35, 1.8, 0.09], [-1.05 + i * 0.35, 1.81, 0.13], [-1.05 + i * 0.35, 1.86, 0.145]], 0.009, 7));
  for (const [i, id] of [[0, 2], [2, 3], [3, 0], [6, 2]] as const) q.merge(coat(id), -1.05 + i * 0.35, 1.79, 0.15, 0.14 * sin(i * 3), 0, 0.02 * cos(i));
  q.add('foundryAmber', turn([[0.15, 0], [0.15, 0.008], [0.122, 0.014], [0.118, 0.07], [0.095, 0.12], [0.05, 0.145], [0, 0.15]], 22).rotateX(1.1).translate(-0.39, 1.72, 0.13), { wear: 1.3, shade: 0.85 });
  for (const z of [0.12, 0.23, 0.34, 0.45]) block(q, 'storeTimber', 0, 0.46, z, W, 0.032, 0.085, 0.62 + 0.1 * hash(z * 100), 0.008);
  for (const x of [-1.02, 0, 1.02]) { block(q, 'castDark', x, 0.42, 0.28, 0.05, 0.05, 0.46, 0.9); for (const z of [0.1, 0.44]) block(q, 'castDark', x, 0.21, z, 0.05, 0.42, 0.045, 0.9); block(q, 'castDark', x, 0.13, 0.27, 0.03, 0.03, 0.34, 0.9); }
  // Boots in pairs, one fallen.
  for (const [x, lean] of [[-0.85, 0], [-0.5, 0], [0.45, 0], [0.86, 1.45]] as const) for (const e of [-1, 1]) { const b = new Part(); b.add('leatherDark', turn([[0, 0.005], [0.05, 0.005], [0.054, 0.05], [0.05, 0.12], [0.056, 0.25], [0.062, 0.29], [0.055, 0.29], [0.045, 0.14]], 12), { shade: 0.8, wear: 1.2 }); b.add('leatherDark', ball(0.055, 12, 7).scale(0.95, 0.75, 1.7).translate(0, 0.045, 0.085), { shade: 0.8, wear: 1.4 }); b.add('rubber', box(0.105, 0.022, 0.26, 0.01).translate(0, 0.011, 0.05)); q.merge(b, x + e * 0.075, lean && e > 0 ? 0.05 : 0.002, 0.2, e * 0.1, 0, lean && e > 0 ? lean : 0); }
  return q;
}

/** The wash trough: enamel on cast brackets, three push taps on one main, one left running when the cold came. */
function wash() {
  const q = new Part(), W = 2.44, y = 0.86;
  const sec: V2[] = [[0.03, y], [0.03, y - 0.05], [0.09, y - 0.3], [0.16, y - 0.34], [0.42, y - 0.31], [0.5, y - 0.22], [0.52, y], [0.545, y], [0.525, y - 0.24], [0.43, y - 0.345], [0.15, y - 0.37], [0.07, y - 0.32], [0.0, y - 0.05], [0.0, y]];
  const f = new Faces(); for (let i = 0; i < sec.length; i++) { const [z0, y0] = sec[i]!, [z1, y1] = sec[(i + 1) % sec.length]!; f.flat([-W / 2, y0, z0], [-W / 2, y1, z1], [W / 2, y1, z1], [W / 2, y0, z0], [[0, i * 0.1], [0, i * 0.1 + 0.1], [W, i * 0.1 + 0.1], [W, i * 0.1]], i < 6 ? 0.5 : 0.66); }
  q.add('enamelWare', f.build(), { wear: 1.5 });
  for (const s of [-1, 1]) q.add('enamelWare', plate(([[0, y], [0, y - 0.06], [0.07, y - 0.33], [0.15, y - 0.375], [0.43, y - 0.35], [0.53, y - 0.24], [0.55, y]] as V2[]).map(([a, c]): V2 => [-a, c]).reverse(), 0.02, { back: true, c: 0.004 }).rotateY(PI / 2).translate(s * (W / 2) + (s > 0 ? 0.02 : 0), 0, 0), { shade: 0.6, wear: 1.5 });
  q.add('hoseGreen', tube([[-W / 2, y + 0.004, 0.535], [W / 2, y + 0.004, 0.535]], 0.017, 8), { shade: 0.4 });
  for (const x of [-0.95, 0.95]) { q.add('castDark', plate(([[0, 0.5], [0.46, 0.5], [0.46, 0.46], [0.08, 0.02], [0, 0.02]] as V2[]).map(([a, c]): V2 => [-a, c]).reverse(), 0.045, { back: true, c: 0.006 }).rotateY(PI / 2).translate(x, 0, 0), { shade: 0.9 }); }
  // Splashback in white tile, a shelf with soap, a strip of polished steel to shave in, a towel on its roller.
  block(q, 'hullBlack', 0, 1.18, 0.006, W + 0.08, 0.66, 0.012, 1); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) if (i * 7 + j !== 52) block(q, 'boneCeramic', -W / 2 + 0.078 + i * 0.1525, 0.95 + j * 0.152, 0.018, 0.147, 0.147, 0.014, 0.36 + 0.12 * hash(i, j), 0.003, 0.2);
  q.add('brass', tube([[-W / 2 - 0.12, 0.1, 0.05], [-W / 2 - 0.12, 1.22, 0.05], [-W / 2 - 0.05, 1.29, 0.07], [W / 2 - 0.25, 1.29, 0.07]], 0.017, 10), { shade: 0.7 }); q.add('brass', ball(0.026, 10, 6).translate(W / 2 - 0.25, 1.29, 0.07));
  for (const x of [-1.05, -0.45, 0.4, 0.88]) block(q, 'castDark', x, 1.29, 0.04, 0.035, 0.05, 0.05, 1);
  for (const [i, x] of [-0.78, 0.02, 0.8].entries()) {
    q.add('brass', tube([[x, 1.29, 0.07], [x, 1.29, 0.17], [x, 1.26, 0.215], [x, 1.18, 0.22]], 0.015, 10), { shade: 0.8 }); q.add('brass', turn([[0.02, 0], [0.026, 0.01], [0.026, 0.05], [0.012, 0.06], [0.012, 0.085], [0.036, 0.09], [0.036, 0.1], [0, 0.104]], 14).translate(x, 1.3, 0.16), { shade: 0.85 });
    if (i === 1) { q.ice(tube([[x, 1.19, 0.22], [x + 0.004, 0.9, 0.225], [x - 0.004, 0.6, 0.22]], (t) => 0.012 + 0.05 * t ** 2, 10), 0.8); q.ice(turn([[0.17, 0], [0.14, 0.05], [0.08, 0.09], [0.04, 0.16], [0, 0.2]], 14, { soft: true }).scale(2.4, 1, 0.75).translate(x, 0.54, 0.28), 0.95); fringe(q, [x - 0.45, y - 0.02, 0.54], [x + 0.35, y - 0.02, 0.54], { max: 0.36, seed: 5, cover: 0.55 }); }
  }
  block(q, 'boneCeramic', 0.52, 1.36, 0.08, 0.2, 0.02, 0.12, 0.8); q.add('creamPad', box(0.09, 0.03, 0.055, 0.012).translate(0.52, 1.385, 0.08), { shade: 0.7 });
  block(q, 'stainless', -0.35, 1.82, 0.012, 1.1, 0.42, 0.008, 0.3); for (const s of [-1, 1]) for (const v of [-1, 1]) q.add('railSteel', stud(0.012).translate(-0.35 + s * 0.52, 1.82 + v * 0.18, 0.016));
  for (const e of [-1, 1]) block(q, 'castDark', 0.86 + e * 0.25, 1.94, 0.05, 0.03, 0.09, 0.1); q.add('storeTimber', rod(0.022, 0.5, 10).rotateZ(PI / 2).translate(1.11, 1.94, 0.085)); { const t = new Faces(); for (let i = 0; i < 10; i++) { const z = (k: number) => 0.112 + 0.012 * sin(k * 0.9), yy = (k: number) => 1.95 - k * 0.062; t.flat([0.66, yy(i + 1), z(i + 1)], [1.06, yy(i + 1), z(i + 1)], [1.06, yy(i), z(i)], [0.66, yy(i), z(i)], [[0, i * 0.06], [0.4, i * 0.06], [0.4, i * 0.06 + 0.06], [0, i * 0.06 + 0.06]], 0.42); } q.add('linen', t.build()); }
  // Waste into the floor.
  q.add('castDark', tube([[0.7, 0.5, 0.28], [0.7, 0.32, 0.28], [0.72, 0.25, 0.25], [0.78, 0.25, 0.2], [0.8, 0.32, 0.16], [0.82, 0.3, 0.12], [0.82, 0.0, 0.12]], 0.028, 10));

  // An enamel lamp on a bent pipe.
  q.add('steelDark', tube([[-0.1, 2.75, 0.0], [-0.1, 2.86, 0.16], [-0.1, 2.88, 0.36], [-0.1, 2.8, 0.52], [-0.1, 2.68, 0.55]], 0.014, 8)); block(q, 'castDark', -0.1, 2.72, 0.02, 0.12, 0.16, 0.04, 1); q.merge(reflector(0.2, 0.15), -0.1, 2.52, 0.55);
  q.lamp(-0.1, 2.35, 1.5, 0xffd6a0, 15, 8); q.wash(0xffd9a4, 0.12, 2.6, 2, -0.1, 1.7, 0.03); q.wash(0xffd9a4, 0.1, 1.2, 0.9, -0.1, 2.2, 0.034);
  return q;
}

/** Past the clock, on the way down to the floor: hand lamps on their hooks, one signed out, and the board nobody reads. */
function notices() {
  const q = new Part(), W = 1.3, H = 0.88, y = 1.42;
  block(q, 'storeTimber', 0, y, 0.02, W, H, 0.03, 0.4); block(q, 'leatherDark', 0, y, 0.037, W - 0.1, H - 0.1, 0.008, 1.5, 0);
  for (const s of [-1, 1]) { block(q, 'storeTimber', s * (W / 2 - 0.025), y, 0.04, 0.05, H, 0.03, 0.55); block(q, 'storeTimber', 0, y + s * (H / 2 - 0.025), 0.04, W - 0.1, 0.05, 0.03, 0.55); }
  // Rosters square to the frame; everything else as it was pinned.
  for (const [i, [x, v, w, h, m]] of ([[-0.4, 0.13, 0.21, 0.3, 'chalk'], [-0.15, 0.14, 0.21, 0.3, 'creamPad'], [0.12, 0.2, 0.18, 0.13, 'foundryAmber'], [0.4, 0.12, 0.26, 0.34, 'chalk'], [-0.35, -0.21, 0.3, 0.2, 'creamPad'], [0.02, -0.12, 0.2, 0.29, 'chalk'], [0.36, -0.24, 0.15, 0.17, 'creamPad']] as [number, number, number, number, Paint][]).entries()) {
    const a = i < 2 ? 0 : 0.16 * (hash(i, 9) - 0.5), at = (u: number, t: number, z: number): V3 => [x + u * cos(a) - t * sin(a), y + v + u * sin(a) + t * cos(a), z];
    q.add(m, box(w, h, 0.002, 0).rotateZ(a).translate(...at(0, 0, 0.044 + i * 0.0006)), { shade: 0.55 + 0.12 * hash(i, 4) });
    for (let k = 0; k < Math.floor(h / 0.035) - 2; k++) q.add('ink', box((w - 0.05) * (0.55 + 0.45 * hash(i, k)), 0.005, 0.001, 0).rotateZ(a).translate(...at(0, h / 2 - 0.05 - k * 0.035, 0.0485 + i * 0.0006)), { shade: 0.9 });
    q.add(i % 3 ? 'red' : 'brass', ball(0.008, 8, 5).translate(...at(0, h / 2 - 0.018, 0.05)), { shade: 0.8 });
  }
  block(q, 'hullBlack', 0, 2.36, 0.03, W + 0.1, 0.1, 0.04, 1.1); for (const s of [-1, 1]) q.add('steel', hexBolt(0.014).translate(s * 0.64, 2.36, 0.052), { shade: 0.7 });
  for (let i = 0; i < 5; i++) {
    const x = -0.54 + i * 0.27; q.add('castDark', tube([[x, 2.37, 0.04], [x, 2.32, 0.1], [x, 2.32, 0.14], [x, 2.36, 0.16]], 0.009, 7)); if (i === 3) continue;
    // A miner's hand lamp: battery case, a bezel round the glass, a bail over the top.
    const h = new Part(); h.add('rubber', box(0.13, 0.17, 0.085, 0.02).translate(0, -0.23, 0), { shade: 1.6, wear: 1.2 }); h.add('steelDark', turn([[0.02, 0], [0.066, 0.006], [0.066, 0.045], [0.05, 0.05], [0.046, 0.03]], 18).rotateX(PI / 2).translate(0, -0.2, 0.04), { shade: 1.5, wear: 1.3 }); h.add('chalk', turn([[0.05, 0], [0, 0.004]], 18).rotateX(PI / 2).translate(0, -0.2, 0.074), { shade: 0.4 });
    h.add('foundryOrange', box(0.132, 0.022, 0.088, 0.006).translate(0, -0.3, 0), { shade: 0.7 }); h.add('steel', tube([[-0.055, -0.15, 0], [-0.05, -0.04, 0], [0, 0, 0], [0.05, -0.04, 0], [0.055, -0.15, 0]], 0.006, 7), { shade: 0.7 });
    q.merge(h, x, 2.325, 0.125, 0.12 * (hash(i, 3) - 0.5), 0, 0.05 * (hash(i, 6) - 0.5));
  }
  q.wash(0xffd9a4, 0.12, 1.9, 1.7, 0, 1.75, 0.06);
  return q;
}

/** The clock they stamped their cards at, between two racks: in on the left, out on the right. */
function clock() {
  const q = new Part();
  block(q, 'storeTimber', 0, 1.42, 0.06, 0.42, 0.72, 0.12, 0.42, 0.012); block(q, 'castDark', 0, 1.24, 0.15, 0.34, 0.24, 0.08, 0.9, 0.012); block(q, 'black', 0, 1.36, 0.17, 0.12, 0.014, 0.06, 1, 0);
  q.add('brass', turn([[0.15, 0], [0.162, 0.006], [0.162, 0.03], [0.146, 0.034]], 26).rotateX(PI / 2).translate(0, 1.6, 0.12), { shade: 0.7 }); q.add('chalk', turn([[0.148, 0], [0, 0]], 26).rotateX(PI / 2).translate(0, 1.6, 0.128), { shade: 0.62 });
  for (let i = 0; i < 12; i++) q.add('ink', box(0.006, i % 3 ? 0.014 : 0.026, 0.002, 0).translate(0, 0.128, 0).rotateZ((i * PI) / 6).translate(0, 1.6, 0.131));
  for (const [a, l, w] of [[0.62, 0.075, 0.01], [-1.9, 0.115, 0.007]] as const) q.add('ink', box(w, l, 0.002, 0).translate(0, l / 2 - 0.012, 0).rotateZ(a).translate(0, 1.6, 0.134));
  q.add('steel', tube([[0.17, 1.24, 0.16], [0.24, 1.25, 0.18], [0.25, 1.32, 0.2]], 0.009, 7)); q.add('red', ball(0.022, 10, 7).translate(0.25, 1.335, 0.2));
  for (const s of [-1, 1]) {
    const x = s * 0.66; block(q, 'castTeal', x, 1.42, 0.02, 0.6, 0.86, 0.036, 0.62); for (const e of [-1, 1]) block(q, 'steelDark', x + e * 0.3, 1.42, 0.035, 0.016, 0.88, 0.06, 1.1); q.decal({ kind: 'plate', title: s < 0 ? 'OUT' : 'IN', w: 0.2, h: 0.07 }, x, 1.92, 0.012);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { const u = x - 0.21 + c * 0.14, y = 1.06 + r * 0.118; q.add('steelDark', box(0.128, 0.05, 0.012, 0.002).rotateX(-0.3).translate(u, y - 0.02, 0.048), { shade: 1.3 }); if (hash(r, c, s + 3) > (s < 0 ? 0.86 : 0.24)) q.add(hash(r, c) > 0.8 ? 'chalk' : 'creamPad', box(0.088, 0.13, 0.002, 0).rotateX(-0.2).translate(u + 0.01 * (hash(c, r) - 0.5), y + 0.025 + 0.012 * hash(r, c, 9), 0.034), { shade: 0.72 + 0.18 * hash(c, r, 2) }); }
  }
  // Fed from above; a lamp in a swan neck over it.
  q.add('steelDark', tube([[0, 1.78, 0.04], [0, 2.86, 0.04]], 0.013, 8)); for (const y of [2.0, 2.4]) block(q, 'steelDark', 0, y, 0.03, 0.06, 0.02, 0.05, 1.1);
  q.add('steelDark', tube([[0, 2.6, 0.04], [0, 2.72, 0.14], [0, 2.7, 0.34], [0, 2.56, 0.38]], 0.013, 8)); q.merge(reflector(0.17, 0.13), 0, 2.42, 0.38);
  q.lamp(0, 2.1, 0.6, 0xffd6a0, 7, 4.5); q.wash(0xffd9a4, 0.34, 1.35, 1.0, 0, 1.6, 0.03);
  return q;
}

/** A stretcher in its brackets, blankets, and the first-aid cabinet. */
function aid() {
  const q = new Part();
  for (const y of [0.92, 1.16]) { q.add('storeTimber', rod(0.021, 2.25, 10).rotateZ(PI / 2).translate(1.12, y, 0.14), { shade: 0.75 }); for (const e of [-1, 1]) q.add('rubber', rod(0.026, 0.2, 10).rotateZ(PI / 2).translate(e * 1.02 + 0.1, y, 0.14)); }
  { const f = new Faces(); for (let i = 0; i < 6; i++) { const y = (k: number) => 0.92 + k * 0.04, z = (k: number) => 0.166 - 0.035 * sin((k / 6) * PI); f.flat([-0.86, y(i), z(i)], [0.86, y(i), z(i)], [0.86, y(i + 1), z(i + 1)], [-0.86, y(i + 1), z(i + 1)], [[0, i * 0.04], [1.7, i * 0.04], [1.7, i * 0.04 + 0.04], [0, i * 0.04 + 0.04]], 0.72); } q.add('olive', f.build(), { wear: 0.4 }); }
  for (const x of [-0.6, 0.6]) { q.add('leatherDark', box(0.05, 0.31, 0.012, 0.003).translate(x, 1.04, 0.178)); for (const y of [0.87, 1.11]) q.add('castDark', tube([[x - 0.12, y, 0.01], [x - 0.12, y - 0.01, 0.15], [x - 0.12, y + 0.06, 0.18]], 0.011, 7)); block(q, 'castDark', x - 0.12, 1.01, 0.01, 0.05, 0.42, 0.014, 1); }
  block(q, 'whiteCool', -0.3, 1.72, 0.08, 0.5, 0.6, 0.16, 0.72, 0.014); block(q, 'whiteCool', -0.3, 1.72, 0.165, 0.46, 0.56, 0.012, 0.8, 0.006); block(q, 'foundryBlue', -0.3, 1.75, 0.173, 0.2, 0.06, 0.004, 3, 0); block(q, 'foundryBlue', -0.3, 1.75, 0.1735, 0.06, 0.2, 0.004, 3, 0); block(q, 'railSteel', -0.12, 1.72, 0.18, 0.02, 0.09, 0.02, 0.8);
  block(q, 'steelDark', 0.55, 1.52, 0.13, 0.8, 0.024, 0.28, 1.2); for (const e of [-1, 1]) q.add('steelDark', tube([[0.55 + e * 0.34, 1.34, 0.01], [0.55 + e * 0.34, 1.5, 0.23]], 0.01, 6));
  for (const [x, y, m] of [[0.33, 1.6, 'linen'], [0.33, 1.73, 'olive'], [0.68, 1.6, 'olive']] as const) q.add(m, box(0.31, 0.036, 0.24, 0.016).translate(x, y - 0.04, 0.13), { shade: 0.7 }).add(m, box(0.3, 0.036, 0.235, 0.016).translate(x + 0.004, y - 0.003, 0.13), { shade: 0.62 }).add(m, box(0.305, 0.036, 0.232, 0.016).translate(x - 0.003, y + 0.034, 0.128), { shade: 0.72 });
  return q;
}

export function galleryLoft(b: LevelBuilder) {
  const p = new Part(), face = 0.21;
  loft(p); lockers(p);
  p.merge(clock(), -73.2, DECK, 10.6 + face); p.merge(notices(), -71.54, DECK, 10.6 + face); p.merge(aid(), -65.05, DECK, 10.6 + face);
  // The slanting wall and the end wall make a corner nobody passes through.
  const a: V2 = [-76, 10.6], c: V2 = [-79, 13], l = hypot(c[0] - a[0], c[1] - a[1]), n: V2 = [(c[1] - a[1]) / l, (a[0] - c[0]) / l], yaw = atan2(n[0], n[1]);
  const seat: V3 = [(a[0] + c[0]) / 2 + 0.08 + n[0] * face, DECK, (a[1] + c[1]) / 2 - 0.064 + n[1] * face], sink: V3 = [-78.87 + face, DECK, 14.72];
  p.shade(2.4, 0.46, seat[0] + n[0] * 0.25, DECK, seat[2] + n[1] * 0.25, 0.85, yaw); p.shade(2.5, 0.5, sink[0] + 0.28, DECK, sink[2], 0.7, PI / 2 + 0.047); p.shade(3, 0.36, -73.5, DECK, 16.6);
  p.merge(pegs(), ...seat, yaw); p.merge(wash(), ...sink, PI / 2 + 0.047);
  collidersOnly(b, () => {
    blockMesh(b, 'cover', new BoxGeometry(2.4, 0.48, 0.48).translate(0, 0.24, 0.25).rotateY(yaw).translate(...seat));
    blockMesh(b, 'cover', new BoxGeometry(2.5, 0.88, 0.56).translate(0, 0.44, 0.28).rotateY(PI / 2 + 0.047).translate(...sink));
  });
  nightShift(b, p, {
    floor: FLOOR, wall: 10.6 + face, solids: CRATES.map(([x, z, w, h, d, yaw]) => [x, z, w, h, d, yaw] as const),
    rails: [[[L.x0 + 0.1, FLOOR, L.z1 - 0.02], [GAP[0], FLOOR, L.z1 - 0.02]], [[GAP[1], FLOOR, L.z1 - 0.02], [L.x1, FLOOR, L.z1 - 0.02]], [[L.x1, FLOOR, L.z1 - 0.1], [L.x1, FLOOR, L.z0 + 0.2]]],
  });
  p.place(b, [0, 0, 0]);
}
