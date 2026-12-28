// The Pump Hall's frozen basin: bottle-green ice with crop rafts locked in it, and the one section that gives way.
// The blockout's colliders are all here unchanged: the sheet, the island and the panel's box.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { IceBreak } from '../../render/ice-break';
import { CrackWeb } from '../../render/ice-cracks';
import { crackBox, iceSheet, lineDistance, roundLoop, wobble, type FrostEdge, type Loop } from '../../render/ice-sheet';
import { lakeIce } from '../../render/materials/lake-ice';
import { smooth } from '../../render/materials/noise';
import { refracts } from '../../render/scene-snapshot';
import { rectangle, slabGeometry } from '../shared/blockout';
import { cropRafts, raftMaterials, raftOutline, raftSize, type CropRaft } from './crop-raft';
import { T } from '../../tuning';
import { ICE_BOUNDS, ICE_MIDDLE, PUMP_FLOOR, PUMP_ICE, PUMP_ISLAND, SHELF, SHELF_FLOOR } from './pump-layout';

/** The basin's edge. Its long north end is bevelled to frame the island from the header. */
export const LAKE: Loop = roundLoop([
  [160, -58], [159, -75], [163, -85], [174, -88], [182, -84], [187, -74],
  [185, -63], [178, -53], [171, -50], [162, -50],
], 5);
/** What carries the player, and how thick the ice looks where you can see its edge. */
const THICK = 0.2, LOOKS = 0.32;
/** The basin's own floor, north of the maintenance shelf. */
export const BASIN_BED = PUMP_FLOOR - 1.55;

export const RAFTS: CropRaft[] = [
  // Seen from the header, either side of the way in.
  { x: 176.9, z: -78.6, yaw: 0.35, roll: 0.02, rows: [7, 4], seed: 11 }, { x: 164.4, z: -76.4, yaw: -0.42, pitch: 0.02, rows: [8, 4], seed: 12 },
  { x: 183.2, z: -72.6, yaw: 1.35, rows: [6, 3], seed: 13, crop: 'romaine' }, { x: 162.1, z: -69.2, yaw: 1.62, pitch: -0.02, rows: [6, 3], seed: 14 },
  { x: 181.4, z: -66.3, yaw: 0.22, rows: [5, 3], seed: 15 }, { x: 165.6, z: -83.6, yaw: 0.62, rows: [5, 3], seed: 16, crop: 'romaine' },
  { x: 178.9, z: -84.3, yaw: -0.32, roll: -0.02, rows: [5, 3], seed: 17 },
  // Over the shelf, where they show as dark shapes from below.
  { x: 174.6, z: -58.9, yaw: 0.5, pitch: 0.015, rows: [7, 4], seed: 18 }, { x: 173.4, z: -53.4, yaw: -0.18, rows: [6, 3], seed: 19 },
  { x: 178.9, z: -59.0, yaw: 1.15, rows: [5, 3], seed: 20, crop: 'romaine' }, { x: 181.6, z: -56.6, yaw: -0.3, rows: [4, 3], seed: 21 },
];

/** More of the crop, frozen in under the pump floor round the pool, so the ceiling over the shelf is one sheet. */
const SUNK: CropRaft[] = [
  { x: 150.0, z: -46.2, yaw: 0.16, rows: [6, 4], seed: 31, sunk: true }, { x: 160.9, z: -45.3, yaw: -0.22, rows: [8, 5], seed: 32, sunk: true },
  { x: 159.6, z: -48.9, yaw: 0.34, rows: [5, 4], seed: 33, sunk: true }, { x: 165.9, z: -47.6, yaw: 0.1, rows: [6, 4], seed: 34, sunk: true },
  { x: 174.8, z: -49.5, yaw: -0.3, rows: [6, 4], seed: 35, sunk: true },
];
/** Everything that blocks the light from above, a little larger than it is: roots spread past the deck. */
const shades = [...RAFTS, ...SUNK].filter(({ z }) => z > -64).map((raft) => { const [w, d] = raftSize(raft); return { x: raft.x, z: raft.z, w: w / 2 + 0.12, d: d / 2 + 0.12, yaw: raft.yaw }; });

const inside = (loop: Loop, x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [xi, zi] = loop[i], [xj, zj] = loop[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};

/** The part of an outline where `keep` is positive. */
function clip(loop: Loop, keep: (x: number, z: number) => number): Loop {
  return loop.flatMap((a, i) => {
    const b = loop[(i + 1) % loop.length], ka = keep(...a), kb = keep(...b), out: Loop = ka >= 0 ? [a] : [];
    if (ka * kb < 0) { const t = ka / (ka - kb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    return out;
  });
}

/** What the section's mesh carries for the script that breaks it. */
export interface BreakingIce { panel: IceBreak; cracks: CrackWeb }

export function buildPumpIce(b: LevelBuilder) {
  const { x0, x1, z0, z1 } = ICE_BOUNDS, y = PUMP_FLOOR;
  b.physics.addStaticTrimesh(slabGeometry(LAKE, y, THICK, [rectangle(x0, z0, x1, z1), PUMP_ISLAND]));

  const material = lakeIce({ glow: 1.2, below: 0x188a50, shadows: shades });
  const { slabs, rim } = crackBox(x0, z0, x1, z1, [6, 5], 7302);
  const frost: FrostEdge[] = [
    { line: LAKE, reach: 0.62, amount: 0.95 }, { line: PUMP_ISLAND, reach: 0.55, amount: 0.85 }, { line: rim, reach: 0.4, amount: 0.7 },
    ...RAFTS.map((raft) => ({ line: raftOutline(raft), reach: 0.24, amount: 0.85 })),
  ];
  const middle = ICE_MIDDLE;
  const stress = (x: number, z: number) => {
    const out = Math.max(Math.abs(x - middle[0]) - (x1 - x0) / 2, Math.abs(z - middle[1]) - (z1 - z0) / 2);
    return Math.max(0, 0.75 * (1 - (out + wobble(x, z, 4) * 0.7) / 2.1));
  };
  const depth = (x: number, z: number) => inside(SHELF, x, z) ? 0.62 : 1.3;
  const sheet = iceSheet({ outline: LAKE, holes: [rim, PUMP_ISLAND], y, thickness: LOOKS, depthAt: depth, frost, stressAt: stress, detail: 0.62 });
  // From the shelf the whole ceiling is ice: the pool's underside, and the same water frozen under the floor round it. It
  // hangs just clear of that floor's slab and rises under the pool, where a jump brings your eyes up to it.
  const over = (x: number, z: number) => inside(LAKE, x, z) ? smooth(0, 1.3, lineDistance(LAKE, x, z)) : 0;
  const ceiling = iceSheet({
    outline: SHELF, holes: [rim, rectangle(153.9, -61, 158.1, -52), rectangle(168, -47.6, 178, -43.4)], y, thickness: LOOKS, detail: 0.62,
    underAt: (x, z) => y - 0.405 + (0.405 - LOOKS) * over(x, z), depthAt: () => 0.62, stressAt: stress,
    frost: [{ line: SHELF, reach: 0.6, amount: 0.9 }, { line: rim, reach: 0.4, amount: 0.7 }],
  });
  const at: V3 = [172, y + 1, -70];
  for (const [name, geometry] of [['top', sheet.top], ['ceiling', ceiling.under]] as const) {
    const mesh = refracts(new THREE.Mesh(geometry, material));
    mesh.name = `Lake ice, ${name}`;
    b.live(mesh, at);
  }

  // What gives way. The slabs come to rest against the two sides, clear of the lane that crosses under the hole.
  const lane = (x: number, z: number) => Math.abs(z + 54.9 - (x - 162) * 0.2) < 1.15;
  const panel = new IceBreak({
    slabs, rim, y, thickness: LOOKS, depth: 0.5, floor: SHELF_FLOOR, material, seed: 7311, rubble: 380,
    settle: (slab, random) => {
      if (slab.area < 1.7) return null;
      const north = slab.centre[1] < middle[1] - 0.4, spread = random();
      return { x: slab.centre[0] + (random() - 0.5) * 1.2, z: north ? -59.6 + spread * 1.5 : -52.6 + spread * 1.3, tilt: 0.04 + 0.2 * random() ** 1.6, lift: random() * 0.13 };
    },
    clear: lane,
  });
  const cracks = new CrackWeb({
    y, under: LOOKS + 0.02, speed: T.iceFall.crackSpeed,
    ice: (x, z) => inside(LAKE, x, z) && !inside(PUMP_ISLAND, x, z), panel: (x, z) => x > x0 && x < x1 && z > z0 && z < z1,
  });
  // The hall's script moves these (`IceFall`): the ice goes on falling when you have run out of its sight.
  panel.mesh.userData.ice = { panel, cracks } satisfies BreakingIce;
  b.live(panel.mesh, at);
  b.live(panel.debris, at);
  b.live(cracks.object, at);
  b.data.fracts.push({
    id: PUMP_ICE, kind: 'ice', hp: 1, min: [x0, y - THICK, z0], max: [x1, y, z1], own: { object: panel.mesh, shatter: () => panel.shatter() },
  });

  raftMaterials(b);
  const plantings = cropRafts(b, [...RAFTS, ...SUNK], y, 'pump rafts');
  b.foliage({ pos: [172, y + 0.1, -70], plantings, frozen: true, hero: true, compact: true });

  // The basin's floor, north of the shelf: dark, and only ever seen through the ice.
  b.derive('basin-bed', 'steel', () => new THREE.MeshStandardMaterial({ color: 0x1b2f29, roughness: 0.9 }));
  // It stops at the shelf's own walls, which stand under the ice.
  const north = clip(LAKE, (_, z) => -61.3 - z), east = clip(clip(LAKE, (_, z) => z + 61.3), (x, z) => (x - 173.2) - (z + 61.2) * 0.565);
  for (const part of [north, east]) b.geo('basin-bed', slabGeometry(part, BASIN_BED, 0.1), { castShadow: false });
}
