import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { GALLERY_ENTRY } from './pump-layout';

export const GALLERY = 'brine-gallery';
export const COIL_SILL = 'gallery-coil-sill';
export const COIL_OPEN = 'hydroponics:coil-vault-open';
export const BRINE_JOINT = 'gallery-brine-joint';
export const GALLERY_FIGHT_CLEAR = 'hydroponics:gallery-fight-clear';
export const GALLERY_COUNT_SEEN = 'hydroponics:gallery-count-seen';

export const GALLERY_FLOOR = GALLERY_ENTRY[1];
export const GALLERY_ROOF = GALLERY_FLOOR + 4;
export const galleryFeet = (x: number, z: number): V3 => [x, GALLERY_FLOOR, z];

export const DRUM_WALL: Outline = [
  [142.5, -48.4], [138, -48.4], [133, -45], [130, -36], [125, -32],
  [117, -28], [109, -27], [100, -26], [93, -25], [87, -23], [82, -20],
];
export const OUTBOARD_WALL: Outline = [
  [142.5, -43.6], [140, -43.6], [137.9, -41.3], [137, -35], [132, -28],
  [124, -21], [119, -13.4], [113, -9.4], [104, -8.8], [98, -10],
  [91, -15.5], [86.5, -16.3], [82, -14],
];
export const GALLERY_PLAN: Outline = [...DRUM_WALL, ...OUTBOARD_WALL.slice().reverse()];
export const COIL_ENTRY = galleryFeet(82, -17);
export const PUMP_GALLERY_CHECKPOINT = galleryFeet(140, -45.7);
export const COIL_GALLERY_CHECKPOINT = galleryFeet(84.1, -17.8);

function screenAt(edge: number) {
  const [x, z] = DRUM_WALL[edge], [nextX, nextZ] = DRUM_WALL[edge + 1];
  const length = Math.hypot(nextX - x, nextZ - z);
  const tx = (nextX - x) / length, tz = (nextZ - z) / length;
  const nx = tz, nz = -tx;
  const centerX = (x + nextX) / 2, centerZ = (z + nextZ) / 2;
  const pos: V3 = [centerX + nx * 0.232, GALLERY_FLOOR + 1.69, centerZ + nz * 0.232];
  return {
    pos, yaw: Math.atan2(nx, nz),
    spark: [pos[0] + nx * 0.95 + tx * 0.93, pos[1] + 0.22, pos[2] + nz * 0.95 + tz * 0.93] as V3,
    inPassage(player: { x: number; z: number }) {
      const dx = player.x - centerX, dz = player.z - centerZ;
      const across = dx * nx + dz * nz;
      return Math.abs(dx * tx + dz * tz) < 2.3 && across > 0.38 && across < 9;
    },
  };
}

export const GALLERY_SCREENS = [screenAt(2), screenAt(8)];

export const TRENCH = { x0: 99, westToe: 103, eastToe: 113, x1: 117, z0: -18.9, z1: -13.4 };
/** The block of dosing equipment that splits the bay, and the bank of tanks along the sump's outer side. */
export const COVER: Outline = [[102.8, -19.7], [104.2, -21.55], [110.4, -21.8], [113.1, -20.6], [112.1, -19.35], [104.1, -19.3]], COVER_HEIGHT = 1.23;
export const BANK: Outline = [[98.4, -12.8], [101.2, -13.36], [114.9, -13.36], [118.6, -13.45], [113, -9.3], [104, -8.7], [98, -9.9]], BANK_HEIGHT = 2.45;
export const TRENCH_FLOOR = GALLERY_FLOOR - 0.65;
export const TRENCH_CENTER = (TRENCH.z0 + TRENCH.z1) / 2;
export const JOINT: V3 = [108, GALLERY_ROOF - 0.91, TRENCH_CENTER];
export const BAY_CRAWLERS: V3[] = [[111, TRENCH_FLOOR, -15.3], [105.2, TRENCH_FLOOR, -16.9]];

const eastMouth = galleryFeet(120.8, -21.6), westMouth = galleryFeet(96, -19.9);
export const BAY_MOUTHS = [eastMouth, westMouth];
export const GALLERY_ROUTES: V3[][] = [
  [eastMouth, galleryFeet(115, -23), galleryFeet(108, -24), galleryFeet(101, -23), westMouth],
  [eastMouth, galleryFeet(118.2, TRENCH_CENTER), galleryFeet(TRENCH.x1, TRENCH_CENTER),
    [TRENCH.eastToe, TRENCH_FLOOR, TRENCH_CENTER], [TRENCH.westToe, TRENCH_FLOOR, TRENCH_CENTER],
    galleryFeet(TRENCH.x0, TRENCH_CENTER), galleryFeet(97.5, TRENCH_CENTER), westMouth],
];
