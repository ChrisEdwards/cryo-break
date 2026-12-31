import { describe, expect, it } from 'vitest';
import { scatterPattern } from '../src/game/scatter-pattern';
import { T } from '../src/tuning';

const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('the Scatter-Blaster\'s pattern', () => {
  const random = dice(41), shots = Array.from({ length: 400 }, () => scatterPattern(random));
  const { pellets, across, up, jitter } = T.scatter;

  it('fires every pellet inside its ellipse', () => {
    for (const shot of shots) {
      expect(shot).toHaveLength(pellets);
      for (const [x, y] of shot) expect(Math.hypot(x / (across + jitter), y / (up + jitter))).toBeLessThanOrEqual(1.01);
    }
  });
  it('covers up and down as well as side to side, in every single shot', () => {
    for (const shot of shots) {
      const xs = shot.map(([x]) => x), ys = shot.map(([, y]) => y);
      expect(Math.max(...ys)).toBeGreaterThan(up * 0.5);
      expect(Math.min(...ys)).toBeLessThan(-up * 0.5);
      expect(Math.max(...xs)).toBeGreaterThan(across * 0.5);
      expect(Math.min(...xs)).toBeLessThan(-across * 0.5);
    }
  });
  it('always puts one where you aim', () => {
    for (const shot of shots) expect(Math.min(...shot.map(([x, y]) => Math.hypot(x, y)))).toBeLessThan(0.01);
  });
});
