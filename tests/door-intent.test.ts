import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { walkingInto } from '../src/game/door-intent';

const door = { pos: new Vector3(10, 1.75, -20), size: [3, 3.5, 0.3], axis: 'x' as const };
const at = (x: number, z: number, wish: [number, number], facing: [number, number] = [0, -1], y = 0) => ({
  feet: new Vector3(x, y, z), eye: new Vector3(x, y + 1.6, z), wish: new Vector3(wish[0], 0, wish[1]), facing: new Vector3(facing[0], 0, facing[1]),
});

describe('a shut door says why only when you try to walk through it', () => {
  it('answers a player pushing into it, from either side and at an angle', () => {
    expect(walkingInto(door, at(10, -19.3, [0, -1]))).toBe(true);
    expect(walkingInto(door, at(10, -20.7, [0, 1], [0, 1]))).toBe(true);
    expect(walkingInto(door, at(10.8, -19.3, [0.6, -0.8]))).toBe(true);
  });
  it('works for a door across the other axis', () => {
    const side = { pos: new Vector3(0, 1.75, 0), size: [0.3, 3.5, 3], axis: 'z' as const };
    expect(walkingInto(side, at(0.7, 0.5, [-1, 0], [-1, 0]))).toBe(true);
    expect(walkingInto(side, at(0.7, 0.5, [0, -1], [-1, 0]))).toBe(false);
  });
  it('stays quiet in a fight: backing into it, strafing along it, standing by it', () => {
    expect(walkingInto(door, at(10, -19.3, [0, -1], [0, 1]))).toBe(false);
    expect(walkingInto(door, at(10, -19.3, [1, 0]))).toBe(false);
    expect(walkingInto(door, at(10, -19.3, [0, 0]))).toBe(false);
  });
  it('stays quiet until you reach the leaf, and beside or below it', () => {
    expect(walkingInto(door, at(10, -17.5, [0, -1]))).toBe(false);
    expect(walkingInto(door, at(12.2, -19.3, [0, -1]))).toBe(false);
    expect(walkingInto(door, at(10, -19.3, [0, -1], [0, -1], -5))).toBe(false);
  });
});
