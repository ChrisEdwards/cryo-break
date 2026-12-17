import type { FarmMat } from './recipes-farm';
// Per-material procedural recipes. Pure CPU code (no three import) so it can be
// run/benchmarked anywhere. Convention: 1 texture = 2 m x 2 m. Row index grows with v
// (so "down" on a wall is decreasing row); streaks/drips run along rows.
import {
  type Field, type PBRPixels, type Surf,
  blur, clamp, drawLine, finalize, getSurf, makeRng, noise, scratches, sevenSeg, smooth, stamp, worley,
} from './noise';

import type { FoundryMat } from './recipes-foundry';
import type { VaultMat } from './recipes-vault';
export type MatName = FoundryMat | VaultMat | FarmMat
  | 'hull' | 'hullDark' | 'floor' | 'grate' | 'steel' | 'hazard' | 'tileWhite'
  | 'ice' | 'glass' | 'pipe' | 'robotArmor' | 'robotDark' | 'rubber' | 'concrete'
  | 'rubberTile' | 'lino' | 'deckPaint' | 'padded' | 'vent' | 'paintTeal' | 'paintCream'
  | 'medPanel' | 'medTrim' | 'medEpoxy' | 'medGrip' | 'medTextile';

export type RGB = readonly [number, number, number];
export const hex = (c: number): RGB => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const BARE: RGB = hex(0x9aa1a8);
const GRIME: RGB = [0.055, 0.05, 0.045];
export const RUST: RGB = [0.3, 0.14, 0.065];

// ---------------------------------------------------------------------------
// Painted metal shading: curvature-driven edge wear, chips, scratches, cavity grime,
// streaks, drips, stencils. Expects base paint in s.r/g/b and geometry in s.h.
// ---------------------------------------------------------------------------
export interface PaintOpts {
  seed: number;
  rough: number; metal: number;
  bare?: RGB;
  wearThr: number; edgeWear: number; edgeK?: number; bias?: number;
  grime: number; rust: number; scratchCount: number;
  streakH?: boolean;
  grimeColor?: RGB;
  stencilColor?: RGB;
  metalMask?: Field; metalColor?: RGB;
  drip?: Field; stencil?: Field;
}

export function shadePaint(s: Surf, o: PaintOpts): void {
  const { n } = s, N = n * n;
  const rnd = makeRng(o.seed * 7 + 1);
  const bl = blur(s.h, n, 4);
  const lowN = noise(n, 3, 3, 2, o.seed + 1);
  const hiN = noise(n, 32, 32, 3, o.seed + 2);
  const streak = o.streakH ? noise(n, 2, 28, 3, o.seed + 3) : noise(n, 28, 2, 3, o.seed + 3);
  const scr = new Float32Array(N);
  scratches(scr, n, rnd, o.scratchCount, n * 0.02, n * 0.16);
  const bias = o.bias ?? 0, bare = o.bare ?? BARE, gc = o.grimeColor ?? GRIME, edgeK = o.edgeK ?? 18;
  const sc = o.stencilColor ?? [0.62, 0.6, 0.5];
  const { h, r, g, b, ro, me, ao } = s;
  for (let i = 0; i < N; i++) {
    const curv = h[i] - bl[i];
    const edge = clamp(curv * edgeK), cav = clamp(-curv * edgeK);
    const hn = hiN[i], ln = lowN[i];
    const drip = o.drip ? o.drip[i] : 0;
    const wearV = (hn - 0.5) * 1.25 + 0.5 + bias + (ln - 0.5) * 0.3 + edge * o.edgeWear + scr[i] * 0.45;
    const wear = smooth(o.wearThr, o.wearThr + 0.05, wearV);
    const rim = smooth(o.wearThr - 0.12, o.wearThr, wearV) * (1 - wear);
    const gr = clamp((smooth(0.5, 0.85, streak[i]) * 0.7 + drip * 0.9 + cav * 0.8) * o.grime * (0.55 + 0.9 * ln));
    const gv = 0.93 + 0.14 * hn;
    let cr = r[i] * (0.9 + 0.2 * ln) * gv, cg = g[i] * (0.9 + 0.2 * ln) * gv, cb = b[i] * (0.9 + 0.2 * ln) * gv;
    const gk = gr * 0.78;
    cr = mix(cr, gc[0], gk); cg = mix(cg, gc[1], gk); cb = mix(cb, gc[2], gk);
    if (o.stencil) {
      const st = o.stencil[i] * 0.8 * (1 - smooth(0.45, 0.7, hn)) * (1 - wear);
      cr = mix(cr, sc[0], st); cg = mix(cg, sc[1], st); cb = mix(cb, sc[2], st);
    }
    const rk = rim * o.rust * 0.8;
    cr = mix(cr, RUST[0], rk); cg = mix(cg, RUST[1], rk); cb = mix(cb, RUST[2], rk);
    const bv = 0.62 + 0.4 * hn;
    const w = wear;
    let R = mix(cr, bare[0] * bv, w), G = mix(cg, bare[1] * bv, w), B = mix(cb, bare[2] * bv, w);
    let rough = mix(o.rough + 0.14 * (hn - 0.5) + gr * 0.25, 0.28 + 0.3 * hn + gr * 0.2, w);
    let met = mix(o.metal, 1, w) * (1 - rk * 0.6);
    if (o.metalMask) {
      const m = o.metalMask[i];
      const mc = o.metalColor ?? [0.28, 0.29, 0.31];
      R = mix(R, mc[0] * bv, m); G = mix(G, mc[1] * bv, m); B = mix(B, mc[2] * bv, m);
      rough = mix(rough, 0.5, m); met = mix(met, 1, m);
    }
    r[i] = R; g[i] = G; b[i] = B;
    ro[i] = clamp(rough, 0.2, 1); me[i] = clamp(met);
    ao[i] = 1 - cav * 0.75;
    h[i] += (hn - 0.5) * 0.012 - wear * 0.012 - scr[i] * 0.02;
  }
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------
interface GridOpts {
  panels: number; sigma: number; depth: number; lip: number; inset: number; insetW: number;
  boltInset: number; boltsPerSide: number; boltR: number; boltH: number;
}
export function panelGrid(s: Surf, rnd: () => number, o: GridOpts): { bolts: Field; drip: Field } {
  const { n, h } = s;
  const ps = n / o.panels, sg = o.sigma;
  for (let y = 0; y < n; y++) {
    const ly = y % ps, dy = Math.min(ly, ps - ly);
    for (let x = 0; x < n; x++) {
      const lx = x % ps, d = Math.min(Math.min(lx, ps - lx), dy);
      const groove = Math.exp(-(d * d) / (2 * sg * sg));
      const lip = smooth(sg * 2.2, sg * 3.4, d) * (1 - smooth(sg * 7, sg * 9, d));
      h[y * n + x] = 0.55 - o.depth * groove + o.lip * lip - o.inset * smooth(o.insetW, o.insetW + 8, d);
    }
  }
  const bolts = new Float32Array(n * n), drip = new Float32Array(n * n);
  const pts: [number, number][] = [];
  const bi = o.boltInset;
  for (let py = 0; py < o.panels; py++) {
    for (let px = 0; px < o.panels; px++) {
      const X = px * ps, Y = py * ps;
      for (const cx of [bi, ps - bi]) for (const cy of [bi, ps - bi]) pts.push([X + cx, Y + cy]);
      for (let k = 0; k < o.boltsPerSide; k++) {
        const t = ((k + 0.5) / o.boltsPerSide) * ps;
        pts.push([X + bi, Y + t], [X + ps - bi, Y + t], [X + t, Y + bi], [X + t, Y + ps - bi]);
      }
    }
  }
  placeBolts(s, bolts, drip, pts, o.boltR, o.boltH, rnd, 0.55);
  return { bolts, drip };
}

function placeBolts(s: Surf, mask: Field, drip: Field, pts: [number, number][], r: number, ht: number, rnd: () => number, dripChance: number): void {
  const { n, h } = s;
  for (const [x, y] of pts) {
    stamp(h, n, x, y, r * 1.6, (d) => 0.04 * (1 - smooth(0.85, 1, d)));
    stamp(h, n, x, y, r, (d) => ht * Math.sqrt(1 - d * d));
    stamp(mask, n, x, y, r * 1.15, (d) => 1 - smooth(0.8, 1, d), 'max');
    if (rnd() < dripChance) {
      const L = 40 + rnd() * 110, x0 = x + (rnd() - 0.5) * 2;
      for (let k = r; k < L; k++) {
        const v = Math.pow(1 - k / L, 1.4) * (0.5 + 0.5 * rnd());
        drawLine(drip, n, x0, y - k, x0 + 1, y - k, v);
      }
    }
  }
}

export function fillColor(s: Surf, c: RGB): void { s.r.fill(c[0]); s.g.fill(c[1]); s.b.fill(c[2]); }

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------
function hull(dark: boolean): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(dark ? 101 : 100);
  const { bolts, drip } = panelGrid(s, rnd, {
    panels: 1, sigma: 3.5, depth: 0.5, lip: 0.14, inset: 0.05, insetW: 70,
    boltInset: 40, boltsPerSide: 7, boltR: 7, boltH: 0.3,
  });
  // faint horizontal weld bead + stenciled panel id
  const stencil = new Float32Array(n * n);
  sevenSeg(stencil, n, 300, 380, 34, 70, 8, dark ? '07-12' : '04-17');
  sevenSeg(stencil, n, 640, 560, 14, 28, 4, dark ? '2210' : '1806');
  fillColor(s, dark ? hex(0x262b31) : hex(0x3a4048));
  shadePaint(s, {
    seed: dark ? 21 : 20, rough: dark ? 0.66 : 0.6, metal: 0.3, wearThr: dark ? 0.84 : 0.87, edgeWear: 1.2,
    grime: dark ? 1.25 : 0.8, rust: dark ? 0.9 : 0.5, scratchCount: dark ? 160 : 110,
    metalMask: bolts, drip, stencil, stencilColor: dark ? [0.45, 0.44, 0.38] : [0.6, 0.58, 0.48],
  });
  return finalize(s, 6);
}

function floor(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(55);
  const { h, r, g, b, ro, me, ao } = s;
  const lowN = noise(n, 4, 4, 3, 301), wornN = noise(n, 3, 3, 3, 302), dirt = noise(n, 16, 16, 4, 303);
  const fine = noise(n, 96, 96, 2, 304);
  const cs = 64, S2 = Math.SQRT1_2;
  const ridge = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const cy = (y / cs) | 0, v0 = (y % cs) / cs;
    for (let x = 0; x < n; x++) {
      const cx = (x / cs) | 0, u0 = (x % cs) / cs, par = (cx + cy) & 1;
      const u = par ? 1 - u0 : u0, v = v0;
      const t = (u + v - 1) * S2, q = (u - v) * S2;
      const dt = Math.max(Math.abs(t) - 0.3, 0), dist = Math.sqrt(dt * dt + q * q);
      ridge[y * n + x] = 1 - smooth(0.06, 0.11, dist);
    }
  }
  for (let i = 0; i < n * n; i++) {
    const worn = smooth(0.52, 0.68, wornN[i]);
    const rd = ridge[i] * (1 - worn * 0.75);
    const x = i % n, y = (i / n) | 0;
    const bd = Math.min(Math.min(x, n - x), Math.min(y, n - y));
    h[i] = 0.25 + 0.6 * rd + (fine[i] - 0.5) * 0.04 - 0.5 * Math.exp(-(bd * bd) / 18);
    const valley = 1 - ridge[i];
    const dr = clamp(valley * (0.3 + 0.8 * dirt[i]) * 0.8);
    const base = 0.34 + 0.1 * lowN[i] + 0.1 * ridge[i];
    let R = base * 0.8, G = base * 0.84, B = base * 0.88; // dark steel
    const polish = worn * (0.4 + 0.6 * ridge[i]);
    R = mix(R, 0.52, polish); G = mix(G, 0.54, polish); B = mix(B, 0.57, polish);
    R = mix(R, 0.075, dr); G = mix(G, 0.07, dr); B = mix(B, 0.065, dr);
    r[i] = R; g[i] = G; b[i] = B;
    ro[i] = clamp(mix(0.5, 0.26, polish) + dr * 0.3 + (fine[i] - 0.5) * 0.15, 0.15, 1);
    me[i] = clamp(0.85 - dr * 0.4 + polish * 0.15);
    ao[i] = 1 - dr * 0.5;
  }
  // rust/oil patches
  const patch = noise(n, 5, 5, 3, 305);
  for (let i = 0; i < n * n; i++) {
    const p = smooth(0.66, 0.82, patch[i]) * (0.4 + 0.5 * dirt[i]);
    r[i] = mix(r[i], RUST[0], p * 0.7); g[i] = mix(g[i], RUST[1], p * 0.7); b[i] = mix(b[i], RUST[2], p * 0.7);
    me[i] *= 1 - p * 0.4; ro[i] = mix(ro[i], 0.75, p);
  }
  scratchPass(s, rnd, 140, 0.6);
  return finalize(s, 6);
}

/** Light metallic scratches into albedo/rough/height (no paint). */
export function scratchPass(s: Surf, rnd: () => number, count: number, strength: number, angle = -1, spread = Math.PI): void {
  const { n } = s, scr = new Float32Array(n * n);
  scratches(scr, n, rnd, count, n * 0.02, n * 0.18, angle, spread);
  for (let i = 0; i < n * n; i++) {
    const k = scr[i] * strength;
    if (k <= 0) continue;
    s.r[i] = mix(s.r[i], 0.7, k * 0.5); s.g[i] = mix(s.g[i], 0.72, k * 0.5); s.b[i] = mix(s.b[i], 0.74, k * 0.5);
    s.ro[i] = mix(s.ro[i], 0.55, k * 0.5); s.h[i] -= k * 0.025;
  }
}

function grate(): PBRPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(77);
  const { h, r, g, b, ro, me, ao } = s;
  const brush = noise(n, 2, 64, 3, 401), lowN = noise(n, 4, 4, 3, 402), dirt = noise(n, 12, 12, 3, 403);
  const frame = 6;
  for (let y = 0; y < n; y++) {
    const dc = Math.abs((y % 64) - 32) - 2, cross = 1 - smooth(-0.6, 0.6, dc);
    const fy = Math.min(y, n - 1 - y);
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const db = Math.abs((x % 16) - 8) - 3, bar = 1 - smooth(-0.6, 0.6, db);
      const fx = Math.min(x, n - 1 - x);
      const fr = 1 - smooth(frame - 1, frame + 1, Math.min(fx, fy));
      const top = Math.max(Math.max(bar, fr), cross * 0.72);
      h[i] = top + (brush[i] - 0.5) * 0.04 * top;
      const lit = Math.max(bar, fr);
      const wear = smooth(0.5, 0.75, lowN[i]);
      const sh = 0.36 + 0.14 * brush[i] + 0.12 * wear;
      const dr = dirt[i] * 0.5 * (1 - lit * 0.4);
      const rustP = smooth(0.62, 0.8, dirt[i]);
      let R = sh * 0.95, G = sh, B = sh * 1.04;
      R = mix(R, RUST[0], rustP * 0.55); G = mix(G, RUST[1], rustP * 0.55); B = mix(B, RUST[2], rustP * 0.55);
      R = mix(R, 0.07, dr * 0.5); G = mix(G, 0.065, dr * 0.5); B = mix(B, 0.06, dr * 0.5);
      const t = clamp(top * 1.4 - 0.2);
      r[i] = mix(0.012, R, t); g[i] = mix(0.012, G, t); b[i] = mix(0.012, B, t);
      ro[i] = mix(1, 0.4 + 0.2 * brush[i] + rustP * 0.3, t);
      me[i] = mix(0, 0.9 - rustP * 0.4, t);
      ao[i] = mix(0.05, 1, smooth(0.25, 0.9, top));
    }
  }
  scratchPass(s, rnd, 50, 0.5, 0, 0.5);
  return finalize(s, 7);
}

/**
 * Worn structural steel (door jambs, racks, brackets): not a mirror. Real frame steel is cut from different stock and
 * finished by hand, so the grain changes direction patch to patch and stays faint; mill scale and oxide blotch it,
 * handling smudges and fine multi-angle scratches break up the sheen, and pits catch grime.
 */
function steel(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(88);
  const { h, r, g, b, ro, me, ao } = s;
  // grain: fine, short-run brushing in two directions, chosen per patch by a low-frequency mask
  const grainH = noise(n, 24, 640, 2, 501), grainV = noise(n, 640, 24, 2, 502);
  const dirMask = noise(n, 5, 5, 2, 503), patchTone = noise(n, 7, 7, 2, 504);
  // mill scale (dark, rough, blue-grey islands), oxide bloom, smudges, sub-mm grit
  const scale = noise(n, 6, 6, 4, 505), oxide = noise(n, 9, 9, 4, 506), smudge = noise(n, 10, 10, 3, 507);
  const grit = noise(n, 256, 256, 2, 508), lowN = noise(n, 3, 3, 3, 509);
  const pits = worley(n, 90, 510).f1;
  for (let i = 0; i < n * n; i++) {
    const dm = smooth(0.42, 0.58, dirMask[i]);
    const gr = mix(grainH[i], grainV[i], dm);
    const grain = (gr - 0.5) * (0.5 + patchTone[i] * 0.7); // some patches brushed hard, some nearly plain
    const mill = smooth(0.56, 0.72, scale[i] * 0.8 + lowN[i] * 0.3);
    const ox = smooth(0.62, 0.8, oxide[i]) * (1 - mill * 0.5);
    const sm = smooth(0.55, 0.78, smudge[i]);
    // corrosion pits cluster where oxide has bitten, never an even grid
    const pit = (1 - smooth(0.03, 0.09, pits[i])) * smooth(0.55, 0.75, oxide[i] * 0.7 + smudge[i] * 0.3);
    const tone = 0.78 + 0.16 * (patchTone[i] - 0.5) + 0.1 * (lowN[i] - 0.5) + 0.1 * grain + 0.06 * (grit[i] - 0.5);
    let R = BARE[0] * tone, G = BARE[1] * tone, B = BARE[2] * tone * 1.02;
    R = mix(R, 0.22, mill * 0.45); G = mix(G, 0.235, mill * 0.45); B = mix(B, 0.26, mill * 0.45);
    R = mix(R, 0.34, ox * 0.45); G = mix(G, 0.27, ox * 0.45); B = mix(B, 0.22, ox * 0.45);
    R = mix(R, 0.08, pit * 0.6 + sm * 0.06); G = mix(G, 0.075, pit * 0.6 + sm * 0.06); B = mix(B, 0.07, pit * 0.6 + sm * 0.06);
    r[i] = R; g[i] = G; b[i] = B;
    h[i] = 0.5 + grain * 0.05 + (grit[i] - 0.5) * 0.03 - pit * 0.06 - mill * 0.015;
    ro[i] = clamp(0.4 + 0.1 * Math.abs(grain) * 2 + 0.08 * (grit[i] - 0.5) + mill * 0.3 + ox * 0.22 + sm * 0.16 + pit * 0.2, 0.3, 0.9);
    me[i] = clamp(1 - mill * 0.35 - ox * 0.4 - pit * 0.3);
    ao[i] = 1 - pit * 0.5;
  }
  scratchPass(s, rnd, 140, 0.55);
  scratchPass(s, rnd, 50, 0.8, 0, 0.5);
  return finalize(s, 1.6);
}

function hazard(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(99);
  const { h, r, g, b } = s;
  const lowN = noise(n, 3, 3, 3, 601);
  const Y = hex(0xd9a520), K: RGB = [0.07, 0.072, 0.075];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const sv = ((x + y) % 256) / 256, inside = sv < 0.5;
      const e = Math.min(Math.abs(sv - 0.5), Math.min(sv, 1 - sv));
      const yel = clamp(0.5 + (inside ? 1 : -1) * (e / 0.008));
      const i = y * n + x, fade = 0.78 + 0.3 * lowN[i];
      h[i] = 0.45 + 0.06 * yel;
      r[i] = mix(K[0], Y[0] * fade + 0.04, yel); g[i] = mix(K[1], Y[1] * fade + 0.03, yel); b[i] = mix(K[2], Y[2] * fade, yel);
    }
  }
  const drip = new Float32Array(n * n);
  shadePaint(s, {
    seed: 31, rough: 0.58, metal: 0.1, wearThr: 0.8, edgeWear: 0.9, edgeK: 40, bias: 0.13, grime: 1.0, rust: 0.8, scratchCount: 260, drip,
    bare: [0.5, 0.5, 0.5],
  });
  return finalize(s, 5);
}

function tileWhite(): PBRPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(123);
  const { h, r, g, b, ro, me, ao } = s;
  const T = 64, tiles = n / T;
  const tv = new Float32Array(tiles * tiles).map(() => rnd());
  const smudge = noise(n, 5, 5, 4, 701), streak = noise(n, 24, 2, 3, 702), dirtN = noise(n, 40, 40, 3, 703), wav = noise(n, 6, 6, 2, 704);
  const scr = new Float32Array(n * n);
  scratches(scr, n, rnd, 90, 10, 60);
  const chip = new Float32Array(n * n);
  for (let k = 0; k < 28; k++) stamp(chip, n, rnd() * n, rnd() * n, 2 + rnd() * 3, (d) => 1 - d, 'max');
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x, lx = x % T, ly = y % T;
      const d = Math.min(Math.min(lx, T - 1 - lx), Math.min(ly, T - 1 - ly));
      const tvv = tv[((y / T) | 0) * tiles + ((x / T) | 0)];
      const grout = 1 - smooth(1, 2.6, d);
      const bevel = smooth(2.5, 7, d);
      h[i] = 0.62 * (1 - grout) + 0.12 * bevel * (1 - grout) + (tvv - 0.5) * 0.04 + (wav[i] - 0.5) * 0.02 - chip[i] * 0.25 - scr[i] * 0.015;
      const dirt = clamp(smooth(0.5, 0.85, smudge[i]) * 0.35 + smooth(0.55, 0.85, streak[i]) * 0.25 * (1 - bevel * 0.4) + (1 - bevel) * 0.1);
      const tileC = 0.9 - 0.04 * tvv - dirt * 0.45;
      const gd = clamp(0.35 + 0.65 * dirtN[i]);
      const groutC = mix(0.55, 0.26, gd);
      const c = mix(tileC, groutC, grout);
      r[i] = c * (1 + 0.01 * tvv) * mix(1, 0.97, grout);
      g[i] = c * (1 + 0.01 * tvv) * mix(1, 0.95, grout); b[i] = c * mix(1, 0.9, grout);
      const chipC = chip[i] * (1 - grout);
      r[i] = mix(r[i], 0.55, chipC); g[i] = mix(g[i], 0.55, chipC); b[i] = mix(b[i], 0.5, chipC);
      ro[i] = clamp(mix(0.16 + dirt * 0.45 + scr[i] * 0.2, 0.85, grout), 0.1, 1);
      me[i] = 0; ao[i] = 1 - grout * 0.6 * (1 - 0.3 * gd);
    }
  }
  return finalize(s, 5);
}

function ice(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(142);
  const { h, r, g, b, ro, me, ao } = s;
  const lowN = noise(n, 4, 4, 3, 801), fine = noise(n, 32, 32, 3, 802), frost = noise(n, 5, 5, 3, 803);
  const crackN = noise(n, 7, 7, 3, 804);
  const wx = noise(n, 5, 5, 2, 805), wy = noise(n, 5, 5, 2, 806);
  const { f1, f2 } = worley(n, 9, 807, wx, wy, 1.4);
  const bub = new Float32Array(n * n);
  for (let k = 0; k < 240; k++) {
    const rad = 1.5 + rnd() * rnd() * 9;
    stamp(bub, n, rnd() * n, rnd() * n, rad, (d) => Math.sqrt(1 - d * d), 'max');
  }
  for (let i = 0; i < n * n; i++) {
    const gap = f2[i] - f1[i];
    const cm = smooth(0.32, 0.6, crackN[i]);
    const crack = (1 - smooth(0, 0.035 + 0.06 * cm, gap)) * cm;
    const fr = smooth(0.6, 0.8, frost[i]);
    h[i] = 0.5 + (lowN[i] - 0.5) * 0.3 + (fine[i] - 0.5) * 0.08 - crack * 0.3 + bub[i] * 0.12 + fr * (fine[i] - 0.5) * 0.15;
    const deep = smooth(0.35, 0.7, lowN[i]);
    const w = clamp(crack * 0.8 + bub[i] * 0.35 + fr * 0.7);
    r[i] = mix(mix(0.8, 0.62, deep * 0.6), 0.96, w) * (0.97 + 0.06 * fine[i]);
    g[i] = mix(mix(0.9, 0.8, deep * 0.6), 0.98, w) * (0.97 + 0.05 * fine[i]);
    b[i] = mix(mix(0.97, 0.93, deep * 0.6), 1.0, w);
    ro[i] = clamp(0.1 + 0.2 * smooth(0.3, 0.7, fine[i]) + 0.1 * lowN[i] + crack * 0.35 + fr * 0.35, 0.08, 1);
    me[i] = 0; ao[i] = 1 - crack * 0.25 - bub[i] * 0.1;
  }
  return finalize(s, 6);
}

function glass(): PBRPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(161);
  const { h, r, g, b, ro, me, ao } = s;
  const smudge = noise(n, 5, 5, 4, 901), fine = noise(n, 40, 40, 2, 902), swirl = noise(n, 3, 12, 3, 903);
  const scr = new Float32Array(n * n);
  scratches(scr, n, rnd, 60, 20, 140);
  for (let i = 0; i < n * n; i++) {
    const sm = smooth(0.52, 0.78, smudge[i]) * (0.4 + 0.6 * smooth(0.3, 0.7, swirl[i]));
    h[i] = 0.5 + (fine[i] - 0.5) * 0.03 - scr[i] * 0.05;
    r[i] = 0.74 + 0.04 * fine[i] - sm * 0.05; g[i] = 0.88 + 0.03 * fine[i] - sm * 0.03; b[i] = 0.96;
    ro[i] = clamp(0.05 + sm * 0.38 + scr[i] * 0.25, 0.04, 1);
    me[i] = 0; ao[i] = 1;
  }
  return finalize(s, 1.5);
}

function pipe(): PBRPixels {
  const n = 512, s = getSurf(n);
  const { h } = s;
  const bead = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const ripple = 0.5 + 0.5 * Math.sin(y * 0.9 + Math.sin(y * 0.13) * 2);
    for (let x = 0; x < n; x++) {
      const d = Math.min(x, n - x), w = Math.exp(-(d * d) / 90);
      h[y * n + x] = 0.5 + 0.28 * w * (0.75 + 0.25 * ripple);
      bead[y * n + x] = w;
      // faint longitudinal seam line
      const dy = Math.min(y, n - y);
      h[y * n + x] -= 0.05 * Math.exp(-(dy * dy) / 6);
    }
  }
  fillColor(s, hex(0x59636d));
  for (let i = 0; i < n * n; i++) { const w = bead[i]; s.r[i] *= 1 - w * 0.25; s.g[i] *= 1 - w * 0.25; s.b[i] *= 1 - w * 0.25; }
  shadePaint(s, {
    seed: 41, rough: 0.52, metal: 0.35, wearThr: 0.9, edgeWear: 0.9, grime: 0.45, rust: 0.6, scratchCount: 70, streakH: true,
    metalMask: bead.map((v) => smooth(0.5, 0.9, v) * 0.6), metalColor: [0.3, 0.3, 0.3],
  });
  return finalize(s, 5);
}

function robotArmor(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(201);
  const { bolts, drip } = panelGrid(s, rnd, {
    panels: 2, sigma: 2.6, depth: 0.32, lip: 0.06, inset: 0.03, insetW: 40,
    boltInset: 24, boltsPerSide: 2, boltR: 4.5, boltH: 0.22,
  });
  const stencil = new Float32Array(n * n);
  sevenSeg(stencil, n, 90, 90, 22, 44, 5, '07');
  sevenSeg(stencil, n, 620, 640, 16, 32, 4, '3-19');
  fillColor(s, hex(0x86909c));
  shadePaint(s, {
    seed: 51, rough: 0.5, metal: 0.18, wearThr: 0.9, edgeWear: 1.1, grime: 0.5, rust: 0.35, scratchCount: 320,
    metalMask: bolts, metalColor: [0.45, 0.46, 0.48], drip, stencil, stencilColor: [0.1, 0.1, 0.11],
    grimeColor: [0.17, 0.16, 0.14],
  });
  return finalize(s, 5);
}

function robotDark(): PBRPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(221);
  const { bolts } = panelGrid(s, rnd, {
    panels: 4, sigma: 1.6, depth: 0.3, lip: 0.05, inset: 0.025, insetW: 20,
    boltInset: 12, boltsPerSide: 0, boltR: 3, boltH: 0.25,
  });
  const mach = noise(n, 2, 90, 2, 1001);
  for (let i = 0; i < n * n; i++) s.h[i] += (mach[i] - 0.5) * 0.03;
  fillColor(s, hex(0x2a2d31));
  shadePaint(s, {
    seed: 61, rough: 0.4, metal: 0.85, wearThr: 0.9, edgeWear: 0.7, grime: 0.7, rust: 0.2, scratchCount: 90,
    metalMask: bolts, metalColor: [0.42, 0.43, 0.45], grimeColor: [0.03, 0.03, 0.03],
  });
  return finalize(s, 5);
}

function rubber(): PBRPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(241);
  const { h, r, g, b, ro, me, ao } = s;
  const grain = noise(n, 96, 96, 2, 1101), mid = noise(n, 18, 18, 3, 1102), dust = noise(n, 4, 4, 3, 1103);
  const scr = new Float32Array(n * n);
  scratches(scr, n, rnd, 70, 12, 90);
  for (let i = 0; i < n * n; i++) {
    h[i] = 0.5 + (grain[i] - 0.5) * 0.35 + (mid[i] - 0.5) * 0.12 - scr[i] * 0.04;
    const d = smooth(0.55, 0.8, dust[i]) * 0.04 + scr[i] * 0.05;
    const v = 0.032 + 0.018 * grain[i] + d;
    r[i] = v; g[i] = v; b[i] = v * 1.03;
    ro[i] = clamp(0.88 + 0.1 * (grain[i] - 0.5) - scr[i] * 0.15, 0.4, 1);
    me[i] = 0; ao[i] = 1 - (1 - grain[i]) * 0.1;
  }
  return finalize(s, 4);
}

function concrete(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(261);
  const { h, r, g, b, ro, me, ao } = s;
  const blotch = noise(n, 4, 4, 3, 1201), grain = noise(n, 96, 96, 2, 1202), streak = noise(n, 28, 2, 3, 1203);
  const board = noise(n, 2, 70, 2, 1204), stain = noise(n, 6, 6, 4, 1205);
  const pits = new Float32Array(n * n), drip = new Float32Array(n * n), rustM = new Float32Array(n * n);
  for (let k = 0; k < 520; k++) {
    const rad = 1.2 + rnd() * rnd() * 6;
    stamp(pits, n, rnd() * n, rnd() * n, rad, (d) => 1 - d * d, 'max');
  }
  for (const [x, y] of [[256, 256], [768, 256], [256, 768], [768, 768]]) {
    stamp(pits, n, x, y, 14, (d) => 1 - d * d * 0.4, 'max');
    for (let k = 14; k < 160; k++) {
      const v = Math.pow(1 - k / 160, 1.3) * (0.4 + 0.6 * rnd());
      drawLine(rustM, n, x + (rnd() - 0.5) * 2, y - k, x + 1, y - k, v);
    }
    stamp(drip, n, x, y, 22, (d) => 1 - d, 'max');
  }
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = (i / n) | 0, bd = Math.min(Math.min(x, n - x), Math.min(y, n - y));
    h[i] = 0.55 + (blotch[i] - 0.5) * 0.2 + (grain[i] - 0.5) * 0.12 + (board[i] - 0.5) * 0.06 - pits[i] * 0.35 - 0.3 * Math.exp(-(bd * bd) / 10);
    const st = smooth(0.5, 0.85, streak[i]) * smooth(0.35, 0.75, stain[i]) * 0.55;
    const v = 0.4 + 0.22 * (blotch[i] - 0.5) + 0.09 * (grain[i] - 0.5);
    let R = v, G = v * 1.0, B = v * 0.97;
    R = mix(R, 0.1, st); G = mix(G, 0.1, st); B = mix(B, 0.095, st);
    R = mix(R, 0.05, pits[i] * 0.7); G = mix(G, 0.05, pits[i] * 0.7); B = mix(B, 0.05, pits[i] * 0.7);
    const rm = rustM[i] * 0.7 + drip[i] * 0.4;
    R = mix(R, RUST[0], rm); G = mix(G, RUST[1], rm); B = mix(B, RUST[2], rm);
    r[i] = R; g[i] = G; b[i] = B;
    ro[i] = clamp(0.88 + 0.08 * (grain[i] - 0.5) - st * 0.1, 0.5, 1);
    me[i] = 0; ao[i] = 1 - pits[i] * 0.6;
  }
  return finalize(s, 7);
}


// ---------------------------------------------------------------------------
// Surface variety: floors and walls that aren't all the same steel plate
// ---------------------------------------------------------------------------

/** 50 cm studded rubber floor tiles (crew walkways). Every tile has its own tone; a few are replacements. */
function rubberTile(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(1301);
  const { h, r, g, b, ro, me, ao } = s;
  const T = 256, tiles = n / T, tv = Array.from({ length: tiles * tiles }, () => rnd());
  const dust = noise(n, 4, 4, 3, 1302), fine = noise(n, 128, 128, 2, 1303), scuffN = noise(n, 10, 10, 3, 1304);
  const scr = new Float32Array(n * n); scratches(scr, n, rnd, 60, 20, 120);
  const S = 32; // stud pitch
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, lx = x % T, ly = y % T, d = Math.min(Math.min(lx, T - 1 - lx), Math.min(ly, T - 1 - ly));
    const t = tv[((y / T) | 0) * tiles + ((x / T) | 0)];
    const seam = 1 - smooth(1, 3, d);
    const sx = (lx % S) - S / 2, sy = (ly % S) - S / 2, sd = Math.sqrt(sx * sx + sy * sy) / 7.5;
    const stud = d > 10 ? Math.max(0, 1 - sd * sd) : 0;
    h[i] = 0.5 + 0.22 * Math.sqrt(stud) + (fine[i] - 0.5) * 0.05 - seam * 0.4;
    const replaced = t > 0.86, worn = smooth(0.55, 0.8, scuffN[i]);
    let v = 0.11 + 0.035 * (t - 0.5) + (replaced ? 0.05 : 0) + stud * worn * 0.06;
    v = mix(v, 0.05, seam * 0.8);
    const dd = smooth(0.5, 0.85, dust[i]) * 0.5;
    r[i] = mix(v, 0.2, dd * 0.4) * (replaced ? 0.95 : 1); g[i] = mix(v, 0.19, dd * 0.4); b[i] = mix(v * 1.05, 0.17, dd * 0.4) * (replaced ? 1.12 : 1);
    r[i] += scr[i] * 0.08; g[i] += scr[i] * 0.08; b[i] += scr[i] * 0.08;
    ro[i] = clamp(0.82 - stud * worn * 0.3 + dd * 0.1 - scr[i] * 0.2, 0.3, 1); me[i] = 0; ao[i] = 1 - seam * 0.6;
  }
  return finalize(s, 6);
}

/** sheet vinyl (med-deck): pale blue-grey with terrazzo flecks, heat-welded seams every metre, scuffs, polished */
function lino(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(1401);
  const { h, r, g, b, ro, me, ao } = s;
  const blot = noise(n, 3, 3, 3, 1402), fine = noise(n, 160, 160, 2, 1403), scuffN = noise(n, 8, 8, 4, 1404);
  const fleck = new Float32Array(n * n), fleckC = new Float32Array(n * n);
  for (let k = 0; k < 2600; k++) { const c = rnd(); stamp(fleck, n, rnd() * n, rnd() * n, 1 + rnd() * 2.5, (d) => 1 - d, 'max'); stamp(fleckC, n, rnd() * n, rnd() * n, 1 + rnd() * 2, () => c, 'max'); }
  const scr = new Float32Array(n * n); scratches(scr, n, rnd, 120, 30, 220);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, d = Math.min(x % 512, 511 - (x % 512));
    const seam = 1 - smooth(0.5, 2.2, d);
    h[i] = 0.5 + (fine[i] - 0.5) * 0.02 - seam * 0.2 - scr[i] * 0.01;
    const sc = smooth(0.6, 0.85, scuffN[i]);
    let R = 0.56 + 0.05 * (blot[i] - 0.5), G = 0.62 + 0.05 * (blot[i] - 0.5), B = 0.66 + 0.04 * (blot[i] - 0.5);
    const f = fleck[i] * 0.55, fc = fleckC[i];
    R = mix(R, fc > 0.5 ? 0.85 : 0.3, f); G = mix(G, fc > 0.5 ? 0.87 : 0.34, f); B = mix(B, fc > 0.5 ? 0.88 : 0.4, f);
    R = mix(R, 0.2, sc * 0.35 + seam * 0.4); G = mix(G, 0.21, sc * 0.35 + seam * 0.4); B = mix(B, 0.22, sc * 0.35 + seam * 0.4);
    r[i] = R; g[i] = G; b[i] = B;
    ro[i] = clamp(0.22 + sc * 0.35 + scr[i] * 0.3 + (fine[i] - 0.5) * 0.06, 0.1, 1); me[i] = 0; ao[i] = 1 - seam * 0.4;
  }
  return finalize(s, 3);
}

/** epoxy-painted steel deck (utility areas): grey-green paint worn through to metal along traffic, painted guide line */
function deckPaint(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(1501);
  const { h } = s;
  const pebble = noise(n, 120, 120, 2, 1502), weld = noise(n, 2, 2, 2, 1503);
  for (let i = 0; i < n * n; i++) { const x = i % n, y = (i / n) | 0, bd = Math.min(Math.min(x, n - x), Math.min(y, n - y)); h[i] = 0.55 + (pebble[i] - 0.5) * 0.06 - 0.35 * Math.exp(-(bd * bd) / 8) + (weld[i] - 0.5) * 0.02; }
  fillColor(s, hex(0x48544e));
  const stencil = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 40; x < 72; x++) stencil[y * n + x] = 1; // painted lane line
  sevenSeg(stencil, n, 700, 760, 26, 52, 6, '02');
  shadePaint(s, { seed: 1504, rough: 0.6, metal: 0.05, wearThr: 0.74, edgeWear: 1.2, bias: 0.02, grime: 0.8, rust: 0.7, scratchCount: 200, stencil, stencilColor: [0.75, 0.62, 0.2], bare: [0.42, 0.43, 0.45] });
  void rnd;
  return finalize(s, 5);
}

/** quilted thermal insulation blankets (pod bays, cold storage): puffy stitched cushions, stained fabric */
function padded(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(1601);
  const { h, r, g, b, ro, me, ao } = s;
  const weave = noise(n, 256, 256, 1, 1602), stain = noise(n, 4, 4, 4, 1603), streak = noise(n, 24, 2, 3, 1604);
  const cw = 256, ch = 256; // square 50 cm pillows, diamond-stitched through the middle
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    const lx = x % cw, ly = y % ch;
    const u = lx / cw * 2 - 1, v = ly / ch * 2 - 1;
    const puff = Math.max(0, 1 - Math.pow(Math.abs(u), 6)) * Math.max(0, 1 - Math.pow(Math.abs(v), 6));
    const diamond = Math.abs(Math.abs(u) + Math.abs(v) - 1) < 0.025 ? 1 : 0; // quilting line
    const stitch = ((Math.abs(u) > 0.97 || Math.abs(v) > 0.96 || diamond) && (x + y) % 9 < 5) ? 1 : 0;
    const dip = Math.exp(-Math.pow((Math.abs(u) + Math.abs(v) - 1) / 0.08, 2)) * 0.25;
    h[i] = 0.2 + 0.6 * Math.sqrt(puff) - dip * puff + (weave[i] - 0.5) * 0.03 - stitch * 0.05;
    const st = smooth(0.6, 0.85, stain[i]) * 0.5 + smooth(0.6, 0.85, streak[i]) * 0.3 * (1 - v * 0.5);
    const base = 0.64 + 0.04 * (weave[i] - 0.5);
    let R = base * 0.95, G = base * 0.92, B = base * 0.82; // off-white beta cloth
    R = mix(R, 0.36, st); G = mix(G, 0.31, st); B = mix(B, 0.22, st);
    const crease = 1 - puff;
    r[i] = R * (1 - crease * 0.35); g[i] = G * (1 - crease * 0.35); b[i] = B * (1 - crease * 0.35);
    ro[i] = clamp(0.85 - (weave[i] - 0.5) * 0.1, 0.5, 1); me[i] = 0; ao[i] = 1 - crease * 0.5;
  }
  void rnd;
  return finalize(s, 9);
}

/** louvred ventilation grille panels with dark ducts behind */
function vent(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(1701);
  const { h, r, g, b } = s;
  const ps = 512, frame = 34;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, lx = x % ps, ly = y % ps, d = Math.min(Math.min(lx, ps - 1 - lx), Math.min(ly, ps - 1 - ly));
    const inFrame = d < frame;
    const slat = (ly % 28) / 28; // each slat slopes: rises then drops
    const louvre = inFrame ? 0 : slat < 0.8 ? slat / 0.8 : 0;
    h[i] = inFrame ? 0.7 - 0.25 * Math.exp(-((d - 1) * (d - 1)) / 20) : 0.15 + 0.5 * louvre;
    const dark = inFrame ? 0 : slat > 0.8 ? 1 : 0;
    r[i] = mix(0.36, 0.02, dark); g[i] = mix(0.38, 0.02, dark); b[i] = mix(0.4, 0.025, dark);
  }
  shadePaint(s, { seed: 1702, rough: 0.5, metal: 0.4, wearThr: 0.9, edgeWear: 1.0, grime: 1.2, rust: 0.5, scratchCount: 40, streakH: false });
  void rnd;
  return finalize(s, 6);
}

/** institutional two-tone paint over plate: dark lower band, light upper, a coloured stripe, chips and stencils */
function paintedWall(upper: number, lower: number, stripe: number, seed: number, label: string): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(seed);
  const { bolts, drip } = panelGrid(s, rnd, { panels: 1, sigma: 2.5, depth: 0.35, lip: 0.05, inset: 0.02, insetW: 60, boltInset: 28, boltsPerSide: 3, boltR: 5, boltH: 0.2 });
  const U = hex(upper), L = hex(lower), S = hex(stripe);
  // row index grows with v (up the wall): rows below 30% = lower band, a stripe just above it
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, f = y / n;
    const c = f < 0.3 ? L : f < 0.345 ? S : U;
    s.r[i] = c[0]; s.g[i] = c[1]; s.b[i] = c[2];
  }
  const stencil = new Float32Array(n * n);
  sevenSeg(stencil, n, 120, 520, 20, 40, 5, label);
  shadePaint(s, { seed: seed + 1, rough: 0.55, metal: 0.05, wearThr: 0.9, edgeWear: 1.1, bias: 0.0, grime: 0.7, rust: 0.6, scratchCount: 160, drip, stencil, metalMask: bolts, metalColor: [0.4, 0.4, 0.42] });
  return finalize(s, 5);
}

/** Welded resin on the theatre floor, with a denser non-slip aggregate on the ramp. */
function clinicalFloor(grip: boolean): PBRPixels {
  const n = 512, s = getSurf(n), seed = grip ? 2150 : 2160;
  const rnd = makeRng(seed);
  const grain = noise(n, 180, 180, 2, seed + 1), flow = noise(n, 5, 7, 3, seed + 2);
  const wear = noise(n, 13, 7, 2, seed + 3), scuff = new Float32Array(n * n);
  const base = hex(grip ? 0x44606a : 0x778f91);
  scratches(scuff, n, rnd, 85, 9, 108);
  for (let i = 0; i < n * n; i++) {
    const grit = smooth(0.55, 0.88, grain[i]);
    const polished = smooth(0.52, 0.8, wear[i]);
    const tint = (flow[i] - 0.5) * 0.08 + grit * (grip ? 0.24 : 0.12) - polished * 0.035 + scuff[i] * 0.055;
    s.r[i] = base[0] + tint; s.g[i] = base[1] + tint; s.b[i] = base[2] + tint;
    s.h[i] = 0.5 + grit * (grip ? 0.16 : 0.035) * (1 - polished * 0.55) - scuff[i] * 0.05;
    s.ro[i] = (grip ? 0.78 : 0.43) - polished * 0.17 + grit * 0.07;
    s.me[i] = 0; s.ao[i] = 1 - grit * 0.08;
  }
  return finalize(s, 3);
}

/** Porcelain enamel panels and sealed, solid-colour coving. */
function clinicalPanel(trim = false): PBRPixels {
  const n = 512, s = getSurf(n);
  const peel = noise(n, 148, 148, 2, 2171), stain = noise(n, 11, 3, 3, 2172);
  const base = trim ? hex(0x355c61) : hex(0xbac7c6);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = Math.floor(i / n);
    const gasket = trim ? 0 : 1 - smooth(1, 3, Math.min(x, n - 1 - x, y, n - 1 - y));
    const tone = (stain[i] - 0.5) * 0.065 + (peel[i] - 0.5) * 0.035 - gasket * 0.4;
    s.r[i] = base[0] + tone; s.g[i] = base[1] + tone; s.b[i] = base[2] + tone;
    s.h[i] = 0.54 + (peel[i] - 0.5) * 0.055 - gasket * 0.33;
    s.ro[i] = 0.39 + stain[i] * 0.11 + gasket * 0.24; s.me[i] = 0.06; s.ao[i] = 1 - gasket * 0.37;
  }
  return finalize(s, 3);
}

function clinicalTextile(): PBRPixels {
  const n = 512, s = getSurf(n);
  const mottling = noise(n, 10, 4, 3, 2181);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = Math.floor(i / n);
    const thread = Math.cos(x * Math.PI / 2) * 0.06 + Math.sin(y * Math.PI / 2) * 0.05;
    const tint = (mottling[i] - 0.5) * 0.12 + thread * 0.34;
    s.r[i] = 0.22 + tint; s.g[i] = 0.42 + tint; s.b[i] = 0.41 + tint;
    s.h[i] = 0.5 + thread; s.ro[i] = 0.86; s.me[i] = 0; s.ao[i] = 0.95 + thread * 0.2;
  }
  return finalize(s, 3);
}

export const RECIPES: Record<Exclude<MatName, FoundryMat | VaultMat | FarmMat>, () => PBRPixels> = {
  hull: () => hull(false), hullDark: () => hull(true), floor, grate, steel, hazard, tileWhite,
  ice, glass, pipe, robotArmor, robotDark, rubber, concrete,
  rubberTile, lino, deckPaint, padded, vent,
  medPanel: clinicalPanel, medTrim: () => clinicalPanel(true), medEpoxy: () => clinicalFloor(false), medGrip: () => clinicalFloor(true),
  medTextile: clinicalTextile,
  paintTeal: () => paintedWall(0x7f9a98, 0x2f3c3e, 0xc9a640, 1801, '4-07'),
  paintCream: () => paintedWall(0xb9b4a4, 0x4a5658, 0x3f8f7a, 1901, '3-11'),
};
