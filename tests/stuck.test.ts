import { lone } from './lone-player';
import { describe, expect, it, vi } from 'vitest';
import { edges, findStuck, seedsOf } from '../src/dev/stuck';
import { type Point } from '../src/dev/playtest';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { EVERY_LEVEL } from '../src/dev/every-level';

const CONFIGS = import.meta.glob<{ routes?: Record<string, Point[]> }>('../src/levels/*/playtest.json', { eager: true, import: 'default' });
/** One place in EVERY, starting at FROM. The whole of it, in four parts at once:
 *  for i in 0 1 2 3; do VITE_EVERY=4 VITE_FROM=$i npx vitest run tests/stuck.test.ts & done; wait */
const EVERY = Number(import.meta.env.VITE_EVERY ?? 61), FROM = Number(import.meta.env.VITE_FROM ?? 0);

// Chris's son was held for good beside a chair by the crane console: no walking, jumping or boosting out. Every room is
// built of the same boxes, so look at every place in every level where a body can meet one.
describe('nothing holds the player for good', () => {
  for (const def of EVERY_LEVEL) it(`Level ${def.number} (${def.id})`, async () => {
    const physics = new Physics(); await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    const b = new LevelBuilder(physics); def.build(b); physics.step();
    vi.unstubAllGlobals();
    const routes = CONFIGS[`../src/levels/${def.id}/playtest.json`]?.routes;
    const { body, player } = lone(physics);
    const map = edges(physics, seedsOf(b.data as never, routes), player.collider);
    const r = findStuck(physics, body, map.edges, { body: player.collider, every: EVERY, from: FROM });
    expect(map.cells).toBeGreaterThan(500);
    expect(r.stuck).toEqual([]);
  }, 120_000);
});
