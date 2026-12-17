import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { FoliagePlanting } from '../../render/foliage';
import { HANGING_CROPS, PLANT_HEIGHT, plantRandom, type Species } from '../../render/foliage-species';
import { frostify } from '../../render/materials';
import { at, cbox, cyl, lathe, warp } from '../../render/models';
import { BASIN_FLOOR, BASIN_ICE, TOWERS, towerFoot } from './tower-layout';

export const PILOT_TOWER = 7;
const TAU = Math.PI * 2;
const CAGE_R = 1.73, TRAY_PITCH = 2.2, PORTS = 16;
const FRAME = 'tower-steel', BRACKET = 'tower-silver', GASKET = 'tower-dark';
const TRAY = 'grow-tray', CORE = 'grow-diffuser', ICE = 'grow-clear-ice';
const JADE = 0xc0ffe1, ROSE = 0xffa4be;

export function growTowerMaterials(b: LevelBuilder) {
  b.derive(TRAY, 'steel', () => frostify(new THREE.MeshStandardMaterial({
    color: 0xacb8b7, vertexColors: true, roughness: 0.59, metalness: 0.18,
  }), { value: 0.29 }));
  b.derive(CORE, 'steel', () => {
    const material = new THREE.MeshStandardMaterial({
      color: 0x82a69a, vertexColors: true, emissive: 0x64c797, emissiveIntensity: 0.51,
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
        float mottle = sin(p.y * 12.0 + 1.5 * sin(across * 7.0)) * sin(p.y * 23.0 - across * 12.0);
        float detail = 1.0 - smoothstep(0.5, 2.0, fwidth(across) * 45.0);
        totalEmissiveRadiance *= vColor.rgb * (0.93 + 0.055 * streaks * detail + 0.06 * mottle);
      `);
    };
    return material;
  });
  b.derive(ICE, 'ice', (ice) => {
    const m = ice.clone();
    m.color.setHex(0xcdfff5);
    m.roughnessMap = null;
    m.roughness = 0.29;
    m.normalScale.setScalar(0.27);
    m.transparent = true;
    m.opacity = 0.65;
    m.depthWrite = false;
    return m;
  });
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

/** The molded tray has true openings for removable net pots. The steep sides collect runoff over the ice lip. */
function trayDeck(phase: number) {
  const deck = new THREE.Shape();
  for (let i = 0; i < 40; i++) {
    const a = i * TAU / 40;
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
  return new THREE.ShapeGeometry(deck, 5).rotateX(-Math.PI / 2);
}

function icicle(width: number, length: number, lean: number, phase: number) {
  const ice = lathe([[0.001, -length], [width * 0.26, -length * 0.66], [width * 0.54, -length * 0.35],
    [width * 0.74, -length * 0.15], [width, 0], [width * 0.7, 0.055]], 6);
  return warp(ice, (p) => {
    const t = Math.max(0, -p.y / length), a = Math.atan2(p.z, p.x);
    const fac = 1 + Math.sin(a * 3 + phase + t * 7) * 0.17;
    p.x = p.x * fac + t * t * lean;
    p.z = p.z * fac + t * width * Math.cos(phase);
  });
}

function dripLip(radius: number, a: number, arc: number, depth: number, phase: number) {
  const shape = lathe([[radius - 0.035, 0.18], [radius + 0.025, 0.12], [radius + 0.018, -0.06],
    [radius - 0.028, -depth]], 12, Math.PI / 2 - a - arc, arc);
  return warp(shape, (p) => {
    const t = (a + arc - Math.atan2(p.z, p.x) + TAU) % TAU / arc;
    const edge = Math.sin(Math.PI * THREE.MathUtils.clamp(t, 0, 1)) ** 0.54;
    p.y = 0.16 + (p.y - 0.16) * (0.12 + edge * (0.81 + 0.19 * Math.sin(t * 23 + phase)));
  });
}

/** Render-only tower. The arena still owns its hull collider, climb points and overhead rails. */
export function finishedGrowTower(b: LevelBuilder, index: number, plantings: FoliagePlanting[]) {
  const [x, z, height] = TOWERS[index], foot = towerFoot(index);
  const random = plantRandom(84709 + index * 7919);
  const polar = (r: number, a: number, y: number): V3 => [x + r * Math.cos(a), foot + y, z + r * Math.sin(a)];
  const add = (material: string, geometry: THREE.BufferGeometry, r = 0, a = 0, y = 0, yaw = -a) =>
    b.geo(material, at(geometry, ...polar(r, a, y), 0, yaw));
  const tint = (lo: number, hi: number) => lo + random() * (hi - lo);
  const trayCount = Math.floor((height - 2.65) / TRAY_PITCH) + 1;
  const crown = height - 0.83, firstTray = 1.29;
  const vineClearance = 2.05 + (foot === BASIN_FLOOR ? BASIN_ICE - BASIN_FLOOR : 0);

  add(GASKET, lathe([[0, 0], [1.62, 0], [1.68, 0.14], [1.49, 0.28], [1.18, 0.42], [0.91, 0.77], [0, 0.77]], 32));
  add(FRAME, lathe([[1.42, 0.077], [1.66, 0.08], [1.69, 0.13], [1.64, 0.18], [1.46, 0.23]], 32));
  add(TRAY, shade(lathe([[1.22, 0.34], [1.5, 0.42], [1.59, 0.51], [1.59, 0.63], [1.56, 0.7], [1.43, 0.69]], 36),
    (px, py, pz) => 0.61 + py * 0.37 + Math.sin(Math.atan2(pz, px) * 8) * 0.07));
  add(GASKET, cyl(0.56, height - 0.22, 20), 0, 0, (height - 0.22) / 2 + 0.22);
  add(FRAME, lathe([[0.58, 0], [0.72, 0.04], [0.73, 0.12], [0.61, 0.17], [0.61, 0.47],
    [0.45, 0.63], [0.45, 0.83]], 32), 0, 0, crown);

  const hoop = (y: number) => {
    add(FRAME, lathe([[1.65, -0.09], [1.76, -0.09], [1.79, -0.05], [1.79, 0.06], [1.76, 0.09],
      [1.65, 0.09], [1.65, -0.09]], 48), 0, 0, y);
    for (let j = 0; j < 8; j++) {
      const a = j * TAU / 8;
      add(BRACKET, cbox(0.09, 0.24, 0.25, 0.02), CAGE_R + 0.04, a, y);
      for (const dy of [-0.073, 0.073]) add(GASKET, cyl(0.028, 0.018, 6).rotateZ(Math.PI / 2), CAGE_R + 0.093, a, y + dy);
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
    b.glow(at(cbox(0.075, 0.033, 0.44, 0.009), ...polar(1.38, a, crown - 0.09), 0, -a), ROSE, 1.45);
  }

  for (let tier = 0; tier < trayCount; tier++) {
    const y = firstTray + tier * TRAY_PITCH;
    const phase = tier % 2 ? 0 : Math.PI / 16;
    const variation = tint(-0.05, 0.07), wear = tint(0, TAU);
    add(TRAY, shade(lathe([[0.78, 0.207], [0.78, -0.18], [0.87, -0.25], [1.28, -0.27],
      [1.5, -0.21], [1.64, -0.096], [1.70, 0.005], [1.70, 0.139], [1.677, 0.207]], 40, Math.PI / 2),
    (px, py, pz) => 0.69 + variation + 0.56 * py + 0.08 * Math.sin(Math.atan2(pz, px) * 8 + wear)), 0, 0, y);
    add(TRAY, shade(trayDeck(phase), () => 0.92 + variation), 0, 0, y + 0.207);
    add(GASKET, lathe([[1.67, 0.067], [1.701, 0.067], [1.704, 0.085], [1.67, 0.085]], 48), 0, 0, y);

    // One pale jade backlit sleeve per bay. The bright top edge is close to the emitters.
    const span = tier === trayCount - 1 ? crown - y : TRAY_PITCH;
    const sleeveBottom = y + 0.13, sleeveTop = y + span - 0.28, sleeveHeight = sleeveTop - sleeveBottom;
    add(CORE, shade(lathe([[0.9, 0], [1.009, 0.045], [1.017, sleeveHeight * 0.41], [1.02, sleeveHeight * 0.75],
      [1.015, sleeveHeight - 0.055], [0.95, sleeveHeight]], 24),
    (px, py, pz) => 0.18 + 0.68 * (py / sleeveHeight) ** 1.5 + 0.04 * Math.cos(Math.atan2(pz, px) * 8 + wear)),
    0, 0, sleeveBottom);
    for (let j = 0; j < 8; j++) {
      const a = j * TAU / 8;
      add(FRAME, new THREE.BoxGeometry(0.045, sleeveHeight + 0.06, 0.055), 1.019, a, sleeveBottom + sleeveHeight / 2);
      add(FRAME, new THREE.BoxGeometry(0.41, 0.15, 0.075), 1.48, a, y - 0.19);
      b.glow(at(cbox(0.088, 0.052, 0.63, 0.011), ...polar(1.19, a, y - 0.28), 0, -a), JADE, 0.83);
      add(BRACKET, cyl(0.047, 0.025, 6).rotateZ(Math.PI / 2), 1.699, a, y - 0.015);
    }
    if (tier % 3 === 1) hoop(y - 0.23);

    for (let j = 0; j < PORTS; j++) {
      const a = phase + j * TAU / PORTS;
      add(FRAME, lathe([[0.174, -0.075], [0.207, -0.012], [0.207, 0.022],
        [0.179, 0.028], [0.152, -0.075]], 10), 1.31, a, y + 0.207);
      add(GASKET, cyl(0.165, 0.027, 8), 1.31, a, y + 0.169);
      if (j === (index + tier * 7) % PORTS) continue;
      const species: Species = tier % 4 === 0 && j % 3 === 0 ? 'seedlings' : (tier + j) % 2 === 0 ? 'lettuce' : 'romaine';
      plantings.push({
        species, pos: polar(1.31, a, y + 0.193), yaw: tint(0, TAU), seed: Math.floor(tint(0, 2 ** 32)),
        height: species === 'seedlings' ? tint(0.19, 0.31) : species === 'lettuce' ? tint(0.50, 0.575) : tint(0.66, 0.81),
      });
    }
    if (y - vineClearance >= 0.85) {
      // Cascades straddle individual sockets; clumps alternate round the tower between shelves.
      for (let j = 0; j < (tier % 3 === 0 ? 7 : 6); j++) {
        const socket = (tier * 3 + index + Math.floor(j / 2) * 5) % PORTS + j % 2 * 0.51;
        const a = phase + socket * TAU / PORTS;
        const species = HANGING_CROPS[(j + tier + index) % HANGING_CROPS.length];
        plantings.push({
          species, pos: polar(1.34, a, y + 0.208), yaw: -a + tint(-0.10, 0.10),
          height: Math.min(y - vineClearance, PLANT_HEIGHT[species] * tint(0.76, 1.06)), seed: Math.floor(tint(0, 2 ** 32)),
        });
      }
    }

    for (let j = 0; j < (tier % 3 === 2 ? 4 : 3); j++) {
      const a = j * TAU / 3.8 + tint(0.04, 0.92) + tier * 0.72;
      const arc = tint(0.26, 0.68);
      add(ICE, dripLip(1.697, a % TAU, arc, tint(0.1, 0.38), wear), 0, 0, y);
      const n = Math.floor(tint(5, 11));
      for (let k = 0; k < n; k++) {
        const a1 = a + arc * (k + random()) / n;
        const fall = 0.16 + random() ** 2.8 * (tier ? 1.22 : 0.43);
        const width = Math.min(0.10, 0.025 + fall * tint(0.043, 0.071));
        add(ICE, icicle(width, fall, tint(-0.062, 0.065), wear + k), tint(1.655, 1.71), a1, y + tint(0.056, 0.12));
      }
    }
  }

  // The rendering fills every shelf with emissive fixtures. A few real lights supply bounce on the hardware and crop faces.
  b.lamp(polar(1.72, 0.63, crown - 0.17), 0xe0b4c4, 12, 9);
  for (const y of [4.3, 12.7, 20.8]) {
    if (y >= crown - 1.5) break;
    b.lamp(polar(1.74, 0.49 + y * 0.08, y), JADE, 5.5, 7);
  }
  b.lamp(polar(1.62, 0.54, crown - 0.86), JADE, 83, 20, {
    spot: { dir: [0.13, -1, 0.09], angle: 0.52, len: 16, beam: 0.065 },
  });
}
