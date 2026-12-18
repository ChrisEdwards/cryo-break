import { Vector3 } from 'three';
import { Crawler } from '../../game/crawler';
import type { Game } from '../../game/game';
import { Harvester, swingBody } from '../../game/harvester';
import type { V3 } from '../../game/level';
import { HALL_ENTRY } from './tower-layout';
import { towerNavigation } from './tower-navigation';
import { towerClimbs, towerGrips, towerIceClimbs } from './tower-rails';

const HALL_PULL = new Vector3(...HALL_ENTRY);

/** Fields the hall's robots, all of them holding still until the script lets them go. */
export function towerRobots(g: Game, iced: boolean, onGrip: (from: Vector3, to: Vector3) => void) {
  const navigate = towerNavigation(g, iced);
  // On the first visit the way in stays clear of robots. On the return its far door is shut.
  const playerTarget = () => !iced && g.player.pos.x < 68 ? HALL_PULL : g.player.pos;
  return {
    navigate,
    harvester(start: number, patrol: number[]) {
      const grip = new Vector3(...towerGrips.grips[start]);
      const unit = g.spawnEnemy('harvester', swingBody(grip, grip, 0), false, undefined, false) as Harvester;
      unit.hold = true;
      unit.setup({ graph: towerGrips, climbs: iced ? towerIceClimbs : towerClimbs, patrol,
        groundTarget: navigate, playerTarget, onGrip }, start);
      return unit;
    },
    robot(type: 'crawler' | 'wasp', point: V3) {
      const unit = g.spawnEnemy(type, new Vector3(...point), false, undefined, false);
      unit.hold = true;
      if (unit instanceof Crawler) {
        let nextQuery = 0;
        let waypoint: Vector3 | null = null;
        unit.chasePoint = (from) => {
          if (g.time.now >= nextQuery) {
            waypoint = navigate(from, playerTarget());
            nextQuery = g.time.now + 0.16;
          }
          return waypoint;
        };
      }
      return unit;
    },
  };
}
