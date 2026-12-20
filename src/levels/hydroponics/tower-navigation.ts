import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import { groundNavigation } from './ground-navigation';
import {
  BASIN_FLOOR, BASIN_ICE, CHANNEL_FLOOR, CHANNEL_RAMP, DECK, EAST_RAMP, EAST_STAIR,
  HALL_FLOOR, SECRET, TENDING_DECK, WEST_RAMP, WEST_STAIR,
} from './tower-layout';

const v = (x: number, z: number, y = HALL_FLOOR): V3 => [x, y, z];
const deck = DECK.map(([x, z]) => v(x, z, TENDING_DECK));
const bridge: V3 = v(100, -135, TENDING_DECK);
const westGrate = v(88.75, -118.15), eastGrate = v(119, -122.4);
const south = v(105, -92), north = v(99, -126.1), west = v(82, -116.2), east = v(120, -116.1);
const channel = (x: number): V3 => v(x, -121, CHANNEL_FLOOR);
const f1 = v(65.5, -121), f2 = v(141.1, -121);

export function towerPaths(iced: boolean): V3[][] {
  const pitY = iced ? BASIN_ICE : BASIN_FLOOR;
  const foot = ([a, b]: [V3, V3]): V3 => {
    const t = (pitY - a[1]) / (b[1] - a[1]);
    return [a[0] + (b[0] - a[0]) * t, pitY, a[2] + (b[2] - a[2]) * t];
  };
  const pitWest = v(91.5, -105, pitY), pitEast = v(108.5, -106, pitY);
  const westToe = iced ? [v(91.6, -104.1, pitY)] : [v(88.75, -96.65, pitY), v(91.65, -96.9, pitY)];
  const eastToe = iced ? [v(108.8, -110.05, pitY)] : [v(111.25, -117.5, pitY), v(108.8, -116.6, pitY)];
  const pitNorth = v(100, iced ? -113.2 : -114.5, pitY), pitSouth = v(100, -98, pitY);
  const topWest = WEST_STAIR[1], topEast = EAST_STAIR[1];
  return [
    // The passage from the nursery. On the return it is part of the locked hall, so robots can follow the player in.
    [v(68.2, -99.4), v(57.45, -99.4), v(57.45, -88)],
    [v(68.2, -99.4), v(81, -104), v(79.4, -111), west, westGrate, v(88.75, -124.6), v(90.6, -130.9), v(119.9, -131.1), eastGrate, east],
    [west, v(79.4, -111), v(81, -104), v(83, -94), south, v(116, -92), v(119, -103.5), east],
    [v(90.6, -130.9), north],
    [west, WEST_STAIR[0], topWest, v(64, -107, TENDING_DECK), deck[2]],
    [east, EAST_STAIR[0], v(134.5, -109.75, HALL_FLOOR + 2.5), topEast, v(140.4, -106.6, TENDING_DECK), deck[7]],
    [deck[0], deck[1], deck[2], deck[3], deck[4], bridge, deck[5], deck[6], deck[7], v(140.4, -106.6, TENDING_DECK)],
    [bridge, v(100, -118, TENDING_DECK), v(100, -106, TENDING_DECK), v(100, -86, TENDING_DECK)],
    [west, v(64, -115), f1, v(67, -121), channel(75), channel(85), channel(100), channel(116), channel(129), channel(132),
      v(140, -121), f2, v(140, -114), v(133, -108), east],
    [channel(129), SECRET],
    // Behind the grow towers, north of the channel.
    [f1, v(66.5, -125.2), v(72.9, -129.3), v(80.4, -129.5), v(90.6, -130.9)],
    [v(72.9, -129.3), v(72.3, -124.6)],
    [v(80.4, -129.5), v(80.4, -124.4)],
    [v(119.9, -131.1), v(131.5, -129.3), v(137.6, -126.2), f2],
    [v(131.5, -129.3), v(132.2, -124.3)],
    [westGrate, WEST_RAMP[1], foot(WEST_RAMP), ...westToe, pitWest],
    [south, v(111.25, -92), EAST_RAMP[1], foot(EAST_RAMP), ...eastToe, pitEast],
    // In under the west ramp, where the keycard is. The ice covers it.
    ...(iced ? [] : [[pitWest, v(91.2, -108.2, pitY), v(89.2, -109.2, pitY)]]),
    [pitWest, v(99, -104.5, pitY), pitEast],
    [pitWest, v(97, -106, pitY), v(97, -115, pitY), pitNorth, v(103, -115, pitY), v(103, -106, pitY), pitEast],
    [pitWest, v(91, -97.5, pitY), pitSouth, v(109, -98, pitY), pitEast],
    [v(99, -104.5, pitY), foot(CHANNEL_RAMP), CHANNEL_RAMP[1], channel(100)],
  ];
}

export const towerNavigation = (g: Game, iced: boolean) => groundNavigation(g.physics, towerPaths(iced));
