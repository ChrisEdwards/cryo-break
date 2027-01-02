import { afterEach, describe, expect, it, vi } from 'vitest';
import { Attendant } from '../src/game/attendant';
import { Player } from '../src/game/player';
import { arena, v } from './hydro-arena';

afterEach(() => vi.restoreAllMocks());
describe.each([25, 60, 144])('Attendant at %i fps', fps => {
  const dt = 1 / fps;
  async function setup(rail = true) {
    const a = await arena(), { g } = a;
    const pl = g.player = new Player(g);
    pl.init(v(0, 0.03, 0), 0); pl.damage = a.damage;
    const e = a.add(new Attendant(g), v(0, 0, -8));
    if (rail) e.rail = [v(0, 6, -8), v(0, 6, 4)];
    e.alerted = true;
    const until = (mode: string, seconds = 3) => a.run(seconds, () => e.mode === mode, dt);
    const hit = (amount = 10) => e.damage({ amount, kind: 'bolt', point: e.chest, dir: v(0, 0, -1) });
    return { ...a, pl, e, until, hit };
  }
  it('rides at 7 m/s, marks once, hits once, swipes twice and pauses', async () => {
    const { e, g, damage, until, run } = await setup();
    run(0.45, undefined, dt);
    expect(e.chest.y).toBeCloseTo(4.8);
    expect(e.pos.z).toBeCloseTo(-8 + g.time.now * 7);
    expect(until('tell')).toBe(true);
    const tell = g.time.now;
    expect(until('fall')).toBe(true);
    expect(g.time.now - tell).toBeCloseTo(0.8, 1);
    expect(until('walk')).toBe(true);
    expect(e.token).toBe(false);
    expect(damage.mock.calls.map(c => c[0])).toEqual([15]);
    expect(until('swipe')).toBe(true);
    expect(until('walk')).toBe(true);
    run(0.95, undefined, dt);
    expect(damage.mock.calls.map(c => c[0])).toEqual([15, 5, 5]);
  });
  it('leaves the marked spot dodgeable', async () => {
    const { pl, damage, until } = await setup();
    until('tell'); pl.teleport(v(4, 0.03, 0), 0);
    expect(until('walk')).toBe(true);
    expect(damage).not.toHaveBeenCalled();
  });
  it.each(['fire', 'freeze'])('falls harmlessly on %s during the warning', async why => {
    const { e, damage, until, hit } = await setup();
    expect(until('tell')).toBe(true);
    if (why === 'freeze') e.freeze();
    else { hit(); expect(e.mode).toBe('tell'); hit(); }
    expect(e.token).toBe(false);
    expect(until('stunned')).toBe(true);
    expect(e.pos.y).toBeLessThan(0.15);
    expect(damage).not.toHaveBeenCalled();
    if (why === 'freeze') { hit(20); expect(e.dead).toBe(true); }
  });
  it('returns after eight seconds on the deck and two quiet seconds', async () => {
    const { g, until, hit, run } = await setup();
    expect(until('walk')).toBe(true);
    run(7.5, undefined, dt); hit();
    const last = g.time.now;
    expect(until('climb')).toBe(true);
    expect(g.time.now - last).toBeGreaterThanOrEqual(2);
    const start = g.time.now;
    expect(until('ride')).toBe(true);
    expect(g.time.now - start).toBeCloseTo(1, 1);
  });
  it('interrupts the ascent on even a light hit', async () => {
    const { e, until, hit, run } = await setup();
    expect(until('climb', 13)).toBe(true);
    run(0.5, undefined, dt); hit(1);
    expect(e.mode).toBe('fall');
    expect(until('stunned')).toBe(true);
  });
  it('takes the short way round the seam', async () => {
    const { e, pl, run } = await setup(false);
    e.rail = [v(0, 6, -9), v(0, 6, 2), v(10, 6, 2), v(10, 6, -9), v(0, 6, -9)];
    pl.teleport(v(7, 0.03, -9), 0);
    run(0.6, undefined, dt);
    expect(e.pos.x).toBeGreaterThan(3);
    expect(e.pos.z).toBeCloseTo(-9);
  });
  it('follows waypoints and never climbs without a rail', async () => {
    const { e, pl, run } = await setup(false);
    e.chasePoint = from => from.z < -5 ? v(3, 0, -4) : pl.pos;
    run(0.6, undefined, dt); expect(e.pos.x).toBeGreaterThan(1);
    expect(run(12, () => e.mode === 'climb', dt)).toBe(false);
  });
  it('gets off a helmet and reaches the floor', async () => {
    const { e, pl, until, run } = await setup();
    until('tell'); pl.teleport(v(0, 0.03, e.pos.z), 0);
    run(2.6, undefined, dt);
    expect(e.pos.y).toBeLessThan(0.15);
  });
  it.each(['hold', 'stowed', 'warp', 'standDown', 'death'])('clears the warning on %s', async why => {
    const { e, physics, run, until, g } = await setup();
    until('tell');
    if (why === 'hold' || why === 'stowed') e[why] = true;
    if (why === 'standDown') e.standDown();
    if (why === 'warp') e.warp(e.home);
    if (why === 'death') e.destroy();
    if (why === 'standDown') e.update(dt, true);
    else run(dt, undefined, dt);
    expect(e.token).toBe(false);
    expect(g.scene.children.filter(o => o !== e.root && o.visible)).toHaveLength(0);
    if (e.dead) expect([...physics.owners.values()]).not.toContain(e);
  });
});
