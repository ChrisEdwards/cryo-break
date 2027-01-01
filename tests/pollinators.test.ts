import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flock, makeDrone, type FlockField } from '../src/game/flock';
import { Pollinators } from '../src/game/pollinators';
import { T } from '../src/tuning';
import { arena, v } from './hydro-arena';

const K = T.pollinators;

describe('a flock', () => {
  const field = (extra: Partial<FlockField> = {}): FlockField => ({ centre: v(0, 3, 0), drift: v(0, 0, 0), axis: v(0, 1, 0), radius: 0.72, swirl: 4.1, ...extra });
  const drones = () => Array.from({ length: K.size }, (_, i) => makeDrone(v(Math.cos(i) * 0.8, 3 + (i % 3) * 0.1, Math.sin(i) * 0.8)));

  it('stays one clump without bunching to a point, at any frame rate', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 25]) {
      const all = drones(), f = field();
      let near = 0, steps = 0;
      for (let t = 0; t < 8; t += dt) {
        f.centre.set(Math.cos(t) * 4, 3, Math.sin(t) * 4); f.drift.set(-Math.sin(t) * 4, 0, Math.cos(t) * 4);
        flock(all, f, dt);
        if (t < 2) continue;
        for (const b of all) expect(b.p.distanceTo(f.centre)).toBeLessThan(2.6);
        steps++;
        near += all.reduce((sum, b) => sum + Math.min(...all.filter((o) => o !== b).map((o) => o.p.distanceTo(b.p))), 0) / all.length;
      }
      expect(near / steps).toBeGreaterThan(0.2);
    }
  });

  it('parts round a column, more often than not on both sides, and never goes into it', () => {
    const R = 0.5;
    let parted = 0;
    for (let go = 0; go < 24; go++) {
      const all = drones(), f = field({
        solid: (from, dir, reach) => {
          // a column at the origin
          const b = from.x * dir.x + from.z * dir.z, flat = dir.x ** 2 + dir.z ** 2, c = from.x ** 2 + from.z ** 2 - R * R, disc = b * b - flat * c;
          if (disc < 0 || flat < 1e-6) return null;
          const d = (-b - Math.sqrt(disc)) / flat;
          return d < 0 || d > reach ? null : { d, n: v(from.x + dir.x * d, 0, from.z + dir.z * d).normalize() };
        },
      });
      for (const b of all) b.p.z += 5;
      let left = 0, right = 0;
      for (let t = 0; t < 3; t += 1 / 60) {
        f.centre.set(0, 3, 5 - t * 4); f.drift.set(0, 0, -4);
        flock(all, f, 1 / 60);
        for (const b of all) {
          expect(Math.hypot(b.p.x, b.p.z)).toBeGreaterThan(R * 0.95);
          if (Math.abs(b.p.z) < 0.4) { if (b.p.x < 0) left++; else right++; }
        }
      }
      if (left && right) parted++;
    }
    expect(parted).toBeGreaterThan(10); // (of 24 random goes; 6 of 12 came up once)
  });
});

describe('Pollinators', () => {
  let a: Awaited<ReturnType<typeof arena>>;
  beforeEach(async () => { a = await arena(); });
  afterEach(() => { vi.restoreAllMocks(); a.physics.world.free(); });
  const clump = (at = v(0, 2.4, -5)) => { const e = a.add(new Pollinators(a.g), at); e.alerted = true; return e; };
  const hit = (e: Pollinators, kind: 'bolt' | 'pellet' | 'melee' | 'blast' | 'lance', amount: number) =>
    e.damage({ amount, point: e.drones.find((b) => b.alive)!.p.clone(), dir: v(0, 0, -1), kind });

  it('gathers in a ring first, then stings a still player a few times and no more', () => {
    const e = clump(); e.cooldown = 0;
    expect(a.run(4, () => e.mode === 'gather')).toBe(true);
    expect(a.damage).not.toHaveBeenCalled();
    let warned = 0;
    a.run(2, () => { warned += 1 / 60; return e.mode === 'dive'; });
    expect(warned).toBeGreaterThan(K.gather - 0.05);
    expect(a.damage).not.toHaveBeenCalled();
    a.run(3, () => e.mode === 'mill');
    expect(a.damage.mock.calls.length).toBeGreaterThan(1);
    expect(a.damage.mock.calls.length).toBeLessThanOrEqual(K.stingMost);
    expect(e.token).toBe(false);
  });

  it('pours past a player who keeps moving', () => {
    const e = clump(); e.cooldown = 0;
    a.run(6, () => e.mode === 'dive');
    const away = e.pos.clone().sub(a.g.player.pos).setY(0).normalize(), side = v(-away.z, 0, away.x);
    a.run(3, () => { a.g.player.pos.addScaledVector(side, T.player.speed / 60); return e.mode === 'mill'; });
    expect(a.damage.mock.calls.length).toBeLessThanOrEqual(1);
  });

  it('loses a drone or two to a bolt, most of itself to a blast, and gives up when few are left', () => {
    const e = clump(); a.run(1);
    hit(e, 'bolt', 12);
    expect(e.live).toBeGreaterThanOrEqual(K.size - 2); expect(e.live).toBeLessThan(K.size);
    const before = e.live;
    hit(e, 'pellet', 7);
    expect(e.live).toBe(before - 1);
    for (let i = 0; i < K.size && !e.dead; i++) hit(e, 'pellet', 7);
    expect(a.killed).toEqual([e]);
    const other = clump(); a.run(1);
    hit(other, 'blast', 60);
    expect(other.dead || other.live < K.size / 2).toBe(true);
  });

  it('drops like hail when frozen, lies still, and gets up again', () => {
    const e = clump(); a.run(1);
    a.g.player.pos.set(20, 0, 20);
    e.freeze();
    a.run(2);
    for (const b of e.drones) { expect(b.rest).toBe(true); expect(b.p.y).toBeLessThan(0.2); expect(b.p.y).toBeGreaterThan(0); }
    a.run(T.combat.frozenTime + 1.5);
    expect(e.live).toBe(K.size);
    for (const b of e.drones) { expect(['fly', 'ring', 'dive']).toContain(b.mode); expect(b.p.y).toBeGreaterThan(0.2); }
  });

  it('breaks as one Cryo-Break to a blow, or underfoot', () => {
    const e = clump(); a.run(1); e.freeze(); a.run(1.5);
    hit(e, 'melee', 40);
    expect(a.shattered).toEqual([e]);
    const other = clump(v(6, 2.4, 0)); a.run(1); other.freeze(); a.run(1.5);
    expect(other.dead).toBe(false);
    a.g.player.pos.copy(other.drones[0]!.p).y = 0;
    a.run(0.1);
    expect(a.shattered).toEqual([e, other]);
  });

  it('comes round a wall to a player it has lost sight of', () => {
    a.physics.addStaticBox(v(0, 4, -3), v(6, 4, 0.3)); // too high to climb over
    a.physics.step();
    const e = clump(v(0, 2.4, -6));
    expect(e.canSee()).toBe(false);
    expect(a.run(14, () => e.canSee())).toBe(true);
  });

  it('goes round bars it can see a player through, and brings its drones', () => {
    for (let x = -9; x <= 9; x += 0.5) a.physics.addStaticBox(v(x, 4, -8), v(0.06, 4, 0.06));
    a.physics.addStaticBox(v(0, 8.2, -8), v(9.2, 0.2, 6));
    for (const x of [-9.2, 9.2]) a.physics.addStaticBox(v(x, 4, -11), v(0.2, 4, 3));
    a.physics.step();
    a.g.player.pos.set(0, 0, 12);
    const e = clump(v(0, 2.4, -12));
    expect(a.run(90, () => e.chest.z > -5)).toBe(true);
  });

  it.each(['ring', 'frozen'])('never leaves a drone on the far side of a wall: %s', (how) => {
    // its back to a wall, as in a corner of the nursery
    a.physics.addStaticBox(v(0, 4, -6), v(12, 4, 0.1)); a.physics.step();
    a.g.player.pos.set(0, 0, 0);
    for (let go = 0; go < 6; go++) {
      const e = clump(v(go - 3, 2.2, -5.4)); e.cooldown = 0;
      a.run(how === 'ring' ? 5 : 1, () => { for (const b of e.drones) expect(b.p.z, b.mode).toBeGreaterThan(-5.95); });
      if (how === 'frozen') { for (const b of e.drones) b.v.z -= 9; e.freeze(); a.run(3, () => { for (const b of e.drones) expect(b.p.z, b.mode).toBeGreaterThan(-5.95); }); }
      e.destroy(); a.g.enemies.length = 0;
    }
  });

  it('sleeps on its roost until woken, or shot', () => {
    const spots = Array.from({ length: 10 }, (_, i) => v(i * 0.5 - 6, 0.95, -4));
    const e = a.add(new Pollinators(a.g), spots[4]!.clone());
    e.roost(spots);
    a.run(2);
    expect(e.live).toBe(10);
    e.drones.forEach((b, i) => expect(b.p.distanceTo(spots[i]!)).toBeLessThan(0.2));
    e.wake(); a.run(0.1);
    expect(e.drones.some((b) => b.mode === 'perch') && e.drones.some((b) => b.mode === 'fly')).toBe(true);
    a.run(2);
    expect(e.drones.some((b) => b.mode === 'perch')).toBe(false);
    const shot = a.add(new Pollinators(a.g), spots[4]!.clone());
    shot.roost(spots); hit(shot, 'pellet', 7);
    expect(shot.roosting).toBe(false);
  });
});
