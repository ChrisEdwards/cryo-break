import { hullMonitor } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import type { FoliagePlanting } from '../../render/foliage';
import { makeRng } from '../../render/materials/noise';
import { at, cbox, cyl, rod, taper, torus } from '../../render/models';
import { lightBar, rail } from './fixtures';
import { TOWER_TRANSFER, TOWER_SHUTTER } from './tower-layout';
import { slabGeometry } from '../shared/blockout';
import { NURSERY_HATCH, NURSERY_SILL, NURSERY_X, NURSERY_Z } from './layout';
import {
  BAY, BAY_PLAN, CHILLER, GALLERY, GALLERY_PLAN, LANE, LANE_PLAN, NURSERY_COOLANT, NURSERY_CRAWLERS, NURSERY_FLOOR, NURSERY_PLAN, nurseryPoint, onPlan, RAMPS,
} from './nursery-layout';

export const NURSERY = 'propagation-nursery';
export const NURSERY_RELEASE = 'nursery-isolation-released';
export const NURSERY_CLEAR = 'nursery-cleared';
export const TOWER_SILL = NURSERY_SILL - 0.14;
export const TOWER_X = NURSERY_X + 19.25, TOWER_Z = NURSERY_Z + 2.98;
export const TOWER_OPENING = { w: 3.22, h: 2.77 };
const TEAL = 0x75dacf, WORK = 0xffbc7d, COOLANT = 0x8cf4ff;
/** A shallow vault over the bay. It leaves room to jump from a railing anywhere, and stays far under the Tower Hall's. */
const roof = (x: number, z: number) => NURSERY_FLOOR + 5.25
  + Math.max(0, 1 - Math.abs(x - NURSERY_X - 10) / 12) * 1.5
  + Math.max(0, 1 - Math.abs(z - NURSERY_Z + 5) / 9) * 0.5;

export function buildNursery(b: LevelBuilder) { b.claim(NURSERY, () => build(b)); }

function build(b: LevelBuilder) {
  const p = nurseryPoint;
  const plan = onPlan(NURSERY_PLAN);
  b.data.zones.push({
    id: NURSERY, name: 'PROPAGATION NURSERY', min: p(-4.8, BAY - 0.6, -28.6), max: p(24.2, 8, 6.2), plan,
    checkpoint: p(1.4, GALLERY, 0), yaw: -Math.PI / 2, sees: [`nursery-intake@${NURSERY_HATCH}`, 'quarantine-lock', `${TOWER_TRANSFER}@${TOWER_SHUTTER}`],
    reverb: 'hall', fog: 0x1a3031, fogDensity: 0.018, sky: 0xadd6d9, ground: 0x4b4032, exposure: 1.13, amb: 0.52, cold: 1,
  });
  b.shell(plan, NURSERY_FLOOR, {
    wall: 'concrete', floor: 'concrete', ceil: 'hullDark', ceilAt: roof, concave: true, noFloor: true,
    panels: ['paintTeal', 'gunmetal', 'concrete', 'steel'], trimMat: 'gunmetal', wainscot: 'copper2',
    ribs: 3.4, res: 0.75, stains: 26, open: [
      { at: [NURSERY_X, NURSERY_Z], w: 2.76, h: 2.66, y0: GALLERY },
      { at: [TOWER_X, TOWER_Z], ...TOWER_OPENING, y0: TOWER_SILL - NURSERY_FLOOR },
    ],
  });
  for (const z of [-25.4, -19.6, -8.6, -2.2, 4.2]) {
    b.ceilingRib(roof, [NURSERY_X + (z < -15 ? -4.4 : 0.1), NURSERY_Z + z], [NURSERY_X + (z < -15 ? 22.5 : 19.1), NURSERY_Z + z], 0.34, 0.42, 'gunmetal', 1.6);
  }

  // The deck, with the bay cut out of it. The slab's own edge is the bay's retaining wall.
  const bay = onPlan(BAY_PLAN);
  b.solid('concrete', slabGeometry(plan, NURSERY_FLOOR, 2, [bay]));
  b.solid('deckPaint', slabGeometry(onPlan([[4.4, 5.7], [15.4, 5.7], [15.4, -14.2], [4.4, -14.2]]), NURSERY_FLOOR + BAY, 0.4));
  b.solid('grate', slabGeometry(onPlan(GALLERY_PLAN), NURSERY_FLOOR + GALLERY, GALLERY));
  b.solid('deckPaint', slabGeometry(onPlan(LANE_PLAN), NURSERY_FLOOR + LANE, LANE));
  for (const { low, high, width } of Object.values(RAMPS)) b.ramp(low, high, width, 'deckPaint', 0.23, false);
  b.physics.fillUnderRamp(RAMPS.entry.low, RAMPS.entry.high, RAMPS.entry.width);
  b.box(p(18.1, LANE - 0.2, 1.2), p(19.27, LANE + 0.012, 4.76), 'grate');

  const railing = (points: V3[]) => { for (let i = 1; i < points.length; i++) rail(b, points[i - 1]!, points[i]!); };
  // Both ramp rails stop short of the foot, so a tight turn doesn't catch on them.
  railing([p(10, BAY + (GALLERY - BAY) / 6.4, -1.78), p(4.6, GALLERY, -1.78), p(4.5, GALLERY, -12), p(4.5, 0.24, -14.4)]);
  railing([p(4.6, GALLERY, 1.83), p(10.9, GALLERY, 1.83), p(10.9, GALLERY, 2.5)]);
  railing([p(7.5, 0, -13), p(7.5, 0, -8.5), p(10.1, 0, -8.5), p(10.1, 0, -14)]);
  // The end post covers the end of the bay and leaves room for its plate clear of the wall trim.
  railing([p(15.3, 0, -14), p(15.3, 0, -13.4), p(15.3, LANE, -9.5), p(15.3, LANE, 5.7)]);

  // Working floor: drains under the trays, mats where people stood, and a marked trolley lane from door to door.
  const inset = (x0: number, z0: number, x1: number, z1: number, y: number, mat: 'grate' | 'hazard' | 'rubberTile' | 'deckPaint') =>
    b.floorInset([NURSERY_X + x0, NURSERY_Z + z0], [NURSERY_X + x1, NURSERY_Z + z1], NURSERY_FLOOR + y, mat, mat === 'hazard' ? null : 'steel');
  inset(4.25, -1.6, 4.5, 1.6, GALLERY, 'hazard');
  inset(10.4, -14.9, 15, -14.6, 0, 'hazard');
  inset(4.7, -13.8, 7.3, -13.5, 0, 'hazard');
  inset(17.7, 1.3, 17.95, 4.66, LANE, 'hazard');
  inset(11.6, -7.4, 12.1, 5.1, BAY, 'grate');
  inset(5.1, -6.9, 11.3, -6.4, BAY, 'grate');
  inset(-2.9, -22.7, 13.2, -22.2, 0, 'grate');
  inset(3.0, -19.1, 7.1, -18.3, 0, 'rubberTile');
  inset(9.3, -18.5, 12.8, -17.7, 0, 'rubberTile');
  inset(19.6, -24.4, 23.1, -17.4, 0, 'grate');
  inset(2.5, -17.0, 16.2, -15.6, 0, 'deckPaint');

  // Every tray in one half of the room shares its batches.
  const crops: FoliagePlanting[] = [];
  // Seedlings sort by age: the youngest in the sheltered bay, the rest in rows across the north deck.
  growBench(b, crops, 7.9, BAY, -4.5, 3.3, 1.5, 121);
  growBench(b, crops, 13.1, BAY, 4.5, 3.2, 1.4, 384);
  growBench(b, crops, 8.8, 0, -10.1, 2.0, 1.3, 662);
  for (const [x, z, w, seed] of [[-1.3, -20.4, 3.2, 220], [5.0, -20.2, 3.9, 417], [11.0, -19.6, 3.4, 538], [-0.4, -24.9, 3.2, 733], [4.9, -25.4, 3.9, 846], [11.0, -25.6, 3.6, 907]] as const) {
    growBench(b, crops, x, 0, z, w, 1.5, seed);
  }
  chiller(b, [CHILLER[0], CHILLER[1], CHILLER[2], CHILLER[3]], 0, 'x', 51);
  chiller(b, [5.0, 4.3, 10.8, 5.8], GALLERY, 'z', 87);
  trayLine(b, crops);
  const north = (c: FoliagePlanting) => c.pos[2] < NURSERY_Z - 13;
  b.foliage({ pos: p(9, 1, -4), plantings: crops.filter((c) => !north(c)), frozen: true, wind: [0, 0] });
  b.foliage({ pos: p(6, 1, -21), plantings: crops.filter(north), frozen: true, wind: [0, 0] });

  for (const [x, y, z] of [[2.92, 3.48, -1.08], [2.92, 3.48, 1.08], [18.64, 3.79, 1.89], [18.64, 3.79, 4.06], [16.2, 3.6, -11.2], [18.3, 3.6, -11.2]]) {
    b.pipe(p(x!, y!, z!), [NURSERY_X + x!, roof(NURSERY_X + x!, NURSERY_Z + z!), NURSERY_Z + z!], 0.037, 'steel');
  }
  for (const x of [10.56, 11.43]) b.geo('steel', rod(p(x, 2.41, -19.62), p(x, 2.71, -19.62), 0.024, 8));
  buildReturnHeader(b, -21.2);
  for (const can of NURSERY_COOLANT) coolantStand(b, can);
  for (const [x, y, z] of NURSERY_CRAWLERS) {
    // Flush inductive service pads show where the maintenance robots were parked.
    const floor = y - 0.03;
    b.geo('gunmetal', at(cbox(1.34, 0.024, 1.12, 0.012), x, floor + 0.008, z));
    for (const dz of [-0.36, 0.36]) {
      b.geo('steel~c', at(cbox(1.15, 0.013, 0.11, 0.006), x + 0.01, floor + 0.028, z + dz));
      b.glow(at(cbox(0.23, 0.014, 0.022, 0.006), x - 0.48, floor + 0.036, z + dz), TEAL, 1.4);
    }
  }
  b.data.canisters.push(...NURSERY_COOLANT);
  b.data.pickups.push({ kind: 'cells', pos: p(22.4, 0.31, -25.0), amount: 20 }, { kind: 'cells', pos: p(-3.5, 0.31, -17.6), amount: 12 });
  hullMonitor(b, ...p(17.3, 2.5, 5.98), Math.PI, 0.96, 'DECK 3', { conduit: 0.95 });
  b.data.sounds.push({ kind: 'ice', pos: p(8.6, 1.4, -5.4) }, { kind: 'ice', pos: p(6.0, 2.6, -24.0) });

  // Cool over the crops. Warm light marks the way: down the ramp, up to the north deck, and the lane to the shutter.
  for (const [x, y, z, length, color, power, reach, yaw] of [
    [1.3, 4.0, 0, 1.8, TEAL, 40, 10, 1], [2.3, 4.0, -9.4, 2.4, TEAL, 40, 11, 1],
    [12.9, 4.4, -0.5, 2.8, WORK, 95, 13, 1], [7.6, 4.2, -5.2, 2.6, TEAL, 62, 11, 0],
    [12.7, 4.3, -13.6, 2.8, WORK, 72, 12, 0], [4.2, 4.1, -18.2, 2.8, TEAL, 84, 13, 0],
    [9.6, 4.1, -23.4, 2.8, TEAL, 88, 13, 0], [21.6, 4.0, -20.9, 2.4, WORK, 66, 11, 1],
    [17.3, 4.1, -7.6, 2.6, TEAL, 46, 11, 1], [17.3, 4.1, 2.98, 2.8, WORK, 84, 11, 1],
  ] as const) {
    lightBar(b, p(x, y, z), length, color, power, reach, yaw ? Math.PI / 2 : 0, true);
    for (const d of [-0.59, 0.59]) {
      const [px, pz] = yaw ? [x, z + d] : [x + d, z];
      b.pipe(p(px, y + 0.05, pz), [NURSERY_X + px, roof(NURSERY_X + px, NURSERY_Z + pz), NURSERY_Z + pz], 0.024, 'steel');
    }
  }

  const { w, h } = TOWER_OPENING;
  b.doorFrame([TOWER_X - 0.12, TOWER_SILL, TOWER_Z], 'z', w, h, TEAL, 2.7);
  b.data.doors.push({ id: TOWER_SHUTTER, pos: [TOWER_X, TOWER_SILL + h / 2, TOWER_Z],
    size: [0.22, h, w], axis: 'z', lockedUntil: NURSERY_CLEAR, openOn: NURSERY_CLEAR });
}

/** A run of vernalisation cabinets: seed trays chilled behind frosted doors. `face` is the axis their doors look along. */
function chiller(b: LevelBuilder, [x0, z0, x1, z1]: [number, number, number, number], base: number, face: 'x' | 'z', seed: number) {
  const p = nurseryPoint, rnd = makeRng(seed), H = 2.5;
  const along = face === 'x' ? z1 - z0 : x1 - x0, deep = face === 'x' ? x1 - x0 : z1 - z0;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, yaw = face === 'x' ? Math.PI / 2 : 0;
  // s along the run, d out of the face
  const put = (g: ReturnType<typeof cbox>, s: number, y: number, d: number) => {
    const [x, , z] = face === 'x' ? p(cx + d, 0, cz - s) : p(cx + s, 0, cz + d);
    return at(g, x, NURSERY_FLOOR + base + y, z, 0, yaw);
  };
  b.physics_box(p(cx, base + H / 2, cz), [(x1 - x0) / 2, H / 2, (z1 - z0) / 2]);
  b.geo('gunmetal', put(cbox(along, 0.16, deep - 0.12, 0.03), 0, 0.08, 0));
  b.geo('hull', put(cbox(along - 0.04, 0.34, deep - 0.06, 0.07), 0, H - 0.17, 0));
  b.geo('paintTeal', put(cbox(along - 0.06, H - 0.5, deep - 0.42, 0.04), 0, 0.16 + (H - 0.5) / 2, 0));
  const count = Math.round(along / 1.24), step = along / count;
  for (const side of face === 'x' ? [-1, 1] : [-1]) for (let i = 0; i < count; i++) {
    const s = (i + 0.5 - count / 2) * step, front = side * deep / 2, lit = rnd() > 0.4;
    for (const edge of [-1, 1]) b.geo('steel~c', put(cbox(0.09, H - 0.5, 0.2, 0.025), s + edge * (step / 2 - 0.05), 0.16 + (H - 0.5) / 2, front - side * 0.11));
    for (const shelf of [0.42, 0.95, 1.48]) {
      b.geo('steel', put(cbox(step - 0.2, 0.035, 0.19, 0.01), s, shelf, front - side * 0.13));
      b.geo('rubberTile', put(cbox(step - 0.28, 0.09, 0.15, 0.02), s, shelf + 0.065, front - side * 0.13));
      b.geo('ice', put(cbox(step - 0.32, 0.03 + rnd() * 0.03, 0.12, 0.012), s, shelf + 0.125, front - side * 0.13));
    }
    b.geo('glass', put(cbox(step - 0.2, 1.66, 0.02, 0.008), s, 1.13, front - side * 0.025));
    b.geo('gunmetal', put(cbox(0.035, 0.62, 0.05, 0.014), s + step * 0.36, 1.16, front + side * 0.02));
    b.geo('gunmetal', put(cbox(step - 0.24, 0.15, 0.03, 0.01), s, H - 0.19, front - side * 0.015));
    b.glow(put(cbox(0.2, 0.035, 0.012, 0.004), s - step * 0.2, H - 0.19, front + side * 0.006), lit ? TEAL : WORK, lit ? 2.2 : 1.3);
    for (let k = 0; k < 4; k++) {
      const len = 0.06 + rnd() * 0.2;
      b.geo('ice', put(cyl(0.004, len, 5, 0.016), s + (rnd() - 0.5) * (step - 0.3), H - 0.35 - len / 2, front + side * 0.01));
    }
  }
  // Coolant risers and a vented condenser on the roof.
  for (const s of [-along * 0.3, along * 0.24]) {
    b.geo('steel', put(cbox(1.02, 0.28, deep * 0.62, 0.05), s, H + 0.14, 0));
    for (let k = 0; k < 6; k++) b.geo('gunmetal', put(cbox(0.08, 0.03, deep * 0.54, 0.008), s - 0.36 + k * 0.145, H + 0.295, 0));
  }
  for (const d of [-0.14, 0.1]) {
    const [x, , z] = face === 'x' ? p(cx + d, 0, cz) : p(cx, 0, cz + d);
    b.pipe([x, NURSERY_FLOOR + base + H, z], [x, roof(x, z), z], d < 0 ? 0.075 : 0.05, 'copper2');
  }
}

/** A tray of seedlings in rows, none of them quite straight. */
function sow(crops: FoliagePlanting[], [x, y, z]: V3, [w, d]: [number, number], [columns, rows]: [number, number], height: number, seed: number) {
  const rnd = makeRng(seed), loose = () => (rnd() - 0.5) * 0.48;
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    crops.push({
      species: 'seedlings', pos: [x + ((i + 0.5 + loose()) / columns - 0.5) * w, y, z + ((j + 0.5 + loose()) / rows - 0.5) * d],
      height: height * (0.8 + rnd() * 0.4), yaw: rnd() * Math.PI * 2, seed: Math.floor(rnd() * 2 ** 32),
    });
  }
}

/** The overhead tray line carried seedlings from the intake to the tower bays. Its stopped carriers point the way. */
function trayLine(b: LevelBuilder, crops: FoliagePlanting[]) {
  const p = nurseryPoint, Y = 4.05;
  const path = [[2.3, -2.2], [2.3, -13.6], [5.2, -16.6], [14.2, -16.6], [17.3, -13.4], [17.3, 1.0]] as const;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1]!, [bx, bz] = path[i]!, run = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
    const mid = p((ax + bx) / 2, Y, (az + bz) / 2);
    b.geo('steel~c', at(cbox(run + 0.1, 0.2, 0.05, 0.01), ...mid, 0, yaw));
    for (const dy of [-0.1, 0.1]) b.geo('steel', at(cbox(run + 0.12, 0.035, 0.17, 0.01), mid[0], mid[1] + dy, mid[2], 0, yaw));
    for (let s = 1.1; s < run; s += 3.2) {
      const x = ax + (bx - ax) * s / run, z = az + (bz - az) * s / run, [wx, , wz] = p(x, 0, z);
      b.geo('gunmetal', rod(p(x, Y + 0.1, z), [wx, roof(wx, wz), wz], 0.034, 8));
      b.geo('gunmetal', at(cbox(0.24, 0.07, 0.24, 0.02), wx, NURSERY_FLOOR + Y + 0.14, wz));
    }
  }
  for (const [x, z, yaw, seed] of [[2.3, -6.2, 0, 11], [8.2, -16.6, 1, 23], [11.6, -16.6, 1, 37], [17.3, -10.4, 0, 41], [17.3, -4.4, 0, 59]] as const) {
    const turn = yaw ? 0 : Math.PI / 2, part = (g: ReturnType<typeof cbox>, s: number, y: number, d: number) =>
      at(g, ...(yaw ? p(x + s, y, z + d) : p(x + d, y, z - s)), 0, turn);
    b.geo('gunmetal', part(cbox(0.34, 0.2, 0.24, 0.04), 0, Y - 0.2, 0));
    for (const s of [-0.48, 0.48]) b.geo('steel', part(cbox(0.035, 0.62, 0.035, 0.008), s, Y - 0.62, 0));
    b.geo('steel', part(cbox(1.02, 0.045, 0.06, 0.01), 0, Y - 0.31, 0));
    b.geo('paintCream', part(cbox(1.12, 0.1, 0.58, 0.03), 0, Y - 0.95, 0));
    b.geo('ice', part(cbox(1.0, 0.03, 0.47, 0.012), 0, Y - 0.9, 0));
    sow(crops, p(x, Y - 0.89, z), yaw ? [0.86, 0.34] : [0.34, 0.86], yaw ? [4, 2] : [2, 4], 0.2, seed);
  }
}

function growBench(b: LevelBuilder, crops: FoliagePlanting[], x: number, base: number, z: number, w: number, d: number, seed: number) {
  const p = (dx: number, y: number, dz: number) => nurseryPoint(x + dx, base + y, z + dz);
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
    sow(crops, p(tx, trayY + 0.061, 0), [interval - 0.22, d - 0.34], [2, 4], 0.17 + rnd() * 0.09, seed + i * 9);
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

/** `dz` moves it from the wall line it was drawn against. */
function buildReturnHeader(b: LevelBuilder, dz: number) {
  const p = (x: number, y: number, z: number) => nurseryPoint(x, y, z + dz);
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
