import { expect, it } from 'vitest';
import { travel, drawPin } from '../src/levels/foundry-refit/freight-drive';
import { T } from '../src/tuning';

it('clears each bolt before separating the freight leaves and has half the opening at collision release', () => {
  const duration = T.foundry.gateOpen;
  for (let i = 0; i < 4; i++) {
    expect(drawPin((0.218 * i) / duration, i)).toBeCloseTo(0);
    expect(drawPin(0.9 / duration, i)).toBeCloseTo(1);
  }
  expect(travel(0.9 / duration)).toBeCloseTo(0);
  expect(travel(0.5)).toBeCloseTo(0.5, 1);
  expect(travel(1)).toBeCloseTo(1);
  let prev = 0;
  for (let j = 1; j <= duration * 240; j++) {
    const x = travel(j / (duration * 240));
    expect(Math.abs(x - prev) * 3.8).toBeLessThan(0.02);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThan(1.01);
    prev = x;
  }
});
