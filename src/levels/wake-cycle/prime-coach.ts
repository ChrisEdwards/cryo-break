// SPARK teaches you Bulwark Prime while you fight it: a charged wrench smashes a shield outright, and a coolant canister
// freezes it, shields and all. Each is said once in general. After that he only speaks up when it is of use that second (a
// canister beside it, in your sight), and never about something you have already done.
import * as THREE from 'three';
import type { Canister, Game } from '../../game/game';
import type { Prime } from '../../game/prime';
import { Q_WORLD } from '../../game/physics';

export const COACH = {
  charge: 16, // s with every shield still up before he explains how to charge
  coolant: 8, // s into the fight that he explains coolant
  beside: 4.2, // m from it at which a canister is sure to freeze it (T.prime.canisterCold)
  view: 0.8, // how near the middle of your view that canister has to be (cosine), and for how long, s
  seen: 0.3,
} as const;

export class PrimeCoach {
  private t = 0;
  private seen = 0;
  private explained = false;

  constructor(private g: Game, private prime: Prime) {
    g.say('spark', 'Heavy security frame! A charged wrench breaks those shields!', { priority: 'urgent', maxWait: 6, valid: () => !prime.dead && prime.shieldsUp && !prime.smashed });
  }

  /** this one can be frozen by a canister right now */
  private get open() { const p = this.prime; return !p.dead && p.frozen <= 0 && p.reel <= 0; }
  private near(c: Canister) { return !c.dead && !c.drop && this.prime.nearestPart(c.pos).c.distanceTo(c.pos) < COACH.beside; }
  private inView(c: Canister) {
    const g = this.g, eye = g.player.eye(), to = c.pos.clone().sub(eye), d = to.length();
    to.divideScalar(d);
    return to.dot(g.player.forward()) > COACH.view && !g.script.obscures?.(eye, c.pos) && !g.physics.ray(eye, to, d, Q_WORLD, c.collider ?? undefined);
  }

  update(dt: number) {
    const g = this.g, p = this.prime;
    if (p.dead) return;
    this.t += dt;
    if (!p.smashed && this.t > COACH.charge && p.segs.every((s) => s.hp > 0)) {
      g.say('spark', 'Hold the swing until the wrench locks! Then hit the shields!', { key: 'prime_charge', limit: 1, priority: 'urgent', valid: () => !p.dead && p.shieldsUp && !p.smashed });
    }
    if (p.cooled || !this.open) { this.seen = 0; return; }
    if (!this.explained && this.t > COACH.coolant) {
      this.explained = true;
      g.say('spark', "Coolant freezes it right through the shields! Shoot a canister beside it!", { key: 'prime_coolant', limit: 1, priority: 'urgent', maxWait: 12, valid: () => !p.dead && !p.cooled });
      if (!g.canisters.some((c) => !c.dead && Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 20)) g.dropCanister(); // something to try it on
      return;
    }
    const c = g.canisters.find((k) => this.near(k) && this.inView(k));
    this.seen = c ? this.seen + dt : 0;
    if (c && this.seen > COACH.seen) {
      g.say('spark', "There's a canister right beside it! Shoot it!", { key: 'prime_beside', cooldown: 14, limit: 3, priority: 'urgent', maxWait: 0.6, valid: () => this.open && this.near(c) });
    }
  }
}
