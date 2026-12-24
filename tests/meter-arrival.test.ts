import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/audio', () => ({ audio: {} }));
import { T } from '../src/tuning';
import { meterArrival } from '../src/ui/station-heat';

const K = T.meterArrival;

describe('the heat meter’s arrival', () => {
  it('powers on big, flares more than once, flies home and stops within a few seconds', () => {
    expect(meterArrival(0.05, K.hold, -1, false).boot).toBeLessThan(0.3);
    expect(meterArrival(K.boot, K.hold, -1, false).boot).toBe(1);
    const glows = Array.from({ length: K.hold * 100 }, (_, i) => meterArrival(i / 100, K.hold, -1, false).glow);
    expect(glows.filter((g, i) => g > 0.9 && g >= (glows[i - 1] ?? 0) && g > (glows[i + 1] ?? 0)).length).toBeGreaterThanOrEqual(3);
    expect(Math.min(...glows)).toBeGreaterThanOrEqual(K.glow);
    expect(meterArrival(K.hold - 0.01, K.hold, -1, false).home).toBe(0);
    expect(meterArrival(K.hold + K.glide, K.hold, 0, false).home).toBe(1);
    expect(meterArrival(9, K.hold, K.settle, false)).toMatchObject({ done: true, home: 1 });
    expect(K.hold + K.glide + K.settle).toBeLessThan(6);
  });
  it('neither moves nor flashes for a player who asked for less motion', () => {
    const frames = Array.from({ length: 60 }, (_, i) => meterArrival(i / 10, K.hold, i / 10 > K.hold ? i / 10 - K.hold : -1, true));
    expect(frames.every(({ home }) => home === 0 || home === 1)).toBe(true);
    expect(Math.max(...frames.map(({ glow }) => glow))).toBeLessThanOrEqual(K.glow);
    // it is never moved in sight: it has faded out by the time it changes place
    expect(meterArrival(K.hold - 0.001, K.hold, -1, true).opacity).toBeLessThan(0.02);
    expect(meterArrival(K.hold, K.hold, -1, true).opacity).toBeLessThan(0.02);
  });
});
