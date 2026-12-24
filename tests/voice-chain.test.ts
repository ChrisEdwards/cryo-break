import { describe, expect, it } from 'vitest';
import { loudness } from '../src/audio/loudness';
import { levelling, voicePan } from '../src/audio/voice-chain';

const tone = (db: number, seconds: number, rate = 48000, hz = 997) => Float32Array.from({ length: seconds * rate }, (_, i) => 10 ** (db / 20) * Math.sin(2 * Math.PI * hz * i / rate));

describe('loudness', () => {
  it('reads the BS.1770 reference tone at any sample rate', () => {
    for (const rate of [44100, 48000]) expect(loudness([tone(0, 2, rate)], rate)).toBeCloseTo(-3.01, 1);
    expect(loudness([tone(-20, 2), tone(-20, 2)], 48000)).toBeCloseTo(-20, 1);
  });
  it('ignores the pauses in a line, and measures a clip shorter than a block', () => {
    const line = new Float32Array(48000 * 6);
    line.set(tone(-20, 2), 48000);
    expect(Math.abs(loudness([line], 48000) + 23)).toBeLessThan(1); // counted whole, the pauses would take 5 LU off
    expect(loudness([tone(-20, 0.2)], 48000)).toBeCloseTo(-23, 0);
    expect(loudness([new Float32Array(48000)], 48000)).toBe(-Infinity);
  });
});

describe('the voices in the mix', () => {
  it('lifts the Engineer’s quiet recordings toward one level, and leaves a whisper a little quieter', () => {
    const heard = (lufs: number) => lufs + levelling(lufs);
    expect(heard(-28)).toBeGreaterThan(-22);
    expect(heard(-30.7)).toBeLessThan(heard(-24.4));
    expect(heard(-24.4) - heard(-30.7)).toBeLessThan(1.5);
    expect(levelling(-60)).toBeLessThanOrEqual(14);
    expect(levelling(-Infinity)).toBe(0);
  });
  it('pans SPARK to where he hovers: his usual place at 0.3, and the side he is really on', () => {
    const at = { x: 0, z: 0 }, north = { x: 0, z: -1 };
    expect(voicePan(at, north, { x: 1.25, z: -1.5 })).toBeCloseTo(0.3, 2);
    expect(voicePan(at, north, { x: -3, z: 0 })).toBeCloseTo(-0.47, 2);
    expect(voicePan(at, north, { x: 0, z: -4 })).toBeCloseTo(0);
    expect(voicePan(at, { x: 1, z: 0 }, { x: 0, z: 2 })).toBeGreaterThan(0.4); // facing east, south is on the right
    expect(voicePan(at, north, at)).toBe(0);
  });
});
