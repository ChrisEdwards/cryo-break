// The quench gun's reload: one clock, in seconds since the shot. The gun's pose, the hand, the sounds and the HUD all read it, so
// none of them can drift apart. It runs whether the gun is out or away, which is why switching guns can't shorten it.
import { T } from '../tuning';

const K = T.quench.reload;
/** What happens on the way, in order. */
export const BEATS = ['drop', 'eject', 'reach', 'shove', 'seat', 'shut', 'ready'] as const;
export type Beat = (typeof BEATS)[number];
const when = (b: Beat) => (b === 'ready' ? K.seconds : K[b]);

export class QuenchReload {
  /** Seconds since the shot, up to the whole reload. */
  t: number = K.seconds;
  /** Nobody has worked the gun yet: it is as loaded as its canisters allow, and that takes no time. */
  private untouched = true;
  /** It stands open, waiting for a canister you don't have. */
  empty = false;

  get ready() { return this.t >= K.seconds; }
  get progress() { return this.t / K.seconds; }

  /** A new gun, a restart, a new level. */
  reset() { this.t = K.seconds; this.untouched = true; this.empty = false; }
  /** The canister in it has gone. */
  fire() { this.t = 0; this.untouched = false; }

  /** `canisters` counts every one you have, the loaded one too. `held`: the hands are on something else, and the clock waits.
   *  Returns the beats this step passed. */
  step(dt: number, canisters: number, held = false): Beat[] {
    if (canisters <= 0 && this.t >= K.reach) {
      // the last one has gone (or never was): open, until you find another
      this.t = K.reach;
      this.empty = true;
      return [];
    }
    if (this.untouched && this.empty) this.reset();
    if (this.ready || held) return [];
    const from = this.empty ? K.reach - 1e-6 : this.t; // a canister at last: the hand sets out
    this.t = Math.min(this.t + dt, canisters > 0 ? K.seconds : K.reach);
    this.empty = canisters <= 0 && this.t >= K.reach;
    return BEATS.filter((b) => {
      const at = when(b);
      return from < at && this.t >= at && !(b === 'reach' && canisters <= 0);
    });
  }
}
