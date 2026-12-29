import { expect, it, vi } from 'vitest';
import { Vector3 } from 'three';
import type { Game } from '../src/game/game';
import type { GuideOpts } from '../src/game/guided';
import { SATELLITE_CUES, story } from '../src/levels/foundry-refit/story';
import { lines } from '../src/levels/foundry-refit/lines';

vi.mock('../src/levels/foundry-refit/staging', () => ({
  crossing: () => ({ tick: vi.fn() }),
  inspection: () => vi.fn(),
  freight: () => vi.fn(),
}));
it('hangs every cue of the satellite scene on a line it really has', () => {
  for (const text of Object.keys(SATELLITE_CUES)) expect(lines.satellite.map((line) => line.text)).toContain(text);
});

vi.mock('../src/audio', () => ({ audio: { setVacuum: vi.fn() } }));

it.each(['done', 'skipped'] as const)('waits until nothing is after you in the bay, and resolves amber once on satellite %s', (reason) => {
  const flags = new Set<string>();
  const crawler = { dead: false, pos: new Vector3(-66, -3, -112) };
  const guided = vi.fn((_target: unknown, _lines: unknown, _opts: GuideOpts) => ({ state: 'ended' }));
  const checkpoint = { pos: new Vector3(), yaw: 0 };
  const scene = story({
    flags,
    enemies: [crawler, { dead: false, pos: new Vector3(-105, 0, -70) }],
    zone: { id: 'last' },
    player: { eye: () => new Vector3(-67, -1, -111), pos: new Vector3(-67, -3, -111) },
    checkpoint,
    guided,
    emit: (id: string) => flags.add(id),
  } as unknown as Game);
  scene.tick(0.1);
  expect(guided).not.toHaveBeenCalled(); // one got through the door with you
  crawler.dead = true; // the one still on the line, behind the shut door, is no matter
  scene.tick(0.1);
  expect(guided.mock.calls[0][1]).toMatchObject(lines.satellite);
  expect(flags.has('bay_clear')).toBe(false);
  guided.mock.calls[0][2].onEnd!('died');
  expect(flags.has('bay_clear')).toBe(false);
  scene.tick(0.1);
  guided.mock.calls[1][2].onEnd!(reason);
  expect(flags.has('bay_clear')).toBe(true);
  expect(checkpoint.pos.z).toBe(-112);
  scene.tick(0.1);
  expect(guided).toHaveBeenCalledTimes(2);
});

it('only points out the control room after channel clearance and before entry', () => {
  const zone = { id: 'channel' }, say = vi.fn();
  const scene = story({ zone, say, enemies: [], flags: new Set(), player: { pos: new Vector3() } } as unknown as Game);
  scene.tick(0.1);
  expect(say).not.toHaveBeenCalled();
  scene.event('channel_clear');
  expect(say).toHaveBeenCalledWith('spark', lines.open[0].text, expect.objectContaining({ group: 'open' }));
  const { valid } = say.mock.calls[0][2];
  expect(valid()).toBe(true);
  zone.id = 'control';
  expect(valid()).toBe(false);
  scene.event('channel_clear');
  expect(say).toHaveBeenCalledTimes(1);
});
