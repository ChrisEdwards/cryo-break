// Workshop furniture of one maker, for every bay that needs it (picture FM47). Local frame as in the bays: x along the wall, y up from the
// deck, z out of the wall. Each call adds itself to `q`.
import { hash, Part, pick, type Coat, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { ball, box, Faces, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { reflector } from './dispatch-shift';
import { chain } from './loader-arm';
import { blob, vice } from './tool-board';
import { TOOLS, type ToolName } from './tools';

const { PI, sin, cos, atan2, hypot } = Math;
export const bar = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, c = 0.006, o: Coat = {}) => q.add(m, box(w, h, d, c).translate(x, y, z), { shade, wear: m === 'hullBlack' ? 0.5 : 1.4, ...o });
export const ringAt = (x: number, y: number, z: number, r: number, n = 16): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [x + r * cos((i * 2 * PI) / n), y, z + r * sin((i * 2 * PI) / n)]);

/** A pressed cup handle on a face at z. */
export const cup = (q: Part, x: number, y: number, z: number, r = 0.045) => q.add('steel', turn([[r, 0], [r * 0.96, r * 0.32], [r * 0.62, r * 0.66], [0, r * 0.78]], 16, { from: PI, arc: PI, soft: true }).translate(x, y - r * 0.3, z), { shade: 0.85, wear: 1.6 });
/** A drawer front with its gap all round. */
export function drawer(q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, shade: number) {
  bar(q, 'black', x, y, z - 0.004, w + 0.016, h + 0.016, 0.01, 1, 0); bar(q, m, x, y, z + 0.008, w, h, 0.022, shade, 0.005, { wear: m === 'hullBlack' ? 0.5 : 1.4 }); cup(q, x, y + 0.01, z + 0.019, Math.min(0.048, h * 0.36));
}
interface BenchLook { h?: number; top?: Paint; shade?: number; drawers?: -1 | 1 | 0; shelf?: boolean; frame?: Paint; open?: number }
/** A steel bench: lipped top, bolted angle legs on foot plates, braces, a shelf, and a bank of drawers to one side. */
export function workbench(q: Part, x: number, w: number, d = 0.76, { h = 0.9, top = 'dispatchTop', shade = 1, drawers = 0, shelf = true, frame = 'hullBlack', open = -1 }: BenchLook = {}) {
  bar(q, top, x, h - 0.02, d / 2 + 0.02, w, 0.04, d, shade, 0.006, { wear: 1.5 });
  bar(q, top, x, h + 0.03, 0.03, w, 0.1, 0.02, shade, 0.004); for (const s of [-1, 1]) bar(q, top, x + s * (w / 2 - 0.008), h + 0.012, d / 2 + 0.02, 0.016, 0.05, d, shade, 0.004);
  for (const z of [0.07, d - 0.03]) bar(q, frame, x, h - 0.08, z, w - 0.06, 0.08, 0.035, 1.15, 0.004);
  for (const s of [-1, 1]) for (const z of [0.08, d - 0.04]) {
    const lx = x + s * (w / 2 - 0.07); bar(q, frame, lx, (h - 0.04) / 2, z, 0.085, h - 0.04, 0.085, 1.1, 0.006, { wear: frame === 'hullBlack' ? 0.6 : 1.3 }); bar(q, 'castDark', lx, 0.01, z, 0.16, 0.02, 0.16, 1);
    if (z > 0.2) { for (const y of [0.2, h - 0.08, h - 0.16]) q.add('steel', hexBolt(0.012).translate(lx, y, z + 0.043), { shade: 0.85 }); for (const e of [-1, 1]) q.add('steel', hexBolt(0.011).rotateX(-PI / 2).translate(lx + e * 0.055, 0.02, z + 0.055), { shade: 0.8 }); }
  }
  if (shelf) { bar(q, 'steelDark', x, 0.2, d / 2 + 0.02, w - 0.16, 0.022, d - 0.1, 1); bar(q, frame, x, 0.19, d - 0.04, w - 0.2, 0.05, 0.03, 1.1); }
  if (drawers) {
    const dw = Math.min(0.62, w * 0.42), dx = x + drawers * (w / 2 - 0.12 - dw / 2), top0 = h - 0.13, n = 4, each = (top0 - 0.24) / n;
    bar(q, frame, dx, (top0 + 0.22) / 2, d / 2 + 0.01, dw, top0 - 0.22, d - 0.1, 0.85);
    for (let i = 0; i < n; i++) for (const s of dw > 0.5 ? [-1, 1] : [0]) { const k = i * 2 + (s > 0 ? 1 : 0), fw = s ? dw / 2 - 0.03 : dw - 0.04; if (k !== open) drawer(q, frame, dx + s * dw / 4, top0 - (i + 0.5) * each, d - 0.04, fw, each - 0.022, pick(1.2, 1.45, k, w * 10)); else pulled(q, frame, dx + s * dw / 4, top0 - (i + 0.5) * each, d - 0.04, fw, each - 0.022, 0.26, 1.35); }
  }
  q.shade(w, d, x, 0.003, d / 2, 0.8);
}
/** A drawer standing open, sockets and a ratchet bedded in felt. */
export function pulled(q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, out: number, shade: number) {
  bar(q, 'black', x, y, z - 0.004, w + 0.012, h + 0.012, 0.01, 1, 0); drawer(q, m, x, y, z + out, w, h, shade);
  for (const s of [-1, 1]) { bar(q, m, x + s * (w / 2 - 0.02), y, z + out / 2, 0.012, h * 0.8, out, shade * 0.9, 0); bar(q, 'railSteel', x + s * (w / 2 - 0.008), y - h * 0.1, z + out / 2, 0.01, 0.022, out, 0.8, 0); }
  bar(q, 'black', x, y + h * 0.12, z + out / 2, w - 0.05, 0.01, out - 0.01, 1.1, 0);
  const n = Math.floor((w - 0.08) / 0.055); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const r = 0.011 + 0.011 * (i / n) * (j ? 1 : 0.7); q.add('cutSteel', turn([[r * 0.66, 0.012], [r * 0.66, 0.028], [r, 0.028], [r, 0], [0, 0]].reverse() as unknown as V2[], 10).translate(x - w / 2 + 0.06 + i * 0.055, y + h * 0.12 + 0.005, z + out * (0.34 + j * 0.34)), { shade: 0.85 }); }
}
/** The red tool cabinet on its castors; the third drawer was left open. */
export function cabinet(q: Part, x: number, z: number, m: Paint = 'red', seed = 1) {
  const w = 0.66, d = 0.46, base = 0.15, h = 0.74;
  bar(q, m, x, base + h / 2, z, w, h, d, 0.62, 0.01, { wear: 1.5 }); bar(q, 'steelDark', x, base + h + 0.008, z, w + 0.02, 0.016, d + 0.02, 1);
  for (const s of [-1, 1]) { bar(q, 'steelDark', x + s * (w / 2 + 0.004), base + h + 0.02, z, 0.012, 0.036, d + 0.02, 1.1, 0.003); bar(q, 'steelDark', x, base + h + 0.02, z + s * (d / 2 + 0.004), w + 0.02, 0.036, 0.012, 1.1, 0.003); }
  let y = base + h - 0.02; for (const [i, dh] of [0.09, 0.09, 0.12, 0.14, 0.2].entries()) { y -= dh / 2 + 0.01; if (i === 2) pulled(q, m, x, y, z + d / 2, w - 0.05, dh, 0.3, 0.68); else drawer(q, m, x, y, z + d / 2, w - 0.05, dh, pick(0.6, 0.72, i, seed)); y -= dh / 2; }
  for (const s of [-1, 1]) for (const e of [-1, 1]) { q.add('rubber', turn([[0, -0.02], [0.056, -0.02], [0.062, -0.012], [0.062, 0.012], [0.056, 0.02], [0, 0.02]], 20).rotateZ(PI / 2).rotateY(0.4 * s).translate(x + s * 0.26, 0.062, z + e * 0.17)); bar(q, 'steel', x + s * 0.26, 0.125, z + e * 0.17, 0.06, 0.05, 0.07, 0.8); }
  q.add('railSteel', tube([[x + w / 2, base + h - 0.1, z - 0.16], [x + w / 2 + 0.06, base + h - 0.1, z - 0.14], [x + w / 2 + 0.06, base + h - 0.1, z + 0.14], [x + w / 2, base + h - 0.1, z + 0.16]], 0.012, 8), { shade: 0.85 });
  q.shade(w, d, x, 0.003, z, 0.85);
  return base + h + 0.016;
}
export type Hang = [ToolName, number, number, number, number?, number?];
/** A punched board in an angle frame, its tools in painted outlines; `missing` ones leave the outline. Centre x, y. */
export function toolBoard(q: Part, x: number, y: number, w: number, h: number, tools: Hang[], missing: number[] = [], m: Paint = 'coldSageDeep') {
  const Z = 0.045; bar(q, m, x, y, 0.028, w, h, 0.02, 0.85, 0.002, { wear: 1.2 });
  for (const s of [-1, 1]) { bar(q, 'hullBlack', x + s * (w / 2), y, 0.04, 0.045, h + 0.045, 0.05, 1.15); bar(q, 'hullBlack', x, y + s * (h / 2), 0.04, w - 0.045, 0.045, 0.05, 1.15); for (const e of [-1, 1]) q.add('steel', hexBolt(0.012).translate(x + s * w / 2, y + e * h / 2, 0.065), { shade: 0.85 }); }
  const line = new Faces(), pocket = new Faces();
  for (const [k, [kind, tx, ty, l, v = 0, a = 0]] of tools.entries()) {
    const c = cos(a), s = sin(a), X = x + tx, Y = y + ty, t = new Part();
    TOOLS[kind](t, l, v, (ax, ay, bx, by, r) => { const p = [X + ax * c - ay * s, Y + ax * s + ay * c, X + bx * c - by * s, Y + bx * s + by * c] as const; blob(line, ...p, r + 0.014, Z - 0.002); blob(pocket, ...p, r + 0.009, Z + 0.004); });
    q.add('steel', rod(0.006, 0.08, 6).rotateX(PI / 2).translate(X, Y + 0.006, Z - 0.01), { shade: 0.8 });
    if (!missing.includes(k)) q.merge(t, X, Y, Z + 0.045, 0, 0, a + (a ? 0 : 0.03 * (hash(k, w * 10, 3) - 0.5)));
  }
  if (!line.empty) { q.add('white', line.build(), { shade: 0.5 }); q.add('rubber', pocket.build(), { shade: 0.9 }); }
}
export const row = (kind: ToolName, n: number, x0: number, x1: number, y: number, l0: number, l1: number, v = 0): Hang[] => Array.from({ length: n }, (_, i): Hang => { const t = n > 1 ? i / (n - 1) : 0; return [kind, x0 + (x1 - x0) * t, y, l0 + (l1 - l0) * t, v]; });
/** Put a tool flat on a top at y: `turned` about the vertical. */
export function lay(q: Part, kind: ToolName, x: number, y: number, z: number, l: number, turned: number, v = 0) { const t = new Part(); TOOLS[kind](t, l, v, () => {}); q.merge(t, x, y + 0.016, z, turned, -PI / 2); }
/** The bench vice, jaws to the front. */
export function benchVice(q: Part, x: number, y: number, z: number) { const t = new Part(); vice(t, 0); q.merge(t, x, y - 0.9, z - 0.3); }

/** A sprung lamp on two arms, from its foot at x, y, z: elbow over `ex`, head at `hx`, `hy` and `hz` above and out. Lays its light on the work. */
export function jointed(q: Part, x: number, y: number, z: number, [ex, ey, ez]: V3, [hx, hy, hz]: V3, glow = 0.4, m: Paint = 'foundryOrange', shade: Paint = 'hullBlack') {
  q.add('castDark', turn([[0, 0], [0.07, 0], [0.07, 0.016], [0.026, 0.028], [0.022, 0.07], [0, 0.07]], 20).translate(x, y, z), { shade: 1 });
  const a: V3 = [x, y + 0.07, z], e: V3 = [x + ex, y + ey, z + ez], h: V3 = [x + hx, y + hy, z + hz];
  for (const [p, r] of [[a, e], [e, h]] as const) {
    const l = hypot(r[0] - p[0], r[1] - p[1]) || 1, n: V3 = [-(r[1] - p[1]) / l, (r[0] - p[0]) / l, 0];
    for (const s of [-1, 1]) q.add(m, tube([[p[0] + s * 0.014 * n[0], p[1] + s * 0.014 * n[1], p[2]], [r[0] + s * 0.014 * n[0], r[1] + s * 0.014 * n[1], r[2]]], 0.0075, 7), { shade: 0.8, wear: 1.5, shadow: false });
    q.add('steel', tube([[p[0] + 0.03 * n[0], p[1] + 0.03 * n[1], p[2]], [p[0] + (r[0] - p[0]) * 0.45 + 0.03 * n[0], p[1] + (r[1] - p[1]) * 0.45 + 0.03 * n[1], p[2] + (r[2] - p[2]) * 0.45]], 0.0055, 5), { shade: 0.9, shadow: false });
  }
  for (const p of [a, e, h]) q.add('steelDark', rod(0.024, 0.05, 14).rotateX(PI / 2).translate(p[0], p[1], p[2] - 0.025), { shade: 1.1, shadow: false });
  const shell = turn([[0.13, 0], [0.126, 0.02], [0.1, 0.075], [0.056, 0.112], [0.04, 0.17], [0, 0.175]], 26); q.add(shade, shell.translate(h[0], h[1] - 0.17, h[2]), { shade: shade === 'hullBlack' ? 1.05 : 1.5, wear: shade === 'hullBlack' ? 0.6 : 1.6, shadow: false });
  q.merge(reflector(0.126, 0.1), h[0], h[1] - 0.172, h[2]);
  if (glow) q.wash(0xffd9a6, glow, 0.8, 0.6, h[0], y + 0.006, h[2], 0, -PI / 2);
}
/** A chain block on its eye: geared drum, load fall with a hook, and the loop you pull. `drop` is from the eye to the hook's throat. */
export function chainBlock(q: Part, x: number, y: number, z: number, drop: number, loop = 0.9) {
  q.add('steel', tube(Array.from({ length: 13 }, (_, i): V3 => [x + 0.03 * cos((i * PI) / 6), y - 0.02 + 0.045 * sin((i * PI) / 6), z]), 0.011, 7), { shade: 0.9 });
  q.add('foundryOrange', turn([[0, -0.075], [0.09, -0.075], [0.11, -0.055], [0.11, 0.055], [0.09, 0.075], [0, 0.075]], 26).rotateX(PI / 2).translate(x, y - 0.17, z), { shade: 0.85, wear: 1.6 });
  q.add('steel', turn([[0, 0], [0.05, 0], [0.046, 0.012], [0, 0.012]], 18).rotateX(PI / 2).translate(x, y - 0.17, z + 0.076), { shade: 0.8 }); for (let i = 0; i < 6; i++) q.add('steel', hexBolt(0.01).translate(x + 0.08 * cos(i * 1.047), y - 0.17 + 0.08 * sin(i * 1.047), z + 0.068), { shade: 0.9 });
  const hy = y - drop; chain(q, [x, y - 0.27, z], [x, hy + 0.16, z], 0.0085, 0, 'railSteel', 0.8);
  q.add('castDark', rod(0.03, 0.06, 12).translate(x, hy + 0.1, z), { shade: 1 }); q.add('castDark', tube([[x, hy + 0.11, z], [x + 0.005, hy + 0.06, z], [x + 0.055, hy + 0.02, z], [x + 0.05, hy - 0.04, z], [x, hy - 0.06, z], [x - 0.05, hy - 0.03, z], [x - 0.055, hy + 0.01, z]], (t) => 0.018 - 0.008 * t, 9), { shade: 0.9 });
  for (const s of [-1, 1]) chain(q, [x + s * 0.045 + 0.05, y - 0.2, z + 0.06], [x + s * 0.035 + 0.06, y - 0.2 - loop, z + 0.07], 0.0055, 0, 'steel', 0.75); chain(q, [x + 0.025, y - 0.2 - loop, z + 0.07], [x + 0.095, y - 0.2 - loop, z + 0.07], 0.0055, 0.05, 'steel', 0.75);
}
/** A screw stand with a vee top at height h. */
export function jackStand(q: Part, x: number, z: number, h: number, m: Paint = 'foundryAmber') {
  const k = h * 0.58; for (const s of [-1, 1]) for (const e of [-1, 1]) { q.add(m, tube([[x + s * 0.05, k, z + e * 0.05], [x + s * 0.17, 0.02, z + e * 0.19]], 0.021, 6), { shade: 0.75, wear: 1.6 }); bar(q, m, x + s * 0.175, 0.01, z + e * 0.195, 0.09, 0.02, 0.09, 0.7); }
  for (const e of [-1, 1]) { bar(q, m, x, k * 0.35, z + e * 0.145, 0.25, 0.03, 0.014, 0.7); bar(q, m, x + e * 0.13, k * 0.35, z, 0.014, 0.03, 0.28, 0.7); }
  q.add(m, rod(0.062, 0.1, 14).translate(x, k - 0.04, z), { shade: 0.8, wear: 1.5 }); q.add('railSteel', rod(0.027, h - k - 0.08, 14).translate(x, k + 0.02, z), { shade: 0.8 }); for (let y = k + 0.08; y < h - 0.1; y += 0.022) q.add('steel', tube(ringAt(x, y, z, 0.028, 9), 0.0035, 4), { shade: 0.6, shadow: false });
  q.add('steel', tube([[x - 0.12, k + 0.1, z + 0.02], [x + 0.12, k + 0.1, z + 0.02]], 0.01, 7), { shade: 0.9 });
  q.add('castDark', plate([[-0.11, 0.03], [-0.085, 0.045], [0, -0.03], [0.085, 0.045], [0.11, 0.03], [0.03, -0.075], [-0.03, -0.075]].reverse() as unknown as V2[], 0.15, { back: true, c: 0.006 }).translate(0, 0, 0.075).rotateY(PI / 2).translate(x, h - 0.02, z), { shade: 1 });
}
/** A straight tin with a lid or paint in it, and a paper label. */
export function tin(q: Part, x: number, y: number, z: number, r: number, h: number, m: Paint = 'castGrey', full?: Paint) {
  q.add(m, turn([[0, 0], [r, 0], [r, 0.004], [r * 0.975, 0.008], [r * 0.975, h - 0.008], [r, h - 0.004], [r, h], [r * 0.9, h], [r * 0.9, h - (full ? 0.03 : 0.006)], [0, h - (full ? 0.03 : 0.006)]], 22).translate(x, y, z), { shade: 0.85, wear: 1.5 });
  if (full) { q.add(full, rod(r * 0.89, 0.004, 18).translate(x, y + h - 0.032, z), { wear: 0 }); for (let k = 0; k < 3; k++) { const a = 0.5 + k * 0.7 + x * 9, l = 0.04 + 0.05 * hash(k, x * 50); q.add(full, tube([[x + r * 1.0 * cos(a), y + h, z + r * sin(a)], [x + r * 1.01 * cos(a), y + h - l, z + r * 1.01 * sin(a)]], (t) => 0.007 + 0.004 * t, 6), { wear: 0 }); } }
  else q.add('dispatchCream', turn([[r * 0.985, h * 0.25], [r * 0.985, h * 0.72]], 12, { from: -PI * 0.8, arc: PI * 0.6 }).translate(x, y, z), { shade: 0.6, wear: 0.4 });
}
/** Gas bottles chained in a two-wheeled cart. */
export function bottles(q: Part, x: number, z: number) {
  for (const [s, m] of [[-1, 'castDark'], [1, 'castTeal']] as const) {
    const X = x + s * 0.125; q.add(m, turn([[0, 0.1], [0.1, 0.104], [0.108, 0.12], [0.108, 1.2], [0.09, 1.29], [0.045, 1.35], [0.034, 1.4], [0, 1.4]], 26).translate(X, 0, z), { shade: 0.85, wear: 1.6 });
    q.add('brass', rod(0.02, 0.09, 8).translate(X, 1.4, z), { shade: 0.9 }); q.add('brass', rod(0.024, 0.1, 6).rotateX(PI / 2).translate(X, 1.45, z), { shade: 0.9 }); q.add('steelDark', turn([[0.012, 0], [0.034, 0], [0.034, 0.012], [0.012, 0.012]], 14).translate(X, 1.49, z));
    for (const e of [-1, 1]) { q.add('brass', turn([[0, 0], [0.036, 0], [0.036, 0.02], [0, 0.02]], 18).rotateX(PI / 2).translate(X + e * 0.043, 1.53 - 0.02 * e, z + 0.1), { shade: 0.85 }); q.add('cream', turn([[0, 0.021], [0.031, 0.021]].reverse() as unknown as V2[], 16).rotateX(PI / 2).translate(X + e * 0.043, 1.53 - 0.02 * e, z + 0.1), { shade: 0.9, wear: 0 }); }
  }
  for (const s of [-1, 1]) { q.add('hullBlack', tube([[x + s * 0.27, 0.1, z - 0.13], [x + s * 0.27, 1.12, z - 0.15], [x + s * 0.24, 1.24, z - 0.22]], 0.016, 8), { shade: 1.2 }); q.add('rubber', turn([[0.05, -0.022], [0.115, -0.022], [0.125, -0.01], [0.125, 0.01], [0.115, 0.022], [0.05, 0.022]], 24).rotateZ(PI / 2).translate(x + s * 0.32, 0.125, z - 0.1)); q.add('steel', rod(0.055, 0.03, 16).rotateZ(PI / 2).translate(x + s * 0.32 + 0.015, 0.125, z - 0.1), { shade: 0.8 }); }
  bar(q, 'hullBlack', x, 0.09, z, 0.56, 0.02, 0.34, 1.2); for (const y of [0.55, 1.0]) { bar(q, 'hullBlack', x, y, z - 0.14, 0.54, 0.05, 0.02, 1.2); chain(q, [x - 0.27, y, z - 0.1], [x + 0.27, y - 0.01, z - 0.1 + 0.001], 0.007, 0, 'steel', 0.8); chain(q, [x - 0.26, y, z + 0.11], [x + 0.26, y, z + 0.11], 0.007, 0.05, 'steel', 0.9); for (const s of [-1, 1]) chain(q, [x + s * 0.27, y, z - 0.1], [x + s * 0.262, y, z + 0.11], 0.007, 0.01, 'steel', 0.85); }
  q.shade(0.6, 0.35, x, 0.003, z, 0.8);
}
/** A caged strip on two drops from the wall, its conduit turned up out of the bay, and the light it lays. */
export function strip(q: Part, x: number, y: number, z: number, w: number, power = 15, cage = true) {
  // None of it casts: its lamp hangs in front, and would throw the strip's own shadow up the wall.
  const own = { shadow: false };
  bar(q, 'hullBlack', x, y + 0.035, z, w, 0.05, 0.13, 1.1, 0.012, own); for (const s of [-1, 1]) { q.add('hullBlack', plate([[0.06, 0.06], [0.1, -0.03], [0.115, -0.03], [0.075, 0.06]].reverse() as unknown as V2[], w, { back: true, c: 0.002 }).translate(0, 0, w / 2).rotateY(s > 0 ? -PI / 2 : PI / 2).translate(x, y, z), { shade: 1, ...own }); bar(q, 'castDark', x + s * (w / 2 + 0.012), y - 0.005, z, 0.03, 0.14, 0.2, 1, 0.006, own); }
  q.lens(box(w - 0.06, 0.06, 0.1, 0.02).translate(x, y - 0.045, z), 0xfff0d8, 3.4);
  if (cage) { const n = Math.round(w / 0.22); for (let i = 0; i <= n; i++) { const X = x - w / 2 + 0.04 + (i / n) * (w - 0.08); q.add('steelDark', tube([[X, y - 0.03, z - 0.11], [X, y - 0.095, z - 0.08], [X, y - 0.095, z + 0.08], [X, y - 0.03, z + 0.11]], 0.0045, 4), { shade: 0.8, ...own }); } }
  for (const s of [-1, 1]) q.add('hullBlack', tube([[x + s * w * 0.36, y + 0.42, 0.02], [x + s * w * 0.36, y + 0.42, z - 0.08], [x + s * w * 0.36, y + 0.34, z], [x + s * w * 0.36, y + 0.05, z]], 0.014, 7), { shade: 1.1, ...own });
  const e = x + w / 2; q.add('galvDark', tube([[e + 0.02, y + 0.01, z], [e + 0.1, y + 0.01, z], [e + 0.14, y + 0.05, z - 0.04], [e + 0.14, y + 0.07, 0.08], [e + 0.14, y + 0.14, 0.04], [e + 0.14, y + 0.95, 0.04]], 0.016, 8), { shade: 1, ...own }); for (const k of [0.3, 0.8]) bar(q, 'steel', e + 0.14, y + k, 0.035, 0.07, 0.022, 0.05, 0.8, 0.003, own);
  q.lamp(x, y - 0.3, z + 1.25, 0xfff0dc, power, 7);
  // Ten lamps can't light eight bays at once, so each pool is also laid on the wall and, fainter, on the deck, and never goes out.
  q.wash(0xffdcb2, 0.3, w * 1.9, 3.4, x, y - 0.85, 0.05); q.wash(0xffdcb2, 0.13, w * 1.7, 2.9, x, 0.03, 1.35, 0, -PI / 2);
}
/** Cloth or strip curtain hanging in folds along x from the origin, `w` wide and `h` deep below it. */
export function drape(w: number, h: number, folds: number, amp: number, seed = 1) {
  const f = new Faces(), n = folds * 6, at = (i: number, t: number): V3 => { const u = i / n, a = amp * (0.75 + 0.5 * hash(seed, Math.floor(u * folds))) * (0.55 + 0.45 * t); return [u * w, -h * t, a * sin(u * folds * 2 * PI + 0.5 * sin(u * 9 + seed))]; };
  for (const back of [1, -1]) for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const v = (j: number, t: number) => { const p = at(j, t), l = at(j - 0.5, t), r = at(j + 0.5, t), dx = r[0] - l[0], dz = r[2] - l[2], m = hypot(dx, dz) * back; return { p: [p[0], p[1], p[2] + 0.004 * back] as V3, n: [-dz / m, 0, dx / m] as V3, uv: [p[0], p[1]] as V2, shade: 0.72 + 0.3 * (0.5 + (0.5 * p[2] * back) / (amp * 1.25)) }; };
    const [a, b, c, d] = [v(i, (k + 1) / 2), v(i + 1, (k + 1) / 2), v(i + 1, k / 2), v(i, k / 2)]; if (back > 0) f.quad(a, b, c, d); else f.quad(b, a, d, c);
  }
  return f.build();
}
/** Hose or cable coiled on a hook at x, y: `n` turns hanging `l` down. */
export function coil(q: Part, x: number, y: number, z: number, l: number, n: number, m: Paint, r = 0.012, w = 0.09) {
  q.add('steel', tube([[x, y, z - 0.1], [x, y - 0.01, z], [x, y + 0.04, z + 0.05]], 0.011, 6), { shade: 0.9 });
  for (let k = 0; k < n; k++) q.add(m, tube(Array.from({ length: 19 }, (_, i): V3 => { const a = (i / 18) * 2 * PI, s = 1 - 0.07 * k; return [x + w * s * sin(a) * (1 - 0.35 * cos(a)), y - (l * s * (1 - cos(a))) / 2 + 0.008, z + 0.012 * (k - n / 2) + 0.008 * sin(a * 3 + k)]; }), r, 7), { shade: pick(0.85, 1.1, k, x * 20) });
}
/** Conduit or pipe clipped along a path, a clip at each marked point. */
export function run(q: Part, m: Paint, pts: V3[], r: number, clips: V3[] = [], shade = 0.9) { q.add(m, tube(pts, r, 9), { shade, wear: 1.3 }); for (const [x, y, z] of clips) bar(q, 'steel', x, y, z / 2, r * 2 + 0.05, 0.022, z + r, 0.8, 0.003); }
/** A rag as it was dropped. */
export function rag(q: Part, x: number, y: number, z: number, s: number, seed: number, m: Paint = 'jacket') {
  const n = 13, pts: V2[] = Array.from({ length: n }, (_, i): V2 => { const a = (i / n) * 2 * PI, r = s * (0.6 + 0.4 * hash(seed, i)); return [r * cos(a), r * 0.8 * sin(a)]; });
  q.add(m, plate(pts, 0.008, { back: true, c: 0.003 }).rotateX(-PI / 2).translate(x, y + 0.01, z), { shade: 0.5, wear: 0 }); q.add(m, ball(s * 0.42, 10, 6).scale(1, 0.3, 0.7).rotateY(seed).translate(x + 0.1 * s, y + 0.012, z), { shade: 0.62, wear: 0 });
}
export const aim = (a: V3, c: V3) => atan2(c[0] - a[0], c[2] - a[2]);
