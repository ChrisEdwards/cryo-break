// The big moves of a Bulwark-type frame (game/biped-motion.ts walks it): coiling for a leap, the flight, the landing, and a
// punch straight up. Everything here is in the rig's own unscaled hip space, a function of time and of the real speeds of
// the jump, so the legs push off as fast as the body leaves and fold as deep as it falls.
import { MathUtils } from 'three';

const { clamp, smoothstep, smootherstep } = MathUtils;
/** arm: shoulder pivot over the hips, upper arm, elbow to knuckles */
const SHOULDER = 0.76, UPPER = 0.38, FORE = 0.655;
/** hips over the soles: coiled, stretched onto the toes at take-off, at touchdown, standing */
export const HIP = { coil: 0.7, off: 1.1, touch: 0.95, stand: 0.976 } as const;

export type LeapAction = 'gather' | 'air' | 'land' | 'punch';
export const isLeap = (a: string): a is LeapAction => a === 'gather' || a === 'air' || a === 'land' || a === 'punch';

/** What the body is told about the move it is making. Seconds and metres. */
export interface LeapCue {
  /** s into this action, and how long the action lasts */
  t: number; time: number;
  /** speed up at take-off, down at touchdown, and along its facing at take-off (negative: backwards) */
  rise: number; fall: number; ahead: number;
  /** arms up and brought down with the landing, or spread for balance */
  smash: boolean;
  /** s it stays down after landing, off balance if `dazed` */
  hold: number; dazed: boolean;
  /** rad/s it turns in the air */
  spin: number;
  /** punch: which arm (0 left, 1 right), how high over its soles the knuckles land, and when (s) */
  arm: 0 | 1; reach: number; hit: number;
  /** the pose the push or the blow started from */
  from: { height: number; arm: number; elbow: number; twist: number; pitch: number; out: number; shift: number; roll: number };
}
export const leapCue = (): LeapCue => ({ t: 0, time: 1, rise: 0, fall: 0, ahead: 0, smash: true, hold: 0.12, dazed: false, spin: 0, arm: 1, reach: 5.7, hit: 0.7, from: { height: HIP.coil, arm: 0, elbow: 0, twist: 0, pitch: 0, out: 0, shift: 0, roll: 0 } });

/** One number of the pose, with its speed: moves hand over both, so no change of action can pop or stall a joint. */
export class Channel {
  x = 0; v = 0;
  set(x: number, v = 0) { this.x = x; this.v = v; }
  /** a damped spring towards `to`: `hz` how fast, `zeta` under 1 overshoots */
  to(to: number, hz: number, zeta: number, dt: number) {
    const w = hz * Math.PI * 2, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (w * w * (to - this.x) - 2 * zeta * w * this.v) * h; this.x += this.v * h; }
  }
  /** follow an exact curve */
  at(x: number, dt: number) { this.v = dt > 1e-5 ? (x - this.x) / dt : 0; this.x = x; }
}
export const CHANNELS = ['height', 'fore', 'shift', 'pitch', 'roll', 'twist', 'armL', 'armR', 'outL', 'outR', 'elbowL', 'elbowR'] as const;
export type Pose = Record<typeof CHANNELS[number], Channel>;
export const newPose = () => Object.fromEntries(CHANNELS.map((k) => [k, new Channel()])) as Pose;

/** how long the legs take to throw the body off the floor: a steady push over the stroke ends at exactly the take-off speed */
export const strokeTime = (rise: number, scale: number, from: number = HIP.coil) => clamp(2 * (HIP.off - from) * scale / Math.max(rise, 1), 0.07, 0.17);
/** how far the legs fold `t` s after touchdown at `v` hip-lengths/s: a damped spring struck once, then a slow push back up */
export function compression(t: number, v: number, hold: number) {
  if (t <= 0) return 0;
  const deep = Math.min(0.25, 0.05 + v * 0.032), w = v / (Math.E * deep), peak = 1 / w;
  if (t < peak) return v * t * Math.exp(-w * t);
  const s = Math.max(0, t - peak - hold) * 5.2;
  return deep * (1 + s) * Math.exp(-s);
}

/** Coil: look up, sink over the feet with the arms drawn back, hold it trembling, then arms, hips, knees and ankles in turn. */
function gather(p: Pose, c: LeapCue, dt: number, scale: number) {
  const stroke = strokeTime(c.rise, scale), off = c.time - stroke, { t } = c;
  const quick = clamp(c.time / 0.95, 0.4, 1), sink = smootherstep(t, 0.2 * quick, 0.7 * quick), look = smoothstep(t, 0, 0.16) * (1 - sink);
  const strain = sink * smoothstep(t, 0.55 * quick, off) * Math.sin(t * 83) * 0.005;
  // the arms are already coming up when the legs let go: their pull loads the legs for the last instant
  const swing = t > off - 0.1;
  if (t < off) {
    p.height.to(MathUtils.lerp(HIP.stand - 0.03, HIP.coil, sink) + strain, 3.4, 1, dt);
    p.fore.to(0.05 * sink * Math.sign(c.ahead || 1), 3, 1, dt);
    c.from.height = p.height.x;
  } else {
    const k = clamp((t - off) / stroke, 0, 1);
    p.height.at(c.from.height + (HIP.off - c.from.height) * k * k, dt);
    p.fore.to(-clamp(c.ahead / scale, -4, 4) * 0.035, 9, 1, dt);
  }
  p.pitch.to(t < off - 0.03 ? 0.15 * look - (c.ahead < 0 ? 0.42 : 0.66) * sink + strain * 3 : -0.1, swing ? 5.5 : 2.6, 0.95, dt);
  p.shift.to(0, 5, 1, dt); p.roll.to(0, 4, 1, dt);
  p.twist.to(-clamp(c.spin, -3, 3) * 0.09 * sink, 3, 1, dt);
  for (const s of [0, 1] as const) {
    const [arm, out, elbow] = armOf(p, s);
    arm.to(swing ? (c.smash ? 2.2 : 1.1) : 0.3 * look - 1.02 * sink, swing ? 4.6 : 2.5, 0.9, dt);
    out.to((s ? 1 : -1) * (swing ? 0.26 : 0.1 + 0.24 * sink), 3.2, 1, dt);
    elbow.to(swing ? 0.55 : 0.24 + 0.36 * sink, 4, 0.9, dt);
  }
}
/** Flight: stretch, fold, open again to meet the floor. The arms hang at the top of the swing, then come down with the feet. */
function air(p: Pose, c: LeapCue, dt: number) {
  const { t, time } = c, u = clamp(t / time, 0, 1), left = time - t;
  p.height.at(MathUtils.lerp(HIP.off, HIP.touch, smootherstep(u, 0, 1)), dt);
  p.fore.to(0, 4, 1, dt); p.shift.to(0, 4, 1, dt);
  const fold = smoothstep(u, 0.05, 0.42) * (1 - smoothstep(u, 0.52, 0.8)), down = c.smash && left < 0.2;
  // it dives up into the jump, folds over its knees, then arches back round the wind-up and whips over it
  const dive = -0.34 * smoothstep(u, 0, 0.2) - 0.16 * fold, wind = smoothstep(u, 0.4, 0.78);
  p.pitch.to(c.smash ? left < 0.12 ? -0.6 : MathUtils.lerp(dive, 0.2, wind) : -0.16 - 0.24 * fold, left < 0.12 && c.smash ? 4.2 : 2.4, 0.85, dt);
  p.roll.to(clamp(c.spin, -4, 4) * 0.035 * Math.sin(u * Math.PI), 3, 1, dt);
  p.twist.to(clamp(c.spin, -4, 4) * 0.08 * (1 - u), 3, 1, dt);
  for (const s of [0, 1] as const) {
    const [arm, out, elbow] = armOf(p, s), side = s ? 1 : -1;
    if (c.smash) {
      // thrown up by the jump, they float down in front as it folds, the right a beat behind, then go back over its head
      const late = s ? smoothstep(u, 0.44, 0.8) : smoothstep(u, 0.36, 0.72), float = smoothstep(u, 0.12, 0.42);
      arm.to(down ? 0.12 : MathUtils.lerp(2.2 - 0.95 * float, 2.95, late), down ? 4.4 : 2.7, down ? 0.8 : 0.85, dt);
      out.to(side * (down ? 0.6 : 0.24 + 0.3 * float * (1 - late)), down ? 5 : 2.6, 0.9, dt);
      elbow.to(down ? 0.16 : 0.5 + 0.45 * float + 0.6 * late, down ? 6 : 2.6, 0.85, dt);
    } else {
      // spread like a man coming off a wall, the outside arm leading the turn
      arm.to(0.5 + side * clamp(c.spin, -4, 4) * 0.1 + 0.35 * fold, 2.4, 0.8, dt);
      out.to(side * (0.42 + 0.5 * Math.sin(u * Math.PI)), 2.8, 0.85, dt); elbow.to(0.5, 3, 0.9, dt);
    }
  }
}
/** Landing: legs first, then the trunk folds over them, then the arms, each later and slower than the last. Then it gets up. */
function land(p: Pose, c: LeapCue, dt: number, scale: number) {
  const { t, hold } = c, up = smoothstep(t, hold + 0.15, hold + 0.8), sway = c.dazed ? smoothstep(t, 0.3, 0.6) * (1 - up) : 0;
  p.height.at(HIP.touch - compression(t, c.fall / scale, hold) + (HIP.stand - HIP.touch) * up + sway * 0.012 * Math.sin(t * 5.1), dt);
  p.fore.to(-0.03 * (1 - up), 3, 1, dt);
  // it heaves itself up off one leg, then finds the other
  const heave = Math.sin(Math.PI * smoothstep(t, hold + 0.05, hold + 0.85));
  p.shift.to(0.035 * sway * Math.sin(t * 3.7) + 0.045 * heave, 2.6, 0.9, dt);
  p.roll.to(0.09 * sway * Math.sin(t * 3.7 + 0.5) - 0.06 * heave, 2, 0.7, dt);
  p.twist.to(0.12 * sway * Math.sin(t * 2.3) + 0.08 * heave, 1.9, 0.8, dt);
  const bent = t < 0.17 ? -(c.smash ? 0.72 : 0.5) : -(c.dazed ? 0.4 : 0.3) * (1 - up);
  p.pitch.to(bent, t < 0.17 ? 3.4 : 1.7, 0.72, dt);
  for (const s of [0, 1] as const) {
    const [arm, out, elbow] = armOf(p, s), side = s ? 1 : -1, blow = t < 0.12;
    // after the blow they are dead weight: they hang straight down off a bent back, and swing
    arm.to(blow ? (c.smash ? -0.3 : -0.1) : -p.pitch.x * 0.85 + 0.06 * side * sway, blow ? 5.5 : 1.35, blow ? 0.9 : 0.42, dt);
    out.to(side * (blow ? 0.5 : 0.12 + 0.12 * (1 - up)), blow ? 4 : 1.7, 0.6, dt);
    elbow.to(blow ? 0.12 : 0.24 + 0.16 * (1 - up), blow ? 5 : 1.8, 0.6, dt);
  }
}
/** shoulder and elbow that put the knuckles `r` straight over the shoulder, for a trunk leaning `lean` */
export function armUp(r: number, lean: number) {
  r = clamp(r, FORE - UPPER + 0.02, FORE + UPPER - 0.004);
  const bend = Math.PI - Math.acos(clamp((UPPER ** 2 + FORE ** 2 - r * r) / (2 * UPPER * FORE), -1, 1));
  return { arm: Math.PI - lean - Math.acos(clamp((UPPER ** 2 + r * r - FORE ** 2) / (2 * UPPER * r), -1, 1)), elbow: bend };
}
/** Punch: sink under it with one fist drawn back, then legs, hips, shoulder and fist go up through the same line. */
function punch(p: Pose, c: LeapCue, dt: number, scale: number) {
  const STROKE = 0.12, HOLD = 0.16, { t, hit } = c, far = c.arm ? 0 : 1, side = c.arm ? 1 : -1;
  const [arm, out, elbow] = armOf(p, c.arm), [arm2, out2, elbow2] = armOf(p, far), from = hit - STROKE;
  const wind = smootherstep(t, 0.05, from * 0.82), done = smoothstep(t, hit + HOLD, hit + HOLD + 0.4);
  p.fore.to(0, 4, 1, dt);
  if (t < from) {
    p.height.to(MathUtils.lerp(HIP.stand, 0.79, wind) + wind * 0.004 * Math.sin(t * 83), 3.6, 1, dt);
    p.pitch.to(0.13 * wind, 3, 1, dt); p.twist.to(-side * 0.42 * wind, 3, 1, dt);
    p.shift.to(-side * 0.04 * wind, 3.4, 1, dt); p.roll.to(side * 0.05 * wind, 3, 1, dt);
    arm.to(-0.62 * wind, 3.2, 1, dt); elbow.to(0.24 + 1.7 * wind, 3.4, 1, dt); out.to(side * 0.16, 3, 1, dt);
    Object.assign(c.from, { arm: arm.x, elbow: elbow.x, height: p.height.x, twist: p.twist.x, pitch: p.pitch.x, out: out.x, shift: p.shift.x, roll: p.roll.x });
  } else if (t < hit + HOLD) {
    const k = clamp((t - from) / STROKE, 0, 1), legs = 1 - (1 - k) ** 2, fist = k * k * (1.6 - 0.6 * k);
    const jar = t > hit ? Math.exp(-(t - hit) * 26) * Math.sin((t - hit) * 120) * 0.012 : 0;
    p.height.at(MathUtils.lerp(c.from.height, 0.968, legs) + jar, dt);
    p.pitch.at(MathUtils.lerp(c.from.pitch, 0.04, legs), dt); p.twist.at(MathUtils.lerp(c.from.twist, side * 0.2, legs), dt);
    p.shift.at(c.from.shift * (1 - legs), dt); p.roll.at(c.from.roll * (1 - legs), dt);
    const goal = armUp(c.reach / scale - 0.968 - SHOULDER, 0.04);
    arm.at(MathUtils.lerp(c.from.arm, goal.arm, fist), dt); elbow.at(MathUtils.lerp(c.from.elbow, goal.elbow, fist), dt);
    out.at(MathUtils.lerp(c.from.out, 0, k), dt);
  } else {
    p.height.to(HIP.stand - 0.05 * (1 - done), 2.6, 0.9, dt); p.pitch.to(-0.08 * (1 - done), 2.4, 0.8, dt); p.twist.to(0, 2, 0.8, dt);
    p.shift.to(0, 2, 1, dt); p.roll.to(0, 2, 1, dt);
    arm.to(0.05, 1.7, 0.72, dt); elbow.to(0.26, 1.9, 0.75, dt); out.to(side * 0.1, 2, 0.9, dt);
  }
  // the other arm is thrown down as the fist goes up
  const thrown = t > from && t < hit + HOLD;
  arm2.to(thrown ? -0.55 : 0.75 * wind * (1 - done), thrown ? 5 : 2.4, 0.85, dt);
  out2.to(-side * (0.12 + 0.3 * wind * (1 - done)), 3, 0.9, dt); elbow2.to(0.26 + 0.6 * wind * (1 - done), 3, 0.9, dt);
}
const armOf = (p: Pose, s: 0 | 1) => s ? [p.armR, p.outR, p.elbowR] as const : [p.armL, p.outL, p.elbowL] as const;

export function leapPose(p: Pose, action: LeapAction, c: LeapCue, dt: number, scale: number) {
  if (action === 'gather') gather(p, c, dt, scale); else if (action === 'air') air(p, c, dt); else if (action === 'land') land(p, c, dt, scale); else punch(p, c, dt, scale);
}

// ------------------------------------------------------------------ the feet
/** where a leaping foot stands about the hips (x out from its own socket, z behind) */
export const stance = (i: number, c: LeapCue) => ({ out: 0.07, back: (i ? 0.11 : -0.09) * (c.ahead < 0 ? -1 : 1) });
/** heel off the floor over the last of the push, toes still down (rad) */
export function heelLift(c: LeapCue, scale: number) {
  const stroke = strokeTime(c.rise, scale);
  return 0.62 * smoothstep(clamp((c.t - c.time + stroke) / stroke, 0, 1), 0.35, 1);
}
interface Key { t: number; y: number; z: number; p: number }
const keys: Key[] = Array.from({ length: 5 }, () => ({ t: 0, y: 0, z: 0, p: 0 }));
const set = (k: Key, t: number, y: number, z: number, p: number) => { k.t = t; k.y = y; k.z = z; k.p = p; };
/** An airborne ankle from its own hip socket, `off` where it was as it left the floor: trailing, tucked under, reaching, flat.
 *  One knee comes higher than the other, and the curve runs smoothly through every pose. */
export function airFoot(i: number, c: LeapCue, off: { y: number; z: number; p: number }, out: { y: number; z: number; p: number }) {
  const T = c.time, back = c.ahead < 0 ? -1 : 1, st = stance(i, c);
  set(keys[0]!, 0, off.y, off.z, off.p);
  set(keys[1]!, Math.min(0.14, T * 0.15), -0.845, back > 0 ? 0.2 : -0.12, -0.66);
  set(keys[2]!, T * 0.48, i ? -0.5 : -0.4, i ? -0.06 : -0.27, i ? -0.42 : -0.16);
  set(keys[3]!, T - Math.min(0.15, T * 0.18), -0.8, st.back - 0.07, 0.13);
  set(keys[4]!, T, 0.1 - HIP.touch, st.back, 0);
  let k = 0; while (k < 3 && c.t > keys[k + 1]!.t) k++;
  const a = keys[k]!, b = keys[k + 1]!, before = keys[Math.max(0, k - 1)]!, after = keys[Math.min(4, k + 2)]!;
  const h = b.t - a.t, u = clamp((c.t - a.t) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  for (const f of ['y', 'z', 'p'] as const) {
    const m0 = k === 0 ? 0 : h * (b[f] - before[f]) / (b.t - before.t), m1 = k === 3 ? (b[f] - a[f]) : h * (after[f] - a[f]) / (after.t - a.t);
    out[f] = (2 * u3 - 3 * u2 + 1) * a[f] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[f] + (u3 - u2) * m1;
  }
}
