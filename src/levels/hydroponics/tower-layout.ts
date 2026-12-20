import { LOBBY_FLOOR } from './layout';
import type { Card, V3 } from '../../game/level';

export const TOWER_TRANSFER = 'tower-transfer';
export const TOWER_HALL = 'tower-hall';
export const TOWER_SHUTTER = 'tower-hall-shutter';
export const HALL_FLOOR = LOBBY_FLOOR;
export const BASIN_FLOOR = HALL_FLOOR - 8;
export const CHANNEL_FLOOR = HALL_FLOOR - 3;
export const BASIN_ICE = HALL_FLOOR - 5;
export const TENDING_DECK = HALL_FLOOR + 5;
export const GARDEN_Z = -83;
export const CHANNEL_Z = -121;
export type Plan = [number, number][];

const drum: Plan = Array.from({ length: 22 }, (_, i) => {
  const a = (312 - i * 4) * Math.PI / 180;
  return [100 + 36 * Math.cos(a), -56 + 27 * Math.sin(a)];
});
export const HALL: Plan = [
  [60, -95], [60, -124], [69, -134], [76, -139], [122, -139], [138, -131],
  [144, -118], [144, -98], [132, -87], ...drum, [68, -84],
];
export const DRUM = drum;
export const BASIN: Plan = [[89.5, -119], [110.5, -119], [113, -117], [113, -97], [109.5, -94.5], [90.5, -94.5], [87, -97], [87, -117]];
export const CHANNEL_X = [67, 75, 132, 140];
export const GRATES = [[87, 94], [96.7, 103.3], [106, 113], [117, 123]];
export const SECRET: V3 = [129, CHANNEL_FLOOR, -126.5];

export const TOWERS = [
  [76, -125.5, 14], [85, -125.5, 20], [94, -125.5, 24], [106, -125.5, 22],
  [117, -125.5, 26], [127.5, -124.5, 16], [83, -111, 18], [94, -111, 26],
  [106, -111, 24], [117, -111, 20], [94, -101, 22], [106, -101, 18],
] as const;
export const towerFoot = (i: number) => [7, 8, 10, 11].includes(i) ? BASIN_FLOOR : HALL_FLOOR;

export const WEST_RAMP: [V3, V3] = [[88.75, BASIN_FLOOR, -97], [88.75, HALL_FLOOR, -117]];
export const EAST_RAMP: [V3, V3] = [[111.25, BASIN_FLOOR, -117], [111.25, HALL_FLOOR, -97]];
export const CHANNEL_RAMP: [V3, V3] = [[100, BASIN_FLOOR, -107], [100, CHANNEL_FLOOR, -119]];
export const WEST_STAIR: [V3, V3] = [[76, HALL_FLOOR, -113.5], [66, TENDING_DECK, -106]];
export const EAST_STAIR: [V3, V3] = [[131, HALL_FLOOR, -113.5], [138, TENDING_DECK, -106]];
export const DECK: Plan = [[67, -92], [64, -98], [64, -121], [72.5, -129], [94, -135], [121, -135], [134, -126], [140, -114], [139, -103]];
/** Lights hung under the deck and bridge: x, z, the underside they hang from (below the deck's walking surface)
 * and the way they run. The east one hangs from the plated landing beside the stair's top, clear of the flight. */
export const DECK_LIGHTS: [x: number, z: number, mount: number, along: 'x' | 'z'][] = [
  [98.2, -126, 0.18, 'z'], [101.8, -126, 0.18, 'z'], [64, -101.5, 0.18, 'x'], [140.3, -104.5, 0.24, 'x'],
  [73, -128.5, 0.18, 'x'], [125, -132, 0.18, 'x'],
];
/** The west stair arrives through a plated landing between these z on the west deck. */
export const WEST_LANDING: [number, number] = [-101.6, -111.4];
export const BRIDGE_X = 100;
export const BRIDGE_WIDTH = 4.4;
/** Hull ribs across the vault, by x. */
export const RIBS = [65, 74, 84, 95, 106, 117, 128, 138] as const;
export const VAULT_PANELS = [[78, -127], [93, -119.8], [105, -101.8], [122, -107], [130, -125.8]] as const;
export const BRIDGE_MARKERS = [-127.5, -116.6, -104.4, -92.25] as const;
export const HALL_ENTRY: V3 = [73, HALL_FLOOR, -99.4];
export const RETURN_CHECKPOINT: V3 = [105, TENDING_DECK, -135];

/** The garden hatch. Its coaming stands proud of the deck, with a short ramp up to it on both sides. */
export const GARDEN_DOOR = 'tower-garden-door';
export const GARDEN_OPEN = 'hydroponics:garden-open';
export const GARDEN_PORTAL = { x: 100, w: 4.36, sill: TENDING_DECK + 0.31, top: TENDING_DECK + 3.96 };
/** Behind the hatch: the airlock it opens into, from the drum wall's inner face. */
export const GARDEN_AIRLOCK = { zone: 'garden-airlock', inner: -82.42 };
export const GARDEN_STEP: V3 = [GARDEN_PORTAL.x, TENDING_DECK, -87];

/** The first visit's keycard, under the high side of the pit's west ramp. It opens both deck doors. */
export const HALL_CARD: Card = 'cyan';
export const HALL_CARD_POS: V3 = [89, BASIN_FLOOR + 1.1, -109.4];
/** Where its ambush comes from: round the head of every ramp, out of sight from the card. */
export const AMBUSH_POSTS: V3[] = [
  [88.75, HALL_FLOOR, -119.5], [111.3, HALL_FLOOR, -92], [107, CHANNEL_FLOOR, -121], [84, HALL_FLOOR, -104], [93, CHANNEL_FLOOR, -121], [100, HALL_FLOOR, -91.6],
];
export const PIPE_BRIEFED = 'hydroponics:pipe-briefed';
/** The hall and the ambush are both clear. With the card, the deck doors open. */
export const TOWER_EXITS_OPEN = 'hydroponics:tower-exits-open';

/** The last robot of the return fight is down: the main is empty and the hall is open again. */
export const TOWER_RETURN_CLEAR = 'hydroponics:tower-return-clear';
/** Where the return's robots wait, in the order they join. Nobody outside either deck door has a line to any of them.
 *  The last four lie up in the alcove off the channel, out of sight from everywhere else. */
export const RETURN_POSTS: { wasps: V3[]; crawlers: V3[]; out?: V3[][] }[] = [
  { wasps: [[98, HALL_FLOOR + 8.8, -130.4], [110, HALL_FLOOR + 9.2, -130.4], [102, HALL_FLOOR + 12.2, -133.6]], crawlers: [[107, CHANNEL_FLOOR, -121]] },
  // Under the north deck. Each flies out past its edge and up between two towers.
  { wasps: [[79, HALL_FLOOR + 2.4, -131], [90, HALL_FLOOR + 2.4, -133.9], [102, HALL_FLOOR + 2.4, -135]], crawlers: [[118, CHANNEL_FLOOR, -120.4]],
    out: [[80.4, -127], [89.5, -129.4], [103.8, -130.8]].map(([x, z]) => [[x, HALL_FLOOR + 2.6, z], [x, HALL_FLOOR + 8, z + 0.6]]) },
  { wasps: [], crawlers: [[128.3, CHANNEL_FLOOR, -125.1], [129.7, CHANNEL_FLOOR, -125.1], [128.3, CHANNEL_FLOOR, -127], [129.7, CHANNEL_FLOOR, -127]] },
];
