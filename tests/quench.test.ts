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
it('freezes a robot well inside one flask', () => {
  const seconds = T.combat.frostThreshold / (T.quench.frost * 0.65 - 12); // from the far end of its reach
  expect(seconds * T.quench.use).toBeLessThan(50);
});
it('hangs the gun across the only way out of the Tool Crib', () => {
  const [x, , z] = L.arch, [a, b] = L.booth;
  expect(x).toBeGreaterThan(Math.min(a[0], b[0]));
  expect(x).toBeLessThan(Math.max(a[0], b[0]));
  expect(z).toBeLessThan(a[1]); // inside the way in from the gallery
  expect(z).toBeGreaterThan(L.issue[0][1]); // and before the way out
});
