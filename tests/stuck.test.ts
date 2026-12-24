import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { edges, findStuck, seedsOf, type Body } from '../src/dev/stuck';
import { STEP, type Point } from '../src/dev/playtest';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { Player, type Input } from '../src/game/player';
import { LEVELS } from '../src/levels';
import { T } from '../src/tuning';

const CONFIGS = import.meta.glob<{ routes?: Record<string, Point[]> }>('../src/levels/*/playtest.json', { eager: true, import: 'default' });
/** One place in EVERY, starting at FROM. The whole of it, in four parts at once:
 *  for i in 0 1 2 3; do VITE_EVERY=4 VITE_FROM=$i npx vitest run tests/stuck.test.ts & done; wait */
const EVERY = Number(import.meta.env.VITE_EVERY ?? 61), FROM = Number(import.meta.env.VITE_FROM ?? 0);

/** the real player on its own, with only what Player touches around it */
function lone(physics: Physics): { body: Body; player: Player } {
  const time = { now: 0, real: 0 }, none = () => {};
  const player = new Player({
    physics, time, settings: { sensitivity: 0.002, fov: 100, shake: 1 }, diff: T.difficulty.veteran, stats: { damageTaken: 0 },
    fx: { addTrauma: none, smoke: { spawn: none }, trauma: 0, fovPunch: 0 }, post: { aberration: none, setCritical: none },
    hud: { damageFrom: none }, overclockMove: () => 1, playerDied: none, doorFunnel: () => new THREE.Vector3(), stepSound: () => 'step_plate',
  } as never);
  player.init(new THREE.Vector3(), 0);
  const body: Body = {
    get pos() { return player.pos; }, get grounded() { return player.grounded; }, held: () => null,
    place(feet) { player.teleport(feet, 0); physics.step(); },
    frame(yaw, keys, press = []) {
      time.now += STEP; player.yaw = yaw;
      player.update(STEP, { mouseDX: 0, mouseDY: 0, down: (c: string) => (keys as string[]).includes(c), hit: (c: string) => (press as string[]).includes(c) } as unknown as Input);
      physics.step();
    },
  };
  return { body, player };
}

// Chris's son was held for good beside a chair by the crane console: no walking, jumping or boosting out. Every room is
// built of the same boxes, so look at every place in every level where a body can meet one.
describe('nothing holds the player for good', () => {
  for (const def of LEVELS) it(`Level ${def.number} (${def.id})`, async () => {
    const physics = new Physics(); await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method }) }) });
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
