// Station ambience: mains hum drone, air handling, distant machinery + occasional far-off clanks. Subtle.
import { NoiseBank, Voice, rand } from './synth';
import { samples } from './samples';
import type { Stage } from './stage';

/** s: the bed's loop. Everything in it goes round a whole number of times, so it has no seam */
const LOOP = 24, SETTLE = 4;
let made: Promise<AudioBuffer | null> | null = null;
/** The synth bed under the station's room tone: mains hum, moving air, far machinery. Rendered once, off the sound thread. Played
 *  live it was 13 oscillators and their filters, and cost that thread as much as a room's whole reverb for as long as the game ran. */
function bed(rate: number, noises: NoiseBank): Promise<AudioBuffer | null> {
  return made ??= (async () => {
    const ctx = new OfflineAudioContext(1, (LOOP + SETTLE) * rate, rate), whole = (hz: number) => Math.round(hz * LOOP) / LOOP;
    const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const filter = (type: BiquadFilterType, hz: number, q: number, to: AudioNode) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.connect(to); return f; };
    const osc = (type: OscillatorType, hz: number, to: AudioNode | AudioParam, g: number) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.value = whole(hz); v.gain.value = g; o.connect(v); v.connect(to as AudioNode); o.start(); };
    const noise = (kind: 'pink' | 'brown' | 'white', to: AudioNode) => { const s = ctx.createBufferSource(); s.buffer = noises.get(kind); s.loop = true; s.connect(to); s.start(0, Math.random() * 2); };
    const out = ctx.destination;
    // mains hum drone
    const hum = gain(0.14, out), humLp = filter('lowpass', 240, 0.7, hum);
    osc('sawtooth', 54.873, humLp, 0.5); osc('sawtooth', 55.159, humLp, 0.5);
    osc('sine', 110, hum, 0.35); osc('sine', 60, hum, 0.18); osc('sine', 32.7, hum, 0.3);
    osc('sine', 0.07, hum.gain, 0.04); osc('sine', 0.05, humLp.frequency, 60);
    // air handling: slowly breathing band of pink noise + faint high hiss
    const air = gain(0.1, out), airBp = filter('bandpass', 650, 0.6, air); noise('pink', airBp);
    osc('sine', 0.045, airBp.frequency, 220); osc('sine', 0.09, air.gain, 0.03);
    const hiss = gain(0.012, out); noise('white', filter('highpass', 4500, 1, hiss)); osc('sine', 0.11, hiss.gain, 0.008);
    // distant machinery: pulsing low rumble
    const mach = gain(0.2, out); noise('brown', filter('lowpass', 170, 1.2, mach));
    osc('sine', 1.7, mach.gain, 0.12); osc('sine', 0.23, mach.gain, 0.05);
    const all = (await ctx.startRendering()).getChannelData(0), loop = ctx.createBuffer(1, LOOP * rate, rate);
    loop.copyToChannel(all.subarray(SETTLE * rate), 0); // the filters have settled by then
    return loop;
  })().catch(() => { made = null; return null; });
}

export class Ambience {
  private nodes: AudioNode[] = [];
  private sources: AudioScheduledSourceNode[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  running = false;

  constructor(
    private readonly ctx: AudioContext,
    private readonly out: AudioNode,
    private readonly reverbIn: AudioNode,
    private readonly noises: NoiseBank,
    private readonly stage: Stage,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const mk = <T extends AudioNode>(n: T): T => { this.nodes.push(n); return n; };
    const bus = mk(ctx.createGain());
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.linearRampToValueAtTime(1, t + 3);
    bus.connect(this.out);
    // the recorded station room tone (when it has decoded) fades in on top, and the synth bed thins out under it
    const synthBed = mk(ctx.createGain()); synthBed.connect(bus);
    void bed(ctx.sampleRate, this.noises).then((buf) => {
      if (!this.running || !buf || bus !== this.nodes[0]) return;
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(synthBed); s.start(); this.sources.push(s);
    });
    samples.onLoop((name) => {
      const rec = name === 'station' && this.running ? samples.loop('station') : null;
      if (!rec) return;
      const s = ctx.createBufferSource(); s.buffer = rec.buf; s.loop = true;
      const lg = mk(ctx.createGain()); lg.gain.setValueAtTime(0.0001, ctx.currentTime); lg.gain.linearRampToValueAtTime(rec.gain * 0.9, ctx.currentTime + 4);
      s.connect(lg); lg.connect(bus); s.start(ctx.currentTime, Math.random() * rec.buf.duration); this.sources.push(s);
      synthBed.gain.setTargetAtTime(0.35, ctx.currentTime, 1.5);
    });

    const reverbSend = mk(ctx.createGain());
    reverbSend.gain.value = 0.8;
    reverbSend.connect(this.reverbIn);
    this.scheduleClank(bus, reverbSend);
  }

  private scheduleClank(bus: AudioNode, send: AudioNode): void {
    this.timer = setTimeout(() => {
      if (!this.running) return;
      this.clank(bus, send);
      this.scheduleClank(bus, send);
    }, rand(4000, 11000));
  }

  /** far-off metallic knock / valve release */
  private clank(bus: AudioNode, send: AudioNode): void {
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = rand(0.1, 0.22);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = rand(900, 2200);
    out.connect(lp);
    // somewhere out in the structure: any bearing, above or below, and beyond every wall, so no way is looked for
    const a = rand(0, Math.PI * 2), h = rand(-0.5, 0.8), e = this.stage.ear, far = { x: e.x + Math.cos(a) * 9, y: e.y + h * 9, z: e.z + Math.sin(a) * 9 };
    const spot = this.stage.place(far, { steady: { far: 1, lost: 0 }, wall: 0, wallHz: 20000 }, bus);
    lp.connect(spot.input);
    const v = new Voice(ctx, this.noises, ctx.currentTime + 0.01, rand(0.7, 1.3), out, send);
    const kind = Math.random();
    if (kind < 0.6) {
      v.noise({ dur: 0.05, g: 0.6, filter: { type: 'bandpass', f: rand(500, 1200), q: 1.5 } });
      v.tone({ f: rand(120, 260), dur: 0.9, g: 0.5, wet: 0.9, fm: { ratio: 2.76, index: 3, decay: 0.4 } });
      v.tone({ t: 0.002, f: [100, 45], dur: 0.2, g: 0.6 });
    } else {
      v.noise({ dur: 1.4, a: 0.2, g: 0.35, kind: 'pink', filter: [{ type: 'highpass', f: 1800 }, { type: 'bandpass', f: 3500, q: 0.6 }], wet: 0.6 });
    }
    setTimeout(() => { try { out.disconnect(); lp.disconnect(); } catch { /* ignore */ } spot.drop(); }, 4000);
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const nodes = this.nodes;
    const sources = this.sources;
    this.nodes = [];
    this.sources = [];
    const first = nodes[0] as GainNode | undefined;
    if (first) {
      const now = this.ctx.currentTime;
      first.gain.cancelScheduledValues(now);
      first.gain.setTargetAtTime(0, now, 0.4);
    }
    setTimeout(() => {
      for (const s of sources) { try { s.stop(); } catch { /* ignore */ } }
      for (const n of nodes) { try { n.disconnect(); } catch { /* ignore */ } }
    }, 2500);
  }
}
