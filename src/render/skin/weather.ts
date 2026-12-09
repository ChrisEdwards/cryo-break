// UNIQUE SKINS, weathering half. Pure (no DOM, no three): takes the painted layers of a skin atlas and ages every face
// the way the real piece would age, knowing where its real edges are and which way is down:
//  - paint chips back to PRIMER and then BARE METAL on the geometric edges, on raised detail (bolt heads, weld beads,
//    embossed letters) and wherever the painter scratched it
//  - grime and RUST STREAKS run down from seams, bolts and recesses (gravity is the face's own down)
//  - OIL runs down from the fittings the painter marked, dark and wet (low roughness: it catches the light)
//  - dust settles on top faces, grime under the bottom ones and in every recess (cavity AO)
//  - HEAT tempers bare steel (straw, bronze, purple, blue) and scorches paint; SOOT blackens
// Out come albedo, a tangent-space normal map (from the painted relief plus the chips' paint step and the finish's
// grain) and packed ORM (R = AO, G = roughness, B = metalness), in DataTexture row order (row 0 = v 0).
import { blur, clamp, noise, smooth, clearNoiseCache, type PBRPixels } from '../materials/noise';
import type { RGB } from '../materials/recipes';

/**
 * The painted layers, canvas row order (row 0 = top), RGBA bytes each.
 * col: base colour. hgt: relief (128 = the surface). mat: R roughness, G metalness, B paint (255 = painted: it can chip).
 * fx: R heat, G soot, B oil source.
 */
export interface SkinLayers { col: Uint8ClampedArray; hgt: Uint8ClampedArray; mat: Uint8ClampedArray; fx: Uint8ClampedArray }

export interface WeatherFace {
  px: number; py: number; pw: number; ph: number;
  /** metres */ w: number; h: number;
  /** 'side' faces have a down; 'top' collects dust; 'under' collects grime */
  kind: 'side' | 'top' | 'under';
  edgeX: boolean; edgeY: boolean;
  /** 0..1: how far the paint has gone (edges first) */ wear: number;
  /** 0..1: grime, streaks, dust */ dirt: number;
  /** 0..1: how much of the bare metal and the streaks have rusted */ rust: number;
  /** relief noise of the finish (sand-cast pitting, orange peel) and its roughness variation */
  grain: number; roughVar: number;
  primer: RGB; bare: RGB;
  /** the edge-wear band's width relative to the Titan's (3.5-8.5 cm): small machines chip in a narrower band */
  edge?: number;
}

const GRIME: RGB = [0.07, 0.062, 0.052], DUST: RGB = [0.36, 0.33, 0.29], RUST: RGB = [0.34, 0.16, 0.07], SOOT: RGB = [0.03, 0.028, 0.026];
/** temper colours of steel by heat 0..1 */
const TEMPER: [number, RGB][] = [[0, [1, 1, 1]], [0.2, [0.86, 0.72, 0.42]], [0.38, [0.66, 0.42, 0.22]], [0.55, [0.42, 0.24, 0.42]], [0.72, [0.25, 0.36, 0.62]], [0.88, [0.36, 0.42, 0.5]], [1, [0.2, 0.2, 0.21]]];
function temper(t: number, out: number[]) {
  for (let i = 1; i < TEMPER.length; i++) {
    const [b, cb] = TEMPER[i]!; if (t > b && i < TEMPER.length - 1) continue;
    const [a, ca] = TEMPER[i - 1]!, k = clamp((t - a) / (b - a));
    for (let c = 0; c < 3; c++) out[c] = ca[c]! + (cb[c]! - ca[c]!) * k;
    return;
  }
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** half-resolution smooth noise, sampled at full resolution */
function half(S: number, fx: number, fy: number, oct: number, seed: number) {
  const n = S >> 1, f = noise(n, fx, fy, oct, seed);
  return (x: number, y: number) => f[(y >> 1) * n + (x >> 1)]!;
}

export function weather(S: number, L: SkinLayers, faces: WeatherFace[], density: number, normalStrength = 3.2): PBRPixels {
  const N = S * S;
  // ---- the fields every face samples
  const hi = noise(S, S / 7, S / 7, 2, 11);                // chips, pitting (~4 cm)
  const mid = half(S, S / 60, S / 60, 3, 12);              // blotches (~0.4 m)
  const low = half(S, S / 260, S / 260, 3, 13);            // broad variation (~1.5 m)
  const streak = half(S, S / 10, S / 160, 3, 14);          // vertical streaks (narrow, long)
  const h0 = new Float32Array(N);
  for (let i = 0; i < N; i++) h0[i] = L.hgt[i * 4]! / 255;
  const hb2 = blur(h0, S, 2), hb8 = blur(h0, S, 7);
  // ---- outputs, texture row order
  const albedo = new Uint8ClampedArray(N * 4), orm = new Uint8ClampedArray(N * 4), hOut = new Float32Array(N).fill(0.5);
  const c = [0, 0, 0], tc = [0, 0, 0];
  // streak lengths: grime ~0.45 m to a third, oil ~1 m
  const dGrime = Math.exp(Math.log(0.3) / (0.45 * density)), dOil = Math.exp(Math.log(0.35) / (1.0 * density));
  const runG = new Float32Array(S), runO = new Float32Array(S);
  for (const f of faces) {
    const G = 5, x0 = Math.max(0, f.px - G), y0 = Math.max(0, f.py - G), x1 = Math.min(S, f.px + f.pw + G), y1 = Math.min(S, f.py + f.ph + G);
    runG.fill(0); runO.fill(0);
    for (let y = y0; y < y1; y++) {
      const ly = clamp((y - f.py + 0.5) / f.ph) * f.h, down = ly / f.h;
      for (let x = x0; x < x1; x++) {
        const i = y * S + x, o = i * 4;
        const lx = clamp((x - f.px + 0.5) / f.pw) * f.w;
        const edge = Math.min(f.edgeX ? Math.min(lx, f.w - lx) : 9, f.edgeY ? Math.min(ly, f.h - ly) : 9);
        const hv = h0[i]!, curv = hv - hb2[i]!, cav = Math.max(0, hb8[i]! - hv), bump = Math.max(0, hv - hb8[i]!);
        const nh = hi[i]!, nm = mid(x, y), nl = low(x, y);
        const paint = L.mat[o + 2]! / 255, heat = L.fx[o]! / 255, soot = L.fx[o + 1]! / 255, oilSrc = L.fx[o + 2]! / 255;
        // ---- gravity: grime and oil runs, carried down each column of a side face
        let drip = 0, oil = 0;
        if (f.kind === 'side') {
          const col = x - x0;
          runG[col] = Math.max(runG[col]! * dGrime, clamp(cav * 9 + bump * 3.5));
          runO[col] = Math.max(runO[col]! * dOil, oilSrc);
          drip = runG[col]! * smooth(0.38, 0.72, streak(x, y)); oil = runO[col]! * smooth(0.25, 0.6, streak(S - 1 - x, y));
        } else oil = oilSrc;
        // ---- wear: edges first, then raised detail, broken up by chip noise
        const edgeT = 1 - smooth(0, (0.035 + 0.05 * nm) * (f.edge ?? 1), edge);
        // patchy, never a continuous rim: chips cluster where the blotch noise is high (where it took its knocks)
        const wv = edgeT * (0.3 + 0.8 * nh) * (0.45 + 1.1 * nm) + Math.max(0, curv) * 7 * (0.5 + nm) + bump * 1.2 + (nh - 0.5) * 0.75 + (nm - 0.5) * 0.45;
        const thr = 1.2 - f.wear * 0.8;
        const metalT = smooth(thr, thr + 0.035, wv) * paint, primerT = smooth(thr - 0.1, thr - 0.065, wv) * paint * (1 - metalT);
        // ---- dirt
        const grimeB = f.kind === 'side' ? smooth(0.55, 1, down) * (0.4 + nl) * 0.55 : f.kind === 'under' ? 0.6 + 0.3 * nl : 0;
        const dust = f.kind === 'top' ? smooth(0.25, 0.75, nl + 0.15 * nm) * (1 - edgeT * 0.6) : 0;
        const g = clamp((drip * 0.85 + grimeB + cav * 2.2) * f.dirt);
        // ---- colour
        for (let k = 0; k < 3; k++) c[k] = (L.col[o + k]! / 255) * (0.94 + 0.12 * nm);
        for (let k = 0; k < 3; k++) c[k] = mix(c[k]!, f.primer[k]!, primerT);
        const bv = 0.72 + 0.4 * nh, rustBare = f.rust * 0.8 * smooth(0.62, 0.85, nl * 0.6 + nm * 0.4 + 0.15 * nh);
        for (let k = 0; k < 3; k++) c[k] = mix(c[k]!, mix(f.bare[k]! * bv, RUST[k]!, rustBare), metalT);
        const grimeCol = drip > 0.05 ? RUST : GRIME, rk = f.rust * clamp(drip * 1.6);
        for (let k = 0; k < 3; k++) c[k] = mix(c[k]!, mix(GRIME[k]!, grimeCol[k]!, rk), g * 0.8);
        for (let k = 0; k < 3; k++) c[k] = mix(c[k]!, DUST[k]!, dust * f.dirt * 0.6);
        const metal0 = L.mat[o + 1]! / 255, bareness = Math.max(metalT, metal0 * (1 - paint));
        if (heat > 0.01) {
          // bare steel tempers through its colours; paint browns, blisters and burns off
          temper(heat, tc);
          for (let k = 0; k < 3; k++) c[k] = mix(c[k]!, c[k]! * tc[k]!, bareness);
          const burnt = heat * (1 - bareness);
          for (let k = 0; k < 3; k++) c[k] = mix(c[k]!, mix([0.3, 0.22, 0.15][k]!, SOOT[k]!, smooth(0.2, 0.6, heat)), smooth(0.1, 0.6, burnt) * 0.9);
        }
        for (let k = 0; k < 3; k++) c[k] = mix(c[k]!, SOOT[k]!, soot * (0.75 + 0.25 * nm));
        for (let k = 0; k < 3; k++) c[k] = c[k]! * (1 - 0.62 * oil) + [0.03, 0.022, 0.012][k]! * oil;
        // ---- roughness, metalness, AO
        let rough = L.mat[o]! / 255 + (nm - 0.5) * f.roughVar + (nh - 0.5) * f.roughVar * 0.5;
        rough = mix(rough, 0.3 + 0.2 * nh, metalT); rough = mix(rough, 0.62, primerT);
        rough = mix(rough, 0.88, clamp(g * 0.7 + dust * f.dirt * 0.8 + soot * 0.85 + heat * (1 - bareness) * 0.6));
        rough = mix(rough, 0.1, oil * 0.85);
        let metal = mix(metal0, 1, metalT) * (1 - primerT);
        metal *= 1 - clamp(soot * 0.85 + g * 0.5 + dust * f.dirt * 0.7 + rustBare * metalT * 0.8);
        const ao = clamp(1 - cav * 3.2 - (f.kind === 'side' ? smooth(0.75, 1, down) * 0.12 : f.kind === 'under' ? 0.25 : 0), 0.35, 1);
        // ---- relief out: the paint step at the chips, the finish's grain
        const t = (S - 1 - y) * S + x, to = t * 4;
        hOut[t] = hv - metalT * 0.025 - primerT * 0.012 + (nh - 0.5) * f.grain + (nm - 0.5) * f.grain * 0.4;
        albedo[to] = c[0]! * 255; albedo[to + 1] = c[1]! * 255; albedo[to + 2] = c[2]! * 255; albedo[to + 3] = 255;
        orm[to] = ao * 255; orm[to + 1] = clamp(rough, 0.06, 1) * 255; orm[to + 2] = clamp(metal) * 255; orm[to + 3] = 255;
      }
    }
  }
  clearNoiseCache();
  return { size: S, albedo, orm, normal: normals(S, hOut, normalStrength) };
}

/** Sobel tangent-space normals (OpenGL +Y) from a texture-order height field */
export function normals(S: number, h: Float32Array, strength: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(S * S * 4), k = strength;
  for (let y = 0; y < S; y++) {
    const ym = Math.max(0, y - 1) * S, y0 = y * S, yp = Math.min(S - 1, y + 1) * S;
    for (let x = 0; x < S; x++) {
      const xm = Math.max(0, x - 1), xp = Math.min(S - 1, x + 1);
      const dx = (h[ym + xp]! + 2 * h[y0 + xp]! + h[yp + xp]!) - (h[ym + xm]! + 2 * h[y0 + xm]! + h[yp + xm]!);
      const dy = (h[yp + xm]! + 2 * h[yp + x]! + h[yp + xp]!) - (h[ym + xm]! + 2 * h[ym + x]! + h[ym + xp]!);
      let nx = -dx * k, ny = -dy * k; const il = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= il; ny *= il;
      const o = (y0 + x) * 4;
      out[o] = (nx * 0.5 + 0.5) * 255; out[o + 1] = (ny * 0.5 + 0.5) * 255; out[o + 2] = (il * 0.5 + 0.5) * 255; out[o + 3] = 255;
    }
  }
  return out;
}
