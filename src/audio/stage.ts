// Puts sounds in the world round the listener. Each is a Spot: input → dulled by air and walls → height → level →
// panner → bus. The panner stands where the sound reaches you from (space.ts), which behind a wall is the doorway.
// Lasting sounds are followed: what makes them moves, and so do you.
import { T } from '../tuning';
import { CLEAR, Space, type Heard, type SoundWorld } from './space';
import type { Vec3 } from './types';

export interface SpotOpts {
  /** m: how big the thing is */
  size?: number;
  /** panner: full level up to `ref` m, then falling with `rolloff` */
  ref?: number; rolloff?: number;
  /** the most a wall may take from it, dB, and the least treble it leaves, Hz */
  wall?: number; wallHz?: number;
  /** heard at one level however far (a voice on the radio), less `lost` dB at `far` m */
  steady?: { far: number; lost: number };
  /** the live place of what makes it; null lets it lie where it was */
  follow?: () => Vec3 | null;
  /** its own loops change pitch as they pass you */
  doppler?: AudioParam[];
}
const S = T.sound;
const ramp = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const db = (x: number) => 20 * Math.log10(Math.max(1e-4, x));
/** seconds a level takes to get from one value to another: quick for a little, slow when a way opens or shuts */
export const glide = (from: number, to: number) => Math.min(S.glide[1], S.glide[0] + 0.012 * Math.abs(db(from) - db(to)));

export class Spot {
  readonly input: BiquadFilterNode;
  readonly heard: Heard = { pos: { x: 0, y: 0, z: 0 }, dist: 0, gain: 1, cutoff: CLEAR, open: 1 };
  readonly at: Vec3;
  binaural = false; lasting = false; turn = 0;
  private high: BiquadFilterNode; private near: GainNode; readonly pan: PannerNode; private wide: GainNode | null = null;
  private real = -1; private last: number; private level = -1;

  constructor(private stage: Stage, pos: Vec3, readonly opts: SpotOpts, private to: AudioNode, binaural: boolean, private wet: AudioParam | null, private wetOf: ((h: Heard) => number) | null) {
    const c = stage.ctx;
    this.at = { x: pos.x, y: pos.y, z: pos.z }; this.last = c.currentTime;
    this.input = c.createBiquadFilter(); this.input.type = 'lowpass'; this.input.Q.value = 0.5;
    this.high = c.createBiquadFilter(); this.high.type = 'peaking'; this.high.frequency.value = 8000; this.high.Q.value = 0.8;
    this.near = c.createGain();
    this.pan = c.createPanner(); this.pan.distanceModel = 'inverse'; this.pan.maxDistance = 1e4;
    this.pan.refDistance = opts.ref ?? 2.5; this.pan.rolloffFactor = opts.steady ? 0 : opts.rolloff ?? 1.25;
    this.ears(binaural);
    this.input.connect(this.high).connect(this.near).connect(this.pan).connect(to);
    this.hear(true); this.apply(0);
  }
  ears(binaural: boolean) { this.binaural = binaural; this.pan.panningModel = binaural ? 'HRTF' : 'equalpower'; }

  /** where it is now, and how that reaches the ear; `far` asks for a new way round the walls */
  hear(route: boolean) {
    const h = this.heard, to = this.opts.follow?.();
    if (to) { this.at.x = to.x; this.at.y = to.y; this.at.z = to.z; }
    if (route) this.stage.route(this.at, h);
    else if (h.open === 1) { h.pos.x = this.at.x; h.pos.y = this.at.y; h.pos.z = this.at.z; h.dist = this.stage.distance(this.at); }
  }

  /** move every knob to what `heard` says; at once when tau is 0 */
  apply(tau: number) {
    const { ctx, ear, facing } = this.stage, h = this.heard, o = this.opts, t = ctx.currentTime;
    const dx = h.pos.x - ear.x, dy = h.pos.y - ear.y, dz = h.pos.z - ear.z, d = Math.hypot(dx, dy, dz) || 1, up = dy / d, ahead = (dx * facing.x + dy * facing.y + dz * facing.z) / d;
    // walls: no more than this sound may lose
    let gain = h.gain, cutoff = h.cutoff;
    if (o.wall !== undefined) gain = Math.max(gain, 10 ** (-o.wall / 20));
    if (o.wallHz !== undefined) cutoff = Math.max(cutoff, o.wallHz);
    const shade = 1 - S.behindShade * ramp(0.1, 0.9, -ahead) * ramp(0.5, 3, d);
    if (o.steady) gain *= 10 ** (-o.steady.lost * Math.min(1, h.dist / o.steady.far) / 20);
    else cutoff = Math.min(cutoff, Math.max(1800, CLEAR * 1.1 / (1 + h.dist * 0.12)));
    cutoff = Math.min(CLEAR, cutoff * shade);
    const lift = !this.binaural || d < 0.4 ? 0 : S.height * (up > 0 ? ramp(0.12, 0.8, up) : -ramp(0.12, 0.7, -up));
    // close to something big you are in the sound, not beside a point: part of it leaves the panner
    const size = o.size ?? S.size, k = o.steady ? 0 : 1 - ramp(0.35 * size, 1.3 * size, h.dist), beside = Math.cos(k * Math.PI * 0.4);
    if (k > 0 && !this.wide) { this.wide = ctx.createGain(); this.wide.gain.value = 0; this.near.connect(this.wide).connect(this.to); }
    if (this.wide) {
      const ref = this.pan.refDistance, fall = ref / (ref + this.pan.rolloffFactor * Math.max(0, h.dist - ref));
      this.move(this.wide.gain, Math.sin(k * Math.PI / 2) * 0.7 * fall / Math.max(0.3, beside), t, tau);
    }
    const slow = this.level < 0 ? tau : tau && Math.max(tau, glide(this.level, gain));
    this.level = this.level < 0 || !tau ? gain : this.level + (gain - this.level) * (1 - Math.exp(-(t - this.last) / slow));
    this.move(this.input.frequency, cutoff, t, slow); this.move(this.high.gain, lift, t, slow); this.move(this.near.gain, gain * beside, t, slow);
    this.move(this.pan.positionX, h.pos.x, t, h.open === 1 ? tau : slow); this.move(this.pan.positionY, h.pos.y, t, h.open === 1 ? tau : slow); this.move(this.pan.positionZ, h.pos.z, t, h.open === 1 ? tau : slow);
    if (this.wet && this.wetOf) this.move(this.wet, this.wetOf(h), t, slow);
    if (o.doppler) {
      const real = this.stage.distance(this.at), dt = t - this.last, speed = this.real >= 0 && dt > 0 ? (real - this.real) / dt : 0;
      if (dt > 0) { this.real = real; for (const p of o.doppler) p.setTargetAtTime(Math.abs(speed) < 90 ? 1200 * Math.log2(S.speed / (S.speed + speed)) : 0, t, 0.05); }
    }
    this.last = t;
  }
  private sent = new Map<AudioParam, number>();
  private move(p: AudioParam, to: number, t: number, tau: number) {
    const was = this.sent.get(p);
    if (was !== undefined && Math.abs(was - to) < 1e-4 + Math.abs(to) * 1e-3) return; // it is already on its way there
    this.sent.set(p, to);
    if (tau) p.setTargetAtTime(to, t, tau); else p.value = to;
  }

  /** a mover used again somewhere else: go there at once, without sweeping across the room */
  jump() { this.sent.clear(); this.level = -1; this.real = -1; this.hear(true); this.apply(0.004); }
  drop() {
    this.stage.drop(this);
    for (const n of [this.input, this.high, this.near, this.pan, this.wide]) try { n?.disconnect(); } catch { /* gone */ }
  }
}

export class Stage {
  readonly ear: Vec3 = { x: 0, y: 0, z: 0 };
  readonly facing: Vec3 = { x: 0, y: 0, z: -1 };
  headphones = true;
  /** voices through the ear model at once */
  most = S.binaural;
  space: Space | null = null;
  /** the view has cut away from the player: what it shows is heard as if no wall were between */
  away = false;
  readonly spots = new Set<Spot>();
  private next = 0;
  private known: { at: Vec3; heard: Heard; until: number }[] = [];

  constructor(readonly ctx: BaseAudioContext) {
    // the browser fetches its ear model the first time one is asked for, and is silent until it has it
    const warm = ctx.createPanner(); warm.panningModel = 'HRTF'; warm.connect(ctx.destination); setTimeout(() => warm.disconnect(), 3000);
  }
  get binaural() { let n = 0; for (const s of this.spots) if (s.binaural) n++; return n; }
  /** no more than `most` from this moment, not only for new ones: the farthest go first */
  thin() { [...this.spots].filter((s) => s.binaural).sort((a, b) => a.heard.dist - b.heard.dist).slice(this.most).forEach((s) => s.ears(false)); }
  distance(p: Vec3) { return Math.hypot(p.x - this.ear.x, p.y - this.ear.y, p.z - this.ear.z); }

  setWorld(world: SoundWorld | null) { this.space = world && new Space(world); this.known.length = 0; }
  setHeadphones(on: boolean) {
    if (on === this.headphones) return;
    this.headphones = on;
    for (const s of this.spots) s.ears(on && (s.binaural || this.binaural < this.most));
  }

  /** a burst of sounds in one place (a wreck, a volley) asks for its way once */
  route(at: Vec3, out: Heard) {
    if (!this.space || this.away) { out.pos.x = at.x; out.pos.y = at.y; out.pos.z = at.z; out.dist = this.distance(at); out.gain = 1; out.cutoff = CLEAR; out.open = 1; return; }
    const t = this.ctx.currentTime;
    let k = this.known.find((q) => q.until > t && Math.abs(q.at.x - at.x) + Math.abs(q.at.y - at.y) + Math.abs(q.at.z - at.z) < 0.35);
    if (!k) {
      k = { at: { ...at }, heard: this.space.route(at), until: t + 0.09 };
      this.known = this.known.filter((q) => q.until > t); this.known.push(k);
    }
    const h = k.heard;
    out.gain = h.gain; out.cutoff = h.cutoff; out.open = h.open; out.dist = h.open === 1 ? this.distance(at) : h.dist;
    const from = h.open === 1 ? at : h.pos; out.pos.x = from.x; out.pos.y = from.y; out.pos.z = from.z;
  }

  place(pos: Vec3, opts: SpotOpts, to: AudioNode, wet: AudioParam | null = null, wetOf: ((h: Heard) => number) | null = null): Spot {
    const s = new Spot(this, pos, opts, to, this.headphones && this.binaural < this.most, wet, wetOf);
    this.spots.add(s);
    return s;
  }
  drop(s: Spot) { this.spots.delete(s); }

  update(dt: number) {
    this.space?.update(this.ear, dt);
    const list = [...this.spots].filter((s) => s.lasting);
    const n = Math.min(S.routes, list.length), first = this.next; this.next += n;
    for (let i = 0; i < list.length; i++) {
      const s = list[i]!, turn = (i - first % list.length + list.length) % list.length < n;
      s.hear(turn); s.apply(S.glide[0]);
    }
  }
}
