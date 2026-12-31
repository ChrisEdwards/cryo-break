import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Prime } from '../src/game/prime';
import type { LineOpts } from '../src/game/dialogue';
import { COACH, PrimeCoach } from '../src/levels/wake-cycle/prime-coach';
import { arena, v } from './hydro-arena';

async function lesson() {
  const a = await arena(), g = a.g as unknown as Record<string, any>;
  const canister = (x: number, z: number) => { const c = { pos: v(x, 0.6, z), dead: false, collider: null }; g.canisters.push(c); return c; };
  Object.assign(g, { canisters: [], spawnEnemy: () => {}, dropCanister: vi.fn(), hitstop: () => {}, onBossPhase: () => {}, difficulty: 'veteran', script: {} });
  g.hud.sticker = () => {}; g.fx.iceMat = new THREE.MeshPhysicalMaterial();
  // the lines that would be heard, each said once
  const said: string[] = []; g.say = (_: string, text: string, o: LineOpts = {}) => { if (!said.includes(text) && (o.valid?.() ?? true)) said.push(text); };
  g.player.pos.set(0, 0, 9); g.player.forward = () => v(0, 0, -1); g.player.eye = () => v(0, 1.7, 9);
  const e = a.add(new Prime(a.g), v(0, 0, 0)), coach = new PrimeCoach(a.g, e);
  const wait = (s: number) => { for (let t = 0; t < s; t += 0.05) coach.update(0.05); };
  const heard = (re: RegExp) => said.some((t) => re.test(t));
  return { e, g, wait, heard, canister, smash: () => e.segmentHit(e.segs.findIndex((s) => s.hp > 0), { kind: 'charged', amount: 80, dir: v(0, 0, -1), point: e.chest }) };
}

describe('SPARK teaches the Prime fight', () => {
  it('names the wrench at once, then how to charge it, then coolant, and sends a canister if there is none', async () => {
    const { wait, heard, g } = await lesson();
    expect(heard(/charged wrench breaks/)).toBe(true); expect(heard(/Coolant freezes/)).toBe(false);
    wait(COACH.coolant + 0.2); expect(heard(/Coolant freezes/)).toBe(true); expect(g.dropCanister).toHaveBeenCalledOnce();
    expect(heard(/until the wrench locks/)).toBe(false); wait(COACH.charge - COACH.coolant); expect(heard(/until the wrench locks/)).toBe(true);
  });
  it('says nothing about what you have done already', async () => {
    const { e, wait, heard, smash, canister, g } = await lesson();
    smash(); e.applyFrost(200); expect(e.frozen).toBeGreaterThan(0); expect(e.cooled).toBe(true); expect(e.smashed).toBe(1);
    e.frozen = 0; canister(2, 1); wait(COACH.charge + 5);
    expect(heard(/until the wrench locks|Coolant freezes|right beside it/)).toBe(false); expect(g.dropCanister).not.toHaveBeenCalled();
  });
  it('points at a canister only when it is beside it and in front of you', async () => {
    const { wait, heard, canister, g } = await lesson();
    const far = canister(12, 0); wait(COACH.coolant + 1); expect(g.dropCanister).not.toHaveBeenCalled(); expect(heard(/right beside it/)).toBe(false);
    far.dead = true; canister(2, 1); g.player.forward = () => v(0, 0, 1); wait(1); expect(heard(/right beside it/)).toBe(false);
    g.player.forward = () => v(0, 0, -1); wait(1); expect(heard(/right beside it/)).toBe(true);
  });
});
