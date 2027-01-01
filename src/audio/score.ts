// The composer: a pure (no Web Audio) generator of musical phrases. Music.ts plays what this writes.
// Instead of one 8-bar loop, every zone has a CUE (key, tempo, harmonic language, instruments, song form). Each 8-bar
// phrase picks a progression (never the same twice running), a section of the cue's form (intro, theme, variation,
// bridge, breakdown, rests...), and a melody: HALCYON's motif re-harmonised onto the new chords, a transformation of it
// (inversion, sequence, fragment), or a freshly composed line. Combat gets its own riff vocabulary per section.

export type Rng = () => number;
export interface Chord { root: number; third: 3 | 4 }
export interface Note { step: number; midi: number; len: number; vel: number }
export type Voice = 'bell' | 'glass' | 'choir' | 'bowed';
export type CombatKind = 'verse' | 'chorus' | 'gallop' | 'breakdown' | 'blast';
export type CueId = 'cryobay' | 'thaw' | 'atrium' | 'ward' | 'cold' | 'lift' | 'purge' | 'aftermath'
  | 'hydro' | 'hydro_battle' | 'forge' | 'forge_battle_2' | 'foundry_cold' | 'foundry_combat' | 'furnace' | 'titan' | 'breach';

export interface Section {
  name: string;
  pad: boolean; drone: boolean; arp: boolean;
  melody: 'motif' | 'variation' | 'new' | 'fragment' | null;
  perc: 0 | 1 | 2; // exploration percussion density
}
export interface Cue {
  id: CueId; bpm: number; tonic: number; // tonic = bass-octave midi (33..44)
  mode: 'minor' | 'major' | 'phrygian';
  voice: Voice; voice2?: Voice;
  form: Section[];
  combat: CombatKind[];
  /** semitone transpose of melodies relative to the motif's octave */
  melodyOct?: number;
}
export interface Phrase {
  cue: Cue; index: number; section: Section; chords: Chord[]; melody: Note[]; voice: Voice;
  bass: number[]; // 16-step arp offsets
  combat: CombatKind; riff: string[]; // per bar, 16 chars: X accent chord, x chug, o open ring, . rest
}

/** the HALCYON motif in C: [step, midi, len]. 8 bars of 16ths. */
export const MOTIF: ReadonlyArray<readonly [number, number, number]> = [
  [0, 79, 4], [4, 75, 2], [6, 79, 2], [8, 82, 8],
  [16, 80, 4], [20, 79, 4], [24, 77, 8],
  [32, 75, 4], [36, 77, 2], [38, 75, 2], [40, 74, 4], [44, 72, 4],
  [48, 74, 16],
  [64, 79, 4], [68, 75, 2], [70, 79, 2], [72, 82, 8],
  [80, 84, 4], [84, 82, 4], [88, 80, 8],
  [96, 79, 4], [100, 77, 4], [104, 75, 4], [108, 74, 4],
  [112, 72, 16],
];

const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10] } as const;

// progressions as [semitones above tonic, third] per bar (8 bars)
type P = ReadonlyArray<readonly [number, 3 | 4]>;
const m = (o: number): readonly [number, 3] => [o, 3], M = (o: number): readonly [number, 4] => [o, 4];
const PROGS: Record<Cue['mode'], P[]> = {
  minor: [
    [m(0), M(8), m(5), M(7), m(0), M(8), M(10), m(0)],     // i bVI iv V | i bVI bVII i  (the original)
    [m(0), M(10), M(8), M(10), m(0), M(10), M(8), M(7)],   // i bVII bVI bVII ... V
    [m(0), m(5), M(10), M(3), M(8), m(5), M(7), M(7)],     // circle-of-fifths descent
    [m(0), m(0), M(8), M(8), m(5), m(5), M(7), M(7)],      // slow harmonic rhythm
    [m(0), M(3), M(10), m(5), m(0), M(3), M(8), M(7)],     // i bIII bVII iv
    [m(5), M(8), m(0), M(10), m(5), M(8), M(7), M(7)],     // starts away from home
    [M(8), M(10), m(0), m(0), M(8), M(10), M(7), M(7)],    // epic bVI-bVII-i
    [m(0), m(7), M(8), M(3), m(5), m(0), M(10), M(7)],  // i v bVI bIII iv i bVII V
  ],
  major: [
    [M(0), M(7), m(9), M(5), M(0), M(7), M(5), M(5)],      // I V vi IV
    [M(0), m(4), M(5), m(5), M(0), m(4), M(5), M(7)],      // I iii IV iv (borrowed minor iv: bittersweet)
    [M(0), M(2), M(5), M(0), M(0), M(2), m(5), M(0)],      // lydian II
    [m(9), M(5), M(0), M(7), m(9), M(5), M(0), M(7)],      // vi IV I V
    [M(0), M(5), M(8), M(10), M(0), M(5), M(8), M(7)],     // modal mixture
  ],
  phrygian: [
    [m(0), M(1), m(0), M(1), m(0), M(8), M(1), M(7)],      // i bII i bII ...
    [m(0), m(0), M(1), M(1), M(8), M(8), M(7), M(7)],
    [m(0), M(1), M(10), M(1), m(0), M(1), m(5), M(7)],
    [m(5), M(1), m(0), m(0), m(5), M(1), M(7), M(7)],
  ],
};

// combat riff patterns by section: X accent power chord, x palm-muted chug, o open ring (let ring), . rest
const RIFFS: Record<CombatKind, string[]> = {
  verse: ['XxxXxxXxXxxXxxXx', 'XxxXx.xxXxXx.Xx.', 'Xx.xXx.xXx.xXxxx', 'X.xxX.xxX.xxXxXx'],
  chorus: ['o.......X.x.o...', 'o.......o...X.x.', 'o...X...o...XxXx'],
  gallop: ['Xxx.Xxx.Xxx.Xxx.', 'X.xxX.xxX.xxXxxx', 'Xxx.Xxx.XxXxXxXx'],
  breakdown: ['X.......x.x.X...', 'X..x..x.X.......', 'X...x...X..x.x..'],
  blast: ['xxxxxxxxxxxxxxxx', 'XxxxXxxxXxxxXxXx'],
};
const ARPS = [
  [0, 0, 12, 0, 0, 7, 12, 0, 0, 0, 12, 0, 7, 12, 10, 7],
  [0, 12, 7, 12, 0, 12, 7, 12, 0, 12, 7, 12, 0, 7, 12, 7],
  [0, 7, 12, 15, 12, 7, 0, 7, 0, 7, 12, 15, 19, 15, 12, 7],
  [0, 0, 0, 12, 0, 0, 10, 0, 0, 0, 0, 12, 0, 7, 0, 5],
  [0, 3, 7, 12, 7, 3, 0, 3, 0, 3, 7, 12, 15, 12, 7, 3],
];

const S = (name: string, pad: boolean, drone: boolean, arp: boolean, melody: Section['melody'], perc: Section['perc']): Section => ({ name, pad, drone, arp, melody, perc });
const INTRO = S('intro', true, true, false, null, 0), THEME = S('theme', true, true, false, 'motif', 1), VAR = S('variation', true, true, false, 'variation', 1);
const NEW = S('new', true, false, true, 'new', 1), FRAG = S('fragment', true, true, false, 'fragment', 0), REST = S('rest', false, true, false, null, 0);
const PULSE = S('pulse', true, true, true, 'new', 2), BRIDGE = S('bridge', true, false, true, 'variation', 2), HUSH = S('hush', true, false, false, 'fragment', 0);

export const CUES: Record<CueId, Cue> = {
  cryobay: { id: 'cryobay', bpm: 132, tonic: 36, mode: 'minor', voice: 'bell', voice2: 'glass', form: [INTRO, THEME, FRAG, REST, VAR, HUSH, NEW, THEME], combat: ['verse', 'chorus', 'verse', 'gallop'] },
  thaw: { id: 'thaw', bpm: 138, tonic: 41, mode: 'minor', voice: 'glass', voice2: 'bell', form: [INTRO, PULSE, NEW, BRIDGE, REST, PULSE, VAR, FRAG], combat: ['verse', 'gallop', 'chorus', 'breakdown'] },
  atrium: { id: 'atrium', bpm: 126, tonic: 44, mode: 'major', voice: 'choir', voice2: 'bell', form: [INTRO, THEME, VAR, HUSH, NEW, REST, BRIDGE, THEME], combat: ['chorus', 'verse', 'gallop', 'breakdown', 'chorus'], melodyOct: -12 },
  ward: { id: 'ward', bpm: 120, tonic: 40, mode: 'minor', voice: 'glass', voice2: 'choir', form: [INTRO, NEW, FRAG, REST, THEME, HUSH, PULSE, VAR], combat: ['breakdown', 'verse', 'chorus', 'gallop'] },
  cold: { id: 'cold', bpm: 128, tonic: 38, mode: 'phrygian', voice: 'bowed', voice2: 'bell', form: [INTRO, HUSH, THEME, REST, FRAG, NEW, REST, VAR], combat: ['breakdown', 'verse', 'gallop', 'chorus'], melodyOct: -12 },
  lift: { id: 'lift', bpm: 140, tonic: 36, mode: 'minor', voice: 'bell', form: [HUSH, FRAG, REST, THEME], combat: ['verse', 'chorus'] },
  purge: { id: 'purge', bpm: 150, tonic: 37, mode: 'phrygian', voice: 'choir', voice2: 'bowed', form: [PULSE, BRIDGE, PULSE, VAR], combat: ['blast', 'gallop', 'verse', 'breakdown', 'chorus', 'blast'], melodyOct: -12 },
  // Hydroponics: one long track for the climb, and the same tune at war
  hydro: { id: 'hydro', bpm: 118, tonic: 40, mode: 'minor', voice: 'glass', voice2: 'bell', form: [PULSE, THEME, NEW, BRIDGE, PULSE, VAR], combat: ['gallop', 'verse', 'chorus', 'breakdown'] },
  hydro_battle: { id: 'hydro_battle', bpm: 118, tonic: 40, mode: 'minor', voice: 'bell', voice2: 'bowed', form: [PULSE, NEW, BRIDGE, VAR], combat: ['verse', 'gallop', 'chorus', 'breakdown'] },
  // the Foundry's refit: one long track to move through it, two to fight to
  forge: { id: 'forge', bpm: 122, tonic: 38, mode: 'minor', voice: 'bowed', voice2: 'glass', form: [PULSE, THEME, BRIDGE, NEW, PULSE, VAR], combat: ['gallop', 'verse', 'chorus', 'breakdown'] },
  forge_battle_2: { id: 'forge_battle_2', bpm: 122, tonic: 38, mode: 'minor', voice: 'glass', voice2: 'bowed', form: [PULSE, NEW, BRIDGE, VAR], combat: ['verse', 'gallop', 'chorus', 'breakdown'] },
  // the Foundry (Level 3): iron and heat. Cold halls first, then the furnace swell, the Titan, the strike's sting
  foundry_cold: { id: 'foundry_cold', bpm: 116, tonic: 35, mode: 'phrygian', voice: 'bowed', voice2: 'glass', form: [INTRO, HUSH, FRAG, REST, THEME, HUSH, NEW, VAR], combat: ['breakdown', 'verse', 'gallop', 'chorus'], melodyOct: -12 },
  foundry_combat: { id: 'foundry_combat', bpm: 146, tonic: 38, mode: 'minor', voice: 'bowed', voice2: 'choir', form: [PULSE, BRIDGE, NEW, PULSE, VAR, BRIDGE], combat: ['gallop', 'verse', 'breakdown', 'chorus', 'blast'] },
  furnace: { id: 'furnace', bpm: 104, tonic: 33, mode: 'phrygian', voice: 'choir', voice2: 'bowed', form: [INTRO, PULSE, BRIDGE, THEME, PULSE, VAR], combat: ['breakdown', 'chorus', 'verse'], melodyOct: -12 },
  titan: { id: 'titan', bpm: 152, tonic: 34, mode: 'phrygian', voice: 'choir', voice2: 'bell', form: [PULSE, THEME, BRIDGE, PULSE, VAR, THEME], combat: ['blast', 'breakdown', 'gallop', 'chorus', 'verse', 'blast'], melodyOct: -12 },
  breach: { id: 'breach', bpm: 92, tonic: 41, mode: 'minor', voice: 'glass', voice2: 'bell', form: [HUSH, REST, FRAG, HUSH], combat: ['breakdown', 'chorus'] },
  aftermath: { id: 'aftermath', bpm: 112, tonic: 44, mode: 'major', voice: 'bell', voice2: 'choir', form: [REST, HUSH, THEME, FRAG], combat: ['chorus', 'verse'] },
};

export function makeRng(seed: number): Rng {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = <T>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)] as T;

/** fold a root into the synth-bass range (A1..A#2) */
export function bassRoot(tonic: number, off: number) { let r = tonic + off; while (r > 46) r -= 12; while (r < 33) r += 12; return r; }

/** every bass root any cue can ask for */
export function allBassRoots(): number[] {
  const set = new Set<number>();
  for (const c of Object.values(CUES)) {
    for (const p of PROGS[c.mode]) for (const [o] of p) set.add(bassRoot(c.tonic, o));
    for (const o of SCALES[c.mode]) for (const oct of [0, 12]) set.add(bassRoot(c.tonic, o + oct));
  }
  return [...set].sort((a, b) => a - b);
}

/** the chord tones (pitch classes) of a chord */
const tones = (c: Chord) => [c.root % 12, (c.root + c.third) % 12, (c.root + 7) % 12];
function nearest(midi: number, pcs: number[]) {
  let best = midi, bd = 99;
  for (let d = 0; d <= 6; d++) for (const s of [midi - d, midi + d]) if (pcs.includes(((s % 12) + 12) % 12) && d < bd) { best = s; bd = d; }
  return best;
}

/** melody octave: the motif sits around C5 (72-84); keep each cue's melody in a comfortable range */
function shiftFor(cue: Cue) { const t = cue.tonic % 12; return (t > 6 ? t - 12 : t) + (cue.melodyOct ?? 0); }

/** HALCYON's motif moved to the cue's key and bent onto this phrase's chords (long notes land on chord tones) */
function motifOn(cue: Cue, chords: Chord[], scale: number[]): Note[] {
  const sh = shiftFor(cue), tonicPc = cue.tonic % 12, scalePcs = scale.map((s) => (s + tonicPc) % 12);
  return MOTIF.map(([step, midi, len]) => {
    const c = chords[Math.floor(step / 16)] as Chord;
    let n = midi + sh;
    n = len >= 4 ? nearest(n, tones(c)) : nearest(n, scalePcs);
    return { step, midi: n, len, vel: len >= 8 ? 0.9 : 0.75 };
  });
}

/** transformations of the motif so the theme keeps coming back without repeating */
function variation(r: Rng, base: Note[], chords: Chord[], scalePcs: number[]): Note[] {
  const kind = Math.floor(r() * 4);
  if (kind === 0) { // inversion around the first note, re-snapped to chord/scale
    const axis = base[0]!.midi;
    return base.map((n) => ({ ...n, midi: (n.len >= 4 ? (x: number) => nearest(x, tones(chords[Math.floor(n.step / 16)]!)) : (x: number) => nearest(x, scalePcs))(2 * axis - n.midi) }));
  }
  if (kind === 1) { // sequence: first half repeated a third higher in the second half
    const first = base.filter((n) => n.step < 64);
    return [...first, ...first.map((n) => ({ ...n, step: n.step + 64, midi: nearest(n.midi + 3, n.len >= 4 ? tones(chords[Math.floor((n.step + 64) / 16)]!) : scalePcs) }))];
  }
  if (kind === 2) { // rhythmic displacement: everything an eighth late, long notes shortened (restless)
    return base.filter((n) => n.step + 2 < 128).map((n) => ({ ...n, step: n.step + 2, len: Math.max(2, n.len - 2) }));
  }
  // augmentation: only the first half, at half speed (stately)
  return base.filter((n) => n.step < 64).map((n) => ({ ...n, step: n.step * 2, len: n.len * 2 }));
}

const RHYTHMS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[0, 4], [4, 2], [6, 2], [8, 8]], [[0, 4], [4, 4], [8, 8]], [[0, 8], [8, 4], [12, 4]], [[0, 2], [2, 2], [4, 4], [8, 4], [12, 4]],
  [[0, 12], [12, 4]], [[0, 6], [6, 2], [8, 6], [14, 2]], [[0, 16]], [[4, 4], [8, 4], [12, 4]],
];
/** a new melody: chord tones on strong beats, scale steps between, rising to a peak around bar 6, resolving to the tonic */
function compose(r: Rng, cue: Cue, chords: Chord[], scalePcs: number[]): Note[] {
  const out: Note[] = [];
  let cur = 72 + shiftFor(cue) + 3;
  for (let bar = 0; bar < 8; bar++) {
    const c = chords[bar] as Chord, rh = bar === 7 ? [[0, 16]] as const : pick(r, RHYTHMS);
    const target = bar < 5 ? 1 : bar < 7 ? 1.5 : -1; // contour
    rh.forEach(([s, len], k) => {
      if (bar === 7) { cur = nearest(cur, [cue.tonic % 12]); }
      else if (k === 0) cur = nearest(cur + Math.round((r() - 0.5 + target * 0.3) * 4), tones(c));
      else cur = nearest(cur + (r() < 0.6 ? 1 : -1) * (r() < 0.7 ? 2 : 1), scalePcs);
      cur = Math.max(64 + shiftFor(cue), Math.min(88 + shiftFor(cue), cur));
      cur = nearest(cur, bar === 7 ? [cue.tonic % 12] : scalePcs);
      out.push({ step: bar * 16 + s, midi: cur, len, vel: k === 0 ? 0.85 : 0.65 });
    });
  }
  return out;
}

export class Composer {
  private r: Rng;
  private idx = 0;
  private formPos = 0;
  private lastProg = -1;
  private cue: Cue = CUES.cryobay;
  private combatPos = 0;
  constructor(seed = Date.now()) { this.r = makeRng(seed); }
  setCue(id: CueId) { if (this.cue.id !== id) { this.cue = CUES[id]; this.formPos = 0; this.combatPos = 0; this.lastProg = -1; } }
  get current() { return this.cue; }

  next(): Phrase {
    const r = this.r, cue = this.cue, progs = PROGS[cue.mode];
    let pi = Math.floor(r() * progs.length);
    if (pi === this.lastProg) pi = (pi + 1) % progs.length;
    if (this.formPos === 0 || this.idx === 0) pi = 0; // a cue opens on its home progression
    this.lastProg = pi;
    const chords: Chord[] = progs[pi]!.map(([o, third]) => ({ root: bassRoot(cue.tonic, o), third }));
    const section = cue.form[this.formPos % cue.form.length] as Section;
    this.formPos++;
    // after a full pass of the form, shuffle the middle so the next pass is different
    if (this.formPos % cue.form.length === 0) {
      const mid = cue.form.slice(1, -1);
      for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [mid[i], mid[j]] = [mid[j]!, mid[i]!]; }
      cue.form.splice(1, mid.length, ...mid);
    }
    const scale = [...SCALES[cue.mode]], scalePcs = scale.map((s) => (s + cue.tonic) % 12);
    let melody: Note[] = [];
    const base = motifOn(cue, chords, scale);
    if (section.melody === 'motif') melody = base;
    else if (section.melody === 'variation') melody = variation(r, base, chords, scalePcs);
    else if (section.melody === 'new') melody = compose(r, cue, chords, scalePcs);
    else if (section.melody === 'fragment') { // two bars of the theme, echoed later, lots of space
      const f = base.filter((n) => n.step < 32);
      melody = [...f, ...f.map((n) => ({ ...n, step: n.step + 64, vel: n.vel * 0.7 }))];
    }
    const voice = section.melody === 'new' || section.melody === 'fragment' ? (cue.voice2 ?? cue.voice) : cue.voice;
    const combat = cue.combat[this.combatPos++ % cue.combat.length] as CombatKind;
    const pats = RIFFS[combat];
    const riff = chords.map((_, bar) => pats[(bar + (bar >= 4 ? 1 : 0)) % pats.length] as string);
    if (combat === 'verse' || combat === 'gallop') riff[7] = pick(r, RIFFS.verse); // turnaround
    return { cue, index: this.idx++, section, chords, melody, voice, bass: pick(r, ARPS), combat, riff };
  }
}
