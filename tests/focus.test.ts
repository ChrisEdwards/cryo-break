import { describe, expect, it } from 'vitest';
import { Focus } from '../src/game/focus';
import { Input } from '../src/game/player';
import { T } from '../src/tuning';

const DT = 1 / 60;
const run = (f: Focus, seconds: number, i: { key?: boolean; pad?: boolean; allowed?: boolean } = {}) => {
  const said: string[] = [];
  for (let n = Math.max(1, Math.round(seconds / DT)); n > 0; n--) { const e = f.step(DT, { key: false, pad: false, allowed: true, ...i }); if (e) said.push(e); }
  return said;
};

describe('the visor focus', () => {
  it('holds while the key is down and goes when it is let go', () => {
    const f = new Focus();
    expect(run(f, T.focus.tap + 0.3, { key: true })).toEqual(['in']);
    expect(f.magnification).toBeCloseTo(T.focus.zoom);
    expect(run(f, 0.5)).toEqual(['out']);
    expect(f.magnification).toBe(1);
  });
  it('stays on after a tap, even one shorter than a frame, until the next', () => {
    const f = new Focus();
    run(f, DT, { key: true });
    expect(run(f, 3)).toEqual([]);
    expect(f.amount).toBe(1);
    expect(run(f, 0.1, { key: true })).toEqual(['out']); // at the press, and holding on doesn't bring it back
    expect(run(f, 1, { key: true })).toEqual([]);
    expect(run(f, 1)).toEqual([]);
    expect(f.amount).toBe(0);
  });
  it('is dropped by a shot or a hit, and wants a fresh press', () => {
    const f = new Focus();
    run(f, 0.1, { key: true }); run(f, 1);
    expect(run(f, DT, { allowed: false })).toEqual(['out']);
    expect(run(f, 1)).toEqual([]);
    run(f, 1, { key: true }); f.drop();
    expect(run(f, 1, { key: true })).toEqual(['out']);
    expect(run(f, 0.5)).toEqual([]);
    expect(run(f, 1, { key: true })).toEqual(['in']);
  });
  it('never stays on after L2, and firing with L2 held leaves only the precision aim', () => {
    const f = new Focus();
    expect(run(f, DT, { pad: true })).toEqual(['in']);
    expect(run(f, 0.5)).toEqual(['out']);
    run(f, 1, { pad: true }); run(f, 0.1, { pad: true, allowed: false });
    run(f, 1, { pad: true });
    expect(f.on).toBe(false);
    expect(f.look(T.pad.precision)).toBe(1);
  });
  it('slows the look by exactly the zoom, L2 included', () => {
    const f = new Focus();
    expect(f.look()).toBe(1);
    run(f, 1, { key: true });
    expect(f.look()).toBeCloseTo(1 / T.focus.zoom);
    expect(f.look(T.pad.precision) * T.pad.precision).toBeCloseTo(1 / T.focus.zoom);
  });
  it('counts F, the right button, and a click that ended before the frame did', () => {
    const input = Object.create(Input.prototype) as Input;
    Object.assign(input, { keys: new Set(), padKeys: new Set(), pressed: new Set(), fire2: false, fire2Pressed: false });
    expect(input.focusKey).toBe(false);
    input.keys.add('KeyF'); expect(input.focusKey).toBe(true); input.keys.clear();
    input.fire2Pressed = true; expect(input.focusKey).toBe(true);
    input.endFrame(); expect(input.focusKey).toBe(false);
  });
});
