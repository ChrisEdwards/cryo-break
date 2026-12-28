import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LevelBuilder, type V3 } from '../src/game/level';
import { G_RAIL, Physics, Q_FOOTING, Q_MOVE_ENEMY, Q_MOVE_PLAYER, Q_SHOT_ENEMY, Q_SHOT_PLAYER, Q_WORLD } from '../src/game/physics';
import { hydroponics } from '../src/levels/hydroponics';
import { around, DECKS, GANGWAY, HIGH_SHELF, LOW_SHELF } from '../src/levels/hydroponics/riser-layout';
import { BRIDGE_X, HALL_FLOOR, TENDING_DECK } from '../src/levels/hydroponics/tower-layout';
import { T } from '../src/tuning';

const out = (r: number, deg: number, y: number, inward = false): [V3, V3] => {
  const [x, , z] = around(1, deg, 0), [cx, , cz] = around(0, deg, 0), s = inward ? -1 : 1;
  return [around(r, deg, y), [(x - cx) * s, 0, (z - cz) * s]];
};
const across = (deg: number): V3 => { const t = deg * Math.PI / 180; return [-Math.sin(t), 0, Math.cos(t)]; };

/** Where someone stands on a deck, which way the rail is, and how high its solid parapet is, if it has one. */
const rails: Record<string, { at: V3; way: V3; parapet?: number }> = {
  'Quarantine, freight mezzanine': { at: [13.4, 19.25, -98.4], way: [1, 0, 0] },
  'Nursery gallery': { at: [36.8, 15.12, -98], way: [1, 0, 0] },
  'Tower Hall bridge': { at: [BRIDGE_X, TENDING_DECK, -112.6], way: [1, 0, 0] },
  'Tower Hall tending deck': { at: [80, TENDING_DECK, -131], way: [0, 0, 1] },
  'Tower Hall channel': { at: [80, HALL_FLOOR, -116.8], way: [0, 0, -1] },
  'Climb, first deck': { at: out(3.5, 220, DECKS[0])[0], way: out(3.5, 220, 0)[1] },
  'Climb, last deck': { at: out(3.5, 45, DECKS[2])[0], way: out(3.5, 45, 0)[1] },
  'Water tank, low shelf': { at: out(11.6, 40, LOW_SHELF)[0], way: out(11.6, 40, 0, true)[1], parapet: 0.6 },
  'Water tank, gangway': { at: around(7, GANGWAY.angle, HIGH_SHELF), way: across(GANGWAY.angle) },
  'Coil Vault, low walk': { at: [76.2, 11.8, -8], way: [-1, 0, 0] },
  'Pump Hall, stair landing': { at: [165.2, 19.8, -96.5], way: [-1, 0, 0] },
};

describe('guard rails', () => {
  let physics: Physics;
  beforeAll(async () => {
    physics = new Physics();
    await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    hydroponics.build(new LevelBuilder(physics));
    vi.unstubAllGlobals();
    physics.step();
  });

  it.each(Object.entries(rails))('%s: stops bodies, lets shots through, and can be jumped', (_name, { at, way, parapet = 0 }) => {
    const dir = new Vector3(...way), from = (h: number) => new Vector3(...at).setY(at[1] + h), REACH = 5;
    const rail = physics.ray(from(0.75), dir, REACH, Q_FOOTING);
    expect(rail?.collider.collisionGroups()).toBe(G_RAIL);
    const past = rail!.dist + 0.6;
    // Your shots and the robots' go through, from the parapet's top up; so does the line a robot sees you along.
    for (const h of [parapet + 0.12, 0.75, 0.95]) {
      for (const shot of [Q_SHOT_PLAYER, Q_SHOT_ENEMY]) expect(physics.ray(from(h), dir, past, shot), `a shot at ${h} m`).toBeNull();
    }
    expect(physics.los(from(0.9), from(0.9).addScaledVector(dir, past))).toBe(true);
    if (parapet) expect(physics.ray(from(parapet - 0.1), dir, past, Q_SHOT_PLAYER)).not.toBeNull();
    // Bodies stop, down to a crawler's height, and a jump clears it.
    for (const h of [0.2, 0.5, 0.95]) {
      for (const body of [Q_MOVE_PLAYER, Q_MOVE_ENEMY]) expect(physics.ray(from(h), dir, past, body)?.dist, `a body at ${h} m`).toBeCloseTo(rail!.dist, 1);
    }
    expect(physics.ray(from(T.player.jumpHeight - 0.1), dir, past, Q_MOVE_PLAYER)).toBeNull();
    expect(physics.ray(from(0.3), new Vector3(0, -1, 0), 0.5, Q_WORLD)?.point.y).toBeCloseTo(at[1], 1);
  });
});
