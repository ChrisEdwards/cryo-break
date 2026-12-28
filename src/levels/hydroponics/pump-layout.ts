import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { CHANNEL_FLOOR, HALL_FLOOR, TENDING_DECK } from './tower-layout';

export const HEADER = 'header-stair';
export const HEADER_DOOR = 'tower-header-door';
export const TOWER_FIRST_CLEAR = 'hydroponics:tower-first-clear';
export const PUMP_HALL = 'pump-hall';
export const GALLERY_DOOR = 'pump-gallery-door';
export const GALLERY_OPEN = 'hydroponics:gallery-open';
export const PUMP_ICE = 'pump-hall-ice-panel';

export const PUMP_FLOOR = HALL_FLOOR;
export const SHELF_FLOOR = CHANNEL_FLOOR;
export const HEADER_Z = -110;
export const HEADER_WIDTH = 5;
export const HEADER_PORTAL = { at: [144, HEADER_Z] as [number, number], w: 3.5, h: 3.05, y0: TENDING_DECK - HALL_FLOOR };
export const PUMP_ENTRY: V3 = [170, TENDING_DECK, -100];
export const GALLERY_ENTRY: V3 = [146, SHELF_FLOOR, -46];
export const UPPER_CHECKPOINT: V3 = [170, TENDING_DECK, -96.8];
export const LOWER_CHECKPOINT: V3 = [149, SHELF_FLOOR, -46];
/** The supply wheel faces north: working it, you look south, with the ice that breaks just to its right. */
export const VALVE: V3 = [173.1, PUMP_FLOOR + 1.35, -67.4];
/** Where you stand to turn it. */
export const SUPPLY_APPROACH: V3 = [173.1, PUMP_FLOOR, -68.6];

export const PUMP_PLAN: Outline = [
  [146, -49], [151, -62], [152, -78], [150, -92], [162, -100], [181, -100],
  [193, -86], [196, -62], [188, -44], [172, -35], [153, -36], [146, -43],
];
export const SHELF: Outline = [
  [146, -48.65], [151.8, -48.65], [153, -61.2], [173, -61.2], [178.2, -52], [178.2, -42],
  [154, -42], [151.8, -43.35], [146, -43.35],
];
export const PUMP_ISLAND: Outline = [
  [168, -70], [171, -72], [174.5, -71.5], [176, -69], [175, -65.5], [171, -64], [168, -66],
];
/** The one section of the lake that gives way, over the shelf. */
export const ICE_BOUNDS = { x0: 162, x1: 171, z0: -60.4, z1: -51.8 };
export const ICE_MIDDLE: [number, number] = [(ICE_BOUNDS.x0 + ICE_BOUNDS.x1) / 2, (ICE_BOUNDS.z0 + ICE_BOUNDS.z1) / 2];
export const WEST_SHELF_RAMP: [V3, V3] = [[156, SHELF_FLOOR, -52], [156, PUMP_FLOOR, -61]];
export const EAST_SHELF_RAMP: [V3, V3] = [[168, SHELF_FLOOR, -45.5], [178, PUMP_FLOOR, -45.5]];
export const NORTH_STAIR: [V3, V3] = [[169.5, PUMP_FLOOR, -80], [169.5, TENDING_DECK, -93.5]];
// Aim the ramp at the straight deck edge, then pull its head back along that
// line until the whole width clears the deck. The landing fills the wedge.
export const RAMP_WIDTH = 4.5;
const foot: V3 = [185.7, PUMP_FLOOR, -81.5];
const lipZ = NORTH_STAIR[1][2], aimX = 180.2;
const dx = foot[0] - aimX, dz = foot[2] - lipZ, run = Math.hypot(dx, dz);
export const RAMP_SIDE: [number, number] = [dz / run, -dx / run];
const inset = -RAMP_SIDE[1] * RAMP_WIDTH / 2;
export const EAST_PUMP_RAMP: [V3, V3] = [
  foot, [aimX + inset * dx / dz, TENDING_DECK, lipZ + inset],
];

// The Eels' ways in, in the order they burst. Points face into the arena. The first looks across the ice at the wheel.
export const PIPE_MOUTHS: { tail: V3; lip: V3 }[] = [
  { tail: [158.4, PUMP_FLOOR, -40.4], lip: [160.9, PUMP_FLOOR, -46] },
  { tail: [192.5, PUMP_FLOOR, -70], lip: [187.7, PUMP_FLOOR, -70] },
  { tail: [153.15, PUMP_FLOOR, -88.4], lip: [158, PUMP_FLOOR, -88.4] },
];

export const RIM_CRAWLERS: V3[] = [
  [165.5, PUMP_FLOOR, -82.6], [181.1, PUMP_FLOOR, -60.8], [164.8, PUMP_FLOOR, -55.5],
];
