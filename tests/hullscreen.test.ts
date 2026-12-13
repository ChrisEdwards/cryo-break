import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { AutoRange, CautionGate, sensorNoise, stationClock, gridStep } from '../src/render/hullscreen';
import { BANDS } from '../src/game/heat';
import { BAND_LOOK, formatK, sourceLabel } from '../src/game/heat-telemetry';
import { Prop } from '../src/game/furniture';
import type { ScreenDef } from '../src/game/level';
import { T } from '../src/tuning';

const HS = T.hullScreen;

describe('HULL ΔT screen: the instrument', () => {
  it('auto-ranges up at once to fit a spike', () => {
    const r = new AutoRange();
    expect(r.k).toBe(HS.ranges[0]);
    r.update(0.1, 0.85);
    expect(r.k).toBe(1); // 0.85 K with headroom fits the 1 K range
    r.update(0.1, 0.9);
    expect(r.k).toBe(2); // 0.9 K doesn't (the peak never touches the top)
    r.update(0.1, 3.5);
    expect(r.k).toBe(4);
  });
  it('comes back down one step at a time, only after a while with room to spare', () => {
    const r = new AutoRange();
    r.update(0.1, 3.5);
    for (let t = 0; t < HS.rangeDownAfter - 0.2; t += 0.1) r.update(0.1, 0.05);
    expect(r.k).toBe(4);
    r.update(0.3, 0.05);
    expect(r.k).toBe(2);
    for (let t = 0; t < HS.rangeDownAfter * 3 + 0.5; t += 0.1) r.update(0.1, 0.05);
    expect(r.k).toBe(0.25);
  });
  it('a reading that keeps returning near the top holds the range (no hunting)', () => {
    const r = new AutoRange();
    r.update(0.1, 0.8);
    for (let i = 0; i < 200; i++) r.update(0.1, i % 30 === 0 ? 0.8 : 0.3); // back near the top every 3 s
    expect(r.k).toBe(1);
  });
  it('the axis eases between ranges instead of jumping', () => {
    const r = new AutoRange();
    r.update(0.016, 3.5);
    expect(r.shown).toBeGreaterThan(HS.ranges[0]); expect(r.shown).toBeLessThan(4);
    for (let i = 0; i < 120; i++) r.update(0.016, 3.5);
    expect(r.shown).toBe(4);
  });
  it('sensor noise is fixed per sample (it scrolls with the trace instead of shimmering) and stays within ±1', () => {
    for (let i = 0; i < 2000; i++) { const n = sensorNoise(i); expect(n).toBe(sensorNoise(i)); expect(Math.abs(n)).toBeLessThanOrEqual(1); }
    const mean = Array.from({ length: 2000 }, (_, i) => sensorNoise(i)).reduce((a, b) => a + b, 0) / 2000;
    expect(Math.abs(mean)).toBeLessThan(0.08);
  });
  it('grids every range in round numbers, four or five lines', () => {
    for (const r of HS.ranges) { const n = r / gridStep(r); expect(n).toBeGreaterThanOrEqual(4); expect(n).toBeLessThanOrEqual(5); expect(Math.abs(n - Math.round(n))).toBeLessThan(1e-9); }
  });
  it('prints readings and station time the way the station does', () => {
    expect(formatK(0.02)).toBe('+0.02 K'); expect(formatK(-0.5)).toBe('−0.50 K');
    expect(stationClock(0)).toBe('03:12:00'); // the cold open's caption: 03:12 STATION TIME
    expect(stationClock(3725)).toBe('04:14:05');
  });
});

describe('HULL ΔT screen: what it says', () => {
  it('every band has a look, and no screen is signed with the AI\'s name', () => {
    for (const b of BANDS) { expect(BAND_LOOK[b].status).toBeTruthy(); expect(BAND_LOOK[b].directive).not.toMatch(/HALCYON|LULLABY/); }
    expect(BAND_LOOK.cold.directive).toBe('HOLD THERMAL OUTPUT AT ZERO'); // what the old static screen said
  });
  it('names every heat source in station terms, with a short tag that fits a marker', () => {
    for (const s of ['pulse', 'scatter', 'lance', 'nova', 'blast', 'cookOff', 'vent', 'wreck', 'strike', 'furnace', 'power', 'fireball', 'cryo', 'freeze', 'coolant']) {
      const l = sourceLabel(s);
      expect(l.long).toMatch(/^[A-Z][A-Z -]+$/); expect(l.tag.length).toBeLessThanOrEqual(6);
      expect(l.long.toLowerCase()).not.toBe(s); // a real name, not the code's
    }
    expect(sourceLabel('pulse').long).toBe('SMALL-ARMS FIRE');
    expect(sourceLabel('custom').long).toBe('CUSTOM');
  });
});

describe('HULL ΔT screen: its voice', () => {
  /** feed the gate a run of bands (each held `secs`), 30 steps a second; returns what it sounded for */
  const play = (g: CautionGate, runs: [string, number][]) => {
    const out: string[] = [];
    for (const [band, secs] of runs) for (let i = 0; i < Math.round(secs * 30); i++) { const b = g.update(band as never, 1 / 30); if (b) out.push(b); }
    return out;
  };
  it('sounds once as the hull steps up into each band, never while it holds or falls', () => {
    expect(play(new CautionGate(20), [['cold', 5], ['warm', 3], ['hot', 3], ['hot', 10], ['warm', 3], ['cold', 3]])).toEqual(['warm', 'hot']);
  });
  it('a jump of two bands sounds once, for the higher', () => {
    expect(play(new CautionGate(20), [['cold', 1], ['critical', 2]])).toEqual(['critical']);
  });
  it('heat flickering across a band edge never nags', () => {
    const runs: [string, number][] = []; for (let i = 0; i < 10; i++) runs.push(['warm', 2], ['hot', 1.5]);
    expect(play(new CautionGate(20), [['cold', 1], ...runs])).toEqual(['warm', 'hot']);
  });
  it('sounds again only after the hull has sat below the band for a while', () => {
    expect(play(new CautionGate(20), [['warm', 2], ['cold', 25], ['warm', 2]])).toEqual(['warm', 'warm']);
    expect(play(new CautionGate(20), [['hot', 2], ['warm', 25], ['hot', 2]])).toEqual(['hot', 'hot']);
  });
});

describe('HULL ΔT screen: placement', () => {
  /** the minimum of a LevelBuilder that Prop.place touches */
  function fakeBuilder() {
    const raw: THREE.BufferGeometry[] = [];
    return { raw, b: { data: { screens: [] as ScreenDef[] }, emissive: new Map(), raw: (_m: string, g: THREE.BufferGeometry) => raw.push(g), geo() {}, physics_box() {}, physics: { addStaticBox() {} } } };
  }
  it('a live screen sits exactly where the atlas quad it replaces would, tilted and turned the same', () => {
    for (const [tilt, ly, yaw] of [[0, 0, 0], [0.1, 0.18, 0.7], [0.12, -0.18, -2.4], [0, 0, Math.PI / 2]]) {
      const q = fakeBuilder(), l = fakeBuilder();
      new Prop().quad('screenAtlas', [0, 0, 1, 1], [0.3, 1.1, -0.2], 0.62, 0.38, tilt, ly).place(q.b as never, 4, 0, -7, yaw);
      new Prop().live('hullDT', [0.3, 1.1, -0.2], 0.62, 0.38, 'DECK 6', tilt, ly).place(l.b as never, 4, 0, -7, yaw);
      // the quad: its centre and the way it faces
      const g = q.raw[0]; g.computeBoundingBox(); const qc = g.boundingBox!.getCenter(new THREE.Vector3());
      const qn = new THREE.Vector3().fromBufferAttribute(g.getAttribute('normal') as THREE.BufferAttribute, 0).normalize();
      // the live screen: a plane facing +z, turned by its quaternion
      const d = l.b.data.screens[0];
      expect(d.kind).toBe('hullDT'); expect(d.deck).toBe('DECK 6');
      const ln = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(...d.quat!));
      expect(new THREE.Vector3(...d.pos).distanceTo(qc)).toBeLessThan(1e-6);
      expect(ln.dot(qn)).toBeGreaterThan(1 - 1e-6);
    }
  });
});
