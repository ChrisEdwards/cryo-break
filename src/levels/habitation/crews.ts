// Who is waiting where. Robots stand in their rooms from the start, held until their stage is called.
import { Vector3 } from 'three';
import type { Attendant } from '../../game/attendant';
import type { Crawler } from '../../game/crawler';
import type { Enemy, EnemyType } from '../../game/enemies';
import type { Game } from '../../game/game';
import type { LevelBuilder, SpawnDef, V3 } from '../../game/level';
import type { Porter } from '../../game/porter';
import { groundNavigation } from '../hydroponics/ground-navigation';
import * as L from './layout';
import { COMMONS_ROUTES, DINING_ROUTES, TERMINAL_ROUTES, WALLS_ROUTES } from './navigation';

const { at, chamberAt } = L;
const unit = (type: EnemyType, pos: V3): SpawnDef => ({ type, pos });
/** Hanging from a rail: its feet are this far below it. */
const hung = (p: V3): V3 => [p[0], p[1] - 1.92, p[2]];

export function fights(b: LevelBuilder) {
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
  const pick = (kind: string, amount: number, p: V3) => b.data.pickups.push({ kind, amount, pos: [p[0], p[1] + 0.8, p[2]] });
  pick('health', 25, at(48.8, 40, 1.2)); pick('cells', 60, at(48.8, 30, 1.2));
  pick('health', 30, at(31.6, 82, 0)); pick('cells', 45, at(50.3, 90, 4.5)); pick('coolant', 4, at(31.6, 72, 0)); pick('health', 30, at(45, 118.5, 4));
  pick('coolant', 5, at(48, 118.5, 4)); pick('cells', 60, at(50, 118.5, 4));
  pick('health', 30, at(23, 40, 4)); pick('health', 30, at(25.5, 130, 12)); pick('cells', 45, at(23.5, 262, 4)); pick('cells', 45, at(25.5, 310, 12)); pick('health', 30, at(25.5, 240, 20)); pick('lance', 0, at(25.5, 70, 20)); pick('coolant', 3, at(25.5, 30, 12));
  pick('health', 30, chamberAt(41.5, 16, 20)); pick('cells', 60, at(33, 127, 19.5)); pick('coolant', 4, at(44, 163, 28)); pick('health', 30, at(33, 168, 28));
  pick('health', 30, at(21, 300, 28)); pick('cells', 60, at(21, 60, 28)); pick('health', 30, at(20.6, 412, 33)); pick('cells', 60, at(22.6, 340, 33)); pick('coolant', 4, at(22.6, 256, 33)); pick('overcharge', 0, at(15, 360, 37));
  // Cold to fight with: the galley's store, and bottles for fires wherever people worked.
  b.data.canisters.push(at(33.3, 89.5, 0), at(34.5, 95.3, 0), at(46.6, 72, 1), at(46.6, 94, 1), at(21.5, 78, 4), at(21.5, 255, 4), at(27.6, 190, 12), at(27.6, 320, 20), chamberAt(38.6, -10, 18), chamberAt(38.6, 8, 18), at(41.6, 140, L.climb(140)), at(22.8, 190, 28), at(22.8, 350, 28), at(22.8, 285, 33));
}

/** Everything that walks learns the rooms: up the ramps, round the terraces, out to the platform. */
export function guides(g: Game) {
  const dining = groundNavigation(g.physics, DINING_ROUTES), commons = groundNavigation(g.physics, COMMONS_ROUTES);
  const walls = groundNavigation(g.physics, [...WALLS_ROUTES, ...COMMONS_ROUTES.slice(-3, -2)]), terminal = groundNavigation(g.physics, TERMINAL_ROUTES);
  const rails: Record<string, Vector3[]> = {
    dining: L.SERVICE_RAIL.map((p) => new Vector3(...p)), commons: L.TRACK_RAIL.map((p) => new Vector3(...p)), terminal: L.GALLERY_RAIL.map((p) => new Vector3(...p)),
  };
  const roomOf = ({ x, y, z }: Vector3) => { const r = Math.hypot(x, z); return y > 26.5 && r < 26 ? 'terminal' : r < 29.5 ? 'commons' : y > 16 ? 'walls' : 'dining'; };
  return (e: Enemy) => {
    if (e.type !== 'crawler' && e.type !== 'porter' && e.type !== 'attendant') return;
    const room = roomOf(e.pos);
    if (e.type === 'attendant' && rails[room] && rails[room].some((p) => p.distanceTo(e.pos) < 4)) (e as Attendant).rail = rails[room];
    let next = -1, goal: Vector3 | null = null;
    (e as Crawler | Porter | Attendant).chasePoint = (from) => {
      if (g.time.now >= next) {
        const mine = roomOf(from);
        goal = (mine === 'dining' ? dining : mine === 'commons' ? commons : mine === 'walls' ? walls : terminal)(from, g.player.pos, true);
        next = g.time.now + 0.22 + (e.id % 5) * 0.015;
      }
      return goal;
    };
  };
}
