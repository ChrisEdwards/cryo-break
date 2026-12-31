import { expect, it, vi } from 'vitest';
import { Rumble } from '../src/game/rumble';
import { felt } from '../src/game/quake';

const pad = () => ({ vibrationActuator: { playEffect: vi.fn(async (..._: unknown[]) => 'complete'), reset: vi.fn(async () => 'complete') } });
const last = (p: ReturnType<typeof pad>) => p.vibrationActuator.playEffect.mock.calls.at(-1)![1] as { duration: number; strongMagnitude: number; weakMagnitude: number };

it('gives each motor the strongest thing asked of it, and dies away to a stop', () => {
  const r = new Rumble(), p = pad();
  r.hit(1, 0.2, 0.3); r.hit(0.3, 0.8, 0.3); r.update(1 / 60, p);
  expect(last(p).strongMagnitude).toBe(1); expect(last(p).weakMagnitude).toBeCloseTo(0.8);
  for (let i = 0; i < 12; i++) r.update(1 / 60, p);
  expect(last(p).strongMagnitude).toBeLessThan(0.4);
  for (let i = 0; i < 12; i++) r.update(1 / 60, p);
  expect(p.vibrationActuator.reset).toHaveBeenCalledOnce();
});
it('does not flood the pad, but a blow never waits its turn', () => {
  const r = new Rumble(), p = pad();
  for (let i = 0; i < 60; i++) { r.hold('x', 0.2, 0.2); r.update(1 / 60, p); }
  const sent = p.vibrationActuator.playEffect.mock.calls.length; expect(sent).toBeLessThan(19); expect(last(p).duration).toBeLessThan(200);
  r.update(1 / 60, p); const before = p.vibrationActuator.playEffect.mock.calls.length; r.hit(1, 1, 0.2); r.update(1 / 60, p);
  expect(p.vibrationActuator.playEffect.mock.calls.length).toBe(before + 1);
});
it('lets go when nobody holds it, when paused, and when it is turned off', () => {
  const r = new Rumble(), p = pad();
  r.hold('x', 0.5, 0.5); for (let i = 0; i < 20; i++) r.update(1 / 60, p); expect(r.weak).toBe(0);
  r.hit(1, 1, 2); r.update(1 / 60, p); r.update(1 / 60, null); expect(p.vibrationActuator.reset).toHaveBeenCalled(); expect(r.strong).toBe(0);
  r.level = 0; const n = p.vibrationActuator.playEffect.mock.calls.length; r.update(1 / 60, p); r.update(0.2, p); expect(p.vibrationActuator.playEffect.mock.calls.length).toBe(n);
  expect(() => r.update(1 / 60, {})).not.toThrow();
});
it('a blow is felt less the further off it lands', () => { expect(felt(2, 1)).toBe(1); expect(felt(12, 1)).toBeLessThan(0.7); expect(felt(40, 1)).toBeCloseTo(0.08); });
