// Hull ticks: the station's metal answering its own heat. Plates and frames expand as the hull warms and contract as
// it cools, and the stress lets go in small metallic ticks, the way a car engine ticks after a drive. No meter, no
// text: the player hears the station react to what they did (a flurry after a Nova shell, a crisp tick-tick as a
// Cryo-Break pulls the heat back out) and learns, without being told, that heat is something the station notices.
//
// The model: every change in station heat (heat.ts) loads stress into one of two pools, warming (expansion) or
// cooling (contraction). Each pool lets go as a Poisson process whose rate follows the stress stored, each tick
// relieving a fixed quantum, so a burst brings a cluster of ticks that thins out over seconds, and the number of
// ticks follows the size of the change. Now and then a tick comes as a double or triple ("tik… tik-tik"). A single
// big jump (a strike, the Cold Storage fireball) also brings one long groan of the whole structure.
//
// Pure logic with an injectable random source, tested headless (tests/hullticks.test.ts). The Game places each tick
// on real structure around the player and plays it (game.ts, playHullTick).

import { T } from '../tuning';

export type TickKind = 'expand' | 'contract';
export interface HullTick {
  kind: TickKind;
  /** 0..1: how hard it lets go (volume, a little pitch) */
  strength: number;
  /** a whole-structure groan rather than a tick */
  groan?: boolean;
}

export class HullTicks {
  /** stress stored in each pool, level units of heat change */
  warm = 0; cool = 0;
  /** what it has played (dev: __cryo.heat()) */
  readonly played = { expand: 0, contract: 0, groan: 0 };
  private last = NaN;
  private since = { warm: 99, cool: 99 };
  private follow: { at: number; kind: TickKind; strength: number }[] = [];
  private groanCool = 0;
  private t = 0;
  constructor(private rand: () => number = Math.random) {}

  /** advance by dt with the station heat now; returns the ticks to play this frame */
  update(dt: number, level: number): HullTick[] {
    const K = T.heat.ticks, out: HullTick[] = [];
    if (!(dt > 0)) return out;
    this.t += dt;
    // the first reading is where the station starts: no stress from nothing
    const d = Number.isNaN(this.last) ? 0 : level - this.last;
    this.last = level;
    // stress comes from fast change: the slow drift of a hull radiating over minutes (or a furnace's steady warming)
    // relaxes without a sound
    const fast = Math.max(0, Math.abs(d) - K.still * dt);
    if (d > 0) this.warm += fast; else this.cool += fast;
    // one big jump in a single frame: the whole structure groans (once in a while, not for every blast)
    this.groanCool -= dt;
    if (Math.abs(d) >= K.groanAt && this.groanCool <= 0) {
      this.groanCool = K.groanGap;
      out.push({ kind: d > 0 ? 'expand' : 'contract', strength: Math.min(1, Math.abs(d) / K.groanFull), groan: true });
    }
    // release: each pool ticks at a rate set by its stress, capped, with a minimum gap between ticks
    for (const kind of ['warm', 'cool'] as const) {
      this.since[kind] += dt;
      const s = this[kind];
      if (s <= 0) continue;
      const rate = Math.min(K.maxRate, s / (K.quantum * K.release));
      if (this.since[kind] >= K.minGap && this.rand() < 1 - Math.exp(-rate * dt)) {
        const tk: TickKind = kind === 'warm' ? 'expand' : 'contract';
        const strength = Math.min(1, 0.45 + (s / K.loud) * 0.55) * (0.8 + this.rand() * 0.2);
        out.push({ kind: tk, strength });
        this[kind] = Math.max(0, s - K.quantum);
        this.since[kind] = 0;
        // tik… tik-tik: the plate next to it lets go too
        if (this.rand() < K.cluster) {
          const n = this.rand() < 0.3 ? 2 : 1;
          for (let i = 1; i <= n; i++) this.follow.push({ at: this.t + i * (K.clusterGap + this.rand() * K.clusterGap), kind: tk, strength: strength * (0.55 + this.rand() * 0.3) });
        }
      }
      // what never gets ticked out relaxes silently, so a trace of stress can't tick forever (but a pool still being
      // fed, a sliver a frame as the plume fades, keeps every sliver: at a high frame rate each one is tiny)
      this[kind] *= Math.exp(-dt / K.relax);
      const fed = kind === 'warm' ? d > 0 : d < 0;
      if (!fed && this[kind] < K.quantum * 0.05) this[kind] = 0;
    }
    if (this.follow.length) {
      this.follow = this.follow.filter((f) => (f.at <= this.t ? (out.push({ kind: f.kind, strength: f.strength }), false) : true));
    }
    for (const tk of out) this.played[tk.groan ? 'groan' : tk.kind]++;
    return out;
  }

  /** forget everything (a level starting over) */
  reset(level = NaN) { this.warm = this.cool = 0; this.last = level; this.follow = []; this.groanCool = 0; }
}
