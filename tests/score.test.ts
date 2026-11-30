import { describe, it, expect } from 'vitest';
import { Composer, CUES, allGuitarRoots, guitarRoot, type CueId } from '../src/audio/score';

const SCALE = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10] };

describe('composer', () => {
  it('never plays the same phrase twice in a row, and varies over a long session', () => {
    const c = new Composer(42);
    const sigs: string[] = [];
    for (let i = 0; i < 40; i++) { const p = c.next(); sigs.push(JSON.stringify([p.chords, p.melody, p.section.name])); }
    for (let i = 1; i < sigs.length; i++) expect(sigs[i]).not.toBe(sigs[i - 1]);
    expect(new Set(sigs).size).toBeGreaterThan(25); // ~9 minutes of music, overwhelmingly unique phrases
  });

  it('every cue writes in its own key: melody notes stay in the scale, chords use pre-rendered guitar roots', () => {
    const roots = new Set(allGuitarRoots());
    for (const id of Object.keys(CUES) as CueId[]) {
      const c = new Composer(7); c.setCue(id);
      const cue = CUES[id];
      for (let i = 0; i < 20; i++) {
        const p = c.next();
        expect(p.cue.id).toBe(id);
        for (const ch of p.chords) expect(roots.has(ch.root), `root ${id} ${ch.root}`).toBe(true);
        const pcs = SCALE[cue.mode].map((s) => (s + cue.tonic) % 12);
        const chordPcs = new Set(p.chords.flatMap((ch) => [ch.root % 12, (ch.root + ch.third) % 12, (ch.root + 7) % 12]));
        for (const n of p.melody) expect(pcs.includes(((n.midi % 12) + 12) % 12) || chordPcs.has(((n.midi % 12) + 12) % 12), `note ${id} ${p.section.name} ${n.midi}`).toBe(true);
        for (const r of p.riff) expect(r).toHaveLength(16);
      }
    }
  });

  it('cues differ in tempo and key so zones sound different', () => {
    const ids = Object.keys(CUES) as CueId[];
    expect(new Set(ids.map((i) => CUES[i].bpm)).size).toBeGreaterThan(4);
    expect(new Set(ids.map((i) => CUES[i].tonic)).size).toBeGreaterThan(4);
  });

  it('folds roots into the drop-C guitar range', () => {
    for (let o = -12; o < 24; o++) { const r = guitarRoot(36, o); expect(r).toBeGreaterThanOrEqual(33); expect(r).toBeLessThanOrEqual(46); }
  });
});
