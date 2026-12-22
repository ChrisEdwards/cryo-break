// The blade atlas's pixels: no DOM, no three, so that a painter can do it (paint-jobs.ts).
export const BLADES = [
  'lettuce', 'tomato', 'bean', 'citrus', 'fig', 'grain', 'herb', 'fern', 'moss', 'seed', 'rime', 'heart', 'cucumber', 'blossom',
] as const;
export type Blade = typeof BLADES[number];
const WIDTH = 128, HEIGHT = 256;
export const ATLAS_WIDTH = WIDTH * 4, ATLAS_HEIGHT = HEIGHT * 8;
const lerp = (x: number, y: number, t: number) => (1 - t) * x + t * y;
const saturate = (x: number) => Math.min(1, Math.max(0, x));
const hash = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453123;
  return v - Math.floor(v);
};
function noise(x: number, y: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(y);
  const a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return lerp(
    lerp(hash(i, j, seed), hash(i + 1, j, seed), u),
    lerp(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u), v);
}

const COLORS: Record<Blade, [number, number, number]> = {
  lettuce: [88, 142, 46], tomato: [43, 92, 36], bean: [67, 115, 45], citrus: [42, 93, 35],
  fig: [58, 108, 48], grain: [90, 128, 47], herb: [73, 133, 55], fern: [47, 123, 53],
  moss: [84, 111, 37], seed: [109, 153, 55], rime: [203, 225, 229],
  heart: [59, 104, 49], cucumber: [72, 106, 47], blossom: [226, 232, 219],
};

function outline(kind: Blade, y: number, x: number, side: number) {
  const arch = Math.sin(y * Math.PI);
  switch (kind) {
    case 'lettuce': return arch ** 0.58 * (0.69 + y * 0.33) * (0.84 + 0.085 * Math.sin(y * 57 + side) + 0.046 * Math.sin(y * 125 + side));
    case 'tomato': return arch ** 0.83 * (0.82 + 0.1 * Math.sin(y * 65 - side) + 0.05 * Math.cos(y * 133));
    case 'bean': return arch ** 0.75 * (1.25 - y * 0.73) * (0.98 + 0.024 * Math.sin(y * 42));
    case 'heart': return Math.min(1, y * (4 + x * 14)) * (1 - y) ** 0.94 * (1.14 + 0.33 * Math.sin(y * 7));
    case 'cucumber': return arch ** 0.57 * (1.09 - y * 0.34) * (0.84 + 0.1 * Math.cos(y * 24) + 0.04 * Math.sin(y * 92));
    case 'fig': {
      // The sides of the palmate blade fan out from the petiole. Three pairs of lobes cut in toward the midrib.
      const radial = Math.atan2(x * 0.72, Math.max(0.03, y - 0.05));
      return arch ** 0.55 * (0.71 + 0.27 * Math.cos(radial * 15 - y * 1.7 + side * 0.087));
    }
    case 'grain': return Math.min(1, y * 12) * (1 - y) ** 0.72;
    case 'fern': return arch ** 0.68 * (1.05 - y * 0.4) * (0.89 + 0.093 * Math.sin(y * 51));
    case 'moss': return arch ** 0.5 * (0.96 - y * 0.3);
    case 'herb': return arch ** 0.86 * (0.96 + 0.03 * Math.sin(y * 53 + side));
    case 'seed': return arch ** 0.6 * (0.52 + y * 0.47);
    // A rounded petal, broadest near its tip, with a shallow notch.
    case 'blossom': return Math.sin(Math.min(1, y * 1.12) * Math.PI * 0.94) ** 0.42 * (0.38 + y * 0.72) * (1 - 0.22 * Math.exp(-(((x / 0.12) ** 2)) * 40 * Math.max(0, y - 0.9)));
    case 'rime': return Math.max(0.08, 1 - y) * (0.39 + 0.25 * Math.cos(y * 53));
    default: return arch ** 0.84 * (0.9 + 0.028 * Math.sin(y * 83));
  }
}

/** Each tile carries an organic silhouette, first/second-order veins, cuticle relief and pigmentation.
 * Frost is baked into the same atlas so live and frozen plants can share GPU programs and batches. */
export function paintBlades() {
  const rgba = new Uint8Array(ATLAS_WIDTH * ATLAS_HEIGHT * 4);
  const relief = new Uint8Array(rgba.length);
  const heights = new Float32Array(WIDTH * HEIGHT);
  for (let k = 0; k < BLADES.length; k++) for (let climate = 0; climate < 2; climate++) {
    const kind = BLADES[k], tile = k * 2 + climate, ox = tile % 4 * WIDTH, oy = Math.floor(tile / 4) * HEIGHT;
    const frost = climate === 1 || kind === 'rime';
    const [red, green, blue] = COLORS[kind];
    for (let j = 0; j < HEIGHT; j++) for (let i = 0; i < WIDTH; i++) {
      const y = saturate((j - 5) / (HEIGHT - 11)), u = (i / (WIDTH - 1) - 0.5) * 2.25;
      const fine = noise(u * 29, y * 39, k + 4);
      const mid = Math.sin(y * 9 - 0.3) * 0.028 * Math.sin(y * Math.PI);
      const x = Math.abs(u - mid);
      const edge = outline(kind, y, x, Math.sign(u)) + (fine - 0.5) * 0.032;
      const contour = edge - x;
      const cells = noise(u * 65, y * 91, 48);
      const patches = noise(u * 6.5, y * 10, 18);
      const alpha = saturate(contour * 60) * saturate((j - 3) / 2) * saturate((HEIGHT - 4 - j) / 2);
      const narrow = kind === 'grain' || kind === 'rime';
      const veinY = y - x * (0.25 + y * 0.11) + x * x * 0.12;
      const rib = Math.exp(-((x * (26 + y * 30)) ** 2));
      const veinPhase = veinY * (kind === 'lettuce' ? 10 : 7) + (u < 0 ? 0.19 : 0);
      const lateral = Math.exp(-((Math.sin(veinPhase * Math.PI) * 9) ** 2)) * (1 - x * 0.64);
      const tertiary = Math.exp(-((Math.sin((y + x * 0.27 + fine * 0.025) * 88) * 6) ** 2)) * 0.11;
      const veins = rib * (0.76 - y * 0.36) + (narrow ? 0 : lateral * 0.26 + tertiary);
      const rim = saturate(1 - contour / 0.15);
      const crystals = frost ? saturate((fine * 0.45 + cells * 0.29 + patches * 0.48
        + rim * (0.14 + patches * 0.12) + veins * 0.13 - 0.76) * 5.8) : 0;
      const aging = saturate((patches - 0.63) * 1.85 + Math.max(0, 0.067 - contour) * 2.3) * (0.36 + y * 0.64);
      const brightness = 0.72 + 0.33 * patches + 0.16 * fine + 0.13 * veins + 0.12 * y;
      const p = ((oy + j) * ATLAS_WIDTH + ox + i) * 4;
      if (frost) {
        const scale = kind === 'rime' ? Math.max(0.64, crystals) : Math.max(rim * 0.1, crystals);
        // Pigment is preserved beneath the glaze; frost builds up unevenly on veins and exposed margins.
        rgba[p] = lerp(red * brightness * 0.61 + veins * 13, 197, scale);
        rgba[p + 1] = lerp(green * brightness * 0.86 + veins * 12, 220, scale);
        rgba[p + 2] = lerp((green * 0.31 + blue * 0.71) * brightness + veins * 14, 218, scale);
      } else {
        rgba[p] = red * brightness + veins * 39 + aging * 40;
        rgba[p + 1] = green * brightness + veins * 30 - aging * 14;
        rgba[p + 2] = blue * brightness + veins * 18 - aging * 10;
      }
      rgba[p + 3] = 255 * alpha;
      heights[j * WIDTH + i] = veins * 0.027 + fine * 0.011 + cells * 0.003 + crystals * 0.015
        + (kind === 'lettuce' ? Math.sin(veinPhase * 6.283) * 0.014 * x : 0);
    }
    const h = (x: number, y: number) => heights[Math.max(0, Math.min(y, HEIGHT - 1)) * WIDTH + Math.max(0, Math.min(x, WIDTH - 1))];
    for (let j = 0; j < HEIGHT; j++) for (let i = 0; i < WIDTH; i++) {
      const nx = (h(i - 1, j) - h(i + 1, j)) * 32, ny = (h(i, j - 1) - h(i, j + 1)) * 50, l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const p = ((oy + j) * ATLAS_WIDTH + ox + i) * 4;
      relief[p] = 127.5 * (1 + nx * l); relief[p + 1] = 127.5 * (1 + ny * l); relief[p + 2] = 127.5 * (1 + l); relief[p + 3] = 255;
    }
  }
  return { rgba, relief };
}
