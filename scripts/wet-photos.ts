// Bake the photographed wet surfaces into tileable images for src/render/materials/wet-steel.ts.
// public/textures/wet/lining.avif (MT7, the coated bore of a water main) and steel.avif (MT10, stainless that held water).
//   node scripts/wet-photos.ts      Needs ImageMagick (`magick`) and `avifenc`. The game only reads the baked files.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), N = 1024, OUT = join(ROOT, 'public/textures/wet');
const run = (cmd: string, args: string[], input?: Buffer) => execFileSync(cmd, args, { input, maxBuffer: 1 << 28 });
mkdirSync(OUT, { recursive: true });
for (const [name, code] of [['lining', 'MT7'], ['steel', 'MT10']]) {
  const file = [ROOT, join(ROOT, '../../cryo-break')].map((d) => join(d, 'reference-images/hydroponics', `${code}.jpeg`)).find(existsSync);
  if (!file) throw new Error(`${code} is missing`);
  const px = run('magick', [file, '-resize', `${N}x${N}!`, '-depth', '8', 'rgb:-']), out = Buffer.alloc(px.length);
  // Near each edge, fade to the same picture shifted sideways by half a frame (tide lines run across, so they must not move
  // up or down), and at top and bottom to one shifted by a whole number of tide lines.
  const band = N * 0.08, near = (v: number) => { const t = Math.min(1, Math.min(v, N - 1 - v) / band); return t * t * (3 - 2 * t); };
  const at = (x: number, y: number, c: number) => px[(((y % N) + N) % N * N + ((x % N) + N) % N) * 3 + c];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 3; c++) {
    const across = (yy: number) => at(x, yy, c) * near(x) + at(x + N / 2, yy, c) * (1 - near(x));
    out[(y * N + x) * 3 + c] = across(y) * near(y) + across(y + N / 2) * (1 - near(y));
  }
  const png = join(OUT, `${name}.png`), avif = join(OUT, `${name}.avif`);
  run('magick', ['-size', `${N}x${N}`, '-depth', '8', 'rgb:-', png], out);
  run('avifenc', ['-q', '62', '-y', '444', '-s', '4', png, avif]);
  rmSync(png);
  console.log(`${avif} ${(statSync(avif).size / 1024).toFixed(0)} KB`);
}
