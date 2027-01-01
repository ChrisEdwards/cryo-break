// The loaders' forearm, one machine wherever it is met: in parts along the repair line, hung on hooks, and proving itself behind the
// glass (picture FM46). Boss at the origin, lying along +x, 1.9 m to the tips of the jaws; z 0 is its middle.
import { hash, Part, type Coat, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';

const { PI, cos, sin, hypot } = Math;
const ccw = (p: V2[]) => (p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y; }, 0) < 0 ? [...p].reverse() : p);
/** A slot with round ends, `l` long and `h` high, leaning by `a`. */
export const slotted = (x: number, y: number, l: number, h: number, a = 0, n = 5): V2[] =>
  [1, -1].flatMap((s) => Array.from({ length: n + 1 }, (_, i): V2 => { const t = (s > 0 ? -PI / 2 : PI / 2) + (i / n) * PI, u = s * (l - h) / 2 + (h / 2) * cos(t), v = (h / 2) * sin(t); return [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; }));
const NOSE = 1.16, PIN = 1.3, HALF = 0.125;
/** A side plate: round about the boss, straight and narrowing to the nose. */
export const CHEEK: V2[] = ccw([...Array.from({ length: 13 }, (_, i): V2 => { const a = 1.42 + (i / 12) * (2 * PI - 2.84); return [0.235 * cos(a), 0.235 * sin(a)]; }), [0.3, -0.225], [NOSE - 0.03, -0.145], [NOSE, -0.115], [NOSE, 0.08], [NOSE - 0.03, 0.11], [0.34, 0.2]]);
export const CUTS: V2[][] = [slotted(0.5, 0.005, 0.34, 0.135, -0.03), slotted(0.9, -0.015, 0.29, 0.105, -0.03)];
/** Where the boss's bearing goes through a side plate. */
const BORE: V2[] = Array.from({ length: 20 }, (_, i) => [0.125 * cos(i * PI / 10), 0.125 * sin(i * PI / 10)]);
const BOLTS: V2[] = [[0.3, 0.165], [0.3, -0.185], [0.7, 0.115], [0.7, -0.135], [1.08, 0.07], [1.08, -0.1]];

/** One side plate on its own, face toward +z, as it hangs to be painted or leans in a rack. */
export const cheek = (back = 0) => plate(CHEEK, 0.03, { back: true, holes: [BORE, ...CUTS], c: 0.005 }).translate(0, 0, back);

/** A ram along x: barrel, gland, chromed rod, both eyes, two ports. */
export function cylinder(r: number, barrel: number, out: number) {
  const q = new Part(), along = (m: Paint, prof: V2[], o: Coat = {}) => q.add(m, turn(prof, 22).rotateZ(-PI / 2), { wear: 1.3, ...o });
  along('castDark', [[0, 0], [r, 0.004], [r, barrel - 0.05], [r * 1.18, barrel - 0.048], [r * 1.18, barrel], [r * 0.6, barrel + 0.01], [0, barrel + 0.01]]);
  along('railSteel', [[0, barrel], [r * 0.55, barrel], [r * 0.55, barrel + out], [0, barrel + out]], { shade: 1.1 });
  for (const x of [-r * 0.7, barrel + out + r * 0.5]) q.add('castSteel', turn([[r * 0.4, 0], [r * 0.9, 0], [r * 0.9, r * 0.9], [r * 0.4, r * 0.9], [r * 0.4, 0]], 18).rotateX(PI / 2).translate(x, 0, -r * 0.45), { shade: 0.7 });
  for (const x of [0.06, barrel - 0.1]) q.add('brass', rod(r * 0.24, r * 0.5, 6).translate(x, r * 0.95, 0));
  return q;
}
/** A bearing cap with its ring of bolts, standing out of a plate toward +z. */
export function bearing(r: number, paint: Paint = 'castSteel') {
  const q = new Part();
  q.add(paint, turn([[0.01, 0], [r, 0], [r, 0.022], [r * 0.96, 0.03], [r * 0.7, 0.03], [r * 0.7, 0.05], [r * 0.66, 0.056], [0, 0.056]], 30).rotateX(PI / 2), { shade: 0.62, wear: 1.5 });
  q.add('railSteel', turn([[0, 0.05], [r * 0.56, 0.05], [r * 0.54, 0.063], [0, 0.063]], 26).rotateX(PI / 2), { shade: 0.8 });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI; q.add('steel', hexBolt(r * 0.085).translate(r * 0.84 * cos(a), r * 0.84 * sin(a), 0.03), { shade: 0.85 }); }
  return q;
}
/** One hooked jaw about its pin, teeth inward; `up` for the top one. */
function jaw(up: number) {
  const back: V2[] = [[-0.07, -0.01], [-0.055, 0.05], [0, 0.075], [0.12, 0.088], [0.24, 0.07], [0.35, 0.015], [0.43, -0.07], [0.465, -0.17], [0.44, -0.165]];
  const inner = Array.from({ length: 15 }, (_, i): V2 => { const t = i / 14, a = 0.28 + t * 1.5, r = 0.255 + (i % 2 ? 0.03 : 0); return [0.165 + r * cos(a) * 0.98, -0.235 + r * sin(a)]; });
  const g = plate(ccw([...back, ...inner.map(([x, y]): V2 => [x, y]), [0.05, -0.05], [-0.03, -0.06]].map(([x, y]): V2 => [x, up * y])), 0.085, { back: true, c: 0.01 }).translate(0, 0, 0.0425);
  return g;
}
export interface ArmLook { paint?: Paint; shade?: number; near?: boolean; ram?: boolean; hoses?: boolean; jaws?: number | false; cap?: boolean }
/** `near` false leaves off the side plate toward +z, so the works show. `jaws`: how far they stand open, in radians. */
export function loaderArm({ paint = 'foundryOrange', shade = 0.85, near = true, ram = true, hoses = true, jaws = 0.12, cap = true }: ArmLook = {}) {
  const q = new Part();
  for (const s of near ? [-1, 1] : [-1]) {
    q.add(paint, cheek().translate(0, 0, s * HALF + 0.015), { shade, wear: 1.5, slide: true });
    // Gusset between boss and plate, welded on.
    q.add(paint, plate(ccw([[0.19, 0.11], [0.25, 0.115], [0.34, -0.17], [0.2, -0.165], [0.2, -0.13], [0.285, -0.135], [0.225, 0.045]]), 0.02, { back: true, c: 0.004 }).translate(0, 0, s > 0 ? HALF + 0.034 : -HALF - 0.014), { shade: shade * 1.06, wear: 1.7, slide: true });
    if (cap) q.merge(bearing(0.17), 0, 0, s * (HALF + 0.014), s > 0 ? 0 : PI);
    for (const [x, y] of BOLTS) { q.add('steel', turn([[0, 0], [0.027, 0], [0.027, 0.005], [0, 0.005]], 12).rotateX(s * PI / 2).translate(x, y, s * (HALF + 0.015)), { shade: 0.6 }); q.add('steel', hexBolt(0.018).rotateY(s > 0 ? 0 : PI).translate(x, y, s * (HALF + 0.02)), { shade: 0.9 }); }
  }
  if (!near && cap) { q.merge(bearing(0.17), 0, 0, HALF + 0.014); q.add(paint, turn([[0.02, 0], [0.235, 0], [0.235, 0.03], [0.02, 0.03]], 30).rotateX(PI / 2).translate(0, 0, HALF - 0.015), { shade, wear: 1.5 }); }
  q.add('castDark', rod(0.15, 2 * HALF - 0.03, 22).rotateX(PI / 2).translate(0, 0, -HALF + 0.015), { shade: 0.7 });
  // Spacers, and the web along the belly.
  for (const [x, y] of BOLTS) q.add('steel', rod(0.02, 2 * HALF - 0.03, 10).rotateX(PI / 2).translate(x, y, -HALF + 0.015), { shade: 0.75 });
  q.add(paint, box(0.9, 0.014, 2 * HALF - 0.035, 0.003).rotateZ(0.093).translate(0.72, -0.178, 0), { shade: shade * 0.8, wear: 1.4 });
  if (ram) {
    q.merge(cylinder(0.064, 0.42, 0.2), 0.36, -0.01, 0);
    for (const x of [0.42, 0.72]) q.add('steelDark', box(0.05, 0.14, 0.09, 0.006).translate(x, -0.115, 0), { shade: 0.8 });
  }
  if (hoses) {
    for (const z of [-0.035, 0.035]) {
      q.add('rubber', tube(([[-0.1, 0.235, z], [0.02, 0.275, z], [0.16, 0.25, z], [0.3, 0.265, z], [0.42, 0.222, z], [0.62, 0.192, z], [0.84, 0.166, z], [0.97, 0.13, z]] as V3[]), 0.021, 9), { shade: 1 });
      for (const [x, y, t] of [[0.17, 0.251, -0.02], [0.26, 0.263, 0.05], [0.95, 0.137, -0.27]] as const) q.add('brass', rod(0.029, 0.05, 6).rotateZ(PI / 2 + t).translate(x + 0.025, y, z), { shade: 0.85 });
    }
    for (const [x, y] of [[0.5, 0.21], [0.8, 0.172]] as const) { q.add('steelDark', box(0.045, 0.07, 0.15, 0.005).translate(x, y, 0), { shade: 1 }); q.add('steelDark', rod(0.018, 0.1, 8).translate(x, y - 0.13, 0), { shade: 0.8 }); q.add('steel', hexBolt(0.012).rotateX(-PI / 2).translate(x, y + 0.036, 0)); }
    q.add('castDark', box(0.1, 0.05, 0.15, 0.008).translate(0.21, 0.215, 0), { shade: 0.9 });
  }
  // Wrist: a toothed wheel behind its guard, and the knuckle the jaws turn on.
  const wheel: V2[] = Array.from({ length: 68 }, (_, i) => { const a = (i / 68) * 2 * PI, r = i % 4 < 2 ? 0.168 : 0.148; return [r * cos(a), r * sin(a)]; });
  q.add('castSteel', plate(wheel, 0.05, { back: true, c: 0.003 }).translate(1.09, 0.045, 0.025), { shade: 0.5, wear: 1.6 });
  for (const s of [-1, 1]) {
    q.add('castDark', plate(ccw([[0.98, -0.1], [1.2, -0.13], [1.22, 0.06], [1.15, 0.115], [1.02, 0.11], [0.98, 0.08]]), 0.02, { back: true, c: 0.004 }).translate(0, 0, s * 0.06 + 0.01), { shade: 0.95, wear: 1.4 });
    q.add('castSteel', plate(ccw([[1.13, -0.115], [1.24, -0.125], [1.37, -0.215], [1.45, -0.21], [1.465, -0.14], [1.4, -0.08], [1.385, 0], [1.4, 0.08], [1.465, 0.14], [1.45, 0.21], [1.37, 0.215], [1.24, 0.12], [1.13, 0.085]]), 0.026, { back: true, c: 0.005 }).translate(0, 0, s * 0.078 + 0.013), { shade: 0.55, wear: 1.7 });
    for (const [x, y, r] of [[PIN, 0, 0.062], [1.41, 0.16, 0.036], [1.41, -0.16, 0.036]] as const) {
      q.add('steel', turn([[0, 0], [r, 0], [r, 0.018], [r * 0.9, 0.024], [0, 0.024]], 20).rotateX(s * PI / 2).translate(x, y, s * 0.09), { shade: 0.7 });
      q.add('railSteel', turn([[0, 0.02], [r * 0.55, 0.02], [r * 0.5, 0.036], [0, 0.036]], 16).rotateX(s * PI / 2).translate(x, y, s * 0.09), { shade: 0.85 });
    }
  }
  q.add('steelDark', rod(0.06, 0.15, 14).rotateX(PI / 2).translate(PIN, 0, -0.075), { shade: 0.8 });
  if (jaws !== false) for (const s of [-1, 1]) q.add('castSteel', jaw(s).rotateZ(s * jaws).translate(1.41, s * 0.16, 0), { shade: 0.5, wear: 1.8, slide: true });
  return q;
}
/** Welded links hanging from a to c, or in a slack loop `sag` metres deep. */
export function chain(q: Part, a: V3, c: V3, r = 0.011, sag = 0, paint: Paint = 'steel', shade = 0.7) {
  const at = (t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (c[2] - a[2]) * t];
  const span = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) + (8 * sag * sag) / (3 * Math.max(0.05, hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]))), pitch = r * 6.2, n = Math.max(1, Math.round(span / pitch));
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n), u = at(i / n), v = at((i + 1) / n), l = hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) / 2 + r * 1.3, tilt = Math.atan2(v[1] - u[1], v[0] - u[0]) - PI / 2;
    const link = tube(Array.from({ length: 9 }, (_, j): V3 => { const t = (j / 8) * 2 * PI; return [r * 2.3 * cos(t), l * sin(t), 0]; }), r, 5);
    q.add(paint, link.rotateY(i % 2 ? PI / 2 : 0.1).rotateZ(tilt).translate(x, y, z), { shade: shade * (0.85 + 0.25 * hash(i, n)), shadow: false });
  }
}
