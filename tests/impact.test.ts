// The impact (src/game/impact.ts): the station's wobble, pendants swinging, the brownout, and hanging fixtures being
// built as separate pieces so they can swing.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Sway, Wobble, planBrownout, brownoutGain, type LampPlan } from '../src/game/impact';
import { Physics } from '../src/game/physics';
import { LevelBuilder } from '../src/game/level';
import { EVERY_LEVEL as LEVELS } from '../src/dev/every-level';
import { T } from '../src/tuning';

const K = T.impact;
/** a seeded random source (mulberry32): the same run every time */
function seeded(seed = 7) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** run a sway after a jolt toward +x sized for `angle`; returns the angle over time */
function swing(len: number, angle: number, seconds: number, dt = 1 / 60, lean: (t: number) => [number, number] = () => [0, 0]) {
  const s = new Sway(len), out: { t: number; ux: number; uz: number; amp: number }[] = [];
  s.jolt(-s.joltFor(angle), 0); // the mount jumps toward -x: the fixture lags, swinging toward +x
  for (let i = 0, n = Math.round(seconds / dt); i < n; i++) { s.step(dt, ...lean(i * dt)); out.push({ t: (i + 1) * dt, ux: s.ux, uz: s.uz, amp: s.amp }); }
  return out;
}

describe('pendants: a damped pendulum each', () => {
  it('a jolt sized for an angle swings it to that angle at the first turn, the way the fixture lags', () => {
    const run = swing(7, 0.17, 6), peak = Math.max(...run.map((r) => r.ux));
    expect(peak).toBeGreaterThan(0.17 * 0.9); expect(peak).toBeLessThan(0.17 * 1.01);
    expect(Math.min(...run.slice(0, 30).map((r) => r.ux))).toBeGreaterThanOrEqual(0); // it goes toward the hit first
  });
  it('swings on its own length: a 7 m drop takes about 5.3 s a swing, a 2.5 m one about 3.2 s', () => {
    const period = (len: number) => { const r = swing(len, 0.1, 12), ups = r.filter((x, i) => i && r[i - 1]!.ux < 0 && x.ux >= 0).map((x) => x.t); return ups[1]! - ups[0]!; };
    expect(period(7)).toBeCloseTo(2 * Math.PI * Math.sqrt(7 / 9.81), 1);
    expect(period(2.5)).toBeCloseTo(2 * Math.PI * Math.sqrt(2.5 / 9.81), 1);
  });
  it('is still swaying visibly half a minute later, and has come to rest within two minutes', () => {
    const run = swing(7, 0.17, 120);
    expect(run.find((r) => r.t >= 30)!.amp).toBeGreaterThan(0.02);
    expect(run[run.length - 1]!.amp).toBeLessThan(0.0015);
  });
  it('swings the same at 30 and 144 fps', () => {
    const a = swing(7, 0.17, 10, 1 / 30), b = swing(7, 0.17, 10, 1 / 144);
    expect(a[a.length - 1]!.ux).toBeCloseTo(b[b.length - 1]!.ux, 3);
  });
  it('hangs along the floor\'s lean', () => {
    const s = new Sway(5); for (let i = 0; i < 60 * 200; i++) s.step(1 / 60, 0.03, -0.02);
    expect(s.ux).toBeCloseTo(0.03, 3); expect(s.uz).toBeCloseTo(-0.02, 3);
  });
});

describe('the wobble: the floor leans after an off-axis hit', () => {
  const run = (seconds: number) => {
    const w = new Wobble(); w.kick(1, 0, K.tilt); const out: { t: number; x: number; z: number; settled: boolean }[] = [];
    for (let i = 0; i < seconds * 60; i++) { w.step(1 / 60); out.push({ t: i / 60, x: w.x, z: w.z, settled: w.settled }); }
    return out;
  };
  it('leans toward the hit first, by about the tuned amount', () => {
    const r = run(3), peak = Math.max(...r.map((x) => x.x));
    expect(r[5]!.x).toBeGreaterThan(0);
    expect(peak).toBeGreaterThan(K.tilt * 0.6); expect(peak).toBeLessThan(K.tilt * 1.1);
  });
  it('wanders round rather than rocking on one line', () => {
    const r = run(6);
    expect(Math.max(...r.map((x) => Math.abs(x.z)))).toBeGreaterThan(K.tilt * 0.15);
  });
  it('settles in about ten seconds', () => {
    const r = run(25);
    expect(r.find((x) => x.t > 4)!.settled).toBe(false);
    expect(r.find((x) => x.settled)!.t).toBeLessThan(20);
  });
});

describe('the brownout', () => {
  const room = (n: number, seed = 3) => planBrownout([...Array(n).keys()].map((i) => (i / n) * Math.PI * 2 - Math.PI), seeded(seed));
  it('every lamp drops within a tenth of a second of the hit', () => {
    for (const p of room(40)) { expect(p.drop).toBeLessThan(0.1); expect(brownoutGain(p, p.drop + 0.3)).toBeLessThan(0.05); }
  });
  it('the room is dark for a moment, then comes back bank by bank, one after another', () => {
    const plans = room(40), backs = [...Array(K.banks).keys()].map((b) => Math.min(...plans.filter((p) => p.bank === b).map((p) => p.back))).sort((a, b) => a - b);
    expect(backs[0]).toBeGreaterThanOrEqual(K.darkFor[0]);
    for (let i = 1; i < backs.length; i++) expect(backs[i]! - backs[i - 1]!).toBeGreaterThan(K.bankGap[0] - 0.25);
  });
  it('neighbouring lamps share a circuit', () => {
    const plans = room(40);
    for (let i = 1; i < 40; i++) expect(plans[i]!.bank).toBeGreaterThanOrEqual(plans[i - 1]!.bank);
  });
  it('a lamp flickers back to full when it strikes; one that fails stays dark', () => {
    const on: LampPlan = { drop: 0.02, back: 1, strike: 0.4, fate: 'restore', bank: 0, seed: 11 };
    const dead: LampPlan = { ...on, fate: 'fail' };
    const striking = [...Array(40).keys()].map((i) => brownoutGain(on, 1 + i * 0.01));
    expect(Math.min(...striking)).toBeLessThan(0.1); expect(Math.max(...striking)).toBeGreaterThan(0.5); // it blinks
    expect(brownoutGain(on, 1.5)).toBe(1); expect(brownoutGain(on, 0)).toBe(1);
    for (const t of [0.5, 1, 2, 60]) expect(brownoutGain(dead, t)).toBe(0);
  });
  it('an unstable lamp is mostly lit, with stutters', () => {
    const p: LampPlan = { drop: 0, back: 1, strike: 0.3, fate: 'sputter', bank: 0, seed: 5 };
    const g = [...Array(2000).keys()].map((i) => brownoutGain(p, 2 + i * 0.01)), mean = g.reduce((a, b) => a + b, 0) / g.length;
    expect(mean).toBeGreaterThan(0.75); expect(Math.min(...g)).toBeLessThan(0.2);
  });
  it('about the tuned share fail or sputter, and no bank is ever left black', () => {
    let fail = 0, sputter = 0, n = 0;
    for (let seed = 1; seed < 60; seed++) {
      const plans = room(16, seed); n += plans.length;
      fail += plans.filter((p) => p.fate === 'fail').length; sputter += plans.filter((p) => p.fate === 'sputter').length;
      for (let b = 0; b < K.banks; b++) expect(plans.some((p) => p.bank === b && p.fate !== 'fail'), `seed ${seed} bank ${b}`).toBe(true);
    }
    expect(fail / n).toBeGreaterThan(K.fail * 0.6); expect(fail / n).toBeLessThan(K.fail * 1.4);
    expect(sputter / n).toBeGreaterThan(K.sputter * 0.6);
  });
  it('a single lamp still gets a plan, and it comes back', () => {
    const [p] = planBrownout([0], seeded(1), { ...K, fail: 1 });
    expect(p!.fate).not.toBe('fail');
  });
});

describe('hanging fixtures are built to swing', () => {
  it('every high-bay in Level 1 is its own piece, hung from a mount above its lamp', async () => {
    const physics = new Physics(); await physics.init();
    const b = new LevelBuilder(physics); LEVELS.find((l) => l.id === 'wake-cycle')!.build(b);
    expect(b.pendants.length).toBeGreaterThanOrEqual(8); // four in the atrium, four in Cold Storage
    for (const p of b.pendants) {
      const lamp = b.data.lamps[p.lamp]!;
      expect(lamp.spot, 'carries a spot').toBeTruthy();
      expect(lamp.pos[0]).toBeCloseTo(p.mount[0]); expect(lamp.pos[2]).toBeCloseTo(p.mount[2]);
      expect(p.mount[1] - lamp.pos[1]).toBeGreaterThan(1);
      // its parts hang below the mount, in the mount's own frame
      for (const [, g] of p.parts) { g.computeBoundingBox(); expect(g.boundingBox!.max.y).toBeLessThanOrEqual(0.001); expect(g.boundingBox!.min.y).toBeGreaterThan(-(p.mount[1] - lamp.pos[1]) - 0.6); }
    }
    // and none of it is merged into the static geometry
    const hb = new THREE.Vector3(...b.pendants[0]!.mount);
    for (const list of b.geometry().values()) for (const g of list) {
      g.computeBoundingBox(); const bb = g.boundingBox!;
      const rod = bb.max.x - bb.min.x < 0.05 && bb.max.z - bb.min.z < 0.05 && Math.abs((bb.min.x + bb.max.x) / 2 - hb.x) < 0.01 && Math.abs((bb.min.z + bb.max.z) / 2 - hb.z) < 0.01 && bb.max.y > hb.y - 0.1 && bb.max.y - bb.min.y > 2;
      expect(rod, 'a drop rod left in the static geometry').toBe(false);
    }
  });
});
