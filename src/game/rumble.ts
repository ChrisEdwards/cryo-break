// The controller's motors. Anything in the game may ask for a blow (`hit`) or a steady shake for as long as it keeps asking
// (`hold`); each motor takes the strongest of what is asked, and only a pad that is in the player's hands feels it.
export interface Motors { vibrationActuator?: { playEffect(type: 'dual-rumble', o: { duration: number; strongMagnitude: number; weakMagnitude: number }): Promise<unknown>; reset?(): Promise<unknown> } | null }
interface Blow { strong: number; weak: number; t: number; time: number }

/** an effect outlives the gap to the next one, and no more: a stalled page must not leave the pad shaking */
const SPAN = 140, EVERY = 0.06, GONE = 0.12;
const quiet = (p: Promise<unknown> | undefined) => { p?.catch?.(() => { /* unplugged, or a pad without motors */ }); };

export class Rumble {
  /** the player's setting: 0 is off */
  level = 1;
  /** what the motors are being asked for now, 0..1 */
  strong = 0; weak = 0;
  private blows: Blow[] = []; private holds = new Map<string, Blow>();
  private wait = 0; private sent: Motors | null = null;

  /** `strong` is the heavy motor (thumps), `weak` the light one (buzz) */
  hit(strong: number, weak: number, seconds: number) { if (strong > 0.02 || weak > 0.02) this.blows.push({ strong, weak, t: 0, time: seconds }); }
  hold(key: string, strong: number, weak: number) { this.holds.set(key, { strong, weak, t: 0, time: GONE }); }
  clear() { this.blows.length = 0; this.holds.clear(); }

  /** every frame, on real time. `pad`: the one in hand, or null (paused, in a menu, on the keyboard) */
  update(dt: number, pad: Motors | null) {
    let strong = 0, weak = 0;
    this.blows = this.blows.filter((b) => {
      const k = 1 - b.t / b.time; // full on the first frame, then dying away
      strong = Math.max(strong, b.strong * k * k); weak = Math.max(weak, b.weak * k);
      return (b.t += dt) < b.time;
    });
    for (const [key, h] of this.holds) { strong = Math.max(strong, h.strong); weak = Math.max(weak, h.weak); if ((h.t += dt) >= h.time) this.holds.delete(key); }
    const scale = pad ? this.level : 0;
    const jump = Math.min(1, strong * scale) > this.strong + 0.15; // a blow doesn't wait its turn
    this.strong = Math.min(1, strong * scale); this.weak = Math.min(1, weak * scale);
    if (this.sent && this.sent !== pad) this.stop();
    if (!pad?.vibrationActuator) return;
    this.wait -= dt;
    if (this.strong < 0.02 && this.weak < 0.02) { if (this.sent) this.stop(); return; }
    if (this.wait > 0 && !jump) return;
    this.wait = EVERY; this.sent = pad;
    quiet(pad.vibrationActuator.playEffect('dual-rumble', { duration: SPAN, strongMagnitude: this.strong, weakMagnitude: this.weak }));
  }
  private stop() { quiet(this.sent?.vibrationActuator?.reset?.()); this.sent = null; this.wait = 0; }
}
export const rumble = new Rumble();
