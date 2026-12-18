import { describe, it, expect } from 'vitest';
import { Crawler } from '../src/game/crawler';
import { Game } from '../src/game/game';

// Quiet beats (the level's hostilitiesHeld): docs/building-blocks.md, Heat squads: all three paths. The Director holding dispatch
// is in tests/reinforce.test.ts; here, wave stages waiting for the beat to end, and shots already in the air cleared.

type W = { def: { id: string; trigger: string; waves: { type: string; pos: number[] }[][] }; idx: number; alive: Set<unknown>; delay: number; done: boolean; stages: unknown[][]; stall: number };
function fake() {
  const spawned: string[] = [], staged: number[] = [];
  const wave: W = { def: { id: 'w', trigger: 't', waves: [[{ type: 'crawler', pos: [0, 0, 0] }], [{ type: 'wasp', pos: [0, 2, 0] }]] }, idx: 1, alive: new Set(), delay: 0, done: false, stages: [], stall: 0 };
  const g = Object.assign(Object.create(Game.prototype), {
    waves: [wave], flags: new Set(),
    spawnEnemy: (type: string) => { spawned.push(type); return {}; },
    emit() {},
    script: { onWaveStage: (_id: string, n: number) => staged.push(n) },
  }) as Game;
  return { g, wave, spawned, staged };
}

describe('quiet beats', () => {
  it('hold the next wave stage until the beat is over', () => {
    const { g, spawned, staged } = fake();
    for (let i = 0; i < 300; i++) g.advanceWaves(1 / 60, true);
    expect(spawned).toEqual([]);
    g.advanceWaves(1 / 60, false);
    expect(spawned).toEqual(['wasp']);
    expect(staged).toEqual([2]);
  });

  it('clear robot shots already in the air once, as the beat starts', () => {
    let cleared = 0, released = 0;
    const g = Object.assign(Object.create(Game.prototype), {
      projectiles: { clearEnemy: () => { cleared++; } },
      enemies: [{ standDown: () => { released++; } }, { standDown: () => { released++; } }, { dead: true }],
    }) as Game;
    g.quietBeat(false); expect(cleared).toBe(0);
    g.quietBeat(true); g.quietBeat(true); g.quietBeat(true);
    expect(cleared).toBe(1); expect(released).toBe(2);
    g.quietBeat(false); g.quietBeat(true);
    expect(cleared).toBe(2);
  });

  // A robot doesn't move during a quiet beat. One left on the visor would hold the player where they stood for good.
  it('make a crawler on the visor let go', () => {
    let off = 0;
    const crawler = Object.assign(Object.create(Crawler.prototype), { dead: false, token: true, unlatch: () => { off++; } }) as Crawler;
    const g = Object.assign(Object.create(Game.prototype), { projectiles: { clearEnemy() {} }, enemies: [crawler] }) as Game;
    g.quietBeat(true);
    expect(off).toBe(1);
    expect(crawler.token).toBe(false);
  });
});
