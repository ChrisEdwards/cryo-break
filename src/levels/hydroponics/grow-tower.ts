// The farm's growing towers: a lit drum up the middle, a tray every 2.2 m with a ring of light under it, crops frozen
// where they stood and vines hanging from tray to tray outside the cage.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { kindOf, type LivingKind } from '../../render/foliage-living/species';
import { Tiered, eachTier, tiered } from '../../render/tiers';
import { cook, later, whenMade } from '../../render/later';
import { buildBeamBatch } from '../../render/lighting';
import { T } from '../../tuning';
import type { GardenPlanter } from '../shared/garden-planter';
import { HALL_FROST, toRing } from './hall-ring';
import { JADE, ROSE } from '../kit/fixtures';
import { fringe } from '../kit/ice';
import { Part, hash, pick, putLens } from '../kit/paint';
import { box, rod, turn, type G, type V2 } from '../kit/shape';
import { BASIN_FLOOR, BASIN_ICE, HALL_FLOOR, TENDING_DECK, TOWERS, towerFoot } from './tower-layout';

const TAU = Math.PI * 2;
export const TRAY_PITCH = 2.2, FIRST_TRAY = 1.29;
const CAGE_R = 1.83, CORE_R = 1, POTS = 14;
const CORE = 'grow-diffuser';

/** What each tower was growing when the power went, how bright it still is, and how rimed. */
const STOCK: { crops: LivingKind[]; vines: LivingKind[]; light: number; rose: number; frost: number }[] = [
  { crops: ['lettuce', 'basil'], vines: ['bean-vine', 'heart-vine'], light: 0.8, rose: 0.5, frost: 1.2 },
  { crops: ['lettuce', 'romaine'], vines: ['heart-vine', 'bean-vine'], light: 0.88, rose: 0.9, frost: 0.9 },
  { crops: ['lettuce', 'lettuce', 'mint'], vines: ['bean-vine', 'pea-vine'], light: 1.04, rose: 1, frost: 0.8 },
  { crops: ['basil', 'lettuce'], vines: ['bean-vine', 'heart-vine'], light: 0.84, rose: 0.75, frost: 1.05 },
  { crops: ['romaine', 'lettuce'], vines: ['heart-vine', 'bean-vine'], light: 0.97, rose: 1.1, frost: 0.9 },
  { crops: ['parsley', 'lettuce'], vines: ['pea-vine', 'bean-vine'], light: 0.68, rose: 0.4, frost: 1.25 },
  { crops: ['lettuce', 'lettuce', 'romaine'], vines: ['bean-vine', 'heart-vine'], light: 0.92, rose: 0.7, frost: 0.95 },
  { crops: ['lettuce', 'mint'], vines: ['bean-vine', 'heart-vine'], light: 1.04, rose: 1, frost: 1.05 },
  { crops: ['lettuce', 'basil', 'romaine'], vines: ['bean-vine', 'pea-vine'], light: 0.98, rose: 1.1, frost: 0.95 },
  { crops: ['basil', 'lettuce'], vines: ['heart-vine', 'bean-vine'], light: 0.84, rose: 0.65, frost: 1.15 },
  { crops: ['lettuce', 'romaine'], vines: ['bean-vine', 'heart-vine'], light: 1.08, rose: 0.95, frost: 1.2 },
  { crops: ['lettuce', 'parsley'], vines: ['heart-vine', 'pea-vine'], light: 0.9, rose: 0.6, frost: 0.85 },
];

/** The drum's frosted panels: brightest under the ring of light above them, seamed eight times round, streaked where
 * condensation ran and froze. uv is metres round and metres up; colour is height of the panel (r) and its light (g). */
export function growTowerMaterials(b: LevelBuilder) {
  b.derive(CORE, 'steel', () => {
    const m = new THREE.MeshStandardMaterial({ color: 0x6d9a80, roughness: 0.42, metalness: 0, vertexColors: true, envMapIntensity: 0.6 });
    m.name = CORE;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPanel; varying vec3 vPanelAt;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPanel = uv; vPanelAt = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
          varying vec2 vPanel; varying vec3 vPanelAt; float panelLight = 0.0;
          float panelHash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
          float panelNoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(panelHash(i), panelHash(i + 1.0), f); }`)
        .replace('#include <color_fragment>', `
          float tall = vColor.r * 4.0, up = clamp(vPanel.y / tall, 0.0, 1.0), lap = vPanel.x / ${(TAU * CORE_R / 8).toFixed(4)};
          float seat = floor(vPanelAt.y) + floor(lap) * 7.0 + floor(vPanelAt.x * 0.2) * 31.0;
          float wide = fwidth(lap), seam = smoothstep(0.012 + wide, 0.022 + wide * 2.0, min(fract(lap), 1.0 - fract(lap)));
          float fine = 1.0 - smoothstep(0.004, 0.02, fwidth(vPanel.x));
          float runs = panelNoise(vPanel.x * 17.0 + 3.0 * panelNoise(vPanel.y * 1.7 + seat)) * 0.6 + panelNoise(vPanel.x * 61.0 + vPanel.y * 0.9) * 0.4;
          float clouds = panelNoise(vPanel.x * 2.3 + seat) * panelNoise(vPanel.y * 2.9 + vPanel.x);
          float body = (0.84 + 0.2 * panelHash(seat)) * mix(1.0, 0.78 + 0.44 * runs, fine * 0.8) * (0.86 + 0.3 * clouds);
          diffuseColor.rgb *= body * mix(0.22, 1.0, seam);
          // The ring of light is just above: it falls off down the panel, and the crop shades the foot of it.
          panelLight = vColor.g * 2.0 * body * mix(0.12, 1.0, seam) * (0.2 + 0.36 * up + 0.62 * pow(up, 7.0)) * smoothstep(-0.04, 0.2, up);`)
        .replace('#include <emissivemap_fragment>', `
          totalEmissiveRadiance = mix(vec3(0.12, 0.46, 0.25), vec3(0.42, 0.88, 0.60), panelLight * panelLight) * panelLight * 1.4;`);
    };
    m.customProgramCacheKey = () => CORE;
    return m;
  });
}

/** A hoop round the tower: 40 sides close to, 16 and only the corners that make its outline from about 15 m. The kit's
 * own coarse circles keep 35 sides at this size, and there are a hundred trays in view. */
function hoop(profile: V2[], outline: V2[], seg: number): G {
  if (seg < 40) return turn(outline, seg);
  return later(() => tiered(cook(turn(profile, seg)), 0.0105, () => cook(turn(outline, 16))), () => [1, 10]);
}

/** Drawn only within `reach` metres: what the crops hide from any farther off. */
const upClose = (g: G, reach: number) => whenMade(g, (t) => { if (t instanceof Tiered) { t.coarse = null; t.pieces = [{ n: t.getAttribute('position').count, m: 0, until: reach }]; } });

/** A strip of the towers' own light, let into any other fixture. */
export function hallGrowStrip(b: LevelBuilder, geometry: THREE.BufferGeometry, _x: number, intensity: number) {
  putLens(b, toRing(geometry), JADE, intensity * 1.5);
}

/** Frozen runoff at a drip edge. Callers keep it outside the swept routes and grips. */
export function hallIceCluster(b: LevelBuilder, a: V3, end: V3, seed: number, depth: number) {
  const p = new Part(), L = Math.hypot(end[0] - a[0], end[1] - a[1], end[2] - a[2]);
  fringe(p, a, end, { max: depth * 0.8, seed, cover: 0.72, density: Math.min(9, 9 / Math.max(L, 0.6)) });
  p.place(b, [0, 0, 0]);
}

export interface GrowTower { at: V3; height: number; seed: number; stock: typeof STOCK[number]; far?: boolean }
export const hallTower = (i: number): GrowTower => ({ at: [TOWERS[i]![0], towerFoot(i), TOWERS[i]![1]], height: TOWERS[i]![2], seed: 40 + i, stock: STOCK[i]! });
export const trays = (height: number) => Math.floor((height - 2.65) / TRAY_PITCH) + 1;

/** Render-only: the hall still owns its hull collider, climb points and rails. Crops go into `garden`. */
export function growTower(b: LevelBuilder, garden: GardenPlanter, t: GrowTower) {
  const { at: [x, foot, z], height, seed, stock, far } = t, p = new Part(), crown = height - 0.83, count = trays(height);
  const frost = 0.22 * stock.frost, seg = far ? 14 : 40, legs = far ? 4 : 8;
  /** A shape that faces +z, stood at an angle round the tower, facing out. */
  const out = (g: G, r: number, a: number, y: number): G => g.rotateY(Math.PI / 2 - a).translate(r * Math.cos(a), y, r * Math.sin(a));
  const legAt = (j: number) => (j + 0.5) / legs * TAU;

  // Foot: a floor ring, a cast plinth and its drain skirt.
  p.add('steelDark', turn([[2.06, 0], [2.06, 0.012], [2.02, 0.018], [1.86, 0.018]], seg), { frost: 0.35 });
  p.add('castDark', hoop([[1.84, 0], [1.84, 0.1], [1.76, 0.14], [1.66, 0.16]], [[1.84, 0], [1.84, 0.12], [1.66, 0.16]], seg), { frost });
  // The drain ring stands clear of the core on cast ribs, over a dark well: the tower floats a little.
  // The drain ring stands clear of the core on cast ribs, over a dark well: the tower floats a little.
  p.add('steelDark', hoop([[1.62, 0.14], [1.7, 0.16], [1.7, 0.32]], [[1.62, 0.14], [1.7, 0.16], [1.7, 0.32]], seg), { frost: frost * 0.3 });
  p.add('castPale', hoop([[1.56, 0.3], [1.72, 0.31], [1.78, 0.36], [1.78, 0.48], [1.72, 0.54], [1.58, 0.55], [1.52, 0.5], [1.52, 0.4]], [[1.56, 0.3], [1.78, 0.36], [1.78, 0.48], [1.52, 0.54]], seg), { frost: frost * 1.2 });
  p.add('black', turn([[1.7, 0.2], [1.708, 0.2], [1.708, 0.26]], seg), {});
  p.add('charcoal', turn([[1.6, 0.28], [1.18, 0.3], [1.1, 0.4], [1.08, 0.86], [CORE_R - 0.06, 0.88]], far ? 12 : 28), {});
  if (!far) for (let j = 0; j < 24; j++) p.add('steelDark', out(box(0.06, 0.66, 0.1, 0.012).rotateX(-0.52), 1.36, (j + 0.25) / 24 * TAU, 0.72), { frost: frost * 0.25, slide: true });
  p.add('charcoal', turn([[CORE_R - 0.06, 0.8], [CORE_R - 0.06, FIRST_TRAY - 0.14], [CORE_R + 0.2, FIRST_TRAY - 0.14]], far ? 8 : 16), {});

  for (let tier = 0; tier < count; tier++) {
    const y = FIRST_TRAY + tier * TRAY_PITCH, light = stock.light * pick(0.88, 1.08, seed, tier), shade = pick(0.98, 1.1, seed, tier, 1);
    const top = tier === count - 1 ? crown - 0.12 : y + TRAY_PITCH - 0.2;
    // The tray: a dished white casting in two halves, with a black seal pinched between them.
    p.add('white', hoop([[CORE_R, -0.2], [1.36, -0.2], [1.55, -0.17], [1.66, -0.1], [1.7, -0.02], [1.7, 0.03]], [[CORE_R, -0.2], [1.55, -0.17], [1.7, -0.02], [1.7, 0.03]], seg).translate(0, y, 0), { shade, frost });
    p.add('black', hoop([[1.715, 0.01], [1.715, 0.085]], [[1.715, 0.01], [1.715, 0.085]], seg).translate(0, y, 0), {});
    p.add('white', hoop([[1.7, 0.075], [1.75, 0.085], [1.76, 0.1], [1.76, 0.19], [1.74, 0.215], [1.66, 0.225], [1.62, 0.2], [CORE_R, 0.185]], [[1.7, 0.075], [1.76, 0.09], [1.76, 0.21], [CORE_R, 0.19]], seg).translate(0, y, 0), { shade: shade * 1.04, frost: frost * 1.3 });
    // The ring of light under it, proud enough to be seen from below and from the side.
    const ring = turn([[1.05, -0.2], [1.056, -0.226], [1.092, -0.232], [1.1, -0.2]], far ? 14 : 28).translate(0, y, 0);
    p.lens(ring, JADE, (tier ? 1.5 : 0.9) * light);
    const panel = whenMade(turn([[CORE_R, 0], [CORE_R, top - y - 0.18]], far ? 10 : 24).translate(0, y + 0.18, 0), (g) => eachTier(g, (part) => {
      const c = part.getAttribute('color').array as Uint8Array;
      for (let i = 0; i < c.length; i += 4) c.set([(top - y - 0.18) / 4 * 255, light / 2 * 255, 0, 255], i);
    }));
    p.then((into, m) => into.geo(CORE, panel.applyMatrix4(m), { nativeUV: true, castShadow: false, batch: 'grow-core' }));

    if (!far) for (let j = 0; j < POTS; j++) {
      const a = (j + tier % 2 / 2) / POTS * TAU, cup = turn([[0.185, 0], [0.18, 0.018], [0.155, 0.02], [0.14, 0.006]], 12);
      p.add('pvcGrey', upClose(cup, 13).translate(1.35 * Math.cos(a), y + 0.19, 1.35 * Math.sin(a)), { shade: 0.7, shadow: false });
      p.add('black', upClose(turn([[0.15, 0.011], [0, 0.011]], 10), 15).translate(1.35 * Math.cos(a), y + 0.19, 1.35 * Math.sin(a)), { shadow: false });
    }
    // Its underside is plant: ribs out to the rim, the feed ring, and a drain from each pair of cups. Jade off the ring of light washes over it.
    if (!far && tier) {
      p.add('steelDark', turn([[1.12, -0.203], [1.5, -0.203], [1.5, -0.18]], 28).translate(0, y, 0), { frost: frost * 0.5 });
      for (let j = 0; j < 12; j++) { const a = (j + 0.5) / 12 * TAU; p.add('whiteCool', out(box(0.035, 0.06, 0.5, 0.006), 1.36, a, y - 0.215), { frost: frost * 1.4, slide: true }); }
      p.add('teal', turn([[1.3, -0.25], [1.325, -0.225], [1.35, -0.25], [1.325, -0.275], [1.3, -0.25]], 24).translate(0, y, 0), { frost });
      for (let j = 0; j < 4; j++) { const a = (j + 0.2) / 4 * TAU; fringe(p, [1.32 * Math.cos(a), y - 0.27, 1.32 * Math.sin(a)], [1.32 * Math.cos(a + 0.5), y - 0.27, 1.32 * Math.sin(a + 0.5)], { max: 0.26 * stock.frost, seed: seed * 9 + tier * 4 + j, density: 6, cover: 0.7, far: true }); }
    }
    // Uprights in lengths of one tray, so each is culled with its own tier, clamped to the rim.
    for (let j = 0; j < legs; j++) {
      const a = legAt(j), low = tier ? y - 0.2 : 0.14, high = tier === count - 1 ? crown : y + TRAY_PITCH - 0.2;
      p.add('steelDark', out(box(0.08, high - low, 0.08, 0.01, { open: ['+y', '-y'] }), CAGE_R, a, (high + low) / 2), { frost: frost * 0.1, slide: true }); // bare: the frost is on the collars
      if (far) continue;
      p.add('castPale', out(box(0.21, 0.1, 0.15, 0.014), CAGE_R + 0.005, a, y + 0.13), { shade: 0.92, frost });
      for (const s of [-1, 1]) p.add('stainless', out(turn([[0.014, 0], [0.012, 0.01], [0, 0.012]], 6).rotateX(Math.PI / 2), CAGE_R + 0.09, a + s * 0.04, y + 0.13), {});
    }

    // Runoff froze where each tray overflowed: one side of the tower took most of it.
    const wet = seed * 2.4;
    // Nobody gets near the trays high over the decks: less of it there, and plainer.
    const high = foot + y > TENDING_DECK + 4.4;
    if (!far) for (let k = 0; k < (high ? 3 : 6); k++) {
      const a = wet + k * TAU / (high ? 3 : 6) + pick(-0.4, 0.4, seed, tier, k), arc = pick(0.16, 0.42, seed, tier, k, 1) * stock.frost;
      const at = (q: number): V3 => [1.765 * Math.cos(q), y + 0.09, 1.765 * Math.sin(q)];
      const max = (k % 3 ? 0.36 : k ? 0.6 : 0.95) * stock.frost * pick(0.6, 1.1, seed, tier, k, 2), look = { density: high ? 7 : 10, far: high };
      fringe(p, at(a - arc), at(a), { max, seed: seed * 31 + tier * 7 + k, cover: 0.85, ...look });
      fringe(p, at(a), at(a + arc), { max: max * 0.7, seed: seed * 37 + tier * 5 + k, cover: 0.8, ...look });
    }

    // Leaf crops, crammed: a low row spilling over the rim, and a taller one standing up behind it against the light.
    const pots = far ? 9 : POTS, plant = (kind: LivingKind, r: number, a: number, tall: number, tilt: number) =>
      garden.add(kind, [x + r * Math.cos(a), foot + y + 0.185, z + r * Math.sin(a)], { scale: tall / kindOf(kind).height, tilt });
    for (let j = 0; j < pots; j++) {
      const a = (j + tier % 2 / 2) / pots * TAU, kind = stock.crops[Math.floor(j / 4 + tier * 1.7) % stock.crops.length]!;
      if (far || hash(seed, tier, j, 9) > 0.04) plant(kind, far ? 1.36 : 1.5, a, pick(0.42, 0.58, seed, tier, j) * (far ? 1.3 : 1) * (kind === 'lettuce' ? 0.9 : 1.1), 0.05);
      if (!far && hash(seed, tier, j, 10) > 0.05) plant(hash(seed, tier, j, 12) < 0.8 ? 'romaine' : 'kale', 1.27, a + Math.PI / pots, pick(0.66, 0.86, seed, tier, j, 11), 0.08);
    }
    // Vines, in bunches that keep to their own side of the tower from tray to tray, with the light showing between.
    const clear = y + 0.2 - clearance(foot);
    if (clear > 0.7) for (let k = 0; k < 5; k++) {
      const middle = seed * 0.9 + k * TAU / 5 + 0.3 * Math.sin(tier * 0.9 + k * 2.1), strands = far ? 2 : 2 + Math.floor(pick(0, 2.99, seed, tier, k, 4));
      for (let j = 0; j < strands; j++) {
        const a = middle + (j - (strands - 1) / 2) * 0.155 + pick(-0.05, 0.05, seed, tier, k, j), kind = stock.vines[hash(seed, k, 5) < 0.68 ? 0 : 1]!;
        const long = Math.min(clear, pick(0.9, 2.5, seed, tier, k, j, 6)), r = 1.69 + (j % 2) * 0.03;
        garden.add(kind, [x + r * Math.cos(a), foot + y + 0.21, z + r * Math.sin(a)], { scale: Math.min(1.2, long / kindOf(kind).height), yaw: -a + pick(-0.2, 0.2, seed, tier, k, j, 7) });
      }
    }
  }

  // Crown: a shallow lid over the last bay, its rose lamps still on standby.
  p.add('charcoal', hoop([[1.05, -0.1], [1.8, -0.08], [1.9, -0.03], [1.9, 0.1], [1.84, 0.14], [0.95, 0.24]], [[1.05, -0.1], [1.9, -0.05], [1.9, 0.12], [0.95, 0.24]], seg).translate(0, crown, 0), { frost: frost * 1.4 });
  p.add('steelDark', turn([[0.95, 0.2], [0.95, 0.36], [0.88, 0.42], [0.66, 0.42], [0.66, 0.52], [0.74, 0.56], [0.74, 0.7], [0.6, 0.78], [0, 0.78]], far ? 10 : 24).translate(0, crown, 0), { frost });
  for (let j = 0; j < 8; j++) p.lens(turn([[1.62, -0.105], [1.84, -0.1], [1.915, -0.045], [1.915, 0.005]], far ? 2 : 4, { from: (j + 0.12) / 8 * TAU, arc: 0.76 / 8 * TAU }).translate(0, crown, 0), ROSE, 1.9 * stock.rose);
  if (!far) {
    for (let j = 0; j < 8; j++) p.add('castPale', out(box(0.2, 0.1, 0.2, 0.012), CAGE_R + 0.03, legAt(j), crown + 0.16), { frost });
    p.add('stainless', rod(0.03, 0.3, 8).translate(0.3, crown + 0.7, 0.2), {});
  }
  p.place(b, [x, foot, z]);
  if (far) return;
  const face = seed * 2.4;
  const lamp = (r: number, a: number, y: number, color: number, power: number, reach: number) => b.lamp([x + r * Math.cos(a), foot + y, z + r * Math.sin(a)], color, power, reach);
  lamp(1.75, face, crown - 0.2, ROSE, 22 * stock.rose, 11);
  // Out past the cage and between two trays, or the nearest clamp blows out.
  for (const y of [2.4, 9, 15.6, 22.2]) if (y < crown - 1.5) lamp(2.5, face + y * 0.23, y, JADE, 11 * stock.light, 10.5);
}
/** How far above a tower's foot its vines stop, so that nobody walks through one: over the ice, in the basin. */
export const clearance = (foot: number) => 2.05 + (foot === BASIN_FLOOR ? BASIN_ICE - BASIN_FLOOR : 0);

/** The bay's towers, seen through glazing: the same tower in plainer parts, its crops always cards. */
export const distantGrowTower = (b: LevelBuilder, garden: GardenPlanter, at: V3, height: number, seed: number) =>
  growTower(b, garden, { at, height, seed, stock: STOCK[seed % STOCK.length]!, far: true });

export function growTowerEffects(g: Game, vaultPanels: readonly (readonly [number, number, number])[]) {
  const shafts = buildBeamBatch([...TOWERS.map(([x, z, height], i) => {
    const a = i * 2.3999632;
    return {
      pos: new THREE.Vector3(x + 1.35 * Math.cos(a), towerFoot(i) + height - 0.82, z + 1.35 * Math.sin(a)),
      dir: new THREE.Vector3(0.24 * Math.cos(a), -1, 0.24 * Math.sin(a)),
      len: height * 0.58, angle: 0.105 + (i % 3) * 0.022, color: new THREE.Color(JADE),
      strength: 0.089 * STOCK[i]!.light,
    };
  }), ...vaultPanels.flatMap(([x, y, z], i) => [-1, 0, 1].map((side) => ({
    pos: new THREE.Vector3(x + side * 0.97, y, z),
    dir: new THREE.Vector3((i % 2 ? -0.17 : 0.14) + side * 0.078, -1, -0.25 + side * 0.034),
    len: 23 + (side === 0 ? 5 : 0), angle: side === 0 ? 0.091 : 0.052,
    color: new THREE.Color(0xc8e2df), strength: side === 0 ? 0.095 : 0.072,
  })))]);
  g.scene.add(shafts);
  g.tagZone(shafts, new THREE.Vector3(100, 21, -111));
  const garden = g.foliage?.living.find((plants) => plants.frozen);
  if (garden) garden.snap = (at, thick) => audio.play('foliage_snap', { pos: at, volume: Math.min(0.85, 0.42 + thick), pitch: 1.12 - Math.min(0.3, thick) });
  return (returnAge: number | null) => {
    shafts.material.uniforms.time!.value = g.time.now;
    // The second visit: frost climbs the hall and everything still green in it.
    const rise = returnAge === null ? 0 : THREE.MathUtils.smootherstep(returnAge, 0, T.towerHall.frostRiseSeconds);
    HALL_FROST.value.set(returnAge === null ? -1e4 : HALL_FLOOR + 0.8 + 15.1 * rise, returnAge === null ? 0 : 0.5);
    garden?.climb(HALL_FROST.value.x, returnAge === null ? 0 : 0.7);
  };
}
