// HALCYON sends more: the heat Director (docs/building-blocks.md; STORY.md Part 6, locked: "past a threshold, HALCYON sends
// more ... and says so as it sends them"). Pure logic with no three.js, tested headless (tests/reinforce.test.ts).
// The physical side (the ports, the units, the HUD) is heat-director.ts.
//
// The rule, exactly (the meter turning HIGH is the same line; the HUD never names it):
//   - The bar in HIGH or above (`StationHeat.reinforcementBandReached`: raw heat, hot or above, with the band's
//     cooling hysteresis, and it covers jumps straight past hot) earns a squad...
//   - ...once the cooldown since the last dispatch has run out. Staying hot earns another squad each cooldown.
//   - Never more than the level's budget, never more than `maxLiveSquads` out at once, and never past the live-robot
//     cap (DESIGN.md §9.4 allows 16 active enemies; the cap leaves room for a wave released mid-arrival).
//
// The order of events (no promise HALCYON can't keep, no promise she breaks):
//   1. commit: a port that can deliver this squad to the player right now is reserved, and the budget spent...
//   2. promise: ...and only then HALCYON says so. The port's warning starts: beacon, klaxon, units spooling up.
//   3. Committed means it comes, even if you cool down during the warning.
//   4. dispatch: at the end of the warning everything is checked again. A quiet beat (a guided moment, a story
//      ceasefire, death) hushes the warning; it restarts in full afterwards, so you always get the whole telegraph.
//      A port that went bad (you sprinted into another zone, stand in its lane) hands the squad to another; with none
//      it waits, and after `strandedFor` it stands down and the budget is refunded. Over the live cap it waits at the
//      door, lit.
//   5. open: the doors open, the cooldown starts, and the units are the Game's (heat-director.ts) until they're gone.

import { T } from '../tuning';

export type Rng = () => number;

/** one squad a level may field: the robots in it, and how often it's picked against the others */
export interface SquadDef { units: string[]; weight?: number }
/** a level's heat response: how many squads it may send in all, and which ones */
export interface ReinforceDef {
  budget: number; squads: SquadDef[];
  /** Seconds after dispatch before another promise. Defaults to the shared cooldown. */
  cooldown?: number;
  /** the level's own doors squads may come through: all of them by default; false for none, or a list of door ids */
  doors?: boolean | string[];
}

/** room a robot takes in a port (a Bulwark fills a gate's row) */
export const UNIT_SLOTS: Record<string, number> = { bulwark: 2, strider: 2, torch: 2, hauler: 3 };
export const slotsFor = (units: readonly string[]) => units.reduce((n, u) => n + (UNIT_SLOTS[u] ?? 1), 0);

/** what the Director needs to know about one port, this moment (the Game measures it) */
export interface PortStatus {
  id: string;
  /** the robot types it can deliver */
  accepts: readonly string[];
  /** slots inside (see UNIT_SLOTS) */
  capacity: number;
  /** serving another squad (arming, open, closing) */
  busy: boolean;
  /** how good a place it is to deliver a squad to the player now (higher is better); null: unusable (another zone,
   *  out of range, the player in its lane or behind its mouth) */
  score: number | null;
}

/** the world, as the Director sees it each tick */
export interface DirectorView {
  /** a response is possible at all: the level has ports and the player can see the meter */
  enabled: boolean;
  /** the heat is at or past HALCYON's mark */
  hot: boolean;
  /** a quiet beat: nothing new may arrive (story ceasefire, guided moment, death) */
  held: boolean;
  /** robots fighting now (not stowed in a port, not waiting on a later wave stage) */
  active: number;
  ports: readonly PortStatus[];
}

export type SquadPhase = 'inbound' | 'open';
export interface Squad {
  id: number;
  /** 1 for the first squad this level */
  n: number;
  units: string[];
  port: string;
  phase: SquadPhase;
  /** seconds into its warning (inbound) */
  t: number;
  /** its warning is suspended (a quiet beat, or no port can take it) */
  hushed: boolean;
  /** seconds without any port that can take it */
  stranded: number;
}

/** what the Game does at each step (heat-director.ts) */
export interface DirectorSink {
  /** a squad is committed: HALCYON says so. Its units take their berths behind the port's closed doors */
  promise(s: Squad): void;
  /** the warning starts (or restarts, in full) at s.port */
  warn(s: Squad): void;
  /** the warning is suspended: beacon and klaxon off, units still waiting */
  hush(s: Squad): void;
  /** the squad moves to another port (its units leave the old one unseen) */
  reroute(s: Squad, from: string): void;
  /** dispatch: the doors open and the units come out */
  open(s: Squad): void;
  /** the squad is called off before it arrived: units leave unseen, budget refunded */
  standDown(s: Squad, why: 'stranded' | 'script'): void;
}

const R = () => T.reinforce;

export class Reinforcements {
  squads: Squad[] = [];
  spent = 0;
  /** seconds until staying hot may earn another squad */
  cooldown = 0;
  readonly stats = { promised: 0, dispatched: 0, refunded: 0 };
  private seq = 0;

  /** extra: robots added to (or, negative, taken from) every squad, by difficulty */
  constructor(public def: ReinforceDef, private sink: DirectorSink, private rng: Rng = Math.random, public extra = 0) {}

  get budget() { return this.def.budget; }
  get left() { return Math.max(0, this.def.budget - this.spent); }
  /** the squad being warned of, if any (at most one at a time) */
  get pending(): Squad | null { return this.squads.find((s) => s.phase === 'inbound') ?? null; }
  get out() { return this.squads.filter((s) => s.phase === 'open').length; }

  update(dt: number, v: DirectorView) {
    if (!(dt > 0)) return;
    this.cooldown = Math.max(0, this.cooldown - dt);
    const p = this.pending;
    if (p) this.drive(p, dt, v);
    else this.consider(v);
  }

  /** the squad's robots are all gone (destroyed, or recalled): it no longer counts as out */
  cleared(id: number) { this.squads = this.squads.filter((s) => s.id !== id); }

  /** the player is back at a checkpoint: a breather before anything new, and a pending squad's warning starts over */
  respawn() {
    this.cooldown = Math.max(this.cooldown, R().respawnGrace);
    const p = this.pending;
    if (p && !p.hushed) { p.hushed = true; this.sink.hush(p); }
  }

  /** the squad is found early (you opened the door it's waiting behind, or shot one of them): it comes now. Still
   *  promised first, still counted, and the cooldown starts as at any dispatch */
  rush(id: number) {
    const s = this.pending;
    if (!s || s.id !== id) return false;
    s.phase = 'open'; s.hushed = false;
    this.cooldown = this.def.cooldown ?? R().cooldown;
    this.stats.dispatched++;
    this.sink.open(s);
    return true;
  }

  /** the level calls off a squad that hasn't arrived (the Heart's quiet stretch). Refunds its budget */
  standDown(why: 'stranded' | 'script' = 'script') {
    const p = this.pending;
    if (!p) return false;
    this.squads = this.squads.filter((s) => s !== p);
    this.spent--; this.stats.refunded++;
    this.sink.standDown(p, why);
    return true;
  }

  /** a squad, as this difficulty fields it: one more of its last robot on Ironclad, one fewer on Operator (never none) */
  sized(units: readonly string[]) {
    const out = [...units];
    for (let i = 0; i < this.extra; i++) out.push(units[units.length - 1]!);
    for (let i = 0; i > this.extra && out.length > 1; i--) out.pop();
    return out;
  }

  private consider(v: DirectorView) {
    const r = R();
    if (!v.enabled || v.held || !v.hot || this.cooldown > 0 || this.left <= 0 || this.out >= r.maxLiveSquads) return;
    const plan = this.plan(v);
    if (!plan) return;
    // 1. reserve the port and the budget...
    this.spent++; this.stats.promised++;
    const s: Squad = { id: ++this.seq, n: this.stats.promised, units: plan.units, port: plan.port, phase: 'inbound', t: 0, hushed: false, stranded: 0 };
    this.squads.push(s);
    // 2. ...then promise, and start the warning
    this.sink.promise(s);
    this.sink.warn(s);
  }

  /** the best port that can take some squad now, and which squad (weighted among the ones it can take) */
  private plan(v: DirectorView): { port: string; units: string[] } | null {
    const cap = R().liveCap - v.active;
    const options = this.def.squads.map((d) => ({ units: this.sized(d.units), w: d.weight ?? 1 })).filter((o) => o.units.length <= cap);
    const ports = v.ports.filter((p) => p.score !== null && !p.busy).sort((a, b) => b.score! - a.score!);
    for (const p of ports) {
      const fit = options.filter((o) => fits(p, o.units));
      if (!fit.length) continue;
      let k = this.rng() * fit.reduce((n, o) => n + o.w, 0);
      const pick = fit.find((o) => (k -= o.w) < 0) ?? fit[fit.length - 1]!;
      return { port: p.id, units: pick.units };
    }
    return null;
  }

  private drive(s: Squad, dt: number, v: DirectorView) {
    const r = R();
    if (v.held || !v.enabled) { if (!s.hushed) { s.hushed = true; this.sink.hush(s); } return; }
    const port = v.ports.find((p) => p.id === s.port);
    if (!port || port.score === null) {
      // its port went bad: hand the squad to the best other one that can take it, from the top of its warning
      const alt = v.ports.filter((p) => p.id !== s.port && p.score !== null && !p.busy && fits(p, s.units)).sort((a, b) => b.score! - a.score!)[0];
      if (alt) {
        const from = s.port;
        s.port = alt.id; s.t = 0; s.hushed = false; s.stranded = 0;
        this.sink.reroute(s, from);
        this.sink.warn(s);
        return;
      }
      if (!s.hushed) { s.hushed = true; this.sink.hush(s); }
      s.stranded += dt;
      if (s.stranded >= r.strandedFor) this.standDown('stranded');
      return;
    }
    s.stranded = 0;
    if (s.hushed) { s.hushed = false; s.t = 0; this.sink.warn(s); return; } // back from a quiet beat: the whole warning again
    s.t = Math.min(r.warn, s.t + dt);
    if (s.t < r.warn) return;
    // 4. dispatch: still room on the field? (else it waits at the door, lit)
    if (v.active + s.units.length > r.liveCap) return;
    s.phase = 'open';
    this.cooldown = this.def.cooldown ?? r.cooldown;
    this.stats.dispatched++;
    this.sink.open(s);
  }
}

function fits(p: PortStatus, units: readonly string[]) {
  return units.every((u) => p.accepts.includes(u)) && slotsFor(units) <= p.capacity;
}

// ------------------------------------------------------------------ HALCYON's promise
// docs/level-2/script.md, squad lines (decision 144): the first squad always gets the locked line; then a rotation that never says the
// same line twice in a row, and the two "rising" lines only while the heat really is climbing (trendK).

// written as { who, text } so the voice script and the clip test find them (src/audio/lines.ts)
const FIRST = { who: 'halcyon', text: 'You are running hot, Engineer. I am sending help.' };
export const SQUAD_LINE_FIRST = FIRST.text;
export const SQUAD_LINES: readonly { who: 'halcyon'; text: string; rising?: boolean }[] = [
  { who: 'halcyon', text: 'Please cool down, Engineer. I would rather send units than lose sleepers.' },
  { who: 'halcyon', text: 'Every degree you add is a risk to fourteen hundred people. More units are coming.' },
  { who: 'halcyon', text: 'That heat is a signal. I am sending units before something else answers it.' },
  { who: 'halcyon', text: 'Your temperature is rising, Engineer. So is my response.', rising: true },
  { who: 'halcyon', text: 'You leave me no gentler treatment. More units are coming.' },
  { who: 'halcyon', text: 'Hull temperature climbing. Units dispatched.', rising: true },
];

/** a shuffle bag: every line is heard before any repeats, and never the same line twice in a row */
export class SquadLines {
  private bag: string[] = [];
  last: string | null = null;
  constructor(private rng: Rng = Math.random) {}
  pick(n: number, trendK: number): string {
    if (n <= 1 && this.last === null) return (this.last = SQUAD_LINE_FIRST);
    const rising = trendK >= T.reinforce.risingK;
    const ok = (t: string) => t !== this.last && (rising || !SQUAD_LINES.find((l) => l.text === t)?.rising);
    if (!this.bag.some(ok)) this.bag = SQUAD_LINES.map((l) => l.text).sort(() => this.rng() - 0.5);
    const i = this.bag.findIndex(ok);
    const text = i >= 0 ? this.bag.splice(i, 1)[0]! : SQUAD_LINES.find((l) => !l.rising && l.text !== this.last)!.text;
    return (this.last = text);
  }
}

// ------------------------------------------------------------------ the grade
/** the level report's score (see Game.grade). Squad robots don't earn kill points, and a level with a heat response
 *  pays a bonus for drawing fewer squads: playing cold is never worse for your grade than playing hot. */
export interface GradeInput {
  kills: number; squadKills: number; secrets: number; cryo: number; bestChain: number; deaths: number;
  time: number; par: number;
  /** squads promised / the level's budget (absent: the level has no heat response) */
  squads?: { called: number; budget: number };
}
export function gradeScore(s: GradeInput) {
  let score = 0;
  score += Math.min(30, Math.max(0, s.kills - s.squadKills) * 0.7);
  score += s.secrets * 6;
  score += Math.min(15, s.cryo * 2);
  score += Math.min(10, s.bestChain);
  score += s.time < s.par ? 15 : Math.max(0, 15 - (s.time - s.par) / 20);
  if (s.squads && s.squads.budget > 0) score += T.reinforce.coldBonus * Math.max(0, 1 - s.squads.called / s.squads.budget);
  score -= s.deaths * 4;
  return score;
}
export const gradeLetter = (score: number) => score >= 70 ? 'S' : score >= 55 ? 'A' : score >= 40 ? 'B' : score >= 25 ? 'C' : 'D';
