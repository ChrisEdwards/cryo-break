// Every part of the frozen ring's kit in one place, for judging up close: ?level=kit-lab. Add a part to the kit, add
// it here, and add a view of it to scripts/playtests/kit-lab.js.
import { foundryLab } from './foundry-lab';
import { blockIncline, blockMesh, blockWalls, slabGeometry, type Outline } from '../levels/shared/blockout';
import { ceiling } from '../levels/kit/ceiling';
import { AMBER, bulkhead, growStrip, lantern, lowLamp, mount, panelLight } from '../levels/kit/fixtures';
import { CRYO_FLOOR, deck, floorPlan } from '../levels/kit/floor';
import { handValve } from '../levels/kit/hand-valve';
import { drift, patch } from '../levels/kit/drift';
import { glaze, puddle, rime, skirt } from '../levels/kit/ice';
import { collidersOnly, Part } from '../levels/kit/paint';
import { cableTray, gauge, hose, pipe, sightGlass, support, valve } from '../levels/kit/pipes';
import { edge, rail, ramp, stairs } from '../levels/kit/stairs';
import { PLANT_WALL, STEEL_WALL, TEAL_WALL, WHITE_WALL, walls } from '../levels/kit/walls';
import { conduit, ladder, pressureHatch } from '../levels/kit/access';
import { cabinet, controlBox, fanUnit, lyingTank, motor, pumpSet, skid, vessel } from '../levels/kit/machines';
import { arc } from '../levels/kit/run';
import { bend } from '../levels/kit/shape';
import { clad, drumWall, quilt, vaultWall } from '../levels/kit/surface';
import { coolantMain, goldLine } from '../levels/kit/coolant';
import { deckDoor } from '../levels/kit/deck-door';
import { CLINIC_WALL, vaultBay, vaultRib, vaultWalls, VAULT_WALL } from '../levels/kit/vault';
import type { LevelBuilder, V3 } from '../game/level';
import type { LevelDef } from '../levels/types';

/** An honest test: no right angle but two, a recess, a doorway and a raised opening. */
const ROOM: Outline = [[-9, -12], [3, -13.5], [9, -9], [9, 2], [6.4, 5], [6.4, 9], [-4, 9], [-9, 4.4]];
const ROOF = 4.6, FLOOR = 'kit-lab-floor';
const PORTALS = [{ edge: 2, along: 5.5, width: 2.4, bottom: 0, top: 2.9 }, { edge: 7, along: 5, width: 2, bottom: 0.9, top: 2.9 }];
/** A raised stage with a stair and a ramp up to it. */
const STAGE: Outline = [[-8.84, -11.8], [-3, -12.6], [-3, -7.4], [-8.84, -7.4]];

function hall(b: LevelBuilder) {
  const up: [V3, V3] = [[-1.2, 0, -10.6], [-3, 1.4, -10.6]], slope: [V3, V3] = [[-5.9, 0, -3.2], [-5.9, 1.4, -7.4]];
  collidersOnly(b, () => {
    blockWalls(b, ROOM, 0, ROOF, PORTALS);
    blockMesh(b, 'floor', slabGeometry(ROOM, 0, 0.3)); blockMesh(b, 'ceiling', slabGeometry(ROOM, ROOF + 0.3, 0.3)); blockMesh(b, 'floor', slabGeometry(STAGE, 1.4, 0.3));
    blockIncline(b, ...up, 2.2, true); blockIncline(b, ...slope, 2);
  });
  walls(b, { outline: ROOM, floor: 0, roof: ROOF, openings: PORTALS });
  ceiling(b, { outline: ROOM, y: ROOF, beams: 'x', coffer: (x, z) => Math.abs(x) < 0.8 && Math.abs(z % 4.8) < 1.3 ? 'light' : undefined, light: () => ({ strength: 1.5, lamp: [24, 11] }) });
  floorPlan(b, {
    name: FLOOR, outline: ROOM, levels: [0, 1.4], base: 'composite',
    zones: [
      { finish: 'epoxy', shape: { band: [0, 1.1] }, why: 'Washdown margin' },
      { finish: 'drain', shape: { band: [1.1, 1.4] }, why: 'It falls to this drain' },
      { finish: 'plank', shape: { path: [[8, -3.5], [2, -3.5], [0, 0], [0, 8]], width: 1.9 }, alongZ: true, why: 'The way through' },
      { finish: 'grating', shape: { rect: [-5, -5, -1, 1] }, why: 'Over the pipe trench' },
      { finish: 'rubber', shape: { rect: [4, -8, 7, -6.4] }, why: 'Where someone stood' },
      { finish: 'grating', shape: { poly: STAGE }, why: 'Drip deck' },
    ],
    lines: [[[7.4, -4.7], [2.6, -4.7], [1.2, -2.2]]], stencils: [{ at: [4.4, -2.1], size: [2.4, 0.45], up: [0, -1], text: 'PUMP HALL 04' }],
    traffic: [{ path: [[8, -3.5], [2, -3.5], [0, 0], [0, 8]] }], upper: 0.4,
  });
  deck(b, FLOOR, ROOM, 0);
  deck(b, FLOOR, STAGE, 1.4, 0.28);
  stairs(b, ...up, 2.2, { icicles: true });
  ramp(b, ...slope, 2, { deck: FLOOR });
  rail(b, [[-3.05, 1.4, -9.3], [-3.05, 1.4, -7.5], [-4.8, 1.4, -7.5]]);
  rail(b, [[-1.1, 0, -9.45], [-3.05, 1.4, -9.45]]); rail(b, [[-4.85, 0, -3.3], [-4.85, 1.4, -7.4]], { infill: 'mesh' });
  edge(b, [-3, 1.4, -12.4], [-3, 1.4, -7.4], { icicles: 0.35 });

  growStrip(1.4, { lamp: [8, 5], wash: [0.9, 0.12] }).place(b, [8.72, 2.5, -4.6], -Math.PI / 2);
  bulkhead({ lamp: [9, 6], wash: [0.7, 0.2] }).place(b, [8.72, 2.2, -1.2], -Math.PI / 2);
  lantern({ lamp: [7, 5], wash: [0.8, 0.25] }).place(b, [5.4, 0, 3.4]);
  lowLamp(1.2, { color: AMBER, wash: [0.6, 0.2] }).place(b, [8.72, 0.6, 0.6], -Math.PI / 2);
  handValve(b, { pos: [2.6, 1.35, 6.4], yaw: Math.PI, floor: 0, label: 'TURN IT', signal: 'kit-lab:valve', turns: 'shut' });
  piping(b);
}

/** A bank as the Header Stair has it: lagged main over a teal return, risers, valve, gauges, tray above. */
function piping(b: LevelBuilder) {
  const p = new Part(), x = -8.15;
  const main = pipe(p, [[x, 0.95, -6.9], [x, 0.95, 3.2]], 0.2, { paint: 'pvcWhite', joint: 'castTeal', frost: 0.4, ice: 0.3, label: { text: 'BRINE FEED', out: [1, 0, 0] } });
  const back = pipe(p, [[x + 0.1, 0.32, -6.9], [x + 0.1, 0.32, 3.2]], 0.13, { paint: 'pvcTeal', joint: 'castGrey', band: 'white', frost: 0.15, label: { text: 'RETURN TO SUMP', out: [1, 0, 0] } });
  for (const s of [1, 3.6, 6.2, 8.8]) { support(p, main.station(s), 0.2, { kind: 'stand', reach: 0.95 }); support(p, back.station(s + 0.5), 0.13, { kind: 'stand', reach: 0.32 }); }
  valve(p, main.station(5), 0.2, { size: 0.24, frost: 0.3, tag: 'LOCKED' });
  pipe(p, [[x, 1.15, -4.4], [x, 2.35, -4.4], [x - 0.62, 2.35, -4.4]], 0.09, { paint: 'pvcWhite', frost: 0.2, ice: 0.15 });
  const lagged = pipe(p, [[x - 0.35, 2.85, -6.9], [x - 0.35, 2.85, 0.4], [x - 0.35, 3.5, 0.4], [x - 0.35, 3.5, 3.2]], 0.075, { paint: 'copper', joint: 'verdigris', jacket: 0.045, frost: 0.1, ice: 0.2 });
  for (const s of [1.2, 3.4, 5.6]) support(p, lagged.station(s), 0.12, { kind: 'wall', reach: 0.35, toward: [-1, 0, 0] });
  gauge(p, [x, 1.15, -3], [1, 0, 0.2], {}); sightGlass(p, [x + 0.26, 0.75, -1.3], 0.5, { yaw: Math.PI / 2 });
  hose(p, [x + 0.1, 1.2, -2.4], [x + 0.5, 0.05, -1.9], 0.025, { ribbed: true, sag: 0.1, out: [0.25, 0, 0] });
  p.merge(cableTray(10, { seed: 4, hang: 0.6 }), x + 0.1, 3.9, 3.2, Math.PI / 2);
  rime(p, [x, 1.16, -6.4], [x, 1.16, -2.5], { r: 0.05, seed: 3 });
  glaze(p, 1.5, 1.3, 5.6, 3.02, 8.72, 3, { ry: Math.PI, thick: 0.8 }); rime(p, [4.9, 3.02, 8.7], [6.3, 3.02, 8.7], { r: 0.035, seed: 6, cover: 1 }); glaze(p, 0.8, 0.9, 7.5, 1.1, 8.72, 8, { ry: Math.PI, thick: 0.3 }); puddle(p, 0.9, 0.6, -6.9, 0, -0.6, 4);
  drift(p, Array.from({ length: 24 }, (_, i): [number, number, number] => [-3.6 + i * 0.25, 0, 8.62]), () => [0, 0, -1], { reach: 0.7, height: 0.07, seed: 3 }); patch(p, -1.6, 0, 7, 1.1, 0.6, 5);
  const cold = new Part(); skirt(cold, 0, 6, 0, 0.12, { seed: 2 }); p.merge(cold, 5, 0, 8.84, Math.PI);
  p.place(b, [0, 0, 0]);
}

/** The silver drum, bulging overhead as it does over the Jacket Lane, across from the other wall styles. */
const ANNEX: Outline = [[20, -14], [44, -14], [44, 4], [20, 4]];
function annex(b: LevelBuilder) {
  collidersOnly(b, () => blockMesh(b, 'floor', slabGeometry(ANNEX, 0, 0.3)));
  floorPlan(b, { name: 'kit-lab-annex', outline: ANNEX, levels: [0], base: 'epoxy', zones: [{ finish: 'plank', shape: { rect: [20, -11, 44, -8.8] }, why: 'The lane' }] });
  deck(b, 'kit-lab-annex', ANNEX, 0);
  const p = new Part();
  quilt(p, drumWall(arc(32, 14, 19, -Math.PI * 0.72, -Math.PI * 0.28), 0, 5.2, { lean: (up) => 1.5 * Math.sin(up / 5.2 * Math.PI / 2) ** 2 }), { seed: 3 });
  p.place(b, [0, 0, 0]);
  [WHITE_WALL, STEEL_WALL, TEAL_WALL, PLANT_WALL].forEach((style, i) => walls(b, { outline: [[20 + i * 6, -14], [26 + i * 6, -14]], open: true, floor: 0, roof: 4.6, style, seed: i * 3 }));
  for (const [x, c] of [[24, 0xdce9f2], [32, 0xccf1dd], [40, 0xdce9f2]] as const) panelLight(1.6, 0.5, { color: c, strength: 1.4, lamp: [30, 13] }).place(b, mount([x, 5.4, -10.5], [0, -1, 0], [1, 0, 0]));
}

/** A length of ring corridor as the Header Stair has it, ending at a hatch, with a plant bay beside it. */
const VAULT: Outline = [[50, -14], [66, -14], [66, 4], [50, 4]];
function vault(b: LevelBuilder) {
  collidersOnly(b, () => blockMesh(b, 'floor', slabGeometry(VAULT, 0, 0.3)));
  floorPlan(b, { name: 'kit-lab-vault', outline: VAULT, levels: [0], base: 'tread', zones: [
    { finish: 'plank', shape: { rect: [50, -13.2, 66, -8.8] }, why: 'Corridor' }, { finish: 'grating', shape: { rect: [50, -11.9, 66, -10.1] }, why: 'Over the drain' }, { finish: 'epoxy', shape: { rect: [50, -7, 66, 4] }, why: 'Plant bay' }] });
  deck(b, 'kit-lab-vault', VAULT, 0);
  // Two sides that curve in, and a flat crown between them for trays and lights.
  for (const s of [-1, 1]) {
    const p = new Part(), z = -11 + s * 3;
    const line = [[z, 0], [z, 1.9], ...bend(z - s * 1.9, 1.9, 1.9, s > 0 ? 0 : Math.PI, Math.PI / 2 - s * 0.35, 9).slice(1)] as [number, number][];
    clad(p, vaultWall(line, 16, [-11, 1.5]), { seed: 5 + s, pitch: 2.7 });
    if (s < 0) conduit(p, [[0.6, 1.35, z + 0.06], [6, 1.35, z + 0.06], [6, 1.7, z + 0.06], [12, 1.7, z + 0.06]], { n: 3, paints: ['galv', 'copper', 'pvcTeal'] });
    p.place(b, [50, 0, 0]);
  }
  for (const x of [52, 56.5, 61]) panelLight(1.5, 0.7, { lamp: x === 56.5 ? [26, 12] : undefined, strength: 1.3 }).place(b, mount([x, 3.72, -11], [0, -1, 0], [1, 0, 0]));
  rail(b, [[51, 0, -7.4], [64, 0, -7.4]], { lanterns: { every: 3, glow: { strength: 2.6 } }, ice: 0.2 });
  // The hatch stands in a white bulkhead across the end.
  walls(b, { outline: [[66, -14], [66, -8]], open: true, floor: 0, roof: 3.9, style: { ...WHITE_WALL, band: null }, openings: [{ edge: 0, along: 3, width: 1.9, bottom: 0, top: 2.6 }] });
  pressureHatch(1.5, 2.2, { title: 'PUMP HALL', lamp: true, wheel: 'red' }).place(b, [65.7, 0.16, -11], -Math.PI / 2);

  const p = new Part();
  p.merge(vessel(0.85, 3.4, { sight: 0.7, ice: 0.3, plate: ['BRINE VESSEL 2', ['WORKING 600 kPa', 'HALCYON 2041']] }), 52.4, 0, -4.4);
  const { part, discharge } = pumpSet(0.42, 2.3, { ice: 0.22, plate: ['PUMP 3', ['75 kW  1480 RPM', 'HALCYON 2041']], box: 0.5 });
  pipe(part, [discharge, [discharge[0] + 1.1, discharge[1], discharge[2]], [discharge[0] + 1.1, 3.6, discharge[2]]], 0.176, { paint: 'pvcTeal', joint: 'castTeal', frost: 0.2, ice: 0.2 });
  p.merge(part, 55.2, 0, -4.4);
  const set = skid(1.9, 0.75, 0.22); set.merge(motor(0.24, 0.95, { paint: 'castSage' }), -0.05, 0.56, 0, 0, 0, Math.PI / 2); set.merge(lyingTank(0.24, 0.8, { bands: 1, clearance: 0.05 }), 0.5, 0.22, 0);
  p.merge(set, 58.6, 0, -4.6);
  p.merge(cabinet(1.3, 1.95, 0.5, { title: 'FEED PUMPS', lamps: [0xff5a3c, 0x9fe8b8, 0xffc070] }), 61, 0, -5.4);
  p.merge(fanUnit(0.42, 0.24), 62.6, 1.2, -5.4); p.merge(controlBox(0.26, 0.34, 0.13, { lamp: 0x9fe8b8, text: 'FAN 2' }), 62.6, 0.45, -5.4);
  p.merge(ladder(4.2, { cage: 2.3 }), 64, 0, -5.4);
  p.place(b, [0, 0, 0]);
}

/** The cryo deck's parts under the cryo deck's light: a room of vault wall and clinic wall with a door and a screen that was
 * there first, then a deep arch and a standing rib. */
const CRYO: Outline = [[72, -14], [86, -14], [86, -3], [72, -3]], NAVE: Outline = [[86, -14], [108, -14], [108, 0], [86, 0]];
function cryo(b: LevelBuilder) {
  const roof = 4.4, door: V3 = [86, 0, -8.5];
  collidersOnly(b, () => { blockMesh(b, 'floor', slabGeometry(CRYO, 0, 0.3)); blockMesh(b, 'floor', slabGeometry(NAVE, 0, 0.3)); });
  floorPlan(b, { name: 'kit-lab-cryo', outline: CRYO, levels: [0], base: 'epoxy', colors: CRYO_FLOOR, zones: [{ finish: 'rubber', shape: { rect: [73.5, -9.4, 86, -7.6] }, why: 'The way through' }] });
  deck(b, 'kit-lab-cryo', CRYO, 0);
  floorPlan(b, { name: 'kit-lab-nave', outline: NAVE, levels: [0], base: 'rubber', colors: CRYO_FLOOR }); deck(b, 'kit-lab-nave', NAVE, 0);
  const screen = { at: [79.2, 2.1, -13.45] as V3, w: 1, h: 0.94 };
  b.data.screens.push({ kind: 'hullDT', pos: screen.at, yaw: 0, w: 1, h: 0.94, deck: 'KIT LAB' });
  const openings = [{ edge: 1, along: 5.5, width: 3, bottom: 0, top: 3.5 }];
  // North: padding, a riser, a screen, a hatch. South and west: the clinic.
  vaultWalls(b, { outline: CRYO, floor: 0, roof, openings, skip: [2, 3], screens: [screen], bay: ({ edge, index }) => edge === 0 ? (['quilt', 'riser', undefined, undefined, 'hatch', 'quilt'] as const)[index] : undefined });
  vaultWalls(b, { outline: CRYO, floor: 0, roof, skip: [0, 1], style: CLINIC_WALL });
  ceiling(b, { outline: CRYO, y: roof, beams: 'x', coffer: () => 'panel', style: { beam: 'pearlCool', panel: 'ink', metal: 'pearl', frost: 0 } });
  const leaf = deckDoor(b, door, 'z', 3, 3.5, { color: 0xffb673 });
  b.data.doors.push({ id: 'cryo', pos: [door[0], 1.75, door[2]], size: [0.3, 3.5, 3], axis: 'z', leaf, lockedUntil: 'never' });
  for (const x of [75.5, 82.5]) panelLight(1.4, 0.4, { color: 0xe6ebf6, strength: 1.5, lamp: [26, 13], housing: 'pearlCool' }).place(b, mount([x, roof - 0.3, -8.5], [0, -1, 0], [1, 0, 0]));

  // The hall's kind of arch, a metre and a half deep, with pipes climbing beside it.
  const arch = new Part();
  arch.merge(vaultBay(5.4, 6.4, { ...VAULT_WALL, recess: 1.2, downlight: 1.3, seed: 4 }), 0, 0, 0);
  for (const s of [-1, 1]) {
    arch.merge(vaultRib([[0, 0], [0, 4.6], ...bend(3.2, 4.6, 3.2, Math.PI, Math.PI * 0.62, 12).slice(1)], { width: 0.42, depth: 0.4, socket: 'drum', splices: [2.1, 5.2], cap: true }), s * 3, 0, 0);
    const pipes = new Part(), wall = { toward: [0, 0, -1] as V3, reach: 0.2 };
    coolantMain(pipes, [[0, 0, 0.2], [0, 6.8, 0.2]], 0.085, { bellows: [1.6], brackets: [1.1, 2.4, 5], wall }); coolantMain(pipes, [[0.27, 0, 0.2], [0.27, 6.8, 0.2]], 0.085, { bellows: [3.4], brackets: [0.8, 2.7, 5], wall });
    goldLine(pipes, [[0.45, 0, 0.12], [0.45, 6.8, 0.12]], 0.022, { joints: [1.5, 4.4], wall: { toward: [0, 0, -1], reach: 0.12 } });
    arch.merge(pipes, s * 3.5 + (s < 0 ? -0.45 : 0), 0, 0);
  }
  arch.place(b, [99, 0, -13.6]);
  panelLight(1.6, 0.5, { color: 0xdfe6f8, strength: 1.4, lamp: [60, 18], housing: 'pearlCool' }).place(b, mount([97, 6.8, -7.5], [0, -1, 0], [1, 0, 0]));
}

export const kitLab: LevelDef = {
  id: 'kit-lab', number: 0, name: 'RING KIT', blurb: 'Every part of the frozen ring, up close.',
  status: 'blockout', par: 120, secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 100, lanceAmmo: 0 },
  build(b) {
    b.data.start = [0, 0, 4]; b.data.startYaw = 0;
    b.data.zones.push({ id: 'hall', name: 'RING KIT', min: [-10, -1, -14], max: [10, 6, 10], checkpoint: [0, 0, 4], yaw: 0, reverb: 'hall',
      fog: 0x0e1a1c, fogDensity: 0.012, cold: 1, exposure: 1.15, sky: 0x9fb8b4, ground: 0x26302e, amb: 0.55 });
    hall(b);
    b.data.zones.push({ id: 'annex', name: 'SILVER', min: [19, -1, -15], max: [45, 8, 5], checkpoint: [32, 0, -12], yaw: 0, reverb: 'hall',
      fog: 0x121a1e, fogDensity: 0.012, cold: 1, exposure: 1.15, sky: 0xb4c0c4, ground: 0x2a3032, amb: 0.7 });
    annex(b);
    b.data.zones.push({ id: 'vault', name: 'VAULT', min: [49, -1, -15], max: [67, 8, 5], checkpoint: [51, 0, -11], yaw: 0, reverb: 'corridor',
      fog: 0x101a1b, fogDensity: 0.014, cold: 1, exposure: 1.15, sky: 0xa8bcb8, ground: 0x283030, amb: 0.7 });
    vault(b);
    b.data.zones.push({ id: 'cryo', name: 'CRYO DECK', min: [71, -1, -15.5], max: [109, 12, 1], checkpoint: [74, 0, -8.5], yaw: 0, reverb: 'hall',
      fog: 0x10131f, fogDensity: 0.012, cold: 0.6, exposure: 1.15, sky: 0xc4c6d8, ground: 0x2c2a38, amb: 0.6 });
    cryo(b);
    foundryLab(b);
  },
  script: () => ({ objective: () => 'Walk the kit.' }),
};
