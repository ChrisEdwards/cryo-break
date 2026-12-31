// The two girders of the ring crane, 64 m from rail to rail. Riveted the way such a span is: hollow chords of plate and
// angle, uprights and struts of paired channels tied by lacing bars, and a gusset on both faces wherever they meet.
import type { LevelBuilder, V3 } from '../../game/level';
import { fringe, rime } from '../kit/ice';
import { Part, hash } from '../kit/paint';
import { barX, box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { keepLonger } from '../../render/tiers';
import { armoured, bolt } from './crane-cab-gear';
import { bent } from './soft-shapes';

const { PI, atan2, hypot, min, abs, sin } = Math;
// Panel points include the hoist feet, flood hangers and the four cab rods.
const NODES = [
  -84, -81, -78, -76.6, -73.8, -71, -70.2, -67, -65, -62.66, -60.88, -58.15, -55.12, -53.36, -51, -49, -46, -43, -40,
  -37.35, -34.65, -32, -29, -26, -23, -20,
];
export const bottomChord = (x: number) => 21.09 - 0.93 * min(1, (32 - abs(x + 52)) / 22);
/** Drops to bed height across the hoist and both approaches to its bypass. */
export const topChord = (x: number) => (x >= -65 && x <= -51 ? 23 : 23 + 1.47 * min(1, (32 - abs(x + 52)) / 10));

/** A length of section along x, centred. */
const bar = (section: V2[], long: number) => barX(section, long).translate(-long / 2, 0, 0);
/** (Thousands of them, six faces apiece: each goes at half the distance other small things do.) */
const rivet = (r: number) => { const g = turn([[r, 0], [0, r * 0.7]], 6, { soft: true }); keepLonger(g, 0.55); return g; };
/** A head on the face looking along z. */
const head = (p: Part, r: number, x: number, y: number, z: number, s: number, paint: 'craneOrange' | 'dispatchSteel' = 'craneOrange') =>
  p.add(paint, rivet(r).rotateX((s * PI) / 2).translate(x, y, z), { wear: 1.4, shade: 0.9, shadow: false });

/** A channel as [z, y]: its back toward +y, both lips down. */
const channel = (w: number, d: number, t: number): V2[] => [
  [-w / 2, 0], [-w / 2, -d], [-w / 2 + t, -d], [-w / 2 + t, -t], [w / 2 - t, -t], [w / 2 - t, -d], [w / 2, -d], [w / 2, 0],
];
const angle = (w: number, d: number, t: number): V2[] => [[0, 0], [0, -d], [t, -d], [t, -t], [w, -t], [w, 0]];
/** An I-beam as [z, y], centred. */
const beam = (w: number, h: number, t: number): V2[] => [
  [-w / 2, h / 2], [-w / 2, h / 2 - t], [-t / 2, h / 2 - t], [-t / 2, -h / 2 + t], [-w / 2, -h / 2 + t], [-w / 2, -h / 2],
  [w / 2, -h / 2], [w / 2, -h / 2 + t], [t / 2, -h / 2 + t], [t / 2, h / 2 - t], [w / 2, h / 2 - t], [w / 2, h / 2],
];

/** Eleven years over the ladle: the middle of the span is smoked. */
const soot = (x: number) => 0.5 * Math.exp(-(((x + 58) / 8.5) ** 2));

/** One panel's length of chord: hollow, lipped, and studded with rivets along every seam. */
function chord(long: number, k: number, upper: boolean, soot: number) {
  const p = new Part(), tone = (0.9 + 0.16 * hash(k, 4)) * (1 - soot);
  for (const s of [-1, 1]) {
    p.add('craneOrange', box(long + 0.01, 0.024, 0.6, 0.004).translate(0, s * 0.141, 0), { slide: true, wear: 1.2, shade: tone });
    p.add('craneOrange', box(long, 0.258, 0.02, 0).translate(0, 0, s * 0.2), { slide: true, wear: 0.9, shade: tone * 0.94 });
    for (const y of [-1, 1]) p.add('craneOrange', box(long, 0.06, 0.012, 0.002).translate(0, y * 0.098, s * 0.216), { wear: 1.4, shade: tone });
  }
  for (const s of [-1, 1]) for (const j of [0, 1]) {
    const w = min(1.2, long * 0.48);
    p.decal({ kind: (j + k) % 2 ? 'rust' : 'drip', w, h: 0.27, seed: k * 2 + j + s, strength: 0.75 }, (j - 0.5) * long * 0.5, -0.005, s * 0.2235, s > 0 ? 0 : PI);
  }
  const n = Math.max(2, Math.round(long / 0.2));
  for (let i = 0; i < n; i++) {
    const x = long * ((i + 0.5) / n - 0.5);
    for (const s of [-1, 1]) {
      for (const y of [-0.098, 0.098]) head(p, 0.0125, x, y, s * 0.222, s);
      if (upper) p.add('craneOrange', rivet(0.0135).translate(x, 0.153, s * 0.25), { wear: 1.4, shadow: false });
    }
  }
  return p;
}

/** Two channels back to back, tied across by lacing bars: what an upright or a strut is made of. */
function laced(long: number, wide: number, k: number, dark: number, light = false) {
  const p = new Part(), q = new Part(), t = 0.013, d = light ? 0.05 : 0.07;
  for (const s of [-1, 1])
    p.add('craneOrange', bar(channel(wide, d, t), long).rotateX((s * PI) / 2).translate(0, 0, s * 0.182), { slide: true, wear: 1.25, shade: (0.86 + 0.2 * hash(k, s)) * (1 - dark) });
  const pitch = 0.33, n = Math.max(1, Math.round((long - 0.34) / pitch)), step = (long - 0.34) / n;
  for (const y of [-1, 1]) {
    for (const e of [-1, 1]) q.add('dispatchSteel', box(0.13, 0.012, 0.37, 0.002).translate(e * (long / 2 - 0.085), y * (wide / 2 + 0.007), 0), { wear: 1.5, shade: 1.3 });
    for (let i = 0; i < n; i++) {
      const x = -long / 2 + 0.17 + (i + 0.5) * step, a = atan2(0.31, step) * (i % 2 ? 1 : -1);
      q.add('dispatchSteel', box(hypot(step, 0.31), 0.01, 0.042, 0).rotateY(a).translate(x, y * (wide / 2 + 0.006), 0), { wear: 1.4, shade: 1.25 });
    }
  }
  return [p, q] as const;
}

/** Plate on both faces of a joint, its corners cut, with the rivets that pick up each member. */
function gusset(up: number, k: number, big: boolean, dark: number, room: number) {
  const p = new Part(), w = min(big ? 0.52 : 0.4, room * 0.46), tall = big ? 0.54 : 0.42;
  const shape: V2[] = [[-w, -0.135], [w, -0.135], [w, 0.12], [w * 0.46, tall], [-w * 0.46, tall], [-w, 0.12]];
  const cut = up > 0 ? shape : shape.map(([x, y]): V2 => [x, -y]).reverse();
  for (const s of [-1, 1]) {
    p.add('craneOrange', plate(cut, 0.018, { back: true, c: 0.004 }).rotateY(s > 0 ? 0 : PI).translate(0, 0, s * 0.242), { wear: 1.5, shade: (0.94 + 0.2 * hash(k, s)) * (1 - dark) });
    const at = (x: number, y: number) => head(p, 0.0165, x, y * up, s * 0.243, s);
    for (let i = 0; i < 6; i++) for (const y of [-0.085, 0.07]) at(w * 0.88 * ((i / 5) * 2 - 1), y);
    for (const x of [-0.055, 0.055]) for (const y of [0.18, 0.27, 0.36, ...(big ? [0.45] : [])]) at(x, y);
    for (const m of [-1, 1]) for (const j of [0, 1, 2]) at(m * (w * 0.75 - j * 0.066), 0.17 + j * 0.088);
  }
  return p;
}

/** Riveted sheet that closes the last bay at each end. */
function endPanel(p: Part, a: number, x: number, z: number, side: number) {
  const mid = (a + x) / 2, wide = x - a, lo = (bottomChord(a) + bottomChord(x)) / 2 + 0.15, hi = (topChord(a) + topChord(x)) / 2 - 0.15, y = (lo + hi) / 2, tall = hi - lo;
  p.add('craneOrange', box(wide, tall + 0.1, 0.3, 0).translate(mid, y, z), { slide: true, wear: 0.9 });
  for (const s of [-1, 1]) {
    const face = z + s * 0.15;
    for (const dx of [-1.32, -0.5, 0.5, 1.32]) {
      p.add('craneOrange', box(0.09, tall, 0.05, 0.005).translate(mid + dx, y, face + s * 0.025), { wear: 1.4 });
      for (let i = 0; i < 9; i++) for (const e of [-1, 1]) head(p, 0.0135, mid + dx + e * 0.085, lo + (tall * (i + 0.5)) / 9, face + s * 0.001, s);
    }
    p.decal({ kind: 'stencil', text: '07', size: 0.86, color: 0xe9e1d0, worn: 0.24 }, mid, y + 0.05, face + s * 0.0045, s > 0 ? 0 : PI);
    for (const dx of [-0.95, 0, 0.95]) p.decal({ kind: dx ? 'rust' : 'drip', w: 0.8, h: tall * 0.8, seed: Math.round(mid + dx * 3 + side), strength: 0.6 }, mid + dx, hi - tall * 0.42, face + s * 0.0052, s > 0 ? 0 : PI);
  }
}

/** Trailing cables on their trolleys along the south girder, with the boxes and conduit they feed. */
function festoon(p: Part) {
  const z = -30 + 1.62 + 0.43, under = (x: number) => bottomChord(x) - 0.2;
  const runs: number[] = [];
  for (let x = -47; x < -21.5; x += 1.5) runs.push(x);
  for (let i = 1; i < NODES.length; i++) {
    const a = NODES[i - 1], x = NODES[i];
    if (a < -49.1 || x > -20.5) continue;
    const long = hypot(x - a, under(x) - under(a)), tilt = atan2(under(x) - under(a), x - a);
    // The track: a channel, mouth down, on a bracket at every panel point.
    p.add('galvDark', bar(channel(0.09, 0.075, 0.009), long + 0.02).rotateZ(tilt).translate((a + x) / 2, (under(a) + under(x)) / 2 + 0.04, z), { slide: true, wear: 1.4 });
    p.add('dispatchSteel', box(0.09, 0.02, 0.5, 0.004).translate(x, under(x) + 0.055, z - 0.2), { wear: 1.4 });
    p.add('dispatchSteel', box(0.05, 0.26, 0.018, 0.003).translate(x, under(x) + 0.17, z - 0.175), { wear: 1.4 });
    for (const [dz, r] of [[-0.095, 0.02], [-0.15, 0.015]]) p.add('galvDark', tube([[a, under(a) + 0.095, z + dz], [x, under(x) + 0.095, z + dz]], r, 7), { wear: 1.3 });
  }
  for (const [i, x] of runs.entries()) {
    const y = under(x);
    p.add('dispatchSteel', box(0.13, 0.05, 0.06, 0.008).translate(x, y - 0.045, z), { wear: 1.5, shade: 1.3 });
    for (const e of [-0.04, 0.04]) p.add('railSteel', rod(0.02, 0.085, 10).rotateX(PI / 2).translate(x + e, y + 0.002, z - 0.0425));
    p.add('rubber', box(0.09, 0.05, 0.15, 0.014).translate(x, y - 0.1, z), { shade: 1.5 });
    const next = runs[i + 1];
    if (next === undefined) continue;
    const drop = 0.62 + 0.4 * hash(i, 3), end = under(next);
    for (let c = 0; c < 4; c++) {
      const off = -0.055 + c * 0.037, sag = drop * (1 - c * 0.06) + 0.05 * hash(i, c);
      p.add(c === 2 ? 'galvDark' : 'rubber', tube(Array.from({ length: 15 }, (_, j): V3 => {
        const t = j / 14, u = t * 2 - 1;
        return [x + (next - x) * (t + 0.05 * sin(t * PI * 2)), y + (end - y) * t - 0.12 - sag * (1 - u * u * (0.6 + 0.4 * u * u)), z + off];
      }), 0.0135, 6), { shade: 1.35 });
    }
  }
  for (const x of [-46, -34.65, -26]) {
    const y = bottomChord(x);
    p.add('dispatchSteel', box(0.5, 0.42, 0.2, 0.018).translate(x + 0.75, y - 0.02, z - 0.08), { shade: 1.5, wear: 1.5 });
    p.add('dispatchSteel', box(0.44, 0.36, 0.02, 0.006).translate(x + 0.75, y - 0.02, z + 0.03), { shade: 1.65, wear: 1.7 });
    for (const dx of [-0.19, 0.19]) for (const dy of [-0.15, 0.15]) head(p, 0.013, x + 0.75 + dx, y - 0.02 + dy, z + 0.04, 1, 'dispatchSteel');
    p.decal({ kind: 'warning', title: 'DANGER', text: '400 V INSIDE', w: 0.19, h: 0.125 }, x + 0.75, y + 0.01, z + 0.0406);
    armoured(p, bent([[x + 0.65, y - 0.23, z - 0.08], [x + 0.64, y - 0.42, z - 0.07], [x + 0.36, y - 0.4, z - 0.1], [x + 0.2, under(x) + 0.09, z - 0.1]], 0.1), 0.02);
  }
}

export function craneGirders(b: LevelBuilder, frame: Part, detail: Part) {
  for (const side of [-1, 1]) {
    const z = -30 + side * 1.62;
    for (const [i, x] of NODES.entries()) {
      const lo = bottomChord(x), hi = topChord(x), first = i === 0, last = i === NODES.length - 1;
      const lay = (m: Part, a: number, h: number, c: number, k: number, to = frame) => to.merge(m, (a + c) / 2, (h + k) / 2, z, 0, 0, atan2(k - h, c - a));
      const run = (a: number, h: number, c: number, k: number, trim: number, wide: number, light = false) => {
        const l = hypot(c - a, k - h), ux = (c - a) / l, uy = (k - h) / l;
        for (const [n, m] of laced(l - trim * 2, wide, i, soot((a + c) / 2) * 0.8, light).entries())
          lay(m, a + ux * trim, h + uy * trim, c - ux * trim, k - uy * trim, n ? detail : frame);
      };
      if (!first && i !== 1 && !last && i !== NODES.length - 2) run(x, lo, x, hi, 0.15, 0.17);
      const big = i % 2 === 0, room = min(x - (NODES[i - 1] ?? -99), (NODES[i + 1] ?? 99) - x);
      detail.merge(gusset(1, i, big, soot(x), room), x, lo, z);
      detail.merge(gusset(-1, i + 40, big, soot(x) * 0.7, room), x, hi, z);
      if (first) continue;
      const a = NODES[i - 1], width = x - a, mid = (x + a) / 2;
      for (const [level, upper] of [[bottomChord, false], [topChord, true]] as const) lay(chord(hypot(width, level(x) - level(a)), i + (upper ? 50 : 0), upper, soot(mid) * (upper ? 0.7 : 1)), a, level(a), x, level(x));
      if (i === 1 || last) endPanel(frame, a, x, z, side);
      else if (x <= -52) run(a, topChord(a), x, lo, 0.3, 0.13, true);
      else run(a, bottomChord(a), x, hi, 0.3, 0.13, true);
      // Snow-white on the edge that faces the roof, ice off the lower one where it dripped.
      const edge = z + side * 0.29;
      rime(detail, [a, topChord(a) + 0.158, edge], [x, topChord(x) + 0.158, edge], { r: 0.036, seed: i + side * 30, cover: 0.86, step: 0.12, needles: 0.5 });
      if (hash(i, side) > 0.45) fringe(detail, [a + 0.3, bottomChord(a) - 0.153, z - side * 0.27], [x - 0.3, lo - 0.153, z - side * 0.27], { max: 0.34, seed: i, density: 6, cover: 0.45 });
      // Keep the two passages out to the winch bay clear above deck.
      b.physics_box([mid, 22.04, z], [width / 2, 1.04, 0.29]);
      if (Math.max(0, min(hi, topChord(a))) > 23.25)
        b.physics_box([mid, (hi + topChord(a) + 46) / 4, z], [width / 2, (hi + topChord(a) - 46) / 4, 0.21]);
      if (side < 0 && (x <= -76.6 || (a >= -73.8 && x <= -23))) crossFrame(detail, a, x, lo, i);
    }
  }
  // The crane's number, on a board bolted across the web where the floor can read it.
  for (const s of [-1, 1]) {
    const board = new Part(), w = 1.02, h = 0.6;
    board.add('craneOrange', plate([[-w, -h], [w, -h], [w, h], [-w, h]], 0.03, { back: true, c: 0.006 }), { wear: 1.4, shade: 1.15 });
    for (const y of [-0.42, 0.42]) board.add('dispatchSteel', box(2.3, 0.07, 0.05, 0.004).translate(0, y, -0.06), { wear: 1.4 });
    for (const x of [-0.94, -0.47, 0, 0.47, 0.94]) for (const y of [-0.53, 0.53]) head(board, 0.02, x, y, 0.001, 1, 'dispatchSteel');
    board.decal({ kind: 'stencil', text: '07', size: 0.88, color: 0xe9e1d0, worn: 0.24 }, 0, 0, 0.005);
    board.decal({ kind: 'drip', w: 1.9, h: 1.1, seed: s + 2, strength: 0.6 }, 0, 0, 0.0056);
    detail.merge(board, -30.5, 22.42, -30 + s * 1.95, s > 0 ? 0 : PI);
  }
  festoon(detail);
}

/** What holds the two girders apart: a rolled beam under the deck, one below it, and crossed angles between. */
function crossFrame(detail: Part, a: number, x: number, lo: number, i: number) {
  detail.add('dispatchSteel', bar(beam(0.16, 0.2, 0.014), 2.78).rotateY(PI / 2).translate(x, 22.91, -30), { wear: 1.5, shade: 1.35 });
  detail.add('dispatchSteel', bar(beam(0.14, 0.15, 0.012), 2.78).rotateY(PI / 2).translate(x, lo, -30), { wear: 1.5, shade: 1.2 });
  const l = hypot(2.7, 22.8 - lo), tilt = atan2(22.8 - lo, 2.7);
  for (const s of [-1, 1]) {
    detail.add('dispatchSteel', bar(angle(0.075, 0.075, 0.009), l).rotateZ(s * tilt).rotateY(PI / 2).translate(x + s * 0.022, (lo + 22.8) / 2, -30), { wear: 1.5, shade: 1.25 });
    // Each beam lands on a cleat, bolted through.
    detail.add('craneOrange', box(0.26, 0.3, 0.016, 0.004).translate(x, 22.9, -30 + s * 1.366), { wear: 1.5 });
    for (const dx of [-0.1, 0.1]) for (const dy of [-0.1, 0.1]) head(detail, 0.015, x + dx, 22.9 + dy, -30 + s * 1.357, -s);
  }
  detail.add('dispatchSteel', plate([[-0.17, -0.1], [0.17, -0.1], [0.1, 0.12], [-0.1, 0.12]], 0.012, { back: true, c: 0.002 }).rotateY(PI / 2).translate(x + 0.045, (lo + 22.8) / 2, -30), { shade: 1.4, wear: 1.5 });
  for (const dz of [-0.09, 0, 0.09]) bolt(detail, 0.013, x + (dz ? 0.04 : -0.04), 23.012, -30 + dz * 13);
  // (None in the end panel: the boarding ladder comes up through it, as it does at the east end.)
  if (i > 1 && (x < -63 || a > -53)) {
    const s = i % 2 ? 1 : -1, from: V3 = [a, bottomChord(a), -30 + 1.34 * s], to: V3 = [x, lo, -30 - 1.34 * s];
    detail.add('dispatchSteel', tube([from, to], 0.045, 6), { wear: 1.4, shade: 1.2 });
  }
}
