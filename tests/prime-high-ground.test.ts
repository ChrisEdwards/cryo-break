import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Prime } from '../src/game/prime';
import { G_ENEMY } from '../src/game/physics';
import { Arc, findPerch } from '../src/game/leap-plan';
import { compression } from '../src/game/biped-leap';
import { T } from '../src/tuning';
import { arena, v } from './hydro-arena';

const H = T.prime.high, DECK = 6;
/** a hall like the atrium's: a walk 3 m wide at 6 m along the +x wall, with a rail */
async function hall(player = v(18.2, DECK, 0), from = v(8, 0, 0)) {
  const a = await arena();
  a.physics.addStaticBox(v(18.5, 5.85, 0), v(1.5, 0.15, 25)); a.physics.addStaticBox(v(17, 6.52, 0), v(0.08, 0.53, 25)); a.physics.addStaticBox(v(20.5, 8, 0), v(0.5, 8, 25));
  const g = a.g as unknown as Record<string, any>;
  Object.assign(g, { canisters: [], spawnEnemy: () => {}, dropCanister: () => {}, hitstop: () => {}, onBossPhase: () => {}, difficulty: 'veteran' });
  g.hud.sticker = () => {}; g.fx.iceMat = new THREE.MeshPhysicalMaterial(); g.say = vi.fn();
  g.player.pos.copy(player); g.player.grounded = true; g.player.dead = false;
  const e = a.add(new Prime(a.g), from); e.alert(); e.shieldsUp;
  const until = (what: () => boolean, max = 15, each?: () => void, dt?: number) => { let t = 0; a.run(max, () => { t += dt ?? 1 / 60; each?.(); return what(); }, dt); return t; };
  return { ...a, e, pl: g.player as { pos: THREE.Vector3; vel: THREE.Vector3; grounded: boolean }, say: g.say, until, stage: () => e.high.act && `${e.high.act.move} ${e.high.act.stage}` };
}
const joints = (e: Prime) => { const b = e.biped; return [...b.legs, ...b.joints.flatMap((j) => [j.knee, j.ankle]), b.torso, ...b.arms.flatMap((x) => [x.shoulder, x.elbow])]; };
const soles = (e: Prime) => { e.root.updateWorldMatrix(true, true); return e.biped.joints.map((j) => j.ankle.localToWorld(v(0, -0.1, 0))); };

describe('Prime against a player on a walk', () => {
  it('finds a landing square to the edge, clear of the rail and the wall', async () => {
    const { physics } = await hall();
    const p = findPerch(physics, v(19.2, DECK, 3), { height: 5.4, heel: 1.2, front: 1.3, tuck: 0.8 })!;
    expect(p.drop.x).toBeLessThan(-0.998); expect(p.at.y).toBeCloseTo(DECK, 2); expect(p.at.x).toBeGreaterThan(18.1); expect(p.at.x).toBeLessThan(18.6); expect(p.at.z).toBeCloseTo(3, 0);
    expect(findPerch(physics, v(0, 0, 0), { height: 5.4, heel: 1.2, front: 1.3, tuck: 0.8 })).toBeNull();
  });
  it('waits, warns, leaps up, throws a player who stands still over the rail, and comes back down', async () => {
    const { e, damage, impulse, until, stage, say, physics } = await hall();
    const began = until(() => stage() === 'leap gather'); expect(began).toBeGreaterThan(H.grace[0]! - 0.1); expect(began).toBeLessThan(H.grace[0]! + 1.5);
    expect(say.mock.calls.some((c: string[]) => /coming up/.test(c[1]!))).toBe(true);
    const warned = until(() => stage() === 'leap land'); expect(warned, 'time to get out of the way').toBeGreaterThan(1.6);
    expect(damage).toHaveBeenCalledOnce(); expect(damage.mock.calls[0]![0]).toBe(H.damage); expect(impulse.mock.calls.at(-1)![0].x).toBeLessThan(0);
    expect(e.pos.y).toBeCloseTo(DECK, 1);
    a_down(e, until); expect(e.pos.y).toBeLessThan(0.2); expect(e.pos.x).toBeLessThan(16);
    expect(e.collider.collisionGroups() >>> 0).toBe(G_ENEMY >>> 0); expect(physics.embedded(e.pos.clone().setY(e.pos.y + 0.05), e.halfH, e.radius, G_ENEMY & 1 | 0xffff0000, e.collider)).toBe(false);
  });
  it('misses a player who changes direction, and is left open through its shields', async () => {
    const { e, pl, damage, until, stage } = await hall();
    until(() => stage() === 'leap gather'); until(() => e.high.airborne);
    until(() => stage() === 'leap land', 5, () => { pl.vel.set(0, 0, 9); pl.pos.z += 9 / 60; });
    expect(damage).not.toHaveBeenCalled(); expect(e.high.dazed).toBe(true); expect(e.shieldsUp).toBe(true);
    const hp = e.hp, back = e.chest.addScaledVector(e.forward(), -1.3);
    e.damage({ kind: 'bolt', amount: 10, dir: e.forward(), point: back }); expect(hp - e.hp).toBeCloseTo(20, 1);
  });
  it('punches the walk from below when it is right under you', async () => {
    const { e, damage, until, stage } = await hall(v(18.5, DECK, 0), v(17.8, 0, 0.5));
    until(() => stage()?.startsWith('punch') ?? false, 6); expect(stage()).toBe('punch gather');
    let high = 0; until(() => !e.high.act, 3, () => { e.root.updateWorldMatrix(true, true); high = Math.max(high, ...e.biped.arms.map((x) => x.elbow.localToWorld(v(0, -0.655, 0)).y)); });
    expect(damage).toHaveBeenCalledOnce(); expect(high, 'its knuckles meet the underside').toBeGreaterThan(5.55); expect(high).toBeLessThan(5.85);
  });
  it('gives up the leap if you drop down before it commits', async () => {
    const { e, pl, until, stage, run } = await hall();
    until(() => stage() === 'leap gather'); pl.pos.set(12, 0, 6); run(0.5);
    expect(e.high.airborne).toBe(false); expect(e.high.act).toBeNull(); expect(e.pos.y).toBeLessThan(0.2);
  });
  it('frozen in the air it drops into the hall, shatters, and loses a layer without hurting anyone', async () => {
    const { e, damage, until, run } = await hall();
    until(() => e.high.airborne); run(0.45); const high = e.pos.y; e.applyFrost(200); expect(e.frozen).toBeGreaterThan(0);
    let tilt = 0, worst = 0, last = e.pos.y; until(() => e.lost === 1, 3, () => { tilt = Math.max(tilt, -e.root.rotation.x); worst = Math.max(worst, Math.abs(e.pos.y - last)); last = e.pos.y; });
    expect(high).toBeGreaterThan(4); expect(e.lost).toBe(1); expect(e.pos.y).toBeLessThan(0.2); expect(e.pos.x).toBeLessThan(16.2); expect(tilt).toBeGreaterThan(0.3); expect(worst, 'it falls, it does not jump').toBeLessThan(0.45);
    expect(damage).not.toHaveBeenCalled(); expect(e.shieldsUp).toBe(true); expect(e.high.perched).toBe(false);
    run(1.2); expect(Math.abs(e.root.rotation.x)).toBeLessThan(0.01);
  });
  it('frozen in the air with its last layer gone, that is the end of it', async () => {
    const { e, until, run, shattered } = await hall();
    for (const s of e.segs.keys()) e.segmentHit(s, { kind: 'bolt', amount: 999, dir: v(0, 0, -1), point: v(0, 2, 1) });
    for (let i = 0; i < 2; i++) { e.damage({ kind: 'blast', amount: 9999, dir: v(1, 0, 0), point: e.chest }); run(0.05); }
    until(() => e.high.airborne, 20); run(0.4); e.applyFrost(200); run(2.5);
    expect(e.dead).toBe(true); expect(shattered).toEqual([e]);
  });
  it('offers a falling canister beside every second leap, and its cold reaches further up there', async () => {
    const { e, g, until, damage } = await hall(); const drop = vi.fn(); (g as any).dropCanister = drop;
    for (let i = 0; i < 2; i++) { until(() => e.high.airborne && e.high.act!.move === 'leap', 25); if (i) { expect(e.coldReach).toBeGreaterThan(1.3); } until(() => !e.high.airborne, 4); expect(drop).toHaveBeenCalledTimes(i); }
    expect(damage).toHaveBeenCalled(); expect((drop.mock.calls[0]![0] as THREE.Vector3).y).toBeGreaterThan(7);
  });
  it('losing its armour in the air ends the attack, not the flight', async () => {
    const { e, damage, until, run } = await hall();
    until(() => e.high.airborne); run(0.2);
    for (const s of e.segs.keys()) e.segmentHit(s, { kind: 'bolt', amount: 999, dir: v(0, 0, -1), point: v(0, 2, 1) });
    e.damage({ kind: 'blast', amount: 9999, dir: v(1, 0, 0), point: e.chest }); expect(e.lost).toBe(1); expect(e.high.airborne).toBe(true);
    run(1.4); expect(e.pos.y).toBeCloseTo(DECK, 1); expect(damage).not.toHaveBeenCalled();
    until(() => !e.high.perched && !e.high.act, 12); expect(e.pos.y).toBeLessThan(0.2);
  });
  it('reaches a player anywhere along the walk, from anywhere on the floor', async () => {
    for (const [z, x0, z0] of [[-18, 0, 0], [18, 10, -10], [0, -20, 5], [6, 14, 6]] as const) {
      const { e, damage, until } = await hall(v(18.6, DECK, z), v(x0, 0, z0));
      until(() => damage.mock.calls.length > 0, 25); expect(damage, `${z} from ${x0},${z0}`).toHaveBeenCalled(); e.destroy();
    }
  }, 30000);
});
function a_down(e: Prime, until: (w: () => boolean, max?: number) => number) { until(() => !e.high.act && !e.high.perched, 8); }

describe('how the leap moves', () => {
  it('leaves the floor as fast as its legs push it, and folds as deep as it falls', () => {
    const arc = new Arc(v(0, 0, 0), v(8, 6, 0), 1.5, H.gravity);
    expect(arc.at(arc.time).distanceTo(v(8, 6, 0))).toBeLessThan(1e-6);
    let deep = 0; for (let t = 0; t < 1; t += 0.005) deep = Math.max(deep, compression(t, arc.fall / 2.3, 0.1));
    expect(deep).toBeGreaterThan(0.12); expect(deep).toBeLessThanOrEqual(0.25);
  });
  it.each([30, 60, 144])('never pops a joint, slides a planted sole or sinks through the floor at %i Hz', async (hz) => {
    for (const [at, from] of [[v(18.2, DECK, 0), v(8, 0, 0)], [v(18.5, DECK, 0), v(17.8, 0, 0.5)]] as const) {
      const { e, until } = await hall(at, from), dt = 1 / hz;
      let last: THREE.Quaternion[] | null = null, feet: THREE.Vector3[] | null = null, worst = 0, where = '', slide = 0, sunk = 0, hips = 0, lastHip = NaN;
      let done = false, started = false;
      until(() => done, 14, () => {
        const act = e.high.act, name = act ? `${act.move} ${act.stage} ${act.t.toFixed(2)}` : 'walk';
        started ||= !!act; if (started && !act && !e.high.perched) done = true;
        const now = joints(e).map((j) => j.quaternion.clone()), s = soles(e), hip = e.pos.y + e.biped.torso.position.y * e.scale;
        for (const q of now) expect(Number.isFinite(q.x + q.y + q.z + q.w)).toBe(true);
        if (last && started) now.forEach((q, i) => { const w = q.angleTo(last![i]!) / dt; if (w > worst) { worst = w; where = `${i} ${name}`; } });
        if (feet && act && act.stage === 'land' && act.t > 0.12 && act.t < 0.6) slide = Math.max(slide, ...s.map((p, i) => p.distanceTo(feet![i]!)));
        if (act && act.stage !== 'air' && act.t > 0.1) sunk = Math.max(sunk, ...s.map((p) => e.pos.y - p.y));
        if (started && !Number.isNaN(lastHip)) hips = Math.max(hips, Math.abs(hip - lastHip) / dt);
        last = now; feet = s; lastHip = hip;
      }, dt);
      expect(done).toBe(true); expect(worst, `fastest joint, rad/s: ${where}`).toBeLessThan(45); // a knee taking a 14 m/s fall folds at 42
     
      expect(slide).toBeLessThan(0.005); expect(sunk).toBeLessThan(0.06); expect(hips, 'the body never jumps').toBeLessThan(26);
      e.destroy();
    }
  }, 30000);
});
