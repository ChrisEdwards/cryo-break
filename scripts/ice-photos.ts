// Bake the photographed ice patterns into one tileable image, public/textures/ice/photo.avif, for src/render/materials/ice-detail.ts.
// R: cracks and cloud in lake ice (MT5). G: thick hoarfrost (MT6). B: ice grown on a coil (MT11).
//   node scripts/ice-photos.ts      Needs ImageMagick (`magick`) and `avifenc`. The game only reads the baked file.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), N = 1024, OUT = join(ROOT, 'public/textures/ice');
const run = (cmd: string, args: string[], input?: Buffer) => execFileSync(cmd, args, { input, maxBuffer: 1 << 28 });

/** Brightness, evened out over the frame, stretched to 0..1 and made to meet itself at the edges. */
function layer(code: string, lo: number, hi: number) {
  const file = [ROOT, join(ROOT, '../../cryo-break')].map((d) => join(d, 'reference-images/hydroponics', `${code}.jpeg`)).find(existsSync);
  if (!file) { console.log(`${code}: no picture yet, left grey`); return new Float32Array(N * N).fill(0.5); }
  const read = (...extra: string[]) => Float32Array.from(run('magick', [file, '-resize', `${N}x${N}!`, '-colorspace', 'Gray', ...extra, '-depth', '8', 'gray:-']), (v) => v / 255);
  const sharp = read(), broad = read('-virtual-pixel', 'mirror', '-resize', '6.25%', '-blur', '0x14', '-resize', `${N}x${N}!`);
  const mean = broad.reduce((s, v) => s + v / broad.length, 0), flat = sharp.map((v, i) => v - broad[i] + mean);
  const sorted = flat.slice().sort(), a = sorted[Math.floor(lo * (sorted.length - 1))], b = sorted[Math.floor(hi * (sorted.length - 1))];
  // Near each edge, fade to the same picture shifted half a frame, whose own edge falls in the middle.
  const band = N * 0.09, at = (x: number, y: number) => flat[((y + N) % N) * N + ((x + N) % N)];
  const near = (v: number) => Math.min(1, Math.min(v, N - 1 - v) / band), ease = (t: number) => t * t * (3 - 2 * t);
  return Float32Array.from({ length: N * N }, (_, i) => {
    const x = i % N, y = (i - x) / N, w = ease(near(x)) * ease(near(y));
    const v = w < 1 ? at(x, y) * w + at(x + N / 2 + 7, y + N / 2 - 13) * (1 - w) : flat[i];
    return Math.min(1, Math.max(0, (v - a) / (b - a)));
  });
}

const [r, g, b] = [layer('MT5', 0.04, 0.9985), layer('MT6', 0.002, 0.998), layer('MT11', 0.002, 0.998)];
mkdirSync(OUT, { recursive: true });
const px = Buffer.alloc(N * N * 3);
for (let i = 0; i < N * N; i++) { px[i * 3] = r[i] * 255; px[i * 3 + 1] = g[i] * 255; px[i * 3 + 2] = b[i] * 255; }
const png = join(OUT, 'photo.png'), avif = join(OUT, 'photo.avif');
run('magick', ['-size', `${N}x${N}`, '-depth', '8', 'rgb:-', png], px);
// Three unrelated channels: no colour transform, or one bleeds into the next.
run('avifenc', ['-q', '62', '-y', '444', '--cicp', '1/8/0', '-s', '4', png, avif]);
if (process.argv.includes('--preview')) run('magick', ['montage', png, png, png, png, '-tile', '2x2', '-geometry', '+0+0', join(ROOT, 'playtest-out/photo.png')]);
rmSync(png);
console.log(`${avif} ${(statSync(avif).size / 1024).toFixed(0)} KB`);
