import { hullMonitor } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { makeRng } from '../../render/materials/noise';
import { at, cbox, cyl, rod, taper, torus } from '../../render/models';
import { lightBar, rail } from './fixtures';
import { TOWER_TRANSFER, TOWER_SHUTTER } from './tower-layout';
import { NURSERY_HATCH, NURSERY_SILL, NURSERY_X, NURSERY_Z } from './layout';

export const NURSERY = 'propagation-nursery';
export const NURSERY_RELEASE = 'nursery-isolation-released';
export const NURSERY_CLEAR = 'nursery-cleared';
export const TOWER_SILL = NURSERY_SILL - 0.14;
export const TOWER_X = NURSERY_X + 19.25, TOWER_Z = NURSERY_Z + 2.98;
export const TOWER_OPENING = { w: 3.22, h: 2.77 };
export const NURSERY_FLOOR = NURSERY_SILL - 0.72;
const TEAL = 0x75dacf, WORK = 0xffbc7d, COOLANT = 0x8cf4ff;
const ENTRY_RAMP = [2.05, 6.0] as const;
const EXIT_RAMP = [14.45, 17.9] as const;
export const nurseryPoint = (x: number, y: number, z: number): V3 => [NURSERY_X + x, NURSERY_FLOOR + y, NURSERY_Z + z];
export const NURSERY_COOLANT = [nurseryPoint(8.18, 0.14, -1.07), nurseryPoint(13.89, 0.14, -1.02)];
export const NURSERY_CRAWLERS = [nurseryPoint(9.86, 0.03, 0.60), nurseryPoint(14.20, 0.03, 2.72)];
const roof = (x: number, z: number) => NURSERY_FLOOR + 4.35
  + Math.max(0, 1.84 - Math.abs(z - NURSERY_Z + 2.0) * 0.30)
  - Math.max(0, 4.5 - (x - NURSERY_X)) * 0.27;

export function buildNursery(b: LevelBuilder) {
  const p = nurseryPoint;
  b.data.zones.push({
    id: NURSERY, name: 'PROPAGATION NURSERY', min: p(0, -0.6, -7.65), max: p(19.6, 7, 6.42),
    checkpoint: p(1.4, 0.72, 0), yaw: -Math.PI / 2, sees: [`nursery-intake@${NURSERY_HATCH}`, 'quarantine-lock', `${TOWER_TRANSFER}@${TOWER_SHUTTER}`],
    reverb: 'hall', fog: 0x1a3031, fogDensity: 0.022, sky: 0xadd6d9, ground: 0x4b4032, exposure: 1.13, amb: 0.52, cold: 1,
  });
  const poly: [number, number][] = [
    [0, -2.0], [2.9, -2.0], [5.0, -5.7], [9.3, -7.25], [15.0, -7.25],
    [19.25, -3.5], [19.25, 5.28], [16.1, 6.38], [10.3, 6.0], [6.12, 4.58], [2.95, 2.22], [0, 2.22],
  ];
  b.shell(poly.map(([x, z]) => [NURSERY_X + x, NURSERY_Z + z]), NURSERY_FLOOR, {
    wall: 'concrete', floor: 'concrete', ceil: 'hullDark', ceilAt: roof, concave: true,
    panels: ['paintTeal', 'gunmetal', 'concrete', 'steel'], trimMat: 'gunmetal', wainscot: 'copper2',
    ribs: 3.4, res: 0.58, stains: 22, open: [
      { at: [NURSERY_X, NURSERY_Z], w: 2.76, h: 2.66, y0: 0.72 },
      { at: [TOWER_X, TOWER_Z], ...TOWER_OPENING, y0: TOWER_SILL - NURSERY_FLOOR },
    ],
  });

  // Trolley loading and distribution stay above the wet deck. Their inclines meet the deck at grade.
  b.box(p(-0.14, 0.43, -1.73), p(ENTRY_RAMP[0] + 0.025, 0.72, 1.73), 'deckPaint');
  b.ramp(p(ENTRY_RAMP[1], 0, 0), p(ENTRY_RAMP[0], 0.72, 0), 3.46, 'deckPaint', 0.21, false);
  for (const z of [-1.73, 1.73]) rail(b, p(ENTRY_RAMP[0], 0.72, z), p(ENTRY_RAMP[1], 0, z));
  b.ramp(p(EXIT_RAMP[0], 0, 2.98), p(EXIT_RAMP[1], 0.58, 2.98), 3.56, 'deckPaint', 0.23, false);
  b.box(p(EXIT_RAMP[1] - 0.018, 0.33, 1.20), p(19.27, 0.58, 4.76), 'grate');
  for (const z of [1.2, 4.76]) rail(b, p(EXIT_RAMP[0], 0, z), p(EXIT_RAMP[1], 0.58, z));
  b.floorInset([NURSERY_X + 6.04, NURSERY_Z - 1.6], [NURSERY_X + 6.34, NURSERY_Z + 1.6], NURSERY_FLOOR, 'hazard', null);
  b.floorInset([NURSERY_X + 17.94, NURSERY_Z + 1.27], [NURSERY_X + 18.20, NURSERY_Z + 4.70], NURSERY_FLOOR + 0.58, 'hazard', null);
  b.floorInset([NURSERY_X + 6.38, NURSERY_Z - 0.39], [NURSERY_X + 14.96, NURSERY_Z + 0.04], NURSERY_FLOOR, 'grate');
  b.floorInset([NURSERY_X + 9.12, NURSERY_Z - 2.37], [NURSERY_X + 9.47, NURSERY_Z - 0.54], NURSERY_FLOOR, 'grate');
  b.floorInset([NURSERY_X + 5.25, NURSERY_Z - 4.98], [NURSERY_X + 12.30, NURSERY_Z - 4.62], NURSERY_FLOOR, 'grate');
  b.floorInset([NURSERY_X + 7.20, NURSERY_Z + 1.57], [NURSERY_X + 12.7, NURSERY_Z + 1.72], NURSERY_FLOOR, 'deckPaint', null);

  growBench(b, 7.25, -3.15, 3.20, 1.53, 121);
  growBench(b, 12.04, -3.40, 3.88, 1.58, 220);
  growBench(b, 13.36, -5.70, 2.72, 1.47, 417);
  growBench(b, 9.58, 3.72, 3.21, 1.38, 384);
  growBench(b, 13.10, 4.89, 2.33, 1.24, 662);
  // Plate brackets share the trolley lintel and dead grow-light rigs.
  for (const [x, y, z] of [[2.92, 3.48, -1.08], [2.92, 3.48, 1.08], [18.64, 3.79, 1.89], [18.64, 3.79, 4.06]]) {
    b.pipe(p(x, y, z), [NURSERY_X + x, roof(NURSERY_X + x, NURSERY_Z + z), NURSERY_Z + z], 0.037, 'steel');
  }
  for (const x of [11.31, 12.18]) b.geo('steel', rod(p(x, 2.41, -3.42), p(x, 2.71, -3.42), 0.024, 8));
  buildReturnHeader(b);
  for (const can of NURSERY_COOLANT) coolantStand(b, can);
  for (const [x, , z] of NURSERY_CRAWLERS) {
    // Flush inductive service pads show where the maintenance robots were parked.
    b.geo('gunmetal', at(cbox(1.34, 0.024, 1.12, 0.012), x, NURSERY_FLOOR + 0.008, z));
    for (const dz of [-0.36, 0.36]) {
      b.geo('steel~c', at(cbox(1.15, 0.013, 0.11, 0.006), x + 0.01, NURSERY_FLOOR + 0.028, z + dz));
      b.glow(at(cbox(0.23, 0.014, 0.022, 0.006), x - 0.48, NURSERY_FLOOR + 0.036, z + dz), TEAL, 1.4);
    }
  }
  b.data.canisters.push(...NURSERY_COOLANT);
  b.data.pickups.push({ kind: 'cells', pos: p(13.58, 0.31, 3.42), amount: 20 });
  hullMonitor(b, ...p(16.19, 2.14, 6.30), Math.PI, 0.96, 'DECK 3', { conduit: 0.95 });
  b.data.sounds.push({ kind: 'ice', pos: p(12.6, 2.58, -4.18) });

  for (const [x, y, z, length, color, power] of [
    [1.05, 3.67, 0, 1.62, TEAL, 32],
    [5.21, 3.95, 0.02, 2.4, TEAL, 52],
    [11.15, 3.23, 4.21, 2.47, WORK, 65],
    [12.20, 3.47, -5.55, 2.53, TEAL, 38],
    [17.57, 4.10, 2.98, 2.64, TEAL, 71],
  ]) {
    lightBar(b, p(x, y, z), length, color, power, 10, Math.PI / 2);
    for (const dz of [-0.59, 0.59]) {
      const top = roof(NURSERY_X + x, NURSERY_Z + z + dz);
      if (top > NURSERY_FLOOR + y + 0.08) b.pipe(p(x, y + 0.05, z + dz), [NURSERY_X + x, top, NURSERY_Z + z + dz], 0.024, 'steel');
    }
  }

  const { w, h } = TOWER_OPENING;
  b.doorFrame([TOWER_X - 0.12, TOWER_SILL, TOWER_Z], 'z', w, h, TEAL, 2.7);
  b.data.doors.push({ id: TOWER_SHUTTER, pos: [TOWER_X, TOWER_SILL + h / 2, TOWER_Z],
    size: [0.22, h, w], axis: 'z', lockedUntil: NURSERY_CLEAR, openOn: NURSERY_CLEAR });
}

function growBench(b: LevelBuilder, x: number, z: number, w: number, d: number, seed: number) {
  const p = (dx: number, y: number, dz: number) => nurseryPoint(x + dx, y, z + dz);
  const rnd = makeRng(seed);
  const trayY = 0.88, lampY = 2.38;
  b.geo('steel~c', at(taper(w - 0.10, 0.24, d - 0.17, w, d, 0.055), ...p(0, 0.67, 0)));
  b.physics_box(p(0, 0.47, 0), [w / 2, 0.47, d / 2]);
  for (const sx of [-1, 1]) {
    const edge = sx * (w / 2 - 0.18);
    for (const sz of [-1, 1]) {
      b.geo('gunmetal', rod(p(edge, 0.06, sz * (d / 2 - 0.12)), p(edge * 0.89, 0.7, sz * (d / 2 - 0.24)), 0.056, 8));
      b.geo('rubber', at(cbox(0.18, 0.088, 0.21, 0.036), ...p(edge, 0.047, sz * (d / 2 - 0.12))));
    }
    b.geo('steel~c', rod(p(edge, 0.86, -d * 0.45), p(edge, lampY, -d * 0.45), 0.038, 8));
    b.geo('copper2', rod(p(edge, lampY, -d * 0.45), p(edge, lampY, 0), 0.035, 8));
  }
  for (const sz of [-1, 1]) b.geo('paintTeal', at(cbox(w + 0.02, 0.115, 0.07, 0.019), ...p(0, 0.84, d / 2 * sz)));
  b.geo('gunmetal', at(cbox(w - 0.15, 0.135, 0.28, 0.043), ...p(0, lampY, 0)));
  b.geo('hull', at(cbox(w - 0.31, 0.038, 0.175, 0.014), ...p(0, lampY - 0.064, 0)));
  b.geo('pipe', rod(p(-w * 0.42, 0.53, -d * 0.42), p(w * 0.42, 0.53, -d * 0.42), 0.048, 10));
  b.pipe(p(w * 0.42, 0.53, -d * 0.42), p(w * 0.42, 0.08, -d * 0.42), 0.041, 'copper2');

  const trays = Math.floor(w / 0.73), interval = (w - 0.22) / trays;
  for (let i = 0; i < trays; i++) {
    const tx = (i + 0.5 - trays / 2) * interval;
    const yaw = (rnd() - 0.5) * 0.048;
    b.geo(i % 3 === 0 ? 'gunmetal' : 'rubberTile', at(cbox(interval - 0.036, 0.092, d - 0.14, 0.024), ...p(tx, trayY, 0), 0, yaw));
    b.geo(i % 3 === 1 ? 'steel~c' : 'ice', at(cbox(interval - 0.114, 0.026, d - 0.26, 0.012), ...p(tx, trayY + 0.046, 0), 0, yaw));
    for (const dz of [-1, -0.5, 0, 0.5, 1]) {
      b.geo('rubber', at(cbox(interval - 0.105, 0.018, 0.024, 0.006), ...p(tx, trayY + 0.062, dz * (d - 0.28) / 2), 0, yaw));
    }
    b.geo('paintCream', at(cbox(0.19, 0.061, 0.014, 0.008), ...p(tx + 0.12, trayY + 0.023, d / 2 - 0.046), -0.11, yaw));
    if (i === 1 && seed % 2 === 0) continue; // an empty tray where a batch was pulled
    for (const dx of [-0.103, 0.103]) for (const row of [-3, -1, 1, 3]) {
      const cellZ = row * (d - 0.34) / 8;
      const glazed = rnd() > 0.60;
      b.geo(glazed ? 'ice' : 'rubberTile', at(cyl(0.064, 0.019, 8, 0.086),
        ...p(tx + dx, trayY + 0.061, cellZ), (rnd() - 0.5) * 0.28));
    }
    b.foliage({
      species: 'seedlings', pos: p(tx, trayY + 0.061, 0), size: [interval - 0.22, d - 0.34], layout: [2, 4],
      height: 0.17 + rnd() * 0.09, frozen: true, seed: seed + i * 9, wind: [0, 0],
    });
    const h = 0.07 + rnd() * 0.15;
    b.geo('ice', at(cyl(0.005, h, 6, 0.023), ...p(tx + 0.18, trayY - h / 2 - 0.02, d / 2 - 0.006), 0.16, 0.2, 0.12));
  }
}

function coolantStand(b: LevelBuilder, [x, y, z]: V3) {
  b.geo('gunmetal', at(cyl(0.40, 0.14, 12, 0.44), x, y - 0.07, z));
  b.geo('steel~c', at(torus(0.355, 0.043, 7, 24), x, y - 0.022, z, Math.PI / 2));
  for (const dx of [-0.24, 0.24]) {
    b.geo('copper2', rod([x + dx, y, z - 0.25], [x + dx, y + 0.84, z - 0.33], 0.041, 8));
    b.geo('steel', at(cbox(0.097, 0.039, 0.18, 0.015), x + dx, y + 0.81, z - 0.32));
  }
  b.glow(at(cbox(0.28, 0.021, 0.043, 0.008), x, y - 0.031, z + 0.373), COOLANT, 2.8);
  b.lamp([x, y + 0.22, z + 0.58], COOLANT, 14, 3.8);
}

function buildReturnHeader(b: LevelBuilder) {
  const p = nurseryPoint;
  for (const [y, radius] of [[2.73, 0.19], [3.33, 0.112]]) {
    b.pipe(p(9.28, y, -6.95), p(14.80, y, -6.95), radius, y < 3 ? 'paintTeal' : 'copper2');
    for (const x of [9.63, 11.38, 13.64, 14.57]) {
      b.geo('steel', at(cyl(radius + 0.053, 0.095, 16), ...p(x, y, -6.95), 0, 0, Math.PI / 2));
      b.geo('gunmetal', at(cbox(0.16, 0.73, 0.23, 0.026), ...p(x, y, -7.14)));
    }
  }
  for (const x of [9.65, 14.65]) {
    b.pipe(p(x, 0.19, -6.95), p(x, 2.72, -6.95), 0.12, 'paintTeal');
    b.geo('copper2', at(torus(0.171, 0.021, 8, 22), ...p(x, 1.73, -6.69)));
    b.geo('steel', at(cyl(0.057, 0.28, 10), ...p(x, 1.73, -6.82), Math.PI / 2));
    b.geo('steel', at(cbox(0.29, 0.025, 0.03, 0.006), ...p(x, 1.73, -6.69), 0, 0, 0.56));
  }
  const rnd = makeRng(622);
  for (let i = 0; i < 24; i++) {
    const x = 9.6 + rnd() * 5.0, len = 0.10 + rnd() * 0.39;
    b.geo('ice', at(cyl(0.003, len, 6, 0.018 + len * 0.06), ...p(x, 2.62 - len / 2, -6.85 + rnd() * 0.09), 0.15, 0, 0.1));
  }
  b.waterFlow({ kind: 'mist', from: p(14.1, 0.25, -6.47), to: p(10.77, 0.12, -5.84), width: 1.07, opacity: 0.50, tint: 0xaccdd1 });
}
