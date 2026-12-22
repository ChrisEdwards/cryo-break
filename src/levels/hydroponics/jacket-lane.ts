import { BoxGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, blockWalls, slabGeometry, type Outline } from '../shared/blockout';
import { ARCHIVE } from './archive-layout';
import { COIL_VAULT, JACKET_SILL } from './coil-layout';
import {
  ARCHIVE_PORTAL, DRAIN_KERB, GANTRY, GANTRY_ROOF, GANTRY_WALLS, HALL_PORTAL_ALONG, HULL_OPENING,
  JACKET_HALL_DOOR, JACKET_LANE, LANE_COIL_CHECKPOINT, LANE_EDGES, LANE_FLOOR, LANE_PLAN, LANE_ROOF, RING_FRAMES,
} from './jacket-layout';
import { buildDrainLine } from './jacket-pipe';
import { buildLaneShell } from './jacket-shell';
import { collidersOnly } from './kit/paint';
import { TOWER_HALL } from './tower-layout';
import { beam, HULL, STEEL } from './tower-structure';

/** Leave these edges of an outline open. */
const open = (plan: Outline, edges: number[], floor: number, roof: number) => edges.map((edge) => {
  const [a, b] = [plan[edge], plan[(edge + 1) % plan.length]];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { edge, along: length / 2, width: length + 1, bottom: floor, top: roof };
});

/** Outside, the gantry wears the hall's own plate and steel. Inside, it is the lane's (jacket-shell.ts). */
function buildGantry(b: LevelBuilder) {
  b.claim(JACKET_LANE, () => collidersOnly(b, () => {
    blockMesh(b, 'floor', slabGeometry(GANTRY, LANE_FLOOR, 0.25));
    blockMesh(b, 'ceiling', slabGeometry(GANTRY, GANTRY_ROOF + 0.2, 0.2));
    const skipped = GANTRY.map((_, i) => i).filter((i) => !GANTRY_WALLS.includes(i));
    blockWalls(b, GANTRY, LANE_FLOOR - 0.02, GANTRY_ROOF, open(GANTRY, skipped, LANE_FLOOR - 0.02, GANTRY_ROOF));
  }));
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

export function buildJacketLane(b: LevelBuilder) {
  b.data.zones.push({
    id: JACKET_LANE, name: 'JACKET LANE', min: [55.8, LANE_FLOOR - 0.5, -90.4], max: [73.5, LANE_ROOF + 0.3, -35.3],
    checkpoint: LANE_COIL_CHECKPOINT, yaw: 0,
    sees: [`${TOWER_HALL}@${JACKET_HALL_DOOR}`, `${COIL_VAULT}@${JACKET_SILL}`, ARCHIVE],
    reverb: 'corridor', fog: 0x18211f, fogDensity: 0.011, sky: 0xc4d2ce, ground: 0x3c4644, amb: 0.7, exposure: 1.22, cold: 1,
  });
  buildGantry(b);
  b.claim(JACKET_LANE, () => {
    // What you stand on and hit. All of it is drawn by jacket-shell.ts and jacket-pipe.ts.
    collidersOnly(b, () => {
      blockMesh(b, 'floor', slabGeometry(LANE_PLAN, LANE_FLOOR, 0.33));
      blockMesh(b, 'ceiling', slabGeometry(LANE_PLAN, LANE_ROOF + 0.25, 0.25));
      const { archive, hall, coil } = LANE_EDGES;
      blockWalls(b, LANE_PLAN, LANE_FLOOR - 0.04, LANE_ROOF, [
        { edge: archive, along: ARCHIVE_PORTAL.along, width: ARCHIVE_PORTAL.w, bottom: LANE_FLOOR, top: LANE_FLOOR + ARCHIVE_PORTAL.h },
        { edge: hall, along: HALL_PORTAL_ALONG, width: HULL_OPENING.w, bottom: LANE_FLOOR, top: LANE_FLOOR + HULL_OPENING.h },
        // The Coil Vault owns the wall and the shutter at that end.
        ...open(LANE_PLAN, [coil], LANE_FLOOR - 0.04, LANE_ROOF),
      ]);
      // The drain line sits on a low plinth. One smooth kerb carries the collision, so strafing along it never snags.
      b.physics.addStaticTrimesh(slabGeometry(DRAIN_KERB, LANE_FLOOR + 1.16, 1.16));
      // Each deep ring frame hangs low enough to cut the view along the curve, and clear of a jump.
      for (const degrees of RING_FRAMES) {
        const t = degrees * Math.PI / 180, x = 100 + 40 * Math.cos(t), z = -56 + 31 * Math.sin(t);
        blockMesh(b, 'wall', new BoxGeometry(6.6, LANE_ROOF - LANE_FLOOR - 3.6, 0.5)
          .rotateY(-Math.atan2(Math.sin(t) * 40, Math.cos(t) * 31)).translate(x, (LANE_ROOF + LANE_FLOOR + 3.6) / 2, z));
      }
    });
    buildLaneShell(b);
    buildDrainLine(b);
    b.data.pickups.push({ kind: 'cells', pos: [58.2, LANE_FLOOR + 0.3, -50.2], amount: 16 });
  });
}
