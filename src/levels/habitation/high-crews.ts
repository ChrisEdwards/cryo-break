// Who is waiting past the yellow line.
import type { LevelBuilder } from '../../game/level';
import { picker, unit } from './crew-kit';
import { chamberAt, laundryRail } from './high-layout';
import { at, hung } from './polar';

export function highFights(b: LevelBuilder) {
  b.data.waves.push(
    { id: 'walls_a', trigger: 'crossed', onDone: 'walls_a_clear', waves: [
      [unit('crawler',at(37,64,18)),unit('wasp',at(46,59,23)),unit('bulwark',chamberAt(39,-12,18))],
    ] },
    { id: 'walls_b', trigger: 'chamber', onDone: 'walls_b_clear', waves: [
      [unit('porter',chamberAt(39,11,18)),unit('crawler',chamberAt(34,7,18)),unit('wasp',chamberAt(46,4,23))],
      [unit('crawler',chamberAt(46,-10,18)),unit('bulwark',at(41,120,18)),unit('wasp',chamberAt(36,14,24))],
      [unit('porter',chamberAt(44,-13,18)),unit('strider',chamberAt(33,11,18)),unit('crawler',chamberAt(46,14,18))],
    ] },
    { id:'filter', trigger:'filter_release', onDone:'filter_clear', waves:[
      [unit('wasp',at(48,146,24)),unit('crawler',at(34,154,24)),unit('bulwark',at(46,133,18))],
      [unit('porter',at(34.5,158,24)),unit('crawler',at(48,137,18)),unit('wasp',at(40,138,26))],
    ] },
    { id: 'walls_c', trigger: 'climbing', onDone: 'walls_c_clear', waves: [
      [unit('attendant',hung(laundryRail[1])),unit('crawler',at(33,192,24)),unit('bulwark',at(40,195,24))],
      [unit('porter',at(39,213,28)),unit('wasp',at(34,209,31)),unit('crawler',at(48,212,28))],
      [unit('attendant',hung(laundryRail[0])),unit('strider',at(33,215,28)),unit('crawler',at(47,181,24))],
    ] },
    { id: 'term_floor', trigger: 'terminal_in', onDone: 'term_floor_clear', waves: [
      [unit('crawler', at(12, 100, 28)), unit('crawler', at(12, 250, 28)), unit('bulwark', at(16.3, 200, 28)), unit('wasp', at(14, 60, 32))],
      [unit('porter', at(16.3, 300, 28)), unit('crawler', at(16.3, 20, 28))],
    ] },
    { id: 'term_gallery', trigger: 'gallery_live', onDone: 'term_gallery_clear', waves: [
      [unit('crawler', at(20.6, 316, 33)), unit('crawler', at(20.6, 320, 33)), unit('strider', at(20.6, 369, 33)), unit('wasp', at(20.3, 332, 36.5))],
    ] },
    { id: 'term_board', trigger: 'board_live', onDone: 'term_board_clear', waves: [
      [unit('attendant', hung(at(8.6, 90, 42.1))), unit('crawler', at(22, 346, 33)), unit('crawler', at(22, 357, 33)), unit('wasp', at(18, 100, 39))],
      [unit('porter', at(22, 371, 33)), unit('attendant', hung(at(8.6, 240, 42.1))), unit('wasp', at(18, 200, 39)), unit('wasp', at(18, 280, 39))],
    ] },
  );
  const pick = picker(b);
  pick('health',30,at(34.5,154,24)); pick('cells',60,at(39,181,24)); pick('coolant',4,at(39,114,18));
  pick('health', 30, chamberAt(39, 15, 18)); pick('cells', 60, at(34, 129, 18)); pick('coolant', 4, at(43, 168, 24)); pick('health', 30, at(36, 225, 28));
  pick('health', 30, at(20, 241, 28)); pick('cells', 60, at(21, 60, 28)); pick('health', 30, at(20.6, 362, 33)); pick('cells', 60, at(22.6, 340, 33)); pick('coolant', 4, at(22.6, 326, 33)); pick('overcharge', 0, at(9, 360, 37));
  b.data.canisters.push(chamberAt(38.6, -10, 18), chamberAt(38.6, 8, 18), at(49, 188, 24), at(22.8, 190, 28), at(22.8, 350, 28), at(23, 358, 33));
}
