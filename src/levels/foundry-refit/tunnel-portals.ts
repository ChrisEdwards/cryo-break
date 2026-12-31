// The ramp's iron: built-up portals on cast shoes, the winch rope's sheaves on their own pedestals, guarded foot lamps, worn cleats,
// and walls that have been hit, cracked and patched. Also the charging row's rectifiers.
import type { V3 } from '../../game/level';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { hexBolt, stud } from '../kit/panels';
import { ball, box, Faces, plate, rod, tube, turn, type V2 } from '../kit/shape';
import type { Rib } from './layout';

const { PI, sin, cos, hypot } = Math;
const block = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, c = 0.004, wear = 0.9) => q.add(m, box(w, h, d, c).translate(x, y, z), { shade, wear });
const bolt = (q: Part, x: number, y: number, z: number, face: number, r = 0.021, shade = 0.75) => q.add('steelDark', hexBolt(r).rotateY(face > 0 ? 0 : PI).translate(x, y, z), { shade, wear: 1.3 });

/** A riveted portal `d` either side of the middle: two flanges and a set-back web with stiffeners, a lintel to match, gussets, cast shoes. */
export function builtPortal(q: Part, d: number, seed: number) {
  const M: Paint = 'craneOrange', deep = 0.34, top = 3.84, low = 3.5;
  for (const s of [-1, 1]) {
    const x = s * (d - 0.17);
    for (const e of [-1, 1]) block(q, M, x + e * 0.135, 1.92, 0, 0.026, 3.3, deep, 0.5 + 0.06 * hash(seed, s, e));
    block(q, M, x, 1.92, 0, 0.25, 3.3, 0.022, 0.3, 0);
    // Angles down the web's edges, a bolt every hand's breadth; stiffeners across.
    for (const f of [-1, 1]) for (const e of [-1, 1]) { block(q, M, x + e * 0.094, 1.92, f * 0.019, 0.056, 3.24, 0.014, 0.42, 0.002); for (let k = 0; k < 9; k++) q.add('steelDark', stud(0.013).rotateY(f > 0 ? 0 : PI).translate(x + e * 0.094, 0.52 + k * 0.335, f * 0.026), { shade: 0.6 }); }
    for (const y of [0.92, 1.62, 2.32]) for (const f of [-1, 1]) block(q, M, x, y, f * 0.09, 0.244, 0.02, 0.15, 0.5, 0.002);
    // Cast shoe: a sole, a hollowed block and two toes, bolted down at the corners.
    block(q, 'castDark', x - s * 0.01, 0.03, 0, 0.4, 0.06, 0.56, 0.85, 0.008);
    for (const f of [-1, 1]) q.add('castDark', plate([[-0.185, 0], [0.185, 0], [0.16, 0.2], [0.13, 0.27], [-0.13, 0.27], [-0.16, 0.2]], 0.075, { c: 0.01 }).translate(x, 0.06, f > 0 ? 0.24 : -0.165), { shade: 0.8, wear: 1.2 });
    for (const e of [-1, 1]) block(q, 'castDark', x + e * 0.162, 0.17, 0, 0.034, 0.22, 0.36, 0.75, 0.006);
    for (const e of [-1, 1]) for (const f of [-1, 1]) q.add('steel', hexBolt(0.026).rotateX(-PI / 2).translate(x - s * 0.01 + e * 0.14, 0.06, f * 0.258), { shade: 0.7 });
    // Gusset: a plate on each face, a rolled strip closing its long edge, bolts along the post, the lintel and the strip.
    const L = 0.86, in0 = x - s * 0.15;
    const tri: V2[] = [[0, 0], [L, 0], [L, -0.1], [0.1, -L], [0, -L]];
    for (const f of [-1, 1]) {
      const pts = tri.map(([u, v]): V2 => [-s * u, v]);
      q.add(M, plate(s < 0 ? pts : [...pts].reverse(), 0.018, { back: true, c: 0.003 }).translate(in0, low, f > 0 ? 0.158 : -0.14), { shade: 0.52, wear: 1.1 });
      const face = f > 0 ? 0.158 : -0.158;
      for (let k = 0; k < 4; k++) { bolt(q, in0 - s * 0.05, low - 0.12 - k * 0.2, face, f); bolt(q, in0 - s * (0.2 + k * 0.17), low - 0.055, face, f); }
      for (const g of [0.25, 0.5, 0.75]) bolt(q, in0 - s * (0.1 + (L - 0.1) * g - 0.045), low - L + (L - 0.1) * g + 0.045, face, f, 0.017);
    }
    const run = hypot(L - 0.1, L - 0.1);
    q.add(M, box(run + 0.04, 0.022, deep - 0.01, 0.004).rotateZ(s < 0 ? PI / 4 : -PI / 4).translate(in0 - s * (L + 0.1) / 2, low - (L + 0.1) / 2 - 0.004, 0), { shade: 0.42, wear: 1.1 });
  }
  // Lintel: the same section laid flat, spliced in the middle.
  const w = 2 * d - 0.06;
  for (const y of [top - 0.013, low + 0.013]) block(q, M, 0, y, 0, w, 0.026, deep, y > 3.7 ? 0.45 : 0.55);
  block(q, M, 0, (top + low) / 2, 0, w, top - low - 0.05, 0.022, 0.32, 0);
  const n = Math.round(w / 0.62);
  for (const f of [-1, 1]) {
    for (let k = 1; k < n; k++) block(q, M, -w / 2 + (w * k) / n, (top + low) / 2, f * 0.09, 0.02, 0.28, 0.15, 0.5, 0.002);
    block(q, M, 0.12, (top + low) / 2, f * 0.021, 0.42, 0.27, 0.02, 0.52, 0.003);
    for (const x of [-0.05, 0.03, 0.21, 0.29]) for (const y of [-0.085, 0, 0.085]) bolt(q, x, (top + low) / 2 + y, f * 0.031, f, 0.017);
  }
}

/** The rope's sheave beside a post, on a pedestal bolted to the deck. The rope lies on its top at 1.13 m. */
export function sheaveStand(q: Part, x: number) {
  const y = 0.985;
  q.add('castSteel', turn([[0.03, 0], [0.06, 0], [0.06, 0.012], [0.115, 0.02], [0.12, 0], [0.17, 0], [0.172, 0.012], [0.146, 0.034], [0.146, 0.046], [0.172, 0.068], [0.17, 0.08], [0.12, 0.08], [0.115, 0.06], [0.06, 0.068], [0.06, 0.08], [0.03, 0.08]], 30).rotateZ(PI / 2).translate(x + 0.04, y, 0), { shade: 0.6, wear: 1.4 });
  q.add('steel', rod(0.026, 0.24, 14).rotateZ(PI / 2).translate(x + 0.12, y, 0));
  for (const e of [-1, 1]) {
    // Cast cheeks, splayed to the sole, each with a capped bearing.
    const at = x + e * 0.082;
    q.add('castDark', plate([[-0.17, 0], [0.17, 0], [0.15, 0.08], [0.075, 0.42], [0.075, 0.83], [-0.075, 0.83], [-0.075, 0.42], [-0.15, 0.08]], 0.03, { back: true, c: 0.006 }).rotateY(PI / 2).translate(at + 0.015, 0.1, 0), { shade: 0.85, wear: 1.2 });
    q.add('castDark', turn([[0, 0], [0.082, 0], [0.082, 0.02], [0.06, 0.034], [0.034, 0.036], [0.034, 0.05], [0, 0.052]], 18).rotateZ(-e * PI / 2).translate(at + e * 0.012, y, 0), { shade: 0.95, wear: 1.3 });
    for (const f of [-1, 1]) q.add('steel', hexBolt(0.014).rotateY(e * PI / 2).translate(at + e * 0.015, y - 0.12, f * 0.045), { shade: 0.7 });
  }
  q.add('red', ball(0.017, 8, 6).translate(x, y + 0.02, 0.1), { shade: 0.6 });
  block(q, 'castDark', x, 0.05, 0, 0.27, 0.1, 0.42, 0.8, 0.012);
  for (const f of [-1, 1]) q.add('steel', hexBolt(0.02).rotateX(-PI / 2).translate(x, 0.1, f * 0.185), { shade: 0.7 });
}

/** A lamp at the foot of a wall from `u` to `v`: a warm tube in a trough, wire guard over it, on two brackets. `out` points into the room. */
export function footLamp(p: Part, u: V3, v: V3, out: V3) {
  const at = (g: number, o = 0, h = 0): V3 => [u[0] + (v[0] - u[0]) * g + out[0] * o, u[1] + (v[1] - u[1]) * g + h, u[2] + (v[2] - u[2]) * g + out[2] * o];
  // Trough: back and shelf as one bent sheet, so it follows the slope exactly.
  for (const [a, c, shade] of [[[0.015, 0.1], [0.015, -0.06], 0.9], [[0.015, -0.06], [0.13, -0.06], 0.55], [[0.13, -0.06], [0.13, -0.025], 1]] as const) {
    const f = new Faces(), uv: [V2, V2, V2, V2] = [[0, 0], [0, 0.3], [2, 0.3], [2, 0]];
    f.flat(at(0, a[0], a[1]), at(0, c[0], c[1]), at(1, c[0], c[1]), at(1, a[0], a[1]), uv); f.flat(at(1, a[0], a[1]), at(1, c[0], c[1]), at(0, c[0], c[1]), at(0, a[0], a[1]), uv);
    p.add('hullBlack', f.build(), { shade: shade * 1.2, wear: 1 });
  }
  p.lens(tube([at(0.1, 0.075, 0.01), at(0.9, 0.075, 0.01)], 0.024, 10), 0xffe3b8, 2.1);
  for (const g of [0.02, 0.98]) p.add('castDark', tube([at(g, 0.075, 0.01), at(g + (g < 0.5 ? 0.09 : -0.09), 0.075, 0.01)], 0.045, 12), { shade: 1.1, wear: 1.4 });
  for (let k = 0; k <= 6; k++) { const g = 0.14 + k * 0.12; p.add('steel', tube(Array.from({ length: 7 }, (_, i): V3 => { const a = -0.9 + (i / 6) * 2.9; return at(g, 0.075 + 0.05 * cos(a), 0.01 + 0.05 * sin(a)); }), 0.0045, 5), { shade: 0.6 }); }
  for (const a of [0.1, 1.1]) p.add('steel', tube([at(0.1, 0.075 + 0.05 * cos(a), 0.01 + 0.05 * sin(a)), at(0.9, 0.075 + 0.05 * cos(a), 0.01 + 0.05 * sin(a))], 0.0045, 5), { shade: 0.6 });
}

/** The tile up the ramp's outer wall: loads have swung into it. Patches, cracks and rope burns, laid out in the wall's own metres. */
export function struckTile(p: Part, a: Rib, r: Rib, start: number, seed: number, yaw: number) {
  const long = hypot(r.right[0] - a.right[0], r.right[1] - a.right[1]), T = 0.6;
  const at = (s: number, h: number, o = 0.007): V3 => { const g = s / long, x = a.right[0] + (r.right[0] - a.right[0]) * g, z = a.right[1] + (r.right[1] - a.right[1]) * g, w = hypot(a.left[0] - a.right[0], a.left[1] - a.right[1]); return [x + ((a.left[0] - a.right[0]) / w) * o, a.y + (r.y - a.y) * g + h, z + ((a.left[1] - a.right[1]) / w) * o]; };
  for (let i = Math.floor(start / T); i * T < start + long; i++) for (let j = 0; j < 5; j++) {
    // On the inside of the bend a tile can be wider than its panel: a patch is cut at the fold and goes on round it.
    const s0 = i * T - start, s1 = s0 + T, h0 = j * T, n = hash(7, i, j), e = 0.012, lo = Math.max(0, s0 + e), hi = Math.min(long, s1 - e);
    if (h0 < 0.5 || hi - lo < 0.02) continue;
    if (n < 0.06 || (i * 5 + j * 3) % 13 === 4) {
      // A spare from another lot, set by hand: a few millimetres proud and never quite the colour.
      const f = new Faces(), u = (x: number) => 0.1 + (x - s0) / T; f.flat(at(hi, h0 + e), at(hi, h0 + T - e), at(lo, h0 + T - e), at(lo, h0 + e), [[u(hi), 0.1], [u(hi), 1.1], [u(lo), 1.1], [u(lo), 0.1]]);
      p.add('hallCeramic', f.build(), { shade: n < 0.4 ? 0.4 : 0.56, wear: 0.5 });
    } else if (n > 0.82 && s0 > 0 && s1 < long) { const m = at((s0 + s1) / 2, h0 + T / 2, 0.012); p.decal({ kind: 'crack', w: 0.62, h: 0.62, seed: 1 + (i + j) % 3, strength: 0.8 }, ...m, yaw); }
  }
  const m = at(long / 2, 1.22 + 0.16 * hash(seed, 5), 0.02);
  p.decal({ kind: 'scuff', w: 1.5, h: 0.5, seed: 1 + seed % 2, strength: 0.9 }, ...m, yaw);
}

/** Hull plate down the inner wall: lapped at every rib and at head height, a rivet every 12 cm. In the wall's frame; `rise` is the floor's climb over it. */
export function rivetedPlate(q: Part, long: number, rise: number, seed: number) {
  const slope = Math.atan2(rise, long), y = (x: number) => (rise * x) / long;
  for (const e of [-1, 1]) for (const dx of [0.05, 0.115]) for (let k = 0; k < 14; k++) q.add('steel', stud(0.012, 0.01).translate(e * (long / 2 - dx), 0.62 + k * 0.185 + y(e * (long / 2 - dx)), 0.002), { shade: 1, wear: 1.2 });
  const h = 1.72 + 0.35 * (seed % 2);
  q.add('hullBlack', box(long / cos(slope), 0.13, 0.014, 0.003).rotateZ(slope).translate(0, h, 0.007), { shade: 2.4, wear: 1.5 });
  for (let k = 0, n = Math.round(long / 0.13); k < n; k++) for (const v of [-0.04, 0.04]) { const x = -long / 2 + (long * (k + 0.5)) / n; q.add('steel', stud(0.012, 0.008).translate(x, h + v + y(x), 0.014), { shade: 1, wear: 1.2 }); }
}

/** A cleat across the ramp from `a` to `c`: a flat bar on edge-worn steel, welded down. */
export function cleat(p: Part, a: V3, c: V3, seed: number) {
  const l = hypot(c[0] - a[0], c[2] - a[2]), yaw = -Math.atan2(c[2] - a[2], c[0] - a[0]);
  p.add('railSteel', box(l, 0.034, 0.05, 0.011).rotateZ(Math.atan2(c[1] - a[1], l)).rotateY(yaw).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), { shade: pick(0.42, 0.62, seed), wear: 1.8 });
}

/** One rectifier of the charging row, `n` from 1. x along the wall, z out of it. The left-hand third is the door's louvres, the right the lead. */
export function rectifier(q: Part, n: number) {
  const w = 1.22, h = 1.72, z = 0.38, m: Paint = n === 3 ? 'dispatchCream' : n % 2 ? 'dispatchSage' : 'lockerBlue', shade = n === 3 ? 0.5 : 0.48;
  // Cast feet, a plinth rail, then a folded carcass with a door hung on it.
  for (const e of [-1, 1]) { q.add('castDark', plate([[-0.13, 0], [0.13, 0], [0.12, 0.05], [0.07, 0.17], [-0.07, 0.17], [-0.12, 0.05]], 0.38, { back: true, c: 0.008 }).translate(e * (w / 2 - 0.12), 0, 0.4), { shade: 0.9, wear: 1.2 }); q.add('steel', hexBolt(0.017).rotateX(-PI / 2).translate(e * (w / 2 - 0.02), 0.05, 0.36), { shade: 0.7 }); }
  block(q, 'hullBlack', 0, 0.19, 0.2, w - 0.02, 0.06, 0.36, 1);
  block(q, m, 0, 0.21 + h / 2, 0.19, w, h, 0.35, shade, 0.022, 1.3);
  block(q, m, 0, 0.21 + h + 0.012, 0.2, w + 0.05, 0.03, 0.4, shade * 1.15, 0.01, 1.3);
  const bottom = 0.27, top = 0.21 + h - 0.06;
  block(q, m, 0, (bottom + top) / 2, 0.373, w - 0.1, top - bottom, 0.022, shade * 1.12, 0.009, 1.5);
  // Rolled edge round the door.
  const X = w / 2 - 0.075, r = 0.05, loopPts: V3[] = [];
  for (const [cx, cy, a0] of [[X - r, top - 0.025 - r, 0], [-X + r, top - 0.025 - r, 1], [-X + r, bottom + 0.025 + r, 2], [X - r, bottom + 0.025 + r, 3]]) for (let k = 0; k <= 4; k++) { const a = ((a0 + k / 4) * PI) / 2; loopPts.push([cx + r * cos(a), cy + r * sin(a), z + 0.004]); }
  q.add(m, tube([...loopPts, loopPts[0]!], 0.008, 6), { shade: shade * 1.25, wear: 1.5 });
  for (const y of [0.55, 1.62]) { for (const v of [-0.045, 0.045]) block(q, 'steelDark', -w / 2 + 0.05, y + v, z + 0.004, 0.09, 0.07, 0.014, 0.8, 0.003, 1.4); q.add('steel', rod(0.013, 0.17, 10).translate(-w / 2 + 0.045, y - 0.085, z + 0.014), { shade: 0.7 }); }
  // Two meters in black bezels and the selector.
  const Y = 1.62;
  for (const [x, unit, max, at] of [[-0.34, 'V', 60, n === 2 ? 0.34 : 0], [-0.07, 'A', 200, 0]] as const) {
    block(q, 'black', x, Y, z + 0.006, 0.23, 0.23, 0.02, 1.6, 0.012, 0.8); q.add('black', turn([[0.093, 0], [0.103, 0], [0.103, 0.014], [0.093, 0.018], [0.093, 0]], 26).rotateX(PI / 2).translate(x, Y, z + 0.015), { shade: 2.2 });
    q.decal({ kind: 'dial', unit, max, at, w: 0.19 }, x, Y, z + 0.021); for (const e of [-1, 1]) for (const f of [-1, 1]) q.add('steel', stud(0.008).translate(x + e * 0.095, Y + f * 0.095, z + 0.016));
  }
  block(q, 'black', 0.27, Y, z + 0.006, 0.18, 0.2, 0.02, 1.6, 0.012, 0.8);
  q.add('castDark', turn([[0, 0], [0.05, 0], [0.046, 0.018], [0, 0.022]], 18).rotateX(PI / 2).translate(0.27, Y, z + 0.016), { shade: 1.3 });
  q.add('red', box(0.034, 0.15, 0.036, 0.01).rotateZ(n === 2 ? 0.75 : -0.6).translate(0.27, Y, z + 0.05), { shade: 0.62, wear: 1.5 });
  q.lens(rod(0.017, 0.014, 14).rotateX(PI / 2).translate(0.45, Y + 0.05, z + 0.01), n === 2 ? 0x5fd07a : 0x2a1512, n === 2 ? 1.6 : 0.2); q.add('stainless', turn([[0.018, 0], [0.028, 0], [0.026, 0.01], [0.018, 0.012]], 16).rotateX(PI / 2).translate(0.45, Y + 0.05, z + 0.003), { shade: 0.7 });
  q.decal({ kind: 'stencil', text: String(n), size: 0.15, color: 0xe0d6bd, worn: 0.35 }, 0.45, Y - 0.08, z + 0.007);
  // Rating plate over pressed louvres, each lip throwing its own shade.
  block(q, m, -0.27, 1.27, z + 0.007, 0.42, 0.2, 0.012, shade * 1.3, 0.004, 1.2); for (const e of [-1, 1]) for (const f of [-1, 1]) q.add('steel', stud(0.008).translate(-0.27 + e * 0.185, 1.27 + f * 0.075, z + 0.013));
  for (let k = 0; k < 9; k++) { const y = 0.46 + k * 0.074; block(q, 'black', -0.27, y - 0.02, z + 0.006, 0.44, 0.018, 0.004, 1, 0); q.add(m, box(0.47, 0.044, 0.012, 0.004).rotateX(-0.62).translate(-0.27, y + 0.004, z + 0.02), { shade: shade * 1.25, wear: 1.3 }); }
  // Lifting eyes and the gland where the feed drops in.
  for (const e of [-1, 1]) { q.add('steelDark', turn([[0, 0], [0.036, 0], [0.032, 0.02], [0, 0.022]], 14).translate(e * 0.5, 0.236 + h, 0.2)); q.add('steelDark', tube(Array.from({ length: 15 }, (_, k): V3 => [e * 0.5 + 0.036 * sin((k * PI) / 7), 0.29 + h - 0.036 * cos((k * PI) / 7), 0.2]), 0.011, 7), { shade: 0.9 }); }
  for (const x of [0.22, 0.32]) { q.add('castSteel', turn([[0, 0], [0.05, 0], [0.05, 0.03], [0.038, 0.034], [0.038, 0.08], [0.03, 0.09], [0, 0.09]], 8).translate(x, 0.236 + h, 0.13), { shade: 0.6 }); q.add('galvDark', tube([[x, 0.3 + h, 0.13], [x, 3.2, 0.13], [x, 3.4, 0.05], [x, 3.42, -0.05]], 0.026, 10), { shade: 0.85 }); }
  for (const y of [2.35, 2.95]) { block(q, 'steelDark', 0.27, y, 0.12, 0.24, 0.045, 0.05, 0.9, 0.004); for (const x of [0.16, 0.38]) bolt(q, x, y, 0.145, 1, 0.011); }
}

/** The lead: a boot out of the door, then either looped on its hook or dropped on the deck. */
export function lead(q: Part, dropped: boolean) {
  const gland: V3[] = [[0.42, 0.62, 0.38], [0.42, 0.62, 0.45]];
  q.add('castDark', turn([[0, 0], [0.05, 0], [0.05, 0.02], [0.036, 0.03], [0.03, 0.07], [0, 0.07]], 16).rotateX(PI / 2).translate(0.42, 0.62, 0.378), { shade: 1.2 });
  const plug = (at: V3, turnBy: [number, number, number]) => { const s = new Part(); s.add('foundryAmber', turn([[0, 0], [0.036, 0], [0.044, 0.012], [0.044, 0.1], [0.05, 0.105], [0.05, 0.13], [0.036, 0.135], [0.03, 0.19], [0, 0.19]], 18), { shade: 0.62, wear: 1.7 }); s.add('castDark', turn([[0.03, -0.05], [0.036, -0.05], [0.036, 0], [0, 0], [0, -0.03], [0.03, -0.03]], 16)); q.merge(s, at[0], at[1], at[2], ...turnBy); };
  if (dropped) {
    const knots: V3[] = [...gland, [0.42, 0.5, 0.55], [0.41, 0.2, 0.62], [0.36, 0.06, 0.7], [0.2, 0.024, 0.86], [-0.1, 0.024, 1.0], [-0.42, 0.024, 1.2], [-0.5, 0.024, 1.44], [-0.36, 0.024, 1.6], [-0.1, 0.024, 1.58], [0.1, 0.03, 1.46], [0.2, 0.04, 1.36]];
    q.add('rubber', tube(knots.flatMap((k, i) => { const n = knots[i + 1]; return n ? [0, 0.25, 0.5, 0.75].map((g) => { const [a, c, d, e] = [knots[Math.max(0, i - 1)]!, k, n, knots[Math.min(knots.length - 1, i + 2)]!]; return [0, 1, 2].map((m) => 0.5 * (2 * c[m]! + (d[m]! - a[m]!) * g + (2 * a[m]! - 5 * c[m]! + 4 * d[m]! - e[m]!) * g * g + (3 * c[m]! - a[m]! - 3 * d[m]! + e[m]!) * g ** 3)) as V3; }) : [k]; }), 0.021, 8), { shade: 1.1 });
    plug([0.222, 0.05, 1.338], [-0.75, -PI / 2, 0]);
    return;
  }
  block(q, 'steelDark', 0.27, 1.22, 0.392, 0.1, 0.16, 0.016, 0.9, 0.004); q.add('steelDark', tube([[0.27, 1.19, 0.39], [0.27, 1.19, 0.52], [0.27, 1.23, 0.545], [0.27, 1.26, 0.545]], 0.015, 8), { shade: 0.9 });
  const turns = 5, N = 36, loop = Array.from({ length: turns * N + 1 }, (_, k): V3 => { const a = (k / N) * PI * 2 + PI / 2, R = 0.165 + 0.014 * hash(Math.floor((k / N) * 2), 3), tall = 0.33 + 0.02 * hash(Math.floor((k / N) * 2 + 0.5), 1); return [0.27 + R * cos(a), 0.88 + tall * sin(a), 0.41 + (k / N) * 0.027]; });
  q.add('rubber', tube([...gland, [0.44, 0.7, 0.46], [0.42, 0.95, 0.425], [0.36, 1.12, 0.415], ...loop, [0.13, 1.1, 0.56], [0.1, 0.9, 0.565], [0.1, 0.72, 0.56]], 0.02, 10), { shade: 1.1 });
  plug([0.1, 0.55, 0.56], [0, 0, 0]);
}
