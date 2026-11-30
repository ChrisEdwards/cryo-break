// Fallback synth score (the recorded score in recorded.ts plays wherever a recording exists). Adaptive darksynth: Lookahead scheduler on the AudioContext clock; 4 stems mixed by
// intensity, switched on bar lines. WHAT to play comes from the Composer (score.ts): every zone has its own cue (key,
// tempo, instruments, song form) and every 8-bar phrase is freshly written, so the score never loops.
import { NoiseBank, clamp, mtof, rand } from './synth';
import { Composer, type CueId, type Phrase, type Voice } from './score';

const LOOKAHEAD = 0.1;
const TICK_MS = 25;
const MIN = 0.0001;

/** a combat-section hit: pm = short muted bass stab, pc = accented root-fifth-octave stab, open = ringing filtered chord */
interface GHit { kind: 'pm' | 'pc' | 'open'; root: number; vel: number }

interface Flags { tension: boolean; combat: boolean; peak: boolean }

interface Graph {
  master: GainNode;
  explore: GainNode; tension: GainNode; combat: GainNode; peak: GainNode;
  scPad: GainNode; scBass: GainNode;
  padBus: GainNode; bassBus: GainNode; bellBus: GainNode; tickBus: GainNode;
  drumBus: GainNode; fillBus: GainNode; leadBus: GainNode; kickShaper: WaveShaperNode;
  revSend: GainNode;
  synthBus: AudioNode;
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
  private composer = new Composer();
  private phrase: Phrase = this.composer.next();
  private pendingCue: CueId | null = null;
  private six = 60 / this.phrase.cue.bpm / 4; // one 16th at the current cue's tempo
  private pstep = 0; // step within the current phrase (0..127)
  private echo: DelayNode | null = null;
  /** switch to another zone's cue: takes effect on the next half-phrase boundary */
  setCue(id: CueId): void { if (id !== this.composer.current.id || this.pendingCue) this.pendingCue = id === this.composer.current.id ? null : id; }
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
    this.build();
    const now = this.ctx.currentTime;
    this.cur = this.target;
    this.lastSmooth = now;
    this.flags = this.computeFlags({ tension: false, combat: false, peak: false });
    this.nextFlags = null;
    this.applyStemGains(now, true);
    this.step = 0; this.pstep = 0;
    if (this.pendingCue) { this.composer.setCue(this.pendingCue); this.pendingCue = null; this.phrase = this.composer.next(); }
    this.six = 60 / this.phrase.cue.bpm / 4;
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
    echo.delayTime.value = this.six * 3;
    this.echo = echo;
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
    // combat synth section: analog-style stabs through a warm tanh saturator (no guitars)
    const synthOut = gain(0.5, combat);
    const sat = ctx.createWaveShaper();
    const sc = new Float32Array(2048);
    for (let i = 0; i < 2048; i++) { const x = (i / 2047) * 2 - 1; sc[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
    sat.curve = sc; sat.oversample = '2x';
    const synthBus = ctx.createGain(); synthBus.gain.value = 0.7;
    synthBus.connect(sat); sat.connect(synthOut);
    all.push(sat, synthBus);
    const leadBus = gain(0.9, peak);
    leadBus.connect(revSend);
    this.g = {
      master, explore, tension, combat, peak, scPad, scBass, padBus, bassBus, bellBus, tickBus, drumBus, fillBus, leadBus, kickShaper, revSend,
      synthBus, all,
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
      this.advancePhrase(this.nextTime);
      this.scheduleStep(this.step, this.nextTime);
      this.nextTime += this.six;
      this.step++; this.pstep++;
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

  /** a new phrase every 8 bars, or at the next half-phrase when the zone (cue) changed */
  private advancePhrase(t: number): void {
    const cueSwitch = this.pendingCue && this.pstep % 64 === 0 && this.pstep > 0;
    if (this.pstep < 128 && !cueSwitch) return;
    if (this.pendingCue) {
      this.composer.setCue(this.pendingCue); this.pendingCue = null;
      this.swell(t);
    }
    this.phrase = this.composer.next();
    this.six = 60 / this.phrase.cue.bpm / 4;
    if (this.echo) this.echo.delayTime.setValueAtTime(this.six * 3, t);
    this.pstep = 0;
    this.step = Math.ceil(this.step / 16) * 16; // keep bar lines aligned
  }

  private scheduleStep(step: number, t: number): void {
    const g = this.g;
    if (!g) return;
    const s = this.pstep % 16;
    const bip = Math.floor(this.pstep / 16) % 8;
    const ph = this.phrase, sec = ph.section;

    if (s === 12) {
      this.nextFlags = this.computeFlags(this.flags);
    }

    if (s === 0) {
      const prev = this.flags;
      if (step > 0 && this.nextFlags) this.flags = this.nextFlags;
      this.nextFlags = null;
      this.applyStemGains(t);
      const f = this.flags;
      this.scheduleBar(t, bip);
      // crash when a heavier stem lands, and on phrase starts while the band is playing
      if ((f.combat && !prev.combat) || (f.peak && !prev.peak) || (f.combat && bip === 0 && step > 0)) this.crash(t, f.peak ? 0.9 : 0.7);
      else if (f.peak && bip % 4 === 0) this.crash(t, 0.6);
    }

    const f = this.flags;
    const chord = ph.chords[bip]!;

    // ---- exploration: percussion density follows the section (silence is part of the arrangement)
    if (!f.combat) {
      if (sec.perc >= 1 && s === 0 && bip % 2 === 0) this.thud(t, 0.4);
      if (sec.perc >= 1 && s === 10 && bip % 4 === 1) this.metal(t, 0.12, 330);
      if (sec.perc >= 2) { if (s % 8 === 4) this.hat(t, 0.18, false, g.bellBus); if (s === 8 && bip % 2 === 1) this.thud(t, 0.25); }
      // gentle arpeggio of chord tones on eighths
      if (sec.arp && s % 2 === 0) { const arp = [0, chord.third, 7, 12, 7 + 12, 12, 7, chord.third]; this.pluck(t, chord.root + 24 + (arp[(s / 2) % 8] ?? 0), s % 8 === 0 ? 0.5 : 0.32); }
    }
    // ---- tension: arpeggiated analog bass + ticking hats; pad pump from ghost kicks
    if (f.tension) {
      const off = ph.bass[s] ?? 0;
      this.bassNote(t, chord.root + off, s % 4 === 0 ? 1 : 0.7);
      if (!f.combat) {
        this.hat(t, s % 4 === 2 ? 0.5 : s % 2 === 0 ? 0.28 : 0.14, false, g.tickBus);
        if (s % 4 === 0) this.pump(t, 0.7);
      }
    }
    // ---- combat: drums + synth stabs
    if (f.combat) this.scheduleCombat(s, t, bip);
    else if (s >= 12 && this.nextFlags?.combat) this.entryFill(s, t);
  }

  /** things scheduled once per bar: pads, drone, the phrase's melody, supersaw lead at peak */
  private scheduleBar(t: number, bip: number): void {
    const g = this.g;
    if (!g) return;
    const ph = this.phrase, sec = ph.section;
    const chord = ph.chords[bip]!;
    const barLen = this.six * 16;
    // dark pad: detuned saws through a slowly opening lowpass
    if (sec.pad || this.flags.tension) {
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
    }
    // sub drone
    if (sec.drone || this.flags.tension) {
      const drone = this.ctx.createGain();
      drone.gain.setValueAtTime(MIN, t);
      drone.gain.linearRampToValueAtTime(0.5, t + 0.35);
      drone.gain.setValueAtTime(0.5, t + barLen - 0.1);
      drone.gain.linearRampToValueAtTime(MIN, t + barLen + 0.4);
      drone.connect(g.scPad);
      this.osc('sine', mtof(chord.root - 12), t, barLen + 0.5, 0.9, drone, 0);
      this.osc('sine', mtof(chord.root - 12) + 0.7, t, barLen + 0.5, 0.5, drone, 0);
      this.osc('triangle', mtof(chord.root), t, barLen + 0.5, 0.16, drone, 0);
    }
    // melody in this bar (+ supersaw lead doubling it at peak)
    const lo = bip * 16;
    for (const n of ph.melody) {
      if (n.step < lo || n.step >= lo + 16) continue;
      const nt = t + (n.step - lo) * this.six;
      this.voice(ph.voice, nt, n.midi, n.len, n.vel);
      if (this.flags.peak) this.lead(nt, n.midi - 12, n.len);
    }
  }

  private scheduleCombat(s: number, t: number, bip: number): void {
    const g = this.g;
    if (!g) return;
    const ph = this.phrase, kind = ph.combat, chord = ph.chords[bip]!;
    const c = (ph.riff[bip] ?? '')[s];
    // chorus: ring the melody's long notes as open chords on top of the progression
    let hit: GHit | null = c === 'X' ? { kind: 'pc', root: chord.root, vel: 1 } : c === 'x' ? { kind: 'pm', root: chord.root, vel: 0.72 } : c === 'o' ? { kind: 'open', root: chord.root, vel: 1 } : null;
    if (kind === 'verse' && !hit) { const n = ph.melody.find((m) => m.step === bip * 16 + s && m.len < 4); if (n) hit = { kind: 'pm', root: this.fold(n.midi - 36), vel: 0.9 }; }
    if (hit) this.stab(t, hit);

    const peak = this.flags.peak;
    const accent = hit?.kind === 'pc' || hit?.kind === 'open';
    const nf = this.nextFlags;
    const entering = !!nf && ((nf.peak && !this.flags.peak));
    const fill = (bip === 7 && s >= 12) || (entering && s >= 12);
    if (fill) {
      if (s === 12 || s === 13) this.snare(t, 0.6 + (s - 12) * 0.1);
      else if (s === 14) this.tom(t, 210, 0.8);
      else this.tom(t, 150, 0.9);
      if (s % 2 === 0) this.kick(t, 0.9);
    } else if (kind === 'breakdown') {
      // half-time: kicks lock to the riff, one snare per bar, a crash on the one
      if (c === 'X' || c === 'x' || s === 0) this.kick(t, 1, 0.3);
      if (s === 8) this.snare(t, 1);
      if (s % 4 === 0) this.hat(t, 0.5, s === 0, g.drumBus);
      if (s === 0 && bip % 2 === 0) this.crash(t, 0.5);
    } else if (kind === 'blast') {
      if (s % 2 === 0) this.kick(t, 0.85, 0.5);
      if (s % 4 === 2) this.snare(t, 0.85);
      if (s % 2 === 0) this.hat(t, 0.45, false, g.drumBus);
    } else {
      // kick locks to the riff's accents; double-kick 16ths at peak or in a gallop
      if (peak || kind === 'gallop') { if (c !== '.' || s % 4 === 0) this.kick(t, s % 4 === 0 ? 1 : 0.62, 0.55); }
      else if (accent || s === 0 || (kind === 'chorus' && s === 8)) this.kick(t, 1);
      if (s === 4 || s === 12) this.snare(t, 1);
      if (peak && (s === 14)) this.snare(t, 0.45);
      if (kind === 'chorus') { if (s % 2 === 0) this.hat(t, s % 4 === 0 ? 0.55 : 0.35, s % 8 === 6, g.drumBus); }
      else if (bip % 2 === 0) { if (s % 2 === 0) this.hat(t, s % 4 === 0 ? 0.6 : 0.36, s === 14 && bip % 4 === 2, g.drumBus); }
      else this.hat(t, s % 4 === 0 ? 0.6 : s % 2 === 0 ? 0.4 : 0.22, s === 10, g.drumBus);
      if ((s === 7 || s === 15) && kind !== 'chorus') this.metal(t, peak ? 0.3 : 0.22, rand(330, 520));
    }
  }
  private fold(r: number) { while (r > 46) r -= 12; while (r < 33) r += 12; return r; }

  /** soft swell bridging a cue change */
  private swell(t: number): void {
    const g = this.g;
    if (!g) return;
    const src = this.ctx.createBufferSource(); src.buffer = this.noises.pink; src.loop = true;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(4000, t + 1.6);
    const e = this.ctx.createGain(); e.gain.setValueAtTime(MIN, t); e.gain.exponentialRampToValueAtTime(0.12, t + 1.4); e.gain.exponentialRampToValueAtTime(MIN, t + 2.6);
    src.connect(bp); bp.connect(e); e.connect(g.revSend);
    src.start(t, Math.random() * 3); src.stop(t + 2.7);
  }

  /** snare roll + riser on the last beat before the band comes in */
  private entryFill(s: number, t: number): void {
    const g = this.g;
    if (!g) return;
    this.drumOverride = g.fillBus;
    if (s === 12) this.riser(t, this.six * 4);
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
    lp.frequency.exponentialRampToValueAtTime(260, t + this.six * 0.9);
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t);
    e.gain.linearRampToValueAtTime(0.42 * vel, t + 0.004);
    e.gain.exponentialRampToValueAtTime(MIN, t + this.six * 1.05);
    lp.connect(e);
    e.connect(g.bassBus);
    this.osc('sawtooth', f, t, this.six * 1.1, 0.6, lp, -6);
    this.osc('sawtooth', f, t, this.six * 1.1, 0.6, lp, 6);
    this.osc('sine', f / 2, t, this.six * 1.1, 0.7, lp, 0);
  }

  /** melody instrument dispatch */
  private voice(v: Voice, t: number, midi: number, len: number, vel: number): void {
    if (v === 'bell') this.bell(t, midi, len, vel > 0.8);
    else if (v === 'glass') this.glass(t, midi, len, vel);
    else if (v === 'choir') this.choir(t, midi, len, vel);
    else this.bowed(t, midi, len, vel);
  }

  /** glass harmonica / soft sine lead: slow attack, chorus of two detuned sines + a breathy partial */
  private glass(t: number, midi: number, len: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx, f = mtof(midi), dur = Math.max(0.4, len * this.six * 1.05);
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t); e.gain.linearRampToValueAtTime(0.32 * vel, t + Math.min(0.12, dur * 0.3));
    e.gain.setTargetAtTime(MIN, t + dur, 0.35);
    const pan = ctx.createStereoPanner(); pan.pan.value = rand(-0.3, 0.3);
    e.connect(pan); pan.connect(g.bellBus);
    for (const [r, k, det] of [[1, 0.6, -4], [1, 0.6, 5], [2, 0.12, 0], [3.01, 0.05, 0]] as const) this.osc('sine', f * r, t, dur + 1.6, k, e, det);
  }

  /** wordless choir "ah": saw stack through two vocal formants, slow swell, vibrato */
  private choir(t: number, midi: number, len: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx, f = mtof(midi), dur = Math.max(0.5, len * this.six * 1.1);
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t); e.gain.linearRampToValueAtTime(0.5 * vel, t + Math.min(0.35, dur * 0.4));
    e.gain.setTargetAtTime(MIN, t + dur, 0.4);
    const sum = ctx.createGain(); sum.gain.value = 1;
    for (const [ff, q, k] of [[730, 9, 1], [1090, 10, 0.6], [2440, 12, 0.25]] as const) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff * (midi > 70 ? 1.1 : 1); bp.Q.value = q;
      const gg = ctx.createGain(); gg.gain.value = k * 2.2;
      sum.connect(bp); bp.connect(gg); gg.connect(e);
    }
    e.connect(g.bellBus);
    const vib = ctx.createOscillator(); vib.frequency.value = 4.8; const vg = ctx.createGain(); vg.gain.value = 9; vib.connect(vg);
    for (const det of [-14, -5, 6, 13]) { const o = this.osc('sawtooth', f, t, dur + 1.8, 0.16, sum, det); vg.connect(o.detune); }
    vib.start(t); vib.stop(t + dur + 1.8);
  }

  /** bowed metal / cello-ish: saw + pulse, slow bow attack, lowpass that opens with the stroke */
  private bowed(t: number, midi: number, len: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx, f = mtof(midi), dur = Math.max(0.6, len * this.six * 1.1);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1800 + vel * 1200, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(600, t + dur + 0.6);
    const e = ctx.createGain();
    e.gain.setValueAtTime(MIN, t); e.gain.linearRampToValueAtTime(0.28 * vel, t + Math.min(0.25, dur * 0.35));
    e.gain.setTargetAtTime(MIN, t + dur, 0.3);
    lp.connect(e); e.connect(g.bellBus);
    const vib = ctx.createOscillator(); vib.frequency.value = 5.3; const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(12, t + 0.6); vib.connect(vg);
    for (const [type, det, k] of [['sawtooth', -6, 0.35], ['sawtooth', 7, 0.35], ['square', 0, 0.12]] as const) { const o = this.osc(type, f, t, dur + 1.4, k, lp, det); vg.connect(o.detune); }
    this.noiseHit(t, 0.4, 0.04 * vel, lp, [{ type: 'bandpass', f: f * 4, q: 3 }], 0.15); // rosin
    vib.start(t); vib.stop(t + dur + 1.4);
  }

  /** short plucked synth for exploration arpeggios */
  private pluck(t: number, midi: number, vel: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx, lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.25);
    const e = ctx.createGain(); e.gain.setValueAtTime(0.16 * vel, t); e.gain.exponentialRampToValueAtTime(MIN, t + 0.5);
    lp.connect(e); e.connect(g.bellBus);
    this.osc('triangle', mtof(midi), t, 0.55, 0.8, lp, 0);
    this.osc('sawtooth', mtof(midi), t, 0.55, 0.25, lp, 7);
  }

  /** FM music-box bell, slightly out of tune */
  private bell(t: number, midi: number, len: number, upper: boolean): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const cents = rand(-14, 14);
    const f = mtof(midi) * Math.pow(2, cents / 1200);
    const dur = clamp(0.9 + len * this.six * 1.1, 1.0, 3.2);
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
    const dur = Math.max(len * this.six * 0.96, 0.18);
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

  /** analog synth stab: two detuned saws + a sub square through a resonant lowpass with a plucked envelope */
  private stab(t: number, hit: GHit): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const len = hit.kind === 'pm' ? 0.16 : hit.kind === 'pc' ? 0.42 : 1.6;
    const notes = hit.kind === 'pm' ? [hit.root] : [hit.root, hit.root + 7, hit.root + 12];
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = hit.kind === 'pm' ? 6 : 3;
    const top = hit.kind === 'pm' ? 1900 : hit.kind === 'pc' ? 3200 : 2600, floor = hit.kind === 'open' ? 380 : 220;
    f.frequency.setValueAtTime(top * (0.8 + hit.vel * 0.3), t);
    f.frequency.exponentialRampToValueAtTime(floor, t + len * (hit.kind === 'open' ? 0.9 : 0.6));
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(MIN, t);
    amp.gain.exponentialRampToValueAtTime(0.32 * hit.vel, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(hit.kind === 'open' ? 0.12 * hit.vel : MIN, t + len * 0.7);
    amp.gain.exponentialRampToValueAtTime(MIN, t + len);
    f.connect(amp); amp.connect(g.synthBus);
    const end = t + len + 0.05;
    for (const n of notes) {
      const hz = mtof(n);
      for (const d of [-9, 9]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = d + rand(-3, 3); o.connect(f); o.start(t); o.stop(end); }
    }
    const sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = mtof(hit.root - 12);
    const sg = ctx.createGain(); sg.gain.value = 0.45; sub.connect(sg); sg.connect(f); sub.start(t); sub.stop(end);
  }
}
