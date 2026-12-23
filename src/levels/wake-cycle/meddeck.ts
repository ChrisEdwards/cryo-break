// Med-Deck (zone D): what you walk on, fight and pick up. You arrive in the recovery ward; two doorways lead on to the
// operating theatre, and a ramp and a stair climb to the gallery over it. How it looks: med-*.ts.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { hullMonitor, sign, terminal, wallScreen } from '../../game/furniture';
import { backing, shadowShell } from '../kit/casting';
import { collidersOnly, Part, put, toRing } from '../kit/paint';
import { box } from '../kit/shape';
import { DECK } from './podbay';
import { buildMedFloor, MED_FLOOR } from './med-floor';
import { buildGallery, COLUMNS, STAIR } from './med-gallery';
import { bedBay, booms, cabinetOf, desk, gasBay, longSeat, overBed, table, trolley, trough } from './med-gear';
import { inMed, medLamps } from './med-light';
import { ceiling, CROWN, DECK_Y, DOOR_H, DOORS, EDGE, FIRST, HULL, LAST, RAMP, SCRUB, TABLE, TRANSFER, WALL } from './med-plan';
import { buildTheatre } from './med-theatre';
import { BEDS, buildWard } from './med-ward';
import { bedSolids, benchSolids, cabinetSolids, gasSolids, tableSolids, troughSolids } from './meddeck-props';

const EAST = -Math.PI / 2, WEST = Math.PI / 2;
const LOW = -91.75, HIGH = -71.30, INNER = RAMP.x + RAMP.width / 2;
/** Cabinets of supplies: x, z, facing, and whether it's the emergency one. */
const CABINETS = [[-30.14, -69.04, 0, true], [-32.68, -84.95, EAST, false], [-37.30, -92.96, Math.PI, false], [-42.91, -78.65, EAST, false], [-33.32, -75.07, WEST, true]] as const;
/** Beds made up and monitored, with nobody in them. */
const OCCUPIED = [0, 3, 4];
const DESKS = [[-82.8, 'vitals'], [-78.5, 'off']] as const;

function shell(b: LevelBuilder) {
  b.shell(HULL.map(([x, z]) => [x, z]), 0, { wall: 'medPanel', floor: 'lino', ceil: 'medPanel', ceilAt: ceiling, res: 0.5, conduit: false,
    open: [{ at: [-21, -81], w: 3, h: 3.5 }, { at: [-27, -93], w: 2.2, h: 2.3 }] });
  // The partition, and its two doorways.
  const leaf = (a: number, c: number, y: number) => b.box([WALL - 0.30, y, a], [WALL + 0.30, 6.1, c], 'medPanel'), [[main, mw], [staff, sw]] = DOORS;
  leaf(-93, staff - sw / 2, 0); leaf(staff - sw / 2, staff + sw / 2, DOOR_H); leaf(staff + sw / 2, main - mw / 2, 0); leaf(main - mw / 2, main + mw / 2, DOOR_H); leaf(main + mw / 2, -69, 0);
  for (const [z, w] of DOORS) b.doorFrame([WALL, 0, z], 'z', w, DOOR_H, 0xffffff);
}

function gallery(b: LevelBuilder) {
  const run = RAMP.foot - RAMP.head, length = Math.hypot(run, DECK_Y), angle = Math.atan2(DECK_Y, run), center = (RAMP.head + RAMP.foot) / 2;
  b.ramp([RAMP.x, 0, RAMP.foot], [RAMP.x, DECK_Y, RAMP.head], RAMP.width, 'medGrip', 0.20, false);
  b.physics.addStaticBox(new THREE.Vector3(RAMP.x + RAMP.width / 2 + 0.03, DECK_Y / 2 + 0.48, center), new THREE.Vector3(0.047, 0.48, length / 2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle));
  b.box([-46, DECK_Y - 0.28, LOW], [INNER, DECK_Y, RAMP.head], 'medGrip');
  b.box([INNER, DECK_Y - 0.28, LOW], [EDGE, DECK_Y, HIGH], 'medGrip');
  // Guards, the glazed front, and the columns under it.
  for (const [a, c] of [[LOW, FIRST], [LAST, HIGH - 2.30]] as const) b.physics_box([EDGE, DECK_Y + 0.52, (a + c) / 2], [0.068, 0.52, (c - a) / 2]);
  b.physics_box([INNER, DECK_Y + 0.48, (RAMP.head + HIGH) / 2], [0.071, 0.48, (HIGH - RAMP.head) / 2]);
  for (const [xa, xb, z] of [[-46, EDGE, LOW], [INNER, EDGE, HIGH]] as const) b.physics_box([(xa + xb) / 2, DECK_Y + 0.50, z], [(xb - xa) / 2, 0.50, 0.07]);
  b.box([EDGE - 0.106, DECK_Y, FIRST], [EDGE + 0.106, 3.27, LAST], 'medPanel');
  for (let i = 0; i <= 4; i++) { const z = FIRST + (LAST - FIRST) * i / 4; b.box([EDGE - 0.105, 3.31, z - 0.066], [EDGE + 0.105, 5.55, z + 0.066], 'gunmetal'); }
  b.box([EDGE - 0.13, 4.81, FIRST], [EDGE + 0.13, 7.9, LAST], 'gunmetal');
  for (const z of COLUMNS) b.physics_box([EDGE - 0.23, 1.06, z], [0.15, 1.06, 0.17]);
  const { steps, tread, z: sz, half } = STAIR, east = EDGE + steps * tread, pitch = -Math.atan2(DECK_Y, steps * tread);
  for (let i = 0; i < steps; i++) { const x = east - (i + 1) * tread; b.box([x, -0.02, sz - half], [x + tread, (i + 1) * DECK_Y / steps, sz + half], 'medGrip'); }
  for (const s of [-1, 1]) b.physics.addStaticBox(new THREE.Vector3((east + EDGE) / 2, DECK_Y / 2 + 0.49, sz + s * 1.17), new THREE.Vector3(Math.hypot(DECK_Y, steps * tread) / 2, 0.49, 0.06), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), pitch));
}

/** Everything that stands on the floor. `solid` for what stops you, then again for how it looks. */
function equipment(b: LevelBuilder) {
  for (const { x, z, east } of BEDS) bedSolids(b, x + (east ? -0.02 : 0.02), z, east ? WEST : EAST);
  for (const [x, z, yaw] of CABINETS) cabinetSolids(b, x, z, yaw);
  troughSolids(b, -24.90, -69.04, 0); troughSolids(b, -35.15, -92.96, Math.PI); gasSolids(b, -42.91, -81.8, EAST); benchSolids(b, -23.95, -92.94, Math.PI);
  tableSolids(b, TABLE[0], TABLE[1], EAST);
  inMed(b, () => {
    BEDS.forEach(({ x, z, east, near, far }, i) => {
      // Seen from the aisle, its left is toward -z on the atrium's side and toward +z on the other. The long curtains hang
      // where they always have: never between the ward and the heat-loss screen.
      const made = OCCUPIED.includes(i), bay = bedBay({ left: east ? near : far, right: east ? far : near, made, curtain: made ? 1 : -1, pulled: made ? 1.25 : 0.6, ceiling: overBed(x, east ? -1 : 1) });
      bay.place(b, [x, 0, z], east ? -Math.PI / 2 : Math.PI / 2);
      b.decal('decalCartShadow', [x + (east ? -1.35 : 1.35), 0, z], 'y', 2.7, 1.5);
    });
    CABINETS.forEach(([x, z, yaw, urgent], i) => cabinetOf(i + 1, urgent).place(b, [x, 0, z], yaw + Math.PI));
    trough(false).place(b, [-24.90, 0, -69.04], Math.PI); trough(true).place(b, [-35.15, 0, -92.96]);
    gasBay().place(b, [-42.91, 0, -81.8], WEST); longSeat(1.43).place(b, [-23.95, 0, -92.76]);
    trolley().place(b, [-39.0, 0, -92.45], 0.06);
    desk('pearlWarm', 'pearl', false).place(b, [-27.4, 0, -70.85]);
    for (const [z] of DESKS) desk('plum', null, true).place(b, [EDGE - 0.49, DECK_Y, z], WEST);
  });
  inMed(b, () => table().place(b, [TABLE[0], 0, TABLE[1]], EAST), true);
  b.decal('decalCartShadow', [-27.4, 0, -70.85], 'y', 2.3, 1.3);
  for (const [x, z, yaw] of CABINETS) b.decal('decalCartShadow', [x, 0, z], 'y', 1.5, 0.9, yaw);
  inMed(b, () => booms(CROWN - 0.12).place(b, [TABLE[0], 0, TABLE[1]]));
}

/** A sign's plate, in clean plum in place of the farm's scratched steel. What it says is untouched. */
function plates(b: LevelBuilder, build: () => void) {
  const geo = b.geo;
  b.geo = (mat, g, o) => mat === 'steel' ? put(b, 'plum', toRing(g), { shadow: false }) : geo.call(b, mat, g, o);
  try { build(); } finally { b.geo = geo; }
}

/** Screens and signs, in their own housings and their own materials. */
function screens(b: LevelBuilder) {
  BEDS.forEach(({ x, z, east }, i) => wallScreen(b, x + (east ? -0.35 : 0.35), 1.85, z + (east ? 0.85 : -0.85), east ? WEST : EAST, OCCUPIED.includes(i) ? 'vitals' : 'off', 0.46));
  terminal(b, -27.4, 0, -70.85, Math.PI, ['sedation', 'vitals'], { chair: false, desk: false });
  for (const [z, monitor] of DESKS) terminal(b, EDGE - 0.49, DECK_Y, z, EAST, [monitor], { chair: false, desk: false });
  wallScreen(b, -42.73, 1.77, -81.8, EAST, 'vitals', 0.58);
  hullMonitor(b, -21.04, 2.85, -83.47, WEST, 0.88, DECK, { conduit: 0.65 });
  plates(b, () => {
  for (const [z, type] of [[TRANSFER, 'theatre'], [SCRUB, 'scrub']] as const) { sign(b, WALL + 0.62, 4.24, z, EAST, type, 1.50); sign(b, WALL - 0.62, 4.24, z, WEST, 'medDeck', 1.32); }
  sign(b, -27.4, 2.55, -69.08, 0, 'triage', 1.88);
  sign(b, -32.62, 2.17, -84.94, EAST, 'oxygen', 0.71);
  sign(b, -35.15, 2.33, -92.84, Math.PI, 'scrub', 1.10);
  sign(b, EDGE + 0.16, 5.25, -81.15, EAST, 'observation', 1.03);
  sign(b, -45.95, 2.36, -73.35, EAST, 'observation', 1.24);
  });
}

export function buildMedDeck(b: LevelBuilder) {
  const D = b.data;
  D.zones.push({ id: 'D', name: 'MED-DECK', min: [-46, 0, -93], max: [-21, 8.1, -69], reverb: 'ward', fog: 0x2a3150, fogDensity: 0.006,
    checkpoint: [-23, 0, -81], yaw: Math.PI / 2, sees: ['C@dCD', 'E@dCE'], exposure: 1.26, rich: 0.45, sky: 0xdfe3f2, ground: 0x565c7c, amb: 0.24 });
  collidersOnly(b, () => { shell(b); gallery(b); });
  // Boots click on the resin and are quiet on the gallery's rubber.
  b.surface([-46, -0.1, -93], [-21, 0.1, -69], 'lino'); b.surface([-46, 0.1, -91.75], [EDGE + STAIR.steps * STAIR.tread, DECK_Y + 0.1, HIGH], 'medGrip');
  buildMedFloor(b);
  inMed(b, () => {
    buildWard(b); buildTheatre(b); buildGallery(b);
    backing(b, { outline: HULL, floor: -0.3, roof: 8.2, openings: [{ edge: 3, along: 91.65 - 81, width: 3, bottom: 0, top: 3.5 }, { edge: 1, along: 44.75 - 27, width: 2.2, bottom: 0, top: 2.3 }], back: 0.2 });
    // Plain slabs that keep these lamps in and the atrium's out, one side for each neighbour, and one down the partition.
    shadowShell(b, { outline: HULL, floor: 0, roof: 8.2, openings: [{ edge: 3, along: 91.65 - 81, width: 3, bottom: 0, top: 3.5 }, { edge: 1, along: 44.75 - 27, width: 2.2, bottom: 0, top: 2.3 }], back: 0.24 });
    const p = new Part(), slab = { batch: 'shadow-shell', shadow: true } as const;
    for (const [z0, z1, y0] of [[-93, -89.95, 0], [-89.95, -86.45, DOOR_H], [-86.45, -83.3, 0], [-83.3, -78.7, DOOR_H], [-78.7, -69, 0]] as const) p.add('black', box(0.04, 8.2 - y0, z1 - z0, 0.002).translate(WALL, (8.2 + y0) / 2, (z0 + z1) / 2), slab);
    p.add('black', box(25, 0.04, 24, 0.002).translate(-33.5, 8.25, -81), slab);
    p.place(b, [0, 0, 0]);
  });
  equipment(b); screens(b); medLamps(b);
  b.beacon(-21.92, 4.72, -81, { intensity: 5, dist: 6, under: true });
  D.sounds.push({ kind: 'fan', pos: [TABLE[0], 6.04, TABLE[1]] }, { kind: 'fan', pos: [-27.4, 4.90, -71.2] });
  for (const [x, z] of [[-27, -76], [-27, -87.3], [-38, -87], [-41.6, -77]] as const) D.sounds.push({ kind: 'buzz', pos: [x, 4.4, z] });
  D.pickups.push({ kind: 'health', pos: [-30.14, 2.02, -69.44], amount: 25 }, { kind: 'cells', pos: [-24.0, 0.93, -92.45], amount: 40 });
  D.pickups.push({ kind: 'card_cyan', pos: [TABLE[0] + 1.70, 1.54, TABLE[1] + 0.11], lockedUntil: 'theatre_done' });

  D.waves.push({ id: 'ward', trigger: 'enter_D', waves: [[
    { type: 'bulwark', pos: [-27.3, 0, -86.9] }, { type: 'wasp', pos: [-28.8, 3.2, -83.95] }, { type: 'wasp', pos: [-27.5, 3.25, -75.95] },
  ]] });
  D.triggers.push({ id: 'enter_D', min: [-33, 0, -93], max: [-21, 7, -69], once: true });
  D.triggers.push({ id: 'theatre', min: [-46, 0, -93], max: [-33.44, 7, -69], once: true });
  D.waves.push({ id: 'theatreW', trigger: 'theatre', onDone: 'theatre_done', waves: [
    [{ type: 'wasp', pos: [-37.9, 4.15, -74.7] }, { type: 'wasp', pos: [-38.2, 4.32, -87.4] }, { type: 'wasp', pos: [-44.1, 3.82, -89.9] }],
    [{ type: 'bulwark', pos: [-41.85, DECK_Y, -88.4] }, { type: 'wasp', pos: [-36.1, 4.1, -76.9] }, { type: 'wasp', pos: [-35.9, 4.02, -85.5] }],
  ] });
  const canisters: V3[] = [[-33.93, 0, -77.43], [-45.17, DECK_Y, -90.92]];
  D.canisters.push(...canisters);

  // A flush service hatch gives Halversen access to the concealed maintenance passage.
  D.fracts.push(...[0, 1, 2, 3].map((i) => { const z = FIRST + (LAST - FIRST) * i / 4; return { id: `observationPane${i + 1}`, min: [EDGE - 0.045, 3.34, z + 0.063] as V3, max: [EDGE + 0.045, 4.81, z + (LAST - FIRST) / 4 - 0.063] as V3, kind: 'glass' as const, hp: 1 }; }));
  D.fracts.push({ id: 'S2grate', min: [-28.1, 0, -93.30], max: [-25.9, 2.3, -93.05], kind: 'panel', hp: 30, secret: 'S2' });
  b.box([-28.1, -0.25, -94.03], [-25.9, 0, -92.999], 'steel');
  b.room([-29.5, 0, -99], [-24.5, 2.6, -94], { wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ribs: 0, stains: 3, open: [{ wall: 's', c: -27, w: 2.2, h: 2.3 }] });
  b.box([-27.6, 0, -98.6], [-26.4, 0.9, -97.4], 'steel', true, 0.05);
  D.pickups.push({ kind: 'lance', pos: [-27, 1.25, -98], flag: 'S2' });
  D.triggers.push({ id: 'secret_S2', min: [-29.5, 0, -99], max: [-24.5, 2.6, -94.5], once: true });
  b.bulb(-27, 2.3, -98.98, Math.PI, { intensity: 8, dist: 5 });
  wallScreen(b, -29.48, 1.4, -96.4, EAST, 'note', 0.6);
}
