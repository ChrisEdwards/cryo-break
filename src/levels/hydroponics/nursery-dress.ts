// The Nursery's look (picture NU1): two frosted barrel vaults on ring frames, sage walls, wet-dark epoxy with drains, and
// bench after bench of seedlings under slim strips. Draws only: nursery.ts keeps every collider.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { FoliagePlanting } from '../../render/foliage';
import { makeRng } from '../../render/materials/noise';
import { frozenSeedlings, TILE, type SeedlingTile } from '../../render/frozen-seedlings';
import type { Outline } from '../shared/blockout';
import { AMBER, bulkhead, COLD, JADE, lowLamp, ROSE } from '../kit/fixtures';
import { deck, floorPlan } from '../kit/floor';
import { fringe, glaze, puddle, rime, skirt } from '../kit/ice';
import { controlBox, fanUnit, nameplate } from '../kit/machines';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { handle, hexBolt, screw } from '../kit/panels';
import { gauge, hose, pipe, support, valve } from '../kit/pipes';
import { barX, box, plate, rib, rod, tube, turn, type V2 } from '../kit/shape';
import { rail, ramp } from '../kit/stairs';
import { SAGE_WALL, walls, type WallStyle } from '../kit/walls';
import { NURSERY_X, NURSERY_Z } from './layout';
import {
  BAY, BAY_PLAN, CHILLER, GALLERY, GALLERY_CHILLER, GALLERY_PLAN, LANE, LANE_PLAN, NURSERY_BENCHES, NURSERY_COOLANT, NURSERY_CRAWLERS, NURSERY_FLOOR, NURSERY_PLAN, nurseryPoint as at, nurseryRoof, onPlan, RAMPS, SPRING, VAULTS,
} from './nursery-layout';
import { facedDrop, gable, hungLight } from './opening-parts';

const FLOOR = 'nursery-floor', BLUE = 0x3fa9ff;
const roofAt = (x: number, z: number) => nurseryRoof(NURSERY_X + x, NURSERY_Z + z) - NURSERY_FLOOR;
/** The strip each bench froze under, in the layout's order. */
const LOTS: { seed: number; rose?: boolean; dark?: boolean }[] = [{ seed: 121, rose: true }, { seed: 384 }, { seed: 662 }, { seed: 220 }, { seed: 417 }, { seed: 538 }, { seed: 733, rose: true }, { seed: 846, dark: true }, { seed: 907 }];
const BENCHES = NURSERY_BENCHES.map(([x, y, z, w, d], i) => ({ x, y, z, w, d, ...LOTS[i]! }));

export function dressNursery(b: LevelBuilder) {
  shell(b);
  floors(b);
  vaults(b);
  services(b);
  const tiles: SeedlingTile[] = [], crops: FoliagePlanting[] = [];
  for (const bench of BENCHES) growBench(b, tiles, crops, bench);
  nurseryRack(b, tiles);
  trayLine(b, tiles, crops);
  const north = (z: number) => z < NURSERY_Z - 13;
  for (const [anchor, mine] of [[at(9, 1, -4), (z: number) => !north(z)], [at(6, 1, -21), north]] as const) {
    b.foliage({ pos: anchor, plantings: crops.filter((c) => mine(c.pos[2])), frozen: true, wind: [0, 0] });
    const { group, update } = frozenSeedlings(tiles.filter((t) => mine(t.pos[2])));
    b.live(group, anchor, update);
  }
  chiller(b, CHILLER, 0, 'x', 51);
  chiller(b, GALLERY_CHILLER, GALLERY, 'z', 87);
  returnHeader(b);
  NURSERY_COOLANT.forEach((c, i) => coolantStand(b, c, i));
  for (const [i, [x, y, z]] of NURSERY_CRAWLERS.entries()) servicePad(b, [x, y - 0.03, z], i);
  lights(b);
}

const wall: WallStyle = { ...SAGE_WALL, pitch: 2.4, frost: 0.2, row: 1.9 };
function shell(b: LevelBuilder) {
  const side = (points: Outline, floor: number, seed: number, openings: { edge: number; along: number; width: number; bottom: number; top: number }[] = []) =>
    walls(b, { outline: onPlan(points), open: true, face: 0, floor: NURSERY_FLOOR + floor, roof: NURSERY_FLOOR + SPRING, style: wall, seed,
      openings: openings.map((o) => ({ ...o, bottom: NURSERY_FLOOR + o.bottom, top: NURSERY_FLOOR + o.top })) });
  side([[11, 6], [2.4, 6], [0, 3.4], [0, -11.5]], GALLERY, 11, [{ edge: 2, along: 3.4, width: 2.76, bottom: GALLERY, top: SPRING }]);
  side(NURSERY_PLAN.slice(0, 9).concat([[19.25, -9.5]]), 0, 23);
  side([[19.25, -9.5], [19.25, 6], [15.2, 6]], LANE, 37, [{ edge: 0, along: 12.48, width: 3.22, bottom: LANE, top: SPRING }]);
  side([[15.2, 6], [11, 6]], 0, 41);
  // Above the springing the end walls follow the vaults. The east end of the first is a daylight panel: eighteen metres of
  // frosted glass that woke the seedlings every morning, with a standby glow left in it.
  gable(b, onPlan(NURSERY_PLAN), NURSERY_FLOOR + SPRING, nurseryRoof, {
    seed: 5, pitch: 1.75, frost: 0.22, color: JADE,
    glass: (edge, u) => edge === 8 ? [0.62, 0.5, 0.66, 0.16, 0.7, 0.62, 0.42, 0.58, 0.3, 0.5][Math.floor(u * 9.99)]! : 0,
  });
}

function floors(b: LevelBuilder) {
  const plan = onPlan(NURSERY_PLAN), P = (points: Outline) => onPlan(points), R = (x0: number, z0: number, x1: number, z1: number): [number, number, number, number] => [NURSERY_X + x0, NURSERY_Z + z0, NURSERY_X + x1, NURSERY_Z + z1];
  floorPlan(b, {
    name: FLOOR, outline: plan, levels: [NURSERY_FLOOR, NURSERY_FLOOR + GALLERY, NURSERY_FLOOR + BAY, NURSERY_FLOOR + LANE], base: 'epoxy',
    zones: [
      { finish: 'composite', shape: { band: [0, 1.05] }, why: 'Cove margin along the walls, where the cabinets stand' },
      { finish: 'grating', shape: { poly: P(GALLERY_PLAN) }, why: 'The loading gallery sheds its drip into the bay' },
      { finish: 'tread', shape: { rect: R(-0.1, -2.1, 4.7, 2.1) }, why: 'Trolleys turn here from the intake' },
      { finish: 'tread', shape: { poly: P(LANE_PLAN) }, why: 'Freight lane: plate for loaded trolleys' },
      { finish: 'grating', shape: { rect: R(18.1, 1.2, 19.3, 4.8) }, why: 'Drip grate at the shutter' },
      { finish: 'drain', shape: { rect: R(11.62, -7.4, 12.06, 5.1) }, alongZ: true, why: 'The bay falls to this drain' },
      { finish: 'drain', shape: { rect: R(5.1, -6.9, 11.3, -6.5) }, why: 'Drip from the bay bench' },
      { finish: 'drain', shape: { rect: R(-3.4, -22.75, 15.6, -22.35) }, why: 'Trench drain between the two rows of benches' },
      { finish: 'plank', shape: { path: P([[2.3, -16.3], [16.4, -16.3], [17.25, -14.6]]), width: 1.5 }, why: 'The trolley lane from the gallery to the freight lane' },
      { finish: 'rubber', shape: { rect: R(3.0, -19.25, 7.1, -18.45) }, why: 'Where someone stood to thin the trays' },
      { finish: 'rubber', shape: { rect: R(9.3, -18.6, 12.8, -17.8) }, why: 'Where someone stood to thin the trays' },
      { finish: 'grating', shape: { rect: R(19.6, -24.4, 23.1, -17.4) }, why: 'The coolant bay drains under its canister' },
    ],
    lines: [P([[1.5, -17.35], [16.9, -17.35]]), P([[4.4, -15.25], [16.2, -15.25]])],
    stencils: [
      { at: [NURSERY_X + 9.6, NURSERY_Z - 16.3], size: [3.4, 0.5], up: [0, -1], text: 'SEEDLINGS · KEEP CLEAR' },
      { at: [NURSERY_X + 17.2, NURSERY_Z - 5.2], size: [2.9, 0.5], up: [0, 1], text: 'TOWER HALL' },
      { at: [NURSERY_X + 20.6, NURSERY_Z - 16.6], size: [2.6, 0.44], up: [0, -1], text: 'COOLANT BAY 2' },
    ],
    traffic: [{ path: P([[1, 0], [11, 0], [13.2, -8], [12.7, -14], [9, -16.3]]), width: 1.2 }, { path: P([[2.3, -2], [2.3, -16], [16.5, -16.3], [17.25, 3]]), width: 1.1 }, { path: P([[1.5, -22.5], [15, -22.5], [15, -16]]), width: 0.8, weight: 0.6 }],
    stain: (x, z, n) => 0.4 * n * Math.max(0, 1 - Math.abs(z - NURSERY_Z + 22.5) / 2.4),
  });
  deck(b, FLOOR, plan, NURSERY_FLOOR, 0.4, [P(BAY_PLAN)]);
  deck(b, FLOOR, P([[4.4, 5.7], [15.4, 5.7], [15.4, -14.2], [4.4, -14.2]]), NURSERY_FLOOR + BAY, 0.3);
  deck(b, FLOOR, P(GALLERY_PLAN), NURSERY_FLOOR + GALLERY, 0.22);
  deck(b, FLOOR, P(LANE_PLAN), NURSERY_FLOOR + LANE, 0.3);
  for (const { low, high, width } of Object.values(RAMPS)) ramp(b, low, high, width, { deck: FLOOR, frost: 0.22 });

  // Every drop is faced and nosed; the bay's walls carry the gallery's edge up without a break.
  const drop = (points: Outline, low: number, high: number, seed: number) => facedDrop(b, onPlan(points), NURSERY_FLOOR + low, NURSERY_FLOOR + high, { seed, paint: 'sageDark', kinds: ['ribbed', 'plain', 'perf', 'ribbed'] });
  drop([[11, 5.5], [11, 1.73]], BAY, GALLERY, 3); drop([[11, 1.73], [4.6, 1.73]], BAY, GALLERY, 31); drop([[15.2, 5.5], [11, 5.5]], BAY, 0, 5);
  drop([[15.2, -9.5], [15.2, 5.5]], BAY, LANE, 9); drop([[10.2, -8.4], [10.2, -13.9]], BAY, 0, 13); drop([[15.2, -13.9], [15.2, -9.5]], BAY, 0, 15);
  drop([[7.4, -8.4], [10.2, -8.4]], BAY, 0, 17); drop([[7.4, -13], [7.4, -8.4]], BAY, 0, 19);
  drop([[4.6, 1.73], [4.6, -12]], BAY, GALLERY, 21); drop([[4.6, -12], [4.6, -13]], BAY, 0, 25);
  // Low hooded strips wash the bay's floor from its own walls.
  for (const [x, z, yaw] of [[4.72, -5.4, Math.PI / 2], [15.1, -3.6, -Math.PI / 2], [15.1, 2.4, -Math.PI / 2], [8.8, -8.3, 0]] as const)
    lowLamp(1.3, { color: JADE, strength: 1.7, wash: [1.1, 0.3], frost: 0.2 }).place(b, at(x, BAY + 0.62, z), yaw);

  const lamps = (every: number, side: 1 | -1) => ({ every, side, glow: { strength: 2.7, frost: 0.15 } });
  rail(b, [at(10, BAY + (GALLERY - BAY) / 6.4, -1.78), at(4.6, GALLERY, -1.78), at(4.5, GALLERY, -12), at(4.5, 0.24, -14.4)], { ice: 0.2, frost: 0.3, post: 'aluminiumDark', lanterns: lamps(4, 1), toe: true });
  rail(b, [at(4.6, GALLERY, 1.83), at(10.9, GALLERY, 1.83), at(10.9, GALLERY, 2.5)], { ice: 0.22, frost: 0.3, post: 'aluminiumDark', lanterns: lamps(3, -1), toe: true });
  rail(b, [at(7.5, 0, -13), at(7.5, 0, -8.5), at(10.1, 0, -8.5), at(10.1, 0, -14)], { ice: 0.18, frost: 0.3, post: 'aluminiumDark' });
  rail(b, [at(15.3, 0, -14), at(15.3, 0, -13.4), at(15.3, LANE, -9.5), at(15.3, LANE, 5.7)], { ice: 0.2, frost: 0.3, post: 'aluminiumDark', lanterns: lamps(4, 1), toe: true });

  // Frost has drifted against the walls, and pooled where the pipes wept.
  const cold = new Part();
  for (const [x0, x1, z] of [[-0.6, 6.4, -28.4], [9.4, 15.6, -28.4]] as const) skirt(cold, x0, x1, 0, z + 0.12, { seed: x0, height: 0.13, reach: 0.34 });
  for (const [rx, rz, x, y, z, s] of [[1.3, 0.8, 12.2, 0, -27.2, 3], [0.8, 0.5, 2.2, 0, -21.9, 4], [0.7, 1.1, 13.9, BAY, -5.4, 5], [0.9, 0.6, 5.9, BAY, -7.1, 6], [0.9, 0.7, 21.2, 0, -15.6, 7], [0.6, 0.4, 14.6, 0, -18.6, 8]] as const) puddle(cold, rx, rz, x, y, z, s);
  cold.place(b, at(0, 0, 0));
}

/** Two barrels side by side on a common girder: flat insulated sheets between ring frames, every joint a flange. It is five
 * metres up, so the shapes are plain and the count of them does the work. */
function vaults(b: LevelBuilder) {
  const p = new Part(), frost = 0.34;
  for (const [i, v] of VAULTS.entries()) {
    const point = (a: number, lift = 0): V2 => [v.z + Math.cos(a) * (v.half - lift), SPRING + Math.sin(a) * (v.rise - lift)], L = v.x1 - v.x0, bays = Math.round(L / 2.4), step = L / bays, n = 13;
    // Dark behind the joints.
    for (let k = 0; k < n; k++) p.mergeAt(sheet('black', L, point(Math.PI * k / n), point(Math.PI * (k + 1) / n), 0, {}), new THREE.Matrix4().makeTranslation(v.x0 + L / 2, 0, 0));
    for (let s = 0; s < bays; s++) for (let k = 0; k < n; k++) {
      const h = hash(i, s, k, 5), lot = (['aluminium', 'galv', 'aluminium', 'tank', 'aluminiumDark'] as const)[Math.floor(h * 5)]!, x = v.x0 + (s + 0.5) * step;
      p.mergeAt(sheet(lot, step - 0.05, point(Math.PI * k / n, 0.05), point(Math.PI * (k + 1) / n, 0.05), 0.03, { frost: frost * pick(0.3, 1.7, i, s, k), shade: pick(0.72, 1.06, i, s, k, 2), slide: [h * 7, h * 13] }), new THREE.Matrix4().makeTranslation(x, 0, 0));
      if (k && k < n - 1 && k % 3 === 1) { const [z, y] = point(Math.PI * k / n, 0.12); p.add('aluminiumDark', box(step, 0.07, 0.1, 0.012, { open: ['+x', '-x'] }).rotateX(-Math.PI * k / n + Math.PI / 2).translate(x, y, z), { frost, slide: true }); }
    }
    const path = Array.from({ length: 27 }, (_, k): V2 => point(Math.PI * k / 26, 0.02)), hat: V2[] = [[-0.2, 0], [0.2, 0], [0.2, 0.03], [0.12, 0.04], [0.12, 0.27], [-0.12, 0.27], [-0.12, 0.04], [-0.2, 0.03]], cap: V2[] = [[-0.15, 0.27], [0.15, 0.27], [0.15, 0.288], [-0.15, 0.288]];
    for (let s = 0; s <= bays; s++) {
      const x = v.x0 + Math.max(0.16, Math.min(L - 0.16, s * step)), coat = { frost, slide: true as const, shade: pick(0.88, 1.06, i, s, 9) };
      p.add('aluminiumDark', rib(path, hat).translate(x, 0, 0), coat); p.add('galv', rib(path, cap).translate(x, 0, 0), coat);
      for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12, [z, y] = point(a, 0.312); for (const e of [-0.09, 0.09]) p.add('stainless', bolt().rotateX(Math.PI / 2 - a + Math.PI).translate(x + e, y, z), { frost }); }
    }
    // Copper in threes and fours up beside the crown.
    const y = SPRING + v.rise * Math.sqrt(1 - (2.3 / v.half) ** 2) - 0.4;
    for (let k = 0; k < 4; k++) p.add(k === 2 ? 'galv' : 'copper', tube([[v.x0 + 0.1, y, v.z + 2.3 + k * 0.075], [v.x1 - 0.1, y, v.z + 2.3 + k * 0.075]], 0.026, 7, { swap: true }), { frost: 0.2, slide: true });
  }
  // The valley girder both vaults spring from.
  const L = 19.25, y = SPRING, D = 0.42, z = -12;
  p.add('aluminiumDark', barX([[-0.3, 0.1], [-0.3, 0], [-0.16, -0.05], [-0.16, -D + 0.05], [-0.26, -D + 0.03], [-0.26, -D], [0.26, -D], [0.26, -D + 0.03], [0.16, -D + 0.05], [0.16, -0.05], [0.3, 0], [0.3, 0.1]], L, { bevel: 0.006 }).translate(0, y, z), { slide: true, frost: 0.3 });
  p.add('aluminium', box(L, 0.012, 0.3, 0.004, { open: ['+y', '+x', '-x'] }).translate(L / 2, y - D - 0.006, z), { slide: true, frost: 0.3 });
  for (let x = 0.5; x < L; x += 1) for (const s of [-1, 1]) {
    p.add('black', plate([[-0.28, -0.09], [0.28, -0.09], [0.34, 0], [0.28, 0.09], [-0.28, 0.09], [-0.34, 0]], 0.004, { c: 0.001 }).rotateY(s > 0 ? 0 : Math.PI).translate(x, y - 0.22, z + s * 0.1655), {});
    p.add('stainless', hexBolt(0.015).rotateX(Math.PI / 2).translate(x, y - D - 0.012, z + s * 0.1), { frost: 0.3 });
  }
  fringe(p, [0.3, y - D, z + 0.26], [L - 0.3, y - D, z + 0.26], { max: 0.5, seed: 4, cover: 0.4 });
  fringe(p, [0.3, y - D, z - 0.26], [L - 0.3, y - D, z - 0.26], { max: 0.42, seed: 9, cover: 0.4 });
  p.place(b, at(0, 0, 0));
}
/** Four-sided stud: overhead, that is all a bolt needs. */
const bolt = () => turn([[0.022, 0], [0.016, 0.018], [0, 0.018]], 4).rotateX(Math.PI / 2);
/** A flat sheet `long` metres along x between two points [z, y] of a vault, facing the room below. */
function sheet(paint: Paint, long: number, [z0, y0]: V2, [z1, y1]: V2, d: number, coat: Parameters<Part['add']>[2]): Part {
  const l = Math.hypot(z1 - z0, y1 - y0), w = l - (d ? 0.025 : 0), ty = (y1 - y0) / l, tz = (z1 - z0) / l;
  const g = d ? plate([[-long / 2, -w / 2], [long / 2, -w / 2], [long / 2, w / 2], [-long / 2, w / 2]], d, { c: 0.01 }) : box(long, w, 0.004, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] });
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, ty, tz), new THREE.Vector3(0, tz, -ty)).setPosition(0, (y0 + y1) / 2, (z0 + z1) / 2);
  return new Part().add(paint, g.applyMatrix4(m), coat);
}
/** Strap and rod, for pipe nobody can reach. */
const sling = (p: Part, [x, y, z]: V3, r: number, up: number) => {
  p.add('steel', rod(0.009, up - r, 5).translate(x, y + r, z), { frost: 0.2 });
  p.add('galv', turn([[r + 0.004, -0.025], [r + 0.012, -0.025], [r + 0.012, 0.025], [r + 0.004, 0.025]], 12).rotateZ(Math.PI / 2).translate(x, y, z), { frost: 0.3 });
};
/** Ladder tray overhead: rails, rungs and a few fat cables. Runs along x. */
function tray(p: Part, x0: number, x1: number, y: number, z: number, w: number, seed: number) {
  const L = x1 - x0;
  for (const s of [-1, 1]) p.add('galv', box(L, 0.07, 0.016, 0.004, { open: ['+x', '-x'] }).translate(x0 + L / 2, y, z + s * w / 2), { slide: true, frost: 0.3 });
  for (let x = x0 + 0.2; x < x1; x += 0.36) p.add('galv', box(0.04, 0.012, w, 0.002, { open: ['+z', '-z', '+y'] }).translate(x, y - 0.03, z), { frost: 0.2 });
  for (let k = 0; k < 6; k++) p.add(k === 2 ? 'jacketGrey' : k === 4 ? 'amber' : 'rubber', tube(Array.from({ length: 25 }, (_, i): V3 => [x0 + L * i / 24, y + 0.005 - (hash(seed, k, i) > 0.86 ? 0.1 : 0), z + (k / 5 - 0.5) * (w - 0.1) + 0.02 * Math.sin(i * 1.3 + k * 2)]), pick(0.013, 0.024, seed, k), 5, { swap: true }), {});
  for (let x = x0 + 1; x < x1; x += 2.4) for (const s of [-1, 1]) p.add('steel', rod(0.007, roofAt(x, z) - y, 5).translate(x, y - 0.03, z + s * (w / 2 + 0.015)), { frost: 0.2 });
}

/** Water, air, power: each runs from one wall to another, above anywhere a jump can take you. */
function services(b: LevelBuilder) {
  const p = new Part(), hang = (line: ReturnType<typeof pipe>, r: number, step: number, from = 1) => { for (let s = from; s < line.length - 0.4; s += step) { const q = line.station(s); if (Math.abs(q.dir[1]) < 0.3) { if (Math.abs(q.dir[0]) > 0.8) sling(p, q.at, r, roofAt(q.at[0], q.at[2]) - q.at[1]); } } };
  const far = { seg: 14, flange: 4.8 };
  // The chilled feed comes in over the hatch and crosses the bay; its return keeps beside it.
  const feed = pipe(p, [[0.1, 5.3, 1.9], [19.15, 5.3, 1.9]], 0.17, { ...far, paint: 'pvcWhite', joint: 'castTeal', frost: 0.35, ice: 0.32, label: { text: 'CHILLED FEED', out: [0, -0.5, -1], every: 6 } });
  const back = pipe(p, [[0.1, 5.02, 2.6], [12.4, 5.02, 2.6], [12.4, 5.02, 4.4], [12.4, 3.6, 4.4], [12.4, 3.6, 5.9]], 0.1, { ...far, paint: 'pvcTeal', joint: 'castGrey', band: 'white', frost: 0.25, ice: 0.22 });
  hang(feed, 0.17, 2.4); hang(back, 0.1, 2.4);
  const main = pipe(p, [[-4.4, 5.2, -15.6], [13.6, 5.2, -15.6], [13.6, 5.2, -17.6], [23.9, 5.2, -17.6]], 0.21, { ...far, paint: 'pvcWhite', joint: 'castTeal', frost: 0.35, ice: 0.36 });
  const cold = pipe(p, [[-4.4, 5.0, -26.2], [16.8, 5.0, -26.2], [16.8, 5.0, -20.9], [23.9, 5.0, -20.9]], 0.12, { ...far, paint: 'pvcTeal', joint: 'castGrey', band: 'white', frost: 0.25, ice: 0.26, label: { text: 'BRINE RETURN', out: [0, -0.5, 1], every: 6 } });
  hang(main, 0.21, 2.4); hang(cold, 0.12, 2.4);
  // A tee drops to every bench on its line: this is what fed the trays.
  for (const { x, z, y, w, d } of BENCHES) {
    const X = x + w / 2 - 0.3, Z = z - d / 2 + 0.02, top = roofAt(X, Z) - 0.5;
    if (y === BAY) continue;
    pipe(p, [[X, top, Z], [X, y + 1.0, Z]], 0.022, { paint: 'copper', flange: 0, frost: 0.2, seg: 6 });
  }
  tray(p, 0.1, 19.1, 4.95, -8.2, 0.42, 4); tray(p, -4.2, 14.8, 5.3, -23.2, 0.34, 14);
  // Extract fans in the west gable, over the way in.
  for (const [x, y, z] of [[0.12, 6.35, -1.2], [0.12, 6.35, -4.8]] as const) p.merge(fanUnit(0.42, 0.2, { paint: 'castWhite', frost: 0.35 }), x, y, z, Math.PI / 2);
  for (const [x, y, z, w, h, yaw, s] of [[2.2, 5.2, -28.2, 1.7, 1.9, 0, 3], [14.2, 5.2, -28.2, 1.4, 1.5, 0, 8], [19.05, 5.2, -8.6, 1.6, 1.7, -Math.PI / 2, 5], [0.2, 5.2, -9.4, 1.4, 1.6, Math.PI / 2, 6], [23.8, 5.2, -16.4, 1.5, 1.8, -Math.PI / 2, 9]] as const) glaze(p, w, h, x, y, z, s, { ry: yaw, thick: 0.6 });
  p.place(b, at(0, 0, 0));
}

/** A bench on welded legs: tank and drip main beneath, plug trays rim to rim, a hooped frame with its strip above. */
function growBench(b: LevelBuilder, tiles: SeedlingTile[], crops: FoliagePlanting[], { x, y, z, w, d, seed, rose, dark }: (typeof BENCHES)[number]) {
  const p = new Part(), rnd = makeRng(seed), frost = 0.22, coat = { slide: true as const, frost }, metal: Paint = 'aluminium', H = 0.83, hw = w / 2, hd = d / 2;
  const legs = w > 3.4 ? [-1, 0, 1] : [-1, 1];
  for (const sx of legs) for (const sz of [-1, 1]) {
    const lx = sx * (hw - 0.14), lz = sz * (hd - 0.1);
    p.add(metal, box(0.075, H - 0.02, 0.075, 0.008, { open: ['-y', '+y'] }).translate(lx, H / 2, lz), coat);
    p.add('castGrey', box(0.17, 0.018, 0.17, 0.005, { open: ['-y'] }).translate(lx, 0.009, lz), { frost: 0.4 });
    p.add('castGrey', box(0.1, 0.06, 0.1, 0.012, { open: ['-y'] }).translate(lx, 0.045, lz), { frost: 0.4 });
    if (sx) p.add(metal, plate([[0, 0], [0.24, 0.24], [0.24, 0.3], [0, 0.06]], 0.03, { back: true }).rotateY(sx > 0 ? Math.PI : 0).translate(lx - sx * 0.036, H - 0.33, lz + (sx > 0 ? -0.015 : 0.015)), coat);
  }
  // Channel round the bed, its lip turned out; the shelf below holds the tank.
  for (const s of [-1, 1]) {
    p.add(metal, barX([[0, 0], [s * 0.045, 0], [s * 0.045, 0.012], [s * 0.012, 0.018], [s * 0.012, 0.082], [s * 0.045, 0.088], [s * 0.045, 0.1], [0, 0.1]], w, { bevel: 0.003 }).translate(-hw, H - 0.02, s * (hd - 0.045)), coat);
    p.add(metal, box(0.05, 0.1, d - 0.02, 0.006).translate(s * (hw - 0.025), H + 0.03, 0), coat);
    p.add('galv', box(w - 0.2, 0.04, 0.05, 0.005).translate(0, 0.27, s * (hd - 0.1)), coat);
  }
  p.add('galvDark', box(w - 0.06, 0.02, d - 0.06, 0.003, { open: ['-y'] }).translate(0, H + 0.03, 0), coat);
  for (let k = 0; k < Math.floor((w - 0.3) / 0.2); k++) p.add('galv', box(0.06, 0.014, d - 0.24, 0.003, { open: ['-y', '+z', '-z'] }).translate(-hw + 0.2 + k * 0.2, 0.296, 0), { frost: 0.35, shade: pick(0.85, 1.1, seed, k) });
  p.add('castWhite', box(0.86, 0.34, 0.5, 0.05).translate(-hw + 0.72, 0.475, 0.06), { ...coat, frost: 0.3 });
  p.add('rubber', turn([[0.07, 0], [0.07, 0.03], [0.05, 0.04], [0, 0.04]], 14).translate(-hw + 0.92, 0.645, 0.06), {});
  p.decal({ kind: 'stencil', text: 'NUTRIENT A', size: 0.05, worn: 0.3 }, -hw + 0.72, 0.5, 0.311);
  const drip = pipe(p, [[-hw + 1.15, 0.45, -hd + 0.22], [hw - 0.3, 0.45, -hd + 0.22], [hw - 0.3, 1.02, -hd + 0.03]], 0.035, { paint: 'pvcTeal', joint: 'castGrey', flange: 0, seg: 8, frost: 0.2, ice: 0.12 });
  valve(p, drip.station(0.7), 0.035, { size: 0.075, frost: 0.2 });
  pipe(p, [[-hw + 1.0, 0.36, 0.2], [hw - 0.5, 0.36, 0.2], [hw - 0.5, 0.02, 0.2]], 0.045, { paint: 'pvcWhite', flange: 0, seg: 9, frost: 0.25 });
  if (w > 2.5) p.merge(controlBox(0.2, 0.26, 0.11, { text: `B${seed % 40}`, lamp: dark ? 0xff7a4a : 0x9fe8b8, frost: 0.2 }), hw - 0.34, 0.62, hd - 0.045);

  // Trays, two tiles by two, not one of them quite square to its neighbour.
  const cell = TILE * 2 + 0.02, across = Math.floor((w - 0.08) / cell), deep = Math.max(1, Math.round((d - 0.06) / cell)), sx = (w - 0.1) / across, sz = (d - 0.1) / deep;
  for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++) {
    const cx = (i + 0.5 - across / 2) * sx, cz = (j + 0.5 - deep / 2) * sz, yaw = (rnd() - 0.5) * 0.03, empty = seed % 2 === 0 && i === 1 && j === 0, tw = sx - 0.014, td = sz - 0.014;
    const q = new Part();
    q.add('rubber', box(tw, 0.066, td, 0.01, { open: ['-y'] }).translate(0, 0.033, 0), { slide: true, frost: 0.05 });
    q.add('rubberGrey', plate([[-tw / 2, -td / 2], [tw / 2, -td / 2], [tw / 2, td / 2], [-tw / 2, td / 2]], 0.012, { c: 0.003, holes: [[[-tw / 2 + 0.018, -td / 2 + 0.018], [tw / 2 - 0.018, -td / 2 + 0.018], [tw / 2 - 0.018, td / 2 - 0.018], [-tw / 2 + 0.018, td / 2 - 0.018]]] }).rotateX(-Math.PI / 2).translate(0, 0.078, 0), { frost: 0.35 });
    if (empty) for (let k = 0; k < 5; k++) q.add('rubberGrey', box(tw - 0.04, 0.006, 0.012, 0.001, { open: ['-y'] }).translate(0, 0.069, (k - 2) * td / 5), { frost: 0.4 });
    p.merge(q, cx, H + 0.04, cz, yaw);
    if (empty) continue;
    for (const ux of [-0.25, 0.25]) for (const uz of [-0.25, 0.25]) {
      const px = cx + ux * tw, pz = cz + uz * td, near = Math.exp(-((pz / 0.6) ** 2));
      tiles.push({ pos: at(x + px, y + H + 0.106, z + pz), yaw: Math.floor(rnd() * 4) * Math.PI / 2 + (rnd() - 0.5) * 0.1, scale: Math.min(tw, td) / 2 / TILE * 1.02, height: 0.85 + rnd() * 0.75,
        light: (dark ? 0.42 : 0.72 + 0.5 * near) * (0.88 + rnd() * 0.24), rose: rose ? 0.45 + 0.4 * near : 0, shape: Math.floor(rnd() * 3) });
    }
  }
  // A few in each tray grew on ahead of the rest. These are the ones that sway and shatter.
  sow(crops, at(x, y + H + 0.1, z), [w - 0.3, d - 0.3], [across * 3, 3], 0.17, seed);

  // Hoops at each end, a tie between them, and the strip slung beneath it.
  const top = 1.98, r = 0.024, end = hw - 0.05;
  for (const s of [-1, 1]) {
    p.add(metal, tube([[s * end, H + 0.05, -hd + 0.05], [s * end, top - 0.09, -hd + 0.05], [s * end, top - 0.026, -hd + 0.076], [s * end, top, -hd + 0.14], [s * end, top, hd - 0.14], [s * end, top - 0.026, hd - 0.076], [s * end, top - 0.09, hd - 0.05], [s * end, H + 0.05, hd - 0.05]], r, 10), coat);
    for (const e of [-1, 1]) p.add('castGrey', turn([[0.05, 0], [0.05, 0.014], [0.034, 0.03], [0.034, 0.07], [0, 0.07]], 14).translate(s * end, H + 0.08, e * (hd - 0.05)), { frost: 0.3 });
    p.add('castGrey', box(0.07, 0.07, 0.07, 0.014).translate(s * end, top, 0), { frost: 0.3 });
  }
  p.add(metal, tube([[-end, top, 0], [end, top, 0]], r, 10, { swap: true }), coat);
  const color = rose ? ROSE : JADE, lit = dark ? 0.12 : rose ? 2.4 : 2.1, L = w - 0.5, ly = top - 0.13;
  p.add('white', barX([[-0.075, 0], [-0.03, 0.05], [0.03, 0.05], [0.075, 0], [0.068, -0.004], [0.028, 0.036], [-0.028, 0.036], [-0.068, -0.004]], L, { bevel: 0.002 }).translate(-L / 2, ly, 0), { slide: true, frost: 0.3 });
  p.lens(box(L - 0.08, 0.042, 0.034, 0.008).translate(0, ly + 0.006, 0), color, lit);
  for (const s of [-1, 1]) {
    p.add('rubberGrey', box(0.05, 0.07, 0.07, 0.008).translate(s * (L / 2 - 0.02), ly + 0.012, 0), {});
    p.add('stainless', box(0.03, 0.1, 0.012, 0.002).translate(s * L * 0.36, ly + 0.09, 0), { frost });
  }
  p.add('rubber', tube([[-L / 2 + 0.02, ly + 0.03, 0.03], [-end + 0.07, ly - 0.05, 0.04], [-end + 0.03, ly - 0.02, 0.06]], 0.007, 6), {});
  fringe(p, [-L / 2, ly, 0.075], [L / 2, ly, 0.075], { max: 0.17, seed, cover: 0.6 });
  rime(p, [-end, top + 0.02, 0], [end, top + 0.02, 0], { r: 0.022, seed, needles: 4 });
  for (const s of [-1, 1]) {
    rime(p, [-hw, H + 0.085, s * (hd - 0.005)], [hw, H + 0.085, s * (hd - 0.005)], { r: 0.02, seed: seed + s, cover: 0.6, needles: 4 });
    fringe(p, [-hw + 0.05, H - 0.02, s * hd * 0.985], [hw - 0.05, H - 0.02, s * hd * 0.985], { max: 0.2, seed: seed + s, cover: 0.45 });
  }
  p.merge(nameplate(['LACTUCA 04', 'BRASSICA 11', 'OCIMUM 07'][seed % 3]!, ['SOWN DAY 4018', `LOT ${120 + seed % 3}`], 0.2, 0.09), -hw + 0.5, H + 0.03, hd + 0.003);
  p.place(b, at(x, y, z));
}

/** Three shallow tiers of plug trays up the bay's east wall, each under its own strip: the green you see from the hatch. It
 * is no deeper than a wall frame. */
function nurseryRack(b: LevelBuilder, tiles: SeedlingTile[]) {
  const p = new Part(), z0 = -7.9, z1 = 5.1, x = 15.2, n = 9, step = (z1 - z0) / n, frost = 0.25, D = 0.27, rnd = makeRng(77);
  for (let i = 0; i <= n; i++) {
    p.add('aluminium', box(0.05, 1.86, 0.05, 0.006, { open: ['-y'] }).translate(x - D + 0.03, BAY + 0.93, z0 + i * step), { slide: true, frost });
    p.add('castGrey', box(0.11, 0.02, 0.11, 0.004, { open: ['-y'] }).translate(x - D + 0.03, BAY + 0.01, z0 + i * step), { frost: 0.4 });
  }
  for (const [t, y] of [0.3, 0.88, 1.46].entries()) for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * step, w = step - 0.07, gone = hash(t, i, 3) < 0.08, rose = t === 1 && (i === 6 || i === 7), dead = hash(t, i, 9) < 0.12;
    p.add('aluminium', box(D - 0.02, 0.022, w, 0.004).translate(x - D / 2, BAY + y - 0.05, z), { slide: true, frost });
    p.add('aluminium', box(0.014, 0.06, w, 0.003).translate(x - D + 0.01, BAY + y - 0.032, z), { slide: true, frost: 0.4 });
    p.lens(box(0.03, 0.02, w - 0.14, 0.005).translate(x - D + 0.05, BAY + y + 0.44, z), rose ? ROSE : JADE, dead ? 0.1 : 2.2);
    p.add('white', box(0.1, 0.012, w - 0.08, 0.003).translate(x - D + 0.06, BAY + y + 0.462, z), { frost });
    fringe(p, [x - D + 0.005, BAY + y - 0.06, z - w / 2], [x - D + 0.005, BAY + y - 0.06, z + w / 2], { max: 0.13, seed: t * 20 + i, cover: 0.45, density: 7 });
    if (gone) continue;
    p.add('rubber', box(0.23, 0.05, w - 0.02, 0.006, { open: ['-y'] }).translate(x - D / 2 + 0.01, BAY + y - 0.014, z), { slide: true, frost: 0.1 });
    for (let k = 0; k < 4; k++) tiles.push({ pos: at(x - D / 2 + 0.005, BAY + y + 0.008, z + (k - 1.5) * w / 4), yaw: Math.floor(rnd() * 4) * Math.PI / 2, scale: 0.98, height: 1.3 + rnd() * 0.9, light: (dead ? 0.5 : 1.35) * (0.85 + rnd() * 0.3), rose: rose ? 0.8 : 0, shape: Math.floor(rnd() * 3) });
  }
  p.place(b, at(0, 0, 0));
}

/** Taller plants scattered over a tray, none of them quite in line. */
function sow(crops: FoliagePlanting[], [x, y, z]: V3, [w, d]: [number, number], [columns, rows]: [number, number], height: number, seed: number) {
  const rnd = makeRng(seed), loose = () => (rnd() - 0.5) * 0.9;
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) crops.push({
    species: 'seedlings', pos: [x + ((i + 0.5 + loose()) / columns - 0.5) * w, y, z + ((j + 0.5 + loose()) / rows - 0.5) * d],
    height: height * (0.75 + rnd() * 0.5), yaw: rnd() * Math.PI * 2, seed: Math.floor(rnd() * 2 ** 32),
  });
}

/** The overhead tray line carried seedlings from the intake to the tower bays. Its stopped carriers point the way. */
function trayLine(b: LevelBuilder, tiles: SeedlingTile[], crops: FoliagePlanting[]) {
  const Y = 4.05, p = new Part(), frost = 0.25, path = [[2.3, -2.2], [2.3, -13.6], [5.2, -16.6], [14.2, -16.6], [17.3, -13.4], [17.3, 1.0]] as const;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1]!, [bx, bz] = path[i]!, run = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), q = new Part();
    q.add('amber', barX([[-0.075, -0.1], [0.075, -0.1], [0.075, -0.086], [0.014, -0.076], [0.014, 0.076], [0.075, 0.086], [0.075, 0.1], [-0.075, 0.1], [-0.075, 0.086], [-0.014, 0.076], [-0.014, -0.076], [-0.075, -0.086]], run + 0.05, { bevel: 0.002 }), { slide: true, frost, shade: 0.8 });
    for (let s = 1.1; s < run; s += 2.4) {
      const x = ax + (bx - ax) * s / run, z = az + (bz - az) * s / run, up = roofAt(x, z) - Y;
      q.add('galv', rod(0.018, up - 0.1, 8).translate(s, 0.1, 0), { frost });
      q.add('castGrey', box(0.2, 0.05, 0.2, 0.01).translate(s, 0.125, 0), { frost: 0.4 });
      for (const k of [-1, 1]) q.add('stainless', hexBolt(0.014).rotateX(-Math.PI / 2).translate(s + k * 0.07, 0.15, 0.06), {});
    }
    rime(q, [0, 0.105, 0], [run, 0.105, 0], { r: 0.03, seed: i, cover: 0.55 }); fringe(q, [0.1, -0.1, 0.07], [run - 0.1, -0.1, 0.07], { max: 0.22, seed: i, cover: 0.35 });
    p.merge(q, ax, Y, az, yaw);
  }
  for (const [x, z, turned, seed] of [[2.3, -6.2, 0, 11], [8.2, -16.6, 1, 23], [11.6, -16.6, 1, 37], [17.3, -10.4, 0, 41], [17.3, -4.4, 0, 59]] as const) {
    const q = new Part(), yaw = turned ? 0 : Math.PI / 2, tilt = pick(-0.02, 0.02, seed);
    q.add('castDark', box(0.36, 0.17, 0.2, 0.03).translate(0, -0.2, 0), { slide: true, frost });
    for (const k of [-0.1, 0.1]) q.add('stainless', rod(0.05, 0.05, 14).rotateX(Math.PI / 2).translate(k, -0.07, 0.035), {});
    q.lens(box(0.05, 0.02, 0.006, 0.002).translate(0.1, -0.2, 0.103), AMBER, 1.2);
    for (const s of [-0.5, 0.5]) q.add('stainless', tube([[s * 0.3, -0.28, 0], [s, -0.38, 0], [s, -0.93, 0]], 0.012, 8), { frost });
    q.add('white', box(1.12, 0.05, 0.56, 0.012).translate(0, -0.96, 0), { slide: true, frost: 0.1, shade: 1.3 });
    for (const s of [-0.4, 0, 0.4]) q.add('galv', box(0.05, 0.03, 0.5, 0.006, { open: ['+y'] }).translate(s, -1.0, 0), { frost: 0.2 });
    q.wash(JADE, 0.14, 1.1, 0.54, 0, -0.988, 0, 0, Math.PI / 2); // off the floor: nothing else lights it from below
    for (const s of [-1, 1]) { q.add('rubber', box(0.5, 0.07, 0.5, 0.01).translate(s * 0.27, -0.9, 0), { frost: 0.1 }); fringe(q, [-0.55, -0.985, s * 0.28], [0.55, -0.985, s * 0.28], { max: 0.2, seed: seed + s, cover: 0.6 }); }
    p.merge(q, x, Y, z, yaw, 0, tilt);
    const dir: V2 = turned ? [1, 0] : [0, -1];
    for (const s of [-1, 1]) tiles.push({ pos: at(x + dir[0] * s * 0.27, Y - 0.862, z + dir[1] * s * 0.27), yaw: s, scale: 1.25, height: 1.2, light: 0.75, rose: 0, shape: seed + s });
    sow(crops, at(x, Y - 0.87, z), turned ? [0.86, 0.34] : [0.34, 0.86], turned ? [4, 2] : [2, 4], 0.2, seed);
  }
  p.place(b, at(0, 0, 0));
}

/** A bank of vernalisation cabinets: trays chilled behind frosted doors, some still lit. `face` is the axis its doors look along. */
function chiller(b: LevelBuilder, [x0, z0, x1, z1]: readonly [number, number, number, number], base: number, face: 'x' | 'z', seed: number) {
  const H = 2.5, along = face === 'x' ? z1 - z0 : x1 - x0, deep = face === 'x' ? x1 - x0 : z1 - z0, p = new Part(), hd = deep / 2, frost = 0.2, coat = { slide: true as const, frost };
  const count = Math.round(along / 1.24), step = along / count, sides = face === 'x' ? [-1, 1] : [1];
  p.add('charcoal', box(along - 0.04, 0.15, deep - 0.14, 0.006, { open: ['-y', '+y'] }).translate(0, 0.075, 0), { frost: 0.4 });
  p.add('white', box(along - 0.02, H - 0.14, deep - 0.34, 0.02, { open: ['-y'] }).translate(0, 0.14 + (H - 0.14) / 2, 0), coat);
  for (const s of [-1, 1]) for (const k of [0.28, 0.72]) { // end panels
    p.add('white', box(deep / 2 - 0.12, H - 0.5, 0.03, 0.012, { open: ['-z'], border: 0.14 }).rotateY(s * Math.PI / 2).translate(s * (along / 2 + 0.004), 0.2 + (H - 0.4) / 2, (k - 0.5) * deep * 0.92), { ...coat, shade: pick(0.92, 1.05, seed, s, k) });
  }
  for (const side of sides) {
    const q = new Part();
    q.add('white', barX([[-0.2, H - 0.36], [0, H - 0.36], [0.03, H - 0.33], [0.03, H - 0.05], [0, H], [-0.2, H]], along, { bevel: 0.006 }).translate(-along / 2, 0, hd - 0.03), coat);
    q.add('stainless', barX([[-0.16, 0.13], [0.0, 0.13], [0.02, 0.15], [0.02, 0.21], [-0.16, 0.21]], along, { bevel: 0.004 }).translate(-along / 2, 0, hd - 0.02), coat);
    for (let i = 0; i < count; i++) {
      const s = (i + 0.5 - count / 2) * step, w = step - 0.05, y0 = 0.22, y1 = H - 0.37, h = y1 - y0, k = hash(seed, i, side), lit = k > 0.62 ? 0.62 : k > 0.3 ? 0.34 : 0.05, color = hash(seed, i, side, 3) > 0.84 ? ROSE : 0x9fe6bf, z = hd - 0.17;
      // Inside: a glowing back, shelves of trays dark against it.
      q.lens(box(w - 0.1, h - 0.1, 0.006, 0.001, { open: ['-z'] }).translate(s, y0 + h / 2, z), color, lit * 0.8);
      for (const [n, y] of [0.38, 0.86, 1.34, 1.8].entries()) {
        q.add('stainless', box(w - 0.1, 0.014, 0.11, 0.002).translate(s, y, z + 0.065), { frost: 0.4 });
        for (const e of [-0.24, 0.24]) if (hash(seed, i, n, e + 1, side) > 0.18) {
          q.add('rubber', box(0.42, 0.06, 0.1, 0.008).translate(s + e, y + 0.037, z + 0.065), { frost: 0.15 });
          for (let g = 0; g < 7; g++) q.add('castGreen', turn([[0.01, 0], [0.026 + 0.01 * hash(g, i, n), 0.022], [0.022, 0.045 + 0.02 * hash(g, n, i, 7)], [0, 0.058 + 0.022 * hash(g, n, i, 7)]], 5, { soft: true }).translate(s + e - 0.18 + g * 0.06, y + 0.068, z + 0.065), { frost: 0.12, shade: 0.9 });
        }
      }
      // The door: a stainless frame, its glass fogged from the bottom up, a long pull.
      const W = w / 2, frame: V2[] = [[-W, 0], [W, 0], [W, h], [-W, h]], hole: V2[] = [[-W + 0.07, 0.07], [W - 0.07, 0.07], [W - 0.07, h - 0.07], [-W + 0.07, h - 0.07]];
      q.add('stainless', plate(frame, 0.045, { holes: [hole], c: 0.008 }).translate(s, y0, hd), coat);
      q.add('rubber', plate(hole, 0.012, { holes: [[[-W + 0.085, 0.085], [W - 0.085, 0.085], [W - 0.085, h - 0.085], [-W + 0.085, h - 0.085]]], c: 0.002 }).translate(s, y0, hd - 0.012), {});
      q.ice(box(w - 0.15, h - 0.15, 0.008, 0.001, { open: ['-z'] }).translate(s, y0 + h / 2, hd - 0.022), 0.3);
      for (const [n, dx] of [-0.3, 0.05, 0.32].entries()) q.decal({ kind: 'frost', w: 0.7, h: pick(0.6, 1.3, seed, i, n), seed: i * 3 + n, strength: 1 }, s + dx, y0 + 0.42 + 0.25 * hash(seed, i, n), hd - 0.017, 0, 0, n === 1 ? Math.PI : 0);
      handle(q, s + (i % 2 ? -1 : 1) * (W - 0.035), y0 + h * 0.5, hd, 0.7, frost);
      q.lens(turn([[0.014, 0], [0.014, 0.006], [0, 0.012]], 10, { soft: true }).rotateX(Math.PI / 2).translate(s - 0.32, H - 0.2, hd), lit > 0.1 ? 0x9fe8b8 : 0xff7a4a, 2);
      q.decal({ kind: 'stencil', text: `V${seed % 9}-${String(i + 1 + (side < 0 ? count : 0)).padStart(2, '0')}`, size: 0.09, worn: 0.1 }, s + 0.12, H - 0.2, hd + 0.0005);
      fringe(q, [s - W + 0.05, y1, hd + 0.005], [s + W - 0.05, y1, hd + 0.005], { max: 0.2, seed: seed + i, cover: 0.5 });
    }
    rime(q, [-along / 2, H + 0.005, hd - 0.03], [along / 2, H + 0.005, hd - 0.03], { r: 0.04, seed });
    skirt(q, -along / 2, along / 2, 0, hd - 0.06, { seed, height: 0.05, reach: 0.16 });
    p.merge(q, 0, 0, 0, side > 0 ? 0 : Math.PI);
  }
  // On the roof: condensers, the crates nobody shipped, and the pair of lines that feed them.
  for (const [i, s] of [-along * 0.3, along * 0.22].entries()) {
    p.add('galv', box(1.1, 0.3, deep * 0.6, 0.02).translate(s, H + 0.15, 0), { ...coat, frost: 0.35 });
    p.merge(fanUnit(0.19, 0.08, { paint: 'galvDark', frost: 0.35 }), s - 0.26, H + 0.3, 0, 0, -Math.PI / 2); p.merge(fanUnit(0.19, 0.08, { paint: 'galvDark', frost: 0.35 }), s + 0.26, H + 0.3, 0, 0, -Math.PI / 2);
    pipe(p, [[s + 0.4, H + 0.3, 0.1], [s + 0.4, H + 0.9, 0.1], [s + 0.4, H + 0.9, i ? -0.2 : 0.2], [s + 0.4, SPRING - 0.4 - base, i ? -0.2 : 0.2]], 0.045, { paint: i ? 'copper' : 'pvcTeal', frost: 0.3, flange: 0, ice: 0.1 });
  }
  for (const [s, w, h] of [[along * 0.0 - 0.12, 0.7, 0.42], [along * 0.42, 0.6, 0.5]] as const) crate(p, s, H, 0.05, w, h, seed);
  const m = new THREE.Matrix4().makeRotationY(face === 'x' ? Math.PI / 2 : Math.PI).setPosition(...at((x0 + x1) / 2, base, (z0 + z1) / 2));
  p.place(b, m);
}
/** A ribbed stacking crate with a frosted lid. */
function crate(p: Part, x: number, y: number, z: number, w: number, h: number, seed: number) {
  const d = 0.46, paint: Paint = hash(seed, x) > 0.5 ? 'pvcGrey' : 'castGrey';
  p.add(paint, box(w, h - 0.05, d, 0.02, { open: ['-y'] }).translate(x, y + (h - 0.05) / 2, z), { slide: true, frost: 0.2 });
  p.add(paint, box(w + 0.03, 0.05, d + 0.03, 0.012).translate(x, y + h - 0.03, z), { slide: true, frost: 0.7 });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) p.add(paint, box(0.03, h - 0.14, 0.016, 0.004, { open: s > 0 ? ['-z'] : ['+z'] }).translate(x + (k / 4 - 0.5) * (w - 0.1), y + h / 2 - 0.04, z + s * (d / 2 + 0.006)), { frost: 0.2 });
}

/** The return header along the north wall: a teal main over copper, a riser and a wheel at each end. */
function returnHeader(b: LevelBuilder) {
  const p = new Part(), z = -28.05, frost = 0.3;
  const main = pipe(p, [[9.65, 0.05, z], [9.65, 2.75, z], [14.65, 2.75, z], [14.65, 0.05, z]], 0.15, { paint: 'pvcTeal', joint: 'castTeal', band: 'white', frost, ice: 0.42, label: { text: 'RETURN HEADER', out: [0, 0, 1] } });
  const hot = pipe(p, [[9.0, 3.3, z], [15.4, 3.3, z]], 0.085, { paint: 'copper', joint: 'verdigris', jacket: 0.03, frost: 0.25, ice: 0.25 });
  for (const s of [3.4, 5.2, 6.9]) support(p, main.station(s), 0.15, { kind: 'wall', reach: 0.3, toward: [0, 0, -1], frost });
  for (const s of [0.6, 3.2, 5.8]) support(p, hot.station(s), 0.115, { kind: 'wall', reach: 0.3, toward: [0, 0, -1], frost });
  for (const s of [1.25, main.length - 1.25]) valve(p, main.station(s), 0.15, { up: [0, 0, 1], size: 0.2, frost, tag: 'CLOSED' });
  gauge(p, [10.9, 2.92, z + 0.02], [0, 0, 1], { frost: 0.2 }); gauge(p, [13.4, 2.92, z + 0.02], [0, 0, 1], { frost: 0.2, value: 0.02 });
  hose(p, [12.1, 2.6, z + 0.1], [12.6, 0.03, z + 0.55], 0.03, { ribbed: true, sag: 0.1, out: [0, 0, 0.3], frost: 0.2 });
  p.place(b, at(0, 0, 0));
  b.waterFlow({ kind: 'mist', from: at(14.1, 0.25, -27.67), to: at(10.77, 0.12, -27.04), width: 1.07, opacity: 0.5, tint: 0xaccdd1 });
}

/** The cage round a coolant canister, open on the side you shoot from: a cast skid, a hoop rail behind, the lines it
 * charges, and a blue ring on the floor that says how far the cold reaches. */
function coolantStand(b: LevelBuilder, [x, y, z]: V3, i: number) {
  const p = new Part(), frost = 0.35, floor = -0.14, open = i ? Math.PI * 1.25 : Math.PI;
  p.add('castDark', turn([[0.56, floor], [0.56, floor + 0.05], [0.5, floor + 0.09], [0.45, -0.02], [0.45, 0], [0, 0]], 28), { slide: true, frost });
  p.lens(turn([[0.505, floor + 0.092], [0.462, -0.024]], 40), BLUE, 1.8);
  for (let k = 0; k < 8; k++) p.add('stainless', hexBolt(0.018).rotateX(-Math.PI / 2).translate(Math.cos(k * 0.785 + 0.2) * 0.53, floor + 0.05, Math.sin(k * 0.785 + 0.2) * 0.53), { frost });
  const hoop = (h: number, r: number) => tube(Array.from({ length: 19 }, (_, k): V3 => { const a = open + Math.PI + (k / 18 - 0.5) * Math.PI * 1.15; return [Math.cos(a) * 0.49, h, Math.sin(a) * 0.49]; }), r, 8, { caps: true });
  p.add('aluminium', hoop(0.42, 0.018), { frost }); p.add('aluminium', hoop(0.9, 0.024), { frost });
  for (const k of [-0.5, -0.17, 0.17, 0.5]) { const a = open + Math.PI + k * Math.PI * 1.1; p.add('aluminium', rod(0.02, 0.92, 10).translate(Math.cos(a) * 0.49, 0, Math.sin(a) * 0.49), { frost }); }
  const back = new Part();
  pipe(back, [[0.12, 1.02, 0.6], [0.12, 0.3, 0.6], [0.12, floor + 0.1, 0.6], [0.7, floor + 0.1, 0.6], [0.7, floor - 0.02, 0.6]], 0.036, { paint: 'pvcTeal', joint: 'castGrey', flange: 0.5, frost });
  pipe(back, [[-0.12, 1.02, 0.6], [-0.12, 0.45, 0.6], [-0.12, floor + 0.2, 0.6], [0.62, floor + 0.2, 0.74], [0.62, floor - 0.02, 0.74]], 0.03, { paint: 'copper', flange: 0, frost });
  back.merge(controlBox(0.24, 0.3, 0.12, { paint: 'castWhite', lamp: 0x66c4ff, text: 'COOLANT', frost: 0.2 }), 0, 0.72, 0.62);
  p.merge(back, 0, 0, 0, Math.PI / 2 - (open + Math.PI));
  p.decal({ kind: 'frost', w: 2.6, h: 2.6, seed: 3 + i, strength: 1 }, 0, floor + 0.004, 0, 0, -Math.PI / 2);
  p.wash(BLUE, 0.3, 4.6, 4.6, 0, floor + 0.006, 0, 0, -Math.PI / 2);
  p.lamp(Math.cos(open) * 1.1, 1.0, Math.sin(open) * 1.1, 0x5fbcff, 7, 5);
  p.place(b, [x, y, z]);
}

/** A flush inductive pad where a maintenance robot was parked. */
function servicePad(b: LevelBuilder, pos: V3, i: number) {
  const p = new Part();
  p.add('steelDark', box(1.34, 0.02, 1.12, 0.006, { open: ['-y'] }).translate(0, 0.01, 0), { slide: true, frost: 0.2 });
  for (const s of [-1, 1]) {
    p.add('stainless', box(1.15, 0.01, 0.11, 0.004, { open: ['-y'] }).translate(0, 0.025, s * 0.36), { slide: true, frost: 0.15 });
    p.lens(box(0.24, 0.006, 0.022, 0.002, { open: ['-y'] }).translate(-0.48, 0.033, s * 0.36), JADE, 1.3);
    for (const e of [-1, 1]) p.add('stainless', screw(0.012).rotateX(-Math.PI / 2).translate(e * 0.6, 0.02, s * 0.5), {});
  }
  p.decal({ kind: 'stencil', text: `UNIT ${i + 1}`, size: 0.12, worn: 0.35 }, 0.1, 0.021, 0, 0, -Math.PI / 2);
  p.place(b, pos);
}

/** Cool over the crops; amber marks the way: down the ramp, up to the north deck, along the lane to the shutter. */
function lights(b: LevelBuilder) {
  // Two rows of troughs down each vault, some dead: [x, y, z, length, axis, colour, strength, lamp].
  const rows: [number, number, number, number, 'x' | 'z', number, number, [number, number]?][] = [
    [2.6, 5.6, -5.3, 1.9, 'x', JADE, 2.0, [52, 12]], [6.4, 5.6, -5.3, 1.9, 'x', JADE, 2.3, [96, 14]], [10.2, 5.6, -5.3, 1.9, 'x', JADE, 2.2], [14.0, 5.6, -5.3, 1.9, 'x', JADE, 0.2], [17.5, 5.6, -5.3, 1.9, 'x', JADE, 2.0, [48, 11]],
    [2.6, 5.9, -0.4, 1.9, 'x', JADE, 0.25], [6.4, 5.9, -0.4, 1.9, 'x', JADE, 1.9], [10.2, 5.9, -0.4, 1.9, 'x', JADE, 2.1, [58, 12]], [14.0, 5.9, -0.4, 1.9, 'x', JADE, 1.8],
    [-1.6, 5.6, -18.6, 1.9, 'x', JADE, 1.8], [2.6, 5.6, -18.6, 1.9, 'x', JADE, 2.3, [104, 14]], [6.8, 5.6, -18.6, 1.9, 'x', JADE, 2.1], [11.0, 5.6, -18.6, 1.9, 'x', JADE, 0.2], [14.6, 5.6, -18.6, 1.9, 'x', JADE, 1.8],
    [-1.6, 5.8, -22.9, 1.9, 'x', JADE, 1.9, [48, 11]], [2.6, 5.8, -22.9, 1.9, 'x', JADE, 0.3], [6.8, 5.8, -22.9, 1.9, 'x', JADE, 2.0], [11.0, 5.8, -22.9, 1.9, 'x', JADE, 2.3, [104, 14]], [15.0, 5.8, -22.9, 1.9, 'x', JADE, 1.7],
    [21.4, 5.6, -20.4, 1.7, 'z', COLD, 1.4, [40, 11]],
  ];
  for (const [x, y, z, l, axis, color, strength, lamp] of rows) hungLight(b, at(x, y, z), l, NURSERY_FLOOR + roofAt(x, z) - 0.08, { axis, color, strength, lamp, ice: 0.34, width: 0.42 });
  // The way on: caged amber where a hand or a foot needs it.
  const p = new Part();
  const amber = (x: number, y: number, z: number, yaw: number, lamp?: [number, number]) => p.merge(bulkhead({ color: AMBER, strength: 2.8, lamp, wash: [1.0, 0.2], frost: 0.2 }, 0.15), x, y, z, yaw);
  amber(19.05, 4.1, 0.6, -Math.PI / 2); amber(19.05, 4.1, 5.35, -Math.PI / 2);
  amber(19.05, 3.2, -6.6, -Math.PI / 2, [34, 9]); amber(23.78, 3.0, -18.7, -Math.PI / 2, [36, 10]);
  amber(0.2, 3.1, -7.2, Math.PI / 2);
  for (const x of [1.9, 8.2]) amber(x, 3.9, -28.2, 0);
  p.place(b, at(0, 0, 0));
  b.lamp(at(17.6, 3.9, 3.0), AMBER, 86, 12); // the shutter's own header lamp
  b.lamp(at(12.7, 3.6, -13.2), AMBER, 60, 11); // the east ramp's lanterns
}
