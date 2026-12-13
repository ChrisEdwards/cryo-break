// Station heat (STORY.md Part 6, locked): how visible Aegis-9 is from orbit. AEGIS's satellites see heat; HALCYON has
// kept the station cold and dark for eleven years. Everything the player does that makes heat shows up here.
//
// In Level 1 it is hidden scenery: it only drives the HULL ΔT screens (todo 1.f). From Level 2 SPARK's meter reads the
// same value, and HALCYON sends more robots past a threshold. Level-agnostic: one per Game, started cold.
//
// The model is a two-compartment thermal system, so the readout behaves like a real hull sensor and not a score:
//   plume  every burst (a shot, a blast) lands here, and fades in seconds (T.heat.plumeTau)...
//   soak   ...leaving part of it soaked into the hull (soakFraction): the baseline that creeps up as you fight. It
//          radiates away over minutes (quietTau), so waiting barely moves it.
//   cold   freezing, Cryo-Breaks and coolant take heat straight out of both: you stay cold by fighting cold, never by
//          hiding (Part 6, locked). Hot and cold weapons differ by design (T.heat.fire: the wrench makes none).
// A screen therefore shows sharp spikes for each burst over a baseline that rises fight by fight, with dips where
// you froze or shattered something.
//
// Also here, for the screens and the story:
//   - a sensor lag (sensorTau): readouts curve, never step;
//   - bands (cold / warm / hot / critical / over) with hysteresis, and listeners for crossing them (HALCYON's "I am
//     sending help" in Level 2);
//   - history and labelled markers (the HULL ΔT plots, 1.f), the trend in K/min, and blame(): which source made the
//     heat lately ("Every time that gun runs hot, HALCYON sends more");
//   - continuous emitters (a lit furnace, restored power) and follow(), for levels where the meter tracks a story
//     value rather than your gun (Level 5: the reactor);
//   - integration that is exact for any frame rate (closed-form exponential decay).
// Pure logic with no three.js, tested headless (tests/heat.test.ts).

import { T } from '../tuning';

/** what made (or took away) the heat. Level scripts may name their own: 'fireball', 'reactor'... */
export type HeatSource =
  | 'pulse' | 'scatter' | 'lance' | 'nova' | 'vent' | 'blast' | 'cookOff' | 'wreck' | 'strike' | 'furnace' | 'power'
  | 'cryo' | 'freeze' | 'coolant' | 'script'
  | (string & {});

export type HeatBand = 'cold' | 'warm' | 'hot' | 'critical' | 'over';
export const BANDS: readonly HeatBand[] = ['cold', 'warm', 'hot', 'critical', 'over'];
export const REINFORCEMENT_BAND = 'hot';
export const REINFORCEMENT_THRESHOLD = T.heat.bands[REINFORCEMENT_BAND];

export interface HeatEvent { t: number; source: HeatSource; amount: number }
export interface HeatMarker { age: number; source: HeatSource; amount: number }

export class StationHeat {
  /** seconds of (game) time this station has run */
  t = 0;
  /** the fast compartment: bursts land here and fade */
  plume = 0;
  /** the slow compartment: what has soaked into the hull */
  soak = 0;
  /** what the hull sensors read (the truth, lagged) */
  sensed = 0;
  band: HeatBand = 'cold';
  /** for the level's report and for tuning */
  readonly stats = { peak: 0, made: 0, shed: 0, by: {} as Record<string, number> };

  private emitters = new Map<string, number>();
  private driver: (() => number) | null = null;
  private listeners: ((band: HeatBand, from: HeatBand) => void)[] = [];
  private events: HeatEvent[] = [];
  private hist: Float32Array;
  private histN = 0;
  private histHead = 0;
  private sampleAcc = 0;
  private sampleTotal = 0;
  private emitAcc = new Map<string, number>();

  constructor(start = 0) {
    this.hist = new Float32Array(Math.ceil(T.heat.historySeconds / T.heat.sampleEvery));
    if (start > 0) this.set(start, true);
  }

  /** the true heat now, level units (0 cold … 1 full … T.heat.max off the scale) */
  get level() { return this.plume + this.soak; }
  /** HULL ΔT in kelvin, as the screens read it */
  reading() { return T.heat.ambientK + this.sensed * T.heat.kelvinFull; }
  /** past a full meter: the screens peg */
  get over() { return this.sensed >= T.heat.bands.over; }
  /** The thermal requirement for a HALCYON squad, including jumps past hot and the band's cooling hysteresis. */
  get reinforcementBandReached() { return BANDS.indexOf(this.band) >= BANDS.indexOf(REINFORCEMENT_BAND); }

  /** a burst of heat: a shot, a blast, a wreck burning */
  add(amount: number, source: HeatSource) {
    if (!(amount > 0)) return;
    this.log(source, amount);
    if (this.driver) return; // a story value is driving the meter: your gun doesn't move it
    this.plume += Math.min(amount, Math.max(0, T.heat.max - this.level));
    this.stats.peak = Math.max(this.stats.peak, this.level);
  }

  /** heat taken out: freezing, a Cryo-Break, coolant. Drains the plume and the soak alike, never below zero. */
  cool(amount: number, source: HeatSource) {
    if (!(amount > 0)) return 0;
    this.log(source, -amount);
    if (this.driver) return 0;
    const L = this.level;
    if (L <= 0) return 0;
    const shed = Math.min(amount, L), k = 1 - shed / L;
    this.plume *= k; this.soak *= k;
    return shed;
  }

  /** a continuous source, level units per second: a lit furnace, restored power. 0 removes it. */
  emitter(id: HeatSource, rate: number) { if (rate > 0) this.emitters.set(id, rate); else this.emitters.delete(id); }

  /** let a story value drive the meter (Level 5: the reactor, not your gun); null hands it back to play */
  follow(fn: (() => number) | null) { this.driver = fn; }

  /** jump straight to a level (scripts, dev). `now` also snaps the sensors (no lag). */
  set(level: number, now = false) {
    this.plume = 0; this.soak = Math.max(0, Math.min(T.heat.max, level));
    if (now) this.sensed = this.soak;
    this.stats.peak = Math.max(this.stats.peak, this.soak);
  }

  /** called when the band changes (with hysteresis); returns an unsubscribe */
  onBand(fn: (band: HeatBand, from: HeatBand) => void) {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter((f) => f !== fn); };
  }

  update(dt: number) {
    if (!(dt > 0)) return;
    const H = T.heat;
    this.t += dt;
    if (this.driver) {
      // follow the story value on the soak's slow curve, so a scripted climb still reads as a hull warming
      const want = Math.max(0, Math.min(H.max, this.driver()));
      this.soak += (want - this.soak) * (1 - Math.exp(-dt / 1.2));
      this.plume *= Math.exp(-dt / H.plumeTau);
    } else {
      // exact for any dt: the plume decays, a fixed share of what leaves it soaks in, the soak radiates slowly
      const e = Math.exp(-dt / H.plumeTau), out = this.plume * (1 - e);
      this.plume *= e;
      this.soak = (this.soak + out * H.soakFraction) * Math.exp(-dt / H.quietTau);
      for (const [id, rate] of this.emitters) {
        const room = Math.max(0, H.max - this.level), q = Math.min(room, rate * dt);
        this.soak += q;
        this.emitAcc.set(id, (this.emitAcc.get(id) ?? 0) + q);
      }
    }
    if (this.level > H.max) { const k = H.max / this.level; this.plume *= k; this.soak *= k; }
    this.stats.peak = Math.max(this.stats.peak, this.level);
    this.sensed += (this.level - this.sensed) * (1 - Math.exp(-dt / H.sensorTau));
    // history, at a fixed rate whatever the frame rate
    this.sampleAcc += dt;
    while (this.sampleAcc >= H.sampleEvery) {
      this.sampleAcc -= H.sampleEvery;
      this.hist[this.histHead] = this.sensed;
      this.histHead = (this.histHead + 1) % this.hist.length; this.histN = Math.min(this.hist.length, this.histN + 1); this.sampleTotal++;
      // a furnace's output is logged in one-sample lumps so blame() can see it
      for (const [id, q] of this.emitAcc) if (q > 0) { this.log(id, q); this.emitAcc.set(id, 0); }
    }
    this.updateBand();
  }

  /** how many history samples have ever been taken (an absolute index: sensor noise drawn per sample stays put as the
   *  plot scrolls) */
  get samples() { return this.sampleTotal; }
  /** 0..1: how far we are towards the next sample (a plot shifts by this fraction to scroll smoothly between samples) */
  get samplePhase() { return this.sampleAcc / T.heat.sampleEvery; }

  /** the last `seconds` of sensor readings, oldest first, one per T.heat.sampleEvery */
  history(seconds: number = T.heat.historySeconds): Float32Array {
    const n = Math.min(this.histN, Math.round(seconds / T.heat.sampleEvery)), out = new Float32Array(n), L = this.hist.length;
    for (let i = 0; i < n; i++) out[i] = this.hist[(this.histHead - n + i + L) % L];
    return out;
  }

  /** big events in the last `seconds` (a NOVA spike, a CRYO dip) to label on a plot, oldest first */
  markers(seconds = 60): HeatMarker[] {
    return this.events.filter((e) => this.t - e.t <= seconds && Math.abs(e.amount) >= T.heat.markerMin).map((e) => ({ age: this.t - e.t, source: e.source, amount: e.amount }));
  }

  /** change in level per minute, from the last `over` seconds of readings */
  trend(over = 10) {
    const h = this.history(over);
    if (h.length < 2) return 0;
    return ((h[h.length - 1] - h[0]) / ((h.length - 1) * T.heat.sampleEvery)) * 60;
  }
  /** the same, in kelvin per minute */
  trendK(over = 10) { return this.trend(over) * T.heat.kelvinFull; }

  /** who made the heat over the last `seconds`: net heat per source, hottest first (cold sources come out negative) */
  blame(seconds = 30): { source: HeatSource; heat: number }[] {
    const by = new Map<string, number>();
    for (const e of this.events) if (this.t - e.t <= seconds) by.set(e.source, (by.get(e.source) ?? 0) + e.amount);
    return [...by].map(([source, heat]) => ({ source, heat })).sort((a, b) => b.heat - a.heat);
  }

  private log(source: HeatSource, amount: number) {
    this.events.push({ t: this.t, source, amount });
    while (this.events.length && this.t - this.events[0].t > T.heat.historySeconds) this.events.shift();
    if (amount > 0) this.stats.made += amount; else this.stats.shed -= amount;
    this.stats.by[source] = (this.stats.by[source] ?? 0) + amount;
  }

  private updateBand() {
    const H = T.heat, floors = [0, H.bands.warm, H.bands.hot, H.bands.critical, H.bands.over], L = this.level;
    let i = BANDS.indexOf(this.band);
    const from = this.band;
    while (i < BANDS.length - 1 && L >= floors[i + 1]) i++;
    while (i > 0 && L < floors[i] - H.hysteresis) i--;
    if (BANDS[i] === from) return;
    this.band = BANDS[i];
    for (const f of [...this.listeners]) f(this.band, from);
  }
}
