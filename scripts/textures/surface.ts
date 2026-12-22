// Image tools for the texture bake: everything works on square toroidal fields.
import { blur, clamp, fbm, smooth, wrap, type Field } from '../../src/render/materials/noise.ts';

export interface Surface {
  n: number;
  /** sRGB, 0..1 */
  r: Field; g: Field; b: Field;
  /** 0..1, higher is nearer you */
  h: Field;
  rough: Field;
  /** Slope strength: normal = height gradient × relief. */
  relief: number;
  seam?: number;
}
export const field = (n: number, v = 0) => new Float32Array(n * n).fill(v);
export const map = (f: Field, fn: (v: number, i: number) => number) => { const o = new Float32Array(f.length); for (let i = 0; i < o.length; i++) o[i] = fn(f[i]!, i); return o; };
const linear = (c: number) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

/** Three smooth box passes: close enough to a Gaussian. */
export const soft = (f: Field, n: number, r: number) => { const k = Math.max(1, Math.round(r / 1.7)); return blur(blur(blur(f, n, k), n, k), n, k); };

export function split(rgb: Float32Array, n: number): [Field, Field, Field] {
  const r = field(n), g = field(n), b = field(n);
  for (let i = 0; i < n * n; i++) { r[i] = rgb[i * 3]!; g[i] = rgb[i * 3 + 1]!; b[i] = rgb[i * 3 + 2]!; }
  return [r, g, b];
}
export const luma = (r: Field, g: Field, b: Field) => map(r, (v, i) => v * 0.3 + g[i]! * 0.59 + b[i]! * 0.11);

/** How badly the borders miss: mean step across them over the mean step inside. 1 is seamless. */
export function seam(f: Field, n: number) {
  let edge = 0, inner = 0;
  for (let i = 0; i < n; i++) {
    edge += Math.abs(f[i * n]! - f[i * n + n - 1]!) + Math.abs(f[i]! - f[(n - 1) * n + i]!);
    inner += Math.abs(f[i * n + (n >> 1)]! - f[i * n + (n >> 1) - 1]!) + Math.abs(f[(n >> 1) * n + i]! - f[((n >> 1) - 1) * n + i]!);
  }
  return edge / Math.max(inner, 1e-6);
}

const roll = (f: Field, n: number, dx: number, dy: number) => { const o = field(n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o[y * n + x] = f[wrap(y + dy, n) * n + wrap(x + dx, n)]!; return o; };

/** Make a picture tile, one axis at a time: near a border, cross over to the picture rolled by half, whose own seam
 * is then far away. Broad tone crosses slowly and detail along a ragged line, so neither ghosts nor shows a join. */
export function tileable(channels: Field[], n: number, seed = 7): Field[] {
  const rag = fbm(n, 9, 9, 4, seed);
  for (const axis of [0, 1]) {
    const wide = field(n), sharp = field(n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const p = axis ? y : x, d = Math.min(p, n - 1 - p) / n, i = y * n + x;
      wide[i] = 1 - smooth(0.02, 0.3, d);
      sharp[i] = 1 - smooth(-0.02, 0.02, d - 0.13 + (rag[i]! - 0.5) * 0.22);
    }
    channels = channels.map((f) => {
      const other = roll(f, n, axis ? 0 : n >> 1, axis ? n >> 1 : 0);
      const lowA = soft(f, n, 22), lowB = soft(other, n, 22);
      return map(f, (v, i) => lowA[i]! + (lowB[i]! - lowA[i]!) * wide[i]! + (v - lowA[i]!) * (1 - sharp[i]!) + (other[i]! - lowB[i]!) * sharp[i]!);
    });
  }
  return channels;
}

/** Take out lighting baked into a photograph: divide by its own broad brightness. `keep` leaves some of it. */
export function flatten(channels: Field[], n: number, radius: number, keep = 0.2): Field[] {
  const broad = soft(luma(channels[0]!, channels[1]!, channels[2]!), n, radius);
  let mean = 0; for (const v of broad) mean += v / broad.length;
  return channels.map((f) => map(f, (v, i) => v * (mean / Math.max(0.02, broad[i]!)) ** (1 - keep)));
}

/** Relief from brightness: each scale adds the picture's own detail at that size, brighter being higher. */
export function reliefFrom(l: Field, n: number, scales: [radius: number, weight: number][]): Field {
  const out = field(n, 0.5);
  for (const [r, w] of scales) { const low = soft(l, n, r); for (let i = 0; i < out.length; i++) out[i]! += (l[i]! - low[i]!) * w; }
  return out;
}

export function toBytes(s: Surface) {
  const { n } = s, color = new Uint8Array(n * n * 3), data = new Uint8Array(n * n * 3), mean = [0, 0, 0];
  const k = s.relief, at = (x: number, y: number) => s.h[wrap(y, n) * n + wrap(x, n)]!;
  const byte = (v: number) => Math.round(clamp(v) * 255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    // Rows are written bottom first, so v grows upward and water runs down the picture as it runs down a wall.
    const i = y * n + x, o = ((n - 1 - y) * n + x) * 3;
    const dx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
    const dy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
    const nx = -dx * k, ny = dy * k, l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    [s.r, s.g, s.b].forEach((f, c) => { color[o + c] = byte(f[i]!); mean[c]! += linear(clamp(f[i]!)) / (n * n); });
    data[o] = byte(nx * l * 0.5 + 0.5); data[o + 1] = byte(ny * l * 0.5 + 0.5); data[o + 2] = byte(s.rough[i]!);
  }
  return { color, data, mean };
}
