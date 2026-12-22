import { BoxGeometry, CylinderGeometry, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { blockBox, blockIncline, blockMesh, blockWalls, blockoutMaterial, checkerUV, rectangle, slabGeometry } from '../shared/blockout';
import {
  BRINE_JOINT, COIL_ENTRY, COIL_OPEN, COIL_SILL, GALLERY, GALLERY_FLOOR, GALLERY_PLAN, GALLERY_ROOF, GALLERY_SCREENS, JOINT,
  PUMP_GALLERY_CHECKPOINT, TRENCH, TRENCH_CENTER, TRENCH_FLOOR,
} from './gallery-layout';
import { GALLERY_DOOR, PUMP_HALL } from './pump-layout';
import { COIL_VAULT } from './coil-layout';

const COOL = 0xb4e6f5;
const WARM = 0xffdfb3;

function buildDosingBay(b: LevelBuilder) {
  const { x0, westToe, eastToe, x1, z0, z1 } = TRENCH;
  const width = z1 - z0;
  blockMesh(b, 'water', slabGeometry(rectangle(westToe, z0, eastToe, z1), TRENCH_FLOOR, 0.25));
  blockIncline(b, [westToe, TRENCH_FLOOR, TRENCH_CENTER], [x0, GALLERY_FLOOR, TRENCH_CENTER], width);
  blockIncline(b, [eastToe, TRENCH_FLOOR, TRENCH_CENTER], [x1, GALLERY_FLOOR, TRENCH_CENTER], width);
  for (const z of [z0, z1]) {
    const sign = z === z0 ? -1 : 1;
    blockBox(b, 'wall', [x0, TRENCH_FLOOR - 0.06, z + Math.min(0, sign * 0.17)],
      [x1, GALLERY_FLOOR - 0.012, z + Math.max(0, sign * 0.17)]);
  }

  // The block of dosing equipment splits the route. Each tapered end leaves a clear turn into the trench.
  blockMesh(b, 'cover', slabGeometry([
    [102.8, -19.7], [104.2, -21.55], [110.4, -21.8], [113.1, -20.6], [112.1, -19.35], [104.1, -19.3],
  ], GALLERY_FLOOR + 1.23, 1.23));
  // The outboard tank bank fills the footing along the sump. Its bevels frame the ramps from both ends.
  blockMesh(b, 'cover', slabGeometry([
    [98.4, -12.8], [101.2, -13.36], [114.9, -13.36], [118.6, -13.45],
    [113, -9.3], [104, -8.7], [98, -9.9],
  ], GALLERY_FLOOR + 2.45, 2.45));

  // Hang the coupling below the feed so its face stays exposed even looking straight down the pipe.
  const [x, y, z] = JOINT;
  const feedY = y + 0.52;
  for (const side of [-1, 1]) {
    const run = 7;
    blockMesh(b, 'main', new CylinderGeometry(0.22, 0.22, run, 12).rotateZ(Math.PI / 2)
      .translate(x + side * (run / 2 + 0.56), feedY, z));
    blockMesh(b, 'main', new CylinderGeometry(0.23, 0.23, GALLERY_ROOF - feedY + 0.18, 12)
      .translate(x + side * 7.4, (GALLERY_ROOF + feedY - 0.18) / 2, z));
  }
  const half = new Vector3(0.64, 0.53, 0.53), center = new Vector3(...JOINT);
  b.data.fracts.push({
    id: BRINE_JOINT, kind: 'panel', hp: 1,
    min: center.clone().sub(half).toArray(), max: center.clone().add(half).toArray(),
    chunks: [[{ mat: blockoutMaterial('interactive'),
      g: checkerUV(new CylinderGeometry(0.53, 0.53, 1.28, 10).rotateZ(Math.PI / 2)) }]],
  });
}

export function buildBrineGallery(b: LevelBuilder) {
  const [coilX, , coilZ] = COIL_ENTRY;
  b.data.zones.push({
    id: GALLERY, name: 'BRINE GALLERY', min: [coilX - 0.2, TRENCH_FLOOR - 0.3, -49], max: [146.35, GALLERY_ROOF + 0.25, -8.3],
    checkpoint: PUMP_GALLERY_CHECKPOINT, yaw: Math.PI / 2, sees: [`${PUMP_HALL}@${GALLERY_DOOR}`, `${COIL_VAULT}@${COIL_SILL}`],
    reverb: 'corridor', fog: 0x3a5159, fogDensity: 0.022, exposure: 1.11, amb: 1.28,
    sky: 0xd1ecf4, ground: 0x899199, cold: 0.96,
  });
  blockMesh(b, 'floor', slabGeometry(GALLERY_PLAN, GALLERY_FLOOR - 0.008, 0.32,
    [rectangle(TRENCH.x0, TRENCH.z0, TRENCH.x1, TRENCH.z1)]));
  blockMesh(b, 'ceiling', slabGeometry(GALLERY_PLAN, GALLERY_ROOF + 0.25, 0.25));
  const coilEdge = GALLERY_PLAN.findIndex(([x, z]) => x === coilX && z < coilZ);
  blockWalls(b, GALLERY_PLAN, GALLERY_FLOOR - 0.022, GALLERY_ROOF, [
    { edge: GALLERY_PLAN.length - 1, along: 2.4, width: 4.8, bottom: GALLERY_FLOOR - 0.022, top: GALLERY_FLOOR + 2.76 },
    { edge: coilEdge, along: 3, width: 4.8, bottom: GALLERY_FLOOR, top: GALLERY_FLOOR + 2.8 },
  ], (edge) => edge < coilEdge ? 'drum' : 'wall');
  b.data.doors.push({
    id: COIL_SILL, axis: 'z', pos: [coilX, GALLERY_FLOOR + 1.4, coilZ], size: [0.29, 2.8, 4.8],
    openOn: COIL_OPEN, sight: true,
    leaf: { mat: blockoutMaterial('seal'), geometry: checkerUV(new BoxGeometry(4.8, 2.8, 0.29)) },
  });

  buildDosingBay(b);
  for (const { pos: [x, y, z], yaw } of GALLERY_SCREENS) {
    blockMesh(b, 'cover', new BoxGeometry(2.35, 1.54, 0.12).translate(0, 0, -0.066).rotateY(yaw).translate(x, y, z), false);
    b.data.screens.push({ kind: 'resident-count', pos: [x, y, z], w: 2.24, h: 1.42, yaw });
  }
  for (const [x, z, color, intensity, dist] of [
    [141, -45.8, COOL, 29, 10], [134, -40.5, WARM, 32, 12], [128, -30.7, WARM, 33, 12],
    [118, -22.4, COOL, 41, 14], [109, -15.3, COOL, 61, 16], [105, -23.2, WARM, 31, 10],
    [97, -18.2, COOL, 34, 13], [89, -20.4, WARM, 34, 12], [83.6, -17.4, COOL, 32, 11],
  ]) b.lamp([x, GALLERY_ROOF - 0.31, z], color, intensity, dist);
}
