import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { canisterOf, coolantFirst } from '../src/game/coolant';
import type { DamageInfo, Enemy } from '../src/game/enemies';
import type { Canister, Game } from '../src/game/game';

function scene(away: number, boss = false) {
  const can = { pos: new Vector3(away, 0, 0), dead: false, collider: { handle: 7 } } as unknown as Canister;
  const robot = { frozen: 0, boss, nearestPart: () => ({ c: new Vector3(), r: 0.3 }) } as unknown as Enemy;
  const g = { canisters: [can], burstCanister: (c: Canister) => { c.dead = true; robot.frozen = 4; } } as unknown as Game;
  const hit = (coolant?: Canister[]) => ({ amount: 10, point: new Vector3(), dir: new Vector3(1, 0, 0), kind: 'pellet', shot: coolant && { coolant } }) as DamageInfo;
  return { can, robot, g, hit };
}

describe('one shot that bursts a canister and kills the robot beside it', () => {
  it('lets the coolant go first, so the kill is a cold one', () => {
    const { can, robot, g, hit } = scene(1.4);
    expect(coolantFirst(g, robot, hit([can]))).toBe(true);
    expect(can.dead).toBe(true);
  });
  it('leaves a shot that missed the canister, a robot out of its reach, and a boss alone', () => {
    for (const [away, boss, struck] of [[1.4, false, false], [5, false, true], [1.4, true, true]] as const) {
      const { can, robot, g, hit } = scene(away, boss);
      expect(coolantFirst(g, robot, hit(struck ? [can] : []))).toBe(false);
      expect(can.dead).toBe(false);
    }
    const { robot, g, hit } = scene(1.4);
    expect(coolantFirst(g, robot, hit())).toBe(false);
  });
  it('knows a live canister by its collider', () => {
    const { can, g } = scene(1);
    expect(canisterOf(g, { handle: 7 })).toBe(can);
    expect(canisterOf(g, { handle: 8 })).toBeUndefined();
    expect(canisterOf(g, undefined)).toBeUndefined();
    can.dead = true;
    expect(canisterOf(g, { handle: 7 })).toBeUndefined();
  });
});
