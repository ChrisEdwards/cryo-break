// Low-level synthesis helpers shared by SFX, ambience and music.
// Everything here is plain Web Audio nodes + pre-generated noise buffers.

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)] as T;
export const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
export const dbToGain = (db: number): number => Math.pow(10, db / 20);

const MIN_GAIN = 0.0001;

export type NoiseKind = 'white' | 'pink' | 'brown';

/** Pre-generated looping noise buffers (generated once, reused by every voice). */
export class NoiseBank {
  readonly white: AudioBuffer;
  readonly pink: AudioBuffer;
  readonly brown: AudioBuffer;

  constructor(ctx: BaseAudioContext) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 4);
    this.white = ctx.createBuffer(1, len, sr);
    this.pink = ctx.createBuffer(1, len, sr);
    this.brown = ctx.createBuffer(1, len, sr);
    const w = this.white.getChannelData(0);
    const p = this.pink.getChannelData(0);
    const b = this.brown.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const x = Math.random() * 2 - 1;
      w[i] = x;
      // Paul Kellet pink filter
      b0 = 0.99886 * b0 + x * 0.0555179;
      b1 = 0.99332 * b1 + x * 0.0750759;
      b2 = 0.969 * b2 + x * 0.153852;
      b3 = 0.8665 * b3 + x * 0.3104856;
      b4 = 0.55 * b4 + x * 0.5329522;
      b5 = -0.7616 * b5 - x * 0.016898;
      p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11;
      b6 = x * 0.115926;
      // brown (leaky integrator)
      last = (last + 0.02 * x) / 1.02;
      b[i] = last * 3.5;
    }
  }

  get(kind: NoiseKind): AudioBuffer {
    return kind === 'white' ? this.white : kind === 'pink' ? this.pink : this.brown;
  }
}

export type FreqSpec = number | [number, number];

export interface FilterSpec {
  type: BiquadFilterType;
  f: FreqSpec;
  q?: number;
  gain?: number;
}

export interface ToneOpts {
  type?: OscillatorType;
  f: FreqSpec;
  /** start offset from voice start (s) */
  t?: number;
  dur: number;
  /** attack seconds */
  a?: number;
  g: number;
  /** reverb send amount for this layer, 0..1 */
  wet?: number;
  filter?: FilterSpec | FilterSpec[];
  /** FM: modulator at f*ratio, deviation = index * f (decays over fm.decay) */
  fm?: { ratio: number; index: number; decay?: number };
  /** detune in cents */
  detune?: number;
  /** seconds over which the freq sweep happens (default dur) */
  sweep?: number;
  /** vibrato */
  vib?: { rate: number; depth: number };
  /** gate envelope: sustain then linear release of this length (instead of exponential decay) */
  rel?: number;
  /** distortion */
  shape?: 'soft' | 'hard' | 'crush';
  /** ignore voice pitch randomisation */
  fixed?: boolean;
}

export interface NoiseOpts {
  kind?: NoiseKind;
  t?: number;
  dur: number;
  a?: number;
  g: number;
  wet?: number;
  filter?: FilterSpec | FilterSpec[];
  rel?: number;
  shape?: 'soft' | 'hard' | 'crush';
}

const mkCurve = (n: number) => new Float32Array(n);
type Curve = ReturnType<typeof mkCurve>;
const curveCache = new Map<string, Curve>();
export function satCurve(kind: 'soft' | 'hard' | 'crush'): Curve {
  let c = curveCache.get(kind);
  if (c) return c;
  const n = 2048;
  c = mkCurve(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    if (kind === 'soft') c[i] = Math.tanh(x * 2.2) / Math.tanh(2.2);
    else if (kind === 'hard') c[i] = Math.max(-1, Math.min(1, x * 6)) * 0.9;
    else c[i] = Math.round(x * 6) / 6; // bit-crush staircase
  }
  curveCache.set(kind, c);
  return c;
}

/**
 * One SFX voice: a bundle of nodes that end in `out` (dry, to SFX bus) and `send` (reverb).
 * Layers are scheduled relative to `t`. Frequencies are scaled by `rate` (pitch randomisation).
 */
export class Voice {
  /** latest scheduled end time of any layer */
  end: number;
  readonly sources: AudioScheduledSourceNode[] = [];

  constructor(
    readonly ctx: BaseAudioContext,
    readonly noises: NoiseBank,
    readonly t: number,
    readonly rate: number,
    readonly out: AudioNode,
    readonly send: AudioNode,
  ) {
    this.end = t;
  }

  private env(t0: number, a: number, dur: number, g: number, rel?: number): GainNode {
    const e = this.ctx.createGain();
    const p = e.gain;
    p.setValueAtTime(MIN_GAIN, t0);
    p.linearRampToValueAtTime(Math.max(g, MIN_GAIN), t0 + Math.max(a, 0.0005));
    if (rel !== undefined) {
      p.setValueAtTime(Math.max(g, MIN_GAIN), t0 + Math.max(dur - rel, a));
      p.linearRampToValueAtTime(MIN_GAIN, t0 + dur);
    } else {
      p.exponentialRampToValueAtTime(MIN_GAIN, t0 + dur);
    }
    this.end = Math.max(this.end, t0 + dur + 0.1);
    return e;
  }

  private chain(src: AudioNode, filter: FilterSpec | FilterSpec[] | undefined, t0: number, dur: number): AudioNode {
    if (!filter) return src;
    const list = Array.isArray(filter) ? filter : [filter];
    let node = src;
    for (const spec of list) {
      const f = this.ctx.createBiquadFilter();
      f.type = spec.type;
      f.Q.value = spec.q ?? 0.7;
      if (spec.gain !== undefined) f.gain.value = spec.gain;
      const [f0, f1] = Array.isArray(spec.f) ? spec.f : [spec.f, spec.f];
      f.frequency.setValueAtTime(clamp(f0, 20, 20000), t0);
      if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(clamp(f1, 20, 20000), t0 + dur);
      node.connect(f);
      node = f;
    }
    return node;
  }

  private shaper(node: AudioNode, kind?: 'soft' | 'hard' | 'crush'): AudioNode {
    if (!kind) return node;
    const s = this.ctx.createWaveShaper();
    s.curve = satCurve(kind);
    node.connect(s);
    return s;
  }

  private route(node: AudioNode, wet: number): void {
    node.connect(this.out);
    if (wet > 0) {
      const w = this.ctx.createGain();
      w.gain.value = wet;
      node.connect(w);
      w.connect(this.send);
    }
  }

  tone(o: ToneOpts): void {
    const ctx = this.ctx;
    const t0 = this.t + (o.t ?? 0);
    const k = o.fixed ? 1 : this.rate;
    const osc = ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    const [f0, f1] = Array.isArray(o.f) ? o.f : [o.f, o.f];
    osc.frequency.setValueAtTime(clamp(f0 * k, 10, 20000), t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(clamp(f1 * k, 10, 20000), t0 + (o.sweep ?? o.dur));
    if (o.detune) osc.detune.value = o.detune;
    const stopAt = t0 + o.dur + 0.05;
    if (o.fm) {
      const mod = ctx.createOscillator();
      mod.frequency.setValueAtTime(clamp(f0 * k * o.fm.ratio, 10, 20000), t0);
      if (f1 !== f0) mod.frequency.exponentialRampToValueAtTime(clamp(f1 * k * o.fm.ratio, 10, 20000), t0 + (o.sweep ?? o.dur));
      const mg = ctx.createGain();
      const dev = o.fm.index * f0 * k;
      mg.gain.setValueAtTime(dev, t0);
      mg.gain.exponentialRampToValueAtTime(Math.max(dev * 0.02, 0.01), t0 + (o.fm.decay ?? o.dur));
      mod.connect(mg);
      mg.connect(osc.frequency);
      mod.start(t0);
      mod.stop(stopAt);
      this.sources.push(mod);
    }
    if (o.vib) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = o.vib.rate;
      const lg = ctx.createGain();
      lg.gain.value = o.vib.depth * f0 * k;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(stopAt);
      this.sources.push(lfo);
    }
    const env = this.env(t0, o.a ?? 0.002, o.dur, o.g, o.rel);
    let node: AudioNode = this.chain(osc, o.filter, t0, o.dur);
    node = this.shaper(node, o.shape);
    node.connect(env);
    this.route(env, o.wet ?? 0);
    osc.start(t0);
    osc.stop(stopAt);
    this.sources.push(osc);
  }

  noise(o: NoiseOpts): void {
    const ctx = this.ctx;
    const t0 = this.t + (o.t ?? 0);
    const src = ctx.createBufferSource();
    const buf = this.noises.get(o.kind ?? 'white');
    src.buffer = buf;
    src.loop = true;
    const env = this.env(t0, o.a ?? 0.001, o.dur, o.g, o.rel);
    let node: AudioNode = this.chain(src, o.filter, t0, o.dur);
    node = this.shaper(node, o.shape);
    node.connect(env);
    this.route(env, o.wet ?? 0);
    src.start(t0, Math.random() * (buf.duration - 0.5));
    src.stop(t0 + o.dur + 0.05);
    this.sources.push(src);
  }

  /** Cascade of tiny high-pitched glass/ice tinkles. */
  tinkles(count: number, t: number, spread: number, fLo: number, fHi: number, g: number, wet = 0.5, bias = 1.4): void {
    for (let i = 0; i < count; i++) {
      const at = t + Math.pow(Math.random(), bias) * spread;
      const f = Math.exp(rand(Math.log(fLo), Math.log(fHi)));
      this.tone({
        f, t: at, dur: rand(0.05, 0.28), g: g * rand(0.4, 1) * (1 - (at - t) / (spread * 1.6)),
        a: 0.001, wet, fm: { ratio: rand(1.4, 2.9), index: rand(0.3, 1.2), decay: 0.06 },
      });
    }
  }

  /** Short bandpassed noise grains: glass/ice crackle, debris. */
  grains(count: number, t: number, spread: number, fLo: number, fHi: number, g: number, wet = 0.4, q = 10, bias = 1.5): void {
    for (let i = 0; i < count; i++) {
      const at = t + Math.pow(Math.random(), bias) * spread;
      const f = Math.exp(rand(Math.log(fLo), Math.log(fHi)));
      this.noise({
        t: at, dur: rand(0.015, 0.07), g: g * rand(0.4, 1) * (1 - (at - t) / (spread * 1.5)),
        filter: { type: 'bandpass', f, q: rand(q * 0.6, q * 1.4) }, wet, a: 0.0005,
      });
    }
  }
}
