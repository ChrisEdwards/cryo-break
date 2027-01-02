// Who is waiting where, from the cold store to the commons. Robots stand in their rooms from the start, held until their stage is called.
import type { LevelBuilder } from '../../game/level';
import { picker, unit } from './crew-kit';
import { BOWL_RAIL, COLD_RAIL, FAR_RAIL, HALL_RAIL, SPORTS_RAIL, standFloor } from './low-layout';
import { at, hung } from './polar';

export function lowFights(b: LevelBuilder) {
  b.data.waves.push(
    // One new thing first: it crosses a lit floor, alone, and drops.
    { id: 'cold', trigger: 'cold_live', onDone: 'cold_clear', waves: [
      [unit('attendant', hung(COLD_RAIL[4]))],
      [unit('crawler', at(40, 72, -4)), unit('crawler', at(34.5, 71.3, -4))],
    ] },
    { id: 'galley', trigger: 'galley_live', onDone: 'galley_clear', waves: [
      [unit('bulwark', at(41, 92, -4)), unit('crawler', at(28, 91, -4)), unit('strider', at(34.5, 99, -4)), unit('wasp', at(37.5, 102, 1))],
      // Where the door can't see: one holds the far corner, one comes round under the commons.
      [unit('bulwark', at(19, 106, -4)), unit('strider', at(46, 100, -4)), unit('crawler', at(25, 107, -4)), unit('crawler', at(38, 109, -4))],
    ] },
    { id: 'near', trigger: 'dining_live', onDone: 'near_clear', waves: [
      [unit('crawler', at(38.1, 132, -4)), unit('crawler', at(19.7, 145, -4)), unit('attendant', hung(HALL_RAIL[3]))],
      [unit('strider', at(38.1, 167, -4)), unit('crawler', at(30.9, 160, -4)), unit('crawler', at(45.9, 160, -4)), unit('wasp', at(40, 150, 5))],
      [unit('bulwark', at(19.7, 161, -4)), unit('crawler', at(27.3, 166, -4)), unit('wasp', at(36, 160, 5))],
    ] },
    { id: 'far', trigger: 'divider_up', onDone: 'dining_clear', waves: [
      [unit('bulwark', at(38.1, 187, -4)), unit('crawler', at(31, 187, -4)), unit('crawler', at(45.9, 190, -4)), unit('wasp', at(40, 205, 4))],
      [unit('attendant', hung(FAR_RAIL[6])), unit('crawler', at(19.7, 193.3, -4)), unit('crawler', at(19.7, 226, -4)), unit('strider', at(46, 222, -4)), unit('wasp', at(34, 222, 5))],
      [unit('attendant', hung(FAR_RAIL[9])), unit('crawler', at(45.9, 232, -4)), unit('crawler', at(30.9, 231, -4)), unit('bulwark', at(40.3, 229, -4))],
    ] },
    { id: 'sports', trigger: 'sports_live', onDone: 'sports_clear', waves: [
      [unit('crawler', at(38, 274, -4)), unit('crawler', at(42, 275, -4)), unit('strider', at(37, 318, 4))],
      [unit('bulwark', at(39, 299, standFloor(299))), unit('attendant', hung(SPORTS_RAIL[5])), unit('crawler', at(42, 313, standFloor(313))), unit('wasp', at(39, 300, 7))],
      [unit('bulwark', at(36, 319, 4)), unit('crawler', at(42, 320, 4)), unit('crawler', at(35, 325, 4))],
    ] },
    { id: 'commons', trigger: 'commons_live', onDone: 'commons_clear', waves: [
      [unit('bulwark', at(15.6, 250, 4)), unit('crawler', at(8.5, 60, 2.8)), unit('crawler', at(15.6, 20, 4)), unit('wasp', at(11, 200, 10))],
      [unit('porter', at(24, 100, 4)), unit('crawler', at(24, 65, 4)), unit('wasp', at(13, 20, 11))],
      [unit('strider', at(25.3, 352, 20)), unit('attendant', hung(BOWL_RAIL[20])), unit('crawler', at(24.5, 232, 12)), unit('crawler', at(24.5, 256, 12))],
      [unit('porter', at(24.5, 246, 12)), unit('attendant', hung(BOWL_RAIL[6])), unit('crawler', at(25.5, 376, 20)), unit('crawler', at(25.5, 398, 20)), unit('wasp', at(13, 120, 16))],
    ] },
  );
  const pick = picker(b);
  pick('health', 25, at(48.8, 40, 1.2)); pick('cells', 60, at(48.8, 30, 1.2));
  pick('coolant', 4, at(33, 74.5, -4)); pick('cells', 45, at(45, 75, -4));
  pick('health', 30, at(13, 90, -4)); pick('cells', 60, at(46, 110, -4)); pick('coolant', 3, at(13, 109, -4));
  pick('health', 30, at(13, 130, -4)); pick('cells', 60, at(46, 165, -4)); pick('health', 30, at(13, 168, -4)); pick('lance', 0, at(37.5, 197, -2.5)); pick('coolant', 4, at(13, 190, -4)); pick('health', 30, at(13, 218, -4)); pick('cells', 60, at(46, 232, -4));
  pick('health', 30, at(46, 241, -4)); pick('cells', 60, at(32, 283, -4)); pick('health', 30, at(46, 328, 4)); pick('coolant', 5, at(43, 328, 4)); pick('cells', 60, at(40, 328, 4));
  pick('health', 30, at(23.5, 40, 4)); pick('health', 30, at(26.5, 227, 12)); pick('cells', 45, at(23.5, 262, 4)); pick('cells', 45, at(26.5, 260, 12)); pick('health', 30, at(25.5, 130, 4)); pick('lance', 0, at(26.5, 414, 20)); pick('coolant', 3, at(25.5, 90, 4));
  // Cold to fight with: the stores, the kitchen, and bottles for fires wherever people worked.
  b.data.canisters.push(at(38.5, 64, -3.1), at(44, 73.5, -4), at(44.5, 88, -4), at(24.8, 88.5, -4), at(36.4, 106.5, -4), at(30.6, 122.5, -4), at(38.2, 144, -4), at(21, 130.5, -4), at(30.6, 183, -4), at(33, 211.5, -4), at(44, 207, -4), at(21.8, 206, -4), at(43, 276.5, -4), at(41.5, 257, -4), at(36, 302, standFloor(302)), at(20.2, 77, 4), at(20.2, 257, 4), at(27.4, 229, 12), at(27.6, 352, 20));
}
