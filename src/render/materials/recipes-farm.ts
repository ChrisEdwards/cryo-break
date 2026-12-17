// Four production finishes from the Hydroponics material studies. Several lots and
// wear patterns live in each large repeat so a row of panels shares one draw.
import { finalize, getSurf, makeRng, noise, scratches, smooth, type PBRPixels } from './noise';

export type FarmMat = 'farmQuilt' | 'farmSage' | 'farmDiffuser' | 'farmFloor';
export const QUILT_PITCH = 1.36;
const QUILT_CELLS = 8;
export const QUILT_SPAN = QUILT_PITCH * QUILT_CELLS;
type Relief = { height: number; tone: number; rough: number; ao: number; metal: number };
type Sample = (u: number, v: number, lot: number, wear: number, grain: number) => Relief;
const TAU = Math.PI * 2;
const fract = (a: number) => a - Math.floor(a);

function finish(seed: number, bays: number, rgb: [number, number, number], sample: Sample, relief = 5): PBRPixels {
  const n = 1024, s = getSurf(n), random = makeRng(seed);
  const lots = Array.from({ length: bays * bays }, random);
  const variation = noise(n, 41, 37, 3, seed + 1);
  const patina = noise(n, 11, 14, 4, seed + 2);
  const marks = new Float32Array(n * n);
  scratches(marks, n, random, 260, 5, 32);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = x + y * n, u = x * bays / n, v = y * bays / n;
    const lot = lots[Math.floor(u) + Math.floor(v) * bays];
    const p = sample(fract(u), fract(v), lot, patina[i], variation[i]);
    const scratch = marks[i] * smooth(0.48, 0.71, patina[i]);
    const value = p.tone + scratch * 0.035;
    s.r[i] = rgb[0] * value; s.g[i] = rgb[1] * value; s.b[i] = rgb[2] * value;
    s.h[i] = p.height - scratch * 0.018;
    s.ro[i] = p.rough; s.me[i] = p.metal; s.ao[i] = p.ao;
  }
  return finalize(s, relief);
}

const edge = (u: number, v: number) => Math.min(u, v, 1 - u, 1 - v);

function quilt() {
  return finish(2037, QUILT_CELLS, [0.85, 0.86, 0.88], (u, v, lot, wear, grain) => {
    const x = Math.min(u, 1 - u), y = Math.min(v, 1 - v), d = Math.min(x, y);
    const inner = smooth(0.014, 0.066, d);
    // Each tack pulls small pleats into its own hem. Leave the broad face smooth
    // so the bowed geometry carries a single coherent reflection across it.
    const along = x < y ? v : u;
    const side = x < y ? (u < 0.5 ? 0.1 : 0.6) : (v < 0.5 ? 0.35 : 0.9);
    const gather = Math.sin(TAU * (along * (5 + lot * 3) + d * 4 + lot + side));
    const wedge = Math.sin(TAU * (along * 2 + lot + side)) ** 2;
    const pucker = gather ** 3 * wedge * smooth(0.018, 0.045, d) * (1 - smooth(0.055, 0.198, d));
    const hem = Math.exp(-(((d - 0.020) / 0.009) ** 2));
    const stitches = hem * (0.5 + 0.5 * Math.cos(TAU * (x + y) * 29));
    const stud = lot < 0.34 ? 1 - smooth(0.024, 0.048, Math.hypot(u - 0.06, v - 0.06)) : 0;
    const patch = lot > 0.93 && u > 0.29 && u < 0.69 && v > 0.33 && v < 0.69 ? 1 : 0;
    return {
      height: 0.40 + inner * 0.10 + pucker * 0.15 + (grain - 0.5) * 0.014
        + hem * 0.036 + stitches * 0.024 + stud * 0.14 + patch * 0.016,
      tone: 0.64 + inner * (0.32 + lot * 0.031 + (wear - 0.5) * 0.057)
        + hem * 0.075 + stud * 0.24 + patch * 0.026,
      rough: 0.46 - inner * (0.22 + lot * 0.056) + wear * 0.078 + patch * 0.064,
      ao: 0.76 + inner * 0.23,
      metal: 0.63 + inner * 0.21 - patch * 0.14,
    };
  }, 10);
}

function sage() {
  return finish(2063, 4, [0.56, 0.59, 0.575], (u, v, lot, wear, grain) => {
    const d = edge(u, v), lip = smooth(0.004, 0.014, d);
    const screw = 1 - smooth(0.01, 0.025, Math.hypot(Math.min(u, 1 - u) - 0.043, Math.min(v, 1 - v) - 0.048));
    const slot = screw * (1 - smooth(0.001, 0.005, Math.abs(fract((u + v * 0.7 + lot * 0.04) * 40) - 0.5) / 40));
    const exposed = (1 - smooth(0.008, 0.034, d)) * smooth(0.44, 0.71, grain);
    return { height: 0.17 + lip * 0.40 + screw * 0.15 - slot * 0.08,
      tone: 0.50 + lip * (0.36 + lot * 0.21) + exposed * 0.31 + screw * 0.17 + (wear - 0.5) * 0.26,
      rough: 0.53 + wear * 0.21 - screw * 0.16, ao: 0.70 + lip * 0.30, metal: 0.10 + screw * 0.46 + exposed * 0.2 };
  });
}

function diffuser() {
  return finish(2099, 4, [0.81, 0.84, 0.84], (u, v, lot, wear, grain) => {
    const lip = smooth(0.003, 0.019, edge(u, v));
    const ribs = 0.5 + 0.5 * Math.cos(u * TAU * 29);
    const rime = smooth(0.48, 0.75, wear) * (0.65 + 0.35 * Math.cos((u * 5 + v * 9 + grain) * TAU));
    return { height: 0.28 + lip * (0.15 + ribs * 0.16) + rime * 0.075,
      tone: 0.32 + lip * (0.42 + lot * 0.16 + ribs * 0.12 + rime * 0.15),
      rough: 0.43 + rime * 0.30, ao: 0.75 + lip * 0.24, metal: 0.02 };
  });
}

function floor() {
  return finish(2111, 8, [0.52, 0.53, 0.54], (u, v, lot, wear, grain) => {
    const d = edge(u, v), lip = smooth(0.002, 0.012, d);
    const dots = 1 - smooth(0.22, 0.39, Math.hypot(fract(u * 12) - 0.5, fract(v * 12) - 0.5));
    const stain = smooth(0.33 + lot * 0.14, 0.75, wear);
    const scuff = smooth(0.44, 0.68, grain) * stain;
    return { height: 0.25 + lip * (0.20 + dots * (0.16 - scuff * 0.10)),
      tone: 0.53 + lip * (0.34 + lot * 0.11) + dots * 0.07 - stain * 0.23 + scuff * 0.14,
      rough: 0.68 + grain * 0.20 - stain * 0.26, ao: 0.69 + lip * 0.31, metal: 0.04 };
  });
}

export const FARM_RECIPES: Record<FarmMat, () => PBRPixels> = { farmQuilt: quilt, farmSage: sage, farmDiffuser: diffuser, farmFloor: floor };
