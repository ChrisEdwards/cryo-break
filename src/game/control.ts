// Restraints: who has taken which of the player's abilities away, and why.
// The Engineer's control is split into three abilities, each held back by any number of named owners at once:
//   move: walk, jump, dash, climb (the body still falls, lands and slides to a stop)
//   look: mouse look (the camera may be driven by something else, e.g. a guided moment)
//   act:  fire, swing, switch weapons, work machinery
// A guided moment holds all three; "look but don't move" (todo 1.d: the thaw, a lift arrival) holds move + act.
// Owners stack: an ability comes back only when every owner holding it has let go, so two systems can never hand
// control back early on each other's behalf. Pure logic, tested headless (tests/control.test.ts).

export type Ability = 'move' | 'look' | 'act';
export const ALL: readonly Ability[] = ['move', 'look', 'act'];

export class Restraint {
  private holds = new Map<string, ReadonlySet<Ability>>();

  /** `owner` holds these abilities back (replaces whatever that owner held before) */
  hold(owner: string, abilities: readonly Ability[] = ALL) { this.holds.set(owner, new Set(abilities)); }
  /** `owner` lets go of everything it held */
  release(owner: string) { this.holds.delete(owner); }
  /** may the player use this ability right now? */
  allows(a: Ability) { for (const s of this.holds.values()) if (s.has(a)) return false; return true; }
  /** is this owner holding anything? */
  holding(owner: string) { return this.holds.has(owner); }
  /** who is holding this ability back (debugging: __cryo.state()) */
  who(a?: Ability) { return [...this.holds].filter(([, s]) => !a || s.has(a)).map(([o]) => o); }
  clear() { this.holds.clear(); }
}
