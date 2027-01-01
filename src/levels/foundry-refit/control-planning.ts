// The end of the control room where the day's castings were planned: drawings rolled in a rack and flat in a chest, the board of pours,
// the duty hooks, and an urn, because somebody was always waiting for metal. Local frame: x along the wall, y from the floor, z out of it.
import { hash, Part, pick, type Paint } from '../kit/paint';
import { hexBolt, stud } from '../kit/panels';
import { box, rod, tube, turn, type V3 } from '../kit/shape';
import { readingLamp } from './dispatch-desk';
import { bar, DARK_FOOT, lamp } from './casting-stations';

const { PI, sin, cos } = Math;
type Solid = [x: number, width: number, depth: number, height: number];
/** The room's tile stands this far out of its outline. */
const TILE = 0.085, LIT = [0xffdcb0, 0.1, 0.1, 0.24] as const;
const ring = (r: number, y: number, n = 20) => Array.from({ length: n + 1 }, (_, i): V3 => [r * cos((i * 2 * PI) / n), y, r * sin((i * 2 * PI) / n)]);

/** A stool with a screw under its seat, worn to the wood in the middle. */
export function stool(height = 0.66) {
  const p = new Part();
  p.add('storeTimber', turn([[0, height - 0.045], [0.17, height - 0.045], [0.185, height - 0.03], [0.185, height - 0.008], [0.16, height], [0.06, height - 0.012], [0, height - 0.012]], 28), { shade: 0.55, wear: 1.4 });
  p.add('steelDark', turn([[0, height - 0.07], [0.1, height - 0.07], [0.1, height - 0.045], [0, height - 0.045]], 18), { shade: 1 });
  p.add('railSteel', rod(0.021, height - 0.36, 12).translate(0, 0.3, 0), { shade: 0.6, wear: 1.5 });
  for (let i = 0; i < 9; i++) p.add('railSteel', tube(ring(0.023, 0.35 + i * 0.024, 10), 0.004, 4), { shade: 0.5 });
  p.add('steelDark', turn([[0, 0.27], [0.042, 0.27], [0.048, 0.4], [0.036, 0.43], [0, 0.43]], 16), { shade: 0.9, wear: 1.2 });
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (PI / 2); p.add('steelDark', tube([[0.03 * cos(a), 0.4, 0.03 * sin(a)], [0.12 * cos(a), 0.29, 0.12 * sin(a)], [0.21 * cos(a), 0.02, 0.21 * sin(a)]], 0.014, 8), { shade: 1, wear: 1.3 }); p.add('rubber', rod(0.02, 0.035, 10).translate(0.212 * cos(a), 0, 0.212 * sin(a))); }
  p.add('railSteel', tube(ring(0.172, 0.155), 0.01, 7), { shade: 0.75, wear: 1.6 });
  p.shade(0.34, 0.34, 0, 0, 0, 0.8);
  return p;
}
/** Sheets in a tray: paper over paper, none square to the next, with a few ruled lines on the top one. */
function sheets(p: Part, x: number, y: number, z: number, w: number, d: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) p.add('cream', box(w * (0.9 + 0.1 * hash(seed, i)), 0.005, d * (0.9 + 0.1 * hash(seed, i, 2)), 0).rotateY(0.09 * (hash(seed, i, 3) - 0.5)).translate(x + 0.03 * (hash(seed, i, 4) - 0.5), y + i * 0.0065, z), { shade: 0.62 + 0.24 * hash(seed, i, 5) });
  const top = y + n * 0.0065; for (const [u, v, l, k] of [[-0.3, -0.25, 0.5, 0], [-0.3, 0.2, 0.62, 0], [-0.3, -0.02, 0.45, 1], [0.2, -0.02, 0.45, 1], [-0.05, 0.05, 0.3, 0]] as const) p.add('hullBlack', box(k ? 0.004 : l * w, 0.002, k ? l * d : 0.004, 0).translate(x + (k ? u : u + l / 2) * w, top, z + v * d));
}
/** The planning table's open drawer, `w` wide, standing out of a front at z = 0. */
export function openDrawer(w: number, h: number, out: number) {
  const p = new Part();
  p.add('dispatchCream', box(w, h, 0.05, 0.014).translate(0, h / 2, out), { wear: 0.8 });
  for (const s of [-1, 1]) { p.add('dispatchSteel', box(0.02, h - 0.1, out, 0.004).translate(s * (w / 2 - 0.06), h / 2, out / 2), { shade: 0.9 }); p.add('railSteel', box(0.012, 0.03, out, 0.003).translate(s * (w / 2 - 0.042), 0.12, out / 2), { shade: 0.8 }); }
  p.add('hullBlack', box(w - 0.12, 0.02, out, 0).translate(0, 0.07, out / 2), { shade: 0.8 });
  p.add('black', box(0.28, 0.07, 0.02, 0.008).translate(0, h * 0.62, out + 0.032)); p.add('railSteel', box(0.246, 0.019, 0.047, 0.006).translate(0, h * 0.67, out + 0.055));
  sheets(p, 0, h - 0.17, out / 2 - 0.01, w - 0.2, out - 0.08, 9, 3);
  return p;
}
function rolls(solid: Solid[]) {
  const p = new Part(), W = 2.7, D = 0.46;
  for (const x of [-W / 2, 0, W / 2]) for (const z of [0.1, D]) p.add('hullBlack', box(0.045, 1.98, 0.045, 0.004).translate(x, 0.99, z), { shade: 1.3, wear: 1.4 });
  for (const [k, y] of [0.22, 0.72, 1.22, 1.72].entries()) {
    for (const z of [0.1, D]) bar(p, 'hullBlack', 0, y, z, W, 0.05, 0.03, 1.2);
    for (let i = 0; i < 9; i++) bar(p, 'steelDark', -W / 2 + ((i + 0.5) * W) / 9, y + 0.02, (0.1 + D) / 2, 0.05, 0.012, D - 0.1, 0.9, 0);
    for (const s of [-1, 1]) {
      let n = 0; const count = Math.round(pick(2, 7, k, s, 4)); if (k === 3 && s > 0) continue;
      for (let row = 0; n < count && row < 3; row++) for (let j = 0; j < 4 - row && n < count; j++, n++) {
        const r = 0.04 + 0.012 * hash(k, s, n), l = 0.92 + 0.3 * hash(n, k, s), z = 0.16 + j * 0.09 + row * 0.045, x = (s * W) / 4 + 0.06 * (hash(s, n, k) - 0.5), q = new Part();
        q.add('cream', rod(r, l, 12).rotateZ(PI / 2).translate(l / 2, 0, 0), { shade: 0.5 + 0.3 * hash(n, s, k) });
        for (const e of [-1, 1]) q.add('hullBlack', rod(r * 0.62, 0.003, 10).rotateZ(PI / 2).translate(e * (l / 2 + 0.002) + 0.0015, 0, 0), { shade: 0.5 });
        for (const u of [-0.24, 0.27]) q.add(n % 3 ? 'leather' : 'red', tube(ring(r + 0.002, 0, 12).map(([a, , c]): V3 => [u * l, a, c]), 0.003, 4), { shade: 0.7 });
        p.merge(q, x, y + 0.075 + row * 0.082, z, 0.05 * (hash(k, n, s) - 0.5));
      }
    }
  }
  // Two long ones too big for it, stood in the corner of its frame.
  for (const [x, l, t] of [[W / 2 + 0.12, 1.5, 0.09], [W / 2 + 0.21, 1.32, 0.13]] as const) { const q = new Part(); q.add('cream', rod(0.05, l, 14), { shade: 0.6 }); q.add('hullBlack', rod(0.03, 0.003, 10).translate(0, l + 0.001, 0)); p.merge(q, x, 0.02, 0.32, 0, -t, 0); }
  solid.push([0.05, W + 0.4, D + 0.03, 1.98]); return p;
}
/** Who holds which job tonight. Two hooks still have their tallies. */
function duty() {
  const p = new Part(), W = 2.2, H = 0.92;
  p.add('hullBlack', box(W, H, 0.03, 0.004).translate(0, 0, 0.03), { shade: 1.1, wear: 0.4 });
  for (const s of [-1, 1]) { bar(p, 'steelDark', 0, (s * H) / 2, 0.045, W + 0.08, 0.06, 0.05, 1.3); bar(p, 'steelDark', (s * W) / 2, 0, 0.045, 0.06, H, 0.05, 1.3); for (const t of [-1, 1]) p.add('steel', hexBolt(0.014).translate(s * (W / 2 - 0.0), t * (H / 2), 0.071), { shade: 0.8 }); }
  for (let i = 0; i < 6; i++) {
    const x = -0.9 + i * 0.36; p.add('cream', box(0.27, 0.075, 0.004, 0).translate(x, 0.3, 0.048), { shade: 0.62 + 0.2 * hash(i, 9) });
    p.add('steelDark', box(0.29, 0.012, 0.012, 0.002).translate(x, 0.258, 0.052)); p.add('railSteel', tube([[x, 0.13, 0.045], [x, 0.1, 0.1], [x, 0.09, 0.13], [x, 0.13, 0.15]], 0.009, 7), { shade: 0.9 });
    if (i === 1 || i === 4) { p.add('brass', rod(0.05, 0.006, 20).rotateX(PI / 2).translate(x, 0.01, 0.11), { shade: 0.7, wear: 1.5 }); p.add('brass', tube([[x, 0.06, 0.113], [x, 0.1, 0.125]], 0.004, 5)); }
    if (i === 2) { p.add('hullBlack', turn([[0, -0.22], [0.045, -0.22], [0.05, -0.2], [0.05, -0.06], [0.03, -0.03], [0, -0.03]], 14).translate(x, 0, 0.11), { shade: 1.5 }); p.add('railSteel', tube([[x - 0.03, -0.04, 0.11], [x, 0.09, 0.12], [x + 0.03, -0.04, 0.11]], 0.004, 5)); }
  }
  for (let i = 0; i < 3; i++) p.add('cream', box(0.21, 0.28, 0.003, 0).rotateZ(0.08 * (hash(i, 2) - 0.5)).translate(-0.72 + i * 0.52 + 0.2, -0.26, 0.048 + i * 0.001), { shade: 0.55 + 0.14 * i });
  return p;
}
/** Seven shallow drawers of drawings, one left out, with the last sheet looked at on top. */
function chest(solid: Solid[]) {
  const p = new Part(), W = 1.75, D = 0.86, H = 0.98;
  p.add('coldSageDeep', box(W, H - 0.1, D - 0.05, 0.01).translate(0, 0.1 + (H - 0.1) / 2, D / 2), { shade: 0.9, wear: 1.2 }); p.add('hullBlack', box(W - 0.08, 0.1, D - 0.12, 0).translate(0, 0.05, D / 2));
  p.add('storeTimber', box(W + 0.05, 0.035, D + 0.03, 0.008).translate(0, H + 0.017, D / 2), { shade: 0.5, wear: 1.2 });
  for (let i = 0; i < 7; i++) {
    const y = 0.165 + i * 0.12, out = i === 5 ? 0.24 : 0.004 * i, z = D - 0.012 + out;
    p.add(i === 2 ? 'dispatchCream' : 'coldSage', box(W - 0.07, 0.108, 0.028, 0.006).translate(0, y, z), { wear: 1.3, shade: pick(0.86, 1.06, i, 6) });
    for (const s of [-0.48, 0.48]) { p.add('brass', box(0.1, 0.028, 0.026, 0.008).translate(s, y - 0.004, z + 0.024), { shade: 0.6, wear: 1.4 }); p.add('cream', box(0.1, 0.03, 0.004, 0).translate(s, y + 0.032, z + 0.015), { shade: 0.7 }); }
    if (out > 0.1) { for (const s of [-1, 1]) p.add('dispatchSteel', box(0.014, 0.07, out).translate(s * (W / 2 - 0.06), y, D - 0.01 + out / 2)); sheets(p, 0, y + 0.01, D + out / 2, W - 0.2, out - 0.03, 4, 8); }
  }
  sheets(p, -0.24, H + 0.037, 0.42, 0.95, 0.62, 5, 12);
  p.add('brass', box(0.6, 0.006, 0.05, 0.001).rotateY(0.3).translate(-0.2, H + 0.078, 0.5), { shade: 0.6 });
  for (const [x, z] of [[-0.66, 0.2], [0.17, 0.66]]) p.add('castDark', turn([[0, 0], [0.04, 0], [0.04, 0.03], [0.02, 0.045], [0.02, 0.06], [0, 0.065]], 14).translate(x!, H + 0.074, z!), { shade: 1 });
  p.merge(readingLamp(), 0.6, H + 0.035, 0.34, -0.5);
  p.wash(0xffd9a8, 0.42, 1.1, 0.8, 0.28, H + 0.085, 0.45, 0, -PI / 2);
  solid.push([0, W, D, H + 0.04]); return p;
}
/** The pour board: a row to a heat, a card to a mould. It stops part-way along the fifth. */
function pours() {
  const p = new Part(), W = 3.0, H = 1.5, rows = 8;
  p.add('coldSageDeep', box(W, H, 0.03, 0.004).translate(0, 0, 0.03), { shade: 0.5, wear: 0.5 });
  for (const s of [-1, 1]) { bar(p, 'steelDark', 0, (s * H) / 2, 0.05, W + 0.09, 0.07, 0.07, 1.3); bar(p, 'steelDark', (s * W) / 2, 0, 0.05, 0.07, H, 0.07, 1.3); }
  for (let r = 0; r < rows; r++) {
    const y = H / 2 - 0.12 - r * 0.18; p.add('steel', box(W - 0.1, 0.02, 0.022, 0.003).translate(0, y - 0.068, 0.056), { shade: 0.75, wear: 1.2 });
    p.add('dispatchCream', box(0.3, 0.11, 0.006, 0).translate(-W / 2 + 0.24, y, 0.052), { shade: 0.75 });
    const n = r < 4 ? 12 : r === 4 ? 5 : r === 6 ? 2 : 0;
    for (let i = 0; i < n; i++) { if (hash(r, i, 7) < 0.12) continue; const kind = hash(r, i, 1), m: Paint = kind < 0.12 ? 'red' : kind < 0.3 ? 'foundryOrange' : 'cream'; p.add(m, box(0.15, 0.115, 0.004, 0).rotateZ(0.05 * (hash(i, r, 2) - 0.5)).translate(-W / 2 + 0.52 + i * 0.198, y + 0.002, 0.058), { shade: m === 'cream' ? 0.62 + 0.25 * hash(i, r) : 0.8 }); if (m === 'cream') for (const k of [0.022, -0.004, -0.03]) p.add('hullBlack', box(0.1 - 0.04 * hash(i, r, k * 99), 0.005, 0.002, 0).translate(-W / 2 + 0.51 + i * 0.198, y + k, 0.0615)); }
  }
  // A ledge with the blank cards, a stub of chalk and a rag.
  bar(p, 'steelDark', 0, -H / 2 - 0.08, 0.12, W, 0.02, 0.16, 1.2); for (let i = 0; i < 6; i++) p.add('cream', box(0.15, 0.004, 0.11, 0).rotateY(0.2 * (hash(i, 5) - 0.5)).translate(-0.9 + 0.01 * i, -H / 2 - 0.066 + i * 0.0045, 0.13), { shade: 0.75 });
  p.add('warmGrey', box(0.17, 0.03, 0.09, 0.012).rotateY(0.4).translate(0.8, -H / 2 - 0.053, 0.13), { shade: 0.8 }); p.add('cream', rod(0.008, 0.07, 8).rotateZ(PI / 2).translate(0.5, -H / 2 - 0.06, 0.12));
  return p;
}
/** Sink, urn and mugs. The tap froze as it dripped. */
function urn(solid: Solid[]) {
  const p = new Part(), W = 2.0, D = 0.58, H = 0.92;
  p.add('coldSage', box(W, H - 0.14, D - 0.06, 0.01).translate(0, 0.1 + (H - 0.14) / 2, D / 2 - 0.02), { wear: 1.2, shade: 0.8 }); p.add('hullBlack', box(W - 0.1, 0.1, D - 0.14, 0).translate(0, 0.05, D / 2 - 0.03));
  for (let i = 0; i < 3; i++) { const x = -0.65 + i * 0.65; p.add('coldSageLight', box(0.6, 0.68, 0.025, 0.008).translate(x, 0.46, D - 0.04), { wear: 1.4, shade: pick(0.72, 0.86, i, 3) }); p.add('railSteel', tube([[x + 0.22, 0.56, D - 0.02], [x + 0.22, 0.56, D + 0.02], [x + 0.22, 0.7, D + 0.02], [x + 0.22, 0.7, D - 0.02]], 0.009, 7)); }
  // The top in four pieces round the basin.
  for (const [x, z, w, d] of [[-0.66, D / 2, 0.68, D], [0.62, D / 2, 0.76, D], [-0.04, 0.055, 0.56, 0.11], [-0.04, D - 0.05, 0.56, 0.1]] as const) p.add('steel', box(w, 0.035, d, 0.004).translate(x, H - 0.017, z), { shade: 0.62, wear: 1.5 });
  p.add('steel', box(0.56, 0.012, 0.38, 0).translate(-0.04, H - 0.2, 0.3), { shade: 0.35 }); for (const s of [-1, 1]) { p.add('steel', box(0.008, 0.2, 0.38, 0).translate(-0.04 + s * 0.276, H - 0.11, 0.3), { shade: 0.4 }); p.add('steel', box(0.56, 0.2, 0.008, 0).translate(-0.04, H - 0.11, 0.3 + s * 0.186), { shade: 0.4 }); }
  p.add('steel', box(W, 0.42, 0.02, 0.003).translate(0, H + 0.21, 0.06), { shade: 0.5, wear: 1.1 });
  p.add('brass', tube([[-0.04, H + 0.3, 0.07], [-0.04, H + 0.3, 0.16], [-0.04, H + 0.27, 0.23], [-0.04, H + 0.19, 0.24]], 0.014, 9), { shade: 0.8, wear: 1.4 }); p.add('brass', box(0.09, 0.014, 0.016, 0.005).translate(-0.04, H + 0.34, 0.13), { shade: 0.8 });
  p.ice(turn([[0, -0.2], [0.006, -0.14], [0.011, -0.05], [0.014, 0], [0, 0]], 8).translate(-0.04, H + 0.185, 0.24), 0.6);
  // The urn: a drum on feet, a domed lid, a level glass and a tap over its drip tray.
  const u = new Part(); u.add('steel', turn([[0, 0.05], [0.17, 0.05], [0.18, 0.07], [0.18, 0.44], [0.19, 0.45], [0.19, 0.47], [0.12, 0.53], [0.03, 0.55], [0.03, 0.57], [0.045, 0.6], [0, 0.61]], 32), { shade: 0.78, wear: 0.9 });
  for (let i = 0; i < 3; i++) u.add('black', rod(0.02, 0.05, 8).translate(0.13 * cos(i * 2.09), 0, 0.13 * sin(i * 2.09)));
  u.add('brass', tube([[0, 0.12, 0.17], [0, 0.12, 0.25], [0, 0.085, 0.26]], 0.013, 8), { shade: 0.9 }); u.add('black', rod(0.012, 0.05, 8).translate(0, 0.13, 0.22)); u.add('brass', tube([[0.08, 0.12, 0.17], [0.08, 0.12, 0.2], [0.08, 0.4, 0.2], [0.08, 0.4, 0.17]], 0.006, 6)); u.add('steelDark', box(0.2, 0.02, 0.14, 0.004).translate(0, 0.01, 0.27));
  for (const s of [-1, 1]) u.add('black', tube([[s * 0.18, 0.36, 0], [s * 0.235, 0.36, 0], [s * 0.235, 0.28, 0], [s * 0.18, 0.28, 0]], 0.011, 7));
  p.merge(u, 0.6, H, 0.27, -0.15);
  // Mugs on a shelf, one left on the drainer.
  bar(p, 'steelDark', 0, H + 0.72, 0.17, 1.5, 0.022, 0.24, 1.1); for (const s of [-1, 1]) p.add('steelDark', tube([[s * 0.62, H + 0.56, 0.06], [s * 0.62, H + 0.71, 0.24]], 0.01, 6));
  const mug = (m: Paint, x: number, y: number, z: number, ry: number) => { const q = new Part(); q.add(m, turn([[0, 0], [0.038, 0], [0.041, 0.01], [0.041, 0.09], [0.037, 0.09], [0.036, 0.012], [0, 0.012]], 18), { shade: 0.85, wear: 0.8 }); q.add(m, tube([[0.04, 0.075, 0], [0.068, 0.07, 0], [0.07, 0.03, 0], [0.04, 0.02, 0]], 0.0055, 6), { shade: 0.85 }); p.merge(q, x, y, z, ry); };
  for (const [i, x] of [-0.62, -0.45, -0.3, 0.02, 0.19, 0.52].entries()) mug((['cream', 'coldSage', 'cream', 'foundryOrange', 'cream', 'hullBlack'] as Paint[])[i]!, x, H + 0.732, 0.15 + 0.03 * hash(i, 3), 5 * hash(i, 4));
  mug('cream', -0.52, H, 0.33, 2.2); p.add('brass', turn([[0, 0], [0.055, 0], [0.055, 0.13], [0.058, 0.14], [0.05, 0.15], [0, 0.15]], 20).translate(-0.8, H, 0.2), { shade: 0.5, wear: 1.2 });
  for (let i = 0; i < 9; i++) p.add('steel', stud(0.008).translate(-0.9 + i * 0.225, H + 0.39, 0.072), { shade: 0.7 });
  p.decal({ kind: 'leak', w: 0.5, h: 0.5, seed: 4, strength: 0.6 }, -0.04, 0.44, D - 0.02);
  solid.push([0, W, D, H]); return p;
}

/** Everything on the two blank walls behind the table, by the edge of the room it stands on; `solid` is what to collide with. */
export function planning(edge: number): { p: Part; solid: Solid[] } | null {
  const p = new Part(), solid: Solid[] = [], stand = (make: (s: Solid[]) => Part, x: number) => { const own: Solid[] = []; p.merge(make(own), x, 0, 0.06); own.forEach(([u, w, d, h], i) => { p.shade(w, d, x + u, 0.006 + 0.004 * i, d / 2, 0.8); solid.push([x + u, w, d, h]); }); };
  if (edge === 16) { stand(rolls, 1.86); p.merge(duty(), 5.4, 1.75, TILE); lamp(p, 1.86, 2.5, 0.85, 3.2, ...LIT); lamp(p, 5.4, 2.5, 0.85, 3.2, ...LIT); }
  else if (edge === 15) { stand(chest, 1.9); p.merge(pours(), 5.4, 1.72, TILE); stand(urn, 9.0); lamp(p, 5.4, 2.62, 0.85, 3.4, ...LIT); lamp(p, 9.0, 2.45, 0.8, 2.6, ...LIT); }
  else return null;
  // The lamps' light off the ceiling and the table, over the whole wall: without it everything between two pools was black.
  // On the tile, behind the boards: a wash adds light, so in front of them it is fog.
  for (const [k, w, h, z] of [[0.13, 10.4, 4.2, 0.004], [0.1, 8, 3, 0.008]] as const) p.washWall(0xffe2bd, k, w, h, 5.4, 2.5, TILE + z, DARK_FOOT, 0.3);
  return { p, solid };
}
