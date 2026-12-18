// THE COUNT: everyone aboard, pod by pod (STORY.md Part 7, "The count"). HALCYON's vault telemetry as a model the
// screens draw from: the atrium's sleeper board, the side walls' occupancy maps and the vault's status terminal all
// read this one object, so no two screens can ever disagree.
//
//   residents   everyone aboard, the player included: 2,184 at the start, 1,472 after the strike, unchanged at the end
//   awake       how many of them are out of their pods: 1 (you), and 0 again when you lie back down (the ending)
//   in cryosleep  residents − awake: the ending's "asleep goes up by one"
//
// The vault is laid out as it is built: 12 bays of 182 pods (14 × 13), six bays across, two rows. Pod 2-07, yours, is
// in bay 2 with 2-08 and 2-09 (your wife and daughter) beside it. A loss is physical: the pods that go are the ones
// nearest where the damage landed, a ragged blob across neighbouring bays, never your own. Their telemetry drops out
// as a wave from that point, slow at first, then an avalanche, then a long tail of stragglers, and the count falls
// in lockstep, one pod at a time: the number on the board IS the cells going dark.
//
// Pure (no three.js): tests/sleepers.test.ts.
import { T } from '../tuning';

export const VAULT = { bays: 12, across: 6, cols: 14, rows: 13 } as const;
export const PER_BAY = VAULT.cols * VAULT.rows; // 182
export const PODS = VAULT.bays * PER_BAY; // 2,184
export const STRIKE_LOSSES = 712;
/** the whole vault as one matrix of pods: 84 × 26 */
export const GRID_W = VAULT.across * VAULT.cols, GRID_H = (VAULT.bays / VAULT.across) * VAULT.rows;

/** a pod's state in `Sleepers.state` */
export const Pod = { Asleep: 0, Awake: 1, Lost: 2 } as const;
export type Pod = (typeof Pod)[keyof typeof Pod];

/** index of pod `bay`-`n` (both from 1): "2-07" is podIndex(2, 7) */
export const podIndex = (bay: number, n: number) => (bay - 1) * PER_BAY + (n - 1);
/** the pod's name as the station prints it: "2-07", "11-142" */
export const podName = (i: number) => `${Math.floor(i / PER_BAY) + 1}-${String((i % PER_BAY) + 1).padStart(2, '0')}`;
export const bayOf = (i: number) => Math.floor(i / PER_BAY) + 1;
/** where a pod sits in the vault matrix (column, row from the top): pods fill each bay row by row */
export function podCell(i: number): [number, number] {
  const b = Math.floor(i / PER_BAY), k = i % PER_BAY;
  return [(b % VAULT.across) * VAULT.cols + (k % VAULT.cols), Math.floor(b / VAULT.across) * VAULT.rows + Math.floor(k / VAULT.cols)];
}

/** yours, and your family's beside it (STORY.md Part 4) */
export const YOUR_POD = podIndex(2, 7);
export const FAMILY_PODS = [podIndex(2, 8), podIndex(2, 9)] as const;

/** a stable hash noise in 0..1 for integer inputs */
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** smooth value noise over the vault matrix, so the edge of the damage is ragged in clumps, not salt-and-pepper */
function vnoise(x: number, y: number, seed: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (i: number, j: number) => hash(i + seed * 17.3, j - seed * 9.1);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}

export interface LossOpts {
  /** where the damage landed, in vault-matrix cells (column, row). Default T.sleepers.epicentre */
  at?: readonly [number, number];
  seed?: number;
  /** pods that can't be among them (default: bay 2, yours and your family's) */
  spare?: (i: number) => boolean;
}

/**
 * The `n` pods a hit takes, in the order their telemetry drops: nearest the epicentre first, the bulkheads between
 * bays slowing the spread, a ragged edge. Deterministic for a seed. Pods already lost or awake are never chosen.
 */
export function lossOrder(n: number, state: Uint8Array, o: LossOpts = {}): Int32Array {
  const S = T.sleepers, [ex, ey] = o.at ?? S.epicentre, seed = o.seed ?? S.seed;
  const spare = o.spare ?? ((i: number) => bayOf(i) === 2);
  const eb = (() => { const bx = Math.floor(ex / VAULT.cols), by = Math.floor(ey / VAULT.rows); return by * VAULT.across + bx; })();
  const cand: { i: number; s: number }[] = [];
  for (let i = 0; i < PODS; i++) {
    if (state[i] !== Pod.Asleep || spare(i)) continue;
    const [cx, cy] = podCell(i), b = Math.floor(i / PER_BAY);
    // distance, stretched along the bay rows (the coolant loops run along them), plus a bulkhead per bay crossed
    const dx = (cx - ex) * 0.8, dy = (cy - ey) * 1.15;
    const bays = Math.abs((b % VAULT.across) - (eb % VAULT.across)) + Math.abs(Math.floor(b / VAULT.across) - Math.floor(eb / VAULT.across));
    const s = Math.hypot(dx, dy) + bays * S.bulkhead + (vnoise(cx / 3.2, cy / 3.2, seed) - 0.5) * S.ragged + hash(i, seed) * 0.9;
    cand.push({ i, s });
  }
  cand.sort((a, b) => a.s - b.s);
  const out = new Int32Array(Math.min(n, cand.length));
  for (let k = 0; k < out.length; k++) out[k] = cand[k]!.i;
  return out;
}

/**
 * When the k-th of n lost pods drops, as a fraction of the whole: the inverse of a Kumaraswamy CDF, so the count
 * falls slowly at first (the first alarms), races through the middle, and trickles out in a long tail of stragglers.
 */
export function dropTime(k: number, n: number, a = T.sleepers.curve[0], b = T.sleepers.curve[1]) {
  const r = n <= 1 ? 1 : k / (n - 1);
  return Math.pow(1 - Math.pow(1 - r, 1 / b), 1 / a);
}

export interface SleepersSnapshot { residents: number; awake: number; asleep: number; lost: number; dropping: boolean }

export class Sleepers {
  /** each pod: asleep, awake or lost */
  readonly state = new Uint8Array(PODS);
  /** when each pod's state last changed (model time, s; -1e9 if never): the screens flash and fade from it */
  readonly changed = new Float32Array(PODS).fill(-1e9);
  /** what each pod was before its last change (the screens crossfade from it) */
  readonly from = new Uint8Array(PODS);
  /** model time, s */
  t = 0;
  /** bumped on every change: screens redraw what they cache only when it moves */
  version = 0;
  /** the last loss, for the board's delta line: how many, and when (station-clock time, s) */
  lastLoss: { n: number; at: number; clock: number } | null = null;
  /** a loss in progress */
  private run: { order: Int32Array; at: Float32Array; next: number; done?: () => void } | null = null;
  private pending: { i: number; to: Pod; at: number; done?: () => void }[] = [];
  private counts = { awake: 0, lost: 0 };
  private listeners: ((s: Sleepers) => void)[] = [];
  /** station-clock seconds for the delta line's timestamp (the Game points this at its station heat clock) */
  clock: () => number = () => this.t;

  constructor() { this.reset(); }

  get residents() { return PODS - this.counts.lost; }
  get awake() { return this.counts.awake; }
  get asleep() { return this.residents - this.counts.awake; }
  get dropping() { return !!this.run; }
  snapshot(): SleepersSnapshot { return { residents: this.residents, awake: this.awake, asleep: this.asleep, lost: this.counts.lost, dropping: this.dropping }; }

  /** the vault as you wake into it: everyone asleep but you */
  reset() {
    this.state.fill(Pod.Asleep); this.from.fill(Pod.Asleep); this.changed.fill(-1e9);
    this.state[YOUR_POD] = Pod.Awake; this.counts = { awake: 1, lost: 0 };
    this.run = null; this.pending = []; this.lastLoss = null; this.touch();
  }

  /** be told when anything changes (the count, a pod) */
  onChange(fn: (s: Sleepers) => void) { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((f) => f !== fn); }; }

  /**
   * The hit has killed `n` sleepers: their telemetry drops out over `duration` seconds (a wave from where it landed),
   * the count falling with each pod. Instant with duration 0 (a level that starts after it: set the vault up).
   */
  lose(n: number, o: LossOpts & { duration?: number; stationTime?: number; onDone?: () => void } = {}) {
    this.finishRun();
    const order = lossOrder(n, this.state, o), dur = o.duration ?? T.sleepers.dropFor;
    if (!order.length) { o.onDone?.(); return; }
    const at = new Float32Array(order.length);
    for (let k = 0; k < order.length; k++) at[k] = this.t + dur * dropTime(k, order.length);
    this.lastLoss = { n: order.length, at: this.t, clock: o.stationTime ?? this.clock() };
    this.run = { order, at, next: 0, done: o.onDone };
    if (dur <= 0) this.update(0);
  }

  /** a resident goes back to sleep (the ending: you lie down in 2-07), after `after` seconds */
  sleep(i = YOUR_POD, after = 0, done?: () => void) { this.pending.push({ i, to: Pod.Asleep, at: this.t + after, done }); if (after <= 0) this.update(0); }
  /** a resident wakes */
  wake(i: number, after = 0, done?: () => void) { this.pending.push({ i, to: Pod.Awake, at: this.t + after, done }); if (after <= 0) this.update(0); }

  update(dt: number) {
    this.t += dt;
    const r = this.run;
    if (r) {
      let moved = false;
      while (r.next < r.order.length && r.at[r.next]! <= this.t) { this.set(r.order[r.next]!, Pod.Lost, r.at[r.next]!); r.next++; moved = true; }
      if (r.next >= r.order.length) { this.run = null; r.done?.(); }
      if (moved) this.touch();
    }
    if (this.pending.length) {
      const due = this.pending.filter((p) => p.at <= this.t);
      if (due.length) {
        this.pending = this.pending.filter((p) => p.at > this.t);
        for (const p of due) this.set(p.i, p.to, p.at);
        this.touch();
        for (const p of due) p.done?.();
      }
    }
  }

  /** finish a loss in progress at once (a respawn mid-drop, or a second loss on top of it) */
  finishRun() { const r = this.run; if (!r) return; for (; r.next < r.order.length; r.next++) this.set(r.order[r.next]!, Pod.Lost, this.t); this.run = null; this.touch(); r.done?.(); }

  /** the share of the current loss that has landed, 0..1 (1 when none is running) */
  get progress() { const r = this.run; return r ? r.next / r.order.length : 1; }

  private set(i: number, to: Pod, at: number) {
    const from = this.state[i] as Pod;
    if (from === to || from === Pod.Lost) return;
    if (from === Pod.Awake) this.counts.awake--;
    if (to === Pod.Awake) this.counts.awake++;
    if (to === Pod.Lost) this.counts.lost++;
    this.from[i] = from; this.state[i] = to; this.changed[i] = at;
  }
  private touch() { this.version++; for (const f of this.listeners) f(this); }
}

/** a count as the station prints it: "2,184" */
export const formatCount = (n: number) => Math.round(n).toLocaleString('en-US');
