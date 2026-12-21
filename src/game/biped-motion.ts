import { MathUtils, Quaternion, Vector3 } from 'three';
import type { BipedRig } from '../render/robots';
import { T } from '../tuning';

const K = T.motion.biped;
const up = new Vector3(0, 1, 0);
const { clamp, smoothstep } = MathUtils;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
class Foot {
  anchor = new Vector3();
  from = new Vector3();
  goal = new Vector3();
  local = new Vector3();
  destination = new Vector3();
  heading = 0;
  yaw = 0;
  startYaw = 0;
  pitch = 0;
  constructor(readonly x: number) {}
}

export type BipedAction = 'walk' | 'windup' | 'charge' | 'slam' | 'recover' | 'stunned';

/** Shared by B-7, Prime and Torch. Contacts are in metres, IK in unscaled hip space. */
export class BipedMotion {
  private feet: Foot[];
  private last = new Vector3();
  private delta = new Vector3();
  private orientation = new Quaternion();
  private lastYaw = 0;
  private ready = false;
  private moving = -1;
  private next = 0;
  private phase = 0;
  private duration = 0;
  private load = 0;
  private impact = 0;
  private catch = 0;
  private drive = 0;
  private shift = 0;
  private sweep = 0;
  private height = 0.98;
  private clock = 0;

  constructor(private rig: BipedRig, private scale: number) {
    this.feet = rig.legs.map(leg => new Foot(leg.position.x));
  }

  reset() { this.ready = false; }

  pose(dt: number, pos: Vector3, yaw: number, action: BipedAction, progress: number, hit: number,
       land: (point: Vector3) => void) {
    const s = this.scale, { torso, legs, joints, arms } = this.rig;
    const sn = Math.sin(yaw), cs = Math.cos(yaw);
    const d = this.delta.subVectors(pos, this.last);
    const reset = !this.ready || d.length() > s * 0.85 || Math.abs(wrap(yaw - this.lastYaw)) > 0.85;
    const turn = reset ? 0 : wrap(yaw - this.lastYaw);
    this.last.copy(pos); this.lastYaw = yaw;
    if (reset) {
      d.setScalar(0); this.ready = true; this.moving = -1;
      this.shift = this.sweep = this.drive = this.impact = this.catch = this.load = 0;
    }
    this.clock += dt;
    const rate = 1 / Math.max(dt, 0.001);
    const forward = -(sn * d.x + cs * d.z) * rate / s;
    const lateral = (cs * d.x - sn * d.z) * rate / s;
    const speed = Math.hypot(forward, lateral);
    const strideRate = Math.hypot(forward / K.advance, lateral / K.sideAdvance, turn * rate / 0.53);
    const blend = 1 - Math.exp(-dt * 18);
    const charging = action === 'charge';
    const wind = action === 'windup' ? smoothstep(progress, 0, 0.84) : 0;
    const slam = action === 'slam' ? smoothstep(progress, 0, 0.66) : 0;
    const strike = action === 'slam' ? smoothstep(progress, 0.69, 1) : 0;
    const stunned = action === 'stunned' ? Math.exp(-progress * 2.4) : 0;
    this.load += ((charging ? 1 : wind) - this.load) * blend;
    this.drive += (clamp(forward / 3.6, -1, 1) - this.drive) * blend;
    this.impact *= Math.exp(-dt * 13);
    this.catch *= Math.exp(-dt * 8);
    if (strike === 1) this.catch = 1;

    // The powered rush covers 16–22 m/s. Lock into a staggered skid instead of
    // cycling the legs faster than the eye can follow. Catch on the final frame.
    let worst = K.rest, pick = -1;
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i];
      f.goal.set(f.x * s, 0, 0).applyAxisAngle(up, yaw).add(pos);
      if (reset || charging) {
        if (reset) f.anchor.copy(f.goal);
        else {
          f.goal.x += sn * Math.sign(f.x) * s * 0.275; f.goal.z += cs * Math.sign(f.x) * s * 0.275;
          f.anchor.add(d).lerp(f.goal, 1 - Math.exp(-dt * 32));
        }
        f.yaw = yaw; f.pitch = 0; this.moving = -1;
      }
      const error = Math.max(f.anchor.distanceTo(f.goal) / s, Math.abs(wrap(yaw - f.yaw)) * 0.41);
      if (error > worst) { pick = i; worst = error; }
    }
    const stomp = action === 'slam' && progress >= 0.32;
    if (!charging && !stomp && this.moving < 0 && (pick >= 0 || strideRate > 0.45)) {
      if (strideRate > 0.45 && worst < 0.43) {
        pick = Math.abs(lateral) > 0.5 && worst === K.rest ? (lateral > 0 ? 1 : 0) : this.next;
      }
      const f = this.feet[pick];
      f.from.copy(f.anchor); f.startYaw = f.yaw;
      this.moving = pick; this.next = 1 - pick; this.phase = 0;
      this.duration = clamp(1 / strideRate, 0.105, K.maxSwing);
      if (speed < 0.12) this.duration = 0.21;
      if (worst < K.rest + 0.01) this.duration *= 0.66;
    }
    let support = 0;
    if (this.moving >= 0) {
      const f = this.feet[this.moving];
      const duration = action === 'slam' ? Math.min(0.11, this.duration) : this.duration;
      const t = this.phase = Math.min(1, this.phase + dt / duration);
      const travel = smoothstep(t, 0.05, 0.98);
      const lead = this.duration * (1.45 - t);
      const heading = yaw + clamp(turn * rate * lead, -0.32, 0.32);
      f.goal.set(f.x * s, 0, 0).applyAxisAngle(up, heading).add(pos)
        .addScaledVector(d, lead * rate).setY(pos.y);
      // Commit before contact. A sudden stop mustn't yank the toe back on the last frame.
      const steer = this.phase <= dt / duration ? 1 : 1 - smoothstep(t, 0.28, 0.74);
      f.destination.lerp(f.goal, steer);
      f.heading = steer === 1 ? heading : f.heading + wrap(heading - f.heading) * steer;
      f.anchor.lerpVectors(f.from, f.destination, travel);
      const arc = Math.sin(Math.PI * t);
      f.anchor.y += s * K.lift * arc * (1.2 - 0.4 * t);
      f.pitch = arc * (t - 0.54) * 0.88;
      f.yaw = f.startYaw + wrap(f.heading - f.startYaw) * travel;
      support = -Math.sign(f.x) * arc;
      if (t === 1) {
        this.moving = -1; this.impact = Math.max(this.impact, 0.26);
        if (!stomp) land(f.anchor);
      }
    }
    // Finish the last transfer first. Stamp onto the original anchor, even if the
    // chassis keeps turning. The combat cue owns this contact and its sound.
    const lift = stomp && this.moving < 0
      ? smoothstep(progress, 0.34, 0.68) * (1 - smoothstep(progress, 0.79, 1)) : 0;
    if (stomp) support = -1.7 * smoothstep(progress, 0.32, 0.57) * (1 - strike);
    this.shift += (support * K.shift - this.shift) * blend;
    let height = 0.976 - 0.05 * Math.abs(this.drive) - K.crouch * this.load
      - K.slamDrop * Math.max(this.impact, this.catch, strike * strike) - 0.13 * stunned + 0.017 * slam + 0.008 * Math.sin(this.clock * 1.8);
    // Limit the pelvis by BOTH reach spheres before solving either knee.
    for (const f of this.feet) {
      const v = f.local.copy(f.anchor).sub(pos).applyAxisAngle(up, -yaw).divideScalar(s);
      v.x -= f.x + this.shift;
      v.y = clamp(v.y, -0.17, 0.19) + 0.1;
      if (f.x > 0) { v.y += K.stompLift * lift; v.z -= 0.16 * lift; }
      height = Math.min(height, v.y + Math.sqrt(Math.max(0, 0.897 ** 2 - v.x ** 2 - v.z ** 2)));
    }
    height = Math.max(0.68, height);
    this.height = Math.min(height, this.height + (height - this.height) * blend);
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], leg = legs[i], { knee, ankle } = joints[i];
      const v = f.local; v.y -= this.height;
      const a = -knee.position.y, b = -ankle.position.y;
      const r = clamp(v.length(), a - b + 0.001, a + b - 0.001);
      leg.position.set(f.x + this.shift, this.height, 0);
      leg.rotation.set(Math.atan2(-v.z, Math.hypot(v.x, v.y)) +
        Math.acos(clamp((a*a + r*r - b*b) / (2*a*r), -1, 1)), 0, Math.atan2(v.x, -v.y), 'ZXY');
      knee.rotation.x = -Math.acos(clamp((r*r - a*a - b*b) / (2*a*b), -1, 1));
      ankle.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert()
        .multiply(this.orientation.setFromAxisAngle(up, f.yaw - yaw));
      ankle.rotateX(f.pitch);
    }
    const split = this.feet[1].local.z - this.feet[0].local.z;
    this.sweep += (clamp(split * 1.8, -1, 1) - this.sweep) * blend;
    torso.position.set(this.shift, this.height, 0);
    torso.rotation.x += (-0.09 * this.drive - K.chargeLean * this.load + 0.16 * slam
      - 0.64 * Math.max(strike, this.catch) + K.recoil * hit - 0.24 * stunned - torso.rotation.x) * (strike ? 1 - Math.exp(-dt * 36) : blend);
    torso.rotation.z = -this.shift * 1.45 + stunned * (0.16 + 0.09 * Math.sin(progress * 25));
    torso.rotation.y = -this.sweep * 0.12 + this.load * 0.13 + 0.13 * lift;
    for (let i = 0; i < arms.length; i++) {
      const { shoulder, elbow } = arms[i], side = i ? 1 : -1;
      const raise = slam * (1 - strike);
      const guard = this.load * (i ? 0.54 : -0.63);
      shoulder.rotation.x += (side * K.swing * this.sweep + guard + 1.73 * raise
        + 0.27 * strike - 0.32 * stunned - shoulder.rotation.x) * (strike ? 1 - Math.exp(-dt * 45) : blend);
      shoulder.rotation.z = side * (0.09 + 0.44 * raise + 0.14 * this.load + 0.21 * stunned);
      elbow.rotation.x += (0.23 + 0.42 * this.load + 0.72 * raise + 0.18 * Math.abs(this.sweep)
        - elbow.rotation.x) * (1 - Math.exp(-dt * 13));
    }
  }
}
