// node scripts/inspection-film.ts from the project root. The two-metre
// polyimide scan gives the local slopes (RG) and a relative height (B).
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { unlinkSync } from 'node:fs';
const n = 1024,
  png = join(tmpdir(), `inspection-film-${process.pid}.png`);
const raw = execFileSync(
  'magick',
  ['reference-images/foundry-refit/FS11-film.jpeg', '-resize', n + 'x' + n + '!', '-colorspace', 'Gray', '-depth', '8', 'gray:-'],
  { maxBuffer: 1 << 24 },
);
const at = (x: number, y: number) => raw[((y + n) % n) * n + ((x + n) % n)]!;
const bytes = Buffer.alloc(n * n * 3);
for (let y = 0; y < n; y++)
  for (let x = 0; x < n; x++) {
    const i = 3 * (y * n + x);
    const dx = (at(x - 1, y) - at(x + 1, y)) / 165,
      dy = (at(x, y + 1) - at(x, y - 1)) / 165;
    const scale = 127 / Math.hypot(1, dx, dy);
    bytes[i] = Math.round(127.5 + dx * scale);
    bytes[i + 1] = Math.round(127.5 + dy * scale);
    bytes[i + 2] = at(x, y);
  }
execFileSync('magick', ['-size', n + 'x' + n, '-depth', '8', 'rgb:-', png], { input: bytes });
execFileSync('avifenc', ['-q', '84', '-y', '444', '--cicp', '1/8/0', '-s', '5', png, 'public/textures/inspection-film.avif']);
unlinkSync(png);
