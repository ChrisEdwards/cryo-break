import { Box3, Uniform, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { drainLine, DRAIN_OPEN, SUPPLY_SHUT } from '../src/levels/hydroponics/ring-valves';
import { BASIN_FLOOR, BASIN_ICE, CHANNEL_FLOOR, CHANNEL_RAMP, TOWER_RETURN_CLEAR } from '../src/levels/hydroponics/tower-layout';
import { channelRunoff } from '../src/levels/hydroponics/tower-water';

describe('Drain line', () => {
  it.each([
    [[], 'dry'], [[SUPPLY_SHUT], 'dry'], [[DRAIN_OPEN], 'fed'], [[DRAIN_OPEN, SUPPLY_SHUT], 'draining'],
    [[SUPPLY_SHUT, DRAIN_OPEN, TOWER_RETURN_CLEAR], 'empty'],
  ])('with %j is %s', (flags, state) => { expect(drainLine(new Set(flags))).toBe(state); });
});

describe('Return channel stream', () => {
  const { mesh, meetIce } = channelRunoff(new Uniform(0), new Uniform(1));
  const { position, aRun } = mesh.geometry.attributes, index = mesh.geometry.index!;
  const points = (count: number) => Array.from({ length: count }, (_, i) => new Vector3().fromBufferAttribute(position, index.getX(i)));

  it('lies on the channel, the ramp and the basin floor all the way to the floor drain', () => {
    const [low, high] = CHANNEL_RAMP;
    for (const { y, z } of points(index.count)) {
      const t = Math.min(1, Math.max(0, (z - low[2]) / (high[2] - low[2])));
      const ground = low[1] + (high[1] - low[1]) * t;
      expect(y - ground, `at z ${z}`).toBeGreaterThan(0.02);
      expect(y - ground, `at z ${z}`).toBeLessThan(0.06);
    }
    expect(points(index.count).at(-1)!.distanceTo(new Vector3(97.4, BASIN_FLOOR, -105.4))).toBeLessThan(0.5);
    for (let i = 2; i < aRun.count; i++) expect(aRun.getX(i)).toBeGreaterThan(aRun.getX(i - 2));
  });

  it('stops at the rink once the basin has frozen', () => {
    meetIce();
    const box = new Box3().setFromPoints(points(mesh.geometry.drawRange.count));
    expect(box.min.y).toBeCloseTo(BASIN_ICE + 0.04);
    expect(box.max.y).toBeLessThan(CHANNEL_FLOOR + 0.05);
  });
});
