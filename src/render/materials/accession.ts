// The Seed Archive's cards: one drawer label, packet or string tag per instance, each with its own accession number,
// species, handwriting, stains and age. One small atlas holds the words; the shader sets the number from a strip of
// digits, so five thousand cards are all different for one draw and one texture.
import * as THREE from 'three';

/** Crop families, in the order they are shelved. Each has its own colour down the left of the card. */
export const FAMILIES = [
  { name: 'CEREALS', color: 0xb39a5c, species: ['Triticum aestivum', 'Triticum durum', 'Oryza sativa', 'Hordeum vulgare', 'Zea mays', 'Avena sativa', 'Secale cereale', 'Sorghum bicolor', 'Eragrostis tef'] },
  { name: 'LEGUMES', color: 0x6f7f4a, species: ['Phaseolus vulgaris', 'Phaseolus coccineus', 'Pisum sativum', 'Vicia faba', 'Lens culinaris', 'Cicer arietinum', 'Vigna unguiculata'] },
  { name: 'NIGHTSHADES', color: 0x6a5670, species: ['Solanum lycopersicum', 'Solanum tuberosum', 'Solanum melongena', 'Capsicum annuum'] },
  { name: 'CUCURBITS', color: 0x54736f, species: ['Cucumis sativus', 'Cucumis melo', 'Cucurbita pepo', 'Citrullus lanatus'] },
  { name: 'LEAF & BRASSICA', color: 0x4b6b52, species: ['Lactuca sativa', 'Spinacia oleracea', 'Brassica oleracea', 'Brassica rapa', 'Raphanus sativus', 'Beta vulgaris'] },
  { name: 'ROOTS & ALLIUMS', color: 0x86654c, species: ['Daucus carota', 'Allium cepa', 'Allium sativum', 'Ipomoea batatas', 'Manihot esculenta'] },
  { name: 'HERBS & FLOWERS', color: 0x5f6a86, species: ['Ocimum basilicum', 'Mentha spicata', 'Salvia officinalis', 'Thymus vulgaris', 'Helianthus annuus', 'Lavandula angustifolia', 'Papaver rhoeas'] },
  { name: 'FRUIT & TREES', color: 0x77706a, species: ['Malus domestica', 'Citrus sinensis', 'Ficus carica', 'Fragaria vesca', 'Quercus robur', 'Betula pendula'] },
] as const;
const SPECIES = FAMILIES.flatMap((f) => [...f.species]);
/** First species of each family, and one past the last. */
export const FAMILY_START = FAMILIES.map((_, i) => FAMILIES.slice(0, i).reduce((n, f) => n + f.species.length, 0)).concat(SPECIES.length);
export const speciesIndex = (name: string) => SPECIES.indexOf(name as never);

/** What people wrote on them. Every line is by somebody who expected somebody else to read it. */
const NOTES = [
  'dry. 94% viable', 'all four came up', 'from Ama’s garden', 'keep these', 'first harvest, bay 2', 'my grandmother’s', '3 packets left', 'germ. 88%',
  'slow, but worth it', 'do not split', 'smells of home', 'saved from Deck 5', 'sow shallow', 'tall one!', 'needs a cold winter', 'best of the row',
  'swapped with Ines', 'grows in anything', 'retested, still good', 'soak overnight', 'the sweet one', 'for the children', 'ask Tomas', 'last of its line',
  'counted twice', 'early', 'blue flowers', 'handle gently', 'two hands, please', 'not for eating', 'thank you, whoever', 'plant me first',
] as const;

const W = 2048, H = 512, ROW = 44, COLS = 8, CELL = W / COLS, GLYPH = 64, NOTE_ROW = Math.ceil(SPECIES.length / COLS), GLYPH_Y = (NOTE_ROW + 4) * ROW;

let atlas: THREE.DataTexture | null = null;
/** Red: print. Green: ink from a pen. */
function cardAtlas() {
  if (atlas) return atlas;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.textBaseline = 'middle';
  const fit = (text: string, x: number, y: number, font: string, size: number, max: number, color: string, turn = 0) => {
    c.save(); c.font = `${font.replace('SIZE', `${size}px`)}`; c.fillStyle = color; c.translate(x, y); c.rotate(turn);
    c.scale(Math.min(1, max / c.measureText(text).width), 1); c.fillText(text, 0, 0); c.restore();
  };
  SPECIES.forEach((name, i) => fit(name, (i % COLS) * CELL + 5, (Math.floor(i / COLS) + 0.52) * ROW, 'italic 600 SIZE Georgia, "Times New Roman", serif', 30, CELL - 10, '#f00'));
  NOTES.forEach((note, i) => fit(note, (i % COLS) * CELL + 6 + (i * 7) % 12, (NOTE_ROW + Math.floor(i / COLS) + 0.52) * ROW,
    '500 SIZE "Bradley Hand", "Segoe Print", "Noteworthy", "Comic Neue", cursive', 28 + (i * 5) % 5, CELL - 22, '#0f0', ((i * 13) % 7 - 3) * 0.008));
  [...'0123456789HA-'].forEach((ch, i) => { c.textAlign = 'center'; fit(ch, (i + 0.5) * GLYPH, GLYPH_Y + GLYPH * 0.54, '700 SIZE "DIN Condensed", "Arial Narrow", "Roboto Condensed", Arial, sans-serif', 62, GLYPH - 8, '#f00'); });
  const from = c.getImageData(0, 0, W, H).data, data = new Uint8Array(W * H * 2);
  for (let i = 0; i < W * H; i++) { data[i * 2] = from[i * 4]!; data[i * 2 + 1] = from[i * 4 + 1]!; }
  atlas = new THREE.DataTexture(data, W, H, THREE.RGFormat);
  atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.anisotropy = 8;
  atlas.needsUpdate = true;
  return atlas;
}

export interface Card {
  /** Six digits. */
  number: number;
  species: number;
  /** Which handwritten line, or -1 for none. */
  note?: number;
  /** 0 new, 1 eleven years in a cold room and a lot of thumbs before that. */
  age?: number;
}
/** What a card's instance carries: see `cards`. */
export const cardData = ({ number, species, note = -1, age = 0.4 }: Card): [number, number, number, number] => [number, species, note, age];

/** Cards wider than tall read across; taller than wide are string tags. Unit quads: size comes from the instance. */
export function accessionMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.name = 'accession-card';
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCards = { value: cardAtlas() };
    shader.uniforms.uFamily = { value: FAMILIES.map((f) => new THREE.Color(f.color)) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 card;\nflat varying vec4 vCard;\nflat varying float vTall;\nvarying vec2 vAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCard = card; vAt = uv;
        #ifdef USE_INSTANCING
          vTall = step(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        #else
          vTall = 0.0;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uCards; uniform vec3 uFamily[${FAMILIES.length}];
        flat varying vec4 vCard; flat varying float vTall; varying vec2 vAt;
        float cardHash(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float cardNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(cardHash(i), cardHash(i + vec2(1, 0)), f.x), mix(cardHash(i + vec2(0, 1)), cardHash(i + vec2(1, 1)), f.x), f.y); }
        /** One printed cell stretched over a box of the card: 0 outside it. */
        vec2 cardCell(vec2 at, vec4 box, vec2 cell, vec2 size, vec2 dx, vec2 dy) {
          vec2 t = (at - box.xy) / (box.zw - box.xy), k = size / (box.zw - box.xy) / vec2(${W}.0, ${H}.0);
          if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec2(0.0);
          t.y = 1.0 - t.y;
          return textureGrad(uCards, (cell + t * size) / vec2(${W}.0, ${H}.0), dx * k, dy * k).rg;
        }`)
      .replace('#include <map_fragment>', `
        {
          vec2 at = vAt, dx = dFdx(vAt), dy = dFdy(vAt);
          int number = int(vCard.x + 0.5), kind = int(vCard.y + 0.5), note = int(floor(vCard.z + 0.5));
          float seed = fract(vCard.x * 0.61803), age = vCard.w;
          int family = ${FAMILIES.map((_, i) => i < FAMILIES.length - 1 ? `kind < ${FAMILY_START[i + 1]} ? ${i} : ` : `${i}`).join('')};
          bool tall = vTall > 0.5;
          vec4 digits = tall ? vec4(0.1, 0.56, 0.92, 0.7) : vec4(0.075, 0.62, 0.62, 0.96);
          vec4 latin = tall ? vec4(0.1, 0.43, 0.95, 0.53) : vec4(0.075, 0.33, 0.8, 0.63);
          vec4 hand = tall ? vec4(0.08, 0.24, 0.98, 0.36) : vec4(0.1, 0.03, 0.92, 0.33);
          // Typed a little off true, every one by hand.
          vec2 slip = (vec2(cardHash(vec2(vCard.x, 1.0)), cardHash(vec2(vCard.x, 2.0))) - 0.5) * vec2(0.03, 0.04);
          vec2 p = at + slip;
          float print = 0.0, pen = 0.0;
          // HA-000000
          vec2 d = (p - digits.xy) / (digits.zw - digits.xy);
          if (d.x > 0.0 && d.x < 1.0 && d.y > 0.0 && d.y < 1.0) {
            int slot = int(d.x * 9.0), glyph = slot == 0 ? 10 : slot == 1 ? 11 : 12;
            if (slot > 2) { int n = number; for (int i = slot; i < 8; i++) n /= 10; glyph = n % 10; }
            float w = (digits.z - digits.x) / 9.0;
            print += cardCell(p, vec4(digits.x + float(slot) * w, digits.y, digits.x + float(slot + 1) * w, digits.w), vec2(float(glyph) * ${GLYPH}.0 + 12.0, ${GLYPH_Y}.0), vec2(${GLYPH - 24}.0, ${GLYPH}.0), dx, dy).r;
          }
          print += cardCell(p, latin, vec2(float(kind % ${COLS}) * ${CELL}.0, float(kind / ${COLS}) * ${ROW}.0), vec2(${CELL}.0, ${ROW}.0), dx, dy).r;
          if (note >= 0) pen += cardCell(p + slip.yx, hand, vec2(float(note % ${COLS}) * ${CELL}.0, float(${NOTE_ROW} + note / ${COLS}) * ${ROW}.0), vec2(${CELL}.0, ${ROW}.0), dx, dy).g;
          // Bar code, fading to grey where its bars are finer than a pixel.
          vec4 bars = tall ? vec4(0.12, 0.07, 0.88, 0.17) : vec4(0.68, 0.68, 0.95, 0.92);
          vec2 b = (at - bars.xy) / (bars.zw - bars.xy);
          if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) {
            float bar = step(0.48, cardHash(vec2(floor(b.x * 42.0), mod(vCard.x, 4096.0))));
            print += mix(bar * 0.9, 0.47, smoothstep(0.25, 0.8, fwidth(b.x) * 42.0));
          }
          vec3 paper = mix(vec3(0.60, 0.575, 0.49), vec3(0.45, 0.38, 0.265), clamp(age * (0.55 + seed * 0.7), 0.0, 1.0));
          paper *= 0.93 + 0.12 * cardNoise(at * vec2(26.0, 11.0) + vCard.x);
          // Thumbs on the lower edge, and now and then a ring of damp.
          float edge = min(min(at.x, 1.0 - at.x) * 2.4, min(at.y, 1.0 - at.y));
          paper *= 1.0 - (0.34 * age) * (1.0 - smoothstep(0.0, 0.16, edge + (cardNoise(at * 9.0 + seed * 40.0) - 0.5) * 0.12));
          float ring = abs(length((at - vec2(cardHash(vec2(vCard.x, 5.0)), cardHash(vec2(vCard.x, 6.0)))) * vec2(1.0, tall ? 1.9 : 0.4)) - 0.27);
          if (seed > 0.86) paper = mix(paper, paper * vec3(0.72, 0.62, 0.46), (1.0 - smoothstep(0.0, 0.035, ring)) * 0.55);
          vec3 band = uFamily[family] * (0.85 + 0.2 * cardNoise(at * 21.0));
          bool striped = tall ? at.y > 0.72 && at.y < 0.77 : at.x < 0.045;
          if (striped) paper = band;
          paper = mix(paper, vec3(0.028, 0.026, 0.024), clamp(print, 0.0, 1.0) * mix(0.96, 0.72, age * seed));
          paper = mix(paper, seed < 0.4 ? vec3(0.035, 0.05, 0.13) : vec3(0.05, 0.045, 0.04), clamp(pen, 0.0, 1.0) * 0.86);
          // The eyelet a string tag hangs from.
          if (tall) {
            vec2 corner = vec2(0.5 - abs(at.x - 0.5), (1.0 - at.y) * 1.9);
            if (corner.x + corner.y < 0.2) discard;
            float eye = length((at - vec2(0.5, 0.9)) * vec2(1.0, 1.9));
            paper = mix(paper, vec3(0.4, 0.36, 0.28), 1.0 - smoothstep(0.13, 0.15, eye));
            paper = mix(paper, vec3(0.012), 1.0 - smoothstep(0.055, 0.07, eye));
          }
          diffuseColor.rgb = paper;
        }`);
  };
  m.customProgramCacheKey = () => 'accession-card';
  return m;
}

/** A batch of cards. `at` places a unit quad facing +z: its x and y scales are the card's width and height in metres. */
export function cards(list: { at: THREE.Matrix4; card: Card }[], name = 'accession cards') {
  const g = new THREE.PlaneGeometry(1, 1), data = new Float32Array(list.length * 4);
  const mesh = new THREE.InstancedMesh(g, accessionMaterial(), list.length);
  list.forEach(({ at, card }, i) => { mesh.setMatrixAt(i, at); data.set(cardData(card), i * 4); });
  g.setAttribute('card', new THREE.InstancedBufferAttribute(data, 4));
  mesh.computeBoundingSphere();
  mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = false; mesh.userData.shadowSet = true;
  return mesh;
}
