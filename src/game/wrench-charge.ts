// The Arc-Wrench's charge: the one source of truth for how far the held swing has wound up and whether letting go now
// freezes. The swing, the charge ring (src/ui/charge-ring.ts), the sounds and the glow on the tool all read it, so what
// the player sees and hears can't disagree with what the hit does.
import { T } from '../tuning';

/** what happened this step: the wind-up began, it locked in at full, a beat passed while held there, or the trigger
 *  was let go: a plain swing until full charge, then a freezing strike */
export type ChargeEvent = 'start' | 'ready' | 'beat' | 'swing' | 'freeze';

/** the fraction at which a wind-up is worth a sound, so a swing held a hair too long stays quiet */
const AUDIBLE = 0.05;

export class WrenchCharge {
  /** seconds the trigger has been held */
  private held = 0;
  /** seconds since it locked in at full charge */
  private full = 0;

  /** The hand moves immediately. The last fifth of the draw follows the charge ring. */
  get pull() {
    const t = Math.min(1, this.held / T.wrench.pullback);
    return 0.8 * t * (2 - t) + 0.2 * this.charge;
  }
  /** 0 until a press is clearly a hold and not a tap, then up to 1 */
  get charge() { return Math.min(1, Math.max(0, (this.held - T.wrench.tap) / T.wrench.chargeTime)); }
  /** let go now and the strike freezes */
  get ready() { return this.charge >= 1; }
  get readyFor() { return this.full; }

  /** let it down without a swing: weapon switched, hands taken, death, pause, checkpoint */
  clear() { this.held = this.full = 0; }

  /** advance one step. `cooling`: the last swing hasn't recovered, so a release waits for it */
  step(dt: number, input: { fire: boolean; firePressed: boolean }, cooling: boolean): ChargeEvent | null {
    if (input.firePressed) {
      this.clear();
      // A quick click can begin and end between simulation steps.
      if (!input.fire) this.held = dt;
    }
    if (input.fire) {
      const was = this.charge, wasReady = this.ready, beats = Math.floor(this.full / T.wrench.readyBeat);
      this.held += dt;
      if (wasReady) {
        this.full += dt;
        return Math.floor(this.full / T.wrench.readyBeat) > beats ? 'beat' : null;
      }
      if (this.ready) return 'ready';
      return was < AUDIBLE && this.charge >= AUDIBLE ? 'start' : null;
    }
    if (this.held <= 0 || cooling) return null;
    const outcome = this.ready ? 'freeze' : 'swing';
    this.clear();
    return outcome;
  }
}
