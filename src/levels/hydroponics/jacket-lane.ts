import { BoxGeometry, CylinderGeometry, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, blockWalls, slabGeometry, type Outline } from '../shared/blockout';
import { ARCHIVE } from './archive-layout';
import { COIL_VAULT, JACKET_SILL } from './coil-layout';
import {
  ARCHIVE_PORTAL, DRAIN_KERB, DRAIN_LINE, GANTRY, GANTRY_ROOF, GANTRY_WALLS, HALL_PORTAL_ALONG, HULL_OPENING,
  JACKET_HALL_DOOR, JACKET_LANE, LANE_COIL_CHECKPOINT, LANE_EDGES, LANE_FLOOR, LANE_PLAN, LANE_ROOF, RING_FRAMES,
} from './jacket-layout';
import { TOWER_HALL } from './tower-layout';
import { beam, HULL, STEEL } from './tower-structure';

const COOL = 0xdcecff, SOFT = 0xc3dbf2;

/** Leave these edges of an outline open. */
const open = (plan: Outline, edges: number[], floor: number, roof: number) => edges.map((edge) => {
  const [a, b] = [plan[edge], plan[(edge + 1) % plan.length]];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { edge, along: length / 2, width: length + 1, bottom: floor, top: roof };
});

/** Outside, the gantry wears the hall's own plate and steel. Inside, it is part of the lane's blockout. */
function buildGantry(b: LevelBuilder) {
  b.claim(JACKET_LANE, () => {
    blockMesh(b, 'floor', slabGeometry(GANTRY, LANE_FLOOR, 0.25));
    blockMesh(b, 'ceiling', slabGeometry(GANTRY, GANTRY_ROOF + 0.2, 0.2));
    const skipped = GANTRY.map((_, i) => i).filter((i) => !GANTRY_WALLS.includes(i));
    blockWalls(b, GANTRY, LANE_FLOOR - 0.02, GANTRY_ROOF, open(GANTRY, skipped, LANE_FLOOR - 0.02, GANTRY_ROOF));
    b.lamp([70.9, GANTRY_ROOF - 0.4, -85.4], COOL, 30, 11);
  });
  b.claim(TOWER_HALL, () => {
    const bottom = LANE_FLOOR - 0.45, top = GANTRY_ROOF + 0.35;
    const center = GANTRY.reduce(([x, z], [px, pz]) => [x + px / GANTRY.length, z + pz / GANTRY.length], [0, 0]);
    for (const i of GANTRY_WALLS) {
      const [a, c] = [GANTRY[i], GANTRY[(i + 1) % GANTRY.length]];
      const dx = c[0] - a[0], dz = c[1] - a[1], run = Math.hypot(dx, dz);
      const mid: [number, number] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      let n: [number, number] = [dz / run, -dx / run];
      if (n[0] * (mid[0] - center[0]) + n[1] * (mid[1] - center[1]) < 0) n = [-n[0], -n[1]];
      const at = (p: [number, number], off: number, y: number): V3 => [p[0] + n[0] * off, y, p[1] + n[1] * off];
      const [x, y, z] = at(mid, 0.22, (bottom + top) / 2);
      b.geo(HULL, new BoxGeometry(run + 0.12, top - bottom, 0.1).rotateY(-Math.atan2(dz, dx)).translate(x, y, z));
      for (const level of [bottom + 0.1, top - 0.1]) beam(b, at(a, 0.31, level), at(c, 0.31, level), 0.12, 0.3, STEEL);
      beam(b, at(mid, 0.3, bottom), at(mid, 0.3, top), 0.1, 0.24, STEEL);
    }
    const shell = GANTRY.filter((_, i) => i !== 4 && i !== 5);
    b.geo(HULL, slabGeometry(shell, LANE_FLOOR - 0.26, 0.2));
    b.geo(HULL, slabGeometry(shell, top, 0.14));
    // It hangs from the bulkhead on two raking struts, so the floor underneath stays clear.
    for (const [from, to] of [[[70, -85.4], [69.0, -83.1]], [[72.4, -84.4], [72.5, -79.6]]]) {
      beam(b, [from[0], bottom, from[1]], [to[0], bottom - 1.15, to[1]], 0.16, 0.24, STEEL);
    }
  });
}

function buildDrainLine(b: LevelBuilder) {
  // The line sits on a low plinth. One smooth kerb carries the collision, so strafing along it never snags.
  blockMesh(b, 'cover', slabGeometry(DRAIN_KERB, LANE_FLOOR + 0.3, 0.3), false);
  b.physics.addStaticTrimesh(slabGeometry(DRAIN_KERB, LANE_FLOOR + 1.16, 1.16));
  const up = new Vector3(0, 1, 0);
  for (let i = 1; i < DRAIN_LINE.length; i++) {
    const a = new Vector3(...DRAIN_LINE[i - 1]), c = new Vector3(...DRAIN_LINE[i]);
    const run = c.clone().sub(a), mid = a.clone().lerp(c, 0.5);
    blockMesh(b, 'main', new CylinderGeometry(0.4, 0.4, run.length(), 12)
      .applyQuaternion(new Quaternion().setFromUnitVectors(up, run.normalize())).translate(mid.x, mid.y, mid.z), false);
    if (i < DRAIN_LINE.length - 1) blockMesh(b, 'main', new SphereGeometry(0.42, 12, 8).translate(c.x, c.y, c.z), false);
  }
}

export function buildJacketLane(b: LevelBuilder) {
  b.data.zones.push({
    id: JACKET_LANE, name: 'JACKET LANE', min: [55.8, LANE_FLOOR - 0.5, -90.4], max: [73.5, LANE_ROOF + 0.3, -35.3],
    checkpoint: LANE_COIL_CHECKPOINT, yaw: 0,
    sees: [`${TOWER_HALL}@${JACKET_HALL_DOOR}`, `${COIL_VAULT}@${JACKET_SILL}`, ARCHIVE],
    reverb: 'corridor', fog: 0x58707e, fogDensity: 0.019, sky: 0xe6f1ff, ground: 0x8b9aa5, amb: 1.12, exposure: 1.1, cold: 1,
  });
  buildGantry(b);
  b.claim(JACKET_LANE, () => {
    blockMesh(b, 'floor', slabGeometry(LANE_PLAN, LANE_FLOOR, 0.33));
    blockMesh(b, 'ceiling', slabGeometry(LANE_PLAN, LANE_ROOF + 0.25, 0.25));
    const { archive, hall, drum, coil } = LANE_EDGES;
    blockWalls(b, LANE_PLAN, LANE_FLOOR - 0.04, LANE_ROOF, [
      { edge: archive, along: ARCHIVE_PORTAL.along, width: ARCHIVE_PORTAL.w, bottom: LANE_FLOOR, top: LANE_FLOOR + ARCHIVE_PORTAL.h },
      { edge: hall, along: HALL_PORTAL_ALONG, width: HULL_OPENING.w, bottom: LANE_FLOOR, top: LANE_FLOOR + HULL_OPENING.h },
      // The Coil Vault owns the wall and the shutter at that end.
      ...open(LANE_PLAN, [coil], LANE_FLOOR - 0.04, LANE_ROOF),
    ], (edge) => edge >= drum && edge < coil ? 'drum' : 'wall');
    buildDrainLine(b);

    // Each ring frame hangs low enough to cut the view along the curve, and clear of a jump.
    for (const degrees of RING_FRAMES) {
      const t = degrees * Math.PI / 180, run = 6.6;
      const [x, z] = [100 + 40 * Math.cos(t), -56 + 31 * Math.sin(t)];
      const across = new Vector3(Math.cos(t) * 31, 0, Math.sin(t) * 40);
      blockMesh(b, 'wall', new BoxGeometry(run, LANE_ROOF - LANE_FLOOR - 3.6, 0.5)
        .rotateY(-Math.atan2(across.z, across.x)).translate(x, (LANE_ROOF + LANE_FLOOR + 3.6) / 2, z));
    }
    for (const [x, z, energy] of [[67.4, -38.9, 46], [61, -47.6, 40], [68.4, -75.4, 46], [62.6, -67.2, 40]]) {
      b.lamp([x, LANE_ROOF - 0.6, z], energy === 46 ? COOL : SOFT, energy, 13);
    }
    // The archive's mouth is the one warm light on the way round.
    b.lamp([58, LANE_FLOOR + 3.9, -60], 0xffe2b4, 42, 11);
    b.data.pickups.push({ kind: 'cells', pos: [58.2, LANE_FLOOR + 0.3, -50.2], amount: 16 });
  });
}
