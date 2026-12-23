// The Brine Gallery: the lane between the garden's silver drum and the ring's outer hull, with the dosing bay where it
// widens. This file is what you walk, shoot and pass through; each gallery-*.ts beside it builds one part of the look:
// gallery-lane (the ruler they all share), -drum, -rack, -ceiling, -floor, -lights, -screens, -dosing, -joint, -door.
import { CylinderGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { RING } from '../../render/materials/ring';
import { blockBox, blockIncline, blockMesh, blockWalls, rectangle, slabGeometry } from '../shared/blockout';
import { COIL_VAULT } from './coil-layout';
import { galleryBacking, galleryCeiling } from './gallery-ceiling';
import { coilDoorLeaf } from './gallery-door';
import { galleryDosing } from './gallery-dosing';
import { galleryDrum } from './gallery-drum';
import { galleryFloor } from './gallery-floor';
import { brineJoint } from './gallery-joint';
import {
  BANK, BANK_HEIGHT, COIL_ENTRY, COIL_OPEN, COIL_SILL, COVER, COVER_HEIGHT, GALLERY, GALLERY_FLOOR, GALLERY_PLAN, GALLERY_ROOF,
  GALLERY_SCREENS, JOINT, PUMP_GALLERY_CHECKPOINT, TRENCH, TRENCH_CENTER, TRENCH_FLOOR,
} from './gallery-layout';
import { galleryLights } from './gallery-lights';
import { galleryRack } from './gallery-rack';
import { galleryScreens } from './gallery-screens';
import { collidersOnly, Part, useRing } from '../kit/paint';
import { byRegion } from '../kit/split';
import { walls } from '../kit/walls';
import { GALLERY_DOOR, PUMP_HALL } from './pump-layout';

const [COIL_X, , COIL_Z] = COIL_ENTRY;
const COIL_EDGE = GALLERY_PLAN.findIndex(([x, z]) => x === COIL_X && z < COIL_Z), PUMP_EDGE = GALLERY_PLAN.length - 1;
const DOORS = [
  { edge: PUMP_EDGE, along: 2.4, width: 4.8, bottom: GALLERY_FLOOR - 0.022, top: GALLERY_FLOOR + 2.76 },
  { edge: COIL_EDGE, along: 3, width: 4.8, bottom: GALLERY_FLOOR, top: GALLERY_FLOOR + 2.8 },
];

/** The lane's shell and the bay's trench, tanks, casing and pipe, as you walk and shoot against them. None of it is drawn. */
function solids(b: LevelBuilder) {
  const { x0, westToe, eastToe, x1, z0, z1 } = TRENCH, width = z1 - z0;
  blockMesh(b, 'floor', slabGeometry(GALLERY_PLAN, GALLERY_FLOOR - 0.008, 0.32, [rectangle(x0, z0, x1, z1)]));
  blockMesh(b, 'ceiling', slabGeometry(GALLERY_PLAN, GALLERY_ROOF + 0.25, 0.25));
  blockWalls(b, GALLERY_PLAN, GALLERY_FLOOR - 0.022, GALLERY_ROOF, DOORS, (edge) => edge < COIL_EDGE ? 'drum' : 'wall');

  blockMesh(b, 'water', slabGeometry(rectangle(westToe, z0, eastToe, z1), TRENCH_FLOOR, 0.25));
  blockIncline(b, [westToe, TRENCH_FLOOR, TRENCH_CENTER], [x0, GALLERY_FLOOR, TRENCH_CENTER], width);
  blockIncline(b, [eastToe, TRENCH_FLOOR, TRENCH_CENTER], [x1, GALLERY_FLOOR, TRENCH_CENTER], width);
  for (const z of [z0, z1]) {
    const sign = z === z0 ? -1 : 1;
    blockBox(b, 'wall', [x0, TRENCH_FLOOR - 0.06, z + Math.min(0, sign * 0.17)],
      [x1, GALLERY_FLOOR - 0.012, z + Math.max(0, sign * 0.17)]);
  }
  // The casing splits the route: each tapered end leaves a clear turn into the trench. The tank bank fills the footing
  // along the sump, and its bevels frame the ramps from both ends.
  blockMesh(b, 'cover', slabGeometry(COVER, GALLERY_FLOOR + COVER_HEIGHT, COVER_HEIGHT));
  blockMesh(b, 'cover', slabGeometry(BANK, GALLERY_FLOOR + BANK_HEIGHT, BANK_HEIGHT));
  const [x, y, z] = JOINT, feedY = y + 0.52, run = 7;
  for (const side of [-1, 1]) {
    blockMesh(b, 'main', new CylinderGeometry(0.22, 0.22, run, 12).rotateZ(Math.PI / 2).translate(x + side * (run / 2 + 0.56), feedY, z));
    blockMesh(b, 'main', new CylinderGeometry(0.23, 0.23, GALLERY_ROOF - feedY + 0.18, 12).translate(x + side * 7.4, (GALLERY_ROOF + feedY - 0.18) / 2, z));
  }
}

export function buildBrineGallery(b: LevelBuilder) {
  b.data.zones.push({
    id: GALLERY, name: 'BRINE GALLERY', min: [COIL_X - 0.2, TRENCH_FLOOR - 0.3, -49], max: [146.35, GALLERY_ROOF + 0.25, -8.3],
    checkpoint: PUMP_GALLERY_CHECKPOINT, yaw: Math.PI / 2, sees: [`${PUMP_HALL}@${GALLERY_DOOR}`, `${COIL_VAULT}@${COIL_SILL}`],
    reverb: 'corridor', fog: 0x39474a, fogDensity: 0.015, exposure: 1.14, amb: 0.8,
    sky: 0xd6e8e6, ground: 0x8a9290, cold: 0.96,
  });
  collidersOnly(b, () => solids(b));
  useRing(b);

  b.claim(GALLERY, () => byRegion(b, (x) => x > 119.5 ? 'pump end' : x > 97.5 ? 'bay' : 'coil end', () => {
    const cast = new Part(), quiet = new Part();
    galleryFloor(b, quiet); galleryDrum(b, quiet); galleryRack(quiet, cast); galleryCeiling(cast, quiet); galleryLights(quiet); galleryBacking(quiet);
    cast.place(b, [0, 0, 0]); quiet.place(b, [0, 0, 0], 0, { shadow: false });
    walls(b, { outline: GALLERY_PLAN, floor: GALLERY_FLOOR, roof: GALLERY_ROOF + 0.1, openings: DOORS, skip: GALLERY_PLAN.flatMap((_, i) => i === COIL_EDGE || i === PUMP_EDGE ? [] : [i]), style: { panel: 'coldSage', lower: 'coldSageDeep', frost: 0.3 }, services: 'none' });
    galleryScreens(b); galleryDosing(b); brineJoint(b);
  }));

  b.data.doors.push({
    id: COIL_SILL, axis: 'z', pos: [COIL_X, GALLERY_FLOOR + 1.4, COIL_Z], size: [0.29, 2.8, 4.8],
    openOn: COIL_OPEN, sight: true, leaf: { mat: RING, geometry: coilDoorLeaf(4.8, 2.8) },
  });
  for (const { pos, yaw } of GALLERY_SCREENS) b.data.screens.push({ kind: 'resident-count', pos, w: 2.24, h: 1.42, yaw });
}
