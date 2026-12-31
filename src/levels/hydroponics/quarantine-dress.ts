// What Quarantine looks like. Three rooms in a row, cold to clean to green: the freight lobby round the frozen lift shutter,
// the white washdown lock with the caged Eel, and the short intake to the Nursery. Draws only: quarantine.ts keeps the colliders.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { makeRng } from '../../render/materials/noise';
import { frozenSeedlings, TILE, type SeedlingTile } from '../../render/frozen-seedlings';
import type { Outline } from '../shared/blockout';
import { SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import { conduit } from '../kit/access';
import { AMBER, bulkhead, COLD, growStrip, JADE, lowLamp, ROSE } from '../kit/fixtures';
import { deck, floorPlan } from '../kit/floor';
import { fringe, puddle, rime, skirt } from '../kit/ice';
import { cabinet, controlBox, fanUnit, nameplate } from '../kit/machines';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { handle, hexBolt, panel, screw } from '../kit/panels';
import { gauge, hose, pipe, support, valve } from '../kit/pipes';
import { ball, barX, box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { rail, ramp } from '../kit/stairs';
import { WHITE_WALL, walls, type WallStyle } from '../kit/walls';
import { GATE_W, GATE_X, GATE_Z, LEVER_POS, LOBBY_ENTRY_W, LOBBY_ENTRY_X, LOBBY_ENTRY_Z, LOBBY_FLOOR as FLOOR, NURSERY_SILL, NURSERY_X, NURSERY_Z, TRANSFER_W, TRANSFER_X, TRANSFER_Z } from './layout';
import { portal } from '../kit/portal';
import { sheetRoof } from '../kit/ceiling';
import { hungLight } from './opening-parts';

const PLAN = 'quarantine-floor', HOLD = 0xff5a34, WALL = SPIRE.south + 0.63;
/** The lift's landing frame, its frozen leaf and the doors' clear height. */
export const DOOR_H = 2.73, RAMP_Z = -97.02, RAMP_W = 3.92, RAMP_START = 0.55, WALK_Z = RAMP_Z + RAMP_W / 2;
type Height = (x: number, z: number) => number;

/** One floor for all three rooms, so the drains and the trolley lane run through the doors. */
export function quarantineFloor(b: LevelBuilder) {
  const lane: Outline = [[2.2, -93.15], [19.7, -93.15], [24.07, -90.35], [31.5, -90.27]];
  floorPlan(b, {
    name: PLAN, levels: [FLOOR, SERVICE_SILL, NURSERY_SILL], base: 'composite', film: 0.42,
    outline: [[-2.45, WALL], [LOBBY_ENTRY_X, WALL], [LOBBY_ENTRY_X, -104.94], [14.5, -104.94], [14.5, -100.65], [TRANSFER_X, -96.9], [18.7, -98.05], [23.15, -97.75], [GATE_X, -92.69], [31.79, -92.11], [NURSERY_X, -91.72], [NURSERY_X, -88.72], [31.97, -88.53], [22.6, -88.67], [TRANSFER_X, -90.55], [15.25, -88.7], [3.7, -88.7], [-2.45, -92.02]],
    zones: [
      { finish: 'tread', shape: { rect: [-2.0, WALL, 2.0, -95.3] }, why: 'Loads land here from the lift' },
      { finish: 'epoxy', shape: { path: lane, width: 1.9 }, why: 'The trolley lane from the lift to the Nursery' },
      { finish: 'tread', shape: { rect: [LOBBY_ENTRY_X, -104.94, 14.5, WALK_Z] }, why: 'The freight mezzanine' },
      { finish: 'drain', shape: { rect: [3.0, -91.62, 15.4, -91.24] }, why: 'Trench drain along the lane' },
      { finish: 'grating', shape: { rect: [15.2, -94.7, 16.45, -91.6] }, why: 'Boot wash at the lock door' },
      { finish: 'epoxy', shape: { poly: [[TRANSFER_X, -96.9], [18.7, -98.05], [23.15, -97.75], [GATE_X, -92.69], [GATE_X, -88.67], [22.6, -88.67], [TRANSFER_X, -90.55]] }, why: 'The lock is washed down between loads' },
      { finish: 'grating', shape: { rect: [18.2, -93.95, 20.3, -91.3] }, why: 'Under the spray arch' },
      { finish: 'drain', shape: { rect: [17.6, -94.46, 24.1, -94.12] }, why: 'The cage drips into this' },
      { finish: 'rubber', shape: { rect: [24.9, -92.2, 26.9, -91.55] }, why: 'Where the gate is worked from' },
      { finish: 'tread', shape: { rect: [30.0, -92.0, NURSERY_X, -88.5] }, why: 'The Nursery sill' },
    ],
    lines: [[[2.6, -94.15], [16.3, -94.15]], [[2.6, -92.15], [16.3, -92.15]]],
    stencils: [
      { at: [0, -99.4], size: [2.6, 0.5], up: [0, 1], text: 'KEEP CLEAR' },
      { at: [9.4, -93.15], size: [3.2, 0.5], up: [1, 0], text: 'PLANT TRANSFER' },
      { at: [22.2, -91.4], size: [2.2, 0.42], up: [1, 0], text: 'WASHDOWN' },
    ],
    traffic: [{ path: lane, width: 1.0 }, { path: [[0, -100.6], [0, -94], [3, -93.2]], width: 1.4 }, { path: [[1, -97], [10.3, -97], [12.4, -100], [12.2, -104]], width: 1.0, weight: 0.6 }],
    stain: (x, z, n) => 0.5 * n * Math.max(0, 1 - Math.abs(z + 101) / 2.4),
  });
}

const steel = (o: Partial<WallStyle> = {}): WallStyle => ({ ...WHITE_WALL, pitch: 2.2, row: 1.9, frost: 0.22, frame: 'galvDark', metal: 'stainless', ...o });

/* ------------------------------------------------------------------ the lift lobby */
export function dressLobby(b: LevelBuilder, roof: Height) {
  // The lock's wall stands half a metre proud of the lobby's outline, so the walls are drawn to its face.
  const face = TRANSFER_X - 0.5;
  walls(b, {
    outline: [[face, -96.55], [face, -90.02], [15.25, -88.7], [3.7, -88.7], [-2.45, -92.02], [-2.45, WALL], [LOBBY_ENTRY_X, WALL], [LOBBY_ENTRY_X, -104.94], [14.5, -104.94], [14.5, -100.65], [16.35, -97.88]],
    open: true, face: 0, floor: FLOOR, roof, seed: 71, services: 'pipes',
    style: steel({ panel: 'white', lower: 'tealGrey', kinds: ['plain', 'pressed', 'plain', 'plain', 'split', 'hatch'], lowerKinds: ['plain', 'ribbed', 'plain', 'perf'] }),
    openings: [{ edge: 0, along: TRANSFER_Z + 96.55, width: TRANSFER_W, bottom: FLOOR, top: FLOOR + 6.4 }, { edge: 5, along: 2.45, width: 3.3, bottom: FLOOR, top: FLOOR + 3.72 }, { edge: 6, along: WALL - LOBBY_ENTRY_Z, width: LOBBY_ENTRY_W, bottom: SERVICE_SILL, top: SERVICE_SILL + 2.65 }],
  });
  const p = new Part();
  // The pilaster that carries the corner: a cased column on a cast shoe.
  const pz = -97.05, px = face + 0.1, tall = roof(16.4, pz) - FLOOR;
  p.add('galvDark', box(0.72, tall, 1.02, 0.03, { open: ['-y', '+y', '+x'] }).translate(px, FLOOR + tall / 2, pz), { slide: true, frost: 0.25 });
  for (let k = 0; k < 4; k++) { const q = new Part(); panel(q, k % 2 ? 'ribbed' : 'plain', -0.44, 0.44, 0.5 + k * 1.62, 0.5 + (k + 1) * 1.62 - 0.05, 0.0, { paint: k % 2 ? 'galv' : 'white', metal: 'stainless', frost: 0.25, seed: k }); p.merge(q, px - 0.36, FLOOR, pz, -Math.PI / 2); }
  p.add('castGrey', box(0.86, 0.4, 1.16, 0.03, { open: ['-y', '+x'] }).translate(px, FLOOR + 0.2, pz), { slide: true, frost: 0.4 });
  p.decal({ kind: 'hazard', w: 1.0, h: 0.14 }, px - 0.44, FLOOR + 0.26, pz, -Math.PI / 2);
  liftShutter(p);
  services(p, roof);
  weighStation(p);
  p.place(b, [0, 0, 0]);
  sheetRoof(b, [-2.45, WALL, TRANSFER_X, -88.7], roof, { px: 1.6, pz: 2.1, seed: 3, frost: 0.3, lots: ['galv', 'aluminium', 'galv', 'aluminiumDark', 'tank'] });
  sheetRoof(b, [LOBBY_ENTRY_X, -104.94, 14.5, WALL], roof, { px: 1.45, pz: 1.8, seed: 9, frost: 0.3 });

  const deckPlan: Outline = [[LOBBY_ENTRY_X, -104.94], [14.5, -104.94], [14.5, WALK_Z], [LOBBY_ENTRY_X, WALK_Z]];
  deck(b, PLAN, [[-2.45, WALL], [LOBBY_ENTRY_X, WALL], [LOBBY_ENTRY_X, -104.94], [14.5, -104.94], [14.5, -100.65], [TRANSFER_X, -96.9], [TRANSFER_X, -90.55], [15.25, -88.7], [3.7, -88.7], [-2.45, -92.02]], FLOOR, 0.2);
  deck(b, PLAN, deckPlan, SERVICE_SILL, 0.22);
  ramp(b, [RAMP_START, FLOOR, RAMP_Z], [LOBBY_ENTRY_X, SERVICE_SILL, RAMP_Z], RAMP_W, { deck: PLAN, frost: 0.28 });
  const south = RAMP_Z - RAMP_W / 2, lit = (every: number, side: 1 | -1) => ({ every, side, glow: { strength: 2.6, frost: 0.2 } });
  rail(b, [[RAMP_START + 0.05, FLOOR, WALK_Z], [LOBBY_ENTRY_X, SERVICE_SILL, WALK_Z], [14.45, SERVICE_SILL, WALK_Z], [14.45, SERVICE_SILL, -100.48]], { ice: 0.24, frost: 0.35, post: 'galvDark', lanterns: lit(4, 1), toe: true });
  rail(b, [[RAMP_START + 0.05, FLOOR, south], [LOBBY_ENTRY_X, SERVICE_SILL, south], [LOBBY_ENTRY_X, SERVICE_SILL, WALL - 0.1]], { ice: 0.2, frost: 0.35, post: 'galvDark', lanterns: lit(4, -1), toe: true });
  freightFrame(b, roof);
  securityRack(b);
  trayTrolley(b);
  portal(b, [TRANSFER_X, FLOOR, TRANSFER_Z], 'z', TRANSFER_W, DOOR_H, { frame: 'galvDark', strength: 2.2, frost: 0.18, ice: 0.2, leaf: { back: 6.34, front: 4.5, reach: 0.56, paint: 'white' }, glow: [26, 8] });

  // Tired cold troughs under the sheets; red at the shutter that will not open; amber where the way goes.
  for (const [x, z, k, lamp, l] of [[12.4, -101.6, 2.1, [52, 11], 1.7], [12.9, -96.3, 0.2, undefined, 1.7], [7.4, -94.0, 2.2, [96, 13], 2.0], [2.2, -94.6, 1.9, [64, 12], 2.0], [3.4, -99.6, 0.25, undefined, 1.7], [12.9, -92.2, 1.9, [58, 11], 2.0]] as [number, number, number, [number, number] | undefined, number][])
    hungLight(b, [x, roof(x, z) - 0.62, z], l, roof(x, z), { color: COLD, strength: k, lamp, axis: 'x', width: 0.4, ice: 0.36, frost: 0.4 });
  const q = new Part();
  q.merge(bulkhead({ color: AMBER, strength: 2.8, lamp: [30, 9], wash: [1.0, 0.24], frost: 0.2 }, 0.14), LOBBY_ENTRY_X + 0.1, SERVICE_SILL + 2.95, LOBBY_ENTRY_Z, Math.PI / 2);
  for (const x of [6.0, 14.4]) q.merge(bulkhead({ color: AMBER, strength: 2.6, lamp: x > 10 ? [34, 8] : undefined, wash: [1.0, 0.22], frost: 0.2 }, 0.14), x, FLOOR + 2.7, -88.92, Math.PI);
  for (const x of [1.6, 4.6]) q.merge(lowLamp(1.3, { color: COLD, strength: 1.5, wash: [1.1, 0.24], frost: 0.3 }), x + 0.4, FLOOR + 0.46, WALL + 0.12);
  for (const [rx, rz, x, z, s] of [[1.5, 0.8, 0.3, -99.9, 3], [0.7, 0.5, 6.1, -91.8, 4], [0.9, 0.6, 13.6, -92.6, 5], [0.7, 0.9, -1.5, -95.2, 6]] as const) puddle(q, rx, rz, x, FLOOR, z, s);
  skirt(q, 3.2, 9.9, FLOOR, WALL + 0.1, { seed: 5, height: 0.16, reach: 0.42 });
  q.place(b, [0, 0, 0]);
}

/** The lift's landing from inside: five pressed leaves behind folded guides, held shut in red, and grown over with ice from
 * the shaft's side. The first big thing you see from the ramp. */
function liftShutter(p: Part) {
  const q = new Part(), frost = 0.4, z = 0.1, w = 2.92, coat = { slide: true as const, frost };
  q.add('black', box(3.2, 3.5, 0.02, 0.002, { open: ['-z'] }).translate(0, 1.75, 0.02), {});
  for (let k = 0; k < 6; k++) {
    const y0 = 0.05 + k * 0.555, h = 0.535;
    // Each leaf is a pressed tray with a stiffener across it.
    q.add(k % 2 ? 'galv' : 'aluminium', plate([[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]], 0.06, { c: 0.02 }).translate(0, 0, z + 0.06), { ...coat, frost: 0.62 - k * 0.07, shade: pick(0.86, 1.04, k, 5) });
    q.add('stainless', barX([[0, y0 + 0.16], [0.045, y0 + 0.2], [0.045, y0 + 0.335], [0, y0 + 0.375]], w - 0.16, { bevel: 0.006 }).translate(-w / 2 + 0.08, 0, z + 0.06), { ...coat, frost: 0.55 - k * 0.06 });
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.42) q.add('stainless', hexBolt(0.014).translate(x, y0 + 0.08, z + 0.06), { frost });
  }
  q.decal({ kind: 'hazard', w: 2.8, h: 0.2 }, 0, 0.16, z + 0.061); q.decal({ kind: 'stencil', text: 'DECK 3', size: 0.42, worn: 0.35, color: 0x38433f }, 0, 2.0, z + 0.107);
  for (const s of [-1, 1]) {
    q.add('galvDark', plate([[-0.18, 0], [0.18, 0], [0.18, 3.95], [-0.18, 3.95]], 0.34, { c: 0.02 }).translate(s * 1.66, 0, 0.36), coat);
    q.add('stainless', box(0.13, 3.1, 0.02, 0.005, { open: ['-z'] }).translate(s * 1.66, 1.75, 0.37), coat);
    q.lens(box(0.045, 2.7, 0.012, 0.004, { open: ['-z'] }).translate(s * 1.66, 1.75, 0.385), HOLD, 2.2);
    for (let y = 0.3; y < 3.4; y += 0.5) for (const e of [-0.13, 0.13]) q.add('stainless', hexBolt(0.016).translate(s * 1.66 + e, y, 0.36), { frost });
    // Clamps the station threw across the guides.
    for (const y of [0.9, 2.6]) { q.add('castDark', plate([[-0.34, -0.09], [0.14, -0.13], [0.2, 0], [0.14, 0.13], [-0.34, 0.09]].map(([a, c]): V2 => [a! * s, c!]), 0.07, { c: 0.012 }).translate(s * 1.46, y, 0.46), { frost: 0.3 }); q.add('stainless', hexBolt(0.045).translate(s * 1.56, y, 0.46), { frost: 0.3 }); }
  }
  // The drive box over it, with its two lamps.
  q.add('galvDark', barX([[0, 3.42], [0.42, 3.42], [0.5, 3.5], [0.5, 3.9], [0.38, 4.06], [0, 4.06]], 3.86, { bevel: 0.01 }).translate(-1.93, 0, 0), coat);
  panel(q, 'vent', -1.72, -0.86, 3.52, 3.88, 0.488, { paint: 'galv', metal: 'stainless', frost, seed: 0.2 }); panel(q, 'plain', 0.86, 1.72, 3.52, 3.88, 0.488, { paint: 'galv', metal: 'stainless', frost, seed: 0.7 });
  q.lens(box(1.4, 0.07, 0.02, 0.006, { open: ['-z'] }).translate(0, 3.7, 0.512), HOLD, 2.6); q.add('black', box(1.52, 0.17, 0.02, 0.006, { open: ['-z'] }).translate(0, 3.7, 0.5), {});
  q.lamp(0, 3.0, 1.1, 0xff6c42, 34, 8);
  q.wash(HOLD, 0.34, 4.4, 3.0, 0, 0.012, 1.2, 0, -Math.PI / 2);
  // Ice: it wept over the head, ran down the leaves and heaped at the sill.
  rime(q, [-1.93, 4.07, 0.3], [1.93, 4.07, 0.3], { r: 0.06, seed: 4 });
  fringe(q, [-1.8, 3.42, 0.42], [1.8, 3.42, 0.42], { max: 0.85, seed: 7, cover: 0.62 }); fringe(q, [-1.35, 3.4, 0.2], [1.35, 3.4, 0.2], { max: 1.3, seed: 12, cover: 0.5 });
  skirt(q, -1.95, 1.95, 0, 0.16, { height: 0.42, reach: 0.6, seed: 2 });
  for (const [x, y, s] of [[-1.05, 0.7, 1], [1.05, 0.8, 2], [-0.9, 2.9, 0], [1.0, 2.8, 1]] as const) q.decal({ kind: 'frost', w: 1.0, h: 1.2, seed: s, strength: 0.95 }, x, y, z + 0.062);
  p.merge(q, 0, FLOOR, WALL);
}

/** Mains over the shaft wall, the lock's supply dropping to the weigh station, tray and conduit for the shutter. */
function services(p: Part, roof: Height) {
  const y = FLOOR + 4.55, z = WALL + 0.42, coat = { frost: 0.35, ice: 0.4 };
  const cold = pipe(p, [[-2.4, y + 0.42, z], [9.95, y + 0.42, z]], 0.15, { paint: 'pvcWhite', joint: 'castTeal', label: { text: 'CHILLED FEED', out: [0, 0, 1], every: 5 }, seg: 14, ...coat });
  const back = pipe(p, [[-2.4, y, z], [9.95, y, z]], 0.1, { paint: 'pvcTeal', joint: 'castGrey', band: 'white', seg: 12, ...coat });
  for (const line of [cold, back]) for (let s = 1.2; s < line.length; s += 2.6) support(p, line.station(s), line === cold ? 0.15 : 0.1, { kind: 'wall', reach: 0.34, toward: [0, 0, -1], frost: 0.3 });
  const drop = pipe(p, [[3.0, y, z], [3.0, y - 0.35, z], [3.0, FLOOR + 1.62, z]], 0.065, { paint: 'pvcTeal', joint: 'castGrey', frost: 0.3, ice: 0.2, seg: 10 });
  valve(p, drop.station(drop.length - 0.5), 0.065, { up: [0, 0, 1], frost: 0.3 });
  conduit(p, [[2.6, FLOOR + 3.7, WALL + 0.14], [8.9, FLOOR + 3.7, WALL + 0.14], [8.9, FLOOR + 1.3, WALL + 0.14]], { n: 3, out: [0, 0, 1], frost: 0.2 });
  // Air for the lock crosses under the roof in lagged duct.
  for (let i = 0; i < 5; i++) {
    const a: V3 = [16.3 - i * 1.9, 0, -90.5], x = a[0] - 0.95, top = roof(x, -90.5) - 0.62;
    p.add(i % 2 ? 'jacketGrey' : 'jacket', turn([[0.3, -0.93], [0.31, -0.9], [0.31, 0.9], [0.3, 0.93]], 18, { soft: true }).rotateZ(Math.PI / 2).translate(x, top, -90.5), { slide: true, frost: 0.35 });
    p.add('galv', turn([[0.33, -0.05], [0.345, -0.04], [0.345, 0.04], [0.33, 0.05]], 18).rotateZ(Math.PI / 2).translate(x + 0.95, top, -90.5), { slide: true, frost: 0.45 });
    for (const s of [-1, 1]) p.add('steel', rod(0.009, 0.62, 5).translate(x + 0.95, top, -90.5 + s * 0.33), { frost: 0.2 });
    fringe(p, [x - 0.8, top - 0.3, -90.5], [x + 0.8, top - 0.3, -90.5], { max: 0.34, seed: 20 + i, cover: 0.35 });
  }
}

/** Where loads were weighed and tagged: a cabinet, a scale dial you can read from the ramp, and a hose for the wheels. */
function weighStation(p: Part) {
  const q = new Part();
  q.merge(cabinet(0.95, 1.5, 0.3, { paint: 'teal', doors: 2, title: 'LOAD CHECK', frost: 0.25, seed: 4, lamps: [0xff8a4a, 0x9fe6bf] }), 0, 0.12, 0.1);
  q.add('galvDark', box(0.5, 0.56, 0.18, 0.03, { open: ['-z'] }).translate(0, 2.05, 0.17), { slide: true, frost: 0.3 });
  gauge(q, [0, 2.05, 0.26], [0, 0, 1], { r: 0.19, unit: 'kg', max: 600, value: 0, frost: 0.25 });
  q.merge(controlBox(0.32, 0.42, 0.16, { paint: 'pvcGrey', glands: 2, lamp: 0xffb45c, frost: 0.2 }), 0.92, 1.4, 0.1);
  hose(q, [0.95, 1.18, 0.24], [1.5, 0.9, 0.24], 0.024, { sag: 0.55, ribbed: true, frost: 0.2 });
  p.merge(q, 4.35, FLOOR, WALL);
}

/** What holds the ramp and the mezzanine up: paired channels on raked struts, cross-braced, with crates stowed where nobody
 * can stand. */
function freightFrame(b: LevelBuilder, roof: Height) {
  void roof;
  const p = new Part(), frost = 0.3, height = (x: number) => (SERVICE_SILL - FLOOR) * (x - RAMP_START) / (LOBBY_ENTRY_X - RAMP_START), z0 = RAMP_Z - RAMP_W / 2, z1 = WALK_Z;
  const beam = (a: V3, c: V3, r: number, paint: Paint = 'galvDark') => p.add(paint, tube([a, c], r, 8, { swap: true }), { slide: true, frost });
  for (const x of [4.2, 6.3, 8.3, 10.2]) {
    const top = FLOOR + height(Math.min(x, LOBBY_ENTRY_X)) - 0.34;
    p.add('galvDark', box(0.16, 0.2, RAMP_W - 0.1, 0.012).translate(x, top, RAMP_Z), { slide: true, frost });
    for (const [z, s] of [[z0 + 0.12, 1], [z1 - 0.12, -1]] as const) {
      p.add('galvDark', box(0.14, top - FLOOR, 0.14, 0.012, { open: ['-y', '+y'] }).translate(x, (top + FLOOR) / 2, z), { slide: true, frost });
      p.add('castGrey', box(0.34, 0.05, 0.34, 0.01, { open: ['-y'] }).translate(x, FLOOR + 0.025, z), { frost: 0.5 });
      for (const [dx, dz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]] as const) p.add('stainless', hexBolt(0.018).rotateX(-Math.PI / 2).translate(x + dx, FLOOR + 0.05, z + dz), { frost: 0.4 });
      if (top - FLOOR > 1.2) beam([x, top - 0.8, z + s * 0.06], [x, top - 0.08, z + s * 0.9], 0.035);
    }
    fringe(p, [x + 0.09, top - 0.1, z0 + 0.3], [x + 0.09, top - 0.1, z1 - 0.3], { max: 0.4, seed: x * 3, cover: 0.5 });
  }
  // The wall's two runs part company at this corner: dark behind the slot.
  p.add('black', box(0.8, 7.4, 0.5, 0.01).rotateY(-0.98).translate(16.78, FLOOR + 3.6, -98.12), {});
  // Under the mezzanine: joists, a pair of lamps' worth of cable, and posts against the walls.
  const under = SERVICE_SILL - 0.24;
  for (let z = -104.2; z < WALK_Z; z += 1.3) p.add('galvDark', barX([[-0.05, 0], [-0.05, -0.04], [-0.015, -0.05], [-0.015, -0.17], [-0.06, -0.18], [-0.06, -0.21], [0.06, -0.21], [0.06, -0.18], [0.015, -0.17], [0.015, -0.05], [0.05, -0.04], [0.05, 0]], 4.2, { bevel: 0.003 }).translate(10.28, under, z), { slide: true, frost });
  p.add('aluminiumDark', box(4.25, 0.3, 0.07, 0.01).translate(12.37, SERVICE_SILL - 0.16, WALK_Z + 0.02), { slide: true, frost }); p.add('aluminiumDark', box(0.07, 0.3, 5.5, 0.01).translate(14.5, SERVICE_SILL - 0.16, -97.8), { slide: true, frost });
  for (const [x, z] of [[14.3, WALK_Z - 0.2]] as const) { p.add('galvDark', box(0.2, SERVICE_SILL - FLOOR - 0.3, 0.2, 0.016, { open: ['-y', '+y'] }).translate(x, (FLOOR + SERVICE_SILL - 0.3) / 2, z), { slide: true, frost }); p.add('castGrey', box(0.42, 0.06, 0.42, 0.01, { open: ['-y'] }).translate(x, FLOOR + 0.03, z), { frost: 0.5 }); p.decal({ kind: 'hazard', w: 0.9, h: 0.2 }, x - 0.1, FLOOR + 1.0, z, -Math.PI / 2, 0, Math.PI / 2); }
  p.decal({ kind: 'stencil', text: 'MAX 3 T', size: 0.16, worn: 0.25 }, 12.4, SERVICE_SILL - 0.16, WALK_Z + 0.056);
  fringe(p, [10.4, SERVICE_SILL - 0.31, WALK_Z + 0.03], [14.4, SERVICE_SILL - 0.31, WALK_Z + 0.03], { max: 0.5, seed: 31, cover: 0.5 });
  // The ramp's own underside: sheets on angle, and one strip still lit in there.
  const rise = Math.atan2(SERVICE_SILL - FLOOR, LOBBY_ENTRY_X - RAMP_START), long = Math.hypot(SERVICE_SILL - FLOOR, LOBBY_ENTRY_X - RAMP_START), soffit = new Part();
  for (let k = 1; k < 7; k++) for (const s of [-1, 1]) panel(soffit, (['plain', 'ribbed', 'perf'] as const)[(k + (s > 0 ? 1 : 0)) % 3]!, k * long / 7 + 0.03, (k + 1) * long / 7 - 0.03, s > 0 ? 0.04 : -RAMP_W / 2 + 0.1, s > 0 ? RAMP_W / 2 - 0.1 : -0.04, 0, { paint: k % 2 ? 'galv' : 'aluminiumDark', metal: 'stainless', frost: 0.3, seed: hash(k, s) });
  p.mergeAt(soffit, new THREE.Matrix4().makeRotationZ(rise).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(RAMP_START + 0.3 * Math.sin(rise), FLOOR - 0.3 * Math.cos(rise), RAMP_Z));
  p.merge(growStrip(1.8, { color: COLD, strength: 1.9, frost: 0.4, lamp: [22, 7] }), 7.3, FLOOR + height(7.3) - 0.52, RAMP_Z, 0, Math.PI / 2);
  // Crates of empty trays under the low end.
  for (const [x, z, w, h, s] of [[3.1, -96.2, 1.0, 0.62, 1], [3.0, -97.6, 0.9, 0.5, 2], [4.75, -97.0, 0.9, 0.8, 3], [4.8, -95.9, 0.8, 0.5, 4], [5.3, -98.2, 0.8, 0.95, 5]] as const) {
    const paint: Paint = hash(s, 4) > 0.5 ? 'pvcGrey' : 'tealGrey';
    p.add(paint, box(w, h, 0.62, 0.02, { open: ['-y'] }).translate(x, FLOOR + h / 2, z), { slide: true, frost: 0.3 }); p.add(paint, box(w + 0.05, 0.05, 0.67, 0.012).translate(x, FLOOR + h, z), { slide: true, frost: 0.8 });
    for (const e of [-1, 1]) for (let k = 0; k < 5; k++) p.add(paint, box(0.035, h - 0.1, 0.02, 0.004).translate(x + (k / 4 - 0.5) * (w - 0.1), FLOOR + h / 2, z + e * 0.316), { frost: 0.3 });
  }
  p.merge(lowLamp(1.6, { color: AMBER, strength: 1.8, wash: [1.6, 0.34], frost: 0.2, lamp: [20, 7] }), 12.4, under - 0.24, -98.6, 0, Math.PI / 2);
  p.place(b, [0, 0, 0]);
}

/** The guards' rack: charcoal cabinet, a lit alcove for the Scatter-Blaster, empty clips where others hung. */
function securityRack(b: LevelBuilder) {
  const p = new Part(), W = 2.5, H = 2.65, D = 0.63, frost = 0.16, coat = { slide: true as const, frost };
  // Local frame: facing +z, foot of the cabinet's face at the origin.
  for (const s of [-1, 1]) p.add('charcoal', box(0.24, H, D, 0.02, { open: ['-y', '-z'] }).translate(s * (W / 2 - 0.12), H / 2, -D / 2), coat);
  p.add('charcoal', box(W, 0.56, D, 0.02, { open: ['-z'] }).translate(0, H - 0.28, -D / 2), coat); p.add('charcoal', box(W, 0.62, D, 0.02, { open: ['-z', '-y'] }).translate(0, 0.31, -D / 2), coat);
  p.add('perf', box(W - 0.46, 1.5, 0.02, 0.003, { open: ['-z'] }).translate(0, 1.36, -0.13), { slide: true, frost: 0.1 });
  for (const s of [-1, 1]) for (const e of [-1, 1]) p.add('amber', box(0.05, 0.05, 0.02, 0.004).translate(s * (W / 2 - 0.27), 1.36 + e * 0.72, 0.004), {});
  p.add('stainless', box(W - 0.44, 0.05, 0.4, 0.008).translate(0, 0.645, -0.05), coat); p.add('rubber', box(W - 0.52, 0.012, 0.32, 0.003).translate(0, 0.676, -0.05), {});
  // Cradle arms for the gun, and the clips that lost theirs.
  for (const dx of [0.71, -0.58]) { p.add('castDark', box(0.08, 0.46, 0.05, 0.01).translate(dx, 1.2, -0.1), {}); p.add('rubber', box(0.13, 0.07, 0.3, 0.015).translate(dx, 1.03, 0.04), {}); p.add('rubber', box(0.09, 0.16, 0.03, 0.01).translate(dx, 1.1, 0.18), {}); }
  for (let k = 0; k < 6; k++) { const x = -0.9 + k * 0.36; p.add('stainless', tube([[x, 1.94, -0.11], [x, 1.9, 0.02], [x, 1.98, 0.06]], 0.011, 6), {}); p.decal({ kind: 'plate', title: `B${k + 1}`, w: 0.09, h: 0.05 }, x, 1.79, -0.119); }
  // Drawers below, one left open.
  for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.72, out = k === 2 ? 0.16 : 0; p.add('steelDark', box(0.66, 0.42, 0.03 + out, 0.01, { open: ['-z'] }).translate(x, 0.33, (0.03 + out) / 2), coat); handle(p, x, 0.45, 0.03 + out, 0.24, frost, 'stainless'); p.decal({ kind: 'scuff', w: 0.5, h: 0.3, seed: k, strength: 0.5 }, x, 0.24, 0.031 + out); }
  p.merge(growStrip(W - 0.6, { color: AMBER, strength: 2.6, housing: 'castDark' }), 0, 2.06, 0.02); p.lamp(0, 1.95, 0.55, 0xffc387, 30, 6.5);
  p.wash(AMBER, 0.3, 2.6, 2.0, 0, 1.3, -0.115);
  p.lens(box(W - 0.3, 0.025, 0.012, 0.004, { open: ['-z'] }).translate(0, H - 0.5, 0.005), AMBER, 1.6);
  rime(p, [-W / 2, H, -0.03], [W / 2, H, -0.03], { r: 0.035, seed: 8 }); fringe(p, [-W / 2, H - 0.02, 0.01], [W / 2, H - 0.02, 0.01], { max: 0.2, seed: 3, cover: 0.4 });
  // The locker beside it, with a jerry can's worth of kit on top.
  p.add('teal', box(0.67, 0.3, 0.75, 0.025, { open: ['-y'] }).translate(-1.48, 0.15, -0.06), { slide: true, frost: 0.25 }); p.add('castGrey', box(0.7, 0.04, 0.78, 0.01).translate(-1.48, 0.31, -0.06), { slide: true, frost: 0.4 });
  for (const s of [-1, 1]) p.add('stainless', box(0.06, 0.1, 0.02, 0.005).translate(-1.48 + s * 0.2, 0.26, 0.325), { frost });
  p.place(b, [12.41, FLOOR, -89.37], Math.PI);
}

/** A plant trolley left on the lane, its two trays frozen as they stood. */
function trayTrolley(b: LevelBuilder) {
  const p = new Part(), x = 6.4, z = -89.85, frost = 0.25, tiles: SeedlingTile[] = [], rnd = makeRng(183);
  for (const y of [0.24, 0.53]) {
    p.add('aluminium', box(2.0, 0.05, 0.96, 0.012).translate(0, y, 0), { slide: true, frost });
    for (const s of [-1, 1]) p.add('aluminiumDark', box(2.04, 0.09, 0.03, 0.006).translate(0, y + 0.03, s * 0.49), { slide: true, frost });
  }
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    p.add('stainless', rod(0.022, 0.42, 8).translate(s * 0.93, 0.16, e * 0.42), { frost });
    p.add('rubber', turn([[0.03, -0.028], [0.1, -0.028], [0.112, -0.015], [0.112, 0.015], [0.1, 0.028], [0.03, 0.028]], 16).rotateX(Math.PI / 2).translate(s * 0.78, 0.113, e * 0.37), { frost: 0.2 });
    p.add('castGrey', box(0.1, 0.1, 0.09, 0.01).translate(s * 0.78, 0.19, e * 0.37), { frost });
  }
  p.add('stainless', tube([[-0.93, 0.5, -0.42], [-1.02, 0.95, -0.42], [-1.1, 1.1, -0.38], [-1.13, 1.12, -0.3], [-1.13, 1.12, 0.3], [-1.1, 1.1, 0.38], [-1.02, 0.95, 0.42], [-0.93, 0.5, 0.42]], 0.02, 8), { frost });
  p.add('rubber', rod(0.028, 0.5, 8).rotateX(Math.PI / 2).translate(-1.13, 1.12, -0.25), {});
  for (const dx of [-0.5, 0.48]) {
    p.add('rubber', box(0.86, 0.06, 0.82, 0.012).translate(dx, 0.585, 0), { slide: true, frost: 0.15 });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (!(dx > 0 && i && j)) tiles.push({ pos: [x + dx + (i - 0.5) * TILE, FLOOR + 0.612, z + (j - 0.5) * TILE], yaw: Math.floor(rnd() * 4) * Math.PI / 2, scale: 1, height: 1.2 + rnd() * 0.6, light: 0.9, rose: 0, shape: Math.floor(rnd() * 3) });
    rime(p, [dx - 0.43, 0.615, 0.41], [dx + 0.43, 0.615, 0.41], { r: 0.018, seed: dx * 9, needles: 4 });
  }
  fringe(p, [-0.95, 0.5, 0.5], [0.95, 0.5, 0.5], { max: 0.16, seed: 6, cover: 0.5 });
  p.merge(nameplate('TROLLEY 6', ['RINSE BEFORE USE'], 0.24, 0.1), 0.3, 0.56, 0.508);
  p.place(b, [x, FLOOR, z]);
  const { group, update } = frozenSeedlings(tiles); b.live(group, [x, FLOOR + 1, z], update);
}

/* ------------------------------------------------------------------ the washdown lock */
interface InspectionMain { flange: V3; line: V3[]; bore: number }
export function dressLock(b: LevelBuilder, roof: Height, cageZ: number, main: InspectionMain) {
  const plan: Outline = [[TRANSFER_X, -96.9], [18.7, -98.05], [23.15, -97.75], [GATE_X, -92.69], [GATE_X, -88.67], [22.6, -88.67], [TRANSFER_X, -90.55]];
  const hole = mainThroughWall(main.flange, main.bore), [, axis] = main.flange;
  walls(b, {
    outline: plan, face: 0, floor: FLOOR, roof, seed: 29, services: 'none',
    style: steel({ panel: 'white', lower: 'tank', frame: 'aluminium', metal: 'stainless', band: null, kinds: ['plain', 'plain', 'split', 'plain'], lowerKinds: ['plain'], pitch: 2.0, frost: 0.16, row: 1.45, plinth: 'pvcTeal' }),
    openings: [{ edge: 2, along: hole.from, width: hole.long * 2 + 0.04, bottom: axis - hole.tall - 0.02, top: axis + hole.tall + 0.02, bare: true }, { edge: 3, along: GATE_Z + 92.69, width: GATE_W, bottom: FLOOR, top: FLOOR + 2.51 }, { edge: 6, along: -90.55 - TRANSFER_Z, width: TRANSFER_W, bottom: FLOOR, top: FLOOR + 4.4 }],
  });
  sheetRoof(b, [TRANSFER_X + 0.02, -98.05, GATE_X, -88.67], roof, { px: 1.5, pz: 1.9, seed: 21, frost: 0.14, lots: ['white', 'whiteCool', 'white', 'tank'], beam: 'aluminium', deep: 0.14 });
  deck(b, PLAN, plan, FLOOR, 0.2);
  const p = new Part();
  cage(p, cageZ, main);
  inspectionMain(p, main);
  sprayArch(p);
  gateStation(p);
  // Rails for the plant trolley, let into the floor.
  for (const dz of [-0.48, 0.48]) for (const [a, c] of [[[17.5, -93.15], [19.7, -93.15]], [[19.7, -93.15], [24.07, -90.35]], [[24.07, -90.35], [27.2, -90.27]]] as const) p.add('stainless', tube([[a[0], FLOOR + 0.002, a[1] + dz], [c[0], FLOOR + 0.002, c[1] + dz]], 0.022, 6, { swap: true }), { frost: 0.1 });
  // The rinse wall opposite the cage: a trough, two hoses on their reels, brushes, and the drum they dosed from.
  const q = new Part(), frost = 0.2;
  q.add('stainless', barX([[0, 0.92], [0.42, 0.92], [0.44, 0.9], [0.4, 0.62], [0.3, 0.58], [0, 0.58]], 2.6, { bevel: 0.008 }).translate(-1.3, 0, 0.09), { slide: true, frost });
  q.add('black', box(2.44, 0.006, 0.3, 0.002, { open: ['-y'] }).translate(0, 0.922, 0.3), {}); q.add('basinIce', box(2.4, 0.01, 0.28, 0.004, { open: ['-y'] }).translate(0, 0.924, 0.3), { slide: true, frost: 0.4 });
  fringe(q, [-1.28, 0.6, 0.46], [1.28, 0.6, 0.46], { max: 0.4, seed: 5, cover: 0.5 }); rime(q, [-1.3, 0.93, 0.52], [1.3, 0.93, 0.52], { r: 0.022, seed: 3 });
  const feed = pipe(q, [[-1.3, 1.62, 0.17], [1.35, 1.62, 0.17]], 0.045, { paint: 'pvcTeal', joint: 'castGrey', flange: 0, frost: 0.25, ice: 0.16 });
  for (const x of [-0.8, 0, 0.8]) { valve(q, feed.station(x + 1.3), 0.045, { up: [0, 0, 1], size: 0.09, frost }); q.add('stainless', tube([[x, 1.6, 0.19], [x, 1.42, 0.2], [x, 1.3, 0.28], [x, 1.18, 0.3]], 0.017, 7), { frost }); }
  q.place(b, [24.9, FLOOR, -88.67], Math.PI);
  for (const [x0, seed] of [[-0.5, 3], [0.62, 8]] as const) {
    const r = new Part();
    r.add('castTeal', turn([[0.27, 0], [0.27, 0.02], [0.12, 0.03], [0.12, 0.17], [0.27, 0.18], [0.27, 0.2], [0, 0.2]], 20).rotateX(Math.PI / 2), { frost: 0.2 });
    for (let k = 0; k < 4; k++) r.add('rubber', tube(Array.from({ length: 25 }, (_, i): V3 => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * (0.16 + k * 0.012), Math.sin(a) * (0.16 + k * 0.012), 0.045 + k * 0.034]; }), 0.017, 6), { frost: 0.1 });
    hose(r, [0.18, -0.02, 0.1], [0.24, -1.0, 0.14], 0.017, { sag: 0.05, out: [0.1, 0, 0.1], frost: 0.15 }); r.add('stainless', turn([[0.024, 0], [0.024, 0.09], [0.012, 0.13], [0.012, 0.2], [0, 0.2]], 8).translate(0.24, -1.18, 0.14), { frost });
    r.decal({ kind: 'drip', w: 0.5, h: 0.9, seed, strength: 0.4 }, 0, -0.65, 0.004);
    p.mergeAt(r, new THREE.Matrix4().makeRotationY(Math.PI - 0.324).setPosition(20.1 + x0 * 0.95, FLOOR + 1.85, -89.63 + x0 * 0.32 - 0.11));
  }
  for (const [rx, rz, x, z, s] of [[1.0, 0.6, 20.6, -93.4, 11], [0.7, 0.9, 23.2, -92.2, 12], [0.6, 0.4, 25.8, -89.4, 13]] as const) puddle(p, rx, rz, x, FLOOR, z, s);
  p.place(b, [0, 0, 0]);
  portal(b, [GATE_X, FLOOR, GATE_Z], 'z', GATE_W, 2.51, { frame: 'aluminium', strength: 2.2, frost: 0.14, ice: 0.16 });

  // Flat clinical panels in the ceiling, one of them failing to a glow; amber by the release.
  for (const [x, z, k, lamp] of [[19.2, -92.2, 2.2, [44, 10]], [22.4, -91.0, 2.2, undefined], [25.4, -91.0, 2.1, [38, 9]], [22.6, -93.6, 0.3, undefined]] as [number, number, number, [number, number] | undefined][])
    hungLight(b, [x, roof(x, z) - 0.32, z], 1.7, roof(x, z), { color: COLD, strength: k, lamp, axis: 'z', width: 0.5, ice: 0.12, frost: 0.2, housing: 'white' });
}

/** The inspection chamber: a stainless bench, a hood, thick frosted polycarbonate at one end and bars at the other, and a lit
 * diffuser behind, so whatever is inside is a clear shape from the door. */
function cage(p: Part, z: number, { flange, bore }: InspectionMain) {
  const q = new Part(), frost = 0.2, coat = { slide: true as const, frost }, X0 = 17.6, X1 = 24.08, L = X1 - X0, back = -96.5;
  const Y = (y: number) => FLOOR + y;
  // Bench: panelled doors under a rolled top.
  q.add('steelDark', box(L, 0.1, 0.24, 0.01, { open: ['-y'] }).translate((X0 + X1) / 2, Y(0.05), z - 0.02), coat);
  for (let k = 0; k < 6; k++) {
    const w = L / 6, x0 = X0 + k * w;
    panel(q, (['hatch', 'plain', 'vent', 'plain', 'hatch', 'perf'] as const)[k]!, x0, x0 + w, Y(0.1), Y(0.72), z + 0.17, { paint: k % 2 ? 'tank' : 'stainless', metal: 'stainless', frost, seed: hash(k, 6) });
  }
  q.add('stainless', barX([[-0.2, 0.7], [0.19, 0.7], [0.21, 0.73], [0.2, 0.8], [-0.2, 0.8]].map(([a, y]): V2 => [a!, y!]), L, { bevel: 0.006 }).translate(X0, FLOOR, z), coat);
  // Hood.
  q.add('white', barX([[-0.2, 2.18], [0.12, 2.18], [0.168, 2.24], [0.168, 3.0], [0.1, 3.09], [-0.2, 3.09]], L, { bevel: 0.008 }).translate(X0, FLOOR, z), { ...coat, shade: 0.96 });
  q.add('stainless', box(L - 0.02, 0.05, 0.02, 0.004, { open: ['-z'] }).translate((X0 + X1) / 2, Y(2.27), z + 0.176), coat); q.add('stainless', box(L - 0.02, 0.05, 0.02, 0.004, { open: ['-z'] }).translate((X0 + X1) / 2, Y(2.96), z + 0.176), coat);
  for (let x = X0 + 0.2; x < X1; x += 0.47) for (const y of [2.27, 2.96]) q.add('stainless', hexBolt(0.012).translate(x, Y(y), z + 0.186), { frost });
  for (const [x, t] of [[18.35, 'vent'], [22.75, 'vent']] as const) panel(q, t, x - 0.55, x + 0.55, Y(2.36), Y(2.88), z + 0.158, { paint: 'whiteCool', metal: 'stainless', frost, seed: x % 1 });
  fringe(q, [X0 + 0.7, Y(2.18), z + 0.12], [21.7, Y(2.18), z + 0.12], { max: 0.16, seed: 3, cover: 0.5 }); rime(q, [X0, Y(3.1), z + 0.05], [X1, Y(3.1), z + 0.05], { r: 0.035, seed: 9 });
  // Posts: gasketed frames with toggle clamps.
  for (const x of [18.33, 20.08, 21.86, 23.98]) {
    if (x === 20.08) continue;
    q.add('stainless', box(0.13, 1.42, 0.3, 0.012).translate(x, Y(1.49), z), coat); q.add('rubber', box(0.17, 1.4, 0.05, 0.006).translate(x, Y(1.49), z), {});
    for (const y of [1.05, 1.92]) { q.add('castDark', box(0.06, 0.13, 0.05, 0.008).translate(x, Y(y), z + 0.17), { frost }); q.add('amber', rod(0.012, 0.14, 6).rotateX(0.35).translate(x, Y(y + 0.02), z + 0.19), {}); }
  }
  q.add('steelDark', box(0.55, 1.4, 0.3, 0.012).translate(17.97, Y(1.49), z), coat);
  q.merge(controlBox(0.3, 0.44, 0.1, { paint: 'pvcWhite', lamp: 0xffb45c, glands: 2, frost }), 17.95, Y(1.5), z + 0.15);
  // Polycarbonate: its rime grows in from the edges and leaves the middle clear.
  for (const [x, y, s, w, h] of [[18.72, 1.06, 0, 0.72, 0.6], [21.5, 1.02, 1, 0.66, 0.52], [18.66, 1.98, 2, 0.6, 0.5], [21.52, 1.98, 0, 0.6, 0.46], [20.1, 0.92, 1, 1.4, 0.26]] as const) q.decal({ kind: 'frost', w, h, seed: s, strength: 0.75 }, x, Y(y), z + 0.024);
  // Bars: stainless, straight, through two flat rails.
  for (const y of [0.98, 1.98]) q.add('stainless', box(2.0, 0.07, 0.03, 0.006).translate(22.92, Y(y), z + 0.05), coat);
  for (let k = 0; k < 12; k++) q.add('stainless', rod(0.019, 1.38, 10).translate(22.04 + k * 0.16, Y(0.8), z + 0.05), { frost: 0.3 });
  // Inside: a slatted bed, side walls, and the diffuser.
  for (let x = 17.75; x < 24; x += 0.12) q.add('galv', box(0.05, 0.03, back * -1 + z - 0.3, 0.004).translate(x, Y(1.075), (back + z) / 2 + 0.02), { frost: 0.3 });
  for (const zz of [-95.97, -95.23]) q.add('stainless', tube([[17.6, Y(1.1), zz], [24.05, Y(1.1), zz]], 0.026, 7, { swap: true }), { frost });
  q.add('aluminium', box(L, 1.02, 0.02, 0.003, { open: ['-z'] }).translate((X0 + X1) / 2, Y(0.55), back + 0.3), coat);
  for (let k = 0; k < 4; k++) {
    const w = L / 4, x = X0 + (k + 0.5) * w;
    q.lens(box(w - 0.12, 1.62, 0.012, 0.004, { open: ['-z'] }).translate(x, Y(2.02), back), COLD, k === 0 ? 0.24 : 0.42);
    q.add('stainless', box(0.1, 1.86, 0.06, 0.008).translate(X0 + k * w, Y(2.02), back + 0.02), coat);
    for (const e of [-1, 1]) q.decal({ kind: 'frost', w: 0.7, h: 0.8, seed: k + (e > 0 ? 1 : 0), strength: 0.8 }, x + e * (w / 2 - 0.4), Y(1.6), back + 0.008);
  }
  for (const y of [1.14, 2.9]) q.add('stainless', box(L, 0.1, 0.06, 0.008).translate((X0 + X1) / 2, Y(y), back + 0.02), coat);
  q.lamp(20.36, Y(2.5), -95.75, COLD, 22, 6); q.lamp(22.92, Y(2.4), -95.7, 0xffc387, 22, 5);
  q.merge(growStrip(3.4, { color: COLD, strength: 2.4 }), 20.2, Y(2.6), -95.5, 0, Math.PI / 2);
  // The bore it leaves by.
  const [fx, fy, fz] = flange, port = new Part();
  // The end of the cage, closed from the floor to the top of the hood.
  port.add('stainless', plate([[-0.9, -1.3], [1.09, -1.3], [1.09, 1.785], [-0.9, 1.785]], 0.15, { c: 0.01, back: true, holes: [oval(bore + 0.03, bore + 0.03)] }).translate(0, 0, -0.016), { ...coat, shade: 0.86 });
  port.add('castTeal', turn([[bore, -0.19], [bore, 0.16], [0.52, 0.18], [0.66, 0.18], [0.68, 0.15], [0.68, -0.066]], 28).rotateX(Math.PI / 2), { slide: true, frost: 0.3 });
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; port.add('stainless', hexBolt(0.028).translate(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.18), { frost }); }
  for (let k = 0; k < 7; k++) { const a = Math.PI * (0.1 + k * 0.13); port.ice(ball(0.045 + hash(k) * 0.03, 6).translate(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.16), 0.8); }
  q.merge(port, fx, fy, fz, -Math.PI / 2);
  // Drip and coolant lines along the hood.
  for (const [y, zz, r, paint] of [[3.34, z - 0.35, 0.12, 'pvcWhite'], [3.62, z - 0.65, 0.085, 'copper']] as const) { const line = pipe(q, [[17.4, Y(y), zz], [24.2, Y(y), zz], [24.2, Y(y), -96.7]], r, { paint, joint: 'castTeal', frost: 0.25, ice: 0.22, seg: 12 }); for (const s of [1.2, 3.6, 5.9]) support(q, line.station(s), r, { kind: 'stand', reach: 0.24, frost }); }
  p.merge(q);
}

const oval = (rx: number, ry: number): V2[] => Array.from({ length: 40 }, (_, i): V2 => { const a = i / 40 * Math.PI * 2; return [Math.cos(a) * rx, Math.sin(a) * ry]; });
/** The main itself, from the end of the cage to the wall and on behind it: lined and dark inside, so what goes in is seen to go
 * down a pipe, and is round the bend before it is gone. */
function inspectionMain(p: Part, { flange, line, bore }: InspectionMain) {
  const [x, y, z] = flange, R = bore + 0.09, frost = 0.26, coat = { slide: true as const, frost };
  p.add('steelDark', tube([[x - 0.02, y, z], ...line.slice(1)], bore, 28, { inside: true }), { slide: true, wet: 0.5, shade: 0.5 });
  for (const s of [0.42, 0.92]) p.add('castDark', turn([[bore + 0.004, -0.03], [bore - 0.012, -0.022], [bore - 0.012, 0.022], [bore + 0.004, 0.03]], 28).rotateZ(Math.PI / 2).translate(x + s, y, z), { shade: 0.6 });
  const [ex, ey, ez] = line.at(-1)!;
  p.add('black', turn([[bore, 0], [0, 0]], 28).translate(ex, ey + 0.01, ez), {});
  // Outside: a short length of teal main with a bolted joint, lagged with frost where the cold gets out.
  p.add('castTeal', tube([[x + 0.12, y, z], [x + 1.6, y, z]], R, 28), coat);
  for (const [at, r, w] of [[x + 0.17, R + 0.13, 0.05], [x + 0.45, R + 0.11, 0.045], [x + 0.55, R + 0.11, 0.045]] as const) {
    p.add('castTeal', turn([[R - 0.01, -w], [r - 0.01, -w], [r, -w + 0.01], [r, w - 0.01], [r - 0.01, w], [R - 0.01, w]], 28).rotateZ(Math.PI / 2).translate(at, y, z), coat);
    for (let k = 0; k < 14; k++) { const a = (k + 0.5) / 14 * Math.PI * 2; for (const s of [-1, 1]) p.add('stainless', hexBolt(0.02).rotateY(s * Math.PI / 2).translate(at + s * w, y + Math.cos(a) * (R + 0.062), z + Math.sin(a) * (R + 0.062)), { frost }); }
  }
  p.add('rubber', turn([[R, -0.006], [R + 0.1, -0.006], [R + 0.1, 0.006], [R, 0.006]], 28).rotateZ(Math.PI / 2).translate(x + 0.5, y, z), {});
  fringe(p, [x + 0.24, y - R + 0.01, z + 0.1], [x + 0.95, y - R + 0.01, z + 0.1], { max: 0.3, seed: 12, cover: 0.6 });
  rime(p, [x + 0.24, y + R, z], [x + 0.9, y + R, z], { r: 0.045, seed: 14 });
  // The saddle that carries it, down to the floor.
  p.add('galvDark', box(0.16, 0.05, 0.94, 0.006).translate(x + 0.72, FLOOR + 0.03, z), coat);
  for (const s of [-1, 1]) p.add('galvDark', box(0.1, y - FLOOR - 0.16, 0.07, 0.006).translate(x + 0.72, FLOOR + (y - FLOOR - 0.16) / 2, z + s * 0.36), coat);
  p.add('galvDark', ringArc(R + 0.02, 0.12).translate(x + 0.72, y, z), coat);
  // A cover plate over the square hole cut for it. The wall runs at a slant, so the pipe goes through it as an oval.
  const { at, long, tall, along: [dx, dz] } = mainThroughWall(flange, bore);
  const cover = new Part(), w = long + 0.24, h = tall + 0.24, c = 0.14;
  cover.add('stainless', plate([[-w, -h + c], [-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c]], 0.03, { c: 0.006, back: true, holes: [oval(long + 0.015, tall + 0.015)] }), coat);
  cover.add('rubber', plate(oval(long + 0.05, tall + 0.05), 0.02, { c: 0.004, holes: [oval(long - 0.01, tall - 0.01)] }).translate(0, 0, 0.014), {});
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) cover.add('stainless', hexBolt(0.016).translate((w - c - 0.04) * (k - 2) / 2, s * (h - 0.05), 0), { frost });
    for (let k = 0; k < 4; k++) cover.add('stainless', hexBolt(0.016).translate(s * (w - 0.05), (h - c - 0.02) * (k - 1.5) / 1.5, 0), { frost });
  }
  p.merge(cover, at - dz * 0.1, y, z + dx * 0.1, Math.atan2(-dz, dx));
  p.decal({ kind: 'plate', title: 'INSPECTION MAIN', lines: ['DRY LINE', 'NO ENTRY'], w: 0.26, h: 0.13 }, x + 0.98, y + 0.06, z + R + 0.004);
}
/** Where the main goes through the lock's slanted east wall: how far along it, and the oval it makes there. */
const EAST: Outline = [[23.15, -97.75], [GATE_X, -92.69]];
function mainThroughWall([, , z]: V3, bore: number) {
  const [[ax, az], [cx, cz]] = EAST as [[number, number], [number, number]], L = Math.hypot(cx - ax, cz - az), dx = (cx - ax) / L, dz = (cz - az) / L, tall = bore + 0.09;
  return { at: ax + (z - az) * dx / dz, from: (z - az) / dz, long: tall / dz, tall, along: [dx, dz] as const };
}
/** The lower half of a hoop round the x axis: what a pipe lies in. */
const ringArc = (r: number, w: number) => tube(Array.from({ length: 17 }, (_, i): V3 => { const a = Math.PI * (0.08 + 0.84 * i / 16); return [0, -Math.sin(a) * r, Math.cos(a) * r]; }), w / 4, 8);

/** The arch every load rolled through: a stainless hoop with nozzles, its pump box, and the ice it was last wet with. */
function sprayArch(p: Part) {
  const q = new Part(), hw = 1.5, h = 2.75, frost = 0.3, loop = (dx: number, r: number): V3[] => [[dx, 0.05, -hw - r], [dx, h - 0.3, -hw - r], [dx, h - 0.06 + r, -hw + 0.24], [dx, h + r, -hw + 0.34], [dx, h + r, hw - 0.34], [dx, h - 0.06 + r, hw - 0.24], [dx, h - 0.3, hw + r], [dx, 0.05, hw + r]];
  for (const dx of [-0.4, 0.4]) q.add('stainless', tube(loop(dx, 0), 0.034, 10), { slide: true, frost });
  for (const [y, z] of [[0.6, -hw], [1.4, -hw], [2.2, -hw], [0.6, hw], [1.4, hw], [2.2, hw]] as const) q.add('stainless', rod(0.022, 0.8, 7).rotateZ(-Math.PI / 2).translate(-0.4, y, z), { frost });
  for (const z of [-0.8, 0, 0.8]) q.add('stainless', rod(0.022, 0.8, 7).rotateZ(-Math.PI / 2).translate(-0.4, h, z), { frost });
  const nozzle = (x: number, y: number, z: number, rx: number) => q.add('castTeal', turn([[0.02, 0], [0.02, 0.05], [0.034, 0.06], [0.034, 0.09], [0.012, 0.11], [0, 0.11]], 8).rotateX(rx).translate(x, y, z), { frost });
  for (const dx of [-0.4, 0.4]) { for (const y of [0.4, 1.0, 1.8]) { nozzle(dx, y, -hw + 0.02, Math.PI / 2); nozzle(dx, y, hw - 0.02, -Math.PI / 2); } for (const z of [-0.9, -0.3, 0.3, 0.9]) nozzle(dx, h - 0.02, z, Math.PI); }
  for (const s of [-1, 1]) q.add('castGrey', box(1.1, 0.04, 0.2, 0.008, { open: ['-y'] }).translate(0, 0.02, s * hw), { frost: 0.5 });
  for (const dx of [-0.4, 0.4]) { fringe(q, [dx, h - 0.03, -1.1], [dx, h - 0.03, 1.1], { max: 0.34, seed: 3 + dx, cover: 0.55 }); rime(q, [dx, h + 0.04, -1.1], [dx, h + 0.04, 1.1], { r: 0.026, seed: 5 + dx }); }
  p.merge(q, 19.25, FLOOR, -92.62);
}

/** The operator's corner: the yellow post the release lever stands on, lit from above. */
function gateStation(p: Part) {
  const [lx, , lz] = LEVER_POS, q = new Part(), frost = 0.1;
  q.add('amber', box(0.44, 1.76, 0.22, 0.02, { open: ['-y'] }).translate(0.19, 0.88, 0), { slide: true, frost }); q.add('castDark', box(0.56, 0.08, 0.34, 0.012, { open: ['-y'] }).translate(0.19, 0.04, 0), { frost });
  q.add('steelDark', box(0.34, 0.6, 0.03, 0.008).translate(0.19, 1.36, 0.115), { slide: true }); for (const x of [0.05, 0.33]) for (const y of [1.1, 1.62]) q.add('stainless', screw(0.012).translate(x, y, 0.131), {});
  q.decal({ kind: 'hazard', w: 0.42, h: 0.14 }, 0.19, 0.76, 0.111); q.decal({ kind: 'scuff', w: 0.4, h: 0.5, seed: 1, strength: 0.6 }, 0.19, 0.42, 0.111);
  q.merge(bulkhead({ color: AMBER, strength: 3, lamp: [30, 6.5], wash: [1.0, 0.36], frost: 0.1 }, 0.14), 0.5, 2.6, 0.18, -0.7);
  conduit(q, [[0.3, 1.76, -0.04], [0.3, 2.5, -0.04], [0.78, 2.5, -0.02]], { n: 2, out: [0, 0, 1], frost: 0.1 });
  p.merge(q, lx, FLOOR, lz - 0.015);
}

/* ------------------------------------------------------------------ the intake */
export function dressIntake(b: LevelBuilder, roof: Height) {
  const plan: Outline = [[GATE_X, -92.11], [31.79, -92.11], [NURSERY_X, -91.72], [NURSERY_X, -88.72], [31.97, -88.53], [GATE_X, -88.65]];
  walls(b, {
    outline: plan, face: 0, floor: FLOOR, roof, seed: 47, services: 'pipes', style: steel({ panel: 'sage', lower: 'sageGrey', frame: 'aluminiumDark', pitch: 1.9, frost: 0.2 }),
    openings: [{ edge: 2, along: NURSERY_Z + 91.72, width: 2.76, bottom: NURSERY_SILL, top: NURSERY_SILL + 3.4 }, { edge: 5, along: -88.65 - GATE_Z, width: GATE_W, bottom: FLOOR, top: FLOOR + 2.51 }],
  });
  sheetRoof(b, [GATE_X, -92.11, NURSERY_X, -88.53], roof, { px: 1.45, pz: 1.8, seed: 33, frost: 0.24, lots: ['aluminium', 'galv', 'aluminiumDark'], deep: 0.15 });
  deck(b, PLAN, [[GATE_X, -92.11], [30.05, -92.11], [30.05, -88.58], [GATE_X, -88.65]], FLOOR, 0.2);
  deck(b, PLAN, [[30.04, -92.11], [31.79, -92.11], [NURSERY_X, -91.72], [NURSERY_X, -88.72], [31.97, -88.53], [30.04, -88.58]], NURSERY_SILL, 0.3);
  ramp(b, [28.7, FLOOR, NURSERY_Z], [30.05, NURSERY_SILL, NURSERY_Z], 3.45, { deck: PLAN, frost: 0.2 });
  const p = new Part();
  for (const [x, w, s] of [[31.6, 1.0, 4], [29.2, 0.9, 6]] as const) p.merge(cabinet(w, 1.25, 0.16, { paint: 'sageGrey', doors: 2, frost: 0.2, seed: s, lamps: [0x9fe6bf] }), x, (x > 30 ? NURSERY_SILL : FLOOR) + 0.5, -88.72 + (x > 30 ? 0.03 : 0), Math.PI);
  p.merge(fanUnit(0.3, 0.16, { frost: 0.3 }), 28.3, FLOOR + 2.9, -88.76, Math.PI);
  p.merge(bulkhead({ color: AMBER, strength: 2.8, lamp: [36, 8], wash: [0.9, 0.24], frost: 0.2 }, 0.14), 32.2, NURSERY_SILL + 2.3, -91.86);
  p.merge(growStrip(0.8, { color: ROSE, strength: 1.5, frost: 0.3 }), 31.6, NURSERY_SILL + 2.2, -88.75, Math.PI);
  puddle(p, 0.6, 0.5, 29.0, FLOOR, -91.4, 21);
  p.place(b, [0, 0, 0]);
  for (const [x, k, lamp] of [[29.4, 2.2, [50, 8.5]], [31.9, 1.7, undefined]] as [number, number, [number, number] | undefined][]) hungLight(b, [x, roof(x, NURSERY_Z) - 0.34, NURSERY_Z], 1.6, roof(x, NURSERY_Z), { color: JADE, strength: k, lamp, axis: 'z', width: 0.4, ice: 0.2, frost: 0.3 });
}
