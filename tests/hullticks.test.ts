import { describe, it, expect } from 'vitest';
import { HullTicks, type HullTick } from '../src/game/hullticks';
import { StationHeat } from '../src/game/heat';
import { T } from '../src/tuning';

const K = T.heat.ticks;
/** a seeded random source (mulberry32): the same run every time */
function seeded(seed = 7) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** drive ticks from a station heat over time; `script(t)` may add or remove heat; returns ticks with their times */
function play(seconds: number, script: (h: StationHeat, t: number) => void, o: { dt?: number; seed?: number; start?: number } = {}) {
  const dt = o.dt ?? 1 / 60, h = new StationHeat(o.start ?? 0), ticks = new HullTicks(seeded(o.seed));
  const out: (HullTick & { t: number })[] = [];
  for (let i = 0, n = Math.round(seconds / dt); i < n; i++) {
    const t = i * dt;
    script(h, t);
    h.update(dt);
    for (const tk of ticks.update(dt, h.level)) out.push({ ...tk, t });
  }
  return out;
}
const once = (at: number, fn: (h: StationHeat) => void) => { let done = false; return (h: StationHeat, t: number) => { if (!done && t >= at) { done = true; fn(h); } }; };

describe('hull ticks', () => {
  it('a hull that holds its temperature is silent, whatever it starts at', () => {
    expect(play(20, () => {}, { start: 0.9 }).filter((t) => !t.groan)).toHaveLength(0);
  });

  it('a burst of heat brings a cluster of expansion ticks that thins out over seconds', () => {
    const ticks = play(20, once(1, (h) => h.add(0.12, 'nova')));
    const warm = ticks.filter((t) => t.kind === 'expand');
    expect(warm.length).toBeGreaterThan(3);
    const early = warm.filter((t) => t.t < 3.5).length, late = warm.filter((t) => t.t >= 3.5 && t.t < 6).length;
    expect(early).toBeGreaterThan(late);
    expect(warm.every((t) => t.t >= 1)).toBe(true); // nothing before the heat
  });

  it('the plume fading and a Cryo-Break both make contraction ticks', () => {
    const fade = play(15, once(1, (h) => h.add(0.4, 'nova')), { dt: 1 / 144 });
    expect(fade.filter((t) => t.kind === 'contract' && t.t > 2).length).toBeGreaterThan(3);
    const cryo = play(15, once(1, (x) => x.cool(0.2, 'cryo')), { start: 0.5 });
    const cold = cryo.filter((t) => t.kind === 'contract');
    expect(cold.length).toBeGreaterThan(4);
    expect(cryo.filter((t) => t.kind === 'expand')).toHaveLength(0);
  });

  it('more heat, more ticks: the count follows the size of the change', () => {
    const small = play(30, once(1, (h) => h.add(0.05, 'scatter'))).length;
    const big = play(30, once(1, (h) => h.add(0.3, 'nova'))).length;
    expect(big).toBeGreaterThan(small * 2.5);
    // on average one tick (with its cluster) per quantum of change, the plume's fade included
    const expected = (0.3 + 0.3 * (1 - T.heat.soakFraction)) / K.quantum;
    const mean = [1, 2, 3, 4, 5].reduce((a, s) => a + play(40, once(1, (h) => h.add(0.3, 'nova')), { seed: s }).filter((t) => !t.groan).length, 0) / 5;
    expect(mean).toBeGreaterThan(expected * 0.7); expect(mean).toBeLessThan(expected * 1.6);
  });

  it('never rattles: ticks of one kind keep a minimum gap, apart from a quick double or triple', () => {
    const ticks = play(20, once(1, (h) => h.add(1.2, 'fireball'))).filter((t) => t.kind === 'expand' && !t.groan);
    const persecond = new Map<number, number>();
    for (const t of ticks) persecond.set(Math.floor(t.t), (persecond.get(Math.floor(t.t)) ?? 0) + 1);
    expect(Math.max(...persecond.values())).toBeLessThanOrEqual(Math.ceil(K.maxRate * (1 + K.cluster * 1.3)) + 2);
  });

  it('a strike or the fireball makes the whole structure groan, once; a gunshot never does', () => {
    const strike = play(12, once(1, (h) => h.add(T.heat.strike, 'strike')));
    expect(strike.filter((t) => t.groan)).toHaveLength(1);
    expect(strike.find((t) => t.groan)!.kind).toBe('expand');
    const gun = play(12, (h, t) => { if (Math.round(t * 60) % 7 === 0) h.add(T.heat.fire.pulse, 'pulse'); });
    expect(gun.filter((t) => t.groan)).toHaveLength(0);
    const two = play(12, (h, t) => { once(1, (x) => x.add(0.5, 'strike'))(h, t); if (Math.abs(t - 3) < 1e-6) h.add(0.5, 'strike'); });
    expect(two.filter((t) => t.groan).length).toBeLessThanOrEqual(1); // the second comes inside the gap
  });

  it('stronger with more stress, always within 0..1', () => {
    const ticks = play(10, once(1, (h) => h.add(1.2, 'fireball')));
    expect(ticks.every((t) => t.strength > 0 && t.strength <= 1)).toBe(true);
    const small = play(10, once(1, (h) => h.add(0.04, 'scatter')));
    const avg = (a: HullTick[]) => a.reduce((s, t) => s + t.strength, 0) / Math.max(1, a.length);
    expect(avg(ticks.filter((t) => !t.groan && t.t < 3))).toBeGreaterThan(avg(small));
  });

  it('about the same at any frame rate, expansion and contraction alike', () => {
    const count = (dt: number, kind: string) => [1, 2, 3, 4, 5, 6, 7, 8].reduce((a, s) => a + play(30, once(1, (h) => h.add(0.4, 'nova')), { dt, seed: s }).filter((t) => t.kind === kind).length, 0);
    for (const kind of ['expand', 'contract']) {
      const a = count(1 / 30, kind), b = count(1 / 144, kind), c = count(1 / 240, kind);
      expect(b).toBeGreaterThan(8 * 3); // the plume fading must be heard at a high frame rate too
      expect(Math.abs(a - c) / c).toBeLessThan(0.25); expect(Math.abs(b - c) / c).toBeLessThan(0.25);
    }
  });

  it('a trace of stress fades away instead of ticking forever', () => {
    const t = new HullTicks(seeded());
    t.update(1 / 60, 0); t.update(1 / 60, 0.001);
    for (let i = 0; i < 60 * 120; i++) t.update(1 / 60, 0.001);
    expect(t.warm).toBe(0);
  });

  it('the same seed plays the same ticks', () => {
    const a = play(10, once(1, (h) => h.add(0.3, 'nova')), { seed: 3 }), b = play(10, once(1, (h) => h.add(0.3, 'nova')), { seed: 3 });
    expect(a).toEqual(b);
  });
});
