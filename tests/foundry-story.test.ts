import { expect, it, vi } from 'vitest';
import { Vector3 } from 'three';
import type { Game } from '../src/game/game';
import type { GuideOpts } from '../src/game/guided';
import { story } from '../src/levels/foundry-refit/story';
import { lines } from '../src/levels/foundry-refit/lines';

vi.mock('../src/levels/foundry-refit/staging', () => ({
  crossing: () => ({ tick: vi.fn() }),
  inspection: () => vi.fn(),
  freight: () => vi.fn(),
  warning: () => vi.fn(),
}));
vi.mock('../src/audio', () => ({ audio: { setVacuum: vi.fn() } }));

it.each(['done', 'skipped'] as const)('requires the whole line and resolves amber once on satellite %s', (reason) => {
  const flags = new Set(['clear_hooks1', 'opened']);
  const guided = vi.fn((_target: unknown, _lines: unknown, _opts: GuideOpts) => ({ state: 'ended' }));
  const checkpoint = { pos: new Vector3(), yaw: 0 };
  const scene = story({
    flags,
    zone: { id: 'last' },
    player: { eye: () => new Vector3(-67, -1, -111), pos: new Vector3(-67, -3, -111) },
    checkpoint,
    guided,
    emit: (id: string) => flags.add(id),
  } as unknown as Game);
  scene.tick(0.1, false);
  expect(guided).not.toHaveBeenCalled();
  flags.add('clear_hooks0');
  scene.tick(0.1, false);
  expect(guided).not.toHaveBeenCalled(); // the crew that dropped for the card is still up
  flags.add('clear_cache');
  scene.tick(0.1, false);
  expect(guided.mock.calls[0][1]).toMatchObject(lines.satellite);
  expect(flags.has('bay_clear')).toBe(false);
  guided.mock.calls[0][2].onEnd!('died');
  expect(flags.has('bay_clear')).toBe(false);
  scene.tick(0.1, false);
  guided.mock.calls[1][2].onEnd!(reason);
  expect(flags.has('bay_clear')).toBe(true);
  expect(checkpoint.pos.z).toBe(-112);
  scene.tick(0.1, false);
  expect(guided).toHaveBeenCalledTimes(2);
});
