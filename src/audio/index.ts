// CRYO-BREAK audio engine: pure Web Audio, everything synthesized (no sample files).
// Public API: `audio` singleton. See DESIGN.md section 8.
import type { PlayOpts, ReverbKind, SfxName, Vec3 } from './types';
import { NoiseBank, Voice, clamp, dbToGain, lerp } from './synth';
import { SFX } from './sfx';
import { Reverb } from './reverb';
import { Music } from './music';
import type { CueId } from './score';
import type { Who } from './lines';
import { Emitters, type EmitterDef, type EmitterKind } from './emitters';
import { Ambience } from './ambience';
import { RecordedScore } from './recorded';
import { samples } from './samples';

export type { Vec3, SfxName, PlayOpts } from './types';

const MAX_VOICES = 48;
/** -1 dBFS ceiling */
const CEILING = 0.891;

interface ActiveVoice {
  voice: Voice;
  out: GainNode;
  send: GainNode;
  tail: AudioNode[];
  end: number;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private initPromise: Promise<void> | null = null;
  private isReady = false;
  /** level meter on the player's own voice while he speaks (drives the breath fogging his visor) */
  private voiceMeter: AnalyserNode | null = null;
  private meterBuf = new Float32Array(512);

  private masterIn!: GainNode;
  private slowLp!: BiquadFilterNode;
  private critLp!: BiquadFilterNode;
  private vacLp!: BiquadFilterNode;
  private vacGain!: GainNode;
  private bypassBus!: GainNode;
  private duckBus!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private ambBus!: GainNode;
  private reverbSend!: GainNode;
  private reverb!: Reverb;
  private noises!: NoiseBank;
  private music!: Music;
  /** the ElevenLabs-composed score; the synth score (Music) covers any cue without a recording */
  private recorded: RecordedScore | null = null;
  private usingRecorded = false;
  private ambience!: Ambience;

  private voices: ActiveVoice[] = [];
  private lastPlayed = new Map<SfxName, number>();

  private vol = { master: 1, music: 0.8, sfx: 1 };
  private listenerPos: Vec3 = { x: 0, y: 0, z: 0 };
  private timePitch = 1;
  private wantMusic = false;
  private wantAmbience = false;
  private intensity = 0;
  private pendingReverb: ReverbKind = 'corridor';
  private paused = false;

  get needsGesture() { return !this.paused && this.ctx?.state === 'suspended'; }
  unlock() { if (this.needsGesture) void this.ctx?.resume(); }

  get ready(): boolean {
    return this.isReady;
  }

  init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.doInit().catch((err) => {
      this.initPromise = null; // allow retry
      console.warn('[audio] init failed', err);
    });
    return this.initPromise;
  }

  private async doInit(): Promise<void> {
    if (typeof window === 'undefined') return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error('Web Audio unavailable');
    const ctx = new Ctor({ latencyHint: 'interactive' });
    this.ctx = ctx;
    if (ctx.state === 'suspended') void ctx.resume(); // never await: resume() hangs until a real user gesture

    // ---- master chain: volume -> slow-mo lowpass -> compressor -> limiter -> soft ceiling
    this.masterIn = ctx.createGain();
    this.masterIn.gain.value = this.vol.master;
    this.slowLp = ctx.createBiquadFilter();
    this.slowLp.type = 'lowpass';
    this.slowLp.frequency.value = 20000;
    this.slowLp.Q.value = 0.5;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.08;
    const clip = ctx.createWaveShaper(); // guarantees peak <= -1 dBFS
    const n = 4096;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      // transparent below the knee, then soft-saturates toward the -1 dBFS ceiling
      const a = Math.abs(x);
      const knee = 0.6;
      const y = a < knee ? a : knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee));
      curve[i] = x < 0 ? -y : y;
    }
    clip.curve = curve;
    clip.oversample = '2x';
    // near-death muffle sits before the slow-mo filter; the heartbeat enters after it via bypassBus
    this.critLp = ctx.createBiquadFilter(); this.critLp.type = 'lowpass'; this.critLp.frequency.value = 20000; this.critLp.Q.value = 0.9;
    this.bypassBus = ctx.createGain();
    // vacuum: the air going out of a room (only what reaches you through your suit and the deck stays)
    this.vacLp = ctx.createBiquadFilter(); this.vacLp.type = 'lowpass'; this.vacLp.frequency.value = 20000; this.vacLp.Q.value = 0.7;
    this.vacGain = ctx.createGain();
    this.masterIn.connect(this.critLp);
    this.critLp.connect(this.vacLp); this.vacLp.connect(this.vacGain);
    this.vacGain.connect(this.slowLp);
    this.bypassBus.connect(this.slowLp);
    this.slowLp.connect(comp);
    comp.connect(limiter);
    limiter.connect(clip);
    clip.connect(ctx.destination);

    // ---- buses
    this.duckBus = ctx.createGain();
    this.duckBus.connect(this.masterIn);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.vol.music * 0.6;
    this.musicBus.connect(this.duckBus);
    this.ambBus = ctx.createGain();
    this.ambBus.gain.value = 0.55 * this.vol.sfx;
    this.ambBus.connect(this.duckBus);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.vol.sfx;
    this.sfxBus.connect(this.masterIn);

    // ---- reverb (shared send; return goes to master)
    this.reverb = new Reverb(ctx, this.pendingReverb);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 1;
    this.reverbSend.connect(this.reverb.input);
    const rvReturn = ctx.createGain();
    rvReturn.gain.value = 0.85;
    this.reverb.output.connect(rvReturn);
    rvReturn.connect(this.masterIn);

    this.noises = new NoiseBank(ctx);
    const musicSend = ctx.createGain();
    musicSend.gain.value = 0.5;
    musicSend.connect(this.reverb.input);
    this.music = new Music(ctx, this.musicBus, musicSend, this.noises);
    const recGain = ctx.createGain(); recGain.gain.value = 1.5; recGain.connect(this.musicBus); // mastered quieter than the synth score
    this.recorded = new RecordedScore(ctx, recGain, (import.meta.env?.BASE_URL ?? '/') + 'music/');
    await this.recorded.load();
    void samples.load(ctx); // recorded SFX arrive in the background; synth recipes cover anything not yet decoded
    this.ambience = new Ambience(ctx, this.ambBus, musicSend, this.noises);
    this.music.setIntensity(this.intensity); this.music.setCue(this.cue);
    // environment emitters (hum, fans, pods, sparks...) on the ambience bus
    this.emitters = new Emitters(ctx, this.ambBus, this.noises, (name, pos, volume) => this.play(name, { pos, volume }));
    if (this.pendingEmitters) { this.emitters.defs = this.pendingEmitters.defs; this.emitters.lampLevel = this.pendingEmitters.lamp; this.emitters.onEvent = this.pendingEmitters.ev; }
    // early reflections: a stereo slapback off the room's walls for gunfire and blasts (timing follows the zone)
    this.slapIn = ctx.createGain();
    const slapLp = ctx.createBiquadFilter(); slapLp.type = 'lowpass'; slapLp.frequency.value = 2600;
    const slapOut = ctx.createGain(); slapOut.gain.value = 0.3;
    const merger = ctx.createChannelMerger(2);
    for (let ch = 0; ch < 2; ch++) { const d = ctx.createDelay(0.5); this.slapDelays.push(d); this.slapIn.connect(d); d.connect(merger, 0, ch); }
    merger.connect(slapLp); slapLp.connect(slapOut); slapOut.connect(this.sfxBus);
    this.setSlap(this.pendingReverb);
    this.isReady = true;

    setInterval(() => this.prune(), 1000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.paused && this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    });
    if (this.wantMusic) this.startMusicNow();
    if (this.wantAmbience) this.ambience.start();
    if (this.paused) { this.masterIn.gain.value = 0; void ctx.suspend(); }
  }

  /**
   * Pause: fade the whole mix out, then suspend the AudioContext. Suspending freezes the audio clock, so the
   * lookahead music scheduler and every tail resume exactly where they stopped instead of jumping ahead.
   */
  setPaused(p: boolean): void {
    if (p === this.paused) return;
    this.paused = p;
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const g = this.masterIn.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    this.recorded?.pause(p);
    if (p) {
      g.setTargetAtTime(0, t, 0.04);
      setTimeout(() => { if (this.paused) void ctx.suspend(); }, 220);
    } else {
      void ctx.resume().then(() => { if (!this.paused) g.setTargetAtTime(this.vol.master, ctx.currentTime, 0.08); });
    }
  }

  // ------------------------------------------------------------------ SFX

  play(name: SfxName, opts?: PlayOpts): (() => void) | undefined {
    const ctx = this.ctx;
    if (!this.isReady || !ctx || this.paused) return;
    const def = SFX[name];
    if (!def) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    if (def.minGap !== undefined) {
      const last = this.lastPlayed.get(name) ?? -1;
      if (now - last < def.minGap) return;
      this.lastPlayed.set(name, now);
    }
    this.prune();
    while (this.voices.length >= MAX_VOICES) this.steal(this.voices.shift() as ActiveVoice, now);

    const pitchOpt = clamp(opts?.pitch ?? 1, 0.25, 4);
    const rate = (def.precise ? 1 : 1 + (Math.random() * 2 - 1) * 0.05) * pitchOpt * this.timePitch;
    const out = ctx.createGain();
    out.gain.value = (opts?.volume ?? 1) * (def.gain ?? 1);
    const send = ctx.createGain();
    const tail: AudioNode[] = [];
    const pos = opts?.pos;
    if (pos) {
      const dx = pos.x - this.listenerPos.x;
      const dy = pos.y - this.listenerPos.y;
      const dz = pos.z - this.listenerPos.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      // distance low-pass (air absorption) then HRTF panner
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = clamp(22000 / (1 + d * 0.12), 1800, 20000);
      lp.Q.value = 0.5;
      const pan = ctx.createPanner();
      pan.panningModel = 'HRTF';
      pan.distanceModel = 'inverse';
      pan.refDistance = 2.5;
      pan.maxDistance = 120;
      pan.rolloffFactor = 1.25;
      if (pan.positionX) {
        pan.positionX.value = pos.x; pan.positionY.value = pos.y; pan.positionZ.value = pos.z;
      } else {
        pan.setPosition(pos.x, pos.y, pos.z);
      }
      out.connect(lp);
      lp.connect(pan);
      pan.connect(opts?.bypass ? this.bypassBus : this.sfxBus);
      send.gain.value = 1 / (1 + d * 0.04);
      tail.push(lp, pan);
    } else {
      out.connect(opts?.bypass ? this.bypassBus : this.sfxBus);
      send.gain.value = opts?.bypass ? 0 : 1;
    }
    send.connect(this.reverbSend);
    if (def.slap && this.slapIn) { const sl = ctx.createGain(); sl.gain.value = def.slap; out.connect(sl); sl.connect(this.slapIn); tail.push(sl); }

    const voice = new Voice(ctx, this.noises, now + 0.004, rate, out, send);
    const take = samples.take(name);
    if (take) {
      // recorded take: same positioning, reverb and slapback as a synth recipe; level from the recording brief
      const src = ctx.createBufferSource(); src.buffer = take.buf; src.playbackRate.value = rate;
      out.gain.value = (opts?.volume ?? 1) * take.gain;
      const wet = ctx.createGain(); wet.gain.value = 0.35;
      src.connect(out); out.connect(wet); wet.connect(send);
      src.start(now + 0.002, take.offset);
      voice.sources.push(src); voice.end = now + (take.buf.duration - take.offset) / rate + 0.05;
      tail.push(wet);
    } else def.run(voice);
    const active = { voice, out, send, tail, end: voice.end };
    this.voices.push(active);
    if (opts?.interruptible) return () => {
      const i = this.voices.indexOf(active);
      if (i < 0) return;
      this.voices.splice(i, 1);
      this.steal(active, ctx.currentTime);
    };
  }

  private steal(v: ActiveVoice, now: number): void {
    v.out.gain.cancelScheduledValues(now);
    v.out.gain.setTargetAtTime(0, now, 0.008);
    for (const s of v.voice.sources) { try { s.stop(now + 0.05); } catch { /* not started / already stopped */ } }
    setTimeout(() => this.release(v), 120);
  }

  private release(v: ActiveVoice): void {
    try { v.out.disconnect(); v.send.disconnect(); for (const n of v.tail) n.disconnect(); } catch { /* ignore */ }
  }

  private prune(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.voices = this.voices.filter((v) => {
      if (v.end > now) return true;
      this.release(v);
      return false;
    });
  }

  setListener(pos: Vec3, forward: Vec3, up: Vec3): void {
    this.listenerPos = pos;
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const l = ctx.listener;
    if (l.positionX) {
      const t = ctx.currentTime;
      l.positionX.setValueAtTime(pos.x, t); l.positionY.setValueAtTime(pos.y, t); l.positionZ.setValueAtTime(pos.z, t);
      l.forwardX.setValueAtTime(forward.x, t); l.forwardY.setValueAtTime(forward.y, t); l.forwardZ.setValueAtTime(forward.z, t);
      l.upX.setValueAtTime(up.x, t); l.upY.setValueAtTime(up.y, t); l.upZ.setValueAtTime(up.z, t);
    } else {
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  // ------------------------------------------------------------------ recorded dialogue

  /** decode a recorded clip once the context exists (null before the first click) */
  async decode(data: ArrayBuffer): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    try { return await this.ctx.decodeAudioData(data.slice(0)); } catch { return null; }
  }
  get audioReady() { return this.isReady; }
  /** the engine is starting (the click that began the game): settles when it is up, or has failed */
  get starting(): Promise<void> | null { return this.isReady ? null : this.initPromise; }

  /** loudness of the player's recorded voice right now, 0..1 (RMS, scaled so a spoken word peaks near 1);
   *  -1 when no recorded line of his is playing (the caller then fakes a speech rhythm for the browser's voice) */
  voiceLevel(): number {
    const m = this.voiceMeter;
    if (!m) return -1;
    m.getFloatTimeDomainData(this.meterBuf);
    let s = 0; for (let i = 0; i < this.meterBuf.length; i++) s += this.meterBuf[i] * this.meterBuf[i];
    return clamp(Math.sqrt(s / this.meterBuf.length) * 5, 0, 1);
  }

  /**
   * Play a recorded voice line through its character's chain and duck the music/ambience under it.
   * SPARK is a drone hovering at your right shoulder: close, dry, a touch of comms-speaker presence, panned right.
   * HALCYON is the station itself, on the PA: band-limited, multi-speaker slapback, a big wet send into the room.
   * The PLAYER is you: direct speech, not a radio and not a speaker, so nothing band-limits or colours it. Full range,
   * dead centre, the chest and warmth of a voice right next to the ear (a generous low shelf, the proximity effect of
   * a close mic), the upper mids smoothed so it never turns edgy or thin, and almost no room. The other two voices come
   * to you through hardware; this one is yours.
   * Pausing suspends the context, so the line pauses mid-word and resumes with the game.
   */
  playLine(buf: AudioBuffer, who: Who, volume = 1): { stop(): void; ended: Promise<void> } | null {
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return null;
    if (ctx.state === 'suspended' && !this.paused) void ctx.resume();
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass';
    const tone = ctx.createBiquadFilter(); tone.type = 'peaking';
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    const out = ctx.createGain();
    const send = ctx.createGain();
    src.connect(hp); hp.connect(tone); tone.connect(lp); lp.connect(out);
    let meter: AnalyserNode | null = null;
    const unmeter = () => { if (meter && this.voiceMeter === meter) this.voiceMeter = null; };
    if (who === 'spark') {
      hp.frequency.value = 150; tone.frequency.value = 3000; tone.gain.value = 3.5; tone.Q.value = 0.8; lp.frequency.value = 11000;
      const pan = ctx.createStereoPanner(); pan.pan.value = 0.3;
      out.gain.value = 1.15 * volume; out.connect(pan); pan.connect(this.masterIn);
      send.gain.value = 0.1;
    } else if (who === 'player') {
      hp.frequency.value = 60; tone.frequency.value = 3500; tone.gain.value = -1.5; tone.Q.value = 0.8; lp.frequency.value = 16000;
      // proximity: chest and warmth, a voice right beside your ear
      const shelf = ctx.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 200; shelf.gain.value = 4.5;
      hp.disconnect(); hp.connect(shelf); shelf.connect(tone);
      out.gain.value = 1.1 * volume; out.connect(this.masterIn);
      send.gain.value = 0.03;
      meter = ctx.createAnalyser(); meter.fftSize = 512; meter.smoothingTimeConstant = 0; out.connect(meter);
      this.voiceMeter = meter;
    } else {
      hp.frequency.value = 320; tone.frequency.value = 1700; tone.gain.value = 4; tone.Q.value = 0.7; lp.frequency.value = 6500;
      out.gain.value = 1.0 * volume; out.connect(this.masterIn);
      // the other PA horns down the station's halls, each a beat later and duller, left/right alternating
      for (const [dt, g, pan] of [[0.075, 0.3, -0.4], [0.19, 0.16, 0.5], [0.42, 0.07, -0.6]] as const) {
        const d = ctx.createDelay(1); d.delayTime.value = dt;
        const dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 5000 - dt * 3000;
        const dg = ctx.createGain(); dg.gain.value = g;
        const p = ctx.createStereoPanner(); p.pan.value = pan;
        out.connect(d); d.connect(dl); dl.connect(dg); dg.connect(p); p.connect(this.masterIn);
      }
      send.gain.value = 0.6;
    }
    out.connect(send); send.connect(this.reverb.input);
    src.start(t + 0.02);
    this.duck(who === 'player' ? 9 : 7, buf.duration + 0.2);
    let resolve!: () => void;
    const ended = new Promise<void>((r) => (resolve = r));
    src.onended = () => { resolve(); unmeter(); setTimeout(() => { out.disconnect(); send.disconnect(); }, 3000); };
    return { stop: () => { const n = ctx.currentTime; unmeter(); out.gain.setTargetAtTime(0, n, 0.03); try { src.stop(n + 0.15); } catch { /* already ended */ } }, ended };
  }

  // ------------------------------------------------------------------ music / ambience

  startMusic(): void {
    this.wantMusic = true;
    if (this.isReady) this.startMusicNow();
  }
  /** recorded score when this cue has a recording, else the synth score; switching crossfades */
  private startMusicNow(): void {
    const rec = !!this.recorded?.has(this.cue);
    this.usingRecorded = rec;
    this.music.setCue(this.cue); this.music.setIntensity(this.intensity);
    this.recorded?.setCue(this.cue); this.recorded?.setIntensity(this.intensity);
    if (rec) { this.music.stop(); this.recorded!.start(); } else { this.recorded?.stop(); this.music.start(); }
  }

  stopMusic(): void {
    this.wantMusic = false;
    if (this.isReady) { this.music.stop(); this.recorded?.stop(); }
  }

  /** which zone's score plays */
  setMusicCue(id: CueId): void {
    this.cue = id;
    if (!this.isReady) return;
    if (this.wantMusic && !!this.recorded?.has(id) !== this.usingRecorded) { this.startMusicNow(); return; }
    this.music.setCue(id); this.recorded?.setCue(id);
  }
  private cue: CueId = 'cryobay';

  setMusicIntensity(v: number): void {
    this.intensity = clamp(v, 0, 1);
    if (this.isReady) { this.music.setIntensity(this.intensity); this.recorded?.setIntensity(this.intensity); }
  }

  startAmbience(): void {
    this.wantAmbience = true;
    if (this.isReady) this.ambience.start();
  }

  setReverb(kind: ReverbKind): void {
    this.pendingReverb = kind;
    if (this.isReady) { this.reverb.set(kind); this.setSlap(kind); }
  }
  private slapIn!: GainNode;
  private slapDelays: DelayNode[] = [];
  private setSlap(kind: ReverbKind) {
    const [a, b] = ({ corridor: [0.028, 0.051], hall: [0.115, 0.19], vault: [0.15, 0.27], ward: [0.045, 0.078] } as const)[kind];
    const t = this.ctx!.currentTime;
    this.slapDelays[0]?.delayTime.setTargetAtTime(a, t, 0.2); this.slapDelays[1]?.delayTime.setTargetAtTime(b, t, 0.2);
  }

  // ------------------------------------------------------------------ positional environment emitters
  private emitters: Emitters | null = null;
  private pendingEmitters: { defs: EmitterDef[]; lamp: (i: number) => number; ev: (k: EmitterKind, p: Vec3) => void } | null = null;
  setEmitters(defs: EmitterDef[], lamp: (i: number) => number, ev: (k: EmitterKind, p: Vec3) => void): void {
    this.pendingEmitters = { defs, lamp, ev };
    if (this.emitters) { this.emitters.defs = defs; this.emitters.lampLevel = lamp; this.emitters.onEvent = ev; }
  }
  updateEmitters(dt: number): void { if (this.isReady && !this.paused && this.emitters) this.emitters.update(dt, this.listenerPos); }

  duck(amountDb: number, seconds: number): void {
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const g = this.duckBus.gain;
    const now = ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(dbToGain(-Math.abs(amountDb)), now, 0.025);
    g.setTargetAtTime(1, now + Math.max(0.05, seconds), 0.25);
  }

  setVolumes(v: { master?: number; music?: number; sfx?: number }): void {
    if (v.master !== undefined) this.vol.master = clamp(v.master, 0, 1.5);
    if (v.music !== undefined) this.vol.music = clamp(v.music, 0, 1.5);
    if (v.sfx !== undefined) this.vol.sfx = clamp(v.sfx, 0, 1.5);
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const t = ctx.currentTime;
    if (!this.paused) this.masterIn.gain.setTargetAtTime(this.vol.master, t, 0.03);
    this.musicBus.gain.setTargetAtTime(this.vol.music * 0.6, t, 0.03);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx, t, 0.03);
    this.ambBus.gain.setTargetAtTime(0.55 * this.vol.sfx, t, 0.03);
  }

  /** 0 = healthy, 1 = about to die: the world goes muffled and distant */
  setCritical(k: number): void {
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const f = Math.exp(lerp(Math.log(20000), Math.log(900), clamp(k, 0, 1)));
    this.critLp.frequency.setTargetAtTime(f, ctx.currentTime, 0.15);
    this.bypassBus.gain.setTargetAtTime(this.vol.sfx * this.vol.master, ctx.currentTime, 0.05);
  }

  /** 0 = air, 1 = near-vacuum: everything muffles to a thud through the deck and nearly vanishes */
  setVacuum(k: number, seconds = 0.4): void {
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const c = clamp(k, 0, 1), t = ctx.currentTime;
    this.vacLp.frequency.setTargetAtTime(Math.exp(lerp(Math.log(20000), Math.log(220), c)), t, seconds / 3);
    this.vacGain.gain.setTargetAtTime(lerp(1, 0.1, c), t, seconds / 3);
  }

  setTimeScale(s: number): void {
    const sc = clamp(s, 0.1, 2);
    // new SFX voices pitch down / up a touch; whole mix gets a gentle lowpass while slowed
    this.timePitch = sc < 1 ? 1 - (1 - sc) * 0.25 : 1 + (sc - 1) * 0.15;
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const k = clamp((1 - sc) / 0.7, 0, 1);
    const f = Math.exp(lerp(Math.log(20000), Math.log(4500), k));
    this.slowLp.frequency.setTargetAtTime(f, ctx.currentTime, 0.08);
  }
}

export const audio = new AudioEngine();
