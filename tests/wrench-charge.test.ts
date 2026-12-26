import { describe, expect, it } from 'vitest';
import { WrenchCharge, type ChargeEvent } from '../src/game/wrench-charge';
import { T } from '../src/tuning';
import { ringLook } from '../src/ui/charge-ring';

const DT = 1 / 60, FULL = T.wrench.tap + T.wrench.chargeTime;

/** hold the trigger for `seconds`, then let go; what happened, in order, and the state just before letting go */
function swing(seconds: number, c = new WrenchCharge(), dt = DT) {
  const events: ChargeEvent[] = [];
  const note = (e: ChargeEvent | null) => { if (e) events.push(e); };
  for (let i = 0, n = Math.round(seconds / dt); i < n; i++) note(c.step(dt, { fire: true, firePressed: i === 0 }, false));
  const ready = c.ready, look = ringLook(c);
  note(c.step(dt, { fire: false, firePressed: false }, false));
  return { events, ready, look, c };
}

describe('the Arc-Wrench charge', () => {
  it('keeps its timing: a tap under 0.25 s swings, 1.25 s freezes', () => {
    expect(T.wrench.tap).toBe(0.25);
    expect(T.wrench.chargeTime).toBe(1);
  });

  it('draws back on the first press frame, before the ring fills, and resets on release', () => {
    const c = new WrenchCharge();
    c.step(DT, { fire: true, firePressed: true }, false);
    expect(c.pull).toBeGreaterThan(0);
    expect(c.charge).toBe(0);
    const first = c.pull;
    c.step(T.wrench.pullback, { fire: true, firePressed: false }, false);
    expect(c.pull).toBeGreaterThan(first);
    expect(c.charge).toBe(0);
    expect(c.step(DT, { fire: false, firePressed: false }, false)).toBe('swing');
    expect(c.pull).toBe(0);
  });

  it('swings on a tap and never shows the ring or makes a charging sound', () => {
    const c = new WrenchCharge();
    for (let t = 0; t < 0.2; t += DT) { expect(c.step(DT, { fire: true, firePressed: t === 0 }, false)).toBeNull(); expect(ringLook(c).alpha).toBe(0); }
    expect(c.step(DT, { fire: false, firePressed: false }, false)).toBe('swing');
  });

  it('says ready exactly when letting go would freeze, at every release time and frame rate', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 30, 1 / 20]) for (let hold = dt; hold < FULL + 1; hold += dt) {
      const { events, ready, look } = swing(hold, undefined, dt);
      expect(events.at(-1)).toBe(ready ? 'freeze' : 'swing');
      expect(look.ready).toBe(ready);
      expect(look.fill >= 1).toBe(ready);
      expect(events.filter((e) => e === 'ready')).toHaveLength(ready ? 1 : 0);
    }
  });

  it('swings once even when a click fits between frames', () => {
    const c = new WrenchCharge();
    expect(c.step(DT, { fire: false, firePressed: true }, false)).toBe('swing');
    expect(c.step(DT, { fire: false, firePressed: false }, false)).toBeNull();
  });

  it('swings on early release, then charges from empty', () => {
    const { events, c } = swing(FULL - 0.1);
    expect(events).toEqual(['start', 'swing']);
    expect(c.charge).toBe(0);
    expect(swing(FULL - 0.1, c).events.at(-1)).toBe('swing');
  });

  it('keeps reading as ready for as long as it is held, pulsing on the beat the hold sound plays on', () => {
    const c = new WrenchCharge();
    let beats = 0, flashes = 0;
    for (let t = 0; t < FULL + 6; t += DT) {
      const e = c.step(DT, { fire: true, firePressed: t === 0 }, false), look = ringLook(c);
      if (e === 'ready') { flashes++; expect(look.flash).toBe(1); }
      if (e === 'beat') { beats++; expect(look.pulse).toBeGreaterThan(0.95); expect(look.flash).toBe(0); }
      if (t > FULL + DT) { expect(look.ready).toBe(true); expect(look.alpha).toBe(1); }
    }
    expect(flashes).toBe(1);
    expect(beats).toBe(Math.floor(6 / T.wrench.readyBeat + 1e-6));
  });

  it('clears to nothing, so a switch, a death, a pause or a checkpoint never swings or leaves the ring up', () => {
    const c = new WrenchCharge();
    for (let t = 0; t < FULL + 0.5; t += DT) c.step(DT, { fire: true, firePressed: t === 0 }, false);
    expect(c.ready).toBe(true);
    c.clear();
    expect(ringLook(c)).toMatchObject({ alpha: 0, fill: 0, ready: false, flash: 0, pulse: 0 });
    expect(c.step(DT, { fire: false, firePressed: false }, false)).toBeNull();
  });

  it('waits out the last swing before acting on a release', () => {
    const c = new WrenchCharge();
    c.step(DT, { fire: true, firePressed: true }, true);
    expect(c.step(DT, { fire: false, firePressed: false }, true)).toBeNull();
    expect(c.step(DT, { fire: false, firePressed: false }, false)).toBe('swing');
  });
});
