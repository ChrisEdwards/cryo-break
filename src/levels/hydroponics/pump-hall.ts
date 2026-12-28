import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { HAND_VALVE, handValve } from '../kit/hand-valve';
import { collidersOnly } from '../kit/paint';
import { bigPump, type PumpOptions } from './pump-machines';
import { pumpHallShell, ROOF, SOFFIT } from './pump-architecture';
import { DECK, portHousing, PUMP_DECK, primingSet, pumpCrane, pumpFloors, pumpLanterns, pumpLight, pumpMains, pumpStairs, pumpStrips, surgeVessel } from './pump-works';
import { gallerySeal, gallerySill, pumpShelf } from './pump-shelf';
import { headerBanks, HEADER_ROOF, headerStair } from './header-stair';
import { casting, shadowShell } from '../kit/casting';
import { buildPipePort } from './pipe-port';
import {
  blockBox, blockIncline, blockMesh, blockWalls, rectangle, registerBlockout, slabGeometry,
  type Outline,
} from '../shared/blockout';
import {
  EAST_PUMP_RAMP, RAMP_WIDTH, EAST_SHELF_RAMP, GALLERY_DOOR, GALLERY_ENTRY, GALLERY_OPEN, HEADER, HEADER_DOOR, HEADER_WIDTH, HEADER_Z,
  ICE_MIDDLE, NORTH_STAIR, PIPE_MOUTHS, PUMP_ENTRY, PUMP_FLOOR, PUMP_HALL, PUMP_ISLAND,
  PUMP_PLAN, SHELF, SHELF_FLOOR, UPPER_CHECKPOINT, VALVE, WEST_SHELF_RAMP,
} from './pump-layout';
import { buildPumpIce, LAKE } from './pump-ice';
import { SUPPLY_SHUT } from './ring-valves';
import { GALLERY } from './gallery-layout';
import { TENDING_DECK, TOWER_HALL } from './tower-layout';

/** The three ring-main pumps, in the blockout's casings. */
export const PUMPS: (PumpOptions & { x: number; z: number })[] = [
  { x: 176, z: -87.1, w: 4.6, l: 5.7, h: 8.6, tag: 'P-1', seed: 3, riser: Math.PI / 2, reach: 10.7, ladder: Math.PI },
  { x: 190.2, z: -79.9, w: 4.5, l: 5, h: 11.3, tag: 'P-2', seed: 7, riser: Math.PI / 2, reach: 11.7, ladder: 0 },
  { x: 186.2, z: -51, w: 4.6, l: 5.2, h: 9.5, tag: 'P-3', seed: 11, riser: Math.PI / 2, reach: 11.7, ladder: Math.PI },
];
const SURGE = { x: 191, z: -62 }, PRIMING = { x: 157.8, z: -91.9 };
const SECRET: V3 = [154.6, PUMP_FLOOR, -93.5];

/** Where the passage opens over the stair. */
const HEADER_MOUTH = 'header-mouth';

function buildHeader(b: LevelBuilder) {
  const [x, , z] = PUMP_ENTRY;
  const w = HEADER_WIDTH / 2;
  const plan: Outline = [[144, HEADER_Z - w], [x + w, HEADER_Z - w], [x + w, z], [x - w, z], [x - w, HEADER_Z + w], [144, HEADER_Z + w]];
  collidersOnly(b, () => {
    blockMesh(b, 'floor', slabGeometry(plan, TENDING_DECK, 0.33));
    blockMesh(b, 'ceiling', slabGeometry(plan, HEADER_ROOF + 0.24, 0.24));
    // The hall door's wall. The long sides are the mains themselves (`headerBanks`).
    blockWalls(b, plan, TENDING_DECK - 0.02, HEADER_ROOF, [
      ...[0, 1, 3, 4].map((edge) => ({ edge, along: 50, width: 200, bottom: TENDING_DECK - 0.02, top: HEADER_ROOF })),
      { edge: 2, along: w, width: 5, bottom: TENDING_DECK, top: HEADER_ROOF },
      { edge: 5, along: w, width: 3.5, bottom: TENDING_DECK, top: TENDING_DECK + 3.05 },
    ]);
    // Flat meter and ammo sit outside the turn line.
    blockBox(b, 'cover', [154.95, TENDING_DECK + 0.83, HEADER_Z - w + 0.17],
      [156.45, TENDING_DECK + 2.22, HEADER_Z - w + 0.35]);
  });
  headerBanks(b);
  b.claim(HEADER, () => casting(b, false, () => headerStair(b)));
  b.data.screens.push({
    kind: 'hullDT', pos: [155.70, TENDING_DECK + 1.53, HEADER_Z - w + 0.36],
    w: 1.31, h: 1.16, yaw: 0, deck: 'DECK 3', brightness: 1.3,
  });
  b.data.pickups.push({ kind: 'cells', pos: [158, TENDING_DECK + 0.32, -108.9], amount: 25 },
    { kind: 'cells', pos: [161.5, TENDING_DECK + 0.32, -108.9], amount: 16 });
  b.data.openings.push({ id: HEADER_MOUTH, axis: 'x', pos: [x, (TENDING_DECK + HEADER_ROOF) / 2, z], size: [HEADER_WIDTH, HEADER_ROOF - TENDING_DECK, 0.3] });
  b.data.zones.push({
    id: HEADER, name: 'HEADER STAIR', quiet: true, min: [144.7, TENDING_DECK - 0.35, -113], max: [173, HEADER_ROOF + 0.2, -100],
    checkpoint: [152, TENDING_DECK, HEADER_Z], yaw: -Math.PI / 2,
    sees: [`${TOWER_HALL}@${HEADER_DOOR}`, `${PUMP_HALL}@${HEADER_MOUTH}`], reverb: 'corridor',
    fog: 0x1c2824, fogDensity: 0.008, sky: 0xdcefe4, ground: 0x4a544d, exposure: 1.16, amb: 0.5, cold: 1,
  });
}

function buildShelf(b: LevelBuilder) {
  collidersOnly(b, () => blockMesh(b, 'floor', slabGeometry(SHELF, SHELF_FLOOR, 0.4)));
  const opening = { edge: 8, along: 2.65, width: 4.8, bottom: SHELF_FLOOR, top: SHELF_FLOOR + 2.65 };
  collidersOnly(b, () => blockWalls(b, SHELF, SHELF_FLOOR - 0.04, PUMP_FLOOR - 0.13, [opening]));
  b.claim(PUMP_HALL, () => casting(b, false, () => pumpShelf(b, opening)));
  const landing = rectangle(142.5, -48.4, 146.04, -43.6);
  collidersOnly(b, () => {
    blockMesh(b, 'floor', slabGeometry(landing, SHELF_FLOOR - 0.008, 0.32));
    blockMesh(b, 'ceiling', slabGeometry(landing, SHELF_FLOOR + 2.98, 0.22));
    blockWalls(b, landing, SHELF_FLOOR - 0.02, SHELF_FLOOR + 2.76, [
      { edge: 1, along: 2.4, width: 4.8, bottom: SHELF_FLOOR, top: SHELF_FLOOR + 2.65 },
      { edge: 3, along: 2.4, width: 4.8, bottom: SHELF_FLOOR - 0.02, top: SHELF_FLOOR + 2.76 },
    ]);
  });
  gallerySill(b, landing, PUMP_DECK);
  b.data.doors.push({
    id: GALLERY_DOOR, axis: 'z', pos: [145.85, SHELF_FLOOR + 1.32, GALLERY_ENTRY[2]], size: [0.28, 2.64, 4.74],
    openOn: GALLERY_OPEN, sight: true,
    leaf: gallerySeal(b, 4.62, 2.64, 0.28),
  });
  for (const [a, c] of [WEST_SHELF_RAMP, EAST_SHELF_RAMP]) {
    collidersOnly(b, () => blockIncline(b, a, c, 4.2));
    b.physics.fillUnderRamp(a, c, 4.2);
  }
  // Close the capsule-width strip between the ascending ramp and its outboard foundation.
  collidersOnly(b, () => blockBox(b, 'wall', [168, SHELF_FLOOR + 0.01, -43.37], [178, PUMP_FLOOR - 0.44, -42.1]));
}

function buildIsland(b: LevelBuilder) {
  const y = PUMP_FLOOR;
  b.physics.addStaticTrimesh(slabGeometry(PUMP_ISLAND, y, 0.42));
  // Pedestal and supply header make the island legible from either approach.
  // You work the wheel from the north, so the ice that will break is in front of you, just to the right of the valve.
  collidersOnly(b, () => blockBox(b, 'interactive', [VALVE[0] - 0.65, y, VALVE[2] + 0.08], [VALVE[0] + 0.65, y + 1.12, VALVE[2] + 0.9]));
  // Its bonnet is no wider than it looks: what the game thinks you can see past it is what you can.
  collidersOnly(b, () => blockBox(b, 'interactive', [VALVE[0] - 0.2, y + 1.12, VALVE[2] + 0.24], [VALVE[0] + 0.2, y + 1.81, VALVE[2] + 0.68]));
  handValve(b, { pos: VALVE, yaw: Math.PI, floor: y, label: 'SHUT SUPPLY VALVE', signal: SUPPLY_SHUT, turns: 'shut' });
  for (const side of [-1, 1]) b.physics_box([VALVE[0] + side * 0.95, y + 0.47, VALVE[2] + HAND_VALVE.behind], [0.3, 0.47, HAND_VALVE.r]);
}

function casing(b: LevelBuilder, x: number, z: number, width: number, length: number, height: number) {
  const bevel = Math.min(width, length) * 0.25;
  const w = width / 2, l = length / 2;
  const shape: Outline = [
    [x - w + bevel, z - l], [x + w - bevel, z - l], [x + w, z - l + bevel], [x + w, z + l - bevel],
    [x + w - bevel, z + l], [x - w + bevel, z + l], [x - w, z + l - bevel], [x - w, z - l + bevel],
  ];
  blockMesh(b, 'cover', slabGeometry(shape, PUMP_FLOOR + height, height));
}

/** An Eel's way in: a marked bore with a clear floor, from its sealed tail to its lip. */
export function buildPipeMouth(b: LevelBuilder, { tail, lip }: { tail: V3; lip: V3 }, tag = 'E-1') {
  const axis = new THREE.Vector3(...lip).sub(new THREE.Vector3(...tail));
  const run = axis.length(), yaw = Math.atan2(axis.x, axis.z);
  const center = new THREE.Vector3(...tail).lerp(new THREE.Vector3(...lip), 0.5).add(new THREE.Vector3(0, 0.88, 0));
  const pose = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) =>
    g.translate(x, y, z).rotateY(yaw).translate(center.x, center.y, center.z);
  // Clear at foot level so the stand-ins physically run out of each bore.
  collidersOnly(b, () => {
    blockMesh(b, 'seal', pose(new THREE.CircleGeometry(1.05, 12), 0, 0, -run / 2 + 0.04));
    blockMesh(b, 'cover', pose(new THREE.BoxGeometry(2.55, 0.75, run - 0.18), 0, 1.26));
    for (const side of [-1, 1]) blockMesh(b, 'cover', pose(new THREE.BoxGeometry(0.28, 1.65, run - 0.18), side * 1.04, -0.08));
  });
  portHousing(run, tag).place(b, lip, yaw);
  // A bolted, dished end: one of them stands clear of the wall, and you can walk round behind it.
  b.geo('gunmetal', pose(new THREE.CylinderGeometry(1.14, 1.14, 0.12, 36).rotateX(Math.PI / 2), 0, 0, -run / 2 - 0.02));
  b.geo('steel', pose(new THREE.SphereGeometry(0.96, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.3), 0, 0, -run / 2 - 0.08));
  for (let i = 0; i < 16; i++) b.geo('steel', pose(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 6).rotateX(Math.PI / 2), Math.cos(i * 0.3927) * 1.05, Math.sin(i * 0.3927) * 1.05, -run / 2 - 0.11));
  buildPipePort(b, { tail, lip });
}

export function buildPumpHall(b: LevelBuilder) {
  registerBlockout(b);
  buildHeader(b);
  b.data.zones.push({
    id: PUMP_HALL, name: 'PUMP HALL', min: [146.4, SHELF_FLOOR - 0.4, -100], max: [197, ROOF + 0.3, -34],
    checkpoint: UPPER_CHECKPOINT, yaw: Math.PI, sees: [`${HEADER}@${HEADER_MOUTH}`, `${GALLERY}@${GALLERY_DOOR}`], reverb: 'hall',
    fog: 0x2c423c, fogDensity: 0.009, exposure: 1.6, amb: 1.3, sky: 0xd4eade, ground: 0x4c6158, cold: 1,
  });
  collidersOnly(b, () => {
    blockMesh(b, 'floor', slabGeometry(PUMP_PLAN, PUMP_FLOOR, 0.37, [
      LAKE, rectangle(153.9, -61, 158.1, -52), rectangle(168, -47.6, 178, -43.4),
    ]));
    blockMesh(b, 'floor', slabGeometry(DECK, TENDING_DECK, 0.55));
    blockIncline(b, ...NORTH_STAIR, 4.8, true);
    blockIncline(b, ...EAST_PUMP_RAMP, RAMP_WIDTH);
    blockBox(b, 'cover', [172.1, TENDING_DECK, -94.0], [177.7, TENDING_DECK + 0.95, -93.51]);
    casing(b, SURGE.x, SURGE.z, 4.9, 7, 13);
    casing(b, PRIMING.x, PRIMING.z, 3.2, 3.3, 3.5);
  });
  const door = { edge: 4, along: 8, width: HEADER_WIDTH, bottom: TENDING_DECK, top: HEADER_ROOF };
  collidersOnly(b, () => {
    blockMesh(b, 'ceiling', slabGeometry(PUMP_PLAN, ROOF + 0.46, 0.46));
    blockWalls(b, PUMP_PLAN, PUMP_FLOOR - 0.12, ROOF, [door]);
    blockMesh(b, 'ceiling', slabGeometry(SOFFIT, ROOF - 0.024, 7.5));
  });
  // By hand: the passage's zone box reaches over the hall's north wall.
  b.claim(PUMP_HALL, () => {
    casting(b, false, () => { pumpHallShell(b, door); pumpStrips(b); });
    shadowShell(b, { outline: PUMP_PLAN, floor: PUMP_FLOOR - 0.3, roof: ROOF, openings: [door], back: 0.3 });
    b.physics.fillUnderRamp(...NORTH_STAIR, 4.8);
    b.physics.fillUnderRamp(...EAST_PUMP_RAMP, RAMP_WIDTH);
    casting(b, true, () => {
      pumpFloors(b, SHELF);
      pumpStairs(b);
      pumpMains(b);
      surgeVessel(b, SURGE.x, SURGE.z, 13);
      primingSet(b, PRIMING.x, PRIMING.z);
      pumpCrane(b);
      pumpLanterns(b);
      for (const m of PUMPS) {
        collidersOnly(b, () => casing(b, m.x, m.z, m.w, m.l, m.h));
        bigPump(m).place(b, [m.x, PUMP_FLOOR, m.z]);
      }
    });
  });
  buildShelf(b);
  buildPumpIce(b);
  buildIsland(b);
  PIPE_MOUTHS.forEach((mouth, i) => buildPipeMouth(b, mouth, `E-${i + 1}`));

  pumpLight(b);
  b.data.pickups.push(
    { kind: 'cells', pos: [183.5, PUMP_FLOOR + 0.28, -67.4], amount: 28 },
    { kind: 'cells', pos: [160.6, PUMP_FLOOR + 0.28, -57.8], amount: 16 },
    // Bait, in the middle of the section that gives way. It goes down with the ice.
    { kind: 'overcharge', pos: [ICE_MIDDLE[0], PUMP_FLOOR + 0.28, ICE_MIDDLE[1]], amount: 25 },
    { kind: 'health', pos: [164, SHELF_FLOOR + 0.28, -47.8], amount: 25 },
    { kind: 'overcharge', pos: [SECRET[0], SECRET[1] + 0.28, SECRET[2]], amount: 35 },
  );
  b.data.triggers.push({
    id: 'secret_pump-northwest', min: [153, PUMP_FLOOR - 0.1, -94.6], max: [156, PUMP_FLOOR + 1, -92.6], once: true,
  });
}
