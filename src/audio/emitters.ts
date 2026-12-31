// Positional environment sound: every humming tube, fan, pod compressor, sparking wire, leak and terminal in the level
// is an emitter. Only the nearest few are alive at once (their loops are built when you approach and torn down, with a
// fade, when you leave), so a level can have hundreds. Fluorescent buzz follows its lamp's flicker and zaps when a tube
// stutters; event emitters (sparks, steam, drips...) fire one-shots and tell the game so it can show sparks or steam.
import { NoiseBank, rand } from './synth';
import { samples } from './samples';
import type { Spot, Stage } from './stage';
import { T } from '../tuning';
import type { SfxName, Vec3 } from './types';

export type EmitterKind = 'buzz' | 'fan' | 'pod' | 'spark' | 'drip' | 'trickle' | 'steam' | 'core' | 'terminal' | 'transformer' | 'ice' | 'pipe_water' | 'pipe_run';
export interface EmitterDef {
  kind: EmitterKind;
  pos: [number, number, number];
  lamp?: number;
  /**
   * Live mix, each 0..1. pipe_water is open water at a valve or an outfall: bulk flow, and the jet through a narrow opening.
   * pipe_run is the same water heard through the wall of a closed pipe: bulk flow, and the air it splashes about in.
   */
  water?: { rush: number; hiss?: number; air?: number };
}

/** audible radius per kind */
const RANGE: Record<EmitterKind, number> = { buzz: 9, fan: 14, pod: 8, spark: 16, drip: 10, trickle: 8, steam: 14, core: 34, terminal: 7, transformer: 10, ice: 24, pipe_water: 18, pipe_run: 18 };
/** one-shot cadence for event kinds [min, max] seconds */
const EVENTS: Partial<Record<EmitterKind, { gap: [number, number]; sfx: SfxName }>> = {
  spark: { gap: [0.8, 4.5], sfx: 'arc_crackle' }, drip: { gap: [0.7, 2.6], sfx: 'drip' }, steam: { gap: [3, 9], sfx: 'steam_burst' },
  pod: { gap: [9, 22], sfx: 'pod_hiss' }, terminal: { gap: [4, 14], sfx: 'terminal_beep' }, ice: { gap: [5, 14], sfx: 'ice_creak' },
};
const MAX_LIVE = 12;

/** panner and walls, by kind: how big it is (m), full level up to `ref` m, how fast it falls, how much a wall may take */
const PLACE: Partial<Record<EmitterKind, { size?: number; ref?: number; rolloff?: number; wall?: number }>> = {
  pipe_water: { size: 2.4, ref: 2.6, rolloff: 1.3 }, pipe_run: { size: 2, ref: 2.6, rolloff: 1.3 }, core: { size: 5 }, fan: { size: 1.3 }, buzz: { size: 1.2 }, transformer: { size: 1.4 }, ice: { size: 3 },
};
/** What moves and is heard moving: a Wasp's rotors, a shot on its way past. `pos` is its own live position. */
export interface Mover { whirr: 'rotor' | 'flight'; pos: Vec3 }
const MOVES = { rotor: { range: 22, size: 0.7, ref: 1.6, rolloff: 1.5, wall: 16 }, flight: { range: 13, size: 0.5, ref: 1.2, rolloff: 2, wall: 30 } } as const;

interface Moving { spot: Spot; out: GainNode; nodes: AudioNode[]; srcs: AudioScheduledSourceNode[]; at: Vec3; /** a shot from the pool is somewhere else once it is over */ life: { gone: boolean } }
interface Live {
  def: EmitterDef; out: GainNode; spot: Spot; nodes: AudioNode[]; srcs: AudioScheduledSourceNode[]; next: number; level: number;
  mix?: (now: number) => void;
}

export class Emitters {
  defs: EmitterDef[] = [];
  private live = new Map<EmitterDef, Live>();
  private timer = 0;
  /** game hooks: lamp level for buzz, and visual for event emitters */
  lampLevel: (i: number) => number = () => 1;
  onEvent: (kind: EmitterKind, pos: Vec3) => void = () => {};

  constructor(private ctx: AudioContext, private bus: AudioNode, private moverBus: AudioNode, private stage: Stage, private noises: NoiseBank, private play: (name: SfxName, pos: Vec3, vol: number) => void) {}

  private moving = new Map<Mover, Moving>();
  /** the nearest robots and shots that hum: made as they come near, gone as they die or leave */
  private move(movers: readonly Mover[], now: number) {
    const far = (m: Mover) => this.stage.distance(m.pos) / MOVES[m.whirr].range;
    const want = new Set(movers.filter((m) => far(m) < 1).sort((a, b) => far(a) - far(b)).slice(0, T.sound.movers));
    for (const [m, l] of this.moving) if (!want.has(m)) {
      this.moving.delete(m); l.life.gone = true;
      l.out.gain.setTargetAtTime(0, now, m.whirr === 'flight' ? 0.02 : 0.12);
      setTimeout(() => { for (const s of l.srcs) { try { s.stop(); } catch { /* */ } } for (const n of l.nodes) n.disconnect(); l.spot.drop(); }, 700);
    }
    for (const m of want) {
      const l = this.moving.get(m);
      if (!l) { this.moving.set(m, this.launch(m, now)); continue; }
      if (Math.hypot(m.pos.x - l.at.x, m.pos.y - l.at.y, m.pos.z - l.at.z) > 5) l.spot.jump(); // a shot from the pool, fired again
      l.at = { x: m.pos.x, y: m.pos.y, z: m.pos.z };
    }
  }
  private launch(m: Mover, now: number): Moving {
    const ctx = this.ctx, k = MOVES[m.whirr], nodes: AudioNode[] = [], srcs: AudioScheduledSourceNode[] = [], out = ctx.createGain(), bend: AudioParam[] = [];
    out.gain.value = 0; nodes.push(out);
    const loop = (buf: AudioBuffer, rate: number, to: AudioNode) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(now, Math.random() * buf.duration); srcs.push(s); bend.push(s.detune); };
    const band = (f: number, q: number, g: number, to: AudioNode) => { const b = ctx.createBiquadFilter(), n = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; n.gain.value = g; b.connect(n).connect(to); nodes.push(b, n); return b; };
    let level = 1;
    if (m.whirr === 'rotor') { // small ducted fans under load: the station's own fan, wound up, with the air it throws
      const fan = samples.loop('fan'), chop = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = rand(27, 34); depth.gain.value = 0.28; lfo.connect(depth).connect(chop.gain); lfo.start(now); srcs.push(lfo); chop.connect(out); nodes.push(chop, depth);
      if (fan) loop(fan.buf, rand(1.9, 2.15), chop);
      loop(this.noises.get('pink'), 1, band(1300, 0.8, 0.5, chop));
      level = 0.42;
    } else { // a ball of plasma tearing the air: noise only, no pitch
      loop(this.noises.get('white'), 1, band(900, 0.7, 0.55, out)); loop(this.noises.get('pink'), 1.3, band(2600, 0.9, 0.5, out));
      level = 0.6;
    }
    const life = { gone: false };
    const spot = this.stage.place(m.pos, { ...k, follow: () => (life.gone ? null : m.pos), doppler: bend }, this.moverBus);
    const moving: Moving = { spot, out, nodes, srcs, at: { x: m.pos.x, y: m.pos.y, z: m.pos.z }, life };
    spot.lasting = true; out.connect(spot.input); out.gain.setTargetAtTime(level, now, m.whirr === 'flight' ? 0.03 : 0.25);
    return moving;
  }

  update(dt: number, ear: Vec3, movers: readonly Mover[]): void {
    const now = this.ctx.currentTime;
    this.move(movers, now);
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.3;
      const d2 = (d: EmitterDef) => (d.pos[0] - ear.x) ** 2 + (d.pos[1] - ear.y) ** 2 + (d.pos[2] - ear.z) ** 2;
      const want = this.defs.filter((d) => d2(d) < RANGE[d.kind] ** 2).sort((a, b) => d2(a) / RANGE[a.kind] ** 2 - d2(b) / RANGE[b.kind] ** 2).slice(0, MAX_LIVE);
      const ws = new Set(want);
      for (const [d, l] of this.live) if (!ws.has(d)) { this.kill(l, now); this.live.delete(d); }
      for (const d of want) if (!this.live.has(d)) this.live.set(d, this.spawn(d, now));
    }
    for (const l of this.live.values()) {
      const d = l.def;
      l.mix?.(now);
      if (d.kind === 'buzz' && d.lamp !== undefined) {
        const lv = this.lampLevel(d.lamp);
        if (Math.abs(lv - l.level) > 0.45) this.play('tube_zap', vec(d.pos), 0.5); // the tube stutters: you hear it before you see it
        l.level = lv;
        l.out.gain.setTargetAtTime(0.9 * lv, now, 0.015);
      }
      const ev = EVENTS[d.kind];
      if (ev && now >= l.next) {
        l.next = now + rand(ev.gap[0], ev.gap[1]);
        this.play(ev.sfx, vec(d.pos), 1);
        this.onEvent(d.kind, vec(d.pos));
      }
    }
  }

  stopAll(): void { const now = this.ctx.currentTime; this.move([], now); for (const l of this.live.values()) this.kill(l, now); this.live.clear(); }

  private kill(l: Live, now: number) {
    l.out.gain.cancelScheduledValues(now); l.out.gain.setTargetAtTime(0, now, 0.15);
    setTimeout(() => { for (const s of l.srcs) { try { s.stop(); } catch { /* */ } } for (const n of l.nodes) { try { n.disconnect(); } catch { /* */ } } l.spot.drop(); }, 900);
  }

  private spawn(d: EmitterDef, now: number): Live {
    const ctx = this.ctx, nodes: AudioNode[] = [], srcs: AudioScheduledSourceNode[] = [];
    const spot = this.stage.place(vec(d.pos), { ref: 1.5, rolloff: 1.6, ...PLACE[d.kind] }, this.bus);
    spot.lasting = true;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(spot.input); nodes.push(out);
    const g = (v: number, to: AudioNode = out) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); nodes.push(n); return n; };
    const f = (type: BiquadFilterType, fr: number, q: number, to: AudioNode) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = fr; n.Q.value = q; n.connect(to); nodes.push(n); return n; };
    const osc = (type: OscillatorType, fr: number, to: AudioNode, det = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = fr; o.detune.value = det; o.connect(to); o.start(now); srcs.push(o); return o; };
    const noise = (kind: 'white' | 'pink' | 'brown', to: AudioNode) => { const s = ctx.createBufferSource(); s.buffer = this.noises.get(kind); s.loop = true; s.connect(to); s.start(now, Math.random() * 3); srcs.push(s); return s; };
    const lfo = (rate: number, depth: number, param: AudioParam) => { const o = ctx.createOscillator(); o.frequency.value = rate; const k = ctx.createGain(); k.gain.value = depth; o.connect(k); k.connect(param); o.start(now); srcs.push(o); nodes.push(k); };
    let level = 0.9, mix: Live['mix'];
    const rec = samples.loop(d.kind);
    if (rec) {
      // recorded loop, started at a random point so neighbouring emitters of a kind never phase together
      const s = ctx.createBufferSource(); s.buffer = rec.buf; s.loop = true; s.playbackRate.value = 1 + rand(-0.03, 0.03);
      s.connect(g(rec.gain * 0.5)); s.start(now, Math.random() * rec.buf.duration); srcs.push(s);
      level = 1;
    } else switch (d.kind) {
      case 'buzz': { // 120 Hz mains buzz with harmonics, through a resonant body; faint ballast whine
        const body = f('bandpass', 1400, 0.9, g(0.035));
        osc('sawtooth', 120, body); osc('square', 240, g(0.3, body));
        osc('sine', 9800, g(0.004));
        break;
      }
      case 'fan': { // moving air with blade-rate flutter and a motor tone
        const air = g(0.16), bp = f('bandpass', 520, 0.7, air); noise('pink', bp); lfo(17 + Math.random() * 6, 0.05, air.gain);
        osc('triangle', 96, g(0.03)); level = 1; break;
      }
      case 'pod': { // compressor: low hum cycling slowly
        const h = g(0.05); osc('sine', 62, h); osc('sine', 124, g(0.4, h), 3); lfo(0.12, 0.025, h.gain); level = 1; break;
      }
      case 'core': { // the AI's core: a deep chorused drone and a glassy shimmer that breathes
        const lowp = f('lowpass', 260, 0.8, g(0.11)); for (const det of [-12, 0, 9]) osc('sawtooth', 41.2, lowp, det);
        const sh = g(0.018); osc('sine', 659, sh); osc('sine', 988, g(0.6, sh), 5); lfo(0.07, 0.012, sh.gain); level = 1; break;
      }
      case 'terminal': { const n = f('highpass', 2600, 0.7, g(0.012)); noise('white', n); osc('sine', 15600, g(0.002)); level = 1; break; }
      case 'transformer': { const h = g(0.04); osc('sine', 60, h); osc('sawtooth', 120, g(0.15, f('lowpass', 600, 1, h))); level = 1; break; }
      case 'steam': { const h = f('highpass', 3500, 0.6, g(0.02)); noise('white', h); level = 1; break; }
      case 'trickle': {
        const splash = g(0.14);
        noise('pink', f('bandpass', 1150, 1.6, splash));
        noise('white', f('bandpass', 2850, 2.2, g(0.033)));
        lfo(8.3, 0.055, splash.gain);
        level = 1; break;
      }
      case 'pipe_water': {
        const water = d.water;
        if (!water) break;
        const rush = g(water.rush), jet = g(water.hiss ?? 0);
        // Low turbulence inside the pipe, with uneven splatter and aeration above it.
        noise('brown', f('highpass', 52, 0.7, f('lowpass', 285, 0.8, g(1.6, rush))));
        noise('pink', f('bandpass', 510, 0.95, g(1.45, rush)));
        const splatter = g(0.92, rush);
        noise('white', f('bandpass', 980, 1.1, splatter));
        noise('white', f('bandpass', 2150, 1.65, g(0.48, splatter)));
        lfo(5.3, 0.19, splatter.gain);
        lfo(9.7, 0.17, splatter.gain);
        // A narrow, bright jet replaces the hollow rush as the valve approaches its seat.
        const hiss = g(1, jet);
        noise('white', f('highpass', 2650, 0.75, f('lowpass', 8200, 0.68, g(0.77, hiss))));
        noise('pink', f('bandpass', 1570, 2.3, g(0.61, hiss)));
        lfo(14.1, 0.11, hiss.gain);
        mix = (t) => {
          rush.gain.setTargetAtTime(water.rush, t, 0.037);
          jet.gain.setTargetAtTime(water.hiss ?? 0, t, 0.018);
        };
        level = 1; break;
      }
      case 'pipe_run': {
        const water = d.water;
        if (!water) break;
        // The steel keeps the top end in. What gets out is the weight of the water and the bore's own hollow notes.
        const rush = g(water.rush), wall = f('lowpass', 690, 0.6, rush);
        noise('brown', f('highpass', 48, 0.7, f('lowpass', 235, 0.8, g(1.35, wall))));
        const bore = g(1, wall), body = noise('pink', f('bandpass', 128, 3.1, g(1.9, bore)));
        body.connect(f('bandpass', 271, 4.2, g(1.8, bore)));
        body.connect(f('bandpass', 452, 3.4, g(1.2, bore)));
        // A little of it sings through the pipe wall, so the line still reads on small speakers.
        body.connect(f('bandpass', 1280, 0.9, g(0.16, rush)));
        lfo(0.23 + Math.random() * 0.1, 0.11, bore.gain);
        const air = g(water.air ?? 0, f('lowpass', 1150, 0.7, rush)), lap = g(1.5, air);
        noise('white', f('bandpass', 760, 1.3, lap));
        lfo(3.1 + Math.random(), 0.7, lap.gain);
        lfo(7.4 + Math.random(), 0.5, lap.gain);
        mix = (t) => {
          rush.gain.setTargetAtTime(water.rush, t, 0.09);
          air.gain.setTargetAtTime(water.air ?? 0, t, 0.2);
        };
        level = 1; break;
      }
      default: level = 1;
    }
    out.gain.setTargetAtTime(level, now, 0.3);
    const ev = EVENTS[d.kind];
    return { def: d, out, spot, nodes, srcs, next: now + (ev ? rand(0.2, ev.gap[1]) : 1e9), level: d.kind === 'buzz' ? 1 : level, mix };
  }
}

const vec = (p: [number, number, number]): Vec3 => ({ x: p[0], y: p[1], z: p[2] });
