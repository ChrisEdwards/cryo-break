// Painting that needs neither the DOM nor three, so it can run in a worker (painters.ts) or in place. Same job, same
// pixels, whichever does it: every recipe is seeded, and none depends on what was painted before it.
import { RECIPES } from './materials/recipes';
import { FOUNDRY_RECIPES } from './materials/recipes-foundry';
import { FARM_RECIPES } from './materials/recipes-farm';
import { VAULT_RECIPES } from './materials/recipes-vault';
import { clearNoiseCache, releaseSurfPool } from './materials/noise';
import { paintIceDetail, paintRimeDetail, paintRippleDetail } from './materials/ice-patterns';
import { paintBlades } from './foliage-blades';
import { deckFloorLayer, type DeckLayer } from './materials/deck-floor';
import { weather, type SkinLayers, type WeatherFace } from './skin/weather';

const PATTERNS = { ice: paintIceDetail, rime: paintRimeDetail, ripple: paintRippleDetail };
const recipes: Record<string, () => object> = { ...RECIPES, ...VAULT_RECIPES, ...FOUNDRY_RECIPES, ...FARM_RECIPES };

export type PaintJob =
  | { kind: 'recipe'; name: string }
  | { kind: 'pattern'; name: keyof typeof PATTERNS }
  | { kind: 'blades' }
  | { kind: 'deck'; name: DeckLayer; size: number }
  | { kind: 'weather'; args: Parameters<typeof weather> }
  /** `weather`, from the canvases themselves: reading them back costs the page 25 ms a skin */
  | { kind: 'skin'; size: number; layers: Record<keyof SkinLayers, ImageBitmap>; faces: WeatherFace[]; density: number };
/** Named pixel buffers. */
export type Painted = Record<string, Uint8Array | Uint8ClampedArray>;

export function paint(job: PaintJob): Painted {
  if (job.kind === 'pattern') return { px: PATTERNS[job.name]() };
  if (job.kind === 'blades') return paintBlades();
  if (job.kind === 'skin') return paint({ kind: 'weather', args: [job.size, Object.fromEntries(Object.entries(job.layers).map(([k, b]) => [k, pixelsOf(b)])) as unknown as SkinLayers, job.faces, job.density] });
  const made = job.kind === 'recipe' ? recipes[job.name]!() : job.kind === 'deck' ? deckFloorLayer(job.name, job.size) : weather(...job.args);
  return Object.fromEntries(Object.entries(made).filter(([, v]) => ArrayBuffer.isView(v))) as Painted;
}
function pixelsOf(b: ImageBitmap) {
  const c = new OffscreenCanvas(b.width, b.height).getContext('2d', { willReadFrequently: true })!; c.globalCompositeOperation = 'copy'; c.drawImage(b, 0, 0); b.close();
  return c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
}
/** Forget the scratch buffers kept between jobs. */
export function washBrushes() { clearNoiseCache(); releaseSurfPool(); }
