// Bake the ring's surfaces (src/render/materials/ring-layers.ts) from reference photographs and painted recipes into
// public/textures/ring/<layer>.color.avif and <layer>.data.avif (normal x, normal y, roughness), plus the
// mean colours the material tints against (src/render/materials/ring-means.ts).
//
//   node scripts/textures.ts [layer ...] [--preview]
//
// Photographs come from reference-images/hydroponics/ and reference-images/foundry-refit/. --preview writes a 2×2 tiled sheet to playtest-out/textures/, to
// check for seams and repeats. Needs ImageMagick (`magick`) and `avifenc`. The game only reads the baked files.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RING_LAYERS, RING_LAYER_SIZE as N } from '../src/render/materials/ring-layers.ts';
import { RECIPES } from './textures/recipes.ts';
import { toBytes, type Surface } from './textures/surface.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public/textures/ring'), MEANS = join(ROOT, 'src/render/materials/ring-means.ts');
const PREVIEW = join(ROOT, 'playtest-out/textures');
const args = process.argv.slice(2), preview = args.includes('--preview'), only = args.filter((a) => !a.startsWith('--'));
const run = (cmd: string, a: string[], input?: Buffer) => execFileSync(cmd, a, { input, maxBuffer: 1 << 28 });

/** A photograph as [0..1] sRGB floats, resized to n × n. The pictures sit in the main checkout, or here once committed. */
export function photo(code: string, n: number) {
  const dirs = [ROOT, process.env.CRYO_REFS ?? '', join(ROOT, '../../cryo-break')].filter(Boolean);
  const file = dirs.map((d) => join(d, 'reference-images', code.startsWith('FS') ? 'foundry-refit' : 'hydroponics', `${code}.jpeg`)).find(existsSync);
  if (!file) return null;
  const raw = run('magick', [file, '-resize', `${n}x${n}!`, '-colorspace', 'sRGB', '-depth', '8', 'rgb:-']);
  return Float32Array.from(raw, (v) => v / 255);
}

function encode(name: string, kind: 'color' | 'data', bytes: Uint8Array) {
  const png = join(OUT, `${name}.${kind}.png`), avif = join(OUT, `${name}.${kind}.avif`);
  run('magick', ['-size', `${N}x${N}`, '-depth', '8', 'rgb:-', png], Buffer.from(bytes));
  // Data is three unrelated channels: full chroma and no colour transform, or the normals smear into the roughness.
  run('avifenc', kind === 'data' ? ['-q', '72', '-y', '444', '--cicp', '1/8/0', '-s', '4', png, avif] : ['-q', '68', '-y', '444', '-s', '4', png, avif]);
  rmSync(png);
  return statSync(avif).size;
}

const means: Record<string, number[]> = existsSync(MEANS) ? JSON.parse(readFileSync(MEANS, 'utf8').match(/\{[\s\S]*\}/)![0].replace(/(\w+):/g, '"$1":').replace(/,\s*\}/, '}')) : {};
mkdirSync(OUT, { recursive: true });
let total = 0;
for (const { name } of RING_LAYERS) {
  if (only.length && !only.includes(name)) continue;
  const t = Date.now(), s: Surface = RECIPES[name](photo);
  const { color, data, mean } = toBytes(s);
  means[name] = mean.map((v) => Math.round(v * 1000) / 1000);
  const size = encode(name, 'color', color) + encode(name, 'data', data);
  total += size;
  console.log(`${name.padEnd(9)} ${(size / 1024).toFixed(0).padStart(5)} KB  mean ${means[name]!.join(' ')}  seam ${s.seam?.toFixed(3) ?? '-'}  ${((Date.now() - t) / 1000).toFixed(1)}s`);
  if (preview) {
    mkdirSync(PREVIEW, { recursive: true });
    const raw = (b: Uint8Array, out: string) => run('magick', ['-size', `${N}x${N}`, '-depth', '8', 'rgb:-', out], Buffer.from(b));
    raw(color, join(PREVIEW, `${name}-c.png`)); raw(data, join(PREVIEW, `${name}-d.png`));
    run('magick', ['montage', join(PREVIEW, `${name}-c.png`), join(PREVIEW, `${name}-c.png`), join(PREVIEW, `${name}-d.png`),
      join(PREVIEW, `${name}-c.png`), join(PREVIEW, `${name}-c.png`), join(PREVIEW, `${name}-d.png`), '-tile', '3x2', '-geometry', '512x512+0+0', join(PREVIEW, `${name}.jpg`)]);
    rmSync(join(PREVIEW, `${name}-c.png`)); rmSync(join(PREVIEW, `${name}-d.png`));
  }
}
writeFileSync(MEANS, `// Written by scripts/textures.ts: each baked layer's mean colour, linear.\nexport const RING_MEANS: Record<string, number[]> = {\n${
  RING_LAYERS.filter(({ name }) => means[name]).map(({ name }) => `  ${name}: [${means[name]!.join(', ')}],`).join('\n')}\n};\n`);
console.log(`${(total / 1024 / 1024).toFixed(1)} MB`);
