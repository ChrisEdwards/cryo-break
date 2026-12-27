import { expect, it } from 'vitest';
import { cloneLoadout } from '../src/game/campaign';
import { WEAPON_NAMES } from '../src/game/weapons';
import { T } from '../src/tuning';
import * as L from '../src/levels/foundry-refit/layout';

it('carries the coolant into the next level, and reads an older save without any', () => {
  const kit = { weapons: ['wrench', 'quench'] as (keyof typeof WEAPON_NAMES)[], current: 'quench' as const, cells: 10, lanceAmmo: 1 };
  expect(cloneLoadout({ ...kit, coolant: 42 }).coolant).toBe(42);
  expect(cloneLoadout(kit).coolant).toBeUndefined();
});
it('freezes a robot with one canister on it, and the Titan with two', () => {
  expect(T.quench.frost).toBeGreaterThanOrEqual(T.combat.frostThreshold);
  expect(T.quench.frost * 0.6).toBeLessThan(T.combat.frostThreshold);
  expect(T.quench.frost * 0.6 * 2).toBeGreaterThanOrEqual(T.combat.frostThreshold);
});
it('gives the Titan fight more canisters than it takes, and nothing twice', () => {
  const found = L.stores.filter((s) => s.kind === 'coolant').reduce((n, s) => n + s.amount, 0);
  expect(found + 10).toBeGreaterThanOrEqual(5 * 2 * 2); // five freezes, missing every other shot
  expect(L.stores.filter((s) => s.kind === 'health')).toHaveLength(2);
});
it('hangs the gun across the only way out of the Tool Crib', () => {
  const [x, , z] = L.arch, [a, b] = L.booth;
  expect(x).toBeGreaterThan(Math.min(a[0], b[0]));
  expect(x).toBeLessThan(Math.max(a[0], b[0]));
  expect(z).toBeLessThan(a[1]); // inside the way in from the gallery
  expect(z).toBeGreaterThan(L.issue[0][1]); // and before the way out
});
