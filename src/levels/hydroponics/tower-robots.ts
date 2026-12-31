import { Vector3 } from 'three';
import { Crawler } from '../../game/crawler';
import type { Game } from '../../game/game';
import { Harvester } from '../../game/harvester';
import { swingBody } from '../../game/harvester-swing';
import type { V3 } from '../../game/level';
import { HALL_ENTRY, TENDING_DECK } from './tower-layout';
import { towerNavigation } from './tower-navigation';
import { towerClimbs, towerGrips, towerIceClimbs } from './tower-rails';

const HALL_PULL = new Vector3(...HALL_ENTRY);

/** Fields the hall's robots, all of them holding still until the script lets them go. */
export function towerRobots(g: Game, iced: boolean, onGrip: (from: Vector3, to: Vector3) => void) {
  const navigate = towerNavigation(g, iced);
  // On the first visit the way in stays clear of robots. On the return its far door is shut.
  // The deck overhead is part of the hall, and no place to stand out of reach.
  const playerTarget = () => {
    const p = g.player.pos;
    return !iced && p.x < 68 && p.z > -103 && p.y < TENDING_DECK - 1 ? HALL_PULL : p;
  };
  return {
    navigate,
    harvester(start: number, patrol: number[]) {
      const grip = new Vector3(...towerGrips.grips[start]);
      const unit = g.spawnEnemy('harvester', swingBody(grip, grip, 0), false, undefined, false) as Harvester;
      unit.hold = true;
      unit.setup({ graph: towerGrips, climbs: iced ? towerIceClimbs : towerClimbs, patrol,
        groundTarget: (from, to) => navigate(from, to, to === playerTarget()), playerTarget, onGrip }, start);
      return unit;
    },
    robot(type: 'crawler' | 'pollinator', point: V3) {
      const unit = g.spawnEnemy(type, new Vector3(...point), false, undefined, false);
      unit.hold = true;
      if (unit instanceof Crawler) {
        let nextQuery = 0;
        let waypoint: Vector3 | null = null;
        unit.chasePoint = (from) => {
          if (g.time.now >= nextQuery) {
            waypoint = navigate(from, playerTarget(), true);
            nextQuery = g.time.now + 0.16;
          }
          return waypoint;
        };
      }
      return unit;
    },
  };
}
