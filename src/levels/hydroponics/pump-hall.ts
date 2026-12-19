import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import {
  blockBox, blockIncline, blockMesh, blockWalls, blockoutMaterial, checkerUV, ICE_WINDOW, rectangle, registerBlockout, slabGeometry,
  type Outline,
} from '../shared/blockout';
import {
  EAST_PUMP_RAMP, EAST_SHELF_RAMP, GALLERY_DOOR, GALLERY_ENTRY, GALLERY_OPEN, HEADER, HEADER_DOOR, HEADER_WIDTH, HEADER_Z,
  ICE_BOUNDS, LOWER_CHECKPOINT, NORTH_STAIR, PIPE_MOUTHS, PUMP_ENTRY, PUMP_FLOOR, PUMP_HALL, PUMP_ICE, PUMP_ISLAND,
  PUMP_PLAN, SHELF, SHELF_FLOOR, UPPER_CHECKPOINT, VALVE, WEST_SHELF_RAMP,
} from './pump-layout';
import { SUPPLY_SHUT } from './ring-valves';
import { GALLERY } from './gallery-layout';
import { TENDING_DECK, TOWER_HALL } from './tower-layout';

const ROOF = PUMP_FLOOR + 18;
const DECK: Outline = [[162.5, -100], [181, -100], [186.3, -93.5], [162.5, -93.5]];
// A bevel on the northern end frames the view of the island from the header.
const LAKE: Outline = [
  [160, -58], [159, -75], [163, -85], [174, -88], [182, -84], [187, -74],
  [185, -63], [178, -53], [171, -50], [162, -50],
];
const SECRET: V3 = [154.6, PUMP_FLOOR, -93.5];
const HEADER_ROOF = TENDING_DECK + 4.25;
const GREEN = 0xcaeee5;
const WHITE = 0xe6f4ff;

function buildHeader(b: LevelBuilder) {
  const [x, , z] = PUMP_ENTRY;
  const w = HEADER_WIDTH / 2;
  const plan: Outline = [[144, HEADER_Z - w], [x + w, HEADER_Z - w], [x + w, z], [x - w, z], [x - w, HEADER_Z + w], [144, HEADER_Z + w]];
  blockMesh(b, 'floor', slabGeometry(plan, TENDING_DECK, 0.33));
  blockMesh(b, 'ceiling', slabGeometry(plan, HEADER_ROOF + 0.24, 0.24));
  blockWalls(b, plan, TENDING_DECK - 0.02, HEADER_ROOF, [
    { edge: 2, along: w, width: 5, bottom: TENDING_DECK, top: HEADER_ROOF },
    { edge: 5, along: w, width: 3.5, bottom: TENDING_DECK, top: TENDING_DECK + 3.05 },
  ]);

  // Flat meter and ammo sit outside the turn line.
  blockBox(b, 'cover', [154.95, TENDING_DECK + 0.83, HEADER_Z - w + 0.17],
    [156.45, TENDING_DECK + 2.22, HEADER_Z - w + 0.35]);
  b.data.screens.push({
    kind: 'hullDT', pos: [155.70, TENDING_DECK + 1.53, HEADER_Z - w + 0.36],
    w: 1.31, h: 1.16, yaw: 0, deck: 'DECK 3', brightness: 1.3,
  });
  b.data.pickups.push({ kind: 'cells', pos: [158, TENDING_DECK + 0.32, -108.9], amount: 25 },
    { kind: 'cells', pos: [161.5, TENDING_DECK + 0.32, -108.9], amount: 16 });
  b.lamp([154.5, HEADER_ROOF - 0.36, HEADER_Z], WHITE, 40, 14);
  b.lamp([170, HEADER_ROOF - 0.36, -106], GREEN, 37, 13);
  b.data.zones.push({
    id: HEADER, name: 'HEADER STAIR', quiet: true, min: [144.7, TENDING_DECK - 0.35, -113], max: [173, HEADER_ROOF + 0.2, -100],
    checkpoint: [152, TENDING_DECK, HEADER_Z], yaw: -Math.PI / 2,
    sees: [`${TOWER_HALL}@${HEADER_DOOR}`, PUMP_HALL], reverb: 'corridor',
    fog: 0x30444a, fogDensity: 0.022, exposure: 1.03, amb: 1.3, cold: 1,
  });
}

function buildShelf(b: LevelBuilder) {
  blockMesh(b, 'floor', slabGeometry(SHELF, SHELF_FLOOR, 0.4));
  blockWalls(b, SHELF, SHELF_FLOOR - 0.04, PUMP_FLOOR - 0.13, [
    { edge: 8, along: 2.65, width: 4.8, bottom: SHELF_FLOOR, top: SHELF_FLOOR + 2.65 },
  ]);
  const landing = rectangle(142.5, -48.4, 146.04, -43.6);
  blockMesh(b, 'floor', slabGeometry(landing, SHELF_FLOOR - 0.008, 0.32));
  blockMesh(b, 'ceiling', slabGeometry(landing, SHELF_FLOOR + 2.98, 0.22));
  blockWalls(b, landing, SHELF_FLOOR - 0.02, SHELF_FLOOR + 2.76, [
    { edge: 1, along: 2.4, width: 4.8, bottom: SHELF_FLOOR, top: SHELF_FLOOR + 2.65 },
    { edge: 3, along: 2.4, width: 4.8, bottom: SHELF_FLOOR - 0.02, top: SHELF_FLOOR + 2.76 },
  ]);
  b.data.doors.push({
    id: GALLERY_DOOR, axis: 'z', pos: [145.85, SHELF_FLOOR + 1.32, GALLERY_ENTRY[2]], size: [0.28, 2.64, 4.74],
    openOn: GALLERY_OPEN,
    leaf: { mat: blockoutMaterial('seal'), geometry: checkerUV(new THREE.BoxGeometry(4.74, 2.64, 0.28)) },
  });
  for (const [a, c] of [WEST_SHELF_RAMP, EAST_SHELF_RAMP]) {
    blockIncline(b, a, c, 4.2);
    b.physics.fillUnderRamp(a, c, 4.2);
  }
  // Close the capsule-width strip between the ascending ramp and its outboard foundation.
  blockBox(b, 'wall', [168, SHELF_FLOOR + 0.01, -43.37], [178, PUMP_FLOOR - 0.44, -42.1]);
  b.lamp([152, SHELF_FLOOR + 2.1, -46], 0x8ad1ca, 48, 13);
  b.lamp([167, SHELF_FLOOR + 2.1, -51.4], GREEN, 30, 13);
  b.lamp([173, SHELF_FLOOR + 1.9, -46], WHITE, 32, 10);
}

function buildIce(b: LevelBuilder) {
  const { x0, x1, z0, z1 } = ICE_BOUNDS;
  const panel = rectangle(x0, z0, x1, z1);
  const window = rectangle(162, -60.85, 171, -59.25);
  const y = PUMP_FLOOR, depth = 0.2;
  // The low approach passes below this panel. The other ice is opaque and supports the fight.
  // The collars leave a narrow visual joint wherever two vertical slab faces would coincide.
  // Keep the support continuous for the character controller and projectiles.
  const inset = (plan: Outline, factor: number): Outline => {
    const center = plan.reduce(([x, z], [px, pz]) => [x + px / plan.length, z + pz / plan.length], [0, 0]);
    return plan.map(([x, z]) => [center[0] + (x - center[0]) * factor, center[1] + (z - center[1]) * factor]);
  };
  b.physics.addStaticTrimesh(slabGeometry(LAKE, y, depth, [panel, PUMP_ISLAND]));
  blockMesh(b, 'ice', slabGeometry(inset(LAKE, 0.996), y, depth, [panel, window, PUMP_ISLAND]), false);
  blockMesh(b, ICE_WINDOW, slabGeometry(inset(window, 0.97), y, depth), false);
  b.physics.addStaticTrimesh(slabGeometry(PUMP_ISLAND, y, 0.42));
  blockMesh(b, 'floor', slabGeometry(inset(PUMP_ISLAND, 0.99), y, 0.42), false);
  const center: V3 = [(x0 + x1) / 2, y - depth / 2, (z0 + z1) / 2];
  const size: V3 = [x1 - x0, depth, z1 - z0];
  const marks: { mat: string; g: THREE.BufferGeometry }[] = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    for (const leg of ['x', 'z'] as const) {
      const alongX = leg === 'x';
      marks.push({
        mat: blockoutMaterial('interactive'),
        g: checkerUV(new THREE.BoxGeometry(alongX ? 1.2 : 0.09, 0.013, alongX ? 0.09 : 1.2)
          .translate(x * (size[0] / 2 - (alongX ? 0.95 : 0.33)), depth / 2 + 0.012,
            z * (size[2] / 2 - (alongX ? 0.33 : 0.95)))),
      });
    }
  }
  b.data.fracts.push({
    id: PUMP_ICE, kind: 'ice', hp: 1, min: [x0, y - depth, z0], max: [x1, y, z1],
    chunks: [[{ mat: ICE_WINDOW, g: checkerUV(new THREE.BoxGeometry(size[0] - 0.026, depth, size[2] - 0.026)) }, ...marks]],
  });
  // Pedestal and supply header make the island legible from either approach.
  blockBox(b, 'interactive', [171.35, y, -68.1], [172.65, y + 1.81, -67.28]);
  b.handGear({ kind: 'valve', pos: VALVE, yaw: 0, label: 'SHUT SUPPLY VALVE', signal: SUPPLY_SHUT });
  b.lamp([center[0] - 2, y + 4, center[2]], 0x97cfbf, 58, 17);
  b.lamp([172, y + 4.8, -68], 0xffddad, 72, 16);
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
export function buildPipeMouth(b: LevelBuilder, { tail, lip }: { tail: V3; lip: V3 }) {
  const axis = new THREE.Vector3(...lip).sub(new THREE.Vector3(...tail));
  const run = axis.length(), yaw = Math.atan2(axis.x, axis.z);
  const center = new THREE.Vector3(...tail).lerp(new THREE.Vector3(...lip), 0.5).add(new THREE.Vector3(0, 0.88, 0));
  const pose = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) =>
    g.translate(x, y, z).rotateY(yaw).translate(center.x, center.y, center.z);
  // Clear at foot level so the stand-ins physically run out of each bore.
  blockMesh(b, 'main', pose(new THREE.CylinderGeometry(1.1, 1.1, run, 12, 1, true).rotateX(Math.PI / 2)), false);
  blockMesh(b, 'seal', pose(new THREE.CircleGeometry(1.05, 12), 0, 0, -run / 2 + 0.04));
  blockMesh(b, 'cover', pose(new THREE.BoxGeometry(2.55, 0.75, run - 0.18), 0, 1.26));
  for (const side of [-1, 1]) {
    blockMesh(b, 'cover', pose(new THREE.BoxGeometry(0.28, 1.65, run - 0.18), side * 1.04, -0.08));
    blockMesh(b, 'interactive', pose(new THREE.BoxGeometry(0.3, 1.11, 0.13), side * 1.07, 0.16, run / 2 + 0.03), false);
  }
  blockMesh(b, 'interactive', pose(new THREE.TorusGeometry(1.04, 0.09, 5, 12), 0, 0, run / 2), false);
}

export function buildPumpHall(b: LevelBuilder) {
  registerBlockout(b);
  buildHeader(b);
  b.data.zones.push({
    id: PUMP_HALL, name: 'PUMP HALL', min: [146.4, SHELF_FLOOR - 0.4, -100], max: [197, ROOF + 0.3, -34],
    checkpoint: UPPER_CHECKPOINT, yaw: Math.PI, sees: [HEADER, `${GALLERY}@${GALLERY_DOOR}`], reverb: 'hall',
    fog: 0x3e585b, fogDensity: 0.013, exposure: 1.12, amb: 1.35, sky: 0xe4f4ff, ground: 0x7b9395, cold: 1,
  });
  blockMesh(b, 'floor', slabGeometry(PUMP_PLAN, PUMP_FLOOR, 0.37, [
    LAKE, rectangle(153.9, -61, 158.1, -52), rectangle(168, -47.6, 178, -43.4),
  ]));
  blockMesh(b, 'ceiling', slabGeometry(PUMP_PLAN, ROOF + 0.46, 0.46));
  blockWalls(b, PUMP_PLAN, PUMP_FLOOR - 0.12, ROOF, [
    { edge: 4, along: 8, width: HEADER_WIDTH, bottom: TENDING_DECK, top: HEADER_ROOF },
  ]);
  blockMesh(b, 'ceiling', slabGeometry([[145.95, -49], [150.95, -62], [151.95, -78], [157, -77], [159, -60], [156, -43], [153, -36.2], [145.95, -43]],
    ROOF - 0.024, 7.5));
  blockMesh(b, 'floor', slabGeometry(DECK, TENDING_DECK, 0.55));
  blockIncline(b, ...NORTH_STAIR, 4.8, true);
  blockIncline(b, ...EAST_PUMP_RAMP, 4.5);
  b.physics.fillUnderRamp(...NORTH_STAIR, 4.8);
  b.physics.fillUnderRamp(...EAST_PUMP_RAMP, 4.5);
  blockBox(b, 'cover', [172.1, TENDING_DECK, -94.0], [177.7, TENDING_DECK + 0.95, -93.51]);
  casing(b, 176, -87.1, 4.6, 5.7, 8.6);
  casing(b, 190.2, -79.9, 4.5, 5, 11.3);
  casing(b, 191.0, -62, 4.9, 7, 13);
  casing(b, 186.2, -51, 4.6, 5.2, 9.5);
  casing(b, 157.8, -91.9, 3.2, 3.3, 3.5);
  buildShelf(b);
  buildIce(b);
  for (const mouth of PIPE_MOUTHS) buildPipeMouth(b, mouth);

  for (const [x, y, z, energy, distance] of [
    [170, TENDING_DECK + 3.4, -98, 92, 20], [166.5, PUMP_FLOOR + 9, -80, 160, 26],
    [187.5, PUMP_FLOOR + 12, -69, 190, 24], [172.5, PUMP_FLOOR + 10, -47, 170, 24],
  ]) b.lamp([x, y, z], WHITE, energy, distance);
  b.data.pickups.push(
    { kind: 'cells', pos: [183.5, PUMP_FLOOR + 0.28, -67.4], amount: 28 },
    { kind: 'cells', pos: [161.5, PUMP_FLOOR + 0.28, -56.2], amount: 16 },
    { kind: 'health', pos: [164, SHELF_FLOOR + 0.28, -47.8], amount: 25 },
    { kind: 'overcharge', pos: [SECRET[0], SECRET[1] + 0.28, SECRET[2]], amount: 35 },
  );
  b.data.triggers.push({
    id: 'secret_pump-northwest', min: [153, PUMP_FLOOR - 0.1, -94.6], max: [156, PUMP_FLOOR + 1, -92.6], once: true,
  });
}
