// The leaf sheet: photographed leaves, sprigs, bark and moss, cut out by scripts/leaf-sheet.py. One array texture holds
// every tile, so the whole garden shares a material and a draw call, and no tile's mipmaps bleed into its neighbour.
import * as THREE from 'three';
import layers from './layers.json';
import profiles from './profiles.json';
import { TILE, readSheet, type SheetPixels } from './sheet-pixels';

export const LAYERS = layers;
export type Layer = keyof typeof profiles;
export interface Profile {
  /** Width over length. */
  aspect: number;
  /** Where the stalk joins, as a share of the length: lobes can reach back past it. */
  attach: number;
  /** Left and right extent (-1..1) at even steps from the base to the tip. */
  outline: number[][];
}
export const PROFILES = profiles as Record<Layer, Profile>;
export const layerIndex = (layer: Layer) => LAYERS.indexOf(layer);

export { CUT, mipmaps } from './sheet-pixels';

export interface LeafSheet { color: THREE.Texture; data: THREE.Texture }
let sheet: LeafSheet | null = null, loading: Promise<void> | null = null;

/** Flat grey-green stand-ins: tests and tools that never draw. */
function blank(): LeafSheet {
  const make = (rgba: number[]) => { const t = new THREE.DataArrayTexture(new Uint8Array(rgba), 1, 1, 1); t.needsUpdate = true; return t; };
  return { color: make([90, 140, 50, 255]), data: make([128, 128, 200, 128]) };
}
export const leafSheet = () => sheet ?? blank();

/** Fetch and unpack the sheet. Its textures exist at once, so a level can plant with them; their pixels are owed before the first frame. */
export function loadLeafSheet() {
  return loading ??= (async () => {
    const texture = (colors: boolean) => {
      const t = new THREE.CompressedArrayTexture([], TILE, TILE, LAYERS.length, THREE.RGBAFormat as unknown as THREE.CompressedPixelFormat, THREE.UnsignedByteType);
      t.colorSpace = colors ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.anisotropy = 4; t.generateMipmaps = false;
      return t;
    };
    const { color, data } = sheet = { color: texture(true), data: texture(false) }, base = new URL(import.meta.env?.BASE_URL ?? './', location.href).href;
    const made = await elsewhere(base).catch(() => readSheet(base, LAYERS.length));
    for (const [t, levels] of [[color, made.color], [data, made.data]] as const) { t.mipmaps = levels as unknown as ImageData[]; t.needsUpdate = true; }
  })().catch((e) => { loading = sheet = null; throw e; });
}
/** In a worker: half a second the page has better uses for. */
const elsewhere = (base: string) => new Promise<SheetPixels>((done, fail) => {
  const w = new Worker(new URL('./sheet.worker.ts', import.meta.url), { type: 'module', name: JSON.stringify({ base, n: LAYERS.length }) });
  w.onmessage = ({ data }: MessageEvent<SheetPixels | null>) => { w.terminate(); if (data) done(data); else fail(new Error('no sheet')); };
  w.onerror = (e) => { e.preventDefault(); w.terminate(); fail(new Error(e.message)); };
});
