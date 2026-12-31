// Focus: the visor's magnifier, for reading a note on the floor or a label across a room. Hold F or the right mouse button,
// or tap it to leave it on (a trackpad can't hold a button and look around). L2 only holds: it is the pad's precision aim too.
// It never slows you, and it is not a gun sight: a shot, a hit, a weapon change or a busy hand drops it, and a button that was
// down at the time has to be let go before it counts again. Pure logic, tested headless (tests/focus.test.ts).
import { T } from '../tuning';

export interface FocusInput {
  /** F or the right mouse button is down */
  key: boolean;
  /** L2 is down */
  pad: boolean;
  /** false drops it: firing, dead, hands busy, or something else has the view */
  allowed: boolean;
}

export class Focus {
  private latched = false;
  private pressing = false;
  private spent = false;
  private wasKey = false;
  private held = 0;
  private t = 0;
  on = false;

  /** 0 (your own eyes) to 1 (fully zoomed), eased */
  get amount() { return this.t * this.t * (3 - 2 * this.t); }
  /** equal steps of `amount` look like equal steps of zoom */
  get magnification() { return T.focus.zoom ** this.amount; }
  /** What to multiply mouse look by, so the picture moves under the hand as it does unzoomed. `precision`: the part of that
   *  the pad's L2 has already taken off. */
  look(precision = 1) { return Math.min(1, 1 / (this.magnification * precision)); }

  drop() { this.latched = this.pressing = false; this.spent = true; }

  /** advance by real time; says when it comes up or goes away */
  step(dt: number, { key, pad, allowed }: FocusInput): 'in' | 'out' | null {
    if (!key && !pad) this.spent = false;
    if (!allowed) this.drop();
    if (key && !this.wasKey && !this.spent) {
      if (this.latched) this.drop();
      else { this.pressing = true; this.held = 0; }
    }
    if (this.pressing) {
      if (key) this.held += dt;
      else { this.pressing = false; this.latched = this.held < T.focus.tap; }
    }
    this.wasKey = key;
    const was = this.on;
    this.on = this.latched || this.pressing || (pad && !this.spent);
    this.t = Math.min(1, Math.max(0, this.t + (this.on ? dt / T.focus.timeIn : -dt / T.focus.timeOut)));
    return this.on === was ? null : this.on ? 'in' : 'out';
  }
}
