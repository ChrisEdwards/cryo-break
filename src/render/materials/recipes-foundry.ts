// Foundry surfaces (Level 2): refractory firebrick, sand-cast iron, heat-tinted steel, graphite, slag, scorched
// concrete with lane paint, checker plate, oxidised copper busbars, conveyor belting, forged chain, crane yellow and
// HALCYON's white-and-blue robot paint. Several variants of each, so neighbouring surfaces never repeat.
// Pure CPU code like recipes.ts. Convention: 1 texture = 2 m x 2 m; rows grow with v (up a wall).
import { type PBRPixels, type Surf, type Field, blur, clamp, drawLine, finalize, getSurf, makeRng, noise, scratches, sevenSeg, smooth, stamp, worley } from './noise';
import { shadePaint, panelGrid, scratchPass, fillColor, hex, RUST, type RGB } from './recipes';

export type FoundryMat =
  | 'brick' | 'brick2' | 'brick3'
  | 'castIron' | 'castIron2' | 'castIron3'
  | 'heatSteel' | 'heatSteel2' | 'heatSteel3'
  | 'graphite' | 'graphite2'
  | 'slag' | 'slag2'
  | 'concreteScorch' | 'concreteScorch2' | 'concreteLane'
  | 'checker' | 'checker2'
  | 'copper' | 'copper2'
  | 'belt' | 'chain'
  | 'paintYellow' | 'paintYellow2'
  | 'robotWhite'
  | 'sand' | 'cladding';

/** a PBR set with an optional emissive mask (hot slag cracks) */
export type FoundryPixels = PBRPixels & { emissive?: Uint8ClampedArray };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const setC = (s: Surf, i: number, c: RGB, k = 1) => { s.r[i] = c[0] * k; s.g[i] = c[1] * k; s.b[i] = c[2] * k; };
const blend = (s: Surf, i: number, c: RGB, t: number) => { s.r[i] = mix(s.r[i], c[0], t); s.g[i] = mix(s.g[i], c[1], t); s.b[i] = mix(s.b[i], c[2], t); };
function emissiveOut(n: number, f: Field, col: RGB): Uint8ClampedArray {
  const o = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++) { const k = clamp(f[i]); o[i * 4] = col[0] * k * 255; o[i * 4 + 1] = col[1] * k * 255; o[i * 4 + 2] = col[2] * k * 255; o[i * 4 + 3] = 255; }
  return o;
}

// ---------------------------------------------------------------------------------------------- refractory firebrick
/** 250 x 83 mm firebrick in running bond. kind: glazed (heat-glazed dark faces), cracked (spalled, crazed), sooty */
function brick(kind: 'glazed' | 'cracked' | 'sooty'): FoundryPixels {
  const n = 1024, s = getSurf(n), seed = kind === 'glazed' ? 3101 : kind === 'cracked' ? 3201 : 3301, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const COURSES = 24, PER = 8, ch = n / COURSES, bw = n / PER, mortar = 4.2;
  const tone = Array.from({ length: COURSES * PER }, () => rnd());
  const fine = noise(n, 128, 128, 2, seed + 1), mid = noise(n, 24, 24, 3, seed + 2), low = noise(n, 3, 3, 3, seed + 3);
  const chip = noise(n, 64, 64, 2, seed + 4), soot = noise(n, 4, 2, 4, seed + 5), streak = noise(n, 40, 3, 3, seed + 6);
  const wx = noise(n, 6, 6, 2, seed + 7), wy = noise(n, 6, 6, 2, seed + 8);
  const { f1, f2 } = kind === 'cracked' ? worley(n, 7, seed + 9, wx, wy, 1.2) : { f1: null, f2: null };
  const glazeN = noise(n, 5, 5, 4, seed + 10);
  const pits = new Float32Array(n * n);
  for (let k = 0; k < 900; k++) stamp(pits, n, rnd() * n, rnd() * n, 0.8 + rnd() * rnd() * 3.5, (d) => 1 - d * d, 'max');
  const BUFF: RGB = hex(0xc9a678), PINK: RGB = hex(0xb07a5c), DARK: RGB = hex(0x6e4a36), CREAM: RGB = hex(0xd8c4a0);
  const MORTAR: RGB = hex(0x8a8274), GLAZE: RGB = hex(0x2a1a12), SOOT: RGB = [0.05, 0.045, 0.04];
  for (let y = 0; y < n; y++) {
    const row = Math.floor(y / ch), ly = y - row * ch;
    const off = (row % 2) * bw / 2;
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const xx = (x + off) % n, col = Math.floor(xx / bw), lx = xx - col * bw;
      const de = Math.min(Math.min(lx, bw - lx), Math.min(ly, ch - ly)) + (chip[i] - 0.5) * 3.2; // ragged arrises
      const t = tone[row * PER + col]!;
      const inBrick = smooth(mortar - 0.8, mortar + 1.2, de);
      const bevel = smooth(mortar, mortar + 6, de);
      // face: slightly domed, with pits and fine sand
      h[i] = 0.3 + inBrick * (0.42 + 0.12 * bevel) + (fine[i] - 0.5) * 0.06 + (mid[i] - 0.5) * 0.05 * inBrick - pits[i] * 0.18 * inBrick;
      const base: RGB = t < 0.45 ? BUFF : t < 0.75 ? PINK : t < 0.92 ? CREAM : DARK;
      const v = 0.82 + 0.24 * mid[i] + 0.12 * (t - 0.5);
      setC(s, i, base, v);
      // mortar: grey-buff, rough, recessed
      if (inBrick < 1) blend(s, i, [MORTAR[0] * (0.8 + 0.3 * fine[i]), MORTAR[1] * (0.8 + 0.3 * fine[i]), MORTAR[2] * (0.8 + 0.3 * fine[i])], 1 - inBrick);
      blend(s, i, [0.2, 0.15, 0.1], pits[i] * 0.5 * inBrick);
      let rough = 0.86 + 0.1 * (fine[i] - 0.5);
      let a = 1 - (1 - inBrick) * 0.55 - pits[i] * 0.3;
      if (kind === 'glazed') {
        // heat glaze: glassy dark brown on brick faces, pooled in patches, mortar burnt
        const gz = smooth(0.5, 0.7, glazeN[i] * 0.35 + low[i] * 0.25 + t * 0.4) * inBrick * (0.7 + 0.3 * mid[i]);
        blend(s, i, [GLAZE[0] * (0.8 + mid[i] * 0.6), GLAZE[1] * (0.8 + mid[i] * 0.5), GLAZE[2] * (0.8 + mid[i] * 0.4)], gz * 0.9);
        rough = mix(rough, 0.18 + 0.15 * fine[i], gz);
        h[i] += gz * 0.04 * (1 - bevel * 0.5);
        blend(s, i, [0.16, 0.14, 0.12], (1 - inBrick) * 0.5);
      } else if (kind === 'cracked') {
        const gap = f2![i] - f1![i];
        const crack = (1 - smooth(0, 0.018 + 0.02 * mid[i], gap)) * smooth(0.55, 0.7, low[i] * 0.6 + chip[i] * 0.4) * inBrick;
        const spall = smooth(0.66, 0.8, mid[i] * 0.6 + low[i] * 0.4) * inBrick;
        h[i] -= crack * 0.35 + spall * 0.16;
        blend(s, i, [0.08, 0.06, 0.05], crack * 0.85);
        blend(s, i, [CREAM[0] * 1.05, CREAM[1], CREAM[2] * 0.95], spall * 0.6); // fresh, paler interior where the face spalled off
        rough = mix(rough, 0.95, spall);
        a -= crack * 0.5;
      }
      // soot from the top down (rows grow upward), streaked by convection
      const sootK = kind === 'sooty' ? clamp(smooth(0.2, 0.95, y / n) * 0.7 + smooth(0.45, 0.8, soot[i]) * 0.6 + smooth(0.55, 0.85, streak[i]) * 0.3) : smooth(0.62, 0.85, soot[i]) * 0.35;
      blend(s, i, SOOT, sootK * (0.75 + 0.25 * (1 - inBrick)));
      ro[i] = clamp(rough + sootK * 0.05, 0.12, 1); me[i] = 0; ao[i] = clamp(a);
    }
  }
  return finalize(s, kind === 'cracked' ? 9 : 7);
}

// ---------------------------------------------------------------------------------------------- cast iron
/** sand-cast iron: pitted skin, casting fins, rust bloom. kind: plain / rust (heavy bloom) / machined (ground face) */
function castIron(kind: 'plain' | 'rust' | 'machined'): FoundryPixels {
  const n = 512, s = getSurf(n), seed = kind === 'plain' ? 3401 : kind === 'rust' ? 3501 : 3601, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const sand = noise(n, 96, 96, 2, seed + 1), mid = noise(n, 16, 16, 3, seed + 2), low = noise(n, 3, 3, 3, seed + 3);
  const bloom = noise(n, 8, 8, 4, seed + 4), bloom2 = noise(n, 32, 32, 2, seed + 5), dir = noise(n, 2, 120, 2, seed + 6);
  const pits = new Float32Array(n * n);
  for (let k = 0; k < (kind === 'machined' ? 120 : 600); k++) stamp(pits, n, rnd() * n, rnd() * n, 0.6 + rnd() * rnd() * 3, (d) => 1 - d * d, 'max');
  const IRON: RGB = hex(0x3c3d40), IRONW: RGB = hex(0x55585c), BLOOM: RGB = hex(0x7a3d1a), BLOOM2: RGB = hex(0xa65a24);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = (i / n) | 0;
    let hh = 0.5 + (sand[i] - 0.5) * (kind === 'machined' ? 0.03 : 0.16) + (mid[i] - 0.5) * 0.08 - pits[i] * 0.2;
    let c = IRON, v = 0.78 + 0.32 * mid[i] + 0.28 * (low[i] - 0.5);
    let rough = 0.72 + 0.15 * (sand[i] - 0.5), metal = 0.75;
    if (kind === 'machined') {
      // fly-cut face: fine concentric tool marks across bands
      const cx = (x % 256) - 128, cy = (y % 256) - 128, r = Math.sqrt(cx * cx + cy * cy);
      const mark = 0.5 + 0.5 * Math.sin(r * 1.7 + dir[i] * 3);
      hh = 0.5 + (mark - 0.5) * 0.02 - pits[i] * 0.1;
      c = IRONW; v = 0.95 + 0.1 * mark; rough = 0.42 + 0.1 * mark + (low[i] - 0.5) * 0.2; metal = 0.95;
    }
    setC(s, i, c, v);
    // casting seam fin across the middle
    const seam = Math.exp(-((y - n * 0.5) ** 2) / 4) * (kind === 'machined' ? 0 : 1);
    hh += seam * 0.25 * (0.6 + 0.4 * sand[i]);
    // rust bloom: raised, crusty orange-brown that grows from the pits
    const bk = kind === 'rust' ? 0.42 : kind === 'plain' ? 0.6 : 0.72;
    const bl = smooth(bk, bk + 0.14, bloom[i] * 0.65 + bloom2[i] * 0.2 + pits[i] * 0.3);
    blend(s, i, bloom2[i] > 0.5 ? BLOOM2 : BLOOM, bl * 0.9);
    hh += bl * 0.06 * bloom2[i];
    rough = mix(rough, 0.94, bl); metal = mix(metal, 0.15, bl);
    blend(s, i, [0.05, 0.045, 0.04], pits[i] * 0.6);
    h[i] = hh; ro[i] = clamp(rough, 0.2, 1); me[i] = clamp(metal); ao[i] = 1 - pits[i] * 0.5;
  }
  scratchPass(s, rnd, kind === 'machined' ? 30 : 80, 0.4);
  return finalize(s, kind === 'machined' ? 3 : 6);
}

// ---------------------------------------------------------------------------------------------- heat-tinted steel
/** temper colours: as steel is heated its oxide film runs straw -> bronze -> purple -> blue -> grey */
const TEMPER: RGB[] = [hex(0x9aa1a8), hex(0xd2b46a), hex(0xb07a3a), hex(0x7a3e70), hex(0x3e4e9a), hex(0x5a7fa8), hex(0x6a6e74)];
function temper(t: number): RGB {
  const k = clamp(t) * (TEMPER.length - 1), i = Math.min(TEMPER.length - 2, Math.floor(k)), f = k - i;
  const a = TEMPER[i]!, b = TEMPER[i + 1]!;
  return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
}
/** brushed plate with heat-affected bands. kind: weld (a seam with a rainbow either side), bands (broad oxide bands), blued */
function heatSteel(kind: 'weld' | 'bands' | 'blued'): FoundryPixels {
  const n = 512, s = getSurf(n), seed = kind === 'weld' ? 3701 : kind === 'bands' ? 3801 : 3901, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const brush = noise(n, 3, 200, 3, seed + 1), low = noise(n, 4, 4, 3, seed + 2), warpN = noise(n, 3, 3, 3, seed + 3), fine = noise(n, 64, 64, 2, seed + 4);
  const smudge = noise(n, 6, 6, 4, seed + 5);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = (i / n) | 0;
    const br = brush[i];
    let heat: number;
    if (kind === 'weld') {
      const d = Math.abs(y - n * 0.5 + (warpN[i] - 0.5) * 30) / (n * 0.5); // distance from the seam
      heat = clamp(1 - d * 1.6 + (low[i] - 0.5) * 0.15);
      const bead = Math.exp(-((y - n * 0.5 + (warpN[i] - 0.5) * 30) ** 2) / 30);
      const ripple = 0.5 + 0.5 * Math.sin(x * 0.55 + Math.sin(x * 0.07) * 2);
      h[i] = 0.5 + (br - 0.5) * 0.08 + bead * 0.4 * (0.75 + 0.25 * ripple);
      setC(s, i, temper(heat * 0.95));
      blend(s, i, [0.22, 0.22, 0.23], bead * 0.8);
    } else if (kind === 'bands') {
      heat = clamp(0.5 + 0.5 * Math.sin((y / n) * Math.PI * 4 + (warpN[i] - 0.5) * 5) * 0.9 + (low[i] - 0.5) * 0.4);
      h[i] = 0.5 + (br - 0.5) * 0.1;
      setC(s, i, temper(heat * 0.9 + 0.05));
    } else {
      heat = 0.7 + (low[i] - 0.5) * 0.4 + (warpN[i] - 0.5) * 0.2;
      h[i] = 0.5 + (br - 0.5) * 0.1 + (fine[i] - 0.5) * 0.04;
      setC(s, i, temper(heat));
      blend(s, i, [0.12, 0.13, 0.16], smooth(0.4, 0.8, low[i]) * 0.5);
    }
    const v = 0.85 + 0.3 * (br - 0.5);
    s.r[i] *= v; s.g[i] *= v; s.b[i] *= v;
    const sm = smooth(0.55, 0.8, smudge[i]);
    blend(s, i, [0.08, 0.075, 0.07], sm * 0.3);
    ro[i] = clamp(0.3 + 0.12 * (br - 0.5) * 2 + sm * 0.2 + heat * 0.08, 0.15, 1); me[i] = 1; ao[i] = 1;
  }
  scratchPass(s, rnd, 140, 0.7, 0, 0.4);
  return finalize(s, 3);
}

// ---------------------------------------------------------------------------------------------- graphite
/** electrode graphite: matte, near-black, faceted by the lathe, with a silvery sheen. kind: plain / joint (threaded nipple seams, arc burn) */
function graphite(kind: 'plain' | 'joint'): FoundryPixels {
  const n = 512, s = getSurf(n), seed = kind === 'plain' ? 4001 : 4101, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const grain = noise(n, 128, 128, 2, seed + 1), lathe = noise(n, 2, 160, 2, seed + 2), low = noise(n, 4, 4, 3, seed + 3), burn = noise(n, 3, 6, 4, seed + 4);
  for (let i = 0; i < n * n; i++) {
    const y = (i / n) | 0;
    const facet = 0.5 + 0.5 * Math.sin((i % n) / n * Math.PI * 24); // shallow lathe facets around the circumference
    h[i] = 0.5 + (grain[i] - 0.5) * 0.08 + (lathe[i] - 0.5) * 0.05 + facet * 0.03;
    const v = 0.15 + 0.06 * grain[i] + 0.04 * low[i] + facet * 0.02;
    s.r[i] = v; s.g[i] = v * 1.01; s.b[i] = v * 1.05;
    let rough = 0.62 + 0.12 * (grain[i] - 0.5), metal = 0.35;
    if (kind === 'joint') {
      const jd = Math.min(Math.abs(y - n * 0.25), Math.abs(y - n * 0.75));
      const joint = Math.exp(-(jd * jd) / 3);
      h[i] -= joint * 0.4;
      // arc burn: oxidised pale band and pitting toward the tip
      const b = smooth(0.5, 0.8, burn[i]) * smooth(0.6, 1, y / n);
      blend(s, i, [0.42, 0.4, 0.38], b * 0.55);
      rough = mix(rough, 0.92, b); metal = mix(metal, 0.05, b);
      h[i] -= b * (grain[i] - 0.5) * 0.12;
      blend(s, i, [0.02, 0.02, 0.02], joint * 0.8);
    }
    ro[i] = clamp(rough, 0.3, 1); me[i] = metal; ao[i] = 1;
  }
  scratchPass(s, rnd, 40, 0.25, 0, 0.3);
  return finalize(s, 2.5);
}

// ---------------------------------------------------------------------------------------------- slag
/** slag: glassy black crust in plates. hot: dull-red cracks (emissive). cold: crumbly, rust-stained, broken */
function slag(kind: 'hot' | 'cold'): FoundryPixels {
  const n = 512, s = getSurf(n), seed = kind === 'hot' ? 4201 : 4301, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const wx = noise(n, 5, 5, 3, seed + 1), wy = noise(n, 5, 5, 3, seed + 2);
  const { f1, f2 } = worley(n, 6, seed + 3, wx, wy, 1.6);
  const { f1: g1, f2: g2 } = worley(n, 15, seed + 4, wy, wx, 0.8);
  const bub = new Float32Array(n * n);
  for (let k = 0; k < 320; k++) { const r = 1 + rnd() * rnd() * 7; stamp(bub, n, rnd() * n, rnd() * n, r, (d) => Math.sqrt(1 - d * d), 'max'); }
  const fine = noise(n, 64, 64, 2, seed + 5), low = noise(n, 3, 3, 3, seed + 6), rustN = noise(n, 10, 10, 3, seed + 7);
  const glow = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const big = 1 - smooth(0, 0.06, f2[i] - f1[i]), small = (1 - smooth(0, 0.035, g2[i] - g1[i])) * smooth(0.45, 0.65, low[i]);
    const crack = Math.max(big, small * 0.7);
    const dome = 1 - f1[i] * 0.6; // each crust plate bulges
    h[i] = 0.35 + dome * 0.3 + (fine[i] - 0.5) * 0.06 - crack * 0.45 + bub[i] * 0.08 - bub[i] * (fine[i] > 0.6 ? 0.2 : 0);
    const v = 0.035 + 0.03 * fine[i] + 0.02 * dome;
    s.r[i] = v; s.g[i] = v * 0.95; s.b[i] = v * 0.92;
    let rough = 0.12 + 0.25 * fine[i] * (1 - dome * 0.4) + bub[i] * 0.05; // glassy
    if (kind === 'hot') {
      const g = crack * (0.55 + 0.45 * low[i]);
      glow[i] = g;
      blend(s, i, [0.5, 0.08, 0.02], g * 0.8);
      rough = mix(rough, 0.6, crack);
    } else {
      const rs = smooth(0.55, 0.8, rustN[i]) * (0.5 + 0.5 * crack);
      blend(s, i, [RUST[0] * 0.8, RUST[1] * 0.8, RUST[2] * 0.8], rs * 0.7);
      blend(s, i, [0.2, 0.19, 0.18], crack * 0.4); // ash in the cracks
      rough = mix(rough, 0.9, Math.max(rs, crack * 0.8));
    }
    ro[i] = clamp(rough, 0.06, 1); me[i] = 0.1; ao[i] = 1 - crack * 0.6;
  }
  const out: FoundryPixels = finalize(s, 8);
  if (kind === 'hot') out.emissive = emissiveOut(n, blur(glow, n, 1), [1, 0.28, 0.06]);
  return out;
}

// ---------------------------------------------------------------------------------------------- scorched concrete
/** foundry floor slab: sawcut expansion joints on the 2 m grid, scorch blooms, oil, spatter burns. lane: worn yellow/black lane paint */
function concreteScorch(kind: 'scorch' | 'heavy' | 'lane'): FoundryPixels {
  const n = 1024, s = getSurf(n), seed = kind === 'scorch' ? 4401 : kind === 'heavy' ? 4501 : 4601, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const blot = noise(n, 4, 4, 3, seed + 1), grain = noise(n, 128, 128, 2, seed + 2), mid = noise(n, 16, 16, 3, seed + 3);
  const scorch = noise(n, 3, 3, 4, seed + 4), oil = noise(n, 6, 6, 4, seed + 5), wear = noise(n, 6, 30, 3, seed + 6);
  const spat = new Float32Array(n * n), pits = new Float32Array(n * n);
  for (let k = 0; k < (kind === 'heavy' ? 420 : 160); k++) { const r = 1.5 + rnd() * rnd() * 9; stamp(spat, n, rnd() * n, rnd() * n, r, (d) => 1 - d, 'max'); }
  for (let k = 0; k < 700; k++) stamp(pits, n, rnd() * n, rnd() * n, 0.8 + rnd() * rnd() * 4, (d) => 1 - d * d, 'max');
  // spalled patches along the joint
  const LANE_Y: RGB = hex(0xd8a62a), LANE_K: RGB = [0.05, 0.05, 0.05];
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = (i / n) | 0;
    const bd = Math.min(Math.min(x, n - x), Math.min(y, n - y));
    const joint = Math.exp(-(bd * bd) / 5);
    const chipped = joint * smooth(0.6, 0.8, mid[i]);
    h[i] = 0.55 + (blot[i] - 0.5) * 0.12 + (grain[i] - 0.5) * 0.12 - pits[i] * 0.3 - joint * 0.5 - chipped * 0.2;
    const v = 0.42 + 0.2 * (blot[i] - 0.5) + 0.08 * (grain[i] - 0.5);
    s.r[i] = v; s.g[i] = v * 0.98; s.b[i] = v * 0.94;
    blend(s, i, [0.08, 0.075, 0.07], joint * 0.8 + pits[i] * 0.5);
    let rough = 0.86 + 0.08 * (grain[i] - 0.5);
    if (kind === 'lane') {
      // a 150 mm hazard-striped lane edge along one side and a solid yellow line along the other, worn by traffic
      const u = x / n, inStripe = u > 0.06 && u < 0.14, inLine = u > 0.82 && u < 0.88;
      const diag = ((x + y) % 96) < 48;
      const paint = (inStripe || inLine) ? 1 : 0;
      const worn = smooth(0.4, 0.75, wear[i] * 0.7 + grain[i] * 0.3);
      const k = paint * (1 - worn * 0.85);
      blend(s, i, inStripe && !diag ? LANE_K : LANE_Y, k * 0.92);
      rough = mix(rough, 0.6, k * 0.6); h[i] += k * 0.02;
    }
    // scorch blooms (radiant heat and spills), spatter burns
    const sc = smooth(kind === 'heavy' ? 0.5 : 0.6, 0.9, scorch[i]) * (0.55 + 0.45 * grain[i]) * (0.6 + 0.4 * mid[i]);
    blend(s, i, [0.07, 0.06, 0.05], sc * 0.6);
    blend(s, i, [0.04, 0.035, 0.03], spat[i] * 0.9);
    h[i] -= spat[i] * 0.05;
    // oil: dark, smooth
    const ol = smooth(0.7, 0.84, oil[i]);
    blend(s, i, [0.04, 0.037, 0.033], ol * 0.5);
    rough = mix(rough, 0.25, ol * 0.8);
    ro[i] = clamp(rough + sc * 0.05, 0.15, 1); me[i] = 0; ao[i] = 1 - pits[i] * 0.5 - joint * 0.4;
  }
  return finalize(s, 6);
}

// ---------------------------------------------------------------------------------------------- checker plate
/** heavy diamond tread plate: elongated lugs in alternating directions, tops polished by boots, grime in the valleys */
function checker(kind: 'worn' | 'oily'): FoundryPixels {
  // real tread plate: lugs ~30 mm long on a ~40 mm pitch. 1024 px over the 2 m tile keeps each lug a few pixels wide
  const n = 1024, s = getSurf(n), seed = kind === 'worn' ? 4701 : 4801, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const P = 20; // lug pitch (39 mm)
  const low = noise(n, 4, 4, 3, seed + 1), dirt = noise(n, 12, 12, 3, seed + 2), fine = noise(n, 96, 96, 2, seed + 3), rustN = noise(n, 8, 8, 3, seed + 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, cx = Math.floor(x / P), cy = Math.floor(y / P);
    const lx = (x % P) - P / 2, ly = (y % P) - P / 2, a = ((cx + cy) & 1) ? Math.PI / 4 : -Math.PI / 4;
    const u = lx * Math.cos(a) + ly * Math.sin(a), v = -lx * Math.sin(a) + ly * Math.cos(a);
    const lug = Math.max(0, 1 - Math.pow(Math.abs(u) / 7.6, 2) - Math.pow(Math.abs(v) / 2, 2));
    const top = smooth(0, 0.35, lug);
    const worn = smooth(0.45, 0.7, low[i]);
    h[i] = 0.35 + top * 0.5 * (1 - worn * 0.3) + (fine[i] - 0.5) * 0.03;
    const base = 0.34 + 0.08 * low[i];
    s.r[i] = base * 0.92; s.g[i] = base * 0.95; s.b[i] = base;
    const polish = top * worn;
    blend(s, i, [0.62, 0.63, 0.65], polish * 0.7);
    const dr = (1 - top) * smooth(0.45, 0.85, dirt[i]);
    blend(s, i, [0.09, 0.085, 0.08], dr * 0.6);
    let rough = mix(0.55, 0.24, polish) + dr * 0.25, metal = 0.9 - dr * 0.4;
    const rs = smooth(kind === 'oily' ? 0.62 : 0.7, 0.85, rustN[i]) * (1 - top * 0.7);
    blend(s, i, RUST, rs * 0.7); rough = mix(rough, 0.85, rs); metal *= 1 - rs * 0.5;
    if (kind === 'oily') { const o = smooth(0.5, 0.75, dirt[i]) * 0.8; blend(s, i, [0.03, 0.03, 0.028], o * 0.6); rough = mix(rough, 0.12, o * 0.7); }
    ro[i] = clamp(rough, 0.1, 1); me[i] = clamp(metal); ao[i] = 1 - (1 - top) * 0.25 - dr * 0.3;
  }
  scratchPass(s, rnd, 160, 0.5);
  return finalize(s, 5);
}

// ---------------------------------------------------------------------------------------------- copper busbar
/** laminated copper busbar: rolled copper, darkened oxide, verdigris creeping out of the laminations, polished clamp faces */
function copper(kind: 'oxide' | 'verdigris'): FoundryPixels {
  const n = 512, s = getSurf(n), seed = kind === 'oxide' ? 4901 : 5001, rnd = makeRng(seed);
  const { h, ro, me, ao } = s;
  const roll = noise(n, 2, 140, 2, seed + 1), low = noise(n, 4, 4, 3, seed + 2), verd = noise(n, 6, 6, 4, seed + 3), fine = noise(n, 64, 64, 2, seed + 4);
  const COP: RGB = hex(0xc07a48), OX: RGB = hex(0x5a3220), VERD: RGB = hex(0x4e9a84);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    const lam = Math.exp(-(((y % 64) - 0) ** 2) / 3) + Math.exp(-(((y % 64) - 64) ** 2) / 3); // lamination seams every 125 mm
    h[i] = 0.5 + (roll[i] - 0.5) * 0.08 - lam * 0.35 + (fine[i] - 0.5) * 0.02;
    setC(s, i, COP, 0.85 + 0.2 * roll[i]);
    const ox = smooth(0.3, 0.75, low[i] * 0.7 + fine[i] * 0.3);
    blend(s, i, OX, ox * (kind === 'oxide' ? 0.8 : 0.6));
    const vk = clamp(smooth(kind === 'verdigris' ? 0.45 : 0.62, 0.8, verd[i]) + lam * 0.7 * smooth(0.4, 0.6, verd[i]));
    blend(s, i, [VERD[0] * (0.8 + fine[i] * 0.4), VERD[1] * (0.8 + fine[i] * 0.4), VERD[2] * (0.8 + fine[i] * 0.4)], vk * 0.85);
    h[i] += vk * 0.04 * fine[i];
    ro[i] = clamp(mix(0.32 + ox * 0.3, 0.85, vk), 0.15, 1); me[i] = clamp(1 - vk * 0.9 - ox * 0.2); ao[i] = 1 - lam * 0.4;
  }
  scratchPass(s, rnd, 60, 0.4, 0, 0.3);
  return finalize(s, 3);
}

// ---------------------------------------------------------------------------------------------- belt, chain
/** conveyor belting: black rubber with transverse cleats, lateral wear, foundry sand caked in the grooves */
function belt(): FoundryPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(5101);
  const { h, ro, me, ao } = s;
  const grain = noise(n, 128, 128, 2, 5102), wear = noise(n, 3, 30, 3, 5103), sand = noise(n, 64, 64, 2, 5104), dust = noise(n, 4, 4, 3, 5105);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, ly = y % 128;
    const cleat = smooth(4, 7, ly) * (1 - smooth(13, 16, ly));
    const wn = smooth(0.45, 0.75, wear[i]);
    h[i] = 0.35 + cleat * 0.45 * (1 - wn * 0.3) + (grain[i] - 0.5) * 0.05;
    const v = 0.035 + 0.02 * grain[i] + wn * 0.03 * cleat;
    s.r[i] = v; s.g[i] = v; s.b[i] = v * 1.04;
    const sd = smooth(0.62, 0.8, sand[i]) * smooth(0.35, 0.7, dust[i]) * (1 - cleat * 0.6);
    blend(s, i, [0.3, 0.26, 0.21], sd * 0.45);
    ro[i] = clamp(0.88 - wn * cleat * 0.3 + sd * 0.05, 0.4, 1); me[i] = 0; ao[i] = 1 - (1 - cleat) * 0.3;
  }
  scratchPass(s, rnd, 40, 0.3, Math.PI / 2, 0.2);
  return finalize(s, 6);
}
/** forged chain steel: dark mill scale, oil, rubbed bright where the links bear on each other */
function chain(): FoundryPixels {
  const n = 256, s = getSurf(n), rnd = makeRng(5201);
  const { h, ro, me, ao } = s;
  const scale = noise(n, 24, 24, 3, 5202), low = noise(n, 4, 4, 3, 5203), rub = noise(n, 32, 8, 2, 5204);
  for (let i = 0; i < n * n; i++) {
    h[i] = 0.5 + (scale[i] - 0.5) * 0.15;
    const v = 0.13 + 0.07 * scale[i];
    s.r[i] = v; s.g[i] = v * 0.98; s.b[i] = v * 0.95;
    const bright = smooth(0.62, 0.8, rub[i]);
    blend(s, i, [0.55, 0.56, 0.57], bright * 0.35);
    const rs = smooth(0.62, 0.85, low[i]); blend(s, i, RUST, rs * 0.5);
    ro[i] = clamp(0.45 - bright * 0.2 + rs * 0.35, 0.12, 1); me[i] = clamp(0.95 - rs * 0.5); ao[i] = 1;
  }
  scratchPass(s, rnd, 30, 0.5);
  return finalize(s, 4);
}

// ---------------------------------------------------------------------------------------------- painted steel
/** crane yellow: industrial safety yellow over plate, chipped to metal on every edge, grease, SWL stencil */
function paintYellow(kind: 'crane' | 'faded'): FoundryPixels {
  const n = 512, s = getSurf(n), seed = kind === 'crane' ? 5301 : 5401, rnd = makeRng(seed);
  const { bolts, drip } = panelGrid(s, rnd, { panels: 1, sigma: 2.2, depth: 0.3, lip: 0.06, inset: 0.02, insetW: 30, boltInset: 18, boltsPerSide: 3, boltR: 4, boltH: 0.25 });
  const stencil = new Float32Array(n * n);
  sevenSeg(stencil, n, 60, 300, 22, 44, 5, kind === 'crane' ? '40' : '25');
  sevenSeg(stencil, n, 330, 120, 12, 24, 3, kind === 'crane' ? '6-02' : '6-11');
  fillColor(s, kind === 'crane' ? hex(0xd8a31a) : hex(0xb89a48));
  shadePaint(s, {
    seed: seed + 1, rough: 0.55, metal: 0.05, wearThr: kind === 'crane' ? 0.82 : 0.76, edgeWear: 1.4, grime: kind === 'crane' ? 0.9 : 1.3, rust: 0.8, scratchCount: 220,
    metalMask: bolts, metalColor: [0.35, 0.35, 0.36], drip, stencil, stencilColor: [0.08, 0.08, 0.08], grimeColor: [0.09, 0.07, 0.05],
  });
  return finalize(s, 5);
}
/** HALCYON's civilian machines: white enamel with a blue service band, panel lines, unit stencils, scuffed to primer */
function robotWhite(): FoundryPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(5501);
  const { bolts, drip } = panelGrid(s, rnd, { panels: 2, sigma: 2.4, depth: 0.32, lip: 0.06, inset: 0.03, insetW: 40, boltInset: 22, boltsPerSide: 2, boltR: 4.5, boltH: 0.22 });
  const W = hex(0xdfe2df), B = hex(0x2a62c8);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, f = y / n;
    const band = (f > 0.18 && f < 0.27) || (f > 0.68 && f < 0.71);
    setC(s, i, band ? B : W);
  }
  const stencil = new Float32Array(n * n);
  sevenSeg(stencil, n, 600, 90, 26, 52, 6, '6-04');
  sevenSeg(stencil, n, 110, 560, 16, 32, 4, '218');
  for (let x = 80; x < 420; x++) for (let k = 0; k < 6; k++) stencil[(820 + k) * n + x] = 1; // service line
  shadePaint(s, {
    seed: 5502, rough: 0.42, metal: 0.05, wearThr: 0.86, edgeWear: 1.25, grime: 0.75, rust: 0.25, scratchCount: 300,
    metalMask: bolts, metalColor: [0.42, 0.43, 0.45], drip, stencil, stencilColor: [0.12, 0.13, 0.15], grimeColor: [0.2, 0.19, 0.17], bare: [0.55, 0.57, 0.6],
  });
  void scratches; void drawLine;
  return finalize(s, 5);
}

// ---------------------------------------------------------------------------------------------- moulding sand, lagging
/** green moulding sand, rammed: near-black bentonite sand, rammer marks, parting dust, a scatter of spilled shot */
function sand(): FoundryPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(5601);
  const { h, ro, me, ao } = s;
  const grain = noise(n, 160, 160, 2, 5602), clump = noise(n, 24, 24, 3, 5603), low = noise(n, 4, 4, 3, 5604), dust = noise(n, 6, 6, 4, 5605);
  const ram = new Float32Array(n * n), shot = new Float32Array(n * n);
  for (let k = 0; k < 90; k++) { const r = 10 + rnd() * 22; stamp(ram, n, rnd() * n, rnd() * n, r, (d) => (d > 0.8 ? (d - 0.8) * 5 : 0) - (1 - d) * 0.25, 'add'); }
  for (let k = 0; k < 260; k++) stamp(shot, n, rnd() * n, rnd() * n, 1 + rnd() * 1.6, (d) => Math.sqrt(1 - d * d), 'max');
  for (let i = 0; i < n * n; i++) {
    h[i] = 0.5 + (grain[i] - 0.5) * 0.25 + (clump[i] - 0.5) * 0.12 + ram[i] * 0.12 + shot[i] * 0.15;
    // used green sand: dark, but a readable charcoal-brown (at 0.07 it read as a black void)
    const v = 0.15 + 0.07 * grain[i] + 0.05 * low[i];
    s.r[i] = v * 1.06; s.g[i] = v; s.b[i] = v * 0.86;
    const pd = smooth(0.55, 0.8, dust[i]); // pale parting dust
    blend(s, i, [0.42, 0.38, 0.31], pd * 0.45);
    blend(s, i, [0.3, 0.3, 0.31], shot[i] * 0.8);
    ro[i] = clamp(0.95 - shot[i] * 0.5, 0.3, 1); me[i] = shot[i] * 0.7; ao[i] = 1 - (1 - grain[i]) * 0.25;
  }
  return finalize(s, 5);
}
/** pipe lagging: aluminium cladding sheets with overlapping seams and bands, dented, chalky oxide, stained under drips */
function cladding(): FoundryPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(5701);
  const { h, ro, me, ao } = s;
  const low = noise(n, 4, 4, 3, 5702), dent = noise(n, 10, 10, 3, 5703), fine = noise(n, 96, 96, 2, 5704), streak = noise(n, 40, 3, 3, 5705);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    const ly = y % 256, lap = smooth(0, 6, ly) * (1 - smooth(250, 256, ly));
    const band = Math.exp(-(((y % 256) - 128) ** 2) / 30);
    h[i] = 0.5 + (1 - lap) * -0.2 + band * 0.35 + (dent[i] - 0.5) * 0.18 + (fine[i] - 0.5) * 0.02;
    const v = 0.58 + 0.1 * low[i] + 0.05 * fine[i];
    s.r[i] = v; s.g[i] = v * 1.01; s.b[i] = v * 1.02;
    const ch = smooth(0.55, 0.85, low[i] * 0.6 + fine[i] * 0.4); blend(s, i, [0.75, 0.75, 0.72], ch * 0.35); // chalky oxide
    const st = smooth(0.6, 0.85, streak[i]) * smooth(0.3, 0.7, low[i]); blend(s, i, [0.25, 0.2, 0.15], st * 0.5);
    blend(s, i, [0.3, 0.31, 0.33], band * 0.4);
    ro[i] = clamp(0.38 + ch * 0.35 + st * 0.2, 0.15, 1); me[i] = clamp(0.85 - ch * 0.4); ao[i] = 1 - (1 - lap) * 0.4;
  }
  scratchPass(s, rnd, 50, 0.4);
  return finalize(s, 4);
}

export const FOUNDRY_RECIPES: Record<FoundryMat, () => FoundryPixels> = {
  sand, cladding,
  brick: () => brick('glazed'), brick2: () => brick('cracked'), brick3: () => brick('sooty'),
  castIron: () => castIron('plain'), castIron2: () => castIron('rust'), castIron3: () => castIron('machined'),
  heatSteel: () => heatSteel('weld'), heatSteel2: () => heatSteel('bands'), heatSteel3: () => heatSteel('blued'),
  graphite: () => graphite('plain'), graphite2: () => graphite('joint'),
  slag: () => slag('hot'), slag2: () => slag('cold'),
  concreteScorch: () => concreteScorch('scorch'), concreteScorch2: () => concreteScorch('heavy'), concreteLane: () => concreteScorch('lane'),
  checker: () => checker('worn'), checker2: () => checker('oily'),
  copper: () => copper('oxide'), copper2: () => copper('verdigris'),
  belt, chain,
  paintYellow: () => paintYellow('crane'), paintYellow2: () => paintYellow('faded'),
  robotWhite,
};

/** world-space macro variation for the foundry's big surfaces */
export const FOUNDRY_MACRO: Partial<Record<FoundryMat, { tone?: number; grime?: number; wet?: number; wear?: number }>> = {
  brick: { tone: 0.3, grime: 0.45, wet: 0 }, brick2: { tone: 0.35, grime: 0.5, wet: 0 }, brick3: { tone: 0.3, grime: 0.6, wet: 0 },
  castIron: { tone: 0.3, grime: 0.35, wet: 0 }, castIron2: { tone: 0.35, grime: 0.4, wet: 0 },
  concreteScorch: { tone: 0.4, grime: 0.45, wet: 0.5, wear: 0.35 }, concreteScorch2: { tone: 0.45, grime: 0.5, wet: 0.55, wear: 0.3 }, concreteLane: { tone: 0.35, grime: 0.4, wet: 0.45, wear: 0.4 },
  checker: { tone: 0.25, grime: 0.3, wet: 0.4, wear: 0.35 }, checker2: { tone: 0.3, grime: 0.35, wet: 0.6, wear: 0.3 },
  paintYellow: { tone: 0.25, grime: 0.4, wet: 0 }, paintYellow2: { tone: 0.3, grime: 0.45, wet: 0 },
  heatSteel2: { tone: 0.2, grime: 0.3, wet: 0 },
};
