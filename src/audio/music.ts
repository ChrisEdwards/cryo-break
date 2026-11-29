// Adaptive industrial-metal x darksynth score. 140 BPM, C minor (drop-C guitar).
// Lookahead scheduler on the AudioContext clock; 4 stems mixed by intensity, switched on bar lines.
import { NoiseBank, clamp, mtof, rand } from './synth';
import { createAmpChannel, makeAmpCurve, renderGuitarBuffers, type GuitarKind } from './guitar';

const BPM = 140;
const SIX = 60 / BPM / 4; // one 16th note
const LOOKAHEAD = 0.1;
const TICK_MS = 25;
const MIN = 0.0001;

/** The LULLABY motif: [start step (16ths, 0..127), midi note, length in steps]. 8 bars. */
const MOTIF: ReadonlyArray<readonly [number, number, number]> = [
  [0, 79, 4], [4, 75, 2], [6, 79, 2], [8, 82, 8],
  [16, 80, 4], [20, 79, 4], [24, 77, 8],
  [32, 75, 4], [36, 77, 2], [38, 75, 2], [40, 74, 4], [44, 72, 4],
  [48, 74, 16],
  [64, 79, 4], [68, 75, 2], [70, 79, 2], [72, 82, 8],
  [80, 84, 4], [84, 82, 4], [88, 80, 8],
  [96, 79, 4], [100, 77, 4], [104, 75, 4], [108, 74, 4],
  [112, 72, 16],
];

/** Harmony per bar of the 8-bar phrase: Cm | Ab | Fm | G | Cm | Ab | Bb | Cm. root = guitar-octave midi. */
const CHORDS: ReadonlyArray<{ root: number; third: number }> = [
  { root: 36, third: 3 }, { root: 44, third: 4 }, { root: 41, third: 3 }, { root: 43, third: 4 },
  { root: 36, third: 3 }, { root: 44, third: 4 }, { root: 46, third: 4 }, { root: 36, third: 3 },
];

// Chug patterns (X accent power chord, x palm-muted chug, . rest). Two riff variations.
const PATTERNS = ['XxxXxxXxXxxXxxXx', 'XxxXx.xxXxXx.Xx.'] as const;
const BASS_ARPS: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 0, 12, 0, 0, 7, 12, 0, 0, 0, 12, 0, 7, 12, 10, 7],
  [0, 12, 7, 12, 0, 12, 7, 12, 0, 12, 7, 12, 0, 7, 12, 7],
];
const PERC_STEPS: ReadonlyArray<ReadonlyArray<number>> = [[7, 15], [5, 13]];

interface GHit { kind: GuitarKind; root: number; vel: number }

function buildRiff(variant: number, bip: number): Array<GHit | null> {
  const chord = CHORDS[bip] as { root: number; third: number };
  const pat: string = PATTERNS[variant % 2] ?? PATTERNS[0];
  const hits: Array<GHit | null> = [];
  for (let s = 0; s < 16; s++) {
    const c = pat[s];
    hits.push(c === 'X' ? { kind: 'pc', root: chord.root, vel: 1 } : c === 'x' ? { kind: 'pm', root: chord.root, vel: 0.72 } : null);
  }
  // the riff is derived from the lullaby melody: long notes become ringing power chords, short ones chug on pitch
  for (const [step, midi, len] of MOTIF) {
    if (Math.floor(step / 16) !== bip) continue;
    const s = step % 16;
    const root = midi - 36;
    if (len >= 4) {
      hits[s] = { kind: 'open', root, vel: 1 };
      if (s + 1 < 16) hits[s + 1] = null;
      if (s + 2 < 16) hits[s + 2] = null;
    } else {
      hits[s] = { kind: 'pm', root, vel: 0.95 };
    }
  }
  return hits;
}

function allGuitarRoots(): number[] {
  const set = new Set<number>();
  for (const c of CHORDS) set.add(c.root);
  for (const [, midi] of MOTIF) set.add(midi - 36);
  return [...set];
}

interface Flags { tension: boolean; combat: boolean; peak: boolean }

interface Graph {
  master: GainNode;
  explore: GainNode; tension: GainNode; combat: GainNode; peak: GainNode;
  scPad: GainNode; scBass: GainNode;
  padBus: GainNode; bassBus: GainNode; bellBus: GainNode; tickBus: GainNode;
  drumBus: GainNode; fillBus: GainNode; leadBus: GainNode; kickShaper: WaveShaperNode;
  revSend: GainNode;
  amps: [{ input: AudioNode }, { input: AudioNode }];
  all: AudioNode[];
}

export class Music {
  private g: Graph | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private flags: Flags = { tension: false, combat: false, peak: false };
  private nextFlags: Flags | null = null;
  private target = 0;
  private cur = 0;
  private lastSmooth = 0;
  private guitar: Map<string, AudioBuffer> | null = null;
  private readonly riffs: Array<Array<Array<GHit | null>>> = [0, 1].map((v) => CHORDS.map((_, bip) => buildRiff(v, bip)));
  private readonly ampCurve = makeAmpCurve();
  private stopTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly ctx: AudioContext,
    private readonly out: AudioNode,
    private readonly reverbIn: AudioNode,
    private readonly noises: NoiseBank,
  ) {}

  get playing(): boolean {
    return this.timer !== null;
  }

  setIntensity(v: number): void {
    this.target = clamp(v, 0, 1);
  }

  start(): void {
    if (this.timer !== null) return;
    if (this.stopTimer) { clearTimeout(this.stopTimer); this.stopTimer = null; this.teardown(); }
    if (!this.guitar) this.guitar = renderGuitarBuffers(this.ctx, allGuitarRoots());
    this.build();
    const now = this.ctx.currentTime;
    this.cur = this.target;
    this.lastSmooth = now;
    this.flags = this.computeFlags({ tension: false, combat: false, peak: false });
    this.nextFlags = null;
    this.applyStemGains(now, true);
    this.step = 0;
    this.nextTime = now + 0.08;
    this.timer = setInterval(this.tick, TICK_MS);
    this.tick();
  }

  stop(): void {
    if (this.timer === null || !this.g) return;
    clearInterval(this.timer);
    this.timer = null;
    const now = this.ctx.currentTime;
    this.g.master.gain.cancelScheduledValues(now);
    this.g.master.gain.setTargetAtTime(0, now, 0.12);
    this.stopTimer = setTimeout(() => { this.stopTimer = null; this.teardown(); }, 900);
  }

  private teardown(): void {
    if (!this.g) return;
    for (const n of this.g.all) { try { n.disconnect(); } catch { /* already gone */ } }
    this.g = null;
  }

  // ---------------------------------------------------------------- graph

  private build(): void {
    const ctx = this.ctx;
    const all: AudioNode[] = [];
    const gain = (v: number, to?: AudioNode): GainNode => {
      const n = ctx.createGain();
      n.gain.value = v;
      if (to) n.connect(to);
      all.push(n);
      return n;
    };
    const master = gain(1, this.out);
    const explore = gain(1, master);
    const tension = gain(0, master);
    const combat = gain(0, master);
    const peak = gain(0, master);
    const revSend = gain(0.6, this.reverbIn);
    const scPad = gain(1, explore);
    const scBass = gain(1, tension);
    const padBus = gain(0.5, scPad);
    // bass: mild drive
    const bassShaper = ctx.createWaveShaper();
    const bc = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) bc[i] = Math.tanh(((i / 1023) * 2 - 1) * 2.5) * 0.9;
    bassShaper.curve = bc;
    bassShaper.connect(scBass);
    all.push(bassShaper);
    const bassBus = gain(1, bassShaper);
    const tickBus = gain(0.8, tension);
    // bell with a dotted-eighth echo that feeds the reverb
    const bellBus = gain(0.5, explore);
    const echo = ctx.createDelay(1);
    echo.delayTime.value = SIX * 3;
    const fb = gain(0.38, echo);
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass'; echoLp.frequency.value = 3200;
    bellBus.connect(echo);
    echo.connect(echoLp);
    echoLp.connect(fb);
    echoLp.connect(explore);
    all.push(echo, echoLp);
    bellBus.connect(revSend);
    echoLp.connect(revSend);
    // drums
    const drumBus = gain(0.85, combat);
    const fillBus = gain(0.8, master); // fills ahead of the bar line bypass the stem gates
    const kickShaper = ctx.createWaveShaper();
    const kc = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) kc[i] = Math.tanh(((i / 1023) * 2 - 1) * 1.8) * 0.95;
    kickShaper.curve = kc;
    kickShaper.connect(drumBus);
    all.push(kickShaper);
    // guitars: double-tracked, hard L/R
    const guitarBus = gain(0.55, combat);
    const amps: Array<{ input: AudioNode }> = [];
    for (let ch = 0; ch < 2; ch++) {
      const amp = createAmpChannel(ctx, this.ampCurve);
      const pan = ctx.createStereoPanner();
      pan.pan.value = ch === 0 ? -1 : 1;
      amp.output.connect(pan);
      pan.connect(guitarBus);
      all.push(amp.input, amp.output, pan);
      amps.push(amp);
    }
    const leadBus = gain(0.9, peak);
    leadBus.connect(revSend);
    this.g = {
      master, explore, tension, combat, peak, scPad, scBass, padBus, bassBus, bellBus, tickBus, drumBus, fillBus, leadBus, kickShaper, revSend,
      amps: amps as Graph['amps'], all,
    };
  }

  // ---------------------------------------------------------------- scheduler

  private tick = (): void => {
    const g = this.g;
    if (!g || this.timer === null) return;
    const now = this.ctx.currentTime;
    const dt = clamp(now - this.lastSmooth, 0, 0.5);
    this.lastSmooth = now;
    this.cur += (this.target - this.cur) * (1 - Math.exp(-dt / (this.target > this.cur ? 0.35 : 2.2)));
    if (this.nextTime < now - 0.3) {
      // we stalled (tab throttled?): jump to the next bar line instead of bursting out old steps
      this.step = Math.ceil(this.step / 16) * 16;
      this.nextTime = now + 0.05;
    }
    while (this.nextTime < now + LOOKAHEAD) {
      this.scheduleStep(this.step, this.nextTime);
      this.nextTime += SIX;
      this.step++;
    }
  };

  private computeFlags(prev: Flags): Flags {
    const i = this.cur;
    return {
      tension: i > (prev.tension ? 0.18 : 0.25),
      combat: i > (prev.combat ? 0.42 : 0.5),
      peak: i > (prev.peak ? 0.72 : 0.8),
    };
  }

  private applyStemGains(t: number, immediate = false): void {
    const g = this.g;
    if (!g) return;
    const set = (n: GainNode, v: number) => {
      if (immediate) n.gain.setValueAtTime(v, t);
      else n.gain.setTargetAtTime(v, t, 0.1);
    };
    set(g.tension, this.flags.tension ? 0.9 : 0);
    set(g.combat, this.flags.combat ? 1 : 0);
    set(g.peak, this.flags.peak ? 1 : 0);
  }

  private scheduleStep(step: number, t: number): void {
    const g = this.g;
    if (!g) return;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const bip = bar % 8;
    const variant = Math.floor(bar / 8) % 2;

    if (s === 12) {
      this.nextFlags = this.computeFlags(this.flags);
    }

    if (s === 0) {
      const prev = this.flags;
      if (step > 0 && this.nextFlags) this.flags = this.nextFlags;
      this.nextFlags = null;
      this.applyStemGains(t);
      const f = this.flags;
      this.scheduleBar(t, bar, bip, variant);
      // crash when a heavier stem lands, and on phrase starts while the band is playing
      if ((f.combat && !prev.combat) || (f.peak && !prev.peak) || (f.combat && bip === 0 && step > 0)) this.crash(t, f.peak ? 0.9 : 0.7);
      else if (f.peak && bip % 4 === 0) this.crash(t, 0.6);
    }

    const f = this.flags;

    // ---- exploration: sparse percussion (heartbeat thud, metal tick)
    if (!f.combat) {
      if (s === 0 && bip % 2 === 0) this.thud(t, 0.4);
      if (s === 10 && bip % 4 === 1) this.metal(t, 0.12, 330);
    }
    // ---- tension: arpeggiated analog bass + ticking hats; pad pump from ghost kicks
    if (f.tension) {
      const arp = BASS_ARPS[variant] as ReadonlyArray<number>;
      const chord = CHORDS[bip] as { root: number; third: number };
      const off = arp[s] ?? 0;
      this.bassNote(t, chord.root + off, s % 4 === 0 ? 1 : 0.7);
      if (!f.combat) {
        this.hat(t, s % 4 === 2 ? 0.5 : s % 2 === 0 ? 0.28 : 0.14, false, g.tickBus);
        if (s % 4 === 0) this.pump(t, 0.7);
      }
    }
    // ---- combat: drums + guitars
    if (f.combat) this.scheduleCombat(s, t, bip, variant);
    else if (s >= 12 && this.nextFlags?.combat) this.entryFill(s, t);
  }

  /** things scheduled once per bar: pads, drone, lullaby bells, supersaw lead */
  private scheduleBar(t: number, bar: number, bip: number, variant: number): void {
    const g = this.g;
    if (!g) return;
    const chord = CHORDS[bip] as { root: number; third: number };
    const barLen = SIX * 16;
    // dark pad: detuned saws through a slowly opening lowpass
    const padNotes = [chord.root + 12, chord.root + 12 + chord.third, chord.root + 19, chord.root + 24 + chord.third];
    const padLp = this.ctx.createBiquadFilter();
    padLp.type = 'lowpass'; padLp.Q.value = 0.8;
    padLp.frequency.setValueAtTime(380, t);
    padLp.frequency.linearRampToValueAtTime(1100 + this.cur * 600, t + barLen * 0.6);
    padLp.frequency.linearRampToValueAtTime(450, t + barLen * 1.1);
    padLp.connect(g.padBus);
    const padEnv = this.ctx.createGain();
    padEnv.gain.setValueAtTime(MIN, t);
    padEnv.gain.linearRampToValueAtTime(1, t + 0.5);
    padEnv.gain.setValueAtTime(1, t + barLen - 0.1);
    padEnv.gain.linearRampToValueAtTime(MIN, t + barLen + 0.6);
    padEnv.connect(padLp);
    for (const m of padNotes) {
      for (const det of [-9, 8]) this.osc('sawtooth', mtof(m), t, barLen + 0.7, 0.07, padEnv, det);
    }
    // sub drone
    const drone = this.ctx.createGain();
    drone.gain.setValueAtTime(MIN, t);
    drone.gain.linearRampToValueAtTime(0.5, t + 0.35);
    drone.gain.setValueAtTime(0.5, t + barLen - 0.1);
    drone.gain.linearRampToValueAtTime(MIN, t + barLen + 0.4);
    drone.connect(g.scPad);
    this.osc('sine', mtof(chord.root - 12), t, barLen + 0.5, 0.9, drone, 0);
    this.osc('sine', mtof(chord.root - 12) + 0.7, t, barLen + 0.5, 0.5, drone, 0);
    this.osc('triangle', mtof(chord.root), t, barLen + 0.5, 0.16, drone, 0);

    // lullaby motif (music box) + supersaw lead in peak
    const lo = bip * 16;
    for (const [step, midi, len] of MOTIF) {
      if (step < lo || step >= lo + 16) continue;
      const nt = t + (step - lo) * SIX;
      this.bell(nt, midi, len, variant === 1);
      if (this.flags.peak) this.lead(nt, midi - 12, len);
    }
    void bar;
  }

  private scheduleCombat(s: number, t: number, bip: number, variant: number): void {
    const g = this.g;
    if (!g || !this.guitar) return;
    const riff = (this.riffs[variant] as Array<Array<GHit | null>>)[bip] as Array<GHit | null>;
    const hit = riff[s];
    if (hit) this.gtr(t, hit);

    const peak = this.flags.peak;
    const accent = hit?.kind === 'pc' || hit?.kind === 'open';
    // fill into the next phrase / entering heavier stems
    const nf = this.nextFlags;
    const entering = !!nf && ((nf.peak && !this.flags.peak));
    const fill = (bip === 7 && s >= 12) || (entering && s >= 12);
    if (fill) {
      if (s === 12 || s === 13) this.snare(t, 0.6 + (s - 12) * 0.1);
      else if (s === 14) this.tom(t, 210, 0.8);
      else this.tom(t, 150, 0.9);
      if (s % 2 === 0) this.kick(t, 0.9);
    } else {
      // kick locks to the riff's accents; double-kick 16ths at peak
      if (peak) this.kick(t, s % 4 === 0 ? 1 : 0.62, 0.55);
      else if (accent || s === 0) this.kick(t, 1);
      if (s === 4 || s === 12) this.snare(t, 1);
      if (peak && (s === 14)) this.snare(t, 0.45);
    }
    // hats
    if (variant === 0) {
      if (s % 2 === 0) this.hat(t, s % 4 === 0 ? 0.6 : 0.36, s === 14 && bip % 2 === 1, g.drumBus);
    } else {
      this.hat(t, s % 4 === 0 ? 0.6 : s % 2 === 0 ? 0.4 : 0.22, s === 10 && bip % 2 === 0, g.drumBus);
    }
    const perc = PERC_STEPS[variant] as ReadonlyArray<number>;
    if (perc.includes(s) && !fill) this.metal(t, peak ? 0.3 : 0.22, rand(330, 520));
  }

  /** snare roll + riser on the last beat before the band comes in */
  private entryFill(s: number, t: number): void {
    const g = this.g;
    if (!g) return;
    this.drumOverride = g.fillBus;
    if (s === 12) this.riser(t, SIX * 4);
    if (s === 12 || s === 13) this.snare(t, 0.55 + (s - 12) * 0.15);
    else if (s === 14) this.tom(t, 210, 0.8);
    else this.tom(t, 150, 0.95);
    this.drumOverride = null;
  }

  private riser(t: number, dur: number): void {
    const g = this.g;
    if (!g) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noises.white;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(9000, t + dur);
    const e = this.ctx.createGain();
    e.gain.setValueAtTime(MIN, t);
    e.gain.exponentialRampToValueAtTime(0.35, t + dur);
    e.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    src.connect(bp);
    bp.connect(e);
    e.connect(g.fillBus);
    src.start(t, Math.random() * 3);
    src.stop(t + dur + 0.05);
  }

  // ---------------------------------------------------------------- instruments

  private drumOverride: AudioNode | null = null;
  private drumOut(): AudioNode {
    return this.drumOverride ?? (this.g as Graph).drumBus;
  }

  private osc(type: OscillatorType, f: number, t: number, dur: number, gain: number, dest: AudioNode, detune: number): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur);
    return o;
  }

  private noiseHit(t: number, dur: number, g: number, dest: AudioNode, filters: Array<{ type: BiquadFilterType; f: number; q?: number }>, a = 0.0005): void {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noises.white;
    src.loop = true;
    let node: AudioNode = src;
    for (const spec of filters) {
      const b = ctx.createBiquadFilter();
      b.type = spec.type; b.frequency.value = spec.f; b.Q.value = spec.q ?? 0.7;
      node.connect(b);
      node = b;
    }
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t);
    e.gain.linearRampToValueAtTime(g, t + a);
    e.gain.exponentialRampToValueAtTime(MIN, t + dur);
    node.connect(e);
    e.connect(dest);
    src.start(t, Math.random() * 3);
    src.stop(t + dur + 0.02);
  }

  private pump(t: number, depth: number): void {
    const g = this.g;
    if (!g) return;
    for (const n of [g.scPad, g.scBass]) {
      n.gain.setValueAtTime(depth, t);
      n.gain.setTargetAtTime(1, t + 0.012, 0.085);
    }
  }

  private kick(t: number, vel: number, depth = 0.35): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(200, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.07);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.3);
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t);
    e.gain.linearRampToValueAtTime(vel * 1.1, t + 0.002);
    e.gain.exponentialRampToValueAtTime(MIN, t + 0.34);
    o.connect(e);
    e.connect(g.kickShaper);
    o.start(t);
    o.stop(t + 0.36);
    // beater click
    this.noiseHit(t, 0.012, 0.5 * vel, g.drumBus, [{ type: 'highpass', f: 2200 }, { type: 'bandpass', f: 4800, q: 0.8 }]);
    const c = ctx.createOscillator();
    c.type = 'triangle';
    c.frequency.setValueAtTime(1500, t);
    c.frequency.exponentialRampToValueAtTime(220, t + 0.02);
    const ce = ctx.createGain();
    ce.gain.setValueAtTime(0.3 * vel, t);
    ce.gain.exponentialRampToValueAtTime(MIN, t + 0.025);
    c.connect(ce);
    ce.connect(g.drumBus);
    c.start(t);
    c.stop(t + 0.03);
    this.pump(t, depth + (1 - vel) * 0.3);
  }

  private thud(t: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.2);
    const e = this.ctx.createGain();
    e.gain.setValueAtTime(MIN, t);
    e.gain.linearRampToValueAtTime(vel * 0.6, t + 0.004);
    e.gain.exponentialRampToValueAtTime(MIN, t + 0.45);
    o.connect(e);
    e.connect(g.scPad);
    o.start(t);
    o.stop(t + 0.5);
  }

  private snare(t: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    this.noiseHit(t, 0.24, 0.75 * vel, this.drumOut(), [{ type: 'highpass', f: 1100 }, { type: 'peaking', f: 3200, q: 0.8 }], 0.001);
    this.noiseHit(t, 0.012, 0.5 * vel, this.drumOut(), [{ type: 'bandpass', f: 5500, q: 0.7 }]);
    this.noiseHit(t, 0.45, 0.12 * vel, g.revSend, [{ type: 'highpass', f: 1500 }]);
    for (const [f0, f1, gg, d] of [[330, 190, 0.6, 0.14], [480, 300, 0.25, 0.09]] as const) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + 0.06);
      const e = ctx.createGain();
      e.gain.setValueAtTime(gg * vel, t);
      e.gain.exponentialRampToValueAtTime(MIN, t + d);
      o.connect(e);
      e.connect(this.drumOut());
      o.start(t);
      o.stop(t + d + 0.02);
    }
  }

  private tom(t: number, f: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.2);
    const e = this.ctx.createGain();
    e.gain.setValueAtTime(vel * 0.8, t);
    e.gain.exponentialRampToValueAtTime(MIN, t + 0.26);
    o.connect(e);
    e.connect(this.drumOut());
    o.start(t);
    o.stop(t + 0.3);
    this.noiseHit(t, 0.02, 0.25 * vel, this.drumOut(), [{ type: 'bandpass', f: 2500, q: 1 }]);
  }

  private hat(t: number, vel: number, open: boolean, dest: AudioNode): void {
    this.noiseHit(t, open ? 0.26 : 0.045, 0.3 * vel, dest, [{ type: 'highpass', f: 7200 + rand(-300, 300), q: 0.8 }], 0.0005);
  }

  /** industrial metallic percussion: inharmonic square cluster + FM anvil */
  private metal(t: number, vel: number, base: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 3000; bp.Q.value = 2.5;
    const e = ctx.createGain();
    e.gain.setValueAtTime(vel * 0.5, t);
    e.gain.exponentialRampToValueAtTime(MIN, t + 0.16);
    bp.connect(e);
    e.connect(g.drumBus);
    e.connect(g.revSend);
    for (const r of [1, 1.47, 2.09, 2.56, 3.51]) this.osc('square', base * r * 2, t, 0.18, 0.12, bp, 0);
    const o = ctx.createOscillator();
    const m = ctx.createOscillator();
    const mg = ctx.createGain();
    o.frequency.value = base * 1.5;
    m.frequency.value = base * 1.5 * 1.41;
    mg.gain.setValueAtTime(base * 6, t);
    mg.gain.exponentialRampToValueAtTime(1, t + 0.2);
    m.connect(mg);
    mg.connect(o.frequency);
    const oe = ctx.createGain();
    oe.gain.setValueAtTime(vel * 0.45, t);
    oe.gain.exponentialRampToValueAtTime(MIN, t + 0.25);
    o.connect(oe);
    oe.connect(g.drumBus);
    oe.connect(g.revSend);
    o.start(t); m.start(t); o.stop(t + 0.27); m.stop(t + 0.27);
  }

  private crash(t: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    this.noiseHit(t, 2.2, 0.38 * vel, g.drumBus, [{ type: 'highpass', f: 3800 }], 0.002);
    this.noiseHit(t, 1.4, 0.2 * vel, g.revSend, [{ type: 'bandpass', f: 7000, q: 0.5 }], 0.002);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 0.8;
    const e = this.ctx.createGain();
    e.gain.setValueAtTime(vel * 0.3, t);
    e.gain.exponentialRampToValueAtTime(MIN, t + 1.6);
    bp.connect(e);
    e.connect(g.drumBus);
    for (const r of [1, 1.34, 1.9, 2.43, 3.1, 4.2]) this.osc('square', 330 * r, t, 1.7, 0.08, bp, 0);
    // deep thump so the downbeat hits
    this.thud(t, 0.7 * vel);
  }

  private bassNote(t: number, midi: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const f = mtof(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 5;
    lp.frequency.setValueAtTime(1400 + this.cur * 1400, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + SIX * 0.9);
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t);
    e.gain.linearRampToValueAtTime(0.42 * vel, t + 0.004);
    e.gain.exponentialRampToValueAtTime(MIN, t + SIX * 1.05);
    lp.connect(e);
    e.connect(g.bassBus);
    this.osc('sawtooth', f, t, SIX * 1.1, 0.6, lp, -6);
    this.osc('sawtooth', f, t, SIX * 1.1, 0.6, lp, 6);
    this.osc('sine', f / 2, t, SIX * 1.1, 0.7, lp, 0);
  }

  /** FM music-box bell, slightly out of tune */
  private bell(t: number, midi: number, len: number, upper: boolean): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const cents = rand(-14, 14);
    const f = mtof(midi) * Math.pow(2, cents / 1200);
    const dur = clamp(0.9 + len * SIX * 1.1, 1.0, 3.2);
    const pan = ctx.createStereoPanner();
    pan.pan.value = rand(-0.35, 0.35);
    pan.connect(g.bellBus);
    const voices: Array<[number, number, number]> = [[f, 0.5, 1]];
    if (upper) voices.push([f * 2 * Math.pow(2, rand(-9, 9) / 1200), 0.2, 0.7]);
    for (const [vf, vg, vd] of voices) {
      const c = ctx.createOscillator();
      const m = ctx.createOscillator();
      const mg = ctx.createGain();
      c.frequency.value = vf;
      m.frequency.value = vf * 3.5;
      mg.gain.setValueAtTime(vf * 2.2, t);
      mg.gain.exponentialRampToValueAtTime(vf * 0.08, t + 0.35);
      m.connect(mg);
      mg.connect(c.frequency);
      const e = ctx.createGain();
      e.gain.setValueAtTime(MIN, t);
      e.gain.linearRampToValueAtTime(vg, t + 0.002);
      e.gain.exponentialRampToValueAtTime(MIN, t + dur * vd);
      c.connect(e);
      e.connect(pan);
      c.start(t); m.start(t); c.stop(t + dur * vd + 0.05); m.stop(t + dur * vd + 0.05);
      // tine overtone
      const h = ctx.createOscillator();
      h.frequency.value = vf * 6.02;
      const he = ctx.createGain();
      he.gain.setValueAtTime(vg * 0.18, t);
      he.gain.exponentialRampToValueAtTime(MIN, t + 0.25);
      h.connect(he);
      he.connect(pan);
      h.start(t); h.stop(t + 0.3);
    }
  }

  /** supersaw lead playing the lullaby motif */
  private lead(t: number, midi: number, len: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const dur = Math.max(len * SIX * 0.96, 0.18);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(2200, t);
    lp.frequency.linearRampToValueAtTime(6500, t + Math.min(dur, 0.5));
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t);
    e.gain.linearRampToValueAtTime(0.5, t + 0.012);
    e.gain.setValueAtTime(0.5, t + dur);
    e.gain.exponentialRampToValueAtTime(MIN, t + dur + 0.25);
    lp.connect(e);
    e.connect(g.leadBus);
    const f = mtof(midi);
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.5;
    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(8, t + 0.4); // cents
    vib.connect(vg);
    for (const det of [-27, -16, -6, 0, 6, 16, 27]) {
      const o = this.osc('sawtooth', f, t, dur + 0.3, 0.14, lp, det);
      vg.connect(o.detune);
    }
    this.osc('square', f / 2, t, dur + 0.3, 0.1, lp, 0);
    vib.start(t);
    vib.stop(t + dur + 0.3);
  }

  private gtr(t: number, hit: GHit): void {
    const g = this.g;
    if (!g || !this.guitar) return;
    const buf = this.guitar.get(`${hit.kind}:${hit.root}`);
    if (!buf) return;
    for (let ch = 0; ch < 2; ch++) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.detune.value = (ch === 0 ? -1 : 1) * rand(2, 7);
      const gn = this.ctx.createGain();
      gn.gain.value = hit.vel * (ch === 0 ? 1 : 0.93);
      src.connect(gn);
      gn.connect((g.amps[ch] as { input: AudioNode }).input);
      src.start(t + (ch === 0 ? rand(0, 0.004) : rand(0.005, 0.013)));
    }
  }
}
