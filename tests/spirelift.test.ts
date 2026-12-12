import { describe, it, expect } from 'vitest';
import { liftTravel } from '../src/levels/wake-cycle/spirelift';
import { SPIRE } from '../src/levels/wake-cycle/build';

describe('Spire Lift travel profile', () => {
  const height = SPIRE.landing - SPIRE.y0;
  it('starts at rest and takes a short run toward Deck 3 Hydroponics', () => {
    expect(liftTravel(-1)).toBe(0);
    expect(liftTravel(0)).toBe(0);
    expect(SPIRE.deck).toBe(3);
    expect(SPIRE.destination).toBe('HYDROPONICS');
    expect(height).toBeCloseTo(13.6);
    expect(liftTravel(7)).toBeGreaterThan(height * 0.75);
  });
  it('keeps climbing smoothly through the farewell and stays below the sill even with long dialogue', () => {
    let prev = 0, prevV = 0;
    for (let t = 0.01; t < 12; t += 0.01) {
      const s = liftTravel(t), v = (s - prev) / 0.01;
      expect(s).toBeGreaterThan(prev);
      expect(Math.abs(v - prevV)).toBeLessThan(0.1); // acceleration bounded: no lurches outside the scripted jolts
      prev = s; prevV = v;
    }
    expect(liftTravel(100)).toBeLessThan(height - 1);
    expect(SPIRE.y0 + liftTravel(100) + 5.1).toBeLessThan(SPIRE.top - 1.1);
  });
});
