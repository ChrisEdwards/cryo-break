import { afterEach, describe, expect, it, vi } from 'vitest';
import { Quaternion } from 'three';
import { Restraint } from '../src/game/control';
import { Player } from '../src/game/player';
import { Porter } from '../src/game/porter';
import { T } from '../src/tuning';
import { arena, v } from './hydro-arena';

afterEach(() => vi.restoreAllMocks());
describe.each([25, 60, 144])('Porter at %i fps', fps => {
  const dt = 1 / fps;
  async function setup(z = 0) {
    const a = await arena(), { g } = a;
    g.restraint = new Restraint();
    const pl = g.player = new Player(g);
    pl.init(v(0, 0.03, z), 0); pl.damage = a.damage;
    g.weapons.attacks = 0;
    const e = a.add(new Porter(g), v(0, 0, z - 9));
    e.alerted = true;
    const until = (mode: string, seconds = 3) => a.run(seconds, () => e.mode === mode, dt);
    return { ...a, pl, e, until };
  }
  it('locks aim, misses a sidestep and opens its back on the wall', async () => {
    const { physics, g, pl, damage, e, until } = await setup();
    physics.addStaticBox(v(0, 2, 4), v(6, 2, 0.2));
    expect(until('tell')).toBe(true);
    pl.teleport(v(3, 0.03, 0), 0);
    expect(until('charge')).toBe(true);
    expect(g.time.now).toBeCloseTo(0.9 + dt, 1);
    expect(until('stunned')).toBe(true);
    expect(damage).not.toHaveBeenCalled();
    expect(e.token).toBe(false);
    const at = g.time.now;
    e.damage({ point: e.chest.add(v(0, 0, -0.5)), dir: v(0, 0, 1), amount: 10, kind: 'bolt' });
    expect(e.hp).toBe(260 - T.porter.rear * 10);
    expect(until('walk')).toBe(true);
    expect(g.time.now - at).toBeCloseTo(1.5, 1);
  });
  it('hits low cover even when the chest clears it', async () => {
    const { physics, pl, until } = await setup();
    physics.addStaticBox(v(0, 0.18, 4), v(3, 0.18, 0.2));
    expect(until('charge')).toBe(true);
    pl.teleport(v(3, 0.03, 0), 0);
    expect(until('stunned')).toBe(true);
  });
  it('carries once and leaves move free for the next four seconds', async () => {
    const { g, damage, pl, until, run } = await setup();
    expect(until('pin')).toBe(true);
    expect(g.restraint.allows('move')).toBe(false);
    expect(g.restraint.allows('act')).toBe(true);
    expect(until('walk')).toBe(true);
    expect(pl.pos.z).toBeCloseTo(3, 1);
    run(3.9, undefined, dt);
    expect(g.restraint.allows('move')).toBe(true);
    expect(damage).toHaveBeenCalledTimes(1);
  });
  it.each(['fire', 'swing', 'freeze', 'death', 'warp', 'standDown', 'hold', 'stowed'])('releases on %s', async why => {
    const { g, e, until, run, physics } = await setup();
    expect(until('pin')).toBe(true);
    if (why === 'fire') g.weapons.attacks++;
    if (why === 'swing') e.damage({ amount: 10, point: e.chest, dir: v(0, 0, -1), kind: 'melee' });
    if (why === 'freeze') e.freeze();
    if (why === 'death') e.destroy();
    if (why === 'warp') e.warp(e.home);
    if (why === 'standDown') e.standDown();
    if (why === 'hold' || why === 'stowed') e[why] = true;
    run(dt, undefined, dt);
    expect(g.restraint.allows('move')).toBe(true);
    expect(e.token).toBe(false);
    if (why === 'death') expect([...physics.owners.values()]).not.toContain(e);
  });
  it('brakes at the end of a deck after a miss', async () => {
    const { e, pl, until } = await setup(38);
    expect(until('charge')).toBe(true);
    pl.teleport(v(3, 0.03, 38), 0);
    expect(until('walk')).toBe(true);
    expect(e.pos.z).toBeGreaterThan(38);
    expect(e.pos.z).toBeLessThan(39.5);
  });
  it.each(['wall', 'edge'])('stops carrying before a %s', async obstacle => {
    const { pl, physics, until } = await setup(38);
    if (obstacle === 'wall') physics.addStaticBox(v(0, 1, 39.9), v(2, 1, 0.1));
    expect(until('pin')).toBe(true);
    expect(until('walk')).toBe(true);
    expect(pl.pos.z).toBeLessThan(obstacle === 'wall' ? 38.5 : 39.01);
  });
  it('follows the ramp waypoint to an upper deck', async () => {
    const { pl, physics, e, until } = await setup();
    const rise = Math.tan(Math.PI / 9) * 10;
    physics.addStaticBox(v(0, rise / 2 - 0.105, 0), v(2, 0.1, 5.33), new Quaternion().setFromAxisAngle(v(1, 0, 0), -Math.PI / 9));
    physics.addStaticBox(v(0, rise - 0.2, 9), v(4, 0.2, 4));
    pl.teleport(v(0, rise + 0.03, 11), 0);
    e.chasePoint = from => from.z < 5.5 ? v(0, rise, 6.5) : pl.pos;
    expect(until('tell', 7)).toBe(true);
    expect(e.pos.y).toBeCloseTo(rise, 0);
  });
});
