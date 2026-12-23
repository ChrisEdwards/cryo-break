// Two production finishes from the Hydroponics material studies. Several lots and
// wear patterns live in each large repeat so a row of panels shares one draw.
import { finalize, getSurf, makeRng, noise, scratches, smooth, type PBRPixels } from './noise';

export type FarmMat = 'farmSage' | 'farmDiffuser';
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

export const FARM_RECIPES: Record<FarmMat, () => PBRPixels> = { farmSage: sage, farmDiffuser: diffuser };
