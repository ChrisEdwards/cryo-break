// Who is waiting past the yellow line.
import type { LevelBuilder } from '../../game/level';
import { picker, unit } from './crew-kit';
import { chamberAt, climb } from './high-layout';
import { at, hung } from './polar';

export function highFights(b: LevelBuilder) {
  b.data.waves.push(
    { id: 'walls_a', trigger: 'crossed', onDone: 'walls_a_clear', waves: [[unit('crawler', at(37, 68, 18)), unit('crawler', chamberAt(35.2, -5, 18)), unit('wasp', chamberAt(37, 4, 21.5))]] },
    { id: 'walls_b', trigger: 'chamber', onDone: 'walls_b_clear', waves: [[unit('bulwark', chamberAt(35.2, 14, 18)), unit('crawler', chamberAt(41.3, 12, 20)), unit('crawler', at(37, 121, 18)), unit('wasp', at(40, 124, 23))]] },
    { id: 'walls_c', trigger: 'climbing', onDone: 'walls_c_clear', waves: [[unit('porter', at(36, 163, 28)), unit('crawler', at(41, 164, 28)), unit('wasp', at(39, 150, 29))]] },
    { id: 'term_floor', trigger: 'terminal_in', onDone: 'term_floor_clear', waves: [
      [unit('crawler', at(12, 100, 28)), unit('crawler', at(12, 250, 28)), unit('bulwark', at(16.3, 200, 28)), unit('wasp', at(14, 60, 32))],
      [unit('porter', at(16.3, 300, 28)), unit('crawler', at(16.3, 20, 28))],
    ] },
    { id: 'term_gallery', trigger: 'gallery_live', onDone: 'term_gallery_clear', waves: [
      [unit('crawler', at(20.6, 296, 33)), unit('crawler', at(20.6, 320, 33)), unit('strider', at(20.6, 376, 33)), unit('wasp', at(20.3, 332, 36.5))],
    ] },
    { id: 'term_board', trigger: 'board_live', onDone: 'term_board_clear', waves: [
      [unit('attendant', hung(at(8.6, 90, 42.1))), unit('crawler', at(20.6, 392, 33)), unit('crawler', at(20.6, 400, 33)), unit('wasp', at(18, 100, 39))],
      [unit('porter', at(20.6, 411, 33)), unit('attendant', hung(at(8.6, 240, 42.1))), unit('wasp', at(18, 200, 39)), unit('wasp', at(18, 280, 39))],
    ] },
  );
  const pick = picker(b);
  pick('health', 30, chamberAt(41.5, 16, 20)); pick('cells', 60, at(33, 127, 19.5)); pick('coolant', 4, at(44, 163, 28)); pick('health', 30, at(33, 168, 28));
  pick('health', 30, at(21, 300, 28)); pick('cells', 60, at(21, 60, 28)); pick('health', 30, at(20.6, 412, 33)); pick('cells', 60, at(22.6, 340, 33)); pick('coolant', 4, at(22.6, 256, 33)); pick('overcharge', 0, at(15, 360, 37));
  b.data.canisters.push(chamberAt(38.6, -10, 18), chamberAt(38.6, 8, 18), at(41.6, 140, climb(140)), at(22.8, 190, 28), at(22.8, 350, 28), at(22.8, 285, 33));
}
