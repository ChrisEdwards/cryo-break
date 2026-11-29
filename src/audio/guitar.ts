// Karplus-Strong guitar: strings are pre-rendered in JS into AudioBuffers (once), then played
// through a shared high-gain waveshaper + cabinet filter chain, double-tracked hard L/R.
import { mtof } from './synth';

const mk = (n: number) => new Float32Array(n);
type F32 = ReturnType<typeof mk>;

export type GuitarKind = 'pm' | 'pc' | 'open';

function ksString(sr: number, freq: number, seconds: number, decay: number, bright: number, env: (t: number) => number): F32 {
  const len = Math.floor(sr * seconds);
  const out = mk(len);
  const N = Math.max(2, Math.round(sr / freq - 0.5));
  const d = mk(N);
  // excitation: lightly smoothed noise burst (pick), DC removed
  let prev = 0;
  let mean = 0;
  for (let i = 0; i < N; i++) {
    const x = Math.random() * 2 - 1;
    prev = prev * 0.35 + x * 0.65;
    d[i] = prev;
    mean += prev;
  }
  mean /= N;
  for (let i = 0; i < N; i++) d[i] = (d[i] ?? 0) - mean;
  let idx = 0;
  for (let n = 0; n < len; n++) {
    const next = idx + 1 === N ? 0 : idx + 1;
    const cur = d[idx] ?? 0;
    out[n] = cur * env(n / sr);
    d[idx] = decay * (bright * cur + (1 - bright) * (d[next] ?? 0));
    idx = next;
  }
  return out;
}

function mixStrings(strings: F32[], gains: number[]): F32 {
  const len = Math.max(...strings.map((s) => s.length));
  const out = mk(len);
  strings.forEach((s, k) => {
    const g = gains[k] ?? 1;
    for (let i = 0; i < s.length; i++) out[i] = (out[i] ?? 0) + (s[i] ?? 0) * g;
  });
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i] ?? 0));
  const k = peak > 0 ? 0.85 / peak : 1;
  for (let i = 0; i < len; i++) out[i] = (out[i] ?? 0) * k;
  return out;
}

const FIFTH = Math.pow(2, 7 / 12);

export function renderGuitarBuffers(ctx: BaseAudioContext, roots: number[]): Map<string, AudioBuffer> {
  const sr = ctx.sampleRate;
  const map = new Map<string, AudioBuffer>();
  const store = (key: string, data: F32) => {
    const b = ctx.createBuffer(1, data.length, sr);
    b.copyToChannel(data, 0);
    map.set(key, b);
  };
  for (const root of roots) {
    const f = mtof(root);
    // palm-muted single note: heavy damping, ~0.22 s
    const pmEnv = (t: number) => Math.exp(-t * 15) * Math.min(1, t / 0.002);
    store(`pm:${root}`, mixStrings([ksString(sr, f, 0.32, 0.985, 0.5, pmEnv), ksString(sr, f * 2, 0.32, 0.97, 0.5, pmEnv)], [1, 0.25]));
    // palm-muted power chord (root + fifth + octave)
    store(`pc:${root}`, mixStrings(
      [ksString(sr, f, 0.38, 0.985, 0.5, pmEnv), ksString(sr, f * FIFTH, 0.38, 0.985, 0.5, pmEnv), ksString(sr, f * 2, 0.38, 0.985, 0.5, pmEnv)],
      [1, 0.85, 0.7],
    ));
    // open (ringing) power chord, ~1.4 s with a fade at the end
    const openEnv = (t: number) => Math.min(1, t / 0.002) * Math.min(1, Math.max(0, (1.45 - t) / 0.3));
    store(`open:${root}`, mixStrings(
      [ksString(sr, f, 1.45, 0.9965, 0.52, openEnv), ksString(sr, f * FIFTH, 1.45, 0.9965, 0.52, openEnv), ksString(sr, f * 2, 1.45, 0.9965, 0.52, openEnv)],
      [1, 0.9, 0.75],
    ));
  }
  return map;
}

function distCurve(k: number): F32 {
  const n = 4096;
  const c = mk(n);
  const bias = 0.08;
  const norm = Math.tanh(k * (1 + bias));
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = (Math.tanh(k * (x + bias)) - Math.tanh(k * bias)) / norm;
  }
  return c;
}
/** One amp + cabinet channel. Input node -> output node. */
export function createAmpChannel(ctx: BaseAudioContext, curve: F32): { input: AudioNode; output: AudioNode } {
  const input = ctx.createGain();
  const hpPre = ctx.createBiquadFilter(); // tighten the low end before the gain stage
  hpPre.type = 'highpass'; hpPre.frequency.value = 70; hpPre.Q.value = 0.8;
  const midBoost = ctx.createBiquadFilter(); // pre-EQ mid boost, tube-screamer style
  midBoost.type = 'peaking'; midBoost.frequency.value = 780; midBoost.Q.value = 0.9; midBoost.gain.value = 9;
  const pre = ctx.createGain(); pre.gain.value = 3.2;
  const shaper = ctx.createWaveShaper(); shaper.curve = curve; shaper.oversample = '4x';
  const post = ctx.createGain(); post.gain.value = 0.42;
  const cab: BiquadFilterNode[] = [];
  const add = (type: BiquadFilterType, f: number, q: number, gain = 0) => {
    const n = ctx.createBiquadFilter();
    n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain;
    cab.push(n);
  };
  add('highpass', 80, 0.8);
  add('peaking', 120, 1, 3);      // cabinet thump
  add('peaking', 520, 1.4, -4);   // boxy dip
  add('peaking', 2300, 1.2, 4);   // presence
  add('peaking', 3900, 3, -3);    // fizz dip
  add('lowpass', 5000, 0.7);
  add('lowpass', 5600, 0.5);
  let node: AudioNode = input;
  for (const n of [hpPre, midBoost, pre, shaper, post, ...cab]) {
    node.connect(n);
    node = n;
  }
  return { input, output: node };
}

export const makeAmpCurve = (): F32 => distCurve(16);
