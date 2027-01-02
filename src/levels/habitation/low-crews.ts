// Who is waiting where, from the dining hall to the commons. Robots stand in their rooms from the start, held until their stage is called.
import type { LevelBuilder } from '../../game/level';
import { picker, unit } from './crew-kit';
import { at, hung } from './polar';

export function lowFights(b: LevelBuilder) {
  b.data.waves.push(
    { id: 'dining', trigger: 'dining_live', onDone: 'dining_clear', waves: [
      // One new thing first: it drops over the tables by the door.
      [unit('attendant', hung(at(43, 63, 7.9)))],
      [unit('crawler', at(36.3, 70, 0)), unit('crawler', at(35.8, 88, 0)), unit('wasp', at(44, 84, 5)), unit('bulwark', at(42.9, 93, 1))],
      [unit('attendant', hung(at(43, 99, 7.9))), unit('crawler', at(50.3, 102, 4.5)), unit('crawler', at(50.3, 96, 4.5)), unit('wasp', at(46, 104, 7))],
    ] },
    { id: 'commons', trigger: 'commons_live', onDone: 'commons_clear', waves: [
      [unit('bulwark', at(15.6, 20, 4)), unit('crawler', at(8.5, 300, 2.8)), unit('crawler', at(15.6, 340, 4)), unit('wasp', at(11, 200, 10))],
      [unit('porter', at(23.5, 290, 4)), unit('crawler', at(23.5, 320, 4)), unit('wasp', at(13, 20, 11))],
      [unit('strider', at(25, 190, 20)), unit('attendant', hung(at(24.8, 285, 18.8))), unit('crawler', at(23, 210, 12)), unit('crawler', at(23, 280, 12))],
      [unit('porter', at(23, 100, 12)), unit('attendant', hung(at(24.8, 399, 18.8))), unit('crawler', at(24.6, 290, 20)), unit('crawler', at(24.6, 310, 20)), unit('wasp', at(13, 120, 16))],
    ] },
  );
  const pick = picker(b);
  pick('health', 25, at(48.8, 40, 1.2)); pick('cells', 60, at(48.8, 30, 1.2));
  pick('health', 30, at(31.6, 82, 0)); pick('cells', 45, at(50.3, 90, 4.5)); pick('coolant', 4, at(31.6, 72, 0)); pick('health', 30, at(45, 118.5, 4));
  pick('coolant', 5, at(48, 118.5, 4)); pick('cells', 60, at(50, 118.5, 4));
  pick('health', 30, at(23, 40, 4)); pick('health', 30, at(25.5, 130, 12)); pick('cells', 45, at(23.5, 262, 4)); pick('cells', 45, at(25.5, 310, 12)); pick('health', 30, at(25.5, 240, 20)); pick('lance', 0, at(25.5, 70, 20)); pick('coolant', 3, at(25.5, 30, 12));
  // Cold to fight with: the galley's store, and bottles for fires wherever people worked.
  b.data.canisters.push(at(33.3, 89.5, 0), at(33.5, 94, 0), at(46.6, 72, 1), at(46.6, 94, 1), at(20.2, 77, 4), at(20.2, 257, 4), at(27.6, 190, 12), at(27.6, 320, 20));
}
