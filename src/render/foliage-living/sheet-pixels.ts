// The leaf sheet's pixels, worked out without the page (sheet.worker.ts) or, failing that, on it.
export const TILE = 384;
const COLUMNS = 8;
/** Texels below this are cut away. */
export const CUT = 0.42;

export interface SheetPixels { color: Level[]; data: Level[] }
export interface Level { data: Uint8Array; width: number; height: number }
/** The two pictures as `n` tiles, with their mipmaps. */
export function unpack(color: ImageData, mask: ImageData, n: number): SheetPixels {
  const size = TILE * TILE * 4;
  const rgba = new Uint8Array(size * n), data = new Uint8Array(size * n), height = new Float32Array(TILE * TILE);
  for (let layer = 0; layer < n; layer++) {
    const x0 = layer % COLUMNS * TILE, y0 = Math.floor(layer / COLUMNS) * TILE;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      // Row 0 of a texture is the bottom: the stalk.
      const from = (y0 + TILE - 1 - y) * color.width + x0 + x, to = layer * size + (y * TILE + x) * 4;
      const cut = (y0 + TILE - 1 - y) * mask.width + x0 + x;
      rgba[to] = color.data[from * 4]!; rgba[to + 1] = color.data[from * 4 + 1]!; rgba[to + 2] = color.data[from * 4 + 2]!;
      rgba[to + 3] = mask.data[cut * 4]!;
      height[y * TILE + x] = mask.data[(cut + color.width) * 4]! / 255;
      data[to + 2] = mask.data[(cut + color.width * 2) * 4]!;
      data[to + 3] = mask.data[(cut + color.width) * 4]!;
    }
    // Slopes, in place of a normal: the shader rebuilds it, and they average down correctly.
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const at = (i: number, j: number) => height[Math.min(TILE - 1, Math.max(0, j)) * TILE + Math.min(TILE - 1, Math.max(0, i))]!;
      const to = layer * size + (y * TILE + x) * 4;
      data[to] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (at(x - 1, y) - at(x + 1, y)) * 2.6));
      data[to + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (at(x, y - 1) - at(x, y + 1)) * 2.6));
    }
  }
  return { color: mipmaps(rgba, n, true), data: mipmaps(data, n, false) };
}

/**
 * Halve the sheet down to one texel. Averaging alpha thins leaves with distance until a tree goes bald, so each level's
 * alpha is scaled until as much of the tile survives the cut as did at full size (Castaño, "Computing Alpha Mipmaps").
 */
export function mipmaps(base: Uint8Array, layers: number, cutout: boolean): Level[] {
  const levels: Level[] = [{ data: base, width: TILE, height: TILE }], kept: number[] = [];
  if (cutout) for (let l = 0; l < layers; l++) kept.push(coverage(base, l, TILE, CUT * 255));
  for (let size = TILE; size > 1;) {
    const from = levels.at(-1)!.data, next = Math.max(1, size >> 1), out = new Uint8Array(next * next * 4 * layers);
    for (let l = 0; l < layers; l++) {
      const a = l * size * size * 4, b = l * next * next * 4;
      for (let y = 0; y < next; y++) for (let x = 0; x < next; x++) {
        const p = a + (y * 2 * size + x * 2) * 4, right = size > 1 ? 4 : 0, up = size > 1 ? size * 4 : 0, q = b + (y * next + x) * 4;
        for (let c = 0; c < 4; c++) out[q + c] = (from[p + c]! + from[p + right + c]! + from[p + up + c]! + from[p + right + up + c]! + 2) >> 2;
      }
      if (!cutout || kept[l]! > 0.99) continue;
      let lo = 1, hi = 255;
      for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (coverage(out, l, next, mid) > kept[l]!) lo = mid; else hi = mid; }
      const scale = Math.min(4, CUT * 255 / ((lo + hi) / 2));
      for (let i = b + 3; i < b + next * next * 4; i += 4) out[i] = Math.min(255, out[i]! * scale);
    }
    levels.push({ data: out, width: next, height: next });
    size = next;
  }
  return levels;
}
function coverage(data: Uint8Array, layer: number, size: number, cut: number) {
  let n = 0;
  const from = layer * size * size * 4, to = from + size * size * 4;
  for (let i = from + 3; i < to; i += 4) if (data[i]! > cut) n++;
  return n / (size * size);
}

/** Fetch both pictures and unpack them. `base`: where the textures are. */
export async function readSheet(base: string, n: number): Promise<SheetPixels> {
  const pixels = async (name: string) => {
    const res = await fetch(`${base}textures/${name}`);
    if (!res.ok) throw new Error(`Leaf sheet: ${name} is missing (${res.status})`);
    const bitmap = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none' });
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0);
    return ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  };
  const [color, mask] = await Promise.all([pixels('leaves-color.webp'), pixels('leaves-mask.webp')]);
  return unpack(color, mask, n);
}
