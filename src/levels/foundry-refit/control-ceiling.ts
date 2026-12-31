// The control room's dropped ceiling: steel tees, pressed fibre tiles gone the colour of tobacco, prismatic lamps, soot round the grilles.
// Eleven winters have let a few tiles down, and the cables above them show.
import type { LevelBuilder, V3 } from '../../game/level';
import { crossings } from '../kit/ceiling';
import { hash, Part } from '../kit/paint';
import { box, Faces, tube } from '../kit/shape';
import { control, type Point } from './layout';

const { PI, hypot, min, max, floor, round } = Math;
const T = 1.2, FACE = 5.5;
/** Prismatic lamps. The first six stand where the room's real lamps burn; the rest follow the tile grid, and `dead` ones stay dark. */
const LIT: Point[] = [[-11.9, 2.9], [-26, 1.7], [-7, -10], [-18, 5], [0.8, -2.9], [-21.75, -12.7]];
const ROWS: [z: number, xs: number[]][] = [[-15.4, [-16.4, -23]], [-10, [-13.6, -19.4, -26.4, -0.6]], [-6.4, [-13, -23.4, 1.2, -29.6]], [-2.6, [-4.4, -11.6, -17, -29, -23.6]], [2.9, [-5.8, -1.4, -21.6]], [5.6, [-9.4, -3.4]]];
const DEAD = new Set(['-19.4,-10', '-29,-2.6', '-9.4,5.6']);
const GRILLES: Point[] = [[-9.6, -7.2], [-20.4, -7.2], [-15.6, 2.4], [-1.2, -6], [-26.4, -4.8]];
const near = (list: readonly Point[], x: number, z: number, dx: number, dz = dx) => list.some(([u, v]) => Math.abs(u - x) < dx && Math.abs(v - z) < dz);

export function controlCeiling(b: LevelBuilder) {
  const p = new Part(), board = new Faces(), zs = control.map(([, z]) => z), inside = (x: number, z: number) => [-1.1, 1.1].every((d) => crossings(control, 'x', z + d).some(([lo, hi]) => x > lo + 1.3 && x < hi - 1.3));
  const lamps = [...LIT, ...ROWS.flatMap(([z, xs]) => xs.map((x): Point => [x, z])).filter(([x, z]) => !near(LIT, x, z, 2.6) && inside(x, z))], live = lamps.filter(([x, z]) => !DEAD.has(`${x},${z}`));
  // A surface lamp spills most over the tiles beside it. No real light reaches a ceiling from below here, so the spill is laid into the paint.
  const spill = (x: number, z: number) => min(1.8, live.reduce((s, [u, v]) => s + 1.15 / (1 + (max(0, Math.abs(x - u) - 0.45) ** 2 + (z - v) ** 2) / 1.1), 0.62));
  for (let k = floor(min(...zs) / T); k * T < max(...zs); k++) {
    const z0 = k * T, z1 = z0 + T, zc = z0 + T / 2;
    for (const [lo, hi] of crossings(control, 'x', zc)) {
      if (hi - lo < 0.5) continue;
      p.add('dispatchSteel', box(hi - lo, 0.03, 0.036, 0).translate((lo + hi) / 2, FACE - 0.004, z0), { shade: 1.25, wear: 0, slide: true });
      for (let i = floor(lo / T); i * T < hi; i++) {
        const x0 = max(lo, i * T), x1 = min(hi, (i + 1) * T), xc = (x0 + x1) / 2, full = x1 - x0 > T - 0.01, luck = hash(i, k, 7), lot = 0.86 + 0.26 * hash(i, k);
        if (x0 > lo) p.add('dispatchSteel', box(0.036, 0.026, T, 0).translate(x0, FACE - 0.003, zc), { shade: 1.2, wear: 0, slide: true });
        if (full && near(GRILLES, xc, zc, T / 2, T / 2)) { grille(p, xc, zc, k); continue; }
        const clear = full && !near(lamps, xc, zc, 1.4, 1), gone = clear && luck < 0.014, slip = clear && luck > 0.965 ? 0.05 + 0.07 * hash(k, i) : 0;
        if (gone) { hole(p, xc, zc, i + k); continue; }
        // One corner has slipped off its tee, or the whole board has bellied with damp.
        const y = (u: number, v: number) => FACE + 0.006 - (slip && hash(i, 3, k) < 0.5 ? (u > x0 + 0.1 && v > z0 + 0.1 ? slip * 1.7 : 0) : 0), belly = slip && hash(i, 3, k) >= 0.5 ? slip : 0;
        const n = belly ? 4 : 1, at = (a: number, c: number): V3 => { const [u, v] = [x0 + ((x1 - x0) * a) / n, z0 + (T * c) / n]; return [u, y(u, v) - belly * Math.sin((PI * a) / n) * Math.sin((PI * c) / n), v]; };
        for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) {
          const q = [at(a, c), at(a + 1, c), at(a + 1, c + 1), at(a, c + 1)] as const, tone = q.map(([u, , v]) => lot * spill(u, v)) as [number, number, number, number], uv = q.map(([u, , v]): Point => [u, v]) as [Point, Point, Point, Point];
          board.flat(...q, uv, tone);
        }
        if (slip) p.decal({ kind: 'bloom', w: 1.1, h: 0.95, seed: i, strength: 0.95, color: 0x24150a }, xc, FACE - (belly ? belly * 0.35 + 0.02 : 0.004), zc, hash(i) * 6, PI / 2);
        else if (full && luck > 0.9) p.decal({ kind: 'leak', w: 0.9, h: 0.9, seed: k, strength: 0.55, color: 0x3a2614 }, xc, FACE + 0.001, zc, hash(i) * 6, PI / 2);
      }
    }
  }
  p.add('fibreTile', board.build(), { wear: 0 });
  // An angle round the walls catches every cut edge.
  control.forEach(([x, z], i) => {
    const [u, v] = control[(i + 1) % control.length], l = hypot(u - x, v - z);
    p.add('dispatchSteel', box(l, 0.05, 0.1, 0).rotateY(-Math.atan2(v - z, u - x)).translate((x + u) / 2, FACE - 0.014, (z + v) / 2), { shade: 1.2, wear: 0 });
  });
  for (const [x, z] of lamps) p.merge(troffer(!DEAD.has(`${x},${z}`)), x, FACE, z);
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

/** Two tubes behind a ribbed acrylic pan in a pressed tray, 1.2 m by 0.4. */
function troffer(on: boolean) {
  const p = new Part(), w = 1.24, d = 0.44, h = 0.105;
  for (const s of [-1, 1]) {
    p.add('dispatchSteel', box(w, h, 0.022, 0.004).translate(0, -h / 2, s * (d / 2 - 0.011)), { shade: 1.5, wear: 0.9 });
    p.add('dispatchSteel', box(0.03, h, d - 0.04, 0.004).translate(s * (w / 2 - 0.015), -h / 2, 0), { shade: 1.4, wear: 0.9 });
    for (const x of [-0.42, 0.42]) p.add('railSteel', box(0.05, 0.03, 0.016, 0.003).translate(x, -h + 0.03, s * (d / 2 + 0.006)), { shade: 0.6 });
  }
  const pan = box(w - 0.07, 0.02, d - 0.05, 0.008).translate(0, -h + 0.018, 0);
  if (on) p.lens(pan, 0xffeed6, 1.5); else p.add('cream', pan, { shade: 0.34, wear: 0 });
  // Prisms: a lattice under the pan, drawn as its shadow lines.
  for (let i = 1; i < 12; i++) p.add('dispatchCream', box(0.009, 0.012, d - 0.05, 0).translate(-w / 2 + (i * w) / 12, -h + 0.004, 0), { shade: on ? 0.9 : 0.4, wear: 0 });
  for (const z of [-0.1, 0, 0.1]) p.add('dispatchCream', box(w - 0.06, 0.012, 0.009, 0).translate(0, -h + 0.003, z), { shade: on ? 0.9 : 0.4, wear: 0 });
  return p;
}

/** A square diffuser: five nested cones, and what they blew over the tiles round them. */
function grille(p: Part, x: number, z: number, seed: number) {
  p.add('black', box(T, 0.02, T, 0).translate(x, FACE + 0.05, z));
  for (let i = 0; i < 6; i++) {
    const r = 0.57 - i * 0.098, y = FACE - 0.012 + i * 0.006;
    for (let k = 0; k < 4; k++) p.add('dispatchCream', box(2 * r, 0.012, 0.075, 0.002).rotateX(-0.42).translate(0, y, r - 0.03).rotateY((k * PI) / 2).translate(x, 0, z), { shade: 0.62 - i * 0.05, wear: 0.4 });
  }
  for (let k = 0; k < 4; k++) p.decal({ kind: 'bloom', w: 1.3, h: 0.8, seed: seed + k, strength: 0.8, color: 0x0d0a08 }, x + 0.75 * Math.cos((k * PI) / 2), FACE - 0.006, z + 0.75 * Math.sin((k * PI) / 2), (k * PI) / 2, PI / 2);
}

/** A tile is out: the void over it, two cables that sagged through, a hanger wire. */
function hole(p: Part, x: number, z: number, seed: number) {
  p.add('black', box(T - 0.04, 0.02, T - 0.04, 0).translate(x, FACE + 0.075, z), { shade: 0.5 });
  for (let k = 0; k < 3; k++) {
    const u = (hash(seed, k) - 0.5) * 0.6, dip = 0.05 + 0.16 * hash(k, seed);
    p.add(k === 1 ? 'foundryOrange' : 'rubber', tube([[x - 0.56, FACE + 0.05, z + u], [x - 0.2, FACE + 0.02 - dip, z + u * 0.8], [x + 0.25, FACE + 0.02 - dip * 0.8, z + u * 0.5 + 0.1], [x + 0.56, FACE + 0.05, z + u * 0.4 + 0.12]], 0.013 + 0.007 * hash(k), 7), { shade: k === 1 ? 0.7 : 1.3 });
  }
  p.decal({ kind: 'leak', w: 0.8, h: 0.8, seed: round(seed), strength: 0.8, color: 0x24150a }, x + T * 0.8, FACE - 0.003, z, 0, PI / 2);
}
