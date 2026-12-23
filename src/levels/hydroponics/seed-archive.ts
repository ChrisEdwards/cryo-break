import { CylinderGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { blockBox, blockMesh, blockWalls, rectangle, slabGeometry } from '../shared/blockout';
import {
  ARCHIVE, ARCHIVE_CHECKPOINT, ARCHIVE_DOOR_ALONG, ARCHIVE_DOOR_EDGE, ARCHIVE_FLOOR, ARCHIVE_PLAN, ARCHIVE_ROOF, ARCHIVE_SECRET,
  BANKS, CANOPY, CANOPY_DROP, CORE, CORE_TOP, DOME, DOME_RISE, ISLAND, ISLAND_CENTRE, ISLAND_TOP, NEST_END, NEST_FRONT, NEST_PICKUPS, NEST_TOP, OPEN_DRAWERS, TIERS,
} from './archive-layout';
import { buildIsland } from './archive-island';
import { buildNook } from './archive-nook';
import { buildRacks } from './archive-racks';
import { buildArchiveRoom, domeShell } from './archive-room';
import { ARCHIVE_MOUTH, ARCHIVE_PORTAL, JACKET_LANE } from './jacket-layout';
import { inCells } from '../kit/cells';
import { collidersOnly } from '../kit/paint';

export function buildSeedArchive(b: LevelBuilder) {
  const { z, w, h } = ARCHIVE_PORTAL, floor = ARCHIVE_FLOOR;
  b.data.openings.push({ id: ARCHIVE_MOUTH, axis: 'z', pos: [55.8, floor + h / 2, z], size: [0.3, h, w] });
  b.data.zones.push({
    id: ARCHIVE, name: 'SEED ARCHIVE', min: [30.6, floor - 0.5, -74.4], max: [55.8, ARCHIVE_ROOF + 0.3, -48.6],
    checkpoint: ARCHIVE_CHECKPOINT, yaw: Math.PI / 2, sees: [`${JACKET_LANE}@${ARCHIVE_MOUTH}`],
    reverb: 'vault', fog: 0x2b3833, fogDensity: 0.011, sky: 0xc6d2cc, ground: 0x3f4742, amb: 0.95, exposure: 1.68, cold: 0.9,
  });
  b.claim(ARCHIVE, () => {
    // What you stand on and hit. All of it is drawn by the modules below.
    collidersOnly(b, () => {
      blockMesh(b, 'floor', slabGeometry(ARCHIVE_PLAN, floor, 0.35));
      blockMesh(b, 'ceiling', slabGeometry(ARCHIVE_PLAN, ARCHIVE_ROOF + 0.3, 0.3, [DOME]));
      b.physics.addStaticTrimesh(domeShell());
      blockWalls(b, ARCHIVE_PLAN, floor - 0.03, ARCHIVE_ROOF, [
        { edge: ARCHIVE_DOOR_EDGE, along: ARCHIVE_DOOR_ALONG, width: w, bottom: floor, top: floor + h },
      ]);
      const mouth = rectangle(54, z - w / 2, 55.9, z + w / 2);
      blockMesh(b, 'floor', slabGeometry(mouth, floor - 0.004, 0.3));
      blockMesh(b, 'ceiling', slabGeometry(mouth, floor + h + 0.2, 0.2));
      for (const side of [-1, 1]) {
        const at = z + side * w / 2;
        blockBox(b, 'wall', [54, floor - 0.02, Math.min(at, at + side * 0.3)], [55.9, floor + h + 0.1, Math.max(at, at + side * 0.3)]);
      }
      // A low canopy over the door holds back the height of the racks for the first few steps.
      blockMesh(b, 'ceiling', slabGeometry(CANOPY, ARCHIVE_ROOF + 0.01, CANOPY_DROP));
      for (const { plan, top } of BANKS) blockMesh(b, 'cover', slabGeometry(plan, top, top - floor));
      blockMesh(b, 'stair', slabGeometry(OPEN_DRAWERS, TIERS[0], TIERS[0] - floor));
      for (const wall of [NEST_FRONT, NEST_END]) blockMesh(b, 'cover', slabGeometry(wall, NEST_TOP, NEST_TOP - TIERS[2] + 0.01));
      blockMesh(b, 'cover', slabGeometry(ISLAND, ISLAND_TOP, ISLAND_TOP - floor));
      blockMesh(b, 'cover', slabGeometry(CORE, CORE_TOP, CORE_TOP - floor));
      // The duct from the cabinets to the dome, for anyone who climbs up beside it.
      const rise = ARCHIVE_ROOF + DOME_RISE - CORE_TOP;
      b.physics.addStaticTrimesh(new CylinderGeometry(0.36, 0.36, rise, 12).translate(ISLAND_CENTRE[0], CORE_TOP + rise / 2, ISLAND_CENTRE[1]));
    });
    // Quarters of the ring, with the island and the dome apart. The racks and benches cast; the drawers in them needn't.
    const [ix, iz] = ISLAND_CENTRE, part = (x: number, y: number, z: number) => y > floor + 5.4 ? `archive high ${x > ix}` : Math.hypot(x - ix, z - iz) < 4.2 ? 'archive island' : `archive ${x > ix} ${z > iz}`;
    inCells(b, (x, y, z, ice) => ice ? `archive ice ${x > ix}` : part(x, y, z), ['vaultGreen', 'vaultDark', 'aluminiumDark', 'galvDark', 'charcoal', 'black'], () => { buildArchiveRoom(b); buildRacks(b); buildIsland(b); buildNook(b); });

    b.data.pickups.push(
      { kind: 'cells', pos: [50.2, floor + 0.3, -60.6], amount: 25 },
      { kind: 'cells', pos: [37.4, floor + 0.3, -62.2], amount: 25 },
      { kind: 'health', pos: [32.9, floor + 0.3, -62.5], amount: 25 },
      { kind: 'overcharge', pos: NEST_PICKUPS[0], amount: 50 },
    );
    const [x, y, nz] = NEST_PICKUPS[0];
    b.data.triggers.push({ id: ARCHIVE_SECRET, min: [x - 2, y - 0.5, nz - 1.4], max: [x + 2, y + 1.9, nz + 1], once: true });
  });
}
