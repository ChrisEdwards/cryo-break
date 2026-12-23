// Farm-deck floor finishes for a layered floor: one texture array, one draw. Each layer covers DECK_TILE metres and
// tiles on its own panel joints, so a zone map can switch finish on any seam and turn or re-tint whole panels.
import { finalize, getSurf, makeRng, noise, scratches, smooth, type PBRPixels } from './noise';

export const DECK_TILE = 4;
/** Layer order is the shader's: keep `DECK_LAYER` in step. */
export const DECK_LAYERS = ['composite', 'tread', 'epoxy', 'rubber', 'plank', 'drain', 'grating', 'slate'] as const;
export type DeckLayer = typeof DECK_LAYERS[number];
export const DECK_LAYER = Object.fromEntries(DECK_LAYERS.map((name, i) => [name, i])) as Record<DeckLayer, number>;

/** What a finish paints at a point, in metres across its tile. */
interface Texel { h: number; r: number; g: number; b: number; rough: number; metal: number; ao: number }
type Finish = (u: number, v: number, x: number, y: number, t: Texel) => void;
const TAU = Math.PI * 2;
const fract = (a: number) => a - Math.floor(a);
const hash = (i: number, j: number, s: number) => fract(Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453);
/** Distance to the nearest joint of a grid of `w` × `h` panels. */
const joint = (u: number, v: number, w: number, h: number) =>
  Math.min(fract(u / w) * w, (1 - fract(u / w)) * w, fract(v / h) * h, (1 - fract(v / h)) * h);

function bake(n: number, seed: number, relief: number, paint: (fields: Fields) => Finish): PBRPixels {
  const s = getSurf(n), fields = makeFields(n, seed), finish = paint(fields);
  const t: Texel = { h: 0.5, r: 0, g: 0, b: 0, rough: 0.6, metal: 0, ao: 1 };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = x + y * n;
    t.h = 0.5; t.ao = 1; t.metal = 0;
    finish(x * DECK_TILE / n, y * DECK_TILE / n, x, y, t);
    s.r[i] = t.r; s.g[i] = t.g; s.b[i] = t.b; s.h[i] = t.h;
    s.ro[i] = Math.min(1, Math.max(0.04, t.rough)); s.me[i] = t.metal; s.ao[i] = t.ao;
  }
  return finalize(s, relief);
}

interface Fields { at: (f: Float32Array, x: number, y: number) => number; broad: Float32Array; fine: Float32Array; streak: Float32Array; marks: Float32Array; rnd: () => number }
function makeFields(n: number, seed: number): Fields {
  const rnd = makeRng(seed);
  const marks = new Float32Array(n * n);
  scratches(marks, n, rnd, 140, 4, 26);
  return {
    at: (f, x, y) => f[x + y * n]!,
    broad: noise(n, 5, 5, 4, seed + 1), fine: noise(n, 64, 64, 2, seed + 2),
    streak: noise(n, 3, 40, 3, seed + 3), marks, rnd,
  };
}

/** MT4: pale grey-green composite tiles, a metre square, with a raised dot tread. */
const composite = (f: Fields): Finish => (u, v, x, y, t) => {
  const lot = hash(Math.floor(u), Math.floor(v), 3), e = joint(u, v, 1, 1);
  const lip = smooth(0.002, 0.009, e);
  const du = fract(u * 12) - 0.5, dv = fract(v * 12) - 0.5;
  const dot = 1 - smooth(0.2, 0.33, Math.hypot(du, dv));
  const broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y);
  const scuff = smooth(0.55, 0.8, broad) * dot;
  const bloom = smooth(0.62, 0.86, f.at(f.streak, x, y) * 0.5 + broad * 0.6) * 0.35;
  const tone = (0.86 + lot * 0.13 + (fine - 0.5) * 0.06 + dot * 0.05 + scuff * 0.08) * lip + (1 - lip) * 0.42;
  t.r = 0.455 * tone + bloom * 0.12; t.g = 0.49 * tone + bloom * 0.12; t.b = 0.475 * tone + bloom * 0.12;
  t.h = 0.25 + lip * (0.2 + dot * (0.16 - scuff * 0.08)) + fine * 0.01;
  t.rough = 0.74 + fine * 0.12 - scuff * 0.2 + bloom * 0.15; t.ao = 0.62 + lip * 0.38 - dot * 0.04 * lip;
};

/** Two-way lozenge checker plate in 2 × 1 m plates: bright worn lozenge tops in a darker field, bolted at the corners. */
const tread = (f: Fields): Finish => (u, v, x, y, t) => {
  const lot = hash(Math.floor(u / 2), Math.floor(v), 7), e = joint(u, v, 2, 1);
  const seam = smooth(0.003, 0.008, e);
  const cu = Math.floor(u / 0.032), cv = Math.floor(v / 0.032);
  const pu = fract(u / 0.032) - 0.5, pv = fract(v / 0.032) - 0.5;
  const a = (cu + cv) % 2 ? Math.PI / 4 : -Math.PI / 4;
  const lu = pu * Math.cos(a) + pv * Math.sin(a), lv = -pu * Math.sin(a) + pv * Math.cos(a);
  const lozenge = 1 - smooth(0.78, 1.02, Math.hypot(lu / 0.42, lv / 0.105));
  const bu = Math.min(fract(u / 2) * 2, (1 - fract(u / 2)) * 2), bv = Math.min(fract(v), 1 - fract(v));
  const bolt = 1 - smooth(0.006, 0.011, Math.hypot(Math.min(bu, Math.abs(bu - 1)) - 0.045, bv - 0.045));
  const broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y), mark = f.at(f.marks, x, y);
  const worn = lozenge * smooth(0.35, 0.75, broad);
  const grime = (1 - lozenge) * smooth(0.45, 0.85, 1 - broad) * 0.5;
  const tone = (0.55 + lot * 0.12 + worn * 0.32 + mark * 0.07 * lozenge - grime * 0.3 + fine * 0.05) * seam + (1 - seam) * 0.2;
  t.r = tone * 0.6; t.g = tone * 0.62; t.b = tone * 0.64;
  if (bolt > 0) { t.r = t.g = t.b = 0.33 * bolt + t.r * (1 - bolt); }
  t.h = 0.3 + seam * (0.15 + lozenge * 0.3) - bolt * 0.04;
  t.metal = 0.82 - grime * 0.4; t.rough = 0.52 - worn * 0.24 + grime * 0.25 + fine * 0.08;
  t.ao = 0.68 + seam * 0.32 - (1 - lozenge) * 0.08;
};

/** Self-levelled epoxy deck coating with aggregate fleck, trowel arcs, saw-cut joints every 4 m and mineral bloom. */
const epoxy = (f: Fields): Finish => (u, v, x, y, t) => {
  const e = joint(u, v, DECK_TILE, DECK_TILE), cut = smooth(0.003, 0.007, e);
  const broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y);
  const fleck = smooth(0.78, 0.9, fine) * 0.5 - smooth(0.2, 0.08, fine) * 0.4;
  const trowel = Math.sin((Math.hypot(u - 1.3, v + 0.7) * 3.1 + broad * 2) * TAU) * 0.5 + 0.5;
  const crack = f.at(f.marks, x, y) * smooth(0.6, 0.8, broad);
  const bloom = smooth(0.58, 0.82, f.at(f.streak, x, y) * 0.45 + broad * 0.65);
  const tone = (0.82 + (broad - 0.5) * 0.14 + fleck * 0.08 + bloom * 0.16 - crack * 0.18) * cut + (1 - cut) * 0.32;
  t.r = 0.5 * tone; t.g = 0.54 * tone; t.b = 0.535 * tone;
  t.h = 0.4 + cut * (0.06 + trowel * 0.012 + fleck * 0.01) - crack * 0.02;
  t.rough = 0.36 + trowel * 0.05 + bloom * 0.3 + crack * 0.2 + fine * 0.05; t.ao = 0.7 + cut * 0.3;
};

/** Charcoal anti-fatigue rubber in metre tiles, raised coin studs with dust caught round their feet. */
const rubber = (f: Fields): Finish => (u, v, x, y, t) => {
  const e = joint(u, v, 1, 1), bevel = smooth(0.004, 0.022, e);
  const pu = fract(u / 0.045) - 0.5, pv = fract(v / 0.045) - 0.5, r = Math.hypot(pu, pv);
  const coin = 1 - smooth(0.24, 0.3, r), foot = smooth(0.24, 0.34, r) * (1 - smooth(0.34, 0.46, r));
  const broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y);
  const dust = (foot * 0.6 + (1 - bevel) * 0.5) * smooth(0.3, 0.8, broad);
  const lot = hash(Math.floor(u), Math.floor(v), 11);
  const tone = 0.15 + lot * 0.035 + coin * 0.03 + dust * 0.15 + fine * 0.012;
  t.r = tone; t.g = tone * 1.04; t.b = tone * 1.08;
  t.h = 0.3 + bevel * (0.18 + coin * 0.12); t.rough = 0.82 + fine * 0.1 - coin * 0.12; t.ao = 0.6 + bevel * 0.4 - foot * 0.12;
};

/** Extruded anodised aluminium deck planks, 200 mm wide, finely ribbed, butted every 2 m and screwed every metre. */
const plank = (f: Fields): Finish => (u, v, x, y, t) => {
  const row = Math.floor(v / 0.2), offset = hash(row, 0, 5) * 2;
  const along = u + offset, piece = Math.floor(along / 2);
  const side = Math.min(fract(v / 0.2), 1 - fract(v / 0.2)) * 0.2;
  const end = Math.min(fract(along / 2), 1 - fract(along / 2)) * 2;
  const gap = smooth(0.002, 0.006, Math.min(side, end));
  const rib = 0.5 + 0.5 * Math.cos(v / 0.025 * TAU);
  const screw = 1 - smooth(0.005, 0.009, Math.hypot(Math.min(fract(along), 1 - fract(along)) - 0.02, side - 0.1));
  const lot = hash(row, piece, 9), broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y);
  const polish = smooth(0.4, 0.8, broad) * rib;
  const tone = (0.8 + lot * 0.12 + polish * 0.1 + (fine - 0.5) * 0.05 + f.at(f.marks, x, y) * 0.05) * gap + (1 - gap) * 0.14;
  t.r = tone * 0.7; t.g = tone * 0.72; t.b = tone * 0.735;
  if (screw > 0) t.r = t.g = t.b = t.r * (1 - screw) + 0.28 * screw;
  t.h = 0.35 + gap * (0.1 + rib * 0.04) - screw * 0.03;
  // Anodising leaves a satin oxide: far less mirror than bare plate in a dark hall.
  t.metal = 0.42; t.rough = 0.5 - polish * 0.14 + fine * 0.06 + lot * 0.05; t.ao = 0.55 + gap * 0.45 - (1 - rib) * 0.05;
};

/** Slotted stainless drain plate, framed every metre: the slots run across the plate and drop into black. */
const drain = (f: Fields): Finish => (u, v, x, y, t) => {
  const e = joint(u, v, 1, 1), frame = smooth(0.02, 0.026, e);
  const row = Math.floor(v / 0.04), su = fract((u + (row % 2) * 0.03) / 0.06), sv = fract(v / 0.04);
  const slot = (1 - smooth(0.36, 0.42, Math.abs(su - 0.5))) * (1 - smooth(0.17, 0.24, Math.abs(sv - 0.5))) * frame;
  const broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y);
  const scale = smooth(0.5, 0.85, broad) * 0.5;
  const tone = (0.58 + fine * 0.06 - scale * 0.2) * (1 - slot) + slot * 0.025;
  t.r = tone * 0.6 + scale * 0.06; t.g = tone * 0.62 + scale * 0.07; t.b = tone * 0.63 + scale * 0.06;
  t.h = 0.5 - slot * 0.4 + (1 - frame) * 0.06; t.metal = 0.85 * (1 - slot); t.rough = 0.44 + scale * 0.3 + slot * 0.5;
  t.ao = 1 - slot * 0.85;
};

/** Bar grating in 1 × 2 m framed panels. The bars and their depth are the shader's (deck-material.ts); this is the
 * galvanised steel they are cut from, the panel frames and the clips. */
const grating = (f: Fields): Finish => (u, v, x, y, t) => {
  const e = joint(u, v, 1, 2), broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y), mark = f.at(f.marks, x, y);
  const lot = hash(Math.floor(u), Math.floor(v / 2), 15), rime = smooth(0.55, 0.8, broad);
  const seam = smooth(0.002, 0.006, e), tone = (0.4 + lot * 0.07 + fine * 0.07 + mark * 0.1 + rime * 0.1) * (0.35 + 0.65 * seam);
  t.r = tone * 0.96; t.g = tone; t.b = tone * 1.01;
  t.h = 0.4 + seam * 0.1 + fine * 0.02; t.metal = 0.45; t.rough = 0.5 + fine * 0.12 + rime * 0.2 - mark * 0.1; t.ao = 0.6 + seam * 0.4;
};

/** Blued steel floor plates, 2 × 1.33 m, held down by a pair of washered bolts at each corner. Dark and satin, so lamps
 * lie down across it in long streaks; the frost that never melts has settled along the joints. */
const slate = (f: Fields): Finish => (u, v, x, y, t) => {
  const W = 2, H = DECK_TILE / 3, lot = hash(Math.floor(u / W), Math.floor(v / H), 21), e = joint(u, v, W, H), seam = smooth(0.003, 0.007, e);
  const bu = Math.min(fract(u / W), 1 - fract(u / W)) * W, bv = Math.min(fract(v / H), 1 - fract(v / H)) * H;
  const r = Math.min(Math.hypot(bu - 0.07, bv - 0.07), Math.hypot(bu - 0.19, bv - 0.07)), washer = 1 - smooth(0.019, 0.022, r), head = 1 - smooth(0.0095, 0.0115, r);
  const broad = f.at(f.broad, x, y), fine = f.at(f.fine, x, y), mark = f.at(f.marks, x, y);
  const lie = (1 - smooth(0, 0.42, e)) * 0.5 + broad * 0.62, grain = hash(x, y, 23), dust = (smooth(0.55, 1.0, lie) * (0.25 + grain * 0.75) + smooth(0.93, 1, grain) * 0.3 * broad) * 0.62;
  const tone = ((0.2 + lot * 0.045 + (broad - 0.5) * 0.07 + mark * 0.05 + (fine - 0.5) * 0.03) * (1 - washer * 0.2) + head * 0.12) * seam + (1 - seam) * 0.05;
  t.r = tone * 0.96 + dust * 0.33; t.g = tone * 1.0 + dust * 0.37; t.b = tone * 1.03 + dust * 0.39;
  t.h = 0.35 + seam * 0.12 + washer * 0.05 + head * 0.07 + fine * 0.008; t.metal = 0.25 * (1 - dust);
  t.rough = 0.36 + (broad - 0.5) * 0.14 + fine * 0.08 + dust * 0.45 - mark * 0.04; t.ao = 0.55 + seam * 0.45;
};

const RECIPES: Record<DeckLayer, [seed: number, relief: number, paint: (f: Fields) => Finish]> = {
  composite: [4101, 6, composite], tread: [4111, 7, tread], epoxy: [4121, 3, epoxy],
  rubber: [4131, 6, rubber], plank: [4141, 5, plank], drain: [4151, 8, drain], grating: [4161, 3, grating], slate: [4171, 5, slate],
};

/** One finish at `n` pixels per tile. */
export function deckFloorLayer(name: DeckLayer, n = 512): PBRPixels { const [seed, relief, paint] = RECIPES[name]; return bake(n, seed, relief, paint); }
/** Every finish, in DECK_LAYERS order. */
export const deckFloorLayers = (n = 512) => DECK_LAYERS.map((name) => deckFloorLayer(name, n));
