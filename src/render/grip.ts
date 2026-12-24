// How a gloved hand closes on a bar, and how the arm behind it follows. Pure geometry: `pressure-suit.ts` draws the result.
//
// The hand's own frame: fingers +Y, back of the hand +Z, so the palm faces -Z. A right thumb is on -X, a left one on +X.
// A bar lies along X across the palm. Each finger folds over it one bone at a time: a bone turns until it lies against the
// bar, then the next one carries on from its end. Every bend is held to what a human joint can do, whatever it is asked to hold.
import * as THREE from 'three';
import { T } from '../tuning';

const V = THREE.Vector3, { clamp, lerp } = THREE.MathUtils, rad = THREE.MathUtils.degToRad;
export type Range = readonly [number, number];
export type Bends = [number, number, number];

/** Active range of each joint in radians, flexion positive. Clinical norms: MCP 85-90, PIP 100-110, DIP 65-80 degrees. */
export const JOINTS = {
  finger: [[rad(-15), rad(88)], [0, rad(108)], [0, rad(72)]] as readonly Range[],
  splay: rad(16),
  /** The base sweeps round the palm (0 = straight across from the fingers, more = out to the side), then three bends. */
  thumbSweep: [rad(0), rad(72)] as Range,
  thumb: [[rad(-20), rad(72)], [0, rad(56)], [0, rad(78)]] as readonly Range[],
  /** Bent back, and sideways toward either edge of the hand. A palm pressed flat can go further back than a fist. */
  wristBack: [rad(-20), rad(62)] as Range, wristBackFlat: rad(84), wristSide: rad(28),
  /** Forearm roll: 0 has the thumb pointing inward with the palm down, 90 is a handshake, 180 is palm up. */
  roll: [rad(-24), rad(168)] as Range,
};

/** Metres, before `T.suit.gloveScale`. Bones run joint to joint, and the last one to the tip of the glove. */
export const HAND = {
  /** The wrist joint, the palm's surface, and how far up the palm a held bar lies: in the crease below the knuckles. */
  wrist: -0.034, palm: 0.0225, seat: 0.052,
  fingers: [
    { x: -0.0345, y: 0.066, bones: [0.043, 0.026, 0.024], r: [0.0118, 0.0112, 0.0104, 0.0092] },
    { x: -0.0114, y: 0.070, bones: [0.047, 0.030, 0.025], r: [0.0120, 0.0114, 0.0106, 0.0094] },
    { x: 0.0116, y: 0.067, bones: [0.044, 0.028, 0.025], r: [0.0118, 0.0112, 0.0104, 0.0092] },
    { x: 0.0336, y: 0.060, bones: [0.035, 0.021, 0.022], r: [0.0108, 0.0102, 0.0094, 0.0084] },
  ],
  thumb: { x: -0.030, y: 0.012, z: -0.012, bones: [0.043, 0.033, 0.028], r: [0.0165, 0.0140, 0.0128, 0.0108] },
} as const;

export interface Fingers { fingers: { splay: number; bends: Bends }[]; thumb: { sweep: number; bends: Bends } }

/** A hand at rest: every joint a little bent, more toward the little finger. */
const OPEN: Fingers = {
  fingers: [0, 1, 2, 3].map((i) => ({ splay: (1.5 - i) * 0.075, bends: [0.17 + i * 0.05, 0.40 + i * 0.06, 0.24 + i * 0.03] as Bends })),
  thumb: { sweep: 0.86, bends: [0.86, 0.24, 0.34] },
};
/** Weight on a flat surface: fingers spread and nearly straight. */
const FLAT: Fingers = {
  fingers: [0, 1, 2, 3].map((i) => ({ splay: (1.5 - i) * 0.11, bends: [-0.03, 0.13, 0.05] as Bends })),
  thumb: { sweep: 1.2, bends: [1.15, 0.05, 0.02] },
};

/** Lay a chain of bones round a circle. `u` is where the chain points when straight, `v` the way it bends. */
function wrap(u: number, v: number, cu: number, cv: number, radius: number, bones: readonly number[], r: readonly number[], limits: readonly Range[]): Bends {
  let along = 0;
  return bones.map((length, i) => {
    const du = cu - u, dv = cv - v, reach = radius + Math.max(r[i]!, r[i + 1]!);
    const touch = Math.atan2(dv, du) - Math.asin(Math.min(1, reach / Math.hypot(du, dv)));
    const turn = touch - along;
    const bend = clamp(turn < -Math.PI ? turn + 2 * Math.PI : turn, limits[i]![0], limits[i]![1]); // a bone can point back the way it came
    along += bend; u += length * Math.cos(along); v += length * Math.sin(along);
    return bend;
  }) as Bends;
}

/** The joints of one digit in the hand's frame, base to tip. */
export function digitPoints(side: number, pose: Fingers, digit: number): THREE.Vector3[] {
  if (digit === 4) {
    const { x, y, z, bones } = HAND.thumb, { sweep, bends } = pose.thumb;
    const out = new V(-side * Math.sin(sweep), 0, -Math.cos(sweep)), p = new V(side * x, y, z);
    let a = 0;
    return [p.clone(), ...bones.map((l, i) => { a += bends[i]!; return p.addScaledVector(out, l * Math.cos(a)).setY(p.y + l * Math.sin(a)).clone(); })];
  }
  const { x, y, bones } = HAND.fingers[digit]!, { splay, bends } = pose.fingers[digit]!, p = new V(side * x, y, 0);
  let a = 0;
  return [p.clone(), ...bones.map((l, i) => { a += bends[i]!; const f = l * Math.cos(a); return p.add(new V(-side * f * Math.sin(splay), f * Math.cos(splay), -l * Math.sin(a))).clone(); })];
}
export const digitRadii = (digit: number) => digit === 4 ? HAND.thumb.r : HAND.fingers[digit]!.r;

const seg = new THREE.Line3(), seg2 = new THREE.Line3(), at = new V(), at2 = new V();
/** Clearance between two digits' skins; negative where one is inside the other. */
export function digitGap(side: number, pose: Fingers, a: number, b: number) {
  const p = digitPoints(side, pose, a), q = digitPoints(side, pose, b), rp = digitRadii(a), rq = digitRadii(b);
  let gap = Infinity;
  for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) for (let k = 0; k <= 6; k++) {
    seg.set(p[i - 1]!, p[i]!); seg2.set(q[j - 1]!, q[j]!);
    // the last bone is measured to the middle of its rounded end
    const t = (k / 6) * (i === 3 ? 0.62 : 1);
    seg.at(t, at); const s = Math.min(j === 3 ? 0.62 : 1, seg2.closestPointToPointParameter(at, true)); seg2.at(s, at2);
    gap = Math.min(gap, at.distanceTo(at2) - lerp(rp[i - 1]!, rp[i]!, t) - lerp(rq[j - 1]!, rq[j]!, s));
  }
  return gap;
}

const held = new Map<string, Fingers>();
/** Fingers and thumb closed round a bar of this radius (in hand units), which crosses the palm at `slant` radians. */
export function closeOn(side: number, radius: number, slant = 0): Fingers {
  const key = `${side}|${Math.round(radius * 4000)}|${Math.round(slant * 50)}`;
  const known = held.get(key); if (known) return known;
  // Cut at a slant, a round bar is a little thicker.
  const cv = HAND.palm + radius, cy = (x: number) => HAND.seat - x * Math.tan(slant), cut = radius * (1 + 1 / Math.cos(slant)) / 2;
  const pose: Fingers = {
    fingers: HAND.fingers.map(({ x, y, bones, r }, i) => ({ splay: (1.5 - i) * 0.012, bends: wrap(y, 0, cy(side * x), cv, cut, bones, r, JOINTS.finger) })),
    thumb: { sweep: 0.16, bends: [0, 0, 0] },
  };
  // The thumb comes round the other side. Where it meets the fingers it lies over them, never through them.
  const { x, y, z, bones, r } = HAND.thumb, across = side * (x - 0.045 * Math.sin(pose.thumb.sweep));
  for (let over = 0; over < 0.034; over += 0.002) {
    pose.thumb.bends = wrap(-z, y, cv, cy(across), cut, bones, r.map((q, i) => q + (i > 1 ? over : 0)), JOINTS.thumb);
    if (digitGap(side, pose, 4, 0) > 0 && digitGap(side, pose, 4, 1) > 0) break;
  }
  if (held.size > 400) held.clear();
  held.set(key, pose);
  return pose;
}

const mix = (a: Bends, b: Bends, t: number) => a.map((v, i) => lerp(v, b[i]!, t)) as Bends;
/** From an open hand (0) to one closed on the bar (1). `flat` presses the palm on a surface instead. */
export function pose(side: number, close: number, radius: number, slant = 0, flat = false): Fingers {
  const to = flat ? FLAT : closeOn(side, radius, slant);
  return {
    fingers: OPEN.fingers.map((o, i) => ({ splay: lerp(o.splay, to.fingers[i]!.splay, close), bends: mix(o.bends, to.fingers[i]!.bends, close) })),
    thumb: { sweep: lerp(OPEN.thumb.sweep, to.thumb.sweep, close), bends: mix(OPEN.thumb.bends, to.thumb.bends, close) },
  };
}

export interface Hold {
  /** The middle of the grip, in view space at the scale the arm is drawn. */
  socket: THREE.Vector3;
  /** The bar's direction, the way the hand's own X points: from the thumb of a right hand, toward the thumb of a left. */
  axis: THREE.Vector3;
  radius: number;
  /** Press the palm on a surface facing this way instead of holding a bar. */
  flat?: THREE.Vector3;
}

const { upperLength: UPPER, foreLength: FORE, gloveScale: SCALE } = T.suit;
const X = new V(), Y = new V(), Zh = new V(), hx = new V(), hy = new V(), F = new V(), toWrist = new V(), pole = new V(), hinge = new V(), cross = new V();
export const shoulderAt = (side: number) => new V(side * T.suit.shoulder[0], T.suit.shoulder[1], T.suit.shoulder[2]);
/** How far from the shoulder a bar can be and still be held without locking the elbow. */
export const REACH = UPPER + FORE - 0.014 + (HAND.seat - HAND.wrist) * SCALE;
const over = (v: number, [lo, hi]: Range) => Math.max(0, lo - v, v - hi);
/** Bends that take no effort. Outside these the elbow moves to help, well before a joint reaches its limit. */
const EASY = { side: [rad(-14), rad(14)] as Range, roll: [rad(-6), rad(140)] as Range };
/** How far the wrist goes with the palm pressed flat: back, and forward. */
const PRESS = JOINTS.wristBackFlat - rad(6), HOOK = JOINTS.wristBack[0] + rad(6);
/** How far the hand may turn across the bar. Less toward the thumb, whose root would be in the way. */
export const slants = (side: number): [number, number] => side > 0 ? [-T.suit.slantIn, T.suit.slant] : [-T.suit.slant, T.suit.slantIn];
const SIDEWAYS: Range = [-JOINTS.wristSide + rad(2), JOINTS.wristSide - rad(2)];
const SWING = [-0.7, 1.45] as const, TRIES = 9;

/**
 * Put the hand on the bar first, then find the arm that brings it there. The hand may only roll round the bar, and it rolls
 * until the wrist is bent back as it is in a working grip. If the forearm still arrives too far along the bar, the hand
 * turns a little across it, as a real one does. The elbow hangs where wrist and forearm have the least to do.
 */
export function solveArm(side: number, { socket, axis, radius, flat: surface }: Hold) {
  const shoulder = shoulderAt(side), elbow = new V(), wrist = new V(), rest = T.suit.wristBack;
  const back = (HAND.palm + (surface ? 0.008 : 0)) * SCALE + radius, down = (HAND.seat - HAND.wrist) * SCALE;
  let slant = 0, bent = 0, aside = 0, roll = 0;
  /** The arm with its elbow hung out this far from straight down, and what that asks of the joints. */
  const hang = (swing: number, passes: number) => {
    let flat = surface;
    X.copy(axis).normalize(); slant = 0;
    Y.copy(socket).sub(shoulder).addScaledVector(X, -X.dot(Y)).normalize();
    for (let n = 0; ; n++) {
      if (flat) Y.crossVectors(Zh.copy(flat), X).normalize(); else Zh.crossVectors(X, Y).normalize();
      // turned across the bar by the slant
      hx.copy(X).multiplyScalar(Math.cos(slant)).addScaledVector(Y, Math.sin(slant)); hy.crossVectors(Zh, hx);
      wrist.copy(socket).addScaledVector(hy, -down).addScaledVector(Zh, back);
      toWrist.copy(wrist).sub(shoulder);
      const d = Math.min(toWrist.length(), UPPER + FORE - 1e-3); toWrist.normalize();
      const run = (d * d + UPPER ** 2 - FORE ** 2) / (2 * d);
      pole.set(side * Math.sin(swing), -Math.cos(swing), 0.1);
      pole.addScaledVector(toWrist, -pole.dot(toWrist)).normalize();
      elbow.copy(shoulder).addScaledVector(toWrist, run).addScaledVector(pole, Math.sqrt(Math.max(0, UPPER ** 2 - run ** 2)));
      F.copy(wrist).sub(elbow).normalize();
      aside = Math.asin(clamp(F.dot(hx), -1, 1));
      bent = Math.atan2(-F.dot(Zh), F.dot(hy));
      if (flat && n < passes) {
        // As the body rises over the hand its heel lifts, before the wrist is bent too far. From below, it hooks over the edge.
        const lift = bent - clamp(bent, HOOK, PRESS);
        if (Math.abs(lift) < 1e-3) break;
        Zh.applyAxisAngle(X, -0.7 * lift); flat = Zh.clone();
        continue;
      }
      if (n === passes) break;
      slant = clamp(slant - 0.8 * Math.sign(aside) * over(aside, EASY.side), ...slants(side));
      // roll the hand round the bar: the forearm's direction, turned back by the wrist's working bend
      cross.copy(F).addScaledVector(X, -F.dot(X));
      if (cross.lengthSq() > 1e-4) Y.copy(cross).normalize().applyAxisAngle(X, rest);
    }
    // which way round the forearm is, against the elbow's own hinge
    hinge.crossVectors(cross.copy(elbow).sub(shoulder), F).normalize();
    roll = side * Math.atan2(cross.crossVectors(hinge, hx).dot(F), hinge.dot(hx));
    if (roll < -Math.PI / 2) roll += 2 * Math.PI;
    return 0.05 * (swing - T.suit.elbowOut) ** 2 + 0.03 * slant ** 2 + over(aside, EASY.side) ** 2 + over(roll, EASY.roll) ** 2
      + 8 * over(aside, SIDEWAYS) ** 2;
  };
  const step = (SWING[1] - SWING[0]) / (TRIES - 1), cost = Array.from({ length: TRIES }, (_, i) => hang(SWING[0] + i * step, 5));
  const i = cost.indexOf(Math.min(...cost)), l = cost[i - 1], m = cost[i]!, r = cost[i + 1];
  hang(SWING[0] + step * (i + (l === undefined || r === undefined ? 0 : (l - r) / (2 * (l - 2 * m + r) || 1))), 10);
  const orientation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, Zh));
  return { shoulder, elbow, wrist, orientation, slant, joints: { back: bent, side: aside, roll } };
}
export type Solved = ReturnType<typeof solveArm>;
