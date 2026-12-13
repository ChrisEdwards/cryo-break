import { describe, it, expect } from 'vitest';
import { REINFORCEMENT_THRESHOLD, StationHeat, type HeatBand } from '../src/game/heat';
import { T } from '../src/tuning';

const H = T.heat;
const run = (h: StationHeat, seconds: number, dt = 1 / 60) => { for (let i = Math.round(seconds / dt); i > 0; i--) h.update(dt); };

/** robot masses as Game.heatMass gives them (sqrt of max hp / 90) */
const mass = (hp: number) => Math.min(2.5, Math.max(0.6, Math.sqrt(hp / 90)));
/** the atrium's opening fight as a pulse gun would have it: 5 wasps, 3 bulwarks, 70% of bolts landing, over 60 s */
function hotFight(h: StationHeat) {
  const robots = [30, 30, 30, 30, 30, 140, 140, 140];
  for (const hp of robots) {
    const bolts = Math.ceil(hp / 12 / 0.7);
    for (let i = 0; i < bolts; i++) { h.add(H.fire.pulse, 'pulse'); run(h, 0.11); }
    h.add(H.wreck * mass(hp), 'wreck');
    run(h, 60 / robots.length - bolts * 0.11);
  }
}

describe('station heat: the model', () => {
  it('a burst spikes the readout, fades in seconds and leaves part of itself soaked into the hull', () => {
    const h = new StationHeat();
    h.add(0.2, 'blast');
    expect(h.level).toBeCloseTo(0.2);
    run(h, 0.05); expect(h.sensed).toBeLessThan(h.level); // the sensors lag
    run(h, H.plumeTau * 6);
    const soaked = 0.2 * H.soakFraction;
    expect(h.level).toBeLessThan(soaked); expect(h.level).toBeGreaterThan(soaked * Math.exp(-(H.plumeTau * 6) / H.quietTau));
  });

  it('waiting barely moves it: half a minute of quiet sheds under a tenth', () => {
    const h = new StationHeat(0.6);
    run(h, 30);
    expect(h.level).toBeGreaterThan(0.6 * 0.9);
    expect(h.level).toBeLessThan(0.6);
  });

  it('cold takes heat straight out, of the spike and the baseline alike, and never below zero', () => {
    const h = new StationHeat(0.3);
    h.add(0.2, 'nova');
    h.cool(0.25, 'cryo');
    expect(h.level).toBeCloseTo(0.25);
    expect(h.plume / h.level).toBeCloseTo(0.2 / 0.5); // the same mix as before
    h.cool(5, 'coolant');
    expect(h.level).toBe(0);
  });

  it('is the same at any frame rate', () => {
    const play = (dt: number) => {
      const h = new StationHeat();
      for (let i = 0; i < 40; i++) { h.add(0.03, 'pulse'); run(h, 0.5, dt); if (i % 9 === 0) h.cool(0.05, 'cryo'); }
      run(h, 20, dt);
      return h.level;
    };
    const a = play(1 / 30), b = play(1 / 144), c = play(1 / 240);
    expect(Math.abs(a - c)).toBeLessThan(1e-3); expect(Math.abs(b - c)).toBeLessThan(1e-3);
  });

  it('a fireball goes off the scale, and no further than the ceiling', () => {
    const h = new StationHeat(0.4);
    h.add(5, 'fireball');
    expect(h.level).toBeCloseTo(H.max);
    run(h, 1); expect(h.over).toBe(true); expect(h.band).toBe('over');
    expect(h.reading()).toBeGreaterThan(H.ambientK + H.kelvinFull);
  });

  it('reads the ambient floor in kelvin when cold, and scales to a full meter', () => {
    const h = new StationHeat();
    expect(h.reading()).toBeCloseTo(H.ambientK);
    h.set(1, true);
    expect(h.reading()).toBeCloseTo(H.ambientK + H.kelvinFull);
  });
});

describe('station heat: the design (STORY.md Part 6)', () => {
  it('a hot fight with the pulse gun warms the hull to about half a meter', () => {
    const h = new StationHeat();
    hotFight(h);
    expect(h.level).toBeGreaterThan(0.3); expect(h.level).toBeLessThan(0.7);
    expect(h.stats.peak).toBeGreaterThan(h.level);
  });

  it('you stay cold by fighting cold: the same robots, frozen and shattered, leave the hull colder than you found it', () => {
    const h = new StationHeat(0.4);
    for (const hp of [30, 30, 30, 30, 30, 140, 140, 140]) {
      h.cool(H.freeze, 'freeze'); run(h, 2);
      h.cool(H.cryo * mass(hp), 'cryo'); run(h, 5.5);
    }
    expect(h.level).toBeLessThan(0.4 * 0.5);
  });

  it('a Cryo-Break sheds more than a minute of hiding does', () => {
    const wait = new StationHeat(0.5), fight = new StationHeat(0.5);
    run(wait, 60); fight.cool(H.cryo * mass(30), 'cryo'); run(fight, 1);
    expect(0.5 - fight.level).toBeGreaterThan(0.5 - wait.level);
  });

  it('hot and cold weapons are noticeably different: heat per point of damage rises wrench < pulse < scatter < lance < nova', () => {
    const perDamage = [
      (H.fire.wrench) / 40,
      H.fire.pulse / 12,
      H.fire.scatter / 90,
      H.fire.lance / 90,
      (H.fire.nova + H.blast) / 120,
    ];
    for (let i = 1; i < perDamage.length; i++) expect(perDamage[i]).toBeGreaterThan(perDamage[i - 1]);
    expect(perDamage[4] / perDamage[1]).toBeGreaterThan(1.8); // a Nova kill is far hotter than a pulse kill
  });
});

describe('station heat: bands, telemetry, story hooks', () => {
  it('reaches the HALCYON response mark before the lagged sensor does, even when a spike skips hot', () => {
    const h = new StationHeat();
    h.add(H.bands.critical + 0.05, 'blast');
    h.update(1 / 60);
    expect(h.band).toBe('critical');
    expect(h.reinforcementBandReached).toBe(true);
    expect(h.level).toBeGreaterThan(REINFORCEMENT_THRESHOLD);
    expect(h.reading()).toBeLessThan(H.ambientK + REINFORCEMENT_THRESHOLD * H.kelvinFull);
    h.set(REINFORCEMENT_THRESHOLD - H.hysteresis / 2);
    h.update(1 / 60);
    expect(h.band).toBe('hot');
    expect(h.reinforcementBandReached).toBe(true);
    h.set(REINFORCEMENT_THRESHOLD - H.hysteresis - 0.01);
    h.update(1 / 60);
    expect(h.reinforcementBandReached).toBe(false);
  });

  it('reports the heat actually shed for a Cryo-Break flourish', () => {
    const h = new StationHeat(0.03);
    expect(h.cool(H.cryo, 'cryo')).toBeCloseTo(0.03);
    expect(h.cool(H.cryo, 'cryo')).toBe(0);
    h.set(0.5);
    h.follow(() => 0.5);
    expect(h.cool(H.cryo, 'cryo')).toBe(0);
    expect(h.level).toBeCloseTo(0.5);
  });
  it('announces each band once, with hysteresis so a reading on the line never chatters', () => {
    const h = new StationHeat(), seen: [HeatBand, HeatBand][] = [];
    h.onBand((b, from) => seen.push([b, from]));
    h.set(H.bands.warm + 0.01); h.update(0.01);
    for (let i = 0; i < 20; i++) { h.set(H.bands.warm + (i % 2 ? 0.01 : -0.03)); h.update(0.01); } // jitter around the line
    expect(seen).toEqual([['warm', 'cold']]);
    h.set(H.bands.warm - H.hysteresis - 0.01); h.update(0.01);
    expect(seen.at(-1)).toEqual(['cold', 'warm']);
    h.set(0.95); h.update(0.01);
    expect(seen.at(-1)).toEqual(['critical', 'cold']); // a jump skips straight to where it lands
  });

  it('unsubscribes', () => {
    const h = new StationHeat(); let n = 0;
    const off = h.onBand(() => n++); off();
    h.set(0.9); h.update(0.01); expect(n).toBe(0);
  });

  it('blame(): which source made the heat lately (SPARK: "every time that gun runs hot…")', () => {
    const h = new StationHeat();
    for (let i = 0; i < 30; i++) { h.add(H.fire.pulse, 'pulse'); run(h, 0.11); }
    h.add(H.fire.lance, 'lance'); h.cool(H.cryo, 'cryo');
    const b = h.blame(30);
    expect(b[0].source).toBe('pulse'); expect(b.at(-1)!.source).toBe('cryo'); expect(b.at(-1)!.heat).toBeLessThan(0);
    run(h, 40);
    expect(h.blame(30)).toEqual([]);
  });

  it('history: one reading per sample period, oldest first, with big events marked', () => {
    const h = new StationHeat();
    run(h, 2);
    h.add(0.3, 'nova');
    run(h, 3);
    h.add(H.fire.pulse, 'pulse'); // too small to mark
    h.cool(0.1, 'cryo');
    run(h, 1);
    const hist = h.history(6);
    expect(hist.length).toBeGreaterThanOrEqual(Math.round(6 / H.sampleEvery) - 1); // ±1 sample of float drift
    expect(hist[0]).toBe(0);
    const peakAt = hist.indexOf(Math.max(...hist));
    const tPeak = 6 - (hist.length - peakAt) * H.sampleEvery;
    expect(tPeak).toBeGreaterThan(1.9); expect(tPeak).toBeLessThan(3.5);
    const m = h.markers(10);
    expect(m.map((x) => x.source)).toEqual(['nova', 'cryo']);
    expect(m[0].age).toBeCloseTo(4, 1); expect(m[1].amount).toBeLessThan(0);
  });

  it('keeps only T.heat.historySeconds of history', () => {
    const h = new StationHeat();
    run(h, H.historySeconds + 30, 1 / 20);
    expect(h.history().length).toBe(Math.ceil(H.historySeconds / H.sampleEvery));
  });

  it('trend: climbing while you fight, falling after a Cryo-Break', () => {
    const h = new StationHeat();
    for (let i = 0; i < 60; i++) { h.add(H.fire.pulse * 2, 'pulse'); run(h, 0.2); }
    expect(h.trend()).toBeGreaterThan(0); expect(h.trendK()).toBeCloseTo(h.trend() * H.kelvinFull);
    h.cool(0.2, 'cryo'); run(h, 3);
    expect(h.trend(3)).toBeLessThan(0);
  });

  it('a lit furnace warms the hull steadily, and shows up in blame()', () => {
    const h = new StationHeat();
    h.emitter('furnace', 0.01);
    run(h, 20);
    expect(h.level).toBeGreaterThan(0.18); expect(h.level).toBeLessThan(0.2);
    expect(h.blame(30)[0].source).toBe('furnace');
    h.emitter('furnace', 0); const was = h.level; run(h, 5);
    expect(h.level).toBeLessThan(was);
  });

  it('follow(): a story value drives the meter and the gun no longer moves it (Level 5: the reactor)', () => {
    const h = new StationHeat();
    let reactor = 0.2;
    h.follow(() => reactor);
    run(h, 8); expect(h.level).toBeCloseTo(0.2, 2);
    h.add(0.5, 'nova'); run(h, 0.1); expect(h.level).toBeCloseTo(0.2, 2);
    expect(h.stats.by.nova).toBe(0.5); // still on the record
    reactor = 0.6; run(h, 1); expect(h.level).toBeGreaterThan(0.2); expect(h.level).toBeLessThan(0.6); // a curve, not a jump
    h.follow(null); h.add(0.1, 'pulse'); expect(h.level).toBeGreaterThan(0.6 - 0.2);
  });

  it('keeps the books: peak, heat made and shed, per source', () => {
    const h = new StationHeat();
    h.add(0.3, 'lance'); h.cool(0.1, 'cryo'); run(h, 1);
    expect(h.stats.peak).toBeCloseTo(0.3); expect(h.stats.made).toBeCloseTo(0.3); expect(h.stats.shed).toBeCloseTo(0.1);
    expect(h.stats.by).toMatchObject({ lance: 0.3, cryo: -0.1 });
  });
});
