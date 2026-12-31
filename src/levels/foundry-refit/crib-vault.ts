// The crib's roof: the inside of a pressure hull. Deep holed ribs on cast shoes, dished plates between them, two stringers through the
// lot, springing low from the walls and drawing in to the gallery's door like a fan.
import type { LevelBuilder } from '../../game/level';
import { crossings } from '../kit/ceiling';
import { Part, hash } from '../kit/paint';
import { hexBolt, stud } from '../kit/panels';
import { box, Faces, plate, rib, tube, turn, type V2, type V3 } from '../kit/shape';
import { foundryLamp } from '../kit/foundry-fittings';
import { strut } from './gallery-roof';
import { crib, issue } from './layout';

const { PI, cos, sin, hypot, atan2 } = Math;
export const SPRING = 4.7, CROWN = 5.93, SOUTH = 1.02, NORTH = 9.2;
/** The vault's two feet at `z`, on the walls' face. */
const feetAt = (z: number): [number, number] => { const [a, c] = crossings(crib, 'x', z).reduce((m, q) => (q[1] - q[0] > m[1] - m[0] ? q : m)); return [a + 0.1, c - 0.1]; };
/** A point `t` of the way over, 0 to 1 by angle, `drop` in from the skin. */
const over = (z: number, t: number, drop = 0): V3 => { const [x0, x1] = feetAt(z), a = PI * (1 - t), w = (x1 - x0) / 2; return [(x0 + x1) / 2 + (w - drop) * cos(a), SPRING + (CROWN - SPRING - drop) * sin(a), z]; };

export function cribVault(b: LevelBuilder) {
  const p = new Part(), step = 0.41, rows = Math.round((NORTH - SOUTH) / step), at = (k: number) => SOUTH + ((NORTH - SOUTH) * k) / rows;
  const stations = Array.from({ length: Math.floor(rows / 3) + 1 }, (_, k) => Math.max(SOUTH + 0.09, at(k * 3))), bays = [...stations, NORTH];
  // The strip lamps over the boards rake up the vault: bright at the springing, soot and shade over the crown.
  // Rounded: mirrored parts must come out the same shade to the last digit in Node and in Chrome, or they merge differently and the bake is refused.
  const rake = (t: number) => Math.round((2.3 - 1.35 * sin(PI * t) ** 0.8) * 50) / 50;
  // Skin: between ribs and stringers each plate is pressed a few centimetres outward, so a lamp slides over it as one soft pool.
  const skin = new Faces(), seams = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
  for (let k = 1; k < bays.length; k++) for (let j = 1; j < seams.length; j++) {
    const [z0, z1, t0, t1] = [bays[k - 1], bays[k], seams[j - 1], seams[j]], lot = 0.86 + 0.28 * hash(k, j), nu = 5, nv = 6, press = z1 - z0 < 0.9 ? 0.02 : 0.05;
    const on = (u: number, v: number): V3 => over(z0 + (z1 - z0) * v, t0 + (t1 - t0) * u, -press * (1 - (2 * u - 1) ** 4) * (1 - (2 * v - 1) ** 4)), e = 0.004;
    const vert = (i: number, l: number) => {
      const u = i / nu, v = l / nv, q = on(u, v), a = on(u + e, v), c = on(u, v + e), [ax, ay, az] = [a[0] - q[0], a[1] - q[1], a[2] - q[2]], [cx, cy, cz] = [c[0] - q[0], c[1] - q[1], c[2] - q[2]];
      const n = [ay * cz - az * cy, az * cx - ax * cz, ax * cy - ay * cx], l2 = hypot(...n) * (n[1] > 0 ? -1 : 1);
      return { p: q, n: n.map((d) => d / l2) as V3, uv: [u * 1.6 + 5 * hash(j, k), v * 1.2 + 5 * hash(k, j)] as V2, shade: lot * rake(t0 + (t1 - t0) * u) * 0.27 };
    };
    for (let i = 0; i < nu; i++) for (let l = 0; l < nv; l++) skin.quad(vert(i, l), vert(i + 1, l), vert(i + 1, l + 1), vert(i, l + 1));
    // A lapped seam where two plates meet with no stringer over it, bolted at a steady pitch.
    if (j < seams.length - 1 && t1 !== 0.3 && t1 !== 0.7) {
      p.add('hullBlack', strut(over(z0, t1, 0.012), over(z1, t1, 0.012), 0.02, 0.085, 0.003), { shade: 1.3 * rake(t1), wear: 0.6 });
      for (let i = 1, n = Math.round((z1 - z0) / 0.2); i < n; i++) { const [x, y, z] = over(z0 + ((z1 - z0) * i) / n, t1, 0.024); p.add('steel', stud(0.011).rotateX(PI / 2).translate(x, y, z), { shade: 0.6 }); }
    }
  }
  p.add('dispatchSteel', skin.build(), { wear: 0 });
  stations.forEach((z, k) => p.merge(hullRib(z, rake), 0, 0, 0, 0).merge(foot(z, k), 0, 0, 0));
  // The stringers run through the ribs from end to end: a channel with its own lower flange, cleated each side of every rib.
  for (const t of [0.3, 0.7]) for (let k = 1; k < bays.length; k++) {
    const [z0, z1] = [bays[k - 1], bays[k]], bar = (drop: number, tall: number, wide: number, shade: number) => p.add('hullBlack', strut(over(z0, t, drop), over(z1, t, drop), tall, wide, 0.003), { shade: shade * rake(t), wear: 0.9 });
    bar(0.1, 0.19, 0.03, 1.5); bar(0.205, 0.026, 0.15, 2.3);
  }
  const run = (t: number, drop: number): V3[] => Array.from({ length: rows / 2 + 1 }, (_, k) => over(at(k * 2), t, drop));
  for (const [t, r, paint, shade] of [[0.865, 0.052, 'steelDark', 1.4], [0.895, 0.034, 'foundryOrange', 0.75], [0.918, 0.026, 'steelDark', 1.2], [0.1, 0.03, 'steelDark', 1.3], [0.125, 0.022, 'foundryOrange', 0.7], [0.145, 0.022, 'black', 1.6]] as const) p.add(paint, tube(run(t, 0.335), r, 9), { shade, wear: 0 });
  // Each rib carries the pipes on a strap across its flange, with a saddle over every one.
  for (const z of stations) for (const [a, c, list] of [[0.85, 0.932, [[0.865, 0.052], [0.895, 0.034], [0.918, 0.026]]], [0.088, 0.157, [[0.1, 0.03], [0.125, 0.022], [0.145, 0.022]]]] as const) {
    p.add('railSteel', strut(over(z, a, 0.283), over(z, c, 0.283), 0.014, 0.05, 0.002), { shade: 0.6, wear: 0.6 });
    for (const [t, r] of list) p.add('steel', tube(Array.from({ length: 7 }, (_, i): V3 => { const [x, y] = over(z, t, 0.335), a2 = PI + (i * PI) / 6; return [x + (r + 0.004) * cos(a2), y + (r + 0.004) * sin(a2), z]; }), 0.006, 6), { shade: 0.8 });
  }
  // Either end is closed by a plate cut to the curve; the south one says where the ramp goes.
  const face = (z: number, y: number) => { const pts = Array.from({ length: 29 }, (_, i): V2 => { const [x, h] = over(z, i / 28, -0.03); return [x, h]; }); return y < SPRING + 0.1 ? pts : [[pts[0][0] - 0.2, 6], [pts[0][0] - 0.2, SPRING], ...pts, [pts[28][0] + 0.2, SPRING], [pts[28][0] + 0.2, 6]] as V2[]; };
  p.add('hullBlack', plate(face(SOUTH, 0), 0.05, { back: true, c: 0 }).translate(0, 0, SOUTH + 0.01), { shade: 1.05, wear: 0.4 });
  p.add('hullBlack', plate(face(NORTH, 6), 0.05, { back: true, c: 0 }).translate(0, 0, NORTH + 0.02), { wear: 0.4 });
  const [x0, x1] = feetAt(SOUTH), mid = -70.4;
  p.add('hullBlack', box(x1 - x0 + 0.2, 0.26, 0.22, 0.012).translate((x0 + x1) / 2, SPRING + 0.02, SOUTH + 0.1), { shade: 1.2, wear: 0.9 });
  p.add('foundryOrange', box(x1 - x0 + 0.2, 0.05, 0.02, 0.004).translate((x0 + x1) / 2, SPRING - 0.07, SOUTH + 0.215), { shade: 0.85 });
  p.decal({ kind: 'stencil', text: 'CASTING FLOOR', size: 0.34, color: 0xd9cfb6, worn: 0.45 }, mid, SPRING + 0.52, SOUTH + 0.014);
  for (const s of [-1, 1]) p.merge(foundryLamp(), mid + s * 1.72, SPRING + 0.52, SOUTH + 0.012);
  p.lamp(mid, SPRING + 0.1, SOUTH + 1.5, 0xffc893, 7, 5);
  // South of the plate the roof is low and flat over the landing. North of it a short level bay meets the door.
  const [a, c] = issue, low = [[x0 - 0.05, SOUTH], [x1 + 0.05, SOUTH], [a[0] + 0.2, a[1]], [c[0], c[1]]] as V2[];
  p.add('hullBlack', plate(low.map(([x, z]): V2 => [x, z]), 0.05, { back: true, c: 0 }).rotateX(PI / 2).translate(0, SPRING - 0.1, 0), { shade: 0.95, wear: 0 });
  for (const t of [0.3, 0.62]) { const [u, v]: V2[] = [[x0 + t * (c[0] - x0), SOUTH + t * (c[1] - SOUTH)], [x1 + t * (a[0] - x1), SOUTH + t * (a[1] - SOUTH)]]; p.add('hullBlack', box(hypot(v[0] - u[0], v[1] - u[1]), 0.15, 0.14, 0.008).rotateY(-atan2(v[1] - u[1], v[0] - u[0])).translate((u[0] + v[0]) / 2, SPRING - 0.17, (u[1] + v[1]) / 2), { shade: 1.2, wear: 0.7 }); }
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

/** One rib, drawn where it stands: a web bored through for lightness, two flanges, a bolted splice at the crown and one at each stringer. */
function hullRib(z: number, rake: (t: number) => number) {
  const q = new Part(), DEEP = 0.25, [x0, x1] = feetAt(z), span = x1 - x0, curve = (d: number, a = 0, c = 1, n = Math.max(2, Math.round(32 * (c - a)))) => Array.from({ length: n + 1 }, (_, i): V2 => { const [x, y] = over(z, a + ((c - a) * i) / n, d); return [x, y]; });
  const tilt = (t: number) => { const [x, y] = over(z, t, 0.118), [u, v] = over(z, t + 0.01, 0.118); return { x, y, a: atan2(v - y, u - x) }; };
  const n = 2 * Math.round(span / 0.8), plates = [0.3, 0.5, 0.7], holes: V2[][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; if (t < 0.06 || t > 0.94 || plates.some((c) => Math.abs(c - t) * span * 1.15 < 0.3)) continue;
    const { x, y } = tilt(t); holes.push(Array.from({ length: 14 }, (_, j): V2 => [x + 0.068 * cos((j * PI) / 7), y + 0.068 * sin((j * PI) / 7)]));
    // The rolled lip that stiffens each hole is what catches the light.
    for (const s of [-1, 1]) q.add('hullBlack', turn([[0.066, 0], [0.084, 0], [0.08, 0.01], [0.068, 0.012]], 14).rotateX((s * PI) / 2).translate(x, y, z + s * 0.018), { shade: 2 * rake(t), wear: 0.8 });
  }
  q.add('hullBlack', plate([...curve(0.01), ...curve(DEEP).reverse()], 0.036, { holes, back: true, c: 0 }).translate(0, 0, z + 0.018), { shade: 1.6, wear: 0.4 });
  // Swept in lengths, so each takes the light of the place it hangs in.
  const m = 10; for (let i = 0; i < m; i++) for (const [d, wide, thick, shade] of [[0.012, 0.09, 0.022, 1.3], [DEEP, 0.1, 0.03, 2.2]]) q.add('hullBlack', rib(curve(d, i / m, (i + 1) / m), [[-wide, -thick], [wide, -thick], [wide, 0], [-wide, 0]], { caps: false }).rotateY(PI / 2).translate(0, 0, z), { shade: shade * rake((i + 0.5) / m), wear: 1 });
  for (const t of plates) {
    const { x, y, a } = tilt(t), w = t === 0.5 ? 0.42 : 0.34, [fx, fy] = over(z, t, DEEP + 0.034);
    for (const s of [-1, 1]) {
      q.add('railSteel', box(w, 0.2, 0.016, 0.004).rotateZ(a).translate(x, y, z + s * 0.027), { shade: 0.42 * rake(t), wear: 1 });
      for (const dx of [-0.36, -0.12, 0.12, 0.36]) for (const dy of [-0.062, 0.062]) q.add('steel', hexBolt(0.013).rotateY(s < 0 ? PI : 0).translate(dx * w, dy, s * 0.036).rotateZ(a).translate(x, y, z), { shade: 0.85 });
    }
    q.add('railSteel', box(w + 0.06, 0.016, 0.25, 0.004).rotateZ(a).translate(fx, fy, z), { shade: 0.46 * rake(t), wear: 1 });
    for (const dx of [-0.4, 0.4]) for (const dz of [-0.09, 0.09]) q.add('steel', stud(0.015).rotateX(PI / 2).translate(dx * w, -0.008, dz).rotateZ(a).translate(fx, fy, z), { shade: 0.9 });
  }
  return q;
}

/** A cast shoe under each end, and the flat post that carries it down the wall behind the boards. */
function foot(z: number, k: number) {
  const q = new Part(), ends = feetAt(z), low = z > 6.9 ? 2 : 0;
  ends.forEach((x, i) => {
    const d = i ? -1 : 1, tone = 0.85 + 0.2 * hash(k, i);
    q.add('castGrey', box(0.46, 0.09, 0.32, 0.016).translate(x + d * 0.17, SPRING - 0.05, z), { shade: 0.5 * tone, wear: 1 });
    const web: V2[] = [[x - d * 0.02, SPRING - 0.01], [x + d * 0.37, SPRING - 0.01], [x + d * 0.33, SPRING + 0.07], [x + d * 0.06, SPRING + 0.34], [x - d * 0.02, SPRING + 0.34]];
    for (const s of [-1, 1]) q.add('castGrey', plate(d > 0 ? web : [...web].reverse(), 0.03, { back: true, c: 0.004 }).translate(0, 0, z + s * 0.075 + 0.015), { shade: 0.55 * tone, wear: 1 });
    for (const dx of [0.06, 0.32]) for (const s of [-1, 1]) q.add('cutSteel', turn([[0.024, 0], [0.024, 0.02], [0.013, 0.024], [0.013, 0.05], [0, 0.052]], 8).translate(x + d * dx, SPRING - 0.006, z + s * 0.125), { shade: 0.75 });
    q.add('hullBlack', box(0.09, SPRING - low - 0.09, 0.26, 0.008).translate(x + d * 0.1, (SPRING - 0.09 + low) / 2, z), { shade: 1.5, wear: 0.9 });
    for (const y of [2.9, 3.7, 4.4]) q.add('steel', stud(0.015).rotateY((-d * PI) / 2 + PI).translate(x + d * 0.145, y, z), { shade: 0.8 });
  });
  return q;
}
