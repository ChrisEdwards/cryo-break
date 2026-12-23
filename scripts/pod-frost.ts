// Grow the hoar on the inside of your own pod's canopy, and on the rim of your visor:
//   public/textures/ice/pod.avif, for src/render/podwindow.ts, and visor.avif, for the HUD (index.html #frost)
// Seen from half a metre, so unlike scripts/canopy-frost.ts (a sleeper's pane, seen from 5 m) these are plumes: a stem that wanders,
// boughs off it, twigs off those. They stand in four layers, each softer and dimmer than the one in front.
//   node scripts/pod-frost.ts [--preview]      Needs ImageMagick (`magick`) and `avifenc`. The game only reads the images.
import { execFileSync } from 'node:child_process';
import { rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../public/textures/ice');
let seed = 20707; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a: number, b: number) => a + (b - a) * rnd();
const clamp = (v: number) => Math.min(1, Math.max(0, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lattice = Float32Array.from({ length: 65536 }, rnd);
const noise = (x: number, y: number, k = 0) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), l = (a: number, b: number) => lattice[((a * 73 + b * 1031 + k * 7919) % 65536 + 65536) % 65536]!;
  return (l(i, j) * (1 - u) + l(i + 1, j) * u) * (1 - v) + (l(i, j + 1) * (1 - u) + l(i + 1, j + 1) * u) * v;
};
const fbm = (x: number, y: number, k = 0) => noise(x, y, k) * 0.5 + noise(x * 2.1, y * 2.1, k + 1) * 0.28 + noise(x * 4.3, y * 4.3, k + 2) * 0.15 + noise(x * 8.7, y * 8.7, k + 3) * 0.07;

/** `reach`: how far in a plume may grow from a spot on the rim (pixels), given the way round (0..1) and how low it is. */
interface Sheet { /** percent of the size it is grown at */ keep?: number; W: number; H: number; /** Rounded corners, pixels. */ corner: number; /** Pixels to a metre at the eye. */ scale: number; name: string; q: number; roots: number; reach: (round: number, low: number) => number; veil: number }

function sheet({ keep, W, H, corner, scale, name, q, roots, reach, veil }: Sheet) {
  let ice: Float32Array = new Float32Array(W * H);
  const s = scale / 1536;
  /** A hair of ice from a to b, `r0` to `r1` pixels thick. */
  const hair = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, h: number) => {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, w = Math.max(r0, r1) + 1;
    for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - w)); y <= Math.min(H - 1, Math.max(y0, y1) + w); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - w)); x <= Math.min(W - 1, Math.max(x0, x1) + w); x++) {
      const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2), d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t), r = r0 + (r1 - r0) * t, v = h * clamp(r + 0.5 - d) * (0.8 + 0.2 * (1 - d / (r + 0.5))), i = y * W + x;
      if (v > ice[i]!) ice[i] = v;
    }
  };
  const grow = (x: number, y: number, a: number, len: number, r: number, h: number, level: number) => {
    const step = level === 3 ? 4 * s : 6 * s, n = Math.max(2, Math.round(len / step)), wander = [0.07, 0.11, 0.17, 0.25][level]!, bend = pick(-0.5, 0.5) / n;
    let side = rnd() < 0.5 ? 1 : -1, next = pick(0.5, 1) * [20, 15, 9, 99][level]! * s;
    for (let i = 0; i < n; i++) {
      const t = i / n, x1 = x + Math.cos(a) * step, y1 = y + Math.sin(a) * step, thick = (u: number) => Math.max(0.42, r * (1 - 0.7 * u));
      hair(x, y, x1, y1, thick(t), thick((i + 1) / n), h * (1 - 0.15 * t));
      x = x1; y = y1; a += bend + (rnd() - 0.5) * 2 * wander; next -= step;
      if (next > 0 || level === 3) continue;
      // Boughs: longest a third of the way out, gone at the tip. One in three has a partner across the stem.
      const share = Math.min(1, 0.45 + t * 1.7) * (1 - t) ** 0.7, long = level === 0 ? len * 0.44 : level === 1 ? len * 0.4 : pick(7, 14) * s;
      for (const f of rnd() < 0.34 ? [side, -side] : [side]) { const l = long * share * pick(0.55, 1.25); if (l > 5 * s) grow(x, y, a + f * pick(0.55, 1.05), l, r * 0.72, h * pick(0.8, 1), level + 1); }
      side = -side; next = pick(0.6, 1.3) * [12, 9, 6.5, 99][level]! * s;
    }
  };
  const blur = (r: number) => { for (const d of [1, W]) { const out = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { let v = 0, n = 0; for (let k = -r; k <= r; k++) { const j = i + k * d; if (j < 0 || j >= W * H) continue; v += ice[j]!; n++; } out[i] = v / n; } ice = out; } };
  const rim = (x: number, y: number) => { const px = Math.abs(x - W / 2) - (W / 2 - corner), py = Math.abs(y - H / 2) - (H / 2 - corner); return corner - Math.hypot(Math.max(px, 0), Math.max(py, 0)) - Math.min(Math.max(px, py), 0); };
  const root = (u: number): [number, number, number] => {
    const p = (u % 1) * 2 * (W + H), [x, y] = p < W ? [p, H] : p < W + H ? [W, H - (p - W)] : p < 2 * W + H ? [W - (p - W - H), 0] : [0, p - 2 * W - H];
    const cx = Math.min(W - corner, Math.max(corner, x)), cy = Math.min(H - corner, Math.max(corner, y)), d = Math.hypot(x - cx, y - cy) || 1;
    return cx !== x && cy !== y ? [cx + (x - cx) / d * corner, cy + (y - cy) / d * corner, Math.atan2(cy - y, cx - x)] : [x, y, p < W ? -Math.PI / 2 : p < W + H ? Math.PI : p < 2 * W + H ? Math.PI / 2 : 0];
  };
  // Back to front. Two sizes stand at every stretch of the frame: tall plumes, and a scrub of short ones round their feet.
  for (const [layer, soft] of [[0, 3], [1, 2], [2, 1], [3, 0]] as const) {
    const h = [0.5, 0.6, 0.78, 1][layer]!, count = Math.round(roots * [1.2, 1, 0.8, 0.62][layer]!);
    for (const tall of [false, true]) for (let i = 0; i < count * (tall ? 1 : 2.6); i++) {
      const u = (i + rnd()) / (count * (tall ? 1 : 2.6)), [x, y, a] = root(u), far = reach(u, y / H) * [1.12, 1, 0.9, 0.85][layer]! * (0.45 + 1.1 * noise(u * 34 + layer * 9, layer * 3.3, 7));
      grow(x, y, a + pick(-0.95, 0.95), tall ? far * pick(0.75, 1.1) : far * pick(0.18, 0.42), (tall ? 2.1 : 1.5) * s, h * pick(0.82, 1), tall ? 0 : 1);
    }
    if (soft) { blur(Math.max(1, Math.round(soft * s))); for (let i = 0; i < W * H; i++) ice[i]! *= 0.7; }
  }
  const px = Buffer.alloc(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = Math.max(0, rim(x, y)) / s, cloud = fbm(x / s / 150, y / s / 150, 40), grain = 0.75 + 0.5 * noise(x / s / 2.3, y / s / 2.3, 60);
    // Rime lies between the plumes, thick at the frame and running out in clouds.
    const lies = (Math.exp(-d / (70 + 170 * cloud)) * 0.34 + Math.exp(-d / 14) * 0.3) * grain * (0.7 + 0.6 * fbm(x / s / 26, y / s / 26, 50)) * veil;
    px[i] = clamp(ice[i]! + lies * (1 - 0.45 * ice[i]!)) * 255;
  }
  // The visor lies over the whole game: nothing at all in the middle, and thick at the rim, since it says you are slowed.
  if (name === 'visor') for (let i = 0; i < px.length; i++) px[i] = Math.min(255, Math.max(0, px[i]! - 9) * 1.5);
  const small = keep ? ['-filter', 'Mitchell', '-resize', `${keep}%`] : [], png = join(OUT, `${name}.png`), avif = join(OUT, `${name}.avif`), run = (cmd: string, args: string[], input?: Buffer) => execFileSync(cmd, args, { input, maxBuffer: 1 << 28 });
  if (name === 'visor') run('magick', ['-size', `${W}x${H}`, 'xc:rgb(214,228,250)', '(', '-size', `${W}x${H}`, '-depth', '8', 'gray:-', ')', '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', png], px);
  else run('magick', ['-size', `${W}x${H}`, '-depth', '8', 'gray:-', ...small, png], px);
  if (process.argv.includes('--preview')) run('magick', ['-size', `${W}x${H}`, '-depth', '8', 'gray:-', `/tmp/${name}.png`], px);
  run('avifenc', ['-q', `${q}`, '-s', '4', ...(name === 'visor' ? ['--qalpha', `${q}`] : ['-y', '400']), png, avif]); rmSync(png);
  console.log(`${avif} ${(statSync(avif).size / 1024).toFixed(0)} KB`);
}

// The pane: 1 m by 1.92 m with 18 cm corners. Longest from the sill, where the cold air lies, and in drifts along the sides.
sheet({ name: 'pod', keep: 75, W: 1536, H: 2944, corner: 276, scale: 1536, q: 52, roots: 74, veil: 1, reach: (_, low) => 430 + 170 * smooth(0.6, 1, low) });
sheet({ name: 'visor', W: 1280, H: 720, corner: 70, scale: 900, q: 46, roots: 60, veil: 0.8, reach: () => 120 });
