import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Eel, FIRST_LOOSE } from '../src/game/eel';
import { Q_SHOT_PLAYER, Q_WORLD } from '../src/game/physics';
import { EEL } from '../src/render/robots-hydro';
import { T } from '../src/tuning';
import { arena, v } from './hydro-arena';

const K = T.eel;
type Arena = Awaited<ReturnType<typeof arena>>;
/** centre to centre along the body, and the sharpest bend */
function shape(eel: Eel) {
  const at = eel.motion.at.slice(0, eel.length), gaps = at.slice(1).map((p, i) => p.distanceTo(at[i]!));
  const bends = at.slice(2).map((p, i) => p.clone().sub(at[i + 1]!).angleTo(at[i + 1]!.clone().sub(at[i]!)));
  return { least: Math.min(...gaps), most: Math.max(...gaps), bend: Math.max(...bends) };
}
const bite = (eel: Eel, link: number, amount: number, kind: 'bolt' | 'melee' = 'bolt') =>
  eel.damage({ amount, point: eel.motion.at[link]!.clone(), dir: v(1, 0, 0), kind });

describe('Eel', () => {
  let a: Arena;
  beforeEach(async () => { a = await arena(); });
  afterEach(() => { vi.restoreAllMocks(); a.physics.world.free(); });
  const hunting = (at = v(0, 0, -7)) => { const eel = a.add(new Eel(a.g), at); eel.alerted = true; return eel; };

  it('never pulls apart or folds on itself, hunting, rearing or striking, at any frame rate', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 25]) {
      const eel = hunting();
      const seen = new Set<string>();
      a.run(9, () => {
        seen.add(eel.mode);
        const { least, most, bend } = shape(eel);
        expect(least, eel.mode).toBeGreaterThan(EEL.pitch * 0.6);
        expect(most, eel.mode).toBeLessThan(EEL.pitch * 1.45);
        expect(bend, eel.mode).toBeLessThan(1.35);
        for (const p of eel.motion.at) { expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); expect(p.y).toBeGreaterThan(0.2); }
      }, dt);
      expect([...seen], `at ${Math.round(1 / dt)} fps`).toEqual(expect.arrayContaining(['hunt', 'rear', 'strike', 'recover']));
      eel.destroy(); a.g.enemies.length = 0;
    }
  }, 30_000);

  it('warns, commits, and bites a player who stands still once', () => {
    const eel = hunting(v(0, 0, -4)); eel.cooldown = 0;
    expect(a.run(4, () => eel.mode === 'rear')).toBe(true);
    let warned = 0, top = 0;
    a.run(2, () => { if (eel.mode === 'rear') { warned += 1 / 60; top = Math.max(top, eel.chest.y); } return eel.mode === 'recover'; });
    expect(warned).toBeGreaterThan(K.rearTime - 0.05);
    expect(top).toBeGreaterThan(1.5); // it looms over you
    expect(a.damage).toHaveBeenCalledTimes(1);
    expect(a.damage.mock.calls[0]![0]).toBe(K.strikeDamage);
  });

  it('misses a player who steps aside after it commits', () => {
    const eel = hunting(v(0, 0, -5)); eel.cooldown = 0;
    a.run(4, () => eel.mode === 'rear');
    const from = eel.chest.sub(a.g.player.pos).setY(0).normalize(), side = v(-from.z, 0, from.x);
    let t = 0;
    a.run(2, () => { t += 1 / 60; if (t > K.commitAt) a.g.player.pos.addScaledVector(side, T.player.speed / 60); return eel.mode === 'recover'; });
    expect(a.damage).not.toHaveBeenCalled();
  });

  it('catches a player who only circles, and hardly ever one who turns back as it lunges', () => {
    for (const turnsBack of [false, true]) {
      const player = a.g.player, R = 6.6, eel = hunting(v(-4, 0, 0));
      let dir = 1, was = '', strikes = 0;
      a.damage.mockClear();
      player.pos.set(R, 0, 0);
      a.run(40, () => {
        if (eel.mode !== was) { if (eel.mode === 'strike') { strikes++; if (turnsBack) dir = -dir; } was = eel.mode; }
        const angle = Math.atan2(player.pos.z, player.pos.x) + (dir * T.player.speed) / R / 60, to = v(Math.cos(angle) * R, 0, Math.sin(angle) * R);
        player.vel.copy(to).sub(player.pos).multiplyScalar(60); player.pos.copy(to);
      });
      const hits = a.damage.mock.calls.length;
      expect(strikes).toBeGreaterThan(4);
      if (turnsBack) expect(hits).toBeLessThan(strikes * 0.35); else expect(hits).toBeGreaterThan((strikes - 1) * 0.4);
      eel.destroy(); a.g.enemies.length = 0; player.pos.set(0, 0, 0); player.vel.set(0, 0, 0);
    }
  }, 30_000);

  it('is hurt more down the throat, and enough of it breaks the strike', () => {
    const eel = hunting(v(0, 0, -4)); eel.cooldown = 0;
    a.run(4, () => eel.mode === 'rear');
    a.run(1, () => eel.motion.jaw > 0.6);
    const before = eel.hp;
    bite(eel, 0, 10);
    expect(before - eel.hp).toBeCloseTo(10 * K.mawWeak);
    bite(eel, 0, K.breakStagger);
    expect(eel.mode).toBe('recover');
    a.run(0.5);
    expect(a.damage).not.toHaveBeenCalled();
  });

  it('loses everything behind a link that gives way, and fights on', () => {
    const eel = hunting();
    a.run(0.5);
    const tail = eel.motion.at[EEL.links - 1]!.clone();
    bite(eel, FIRST_LOOSE, K.segmentHp + 1);
    expect(eel.length).toBe(FIRST_LOOSE);
    expect(eel.parts).toHaveLength(FIRST_LOOSE);
    expect(a.broke.sort((x, y) => x - y)).toEqual(Array.from({ length: EEL.links - FIRST_LOOSE }, (_, i) => i + FIRST_LOOSE));
    expect(eel.dead).toBe(false);
    a.physics.step();
    const hit = a.physics.ray(tail.clone().setY(3), v(0, -1, 0), 4, Q_SHOT_PLAYER);
    expect(a.physics.owners.get(hit!.collider.handle)).not.toBe(eel);
    // the neck never comes off
    bite(eel, 2, K.segmentHp + 1);
    expect(eel.length).toBe(FIRST_LOOSE);
    a.run(3);
    expect(eel.dead).toBe(false);
  });

  it('locks rigid, thaws into a daze, or shatters outward from the blow', () => {
    const eel = hunting(v(0, 0, -4)); eel.cooldown = 0;
    a.run(4, () => eel.mode === 'rear' && eel.motion.rear > 0.8);
    eel.freeze();
    const held = eel.motion.at.map((p) => p.clone());
    a.run(1);
    eel.motion.at.forEach((p, i) => expect(p.distanceTo(held[i]!)).toBeLessThan(1e-6));
    a.run(T.combat.frozenTime, () => eel.frozen <= 0);
    a.run(0.05);
    expect(eel.mode).toBe('recover');
    eel.freeze();
    bite(eel, 4, 50, 'melee');
    expect(a.shattered).toEqual([eel]);
    a.run(1);
    expect(a.broke).toHaveLength(EEL.links);
    expect(a.broke[0]).toBe(4);
    const from = a.broke.map((i) => Math.abs(i - 4));
    expect(from).toEqual([...from].sort((x, y) => x - y));
    // never exactly nothing: a zero-length normal is NaN, and bloom turns that into a black screen
    for (const link of eel.rig.links) expect(link.scale.x).toBeGreaterThan(0);
  });

  it('comes out of a pipe onto the floor, then has its own mind', () => {
    const eel = a.add(new Eel(a.g), v(0, 0, -9));
    const path = [v(0, -5, -15), v(0, -1, -15), v(0, 0.88, -13.5), v(0, 0.88, -10), v(0, 0.88, -9), v(0, 0.4, -8), v(0, EEL.ride, -7), v(0, EEL.ride, -5.5)];
    eel.lurk(path, v(0, 0.88, -9), 0.7);
    a.run(1);
    expect(eel.stowed && eel.inPipe).toBe(true);
    expect(eel.chest.z).toBeLessThan(-9.4);
    const out = vi.fn();
    eel.emerge(out);
    a.run(4, () => { const { least, most } = shape(eel); expect(least).toBeGreaterThan(EEL.pitch * 0.7); expect(most).toBeLessThan(EEL.pitch * 1.3); return !eel.inPipe; });
    expect(out).toHaveBeenCalledOnce();
    expect(eel.pos.y).toBeCloseTo(0, 0);
    // frozen half way out it stays where it is
    const second = a.add(new Eel(a.g), v(0, 0, -9));
    second.lurk(path, v(0, 0.88, -9), 0.7); second.emerge();
    a.run(0.4); second.freeze();
    const at = second.chest;
    a.run(0.8);
    expect(second.chest.distanceTo(at)).toBeLessThan(1e-6);
    a.run(T.combat.frozenTime + 4, () => !second.inPipe);
    expect(second.inPipe).toBe(false);
  });

  it('spits at a player it cannot climb to', () => {
    const eel = hunting(v(0, 0, -9)); eel.cooldown = 0;
    a.g.player.pos.set(0, 4, 0);
    a.run(5, () => a.orbs.mock.calls.length >= K.spitShots);
    expect(a.orbs).toHaveBeenCalledTimes(K.spitShots);
  });

  it('dies without leaving a collider behind', () => {
    const eel = hunting(), before = a.physics.world.colliders.len();
    a.run(0.3);
    eel.destroy();
    expect(a.physics.world.colliders.len()).toBe(before - 1 - EEL.links);
    expect(a.physics.ray(v(0, 1, 5), v(0, 0, -1), 20, Q_WORLD)).toBeNull();
  });
});
