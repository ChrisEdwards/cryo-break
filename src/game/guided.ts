// Guided moments (STORY.md Part 5, locked): for a line that only makes sense if you're looking at something, the game
// briefly takes the camera and your movement. First person and real time, unless the moment brings a `camera` of its own: the screen letterboxes
// so you know, the view turns to what matters, holds while the lines play, then hands control back. Hold Space to skip.
//
// What makes it feel like a head and not a dolly:
//  - the turn is a minimum-jerk curve (how people actually turn their heads), time-warped so peak speed comes early:
//    a decisive start, then a long settle. Its length scales with the angle, so a glance is quick and a turn-around
//    takes its time. Always the short way round.
//  - the yaw leads and the pitch trails a little: the view swings round, then drops onto the thing.
//  - the body banks a hair into a fast turn, and the field of view narrows a few percent on the hold (focus).
//  - a moving target stays framed by a critically damped spring (no overshoot, no lag that grows).
//  - the leash: the mouse still nudges the view a few degrees (soft-limited), springing back when you let go. You feel
//    guided, not grabbed.
//  - control returns the instant the moment ends, while the bars are still sliding out, and mouse look ramps back in
//    over a fraction of a second, so a twitching hand never snaps the view.
//  - the moment's first line starts as the view lands, not when the turn starts.
//  - hold-to-skip must be held (a tap of jump does nothing), and a key already held when the moment began doesn't
//    count until it's let go. A skip ends the moment cleanly: its lines still queued are dropped, the one playing cut.
//  - death ends it at once; a real hit (T.guided.breakDamage) hands control straight back, lines playing on; robots
//    hold fire while it runs (grace). Each can be switched off per moment (Level 7's scan is shot at on purpose).
//  - a moment with a `camera` cuts away instead of turning your head, for something you may have no view of: the bars
//    close, a blink of black, the shot (a slow crane: see `crane`), and a blink back to exactly where you were looking.
//  - moments queue, and one that follows straight on keeps the bars up and simply turns to the next thing.
//  - a scripted stretch that isn't a camera moment (Level 1's cold open, the camera yours but your body held) can
//    `offerSkip` the same prompt, under the same rules: held, armed, draining. It shows only while no moment runs.
//
// Pure logic with no three.js: the Game is its GuideHost, and it is tested headless (tests/guided.test.ts).

import type { Speaker } from './dialogue';
import { T } from '../tuning';

export interface Vec3 { x: number; y: number; z: number }
/** what to look at: a point, or a function giving its position now (a moving object) */
export type Aim = Vec3 | (() => Vec3);

/** where a moment's own camera stands and what it looks at */
export interface Shot { eye: Vec3; at: Vec3 }

export interface GuideLine {
  who: Speaker;
  text: string;
  /** seconds after the view lands before this line may start (on top of waiting its turn) */
  after?: number;
  /** seconds of quiet after the line before this one ends */
  pause?: number;
  /** called as the line starts: a cue timed to the words (the board drops as SPARK says it) */
  onStart?: () => void;
}

/** how a moment ended: played out, skipped (held Space), interrupted (hurt), the player died, or cancelled by script */
export type EndReason = 'done' | 'skipped' | 'interrupted' | 'died' | 'cancelled';

export interface GuideOpts {
  target: Aim;
  /** cut away to this camera for the hold, instead of turning the player's view. Asked every frame, so it can move */
  camera?: () => Shot;
  /** spoken in order once the view lands; the moment holds until the last one ends */
  lines?: GuideLine[];
  /** seconds for the turn (default: from the angle, T.guided.turn*) */
  turn?: number;
  /** seconds on target at least (default T.guided.minHold with lines, T.guided.hold without) */
  hold?: number;
  /** seconds held after the last line (default T.guided.linger) */
  linger?: number;
  /** seconds on target at most (default T.guided.maxHold) */
  maxHold?: number;
  /** default true */
  skippable?: boolean;
  /** field-of-view narrowing on the hold, as a fraction (default T.guided.zoom; 0 for none) */
  zoom?: number;
  /** robots hold fire while it runs (default true) */
  grace?: boolean;
  /** a real hit hands control straight back (default true) */
  breakOnDamage?: boolean;
  /** still worth playing? checked as the moment is about to start; false drops it ('cancelled') */
  valid?: () => boolean;
  /** the moment has started (camera taken) */
  onStart?: () => void;
  /** control is back. Put the scene's end state here: a skip must still leave the world as the moment would have. */
  onEnd?: (reason: EndReason) => void;
  /** names the moment (dev, debugging) */
  id?: string;
}

/** what the director needs from the game */
export interface GuideHost {
  /** the player's eye, world space */
  eye(): Vec3;
  /** the player's current view */
  view(): { yaw: number; pitch: number };
  alive(): boolean;
  /** queue the moment's lines with the dialogue director, tagged with `group` */
  say(group: string, lines: readonly GuideLine[]): void;
  /** how many of the group's lines are still queued or playing */
  pending(group: string): number;
  /** drop the group's queued lines and cut the one playing */
  cut(group: string): void;
  /** presentation cues: the bars start in, a skip went through, control returned */
  cue?(kind: 'in' | 'skip' | 'out', m: GuideHandle | null): void;
}

/** this frame's player input, as the director sees it */
export interface GuideInput {
  /** mouse look this frame, radians, already scaled by sensitivity (+yaw = turn left, +pitch = look up) */
  dYaw: number;
  dPitch: number;
  /** is the skip key (Space) held? */
  skip: boolean;
}

/** what the game draws this frame */
export interface GuideFrame {
  /** the moment owns the camera and the player's movement */
  owns: boolean;
  /** the view to show while it owns the camera */
  yaw: number; pitch: number;
  /** extra camera roll (banking into the turn), radians */
  roll: number;
  /** letterbox, 0 (gone) to 1 (fully in), eased */
  bars: number;
  /** gameplay HUD visibility, 1 = shown */
  hud: number;
  /** field-of-view narrowing as a fraction (0 = none) */
  zoom: number;
  /** extra vignette, 0..1 */
  focus: number;
  /** how far the weapon is lowered out of view, 0..1 */
  lower: number;
  /** multiplier on mouse look: 0 while owned, ramping back to 1 after */
  lookScale: number;
  /** robots hold fire */
  grace: boolean;
  skip: { show: number; fill: number; held: boolean; done: boolean };
  /** the moment's own camera, while it has cut away from the player */
  shot: Shot | null;
  /** black over the picture, 0..1: the blink either side of a cut */
  dip: number;
  /** the active moment's id */
  id: string | null;
}

/** a scripted stretch, not a camera moment, that the player may hold Space to skip (Level 1's cold open) */
export interface SkippableSequence {
  readonly id: string;
  /** still running? once false it is dropped, its prompt easing away */
  live(): boolean;
  /** settle the stretch's end state at once */
  skip(): void;
}

export interface GuideHandle {
  readonly id: string;
  /** queued (waiting its turn), active (has the camera), ended (control is back; the bars may still be sliding out) */
  readonly state: 'queued' | 'active' | 'ended';
  readonly reason: EndReason | null;
  /** end it now (or drop it if it hasn't started): its lines are cut, onEnd('cancelled') */
  cancel(): void;
}

// ------------------------------------------------------------------ maths
const TAU = Math.PI * 2;
/** an angle wrapped to (-π, π] */
export const wrap = (a: number) => { const r = (((a + Math.PI) % TAU) + TAU) % TAU - Math.PI; return r === -Math.PI ? Math.PI : r; };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** minimum-jerk profile: zero speed and zero acceleration at both ends */
export const minJerk = (u: number) => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
/** A crane move's progress after `t` seconds: starts from rest, never quite stops, so a shot outlasts any line. */
export const craneCurve = (t: number, settle: number) => { const u = Math.max(0, t) / settle; return 1 - Math.exp(-u) * (1 + u); };
/** A slow camera move from one framing to another, `t` seconds in. */
export function crane(from: Shot, to: Shot, t: number, settle: number): Shot {
  const k = craneCurve(t, settle), mix = (a: Vec3, b: Vec3) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
  return { eye: mix(from.eye, to.eye), at: mix(from.at, to.at) };
}
/** One unbroken camera move through framings at set times: it leaves the first from rest, never stops between, settles on the last. */
export function sweep(keys: readonly (Shot & { t: number })[], t: number): Shot {
  const last = keys.length - 1;
  if (t <= keys[0]!.t) return keys[0]!;
  if (t >= keys[last]!.t) return keys[last]!;
  const i = keys.findIndex((k) => k.t > t) - 1, a = keys[i]!, b = keys[i + 1]!, h = b.t - a.t, u = (t - a.t) / h, v = 1 - u;
  const curve = (of: (k: Shot) => number) => {
    const slope = (j: number) => (j === 0 || j === last ? 0 : (of(keys[j + 1]!) - of(keys[j - 1]!)) / (keys[j + 1]!.t - keys[j - 1]!.t));
    return v * v * (1 + 2 * u) * of(a) + u * u * (3 - 2 * u) * of(b) + h * u * v * (v * slope(i) - u * slope(i + 1));
  };
  const point = (of: (k: Shot) => Vec3) => ({ x: curve((k) => of(k).x), y: curve((k) => of(k).y), z: curve((k) => of(k).z) });
  return { eye: point((k) => k.eye), at: point((k) => k.at) };
}
export const easeOutCubic = (u: number) => 1 - Math.pow(1 - clamp01(u), 3);
export const easeInOutCubic = (u: number) => { u = clamp01(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
/** yaw / pitch that look from `eye` at `p` (matches Player.forward: yaw 0 looks down -z, +yaw turns left) */
export function aimAt(eye: Vec3, p: Vec3) {
  const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z;
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}
/** how long a turn through `angle` radians takes */
export function turnTime(angle: number) {
  const G = T.guided;
  return Math.min(G.turnMax, Math.max(G.turnMin, G.turnBase + Math.abs(angle) * G.turnPerRad));
}
/** progress of the yaw and the (trailing) pitch at turn progress u */
export function turnCurve(u: number) {
  const G = T.guided, warp = (x: number) => minJerk(Math.pow(clamp01(x), G.turnBias));
  return { yaw: warp(u), pitch: warp((u - G.pitchLag) / (1 - G.pitchLag)) };
}
/** each letterbox bar's height as a fraction of the screen's, framing it to T.guided.barsAspect */
export function barFraction(width: number, height: number) {
  const G = T.guided;
  return Math.max(G.barsMin, (1 - width / height / G.barsAspect) / 2);
}
const softLimit = (x: number, lim: number) => lim * Math.tanh(x / lim);

// ------------------------------------------------------------------ one moment
class Moment implements GuideHandle {
  state: 'queued' | 'active' | 'ended' = 'queued';
  reason: EndReason | null = null;
  phase: 'turn' | 'hold' | 'out' = 'turn';
  readonly group: string;
  t = 0; dur = 1; yaw0 = 0; pitch0 = 0;
  /** the guided view without the leash; its spring velocity during the hold */
  yaw = 0; pitch = 0; vYaw = 0; vPitch = 0;
  /** the view shown (with the leash) */
  outYaw = 0; outPitch = 0;
  leashY = 0; leashP = 0; idle = 0;
  said = false; holdT = 0; quietT = 0; hurt = 0;
  barsFrom = 0; zoomFrom = 0;
  outT = 0; outDur = 1; outBars = 0; outZoom = 0; outShow = 0;
  fill = 0; armed = false; skipped = false;
  /** it ended while cut away, so the picture has to cut back */
  cutBack = false;
  constructor(readonly id: string, readonly opts: GuideOpts, private guide: Guide) { this.group = 'guide:' + id; }
  cancel() { this.guide.cancel(this); }
  get lineCount() { return this.opts.lines?.length ?? 0; }
}

// ------------------------------------------------------------------ the director
export class Guide {
  private queue: Moment[] = [];
  private current: Moment | null = null;
  private n = 0;
  private zoomK = 0;
  /** scenes whose moment was interrupted by a hit: their lines are still playing on */
  private trailing = new Set<string>();
  /** a stretch outside any moment the player may skip, and its prompt */
  private seq: { s: SkippableSequence; t: number; fill: number; armed: boolean; done: boolean; out: number } | null = null;
  readonly frame: GuideFrame = { owns: false, yaw: 0, pitch: 0, roll: 0, bars: 0, hud: 1, zoom: 0, focus: 0, lower: 0, lookScale: 1, grace: false, skip: { show: 0, fill: 0, held: false, done: false }, shot: null, dip: 0, id: null };

  constructor(private host: GuideHost) {}

  /** take the camera for a moment (it waits its turn behind any moment already running) */
  start(opts: GuideOpts): GuideHandle {
    const m = new Moment(opts.id ?? `m${++this.n}`, opts, this);
    this.queue.push(m);
    return m;
  }
  /** offer the hold-to-skip prompt over a scripted stretch (null withdraws it). A key held already has to be let go. */
  offerSkip(s: SkippableSequence | null, input?: { skip: boolean }) {
    this.seq = s ? { s, t: 0, fill: 0, armed: !input?.skip, done: false, out: -1 } : null;
  }
  /** the stretch on offer, if it is still skippable */
  get offered(): string | null { return this.seq && this.seq.out < 0 ? this.seq.s.id : null; }
  /** a moment is running or waiting */
  get busy() { return !!this.queue.length || (!!this.current && this.current.phase !== 'out'); }
  /** the moment holding the camera, if any */
  get active(): GuideHandle | null { return this.current && this.current.phase !== 'out' ? this.current : null; }

  /** the player took damage (after armour): a real hit breaks the moment */
  hurt(amount: number) {
    const m = this.current;
    if (!m || m.phase === 'out' || m.opts.breakOnDamage === false) return;
    m.hurt += amount;
    if (m.hurt >= T.guided.breakDamage) this.end(m, 'interrupted');
  }

  cancel(h: GuideHandle) {
    const m = h as Moment;
    if (m.state === 'queued') { this.queue = this.queue.filter((x) => x !== m); m.state = 'ended'; m.reason = 'cancelled'; m.opts.onEnd?.('cancelled'); return; }
    if (m === this.current && m.phase !== 'out') this.end(m, 'cancelled');
  }
  /** end everything with its callbacks (a scripted reset) */
  cancelAll() { for (const m of [...this.queue]) this.cancel(m); if (this.current) this.cancel(this.current); }
  /** forget everything at once, no callbacks, no animation (the level is being torn down) */
  clear() {
    for (const m of this.queue) { m.state = 'ended'; m.reason = 'cancelled'; }
    if (this.current && this.current.state !== 'ended') { this.current.state = 'ended'; this.current.reason = 'cancelled'; }
    this.queue = []; this.current = null; this.zoomK = 0; this.trailing.clear(); this.seq = null;
    Object.assign(this.frame, { owns: false, roll: 0, bars: 0, hud: 1, zoom: 0, focus: 0, lower: 0, lookScale: 1, grace: false, shot: null, dip: 0, id: null });
    Object.assign(this.frame.skip, { show: 0, fill: 0, held: false, done: false });
  }

  /** advance by `dt` real seconds (the camera never runs in slow motion) and return what to draw */
  update(dt: number, input: GuideInput): GuideFrame {
    const G = T.guided, f = this.frame;
    let m = this.current;
    // an interrupted moment's lines play on over the fight, but never over a death and respawn
    if (this.trailing.size) for (const grp of this.trailing) if (!this.host.alive() || !this.host.pending(grp)) { if (!this.host.alive()) this.host.cut(grp); this.trailing.delete(grp); }
    // 1. the moment holding the camera
    if (m && m.phase !== 'out') {
      m.t += dt;
      if (!this.host.alive()) this.end(m, 'died');
      else this.drive(m, dt, input);
    }
    // 2. the one handing it back
    if (m && m.phase === 'out') { m.outT += dt; if (m.outT >= m.outDur) this.current = m = null; }
    // 3. the next in line: straight on from the last (bars stay up), or from free play
    if ((!m || m.phase === 'out') && this.queue.length && this.host.alive()) m = this.begin(input) ?? m;

    // 4. what to draw
    const owns = !!m && m.phase !== 'out';
    const was = { yaw: f.yaw, owns: f.owns };
    let bars = 0, show = 0;
    if (m && owns) {
      const span = Math.max(0.01, G.barsIn * (1 - m.barsFrom));
      bars = m.barsFrom + (1 - m.barsFrom) * easeOutCubic(m.t / span);
      this.zoomK = m.zoomFrom + (1 - m.zoomFrom) * minJerk(Math.max(0, m.t - m.dur * 0.5) / G.zoomIn);
      show = m.opts.skippable === false ? 0 : minJerk((m.t - G.promptDelay) / 0.3);
      f.yaw = m.outYaw; f.pitch = m.outPitch;
    } else if (m) {
      const k = m.outT / m.outDur;
      bars = m.outBars * (1 - easeInOutCubic(k));
      this.zoomK = m.outZoom * (1 - minJerk(k));
      show = m.outShow * (1 - easeOutCubic(m.outT / 0.25));
    } else this.zoomK = 0;
    f.owns = owns; f.bars = bars; f.id = m?.id ?? null;
    f.hud = clamp01(1 - bars * 1.6);
    f.zoom = this.zoomK * (m?.opts.zoom ?? (m?.opts.camera ? 0 : G.zoom));
    // a moment with its own camera: black for a blink either side of the cut
    const away = !!m?.opts.camera && m.phase === 'hold';
    f.shot = away ? m!.opts.camera!() : null;
    f.dip = !m?.opts.camera ? 0 : m.phase === 'turn' ? clamp01(1 - (m.dur - m.t) / G.cutOut)
      : 1 - clamp01((away ? m.holdT : m.cutBack ? m.outT : G.cutIn) / G.cutIn);
    f.focus = bars;
    f.lower = minJerk(bars * 1.25);
    f.grace = owns && m!.opts.grace !== false;
    f.lookScale = owns ? 0 : m ? minJerk(m.outT / G.handover) : Math.min(1, f.lookScale + dt / G.handover);
    // bank into the turn
    const rate = owns && was.owns && dt > 0 ? wrap(f.yaw - was.yaw) / dt : 0;
    const lean = Math.max(-G.maxLean, Math.min(G.maxLean, rate * G.lean));
    f.roll += (lean - f.roll) * (1 - Math.exp(-dt * 10));
    if (Math.abs(f.roll) < 1e-5) f.roll = 0;
    f.skip.show = show; f.skip.fill = m ? m.fill : 0; f.skip.held = owns && m!.armed && input.skip; f.skip.done = !!m?.skipped;
    if (!m && this.seq) this.driveSeq(dt, input);
    return f;
  }

  /** the hold-to-skip prompt over a scripted stretch: the moment's rules, without the camera */
  private driveSeq(dt: number, input: GuideInput) {
    const G = T.guided, q = this.seq!, f = this.frame;
    if (q.out < 0 && (!q.s.live() || !this.host.alive())) q.out = 0; // it ended by itself: the prompt just eases away
    if (q.out >= 0) {
      q.out += dt;
      f.skip.show = Math.max(0, 1 - easeOutCubic(q.out / 0.25)) * minJerk((q.t - G.promptDelay) / 0.3);
      f.skip.fill = q.fill; f.skip.held = false; f.skip.done = q.done;
      if (q.out >= 0.25) this.seq = null;
      return;
    }
    q.t += dt;
    if (!input.skip) q.armed = true;
    if (q.armed && input.skip) q.fill = Math.min(1, q.fill + dt / G.skipHold);
    else q.fill = Math.max(0, q.fill - dt / G.skipDrain);
    f.skip.show = minJerk((q.t - G.promptDelay) / 0.3); f.skip.fill = q.fill; f.skip.held = q.armed && input.skip; f.skip.done = false;
    if (q.fill >= 1) {
      q.done = true; q.out = 0;
      this.host.cue?.('skip', null);
      q.s.skip();
    }
  }

  private begin(input: GuideInput): Moment | null {
    const f = this.frame, prev = this.current;
    while (this.queue.length) {
      const m = this.queue.shift()!;
      if (m.opts.valid && !m.opts.valid()) { m.state = 'ended'; m.reason = 'cancelled'; m.opts.onEnd?.('cancelled'); continue; }
      // straight on from a moment that just ended: start from what is on screen now (the bars, the zoom, the view)
      const v = f.owns ? { yaw: f.yaw, pitch: f.pitch } : this.host.view();
      m.state = 'active'; m.phase = 'turn'; m.t = 0;
      m.yaw0 = m.yaw = m.outYaw = v.yaw; m.pitch0 = m.pitch = m.outPitch = v.pitch;
      const a = aimAt(this.host.eye(), this.aim(m));
      m.dur = m.opts.camera ? T.guided.cutAfter : m.opts.turn ?? turnTime(Math.hypot(wrap(a.yaw - v.yaw), a.pitch - v.pitch));
      m.barsFrom = f.bars; m.zoomFrom = this.zoomK;
      m.armed = !input.skip;
      if (prev && prev.phase === 'out') prev.outT = prev.outDur;
      this.current = m;
      if (m.barsFrom < 0.05) this.host.cue?.('in', m);
      m.opts.onStart?.();
      return m;
    }
    return null;
  }

  private aim(m: Moment): Vec3 { const t = m.opts.target; return typeof t === 'function' ? t() : t; }

  /** turn, hold, leash and skip for the moment holding the camera */
  private drive(m: Moment, dt: number, input: GuideInput) {
    const G = T.guided;
    // with a camera of its own, the player's view stays where they left it
    const a = m.opts.camera ? { yaw: m.yaw0, pitch: m.pitch0 } : aimAt(this.host.eye(), this.aim(m));
    if (m.phase === 'turn') {
      const u = Math.min(1, m.t / m.dur), c = turnCurve(u);
      // re-aimed every frame, so a target that moves during the turn is still where the turn lands
      m.yaw = m.yaw0 + wrap(a.yaw - m.yaw0) * c.yaw;
      m.pitch = m.pitch0 + (a.pitch - m.pitch0) * c.pitch;
      if (!m.said && u >= G.lineAt) this.say(m);
      if (u >= 1) { m.phase = 'hold'; m.holdT = 0; m.vYaw = m.vPitch = 0; this.say(m); }
    } else {
      // keep a moving target framed: critically damped, so it never overshoots
      const w = G.track;
      m.vYaw += (w * w * wrap(a.yaw - m.yaw) - 2 * w * m.vYaw) * dt; m.yaw += m.vYaw * dt;
      m.vPitch += (w * w * (a.pitch - m.pitch) - 2 * w * m.vPitch) * dt; m.pitch += m.vPitch * dt;
      m.holdT += dt;
      if (m.lineCount) m.quietT = this.host.pending(m.group) > 0 ? 0 : m.quietT + dt;
      const min = m.opts.hold ?? (m.lineCount ? G.minHold : G.hold);
      const done = m.holdT >= min && (!m.lineCount || m.quietT >= (m.opts.linger ?? G.linger));
      if (done || m.holdT >= (m.opts.maxHold ?? G.maxHold)) { this.end(m, 'done'); return; }
    }
    // the leash
    if (!m.opts.camera && (input.dYaw || input.dPitch)) {
      m.leashY = Math.max(-3 * G.leashYaw, Math.min(3 * G.leashYaw, m.leashY + input.dYaw * G.leashGain));
      m.leashP = Math.max(-3 * G.leashPitch, Math.min(3 * G.leashPitch, m.leashP + input.dPitch * G.leashGain));
      m.idle = 0;
    } else if ((m.idle += dt) > G.leashHold) { const k = Math.exp(-dt / G.leashReturn); m.leashY *= k; m.leashP *= k; }
    m.outYaw = m.yaw + softLimit(m.leashY, G.leashYaw);
    m.outPitch = Math.max(-1.5, Math.min(1.5, m.pitch + softLimit(m.leashP, G.leashPitch)));
    // hold to skip (a key held from before the moment only counts once it has been let go)
    if (!input.skip) m.armed = true;
    if (m.opts.skippable !== false && m.armed && input.skip) m.fill = Math.min(1, m.fill + dt / G.skipHold);
    else m.fill = Math.max(0, m.fill - dt / G.skipDrain);
    if (m.fill >= 1) { m.skipped = true; this.end(m, 'skipped'); }
  }

  private say(m: Moment) {
    if (m.said) return;
    m.said = true;
    if (m.lineCount) this.host.say(m.group, m.opts.lines!);
  }

  /** control comes back now; the bars and zoom ease out behind it */
  private end(m: Moment, reason: EndReason) {
    if (m.phase === 'out' || m.state === 'ended') return;
    const G = T.guided, f = this.frame;
    // lines that only made sense on screen go with it; after a hit they play on over the fight
    if (reason !== 'done' && reason !== 'interrupted') this.host.cut(m.group);
    if (reason === 'interrupted' && m.lineCount) this.trailing.add(m.group);
    m.cutBack = !!m.opts.camera && m.phase === 'hold';
    m.phase = 'out'; m.outT = 0; m.outDur = reason === 'done' ? G.barsOut : G.barsOutFast;
    m.outBars = f.bars; m.outZoom = this.zoomK; m.outShow = f.skip.show;
    m.state = 'ended'; m.reason = reason;
    if (reason === 'skipped') this.host.cue?.('skip', m);
    this.host.cue?.('out', m);
    m.opts.onEnd?.(reason);
  }
}
