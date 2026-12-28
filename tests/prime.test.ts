import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Prime } from '../src/game/prime';
import type { DamageInfo } from '../src/game/enemies';
import { T } from '../src/tuning';
import { arena, v } from './hydro-arena';

async function fight() {
  const a = await arena(), phases: number[] = [];
  const g = a.g as unknown as Record<string, any>;
  Object.assign(g, { canisters: [], spawnEnemy: () => {}, dropCanister: () => {}, hitstop: () => {}, onBossPhase: (_: unknown, n: number) => phases.push(n), difficulty: 'veteran' });
  g.hud.sticker = () => {}; g.fx.iceMat = new THREE.MeshPhysicalMaterial();
  a.g.player.pos.set(0, 0, 3.4);
  const e = a.add(new Prime(a.g), v(0, 0, 0)); e.alert(); a.run(0.2);
  /** as Weapons.meleeHit and a bullet do it */
  const hit = (kind: DamageInfo['kind'], amount: number) => {
    const cold = kind === 'charged' && e.takesCold;
    e.damage({ kind, amount, dir: v(0, 0, -1), point: e.chest.add(v(0, 0, 1.3)) });
    if (cold && !e.dead) e.freeze();
  };
  const up = () => e.segs.filter((s) => s.hp > 0).length;
  /** wait until it can be frozen again */
  const spent = () => { for (let t = 0; t < 12 && !e.takesCold; t += 0.1) { a.run(0.1); } };
  return { ...a, e, hit, up, spent, phases, health: () => e.hp / e.maxHp };
}

describe('Bulwark Prime', () => {
  it('spends a charged hit on one shield segment, and never freezes behind them', async () => {
    const { e, hit, up } = await fight();
    expect(e.chargedDoes).toBe('SMASH');
    for (const left of [2, 1, 0]) { hit('charged', 80); expect(up()).toBe(left); expect(e.frozen).toBeLessThanOrEqual(0); }
    expect(e.hp).toBe(e.maxHp); expect(e.chargedDoes).toBe('FREEZE');
    hit('charged', 80); expect(e.frozen).toBeGreaterThan(0);
  });
  it('takes three earned shatters: a third of its health, a layer of armour and a throw each', async () => {
    const { e, hit, spent, phases, health, impulse, damage, shattered } = await fight();
    for (let i = 0; i < 3; i++) hit('charged', 80);
    const hidden = () => { let n = 0; e.root.traverse((o) => { if (o.userData.plate && !o.visible) n++; }); return n; };
    let off = 0;
    for (const layer of [1, 2]) {
      hit('charged', 80); expect(e.frozen).toBeGreaterThan(0);
      const before = health(); impulse.mockClear(); damage.mockClear();
      hit('melee', 40);
      expect(before - health()).toBeGreaterThan(0.16); expect(before - health()).toBeLessThan(0.34);
      expect(e.lost).toBe(layer); expect(hidden()).toBeGreaterThan(off); off = hidden();
      expect(impulse).toHaveBeenCalledOnce(); expect(damage).not.toHaveBeenCalled();
      hit('charged', 80); expect(e.frozen, 'the same swing must not freeze it again').toBeLessThanOrEqual(0);
      spent(); expect(e.takesCold).toBe(true);
    }
    expect(phases).toEqual([2, 3]);
    hit('charged', 80); hit('melee', 40);
    expect(e.dead).toBe(true); expect(shattered).toEqual([e]);
  });
  it('comes straight at you, faster, each time its armour goes', async () => {
    const { e, hit, run } = await fight();
    for (let i = 0; i < 4; i++) hit('charged', 80);
    const slow = [e.walkSpeed, e.chargeSpeed];
    hit('melee', 40);
    let rushed = false; run(T.prime.reel + 1.2, () => { rushed ||= e.mode === 'charge'; });
    expect(rushed).toBe(true); expect(e.walkSpeed).toBeGreaterThan(slow[0]!); expect(e.chargeSpeed).toBeGreaterThan(slow[1]!);
  });
  it('goes through every phase on gunfire alone, even one enormous hit at a time', async () => {
    const { e, hit, run, phases, killed } = await fight();
    for (const s of e.segs.keys()) e.segmentHit(s, { kind: 'bolt', amount: 999, dir: v(0, 0, -1), point: v(0, 2, 1) });
    for (let i = 0; i < 3; i++) { expect(e.dead).toBe(false); hit('blast', 9999); run(0.1); }
    expect(phases).toEqual([2, 3]); expect(killed).toEqual([e]);
  });
  it('freezes to one canister with its shields up, and lighter fire cracks the ice open in time', async () => {
    const { e, hit, up } = await fight();
    e.applyFrost(55); e.applyFrost(55); expect(e.frozen).toBeLessThanOrEqual(0); // flying ice from a broken neighbour is not enough
    e.applyFrost(200); expect(e.frozen).toBeGreaterThan(0); expect(up()).toBe(3);
    hit('bolt', 11); expect(e.lost).toBe(0);
    for (let i = 0; i < 12; i++) hit('bolt', 11);
    expect(e.lost).toBe(1); expect(up()).toBe(3);
  });
  it('hides its reactor until the breastplate is off', async () => {
    const { e, hit, spent } = await fight();
    const core = e.root.getObjectByName('reactorCore')!; expect(core.visible).toBe(false);
    for (let i = 0; i < 4; i++) hit('charged', 80);
    hit('melee', 40); expect(core.visible).toBe(false); spent();
    hit('charged', 80); hit('melee', 40); expect(core.visible).toBe(true);
  });
});
