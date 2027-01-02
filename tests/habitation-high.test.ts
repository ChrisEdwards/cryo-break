import { Group, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/game/game';
import { FilterBay } from '../src/levels/habitation/filter-bay';
import * as L from '../src/levels/habitation/layout';
import { HIGH_GROUNDS } from '../src/levels/habitation/high-navigation';
import { High } from '../src/levels/habitation/high-script';

vi.mock('../src/audio', () => ({ audio: { play: vi.fn() } }));

describe('Filter change bay', () => {
  it.each([
    [0, 1],
    [1, 0],
  ])('needs both pins and the whole crew, order %i then %i', (first, second) => {
    const flags = new Set<string>();
    const hits: (() => void)[] = [];
    const enabled: boolean[] = [];
    const g = {
      flags,
      scene: new Group(),
      tagZone: vi.fn(),
      emit: (id: string) => flags.add(id),
      fx: { addTrauma: vi.fn() },
      physics: {
        addStaticBox: (_p: unknown, _h: unknown, _q: unknown, owner?: { onHit: () => void }) => {
          if (owner) hits.push(owner.onHit);
          const index = enabled.push(true) - 1;
          return { setEnabled: (on: boolean) => (enabled[index] = on), setTranslation: vi.fn() };
        },
      },
    } as unknown as Game;
    const bay = new FilterBay(g);
    hits[first]();
    expect(flags.size).toBe(0);
    flags.add('walls_a_clear');
    flags.add('walls_b_clear');
    hits[first]();
    expect(flags.has('filter_release')).toBe(true);
    expect(bay.target).toBe(second);
    const restore = bay.unlock();
    expect(enabled).toEqual([false, false, false]);
    restore();
    expect(enabled[0]).toBe(true);
    expect(enabled[1 + first]).toBe(false);
    expect(enabled[1 + second]).toBe(true);
    hits[second]();
    bay.tick(2);
    expect(bay.down).toBe(false);
    flags.add('filter_clear');
    bay.tick(0.3);
    expect(enabled[0]).toBe(true);
    bay.tick(1);
    expect(bay.down).toBe(true);
    expect(enabled).toEqual([false, false, false]);
  });
});

describe('Upper deck', () => {
  it('keeps the fan, laundry and terminal fights out of the rooms below', () => {
    const room = (p: number[]) => HIGH_GROUNDS.find((x) => x.holds(new Vector3(...p)))?.id;
    expect(room(L.at(39, 90, 0))).toBeUndefined();
    expect(room(L.at(43, 180, -4))).toBeUndefined();
    expect(room(L.at(21, 227, 20))).toBeUndefined();
    expect(room(L.at(39, 90, 18))).toBe('walls');
    expect(room(L.at(34, 155, 24))).toBe('filters');
    expect(room(L.at(43, 180, 24))).toBe('laundry');
    expect(room(L.at(21, 227, 28))).toBe('terminal');
  });
  it('keeps terminal boarding locked against an early exit', () => {
    const high = Object.create(High.prototype) as High;
    Object.assign(high, { g: { flags: new Set() }, boarding: -1 });
    expect(high.onEmit('exit')).toBe(false);
  });
  it('keeps ceiling corners within the taper of the drum', () => {
    for (const [outline, roof] of [
      [L.walls, 28],
      [L.fans, 28],
      [L.filters, 33],
      [L.laundry, 35],
      [L.muster, 35],
      [L.terminal, 42.5],
    ] as const) {
      const h = 112.6 + roof + 0.25;
      const limit = h <= 142 ? 57 : h <= 149 ? 57 - (4 * (h - 142)) / 7 : 53 - (19 * (h - 149)) / 7;
      for (const p of outline) expect(Math.hypot(...p)).toBeLessThan(limit - 1);
    }
  });
});
