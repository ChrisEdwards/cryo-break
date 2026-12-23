// Med-Deck takes arrivals straight from the atrium to recovery and patient transfer.
// The rear scrub entrance completes a floor-level circuit. Observers use the ramp or the stairs.
import * as THREE from 'three';
import { JUMP_HEADROOM, smoothRamp, type LevelBuilder, type V3 } from '../../game/level';
import { bench, hullMonitor, sign, terminal, wallScreen } from '../../game/furniture';
import { LIGHT } from '../../render/lighting';
import { at, cbox, front, cyl } from '../../render/models';
import { DECK } from './podbay';
import { anaesthesiaBay, recoveryBay, scrubSink, supplyDock, surgicalScanner, theatreLights } from './meddeck-props';

const EAST = -Math.PI / 2, WEST = Math.PI / 2;
const WALL = -33, TRANSFER = -81, SCRUB = -88.2;
const SEA = 0x83d7cd, BLUE = 0x91bfd5, IVORY = 0xdbeee9;
const deckY = 2.4, galleryEdge = -40.12;
const rampX = -44.46, rampWidth = 2.62, rampFoot = -72.40, rampHead = -87.7;

function ceiling(x: number, z: number) {
  // Elliptical theatre plenum covers the scanner. A shallow coffer brings recovery lighting down out of the hull.
  if (x < WALL) {
    const r = Math.hypot((x + 37.6) / 5.8, (z + 81) / 8.4);
    const rise = Math.max(0, 1 - r * r);
    const plenum = 5.16 + 1.57 * rise * rise * (3 - 2 * rise);
    // The observation gallery sits under a raised clerestory, so a running jump clears its guard and drops into the
    // theatre: full headroom over the deck and a body-length past the rail, coving down into the plenum beyond.
    const gallery = deckY + JUMP_HEADROOM + 0.25 - 0.82 * smoothRamp(galleryEdge + 1.15, galleryEdge + 2.6, x);
    return Math.max(plenum, gallery);
  }
  return 4.56 + 0.60 * Math.min(1, (x - WALL) * 0.50, (-21 - x) * 0.64);
}

function portalPartition(b: LevelBuilder) {
  const hi = 3.65;
  const leaf = (a: number, c: number, y: number) => {
    b.box([WALL - 0.30, y, a], [WALL + 0.30, 5.32, c], 'medPanel');
    if (y > 0) return;
    for (const side of [-1, 1]) {
      const x = WALL + side * 0.325;
      b.geo('hullDark', at(cbox(0.09, 0.34, c - a, 0.03), x, 0.16, (a + c) / 2));
      b.geo('medTrim', at(cbox(0.08, 0.055, c - a, 0.014), x, 1.21, (a + c) / 2));
    }
  };
  const main = 4.6, staff = 3.5;
  leaf(-93, SCRUB - staff / 2, 0);
  leaf(SCRUB - staff / 2, SCRUB + staff / 2, hi);
  leaf(SCRUB + staff / 2, TRANSFER - main / 2, 0);
  leaf(TRANSFER - main / 2, TRANSFER + main / 2, hi);
  leaf(TRANSFER + main / 2, -69, 0);
  for (const [z, w, type, color] of [[TRANSFER, main, 'theatre', BLUE], [SCRUB, staff, 'scrub', SEA]] as const) {
    b.doorFrame([WALL, 0, z], 'z', w, hi, color, 0.83);
    sign(b, WALL + 0.31, 4.24, z, EAST, type, 1.50);
    sign(b, WALL - 0.31, 4.24, z, WEST, 'medDeck', 1.32);
    for (const side of [-1, 1]) {
      const zz = z + side * (w / 2 - 0.10);
      b.geo('gunmetal', at(cbox(1.30, 0.135, 0.13, 0.024), WALL, 0.074, zz));
    }
    b.floorInset([WALL - 0.63, z - w / 2 + 0.06], [WALL + 0.63, z + w / 2 - 0.06], 0, 'medGrip', null);
  }
}

function recoveryWard(b: LevelBuilder) {
  portalPartition(b);
  // Arrival fork and transfer lane stay flush with the floor.
  for (const [x, yaw, stations] of [[-21.02, WEST, [-72.6, -76.6, -85.5, -90.2]],
    [-32.68, EAST, [-73.8, -91.04]]] as const) {
    const dir = -Math.sin(yaw);
    for (const [i, z] of stations.entries()) {
      recoveryBay(b, x, z, yaw, ceiling, i % 3 === 0);
      const a = x + dir * 0.10, c = x + dir * 3.22;
      b.floorInset([Math.min(a, c), z - 1.67], [Math.max(a, c), z + 1.67], 0, 'medEpoxy', null);
      b.geo('medTrim', at(cbox(0.054, 0.008, 3.32, 0.003), c, 0.009, z));
      const lx = x + dir * 1.68;
      b.troffer(lx, ceiling(lx, z) - 0.04, z, 1.65, 'z', { color: LIGHT.daylight, k: 0.96, intensity: 8, dist: 7 });
    }
  }
  for (const [a, c] of [[-79.35, -69.9], [-92.1, -82.65]]) {
    b.geo('medTrim', at(cbox(0.10, 0.009, c - a, 0.004), -25.75, 0.008, (a + c) / 2));
  }
  for (const z of [-79.49, -82.51]) b.geo('medTrim', at(cbox(10.87, 0.009, 0.095, 0.004), -26.87, 0.009, z));

  // Staff face the atrium arrival route from triage. Supplies and the sink are a step behind the desk.
  terminal(b, -27.4, 0, -70.85, Math.PI, ['sedation', 'vitals'], { chair: false });
  b.geo('medPanel', at(cbox(1.83, 0.73, 0.09, 0.034), -27.4, 0.44, -71.27));
  b.geo('gunmetal', at(cbox(1.91, 0.097, 0.835, 0.029), -27.4, 0.806, -70.85));
  sign(b, -27.4, 2.55, -69.03, 0, 'triage', 1.88);
  scrubSink(b, -24.90, -69.04, 0);
  supplyDock(b, -30.14, -69.04, 0, true);
  supplyDock(b, -32.68, -84.95, EAST);
  bench(b, -23.95, 0, -92.94, Math.PI, 1.43);
  sign(b, -32.68, 2.17, -84.94, EAST, 'oxygen', 0.71);
  hullMonitor(b, -21.04, 2.85, -83.47, WEST, 0.88, DECK, { conduit: 0.65 });
  b.troffer(-27.42, ceiling(-27.42, -71.2) - 0.08, -71.2, 2.85, 'x', { intensity: 16, dist: 8, k: 1.23 });
  for (const z of [-76, -87.3, -91.3]) {
    b.troffer(-26.84, ceiling(-26.84, z) - 0.042, z, 2.55, 'z', {
      color: LIGHT.daylight, k: 1.14, intensity: 13, dist: 8, flicker: z === -87.3 ? 'faulty' : 'hum',
    });
  }
  // The service spine runs over the direct patient transfer line and brings power to its three fixtures.
  b.geo('medTrim', at(cbox(10.56, 0.29, 1.14, 0.062), -27.05, 4.79, -81));
  for (const x of [-31.1, -27.0, -23.0]) {
    b.geo('gunmetal', at(cbox(0.46, 0.51, 0.92, 0.04), x, 4.88, -81));
    b.troffer(x, 4.65, -81, 2.36, 'x', { color: LIGHT.daylight, k: 1.12, intensity: 16, dist: 8 });
  }
  b.beacon(-21.92, ceiling(-21.92, -81) - 0.11, -81, { intensity: 5, dist: 6, under: true });
  b.data.pickups.push({ kind: 'health', pos: [-30.14, 2.02, -69.44], amount: 25 },
    { kind: 'cells', pos: [-24.0, 0.93, -92.45], amount: 40 });
}

function observationGallery(b: LevelBuilder) {
  const innerRamp = rampX + rampWidth / 2;
  const low = -91.75, high = -71.30;
  // Closed stringers enclose the low wedge underneath the continuous ramp slab.
  b.ramp([rampX, 0, rampFoot], [rampX, deckY, rampHead], rampWidth, 'medGrip', 0.20, false);
  const run = rampFoot - rampHead, length = Math.hypot(run, deckY), angle = Math.atan2(deckY, run);
  const height = (z: number) => (rampFoot - z) * deckY / run;
  const center = (rampHead + rampFoot) / 2;
  for (const side of [-1, 1]) {
    const x = rampX + side * (rampWidth / 2 - 0.034);
    b.geo('gunmetal', at(cbox(0.104, 0.16, length, 0.021), x, deckY / 2 + 0.037, center, angle));
    b.geo('steel', at(cbox(0.079, 0.072, length - 0.03, 0.023), x, deckY / 2 + 0.92, center, angle));
    b.geo('medTrim', at(cbox(0.055, 0.049, length - 0.13, 0.018), x, deckY / 2 + 0.47, center, angle));
    if (side === 1) {
      b.geo('medPanel', at(front([[0, 0], [-run, 0], [-run, deckY - 0.07]], 0.08, 0.012), x + 0.046, 0.001, rampFoot, 0, EAST));
      b.physics.addStaticBox(new THREE.Vector3(x + 0.064, deckY / 2 + 0.48, center),
        new THREE.Vector3(0.047, 0.48, length / 2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle));
    }
    for (let i = 0; i <= 8; i++) {
      const z = rampFoot - 0.18 - i * (run - 0.36) / 8, y = height(z);
      b.geo('steel', at(cbox(0.089, 0.89, 0.095, 0.019), x, y + 0.478, z));
      b.geo('gunmetal', at(cbox(0.155, 0.050, 0.19, 0.021), x, y + 0.069, z, angle));
      if (i % 2 === 0) {
        b.geo('gunmetal', at(cbox(0.09, 0.13, 0.33, 0.027), x - side * 0.044, y + 0.224, z));
        b.glow(at(cbox(0.025, 0.046, 0.25, 0.006), x - side * 0.093, y + 0.242, z), IVORY, 1.40);
      }
    }
    b.geo('medTrim', at(cbox(0.114, 0.008, length - 0.15, 0.002), x - side * 0.19, deckY / 2 + 0.008, center, angle));
  }
  for (const z of [-76.5, -81.5, -86.6]) b.troffer(rampX, ceiling(rampX, z) - 0.025, z, 1.62, 'z',
    { color: LIGHT.daylight, k: 1.02, intensity: 12, dist: 6 });
  // Flush service columns mark each wall access panel above the handrail. Low guide lights follow the stair and ramp.
  for (const z of [-75.0, -79.7, -84.4, -89.3]) {
    const top = ceiling(-45.97, z);
    b.geo('medTrim', at(cbox(0.069, top - 1.89, 0.40, 0.029), -45.97, (top + 1.89) / 2, z));
    b.geo('gunmetal', at(cbox(0.086, 0.86, 0.41, 0.035), -45.916, 4.62, z));
    b.geo('vent', at(cbox(0.036, 0.53, 0.29, 0.02), -45.86, 4.64, z));
    const y = Math.min(deckY, height(z)) + 1.28;
    b.geo('medPanel', at(cbox(0.108, 0.21, 0.39, 0.032), -45.886, y, z));
    b.glow(at(cbox(0.026, 0.049, 0.22, 0.008), -45.828, y, z), SEA, 1.25);
    for (const d of [-0.14, 0.14]) b.geo('steel', at(cyl(0.017, 0.014, 6), -45.824, y, z + d, 0, 0, Math.PI / 2));
  }
  for (const [z, y] of [[rampFoot - 0.14, 0.022], [rampHead - 0.14, deckY + 0.012]]) {
    b.geo('steel', at(cbox(2.48, 0.019, 0.17, 0.007), rampX, y, z, y < 1 ? angle : 0));
    for (const x of [-0.94, -0.63, -0.31, 0, 0.31, 0.63, 0.94]) b.geo('gunmetal',
      at(cbox(0.18, 0.008, 0.066, 0.003), rampX + x, y + 0.011, z));
  }

  b.box([-46, deckY - 0.28, low], [innerRamp, deckY, rampHead], 'medGrip');
  b.box([innerRamp, deckY - 0.28, low], [galleryEdge, deckY, high], 'medGrip');
  b.geo('gunmetal', at(cbox(0.24, 0.38, high - low, 0.032), galleryEdge, deckY - 0.17, (high + low) / 2));
  b.geo('medPanel', at(cbox(galleryEdge - innerRamp - 0.17, 0.055, high - low - 0.25, 0.012),
    (galleryEdge + innerRamp) / 2, deckY - 0.303, (high + low) / 2));
  // The frontage carries its own continuous guard. The central glazing lets observers see the sterile field from the console.
  const first = -86.2, last = -76.1;
  for (const [a, c] of [[low, first], [last, high - 2.30]]) {
    b.physics_box([galleryEdge, deckY + 0.52, (a + c) / 2], [0.068, 0.52, (c - a) / 2]);
    for (const y of [0.16, 0.50, 1.03]) b.geo(y === 1.03 ? 'steel' : 'gunmetal',
      at(cbox(0.079, 0.07, c - a, 0.017), galleryEdge, deckY + y, (a + c) / 2));
    for (let i = 0; i <= 3; i++) b.geo('steel', at(cbox(0.1, 1.07, 0.11, 0.016), galleryEdge, deckY + 0.51, a + (c - a) * i / 3));
  }
  b.physics_box([innerRamp, deckY + 0.48, (rampHead + high) / 2], [0.071, 0.48, (high - rampHead) / 2]);
  for (const y of [0.14, 0.48, 0.97]) b.geo(y === 0.97 ? 'steel' : 'medTrim',
    at(cbox(0.085, 0.069, high - rampHead, 0.017), innerRamp, deckY + y, (rampHead + high) / 2));
  for (let i = 0; i <= 8; i++) b.geo('gunmetal',
    at(cbox(0.102, 0.99, 0.107, 0.018), innerRamp, deckY + 0.492, rampHead + (high - rampHead) * i / 8));
  b.box([galleryEdge - 0.106, deckY, first], [galleryEdge + 0.106, 3.27, last], 'medPanel', true, 0.022);
  b.box([galleryEdge - 0.14, 3.25, first], [galleryEdge + 0.145, 3.34, last], 'steel', false, 0.024);
  for (let i = 0; i <= 4; i++) {
    const z = first + (last - first) * i / 4;
    b.box([galleryEdge - 0.105, 3.31, z - 0.066], [galleryEdge + 0.105, 5.55, z + 0.066], 'gunmetal', true, 0.023);
    if (i === 4) break;
    b.data.fracts.push({ id: `observationPane${i + 1}`, min: [galleryEdge - 0.045, 3.34, z + 0.063],
      max: [galleryEdge + 0.045, 4.81, z + (last - first) / 4 - 0.063], kind: 'glass', hp: 1 });
  }
  b.box([galleryEdge - 0.13, 4.81, first], [galleryEdge + 0.13, 5.55, last], 'gunmetal', true, 0.032);
  const fascia: [number, number][] = [[first, 5.51], [last, 5.51]];
  for (let i = 16; i >= 0; i--) {
    const z = first + (last - first) * i / 16;
    fascia.push([z, ceiling(galleryEdge, z) + 0.03]);
  }
  b.solid('medTrim', at(front(fascia, 0.19, 0.02), galleryEdge, 0, 0, 0, EAST));
  b.strip([galleryEdge + 0.15, 4.97, first + 0.22], [galleryEdge + 0.17, 5.015, last - 0.22], SEA, 0.72);
  b.strip([galleryEdge - 0.17, 3.19, first + 0.1], [galleryEdge - 0.15, 3.22, last - 0.1], IVORY, 0.84);
  sign(b, galleryEdge + 0.142, 5.25, -81.15, EAST, 'observation', 1.03);
  // End guards terminate at the ramp landing and at the stair landing.
  for (const [xa, xb, z] of [[-46, galleryEdge, low], [innerRamp, galleryEdge, high]]) {
    b.physics_box([(xa + xb) / 2, deckY + 0.50, z], [(xb - xa) / 2, 0.50, 0.07]);
    for (const y of [0.16, 0.50, 1.02]) b.geo('steel', at(cbox(xb - xa, 0.073, 0.081, 0.014), (xa + xb) / 2, deckY + y, z));
    for (let x = xa + 0.07; x < xb; x += 0.81) b.geo('gunmetal', at(cbox(0.10, 1.02, 0.11, 0.023), x, deckY + 0.51, z));
  }
  for (const z of [-89.2, -74.4]) b.troffer(-41.59, ceiling(-41.59, z) - 0.022, z, 1.45, 'z',
    { color: BLUE, k: 1.0, intensity: 8, dist: 6 });
  for (const [z, monitor] of [[-82.8, 'vitals'], [-78.5, 'off']] as const) {
    // Stand on the ramp-side of the desk and look through the window above the monitor.
    terminal(b, galleryEdge - 0.49, deckY, z, EAST, [monitor], { chair: false });
  }

  const stairs = 12, tread = 0.38, stairZ = high - 1.13, eastEnd = galleryEdge + stairs * tread;
  for (let i = 0; i < stairs; i++) {
    const x = eastEnd - (i + 1) * tread, y = (i + 1) * deckY / stairs;
    b.box([x, -0.02, stairZ - 1.13], [x + tread, y, stairZ + 1.13], 'medGrip');
    b.geo('steel', at(cbox(0.075, 0.033, 2.18, 0.008), x + tread - 0.041, y - 0.003, stairZ));
  }
  for (const side of [-1, 1]) {
    const z = stairZ + side * 1.17;
    const pitch = -Math.atan2(deckY, stairs * tread);
    b.geo('steel', at(cbox(Math.hypot(deckY, stairs * tread), 0.074, 0.078, 0.018),
      (eastEnd + galleryEdge) / 2, deckY / 2 + 1, z, 0, 0, pitch));
    for (let i = 0; i <= 3; i++) {
      const t = i / 3;
      b.geo('gunmetal', at(cbox(0.094, 1.01, 0.10, 0.016), galleryEdge + t * (eastEnd - galleryEdge), deckY * (1 - t) + 0.5, z));
    }
    b.physics.addStaticBox(new THREE.Vector3((eastEnd + galleryEdge) / 2, deckY / 2 + 0.49, z),
      new THREE.Vector3(Math.hypot(deckY, stairs * tread) / 2, 0.49, 0.06),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), pitch));
  }

  sign(b, -45.99, 2.36, -73.35, EAST, 'observation', 1.24);
  // Enclosed services occupy the underside only at the corners, keeping the length of the gallery usable at floor level.
  for (const z of [-85.24, -79.28, -75.65]) {
    b.geo('gunmetal', at(cbox(0.30, 2.12, 0.34, 0.045), galleryEdge - 0.23, 1.06, z));
    b.physics_box([galleryEdge - 0.23, 1.06, z], [0.15, 1.06, 0.17]);
  }
  for (const z of [-88.4, -83.2, -77.1]) b.troffer(-41.52, deckY - 0.33, z, 1.32, 'z',
    { color: LIGHT.daylight, k: 1.04, intensity: 7.5, dist: 4.3 });
}

function surgicalTheatre(b: LevelBuilder) {
  b.floorInset([-45.2, -91.68], [-33.65, -70.32], 0, 'medEpoxy', null);
  for (const x of [-39.50, -35.05]) b.geo('medTrim', at(cbox(0.06, 0.007, 5.55, 0.002), x, 0.013, -81));
  for (const z of [-83.78, -78.22]) b.geo('medTrim', at(cbox(4.45, 0.007, 0.06, 0.002), -37.27, 0.013, z));
  // Filtered air is delivered over the sterile field. The boom collar mounts through the middle of the plenum.
  const sx = -37.50, sz = -81;
  for (const z of [sz - 1.19, sz + 1.19]) b.geo('gunmetal', at(cbox(2.77, 0.25, 0.31, 0.033), sx, 6.575, z));
  b.geo('gunmetal', at(cbox(3.1, 0.32, 3.84, 0.14), sx, 6.44, sz));
  b.geo('medPanel', at(cbox(3.23, 0.14, 3.92, 0.068), sx, 6.23, sz));
  for (const side of [-1, 1]) {
    b.geo('vent', at(cbox(0.65, 0.060, 3.14, 0.017), sx + side * 1.10, 6.145, sz));
    b.glow(at(cbox(0.049, 0.034, 3.39, 0.007), sx + side * 1.53, 6.141, sz), IVORY, 1.38);
  }
  for (const z of [-90.25, -86.15, -76.0, -70.1]) {
    b.ceilingRib(ceiling, [-45.6, z], [-33.14, z], 0.24, 0.23, 'gunmetal', 0.50);
    for (const x of [-39.1, -35.55]) b.troffer(x, ceiling(x, z + 0.65) - 0.055, z + 0.65, 1.65, 'z',
      { color: LIGHT.daylight, k: 1.16, intensity: 13, dist: 8 });
  }
  surgicalScanner(b, sx, sz);
  theatreLights(b, sx, sz, 6.09);

  // The rear entrance feeds the scrub sink and instrument storage. Anaesthesia and its monitoring stay close to the head end.
  scrubSink(b, -35.15, -92.96, Math.PI);
  supplyDock(b, -37.30, -92.96, Math.PI);
  sign(b, -35.15, 2.33, -92.96, Math.PI, 'scrub', 1.10);
  anaesthesiaBay(b, -42.91, -81.8);
  supplyDock(b, -42.91, -78.65, EAST);
  supplyDock(b, -33.32, -75.07, WEST, true);
  b.data.sounds.push({ kind: 'fan', pos: [sx, 6.04, sz] }, { kind: 'fan', pos: [-27.4, 4.90, -71.2] });
  observationGallery(b);
}

export function buildMedDeck(b: LevelBuilder) {
  const D = b.data;
  D.zones.push({ id: 'D', name: 'MED-DECK', min: [-46, 0, -93], max: [-21, 7, -69], reverb: 'ward', fog: 0x718a8d,
    fogDensity: 0.009, checkpoint: [-23, 0, -81], yaw: Math.PI / 2, sees: ['C@dCD', 'E@dCE'], exposure: 1.26, sky: 0xe7faff, ground: 0x657e7c, amb: 0.77 });
  b.shell([[-46, -91.75], [-44.75, -93], [-22.35, -93], [-21, -91.65], [-21, -70.35], [-22.35, -69], [-44.75, -69], [-46, -70.25]], 0, {
    wall: 'medPanel', floor: 'lino', ceil: 'medPanel', ceilAt: ceiling, res: 0.5, wainscot: 'medTrim', conduit: false,
    open: [{ at: [-21, -81], w: 3, h: 3.5 }, { at: [-27, -93], w: 2.2, h: 2.3 }],
  });
  recoveryWard(b);
  surgicalTheatre(b);
  for (const [x, z, w, angle] of [[-24.85, -80.3, 2.3, 1.55], [-28.65, -86.6, 2.85, 0.19], [-38.7, -88.4, 2.40, 1.39],
    [-36.0, -77.85, 2.05, 1.9], [-43.2, -71.06, 1.5, 0.14]]) b.decal('decalScuff', [x, 0.021, z], 'y', w, w * 0.47, angle);

  D.waves.push({ id: 'ward', trigger: 'enter_D', waves: [[
    { type: 'bulwark', pos: [-27.3, 0, -86.9] }, { type: 'wasp', pos: [-28.8, 3.2, -83.95] }, { type: 'wasp', pos: [-27.5, 3.25, -75.95] },
  ]] });
  D.triggers.push({ id: 'enter_D', min: [-33, 0, -93], max: [-21, 7, -69], once: true });
  D.triggers.push({ id: 'theatre', min: [-46, 0, -93], max: [-33.44, 7, -69], once: true });
  D.waves.push({ id: 'theatreW', trigger: 'theatre', onDone: 'theatre_done', waves: [
    [{ type: 'wasp', pos: [-37.9, 4.15, -74.7] }, { type: 'wasp', pos: [-38.2, 4.32, -87.4] }, { type: 'wasp', pos: [-44.1, 3.82, -89.9] }],
    [{ type: 'bulwark', pos: [-41.85, deckY, -88.4] }, { type: 'wasp', pos: [-36.1, 4.1, -76.9] }, { type: 'wasp', pos: [-35.9, 4.02, -85.5] }],
  ] });
  const canisters: V3[] = [[-33.93, 0, -77.43], [-45.17, deckY, -90.92]];
  D.canisters.push(...canisters);
  for (const [x, y, z] of canisters) b.floorInset([x - 0.33, z - 0.33], [x + 0.33, z + 0.33], y + 0.014, 'hazard', null);

  // A flush service hatch gives Halversen access to the concealed maintenance passage.
  D.fracts.push({ id: 'S2grate', min: [-28.1, 0, -93.30], max: [-25.9, 2.3, -93.05], kind: 'panel', hp: 30, secret: 'S2' });
  b.box([-28.1, -0.25, -94.03], [-25.9, 0, -92.999], 'steel');
  b.room([-29.5, 0, -99], [-24.5, 2.6, -94], { wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ribs: 0, stains: 3, open: [{ wall: 's', c: -27, w: 2.2, h: 2.3 }] });
  b.box([-27.6, 0, -98.6], [-26.4, 0.9, -97.4], 'steel', true, 0.05);
  D.pickups.push({ kind: 'lance', pos: [-27, 1.25, -98], flag: 'S2' });
  D.triggers.push({ id: 'secret_S2', min: [-29.5, 0, -99], max: [-24.5, 2.6, -94.5], once: true });
  b.bulb(-27, 2.3, -98.98, Math.PI, { intensity: 8, dist: 5 });
  wallScreen(b, -29.48, 1.4, -96.4, EAST, 'note', 0.6);
}
