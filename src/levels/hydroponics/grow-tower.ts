import * as THREE from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import type { FoliagePlanting } from '../../render/foliage';
import { HANGING_CROPS, PLANT_HEIGHT, plantRandom } from '../../render/foliage-species';
import { buildBeamBatch } from '../../render/lighting';
import { frostify } from '../../render/materials';
import { at, cbox, cyl, lathe, warp } from '../../render/models';
import { T } from '../../tuning';
import { BASIN_FLOOR, BASIN_ICE, CHANNEL_FLOOR, GRATES, HALL_FLOOR, TOWERS, towerFoot } from './tower-layout';

const TAU = Math.PI * 2;
const CAGE_R = 1.73, TRAY_PITCH = 2.2, PORTS = 16;
const FRAME = 'tower-steel', BRACKET = 'tower-silver', GASKET = 'tower-dark';
const TRAY = 'grow-tray', CORE = 'grow-diffuser', ICE = 'grow-clear-ice';
const JADE_EMITTER = 'grow-jade-emitter', ROSE_EMITTER = 'grow-rose-emitter', BAY_CROPS = 'grow-bay-crops';
const JADE = 0xccf1dd, ROSE = 0xffa4be;
const TRAY_FROST = 0.34;
const hardwareCell = (x: number) => x < 100 ? 'grow west' : 'grow east';
const detailBatch = (i: number) => `grow tower detail ${i}`;
const crop = { L: 'lettuce', R: 'romaine', S: 'seedlings', H: 'basil' } as const;
type Crop = keyof typeof crop;

const STOCK: { crops: string; vine: number; drop: number; frost: number; light: number; rose: number }[] = [
  { crops: 'SSHRSS', vine: 1, drop: 0.68, frost: 1.18, light: 0.75, rose: 0.42 },
  { crops: 'RRLRSH', vine: 0, drop: 1.08, frost: 0.86, light: 0.82, rose: 0.90 },
  { crops: 'LLLLRH', vine: 3, drop: 1.15, frost: 0.72, light: 1.03, rose: 1.03 },
  { crops: 'HHLLSS', vine: 2, drop: 0.94, frost: 1.04, light: 0.77, rose: 0.72 },
  { crops: 'RHLRRL', vine: 0, drop: 1.21, frost: 0.89, light: 0.96, rose: 1.26 },
  { crops: 'SHRSHS', vine: 1, drop: 0.71, frost: 1.25, light: 0.61, rose: 0.33 },
  { crops: 'LLRLLS', vine: 2, drop: 0.88, frost: 0.95, light: 0.86, rose: 0.65 },
  { crops: 'LRLRSL', vine: 3, drop: 1.14, frost: 1.05, light: 1.03, rose: 1.10 },
  { crops: 'RRLHRR', vine: 0, drop: 1.27, frost: 0.93, light: 0.96, rose: 1.25 },
  { crops: 'HLHLRS', vine: 1, drop: 1.02, frost: 1.16, light: 0.79, rose: 0.62 },
  { crops: 'LHLRHL', vine: 3, drop: 1.19, frost: 1.22, light: 1.12, rose: 0.98 },
  { crops: 'RRLSSR', vine: 2, drop: 0.91, frost: 0.82, light: 0.89, rose: 0.55 },
];

const tierLight = (stock: typeof STOCK[number], index: number, tier: number) =>
  stock.light * (0.91 + 0.15 * Math.sin(index * 1.7 + tier * 1.45));

function growGeo(b: LevelBuilder, material: string, geometry: THREE.BufferGeometry, x: number, batch = hardwareCell(x)) {
  // The opaque cage and fittings already share the hall's structural steel. Don't split them again.
  const sharedFrame = material === FRAME || material === BRACKET || material === GASKET;
  b.geo(material, geometry, sharedFrame && batch === hardwareCell(x) ? undefined : { batch, castShadow: false });
}

export function growTowerMaterials(b: LevelBuilder) {
  b.derive(TRAY, 'steel', () => {
    const material = frostify(new THREE.MeshStandardMaterial({
      color: 0xd4d7da, vertexColors: true, roughness: 0.53, metalness: 0.22,
    }), { value: TRAY_FROST });
    const frostHeight = new THREE.Uniform(BASIN_FLOOR - 9);
    material.userData.frostHeight = frostHeight;
    const frost = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      frost(shader, renderer);
      shader.uniforms.uFrostHeight = frostHeight;
      shader.fragmentShader = 'uniform float uFrostHeight;\n' + shader.fragmentShader
        .replace('float front = 1.0 - uFrost * 1.4;', `
          float height = vFrostWorld.y - (vFrostWorld.x > 88.0 && vFrostWorld.x < 112.0 && vFrostWorld.z > -116.0 ? 3.0 : 0.0);
          float icing = 1.0 - smoothstep(uFrostHeight - 3.5, uFrostHeight + 0.4, height + frostN * 2.0);
          float front = 1.0 - (uFrost + icing * 0.43) * 1.4;
        `);
    };
    material.customProgramCacheKey = () => 'grow-tray-rising-frost';
    return material;
  });
  b.derive(CORE, 'steel', () => {
    const material = new THREE.MeshStandardMaterial({
      color: 0xa5b5b3, vertexColors: true, emissive: 0xa4c5b9, emissiveIntensity: 0.40,
      roughness: 0.48, metalness: 0.06,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vDiffuserPosition;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDiffuserPosition = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vDiffuserPosition;')
        .replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        vec3 p = vDiffuserPosition;
        float across = (p.x + p.z * 0.67);
        float streaks = sin(across * 45.0 + 2.2 * sin(across * 3.7) + 0.16 * sin(p.y * 4.5));
        float mottle = sin(p.y * 9.0 + 1.5 * sin(across * 7.0)) * sin(p.y * 16.0 - across * 12.0);
        float detail = 1.0 - smoothstep(0.5, 2.0, fwidth(across) * 45.0);
        totalEmissiveRadiance *= vColor.rgb * (0.87 + 0.074 * streaks * detail + 0.11 * mottle);
      `);
    };
    return material;
  });
  b.derive(ICE, 'ice', (ice) => {
    const m = ice.clone();
    m.color.setHex(0xe1e9f3);
    m.emissive.setHex(0x2b3540);
    m.emissiveIntensity = 0.67;
    m.roughnessMap = null;
    m.roughness = 0.24;
    m.normalScale.setScalar(0.27);
    m.transparent = true;
    m.opacity = 0.72;
    m.depthWrite = false;
    m.vertexColors = true;
    return m;
  });
  for (const [key, emissive, intensity] of [[JADE_EMITTER, JADE, 1.15], [ROSE_EMITTER, ROSE, 1.6]] as const) {
    b.derive(key, 'steel', () => {
      const material = new THREE.MeshStandardMaterial({ color: 0x192024, vertexColors: true, emissive,
        emissiveIntensity: intensity, roughness: 0.45 });
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');
      };
      return material;
    });
  }
  b.derive(BAY_CROPS, 'steel', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide,
    emissive: 0x18382a, emissiveIntensity: 0.58, roughness: 0.78 }));
}

function shade(g: THREE.BufferGeometry, sample: (x: number, y: number, z: number) => number) {
  const pos = g.getAttribute('position'), colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const n = sample(pos.getX(i), pos.getY(i), pos.getZ(i));
    colors.set([n, n, n], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/** A fixed hall fixture driven by the same jade material as the grow strips. */
export function hallGrowStrip(b: LevelBuilder, geometry: THREE.BufferGeometry, x: number, intensity: number) {
  growGeo(b, JADE_EMITTER, shade(geometry, () => intensity / 1.15), x);
}

/** The molded tray has true openings for removable net pots. The steep sides collect runoff over the ice lip. */
function trayDeck(phase: number) {
  const deck = new THREE.Shape();
  for (let i = 0; i < 32; i++) {
    const a = i * TAU / 32;
    const x = 1.677 * Math.cos(a), y = -1.677 * Math.sin(a);
    if (i === 0) deck.moveTo(x, y);
    else deck.lineTo(x, y);
  }
  deck.closePath();
  const center = new THREE.Path();
  center.absarc(0, 0, 0.78, 0, TAU, true);
  deck.holes.push(center);
  for (let i = 0; i < PORTS; i++) {
    const a = phase + i * TAU / PORTS;
    const socket = new THREE.Path();
    socket.absellipse(1.31 * Math.cos(a), -1.31 * Math.sin(a), 0.206, 0.192, 0, TAU, true, -a);
    deck.holes.push(socket);
  }
  return new THREE.ShapeGeometry(deck, 3).rotateX(-Math.PI / 2);
}

function icicle(width: number, length: number, lean: number, phase: number) {
  const ice = lathe([[0.001, -length], [width * 0.26, -length * 0.66], [width * 0.54, -length * 0.35],
    [width * 0.74, -length * 0.15], [width, 0], [width * 0.7, 0.055]], 5);
  return warp(ice, (p) => {
    const t = Math.max(0, -p.y / length), a = Math.atan2(p.z, p.x);
    const fac = 1 + Math.sin(a * 3 + phase + t * 7) * 0.17;
    p.x = p.x * fac + t * t * lean;
    p.z = p.z * fac + t * width * Math.cos(phase);
  });
}

/** Frozen runoff at drip edges. Callers place these outside the swept routes and grips. */
export function hallIceCluster(b: LevelBuilder, a: V3, end: V3, seed: number, depth: number) {
  const random = plantRandom(seed);
  const count = 4 + Math.floor(random() * 8);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.3 + random() * 0.6) / count;
    const [x, y, z] = a.map((v, k) => THREE.MathUtils.lerp(v, end[k], t)) as V3;
    const fall = depth * (0.12 + 0.88 * random() ** 2);
    const ice = shade(icicle(0.018 + fall * 0.075, fall, (random() - 0.5) * 0.15, i), (_x, py) =>
      0.61 + Math.min(0.36, -py / fall * 0.36));
    growGeo(b, ICE, ice.translate(x, y, z), x);
  }
}

function dripLip(radius: number, a: number, arc: number, depth: number, phase: number) {
  const shape = lathe([[radius - 0.035, 0.18], [radius + 0.025, 0.12], [radius + 0.018, -0.06],
    [radius - 0.028, -depth]], 8, Math.PI / 2 - a - arc, arc);
  return warp(shape, (p) => {
    const t = (a + arc - Math.atan2(p.z, p.x) + TAU) % TAU / arc;
    const edge = Math.sin(Math.PI * THREE.MathUtils.clamp(t, 0, 1)) ** 0.54;
    p.y = 0.16 + (p.y - 0.16) * (0.12 + edge * (0.81 + 0.19 * Math.sin(t * 23 + phase)));
  });
}

/** Render-only tower. The arena still owns its hull collider, climb points and overhead rails. */
export function finishedGrowTower(b: LevelBuilder, index: number, plantings: FoliagePlanting[]) {
  const [x, z, height] = TOWERS[index], foot = towerFoot(index);
  const stock = STOCK[index], detail = detailBatch(index);
  const random = plantRandom(84709 + index * 7919);
  const polar = (r: number, a: number, y: number): V3 => [x + r * Math.cos(a), foot + y, z + r * Math.sin(a)];
  const add = (material: string, geometry: THREE.BufferGeometry, r = 0, a = 0, y = 0, yaw = -a) =>
    growGeo(b, material, at(geometry, ...polar(r, a, y), 0, yaw), x);
  const addDetail = (material: string, geometry: THREE.BufferGeometry, r: number, a: number, y: number) =>
    growGeo(b, material, at(geometry, ...polar(r, a, y), 0, -a), x, detail);
  const tint = (lo: number, hi: number) => lo + random() * (hi - lo);
  const trayCount = Math.floor((height - 2.65) / TRAY_PITCH) + 1;
  const crown = height - 0.83, firstTray = 1.29;
  const vineClearance = 2.05 + (foot === BASIN_FLOOR ? BASIN_ICE - BASIN_FLOOR : 0);
  const frostFace = (index * 2.3999632) % TAU;

  add(GASKET, lathe([[0, 0], [1.62, 0], [1.68, 0.14], [1.49, 0.28], [1.18, 0.42], [0.91, 0.77], [0, 0.77]], 32));
  add(FRAME, lathe([[1.42, 0.077], [1.66, 0.08], [1.69, 0.13], [1.64, 0.18], [1.46, 0.23]], 32));
  add(TRAY, shade(lathe([[1.22, 0.34], [1.5, 0.42], [1.59, 0.51], [1.59, 0.63], [1.56, 0.7], [1.43, 0.69]], 36),
    (px, py, pz) => 0.61 + py * 0.37 + Math.sin(Math.atan2(pz, px) * 8) * 0.07));
  add(GASKET, cyl(0.56, height - 0.22, 20), 0, 0, (height - 0.22) / 2 + 0.22);
  add(FRAME, lathe([[0.58, 0], [0.72, 0.04], [0.73, 0.12], [0.61, 0.17], [0.61, 0.47],
    [0.45, 0.63], [0.45, 0.83]], 32), 0, 0, crown);

  const hoop = (y: number) => {
    add(FRAME, lathe([[1.65, -0.09], [1.76, -0.09], [1.79, -0.05], [1.79, 0.06], [1.76, 0.09],
      [1.65, 0.09], [1.65, -0.09]], 32), 0, 0, y);
    for (let j = 0; j < 8; j++) {
      const a = j * TAU / 8;
      add(BRACKET, new THREE.BoxGeometry(0.09, 0.24, 0.25), CAGE_R + 0.04, a, y);
      for (const dy of [-0.073, 0.073]) addDetail(FRAME, cyl(0.028, 0.018, 6).rotateZ(Math.PI / 2),
        CAGE_R + 0.093, a, y + dy);
    }
  };
  hoop(0.54);
  hoop(crown);
  for (let j = 0; j < 8; j++) {
    const a = j * TAU / 8;
    add(FRAME, cbox(0.108, crown - 0.54, 0.122, 0.015), CAGE_R, a, (crown + 0.54) / 2);
    add(BRACKET, cbox(1.17, 0.115, 0.105, 0.016), 1.16, a, crown + 0.025);
    add(FRAME, cbox(0.39, 0.57, 0.27, 0.04).rotateZ(-0.38), 1.37, a, 0.31);
    add(GASKET, cyl(0.059, 0.06, 6), 1.55, a, 0.2);
    add(FRAME, cyl(0.025, height - crown, 6), 0.44, a, (crown + height) / 2);
    // Under-crown grow strips are the only rose fixtures on the tower.
    add(ROSE_EMITTER, shade(cbox(0.075, 0.033, 0.57, 0.009), () => stock.rose), 1.38, a, crown - 0.09);
  }

  for (let tier = 0; tier < trayCount; tier++) {
    const y = firstTray + tier * TRAY_PITCH;
    const phase = tier % 2 ? 0 : Math.PI / 16;
    const variation = tint(-0.06, 0.075), wear = tint(0, TAU), light = tierLight(stock, index, tier);
    add(TRAY, shade(lathe([[0.78, 0.207], [0.78, -0.23], [0.87, -0.31], [1.28, -0.32],
      [1.53, -0.255], [1.66, -0.13], [1.725, -0.046], [1.725, 0.132], [1.677, 0.207]], 32, Math.PI / 2),
    (px, py, pz) => 0.78 + variation + 0.55 * py + 0.08 * Math.sin(Math.atan2(pz, px) * 8 + wear)), 0, 0, y);
    add(TRAY, shade(trayDeck(phase), () => 0.92 + variation), 0, 0, y + 0.207);
    // The gasket band stands clear of the tray wall, so the two never share a depth.
    add(GASKET, lathe([[1.721, 0.006], [1.742, 0.013], [1.742, 0.054], [1.721, 0.063]], 32), 0, 0, y);

    // One pale jade backlit sleeve per bay. The bright top edge is close to the emitters.
    const span = tier === trayCount - 1 ? crown - y : TRAY_PITCH;
    const sleeveBottom = y + 0.13, sleeveTop = y + span - 0.28, sleeveHeight = sleeveTop - sleeveBottom;
    add(CORE, shade(lathe([[0.9, 0], [1.009, 0.045], [1.017, sleeveHeight * 0.41], [1.02, sleeveHeight * 0.75],
      [1.015, sleeveHeight - 0.055], [0.95, sleeveHeight]], 16),
    (px, py, pz) => light * (0.25 + 0.71 * (py / sleeveHeight) ** 1.5 + 0.04 * Math.cos(Math.atan2(pz, px) * 8 + wear))),
    0, 0, sleeveBottom);
    for (let j = 0; j < 8; j++) {
      const a = j * TAU / 8;
      add(FRAME, new THREE.BoxGeometry(0.045, sleeveHeight + 0.06, 0.055), 1.019, a, sleeveBottom + sleeveHeight / 2);
      add(FRAME, new THREE.BoxGeometry(0.41, 0.15, 0.075), 1.48, a, y - 0.19);
      add(JADE_EMITTER, shade(lathe([[1.16, -0.019], [1.25, -0.028], [1.27, -0.007],
        [1.27, 0.021]], 4, a - 0.30, 0.60), () => light), 0, 0, y - 0.316, 0);
      addDetail(FRAME, cyl(0.047, 0.025, 6).rotateZ(Math.PI / 2), 1.726, a, y - 0.04);
    }
    if (tier % 3 === 1) hoop(y - 0.23);

    for (let j = 0; j < PORTS; j++) {
      const a = phase + j * TAU / PORTS;
      addDetail(FRAME, lathe([[0.174, -0.033], [0.210, -0.004], [0.209, 0.020],
        [0.178, 0.026], [0.149, -0.033]], 8), 1.31, a, y + 0.207);
      add(GASKET, new THREE.CircleGeometry(0.195, 8).rotateX(-Math.PI / 2), 1.31, a, y + 0.171);
      if (j === (index + tier * 7) % PORTS && tier % 3 !== 2) continue;
      const selected = stock.crops[(tier * 2 + Math.floor(j / 3)) % stock.crops.length] as Crop;
      const species = crop[foot === BASIN_FLOOR && tier < 2 && j % 3 !== 1 ? (index % 2 ? 'L' : 'R') : selected];
      plantings.push({
        species, pos: polar(1.30, a, y + 0.193), yaw: tint(0, TAU), seed: Math.floor(tint(0, 2 ** 32)),
        spread: 0.93, detailBatch: detail,
        height: species === 'seedlings' ? tint(0.24, 0.35) : species === 'romaine' ? tint(0.69, 0.83) : tint(0.52, 0.63),
      });
    }
    if (y - vineClearance >= 0.85) {
      // Cascades straddle individual sockets; clumps alternate round the tower between shelves.
      const count = stock.drop > 1 ? 8 + (tier + index) % 3 : 5 + (tier + index) % 3;
      for (let j = 0; j < count; j++) {
        const socket = (tier * 3 + index + Math.floor(j / 2) * 5) % PORTS + j % 2 * 0.56;
        const a = phase + socket * TAU / PORTS;
        const species = HANGING_CROPS[(stock.vine + (j % 4 === 2 ? 1 + tier % 3 : 0)) % HANGING_CROPS.length];
        const height = Math.min(y - vineClearance, PLANT_HEIGHT[species] * stock.drop * tint(0.76, 1.11), 3.12);
        plantings.push({
          species, pos: polar(1.31, a, y + 0.208), yaw: -a + tint(-0.10, 0.10), height,
          spread: Math.min(0.96, PLANT_HEIGHT[species] * 0.87 / height),
          seed: Math.floor(tint(0, 2 ** 32)), detailBatch: detail,
        });
      }
    }

    for (let j = 0; j < (tier % 3 === 2 ? 4 : 3); j++) {
      const a = frostFace + j * TAU / 3.8 + tint(0.04, 0.62) + tier * 0.19;
      const face = j === 0 ? stock.frost : stock.frost * 0.75;
      const arc = tint(0.28, 0.68) * face;
      add(ICE, shade(dripLip(1.758, a % TAU, arc, tint(0.13, j === 0 && tier % 2 === 0 ? 0.80 : 0.43) * face, wear),
        (_px, py) => 0.69 + Math.min(0.28, Math.abs(py) * 0.35)), 0, 0, y);
      const n = Math.floor(tint(6, 9) * face);
      for (let k = 0; k < n; k++) {
        const a1 = a + arc * (k + random()) / n;
        const fall = 0.19 + random() ** 2.1 * (tier ? 1.29 : 0.44) * face;
        const width = Math.min(0.10, 0.025 + fall * tint(0.043, 0.071));
        const geometry = shade(icicle(width, fall, tint(-0.062, 0.065), wear + k), (_px, py) => 0.67 + Math.min(0.33, -py * 0.48));
        const r = tint(1.69, 1.75), lip = y + tint(0.055, 0.12);
        if (k % 3 === 1) addDetail(ICE, geometry, r, a1, lip);
        else add(ICE, geometry, r, a1, lip);
      }
    }
    if (tier > 1 && (tier + index) % 3 !== 1) {
      const a = ((Math.round(frostFace / (TAU / 8)) * TAU / 8) - 0.13 + TAU) % TAU;
      add(ICE, shade(dripLip(1.785, a, 0.24, tint(0.69, 1.68) * stock.frost, wear),
        (_px, py) => 0.76 + Math.min(0.22, -py * 0.3)), 0, 0, y);
    }
    if (tier > 2 && (tier + index * 2) % 4 === 0) {
      // Runoff down the side of the cage, inside the reach envelope of the harvest cleats.
      const a = (frostFace + tier * 0.49) % TAU;
      const sheet = dripLip(1.815, a, 0.44 + 0.09 * stock.frost, 1.77 + 0.6 * stock.frost, tier);
      add(ICE, shade(sheet, (_px, py) => 0.73 + Math.min(0.23, -py * 0.20)), 0, 0, y);
    }
  }

  b.lamp(polar(1.71, frostFace, crown - 0.19), ROSE, 26 * stock.rose, 11);
  for (const y of [3.6, 10.2, 16.8, 23.4]) {
    if (y >= crown - 1.5) break;
    b.lamp(polar(1.63, frostFace + y * 0.23, y), JADE, 19 * stock.light, 9.5);
  }
}

/** Bay towers are seen through glazing. Folded leaves keep their outline and green tone in less than one tray's detail. */
export function distantGrowTower(b: LevelBuilder, [x, foot, z]: V3, height: number, seed: number) {
  const random = plantRandom(seed);
  const add = (material: string, geometry: THREE.BufferGeometry, y: number) =>
    growGeo(b, material, geometry.translate(x, foot + y, z), x);
  const crown = height - 0.58;
  add(GASKET, cyl(0.63, height, 8), height / 2);
  add(FRAME, lathe([[0, 0], [1.46, 0], [1.49, 0.12], [1.26, 0.48], [0.65, 0.66]], 12), 0);
  add(TRAY, shade(lathe([[0.55, 0], [1.39, 0], [1.47, 0.13], [1.45, 0.30], [0.55, 0.30]], 12), () => 0.78), crown);
  add(ROSE_EMITTER, shade(lathe([[1.28, -0.14], [1.39, -0.13], [1.39, -0.04]], 12), () => 0.52 + random() * 0.35), crown);
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4 + 0.51;
    add(FRAME, new THREE.BoxGeometry(0.079, crown, 0.083).translate(1.37 * Math.cos(a), 0, 1.37 * Math.sin(a)), crown / 2);
  }
  const positions: number[] = [], colors: number[] = [];
  const leaf = (a: number, r: number, y: number, drop: number, spread: number) => {
    const color = new THREE.Color(random() < 0.33 ? 0x547b61 : 0x344f38).multiplyScalar(0.74 + random() * 0.76);
    const point = (angle: number, radius: number, height: number) => [radius * Math.cos(angle), height, radius * Math.sin(angle)];
    const top = point(a, r - 0.09, y);
    const left = point(a - spread, r, y + drop * 0.38), right = point(a + spread, r + 0.06, y + drop * 0.53);
    const ridge = point(a + spread * 0.35, r + 0.16, y + drop * 0.57);
    const tip = point(a + spread * 0.62, r + 0.06, y + drop);
    positions.push(...top, ...left, ...ridge, ...top, ...ridge, ...right, ...ridge, ...left, ...tip, ...ridge, ...tip, ...right);
    for (const value of [0.85, 0.93, 1.16, 0.85, 1.16, 0.61, 1.16, 0.93, 0.87, 1.16, 0.87, 0.61]) {
      colors.push(color.r * value, color.g * value, color.b * value);
    }
  };
  for (let y = 1.05; y < crown - 0.67; y += TRAY_PITCH) {
    const span = Math.min(TRAY_PITCH, crown - y);
    add(TRAY, shade(lathe([[0.72, 0.12], [0.94, -0.16], [1.29, -0.15], [1.47, 0.01],
      [1.43, 0.13], [0.72, 0.12]], 12), () => 0.67 + random() * 0.19), y);
    add(CORE, shade(lathe([[0.79, 0], [0.84, span - 0.50], [0.81, span - 0.37]], 10),
      (_px, py) => 0.26 + 0.33 * py / span), y + 0.13);
    add(JADE_EMITTER, shade(lathe([[0.88, -0.22], [1.13, -0.23], [1.17, -0.18]], 12), () => 0.48), y);
    for (let j = 0; j < 13; j++) {
      const a = TAU * (j + random() * 0.63) / 13;
      leaf(a, 1.36, y + 0.16, 0.22 + random() * 0.36, 0.10 + random() * 0.14);
      if (j % 4 !== 1 || y < 2.7) continue;
      const hang = 3 + Math.floor(random() * 4);
      for (let k = 0; k < hang; k++) leaf(a + (k % 2 ? 0.12 : -0.08), 1.52, y + 0.12 - k * 0.24, -0.34, 0.13);
    }
  }
  const canopy = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  add(BAY_CROPS, canopy, 0);
}

export function growTowerEffects(g: Game, vaultPanels: readonly (readonly [number, number, number])[]) {
  const shafts = buildBeamBatch([...TOWERS.map(([x, z, height], i) => {
    const a = i * 2.3999632;
    return {
      pos: new THREE.Vector3(x + 1.35 * Math.cos(a), towerFoot(i) + height - 0.82, z + 1.35 * Math.sin(a)),
      dir: new THREE.Vector3(0.24 * Math.cos(a), -1, 0.24 * Math.sin(a)),
      len: height * 0.58, angle: 0.105 + (i % 3) * 0.022, color: new THREE.Color(JADE),
      strength: 0.089 * STOCK[i].light,
    };
  }), ...vaultPanels.flatMap(([x, y, z], i) => [-1, 0, 1].map((side) => ({
    pos: new THREE.Vector3(x + side * 0.97, y, z),
    dir: new THREE.Vector3((i % 2 ? -0.17 : 0.14) + side * 0.078, -1, -0.25 + side * 0.034),
    len: 23 + (side === 0 ? 5 : 0), angle: side === 0 ? 0.091 : 0.052,
    color: new THREE.Color(0xc8e2df), strength: side === 0 ? 0.095 : 0.072,
  }))), ...GRATES.flatMap(([start, end]) => [0.28, 0.5, 0.73].map((t) => ({
    pos: new THREE.Vector3(THREE.MathUtils.lerp(start, end, t), CHANNEL_FLOOR + 2.91, -122.62),
    dir: new THREE.Vector3(0.24, -1, 0.49), len: 2.89, angle: 0.17,
    color: new THREE.Color(0xc6e3d3), strength: 0.046,
  })))]);
  g.scene.add(shafts);
  g.tagZone(shafts, new THREE.Vector3(100, 21, -111));
  const detail = TOWERS.map(([x, z, height], i) => ({
    key: detailBatch(i), center: new THREE.Vector3(x, towerFoot(i) + height / 2, z),
    halfHeight: height / 2, objects: [] as THREE.Object3D[], distance: 0,
  }));
  const byName = new Map(detail.map((tower) => [tower.key, tower]));
  const batches: THREE.Object3D[] = [];
  g.scene.traverse((o) => { if (byName.has(o.userData.batch)) batches.push(o); });
  for (const o of batches) {
    const gate = new THREE.Group();
    o.parent!.add(gate);
    gate.add(o);
    byName.get(o.userData.batch)!.objects.push(gate);
  }
  const frostHeight = g.mats[TRAY].userData.frostHeight as THREE.Uniform<number>;
  frostHeight.value = BASIN_FLOOR - 9;
  return (returnAge: number | null) => {
    const eye = g.player.eye();
    for (const tower of detail) {
      const deltaY = Math.max(0, Math.abs(eye.y - tower.center.y) - tower.halfHeight);
      // A small preference for already-visible detail avoids oscillating between equidistant towers.
      tower.distance = Math.hypot(tower.center.x - eye.x, deltaY, tower.center.z - eye.z)
        - (tower.objects[0]?.visible ? 0.7 : 0);
    }
    detail.sort((a, b) => a.distance - b.distance);
    detail.forEach((tower, i) => {
      for (const o of tower.objects) o.visible = i < 4 && tower.distance < 20;
    });
    shafts.material.uniforms.time.value = g.time.now;
    frostHeight.value = returnAge === null ? BASIN_FLOOR - 9
      : HALL_FLOOR + 0.8 + 15.1 * THREE.MathUtils.smootherstep(returnAge, 0, T.towerHall.frostRiseSeconds);
  };
}
