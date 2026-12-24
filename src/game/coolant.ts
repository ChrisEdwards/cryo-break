import type { Canister, Game } from './game';
import type { DamageInfo, Enemy } from './enemies';

/** m from a bursting canister within which a robot freezes solid; the frost thins out to nothing at `reach` */
export const COOLANT = { solid: 3.2, reach: 6 } as const;

/**
 * One shot that bursts a canister and kills the robot beside it is a Cryo-Break, whichever a pellet happened to reach
 * first: the coolant is let go before the kill is counted. True if that froze the robot.
 */
export function coolantFirst(g: Game, e: Enemy, d: DamageInfo) {
  if (e.boss || !d.shot) return false;
  for (const c of d.shot.coolant) {
    if (!c.dead && e.nearestPart(c.pos).c.distanceTo(c.pos) < COOLANT.solid) g.burstCanister(c);
    if (e.frozen > 0) return true;
  }
  return false;
}

/** the canister this collider belongs to, if it is one */
export const canisterOf = (g: Game, collider: { handle: number } | undefined): Canister | undefined =>
  collider && g.canisters.find((c) => !c.dead && c.collider?.handle === collider.handle);
