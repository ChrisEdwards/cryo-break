import { describe, it, expect } from 'vitest';
import { Reinforcements, SquadLines, SQUAD_LINE_FIRST, SQUAD_LINES, gradeScore, gradeLetter, slotsFor, type DirectorSink, type DirectorView, type PortStatus } from '../src/game/reinforce';
import { StationHeat } from '../src/game/heat';
import { T } from '../src/tuning';

const R = T.reinforce;
type Ev = [string, number, string?];

function rig(budget = 4, squads = [{ units: ['crawler', 'crawler', 'crawler'] }], extra = 0) {
  const log: Ev[] = [];
  const sink: DirectorSink = {
    promise: (s) => log.push(['promise', s.id, s.port]),
    warn: (s) => log.push(['warn', s.id, s.port]),
    hush: (s) => log.push(['hush', s.id]),
    reroute: (s, from) => log.push(['reroute', s.id, `${from}>${s.port}`]),
    open: (s) => log.push(['open', s.id, s.port]),
    standDown: (s, why) => log.push(['standDown', s.id, why]),
  };
  const d = new Reinforcements({ budget, squads }, sink, () => 0, extra);
  return { d, log, kinds: () => log.map((e) => e[0]) };
}
const port = (id: string, score: number | null = 10, o: Partial<PortStatus> = {}): PortStatus => ({ id, accepts: ['crawler', 'wasp', 'bulwark'], capacity: 4, busy: false, score, ...o });
const view = (o: Partial<DirectorView> = {}): DirectorView => ({ enabled: true, hot: true, held: false, active: 0, ports: [port('A')], ...o });
const tick = (d: Reinforcements, v: DirectorView, seconds: number, dt = 1 / 60) => { for (let i = Math.round(seconds / dt); i > 0; i--) d.update(dt, v); };

describe('heat Director: what earns a squad', () => {
  it('nothing while cold, nothing while the meter is off', () => {
    const { d, log } = rig();
    tick(d, view({ hot: false }), 30);
    tick(d, view({ enabled: false }), 30);
    expect(log).toEqual([]);
  });

  it('hot: reserves the port and the budget, then promises, then warns; the doors open after the full warning', () => {
    const { d, log, kinds } = rig();
    d.update(1 / 60, view());
    expect(kinds()).toEqual(['promise', 'warn']);
    expect(d.left).toBe(3); // spent before the promise was made
    expect(d.pending?.port).toBe('A');
    tick(d, view(), R.warn - 0.1);
    expect(kinds()).not.toContain('open');
    tick(d, view(), 0.2);
    expect(log.at(-1)).toEqual(['open', 1, 'A']);
    expect(d.cooldown).toBeGreaterThan(R.cooldown - 0.2);
  });

  it('once committed the squad comes, even if you cool down during the warning', () => {
    const { d, kinds } = rig();
    d.update(1 / 60, view());
    tick(d, view({ hot: false }), R.warn + 0.1);
    expect(kinds()).toContain('open');
  });

  it.each([true, false])('uses the level cooldown after dispatch (rushed %s)', rushed => {
    const { d } = rig();
    d.def.cooldown = R.cooldown + 10;
    const v = view();
    d.update(1 / 60, v);
    if (rushed) d.rush(d.pending!.id);
    else tick(d, v, R.warn + 0.1);
    tick(d, v, d.def.cooldown - 0.5);
    expect(d.stats.promised).toBe(1);
    tick(d, v, 1);
    expect(d.stats.promised).toBe(2);
  });

  it('staying hot earns another squad each cooldown, never past the budget', () => {
    const { d, log } = rig(3);
    const v = view();
    tick(d, v, R.warn + 0.1);
    expect(log.filter((e) => e[0] === 'promise')).toHaveLength(1);
    tick(d, v, R.cooldown - 1);
    expect(log.filter((e) => e[0] === 'promise')).toHaveLength(1); // still cooling down
    tick(d, v, 1.1);
    expect(log.filter((e) => e[0] === 'promise')).toHaveLength(2);
    // squads are cleared as they die, so the out-at-once limit never stops this run
    for (const s of [...d.squads]) if (s.phase === 'open') d.cleared(s.id);
    tick(d, v, (R.warn + R.cooldown) * 4);
    for (const s of [...d.squads]) d.cleared(s.id);
    tick(d, v, (R.warn + R.cooldown) * 2);
    expect(log.filter((e) => e[0] === 'promise')).toHaveLength(3);
    expect(d.left).toBe(0);
  });

  it('a jump straight past hot (a fireball) counts: the rule reads the band reached, not a transition', () => {
    const h = new StationHeat();
    h.add(1.4, 'nova'); h.update(1 / 60);
    expect(h.band).toBe('over');
    const { d, kinds } = rig();
    d.update(1 / 60, view({ hot: h.reinforcementBandReached }));
    expect(kinds()).toEqual(['promise', 'warn']);
  });

  it('cooling just below the mark keeps the response on (hysteresis), well below turns it off', () => {
    const h = new StationHeat(T.heat.bands.hot + 0.01);
    h.update(1 / 60);
    expect(h.reinforcementBandReached).toBe(true);
    h.cool(0.03, 'cryo'); h.update(1 / 60);
    expect(h.reinforcementBandReached).toBe(true);
    h.cool(0.1, 'cryo'); h.update(1 / 60);
    expect(h.reinforcementBandReached).toBe(false);
  });

  it('respects the live-robot cap and the squads-out limit', () => {
    const { d, log } = rig(9);
    tick(d, view({ active: R.liveCap - 2 }), 5);
    expect(log).toEqual([]); // a three-robot squad won't fit
    const { d: d2, log: l2 } = rig(9);
    const v = view();
    for (let i = 0; i < 6; i++) tick(d2, v, R.warn + R.cooldown + 0.5);
    expect(l2.filter((e) => e[0] === 'open')).toHaveLength(R.maxLiveSquads);
    expect(d2.out).toBe(R.maxLiveSquads);
  });

  it('a squad that fits when promised but not at the door waits there, lit, until there is room', () => {
    const { d, kinds } = rig();
    d.update(1 / 60, view());
    tick(d, view({ active: R.liveCap }), R.warn + 3);
    expect(kinds()).not.toContain('open');
    expect(kinds()).not.toContain('hush');
    d.update(1 / 60, view({ active: 2 }));
    expect(kinds().at(-1)).toBe('open');
  });

  it('sizes squads by difficulty, and picks only squads a port can carry', () => {
    const { d } = rig(4, [{ units: ['wasp', 'wasp'] }], 1);
    expect(d.sized(['wasp', 'wasp'])).toEqual(['wasp', 'wasp', 'wasp']);
    d.extra = -1; expect(d.sized(['wasp'])).toEqual(['wasp']);
    expect(slotsFor(['bulwark', 'crawler'])).toBe(3);
    const { d: d2, log } = rig(4, [{ units: ['bulwark', 'bulwark', 'crawler'] }]);
    d2.update(1 / 60, view({ ports: [port('small', 30, { capacity: 4 }), port('big', 5, { capacity: 6 })] }));
    expect(log[0]).toEqual(['promise', 1, 'big']); // the better port can't carry it
  });

  it('never promises when no port can take the squad', () => {
    const { d, log } = rig();
    tick(d, view({ ports: [port('A', null), port('B', 10, { busy: true }), port('C', 10, { accepts: ['wasp'] })] }), 10);
    expect(log).toEqual([]);
    expect(d.left).toBe(4);
  });
});

describe('heat Director: quiet beats, reroutes and restarts', () => {
  it('a quiet beat holds dispatch; the warning restarts in full after it', () => {
    const { d, log, kinds } = rig();
    tick(d, view(), R.warn - 0.5);
    tick(d, view({ held: true }), 20);
    expect(kinds()).toEqual(['promise', 'warn', 'hush']);
    d.update(1 / 60, view());
    expect(kinds().at(-1)).toBe('warn');
    tick(d, view(), R.warn - 0.2);
    expect(kinds()).not.toContain('open');
    tick(d, view(), 0.3);
    expect(log.at(-1)?.[0]).toBe('open');
  });

  it('nothing new is promised during a quiet beat', () => {
    const { d, log } = rig();
    tick(d, view({ held: true }), 20);
    expect(log).toEqual([]);
  });

  it('a port that goes bad hands the squad to another, warning from the top', () => {
    const { d, log } = rig();
    d.update(1 / 60, view({ ports: [port('A', 20), port('B', 5)] }));
    tick(d, view({ ports: [port('A', 20), port('B', 5)] }), R.warn - 0.3);
    d.update(1 / 60, view({ ports: [port('A', null), port('B', 5)] })); // you sprinted out of A's zone
    expect(log.slice(-2)).toEqual([['reroute', 1, 'A>B'], ['warn', 1, 'B']]);
    tick(d, view({ ports: [port('A', null), port('B', 5)] }), R.warn - 0.2);
    expect(log.at(-1)?.[0]).toBe('warn');
    tick(d, view({ ports: [port('A', null), port('B', 5)] }), 0.3);
    expect(log.at(-1)).toEqual(['open', 1, 'B']);
  });

  it('with no port that can reach you it waits, hushed, then stands down and refunds', () => {
    const { d, log, kinds } = rig();
    d.update(1 / 60, view());
    tick(d, view({ ports: [port('A', null)] }), R.strandedFor - 1);
    expect(kinds()).toEqual(['promise', 'warn', 'hush']);
    tick(d, view({ ports: [port('A', null)] }), 1.1);
    expect(log.at(-1)).toEqual(['standDown', 1, 'stranded']);
    expect(d.left).toBe(4);
    expect(d.pending).toBeNull();
  });

  it('a stranded squad resumes, in full, if you come back in time', () => {
    const { d, kinds } = rig();
    d.update(1 / 60, view());
    tick(d, view({ ports: [port('A', null)] }), 5);
    d.update(1 / 60, view());
    expect(kinds().at(-1)).toBe('warn');
  });

  it('a checkpoint restart: the pending warning starts over and nothing new comes for a breather', () => {
    const { d, log, kinds } = rig();
    tick(d, view(), 2);
    d.respawn();
    expect(kinds().at(-1)).toBe('hush');
    d.update(1 / 60, view());
    expect(kinds().at(-1)).toBe('warn');
    tick(d, view(), R.warn + 0.1);
    d.cleared(1);
    // hot again straight away after another restart: the grace holds the next one back
    d.respawn();
    const before = log.length;
    tick(d, view(), Math.max(R.cooldown, R.respawnGrace) - 0.5);
    expect(log.length).toBe(before);
  });

  it('a squad found early (its door opened, one of them hit) comes at once, and the cooldown starts', () => {
    const { d, log } = rig();
    d.update(1 / 60, view());
    expect(d.rush(99)).toBe(false);
    expect(d.rush(1)).toBe(true);
    expect(log.at(-1)).toEqual(['open', 1, 'A']);
    expect(d.cooldown).toBe(R.cooldown);
    expect(d.pending).toBeNull();
    expect(d.rush(1)).toBe(false);
  });

  it('the level can call off a squad that has not arrived', () => {
    const { d, log } = rig();
    d.update(1 / 60, view());
    expect(d.standDown()).toBe(true);
    expect(log.at(-1)).toEqual(['standDown', 1, 'script']);
    expect(d.left).toBe(4);
    expect(d.standDown()).toBe(false);
  });
});

describe('HALCYON\'s squad lines', () => {
  it('the first squad always gets the locked line', () => {
    expect(new SquadLines(() => 0.3).pick(1, 0)).toBe(SQUAD_LINE_FIRST);
  });
  it('never the same twice in a row, every line heard before a repeat, rising lines only while rising', () => {
    const lines = new SquadLines(() => 0.42);
    lines.pick(1, 2);
    const heard: string[] = [];
    for (let i = 0; i < SQUAD_LINES.length; i++) heard.push(lines.pick(i + 2, 2));
    expect(new Set(heard).size).toBe(SQUAD_LINES.length);
    for (let i = 0; i < 40; i++) heard.push(lines.pick(10 + i, i % 2 ? 2 : 0));
    for (let i = 1; i < heard.length; i++) expect(heard[i]).not.toBe(heard[i - 1]);
    const cool = new SquadLines(() => 0.1); cool.pick(1, 0);
    for (let i = 0; i < 30; i++) expect(SQUAD_LINES.find((l) => l.text === cool.pick(i + 2, 0))?.rising).toBeFalsy();
  });
});

describe('the grade: playing cold is never punished', () => {
  const base = { kills: 40, squadKills: 0, secrets: 2, cryo: 6, bestChain: 6, deaths: 0, time: 500, par: 600 };
  it('squad kills earn nothing, and drawing squads costs the cold bonus', () => {
    const cold = gradeScore({ ...base, squads: { called: 0, budget: 4 } });
    const hot = gradeScore({ ...base, kills: 52, squadKills: 12, squads: { called: 4, budget: 4 } });
    expect(cold).toBeGreaterThan(hot);
    expect(cold - hot).toBeCloseTo(R.coldBonus);
  });
  it('levels without a heat response grade as before', () => {
    expect(gradeLetter(gradeScore(base))).toBe('S');
    expect(gradeLetter(gradeScore({ ...base, secrets: 0, deaths: 1 }))).toBe('A');
    expect(gradeScore(base)).toBeCloseTo(28 + 12 + 12 + 6 + 15);
  });
});
