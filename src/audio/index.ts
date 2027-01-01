// CRYO-BREAK audio engine: pure Web Audio, everything synthesized (no sample files).
// Public API: `audio` singleton. See DESIGN.md section 8.
import type { PlayOpts, ReverbKind, SfxName, Vec3 } from './types';
import { NoiseBank, Voice, clamp, dbToGain, lerp } from './synth';
import { SFX } from './sfx';
import { Reverb } from './reverb';
import { Music } from './music';
import type { CueId } from './score';
import type { Who } from './lines';
import { Emitters, type EmitterDef, type EmitterKind, type Mover } from './emitters';
import { Ambience } from './ambience';
import { fetchFirst, RecordedScore } from './recorded';
import { samples } from './samples';
import { levelOf, PLAYER_POCKET, voiceChain, voicePan } from './voice-chain';
import { Stage, type Spot } from './stage';
import { lateBy, sizeOf, wallOf, warns } from './placing';
import type { SoundWorld } from './space';
import { latencyFor, thrifty, type PlaybackStats } from './thrift';
import { T } from '../tuning';

export type { Vec3, SfxName, PlayOpts } from './types';

const MAX_VOICES = 48;
const MUSIC = (import.meta.env?.BASE_URL ?? '/') + 'music/';
/** -1 dBFS ceiling */
const CEILING = 0.891;

interface ActiveVoice {
  voice: Voice;
  out: GainNode;
  send: GainNode;
  tail: AudioNode[];
  end: number;
  spot?: Spot;
  /** as heard when it began: the quietest gives way when there are too many */
  loud: number;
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
  private listenerForward: Vec3 = { x: 0, y: 0, z: -1 };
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

  /** `offline`: a context of your own to render into, for measuring (scripts/playtests/sound.js) */
  init(offline?: OfflineAudioContext): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.doInit(offline).catch((err) => {
      this.initPromise = null; // allow retry
      console.warn('[audio] init failed', err);
    });
    return this.initPromise;
  }

  private async doInit(offline?: OfflineAudioContext): Promise<void> {
    if (typeof window === 'undefined') return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error('Web Audio unavailable');
    const ctx = thrifty(offline as unknown as AudioContext | undefined ?? new Ctor({ latencyHint: latencyFor(navigator.userAgent) }));
    this.ctx = ctx;
    if (ctx.state === 'suspended' && !offline) void ctx.resume(); // never await: resume() hangs until a real user gesture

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
    this.dip = ctx.createGain();
    this.ambBus.connect(this.dip); this.dip.connect(this.duckBus);
    this.stage = new Stage(ctx); this.stage.headphones = this.headphones; this.stage.setWorld(this.world);
    Object.assign(this.stage.ear, this.listenerPos); Object.assign(this.stage.facing, this.listenerForward);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.vol.sfx;
    this.pocketEq = ctx.createBiquadFilter(); this.pocketEq.type = 'peaking'; this.pocketEq.frequency.value = PLAYER_POCKET.hz; this.pocketEq.Q.value = PLAYER_POCKET.q; this.pocketEq.gain.value = 0;
    this.pocketGain = ctx.createGain();
    this.sfxBus.connect(this.pocketEq); this.pocketEq.connect(this.pocketGain); this.pocketGain.connect(this.masterIn);

    // ---- reverb (shared send; return goes to master)
    this.reverb = new Reverb(ctx, this.pendingReverb);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 1;
    this.reverbSend.connect(this.reverb.input);
    const rvReturn = this.reverbReturn = ctx.createGain();
    rvReturn.gain.value = 0.85;
    this.reverb.output.connect(rvReturn);
    rvReturn.connect(this.masterIn);

    this.noises = new NoiseBank(ctx);
    const musicSend = ctx.createGain();
    musicSend.gain.value = 0.5;
    musicSend.connect(this.reverb.input);
    this.music = new Music(ctx, this.musicBus, musicSend, this.noises);
    const recGain = ctx.createGain(); recGain.gain.value = 1.5; recGain.connect(this.musicBus); // mastered quieter than the synth score
    this.recorded = new RecordedScore(ctx, recGain, MUSIC);
    await this.recorded.load();
    this.recorded.prepare(this.score);
    void samples.load(ctx); // recorded SFX arrive in the background; synth recipes cover anything not yet decoded
    this.ambience = new Ambience(ctx, this.ambBus, musicSend, this.noises, this.stage);
    this.music.setIntensity(this.intensity); this.music.setCue(this.cue);
    // environment emitters (hum, fans, pods, sparks...) on the ambience bus
    this.emitters = new Emitters(ctx, this.ambBus, this.sfxBus, this.stage, this.noises, (name, pos, volume) => this.play(name, { pos, volume }));
    if (this.pendingEmitters) { this.emitters.defs = this.pendingEmitters.defs; this.emitters.lampLevel = this.pendingEmitters.lamp; this.emitters.onEvent = this.pendingEmitters.ev; }
    // early reflections: a stereo slapback off the room's walls for gunfire and blasts (timing follows the zone)
    this.slapIn = ctx.createGain();
    const slapLp = ctx.createBiquadFilter(); slapLp.type = 'lowpass'; slapLp.frequency.value = 2600;
    const slapOut = ctx.createGain(); slapOut.gain.value = 0.3;
    const merger = ctx.createChannelMerger(2);
    for (let ch = 0; ch < 2; ch++) { const d = ctx.createDelay(0.5); this.slapDelays.push(d); this.slapIn.connect(d); d.connect(merger, 0, ch); }
    this.slapWalls = slapLp;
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
    if (ctx.state === 'suspended' && !('startRendering' in ctx)) void ctx.resume();
    const now = ctx.currentTime;
    if (def.minGap !== undefined) {
      const last = this.lastPlayed.get(name) ?? -1;
      if (now - last < def.minGap) return;
      this.lastPlayed.set(name, now);
    }
    this.prune();
    const pos = opts?.follow?.() ?? opts?.pos, volume = opts?.volume ?? 1, d = pos ? this.stage.distance(pos) : 0;
    const loud = volume * (warns(name) ? 3 : 1) * 2.5 / Math.max(2.5, d);
    if (this.voices.length >= MAX_VOICES && !this.makeRoom(loud, now)) return;

    const pitchOpt = clamp(opts?.pitch ?? 1, 0.25, 4);
    const rate = (def.precise ? 1 : 1 + (Math.random() * 2 - 1) * 0.05) * pitchOpt * this.timePitch;
    const out = ctx.createGain();
    out.gain.value = volume * (def.gain ?? 1);
    const send = ctx.createGain();
    const tail: AudioNode[] = [];
    const bus = opts?.bypass ? this.bypassBus : this.sfxBus;
    let spot: Spot | undefined, late = 0;
    if (pos) {
      // Its own room keeps some of what a wall takes from it, so a sound next door is mostly its echo.
      spot = this.stage.place(pos, { ...wallOf(name), size: sizeOf(name), follow: opts?.follow }, bus, send.gain, (h) => Math.sqrt(h.gain) / (1 + h.dist * 0.04));
      out.connect(spot.input);
      if (!opts?.swell && !opts?.interruptible) late = lateBy(name, spot.heard.dist);
      if (warns(name) && d < 40) { const g = this.dip.gain; g.cancelScheduledValues(now); g.setTargetAtTime(T.sound.dip, now, 0.03); g.setTargetAtTime(1, now + 0.35, 0.3); }
    } else {
      out.connect(bus);
      send.gain.value = opts?.bypass ? 0 : 1;
    }
    send.connect(this.reverbSend);
    if (def.slap && this.slapIn) this.echo(out, def.slap, tail);

    const voice = new Voice(ctx, this.noises, now + late + 0.004, rate, out, send);
    const take = samples.take(name);
    if (take) {
      // recorded take: same positioning, reverb and slapback as a synth recipe; level from the recording brief
      const src = ctx.createBufferSource(); src.buffer = take.buf; src.playbackRate.value = rate;
      out.gain.value = (opts?.volume ?? 1) * take.gain;
      const wet = ctx.createGain(); wet.gain.value = 0.35;
      src.connect(out); out.connect(wet); wet.connect(send);
      src.start(now + late + 0.002, take.offset);
      voice.sources.push(src); voice.end = now + late + (take.buf.duration - take.offset) / rate + 0.05;
      tail.push(wet);
    } else def.run(voice);
    if (opts?.swell) { const full = out.gain.value; out.gain.setValueAtTime(full * 0.05, now); out.gain.exponentialRampToValueAtTime(full, now + opts.swell); }
    if (spot) spot.lasting = voice.end - now > 0.35;
    const active: ActiveVoice = { voice, out, send, tail, end: voice.end, spot, loud };
    this.voices.push(active);
    if (opts?.interruptible) return () => {
      const i = this.voices.indexOf(active);
      if (i < 0) return;
      this.voices.splice(i, 1);
      this.steal(active, ctx.currentTime);
    };
  }

  /** too many at once is mud: the quietest gives way, or the newcomer if that is it */
  private makeRoom(loud: number, now: number): boolean {
    let low = 0;
    for (let i = 1; i < this.voices.length; i++) if (this.voices[i]!.loud < this.voices[low]!.loud) low = i;
    if (this.voices[low]!.loud > loud) return false;
    this.steal(this.voices.splice(low, 1)[0]!, now);
    return true;
  }

  /** the room answers a gun or a blast: off the walls to your left and right, as far off as they are */
  private echo(from: AudioNode, amount: number, tail: AudioNode[]) {
    const ctx = this.ctx!, walls = this.stage.space?.walls(this.listenerForward) ?? [];
    const feed = ctx.createGain(); feed.gain.value = amount; from.connect(feed); tail.push(feed);
    if (!walls.length) { feed.connect(this.slapIn); return; }
    for (const w of walls) {
      // nearer than some 4 m the answer runs into the shot itself, so it is the second bounce you hear
      const delay = ctx.createDelay(0.5), level = ctx.createGain(), pan = ctx.createStereoPanner(), path = 2 * w.dist * (w.dist < 4 ? 2.4 : 1);
      delay.delayTime.value = clamp(path / T.sound.speed, 0.022, 0.4); level.gain.value = 1 / (1 + w.dist / 14); pan.pan.value = clamp(w.pan, -0.9, 0.9);
      feed.connect(delay).connect(level).connect(pan).connect(this.slapWalls); tail.push(delay, level, pan);
    }
  }

  private steal(v: ActiveVoice, now: number): void {
    v.out.gain.cancelScheduledValues(now);
    v.out.gain.setTargetAtTime(0, now, 0.008);
    for (const s of v.voice.sources) { try { s.stop(now + 0.05); } catch { /* not started / already stopped */ } }
    setTimeout(() => this.release(v), 120);
  }

  private release(v: ActiveVoice): void {
    try { v.out.disconnect(); v.send.disconnect(); v.spot?.drop(); for (const n of v.tail) n.disconnect(); } catch { /* ignore */ }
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
    this.listenerPos = pos; this.listenerForward = forward;
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return;
    const l = ctx.listener, st = this.stage, far = st.distance(pos) > 3 || !this.listening;
    Object.assign(st.ear, pos); Object.assign(st.facing, forward); this.listening = true;
    if (l.positionX) {
      // A frame's step is a step in level too: glide, or running past something close buzzes at the frame rate.
      const t = ctx.currentTime, go = (p: AudioParam, to: number) => { if (far) { p.cancelScheduledValues(t); p.setValueAtTime(to, t); } else p.setTargetAtTime(to, t, 0.012); };
      go(l.positionX, pos.x); go(l.positionY, pos.y); go(l.positionZ, pos.z);
      go(l.forwardX, forward.x); go(l.forwardY, forward.y); go(l.forwardZ, forward.z);
      go(l.upX, up.x); go(l.upY, up.y); go(l.upZ, up.z);
    } else {
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }
  private listening = false;

  // ------------------------------------------------------------------ the world round you
  private stage!: Stage;
  private dip!: GainNode;
  private reverbReturn!: GainNode;
  private slapWalls!: AudioNode;
  private world: SoundWorld | null = null;
  private headphones = true;
  /** the level's walls, as sound meets them; null between levels */
  setWorld(world: SoundWorld | null): void {
    this.world = world;
    if (this.stage) this.stage.setWorld(world);
  }
  /** headphones: through a model of your ears, so above, below and behind are where they are. Speakers: by level only, which is all they can do */
  setOutput(to: 'headphones' | 'speakers'): void {
    this.headphones = to === 'headphones';
    if (this.stage) this.stage.setHeadphones(this.headphones);
  }
  /** a guided moment is running */
  private close = false;
  /** once a frame, after setListener: `movers` are the robots and shots heard in motion; `away` while a guided moment shows another place, `close` while any is running */
  update(dt: number, movers: readonly Mover[] = [], away = false, close = away): void {
    this.close = close;
    if (!this.isReady || this.paused) return;
    this.stage.away = away;
    this.stage.update(dt);
    this.emitters?.update(dt, this.listenerPos, movers);
    // a nook of a great hall rings less than the middle of it
    const s = this.stage.space, usual = { corridor: 4, ward: 5.5, hall: 9, vault: 9 }[this.pendingReverb];
    if (s) this.reverbReturn.gain.setTargetAtTime(0.85 * clamp((s.size / usual) ** 0.45, 0.6, 1.25), this.ctx!.currentTime, 0.4);
    this.watchClock();
  }
  private clock: { wall: number; audio: number; gaps: number } | null = null;
  private late = 0;
  /** gaps so far, and ms of silence in them */
  private gaps = { count: 0, ms: 0 };
  /** the sound has dropped out (or started): one line for the load report */
  onHealth: (line: string) => void = () => {};
  /**
   * Gaps in the sound: counted by the browser where it does that, or seen as the audio clock falling behind the wall's.
   * Do less from then on.
   */
  private watchClock(): void {
    const ctx = this.ctx!, wall = performance.now() / 1000, audio = ctx.currentTime, was = this.clock;
    if (ctx.state !== 'running' || document.hidden) { this.clock = null; return; }
    if (was && wall - was.wall < 1) return;
    const stats = (ctx as unknown as { playbackStats?: PlaybackStats }).playbackStats, gaps = (stats?.underrunDuration ?? 0) * 1000;
    this.clock = { wall, audio, gaps };
    if (!was) { this.health(); return; }
    let lost = gaps - was.gaps;
    if (!stats) {
      if (wall - was.wall > 2) return; // the page stalled: that isn't the mixer's doing
      lost = (wall - was.wall - (audio - was.audio)) * 1000;
      if (lost < 100 + 2000 * (ctx.baseLatency || 0)) return;
    } else if (lost < 5) return;
    this.gaps.count++; this.gaps.ms += lost; this.health();
    if (++this.late < 2 || this.stage.most <= 4) return;
    this.late = 0; this.stage.most = Math.max(4, this.stage.most >> 1);
    this.stage.thin();
    console.info(`[audio] fell behind by ${Math.round(lost)} ms: ${this.stage.most} binaural voices from now on`);
  }
  private health(): void {
    const ctx = this.ctx!, ms = Math.round((ctx.baseLatency || 0) * 1000), g = this.gaps;
    this.onHealth(`${ms} ms buffer at ${ctx.sampleRate} Hz, ${g.count ? `${g.count} s with gaps, ${Math.round(g.ms)} ms lost, ${this.stage.most} binaural voices left` : 'no gaps'}`);
  }

  // ------------------------------------------------------------------ recorded dialogue

  /** decode a recorded clip once the context exists (null before the first click), and measure it if it's the player's */
  async decode(data: ArrayBuffer, who?: Who): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    try {
      const buf = await this.ctx.decodeAudioData(data.slice(0));
      if (who === 'player') levelOf(buf);
      return buf;
    } catch { return null; }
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
   * Play a recorded voice line through its character's chain (voice-chain.ts), and make room in the mix under it.
   * Pausing suspends the context, so the line pauses mid-word and resumes with the game.
   */
  playLine(buf: AudioBuffer, who: Who, volume = 1): { stop(): void; ended: Promise<void> } | null {
    const ctx = this.ctx;
    if (!this.isReady || !ctx) return null;
    if (ctx.state === 'suspended' && !this.paused && !('startRendering' in ctx)) void ctx.resume();
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = buf;
    // on headphones SPARK is where he hovers, all round you; he is on your comms too, so his words never get far or muffled
    const K = T.sound.spark, room = ctx.createGain();
    // In a guided moment he is talking to you, wherever the view or he has gone: close, clear and dry (Chris: no echo down a hall)
    const engine = this, place = { get steady() { return { far: K.far, lost: engine.close ? 0 : K.lost }; }, get wall() { return engine.close ? 0 : K.wall; }, get wallHz() { return engine.close ? 20000 : K.wallHz; }, follow: () => this.sparkPos };
    const spot = who === 'spark' && this.stage.headphones && this.sparkPos ? this.stage.place(this.sparkPos, place, this.masterIn, room.gain,
      (h) => (this.close ? K.wetClose : lerp(K.wet[0]!, K.wet[1]!, clamp(h.dist / K.far, 0, 1))) / K.wet[0]!) : null;
    if (spot) spot.lasting = true;
    const { out, send, pan, meter: tap } = voiceChain(ctx, src, who, volume, this.masterIn, spot?.input);
    send.connect(room); room.connect(this.reverb.input);
    if (pan) { pan.pan.value = this.sparkPan(); this.sparkVoice = pan; }
    let meter: AnalyserNode | null = null;
    if (tap) {
      meter = ctx.createAnalyser(); meter.fftSize = 512; meter.smoothingTimeConstant = 0; tap.connect(meter);
      this.voiceMeter = meter;
    }
    const unmeter = () => { if (meter && this.voiceMeter === meter) this.voiceMeter = null; if (pan && this.sparkVoice === pan) this.sparkVoice = null; };
    src.start(t + 0.02);
    this.duck(who === 'player' ? 9 : 7, buf.duration + 0.2);
    this.speechUntil = t + buf.duration + 0.2;
    if (who === 'player') this.pocket(buf.duration + 0.1);
    let resolve!: () => void;
    const ended = new Promise<void>((r) => (resolve = r));
    src.onended = () => { resolve(); unmeter(); setTimeout(() => { out.disconnect(); send.disconnect(); room.disconnect(); spot?.drop(); }, 3000); };
    return { stop: () => { const n = ctx.currentTime; unmeter(); if (who === 'player') this.pocket(0); out.gain.setTargetAtTime(0, n, 0.03); try { src.stop(n + 0.15); } catch { /* already ended */ } }, ended };
  }

  /** SPARK's voice comes from SPARK: call with his position every frame, after setListener. (Speakers pan it here; headphones follow it in the stage.) */
  placeSpark(pos: Vec3): void {
    this.sparkPos = pos;
    if (this.sparkVoice && this.ctx) this.sparkVoice.pan.setTargetAtTime(this.sparkPan(), this.ctx.currentTime, 0.08);
  }
  private sparkPos: Vec3 | null = null;
  private sparkVoice: StereoPannerNode | null = null;
  private sparkPan() { return this.sparkPos ? voicePan(this.listenerPos, this.listenerForward, this.sparkPos) : 0.3; }

  /** the effects step back, and out of the way of the words, for as long as the player speaks */
  private pocket(seconds: number): void {
    const now = this.ctx!.currentTime;
    for (const [param, down, rest] of [[this.pocketGain.gain, dbToGain(PLAYER_POCKET.effects), 1], [this.pocketEq.gain, PLAYER_POCKET.words, 0]] as const) {
      param.cancelScheduledValues(now);
      if (seconds > 0) param.setTargetAtTime(down, now, 0.04);
      param.setTargetAtTime(rest, now + seconds, 0.2);
    }
  }
  private pocketGain!: GainNode;
  private pocketEq!: BiquadFilterNode;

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

  private score: readonly CueId[] = [];
  /** the tracks a level will want, soonest first: fetched before they are */
  prepareMusic(cues: readonly CueId[]): void {
    this.score = cues;
    if (this.isReady) this.recorded?.prepare(cues); else if (cues[0]) void fetchFirst(MUSIC, cues[0]);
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

  private hushed = 0;
  /**
   * The breath before a great blow: music and room fall away (`true`), and come back in a hair late and over the top (`false`),
   * so that the blow lands in the quiet. Voices and effects play on. It lets go by itself if nobody does.
   */
  hush(on: boolean): void {
    const ctx = this.ctx;
    if (!this.isReady || !ctx || (!on && !this.hushed)) return;
    const g = this.duckBus.gain, t = ctx.currentTime, talk = this.speechUntil > t;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(dbToGain(-34), t, on ? 0.09 : 0.01);
    if (on) { this.hushed = t + 2.2; g.setTargetAtTime(1, t + 2.2, 0.3); return; }
    this.hushed = 0;
    g.setTargetAtTime(talk ? dbToGain(-7) : 1.22, t + 0.17, 0.045);
    g.setTargetAtTime(1, Math.max(t + 1, this.speechUntil), 0.4);
  }

  duck(amountDb: number, seconds: number): void {
    const ctx = this.ctx;
    if (!this.isReady || !ctx || this.hushed > ctx.currentTime) return;
    const g = this.duckBus.gain;
    const now = ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(dbToGain(-Math.abs(amountDb)), now, 0.025);
    g.setTargetAtTime(1, now + Math.max(0.05, seconds), 0.25);
  }

  private speechUntil = 0;
  /** A blow knocks the music back for a moment. Never over a voice, which holds the music down for as long as it talks. */
  recoil(amountDb: number, seconds: number): void {
    if (this.speechUntil > (this.ctx?.currentTime ?? 0)) return;
    this.duck(amountDb, seconds);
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
