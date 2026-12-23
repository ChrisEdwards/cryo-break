// Grow the frost on a sleep pod's canopy: public/textures/ice/canopy.avif, for src/render/materials/canopy.ts.
// One pane, 1 m by 1.92 m, a millimetre to a pixel. R: how thick the frost is, feathers grown in from the frame. G: loose
// crystals and rime lying between them.
//   node scripts/canopy-frost.ts [--preview]      Needs ImageMagick (`magick`) and `avifenc`. The game only reads the image.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), W = 1024, H = 2048, OUT = join(ROOT, 'public/textures/ice');
/** Pixels to a metre, across and up; the window's rounded corners, in pixels. */
const SX = W, SY = H / 1.92, CORNER = 0.18 * SX;
let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a: number, b: number) => a + (b - a) * rnd();
const clamp = (v: number) => Math.min(1, Math.max(0, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const frost = new Float32Array(W * H), loose = new Float32Array(W * H);
/** Which feather a spot belongs to, in blocks of 3 pixels: feathers grow until they meet, and stop there. */
const BLOCK = 3, GW = Math.ceil(W / BLOCK), claim = new Int32Array(GW * Math.ceil(H / BLOCK));
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
/** Pixels to the window's edge (corners rounded). */
const rim = (x: number, y: number) => { const px = Math.abs(x - W / 2) - (W / 2 - CORNER), py = Math.abs(y - H / 2) - (H / 2 - CORNER); return CORNER - Math.hypot(Math.max(px, 0), Math.max(py, 0)) - Math.min(Math.max(px, py), 0); };

/** Lattice noise, 0..1. */
const lattice = Float32Array.from({ length: 65536 }, rnd);
const noise = (x: number, y: number, k = 0) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), l = (a: number, b: number) => lattice[((a * 73 + b * 1031 + k * 7919) % 65536 + 65536) % 65536];
  return (l(i, j) * (1 - u) + l(i + 1, j) * u) * (1 - v) + (l(i, j + 1) * (1 - u) + l(i + 1, j + 1) * u) * v;
};
const fbm = (x: number, y: number, k = 0) => noise(x, y, k) * 0.5 + noise(x * 2.1, y * 2.1, k + 1) * 0.28 + noise(x * 4.3, y * 4.3, k + 2) * 0.15 + noise(x * 8.7, y * 8.7, k + 3) * 0.07;

/** A needle of ice: a ridge that is highest along its middle. */
function needle(into: Float32Array, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, h: number) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, w = Math.max(w0, w1) + 1;
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - w)); y <= Math.min(H - 1, Math.max(y0, y1) + w); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - w)); x <= Math.min(W - 1, Math.max(x0, x1) + w); x++) {
    const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2), d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t), r = w0 + (w1 - w0) * t, i = y * W + x;
    const v = h * (1 - t * 0.25) * clamp((r + 0.6 - d) / (r * 0.75 + 0.6));
    if (v > 0) into[i] = Math.max(into[i], v) + v * 0.06;
  }
}

interface Shoot { x: number; y: number; a: number; len: number; w: number; h: number; level: number; id: number; curl: number }
/** A breath of rime round a stem, so that a feather has a body between its barbs. */
const web = new Float32Array(W * H);
function breathe(x0: number, y0: number, r: number, h: number) {
  for (let y = Math.max(0, Math.floor(y0 - r)); y <= Math.min(H - 1, y0 + r); y++) for (let x = Math.max(0, Math.floor(x0 - r)); x <= Math.min(W - 1, x0 + r); x++) {
    const d = Math.hypot(x - x0, y - y0) / r; if (d < 1) web[y * W + x] = Math.max(web[y * W + x], h * (1 - d * d));
  }
}
/** One feather: a stem that bends as it goes, and barbs on both sides that lean and curl toward its tip. */
function grow(s: Shoot) {
  const step = s.level === 0 ? 5 : 4, n = Math.floor(s.len / step), bend = s.level ? s.curl * 0.026 : pick(-1, 1) * 0.045, kink = pick(0, 40);
  let { x, y, a } = s, side = rnd() < 0.5 ? 1 : -1, next = 4;
  const after: Shoot[] = [];
  if (s.level) side = s.curl;
  for (let i = 0; i < n; i++) {
    const t = i / n, x1 = x + Math.cos(a) * step, y1 = y + Math.sin(a) * step;
    if (!inside(x1, y1)) break;
    const at = Math.floor(y1 / BLOCK) * GW + Math.floor(x1 / BLOCK), had = claim[at];
    if (had && had !== s.id && i > 1) break;
    claim[at] = s.id;
    needle(frost, x, y, x1, y1, s.w * (1 - t * 0.85) + 0.35, s.w * (1 - (i + 1) / n * 0.85) + 0.35, s.h * (1 - t * 0.35));
    x = x1; y = y1; a += bend + (noise(i * 0.2, kink, 9) - 0.5) * 0.05;
    next -= step;
    if (next <= 0 && s.level < 3 && t > 0.03) {
      // Long barbs a third of the way up, none at the tip.
      const reach = s.len * (s.level === 0 ? 0.42 : 0.36) * Math.min(1, t * 3.4 + 0.3) * (1 - t) ** 0.8;
      for (const f of s.level === 0 ? [1, -1] : [side]) if (reach > 4) after.push({ x, y, a: a + f * pick(0.8, 1), len: reach * (0.85 + 0.3 * rnd()), w: s.w * 0.66, h: s.h * 0.84, level: s.level + 1, id: s.id, curl: -f });
      if (s.level === 0) breathe(x, y, reach * 0.7 + 3, 0.2 * s.h);
      side = -side; next = s.level === 0 ? pick(5.5, 8.5) : pick(4, 6);
    }
  }
  after.forEach(grow);
}

// Feathers stand on the frame. The long ones go first, most of them from the sill, where the cold air lies.
const edge = (u: number): [number, number, number] => { // u round the window: a point on the rim, and the way in
  const p = u * 2 * (W + H);
  const [x, y] = p < W ? [p, H] : p < W + H ? [W, H - (p - W)] : p < 2 * W + H ? [W - (p - W - H), 0] : [0, p - 2 * W - H];
  const cx = Math.min(W - CORNER, Math.max(CORNER, x)), cy = Math.min(H - CORNER, Math.max(CORNER, y)), d = Math.hypot(x - cx, y - cy) || 1, corner = cx !== x && cy !== y;
  const px = corner ? cx + (x - cx) / d * CORNER : x, py = corner ? cy + (y - cy) / d * CORNER : y;
  return [px, py, corner ? Math.atan2(cy - y, cx - x) : p < W ? -Math.PI / 2 : p < W + H ? Math.PI : p < 2 * W + H ? Math.PI / 2 : 0];
};
let id = 1;
const plant = (count: number, lo: number, hi: number, w: number, h: number, lean: number, fan: number) => { for (let i = 0; i < count; i++) {
  const [x, y, a] = edge((i + pick(0, 1)) / count), low = smooth(0.35, 1, y / H);
  // Fans of two to four from one root, the middle one longest.
  const k = 1 + Math.floor(rnd() * fan), size = lo * (hi / lo) ** (rnd() ** 1.25) * (0.95 + 0.25 * low), way = a + pick(-lean, lean);
  for (let j = 0; j < k; j++) { const off = j ? (j % 2 ? 1 : -1) * Math.ceil(j / 2) * pick(0.42, 0.62) : 0; grow({ x, y, a: way + off, len: size * (1 - 0.28 * Math.abs(off)), w: w * pick(0.8, 1.2), h: h * pick(0.8, 1), level: 0, id: id++, curl: 1 }); }
} };
// Behind, fine ferns: what you see with your nose at the glass. From a few metres their barbs run together into one pale shape,
// so they are short and faint, and in front of them stand sprigs of stout needles with dark glass between.
plant(70, 40, 150, 2.0, 0.5, 1.2, 3);
plant(420, 14, 70, 1.5, 0.5, 1.3, 3);

const sprigs = new Float32Array(W * H);
/** One needle, thickest a third of the way along, bright down its spine. */
function spike(x0: number, y0: number, a: number, len: number, w: number, h: number) {
  const c = Math.cos(a), s = Math.sin(a), x1 = x0 + c * len, y1 = y0 + s * len, m = w + 2;
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - m)); y <= Math.min(H - 1, Math.max(y0, y1) + m); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - m)); x <= Math.min(W - 1, Math.max(x0, x1) + m); x++) {
    const t = ((x - x0) * c + (y - y0) * s) / len, d = Math.abs((y - y0) * c - (x - x0) * s); if (t < 0 || t > 1) continue;
    const r = w * (t < 0.3 ? 0.55 + 1.5 * t : (1 - t) / 0.7) ; if (d > r + 0.7) continue;
    const v = h * (0.62 + 0.38 * (1 - d / (r + 0.7))) * clamp((r + 0.7 - d) / 1.2), i = y * W + x;
    if (v > sprigs[i]) sprigs[i] = v;
  }
}
function sprig(x: number, y: number, a: number, len: number, w: number, h: number) {
  const bend = pick(-0.95, 0.95) / len, gap = 15 + w * 1.5; let side = rnd() < 0.5 ? 1 : -1, px = x, py = y, at = a;
  for (let d = 0; d < len; d += gap) {
    const t = d / len, reach = len * 0.46 * (1 - t) ** 0.75 * Math.min(1, 0.55 + t * 2) * pick(0.6, 1.25);
    spike(px, py, at, gap * 1.35, w * (1 - t * 0.6), h);
    for (const f of [side, -side]) {
      const lean = at + f * pick(0.42, 0.95), l = f === side ? reach : reach * pick(0.6, 0.95); if (l < 9) continue;
      spike(px, py, lean, l, w * (0.95 - 0.45 * t), h * pick(0.82, 1));
      if (l > 44) for (const [q, k] of [[0.34, 1], [0.55, -1]] as const) spike(px + Math.cos(lean) * l * q, py + Math.sin(lean) * l * q, lean + k * f * 0.65, l * 0.36, w * 0.6, h * 0.8);
    }
    side = -side; px += Math.cos(at) * gap; py += Math.sin(at) * gap; at += bend * gap;
  }
  spike(px, py, at, gap * 1.6, w * 0.45, h);
}
const N = 128; for (let i = 0; i < N; i++) {
  const [x, y, a] = edge((i + pick(0.1, 0.9)) / N), low = smooth(0.3, 1, y / H), drift = noise(i * 0.33, 3.1, 12);
  // (in drifts: some stretches of the frame long, some short, the sill longest)
  const len = (62 + 150 * drift * drift + 62 * low) * pick(0.75, 1.2), way = a + pick(-1, 1);
  sprig(x, y, way, len, pick(4.2, 6), pick(0.86, 1));
  if (rnd() < 0.55) sprig(x, y, way + pick(0.55, 0.9) * (rnd() < 0.5 ? 1 : -1), len * 0.62, 4, 0.85);
}
// A few that took hold on the open glass, small and starry.
for (let i = 0; i < 26; i++) { const x = pick(0.08, 0.92) * W, y = pick(0.06, 0.95) * H; if (rim(x, y) > 230) continue; const a = pick(0, 6.28), len = pick(10, 34); for (let k = 0; k < 6; k++) grow({ x, y, a: a + k * Math.PI / 3, len: len * pick(0.7, 1), w: 1.3, h: 0.6, level: 1, id, curl: k % 2 ? 1 : -1 }); id++; }

// Loose crystals: chips a few millimetres long, packed at the frame, scattered farther in.
for (let i = 0; i < 200000; i++) {
  const x = rnd() * W, y = rnd() * H, d = rim(x, y); if (d < 0) continue;
  const low = smooth(0.4, 1, y / H), dense = Math.exp(-d / (62 + 60 * low)) * (0.55 + 0.9 * fbm(x / 120, y / 120, 20)) + 0.035;
  if (rnd() > dense) continue;
  const a = rnd() * 6.28, l = pick(1.2, 4.6), w = pick(0.35, 0.95);
  needle(loose, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, w, w * 0.6, pick(0.35, 1));
}
const px = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, d = Math.max(0, rim(x, y)), low = smooth(0.35, 1, y / H);
  // Rime fills in between the feathers and runs out past them in clouds. Without it, feathers standing in a row are teeth.
  const cloud = fbm(x / 170, y / 170, 40), reach = (30 + 60 * low + 330 * Math.max(0, cloud - 0.34)) , veil = smooth(1, 0, d / reach) * (0.55 + 0.75 * fbm(x / 34, y / 34, 50)), grain = 0.8 + 0.4 * noise(x / 1.9, y / 1.9, 60);
  px[i * 3] = clamp(Math.max(sprigs[i], Math.min(1, frost[i]) * 0.5) + web[i] * grain * (0.7 + 0.5 * noise(x / 9, y / 9, 70)) + veil * 0.34 * grain) * 255;
  px[i * 3 + 1] = clamp(Math.min(1, loose[i]) * 0.85 + veil * 0.4 * grain) * 255;
}
mkdirSync(OUT, { recursive: true });
const png = join(OUT, 'canopy.png'), avif = join(OUT, 'canopy.avif'), run = (cmd: string, args: string[], input?: Buffer) => execFileSync(cmd, args, { input, maxBuffer: 1 << 28 });
run('magick', ['-size', `${W}x${H}`, '-depth', '8', 'rgb:-', '-filter', 'Mitchell', '-resize', '75%', png], px); // (grown finer than it is kept: three quarters holds all you can see from a metre)
if (process.argv.includes('--preview')) run('magick', [png, '-separate', '+channel', '-delete', '2', '-resize', '1000x1920!', '+append', '/tmp/canopy.png']);
run('avifenc', ['-q', '58', '-y', '444', '--cicp', '1/8/0', '-s', '4', png, avif]); // no colour transform: the channels are strangers
rmSync(png);
console.log(`${avif} ${(statSync(avif).size / 1024).toFixed(0)} KB`);
