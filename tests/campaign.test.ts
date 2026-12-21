import { describe, it, expect } from 'vitest';
import { newRun, advance, saveRun, loadRun, clearRun, heatReadoutOnEntry, SAVE_KEY } from '../src/game/campaign';
import { LEVELS, nextLevel, upcoming, reachable } from '../src/levels';

/** an in-memory stand-in for localStorage */
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const known = (id: string) => LEVELS.some((l) => l.id === id);
import type { Loadout } from '../src/levels/types';
const gear: Loadout = { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 80, lanceAmmo: 0 };

describe('run state', () => {
  it('advancing carries the loadout and records the finished level', () => {
    const r0 = newRun('wake-cycle', 'veteran', { weapons: [], current: null, cells: 60, lanceAmmo: 0 });
    const r1 = advance(r0, 'wake-cycle', { grade: 'A', time: 300, kills: 40, cryo: 5, secrets: 2, deaths: 1 }, 'foundry', { ...gear, weapons: [...gear.weapons] });
    expect(r1.level).toBe('foundry');
    expect(r1.loadout.weapons).toEqual(['wrench', 'pulse']);
    expect(r1.results['wake-cycle']!.grade).toBe('A');
    expect(r0.results).toEqual({}); // the old run is untouched (PLAY AGAIN replays from it)
  });
  it('loadouts are copied, not shared', () => {
    const l = { ...gear, weapons: [...gear.weapons] };
    const r = newRun('foundry', 'ironclad', l);
    l.weapons.push('lance');
    expect(r.loadout.weapons).toEqual(['wrench', 'pulse']);
  });
});

describe('save slot', () => {
  it('round-trips a run', () => {
    const s = memory();
    saveRun(newRun('foundry', 'operator', { ...gear, weapons: [...gear.weapons] }), s);
    const r = loadRun(known, s)!;
    expect(r.level).toBe('foundry'); expect(r.difficulty).toBe('operator'); expect(r.loadout.cells).toBe(80);
  });
  it('ignores missing, corrupt, outdated or unknown-level saves', () => {
    const s = memory();
    expect(loadRun(known, s)).toBeNull();
    s.setItem(SAVE_KEY, '{not json'); expect(loadRun(known, s)).toBeNull();
    s.setItem(SAVE_KEY, JSON.stringify({ v: 0, level: 'foundry' })); expect(loadRun(known, s)).toBeNull();
    saveRun(newRun('no-such-level', 'veteran', { ...gear, weapons: [...gear.weapons] }), s); expect(loadRun(known, s)).toBeNull();
    clearRun(s); expect(s.m.size).toBe(0);
  });
  it('a broken storage never stops the game', () => {
    const bad = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('x'); } };
    expect(() => saveRun(newRun('foundry', 'veteran', { ...gear, weapons: [...gear.weapons] }), bad)).not.toThrow();
    expect(loadRun(known, bad)).toBeNull();
  });

  it('carries the readout unlock through a save and level advance, and clears it for a briefing replay', () => {
    const s = memory();
    const run = { ...newRun('hydroponics', 'veteran', gear), heatReadout: true };
    saveRun(run, s);
    const resumed = loadRun((id) => id === 'hydroponics', s)!;
    expect(heatReadoutOnEntry(resumed, 'briefing')).toBe(true);
    expect(heatReadoutOnEntry(resumed, 'briefing', true)).toBe(false);
    const next = advance(resumed, 'hydroponics', { grade: 'A', time: 320, kills: 20, cryo: 13, secrets: 0, deaths: 0 }, 'foundry', gear);
    expect(heatReadoutOnEntry(next)).toBe(true);
    expect(heatReadoutOnEntry(next, LEVELS[0]!.heatReadout)).toBe(false);
  });

  it('turns the readout on for legacy Foundry saves and direct starts', () => {
    const def = LEVELS.find((l) => l.id === 'foundry')!;
    const direct = newRun(def.id, 'operator', gear), s = memory();
    s.setItem(SAVE_KEY, JSON.stringify(direct));
    expect(heatReadoutOnEntry(direct, def.heatReadout)).toBe(true);
    expect(heatReadoutOnEntry(loadRun(known, s)!, def.heatReadout)).toBe(true);
  });
});

describe('level order', () => {
  it('runs Wake Cycle, Hydroponics, Foundry for every player, not only in dev mode', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(['wake-cycle', 'hydroponics', 'foundry']);
    expect(nextLevel('wake-cycle', false)?.id).toBe('hydroponics');
    expect(nextLevel('hydroponics', false)?.id).toBe('foundry');
    expect(nextLevel('foundry', false)).toBeUndefined();
  });
  it('blockouts are only reachable in dev mode', () => {
    const blockout = LEVELS.find((l) => l.status === 'blockout');
    if (!blockout) return;
    expect(reachable(blockout, false)).toBe(false);
    expect(reachable(blockout, true)).toBe(true);
  });
  it('the next level after the last is none, and "coming soon" names the next even when locked', () => {
    expect(nextLevel(LEVELS[LEVELS.length - 1]!.id, true)).toBeUndefined();
    expect(upcoming(LEVELS[0]!.id)?.id).toBe(LEVELS[1]?.id);
  });
});
