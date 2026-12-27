// One recipe per ring surface. A photograph gives the colour and most of the relief; painted recipes cover what
// nobody photographed. Bake time is free, so these can do what a load-time recipe can't.
import { clamp, drawLine, fbm, lerp, makeRng, scratches, smooth, stamp, worley, wrap, type Field } from '../../src/render/materials/noise.ts';
import { RING_LAYER_SIZE as N, type RingLayer } from '../../src/render/materials/ring-layers.ts';
import { field, flatten, luma, map, reliefFrom, seam, soft, split, tileable, type Surface } from './surface.ts';

type Photo = (code: string, n: number) => Float32Array | null;
type Recipe = (photo: Photo) => Surface;
const TAU = Math.PI * 2;
const fract = (v: number) => v - Math.floor(v);

/** Paint per texel: u, v in 0..1 (v down the picture). */
function paint(fn: (u: number, v: number, i: number) => { c: [number, number, number]; h: number; rough: number }, relief: number): Surface {
  const s: Surface = { n: N, r: field(N), g: field(N), b: field(N), h: field(N), rough: field(N), relief };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, t = fn(x / N, y / N, i);
    s.r[i] = clamp(t.c[0]); s.g[i] = clamp(t.c[1]); s.b[i] = clamp(t.c[2]); s.h[i] = t.h; s.rough[i] = clamp(t.rough, 0.04, 1);
  }
  return s;
}
const lines = (seed: number, count: number, min: number, max: number, angle = -1, spread = Math.PI) => {
  const f = field(N); scratches(f, N, makeRng(seed), count, min, max, angle, spread); return f;
};

interface FromPhoto {
  /** Leave the borders alone: the picture already repeats. */
  whole?: boolean;
  flat?: { radius: number; keep: number };
  relief: number; scales: [number, number][];
  rough: (l: number, h: number, i: number) => number;
  after?: (s: Surface) => void;
}
function fromPhoto(rgb: Float32Array, o: FromPhoto, n = N): Surface {
  let ch: Field[] = split(rgb, n);
  if (o.flat) ch = flatten(ch, n, o.flat.radius, o.flat.keep);
  if (!o.whole) ch = tileable(ch, n);
  const l = luma(ch[0]!, ch[1]!, ch[2]!), h = reliefFrom(l, n, o.scales);
  const s: Surface = { n, r: ch[0]!, g: ch[1]!, b: ch[2]!, h, rough: map(l, (v, i) => o.rough(v, h[i]!, i)), relief: o.relief, seam: seam(l, n) };
  o.after?.(s);
  return s;
}
const wanted = (photo: Photo, code: string) => {
  const p = photo(code, N);
  if (!p) console.warn(`  ${code} is not there yet: painting a stand-in`);
  return p;
};

// Keep the photographed pits and scratches. Broad stains and wear belong to the placement.
function foundry(code: string, relief: number, rough: number, radius: number, keep: number): Recipe {
  return (photo) => {
    const src = photo(code, N);
    if (!src) throw new Error('Missing Foundry photograph ' + code);
    return fromPhoto(src, {
      flat: { radius, keep }, relief, scales: [[2, 1], [8, 0.65], [24, 0.35]],
      rough: (_, h) => clamp(rough - 0.48 * h, 0.18, 0.94),
    });
  };
}

export const RECIPES: Record<RingLayer, Recipe> = {
  ceramic(photo) {
    const bone = photo('FS1', N), smoke = photo('FS2', N);
    if (!bone || !smoke) throw new Error('Missing ceramic photographs');
    const grain = flatten(split(smoke, N), N, 12, 0);
    return fromPhoto(bone.map((v, i) => v * 0.65 + grain[i % 3]![Math.floor(i / 3)]! * 0.35), {
      flat: { radius: 50, keep: 0.18 }, relief: 1.2, scales: [[2, 1.5], [8, 0.65]], rough: (l) => 0.87 - l * 0.22,
    });
  },
  kilnEnamel: foundry('FS3', 0.65, 0.5, 60, 0.25),
  graphite: foundry('FS4', 0.55, 0.76, 22, 0.06),
  oxide: foundry('FS6', 1.65, 0.49, 96, 0.45),
  treadSteel: foundry('FS7', 1.1, 0.56, 26, 0.04),
  patternWood: foundry('FS9', 0.64, 0.62, 85, 0.32),
  enamel(photo) {
    // The panel faces of MT2, without their joints and screws: four clean windows, laid as one field and crossed over.
    const src = photo('MT2', 2048);
    const chips = fbm(N, 40, 40, 4, 11), broad = fbm(N, 3, 3, 4, 12), peel = fbm(N, 150, 150, 2, 13), hair = lines(14, 90, 30, 240);
    let base: Field[];
    if (src) {
      const [r, g, b] = split(src, 2048), W = 780;
      const windows = [[122, 110], [1146, 110], [122, 1140], [1146, 1140]];
      const at = (f: Field, w: number[], x: number, y: number) => f[(w[1]! + y) * 2048 + w[0]! + x]!;
      base = [r, g, b].map((f) => { const o = field(N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[y * N + x] = at(f, windows[0]!, Math.floor(x * W / N), Math.floor(y * W / N)); return o; });
      // A second window, ragged in where the first is plain, so the field carries two panels' worth of marks.
      const mix = fbm(N, 4, 4, 4, 15);
      base = base.map((o, c) => map(o, (v, i) => lerp(v, at([r, g, b][c]!, windows[3]!, Math.floor((i % N) * W / N), Math.floor(Math.floor(i / N) * W / N)), smooth(0.46, 0.54, mix[i]!))));
      base = tileable(flatten(base, N, 150, 0.35), N);
    } else base = [0.44, 0.5, 0.43].map((v) => field(N, v));
    const l = luma(base[0]!, base[1]!, base[2]!), fine = reliefFrom(l, N, [[3, 1.2], [14, 0.5]]);
    const s = paint((_u, _v, i) => {
      const scratch = hair[i]! * smooth(0.45, 0.6, broad[i]!), tone = 1 + (broad[i]! - 0.5) * 0.1 + scratch * 0.12;
      return { c: [base[0]![i]! * tone, base[1]![i]! * tone, base[2]![i]! * tone],
        h: fine[i]! + (peel[i]! - 0.5) * 0.05 - scratch * 0.06,
        rough: 0.46 + (broad[i]! - 0.5) * 0.34 + (chips[i]! - 0.5) * 0.12 + scratch * 0.12 };
    }, 0.6);
    s.seam = seam(l, N);
    return s;
  },

  brushed(photo) {
    const src = wanted(photo, 'MT9');
    if (src) return fromPhoto(src, { flat: { radius: 130, keep: 0.25 }, relief: 0.22, scales: [[2, 1.1], [9, 0.5]], rough: (l) => 0.36 + (l - 0.6) * 0.5 });
    const grain = fbm(N, 3, 380, 3, 21), coarse = fbm(N, 2, 90, 3, 22), bloom = fbm(N, 4, 4, 5, 23), smudge = fbm(N, 7, 5, 4, 24), marks = lines(25, 60, 20, 180, 0.1, 0.9);
    return paint((_u, _v, i) => {
      const g = (grain[i]! - 0.5) * 0.12 + (coarse[i]! - 0.5) * 0.08, cloud = smooth(0.5, 0.75, bloom[i]!), dull = smooth(0.52, 0.7, smudge[i]!), t = 0.66 + g + cloud * 0.06 - dull * 0.05 + marks[i]! * 0.08;
      return { c: [t * 0.985, t, t * 1.012], h: 0.5 + g * 0.5 - marks[i]! * 0.05, rough: 0.34 + cloud * 0.2 + dull * 0.1 + (grain[i]! - 0.5) * 0.2 };
    }, 0.9);
  },

  tank(photo) {
    const src = wanted(photo, 'MT10');
    if (src) return fromPhoto(src, { flat: { radius: 200, keep: 0.45 }, relief: 0.4, scales: [[2, 0.9], [8, 0.6]], rough: (l) => clamp(0.3 + (l - 0.5) * 0.55, 0.14, 0.8) });
    const grain = fbm(N, 260, 3, 3, 31), runs = fbm(N, 46, 1, 4, 32), broad = fbm(N, 3, 3, 4, 33), bead = worley(N, 60, 34), edge = fbm(N, 7, 7, 4, 35), fine = fbm(N, 60, 60, 3, 36);
    return paint((_u, v, i) => {
      // Eight old waterlines, each a crisp upper edge with bloom fading below it.
      let tide = 0;
      for (const [at, k] of [[0.08, 0.7], [0.19, 0.4], [0.31, 1], [0.44, 0.5], [0.52, 0.8], [0.7, 0.45], [0.83, 0.9], [0.94, 0.5]] as const) {
        const d = fract(v - at + (edge[i]! - 0.5) * 0.02); tide += k * Math.exp(-d * 60) * 0.6 + k * Math.exp(-((d / 0.0025) ** 2)) * 0.8;
      }
      const run = smooth(0.58, 0.82, runs[i]!) * (0.4 + broad[i]! * 0.8), drop = 1 - smooth(0.1, 0.2, bead.f1[i]! + (fine[i]! - 0.4) * 0.5);
      const g = (grain[i]! - 0.5) * 0.09, t = 0.56 + g + tide * 0.11 + run * 0.05 + (broad[i]! - 0.5) * 0.12;
      return { c: [t * 0.99, t, t * 1.0 - tide * 0.012], h: 0.5 + g * 0.3 + drop * 0.14 + tide * 0.02, rough: 0.3 + tide * 0.3 + run * 0.22 + (broad[i]! - 0.5) * 0.2 - drop * 0.18 };
    }, 1);
  },

  cast() {
    // Sand-cast iron under two thick coats: soft pebbled skin, a few sinks and runs, dirt held in the low spots.
    const pebble = worley(N, 90, 41), grit = fbm(N, 70, 70, 4, 42), swell = fbm(N, 9, 9, 4, 43), broad = fbm(N, 3, 3, 4, 44), marks = lines(45, 40, 8, 60);
    const skin = soft(map(pebble.f1, (v, i) => 1 - v * 0.9 + (grit[i]! - 0.5) * 0.9), N, 2);
    const pits = field(N), rnd = makeRng(46);
    for (let k = 0; k < 70; k++) stamp(pits, N, rnd() * N, rnd() * N, 3 + rnd() * 9, (d) => (1 - d * d) * (0.4 + rnd() * 0.02), 'max');
    return paint((_u, _v, i) => {
      const low = 1 - smooth(0.35, 0.65, skin[i]!), t = 0.6 + (broad[i]! - 0.5) * 0.12 - low * 0.1 - pits[i]! * 0.25 + marks[i]! * 0.1 + (grit[i]! - 0.5) * 0.06;
      return { c: [t, t, t], h: 0.4 + skin[i]! * 0.3 + (swell[i]! - 0.5) * 0.5 - pits[i]! * 0.3 - marks[i]! * 0.05, rough: 0.5 + low * 0.2 + (broad[i]! - 0.5) * 0.25 + (grit[i]! - 0.5) * 0.1 };
    }, 2.2);
  },

  plastic() {
    // Extruded pressure pipe: draw lines along its length (u), scuffs, chalky mineral blush, fingerprints of cold.
    const draw = fbm(N, 2, 200, 3, 51), fine = fbm(N, 190, 190, 2, 52), blush = fbm(N, 5, 5, 5, 53), dirt = fbm(N, 11, 7, 4, 54), scuff = lines(55, 120, 8, 90);
    return paint((_u, _v, i) => {
      const chalk = smooth(0.55, 0.78, blush[i]!), grime = smooth(0.56, 0.75, dirt[i]!), sc = scuff[i]! * smooth(0.42, 0.62, blush[i]!);
      const t = 0.76 + (draw[i]! - 0.5) * 0.05 + chalk * 0.05 - grime * 0.1 + sc * 0.06 + (fine[i]! - 0.5) * 0.02;
      return { c: [t + grime * 0.006, t, t - grime * 0.012], h: 0.5 + (draw[i]! - 0.5) * 0.16 + (fine[i]! - 0.5) * 0.12 - sc * 0.12, rough: 0.42 + chalk * 0.24 + grime * 0.15 + (fine[i]! - 0.5) * 0.12 + sc * 0.12 };
    }, 0.9);
  },

  rubber() {
    const fine = fbm(N, 150, 150, 3, 61), dust = fbm(N, 6, 6, 5, 62), crack = worley(N, 26, 63, fbm(N, 6, 6, 3, 64), fbm(N, 6, 6, 3, 65), 0.8), scuff = lines(66, 90, 10, 80);
    return paint((_u, _v, i) => {
      const line = 1 - smooth(0.01, 0.06, crack.f2[i]! - crack.f1[i]!), old = line * smooth(0.5, 0.7, dust[i]!), powder = smooth(0.45, 0.8, dust[i]!);
      const t = 0.36 + powder * 0.16 + (fine[i]! - 0.5) * 0.08 - old * 0.12 + scuff[i]! * 0.12;
      return { c: [t, t, t * 1.01], h: 0.5 + (fine[i]! - 0.5) * 0.3 - old * 0.2, rough: 0.74 + powder * 0.14 + (fine[i]! - 0.5) * 0.14 - scuff[i]! * 0.12 };
    }, 1.2);
  },

  jacket() {
    // Glass cloth under lagging paint: a 3 mm weave, soft dents, butt joints every metre and a lashing cord crossing them.
    const sag = fbm(N, 6, 8, 4, 71), stain = fbm(N, 7, 4, 5, 72), fuzz = fbm(N, 260, 260, 2, 73), crease = field(N), rnd = makeRng(74);
    for (let k = 0; k < 26; k++) {
      const x = rnd() * N, y = rnd() * N, a = Math.PI / 2 + (rnd() - 0.5) * 1.1, len = 60 + rnd() * 190;
      drawLine(crease, N, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 0.5 + rnd() * 0.5);
    }
    const folds = soft(crease, N, 7);
    return paint((u, v, i) => {
      const weave = Math.sin(u * TAU * 170) * Math.sin(v * TAU * 170), joint = Math.min(u, 1 - u), lap = smooth(0.012, 0.0145, joint), hem = Math.exp(-(((joint - 0.03) / 0.004) ** 2));
      const cord = Math.exp(-(((joint - 0.013 - Math.abs(fract(v * 9) - 0.5) * 0.05) / 0.0035) ** 2));
      const brown = smooth(0.55, 0.8, stain[i]!), t = 0.72 + weave * 0.03 + (fuzz[i]! - 0.5) * 0.06 - (1 - lap) * 0.3 - brown * 0.11 + cord * 0.1 - folds[i]! * 0.5;
      return { c: [t * 1.0 + brown * 0.012, t * 0.995, t * 0.965 - brown * 0.02], h: 0.4 + weave * 0.035 + (sag[i]! - 0.5) * 1.0 + lap * 0.12 + hem * 0.1 + cord * 0.3 + folds[i]! * 1.6, rough: 0.78 + (fuzz[i]! - 0.5) * 0.1 - cord * 0.1 };
    }, 1.8);
  },

  quilt(photo) {
    // MT1 is eight cells square and already lies on its hems: a corner of four by four tiles on its own.
    const mt1 = photo('MT1', 2048);
    if (mt1) {
      const crop = new Float32Array(N * N * 3);
      for (let y = 0; y < N; y++) crop.set(mt1.subarray(y * 2048 * 3, (y * 2048 + N) * 3), y * N * 3);
      return fromPhoto(crop, { whole: true, flat: { radius: 40, keep: 0.45 }, relief: 2.6, scales: [[2, 0.5], [6, 0.7], [16, 0.7]],
        rough: (l, h) => clamp(0.36 - (l - 0.6) * 0.35 + (0.5 - h) * 0.5, 0.2, 0.75) });
    }
    // Two by two cells of foil blanket. Tension folds run in from the stitched hems and tacked corners, and the foil
    // between them carries the fine facets of a sheet that has been handled.
    const S = N / 2, wrinkle = field(N), broadFold = field(N), rnd = makeRng(81);
    const fold = (f: Field, cx: number, cy: number, x: number, y: number, a: number, len: number, w: number, amp: number) => {
      const steps = Math.ceil(len), bend = (rnd() - 0.5) * 0.9;
      let px = x, py = y;
      for (let s = 0; s < steps; s++) {
        const t = s / steps, dir = a + bend * t, ww = w * (1 - t * 0.55), k = amp * (1 - t) ** 1.2 * smooth(0, 0.08, t + 0.02);
        px += Math.cos(dir); py += Math.sin(dir);
        const r = Math.ceil(ww * 2.4);
        for (let j = -r; j <= r; j++) {
          const qx = Math.round(px - Math.sin(dir) * j), qy = Math.round(py + Math.cos(dir) * j);
          if (qx < cx || qx >= cx + S || qy < cy || qy >= cy + S) continue;
          const q = qy * N + qx, v = k * Math.exp(-((j / ww) ** 2)); if (Math.abs(v) > Math.abs(f[q]!)) f[q] = v;
        }
      }
    };
    for (let cy = 0; cy < N; cy += S) for (let cx = 0; cx < N; cx += S) {
      for (let k = 0; k < 74; k++) {
        const side = Math.floor(rnd() * 4), t = 0.04 + rnd() * 0.92, inset = 16, e = inset, far = S - inset;
        const [x, y, a] = [[t * S, e, Math.PI / 2], [far, t * S, Math.PI], [t * S, far, -Math.PI / 2], [e, t * S, 0]][side]!;
        fold(wrinkle, cx, cy, cx + x!, cy + y!, a! + (rnd() - 0.5) * 0.7, S * (0.06 + rnd() ** 1.8 * 0.34), 2.4 + rnd() * 5, (rnd() < 0.62 ? 1 : -0.8) * (0.35 + rnd() * 0.65));
      }
      // From each corner, long folds toward the middle: where the tacks pull.
      for (const [qx, qy, a] of [[18, 18, 0.25], [S - 18, 18, 0.75], [S - 18, S - 18, 1.25], [18, S - 18, 1.75]] as const) for (let k = 0; k < 6; k++) {
        fold(broadFold, cx, cy, cx + qx, cy + qy, (a + (rnd() - 0.5) * 0.34) * Math.PI, S * (0.22 + rnd() * 0.42), 7 + rnd() * 10, (k % 2 ? -0.7 : 1) * (0.4 + rnd() * 0.6));
      }
    }
    const crumple = worley(N, 26, 82, fbm(N, 7, 7, 3, 83), fbm(N, 7, 7, 3, 84), 1.4), fineC = worley(N, 64, 85, fbm(N, 11, 11, 3, 86), fbm(N, 11, 11, 3, 87), 1.2);
    const facet = map(crumple.f1, (v, i) => v * 0.55 + fineC.f1[i]! * 0.25), W = soft(wrinkle, N, 1.6), B = soft(broadFold, N, 4), dust = fbm(N, 6, 9, 4, 88), grain = fbm(N, 170, 170, 2, 89);
    return paint((u, v, i) => {
      const cu = fract(u * 2), cv = fract(v * 2), x = Math.min(cu, 1 - cu), y = Math.min(cv, 1 - cv), d = Math.min(x, y);
      const lot = [0.0, 0.03, -0.025, 0.012][Math.floor(u * 2) + Math.floor(v * 2) * 2]!;
      const inner = smooth(0.022, 0.05, d), tape = 1 - smooth(0.019, 0.022, d), along = x < y ? cv : cu;
      const stitch = Math.exp(-(((d - 0.0135) / 0.003) ** 2)) * smooth(0.3, 0.5, fract(along * 58)), tack = 1 - smooth(0.018, 0.026, Math.hypot(x - 0.0, y - 0.0));
      const w = (W[i]! * 1.0 + B[i]! * 1.3) * inner, fl = (facet[i]! - 0.3) * inner;
      const t = 0.77 + lot + w * 0.05 + fl * 0.05 - (1 - inner) * (1 - tape) * 0.3 + stitch * 0.1 + tack * 0.06 - smooth(0.55, 0.8, dust[i]!) * 0.08 + (grain[i]! - 0.5) * 0.03;
      return { c: [t * 0.985, t * 0.995, t * 1.01], h: 0.4 + inner * 0.16 + tape * 0.1 + w * 0.42 + fl * 0.17 + stitch * 0.09 + tack * 0.16, rough: 0.3 + (1 - inner) * 0.16 + smooth(0.5, 0.8, dust[i]!) * 0.16 + (grain[i]! - 0.5) * 0.08 + Math.abs(w) * 0.06 };
    }, 3.4);
  },

  frost(photo) {
    const src = wanted(photo, 'MT6');
    if (src) return fromPhoto(src, { flat: { radius: 120, keep: 0.3 }, relief: 2.6, scales: [[3, 0.7], [10, 0.7], [30, 0.6]], rough: (l) => 0.62 + (1 - l) * 0.25 });
    // Clumps of feathered crystal.
    const wx = fbm(N, 9, 9, 3, 91), wy = fbm(N, 9, 9, 3, 92), a = worley(N, 16, 93, wx, wy, 1), b = worley(N, 44, 94, wx, wy, 1.6), c = worley(N, 120, 95), fine = fbm(N, 200, 200, 2, 96);
    return paint((_u, _v, i) => {
      const clump = 1 - a.f1[i]!, tuft = 1 - b.f1[i]!, needle = 1 - c.f1[i]!, h = clump * 0.45 + tuft * 0.35 + needle * 0.2 + (fine[i]! - 0.5) * 0.1, deep = 1 - smooth(0.3, 0.75, h);
      return { c: [0.93 - deep * 0.2, 0.95 - deep * 0.14, 0.97 - deep * 0.07], h, rough: 0.7 + deep * 0.15 + (fine[i]! - 0.5) * 0.1 };
    }, 2.6);
  },

  coilIce(photo) {
    const src = wanted(photo, 'MT11');
    if (src) return fromPhoto(src, { flat: { radius: 160, keep: 0.45 }, relief: 2.4, scales: [[4, 0.7], [14, 0.8], [40, 0.9]], rough: (l) => clamp(0.2 + (l - 0.45) * 0.9, 0.12, 0.85) });
    const wx = fbm(N, 5, 3, 4, 101), lobes = fbm(N, 9, 4, 4, 102), frost = fbm(N, 26, 20, 4, 103), fine = fbm(N, 180, 120, 2, 104), bubble = worley(N, 70, 105);
    return paint((u, v, i) => {
      const rib = 0.5 + 0.5 * Math.cos((u * 11 + (wx[i]! - 0.5) * 1.6) * TAU), lobe = lobes[i]!, h = rib ** 0.6 * 0.55 + lobe * 0.4, rime = smooth(0.4, 0.75, frost[i]! + (1 - rib) * 0.25), bub = (1 - smooth(0.08, 0.16, bubble.f1[i]!)) * (1 - rime);
      const t = 0.72 + h * 0.14 + rime * 0.16 + bub * 0.1 + (fine[i]! - 0.5) * 0.05;
      return { c: [t * 0.94, t * 0.985, t], h: h + rime * 0.06 + (fine[i]! - 0.5) * 0.03 * rime, rough: 0.16 + rime * 0.55 + v * 0 };
    }, 3);
  },

  basinIce(photo) {
    const src = wanted(photo, 'MT5');
    if (src) return fromPhoto(src, { flat: { radius: 220, keep: 0.6 }, relief: 0.35, scales: [[2, 0.7], [12, 0.3]], rough: (l) => clamp(0.08 + l * 0.5, 0.08, 0.5) });
    const wx = fbm(N, 4, 4, 4, 111), wy = fbm(N, 4, 4, 4, 112), big = worley(N, 5, 113, wx, wy, 1.4), small = worley(N, 13, 114, wx, wy, 1.2), cloud = fbm(N, 4, 4, 5, 115), breakup = fbm(N, 30, 30, 4, 116), fine = fbm(N, 90, 90, 3, 117), bubble = worley(N, 80, 118, wx, wy, 2);
    return paint((_u, _v, i) => {
      const c1 = (1 - smooth(0, 0.028, big.f2[i]! - big.f1[i]!)) * smooth(0.36, 0.55, breakup[i]!), c2 = (1 - smooth(0, 0.03, small.f2[i]! - small.f1[i]!)) * smooth(0.5, 0.66, cloud[i]!) * 0.5;
      const milk = smooth(0.5, 0.85, cloud[i]!) * 0.5, bub = (1 - smooth(0.06, 0.12, bubble.f1[i]!)) * smooth(0.55, 0.7, breakup[i]!), w = clamp(c1 * 0.75 + c2 + milk * 0.25 + bub * 0.4);
      return { c: [lerp(0.09, 0.72, w), lerp(0.24, 0.84, w), lerp(0.2, 0.8, w)], h: 0.5 - c1 * 0.12 + (fine[i]! - 0.5) * 0.05, rough: 0.09 + w * 0.3 + (fine[i]! - 0.5) * 0.08 + smooth(0.6, 0.8, breakup[i]!) * 0.12 };
    }, 0.7);
  },

  clad() {
    // Two 1.2 m insulated panels: a standing seam between them, planking pressed into each, water runs under the screws.
    const streak = fbm(N, 30, 2, 4, 121), broad = fbm(N, 4, 3, 5, 122), fine = fbm(N, 170, 170, 2, 123), rime = fbm(N, 40, 26, 4, 124), dents = fbm(N, 12, 10, 3, 125), marks = lines(126, 70, 12, 90, Math.PI / 2, 0.7);
    return paint((u, v, i) => {
      const p = fract(u * 2), edge = Math.min(p, 1 - p) * 1.2, lot = Math.floor(u * 2) ? 0.03 : -0.02, lap = Math.exp(-((edge / 0.013) ** 2)), groove = Math.exp(-(((edge - 0.026) / 0.007) ** 2));
      const plank = Math.abs(fract(p * 6) - 0.5) * 2, press = smooth(0.86, 0.94, plank), run = smooth(0.58, 0.86, streak[i]!), white = lap * smooth(0.5, 0.75, rime[i]!) * 0.55;
      const t = 0.73 + lot + (broad[i]! - 0.5) * 0.13 + (fine[i]! - 0.5) * 0.03 + lap * 0.05 - groove * 0.2 - run * 0.07 - press * 0.05 + marks[i]! * 0.05;
      return { c: [lerp(t * 0.97, 0.88, white), lerp(t, 0.92, white), lerp(t * 1.01, 0.94, white)], h: 0.4 + lap * 0.4 - groove * 0.08 - press * 0.1 + (dents[i]! - 0.5) * 0.35 + (fine[i]! - 0.5) * 0.02, rough: 0.42 + run * 0.18 + white * 0.35 + (broad[i]! - 0.5) * 0.25 };
    }, 2.6);
  },

  galv() {
    // Hot-dip spangle: every crystal takes the light its own way.
    const wx = fbm(N, 12, 12, 3, 131), wy = fbm(N, 12, 12, 3, 132), cells = 24, rnd = makeRng(133), lots = Array.from({ length: cells * cells }, rnd), px = lots.map(rnd), py = lots.map(rnd);
    const broad = fbm(N, 4, 4, 4, 134), white = fbm(N, 9, 6, 4, 135), fine = fbm(N, 200, 200, 2, 136), marks = lines(137, 80, 8, 70);
    return paint((u, v, i) => {
      const gx = u * cells + (wx[i]! - 0.5) * 1.2, gy = v * cells + (wy[i]! - 0.5) * 1.2, cx = Math.floor(gx), cy = Math.floor(gy); let best = 9, lot = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const k = wrap(cy + oy, cells) * cells + wrap(cx + ox, cells), d = Math.hypot(cx + ox + px[k]! - gx, cy + oy + py[k]! - gy); if (d < best) { best = d; lot = lots[k]!; } }
      const rust = smooth(0.6, 0.8, white[i]!), t = 0.58 + (lot - 0.5) * 0.13 + (broad[i]! - 0.5) * 0.1 + rust * 0.12 + marks[i]! * 0.08 + (fine[i]! - 0.5) * 0.03;
      return { c: [t * 0.985, t, t * 1.015], h: 0.5 + (lot - 0.5) * 0.02 - marks[i]! * 0.04 + rust * 0.03, rough: 0.36 + lot * 0.2 + rust * 0.28 };
    }, 1);
  },

  steel() {
    // Rolled section under one coat of dark primer: roller streaks, rubbed patches, brush marks at the joints.
    const roll = fbm(N, 3, 34, 4, 141), broad = fbm(N, 4, 4, 5, 142), grit = fbm(N, 130, 130, 3, 143), rub = fbm(N, 14, 9, 4, 144), marks = lines(145, 110, 10, 110);
    return paint((_u, _v, i) => {
      const worn = smooth(0.6, 0.76, rub[i]!), t = 0.52 + (roll[i]! - 0.5) * 0.1 + (broad[i]! - 0.5) * 0.16 + (grit[i]! - 0.5) * 0.07 + worn * 0.07 + marks[i]! * 0.1;
      return { c: [t * 0.995, t, t * 1.01], h: 0.5 + (roll[i]! - 0.5) * 0.18 + (grit[i]! - 0.5) * 0.22 - marks[i]! * 0.08, rough: 0.56 + (grit[i]! - 0.5) * 0.2 - worn * 0.16 + (broad[i]! - 0.5) * 0.2 };
    }, 1.3);
  },

  perf() {
    // 8 mm holes on 15.6 mm staggered centres, with fluff caught in some.
    const broad = fbm(N, 4, 4, 4, 151), fluff = fbm(N, 20, 20, 3, 152), fine = fbm(N, 150, 150, 2, 153), rows = 32;
    return paint((u, v, i) => {
      const row = Math.floor(v * rows), x = fract(u * rows + (row % 2) * 0.5) - 0.5, y = fract(v * rows) - 0.5, d = Math.hypot(x, y), hole = 1 - smooth(0.24, 0.27, d), lip = Math.exp(-(((d - 0.29) / 0.03) ** 2)), plug = smooth(0.62, 0.8, fluff[i]!);
      const t = lerp(0.66 + (broad[i]! - 0.5) * 0.12 + (fine[i]! - 0.5) * 0.04 + lip * 0.04, 0.05 + plug * 0.2, hole);
      return { c: [t * 0.99, t, t * 1.005], h: 0.6 - hole * 0.5 + lip * 0.05, rough: lerp(0.5, 0.95, hole) + (broad[i]! - 0.5) * 0.15 };
    }, 1.6);
  },

  soil(photo) {
    const src = wanted(photo, 'MT12');
    if (!src) return paint((_u, _v, i) => ({ c: [0.2, 0.15, 0.1], h: (i % 7) / 14, rough: 0.9 }), 1);
    // Lift the blacks a little: a wet black goes to nothing in the shade of a bed.
    return fromPhoto(src.map((v) => 0.03 + v * 0.97), { flat: { radius: 160, keep: 0.3 }, relief: 1.7, scales: [[2, 1], [7, 0.8], [20, 0.4]], rough: (l) => clamp(0.92 - l * 0.35, 0.5, 0.95) });
  },

  paver(photo) {
    const src = wanted(photo, 'MT8');
    if (!src) return paint((_u, _v, i) => ({ c: [0.5, 0.5, 0.48], h: (i % 5) / 10, rough: 0.8 }), 1);
    return fromPhoto(src, { whole: true, flat: { radius: 200, keep: 0.2 }, relief: 1.5, scales: [[2, 1], [6, 0.7]], rough: (l) => clamp(0.8 - (l - 0.4) * 0.5, 0.45, 0.95) });
  },

  lining(photo) {
    const src = wanted(photo, 'MT7');
    if (src) return fromPhoto(src, { flat: { radius: 200, keep: 0.5 }, relief: 1, scales: [[2, 1], [9, 0.6]], rough: (l) => clamp(0.2 + l * 0.35, 0.12, 0.7) });
    const broad = fbm(N, 3, 3, 5, 161), bead = worley(N, 70, 162), fine = fbm(N, 80, 80, 3, 163), edge = fbm(N, 8, 8, 4, 164), blooms = worley(N, 7, 165, broad, fine, 1);
    return paint((_u, v, i) => {
      let tide = 0; for (const at of [0.12, 0.37, 0.61, 0.8]) tide += Math.exp(-fract(v - at + (edge[i]! - 0.5) * 0.02) * 45) * 0.7;
      const drop = 1 - smooth(0.12, 0.24, bead.f1[i]! + (fine[i]! - 0.4) * 0.5), rust = (1 - smooth(0.05, 0.24, blooms.f1[i]!)) * smooth(0.45, 0.6, fine[i]!), t = 0.46 + (broad[i]! - 0.5) * 0.12 + tide * 0.1;
      return { c: [lerp(t * 0.74, 0.42, rust), lerp(t, 0.25, rust), lerp(t * 0.98, 0.14, rust)], h: 0.5 + drop * 0.16 + tide * 0.02, rough: 0.3 + tide * 0.25 + rust * 0.3 - drop * 0.18 };
    }, 1);
  },
};
