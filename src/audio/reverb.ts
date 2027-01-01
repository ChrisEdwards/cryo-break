// Procedural convolution reverb: generated stereo exponential-decay noise IRs, crossfaded between zones.
import type { ReverbKind } from './types';

interface IRSpec {
  rt60: number;       // seconds to -60 dB
  pre: number;        // pre-delay seconds
  hfStart: number;    // lowpass cutoff at t=0 (Hz)
  hfEnd: number;      // lowpass cutoff at t=rt60 (Hz)
  lfCut: number;      // highpass-ish low cut (Hz) to avoid mud
  early: { n: number; from: number; to: number; gain: number };
  tailGain: number;
}

const SPECS: Record<ReverbKind, IRSpec> = {
  corridor: { rt60: 0.6, pre: 0.002, hfStart: 7000, hfEnd: 1800, lfCut: 160, early: { n: 14, from: 0.004, to: 0.05, gain: 0.9 }, tailGain: 0.8 },
  ward:     { rt60: 1.2, pre: 0.004, hfStart: 14000, hfEnd: 5000, lfCut: 200, early: { n: 18, from: 0.006, to: 0.08, gain: 0.8 }, tailGain: 0.9 },
  hall:     { rt60: 3.0, pre: 0.025, hfStart: 8000, hfEnd: 900, lfCut: 120, early: { n: 10, from: 0.02, to: 0.12, gain: 0.5 }, tailGain: 1.0 },
  vault:    { rt60: 2.2, pre: 0.015, hfStart: 16000, hfEnd: 6500, lfCut: 220, early: { n: 12, from: 0.01, to: 0.09, gain: 0.7 }, tailGain: 0.85 },
};

export function generateIR(ctx: BaseAudioContext, kind: ReverbKind): AudioBuffer {
  const s = SPECS[kind];
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * (s.pre + s.rt60 * 1.15));
  const buf = ctx.createBuffer(2, len, sr);
  const preN = Math.floor(s.pre * sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    let lf = 0;
    const lfA = 1 - Math.exp((-2 * Math.PI * s.lfCut) / sr);
    for (let i = preN; i < len; i++) {
      const t = (i - preN) / sr;
      const env = Math.exp((-6.9078 * t) / s.rt60);
      const fc = s.hfStart * Math.pow(s.hfEnd / s.hfStart, Math.min(1, t / s.rt60));
      const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
      const x = Math.random() * 2 - 1;
      lp += a * (x - lp);
      lf += lfA * (lp - lf);
      // fade-in over first 8 ms avoids a harsh front edge
      const fade = Math.min(1, t / 0.008);
      d[i] = (lp - lf) * env * fade * s.tailGain * 2.2;
    }
    // sparse early reflections (decorrelated per channel)
    for (let k = 0; k < s.early.n; k++) {
      const tt = s.early.from + Math.pow(Math.random(), 0.8) * (s.early.to - s.early.from);
      const idx = preN + Math.floor(tt * sr);
      if (idx < len) d[idx] = (d[idx] ?? 0) + (Math.random() < 0.5 ? -1 : 1) * s.early.gain * rand(0.4, 1) * (1 - tt / (s.early.to * 1.5));
    }
  }
  return buf;
}

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

const KINDS = Object.keys(SPECS) as ReverbKind[];
/** s after a change of room before the old one stops being fed: its fade is over by then */
const FADED = 2.5;

interface Room { conv: ConvolverNode; gain: GainNode; fed: boolean; /** s: how long it rings on */ rings: number }

/** One convolver a kind of room, made once; a change of room crossfades. Only the room you are in is fed: a convolver costs the
 *  sound thread as much as ten moving sounds, and the one you left used to run on for good. */
export class Reverb {
  readonly input: GainNode;
  readonly output: GainNode;
  private readonly feed: BiquadFilterNode;
  private readonly rooms = new Map<ReverbKind, Room>();
  private kind: ReverbKind;
  private change = 0;

  constructor(private readonly ctx: AudioContext, initial: ReverbKind = 'corridor') {
    this.input = ctx.createGain();
    this.output = ctx.createGain();
    this.output.gain.value = 0.9;
    // slight low-cut on the send to keep the reverb out of the sub range
    this.feed = ctx.createBiquadFilter();
    this.feed.type = 'highpass';
    this.feed.frequency.value = 120;
    this.input.connect(this.feed);
    this.kind = initial;
    const first = this.room(initial);
    this.open(first); first.gain.gain.value = 1;
    // the others one at a time while nobody waits: making one in a doorway cost that frame up to 13 ms
    KINDS.filter((k) => k !== initial).forEach((k, i) => setTimeout(() => this.room(k), 400 + 250 * i));
  }

  private room(kind: ReverbKind): Room {
    let r = this.rooms.get(kind);
    if (!r) {
      const conv = this.ctx.createConvolver(), gain = this.ctx.createGain(), ir = generateIR(this.ctx, kind);
      conv.buffer = ir; gain.gain.value = 0; conv.connect(gain);
      this.rooms.set(kind, r = { conv, gain, fed: false, rings: ir.duration });
    }
    return r;
  }
  private open(r: Room): void { if (!r.fed) { r.fed = true; this.feed.connect(r.conv); r.gain.connect(this.output); } }

  /** how many are being worked out */
  get running(): number { let n = 0; for (const r of this.rooms.values()) if (r.fed) n++; return n; }

  set(kind: ReverbKind): void {
    if (kind === this.kind) return;
    this.kind = kind;
    const now = this.ctx.currentTime, to = this.room(kind), change = ++this.change;
    this.open(to);
    for (const r of this.rooms.values()) if (r.fed) { r.gain.gain.cancelScheduledValues(now); r.gain.gain.setTargetAtTime(r === to ? 1 : 0, now, 0.35); }
    setTimeout(() => { if (change === this.change) this.rest(to); }, FADED * 1000);
  }
  /** Stop feeding the rooms you have left. Each rings out unheard first, or its old echo would be waiting when you come back. */
  private rest(keep: Room): void {
    for (const r of this.rooms.values()) if (r !== keep && r.fed) {
      r.fed = false; this.feed.disconnect(r.conv);
      setTimeout(() => { if (!r.fed) r.gain.disconnect(); }, r.rings * 1000 + 200);
    }
  }
}
