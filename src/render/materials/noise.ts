// Pure (three-free) procedural-texture primitives: seeded RNG, tileable noise,
// blur, drawing helpers and the PBR "surface" scratch buffers.

export type Field = Float32Array;

export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export function smooth(e0: number, e1: number, x: number): number {
  const t = x <= e0 ? 0 : x >= e1 ? 1 : (x - e0) / (e1 - e0);
  return t * t * (3 - 2 * t);
}
/** wrap integer into [0,n) */
export const wrap = (i: number, n: number): number => ((i % n) + n) % n;

/**
 * Tileable fractal value noise in [0,1]. fx/fy are lattice periods of the first
 * octave over the whole texture (integers); they double each octave, so the result
 * tiles seamlessly. Different fx/fy give stretched (streaky/brushed) noise.
 */
export function fbm(
  n: number, fx: number, fy: number, oct: number, seed: number, gain = 0.5, out?: Field,
): Field {
  const res = out ?? new Float32Array(n * n);
  res.fill(0);
  const rnd = makeRng(seed);
  const ix0 = new Int32Array(n), ix1 = new Int32Array(n), sx = new Float32Array(n);
  let amp = 1, total = 0;
  for (let o = 0; o < oct; o++) {
    const px = Math.max(1, Math.round(fx * (1 << o))), py = Math.max(1, Math.round(fy * (1 << o)));
    const lat = new Float32Array(px * py);
    for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    for (let x = 0; x < n; x++) {
      const g = (x * px) / n, i0 = g | 0, t = g - i0;
      ix0[x] = i0 % px; ix1[x] = (i0 + 1) % px; sx[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0; y < n; y++) {
      const g = (y * py) / n, j0 = g | 0, t = g - j0, sy = t * t * (3 - 2 * t);
      const r0 = (j0 % py) * px, r1 = ((j0 + 1) % py) * px, row = y * n;
      for (let x = 0; x < n; x++) {
        const a = lat[r0 + ix0[x]], b = lat[r0 + ix1[x]], c = lat[r1 + ix0[x]], d = lat[r1 + ix1[x]];
        const s = sx[x];
        const top = a + (b - a) * s;
        res[row + x] += amp * (top + (c + (d - c) * s - top) * sy);
      }
    }
    total += amp; amp *= gain;
  }
  const inv = 1 / total;
  for (let i = 0; i < res.length; i++) res[i] *= inv;
  return res;
}

/** Contrast-stretch a field around 0.5 (fbm tends to cluster near the middle). */
export function contrast(f: Field, k: number): Field {
  for (let i = 0; i < f.length; i++) f[i] = clamp(0.5 + (f[i] - 0.5) * k);
  return f;
}

/** Tileable box blur (one pass, radius r). Returns new field. */
export function blur(src: Field, n: number, r: number): Field {
  const a = new Float32Array(n * n), b = new Float32Array(n * n);
  const inv = 1 / (2 * r + 1);
  const pad = new Float32Array(n + 2 * r + 1);
  for (let y = 0; y < n; y++) {
    const row = y * n;
    for (let i = 0; i < pad.length; i++) pad[i] = src[row + ((i - r + n * 2) % n)];
    let sum = 0;
    for (let k = 0; k < 2 * r + 1; k++) sum += pad[k];
    for (let x = 0; x < n; x++) { b[row + x] = sum * inv; sum += pad[x + 2 * r + 1] - pad[x]; }
  }
  // vertical pass, row-wise with per-column running sums (cache friendly)
  const col = new Float32Array(n);
  for (let k = -r; k <= r; k++) { const ro = wrap(k, n) * n; for (let x = 0; x < n; x++) col[x] += b[ro + x]; }
  for (let y = 0; y < n; y++) {
    const o = y * n, add = ((y + r + 1) % n) * n, sub = wrap(y - r, n) * n;
    for (let x = 0; x < n; x++) { a[o + x] = col[x] * inv; col[x] += b[add + x] - b[sub + x]; }
  }
  return a;
}

const noiseCache = new Map<string, Field>();
/**
 * Cached tileable fbm. Fields with identical (n,fx,fy,oct,gain) are generated once and
 * re-used with a variant-dependent flip + wrapped translation (still tileable), which
 * is far cheaper than regenerating them. Call clearNoiseCache() when done.
 */
export function noise(n: number, fx: number, fy: number, oct: number, variant: number, gain = 0.5): Field {
  const key = `${n}:${fx}:${fy}:${oct}:${gain}`;
  let base = noiseCache.get(key);
  if (!base) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    base = fbm(n, fx, fy, oct, h >>> 0, gain);
    noiseCache.set(key, base);
  }
  const r = makeRng(Math.imul(variant + 1, 2654435761));
  const ox = (r() * n) | 0, oy = (r() * n) | 0, flx = r() < 0.5, fly = r() < 0.5;
  const xmap = new Int32Array(n);
  for (let x = 0; x < n; x++) xmap[x] = (((flx ? n - 1 - x : x) + ox) % n);
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const sy = (((fly ? n - 1 - y : y) + oy) % n) * n, o = y * n;
    for (let x = 0; x < n; x++) out[o + x] = base[sy + xmap[x]];
  }
  return out;
}
export function clearNoiseCache(): void { noiseCache.clear(); }

/** Periodic Worley noise. Returns F1 and F2 distances (in cell units). */
export function worley(n: number, cells: number, seed: number, warpX?: Field, warpY?: Field, warpAmt = 0): { f1: Field; f2: Field } {
  const rnd = makeRng(seed);
  const px = new Float32Array(cells * cells), py = new Float32Array(cells * cells);
  for (let i = 0; i < px.length; i++) { px[i] = rnd(); py[i] = rnd(); }
  const f1 = new Float32Array(n * n), f2 = new Float32Array(n * n);
  const cs = n / cells;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      let gx = x / cs, gy = y / cs;
      if (warpX && warpY) { gx += (warpX[i] - 0.5) * warpAmt; gy += (warpY[i] - 0.5) * warpAmt; }
      const cx = Math.floor(gx), cy = Math.floor(gy);
      let d1 = 9, d2 = 9;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const qx = cx + ox, qy = cy + oy;
          const k = wrap(qy, cells) * cells + wrap(qx, cells);
          const dx = qx + px[k] - gx, dy = qy + py[k] - gy;
          const d = dx * dx + dy * dy;
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
      }
      f1[i] = Math.sqrt(d1); f2[i] = Math.sqrt(d2);
    }
  }
  return { f1, f2 };
}

/** Additive wrapped line (scratch). */
export function drawLine(f: Field, n: number, x0: number, y0: number, x1: number, y1: number, val: number, mode: 'max' | 'add' = 'max'): void {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let s = 0; s <= steps; s++) {
    const t = steps ? s / steps : 0;
    const i = wrap(Math.round(lerp(y0, y1, t)), n) * n + wrap(Math.round(lerp(x0, x1, t)), n);
    f[i] = mode === 'max' ? Math.max(f[i], val) : f[i] + val;
  }
}

export function scratches(f: Field, n: number, rnd: () => number, count: number, minLen: number, maxLen: number, angle = -1, angleSpread = Math.PI, val = 1): void {
  for (let i = 0; i < count; i++) {
    const x = rnd() * n, y = rnd() * n, len = lerp(minLen, maxLen, rnd() * rnd());
    const a = angle < 0 ? rnd() * Math.PI : angle + (rnd() - 0.5) * angleSpread;
    drawLine(f, n, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, val * (0.4 + 0.6 * rnd()));
  }
}

/** Wrapped radial stamp: fn(d01) -> value (d01 in [0,1]); combined into f via op. */
export function stamp(f: Field, n: number, cx: number, cy: number, r: number, fn: (d: number) => number, op: 'add' | 'max' | 'set' = 'add'): void {
  const ri = Math.ceil(r);
  for (let dy = -ri; dy <= ri; dy++) {
    for (let dx = -ri; dx <= ri; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d > 1) continue;
      const i = wrap(Math.round(cy) + dy, n) * n + wrap(Math.round(cx) + dx, n);
      const v = fn(d);
      f[i] = op === 'add' ? f[i] + v : op === 'max' ? Math.max(f[i], v) : v;
    }
  }
}

const SEG = [0b1110111, 0b0100100, 0b1011101, 0b1101101, 0b0101110, 0b1101011, 0b1111011, 0b0100101, 0b1111111, 0b1101111];
/** Stencil-style seven segment digits into a mask. */
export function sevenSeg(f: Field, n: number, x: number, y: number, w: number, h: number, t: number, text: string): void {
  let ox = x;
  for (const ch of text) {
    if (ch === '-') {
      for (let j = 0; j < t; j++) for (let i = 0; i < w; i++) f[wrap(y + (h >> 1) + j, n) * n + wrap(ox + i, n)] = 1;
    } else {
      const m = SEG[ch.charCodeAt(0) - 48] ?? 0;
      const rect = (rx: number, ry: number, rw: number, rh: number) => {
        for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) f[wrap(ry + j, n) * n + wrap(rx + i, n)] = 1;
      };
      const hh = (h - t) >> 1;
      if (m & 1) rect(ox, y, w, t); // top
      if (m & 2) rect(ox, y, t, hh + t); // top-left
      if (m & 4) rect(ox + w - t, y, t, hh + t); // top-right
      if (m & 8) rect(ox, y + hh, w, t); // middle
      if (m & 16) rect(ox, y + hh, t, hh + t); // bottom-left
      if (m & 32) rect(ox + w - t, y + hh, t, hh + t); // bottom-right
      if (m & 64) rect(ox, y + h - t, w, t); // bottom
    }
    ox += w + t * 2;
  }
}

/** Per-material scratch surface (sRGB albedo, height, roughness, metalness, AO). */
export interface Surf {
  n: number;
  h: Field; r: Field; g: Field; b: Field; ro: Field; me: Field; ao: Field;
}
const pool = new Map<number, Surf>();
export function getSurf(n: number): Surf {
  let s = pool.get(n);
  if (!s) {
    const m = () => new Float32Array(n * n);
    s = { n, h: m(), r: m(), g: m(), b: m(), ro: m(), me: m(), ao: m() };
    pool.set(n, s);
  }
  s.h.fill(0.5); s.ao.fill(1); s.ro.fill(0.6); s.me.fill(0);
  return s;
}
export function releaseSurfPool(): void { pool.clear(); }

export interface PBRPixels { size: number; albedo: Uint8ClampedArray; normal: Uint8ClampedArray; orm: Uint8ClampedArray }

/** Height -> Sobel tangent-space normal (OpenGL +Y), plus packed albedo and ORM (R=AO,G=rough,B=metal). */
export function finalize(s: Surf, normalStrength: number): PBRPixels {
  const { n, h } = s;
  const albedo = new Uint8ClampedArray(n * n * 4), normal = new Uint8ClampedArray(n * n * 4), orm = new Uint8ClampedArray(n * n * 4);
  const k = normalStrength / 8;
  for (let y = 0; y < n; y++) {
    const ym = (y === 0 ? n - 1 : y - 1) * n, y0 = y * n, yp = (y === n - 1 ? 0 : y + 1) * n;
    for (let x = 0; x < n; x++) {
      const xm = x === 0 ? n - 1 : x - 1, xp = x === n - 1 ? 0 : x + 1;
      const dx = (h[ym + xp] + 2 * h[y0 + xp] + h[yp + xp]) - (h[ym + xm] + 2 * h[y0 + xm] + h[yp + xm]);
      const dy = (h[yp + xm] + 2 * h[yp + x] + h[yp + xp]) - (h[ym + xm] + 2 * h[ym + x] + h[ym + xp]);
      let nx = -dx * k, ny = -dy * k;
      const il = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= il; ny *= il;
      const i = y0 + x, o = i * 4;
      normal[o] = (nx * 0.5 + 0.5) * 255; normal[o + 1] = (ny * 0.5 + 0.5) * 255;
      normal[o + 2] = (il * 0.5 + 0.5) * 255; normal[o + 3] = 255;
      albedo[o] = s.r[i] * 255; albedo[o + 1] = s.g[i] * 255; albedo[o + 2] = s.b[i] * 255; albedo[o + 3] = 255;
      orm[o] = s.ao[i] * 255; orm[o + 1] = s.ro[i] * 255; orm[o + 2] = s.me[i] * 255; orm[o + 3] = 255;
    }
  }
  return { size: n, albedo, normal, orm };
}
