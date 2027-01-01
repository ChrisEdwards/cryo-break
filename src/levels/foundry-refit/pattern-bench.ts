// The pattern maker's bench at the end of the loft, under the one warm lamp up here (picture RL13). One careful person's place: a pump
// wheel half carved, its drawing behind it, every chisel where it goes. x from the bench's middle, y from the deck, z out of the wall.
import { Matrix4, Vector3 } from 'three';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { ball, box, Faces, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { stool } from './control-planning';
import { bar, drape, drawer, jointed, lay, rag, tin } from './shop-kit';

const { PI, cos, sin } = Math, Q = PI / 2;
const circle = (r: number, n = 28, x = 0, y = 0): V2[] => Array.from({ length: n }, (_, i) => [x + r * cos((i * 2 * PI) / n), y + r * sin((i * 2 * PI) / n)]);
const ccw = (p: V2[]) => (p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y; }, 0) < 0 ? [...p].reverse() : p);
const disc = (r: number, h: number, n = 24) => turn([[0, 0], [r, 0], [r, h], [0, h]], n);
/** A stroke of constant width along a path. */
const stroke = (path: V2[], w: (t: number) => number): V2[] => { const side = (s: number) => path.map(([x, y], i): V2 => { const a = path[Math.max(0, i - 1)]!, c = path[Math.min(path.length - 1, i + 1)]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]), k = (s * w(i / (path.length - 1))) / 2; return [x - ((c[1] - a[1]) / l) * k, y + ((c[0] - a[0]) / l) * k]; }); return ccw([...side(1), ...side(-1).reverse()]); };
/** One blade of the wheel, swept back from hub to rim. */
const blade = (k: number): V2[] => Array.from({ length: 9 }, (_, i) => { const t = i / 8, r = 0.085 + 0.175 * t, a = (k / 7) * 2 * PI - 1.15 * t; return [r * cos(a), r * sin(a)]; });

/** A chisel or gouge hung by its shoulder: handle up, edge down. */
function chisel(q: Part, x: number, y: number, z: number, w: number, k: number, lie?: Matrix4) {
  const t = new Part(), h = 0.13 + 0.03 * hash(k, 4), m: Paint = k % 3 ? 'patternTimber' : 'storeTimber';
  t.add(m, turn([[0.008, 0.004], [0.014, 0.012], [0.0165, 0.05], [0.013, 0.075], [0.0175, h - 0.02], [0.015, h - 0.004], [0, h]], 14, { soft: true }), { shade: pick(0.5, 0.85, k), wear: 1.6 }); t.add('brass', turn([[0.0105, -0.012], [0.0115, 0.01], [0, 0.01]], 12), { shade: 0.85 });
  const l = pick(0.15, 0.2, k, 2); if (k % 4 === 2) t.add('cutSteel', turn([[w * 0.55, 0], [w * 0.55, l - 0.035], [w * 0.3, l - 0.01], [0.004, l]], 9, { from: 0, arc: PI }).rotateX(PI).translate(0, -0.008, -0.006), { shade: 0.9 }); t.add('cutSteel', plate([[-0.004, -0.008], [-0.005, -0.035], [-w / 2, -0.055], [-w / 2, -l + 0.008], [w / 2, -l], [w / 2, -0.055], [0.005, -0.035], [0.004, -0.008]], 0.004, { back: true, c: 0.0012 }), { shade: 0.95, wear: 1.5 });
  if (lie) q.mergeAt(t, lie); else q.mergeAt(t, new Matrix4().makeRotationZ(pick(-0.03, 0.03, k, 7)).scale(new Vector3(1.55, 1.45, 1.4)).setPosition(x, y, z));
}
/** A ribbon planed off and sprung into a curl. */
function shaving(q: Part, x: number, y: number, z: number, k: number) {
  const f = new Faces(), n = 16, r = pick(0.014, 0.03, k), w = pick(0.014, 0.026, k, 2), turns = pick(1.1, 2.2, k, 3), c = cos(k * 2.1), s = sin(k * 2.1);
  const at = (i: number, e: number): V3 => { const a = (i / n) * turns * 2 * PI, u = r * (1 - 0.35 * i / n) * sin(a), v = r - r * (1 - 0.35 * i / n) * cos(a), d = e * w + 0.03 * (i / n); return [x + u * c - d * s, y + v, z + u * s + d * c]; };
  for (let i = 0; i < n; i++) { const a = at(i, 0), b = at(i + 1, 0), d = at(i + 1, 1), e = at(i, 1), uv: [V2, V2, V2, V2] = [[0, i * 0.01], [0, i * 0.01 + 0.01], [0.02, i * 0.01 + 0.01], [0.02, i * 0.01]], g = 0.8 + 0.3 * sin((i / n) * turns * 2 * PI); f.flat(a, b, d, e, uv, g); f.flat(e, d, b, a, uv, g * 0.85); }
  q.add('paleTimber', f.build(), { shade: 1.05, wear: 0, shadow: false });
}

export function patternBench() {
  const q = new Part(), W = 3.42, H = 1.0, z0 = 0.5, D = 0.88;
  // Top: strips glued on edge, hollowed by years of work, glue run down its front.
  for (let i = 0; i < 9; i++) bar(q, 'benchTimber', 0, H - 0.055, z0 - D / 2 + ((i + 0.5) * D) / 9, W, 0.11, D / 9 - 0.0015, pick(0.8, 1.15, i, 5), 0.004, { wear: 1.6, slide: true }); for (const s of [-1, 1]) bar(q, 'benchTimber', s * (W / 2 + 0.03), H - 0.055, z0, 0.06, 0.112, D + 0.01, 0.85, 0.006, { wear: 1.7 });
  for (let i = 0; i < 13; i++) { const x = i < 7 ? pick(0.05, 0.5, i, 2) : pick(-0.5, 1.3, i, 2), l = pick(0.015, 0.08, i, 3); q.add('jacket', tube([[x, H - 0.003, z0 + D / 2 + 0.001], [x, H - 0.02 - l, z0 + D / 2 + 0.003]], (t) => 0.003 + 0.0025 * t, 6, { caps: true }), { shade: 0.9, wear: 0 }); }
  for (const x of [0.72, 0.9, 1.08]) q.add('black', disc(0.014, 0.001, 12).rotateX(Q).translate(x, H - 0.05, z0 + D / 2 + 0.0005));
  // Riveted frame and two banks of drawers.
  for (const s of [-1, 1]) {
    const x = s * 1.26, w = 0.72; bar(q, 'hullBlack', x, 0.44, z0 - 0.03, w, 0.8, D - 0.12, 0.85); bar(q, 'castDark', x, 0.02, z0 - 0.02, w + 0.02, 0.04, D - 0.1, 1);
    for (const e of [-1, 1]) { bar(q, 'hullBlack', x + e * (w / 2 - 0.02), 0.45, z0 + D / 2 - 0.085, 0.05, 0.88, 0.035, 1.15); for (let i = 0; i < 9; i++) q.add('steelDark', ball(0.009, 8, 5).translate(x + e * (w / 2 - 0.02), 0.07 + i * 0.095, z0 + D / 2 - 0.067), { shade: 1.3 }); }
    for (let i = 0; i < 5; i++) { const y = 0.8 - i * 0.158, f = z0 + D / 2 - 0.085; if (s < 0 && i === 2) gouges(q, x, y, f, w - 0.1); else drawer(q, 'hullBlack', x, y, f, w - 0.1, 0.136, pick(1.15, 1.4, i, s)); }
    q.add('hullBlack', plate([[0, 0], [0.3, 0], [0, -0.26]].map(([a, c]): V2 => [-s * a!, c!]), 0.012, { back: true, c: 0.002 }).translate(x - s * (w / 2), H - 0.11, z0 + D / 2 - 0.12), { shade: 1.1 }); for (let i = 0; i < 3; i++) q.add('steelDark', ball(0.008, 7, 5).translate(x - s * (w / 2 + 0.04 + i * 0.08), H - 0.135, z0 + D / 2 - 0.118), { shade: 1.3 });
  }
  bar(q, 'hullBlack', 0, H - 0.15, z0 + D / 2 - 0.1, 1.82, 0.08, 0.04, 1.1); bar(q, 'hullBlack', 0, 0.16, 0.12, 1.82, 0.07, 0.04, 1);
  // Front vice: a maple jaw on an iron screw. Tail vice at the other end.
  const vx = -1.12, vz = z0 + D / 2; bar(q, 'patternTimber', vx, H - 0.09, vz + 0.1, 0.74, 0.2, 0.09, 0.6, 0.014, { wear: 1.7 }); bar(q, 'patternTimber', vx, H - 0.09, vz + 0.02, 0.74, 0.2, 0.035, 0.45, 0.004); bar(q, 'castDark', vx, H - 0.1, vz + 0.148, 0.3, 0.09, 0.012, 1); for (const s of [-1, 1]) q.add('steel', hexBolt(0.011).translate(vx + s * 0.12, H - 0.1, vz + 0.154), { shade: 0.85 });
  q.add('castSteel', turn([[0, 0], [0.036, 0], [0.04, 0.02], [0.04, 0.07], [0.03, 0.09], [0, 0.09]], 18).rotateX(Q).translate(vx, H - 0.1, vz + 0.15), { shade: 0.7 }); const hb = new Part(); hb.add('patternTimber', rod(0.014, 0.38, 10).translate(0, -0.2, 0), { shade: 0.7, wear: 1.6 }); for (const s of [-1, 1]) hb.add('patternTimber', ball(0.024, 12, 8).translate(0, s * 0.19 - 0.01, 0), { shade: 0.6 }); q.merge(hb, vx, H - 0.1, vz + 0.205, 0, 0, 0.32);
  bar(q, 'patternTimber', 1.58, H - 0.06, vz + 0.06, 0.36, 0.16, 0.13, 0.55, 0.012, { wear: 1.7 }); q.add('castSteel', rod(0.022, 0.12, 14).rotateZ(-Q).translate(1.76, H - 0.06, vz + 0.06), { shade: 0.8 });
  // The wheel: pale and crisp, three blades carved, four only pencilled.
  const wx = -0.1, wz = 0.56, wy = H + 0.05; for (const a of [0.4, 2.5, 4.6]) bar(q, 'paleTimber', wx + 0.25 * cos(a), H + 0.025, wz + 0.25 * sin(a), 0.11, 0.05, 0.08, 0.8, 0.004);
  const wheel = new Part(); wheel.add('paleTimber', plate(circle(0.3, 44), 0.03, { back: true, c: 0.004, holes: [circle(0.026, 16)] }).translate(0, 0, 0.03), { shade: 0.66, wear: 0.6 }); wheel.add('paleTimber', turn([[0.026, 0], [0.078, 0], [0.074, 0.05], [0.066, 0.056], [0.026, 0.056], [0.026, 0]], 30).rotateX(Q).translate(0, 0, 0.03), { shade: 0.62, wear: 0.8 }); wheel.add('black', disc(0.0255, 0.002, 16).rotateX(Q).translate(0, 0, 0.005));
  const ink = (pts: V2[], z = 0.0315) => wheel.add('hullBlack', tube(pts.map(([x, y]): V3 => [x, y, z]), 0.0014, 4), { shadow: false, wear: 0 });
  for (let k = 0; k < 7; k++) { if (k < 3) wheel.add('paleTimber', plate(stroke(blade(k), (t) => 0.02 + 0.014 * (1 - t)), 0.052, { back: true, c: 0.004 }).translate(0, 0, 0.082), { shade: pick(0.64, 0.74, k), wear: 0.8 }); else for (const s of [-1, 1]) ink(stroke(blade(k), () => 0.026).slice(...(s < 0 ? [0, 9] : [9, 18]) as [number, number])); }
  ink([...circle(0.262, 40), circle(0.262, 40)[0]!]); ink([[-0.29, 0], [-0.08, 0]]); ink([[0, -0.29], [0, -0.08]]); q.merge(wheel, wx, wy, wz, 0.5, -Q);
  for (let i = 0; i < 34; i++) { const a = hash(i, 8) * 2 * PI, d = 0.33 + 0.28 * hash(i, 9); const x = wx + d * 1.25 * cos(a), z = wz + d * 0.8 * sin(a); if (z > 0.12 && z < 0.88) shaving(q, x, H, z, i); } for (let i = 0; i < 7; i++) shaving(q, pick(-0.6, 0.5, i, 21), 0.006, pick(0.95, 1.35, i, 22), i + 50);
  // Plane, brass-soled; mallet, dividers, square, glue pot, varnish.
  const pl = new Part(); pl.add('brass', box(0.27, 0.018, 0.068, 0.004).translate(0, 0.009, 0), { shade: 0.85 }); for (const s of [-1, 1]) pl.add('brass', plate([[-0.13, 0], [0.13, 0], [0.09, 0.03], [0.03, 0.045], [-0.05, 0.045], [-0.1, 0.026]], 0.005, { back: true, c: 0.001 }).translate(0, 0.014, s * 0.032 + 0.0025), { shade: 0.8 }); pl.add('cutSteel', box(0.006, 0.13, 0.05, 0.001).rotateZ(0.75).translate(-0.01, 0.07, 0), { shade: 0.95 }); pl.add('castDark', box(0.02, 0.06, 0.046, 0.006).rotateZ(0.75).translate(0.012, 0.062, 0)); pl.add('patternTimber', ball(0.02, 14, 10).translate(0.1, 0.066, 0), { shade: 0.45 }); pl.add('patternTimber', rod(0.01, 0.04, 10).translate(0.1, 0.018, 0), { shade: 0.45 }); pl.add('patternTimber', plate([[-0.11, 0.016], [-0.06, 0.016], [-0.064, 0.05], [-0.05, 0.1], [-0.075, 0.118], [-0.105, 0.1], [-0.096, 0.06]], 0.022, { back: true, c: 0.005 }).translate(0, 0, 0.011), { shade: 0.45 }); q.merge(pl, 0.58, H, 0.6, 0.35);
  lay(q, 'mallet', 0.98, H + 0.02, 0.42, 0.3, 0.9); lay(q, 'callipers', 0.86, H, 0.84, 0.22, 1.9); lay(q, 'square', -0.72, H, 0.78, 0.26, 2.3); rag(q, 1.48, H, 0.3, 0.1, 9);
  q.add('cream', turn([[0, 0], [0.055, 0], [0.066, 0.03], [0.068, 0.09], [0.06, 0.112], [0.064, 0.122], [0.056, 0.122], [0.052, 0.1], [0, 0.098]], 22, { soft: true }).translate(1.28, H, 0.62), { shade: 0.72, wear: 1 }); for (let i = 0; i < 5; i++) q.add('jacket', tube([[1.28 + 0.064 * cos(i * 0.5 + 0.4), H + 0.12, 0.62 + 0.064 * sin(i * 0.5 + 0.4)], [1.28 + 0.07 * cos(i * 0.5 + 0.4), H + 0.12 - pick(0.03, 0.09, i), 0.62 + 0.07 * sin(i * 0.5 + 0.4)]], (t) => 0.003 + 0.003 * t, 6, { caps: true }), { shade: 0.8, wear: 0 }); q.add('patternTimber', rod(0.007, 0.16, 8).rotateZ(-0.4).translate(1.3, H + 0.06, 0.62), { shade: 0.7 });
  q.add('vaultDark', turn([[0, 0], [0.048, 0], [0.05, 0.006], [0.05, 0.11], [0.04, 0.13], [0, 0.13]], 22).translate(-1.58, H, 0.3), { shade: 0.5 }); q.add('red', turn([[0.0505, 0.008], [0.0515, 0.012], [0.0515, 0.085], [0.0505, 0.09]], 22).translate(-1.58, H, 0.3), { shade: 0.38, wear: 0 }); q.add('brass', disc(0.045, 0.018).translate(-1.58, H + 0.13, 0.3), { shade: 0.8 }); tin(q, -1.42, H, 0.22, 0.05, 0.11, 'castGrey', 'red');
  // The tile's face stands 8 cm out of the run.
  const wall = new Part();
  // Wall: the rack of edges, widest to the right, two gone; drawing under its rule; curves; bow saws; apron.
  const ry = 2.06; for (const z of [0.035, 0.085]) bar(wall, 'hullBlack', 0, ry, z, 2.5, 0.05, 0.014, 1.15, 0.003); for (let i = 0; i <= 17; i++) bar(wall, 'hullBlack', -1.24 + i * 0.1459, ry, 0.06, 0.012, 0.05, 0.05, 1, 0); for (let i = 0; i < 17; i++) { if (i === 5 || i === 12) continue; chisel(wall, -1.167 + i * 0.1459, ry + 0.026, 0.06, 0.012 + 0.0022 * i, i); }
  const X = -0.42, Y = 1.42; wall.add('cream', box(1.02, 0.56, 0.003, 0).translate(X, Y, 0.022), { shade: 1.05, wear: 0 }); const pen = (pts: V2[], w = 0.0024) => wall.add('hullBlack', tube(pts.map(([x, y]): V3 => [X + x, Y + y, 0.026]), w, 4), { shadow: false, wear: 0 }), shut = (p: V2[]) => [...p, p[0]!];
  for (const rad of [0.215, 0.2, 0.062, 0.022]) pen(shut(circle(rad, 36, -0.22, -0.03))); for (let k = 0; k < 7; k++) pen(blade(k).map(([x, y]): V2 => [x * 0.77 - 0.22, y * 0.77 - 0.03])); pen([[-0.47, -0.03], [0.03, -0.03]], 0.0011); pen([[-0.22, -0.265], [-0.22, 0.205]], 0.0011);
  pen([[0.22, -0.23], [0.22, 0.17], [0.25, 0.17], [0.25, 0.03], [0.34, 0.03], [0.34, -0.09], [0.25, -0.09], [0.25, -0.23], [0.22, -0.23]]); for (let i = 0; i < 9; i++) pen([[0.222, -0.2 + i * 0.04], [0.248, -0.18 + i * 0.04]], 0.0009); pen([[0.4, -0.23], [0.4, 0.17]], 0.0009); pen([[0.3, -0.255], [0.49, -0.255], [0.49, -0.2], [0.3, -0.2], [0.3, -0.255]]);
  bar(wall, 'steel', X, Y + 0.245, 0.03, 0.92, 0.04, 0.006, 0.9, 0.001); for (let i = 0; i < 46; i++) bar(wall, 'black', X - 0.45 + i * 0.02, Y + 0.236 + (i % 5 ? 0 : 0.004), 0.0335, 0.0018, i % 5 ? 0.012 : 0.02, 0.001, 1, 0, { shadow: false }); for (const s of [-1, 1]) for (const e of [-1, 1]) wall.add('steelDark', ball(0.01, 8, 5).translate(X + s * 0.49, Y + e * 0.26, 0.026), { shade: 1.2 });
  const hang = (pts: V2[], x: number, y: number, a: number, holes: V2[][] = [], m: Paint = 'patternTimber') => { wall.add(m, plate(ccw(pts), 0.006, { back: true, c: 0.001, holes }).rotateZ(a).scale(1.25, 1.25, 1).translate(x, y, 0.032), { shade: 0.85, wear: 1.2 }); wall.add('steel', rod(0.004, 0.05, 6).rotateX(Q).translate(x, y + 0.1, 0.0), { shade: 0.9 }); };
  hang(stroke(Array.from({ length: 15 }, (_, i): V2 => { const t = i / 14; return [0.07 * sin(t * 5.4) * (0.5 + t), 0.15 - 0.3 * t]; }), (t) => 0.026 + 0.03 * sin(t * PI)), 0.28, 1.46, 0); hang([[-0.05, -0.14], [0.02, -0.15], [0.06, -0.06], [0.045, 0.03], [0.07, 0.11], [0.05, 0.14], [0.01, 0.1], [-0.01, 0.0], [-0.06, -0.06]], 0.45, 1.46, 0.1, [circle(0.014, 12, 0.01, -0.09), circle(0.01, 12, 0.018, -0.02)]); hang([...Array.from({ length: 9 }, (_, i): V2 => { const a = -1.1 + (i / 8) * 2.2; return [0.15 * cos(a) - 0.1, 0.15 * sin(a)]; }), ...Array.from({ length: 9 }, (_, i): V2 => { const a = 1.1 - (i / 8) * 2.2; return [0.09 * cos(a) - 0.1, 0.1 * sin(a)]; })], 0.62, 1.46, 0, [circle(0.014, 12, 0.02, 0), circle(0.01, 12, 0.005, 0.055), circle(0.01, 12, 0.005, -0.055)], 'brass');
  for (const [x, h, w] of [[0.84, 0.38, 0.14], [1.0, 0.3, 0.1]] as const) { const y = 1.44; wall.add('steel', tube([[x + 0.0, y - h / 2, 0.05], [x - w, y - h / 2, 0.05], [x - w - 0.012, y - h / 2 + 0.03, 0.05], [x - w - 0.012, y + h / 2 - 0.03, 0.05], [x - w, y + h / 2, 0.05], [x, y + h / 2, 0.05]], 0.0075, 8), { shade: 0.85 }); bar(wall, 'cutSteel', x - 0.012, y, 0.05, 0.007, h - 0.02, 0.002, 1, 0); wall.add('patternTimber', turn([[0.008, 0], [0.015, 0.015], [0.013, 0.05], [0.017, 0.09], [0, 0.1]], 12, { soft: true }).rotateX(PI).translate(x - 0.012, y - h / 2, 0.05), { shade: 0.6, wear: 1.6 }); wall.add('steel', rod(0.005, 0.07, 6).rotateX(Q).translate(x - 0.06, y + h / 2 + 0.008, 0)); }
  const apron = new Part();
  apron.add('castDark', tube([[1.42, 1.98, 0.02], [1.42, 1.96, 0.1], [1.42, 1.99, 0.12]], 0.008, 7)); apron.add('leatherDark', tube([[1.3, 1.74, 0.07], [1.36, 1.92, 0.09], [1.42, 1.98, 0.1], [1.47, 1.92, 0.09], [1.54, 1.74, 0.07]], 0.007, 6)); apron.add('quiltTan', plate([[-0.1, 0.3], [0.1, 0.3], [0.13, 0.1], [0.2, 0.02], [0.19, -0.42], [-0.19, -0.42], [-0.2, 0.02], [-0.13, 0.1]].reverse() as unknown as V2[], 0.012, { back: true, c: 0.004 }).translate(1.42, 1.46, 0.07), { shade: 0.75, wear: 0 }); apron.add('quiltTan', box(0.24, 0.15, 0.012, 0.004).translate(1.42, 1.28, 0.08), { shade: 0.62, wear: 0 });
  wall.merge(apron, -0.2, -0.04, 0);
  q.merge(wall, 0, 0, 0.072);
  // The lamp, pulled low on its two arms, and the light it gives.
  const k = 1.75, l = new Part(); jointed(l, 0, 0, 0, [-0.09, 0.28, 0.02], [0.52, 0.545, 0.2], 0, 'foundryOrange', 'foundryOrange'); l.lens(ball(0.045, 14, 10).translate(0.52, 0.545 - 0.165, 0.2), 0xffc983, 2.6); q.mergeAt(l, new Matrix4().makeScale(k, k, k).setPosition(-0.96, H, 0.2)); const lx = -0.96 + 0.52 * k, ly = H + 0.25 * k, lz = 0.2 + 0.2 * k;
  q.lamp(lx + 0.05, ly + 0.1, lz + 0.22, 0xffb765, 5.5, 4.4); q.wash(0xffb765, 0.16, 1.9, 1.1, lx, H + 0.004, 0.52, 0, -Q); q.wash(0xffa850, 0.3, 3.3, 1.9, lx, 1.72, 0.085);
  q.merge(stool(0.62), 0.52, 0, 1.36);
  return q;
}
function gouges(q: Part, x: number, y: number, z: number, w: number) {
  const out = 0.3, h = 0.136; bar(q, 'black', x, y, z - 0.004, w + 0.012, h + 0.012, 0.01, 1, 0); drawer(q, 'hullBlack', x, y, z + out, w, h, 1.3); for (const s of [-1, 1]) bar(q, 'patternTimber', x + s * (w / 2 - 0.012), y, z + out / 2, 0.016, h * 0.86, out, 0.75, 0.002); bar(q, 'fireOxide', x, y + 0.018, z + out / 2, w - 0.04, 0.01, out - 0.01, 0.75, 0, { wear: 0 });
  for (let i = 0; i < 7; i++) chisel(q, 0, 0, 0, 0.012 + 0.004 * i, i * 3 + 2, new Matrix4().makeRotationX(Q).setPosition(x - 0.25 + i * 0.083, y + 0.045, z + 0.13));
}
