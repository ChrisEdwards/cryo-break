// Station ambience: mains hum drone, air handling, distant machinery + occasional far-off clanks. Subtle.
import { NoiseBank, Voice, rand } from './synth';
import { samples } from './samples';
import type { Stage } from './stage';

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
    samples.onLoop((name) => {
      const rec = name === 'station' && this.running ? samples.loop('station') : null;
      if (!rec) return;
      const s = ctx.createBufferSource(); s.buffer = rec.buf; s.loop = true;
      const lg = mk(ctx.createGain()); lg.gain.setValueAtTime(0.0001, ctx.currentTime); lg.gain.linearRampToValueAtTime(rec.gain * 0.9, ctx.currentTime + 4);
      s.connect(lg); lg.connect(bus); s.start(ctx.currentTime, Math.random() * rec.buf.duration); this.sources.push(s);
      synthBed.gain.setTargetAtTime(0.35, ctx.currentTime, 1.5);
    });

    const lfo = (rate: number, depth: number, target: AudioParam): void => {
      const o = ctx.createOscillator();
      o.frequency.value = rate;
      const g = mk(ctx.createGain());
      g.gain.value = depth;
      o.connect(g);
      g.connect(target);
      o.start(t);
      this.sources.push(o);
    };
    const osc = (type: OscillatorType, f: number, g: number, dest: AudioNode, det = 0): void => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = f; o.detune.value = det;
      const gn = mk(ctx.createGain());
      gn.gain.value = g;
      o.connect(gn);
      gn.connect(dest);
      o.start(t);
      this.sources.push(o);
    };
    const noiseLoop = (kind: 'pink' | 'brown' | 'white'): AudioBufferSourceNode => {
      const s = ctx.createBufferSource();
      s.buffer = this.noises.get(kind);
      s.loop = true;
      s.start(t, Math.random() * 2);
      this.sources.push(s);
      return s;
    };

    // mains hum drone
    const humLp = mk(ctx.createBiquadFilter());
    humLp.type = 'lowpass'; humLp.frequency.value = 240; humLp.Q.value = 0.7;
    const humG = mk(ctx.createGain());
    humG.gain.value = 0.14;
    humLp.connect(humG);
    humG.connect(synthBed);
    osc('sawtooth', 55, 0.5, humLp, -4);
    osc('sawtooth', 55, 0.5, humLp, 5);
    osc('sine', 110, 0.35, humG);
    osc('sine', 60, 0.18, humG);
    osc('sine', 32.7, 0.3, humG);
    lfo(0.07, 0.04, humG.gain);
    lfo(0.05, 60, humLp.frequency);

    // air handling: slowly breathing band of pink noise + faint high hiss
    const air = noiseLoop('pink');
    const airBp = mk(ctx.createBiquadFilter());
    airBp.type = 'bandpass'; airBp.frequency.value = 650; airBp.Q.value = 0.6;
    const airG = mk(ctx.createGain());
    airG.gain.value = 0.1;
    air.connect(airBp);
    airBp.connect(airG);
    airG.connect(synthBed);
    lfo(0.045, 220, airBp.frequency);
    lfo(0.09, 0.03, airG.gain);
    const hiss = noiseLoop('white');
    const hissHp = mk(ctx.createBiquadFilter());
    hissHp.type = 'highpass'; hissHp.frequency.value = 4500;
    const hissG = mk(ctx.createGain());
    hissG.gain.value = 0.012;
    hiss.connect(hissHp);
    hissHp.connect(hissG);
    hissG.connect(synthBed);
    lfo(0.11, 0.008, hissG.gain);

    // distant machinery: pulsing low rumble
    const mach = noiseLoop('brown');
    const machLp = mk(ctx.createBiquadFilter());
    machLp.type = 'lowpass'; machLp.frequency.value = 170; machLp.Q.value = 1.2;
    const machG = mk(ctx.createGain());
    machG.gain.value = 0.2;
    mach.connect(machLp);
    machLp.connect(machG);
    machG.connect(synthBed);
    lfo(1.7, 0.12, machG.gain);
    lfo(0.23, 0.05, machG.gain);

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
