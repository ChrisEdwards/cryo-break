// Cryo-vault surfaces (Level 1's pod bay and the stacks): the pods' off-white ceramic-composite shell in two lots (so
// neighbouring pods never match), the gunmetal of their end caps and fittings, and the braided coolant hose.
// Pure CPU code like recipes.ts. Convention: 1 texture = 2 m x 2 m; rows grow with v (up a wall).
import { type PBRPixels, clamp, finalize, getSurf, makeRng, noise, scratches, smooth, stamp } from './noise';
import { shadePaint, panelGrid, type RGB } from './recipes';

export type VaultMat = 'podWhite' | 'podWhite2' | 'gunmetal' | 'hoseBlue' | 'craneEnamel' | 'dewarOrange' | 'dewarCopper';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The pod shell: a medical off-white composite, not painted steel. Orange-peel in the clear coat, faint moulding seams
 * on a 50 cm grid, a few flush fasteners, wear that goes to grey primer (never bare metal), cold grime settled in the
 * seams, and the yellowed patina of eleven years under the same lights. `lot` 2 is a warmer, dirtier batch.
 */
function podWhite(lot: 1 | 2): PBRPixels {
  const n = 1024, s = getSurf(n), seed = lot === 1 ? 7101 : 7201, rnd = makeRng(seed);
  const { bolts, drip } = panelGrid(s, rnd, { panels: 4, sigma: 1.6, depth: 0.18, lip: 0.02, inset: 0.0, insetW: 30, boltInset: 14, boltsPerSide: 0, boltR: 3.2, boltH: 0.12 });
  const peel = noise(n, 180, 180, 2, seed + 1), patina = noise(n, 3, 5, 3, seed + 2), smear = noise(n, 9, 40, 3, seed + 3);
  const base: RGB = lot === 1 ? [0.80, 0.81, 0.79] : [0.79, 0.77, 0.71];
  for (let i = 0; i < n * n; i++) {
    const y = smooth(0.45, 0.8, patina[i]) * (lot === 1 ? 0.08 : 0.16); // yellowing where the lights fell hardest
    s.r[i] = base[0] - y * 0.2; s.g[i] = base[1] - y * 0.35; s.b[i] = base[2] - y;
    s.h[i] += (peel[i] - 0.5) * 0.018; // orange peel
    const sm = smooth(0.62, 0.85, smear[i]) * 0.12; // glove smears down the shell
    s.r[i] -= sm * 0.3; s.g[i] -= sm * 0.3; s.b[i] -= sm * 0.28;
  }
  shadePaint(s, {
    seed: seed + 5, rough: 0.34, metal: 0.0, wearThr: 0.9, edgeWear: 1.1, bias: -0.02, grime: lot === 1 ? 0.45 : 0.7, rust: 0.0, scratchCount: 140,
    bare: [0.52, 0.54, 0.55], grimeColor: [0.24, 0.25, 0.26], metalMask: bolts, metalColor: [0.5, 0.52, 0.55], drip,
  });
  return finalize(s, 4);
}

/** gunmetal end caps, hinge plates and fittings: dark satin anodised alloy, machining swirl, scuffed bright at the edges */
function gunmetal(): PBRPixels {
  const n = 1024, s = getSurf(n), rnd = makeRng(7301);
  const { bolts, drip } = panelGrid(s, rnd, { panels: 2, sigma: 2.0, depth: 0.3, lip: 0.05, inset: 0.025, insetW: 36, boltInset: 20, boltsPerSide: 2, boltR: 5, boltH: 0.25 });
  const swirl = noise(n, 60, 6, 3, 7302), mott = noise(n, 5, 5, 3, 7303);
  for (let i = 0; i < n * n; i++) {
    const v = 0.16 + 0.03 * mott[i] + 0.02 * swirl[i];
    s.r[i] = v; s.g[i] = v * 1.02; s.b[i] = v * 1.07;
  }
  shadePaint(s, {
    seed: 7304, rough: 0.42, metal: 0.65, wearThr: 0.86, edgeWear: 1.4, grime: 0.5, rust: 0.05, scratchCount: 320,
    bare: [0.62, 0.64, 0.67], grimeColor: [0.05, 0.05, 0.055], metalMask: bolts, metalColor: [0.55, 0.56, 0.58], drip,
  });
  for (let i = 0; i < n * n; i++) s.ro[i] = clamp(s.ro[i] - 0.06 * (swirl[i] - 0.5), 0.2, 1);
  return finalize(s, 5);
}

/** coolant hose: a blue polymer jacket over stainless braid, the braid's diamond weave in the relief, frost-whitened in the weave */
function hoseBlue(): PBRPixels {
  const n = 512, s = getSurf(n), rnd = makeRng(7401);
  const { h, r, g, b, ro, me, ao } = s;
  const dirt = noise(n, 4, 4, 3, 7402), fine = noise(n, 128, 128, 2, 7403);
  const scr = new Float32Array(n * n); scratches(scr, n, rnd, 60, 8, 50);
  const P = 10; // braid pitch in texels (≈4 cm): two helices crossing
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    const a = Math.sin(((x + y) / P) * Math.PI), c = Math.sin(((x - y) / P) * Math.PI);
    const over = ((Math.floor((x + y) / P) + Math.floor((x - y) / P)) & 1) ? a : c; // over-under
    const ridge = Math.abs(over);
    h[i] = 0.4 + 0.35 * ridge + (fine[i] - 0.5) * 0.05 - scr[i] * 0.05;
    const groove = 1 - ridge;
    const frost = smooth(0.55, 0.8, dirt[i]) * groove * 0.55; // rime caught in the weave
    const v = 0.85 + 0.15 * ridge;
    r[i] = mix(0.11 * v, 0.72, frost); g[i] = mix(0.24 * v, 0.8, frost); b[i] = mix(0.46 * v, 0.86, frost);
    ro[i] = clamp(0.42 + groove * 0.3 + frost * 0.2 + scr[i] * 0.1, 0.2, 1); me[i] = 0.05; ao[i] = 1 - groove * 0.45;
  }
  // a few clamp-band scuffs
  for (let k = 0; k < 6; k++) stamp(h, n, rnd() * n, rnd() * n, 14, (d) => -0.05 * (1 - d));
  return finalize(s, 6);
}

/** Baked enamel over a welded jacket. The two dewar lots use different pigments and wear. */
function storageEnamel(seed: number, base: RGB, weld: boolean): PBRPixels {
  const n = 512, s = getSurf(n);
  const peel = noise(n, 126, 126, 2, seed), mottling = noise(n, 5, 6, 3, seed + 1);
  const seam = noise(n, 32, 4, 2, seed + 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    const bead = weld ? Math.exp(-((Math.min(y, n - y) / 3) ** 2)) : 0;
    const pigment = 0.84 + mottling[i] * 0.23;
    s.h[i] = 0.5 + (peel[i] - 0.5) * 0.035 + bead * (0.08 + seam[i] * 0.08);
    s.r[i] = base[0] * pigment; s.g[i] = base[1] * pigment; s.b[i] = base[2] * pigment;
  }
  shadePaint(s, {
    seed, rough: weld ? 0.47 : 0.37, metal: 0.08, wearThr: weld ? 0.80 : 0.86,
    edgeWear: 1.4, grime: 0.68, rust: 0.2, scratchCount: weld ? 190 : 110,
    bare: [0.43, 0.46, 0.46], grimeColor: [0.19, 0.18, 0.16],
  });
  return finalize(s, 5);
}

export const VAULT_RECIPES: Record<VaultMat, () => PBRPixels> = {
  podWhite: () => podWhite(1), podWhite2: () => podWhite(2), gunmetal, hoseBlue,
  craneEnamel: () => storageEnamel(7517, [0.17, 0.45, 0.48], false),
  dewarOrange: () => storageEnamel(7601, [0.94, 0.41, 0.032], true),
  dewarCopper: () => storageEnamel(7703, [0.87, 0.29, 0.025], true),
};

/** world-space macro variation (the shells are small: a light touch) */
export const VAULT_MACRO: Partial<Record<VaultMat, { tone?: number; grime?: number; wet?: number; wear?: number }>> = {
  podWhite: { tone: 0.12, grime: 0.2, wet: 0 }, podWhite2: { tone: 0.15, grime: 0.25, wet: 0 },
};
