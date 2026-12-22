// The patterns inside ice, generated once and shared by every ice surface. Each channel is a separate layer, so a shader
// can lay them at different depths and slide them past each other as the eye moves.
import * as THREE from 'three';
import { clamp, fbm, makeRng, smooth, worley, wrap, type Field } from './noise';

const N = 1024;

/** Nearness to a line: 1 on it, 0 at `reach` texels. Kept as a distance, so a shader picks the width and blur it wants. */
function nearLine(f: Field, x0: number, y0: number, x1: number, y1: number, reach: number, level: number) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
  const ax = Math.floor(Math.min(x0, x1) - reach), bx = Math.ceil(Math.max(x0, x1) + reach);
  const ay = Math.floor(Math.min(y0, y1) - reach), by = Math.ceil(Math.max(y0, y1) + reach);
  for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
    const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2);
    const d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
    if (d >= reach) continue;
    const i = wrap(y, N) * N + wrap(x, N), v = (1 - d / reach) * level;
    if (v > f[i]) f[i] = v;
  }
}

/** A crack wanders, kinks, thins out as it runs and throws off branches at shallow angles. */
function crack(f: Field, rnd: () => number, x: number, y: number, heading: number, length: number, reach: number, level: number, depth = 0) {
  let run = 0, bend = (rnd() - 0.5) * 0.03;
  while (run < length) {
    const step = 7 + rnd() * 17;
    if (rnd() < 0.14) heading += (rnd() - 0.5) * 1.1;
    if (rnd() < 0.1) bend = (rnd() - 0.5) * 0.05;
    heading += bend + (rnd() - 0.5) * 0.24;
    const nx = x + Math.cos(heading) * step, ny = y + Math.sin(heading) * step;
    const fade = level * (1 - 0.72 * (run / length) ** 1.6);
    nearLine(f, x, y, nx, ny, reach, fade);
    if (depth < 3 && rnd() < (depth ? 0.1 : 0.17)) {
      crack(f, rnd, nx, ny, heading + (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.75), length * (0.18 + rnd() * 0.34), reach, fade * 0.82, depth + 1);
    }
    [x, y] = [nx, ny];
    run += step;
  }
}

const texture = (px: Uint8Array, n: number, name: string) => {
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.name = name;
  t.needsUpdate = true;
  return t;
};

let detail: THREE.DataTexture | null = null;
/** R: long branching cracks, as a distance. G: a web of hairlines, as a distance. B: milky cloud. A: scuffs and grain on the surface. */
export function iceDetail() {
  if (detail) return detail;
  const rnd = makeRng(41077);
  const long = new Float32Array(N * N), web = new Float32Array(N * N), scuff = new Float32Array(N * N);
  for (let i = 0; i < 9; i++) crack(long, rnd, rnd() * N, rnd() * N, rnd() * 6.28, 520 + rnd() * 760, 26, 0.72 + rnd() * 0.28);
  for (let i = 0; i < 26; i++) crack(web, rnd, rnd() * N, rnd() * N, rnd() * 6.28, 150 + rnd() * 380, 10, 0.4 + rnd() * 0.5, 1);
  // Scuffs: shallow arcs, mostly in a few directions, as if things had been dragged and skidded.
  for (let i = 0; i < 260; i++) {
    let x = rnd() * N, y = rnd() * N, a = (i % 3) * 0.9 + (rnd() - 0.5) * 0.7;
    const turn = (rnd() - 0.5) * 0.05, level = 0.2 + rnd() ** 2 * 0.8, n = 3 + Math.floor(rnd() * 12);
    for (let k = 0; k < n; k++) {
      const nx = x + Math.cos(a) * 14, ny = y + Math.sin(a) * 14;
      nearLine(scuff, x, y, nx, ny, 2.2, level * Math.sin(Math.PI * (k + 0.5) / n));
      [x, y, a] = [nx, ny, a + turn];
    }
  }
  const warp = fbm(N, 5, 5, 4, 511), wide = fbm(N, 3, 3, 6, 512, 0.55), fine = fbm(N, 14, 14, 5, 513, 0.6), grain = fbm(N, 96, 96, 3, 514);
  const { f1 } = worley(N, 11, 515, warp, wide, 1.4);
  // Between the long cracks the ice is crazed: a net of straight-sided cells, broken where the noise says it held.
  const net = worley(N, 9, 516, fine, warp, 0.35), hold = fbm(N, 6, 6, 4, 517);
  const px = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    web[i] = Math.max(web[i], clamp(1 - (net.f2[i] - net.f1[i]) * 9) * smooth(0.46, 0.66, hold[i]));
    // Cloud gathers in soft-bottomed billows with clear lanes between them.
    const cloud = smooth(0.34, 0.78, wide[i] * 0.72 + fine[i] * 0.42 - f1[i] * 0.14);
    px[i * 4] = long[i] * 255;
    px[i * 4 + 1] = web[i] * 255;
    px[i * 4 + 2] = clamp(cloud * (0.72 + 0.56 * fine[i])) * 255;
    px[i * 4 + 3] = clamp(scuff[i] * 0.75 + (grain[i] - 0.5) * 0.9 * (0.4 + wide[i]) + 0.18) * 255;
  }
  return (detail = texture(px, N, 'Ice detail'));
}

let rime: THREE.DataTexture | null = null;
/** Hoarfrost. RG: its slope. B: its height, with rounded clumps and deep hollows. A: feather crystals lying over it. */
export function rimeDetail() {
  if (rime) return rime;
  const rnd = makeRng(90311);
  const warpX = fbm(N, 7, 7, 4, 611), warpY = fbm(N, 7, 7, 4, 612), body = fbm(N, 6, 6, 6, 613, 0.56), dust = fbm(N, 128, 128, 2, 614);
  const clump = worley(N, 13, 615, warpX, warpY, 1.1).f1, crumb = worley(N, 47, 616, warpY, warpX, 1.6).f1, grit = worley(N, 128, 617).f1;
  const h = new Float32Array(N * N), feather = new Float32Array(N * N);
  // Feathers: a spine with barbs, sprouting in tufts.
  for (let t = 0; t < 150; t++) {
    const cx = rnd() * N, cy = rnd() * N, fan = rnd() * 6.28, blades = 3 + Math.floor(rnd() * 5);
    for (let k = 0; k < blades; k++) {
      const a = fan + (k / (blades - 1 || 1) - 0.5) * 1.9 + (rnd() - 0.5) * 0.3, len = 22 + rnd() * 46;
      const tx = cx + Math.cos(a) * len, ty = cy + Math.sin(a) * len;
      nearLine(feather, cx, cy, tx, ty, 2.6, 0.95);
      for (let s = 0.2; s < 0.96; s += 0.085) {
        const bx = cx + (tx - cx) * s, by = cy + (ty - cy) * s, l = len * 0.26 * (1 - s) + 2;
        for (const side of [-1, 1]) nearLine(feather, bx, by, bx + Math.cos(a + side * 0.95) * l, by + Math.sin(a + side * 0.95) * l, 1.9, 0.75);
      }
    }
  }
  for (let i = 0; i < N * N; i++) {
    const round = 1 - clamp(clump[i] * 1.15) ** 1.7, small = 1 - clamp(crumb[i] * 1.2) ** 1.5;
    h[i] = clamp(0.44 * round * (0.45 + body[i]) + 0.24 * small + 0.12 * (1 - clamp(grit[i])) + 0.28 * body[i] + feather[i] * 0.13 - 0.12);
  }
  const px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const sx = h[y * N + wrap(x + 1, N)] - h[y * N + wrap(x - 1, N)], sy = h[wrap(y + 1, N) * N + x] - h[wrap(y - 1, N) * N + x];
    px[i * 4] = clamp(0.5 - sx * 3.2) * 255;
    px[i * 4 + 1] = clamp(0.5 - sy * 3.2) * 255;
    px[i * 4 + 2] = clamp(h[i] * 0.94 + dust[i] * 0.06) * 255;
    px[i * 4 + 3] = feather[i] * 255;
  }
  return (rime = texture(px, N, 'Rime detail'));
}

let ripple: THREE.DataTexture | null = null;
/** Still-water wavelets. RG: slope. B: caustic web, sharp where light gathers. A: soft noise. */
export function rippleDetail() {
  if (ripple) return ripple;
  const n = 512, px = new Uint8Array(n * n * 4), h = new Float32Array(n * n), light = new Float32Array(n * n);
  const rnd = makeRng(7719), TAU = Math.PI * 2;
  // Whole numbers of waves across the tile, crossing at every angle, so it repeats without a seam.
  const waves = Array.from({ length: 34 }, () => {
    const a = rnd() * TAU, k = 3 + rnd() ** 1.5 * 22, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k);
    return { kx, ky, phase: rnd() * TAU, amp: 1 / Math.max(3, Math.hypot(kx, ky)) ** 1.15 };
  });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0;
    for (const w of waves) v += w.amp * Math.sin((w.kx * x + w.ky * y) / n * TAU + w.phase);
    h[y * n + x] = v;
  }
  const warpX = fbm(n, 6, 6, 3, 711), warpY = fbm(n, 6, 6, 3, 712), soft = fbm(n, 5, 5, 5, 713);
  const a = worley(n, 7, 714, warpX, warpY, 1.15), b = worley(n, 13, 715, warpY, warpX, 1.3);
  for (let i = 0; i < n * n; i++) {
    const web = Math.exp(-(a.f2[i] - a.f1[i]) * 13) + 0.55 * Math.exp(-(b.f2[i] - b.f1[i]) * 11);
    light[i] = clamp(web * 0.72 * (0.45 + warpX[i] * 1.1));
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    px[i * 4] = clamp(0.5 - (h[y * n + wrap(x + 1, n)] - h[y * n + wrap(x - 1, n)]) * 3.4) * 255;
    px[i * 4 + 1] = clamp(0.5 - (h[wrap(y + 1, n) * n + x] - h[wrap(y - 1, n) * n + x]) * 3.4) * 255;
    px[i * 4 + 2] = light[i] * 255;
    px[i * 4 + 3] = soft[i] * 255;
  }
  return (ripple = texture(px, n, 'Ripple detail'));
}

let photo: THREE.Texture | null = null;
/** Photographed patterns, baked by scripts/ice-photos.ts. R: cracks and cloud in lake ice (about 4 m a repeat). G: thick
 *  hoarfrost (1.5 m). B: ice on a cooling coil (2 m). Black until it has loaded: everything still works without it. */
export function icePhoto() {
  if (photo) return photo;
  photo = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/ice/photo.avif`);
  photo.wrapS = photo.wrapT = THREE.RepeatWrapping;
  photo.anisotropy = 8;
  photo.name = 'Ice photographs';
  return photo;
}
