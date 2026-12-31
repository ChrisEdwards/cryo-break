// How the Harvester travels on a rail: hand over hand, the way an ape does it (docs/level-2/robots.md, *How it swings*).
//   One front hand carries it. The body hangs in line with that arm and swings through under it, fastest at the bottom,
//   while the shoulders turn round the arm and throw the other hand forward. Both hold for a moment, then the back one
//   lets go. The rear arms are its legs: long on the way down, tucked on the way up, always a little late.
import * as THREE from 'three';
import { HARVESTER } from '../render/robots-harvester';
import { T } from '../tuning';
import { handTurn, type HarvesterBody } from './harvester-body';

type V = THREE.Vector3;
type Q = THREE.Quaternion;
const K = T.harvester, M = T.motion.harvester;
const UP = new THREE.Vector3(0, 1, 0), C = HARVESTER.center;
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { clamp, lerp, smoothstep: smooth, smootherstep: smoother } = THREE.MathUtils;

/** A hand's hold on the world: where, and turned how. */
export interface Hold { at: V; turn: Q }
/** Where one hand is to be shown, in the world. */
export interface HandPose extends Hold { open: number; pole: V; slack: number }

/** Where the root is, `t` of the way round the arc from under `a` to under `b`. The arc's centre is the hand between them. */
export function swingBody(a: V, b: V, t: number) {
  const half = Math.hypot(b.x - a.x, b.z - a.z) / 2, angle = Math.atan(half / K.hang), phase = angle * (2 * t - 1);
  const p = a.clone().lerp(b, half > 0.001 ? 0.5 + Math.sin(phase) / (2 * Math.sin(angle)) : t);
  p.y -= C + Math.hypot(K.hang, half) * Math.cos(phase);
  return p;
}

export interface Stride { from: V; to: V; dir: V; climb: boolean; time: number; /** s to turn on its arm and reach, before it sets off from a standstill */ reach: number; /** speed at its two ends over its mean */ ends: [number, number] }
export function makeStride(from: V, to: V, speed: number, still: [boolean, boolean], turn = 0): Stride {
  const climb = Math.abs(to.y - from.y) > 0.02, dir = to.clone().sub(from), length = dir.length();
  const ends = still.map((s) => (climb ? 1 : s ? 0.2 : 0.62)) as [number, number];
  return { from, to, dir: dir.normalize(), climb, ends, reach: K.reachTime + 0.36 * turn / Math.PI, time: Math.max(0.05, length / speed * (climb ? 1 : 1 + 0.16 * (+still[0] + +still[1]))) };
}
/** How far along its arc a stride is: slow at the handovers, fastest at the bottom, as a pendulum is. */
export function strideAt({ ends: [m0, m1] }: Stride, u: number) {
  const u2 = u * u, u3 = u2 * u;
  return (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) + (u3 - u2) * m1;
}

/** Which way the free elbow points through a throw: out, up behind, back, down in front, out again. One steady roll, so it
 *  never has to jump from one side of the arm to the other. x is outward. */
const ELBOW: [number, V][] = [[0, vec(1, -0.2, 0.3)], [0.25, vec(1, 0.5, 0.5)], [0.5, vec(0.9, 0, 0.9)], [0.74, vec(1, -0.9, 0.1)], [1, vec(1, -0.2, 0.3)]];
function elbow(go: number, side: number, out: V) {
  const n = ELBOW.findIndex(([t], i) => i > 0 && go <= t), [t0, a] = ELBOW[n - 1], [t1, b] = ELBOW[n];
  out.lerpVectors(a, b, smooth(go, t0, t1)); out.x *= side;
  return out;
}

/** A limb nobody is steering: it follows its place late, swings past, and settles. */
class Dangle {
  readonly pos = vec(); private vel = vec(); live = false;
  set(p: V, dt: number) { if (this.live && dt > 0) this.vel.copy(p).sub(this.pos).divideScalar(dt).clampLength(0, 14); this.pos.copy(p); this.live = true; }
  to(goal: V, rate: number, damping: number, dt: number) {
    if (!this.live || this.pos.distanceTo(goal) > 4) { this.pos.copy(goal); this.vel.set(0, 0, 0); this.live = true; }
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vel.addScaledVector(goal.clone().sub(this.pos), rate * rate * h).multiplyScalar(1 / (1 + 2 * damping * rate * h));
      this.pos.addScaledVector(this.vel, h);
    }
    return this.pos;
  }
}

export interface RailView {
  pos: V; yaw: number; dt: number;
  /** seconds into the stride; below 0 the free hand is still reaching for its first hold */
  phase: number;
  /** about to let go and drop on you, 0 to 1 */
  gather: number;
  /** the floor under it, when that is near enough to matter */
  floor: number;
}

export class HarvesterSwing {
  readonly hands: HandPose[] = [0, 1, 2, 3].map(() => ({ at: vec(), turn: new THREE.Quaternion(), open: 0, pole: vec(0, 1, 0), slack: 0 }));
  /** The front hand that carries it: 0 left, 1 right. */
  support = 1;
  stride: Stride | null = null;
  private holds: Hold[] = [0, 1].map(() => ({ at: vec(), turn: new THREE.Quaternion() }));
  private goal: Hold = { at: vec(), turn: new THREE.Quaternion() };
  private limbs = [new Dangle(), new Dangle(), new Dangle(), new Dangle()];
  private idle = 0;
  private aft = 0;
  private started = true;
  private lean = { pitch: 0, roll: 0, yaw: 0, sag: 0, sagSpeed: 0, rock: 0, rockSpeed: 0, side: 0 };
  /** The lowest and highest a hand may hold on the upright it is climbing. */
  private post = { low: -Infinity, high: Infinity };

  constructor(private body: HarvesterBody) {}

  /** Hang at rest from one hand. */
  hang(hold: Hold) {
    this.stride = null; this.started = true; this.idle = 0;
    this.holds[this.support] = hold;
    // whatever the chest was doing before, it goes on from there
    const { rotation: r } = this.body.rig.torso, { x, y, z } = this.body.shift;
    Object.assign(this.lean, { pitch: r.x, roll: r.z, yaw: r.y, side: x, sag: y, sagSpeed: 0, rock: 0, rockSpeed: 0 });
    this.aft = z;
  }
  static hold(at: V, along: V): Hold { return { at: at.clone(), turn: handTurn(UP, along) }; }

  /** Set off. `catchAt` is where the hand that lets go is to hold at the end: the next stride's middle, or somewhere to rest. */
  begin(stride: Stride, catchAt: Hold, rested: boolean, post = { low: -Infinity, high: Infinity }) {
    this.stride = stride; this.goal = catchAt; this.post = post;
    // From a standstill the free hand must reach the first hold before it can take over. In full swing it already has.
    this.started = !rested;
    const free = 1 - this.support;
    if (rested) { this.holds[free] = { at: this.limbs[free].pos.clone(), turn: this.hands[free].turn.clone() }; }
  }
  get pivot() { return this.stride!.from.clone().lerp(this.stride!.to, 0.5); }

  /** The hand that was free has caught. It carries the body from here. */
  arrive(rest: boolean) {
    if (this.stride && !this.stride.climb) {
      this.support = 1 - this.support;
      this.holds[this.support] = this.goal;
      this.lean.rockSpeed = rest ? 1.7 : 0;
    }
    this.started = true; this.idle = 0; this.stride = null;
  }

  pose(view: RailView) {
    const { dt, phase, yaw } = view, st = this.stride, L = this.lean, ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const face = vec(-Math.sin(yaw), 0, -Math.cos(yaw));
    const u = st ? clamp(phase / st.time, 0, 1) : 0, reaching = st && phase < 0;
    // the hand that has just taken hold carries it; the other one becomes free
    if (st && !st.climb && !reaching && !this.started) {
      this.started = true;
      const free = 1 - this.support;
      if (this.holds[free].at.distanceTo(this.pivot) > 0.02) this.holds[free] = HarvesterSwing.hold(this.pivot, st.dir);
      this.support = free;
    }
    const s = this.support ? 1 : -1;
    this.idle += dt;

    // ---- the chest hangs in line with the arm that holds it
    let pitch = 0, roll = 0, turn = 0, side = 0, sag = 0, aft = 0;
    if (st?.climb) {
      const beat = Math.sin((view.pos.y / M.climbStep) * Math.PI * 2);
      // Belly to the post and upright, hauling itself up by one shoulder and then the other.
      pitch = 0.98; roll = 0.2 * beat; turn = 0.16 * beat; aft = K.aside; sag = 0.3 - 0.5 * Math.abs(beat);
    } else if (st) {
      const along = face.dot(st.dir), angle = Math.atan(st.from.distanceTo(st.to) / 2 / K.hang);
      if (reaching) {
        // lean back and look along the rail before letting go
        const ready = smooth(phase, -st.reach, 0);
        pitch = lerp(0.24, -angle * M.follow, ready) * along; roll = s * 0.26; turn = -s * M.twist * ready; aft = 0.16 * Math.sin(ready * Math.PI);
      } else {
        const swung = strideAt(st, u) * 2 - 1;
        pitch = swung * angle * M.follow * along; roll = s * M.tilt * Math.sin(u * Math.PI); turn = s * M.twist * Math.cos(u * Math.PI);
        side = -s * 0.1 * Math.sin(u * Math.PI); sag = Math.sin(u * Math.PI);
      }
    } else {
      // Waiting, it hangs from one hand and turns slowly on that arm. What is left of the swing dies away.
      const w = Math.sqrt(K.gravity / K.hang), n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) { L.rockSpeed += (-w * w * L.rock - 1.1 * L.rockSpeed) * h; L.rock += L.rockSpeed * h; }
      const calm = 1 - view.gather;
      pitch = L.rock * 0.8 - 0.3 * view.gather; roll = s * 0.3 * calm; side = -s * 0.1 * calm;
      turn = (0.42 * Math.sin(this.idle * 0.55) + 0.16 * Math.sin(this.idle * 1.27)) * calm * smooth(this.idle, 0, 1.4);
      aft = -L.rock * 0.9; sag = 0.35 - 0.9 * view.gather;
    }
    const f = ease(M.settle);
    L.pitch += (pitch - L.pitch) * f; L.roll += (roll - L.roll) * f; L.yaw += (turn - L.yaw) * f; L.side += (side - L.side) * f;
    this.aft += (aft - this.aft) * f;
    // the arms and the rail give a little under the load, and spring back
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { L.sagSpeed += (-(L.sag + M.give * sag) * 260 - L.sagSpeed * 11) * h; L.sag += L.sagSpeed * h; }
    this.body.chest(L.pitch, L.roll, vec(L.side, L.sag, this.aft), L.yaw);

    const out = (p: V) => p.applyMatrix4(this.body.rig.torso.matrix).applyAxisAngle(UP, yaw).add(view.pos);
    const at = (x: number, y: number, z: number) => out(vec(x, C + y, z));
    const shoulder = (i: number) => { const { side: a, fore: b } = this.body.rig.arms[i], [x, y, z] = HARVESTER.shoulder; return at(a * x, y, b * z); };
    const limp = (i: number, p: V) => handTurn(p.clone().sub(shoulder(i)).normalize().addScaledVector(UP, -0.5), face);
    if (st?.climb) { this.climb(view, face, at, limp); return; }

    // ---- the two hands
    const held = this.hands[this.support], hold = this.holds[this.support], loose = 1 - this.support, a = loose ? 1 : -1, hand = this.hands[loose];
    held.at.copy(hold.at); held.turn.copy(hold.turn); held.open = 0; held.pole.set(s, -0.2, 0.3);
    held.slack += ((st && !reaching ? 0.34 * (1 - Math.sin(u * Math.PI)) : 0.05) - held.slack) * ease(12);
    this.limbs[this.support].set(held.at, dt);
    if (st) {
      const from = this.holds[loose], to = reaching ? HarvesterSwing.hold(this.pivot, st.dir) : this.goal;
      const t = reaching ? clamp(1 + phase / st.reach, 0, 1) : u, letGo = reaching ? 0 : 0.07, caught = 0.92;
      // The faster it goes, the closer and higher the arm comes through.
      const haste = clamp((st.from.distanceTo(st.to) / st.time - K.strollSpeed) / (K.swingSpeed - K.strollSpeed), 0, 1);
      const go = smooth(t, letGo, caught), mid = reaching ? at(a * 0.95, 0.35, -1.25) : at(a * 1.25, lerp(-0.92, -0.7, haste), -0.2);
      // Down off the rail, close past the body, and up at the next hold from below.
      const bend = mid.multiplyScalar(2).addScaledVector(from.at, -0.5).addScaledVector(to.at, -0.5);
      hand.at.copy(from.at).multiplyScalar((1 - go) ** 2).addScaledVector(bend, 2 * go * (1 - go)).addScaledVector(to.at, go * go);
      // An arm can't fold up into its own shoulder: the hand goes round it.
      const joint = shoulder(loose), clear = hand.at.clone().sub(joint), d = clear.length();
      if (d < 1.2) hand.at.copy(joint).addScaledVector(clear.divideScalar(d || 1), 0.85 + 0.35 * (d / 1.2) ** 2);
      const air = limp(loose, hand.at);
      if (go < 0.5) hand.turn.copy(from.turn).slerp(air, smooth(go, 0.02, 0.3)); else hand.turn.copy(air).slerp(to.turn, smooth(go, 0.55, 0.92));
      hand.open = smooth(t, letGo * 0.3, letGo + 0.02) * (1 - smooth(t, caught - 0.02, caught + 0.07));
      hand.pole.lerp(reaching ? vec(a, -0.3, 0.3) : elbow(go, a, vec()), reaching ? ease(14) : 1);
      hand.slack += (0 - hand.slack) * ease(12);
      this.limbs[loose].set(hand.at, dt);
    } else if (this.limbs[loose].live && (view.gather > 0 || this.idle < 0.12)) {
      // both still hold
      hand.at.copy(this.limbs[loose].pos); 
    } else {
      hand.at.copy(this.limbs[loose].to(at(a * 0.66, -0.95 + 0.1 * Math.sin(this.idle * 0.9), -0.5), 6.5, 0.34, dt));
      hand.turn.slerp(limp(loose, hand.at), ease(8)); hand.open += (0.35 - hand.open) * ease(8);
      hand.pole.lerp(vec(a, 0, 0.9), ease(8)); hand.slack += (0 - hand.slack) * ease(12);
    }

    // ---- the rear arms, hanging like legs
    for (const i of [2, 3]) {
      const b = i === 3 ? 1 : -1, off = b === s ? 0.09 : 0; // the two sides never move as one
      let tuck = 0.32 + 0.1 * Math.sin(this.idle * 0.8 + i);
      if (st) tuck = reaching ? 0.75 : u < 0.42 + off ? 0.75 * (1 - smooth(u, 0, 0.34 + off)) : smooth(u, 0.42 + off, 0.95);
      tuck = Math.max(tuck, view.gather);
      const p = at(b * lerp(0.4, 0.74, tuck), lerp(-1.62, -0.62, tuck), lerp(0.72, 0.28, tuck));
      this.leg(i, p, view, limp, tuck);
    }
  }

  private leg(i: number, goal: V, view: RailView, limp: (i: number, p: V) => Q, tuck: number) {
    const hand = this.hands[i], b = i === 3 ? 1 : -1;
    goal.y = Math.max(goal.y, view.floor + 0.16);
    hand.at.copy(this.limbs[i].to(goal, 10, 0.42, view.dt)); hand.at.y = Math.max(hand.at.y, view.floor + 0.14);
    hand.turn.slerp(limp(i, hand.at), 1 - Math.exp(-14 * view.dt));
    hand.open = 0.3; hand.pole.set(b * 0.75, 0.45, 0.75); hand.slack = 0;
  }

  /** Up or down an upright, opposite hand and foot together. A hand's place depends only on height, so what holds never slides. */
  private climb(view: RailView, face: V, at: (x: number, y: number, z: number) => V, limp: (i: number, p: V) => Q) {
    const S = M.climbStep, { from } = this.stride!;
    for (const i of [0, 1, 2, 3]) {
      const a = i % 2 ? 1 : -1, x = view.pos.y / S + (i === 0 || i === 3 ? 0 : 0.5), n = Math.floor(x), go = smoother(x - n, 0.52, 1);
      const y = S * (n + go - (i === 0 || i === 3 ? 0 : 0.5)) + C + (i < 2 ? 2.3 : -0.3), hand = this.hands[i];
      if (y < this.post.low) { this.leg(i, at(a * 0.7, -0.7, 0.2), view, limp, 0.8); continue; }
      const off = Math.sin(go * Math.PI);
      hand.at.set(from.x, Math.min(y, this.post.high), from.z).addScaledVector(face, -off * 0.24);
      hand.at.x += Math.cos(view.yaw) * a * off * 0.14; hand.at.z -= Math.sin(view.yaw) * a * off * 0.14;
      hand.turn.copy(handTurn(face, UP)); hand.open = off; hand.slack = 0.12;
      hand.pole.set(a, i < 2 ? -0.45 : 0.75, i < 2 ? 0.35 : 0.1);
      this.limbs[i].set(hand.at, view.dt);
    }
    this.holds[0] = { at: this.hands[0].at.clone(), turn: this.hands[0].turn.clone() }; this.holds[1] = { at: this.hands[1].at.clone(), turn: this.hands[1].turn.clone() };
  }
}
