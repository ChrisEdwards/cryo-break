import type { LevelBuilder } from '../../game/level';
import { blockBox, blockMesh, blockWalls, rectangle, slabGeometry, type Outline } from '../shared/blockout';
import {
  ARCHIVE, ARCHIVE_CHECKPOINT, ARCHIVE_DOOR_ALONG, ARCHIVE_DOOR_EDGE, ARCHIVE_FLOOR, ARCHIVE_PLAN, ARCHIVE_ROOF, ARCHIVE_SECRET,
  BANKS, ISLAND, NEST_END, NEST_FRONT, NEST_PICKUPS, NEST_TOP, OPEN_DRAWERS, TIERS,
} from './archive-layout';
import { ARCHIVE_PORTAL, JACKET_LANE } from './jacket-layout';

const WARM = 0xffe0b0, CLEAR = 0xe9f3ff;

const shrink = (plan: Outline, k: number): Outline => {
  const [cx, cz] = plan.reduce(([x, z], [px, pz]) => [x + px / plan.length, z + pz / plan.length], [0, 0]);
  return plan.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
};

export function buildSeedArchive(b: LevelBuilder) {
  const { z, w, h } = ARCHIVE_PORTAL, floor = ARCHIVE_FLOOR;
  b.data.zones.push({
    id: ARCHIVE, name: 'SEED ARCHIVE', min: [30.6, floor - 0.5, -74.4], max: [55.8, ARCHIVE_ROOF + 0.3, -48.6],
    checkpoint: ARCHIVE_CHECKPOINT, yaw: Math.PI / 2, sees: [JACKET_LANE],
    reverb: 'vault', fog: 0x53635c, fogDensity: 0.016, sky: 0xf1f4ea, ground: 0x7d8a82, amb: 1.02, exposure: 1.1, cold: 0.9,
  });
  b.claim(ARCHIVE, () => {
    blockMesh(b, 'floor', slabGeometry(ARCHIVE_PLAN, floor, 0.35));
    blockMesh(b, 'ceiling', slabGeometry(ARCHIVE_PLAN, ARCHIVE_ROOF + 0.3, 0.3));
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
    blockMesh(b, 'ceiling', slabGeometry([[50.4, -64.4], [53.83, -66.3], [53.83, -56.4], [50.4, -56.4]], ARCHIVE_ROOF + 0.01, 3));

    for (const { plan, top } of BANKS) blockMesh(b, 'cover', slabGeometry(plan, top, top - floor));
    // Open drawers take the stair colour: the one part of the racks that asks to be climbed.
    blockMesh(b, 'stair', slabGeometry(OPEN_DRAWERS, TIERS[0], TIERS[0] - floor));
    for (const wall of [NEST_FRONT, NEST_END]) blockMesh(b, 'cover', slabGeometry(wall, NEST_TOP, NEST_TOP - TIERS[2] + 0.01));
    blockMesh(b, 'cover', slabGeometry(ISLAND, floor + 1.1, 1.1));
    blockMesh(b, 'cover', slabGeometry(shrink(ISLAND, 0.62), floor + 2.9, 2.9));

    b.lamp([51.6, floor + 3.5, -60], WARM, 26, 9);
    b.lamp([43.6, ARCHIVE_ROOF - 0.7, -61], CLEAR, 88, 18);
    b.lamp([37.2, ARCHIVE_ROOF - 0.8, -57], CLEAR, 46, 14);
    // This one stands inside the nook, and spills over its front onto the ceiling.
    b.lamp([42.2, TIERS[2] + 1.7, -72.3], WARM, 46, 11);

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
