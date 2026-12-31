// SFX recipes. Each is layered: transient + body + tail (+ reverb send via `wet`).
import type { SfxName } from './types';
import { Voice, rand, pick } from './synth';
import { T } from '../tuning';

export interface SfxDef {
  run: (v: Voice) => void;
  /** loudness trim */
  gain?: number;
  /** don't randomise pitch (musical sounds) */
  precise?: boolean;
  /** minimum seconds between triggers of this sound */
  minGap?: number;
  /** send to the room slapback (early reflections), 0..1 */
  slap?: number;
}

const bp = (f: number | [number, number], q = 1) => ({ type: 'bandpass' as const, f, q });
const lp = (f: number | [number, number], q = 0.7) => ({ type: 'lowpass' as const, f, q });
const hp = (f: number | [number, number], q = 0.7) => ({ type: 'highpass' as const, f, q });

/** short broadband click */
function click(v: Voice, t: number, g: number, f = 3500): void {
  v.noise({ t, dur: 0.012, g, a: 0.0003, filter: [hp(f * 0.5), bp(f, 0.8)] });
}
/** low-end thump */
function thump(v: Voice, t: number, f0: number, f1: number, dur: number, g: number, wet = 0): void {
  v.tone({ t, f: [f0, f1], dur, g, a: 0.002, wet, shape: 'soft' });
}
/** metallic ring (inharmonic FM) */
function ring(v: Voice, t: number, f: number, dur: number, g: number, wet = 0.5): void {
  v.tone({ t, f, dur, g, a: 0.001, wet, fm: { ratio: pick([2.76, 3.14, 1.48, 2.32]), index: rand(2.5, 5), decay: dur * 0.5 } });
  v.tone({ t, f: f * 1.51, dur: dur * 0.6, g: g * 0.5, a: 0.001, wet, fm: { ratio: 2.1, index: 2, decay: dur * 0.3 } });
}
/** rattling debris: bursts of filtered noise + tinks */
function debris(v: Voice, t: number, n: number, spread: number, g: number, wet = 0.3): void {
  for (let i = 0; i < n; i++) {
    const at = t + Math.pow(Math.random(), 1.3) * spread;
    v.noise({ t: at, dur: rand(0.02, 0.07), g: g * rand(0.4, 1), a: 0.0005, wet, filter: bp(rand(1200, 6500), rand(2, 7)) });
    if (Math.random() < 0.55) {
      v.tone({ t: at, f: rand(1800, 6500), dur: rand(0.04, 0.16), g: g * rand(0.15, 0.4), a: 0.0005, wet, fm: { ratio: 2.3, index: 1, decay: 0.05 } });
    }
  }
}
function vent(v: Voice, t: number, dur: number, g: number, wet = 0.4, a = 0.02): void {
  v.noise({ t, dur, g, a, wet, filter: [hp(2200), bp([5200, 2800], 0.6)] });
  v.noise({ t, dur: dur * 0.8, g: g * 0.6, a, kind: 'pink', filter: bp([1800, 900], 0.8) });
}
function whoosh(v: Voice, t: number, dur: number, g: number, f0: number, f1: number, wet = 0.1): void {
  v.noise({ t, dur, g, a: dur * 0.4, kind: 'pink', wet, filter: bp([f0, f1], 1.8) });
}
/** short vocal-ish grunt (formant filtered saw) */
function grunt(v: Voice, t: number, f: number, dur: number, g: number): void {
  for (const [ff, q] of [[700, 5], [1150, 6]] as const) {
    v.tone({ t, type: 'sawtooth', f: [f, f * 0.7], dur, g, a: 0.015, filter: [{ type: 'bandpass', f: ff, q }] });
  }
  v.noise({ t, dur: dur * 0.8, g: g * 0.8, a: 0.02, kind: 'pink', filter: bp(900, 2) });
}
function glassCascade(v: Voice, t: number, n: number, spread: number, g: number): void {
  v.grains(n, t, spread, 2500, 12500, g * 0.9, 0.5, 12);
  v.tinkles(Math.floor(n * 0.45), t + 0.01, spread * 1.2, 3200, 11000, g * 0.5, 0.65);
}

export const SFX: Record<SfxName, SfxDef> = {
  pulse_fire: {
    slap: 0.6, gain: 0.9, minGap: 0.02,
    run: (v) => {
      click(v, 0, 0.7, 4200);
      v.tone({ f: [2600, 520], dur: 0.09, g: 0.32, type: 'sawtooth', filter: lp([7000, 1500], 1), wet: 0.15 });
      v.tone({ f: [1300, 320], dur: 0.06, g: 0.2, type: 'square', filter: lp(3000) });
      v.tone({ f: [950, 200], dur: 0.14, g: 0.28, fm: { ratio: 2.01, index: 5, decay: 0.08 }, wet: 0.2 });
      thump(v, 0, 150, 48, 0.17, 0.75);
      v.noise({ dur: 0.12, g: 0.3, kind: 'pink', filter: lp([3200, 500]), wet: 0.2 });
      // mechanical click of the action
      click(v, 0.045, 0.28, 1900);
      v.tone({ t: 0.045, f: 320, dur: 0.02, g: 0.12, type: 'square' });
      v.noise({ t: 0.02, dur: 0.38, g: 0.11, kind: 'pink', filter: bp([2600, 900], 1), wet: 0.7 });
    },
  },
  scatter_fire: {
    slap: 0.9, gain: 1.0, minGap: 0.05,
    run: (v) => {
      click(v, 0, 0.9, 2600);
      v.noise({ dur: 0.06, g: 0.8, filter: bp(2000, 0.7) });
      v.noise({ dur: 0.6, g: 1.0, kind: 'brown', filter: lp([1900, 110]), wet: 0.4 });
      v.noise({ dur: 0.38, g: 0.6, kind: 'pink', filter: lp([5200, 280]), wet: 0.5 });
      thump(v, 0, 95, 30, 0.55, 1.0, 0.1);
      v.tone({ f: [120, 40], dur: 0.32, g: 0.4, type: 'sawtooth', filter: lp(420), shape: 'soft' });
      v.noise({ dur: 1.3, g: 0.28, kind: 'pink', filter: lp([2600, 200]), wet: 1 });
      // pump action + steam vent
      v.noise({ t: 0.27, dur: 0.4, g: 0.2, a: 0.03, filter: [hp(1800), bp([4200, 2400], 0.7)], wet: 0.3 });
      v.tone({ t: 0.33, f: [210, 90], dur: 0.09, g: 0.3, type: 'square', filter: lp(900) });
      v.noise({ t: 0.33, dur: 0.05, g: 0.45, filter: bp(900, 1.5) });
      click(v, 0.34, 0.4, 2400);
      v.tone({ t: 0.5, f: [260, 120], dur: 0.07, g: 0.25, type: 'square', filter: lp(1100) });
      click(v, 0.5, 0.45, 3000);
    },
  },
  lance_fire: {
    slap: 0.9, gain: 1.0, minGap: 0.1,
    run: (v) => {
      v.tone({ f: [180, 1500], dur: 0.12, g: 0.22, type: 'sawtooth', filter: lp([500, 4000]) });
      v.noise({ t: 0.01, dur: 0.03, g: 0.85, filter: hp(4000) });
      v.tone({ t: 0.01, f: [9500, 3000], dur: 0.05, g: 0.2 });
      thump(v, 0.02, 62, 36, 0.7, 1.0, 0.2);
      v.tone({ t: 0.02, f: [58, 40], dur: 0.6, g: 0.4, type: 'sawtooth', filter: lp(380), shape: 'soft' });
      v.noise({ t: 0.02, dur: 0.75, g: 0.9, kind: 'brown', filter: lp([650, 80]), wet: 0.3 });
      v.tone({ t: 0.03, f: [3200, 1800], dur: 0.4, g: 0.12, wet: 0.7, fm: { ratio: 1.4, index: 3, decay: 0.3 } });
      v.noise({ t: 0.05, dur: 1.1, g: 0.15, kind: 'pink', filter: bp([5000, 1500], 0.8), wet: 1 });
    },
  },
  // the lance goes in: a whip-crack, a body blow, then current spitting through the frame
  lance_hit: {
    slap: 1, gain: 1.1, minGap: 0.06,
    run: (v) => {
      v.noise({ dur: 0.022, g: 1, filter: hp(3000) });
      v.tone({ f: [5200, 700], dur: 0.07, g: 0.36, type: 'sawtooth', filter: lp([9000, 1200]) });
      thump(v, 0, 150, 40, 0.32, 1.15, 0.2);
      ring(v, 0.006, 640, 0.5, 0.2, 0.5);
      for (let i = 0; i < 12; i++) { const t = 0.03 + 0.62 * (i / 12) ** 1.4 + rand(0, 0.03); v.noise({ t, dur: rand(0.012, 0.04), g: 0.55 * (1 - t), filter: bp([rand(3200, 7000), 2400], 1.6), wet: 0.3 }); }
      v.tone({ t: 0.02, f: [118, 92], dur: 0.6, g: 0.22, type: 'sawtooth', filter: bp([1800, 500], 1.2) });
    },
  },
  lance_wall: {
    slap: 0.8, gain: 0.85, minGap: 0.06,
    run: (v) => {
      v.noise({ dur: 0.03, g: 0.95, filter: hp(2200), wet: 0.4 });
      thump(v, 0, 105, 38, 0.26, 0.9, 0.2);
      for (let i = 0; i < 7; i++) { const t = 0.03 + 0.4 * (i / 7) ** 1.3; v.noise({ t, dur: 0.02, g: 0.35 * (1 - t), filter: bp([rand(3000, 6500), 2200], 1.4), wet: 0.5 }); }
      v.noise({ t: 0.03, dur: 0.7, g: 0.16, kind: 'pink', filter: bp([4200, 900], 0.8), wet: 0.6 });
    },
  },
  wrench_swing: {
    gain: 0.8, minGap: 0.08,
    run: (v) => {
      whoosh(v, 0, 0.32, 0.38, 380, 2000, 0.12);
      v.tone({ f: [320, 760], dur: 0.25, g: 0.04, a: 0.1 });
      v.tone({ t: 0.03, f: [90, 140], dur: 0.2, g: 0.08, a: 0.08 });
    },
  },
  wrench_hit: {
    slap: 0.4, gain: 1.0,
    run: (v) => {
      click(v, 0, 0.8, 3000);
      thump(v, 0, 125, 58, 0.14, 0.65);
      ring(v, 0, rand(320, 380), 0.55, 0.32, 0.5);
      ring(v, 0.005, rand(880, 960), 0.35, 0.18, 0.5);
      v.tone({ f: [3200, 300], dur: 0.1, g: 0.2, type: 'sawtooth', filter: lp([6000, 800]) });
      v.noise({ dur: 0.18, g: 0.35, filter: bp([8000, 2000], 0.8), shape: 'hard', wet: 0.2 });
      debris(v, 0.02, 4, 0.2, 0.15);
    },
  },
  wrench_charge: {
    gain: 0.85,
    run: (v) => {
      v.tone({ f: [110, 880], dur: 0.9, a: 0.6, g: 0.22, type: 'sawtooth', filter: lp([400, 3200], 1.2), wet: 0.2 });
      v.tone({ f: [320, 1800], dur: 0.9, a: 0.6, g: 0.1, wet: 0.2, fm: { ratio: 3, index: 1, decay: 0.9 } });
      v.noise({ dur: 0.9, a: 0.7, g: 0.12, filter: hp([2000, 8000]), shape: 'hard' });
      for (let i = 0; i < 9; i++) v.noise({ t: 0.25 + i * 0.07, dur: 0.012, g: 0.1, filter: bp(rand(4000, 9000), 3) });
    },
  },
  wrench_ready: {
    // full charge: a breech slamming shut on something very cold. The latch and the thump give it weight, the open fifth
    // rings the same note every time (precise) so the ear learns it, and the ice crackle says what it's loaded with
    slap: 0.35, gain: 1.0, precise: true,
    run: (v) => {
      click(v, 0, 0.75, 3200);
      thump(v, 0, 170, 52, 0.26, 0.95, 0.1);
      v.noise({ dur: 0.07, g: 0.4, filter: bp([3800, 1400], 1.2), shape: 'hard' });
      for (const [f, g, dur] of [[294, 0.2, 0.4], [587, 0.26, 0.6], [880, 0.2, 0.7], [1760, 0.07, 0.5]] as const)
        v.tone({ t: 0.012, f, dur, g, a: 0.002, wet: 0.35, fixed: true, fm: { ratio: 2.76, index: 1.1, decay: 0.09 } });
      click(v, 0.055, 0.5, 5200);
      v.tinkles(9, 0.04, 0.32, 3200, 9000, 0.12, 0.5, 0.8);
      v.noise({ t: 0.03, dur: 0.4, a: 0.03, g: 0.09, filter: hp([6500, 4000]), wet: 0.4 });
    },
  },
  wrench_hold: {
    // held at full charge: one low throb of a loaded coil per pulse of the ring
    gain: 0.5, precise: true,
    run: (v) => {
      v.tone({ f: [118, 98], dur: 0.42, a: 0.05, g: 0.5, shape: 'soft', fixed: true });
      v.tone({ f: 294, dur: 0.36, a: 0.05, g: 0.16, fixed: true, fm: { ratio: 1.01, index: 1.5, decay: 0.3 } });
      v.tone({ f: 587, dur: 0.3, a: 0.04, g: 0.1, wet: 0.3, fixed: true });
      v.grains(5, 0.02, 0.22, 3500, 8000, 0.12, 0.3, 8);
    },
  },
  wrench_fizzle: {
    // let go too early: the charge runs out of the coil and nothing is struck
    gain: 1.0,
    run: (v) => {
      v.tone({ f: [620, 90], dur: 0.24, g: 0.45, a: 0.004, type: 'sawtooth', filter: lp([2400, 300]) });
      v.noise({ dur: 0.18, g: 0.2, a: 0.004, filter: bp([5200, 1200], 1) });
      for (let i = 0; i < 4; i++) click(v, rand(0, 0.12), 0.18, rand(2500, 6000));
    },
  },
  wrench_release: {
    gain: 1.0,
    run: (v) => {
      thump(v, 0, 190, 38, 0.45, 1.0, 0.15);
      v.noise({ dur: 0.28, g: 0.6, filter: bp([6500, 900], 0.8), shape: 'hard', wet: 0.3 });
      v.tone({ f: [2600, 90], dur: 0.17, g: 0.3, type: 'sawtooth', filter: lp([5000, 400]) });
      ring(v, 0, 240, 0.8, 0.25, 0.7);
      v.noise({ dur: 0.35, g: 0.45, kind: 'brown', filter: lp([1600, 120]), wet: 0.4 });
      v.noise({ t: 0.04, dur: 0.9, g: 0.12, kind: 'pink', filter: bp([4500, 1500]), wet: 1 });
    },
  },
  weapon_switch: {
    gain: 0.8, minGap: 0.05,
    run: (v) => {
      click(v, 0, 0.5, 2200);
      v.tone({ f: [180, 90], dur: 0.04, g: 0.2, type: 'square', filter: lp(900) });
      whoosh(v, 0.01, 0.12, 0.1, 900, 1600);
      click(v, 0.095, 0.42, 3600);
      v.tone({ t: 0.095, f: [900, 600], dur: 0.03, g: 0.08 });
      thump(v, 0.095, 110, 60, 0.06, 0.2);
    },
  },
  overheat: {
    gain: 0.8,
    run: (v) => {
      v.noise({ dur: 0.6, a: 0.02, g: 0.26, filter: [hp(3000), bp([6500, 3500], 0.7)], wet: 0.2 });
      v.tone({ f: 1850, dur: 0.09, g: 0.14, type: 'square', filter: lp(3500), fixed: true });
      v.tone({ t: 0.15, f: 1850, dur: 0.09, g: 0.14, type: 'square', filter: lp(3500), fixed: true });
      v.tone({ f: [900, 300], dur: 0.45, g: 0.1, type: 'sawtooth', filter: lp(1200) });
      for (let i = 0; i < 6; i++) click(v, 0.05 + i * 0.07, 0.1, rand(3500, 7000));
    },
  },
  impact_metal: {
    gain: 0.9,
    run: (v) => {
      click(v, 0, 0.7, 3500);
      ring(v, 0, rand(600, 1200), 0.6, 0.3, 0.5);
      thump(v, 0, 160, 80, 0.07, 0.35);
      v.tone({ t: 0.01, f: rand(4000, 7000), dur: 0.08, g: 0.1, wet: 0.3 });
      debris(v, 0.03, 2, 0.15, 0.08);
    },
  },
  impact_wall: {
    gain: 0.85,
    run: (v) => {
      thump(v, 0, 230, 70, 0.13, 0.6);
      v.noise({ dur: 0.16, g: 0.6, kind: 'pink', filter: lp([3200, 300]), wet: 0.15 });
      click(v, 0, 0.3, 4200);
      debris(v, 0.04, 4, 0.25, 0.1);
    },
  },
  impact_glass: {
    gain: 0.9,
    run: (v) => {
      v.noise({ dur: 0.035, g: 0.55, filter: bp(6200, 1.5) });
      thump(v, 0, 300, 120, 0.05, 0.2);
      glassCascade(v, 0.01, 10, 0.3, 0.4);
    },
  },
  enemy_hit: {
    gain: 0.95, minGap: 0.025,
    run: (v) => {
      click(v, 0, 0.55, 2600);
      thump(v, 0, 210, 80, 0.1, 0.5);
      v.tone({ t: 0, f: rand(1300, 1500), dur: 0.25, g: 0.2, wet: 0.3, fm: { ratio: 1.6, index: 3, decay: 0.12 } });
      v.noise({ dur: 0.09, g: 0.15, filter: bp(6000, 1.2), shape: 'hard' });
      v.noise({ t: 0.02, dur: 0.08, g: 0.2, filter: bp([3000, 1200], 2) });
    },
  },
  enemy_part_break: {
    gain: 1.0,
    run: (v) => {
      thump(v, 0, 300, 65, 0.15, 0.6);
      v.noise({ dur: 0.26, g: 0.6, filter: lp([5200, 700]), shape: 'hard', wet: 0.2 });
      for (let i = 0; i < 6; i++) v.noise({ t: rand(0.01, 0.18), dur: 0.03, g: 0.4, filter: bp(rand(700, 2400), 3), shape: 'hard' });
      ring(v, 0.02, rand(500, 800), 0.4, 0.2, 0.5);
      v.noise({ t: 0.03, dur: 0.14, g: 0.15, filter: bp(7000, 1), shape: 'crush' });
      debris(v, 0.05, 6, 0.35, 0.12);
    },
  },
  enemy_die: {
    slap: 0.5, gain: 1.0,
    run: (v) => {
      click(v, 0, 0.7, 2500);
      thump(v, 0, 160, 36, 0.38, 0.85, 0.1);
      v.noise({ dur: 0.34, g: 0.6, filter: lp([6000, 500]), shape: 'hard', wet: 0.25 });
      for (let i = 0; i < 9; i++) v.noise({ t: rand(0.01, 0.3), dur: 0.035, g: 0.35, filter: bp(rand(500, 2800), 3), shape: 'hard' });
      v.tone({ f: [820, 55], dur: 0.55, g: 0.18, type: 'sawtooth', filter: lp([2600, 200]), wet: 0.2 });
      ring(v, 0.02, rand(300, 520), 0.7, 0.2, 0.6);
      v.noise({ t: 0.05, dur: 0.6, g: 0.1, kind: 'brown', filter: lp(700), wet: 0.5 });
      debris(v, 0.08, 11, 0.7, 0.14, 0.4);
    },
  },
  enemy_alert: {
    gain: 0.8, precise: true,
    run: (v) => {
      const f = rand(0.96, 1.04);
      v.tone({ f: 880 * f, dur: 0.1, g: 0.2, type: 'square', filter: lp(3200), wet: 0.3, fixed: true, a: 0.004 });
      v.tone({ t: 0.11, f: 1175 * f, dur: 0.1, g: 0.2, type: 'square', filter: lp(3200), wet: 0.3, fixed: true, a: 0.004 });
      v.tone({ t: 0.22, f: 1568 * f, dur: 0.16, g: 0.2, type: 'square', filter: lp(3400), wet: 0.4, fixed: true, a: 0.004 });
      v.noise({ dur: 0.38, g: 0.04, filter: bp(3000, 3), wet: 0.3 });
    },
  },
  /** drones: a quick rising chirp-whistle instead of the walkers' three-tone alert */
  drone_alert: {
    gain: 0.7, precise: true,
    run: (v) => {
      const f = rand(0.96, 1.04);
      v.tone({ f: [1400 * f, 2600 * f], dur: 0.12, g: 0.16, type: 'triangle', filter: lp(5200), wet: 0.3, fixed: true, a: 0.003 });
      v.tone({ t: 0.13, f: [1800 * f, 3300 * f], dur: 0.16, g: 0.16, type: 'triangle', filter: lp(5600), wet: 0.35, fixed: true, a: 0.003 });
      v.noise({ dur: 0.3, g: 0.03, filter: bp(4200, 2), wet: 0.2 });
    },
  },
  cryo_break: {
    slap: 0.5, gain: 1.15,
    run: (v) => {
      // crack
      v.noise({ dur: 0.045, g: 1.0, a: 0.0004, filter: [hp(3000), bp(5200, 0.6)] });
      v.tone({ f: [7500, 2200], dur: 0.07, g: 0.3 });
      click(v, 0, 0.8, 6000);
      // shatter cascade
      v.grains(46, 0.01, 0.75, 2500, 13000, 0.34, 0.55, 14, 1.4);
      v.tinkles(18, 0.02, 0.95, 3200, 11500, 0.2, 0.7, 1.5);
      v.tinkles(6, 0.0, 0.2, 5000, 12000, 0.22, 0.6);
      // low impact
      thump(v, 0.005, 115, 36, 0.5, 0.95, 0.1);
      v.noise({ dur: 0.32, g: 0.7, kind: 'brown', filter: lp([850, 90]), wet: 0.3 });
      v.noise({ t: 0.01, dur: 0.2, g: 0.35, kind: 'pink', filter: lp([4000, 400]) });
      // icy creak under the break
      v.tone({ t: 0.02, f: [1500, 380], dur: 0.25, g: 0.1, wet: 0.5, fm: { ratio: 2.7, index: 4, decay: 0.2 } });
      // long bright tail
      v.noise({ t: 0.05, dur: 2.2, a: 0.06, g: 0.13, filter: [hp(5000), bp([10000, 5000], 0.5)], wet: 1 });
      v.noise({ t: 0.05, dur: 1.5, a: 0.04, g: 0.1, kind: 'pink', filter: bp([4200, 2800], 0.8), wet: 1 });
      v.tinkles(8, 0.4, 1.4, 4500, 10500, 0.07, 1, 1);
    },
  },
  freeze: {
    gain: 0.9,
    run: (v) => {
      v.noise({ dur: 0.7, a: 0.15, g: 0.16, filter: hp([5000, 8500]), wet: 0.5 });
      v.tinkles(14, 0.02, 0.6, 3000, 9500, 0.16, 0.7, 0.7);
      v.tone({ f: [260, 130], dur: 0.45, g: 0.2, a: 0.05, wet: 0.3, shape: 'soft' });
      v.tone({ f: [2200, 4400], dur: 0.5, g: 0.06, a: 0.2, wet: 0.7, fm: { ratio: 1.5, index: 1.5, decay: 0.4 } });
      for (let i = 0; i < 14; i++) click(v, rand(0.05, 0.6), 0.14, rand(3000, 7500));
    },
  },
  canister_burst: {
    slap: 0.7, gain: 1.05,
    run: (v) => {
      v.noise({ dur: 0.05, g: 0.7, filter: bp(2500, 0.8) });
      v.noise({ dur: 0.95, g: 0.9, kind: 'brown', filter: lp([2600, 90]), wet: 0.4 });
      thump(v, 0, 85, 28, 0.7, 1.0, 0.1);
      vent(v, 0, 1.7, 0.34, 0.5);
      ring(v, 0.01, 190, 0.9, 0.25, 0.6);
      debris(v, 0.04, 8, 0.6, 0.12);
      v.noise({ t: 0.1, dur: 1.4, g: 0.1, filter: bp([9000, 5000], 0.5), wet: 1 });
    },
  },
  explosion: {
    slap: 1, gain: 1.1,
    run: (v) => {
      v.noise({ dur: 0.07, g: 0.9, filter: bp(2200, 0.6) });
      v.noise({ dur: 1.5, g: 1.0, kind: 'brown', filter: lp([3200, 55]), wet: 0.5 });
      thump(v, 0, 72, 22, 1.3, 1.1, 0.15);
      v.noise({ dur: 1.0, g: 0.6, kind: 'pink', filter: lp([6500, 180]), wet: 0.6 });
      v.tone({ t: 0.03, f: [140, 40], dur: 0.6, g: 0.3, type: 'sawtooth', filter: lp(350), shape: 'soft' });
      debris(v, 0.12, 16, 1.2, 0.14, 0.5);
      v.noise({ t: 0.2, dur: 2.4, a: 0.2, g: 0.35, kind: 'brown', filter: lp(220), wet: 1 });
      // sub-bass push you feel in the chest, then a rolling rumble and crackling fire/metal settling
      v.tone({ f: [48, 26], dur: 1.6, g: 0.75, a: 0.004, shape: 'soft' });
      v.noise({ t: 0.35, dur: 2.8, a: 0.6, g: 0.22, kind: 'brown', filter: [lp([380, 90]), { type: 'peaking', f: 70, q: 1, gain: 6 }], wet: 0.8 });
      v.grains(26, 0.25, 2.2, 900, 5200, 0.12, 0.3, 6);
      v.tinkles(8, 0.5, 2.0, 2200, 6500, 0.07, 0.6);
    },
  },
  glass_shatter: {
    gain: 1.0,
    run: (v) => {
      v.noise({ dur: 0.04, g: 0.8, filter: [hp(3000), bp(5500, 0.7)] });
      click(v, 0, 0.5, 6500);
      thump(v, 0, 260, 110, 0.07, 0.25);
      glassCascade(v, 0.01, 34, 0.7, 0.34);
      v.noise({ t: 0.05, dur: 1.2, a: 0.04, g: 0.07, filter: bp([9500, 5500], 0.6), wet: 1 });
    },
  },
  light_pop: {
    gain: 0.85,
    run: (v) => {
      v.noise({ dur: 0.025, g: 0.9, filter: bp(1600, 0.8) });
      thump(v, 0, 320, 100, 0.06, 0.4);
      v.tone({ f: [2200, 200], dur: 0.1, g: 0.14, type: 'sawtooth', filter: lp(3500) });
      for (let i = 0; i < 4; i++) v.noise({ t: 0.03 + i * 0.045, dur: 0.02, g: 0.22, filter: bp(rand(5000, 9000), 4), shape: 'hard' });
      v.tinkles(4, 0.03, 0.2, 3500, 8000, 0.1, 0.5);
      v.noise({ t: 0.02, dur: 0.3, g: 0.1, kind: 'pink', filter: bp(2500, 2), wet: 0.4 });
    },
  },
  pickup_health: {
    gain: 0.8, precise: true,
    run: (v) => {
      v.tone({ f: 1568, dur: 0.28, g: 0.26, wet: 0.45, fm: { ratio: 2, index: 0.8, decay: 0.1 } });
      v.tone({ t: 0.07, f: 2093, dur: 0.38, g: 0.26, wet: 0.5, fm: { ratio: 2, index: 0.8, decay: 0.1 } });
      v.tone({ t: 0.13, f: 3136, dur: 0.4, g: 0.08, wet: 0.6 });
      v.noise({ dur: 0.012, g: 0.2, filter: hp(6000) });
    },
  },
  pickup_ammo: {
    gain: 0.85,
    run: (v) => {
      click(v, 0, 0.55, 2000);
      v.tone({ f: [240, 120], dur: 0.04, g: 0.2, type: 'square', filter: lp(1200) });
      v.tone({ t: 0.05, f: 1760, dur: 0.18, g: 0.2, wet: 0.4, fm: { ratio: 2.5, index: 0.6, decay: 0.08 } });
      v.tone({ t: 0.09, f: 2637, dur: 0.22, g: 0.14, wet: 0.5 });
    },
  },
  pickup_key: {
    gain: 0.85, precise: true,
    run: (v) => {
      [1319, 1568, 2093, 2637].forEach((f, i) => {
        v.tone({ t: i * 0.075, f, dur: 0.5, g: 0.2, wet: 0.7, fm: { ratio: 2, index: 1, decay: 0.12 } });
      });
      v.tone({ t: 0.3, f: 3951, dur: 0.8, g: 0.08, wet: 0.9 });
      v.noise({ t: 0.2, dur: 0.6, a: 0.05, g: 0.05, filter: hp(7000), wet: 0.8 });
    },
  },
  key_release: {
    // cradle unlatches (clunk + hydraulic hiss), then a rising four-note chime announces the card
    gain: 1, precise: true,
    run: (v) => {
      thump(v, 0, 140, 55, 0.25, 0.8, 0.3);
      click(v, 0, 0.6, 2200); click(v, 0.06, 0.45, 1800);
      vent(v, 0.08, 0.55, 0.22, 0.4);
      [784, 988, 1175, 1568].forEach((f, i) => v.tone({ t: 0.35 + i * 0.11, f, dur: 0.9, g: 0.16, wet: 0.8, fm: { ratio: 2, index: 0.8, decay: 0.2 } }));
      v.tone({ t: 0.8, f: 2349, dur: 1.4, g: 0.06, wet: 0.9 });
    },
  },
  access_granted: {
    // warm major chord swell under the pickup chime: unmistakably "you got the important thing"
    gain: 0.8, precise: true,
    run: (v) => {
      for (const [f, g] of [[196, 0.16], [247, 0.12], [294, 0.12], [392, 0.1], [587, 0.06]] as const) v.tone({ f, dur: 1.8, a: 0.04, g, wet: 0.7, type: 'triangle' });
      v.noise({ dur: 1.2, a: 0.3, g: 0.05, kind: 'pink', filter: bp([600, 4000], 1.5), wet: 0.8 });
    },
  },
  pickup_weapon: {
    gain: 0.95,
    run: (v) => {
      thump(v, 0, 130, 55, 0.25, 0.7);
      click(v, 0, 0.6, 2500);
      v.tone({ t: 0.02, f: [110, 440], dur: 0.45, g: 0.18, type: 'sawtooth', filter: lp([500, 3000]), a: 0.2, wet: 0.2 });
      [880, 1175, 1568].forEach((f, i) => v.tone({ t: 0.12 + i * 0.07, f, dur: 0.5, g: 0.18, wet: 0.6, fm: { ratio: 2, index: 1.2, decay: 0.15 } }));
      v.tone({ t: 0.04, f: [300, 90], dur: 0.06, g: 0.2, type: 'square', filter: lp(1100) });
      click(v, 0.07, 0.4, 3600);
    },
  },
  // A door in its parts (src/game/door-sound.ts): the lock bars drawn, the leaf on its track, the stop, and home with the bars thrown.
  door_unlock: {
    gain: 0.9, minGap: 0.04, slap: 0.4,
    run: (v) => {
      thump(v, 0, 130, 50, 0.16, 0.8); click(v, 0, 0.6, 1500);
      thump(v, 0.11, 105, 42, 0.22, 0.9); click(v, 0.11, 0.45, 1150);
      v.noise({ t: 0.13, dur: 0.32, a: 0.01, g: 0.22, filter: [hp(1800), lp(5200)], wet: 0.3 });
    },
  },
  door_slide: {
    gain: 0.8, minGap: 0.04,
    run: (v) => {
      v.noise({ dur: 0.75, a: 0.05, g: 0.5, kind: 'brown', filter: lp(520), wet: 0.3 });
      v.noise({ dur: 0.7, a: 0.06, g: 0.24, kind: 'pink', filter: bp([700, 480], 1) });
      for (let i = 0; i < 6; i++) click(v, 0.06 + i * 0.11, 0.12, rand(1100, 1900));
    },
  },
  door_stop: {
    gain: 0.9, minGap: 0.04, slap: 0.5,
    run: (v) => { thump(v, 0, 95, 38, 0.26, 0.9, 0.2); click(v, 0, 0.4, 1300); click(v, 0.06, 0.2, 1700); },
  },
  door_shut: {
    gain: 1, minGap: 0.04, slap: 0.7,
    run: (v) => {
      thump(v, 0, 100, 32, 0.42, 1.1, 0.3); click(v, 0, 0.6, 1200);
      v.noise({ dur: 0.18, g: 0.5, kind: 'pink', filter: lp([1500, 220]), wet: 0.5 });
      thump(v, 0.17, 125, 48, 0.16, 0.7); click(v, 0.17, 0.5, 1500);
    },
  },
  door_locked: {
    gain: 0.8, minGap: 0.2,
    run: (v) => {
      v.tone({ f: 130, dur: 0.12, g: 0.28, type: 'square', filter: lp(1500), fixed: true, a: 0.005, shape: 'soft' });
      v.tone({ f: 138, dur: 0.12, g: 0.2, type: 'sawtooth', filter: lp(1500), fixed: true, a: 0.005 });
      v.tone({ t: 0.16, f: 130, dur: 0.2, g: 0.28, type: 'square', filter: lp(1400), fixed: true, a: 0.005, shape: 'soft' });
      v.tone({ t: 0.16, f: 138, dur: 0.2, g: 0.2, type: 'sawtooth', filter: lp(1400), fixed: true, a: 0.005 });
      click(v, 0, 0.35, 1500);
      thump(v, 0.16, 100, 60, 0.1, 0.3);
    },
  },
  jump: {
    gain: 0.7, minGap: 0.1,
    run: (v) => {
      thump(v, 0, 130, 70, 0.08, 0.3);
      v.noise({ dur: 0.15, g: 0.2, kind: 'pink', filter: bp([300, 1300], 1.2) });
      click(v, 0, 0.1, 2200);
    },
  },
  land: {
    gain: 0.8, minGap: 0.1,
    run: (v) => {
      thump(v, 0, 105, 50, 0.13, 0.55);
      v.noise({ dur: 0.12, g: 0.35, kind: 'pink', filter: lp([800, 200]) });
      click(v, 0, 0.18, 2500);
      v.tone({ t: 0.01, f: rand(900, 1500), dur: 0.1, g: 0.05, fm: { ratio: 2.4, index: 2, decay: 0.05 }, wet: 0.3 });
    },
  },
  land_heavy: {
    gain: 1.0,
    run: (v) => {
      thump(v, 0, 85, 30, 0.38, 0.95, 0.1);
      v.noise({ dur: 0.32, g: 0.6, kind: 'brown', filter: lp([1300, 100]), wet: 0.2 });
      ring(v, 0.005, 260, 0.45, 0.22, 0.5);
      click(v, 0, 0.4, 2300);
      grunt(v, 0.06, 135, 0.24, 0.1);
      debris(v, 0.05, 3, 0.2, 0.08);
    },
  },
  dash: {
    gain: 0.9, minGap: 0.1,
    run: (v) => {
      whoosh(v, 0, 0.38, 0.5, 700, 3400, 0.2);
      v.noise({ dur: 0.34, g: 0.4, kind: 'pink', filter: lp([1100, 260]) });
      thump(v, 0, 230, 62, 0.16, 0.45);
      v.noise({ dur: 0.3, g: 0.12, filter: hp(5000), a: 0.04 });
    },
  },
  gravlift: {
    gain: 0.9,
    run: (v) => {
      v.tone({ f: [80, 270], dur: 1.2, a: 0.35, g: 0.28, type: 'sawtooth', filter: lp([300, 1600]), wet: 0.4 });
      v.tone({ f: [160, 540], dur: 1.2, a: 0.35, g: 0.12, wet: 0.5, fm: { ratio: 2, index: 1.5, decay: 1.2 } });
      whoosh(v, 0, 1.2, 0.3, 300, 2000, 0.3);
      thump(v, 0, 110, 40, 0.3, 0.6);
      v.tone({ t: 0.3, f: [1200, 3200], dur: 0.9, a: 0.4, g: 0.05, wet: 0.8 });
    },
  },
  footstep: {
    gain: 0.6,
    run: (v) => {
      thump(v, 0, rand(130, 175), 65, 0.09, 0.5);
      v.noise({ dur: 0.07, g: 0.4, kind: 'pink', filter: lp(rand(600, 1100)) });
      click(v, rand(0, 0.01), rand(0.1, 0.24), rand(1800, 3000));
      v.tone({ t: 0.005, f: rand(700, 1400), dur: 0.06, g: 0.025, fm: { ratio: 2.7, index: 1.5, decay: 0.03 }, wet: 0.3 });
    },
  },
  player_hurt: {
    gain: 1.0, minGap: 0.08,
    run: (v) => {
      thump(v, 0, 160, 48, 0.22, 0.85);
      v.noise({ dur: 0.11, g: 0.4, filter: bp(1500, 0.8) });
      v.noise({ dur: 0.2, g: 0.3, kind: 'pink', filter: lp([2200, 300]), shape: 'soft' });
      grunt(v, 0.02, 150, 0.22, 0.14);
    },
  },
  player_hurt_heavy: {
    gain: 1.15, minGap: 0.15,
    run: (v) => {
      thump(v, 0, 130, 32, 0.42, 1);
      v.noise({ dur: 0.16, g: 0.55, filter: bp(1100, 0.7), shape: 'hard' });
      v.noise({ t: 0.02, dur: 0.4, g: 0.35, kind: 'brown', filter: lp([1400, 120]) });
      grunt(v, 0.02, 120, 0.34, 0.16);
      debris(v, 0.08, 5, 0.25, 0.08, 0.1);
    },
  },
  player_die: {
    gain: 1.0,
    run: (v) => {
      thump(v, 0, 120, 22, 1.5, 0.95, 0.2);
      v.noise({ dur: 1.2, g: 0.6, kind: 'brown', filter: lp([1600, 70]), wet: 0.4 });
      grunt(v, 0.02, 130, 0.45, 0.14);
      v.tone({ t: 0.1, f: 880, dur: 1.8, a: 0.15, g: 0.07, wet: 0.7, filter: lp([4000, 500]), fixed: true });
      v.noise({ t: 0.1, dur: 1.6, g: 0.12, kind: 'pink', filter: lp([4000, 150]), wet: 0.8 });
    },
  },
  shield_hit: {
    gain: 0.9, minGap: 0.04,
    run: (v) => {
      thump(v, 0, 140, 60, 0.18, 0.7);
      v.noise({ dur: 0.05, g: 0.45, filter: hp(3200), shape: 'hard' });
      v.noise({ t: 0.015, dur: 0.22, g: 0.3, filter: bp([5200, 1500], 0.8), shape: 'hard', wet: 0.1 });
    },
  },
  shield_zap: {
    gain: 0.7, minGap: 0.07,
    run: (v) => {
      for (let i = 0; i < 4; i++) click(v, rand(0, 0.1), rand(0.15, 0.3), rand(4500, 9000));
      v.tone({ f: [rand(1800, 3200), rand(300, 700)], dur: 0.09, g: 0.1, type: 'sawtooth', filter: bp(3000, 2), shape: 'crush', wet: 0.2 });
      v.noise({ dur: 0.1, g: 0.08, filter: hp(5000) });
    },
  },
  shield_crack: {
    gain: 0.95, minGap: 0.1,
    run: (v) => {
      thump(v, 0, 180, 50, 0.2, 0.5, 0.1);
      glassCascade(v, 0.01, 14, 0.25, 0.3);
      v.tone({ f: [4200, 200], dur: 0.25, g: 0.14, type: 'sawtooth', filter: lp([6000, 500]), shape: 'crush', wet: 0.3 });
      for (let i = 0; i < 6; i++) click(v, rand(0, 0.3), rand(0.15, 0.3), rand(4000, 9000));
      v.noise({ dur: 0.3, g: 0.12, filter: bp([6000, 2500], 1), wet: 0.4 });
    },
  },
  shield_break: {
    gain: 1, minGap: 0.1,
    run: (v) => {
      thump(v, 0, 120, 30, 0.6, 0.9, 0.3);
      v.noise({ dur: 0.7, g: 0.4, kind: 'brown', filter: lp([2400, 120]), wet: 0.4 });
      glassCascade(v, 0.02, 30, 0.6, 0.5);
      debris(v, 0.05, 10, 0.5, 0.25);
      ring(v, 0.05, 1400, 1.2, 0.12);
      v.tone({ f: [3000, 60], dur: 0.7, g: 0.2, type: 'sawtooth', filter: lp([5000, 300]), shape: 'crush', wet: 0.4 });
      for (let i = 0; i < 12; i++) click(v, rand(0, 0.5), rand(0.15, 0.35), rand(3500, 9000));
    },
  },
  wasp_charge: {
    gain: 0.85,
    run: (v) => {
      v.tone({ f: [420, 2500], dur: 0.55, a: 0.45, g: 0.2, type: 'sawtooth', filter: bp([800, 3500], 3), wet: 0.3 });
      v.tone({ f: [800, 3600], dur: 0.55, a: 0.45, g: 0.1, wet: 0.2, fm: { ratio: 2, index: 1, decay: 0.5 } });
      v.noise({ dur: 0.5, a: 0.4, g: 0.06, filter: hp(4500) });
    },
  },
  wasp_fire: {
    slap: 0.4, gain: 0.85, minGap: 0.03,
    run: (v) => {
      click(v, 0, 0.4, 4500);
      v.tone({ f: [2800, 300], dur: 0.12, g: 0.3, type: 'sawtooth', filter: lp([6000, 800]), wet: 0.2 });
      v.tone({ f: [1900, 600], dur: 0.16, g: 0.16, wet: 0.2, fm: { ratio: 2, index: 5, decay: 0.1 } });
      thump(v, 0, 210, 70, 0.1, 0.45);
      v.noise({ dur: 0.25, g: 0.07, filter: bp([5000, 2500], 1), wet: 0.6 });
    },
  },
  bulwark_windup: {
    gain: 1.0,
    run: (v) => {
      v.tone({ f: [48, 170], dur: 1.1, a: 0.85, g: 0.4, type: 'sawtooth', filter: lp([200, 1000], 1.5), shape: 'soft', wet: 0.2 });
      v.tone({ f: [45, 70], dur: 1.1, a: 0.7, g: 0.5 });
      v.noise({ dur: 1.1, a: 0.85, g: 0.3, kind: 'pink', filter: bp([200, 1600], 1.5), wet: 0.2 });
      for (let i = 0; i < 6; i++) {
        const t = 0.1 + i * 0.16 - i * i * 0.008;
        click(v, t, 0.2 + i * 0.05, rand(900, 1800));
        thump(v, t, 120, 60, 0.07, 0.25 + i * 0.05);
      }
      ring(v, 0.6, 130, 0.5, 0.1, 0.6);
    },
  },
  bulwark_slam: {
    slap: 0.6, gain: 1.15,
    run: (v) => {
      v.noise({ dur: 0.05, g: 0.7, filter: bp(1800, 0.8) });
      thump(v, 0, 92, 24, 1.0, 1.1, 0.2);
      v.noise({ dur: 0.9, g: 0.9, kind: 'brown', filter: lp([1600, 55]), wet: 0.5 });
      v.tone({ f: 140, dur: 1.2, g: 0.35, wet: 0.7, fm: { ratio: 2.4, index: 5, decay: 0.8 } });
      v.tone({ f: 330, dur: 0.8, g: 0.18, wet: 0.7, fm: { ratio: 3.1, index: 3, decay: 0.5 } });
      debris(v, 0.06, 10, 0.6, 0.13);
      v.noise({ t: 0.05, dur: 1.6, a: 0.1, g: 0.3, kind: 'brown', filter: lp(240), wet: 1 });
    },
  },
  bulwark_stomp: {
    gain: 1.0, minGap: 0.1,
    run: (v) => {
      thump(v, 0, 100, 36, 0.5, 0.95, 0.1);
      v.noise({ dur: 0.35, g: 0.6, kind: 'brown', filter: lp([950, 80]), wet: 0.3 });
      ring(v, 0.005, 170, 0.55, 0.22, 0.6);
      click(v, 0, 0.45, 1800);
      debris(v, 0.04, 3, 0.2, 0.07);
    },
  },
  strider_laser: {
    gain: 0.85,
    run: (v) => {
      // charge hum: detuned saw pair + shimmering whine
      v.tone({ f: [180, 330], dur: 1.2, a: 0.2, g: 0.16, type: 'sawtooth', filter: lp([800, 2200], 2), wet: 0.4, detune: -6 });
      v.tone({ f: [182, 334], dur: 1.2, a: 0.2, g: 0.16, type: 'sawtooth', filter: lp([800, 2200], 2), wet: 0.4, detune: 7 });
      v.tone({ f: [1100, 2300], dur: 1.2, a: 0.3, g: 0.07, vib: { rate: 9, depth: 0.012 }, wet: 0.5 });
      v.noise({ dur: 1.2, a: 0.5, g: 0.06, filter: hp([4000, 8000]), shape: 'hard' });
      v.tone({ f: 60, dur: 1.2, a: 0.4, g: 0.25 });
    },
  },
  strider_fire: {
    slap: 0.5, gain: 1.0,
    run: (v) => {
      v.noise({ dur: 0.025, g: 0.7, filter: hp(4000) });
      v.tone({ f: [4200, 700], dur: 0.35, g: 0.22, type: 'sawtooth', filter: lp([8000, 1200]), wet: 0.4 });
      v.tone({ f: [3000, 1600], dur: 0.4, g: 0.14, wet: 0.5, fm: { ratio: 1.5, index: 4, decay: 0.25 } });
      thump(v, 0, 140, 42, 0.3, 0.85, 0.1);
      v.noise({ t: 0.02, dur: 0.5, g: 0.25, kind: 'pink', filter: lp([5000, 400]), wet: 0.6 });
      v.noise({ t: 0.03, dur: 0.9, g: 0.08, filter: bp([8000, 4000], 0.6), wet: 1 });
    },
  },
  enemy_projectile_impact: {
    gain: 0.9, minGap: 0.02,
    run: (v) => {
      v.noise({ dur: 0.12, g: 0.5, filter: bp([4500, 1500], 1), shape: 'hard', wet: 0.2 });
      thump(v, 0, 420, 100, 0.13, 0.5);
      v.noise({ t: 0.01, dur: 0.18, g: 0.15, filter: hp(7000) });
      v.tone({ f: [2600, 300], dur: 0.12, g: 0.15, type: 'sawtooth', filter: lp(4000) });
      for (let i = 0; i < 4; i++) click(v, rand(0.02, 0.15), 0.12, rand(4500, 9000));
    },
  },
  chain_up: {
    gain: 0.85, precise: true,
    run: (v) => {
      v.tone({ f: 880, dur: 0.55, g: 0.24, wet: 0.5, fm: { ratio: 2, index: 1.5, decay: 0.15 } });
      v.tone({ t: 0.05, f: 1319, dur: 0.6, g: 0.22, wet: 0.6, fm: { ratio: 2, index: 1.5, decay: 0.15 } });
      v.tone({ t: 0.05, f: 1760, dur: 0.4, g: 0.1, wet: 0.5 });
      v.noise({ dur: 0.18, a: 0.14, g: 0.12, filter: hp([3500, 9000]) });
      thump(v, 0, 140, 70, 0.1, 0.3);
    },
  },
  overclock: {
    gain: 1.0,
    run: (v) => {
      v.tone({ f: [90, 900], dur: 0.9, a: 0.5, g: 0.25, type: 'sawtooth', filter: lp([300, 5000], 1.5), wet: 0.4 });
      v.tone({ f: [55, 220], dur: 0.9, a: 0.4, g: 0.35 });
      whoosh(v, 0, 0.9, 0.3, 400, 5000, 0.4);
      thump(v, 0.85, 90, 32, 0.5, 0.9, 0.3);
      [523, 784, 1047, 1568].forEach((f, i) => v.tone({ t: 0.85 + i * 0.035, f, dur: 0.9, g: 0.14, wet: 0.7, type: 'sawtooth', filter: lp(5000) }));
      for (let i = 0; i < 18; i++) click(v, rand(0.1, 0.9), 0.12, rand(4000, 9000));
      v.noise({ t: 0.85, dur: 0.8, g: 0.2, filter: [hp(3000)], wet: 0.8 });
    },
  },
  lockdown_alarm: {
    gain: 0.85, precise: true,
    run: (v) => {
      for (let i = 0; i < 3; i++) {
        const t = i * 0.68;
        v.tone({ t, f: [392, 440], dur: 0.58, a: 0.03, rel: 0.1, g: 0.2, type: 'sawtooth', filter: lp(1700, 1), shape: 'soft', wet: 0.35, detune: -8, sweep: 0.5 });
        v.tone({ t, f: [392, 440], dur: 0.58, a: 0.03, rel: 0.1, g: 0.2, type: 'sawtooth', filter: lp(1700, 1), shape: 'soft', wet: 0.35, detune: 9, sweep: 0.5 });
        v.tone({ t, f: 196, dur: 0.58, a: 0.03, rel: 0.1, g: 0.16, type: 'square', filter: lp(600), wet: 0.2 });
        v.noise({ t, dur: 0.5, a: 0.03, rel: 0.1, g: 0.03, kind: 'pink', filter: bp(1200, 1) });
      }
    },
  },
  boss_slam: {
    slap: 0.8, gain: 1.2,
    run: (v) => {
      v.noise({ dur: 0.06, g: 0.8, filter: bp(1500, 0.7) });
      thump(v, 0, 72, 18, 1.8, 1.2, 0.3);
      v.noise({ dur: 1.6, g: 1.0, kind: 'brown', filter: lp([2200, 45]), wet: 0.6 });
      v.tone({ f: 90, dur: 1.8, g: 0.35, wet: 0.8, fm: { ratio: 2.5, index: 6, decay: 1.2 } });
      v.tone({ t: 0.02, f: 220, dur: 1.2, g: 0.2, wet: 0.8, fm: { ratio: 3.3, index: 4, decay: 0.8 } });
      debris(v, 0.1, 20, 1.5, 0.15, 0.5);
      v.noise({ t: 0.3, dur: 2.8, a: 0.4, g: 0.35, kind: 'brown', filter: lp(180), wet: 1 });
      v.tinkles(8, 0.2, 1.5, 2500, 7000, 0.07, 0.8);
    },
  },
  /** one of the Prime's shield segments smashed: the field collapses, then its glass comes down */
  prime_segment: {
    slap: 0.5, gain: 1.1,
    run: (v) => {
      click(v, 0, 0.9, 4200); thump(v, 0, 190, 48, 0.3, 0.8, 0.1);
      v.tone({ f: [1900, 110], dur: 0.42, g: 0.24, type: 'sawtooth', filter: lp([5200, 380]), wet: 0.3, fm: { ratio: 1.5, index: 5, decay: 0.3 } });
      v.noise({ dur: 0.12, g: 0.6, filter: bp([6500, 1800], 0.8), shape: 'hard', wet: 0.2 });
      glassCascade(v, 0.03, 22, 0.8, 0.5);
      v.tinkles(10, 0.08, 1.0, 2600, 8000, 0.14, 0.7, 1.3);
    },
  },
  /** its ice explodes and takes the armour with it: a crack, a body blow, plate tearing off its bolts, slabs landing */
  prime_shatter: {
    slap: 0.8, gain: 1.3,
    run: (v) => {
      v.noise({ dur: 0.05, g: 1.1, a: 0.0004, filter: [hp(2400), bp(4600, 0.6)] }); click(v, 0, 0.9, 5200);
      thump(v, 0.004, 95, 22, 1.1, 1.25, 0.22);
      v.noise({ dur: 0.7, g: 0.9, kind: 'brown', filter: lp([1700, 60]), wet: 0.45 });
      v.grains(54, 0.01, 0.9, 1900, 11000, 0.32, 0.5, 12, 1.4);
      for (let i = 0; i < 6; i++) v.noise({ t: 0.03 + i * 0.035, dur: 0.045, g: 0.45, filter: bp(rand(500, 1500), 4), shape: 'hard' }); // bolts letting go
      v.tone({ t: 0.05, f: [340, 120], dur: 0.6, g: 0.22, type: 'sawtooth', filter: lp([2600, 400]), wet: 0.4, fm: { ratio: 2.73, index: 7, decay: 0.45 } }); // plate tearing
      ring(v, 0.32, rand(150, 200), 1.3, 0.35, 0.6); thump(v, 0.32, 120, 42, 0.22, 0.6); // the first slab lands
      ring(v, 0.58, rand(240, 330), 0.9, 0.24, 0.6); thump(v, 0.58, 150, 55, 0.16, 0.4);
      debris(v, 0.12, 22, 1.5, 0.15, 0.5);
      v.tinkles(14, 0.1, 1.7, 3200, 10500, 0.13, 0.9, 1.3);
      v.noise({ t: 0.06, dur: 2.4, a: 0.08, g: 0.13, filter: [hp(4200), bp([9000, 4200], 0.5)], wet: 1 });
    },
  },
  /** it tears loose: a reactor running up past its limit under a metal roar */
  prime_surge: {
    slap: 0.6, gain: 1.15,
    run: (v) => {
      v.tone({ f: [52, 148], dur: 1.0, a: 0.08, g: 0.42, type: 'sawtooth', filter: lp([380, 2600]), shape: 'hard', wet: 0.4, fm: { ratio: 0.51, index: 4, decay: 1.2 } });
      v.tone({ f: [78, 221], dur: 0.95, a: 0.1, g: 0.24, type: 'sawtooth', filter: bp([500, 1900], 1.4), shape: 'hard', wet: 0.5, detune: 13 });
      v.tone({ t: 0.1, f: [420, 1900], dur: 0.9, a: 0.3, g: 0.1, type: 'triangle', wet: 0.6, fm: { ratio: 1.41, index: 2, decay: 0.9 } });
      v.noise({ dur: 1.1, a: 0.35, g: 0.42, kind: 'pink', filter: bp([600, 3600], 0.8), shape: 'hard', wet: 0.4 });
      thump(v, 0.92, 110, 30, 0.5, 0.95, 0.12); v.noise({ t: 0.92, dur: 0.7, g: 0.3, filter: [hp(2600)], wet: 0.6 });
    },
  },
  /** Prime on the high ground (game/prime-high-ground.ts): off the floor, through the air, and down */
  prime_leap: { slap: 0.7, gain: 1.15, run: (v) => { v.noise({ dur: 0.05, g: 0.9, filter: hp(1800) }); thump(v, 0, 84, 24, 0.9, 1.1, 0.16); v.noise({ t: 0.02, dur: 1.0, a: 0.02, g: 0.55, kind: 'pink', filter: lp([5200, 240]), wet: 0.5 }); debris(v, 0.1, 10, 0.8, 0.1, 0.4); } },
  prime_fall: { gain: 0.9, precise: true, run: (v) => { v.noise({ dur: 1.05, a: 0.95, g: 0.7, kind: 'pink', filter: bp([220, 1500], 0.7) }); v.noise({ dur: 1.05, a: 0.95, g: 0.5, kind: 'brown', filter: lp([90, 420]) }); v.grains(24, 0.2, 0.8, 300, 1600, 0.12, 0.2, 5); } },
  prime_land: { slap: 0.9, gain: 1.3, run: (v) => { v.noise({ dur: 0.045, g: 1.1, a: 0.0004, filter: [hp(2200), bp(4200, 0.6)] }); thump(v, 0.003, 78, 17, 1.7, 1.35, 0.3); v.noise({ dur: 0.8, g: 1.0, kind: 'brown', filter: lp([2400, 60]), wet: 0.5 }); v.grains(40, 0.01, 0.6, 700, 4200, 0.3, 0.4, 9); debris(v, 0.14, 24, 1.8, 0.15, 0.5); } },
  prime_crash: { slap: 0.9, gain: 1.35, run: (v) => { click(v, 0, 0.9, 5200); thump(v, 0.003, 82, 18, 1.6, 1.35, 0.3); v.noise({ dur: 0.8, g: 0.9, kind: 'brown', filter: lp([2200, 60]), wet: 0.5 }); glassCascade(v, 0.02, 34, 1.4, 0.7); v.tinkles(18, 0.1, 2.0, 2800, 9500, 0.14, 0.9, 1.3); debris(v, 0.12, 18, 1.6, 0.14, 0.5); } },
  walk_ripple: { gain: 0.8, run: (v) => { for (let i = 0; i < 16; i++) v.noise({ t: i * 0.055, dur: 0.05, g: 0.5 * (1 - i / 20), filter: bp(rand(420, 1500), 5), shape: 'hard' }); v.noise({ dur: 1.4, a: 0.05, g: 0.4, kind: 'brown', filter: lp([500, 90]), wet: 0.7 }); } },
  walk_punch: { slap: 0.7, gain: 1.2, run: (v) => { thump(v, 0, 92, 26, 1.1, 1.3, 0.2); v.noise({ dur: 0.4, g: 0.8, kind: 'brown', filter: lp([1600, 80]), wet: 0.5 }); v.grains(26, 0.02, 0.5, 500, 2600, 0.25, 0.4, 8); debris(v, 0.1, 12, 0.9, 0.12, 0.4); } },
  body_fall: { gain: 0.7, run: (v) => { v.noise({ dur: 1.1, a: 0.12, g: 0.6, kind: 'pink', filter: bp([500, 1300], 0.7) }); v.grains(16, 0.1, 0.8, 200, 900, 0.18, 0.2, 5); } },
  /** what a blast that close leaves in your ears: high, thin, gone in a second */
  ears_ring: { gain: 0.5, precise: true, minGap: 1.5, run: (v) => { v.tone({ f: 5200, dur: 1.5, a: 0.06, g: 0.028, fixed: true }); v.tone({ f: 5236, dur: 1.2, a: 0.06, g: 0.02, fixed: true }); v.noise({ dur: 0.9, a: 0.02, g: 0.05, filter: bp(4300, 3) }); } },
  heat_warn: {
    gain: 0.6, precise: true, minGap: 0.1,
    run: (v) => { v.tone({ f: 2400, dur: 0.05, g: 0.12, type: 'square', filter: lp(5000), fixed: true }); v.noise({ dur: 0.08, g: 0.05, filter: hp(6000) }); },
  },
  vent_close: {
    gain: 0.8,
    run: (v) => {
      click(v, 0, 0.5, 2600); thump(v, 0.005, 300, 120, 0.08, 0.35);
      v.noise({ dur: 0.25, g: 0.08, a: 0.01, filter: [hp(4000), bp([7000, 5000], 0.8)] });
      v.tone({ t: 0.07, f: 1760, dur: 0.35, g: 0.12, wet: 0.5, fm: { ratio: 2.01, index: 1.2, decay: 0.1 }, fixed: true });
    },
  },
  dry_fire: {
    gain: 0.8, minGap: 0.08,
    run: (v) => {
      click(v, 0, 0.55, 3000); click(v, 0.03, 0.3, 1800);
      v.noise({ t: 0.02, dur: 0.14, g: 0.08, filter: bp([5200, 2400], 3) }); // dying electrical fizzle
      v.tone({ t: 0.01, f: [420, 140], dur: 0.12, g: 0.06, type: 'sawtooth', filter: lp(900) });
    },
  },
  low_ammo: {
    gain: 0.6, precise: true,
    run: (v) => { for (const [t, f] of [[0, 1320], [0.12, 990]] as const) v.tone({ t, f, dur: 0.1, g: 0.12, type: 'triangle', fixed: true }); },
  },
  ui_click: {
    gain: 0.7, precise: true, minGap: 0.03,
    run: (v) => {
      v.tone({ f: 1900, dur: 0.035, g: 0.2, fixed: true });
      v.noise({ dur: 0.012, g: 0.1, filter: bp(4500, 1) });
    },
  },
  interact_focus: {
    // the visor locking onto a control you can work: a hard relay tick, then a quick bright two-step rising
    // blip with a glassy FM edge. In the helmet, not in the room. Short enough to fire on every new focus
    gain: 0.62, precise: true, minGap: 0.12,
    run: (v) => {
      v.noise({ dur: 0.01, g: 0.14, filter: bp(3600, 2) });
      v.tone({ f: 1175, dur: 0.05, g: 0.16, type: 'triangle', fixed: true, rel: 0.01 });
      v.tone({ t: 0.055, f: 1760, dur: 0.11, g: 0.17, type: 'triangle', wet: 0.25, fixed: true, fm: { ratio: 3, index: 0.35, decay: 0.05 } });
    },
  },
  focus_in: {
    // the visor's magnifier: a small geared motor runs the glass forward and seats against its stop. In the helmet, close
    gain: 0.5, precise: true, minGap: 0.05,
    run: (v) => {
      click(v, 0, 0.12, 3400);
      v.noise({ dur: 0.15, a: 0.02, g: 0.16, filter: bp([900, 2300], 5) });
      v.tone({ f: [95, 190], dur: 0.14, a: 0.02, g: 0.07, type: 'sawtooth', filter: lp([500, 1300]) });
      click(v, 0.15, 0.3, 2100); thump(v, 0.15, 190, 110, 0.05, 0.14);
    },
  },
  focus_out: {
    // and back: quicker, falling, with a softer stop
    gain: 0.42, precise: true, minGap: 0.05,
    run: (v) => {
      v.noise({ dur: 0.11, a: 0.01, g: 0.14, filter: bp([2100, 800], 5) });
      v.tone({ f: [180, 90], dur: 0.1, a: 0.01, g: 0.06, type: 'sawtooth', filter: lp([1200, 450]) });
      click(v, 0.11, 0.18, 1700);
    },
  },
  ui_confirm: {
    gain: 0.75, precise: true,
    run: (v) => {
      v.tone({ f: 880, dur: 0.18, g: 0.2, wet: 0.3, fixed: true, fm: { ratio: 2, index: 0.6, decay: 0.08 } });
      v.tone({ t: 0.07, f: 1320, dur: 0.3, g: 0.2, wet: 0.4, fixed: true, fm: { ratio: 2, index: 0.6, decay: 0.08 } });
    },
  },
  // ---------------------------------------------------------------- squad ports (heat-director.ts): HALCYON sends more
  port_klaxon: {
    // the port's warning horn: a hard two-tone industrial klaxon, the upper note leaning on a reed buzz, with a
    // ringing tail in the room. Positional, repeating every 1.2 s while the countdown runs
    gain: 0.85, precise: true, slap: 0.8,
    run: (v) => {
      for (const [t, f] of [[0, 392], [0.34, 330]] as const) {
        v.tone({ t, f, dur: 0.3, g: 0.2, a: 0.012, rel: 0.05, type: 'sawtooth', filter: [bp(f * 2.6, 1.4), lp(3600)], wet: 0.35, shape: 'soft' });
        v.tone({ t, f: f * 1.5, dur: 0.3, g: 0.09, a: 0.012, rel: 0.05, type: 'square', filter: lp(2400), wet: 0.35 });
        v.tone({ t, f: f / 2, dur: 0.3, g: 0.1, a: 0.01, rel: 0.06, type: 'sawtooth', filter: lp(700) });
        v.noise({ t, dur: 0.3, g: 0.05, a: 0.01, rel: 0.05, filter: bp(f * 4, 6) });
      }
      v.noise({ t: 0.6, dur: 0.6, g: 0.06, kind: 'pink', filter: bp(900, 1.2), wet: 1 });
    },
  },
  port_spool: {
    // units waking up behind the doors: a carriage grinding into place, servos winding up, a latch train settling
    gain: 0.9,
    run: (v) => {
      v.noise({ dur: 1.6, g: 0.22, a: 0.25, kind: 'brown', filter: [lp([260, 900]), bp([180, 520], 0.9)], wet: 0.3 });
      v.tone({ f: [70, 140], dur: 1.8, a: 0.4, g: 0.14, type: 'sawtooth', filter: lp([300, 700]), shape: 'soft' });
      v.tone({ t: 0.3, f: [420, 1900], dur: 2.2, a: 1.2, g: 0.05, type: 'sawtooth', filter: bp([600, 2400], 2), wet: 0.2 });
      v.tone({ t: 0.3, f: [630, 2850], dur: 2.2, a: 1.2, g: 0.03, filter: bp([900, 3400], 3), wet: 0.2 });
      for (let i = 0; i < 7; i++) click(v, 0.15 + i * 0.19 + rand(-0.02, 0.02), 0.22, rand(1400, 2600));
      thump(v, 1.62, 120, 52, 0.25, 0.55, 0.3);
      ring(v, 1.63, 260, 0.7, 0.12, 0.6);
    },
  },
  port_unlock: {
    // the locking bolts drawing back, one after another down the frame, then the seals letting go in a hiss
    gain: 0.95, slap: 0.7,
    run: (v) => {
      for (let i = 0; i < 4; i++) {
        const t = i * 0.085 + rand(-0.01, 0.01);
        thump(v, t, 170 - i * 12, 55, 0.12, 0.55, 0.3);
        click(v, t, 0.5, 1900 + i * 200);
        ring(v, t + 0.004, rand(520, 640), 0.3, 0.12, 0.5);
      }
      vent(v, 0.34, 0.75, 0.32, 0.5, 0.01);
      v.noise({ t: 0.34, dur: 0.5, g: 0.12, kind: 'pink', filter: bp([3000, 900], 0.8), wet: 0.4 });
    },
  },
  port_open: {
    // heavy doors running back on rams: hydraulic push, steel grinding in its tracks, a clang at the stops
    gain: 1.0, slap: 0.9,
    run: (v) => {
      v.noise({ dur: 0.95, g: 0.28, a: 0.05, kind: 'brown', filter: [bp([160, 360], 0.9), lp(1100)], wet: 0.35 });
      v.tone({ f: [55, 78], dur: 0.95, a: 0.08, g: 0.24, type: 'sawtooth', filter: lp(420), shape: 'soft' });
      v.noise({ t: 0.05, dur: 0.85, g: 0.09, a: 0.1, filter: [hp(1600), bp([2300, 3900], 2.5)], wet: 0.3, shape: 'hard' });
      v.tone({ t: 0.08, f: [1150, 980], dur: 0.8, a: 0.2, g: 0.025, fm: { ratio: 1.41, index: 4, decay: 0.8 }, wet: 0.3 });
      thump(v, 0.92, 95, 38, 0.4, 0.95, 0.4);
      ring(v, 0.93, 190, 0.9, 0.22, 0.6);
      debris(v, 0.95, 5, 0.3, 0.1, 0.4);
    },
  },
  port_close: {
    gain: 0.9, slap: 0.8,
    run: (v) => {
      v.noise({ dur: 1.0, g: 0.22, a: 0.05, kind: 'brown', filter: [bp([300, 150], 0.9), lp(900)], wet: 0.35 });
      v.tone({ f: [80, 52], dur: 1.0, a: 0.05, g: 0.2, type: 'sawtooth', filter: lp(380), shape: 'soft' });
      thump(v, 1.05, 110, 40, 0.45, 1.0, 0.4);
      ring(v, 1.06, 170, 1.0, 0.24, 0.6);
      click(v, 1.18, 0.4, 2100);
    },
  },
  squad_inbound: {
    // in the visor: SPARK's telemetry flags a response. A falling three-note warning, dry and close
    gain: 0.75, precise: true, minGap: 1,
    run: (v) => {
      for (const [t, f] of [[0, 1318], [0.11, 988], [0.22, 784]] as const) {
        v.tone({ t, f, dur: 0.1, g: 0.14, a: 0.003, rel: 0.03, type: 'square', filter: lp(4200) });
        v.tone({ t, f: f * 2, dur: 0.06, g: 0.04, a: 0.002 });
      }
      v.noise({ dur: 0.04, g: 0.04, filter: bp(3200, 2) });
    },
  },
  heat_meter_tick: {
    // A dry telemetry tick in the visor, short enough to fit between weapon reports.
    gain: 0.7, precise: true, minGap: 0.65,
    run: (v) => {
      v.tone({ f: [1760, 1340], sweep: 0.034, dur: 0.068, g: 0.16, a: 0.002, fixed: true });
      v.noise({ dur: 0.022, g: 0.036, filter: bp(2750, 2) });
    },
  },
  heat_meter_boot: {
    // SPARK patches the meter into your visor: a relay, a charge running up through four segments, and two clear notes as it
    // locks on. Close and dry like the visor's other sounds, and over before he says what it is for.
    gain: 0.8, precise: true, minGap: 1,
    run: (v) => {
      click(v, 0, 0.26, 2600); thump(v, 0, 150, 70, 0.14, 0.2, 0.05);
      v.tone({ t: 0.02, f: [240, 920], sweep: 0.75, dur: 0.85, g: 0.05, a: 0.06, fixed: true, type: 'triangle', filter: lp(3200) });
      for (let i = 0; i < 4; i++) v.tone({ t: 0.16 + i * 0.17, f: 988 * 2 ** (i * 2 / 12), dur: 0.05, g: 0.07, a: 0.002, rel: 0.03, fixed: true });
      v.tone({ t: 0.86, f: 1318.5, dur: 0.16, g: 0.12, a: 0.003, wet: 0.1, fixed: true, fm: { ratio: 2, index: 0.3, decay: 0.08 } });
      v.tone({ t: 0.99, f: 1975.5, dur: 0.55, g: 0.11, a: 0.003, wet: 0.15, fixed: true, fm: { ratio: 2, index: 0.3, decay: 0.12 } });
    },
  },
  cine_in: {
    // a guided moment takes the camera: a soft low push of air with a sub under it, felt more than heard (no UI beep:
    // the station isn't speaking, your attention is being turned)
    gain: 0.8, precise: true, minGap: 0.5,
    run: (v) => {
      thump(v, 0, 74, 41, 0.75, 0.3, 0.35);
      v.noise({ dur: 0.9, g: 0.1, a: 0.32, kind: 'pink', wet: 0.45, filter: [bp([260, 900], 1.3), lp(1800)] });
      v.noise({ t: 0.08, dur: 0.6, g: 0.035, a: 0.25, wet: 0.6, filter: bp([2600, 4200], 2.5) });
    },
  },
  hull_tick: {
    // a hull plate letting go of thermal stress: a dry transient, a short inharmonic plate ring, a small knock through
    // the frame, and the room carrying it. Pitched by the caller: duller as the metal expands, crisper as it contracts.
    gain: 0.8, minGap: 0.03, slap: 0.5,
    run: (v) => {
      click(v, 0, rand(0.25, 0.4), rand(2600, 4600));
      v.tone({ f: rand(1700, 3300), dur: rand(0.07, 0.2), g: 0.085, a: 0.0006, wet: 0.6, fm: { ratio: pick([2.76, 3.14, 1.48, 2.32]), index: rand(1.4, 3), decay: 0.035 } });
      thump(v, 0, rand(260, 420), rand(140, 210), 0.05, 0.16, 0.45);
      if (Math.random() < 0.35) v.tone({ t: 0.004, f: rand(5200, 7800), dur: 0.03, g: 0.03, wet: 0.5 }); // a glint on top
    },
  },
  hull_groan: {
    // the whole structure taking a load it wasn't built for: a low stressed moan that sags in pitch, a higher strained
    // partial, crackle along the seams, a sub rumble, and a last pop as something settles
    gain: 0.9, minGap: 2,
    run: (v) => {
      v.tone({ f: [rand(72, 96), rand(46, 58)], dur: 2.1, a: 0.28, g: 0.15, type: 'sawtooth', filter: bp([560, 240], 3), vib: { rate: rand(6, 11), depth: 4 }, wet: 0.85 });
      v.tone({ t: 0.15, f: [rand(150, 190), rand(105, 125)], dur: 1.6, a: 0.3, g: 0.06, type: 'sawtooth', filter: bp(920, 5), vib: { rate: rand(14, 22), depth: 9 }, wet: 0.9 });
      v.grains(16, 0.2, 1.6, 900, 3200, 0.07, 0.7, 14);
      v.noise({ dur: 2.3, a: 0.3, g: 0.12, kind: 'brown', filter: lp(160), wet: 0.6 });
      const pop = rand(1.4, 1.95);
      click(v, pop, 0.3, 1800);
      ring(v, pop, rand(420, 700), 0.7, 0.08, 0.8);
    },
  },
  // ---- the impact (src/game/impact.ts): something huge hits the station; these are what reach you inside
  impact_far: {
    // a hit on another section, heard through the frame: no air crack, the steel carries it. A dull concussion, the
    // structure ringing in its lowest modes like a struck bell, the boom rolling through the decks, a settling moan
    slap: 0.8, gain: 1.25,
    run: (v) => {
      thump(v, 0, 52, 19, 2.4, 1.5, 0.5);
      thump(v, 0.03, 95, 34, 0.6, 0.7, 0.3);
      v.noise({ dur: 0.35, g: 0.7, kind: 'brown', filter: lp([900, 90]), wet: 0.5 });
      v.noise({ t: 0.05, dur: 4.8, a: 0.2, g: 0.75, kind: 'brown', filter: lp([520, 45]), wet: 0.85 });
      for (const [f, d, g] of [[31, 5.5, 0.28], [47.3, 4.8, 0.22], [71.8, 3.6, 0.16], [113, 2.6, 0.1], [182, 1.8, 0.06]] as const)
        v.tone({ t: 0.02, f: f * rand(0.97, 1.03), dur: d, g, a: 0.004, wet: 0.9, fm: { ratio: pick([1.48, 2.32, 2.76]), index: rand(0.6, 1.4), decay: d * 0.4 } });
      v.grains(26, 0.1, 2.2, 700, 4200, 0.05, 0.6, 12);
      v.tone({ t: 1.4, f: [rand(78, 92), rand(48, 56)], dur: 3, a: 0.6, g: 0.1, type: 'sawtooth', filter: bp([480, 220], 3), vib: { rate: rand(5, 8), depth: 3 }, wet: 1 });
    },
  },
  impact_sub: {
    // what the body feels in the same instant: a pressure push, below hearing almost, through the soles (never recorded:
    // it is the layer that keeps the weight however the recording sits)
    gain: 1.0,
    run: (v) => {
      v.tone({ f: [44, 24], dur: 1.4, g: 0.9, a: 0.006, shape: 'soft' });
      v.tone({ f: [66, 30], dur: 0.5, g: 0.45, a: 0.003, shape: 'soft' });
      v.noise({ dur: 0.9, g: 0.35, kind: 'brown', filter: lp([220, 40]) });
    },
  },
  structure_strain: {
    // the frame working against the new load: long moans in two registers, seams crackling, a rivet letting go
    slap: 0.6, gain: 0.85, minGap: 0.8,
    run: (v) => {
      const d = rand(3, 4.2);
      v.tone({ f: [rand(60, 85), rand(38, 50)], dur: d, a: 0.5, g: 0.14, type: 'sawtooth', filter: bp([420, 180], 3.5), vib: { rate: rand(4, 9), depth: 5 }, wet: 0.9 });
      v.tone({ t: 0.4, f: [rand(130, 170), rand(95, 120)], dur: d * 0.7, a: 0.4, g: 0.05, type: 'sawtooth', filter: bp(780, 6), vib: { rate: rand(12, 20), depth: 8 }, wet: 0.9 });
      v.grains(22, 0.3, d * 0.8, 700, 2600, 0.06, 0.7, 14);
      for (let i = 0; i < 2; i++) { const p = rand(0.6, d); click(v, p, 0.35, rand(1400, 2600)); ring(v, p, rand(380, 900), 0.6, 0.06, 0.85); }
      v.noise({ dur: d, a: 0.5, g: 0.1, kind: 'brown', filter: lp(140), wet: 0.6 });
    },
  },
  debris_rain: {
    // grit, rime and loose fasteners shaken off the ceiling, landing on plate and grating
    slap: 0.4, gain: 0.7, minGap: 0.15,
    run: (v) => {
      debris(v, 0.05, 34, 2.2, 0.12, 0.5);
      v.grains(60, 0, 2.4, 2500, 9000, 0.05, 0.4, 6, 1.2);
      v.noise({ dur: 2.2, a: 0.3, g: 0.06, kind: 'pink', filter: [hp(1800), bp([5000, 3000], 0.7)], wet: 0.4 });
    },
  },
  power_drop: {
    // the room's power going: contactors banging open, the mains hum sagging away, one thunk of darkness
    slap: 0.7, gain: 0.85,
    run: (v) => {
      for (let i = 0; i < 4; i++) { const t = i * rand(0.03, 0.07); click(v, t, 0.5, rand(1300, 2400)); thump(v, t, rand(180, 260), 80, 0.08, 0.4); }
      v.tone({ f: [120, 38], dur: 1.6, g: 0.22, type: 'sawtooth', filter: lp([1400, 120]), sweep: 1.3, wet: 0.5 });
      v.tone({ f: [60, 22], dur: 1.6, g: 0.3, sweep: 1.3, wet: 0.4 });
      thump(v, 0.12, 70, 30, 0.5, 0.8, 0.5);
      v.noise({ t: 0.02, dur: 0.25, g: 0.25, filter: bp(3200, 1.5), wet: 0.3 });
    },
  },
  power_restore: {
    // a bank of fixtures coming back: relays in a ragged row, ballasts humming up, tubes pinging as they strike
    slap: 0.7, gain: 0.75, minGap: 0.2,
    run: (v) => {
      for (let i = 0; i < 5; i++) { const t = i * rand(0.07, 0.16); click(v, t, 0.45, rand(1500, 2800)); thump(v, t, 220, 110, 0.05, 0.3); v.tone({ t: t + 0.02, f: rand(2400, 4200), dur: 0.12, g: 0.03, wet: 0.6 }); }
      v.tone({ t: 0.1, f: [40, 120], dur: 1.8, a: 0.4, g: 0.18, type: 'sawtooth', filter: lp(900), sweep: 0.6, wet: 0.4 });
      v.noise({ t: 0.2, dur: 1.6, a: 0.4, g: 0.05, filter: bp(7000, 4), wet: 0.3 });
    },
  },
  bulkhead_slam: {
    // an emergency bulkhead dropping under its own weight: the pneumatic latch letting go, a falling rush, the sill boom
    slap: 1, gain: 1.15, minGap: 0.1,
    run: (v) => {
      v.noise({ dur: 0.18, g: 0.5, filter: [hp(1500), bp(4200, 0.8)] });
      whoosh(v, 0.05, 0.3, 0.25, 600, 1800, 0.2);
      thump(v, 0.32, 75, 24, 1.1, 1.3, 0.5); ring(v, 0.33, 120, 1.8, 0.25, 0.8); ring(v, 0.34, 207, 1.2, 0.12, 0.8);
      v.noise({ t: 0.32, dur: 0.6, g: 0.6, kind: 'brown', filter: lp([1600, 160]), wet: 0.6 });
      for (let i = 0; i < 3; i++) click(v, 0.5 + i * 0.07, 0.25, 2200);
    },
  },
  impact_klaxon: {
    // one cycle of the station's impact horn: a growled two-partial blast that swells and sags (repeated by the caller)
    slap: 0.6, gain: 0.55, minGap: 0.8,
    run: (v) => {
      for (const [f, g] of [[330, 0.16], [392, 0.11], [165, 0.08]] as const)
        v.tone({ f: [f * 0.9, f], dur: 1.15, sweep: 0.25, a: 0.08, rel: 0.2, g, type: 'sawtooth', filter: lp(2200), vib: { rate: 31, depth: 6 }, wet: 0.6 });
    },
  },
  fixture_short: {
    // a lamp shorting: an arc buzzing and snapping, then the spray
    slap: 0.5, gain: 0.65, minGap: 0.1,
    run: (v) => {
      v.tone({ f: 100, dur: 0.9, g: 0.12, type: 'sawtooth', filter: bp(2400, 1.4), shape: 'hard', wet: 0.3 });
      v.grains(40, 0, 1.0, 1800, 9000, 0.12, 0.3, 4, 1.1);
      for (let i = 0; i < 6; i++) click(v, rand(0, 0.9), rand(0.3, 0.7), rand(2500, 6000));
      v.noise({ dur: 1.2, g: 0.1, filter: [hp(3000), bp([7000, 4000], 0.8)], wet: 0.3 });
    },
  },
  lamp_creak: {
    // a pendant's pivot taking the swing: a slow stick-slip creak
    slap: 0.4, gain: 0.5, minGap: 0.3,
    run: (v) => {
      const d = rand(0.5, 0.9);
      v.tone({ f: [rand(210, 280), rand(160, 210)], dur: d, a: 0.12, g: 0.07, type: 'sawtooth', filter: bp(1100, 6), vib: { rate: rand(28, 45), depth: 14 }, wet: 0.7 });
      v.grains(10, 0.05, d, 900, 2400, 0.03, 0.6, 16);
    },
  },
  // ---- the sleeper board (src/render/sleeperboard.ts): HALCYON's vault telemetry. Gentle and clinical on purpose: the
  // worst news in the level arrives as a polite chime and a patter of soft ticks under SPARK's voice.
  board_alert: {
    // signal loss: three soft bell tones stepping down a minor triad, the last one left to ring
    gain: 0.75, precise: true, minGap: 1.5, slap: 0.3,
    run: (v) => {
      ([[659.3, 0, 0.55], [523.3, 0.2, 0.6], [440, 0.4, 1.4]] as const).forEach(([f, t, d]) => {
        v.tone({ t, f, dur: d, g: 0.13, a: 0.004, wet: 0.65, fixed: true, fm: { ratio: 2.0, index: 0.9, decay: 0.12 } });
        v.tone({ t, f: f * 2, dur: d * 0.5, g: 0.025, a: 0.004, wet: 0.7, fixed: true });
      });
    },
  },
  board_tick: {
    // one pod's telemetry dropping out: a tiny, soft data blip (pitched by the caller as the count falls)
    gain: 0.55, minGap: 0.02,
    run: (v) => {
      v.tone({ f: rand(1900, 2300), dur: 0.03, g: 0.09, a: 0.0008, wet: 0.35, filter: lp(5000) });
      v.noise({ dur: 0.008, g: 0.025, a: 0.0003, filter: bp(6000, 1.5) });
    },
  },
  board_settle: {
    // the final count locking in: a low two-note fall that resolves, soft as a sigh (pitch: up for a wake, down for sleep)
    gain: 0.7, precise: true, minGap: 0.8, slap: 0.3,
    run: (v) => {
      v.tone({ f: 392, dur: 0.5, g: 0.11, a: 0.01, wet: 0.6, fixed: true, fm: { ratio: 3, index: 0.5, decay: 0.1 } });
      v.tone({ t: 0.16, f: 261.6, dur: 1.5, g: 0.12, a: 0.012, wet: 0.7, fixed: true, fm: { ratio: 2, index: 0.4, decay: 0.2 } });
      v.tone({ t: 0.16, f: 130.8, dur: 1.2, g: 0.05, a: 0.03, wet: 0.5, fixed: true });
    },
  },
  board_boot: {
    // a big panel powering up: a relay clack, the backlight's inverter whine rising and settling, a ready blip
    gain: 0.7, precise: true, minGap: 1, slap: 0.4,
    run: (v) => {
      click(v, 0, 0.3, 2400); thump(v, 0, 160, 90, 0.08, 0.12, 0.3);
      v.tone({ t: 0.03, f: [380, 1450], sweep: 0.5, dur: 0.75, g: 0.035, a: 0.05, wet: 0.4, fixed: true, filter: lp(4000) });
      v.tone({ t: 0.03, f: [9500, 12500], sweep: 0.6, dur: 0.9, g: 0.006, a: 0.1, fixed: true });
      v.tone({ t: 0.78, f: 1318.5, dur: 0.12, g: 0.07, a: 0.002, wet: 0.4, fixed: true });
      v.tone({ t: 0.9, f: 1760, dur: 0.22, g: 0.06, a: 0.002, wet: 0.5, fixed: true });
    },
  },
  hull_caution: {
    // a HULL ΔT panel's caution as the hull steps up a band: two soft pings a fourth apart through a small panel
    // speaker, the second left to ring. Pitched up by the caller for each band higher.
    gain: 0.6, precise: true, minGap: 1.2, slap: 0.35,
    run: (v) => {
      ([[1046.5, 0, 0.2], [1396.9, 0.15, 0.75]] as const).forEach(([f, t, d]) => {
        v.tone({ t, f, dur: d, g: 0.1, a: 0.003, wet: 0.5, fm: { ratio: 3, index: 0.35, decay: 0.08 }, filter: bp(1900, 0.6) });
      });
      v.tone({ t: 0.15, f: 698.5, dur: 0.55, g: 0.028, a: 0.012, wet: 0.55 });
    },
  },
  core_gaze: {
    // HALCYON's core array turning to look at you: hundreds of small panels pivoting on their servos in a wave (a dense,
    // rising rustle of ticks that settles), a glassy shimmer as they catch the light, the core's hum falling a fifth
    gain: 0.85, precise: true, minGap: 4, slap: 0.2,
    run: (v) => {
      v.tone({ f: [82.4, 55], sweep: 1.4, dur: 3.6, a: 0.9, rel: 1.4, g: 0.1, wet: 0.6, fixed: true, shape: 'soft' });
      v.tone({ f: [164.8, 110], sweep: 1.4, dur: 3.2, a: 1.0, rel: 1.2, g: 0.022, type: 'sawtooth', filter: lp(520), wet: 0.6, fixed: true });
      for (let k = 0; k < 4; k++) v.grains(18 + k * 10, 0.1 + k * 0.28, 0.7, 2400, 8500, 0.045 - k * 0.006, 0.45, 14, 1);
      v.tinkles(24, 0.35, 1.9, 3800, 11000, 0.03, 0.8, 1);
      v.noise({ t: 0.05, dur: 2.4, a: 0.9, rel: 0.9, g: 0.035, kind: 'pink', filter: bp([1100, 3600], 1.2), wet: 0.6 });
    },
  },
  // ---- your pod (the cold open): the lap bar's lock taking your weight, the clamps letting go, the unit's chime,
  // the rams lifting the capsule upright
  restraint_strain: {
    // you push against the bar: a servo whines up against the load, a strap creaks, the lock's ratchet knocks once
    gain: 0.8, minGap: 0.25, slap: 0.5,
    run: (v) => {
      v.tone({ f: [rand(170, 210), rand(260, 320)], dur: 0.45, a: 0.04, g: 0.05, type: 'sawtooth', filter: bp(900, 3), wet: 0.3 });
      v.tone({ f: [rand(120, 160), rand(90, 120)], dur: rand(0.3, 0.5), a: 0.05, g: 0.06, type: 'sawtooth', filter: bp(rand(600, 900), 7), vib: { rate: rand(30, 45), depth: 18 }, wet: 0.3 });
      thump(v, 0.05, 140, 70, 0.08, 0.35, 0.2); click(v, 0.05, 0.35, 2600); click(v, 0.09, 0.2, 1800);
      v.noise({ t: 0.02, dur: 0.25, g: 0.05, kind: 'pink', filter: bp(1400, 1.5), wet: 0.3 });
    },
  },
  restraint_release: {
    // three clamp pawls snap back in quick succession, the bar's damper sighs as it drops
    gain: 0.85, precise: true, minGap: 1, slap: 0.5,
    run: (v) => {
      for (let i = 0; i < 3; i++) { click(v, i * 0.07, 0.55, 2200 + i * 300); thump(v, i * 0.07, 180, 90, 0.07, 0.3, 0.3); }
      v.noise({ t: 0.22, dur: 0.6, a: 0.05, g: 0.12, filter: [hp(1800), bp([4200, 2000], 0.8)], wet: 0.4 });
      thump(v, 0.75, 110, 60, 0.15, 0.4, 0.4); click(v, 0.75, 0.3, 1600);
    },
  },
  thaw_chime: {
    // the unit's own completion tone: clinical, a rising major third and a soft resolve
    gain: 0.7, precise: true, minGap: 2, slap: 0.3,
    run: (v) => {
      ([[783.99, 0, 0.35], [987.77, 0.16, 0.4], [1174.66, 0.32, 1.1]] as const).forEach(([f, t, d]) => {
        v.tone({ t, f, dur: d, g: 0.1, a: 0.004, wet: 0.55, fixed: true, fm: { ratio: 2, index: 0.6, decay: 0.15 } });
      });
    },
  },
  pod_hydraulic: {
    // the rams take the capsule's weight: a pump surging under load, the fluid hissing through the valves, the frame groaning
    gain: 0.85, precise: true, minGap: 2, slap: 0.6,
    run: (v) => {
      thump(v, 0, 90, 45, 0.25, 0.6, 0.3); click(v, 0, 0.4, 1500);
      v.tone({ t: 0.05, f: [55, 82], sweep: 0.8, dur: 3.2, a: 0.25, rel: 0.6, g: 0.12, type: 'sawtooth', filter: lp(420), wet: 0.4 });
      v.tone({ t: 0.05, f: [110, 164], sweep: 0.8, dur: 3.2, a: 0.3, rel: 0.6, g: 0.04, type: 'square', filter: bp(700, 2), wet: 0.4 });
      v.noise({ t: 0.1, dur: 3.0, a: 0.3, rel: 0.5, g: 0.07, filter: [hp(2500), bp([5200, 3000], 0.7)], wet: 0.5 });
      v.tone({ t: 1.2, f: [rand(140, 180), rand(100, 130)], dur: 1.2, a: 0.2, g: 0.04, type: 'sawtooth', filter: bp(800, 6), vib: { rate: 26, depth: 12 }, wet: 0.7 });
      thump(v, 3.25, 70, 38, 0.3, 0.8, 0.5); click(v, 3.25, 0.5, 1200); v.noise({ t: 3.25, dur: 0.5, g: 0.12, kind: 'brown', filter: lp(400), wet: 0.6 });
    },
  },
  cine_skip: {
    // hold-to-skip went through: a quick falling rush, like a held breath let go
    gain: 0.75, precise: true, minGap: 0.3,
    run: (v) => {
      v.noise({ dur: 0.32, g: 0.16, a: 0.03, kind: 'pink', wet: 0.3, filter: [bp([2600, 380], 1.6)] });
      thump(v, 0.02, 120, 55, 0.22, 0.18, 0.2);
      click(v, 0, 0.05, 2400);
    },
  },
  heartbeat: {
    // lub-dub: two sub thumps with a chest-cavity knock, felt more than heard
    gain: 1.1, precise: true,
    run: (v) => {
      thump(v, 0, 62, 38, 0.16, 0.9);
      v.noise({ dur: 0.05, g: 0.18, kind: 'pink', filter: lp(180) });
      thump(v, 0.17, 54, 34, 0.2, 0.65);
      v.noise({ t: 0.17, dur: 0.05, g: 0.12, kind: 'pink', filter: lp(160) });
    },
  },
  exhale: {
    gain: 0.7,
    run: (v) => {
      v.noise({ dur: 0.9, g: 0.25, a: 0.12, kind: 'pink', filter: [bp([900, 500], 1.2), lp(2400)] });
      v.noise({ t: 0.05, dur: 0.7, g: 0.08, a: 0.1, filter: bp([3200, 1800], 2) });
    },
  },
  spark_chirp: {
    gain: 0.8,
    run: (v) => {
      const notes = [1.0, 1.26, 0.84, 1.5, 1.12].slice(0, 4 + Math.floor(Math.random() * 2));
      let t = 0;
      for (const n of notes) {
        const f = 1100 * n * rand(0.97, 1.03);
        const d = rand(0.045, 0.085);
        v.tone({ t, f: [f * rand(0.8, 1.1), f * rand(1.0, 1.3)], dur: d, g: 0.2, type: 'square', filter: bp(2200, 1.2), shape: 'crush', a: 0.003, wet: 0.2 });
        t += d + rand(0.01, 0.04);
      }
      v.noise({ dur: t, g: 0.03, filter: bp(3500, 2), shape: 'crush' });
    },
  },
  halcyon_voice: {
    gain: 0.7, precise: true,
    run: (v) => {
      // breathy formant pad: two detuned saws -> three vowel formants, slow vibrato, breath noise
      const f0 = 311;
      const formants: Array<[number, number, number]> = [[750, 8, 1], [1150, 9, 0.6], [2800, 10, 0.25]];
      for (const [ff, q, g] of formants) {
        for (const [mul, det] of [[1, -9], [1, 8], [1.2, 3]] as const) {
          v.tone({
            f: f0 * mul, dur: 1.6, a: 0.45, rel: 0.7, g: 0.1 * g, type: 'sawtooth', detune: det, wet: 0.8,
            filter: [{ type: 'bandpass', f: ff, q }], vib: { rate: 5.2, depth: 0.006 }, fixed: true,
          });
        }
      }
      v.noise({ dur: 1.6, a: 0.5, rel: 0.7, g: 0.07, kind: 'pink', filter: [bp(1500, 1.5), hp(500)], wet: 0.8 });
      v.noise({ dur: 1.6, a: 0.5, rel: 0.7, g: 0.04, filter: bp(3600, 3), wet: 0.9 });
    },
  },

  rung_metal: {
    gain: 0.72,
    run: (v) => {
      thump(v, 0, rand(150, 195), 74, 0.065, 0.32);
      click(v, 0.003, 0.32, rand(2100, 2700));
      ring(v, 0.002, rand(470, 570), 0.22, 0.23, 0.5);
      ring(v, 0.008, rand(985, 1180), 0.12, 0.10, 0.42);
      v.noise({ t: 0.012, dur: 0.07, g: 0.14, filter: bp(1500, 1.6) });
    },
  },
  rung_ice: {
    gain: 0.75,
    run: (v) => {
      thump(v, 0, 175, 65, 0.064, 0.29);
      v.grains(8, 0.004, 0.085, 1800, 7100, 0.22, 0.18, 3);
      ring(v, 0.027, rand(470, 540), 0.14, 0.13, 0.42);
      click(v, 0.064, 0.13, 1700);
    },
  },
  mantle_grab: {
    gain: 0.66,
    run: (v) => {
      thump(v, 0, 165, 62, 0.07, 0.42);
      click(v, 0.016, 0.16, 1700);
      v.noise({ t: 0.026, dur: 0.12, a: 0.02, g: 0.18, kind: 'pink', filter: bp(870, 1.2) });
    },
  },
  climb_breath: {
    gain: 0.62,
    run: (v) => {
      v.noise({ dur: 0.39, a: 0.10, g: 0.22, kind: 'pink', filter: [bp(680, 0.9), lp(2500)] });
      v.noise({ t: 0.43, dur: 0.37, a: 0.04, g: 0.25, kind: 'pink', filter: [bp(1040, 0.8), lp(2900)] });
    },
  },
  gear_ratchet: {
    gain: 0.72,
    run: (v) => {
      click(v, 0, 0.35, rand(2100, 2700));
      click(v, 0.042, 0.22, rand(1100, 1500));
      ring(v, 0.004, 430, 0.145, 0.14, 0.35);
      v.noise({ t: 0.012, dur: 0.055, g: 0.14, filter: bp(1250, 1.1) });
    },
  },
  gear_latch: {
    gain: 0.79,
    run: (v) => {
      thump(v, 0, 191, 62, 0.14, 0.64, 0.4);
      click(v, 0.008, 0.43, 1580);
      ring(v, 0.016, 340, 0.26, 0.21, 0.5);
      click(v, 0.083, 0.19, 2170);
    },
  },
  button_slap: {
    gain: 0.95,
    run: (v) => {
      // A gloved palm on a big spring button: the slap, the contact block snapping over, then the cap coming back.
      thump(v, 0, 175, 66, 0.12, 0.72, 0.12);
      v.noise({ dur: 0.045, a: 0.001, g: 0.5, kind: 'pink', filter: [bp(720, 0.8), lp(2600)] });
      click(v, 0.012, 0.62, 1900);
      click(v, 0.15, 0.24, 2700);
    },
  },
  // The loose grating on the crane's walk: clips let go, it lands 18 m down. And the smashed door button, shorting out.
  panel_break: {
    gain: 1,
    run: (v) => {
      thump(v, 0, 150, 48, 0.25, 1, 0.2); click(v, 0, 0.8, 1700); click(v, 0.09, 0.5, 2200);
      v.noise({ t: 0.15, dur: 0.6, a: 0.1, rel: 0.3, g: 0.4, kind: 'pink', filter: [bp(600, 1.2), lp(2200)] });
    },
  },
  panel_crash: {
    gain: 1,
    run: (v) => {
      thump(v, 0, 90, 28, 0.8, 1.2, 0.5); thump(v, 0.32, 80, 32, 0.3, 0.5, 0.3);
      for (let i = 0; i < 5; i++) click(v, 0.02 + i * 0.11, 0.4 - i * 0.06, 1600);
    },
  },
  spark_short: {
    gain: 0.7, minGap: 0.2,
    run: (v) => {
      for (let i = 0; i < 9; i++) click(v, i * i * 0.007, 0.7 - i * 0.06, 2600 + (i % 4) * 500);
      v.noise({ dur: 0.3, a: 0.002, g: 0.4, kind: 'white', filter: bp(3400, 0.8) });
    },
  },
  // The freight gate: a lock bar drawn to its stop, the leaves breaking free and rolling, the brake and the end stop.
  gate_bolt: {
    gain: 1, minGap: 0.05,
    run: (v) => {
      v.noise({ dur: 0.2, a: 0.02, g: 0.4, kind: 'pink', filter: [bp(900, 0.9), lp(2400)] });
      thump(v, 0.19, 120, 44, 0.3, 1, 0.25); click(v, 0.19, 0.5, 1500);
    },
  },
  gate_run: {
    gain: 1,
    run: (v) => {
      click(v, 0, 0.7, 1400); thump(v, 0, 90, 36, 0.4, 0.9, 0.3);
      v.noise({ t: 0.15, dur: 2.3, a: 0.3, rel: 0.5, g: 0.6, kind: 'brown', filter: lp(420), wet: 0.4 });
      for (let i = 0; i < 14; i++) click(v, 0.25 + i * 0.155, 0.2, 1500 + (i % 3) * 260);
    },
  },
  gate_stop: {
    gain: 1,
    run: (v) => {
      thump(v, 0, 78, 26, 0.9, 1.2, 0.5); thump(v, 0.17, 70, 30, 0.35, 0.4, 0.4);
      for (let i = 0; i < 4; i++) click(v, 0.06 + i * 0.07, 0.24, 1800);
    },
  },
  lever_pull: {
    gain: 0.95,
    run: (v) => {
      // A close steel pawl bites, then drags under the load of the release linkage.
      thump(v, 0, 220, 104, 0.11, 0.54, 0.1);
      click(v, 0.004, 0.54, 2380);
      v.noise({ t: 0.012, dur: 0.18, a: 0.029, rel: 0.085, g: 0.59, wet: 0.13,
        filter: [bp([1640, 790], 1.25), lp(3850)] });
      click(v, 0.063, 0.32, 1750);
      ring(v, 0.064, 690, 0.17, 0.23, 0.28);
    },
  },
  trolley_gate_swing: {
    gain: 1.12,
    run: (v) => {
      const swing = T.quarantine.gateOpenTime;
      // The bolt retracts and the counterweight pulls the hinge through its bearings.
      thump(v, 0, 103, 53, 0.21, 0.67, 0.22);
      v.noise({ dur: 0.09, g: 0.7, kind: 'pink', filter: bp(590, 0.9), wet: 0.2 });
      ring(v, 0.009, 253, 0.29, 0.2, 0.3);
      v.noise({ t: 0.018, dur: swing - 0.018, a: swing * 0.27, rel: swing * 0.29, g: 0.74, kind: 'pink', wet: 0.25,
        filter: [bp([680, 350], 1.18), lp(3100)] });
      v.tone({ t: 0.03, dur: swing - 0.03, a: swing * 0.21, rel: swing * 0.28, f: [167, 91], g: 0.26,
        type: 'triangle', filter: lp(930), vib: { rate: 24, depth: 0.036 }, wet: 0.2 });
      for (const beat of [0.28, 0.43, 0.61]) {
        v.noise({ t: swing * beat, dur: 0.063, g: 0.39, kind: 'pink', filter: bp(980, 1.4), wet: 0.18 });
      }
    },
  },
  trolley_gate_stop: {
    gain: 1.08,
    run: (v) => {
      // The leaf hits the pocket, then the bars and counterweight settle.
      thump(v, 0, 125, 49, 0.29, 0.88, 0.28);
      v.noise({ dur: 0.135, g: 0.73, kind: 'pink', filter: lp([2930, 390]), wet: 0.37 });
      ring(v, 0.004, 286, 0.38, 0.29, 0.48);
      ring(v, 0.006, 618, 0.24, 0.19, 0.42);
      thump(v, 0.074, 153, 68, 0.13, 0.33, 0.24);
      click(v, 0.078, 0.25, 1580);
    },
  },
  valve_turn: {
    gain: 0.88,
    run: (v) => {
      // The stem takes the load, scrapes through the packing, then the spoke is caught again.
      thump(v, 0, 143, 88, 0.071, 0.24, 0.14);
      const scrape = rand(720, 910);
      v.noise({ t: 0.008, dur: 0.154, a: 0.048, rel: 0.064, g: 0.6, wet: 0.11,
        filter: [bp([scrape, scrape * 0.72], 1.45), lp(2650)] });
      v.tone({ t: 0.022, f: [scrape * 0.56, scrape * 0.44], dur: 0.125, a: 0.026, g: 0.05,
        type: 'triangle', vib: { rate: 27, depth: 0.028 }, wet: 0.12 });
      click(v, 0.009, 0.34, 1320);
      click(v, 0.112, 0.19, 2420);
      ring(v, 0.11, rand(575, 680), 0.087, 0.14, 0.2);
    },
  },
  valve_stop: {
    gain: 0.83,
    run: (v) => {
      thump(v, 0, 180, 114, 0.083, 0.42, 0.2);
      click(v, 0.003, 0.59, 2030);
      ring(v, 0.008, 486, 0.17, 0.24, 0.25);
      ring(v, 0.01, 1070, 0.08, 0.12, 0.19);
    },
  },
  pipe_shut: {
    gain: 0.98,
    run: (v) => {
      // A pressure knock through the supply header as the moving water hits the closed gate.
      thump(v, 0, 93, 46, 0.22, 0.54, 0.3);
      v.noise({ dur: 0.28, a: 0.009, g: 0.62, kind: 'brown', filter: bp([185, 85], 1.1), wet: 0.26 });
      ring(v, 0.017, 218, 0.23, 0.22, 0.35);
      thump(v, 0.103, 72, 48, 0.13, 0.16, 0.3);
    },
  },
  pipe_gurgle: {
    gain: 0.95,
    run: (v) => {
      // Air gulped past a slug of water in a part-empty pipe. Each bubble's note climbs as it closes.
      let at = 0;
      for (let i = 0; i < 3; i++) {
        const f = rand(88, 116) * (1 + i * 0.13), dur = rand(0.17, 0.25), g = 0.58 - i * 0.13;
        v.tone({ t: at, f: [f, f * 1.8], dur, a: 0.026, g, shape: 'soft', filter: lp(560), wet: 0.36 });
        v.tone({ t: at + 0.012, f: [f * 2.35, f * 3.9], dur: dur * 0.72, a: 0.018, g: g * 0.34, filter: lp(980), wet: 0.42 });
        v.noise({ t: at, dur: dur * 1.2, a: 0.035, g: g * 0.9, kind: 'brown', filter: bp([165, 340], 1.7), wet: 0.3 });
        at += rand(0.12, 0.19);
      }
      // The bore rings on after it.
      v.noise({ t: 0.02, dur: 0.62, a: 0.09, g: 0.5, kind: 'pink', filter: bp(271, 8.5), wet: 0.5 });
      v.noise({ t: 0.05, dur: 0.5, a: 0.12, g: 0.16, kind: 'pink', filter: bp([720, 480], 1.4), wet: 0.4 });
    },
  },
  pipe_drip: {
    gain: 0.6,
    run: (v) => {
      // One drop into the puddle left in the pipe, and the empty bore handing it back.
      const f = rand(500, 590);
      for (const [t, g] of [[0, 0.5], [0.23, 0.19], [0.47, 0.085], [0.74, 0.036]] as const) {
        v.tone({ t, f: [f, f * 1.72], dur: 0.11, sweep: 0.045, a: 0.002, g, filter: lp(1500 - t * 900), wet: 0.85 });
        v.noise({ t, dur: 0.19, a: 0.004, g: g * 0.55, kind: 'pink', filter: bp(271, 7), wet: 0.7 });
      }
      click(v, 0, 0.1, 2300);
    },
  },

  // ---------------------------------------------------------------- surface-aware footsteps
  // heel + toe layers; the surface decides the character. All slightly randomised so no two steps match.
  step_plate: {
    gain: 0.7,
    run: (v) => {
      thump(v, 0, rand(120, 160), 55, 0.09, 0.5);
      ring(v, 0.003, rand(380, 620), rand(0.12, 0.2), 0.06, 0.35); // hollow deck plate
      click(v, rand(0.0, 0.008), rand(0.12, 0.22), rand(1600, 2600));
      v.noise({ t: 0.05, dur: 0.05, g: 0.12, kind: 'pink', filter: bp(rand(1500, 2600), 1.5) }); // toe
    },
  },
  step_grate: {
    gain: 0.75,
    run: (v) => {
      thump(v, 0, rand(140, 180), 70, 0.07, 0.35);
      for (let i = 0; i < 4; i++) v.tone({ t: 0.004 + i * rand(0.012, 0.025), f: rand(900, 2600), dur: rand(0.05, 0.12), g: 0.06, fm: { ratio: rand(2.1, 3.3), index: 2, decay: 0.04 }, wet: 0.3 }); // bars rattle
      v.noise({ dur: 0.08, g: 0.25, filter: bp(rand(2500, 4000), 2) });
      ring(v, 0.01, rand(200, 300), 0.3, 0.05, 0.6); // the open space below rings
    },
  },
  step_rubber: {
    gain: 0.65,
    run: (v) => {
      thump(v, 0, rand(100, 130), 50, 0.1, 0.55);
      v.noise({ dur: 0.06, g: 0.3, kind: 'pink', filter: lp(rand(500, 800)) });
      v.noise({ t: 0.045, dur: 0.04, g: 0.08, kind: 'pink', filter: bp(1200, 2) });
    },
  },
  step_tile: {
    gain: 0.65,
    run: (v) => {
      click(v, 0, rand(0.3, 0.42), rand(2600, 3600)); // hard heel tap
      thump(v, 0, rand(150, 190), 80, 0.06, 0.32);
      v.noise({ t: 0.002, dur: 0.05, g: 0.15, filter: bp(rand(3000, 4500), 3), wet: 0.4 });
      if (Math.random() < 0.18) v.tone({ t: 0.05, f: [rand(2600, 3200), rand(3400, 4200)], dur: 0.07, g: 0.025, type: 'sawtooth', filter: bp(3500, 6) }); // sole squeak
    },
  },
  step_concrete: {
    gain: 0.7,
    run: (v) => {
      thump(v, 0, rand(110, 140), 50, 0.08, 0.5);
      v.grains(7, 0.0, 0.07, 2500, 7000, 0.12, 0.1, 4); // grit under the boot
      v.noise({ dur: 0.09, g: 0.25, kind: 'pink', filter: lp(rand(900, 1400)) });
    },
  },
  step_ice: {
    gain: 0.75,
    run: (v) => {
      thump(v, 0, rand(120, 150), 60, 0.07, 0.4);
      v.grains(12, 0.0, 0.12, 3000, 9500, 0.16, 0.2, 7); // frost crunch
      v.noise({ t: 0.02, dur: 0.14, g: 0.12, filter: [hp(4000), bp(rand(6000, 8000), 1)] });
      if (Math.random() < 0.15) v.tone({ t: 0.05, f: [rand(1200, 2000), rand(500, 800)], dur: 0.25, g: 0.05, wet: 0.6, fm: { ratio: 3.7, index: 2, decay: 0.15 } }); // ice sheet pings
    },
  },
  /** hardsuit foley: fabric swish, buckles, a pouch rattle */
  suit_foley: {
    gain: 0.5, minGap: 0.1,
    run: (v) => {
      v.noise({ dur: rand(0.12, 0.2), a: 0.04, g: 0.12, kind: 'pink', filter: [hp(1200), bp(rand(2500, 4000), 0.8)] });
      if (Math.random() < 0.6) v.tinkles(2, 0.03, 0.08, 3500, 6500, 0.05, 0.1);
    },
  },
  /** push-off: short exhale through the helmet + suit servo whine */
  jump_effort: {
    gain: 0.55, minGap: 0.15,
    run: (v) => {
      v.noise({ dur: 0.16, a: 0.015, g: 0.18, kind: 'pink', filter: [bp(1100, 1.2), lp(3200)] });
      v.tone({ f: [420, 900], dur: 0.18, g: 0.03, type: 'sawtooth', filter: bp(1800, 4) });
    },
  },
  // ---------------------------------------------------------------- environment one-shots (positional emitters)
  arc_crackle: {
    gain: 0.8,
    run: (v) => {
      const n = 6 + Math.floor(Math.random() * 10);
      for (let i = 0; i < n; i++) { const t = Math.pow(Math.random(), 1.6) * 0.35; v.noise({ t, dur: rand(0.004, 0.02), g: rand(0.2, 0.6), a: 0.0002, filter: hp(rand(1500, 4000)) }); }
      v.tone({ f: 120, dur: 0.3, g: 0.08, type: 'sawtooth', filter: bp(2400, 3), shape: 'hard' });
    },
  },
  tube_zap: {
    gain: 0.6, minGap: 0.05,
    run: (v) => {
      v.noise({ dur: 0.03, g: 0.35, a: 0.0003, filter: [hp(2000), bp(5000, 1.2)] });
      v.tone({ f: 120, dur: 0.06, g: 0.12, type: 'square', filter: bp(1800, 2) });
    },
  },
  drip: {
    gain: 0.5,
    run: (v) => {
      v.tone({ f: [rand(1400, 2200), rand(700, 1000)], dur: 0.06, g: 0.12, a: 0.001, wet: 0.7, sweep: 0.03 });
      v.noise({ t: 0.004, dur: 0.03, g: 0.05, filter: bp(3000, 2), wet: 0.5 });
    },
  },
  steam_burst: {
    gain: 0.6,
    run: (v) => {
      const d = rand(0.8, 2.2);
      v.noise({ dur: d, a: 0.05, g: 0.3, filter: [hp(2500), bp([6000, 3500], 0.6)], wet: 0.4, rel: d * 0.5 });
      v.noise({ dur: d * 0.7, a: 0.05, g: 0.15, kind: 'pink', filter: bp(900, 0.8) });
    },
  },
  pod_hiss: {
    gain: 0.45,
    run: (v) => {
      v.noise({ dur: 1.2, a: 0.08, g: 0.2, filter: [hp(3000), bp([5000, 2500], 0.7)], wet: 0.5 });
      v.tone({ t: 0.0, f: [90, 60], dur: 0.5, g: 0.12, shape: 'soft' });
      click(v, 1.1, 0.12, 1800); // valve seats
    },
  },
  terminal_beep: {
    gain: 0.35, precise: true,
    run: (v) => {
      const f = pick([880, 1046, 1318, 1568]);
      v.tone({ f, dur: 0.07, g: 0.15, type: 'square', filter: lp(3000), rel: 0.01 });
      if (Math.random() < 0.5) v.tone({ t: 0.1, f: f * pick([0.75, 1.25, 1.5]), dur: 0.07, g: 0.12, type: 'square', filter: lp(3000), rel: 0.01 });
    },
  },
  ice_creak: {
    gain: 0.7,
    run: (v) => {
      v.tone({ f: [rand(140, 260), rand(80, 120)], dur: rand(0.4, 0.9), g: 0.12, type: 'sawtooth', filter: bp(rand(600, 1200), 4), vib: { rate: rand(18, 35), depth: 30 }, wet: 0.8 });
      if (Math.random() < 0.4) v.noise({ t: rand(0.2, 0.5), dur: 0.04, g: 0.3, filter: hp(2000), wet: 0.8 }); // crack
    },
  },
  foliage_snap: {
    gain: 0.72, minGap: 0.065, slap: 0.18,
    run: (v) => {
      click(v, 0, 0.46, 2250);
      v.noise({ t: 0.004, dur: 0.041, g: 0.34, a: 0.001, kind: 'pink', filter: bp([2100, 590], 1.2), wet: 0.2 });
      click(v, rand(0.018, 0.034), 0.16, rand(3600, 5500));
      v.grains(5, 0.018, 0.11, 3150, 8700, 0.10, 0.28, 8);
    },
  },
  // One drive surge against ice-locked brakes: the contactor bangs in, the motor groans up under load, the locked
  // wheels judder and screech on the rail, and the rime cracks. Played once per surge, so takes must vary.
  crane_strain: {
    gain: 0.98, precise: true, slap: 0.5,
    run: (v) => {
      click(v, 0, 0.62, 2700);
      thump(v, 0.004, 128, 41, 0.32, 0.72, 0.42);
      v.tone({ t: 0.03, f: [34, 63], dur: 0.82, a: 0.07, rel: 0.16, g: 0.38, type: 'sawtooth', filter: lp(430, 1.8), shape: 'soft', wet: 0.38 });
      v.tone({ t: 0.05, f: [380, 790], dur: 0.76, a: 0.1, rel: 0.14, g: 0.11, type: 'triangle', vib: { rate: 31, depth: 0.035 }, wet: 0.5 });
      // Locked steel on steel: two narrow resonances and a wavering squeal.
      v.noise({ t: 0.08, dur: 0.66, a: 0.05, rel: 0.2, g: 0.42, kind: 'pink', filter: bp([2350, 3300], 11), wet: 0.42 });
      v.noise({ t: 0.11, dur: 0.58, a: 0.04, rel: 0.18, g: 0.26, filter: bp([5100, 4200], 14), wet: 0.42 });
      v.tone({ t: 0.12, f: [1760, 2330], dur: 0.55, a: 0.06, rel: 0.2, g: 0.06, type: 'sawtooth', filter: bp(2100, 6), vib: { rate: 47, depth: 0.05 }, wet: 0.5 });
      for (let i = 0; i < 8; i++) thump(v, 0.07 + i * rand(0.062, 0.078), rand(92, 118), 46, 0.07, 0.24 * (1 - i * 0.07), 0.3);
      ring(v, 0.09, rand(250, 300), 0.75, 0.16, 0.6);
      v.grains(14, 0.1, 0.62, 2400, 9000, 0.17, 0.45, 9);
      debris(v, 0.18, 9, 0.55, 0.1, 0.5);
    },
  },
  // The drive gives up: a heavy contactor drops out, the motor winds down and the brakes bang home.
  crane_stall: {
    gain: 0.96, precise: true, slap: 0.55,
    run: (v) => {
      click(v, 0, 0.7, 2300);
      thump(v, 0.003, 104, 30, 0.55, 0.85, 0.5);
      ring(v, 0.006, 212, 1.15, 0.24, 0.7);
      v.tone({ t: 0.01, f: [66, 21], dur: 1.25, a: 0.01, g: 0.32, type: 'sawtooth', filter: lp([520, 160], 1.4), shape: 'soft', wet: 0.45 });
      v.tone({ t: 0.01, f: [720, 170], dur: 1.1, a: 0.01, g: 0.085, type: 'triangle', wet: 0.6 });
      click(v, 0.19, 0.5, 1900); thump(v, 0.19, 150, 52, 0.22, 0.55, 0.45); ring(v, 0.2, 335, 0.6, 0.16, 0.6);
      v.tone({ t: 0.38, f: [131, 97], dur: 0.7, a: 0.12, g: 0.07, type: 'sawtooth', filter: bp(620, 5), wet: 0.55 });
      debris(v, 0.22, 12, 0.9, 0.1, 0.55);
      v.tinkles(7, 0.3, 0.9, 3600, 9800, 0.07, 0.7);
    },
  },
  propellant_vent: {
    gain: 0.92, precise: true, slap: 0.28,
    run: (v) => {
      click(v, 0, 0.82, 3200); ring(v, 0.006, 680, 0.37, 0.23, 0.55);
      thump(v, 0.01, 165, 68, 0.23, 0.42, 0.5);
      v.noise({ t: 0.025, dur: 0.53, g: 0.85, a: 0.003, kind: 'pink', filter: bp([3300, 1150], 0.9), wet: 0.55 });
      vent(v, 0.045, 0.76, 0.68, 0.42, 0.012);
    },
  },
  propellant_hiss: {
    gain: 0.67, precise: true,
    run: (v) => {
      v.noise({ dur: 6.5, a: 0.11, rel: 0.23, g: 0.32, kind: 'pink', filter: bp([3400, 2100], 0.8), wet: 0.44 });
      v.noise({ dur: 6.45, a: 0.13, rel: 0.22, g: 0.24, filter: [hp(3900), lp(9700)], wet: 0.30 });
      v.tone({ f: [685, 610], dur: 6.36, a: 0.24, rel: 0.2, g: 0.032, type: 'triangle', wet: 0.45, vib: { rate: 16, depth: 0.024 } });
    },
  },
  propellant_ignite: {
    gain: 1.0, precise: true, slap: 0.35,
    run: (v) => {
      v.noise({ dur: 0.072, g: 0.91, a: 0.001, filter: [hp(950), lp(8300)], wet: 0.37 });
      whoosh(v, 0.021, 0.23, 0.68, 2750, 460, 0.46);
      thump(v, 0.008, 196, 86, 0.17, 0.32, 0.25);
    },
  },
  propellant_fireball: {
    gain: 1.12, precise: true, slap: 0.84,
    run: (v) => {
      // An air crack, a slower heavy compression wave, the expanding burn and a long room return.
      v.noise({ dur: 0.093, g: 0.93, a: 0.001, filter: [hp(570), lp(10300)], wet: 0.42 });
      thump(v, 0.006, 103, 31, 0.85, 1.14, 0.34);
      thump(v, 0.044, 63, 29, 1.14, 0.72, 0.51);
      v.noise({ t: 0.02, dur: 0.89, g: 0.85, a: 0.013, kind: 'brown', filter: lp([590, 94]), wet: 0.60 });
      v.noise({ t: 0.064, dur: 0.94, g: 0.67, a: 0.12, kind: 'pink', filter: bp([1090, 330], 0.65), wet: 0.60 });
      whoosh(v, 0.11, 0.62, 0.43, 2200, 590, 0.72);
      v.noise({ t: 0.28, dur: 3.0, g: 0.47, a: 0.22, kind: 'brown', filter: lp([440, 82]), wet: 0.94 });
    },
  },
  propellant_rail: {
    gain: 0.95, precise: true, slap: 0.51,
    run: (v) => {
      thump(v, 0, 143, 47, 0.56, 0.79, 0.72);
      ring(v, 0.008, 173, 2.05, 0.31, 0.83);
      ring(v, 0.063, 323, 1.1, 0.18, 0.83);
      glassCascade(v, 0.021, 17, 0.46, 0.48);
      vent(v, 0.071, 1.51, 0.80, 0.70, 0.073);
      debris(v, 0.24, 22, 1.85, 0.18, 0.81);
    },
  },
  crane_drive: {
    gain: 0.86, precise: true, slap: 0.25,
    run: (v) => {
      thump(v, 0, 100, 45, 0.35, 0.68, 0.5);
      v.tone({ t: 0.04, f: [29, 47], dur: 5.48, a: 0.4, rel: 0.77, g: 0.33, type: 'sawtooth', filter: lp(280), wet: 0.48 });
      v.tone({ t: 0.12, f: [310, 680], dur: 3.17, a: 0.35, rel: 0.56, g: 0.081, type: 'triangle', wet: 0.55, vib: { rate: 23, depth: 0.014 } });
      v.tone({ t: 3.24, f: [585, 209], dur: 2.0, a: 0.2, rel: 0.47, g: 0.092, type: 'sawtooth', filter: lp(1050), wet: 0.51 });
    },
  },
  crane_dock: {
    gain: 0.88, precise: true, slap: 0.42,
    run: (v) => {
      thump(v, 0, 83, 39, 0.46, 0.70, 0.57);
      ring(v, 0.018, 242, 0.74, 0.24, 0.65);
      vent(v, 0.11, 0.57, 0.29);
      debris(v, 0.1, 8, 0.47, 0.12, 0.44);
      click(v, 0.52, 0.66, 2400); ring(v, 0.54, 390, 0.4, 0.12);
    },
  },
  explosion_tail: {
    gain: 0.6,
    run: (v) => { v.noise({ dur: 3.5, a: 0.3, g: 0.25, kind: 'brown', filter: lp([500, 80]), wet: 1 }); },
  },
  // ---- the Spire Lift: a freight car with a scissor gate, a two-tone horn, a big hoist motor and jointed rails
  lift_gate: {
    gain: 0.95, slap: 0.6,
    run: (v) => {
      // the gate rattles down its channels: bars chattering, then the bottom rail slams on the sill
      v.noise({ dur: 0.9, a: 0.05, g: 0.18, kind: 'pink', filter: bp([1400, 700], 1.2), wet: 0.3 });
      debris(v, 0, 16, 0.85, 0.12, 0.3);
      thump(v, 0.92, 120, 40, 0.35, 0.9, 0.3);
      v.noise({ t: 0.92, dur: 0.18, g: 0.5, filter: bp(900, 0.9), wet: 0.4 });
      ring(v, 0.92, 210, 1.1, 0.22, 0.7);
      ring(v, 0.95, 333, 0.7, 0.12, 0.7);
      click(v, 1.05, 0.4, 2600); // latch
    },
  },
  lift_klaxon: {
    gain: 0.7, precise: true, slap: 0.8,
    run: (v) => {
      for (let i = 0; i < 2; i++) for (const [dt, f] of [[0, 466], [0.42, 370]] as const) {
        const t = i * 0.95 + dt;
        v.tone({ t, f, dur: 0.38, a: 0.01, rel: 0.05, g: 0.16, type: 'square', filter: lp(2200, 2), shape: 'soft', wet: 0.5, fixed: true });
        v.tone({ t, f: f * 1.5, dur: 0.38, a: 0.01, rel: 0.05, g: 0.06, type: 'sawtooth', filter: lp(1800), wet: 0.5, fixed: true });
      }
    },
  },
  lift_start: {
    gain: 1.0, precise: true,
    run: (v) => {
      // brake release: a pneumatic dump and a heavy clunk through the whole car
      v.noise({ dur: 0.5, a: 0.005, g: 0.3, filter: [hp(1800), bp([4200, 2000], 0.7)], wet: 0.4 });
      thump(v, 0.05, 80, 28, 0.6, 1.0, 0.3);
      ring(v, 0.05, 150, 1.4, 0.2, 0.8);
      debris(v, 0.06, 6, 0.3, 0.1, 0.4);
      // the hoist motor spins up and holds: a deep three-phase growl, an inverter whine climbing with speed
      v.tone({ t: 0.2, f: [24, 50], sweep: 2.4, dur: 9.6, a: 1.2, rel: 1.6, g: 0.34, type: 'sawtooth', filter: lp(320, 1.5), shape: 'soft', wet: 0.3 });
      v.tone({ t: 0.2, f: [48, 100], sweep: 2.4, dur: 9.6, a: 1.2, rel: 1.6, g: 0.12, type: 'square', filter: lp(500), wet: 0.3 });
      v.tone({ t: 0.3, f: [180, 720], sweep: 2.6, dur: 9.4, a: 1.6, rel: 2.2, g: 0.028, type: 'sawtooth', filter: bp(900, 3), vib: { rate: 5.5, depth: 0.006 }, wet: 0.5 });
      v.noise({ t: 0.4, dur: 9.4, a: 2.2, rel: 1.6, g: 0.09, kind: 'brown', filter: lp(240), wet: 0.4 }); // air in the shaft
    },
  },
  harvester_grip: {
    gain: 0.72, minGap: 0.075, slap: 0.24,
    run: (v) => {
      click(v, 0, 0.46, 2350);
      thump(v, 0.006, 146, 56, 0.15, 0.38, 0.23);
      ring(v, 0.007, 812, 0.22, 0.16, 0.65);
      click(v, 0.043, 0.26, 1470);
    },
  },
  harvest_rail_settle: {
    gain: 0.58, slap: 0.36, minGap: 0.9,
    run: (v) => {
      v.noise({ t: 0.055, dur: 0.23, a: 0.027, g: 0.24, kind: 'pink',
        filter: [hp(320), bp([1650, 620], 3.4)], wet: 0.69 });
      ring(v, 0.19, 383, 0.72, 0.24, 0.86);
      ring(v, 0.21, 591, 0.51, 0.09, 0.85);
      click(v, 0.39, 0.19, 1590);
    },
  },
  tower_ice_tick: {
    gain: 0.64, slap: 0.29, minGap: 0.5,
    run: (v) => {
      click(v, 0, 0.45, rand(2200, 3400));
      ring(v, 0.004, rand(1020, 1490), 0.39, 0.15, 0.73);
      v.noise({ t: 0.012, dur: 0.089, g: 0.26, filter: [hp(1180), lp(6700)], wet: 0.77 });
      click(v, rand(0.056, 0.091), 0.24, rand(2600, 4600));
    },
  },
  harvester_warning: {
    gain: 0.92, slap: 0.27,
    run: (v) => {
      click(v, 0, 0.54, 2030);
      thump(v, 0.02, 92, 48, 0.22, 0.42, 0.25);
      v.tone({ t: 0.014, f: [280, 760], dur: 0.39, g: 0.23, type: 'sawtooth', filter: bp([380, 990], 2.6), wet: 0.34 });
      ring(v, 0.25, 430, 0.21, 0.20, 0.58);
    },
  },
  lift_clack: {
    gain: 0.8, minGap: 0.08,
    run: (v) => {
      // a guide shoe crossing a rail joint
      click(v, 0, 0.35, 1900);
      thump(v, 0, 140, 60, 0.09, 0.35);
      v.tone({ t: 0.005, f: rand(520, 700), dur: 0.22, g: 0.05, fm: { ratio: 2.7, index: 3, decay: 0.08 }, wet: 0.6 });
      click(v, rand(0.07, 0.1), 0.2, 1500); // the second shoe, a beat later
    },
  },
  lift_pass: {
    gain: 0.75, minGap: 0.4,
    run: (v) => {
      // something big goes past in the dark: air pressure and a downward Doppler sweep
      whoosh(v, 0, 0.9, 0.45, 1600, 260, 0.4);
      v.noise({ dur: 0.7, a: 0.25, g: 0.3, kind: 'brown', filter: lp([500, 120]), wet: 0.3 });
    },
  },
  lift_stop: {
    gain: 1.0, slap: 0.8,
    run: (v) => {
      v.tone({ f: [70, 22], dur: 1.0, g: 0.3, type: 'sawtooth', filter: lp(260), wet: 0.3 }); // motor winding down
      thump(v, 0.25, 70, 24, 0.8, 1.0, 0.4);
      ring(v, 0.26, 120, 2.2, 0.22, 0.9);
      v.noise({ t: 0.3, dur: 0.8, a: 0.01, g: 0.22, filter: [hp(2000), bp([4000, 1800], 0.7)], wet: 0.5 }); // brakes set
      debris(v, 0.28, 8, 0.5, 0.09, 0.5);
    },
  },
  // ---- the stranded car (Level 2's opening): the brake, four steel ropes left ringing, and then only the cold
  lift_brake: {
    gain: 1.15, slap: 0.9, precise: true,
    run: (v) => {
      // the calipers slam onto the guide rails, skid, and hold: five tonnes stopped in a hand's width
      click(v, 0, 0.8, 2100);
      thump(v, 0, 92, 30, 0.32, 1.1, 0.3);
      v.noise({ t: 0.012, dur: 0.34, g: 0.5, a: 0.006, filter: [hp(700), bp([3100, 1250], 1.6)], shape: 'soft', wet: 0.45 });
      for (const [f, g] of [[1180, 0.1], [1766, 0.06], [2410, 0.035]] as const)
        v.tone({ t: 0.02, f: [f, f * 0.82], dur: 0.36, a: 0.02, g, type: 'sawtooth', filter: bp(f * 1.4, 3), vib: { rate: 63, depth: 0.018 }, wet: 0.6 });
      // everything aboard keeps going, then lands
      thump(v, 0.21, 64, 20, 1.0, 1.25, 0.4);
      ring(v, 0.21, 97, 2.4, 0.2, 0.85);
      v.noise({ t: 0.21, dur: 0.24, g: 0.45, kind: 'brown', filter: lp(900), wet: 0.4 });
      debris(v, 0.23, 18, 0.9, 0.12, 0.5);
      v.tone({ t: 0.05, f: [54, 17], dur: 1.5, g: 0.26, type: 'sawtooth', filter: lp([300, 90]), sweep: 1.2, wet: 0.35 }); // the motor sagging away above
    },
  },
  rope_ring: {
    gain: 0.9, precise: true,
    run: (v) => {
      // Four ropes under load, struck at once. A long steel string is slightly stiff, so its partials run sharp, and no
      // two ropes agree: the beating between them is the sound of a shaft.
      for (const [i, f0] of [41.2, 41.9, 43.4, 44.3].entries()) for (const n of [2, 3, 5, 7, 11]) {
        const f = f0 * n * Math.sqrt(1 + 0.0011 * n * n);
        v.tone({ t: i * 0.013, f: [f * 1.012, f], sweep: 0.5, dur: 8.2 / Math.pow(n, 0.55) * rand(0.9, 1.1), a: 0.004, g: 0.15 / Math.pow(n, 0.8), wet: 0.85, fixed: true });
      }
      // the guide rails answer, higher and cleaner, and the shock runs up the shaft and comes back off the sheave
      for (const [f, d, g] of [[386, 4.6, 0.05], [391.5, 4.4, 0.045], [1037, 2.7, 0.022], [2029, 1.5, 0.011]] as const) v.tone({ t: 0.03, f, dur: d, a: 0.002, g, wet: 0.95, fixed: true });
      for (let i = 0; i < 4; i++) {
        const t = 0.34 + i * 0.52, g = 0.12 * Math.pow(0.55, i);
        v.tone({ t, f: [2600, 420], sweep: 0.16, dur: 0.24, a: 0.003, g, filter: bp([2200, 600], 2), wet: 1 });
        v.noise({ t, dur: 0.16, g: g * 0.6, filter: bp([3600, 900], 3), wet: 1 });
      }
    },
  },
  cable_creak: {
    gain: 0.8, minGap: 0.6,
    run: (v) => {
      // wire rope settling over its sheave: stick, slip, stick, each slip a small groan the empty shaft makes bigger
      const n = 3 + Math.floor(rand(0, 5)), f = rand(74, 118);
      let t = 0;
      for (let i = 0; i < n; i++) {
        const d = rand(0.16, 0.5) * (i === n - 1 ? 1.8 : 1), g = rand(0.08, 0.15), rise = rand(0.86, 1.2);
        v.tone({ t, f: [f * rise, f * rise * rand(0.82, 1.12)], dur: d, a: d * 0.3, rel: d * 0.5, g, type: 'sawtooth', filter: [bp(rand(480, 900), 5), lp(1700)], vib: { rate: rand(17, 34), depth: 0.05 }, wet: 0.9 });
        v.tone({ t, f: f * rise * 0.5, dur: d, a: d * 0.35, rel: d * 0.5, g: g * 0.8, type: 'triangle', wet: 0.7 });
        v.grains(3, t, d, 700, 2300, 0.045, 0.8, 14);
        t += d * rand(0.7, 1.5);
      }
      ring(v, t * 0.6, rand(132, 176), 2.6, 0.035, 1);
    },
  },
  frost_form: {
    gain: 2.4, minGap: 0.25,
    run: (v) => {
      // ice taking a window, with your ear to it: needles ticking outward in little runs, and a glassy creak as they lock
      for (let i = 0, t = 0; i < 4; i++, t += rand(0.14, 0.4)) {
        const f = rand(3400, 6800);
        for (let k = 0; k < 7; k++) {
          const at = t + k * rand(0.014, 0.03);
          v.noise({ t: at, dur: 0.006, a: 0.0003, g: rand(0.08, 0.2), filter: bp(f * (1 + k * 0.05), 7), wet: 0.3 });
          if (k % 3 === 0) v.tone({ t: at, f: f * (1.2 + k * 0.06), dur: rand(0.04, 0.12), a: 0.0008, g: 0.012, wet: 0.5 });
        }
      }
      v.tone({ t: rand(0.2, 0.7), f: [rand(1500, 1900), rand(2300, 2900)], dur: rand(0.12, 0.24), a: 0.05, g: 0.016, type: 'sawtooth', filter: bp(3600, 5), vib: { rate: 51, depth: 0.03 }, wet: 0.6 });
    },
  },
  // ---------------- Level 3: the Foundry
  quench_fire: {
    slap: 0.8, gain: 1, minGap: 0.15,
    run: (v) => {
      // A short piston stroke followed by the pressure seal blowing clear.
      click(v, 0, 0.48, 2750);
      thump(v, 0.006, 175, 41, 0.34, 1.12, 0.16);
      v.noise({ t: 0.009, dur: 0.14, g: 0.77, kind: 'pink', filter: lp([4100, 420]), wet: 0.32 });
      ring(v, 0.02, 490, 0.28, 0.13, 0.35);
      vent(v, 0.045, 0.2, 0.26, 0.28, 0.006);
    },
  },
  // The reload, one sound to a beat (game/quench-reload.ts). Low steel under all of it: this is a pipe the length of your arm.
  quench_open: {
    slap: 0.35, gain: 0.95, minGap: 0.2,
    run: (v) => {
      // the latch gives, the seal lets go of its pressure, and 0.12 s on the barrel lands on its stop and bounces once
      click(v, 0, 0.6, 2300);
      v.tone({ f: [420, 210], dur: 0.05, g: 0.3, type: 'square', filter: lp(1500) });
      v.noise({ t: 0.004, dur: 0.46, g: 0.55, a: 0.004, filter: [hp(1500), bp([6400, 2300], 0.6)], wet: 0.3 });
      v.noise({ t: 0.01, dur: 0.3, g: 0.4, a: 0.01, kind: 'pink', filter: bp([1500, 420], 0.9) });
      thump(v, 0.12, 168, 62, 0.17, 0.95, 0.12);
      v.noise({ t: 0.12, dur: 0.035, g: 0.6, filter: bp(1250, 1.2) });
      ring(v, 0.122, 392, 0.24, 0.12, 0.3);
      thump(v, 0.25, 205, 95, 0.08, 0.32);
      click(v, 0.25, 0.3, 1700);
    },
  },
  quench_eject: {
    gain: 0.8, minGap: 0.1,
    run: (v) => {
      // the extractor's spring, and a cork leaving a cold bottle
      v.tone({ f: [240, 620], dur: 0.05, g: 0.42, shape: 'soft' });
      v.noise({ dur: 0.03, g: 0.55, filter: bp(1900, 1.4) });
      ring(v, 0.008, 1240, 0.2, 0.13, 0.35);
      v.tone({ t: 0.012, f: 2310, dur: 0.1, g: 0.05, vib: { rate: 38, depth: 0.03 }, wet: 0.3 });
      whoosh(v, 0.01, 0.2, 0.2, 700, 2600, 0.2);
    },
  },
  quench_spent: {
    slap: 0.5, gain: 0.8, minGap: 0.04,
    run: (v) => {
      // an empty steel bottle on a deck: a hollow knock, three partials of the shell, a crackle of rime off it
      click(v, 0, 0.55, 3100);
      thump(v, 0, 330, 170, 0.06, 0.5);
      const f = rand(840, 930);
      for (const [k, g, d] of [[1, 0.24, 0.26], [1.83, 0.17, 0.19], [2.76, 0.11, 0.14], [4.2, 0.05, 0.09]] as const) v.tone({ f: f * k, dur: d, g, a: 0.0008, wet: 0.45 });
      v.noise({ dur: 0.05, g: 0.35, filter: bp(rand(2100, 2700), 2.5), wet: 0.3 });
      v.grains(4, 0.004, 0.07, 4200, 9000, 0.13, 0.3, 9);
    },
  },
  quench_draw: {
    gain: 0.75, minGap: 0.2,
    run: (v) => {
      // sleeve and glove, the fresh bottle ticking as it leaves its clip, liquid slapping inside it, and cold air falling off
      v.noise({ dur: 0.3, g: 0.3, a: 0.09, kind: 'pink', filter: bp([520, 1050], 0.9) });
      click(v, 0.03, 0.3, 2600);
      v.tone({ t: 0.035, f: 1560, dur: 0.09, g: 0.07, a: 0.001, wet: 0.2 });
      for (const [t, f] of [[0.11, 310], [0.19, 262], [0.29, 340]] as const) v.tone({ t, f: [f, f * 1.7], dur: 0.06, g: 0.11, a: 0.012, shape: 'soft' });
      v.noise({ t: 0.06, dur: 0.42, g: 0.17, a: 0.14, filter: [hp(3200), bp([7200, 4600], 0.5)], wet: 0.2 });
    },
  },
  quench_shove: {
    slap: 0.25, gain: 1, minGap: 0.2,
    run: (v) => {
      // steel slides on steel for the 0.1 s it takes, then the bottom of the bore: palm, bottle and gun all stop together
      v.noise({ dur: 0.1, g: 0.42, a: 0.05, filter: bp([1300, 2900], 1.6), rel: 0.02 });
      v.noise({ dur: 0.1, g: 0.3, a: 0.04, kind: 'pink', filter: bp([420, 760], 1.2), rel: 0.02 });
      thump(v, 0.098, 142, 54, 0.2, 1.1, 0.1);
      v.noise({ t: 0.098, dur: 0.05, g: 0.62, kind: 'pink', filter: lp([2600, 500]) });
      click(v, 0.1, 0.5, 1700);
      ring(v, 0.1, 560, 0.18, 0.11, 0.2);
      vent(v, 0.115, 0.2, 0.16, 0.2, 0.01);
    },
  },
  quench_shut: {
    slap: 0.6, gain: 1.05, minGap: 0.2,
    run: (v) => {
      // half a kilo of barrel meets the breech: the heaviest sound of the lot, and the latch snapping over a moment behind it
      click(v, 0, 0.8, 1900);
      thump(v, 0, 126, 38, 0.32, 1.25, 0.18);
      v.noise({ dur: 0.07, g: 0.85, kind: 'pink', filter: lp([3400, 420]), wet: 0.15 });
      v.tone({ f: [310, 118], dur: 0.09, g: 0.36, type: 'square', filter: lp(1200), shape: 'soft' });
      ring(v, 0.004, 338, 0.34, 0.17, 0.4);
      click(v, 0.058, 0.6, 2700);
      v.tone({ t: 0.058, f: [720, 380], dur: 0.035, g: 0.22, type: 'square', filter: lp(2600) });
    },
  },
  quench_charge: {
    gain: 0.85, minGap: 0.2, precise: true,
    run: (v) => {
      // three windings catch one after another, a fourth apart, and close on the chord as it is ready (0.32 s in)
      for (let i = 0; i < 3; i++) {
        const t = 0.03 + i * 0.075, f = 293.7 * 2 ** (i * 5 / 12);
        v.noise({ t, dur: 0.018, g: 0.2, filter: bp(3600 + i * 900, 3) });
        v.tone({ t, f: [f * 0.82, f], sweep: 0.06, dur: 0.42 - i * 0.05, g: 0.1, a: 0.012, type: 'sawtooth', filter: lp([700, 3200]), wet: 0.25 });
        v.tone({ t, f: f * 2, dur: 0.34, g: 0.07, a: 0.02, wet: 0.4 });
      }
      v.tone({ f: [58, 116], dur: 0.36, g: 0.2, a: 0.05, type: 'sawtooth', filter: lp(420), shape: 'soft' });
      click(v, 0.32, 0.34, 4200);
      for (const f of [1046.5, 1568]) v.tone({ t: 0.32, f, dur: 0.24, g: 0.09, a: 0.002, wet: 0.5 });
    },
  },
  quench_rupture: {
    slap: 0.65, gain: 0.74, minGap: 0.08,
    run: (v) => {
      thump(v, 0, 230, 58, 0.24, 0.88);
      v.noise({ dur: 0.08, g: 0.75, filter: hp(2300), wet: 0.45 });
      ring(v, 0.012, 980, 0.24, 0.17, 0.55);
      vent(v, 0.02, 0.62, 0.44, 0.6, 0.008);
      for (let i = 0; i < 8; i++) ring(v, rand(0.04, 0.28), rand(1700, 4300), 0.18, 0.043, 0.6);
    },
  },
  nova_fire: {
    slap: 1, gain: 1.05, minGap: 0.2,
    run: (v) => {
      // a heavy pneumatic "thoonk": the shell leaves on a column of air, then the launcher's spring rings
      thump(v, 0, 120, 34, 0.5, 1.1, 0.2);
      v.noise({ dur: 0.18, g: 0.8, kind: 'pink', filter: lp([2600, 300]), wet: 0.3 });
      v.tone({ f: [260, 90], dur: 0.16, g: 0.3, type: 'square', filter: lp(900), shape: 'soft' });
      v.tone({ t: 0.02, f: [1400, 2600], dur: 0.35, g: 0.06, wet: 0.6, fm: { ratio: 1.5, index: 2, decay: 0.2 } }); // the charge ignites
      ring(v, 0.03, 330, 0.6, 0.12, 0.5);
      whoosh(v, 0.03, 0.5, 0.25, 900, 2400, 0.5);
    },
  },
  nova_bounce: {
    gain: 0.8, minGap: 0.05,
    run: (v) => {
      click(v, 0, 0.5, 2400);
      thump(v, 0, 220, 90, 0.12, 0.5);
      ring(v, 0, 760, 0.35, 0.16, 0.5);
      v.tone({ t: 0.02, f: [1800, 3600], dur: 0.6, g: 0.07, wet: 0.5, fm: { ratio: 3, index: 1.2, decay: 0.5 } }); // the fuse whine rising
    },
  },
  nova_blast: {
    slap: 1, gain: 1.0,
    run: (v) => {
      // on top of the generic explosion: a bright electrical crack and a hollow implosion
      v.noise({ dur: 0.03, g: 0.9, filter: hp(5000) });
      v.tone({ f: [3600, 400], dur: 0.25, g: 0.2, type: 'sawtooth', filter: lp([7000, 900]) });
      v.tone({ t: 0.02, f: [90, 180], dur: 0.35, g: 0.35, shape: 'soft' });
      v.noise({ t: 0.04, dur: 1.6, a: 0.05, g: 0.2, kind: 'pink', filter: bp([6000, 900], 0.6), wet: 1 });
    },
  },
  nova_cycle: {
    gain: 0.7, minGap: 0.1,
    run: (v) => {
      // the drum indexes the next chamber: ratchet, seat, a breath of venting gas
      click(v, 0, 0.4, 2200); click(v, 0.06, 0.3, 1800); click(v, 0.12, 0.5, 1400);
      thump(v, 0.13, 180, 90, 0.08, 0.3);
      vent(v, 0.16, 0.3, 0.12, 0.3);
    },
  },
  slag_lob: {
    slap: 0.8, gain: 1.0, minGap: 0.2,
    run: (v) => {
      // the crucible snaps forward and a gob of molten slag tears out with a wet roar
      thump(v, 0, 90, 30, 0.6, 1.0, 0.2);
      v.noise({ dur: 0.7, g: 0.6, kind: 'brown', filter: lp([1800, 200]), wet: 0.4 });
      v.grains(30, 0.02, 0.6, 600, 3200, 0.2, 0.4, 5);
      whoosh(v, 0.05, 0.8, 0.3, 500, 1400, 0.5);
    },
  },
  slag_sizzle: {
    gain: 0.75, minGap: 0.15,
    run: (v) => {
      // molten slag landing on steel: a fat splat then a long frying hiss and pops
      thump(v, 0, 140, 50, 0.25, 0.6, 0.2);
      v.noise({ dur: 0.08, g: 0.6, filter: bp(1400, 0.8) });
      v.noise({ t: 0.03, dur: 2.2, a: 0.04, g: 0.3, filter: [hp(2500), bp([7000, 4500], 0.5)], wet: 0.4 });
      v.grains(40, 0.05, 2.0, 1500, 7000, 0.18, 0.3, 8);
    },
  },
  slag_gurgle: {
    gain: 0.8, minGap: 0.3,
    run: (v) => {
      // the crucible tips back: thick bubbling and the induction coil's rising whine (the 0.8 s telegraph)
      for (let i = 0; i < 9; i++) v.tone({ t: i * 0.085 + rand(0, 0.03), f: [rand(90, 160), rand(220, 340)], dur: 0.09, g: 0.22, shape: 'soft', filter: lp(900) });
      v.noise({ dur: 0.8, a: 0.2, g: 0.25, kind: 'brown', filter: lp([300, 900]) });
      v.tone({ f: [400, 1600], dur: 0.8, g: 0.08, type: 'sawtooth', filter: bp([800, 2400], 3), wet: 0.4 });
    },
  },
  slag_freeze: {
    gain: 0.9, slap: 0.6,
    run: (v) => {
      // molten slag quenched to a plate: a violent steam burst, then crackling contraction
      vent(v, 0, 1.2, 0.4, 0.5);
      ring(v, 0.05, 900, 0.5, 0.1, 0.6);
      v.grains(36, 0.1, 1.2, 2000, 9000, 0.2, 0.4, 10);
      v.tinkles(10, 0.3, 1.0, 2500, 7000, 0.06, 0.5);
    },
  },
  torch_ignite: {
    gain: 0.9, minGap: 0.2,
    run: (v) => {
      // a gas torch lighting: click, whump, then the plasma's hard tearing hiss
      click(v, 0, 0.4, 3000);
      v.noise({ t: 0.04, dur: 0.25, g: 0.5, kind: 'brown', filter: lp([1600, 400]) });
      v.noise({ t: 0.1, dur: 0.6, a: 0.05, g: 0.3, filter: [hp(1500), bp(4200, 0.7)], wet: 0.3 });
      v.tone({ t: 0.1, f: [600, 1900], dur: 0.5, g: 0.06, type: 'sawtooth', filter: bp(2400, 4) });
    },
  },
  torch_sweep: {
    gain: 0.9, minGap: 0.2,
    run: (v) => whoosh(v, 0, 0.6, 0.4, 700, 3800, 0.4),
  },
  crawler_skitter: {
    gain: 0.5, minGap: 0.12,
    run: (v) => { for (let i = 0; i < 6; i++) click(v, i * 0.035 + rand(0, 0.012), rand(0.12, 0.25), rand(2600, 5200)); },
  },
  eel_slither: {
    gain: 0.55, minGap: 0.14,
    run: (v) => {
      // scales dragging on wet steel: a dry hiss with the plates ticking over one another, wheels grumbling under it
      v.noise({ dur: 0.5, g: 0.34, a: 0.12, kind: 'pink', wet: 0.25, filter: bp([1500, 3300], 1.4) });
      for (let i = 0; i < 9; i++) click(v, i * 0.045 + rand(0, 0.015), rand(0.07, 0.16) * Math.sin(((i + 1) / 10) * Math.PI), rand(3200, 5600));
      v.noise({ dur: 0.42, g: 0.3, a: 0.1, kind: 'brown', filter: lp([260, 160]) });
    },
  },
  eel_rear: {
    gain: 0.95, minGap: 0.1, slap: 0.4, precise: true,
    run: (v) => {
      // the warning: petals unlatch, air hisses out of the neck, and the cutter runs up to a scream
      for (let i = 0; i < 3; i++) { click(v, i * 0.055, 0.5, 1500 + i * 500); ring(v, i * 0.055, 620 + i * 190, 0.16, 0.12, 0.3); }
      vent(v, 0.02, 0.5, 0.32, 0.35);
      v.tone({ t: 0.08, f: [170, 1450], dur: 0.62, g: 0.2, a: 0.2, type: 'sawtooth', filter: bp([700, 3600], 1.6), wet: 0.25 });
      v.tone({ t: 0.08, f: [85, 420], dur: 0.62, g: 0.24, a: 0.15, type: 'square', filter: lp([300, 1100]), shape: 'soft' });
      v.noise({ t: 0.3, dur: 0.4, g: 0.16, a: 0.25, filter: bp([3000, 7000], 2) });
    },
  },
  eel_charge: {
    gain: 0.8, minGap: 0.1, precise: true,
    run: (v) => {
      v.tone({ f: [240, 1900], dur: 0.58, g: 0.16, a: 0.25, wet: 0.35, fm: { ratio: 1.5, index: 4, decay: 0.6 } });
      v.noise({ dur: 0.58, g: 0.2, a: 0.4, filter: bp([900, 5200], 2.5), wet: 0.3 });
      click(v, 0, 0.4, 1800);
    },
  },
  eel_strike: {
    gain: 1.05, minGap: 0.1, slap: 0.6,
    run: (v) => {
      whoosh(v, 0, 0.26, 0.85, 500, 3400, 0.2);
      thump(v, 0, 130, 42, 0.24, 0.8);
      v.tone({ f: [1500, 520], dur: 0.3, g: 0.2, type: 'sawtooth', filter: bp([3400, 1200], 1.2), wet: 0.2 });
      for (let i = 0; i < 7; i++) click(v, 0.01 + i * 0.018, 0.22, 2600 + i * 260);
      // the jaws shut
      click(v, 0.23, 0.9, 2100); ring(v, 0.23, 410, 0.35, 0.3, 0.4); thump(v, 0.23, 190, 70, 0.1, 0.6);
    },
  },
  eel_bite: {
    gain: 1, minGap: 0.1, slap: 0.4,
    run: (v) => {
      click(v, 0, 1, 1700); thump(v, 0, 160, 44, 0.24, 0.95);
      for (let i = 0; i < 10; i++) v.noise({ t: i * 0.019, dur: 0.016, g: 0.55 * (1 - i / 12), filter: bp(rand(2200, 4600), 2.5) });
      ring(v, 0.01, 300, 0.4, 0.26, 0.4); debris(v, 0.05, 5, 0.25, 0.2);
    },
  },
  eel_spit: {
    gain: 0.85, minGap: 0.05, slap: 0.4,
    run: (v) => {
      click(v, 0, 0.6, 2600); thump(v, 0, 220, 70, 0.13, 0.65);
      v.tone({ f: [1700, 380], dur: 0.17, g: 0.28, fm: { ratio: 2.3, index: 5, decay: 0.1 }, wet: 0.3 });
      v.noise({ dur: 0.22, g: 0.3, filter: bp([4200, 900], 1), wet: 0.3 });
    },
  },
  eel_flinch: {
    gain: 0.95, minGap: 0.15, slap: 0.4,
    run: (v) => {
      click(v, 0, 0.8, 1500); ring(v, 0, 260, 0.5, 0.36, 0.45);
      v.tone({ f: [1300, 110], dur: 0.45, g: 0.2, type: 'sawtooth', filter: lp([3600, 500], 2), wet: 0.2 });
      v.grains(12, 0.02, 0.3, 1800, 7000, 0.3, 0.3, 6);
    },
  },
  eel_sever: {
    gain: 1, minGap: 0.05, slap: 0.7,
    run: (v) => {
      click(v, 0, 1, 2200); thump(v, 0, 140, 38, 0.3, 0.95);
      ring(v, 0, 210, 0.6, 0.4, 0.5); ring(v, 0.02, 540, 0.3, 0.2, 0.5);
      v.noise({ dur: 0.35, g: 0.6, kind: 'brown', filter: lp([2400, 200]), wet: 0.3 });
      debris(v, 0.06, 11, 0.7, 0.3); v.grains(14, 0, 0.4, 3000, 9000, 0.22, 0.3, 8);
    },
  },
  drain_surge: {
    gain: 1.2, minGap: 1, slap: 1,
    run: (v) => {
      // the gate lifts off its seat: the main kicks, and forty tonnes of water go up the glass beside you
      thump(v, 0, 84, 26, 0.9, 1.2, 0.3); ring(v, 0.01, 96, 1.6, 0.36, 0.7); click(v, 0, 0.8, 1300);
      v.noise({ dur: 2.8, g: 0.95, a: 0.14, kind: 'brown', filter: lp([260, 1500], 0.9), wet: 0.35 });
      v.noise({ t: 0.05, dur: 2.6, g: 0.5, a: 0.3, kind: 'pink', filter: bp([520, 1700], 0.8), wet: 0.4 });
      v.noise({ t: 0.1, dur: 1.5, g: 0.22, a: 0.08, filter: [hp(2600), bp([4200, 7000], 0.7)], wet: 0.4 });
      for (let i = 0; i < 6; i++) { const t = 0.18 + i * 0.19 + rand(0, 0.06); thump(v, t, 120, 48, 0.22, 0.5 - i * 0.05, 0.3); ring(v, t, rand(130, 220), 0.5, 0.12, 0.6); } // it hammers up the riser
    },
  },
  eel_crash: {
    gain: 1.15, minGap: 0.3, slap: 1,
    run: (v) => {
      // a third of a tonne of jointed steel, nose first and then the rest of it a link at a time
      click(v, 0, 1, 1400); thump(v, 0, 92, 27, 0.62, 1.1, 0.2);
      ring(v, 0, 148, 1.1, 0.4, 0.6);
      v.noise({ dur: 0.45, g: 0.8, kind: 'brown', filter: lp([2200, 130]), wet: 0.4 });
      for (let i = 1; i < 8; i++) { const t = i * 0.062 + rand(0, 0.02), g = 0.62 - i * 0.055; thump(v, t, 150, 58, 0.13, g); ring(v, t, 210 + i * 34, 0.34, g * 0.34, 0.5); click(v, t, g, 1900); }
      v.tone({ t: 0.35, f: [620, 70], dur: 1.1, g: 0.16, a: 0.03, type: 'sawtooth', filter: lp([2200, 260], 2), wet: 0.4 }); // the drive winds down
      debris(v, 0.1, 9, 0.8, 0.2);
    },
  },
  // Thick ice under a load. A crack in a plate this size sings: its high notes reach you before its low ones, so the report
  // is a pew that drops from a whistle to a boom in a quarter of a second.
  ice_strain: {
    gain: 1.05, minGap: 0.25, slap: 0.6,
    run: (v) => {
      v.tone({ f: [96, 58], dur: 1.1, g: 0.42, a: 0.05, type: 'sawtooth', filter: lp([420, 190], 2), vib: { rate: rand(11, 17), depth: 0.09 }, wet: 0.5, shape: 'soft' });
      v.tone({ t: 0.04, f: [330, 176], dur: 0.75, g: 0.18, a: 0.04, type: 'sawtooth', filter: bp([1100, 620], 5), vib: { rate: rand(24, 38), depth: 0.13 }, wet: 0.8 });
      for (let i = 0; i < 16; i++) click(v, 0.03 + 0.62 * (i / 16) ** 0.8 + rand(0, 0.03), rand(0.1, 0.34) * (0.5 + i / 20), rand(2400, 6400));
      v.noise({ dur: 0.9, g: 0.34, a: 0.12, kind: 'brown', filter: lp([240, 110]), wet: 0.3 });
    },
  },
  ice_report: {
    gain: 1.2, minGap: 0.05, slap: 1,
    run: (v) => {
      const at = rand(0.9, 1.2);
      v.noise({ dur: 0.02, g: 1, a: 0.0003, filter: hp(3600), wet: 0.4 });
      v.tone({ f: [5600 * at, 170], sweep: 0.2, dur: 0.42, g: 0.42, a: 0.001, wet: 0.85 });
      v.tone({ t: 0.004, f: [3300 * at, 120], sweep: 0.26, dur: 0.5, g: 0.26, a: 0.001, type: 'triangle', wet: 0.8 });
      thump(v, 0.012, 128, 33, 0.52, 1.15, 0.35);
      v.noise({ dur: 0.3, g: 0.75, kind: 'brown', filter: lp([1700, 120]), wet: 0.5 });
      v.grains(9, 0.02, 0.34, 2600, 8800, 0.26, 0.6, 9);
      v.noise({ t: 0.06, dur: 1.6, g: 0.13, a: 0.04, kind: 'pink', filter: bp([1600, 380], 0.8), wet: 1 }); // it rolls round the hall
    },
  },
  ice_collapse: {
    gain: 1.3, minGap: 0.5, slap: 1,
    run: (v) => {
      v.noise({ dur: 0.05, g: 1, a: 0.0004, filter: hp(2200), wet: 0.4 });
      v.tone({ f: [4200, 90], sweep: 0.24, dur: 0.7, g: 0.32, a: 0.001, wet: 0.8 });
      thump(v, 0, 88, 24, 1.1, 1.25, 0.3); thump(v, 0.13, 116, 34, 0.5, 0.8, 0.3); thump(v, 0.29, 98, 28, 0.6, 0.85, 0.3);
      v.noise({ dur: 1.5, g: 1, kind: 'brown', filter: lp([1500, 80]), wet: 0.4 });
      // the sheet tears out in every direction
      for (let i = 0; i < 9; i++) { const t = 0.03 + i * 0.045 + rand(0, 0.03); v.noise({ t, dur: 0.05, g: 0.7 - i * 0.05, a: 0.0005, filter: bp(rand(900, 3400), 1.4), wet: 0.5 }); }
      v.grains(60, 0.03, 1.4, 1500, 9000, 0.34, 0.5, 9, 1.2); v.tinkles(16, 0.2, 1.6, 2600, 9000, 0.12, 0.8, 1.2);
      v.noise({ t: 0.1, dur: 2.4, g: 0.3, a: 0.2, kind: 'pink', filter: bp([900, 420], 0.7), wet: 1 });
    },
  },
  ice_slab: {
    gain: 1, minGap: 0.045, slap: 0.7,
    run: (v) => {
      // half a tonne lands flat and splits
      const low = rand(74, 104);
      thump(v, 0, low, low * 0.36, 0.4, 1.05, 0.15); click(v, 0, 0.8, rand(1500, 2600));
      v.noise({ dur: 0.24, g: 0.75, kind: 'brown', filter: lp([1500, 150]), wet: 0.25 });
      v.tone({ f: [rand(620, 900), rand(260, 340)], dur: 0.16, g: 0.2, a: 0.001, wet: 0.5, fm: { ratio: 1.7, index: 2.4, decay: 0.05 } });
      v.grains(18, 0.01, 0.42, 1800, 9500, 0.32, 0.4, 9); v.tinkles(4, 0.05, 0.5, 3000, 9000, 0.1, 0.6);
    },
  },
  ice_slush: {
    gain: 0.9, minGap: 0.3, slap: 0.3,
    run: (v) => {
      // meltwater and broken ice slide off the edge and slap down
      v.noise({ dur: 2.3, g: 0.34, a: 0.25, kind: 'pink', filter: bp([1500, 620], 0.9), wet: 0.4 });
      for (let i = 0; i < 13; i++) { const t = 0.1 + 1.9 * (i / 13) ** 1.2 + rand(0, 0.08), g = 0.5 * (1 - i / 17); v.noise({ t, dur: rand(0.05, 0.15), g, a: 0.006, kind: 'pink', filter: lp([rand(1500, 2800), 380]), wet: 0.3 }); if (i % 2) v.tone({ t, f: [rand(280, 420), rand(560, 900)], dur: 0.05, g: g * 0.3, a: 0.004, wet: 0.4 }); }
      v.grains(24, 0.05, 1.8, 2200, 7600, 0.16, 0.4, 8, 1.1);
    },
  },
  ice_link: {
    gain: 0.8, minGap: 0.02, slap: 0.5, precise: true,
    run: (v) => {
      // one icicle in a row of them: a crack, then a clear struck note
      click(v, 0, 0.9, 5200);
      v.tone({ f: 1180, dur: 0.5, g: 0.17, a: 0.001, wet: 0.7, fm: { ratio: 2.76, index: 2.2, decay: 0.12 } });
      v.tone({ f: 2790, dur: 0.24, g: 0.1, a: 0.001, wet: 0.7 });
      glassCascade(v, 0.01, 9, 0.28, 0.26);
      thump(v, 0, 170, 70, 0.09, 0.45);
    },
  },
  swarm_hum: {
    gain: 0.42, minGap: 0.07,
    run: (v) => {
      // a dozen small rotors a few hertz apart. The beating between them is what makes it one thing
      for (let i = 0; i < 6; i++) {
        const f = rand(205, 262);
        v.tone({ f: [f, f * rand(0.93, 1.1)], dur: 0.74, g: 0.075, a: 0.2, type: 'sawtooth', filter: bp(rand(900, 2100), 1.4), wet: 0.2 });
      }
      v.tone({ f: rand(98, 122), dur: 0.72, g: 0.12, a: 0.2, type: 'triangle' });
      v.noise({ dur: 0.7, g: 0.07, a: 0.22, filter: bp([3600, 5200], 1.5), wet: 0.2 });
    },
  },
  swarm_wake: {
    gain: 0.7, minGap: 0.3, slap: 0.2,
    run: (v) => {
      for (let i = 0; i < 9; i++) {
        const t = i * 0.075 + rand(0, 0.03), f = rand(180, 250);
        click(v, t, 0.18, rand(3000, 5200));
        v.tone({ t, f: [f * 0.4, f * 1.3], dur: 0.42, g: 0.09, a: 0.12, type: 'sawtooth', filter: bp([700, 2400], 1.5), wet: 0.3 });
      }
    },
  },
  swarm_gather: {
    gain: 0.9, minGap: 0.2, precise: true, slap: 0.3,
    run: (v) => {
      // the ring winds up: every rotor climbing to the same note
      for (let i = 0; i < 5; i++) {
        const f = 210 + i * 7;
        v.tone({ f: [f, 690 + i * 2], dur: 0.78, g: 0.1, a: 0.3, type: 'sawtooth', filter: bp([900, 4200], 1.6), wet: 0.3 });
      }
      for (let i = 0; i < 12; i++) click(v, 0.72 * (1 - (1 - i / 12) ** 1.8), 0.1 + i * 0.018, 3200 + i * 190);
      v.noise({ dur: 0.78, g: 0.2, a: 0.6, filter: bp([1500, 6500], 2), wet: 0.3 });
    },
  },
  swarm_dive: {
    gain: 0.95, minGap: 0.2, slap: 0.5,
    run: (v) => {
      whoosh(v, 0, 0.55, 0.7, 700, 3600, 0.3);
      for (let i = 0; i < 6; i++) v.tone({ t: i * 0.05, f: [820, 330], dur: 0.36, g: 0.09, a: 0.05, type: 'sawtooth', filter: bp([3600, 1100], 1.4), wet: 0.25 });
      thump(v, 0, 120, 55, 0.2, 0.4);
    },
  },
  drone_zip: {
    gain: 0.4, minGap: 0.025,
    run: (v) => { v.tone({ f: [980, 420], dur: 0.2, g: 0.16, a: 0.05, type: 'sawtooth', filter: bp([3200, 1000], 1.8) }); v.noise({ dur: 0.16, g: 0.12, a: 0.06, filter: bp([5200, 1800], 2) }); },
  },
  drone_sting: {
    gain: 0.7, minGap: 0.03,
    run: (v) => {
      click(v, 0, 0.7, 3600); thump(v, 0, 260, 120, 0.05, 0.4);
      for (let i = 0; i < 4; i++) v.noise({ t: i * 0.012, dur: 0.01, g: 0.4 - i * 0.07, filter: bp(rand(4500, 8000), 3) });
    },
  },
  drone_pop: {
    gain: 0.75, minGap: 0.018, slap: 0.35,
    run: (v) => {
      click(v, 0, 0.75, 3200); thump(v, 0, 330, 90, 0.08, 0.55);
      v.tone({ f: [900, 160], dur: 0.16, g: 0.13, type: 'sawtooth', filter: bp([2600, 700], 1.5) });
      v.grains(5, 0.01, 0.16, 2600, 8000, 0.26, 0.3, 8); v.noise({ t: 0.01, dur: 0.24, g: 0.14, kind: 'pink', filter: bp([3200, 1200], 0.8), wet: 0.3 });
    },
  },
  hail_tick: {
    gain: 0.6, minGap: 0.012, slap: 0.2,
    run: (v) => {
      click(v, 0, 0.6, rand(3800, 5400));
      v.tone({ f: rand(1500, 2300), dur: 0.12, g: 0.14, a: 0.0005, wet: 0.4, fm: { ratio: 2.76, index: 2, decay: 0.05 } });
      v.tinkles(2, 0.01, 0.12, 4200, 9500, 0.12, 0.5);
    },
  },
  pipe_rattle: {
    gain: 0.9, minGap: 0.1, slap: 0.6,
    run: (v) => {
      // something heavy running along the inside of a big pipe, and the cap jumping on its bolts
      for (let i = 0; i < 5; i++) { const t = i * 0.085 + rand(0, 0.03); click(v, t, rand(0.3, 0.6), rand(900, 1700)); ring(v, t, rand(130, 175), 0.45, 0.17, 0.7); }
      thump(v, 0, 82, 48, 0.4, 0.5, 0.3);
      v.noise({ dur: 0.55, g: 0.3, a: 0.08, kind: 'brown', filter: bp(240, 1.5), wet: 0.6 });
    },
  },
  pipe_burst: {
    gain: 1.1, minGap: 0.1, slap: 1,
    run: (v) => {
      click(v, 0, 1, 1900); thump(v, 0, 105, 30, 0.6, 1, 0.2);
      ring(v, 0, 118, 1.3, 0.42, 0.7); ring(v, 0.01, 262, 0.7, 0.24, 0.6);
      v.noise({ dur: 0.5, g: 0.85, kind: 'brown', filter: lp([2600, 140]), wet: 0.4 });
      vent(v, 0.02, 1.2, 0.36, 0.5); debris(v, 0.1, 12, 0.9, 0.3);
    },
  },
  crawler_rivet: {
    gain: 0.7, minGap: 0.1,
    run: (v) => {
      // a pneumatic rivet gun on your visor
      click(v, 0, 0.6, 1800);
      thump(v, 0, 300, 120, 0.05, 0.4);
      v.noise({ dur: 0.07, g: 0.3, filter: bp(900, 0.8) });
    },
  },
  hauler_track: {
    gain: 0.6, minGap: 0.3,
    run: (v) => {
      // track links clanking over the drive sprocket under a diesel-electric drone
      for (let i = 0; i < 5; i++) { click(v, i * 0.11, 0.3, rand(900, 1400)); thump(v, i * 0.11, 110, 60, 0.06, 0.2); }
      v.tone({ f: 46, dur: 0.6, g: 0.25, type: 'sawtooth', filter: lp(200), shape: 'soft' });
    },
  },
  titan_step: {
    slap: 1, gain: 1.1, minGap: 0.12,
    run: (v) => {
      // eight metres of loader putting a foot down: a sub thump, the frame ringing, grit, a hydraulic sigh
      thump(v, 0, 58, 22, 0.9, 1.1, 0.3);
      v.noise({ dur: 0.12, g: 0.6, kind: 'brown', filter: lp(900) });
      ring(v, 0.01, 96, 1.2, 0.18, 0.7);
      v.grains(14, 0.0, 0.25, 900, 4500, 0.12, 0.3, 5);
      vent(v, 0.12, 0.5, 0.12, 0.3);
    },
  },
  titan_groan: {
    slap: 0.8, gain: 1.0, minGap: 0.3,
    run: (v) => {
      // the wind-up tell: hydraulics straining, a long metallic groan bending upward
      v.tone({ f: [70, 120], dur: 1.2, g: 0.35, type: 'sawtooth', filter: lp([300, 900]), wet: 0.4 });
      v.tone({ f: [210, 330], dur: 1.1, g: 0.08, fm: { ratio: 1.41, index: 3, decay: 0.8 }, wet: 0.6 });
      v.noise({ dur: 1.2, a: 0.3, g: 0.18, kind: 'pink', filter: bp([600, 1400], 2), wet: 0.4 });
      for (let i = 0; i < 5; i++) click(v, 0.15 + i * 0.18 + rand(0, 0.05), 0.12, rand(900, 1600));
    },
  },
  titan_pour: {
    slap: 0.9, gain: 1.0,
    run: (v) => {
      // the ladle tips: a molten roar with spitting
      v.noise({ dur: 2.4, a: 0.25, g: 0.5, kind: 'brown', filter: lp([700, 1500]), wet: 0.4 });
      v.noise({ dur: 2.2, a: 0.3, g: 0.2, filter: [hp(2000), bp([5000, 3000], 0.6)], wet: 0.5 });
      v.grains(60, 0.1, 2.2, 700, 4000, 0.18, 0.4, 5);
      thump(v, 0, 80, 40, 0.5, 0.5, 0.3);
    },
  },
  titan_horn: {
    slap: 1, gain: 1.0, minGap: 0.5,
    run: (v) => {
      // a plant-floor warning horn, two harsh notes: it is about to charge
      for (const [t, f] of [[0, 196], [0.32, 165]] as const) { v.tone({ t, f, dur: 0.3, g: 0.3, type: 'square', filter: lp(1800), wet: 0.6 }); v.tone({ t, f: f * 1.26, dur: 0.3, g: 0.18, type: 'sawtooth', filter: lp(1500), wet: 0.6 }); }
    },
  },
  breaker_throw: {
    slap: 0.9, gain: 1.0,
    run: (v) => {
      // a heavy knife breaker thrown: the lever clunk, a fat arc and the contactor's bang
      click(v, 0, 0.6, 1600); thump(v, 0, 160, 60, 0.18, 0.6);
      v.noise({ t: 0.06, dur: 0.18, g: 0.5, filter: [hp(1200), bp(3800, 0.8)] });
      v.tone({ t: 0.06, f: [50, 50], dur: 0.25, g: 0.3, type: 'sawtooth', filter: lp(600) });
      ring(v, 0.08, 420, 0.6, 0.12, 0.6);
    },
  },
  arc_ignite: {
    slap: 1, gain: 1.15,
    run: (v) => {
      // three electrodes strike their arcs: staccato cracks over a 50 Hz roar that swells
      for (let i = 0; i < 16; i++) { const t = i * 0.09 + rand(0, 0.04); v.noise({ t, dur: 0.03, g: 0.8, filter: hp(3000) }); thump(v, t, 120, 50, 0.08, 0.4); }
      v.tone({ t: 0.1, f: 50, dur: 3.2, a: 0.6, g: 0.5, type: 'sawtooth', filter: lp(400), wet: 0.4 });
      v.tone({ t: 0.1, f: 100, dur: 3.0, a: 0.8, g: 0.2, type: 'square', filter: lp(700), wet: 0.4 });
      v.noise({ t: 0.2, dur: 3.0, a: 0.8, g: 0.45, kind: 'pink', filter: bp([1200, 2600], 0.7), wet: 0.6 });
    },
  },
  furnace_roar: {
    slap: 0.8, gain: 0.9,
    run: (v) => {
      // the bath coming up to heat: a wide, rising roar
      v.noise({ dur: 6, a: 2.5, g: 0.5, kind: 'brown', filter: lp([200, 900]), wet: 0.7 });
      v.noise({ t: 1, dur: 5, a: 2, g: 0.18, kind: 'pink', filter: bp([800, 2400], 0.6), wet: 0.8 });
      v.tone({ f: [40, 55], dur: 6, a: 2, g: 0.25, type: 'sawtooth', filter: lp(250), wet: 0.5 });
    },
  },
  coolant_jet: {
    slap: 0.8, gain: 1.0, minGap: 0.4,
    run: (v) => {
      // a flange blows: the bang, then a screaming cryogenic jet
      thump(v, 0, 140, 50, 0.3, 0.8); click(v, 0, 0.6, 2000);
      v.noise({ t: 0.02, dur: 5.5, a: 0.05, g: 0.45, filter: [hp(1500), bp([6000, 4200], 0.5)], wet: 0.5 });
      v.noise({ t: 0.02, dur: 5.5, a: 0.1, g: 0.25, kind: 'pink', filter: lp(1600), wet: 0.4 });
    },
  },
  door_bang: {
    slap: 1, gain: 1.15, minGap: 0.2,
    run: (v) => {
      // something huge hitting the far side of a blast door
      thump(v, 0, 70, 25, 1.0, 1.2, 0.4); ring(v, 0.005, 140, 1.8, 0.3, 0.8); ring(v, 0.01, 233, 1.2, 0.15, 0.8);
      v.noise({ dur: 0.2, g: 0.6, kind: 'brown', filter: lp(1400) }); debris(v, 0.05, 10, 0.8, 0.1, 0.6);
    },
  },
  door_burst: {
    slap: 1, gain: 1.2,
    run: (v) => {
      thump(v, 0, 60, 20, 1.4, 1.3, 0.4); v.noise({ dur: 1.4, g: 0.8, kind: 'brown', filter: lp([3000, 120]), wet: 0.5 });
      ring(v, 0.02, 110, 2.6, 0.3, 0.9); ring(v, 0.3, 90, 2.0, 0.2, 0.9); debris(v, 0.1, 22, 1.6, 0.14, 0.6);
    },
  },
  strike_impact: {
    slap: 1, gain: 1.3,
    run: (v) => {
      // the satellite hits: everything at once, then the structure groaning as it lurches
      v.noise({ dur: 0.1, g: 1.0, filter: bp(1800, 0.5) });
      thump(v, 0, 45, 14, 2.6, 1.4, 0.5);
      v.noise({ dur: 3.5, g: 1.0, kind: 'brown', filter: lp([2400, 60]), wet: 0.7 });
      ring(v, 0.05, 70, 4, 0.35, 1); ring(v, 0.4, 52, 4, 0.25, 1);
      debris(v, 0.2, 40, 3, 0.16, 0.8);
      v.tone({ t: 0.8, f: [90, 60], dur: 3, a: 0.6, g: 0.2, fm: { ratio: 1.33, index: 4, decay: 2 }, wet: 1 });
    },
  },
  decompress_rush: {
    slap: 0.5, gain: 1.0,
    run: (v) => {
      // air going: a roaring rush that thins to nothing (the vacuum moment is the silence after)
      v.noise({ dur: 5.5, a: 0.05, g: 0.9, kind: 'pink', filter: lp([5000, 250]), wet: 0.3 });
      v.noise({ dur: 4, a: 0.05, g: 0.4, filter: [hp(800), bp([3000, 500], 0.6)], wet: 0.3 });
      whoosh(v, 0, 3.5, 0.4, 2600, 300, 0.3);
    },
  },
  curtain_inflate: {
    slap: 0.6, gain: 0.9,
    run: (v) => {
      // breach curtains deploy: gas charges pop, membrane slapping taut, a fill hiss
      for (let i = 0; i < 6; i++) { click(v, i * 0.12, 0.5, 1200); thump(v, i * 0.12, 200, 90, 0.1, 0.35); }
      vent(v, 0.1, 2.2, 0.35, 0.5);
      v.noise({ t: 0.8, dur: 0.4, g: 0.3, kind: 'brown', filter: lp(700) });
    },
  },
  collision_warning: {
    // one pip of the station's collision alarm, repeated faster and faster by the caller as the hit closes in:
    // a hard rising chirp over a low square, the kind of tone that cuts through anything
    gain: 0.75, precise: true, minGap: 0.05,
    run: (v) => {
      v.tone({ f: [1180, 1560], dur: 0.085, a: 0.004, rel: 0.03, g: 0.2, type: 'square', filter: lp(5200), sweep: 0.9, fixed: true, wet: 0.35 });
      v.tone({ f: [1180, 1560], dur: 0.085, a: 0.004, rel: 0.03, g: 0.12, type: 'sawtooth', filter: bp(2400, 1.5), sweep: 0.9, detune: 14, fixed: true, wet: 0.35 });
      v.tone({ f: 295, dur: 0.09, a: 0.004, rel: 0.04, g: 0.12, type: 'square', filter: lp(900), fixed: true, wet: 0.2 });
    },
  },
  hull_alarm: {
    slap: 0.7, gain: 0.8, minGap: 1,
    run: (v) => { for (let i = 0; i < 3; i++) { v.tone({ t: i * 0.42, f: [880, 660], dur: 0.36, g: 0.18, type: 'square', filter: lp(2400), wet: 0.6 }); } },
  },
};
