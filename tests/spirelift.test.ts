import { describe, it, expect } from 'vitest';
import { liftTravel } from '../src/levels/wake-cycle/spirelift';
import { SPIRE } from '../src/levels/wake-cycle/build';

describe('Spire Lift travel profile', () => {
  const H = SPIRE.foundry - SPIRE.y0;
  it('starts at rest at the bottom and stops level with the foundry landing', () => {
    expect(liftTravel(-1)).toBe(0);
    expect(liftTravel(0)).toBe(0);
    expect(liftTravel(100)).toBeCloseTo(H, 6);
  });
  it('only ever goes up, with no jumps in position or speed', () => {
    let prev = 0, prevV = 0;
    for (let t = 0.01; t < 12; t += 0.01) {
      const s = liftTravel(t), v = (s - prev) / 0.01;
      expect(s).toBeGreaterThanOrEqual(prev - 1e-9);
      expect(Math.abs(v - prevV)).toBeLessThan(0.1); // acceleration bounded: no lurches outside the scripted jolts
      prev = s; prevV = v;
    }
  });
});
