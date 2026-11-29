import { describe, it, expect } from 'vitest';
import { ShieldState } from '../src/game/shield';

describe('ShieldState', () => {
  it('fractures at 66% and 33%, then breaks, then stays broken', () => {
    const s = new ShieldState(100);
    expect(s.hit(30)).toEqual({ stage: 0, broken: false });
    expect(s.hit(10)).toEqual({ stage: 1, broken: false }); // 60%
    expect(s.hit(10)).toEqual({ stage: 0, broken: false }); // 50%
    expect(s.hit(20)).toEqual({ stage: 2, broken: false }); // 30%
    expect(s.hit(30)).toEqual({ stage: 0, broken: true });
    expect(s.frac).toBe(0);
    expect(s.hit(50)).toEqual({ stage: 0, broken: false });
  });
  it('one big hit crosses a stage once', () => {
    const s = new ShieldState(100);
    expect(s.hit(50).stage).toBe(1);
  });
});
