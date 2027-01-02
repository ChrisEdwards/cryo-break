// How Habitation's robots find their way about: each room is a piece of ground with its own routes and service rails.
import { Vector3 } from 'three';
import type { Attendant } from '../../game/attendant';
import type { Crawler } from '../../game/crawler';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import type { Porter } from '../../game/porter';
import { groundNavigation } from '../hydroponics/ground-navigation';

export interface Ground { id: string; routes: V3[][]; /** the service rails overhead */ rails?: V3[][]; /** is this point in the room? The first ground that says yes has it */ holds(p: Vector3): boolean }

/** Gives everything that walks or hangs the routes and the rail of the room it is in. */
export function guides(g: Game, grounds: Ground[]) {
  const rooms = grounds.map((ground) => ({ ...ground, way: groundNavigation(g.physics, ground.routes), tracks: (ground.rails ?? []).map((rail) => rail.map((p) => new Vector3(...p))) }));
  const roomOf = (p: Vector3) => rooms.find((r) => r.holds(p)) ?? rooms[0];
  return (e: Enemy) => {
    if (e.type !== 'crawler' && e.type !== 'porter' && e.type !== 'attendant') return;
    if (e.type === 'attendant') {
      const near = roomOf(e.pos).tracks.find((rail) => rail.some((p) => p.distanceTo(e.pos) < 4));
      if (near) (e as Attendant).rail = near;
    }
    let next = -1, goal: Vector3 | null = null;
    (e as Crawler | Porter | Attendant).chasePoint = (from) => {
      if (g.time.now >= next) {
        goal = roomOf(from).way(from, g.player.pos, true);
        next = g.time.now + 0.22 + (e.id % 5) * 0.015;
      }
      return goal;
    };
  };
}
