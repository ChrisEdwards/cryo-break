// Your street, and home.
import type { V3 } from '../../game/level';
import { arc, door, sector, type Outline } from './polar';
import { arch } from './low-layout';

export const STREET = { r0: 36.5, r1: 41.5, a: 241, b: 332, y: 12, roof: 17 };
export const homeDoor = door(315, 318.5, 12, 2.9);
/** Open homes and a play corner on the way: dead ends you can look into. */
export const ALCOVES = [{ d: door(262, 267, 12, 3), deep: 4.6, name: 'laundry' }, { d: door(283, 289, 12, 3), deep: 4.2, name: 'play' }];
export const street: Outline = [...arc(36.5, 241, 332, [arch.a, arch.b]), ...arc(41.5, 241, 332, [homeDoor.a, homeDoor.b, ...ALCOVES.flatMap(({ d }) => [d.a, d.b])]).reverse()];
export const HOME = { r0: 42.6, r1: 53.5, a: 313.5, b: 320, y: 12, roof: 15.4 };
export const home = sector(HOME.r0, HOME.r1, HOME.a, HOME.b, [homeDoor.a, homeDoor.b]);
