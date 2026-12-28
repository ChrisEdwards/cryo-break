// The quench gun's reload as a performance. Pure numbers: given the clock (`game/quench-reload.ts`), where the gun is held, how far
// it stands open, and where the hand carries the canister. Every key hangs on a beat in `T.quench.reload`.
//
// What makes it heavy: the barrel falls faster than the hands follow and bounces on its stop; the hand arrives and lines up before it
// shoves; the gun gives under the shove; and the wrist winds up the wrong way before it flicks. Each arrival overshoots and settles.
import { T } from '../tuning';
import type { QuenchParts } from './quench-gun';

/** Time, value, and how it arrives: `hit` comes in at full speed and stops dead there (a stop, a clunk). Otherwise it eases. */
type Key = readonly [t: number, v: number, how?: 'hit'];

/** A smooth curve through the keys that never swings past one: the overshoots are drawn, not accidents. */
export function curve(keys: readonly Key[], t: number) {
  const n = keys.length;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[n - 1]![0]) return keys[n - 1]![1];
  let i = 0;
  while (t >= keys[i + 1]![0]) i++;
  const a = keys[i]!, b = keys[i + 1]!, h = b[0] - a[0], rise = (b[1] - a[1]) / h;
  const slope = (j: number) => {
    if (j <= 0 || j >= n - 1) return 0;
    const p = keys[j - 1]!, q = keys[j]!, r = keys[j + 1]!, l = (q[1] - p[1]) / (q[0] - p[0]), m = (r[1] - q[1]) / (r[0] - q[0]);
    return l * m <= 0 ? 0 : (2 * l * m) / (l + m);
  };
  const m0 = a[2] === 'hit' ? 0 : slope(i), m1 = b[2] === 'hit' ? 1.8 * rise : slope(i + 1);
  const u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * m1;
}

const B = T.quench.reload, END = B.seconds;
/** The far end of the barrel's drop, radians. */
export const OPEN = 1.18;

// ---- the gun, from where it is held at rest: metres right, up and back, radians of pitch (muzzle up), yaw (muzzle left), roll (top left)
// Open, it lies canted over the wrist: the receiver points up the middle, and the barrel hangs away to the right with its mouth to the left hand.
const HELD = {
  x: [[0, 0], [0.08, 0.004], [0.4, -0.098], [0.72, -0.1], [B.seat, -0.078, 'hit'], [B.seat + 0.09, -0.102], [B.shut - 0.06, -0.115], [B.shut + 0.05, -0.02], [B.shut + 0.16, 0.006], [END, 0]],
  y: [[0, 0], [0.07, 0.012], [B.drop + 0.07, -0.02], [0.42, -0.024], [0.72, -0.02], [B.seat, -0.036, 'hit'], [B.seat + 0.09, -0.02], [B.shut - 0.06, -0.05], [B.shut + 0.02, 0.03], [B.shut + 0.16, -0.01], [END, 0]],
  z: [[0, 0], [0.05, 0.03], [0.4, -0.015], [0.72, -0.012], [B.seat, -0.04, 'hit'], [B.seat + 0.1, -0.012], [B.shut - 0.04, 0.01], [B.shut + 0.05, -0.04], [END, 0]],
  pitch: [[0, 0], [0.06, 0.1], [B.drop + 0.06, 0.07], [0.42, 0.57], [0.72, 0.55], [B.seat, 0.47, 'hit'], [B.seat + 0.08, 0.55], [B.shut - 0.07, 0.3], [B.shut + 0.015, 0.52], [B.shut + 0.17, -0.045], [B.shut + 0.25, 0.01], [END, 0]],
  yaw: [[0, 0], [0.09, 0.02], [0.42, -0.06], [0.72, -0.05], [B.seat, -0.13, 'hit'], [B.seat + 0.1, -0.04], [B.shut - 0.06, -0.2], [B.shut + 0.05, 0.04], [B.shut + 0.17, -0.015], [END, 0]],
  roll: [[0, 0], [0.08, -0.06], [0.43, 0.84], [0.6, 0.79], [0.74, 0.8], [B.seat, 0.72, 'hit'], [B.seat + 0.1, 0.8], [B.shut - 0.06, 1.0], [B.shut + 0.035, -0.12], [B.shut + 0.17, 0.035], [END, 0]],
} as const satisfies Record<string, readonly Key[]>;

const HINGE: readonly Key[] = [[0, 0], [B.drop, 0], [B.drop + 0.12, OPEN, 'hit'], [B.drop + 0.185, OPEN * 0.88], [B.drop + 0.25, OPEN, 'hit'], [B.drop + 0.29, OPEN * 0.965], [B.drop + 0.34, OPEN],
  [B.shove, OPEN], [B.seat, OPEN * 1.03, 'hit'], [B.seat + 0.08, OPEN * 0.98], [B.shut - 0.07, OPEN * 1.02], [B.shut, 0, 'hit'], [B.shut + 0.035, 0.045], [B.shut + 0.075, 0]];
const JACKET: readonly Key[] = [[0, 0], [0.035, 0.05, 'hit'], [B.drop + 0.03, 0.006], [B.drop + 0.09, 0], [B.shut, 0], [B.shut + 0.03, 0.016, 'hit'], [B.shut + 0.16, 0]];
const TWIST: readonly Key[] = [[0, 0], [0.05, 0], [B.drop, 0.42, 'hit'], [B.shut + 0.01, 0.42], [B.shut + 0.075, 0, 'hit']];

/** The canister going in, from its seat: metres back along the chamber. It stops 9 mm proud, and the breech drives it home. */
const PROUD = 0.009;
const FEED: readonly Key[] = [[0.7, 0.16], [0.77, 0.125], [B.shove, 0.1], [B.seat, PROUD, 'hit'], [B.shut - 0.03, PROUD], [B.shut, 0, 'hit']];
const MIST: readonly Key[] = [[B.drop, 0.3], [B.drop + 0.04, 1], [B.drop + 0.16, 0.9], [B.reach, 0.32], [B.shove - 0.04, 0.22], [B.seat, 0]];
const EJECT: readonly Key[] = [[B.eject - 0.035, 0], [B.eject, 0.012], [B.eject + 0.05, 0.12]];

// ---- the left hand
/** 0 out of the picture, 1 lined up with the chamber. */
const CARRY: readonly Key[] = [[B.reach - 0.02, 0], [B.reach + 0.09, 0.5], [B.reach + 0.17, 0.78], [0.72, 1]];
const LEAVE: readonly Key[] = [[B.seat + 0.045, 0], [B.seat + 0.13, 0.22], [B.shut + 0.05, 1]];
/** Fingers round the canister, until the collar is in their way. */
const GRIP: readonly Key[] = [[B.shove - 0.04, 1], [B.shove + 0.05, 0], [END, 0]];

export interface HandPose {
  /** the share of the way from below the picture to the chamber, and from the chamber back down */
  carry: number;
  leave: number;
  /** metres its canister (or the one it has just let go) stands out of its seat */
  feed: number;
  grip: number;
  holding: boolean;
}
export interface ReloadPose { held: Record<keyof typeof HELD, number>; parts: QuenchParts; hand: HandPose | null; mist: number }

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** One winding coming up: it catches, dips, then burns, and all three flash together as the gun is ready. */
function coil(t: number, i: number) {
  const from = B.shut + 0.03 + i * 0.075, u = clamp((t - from) / 0.11), flash = clamp((t - END + 0.075) / 0.05);
  return u <= 0 ? 0.02 : u * (1 - 0.45 * Math.sin(u * Math.PI * 2) ** 2) + 0.9 * flash;
}

/** `since`: seconds since the shot. `idle`: seconds since the reload ended, for the glow to settle. `slack`: 0..1, standing open with nothing to load. */
export function reloadPose(since: number, idle = Infinity, slack = 0): ReloadPose {
  const t = Math.min(since, END), done = since >= END, ease = 1 - 0.5 * slack;
  const held = Object.fromEntries(Object.entries(HELD).map(([k, keys]) => [k, curve(keys, t) * ease])) as ReloadPose['held'];
  held.y -= 0.035 * slack;
  const spent = t < B.eject + 0.05, loaded = t >= B.seat, cool = done ? 0.9 * Math.exp(-idle * 9) : 0;
  const glow = (i: number) => t < B.drop ? 1 - clamp(t / B.drop) * 0.98 : done ? 1 + cool : coil(t, i);
  return {
    held,
    parts: {
      hinge: curve(HINGE, t), jacket: curve(JACKET, t), twist: curve(TWIST, t),
      flask: spent && !done ? (t >= B.eject ? null : 'spent') : loaded ? 'fresh' : null,
      out: spent && !done ? curve(EJECT, t) : loaded ? curve(FEED, t) : 0,
      coils: [glow(0), glow(1), glow(2)],
    },
    hand: t > B.reach - 0.02 && t < B.shut + 0.06 && slack < 1
      ? { carry: curve(CARRY, t), leave: curve(LEAVE, t), feed: curve(FEED, t), grip: curve(GRIP, t), holding: t < B.seat }
      : null,
    // cold air rolling out of the open breech
    mist: done || t < B.drop ? 0 : curve(MIST, t),
  };
}
