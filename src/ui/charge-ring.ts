import type { WrenchCharge } from '../game/wrench-charge';
import { T } from '../tuning';

export interface RingLook {
  /** how much of the ring is closed, 0..1 */
  fill: number; alpha: number; ready: boolean;
  /** the burst at the ready moment, 1 falling to 0 */
  flash: number;
  /** the shockwave leaving the ring, 0..1 */
  shock: number;
  /** the glow while it's held ready: peaks on every beat of the hold sound */
  pulse: number;
}

/** what the ring shows for a charge: a pure function of it, so there is no separate state to fall out of step */
export function ringLook(c: Pick<WrenchCharge, 'charge' | 'ready' | 'readyFor'>): RingLook {
  const k = Math.min(1, c.charge * T.wrench.chargeTime / T.wrench.ringIn), w = T.wrench;
  return {
    fill: c.charge, alpha: k * k * (3 - 2 * k), ready: c.ready,
    flash: c.ready ? Math.max(0, 1 - c.readyFor / w.readyFlash) ** 2 : 0,
    shock: c.ready ? Math.min(1, c.readyFor / w.readyFlash) : 1,
    pulse: c.ready ? 0.5 + 0.5 * Math.cos(c.readyFor / w.readyBeat * Math.PI * 2) : 0,
  };
}

/** The Arc-Wrench's charge, around the crosshair where the player is already looking: two arcs climb from the bottom
 *  and lock together at the top, where the ring flashes, grows frost spikes and says what letting go will do. */
export class ChargeRing {
  private root = document.getElementById('chargering')!;
  private label = this.root.querySelector('.lbl')!;
  private does = 'FREEZE';
  private out = 0;
  private sig = '';

  /** off the screen at once (death, a new level) */
  reset() { this.out = 0; this.draw(null, 0); }

  /** does: what the blow will do to the boss in front of you, if there is one */
  update(c: WrenchCharge, dt: number, does = 'FREEZE') {
    if (does !== this.does) { this.does = does; this.label.textContent = `RELEASE TO ${does}`; }
    if (c.charge > 0) { const look = ringLook(c); this.out = look.alpha; this.draw(look, look.alpha); return; }
    this.out = Math.max(0, this.out - dt / T.wrench.ringOut);
    this.draw(null, this.out);
  }

  /** no look: the charge is gone, so whatever arc was showing only fades and can't read as ready */
  private draw(l: RingLook | null, alpha: number) {
    const sig = `${alpha.toFixed(3)}|${l ? `${l.fill.toFixed(4)}|${l.flash.toFixed(3)}|${l.shock.toFixed(3)}|${l.pulse.toFixed(3)}` : ''}`;
    if (sig === this.sig) return;
    this.sig = sig;
    const s = this.root.style;
    s.visibility = alpha > 0 ? '' : 'hidden'; // never 'visible': that would show through a hidden HUD
    s.opacity = alpha.toFixed(3);
    this.root.classList.toggle('ready', !!l?.ready);
    if (!l) return;
    s.setProperty('--fill', l.fill.toFixed(4));
    s.setProperty('--flash', l.flash.toFixed(3));
    s.setProperty('--shock', l.shock.toFixed(3));
    s.setProperty('--pulse', l.pulse.toFixed(3));
  }
}
