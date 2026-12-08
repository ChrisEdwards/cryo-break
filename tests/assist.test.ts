import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { doorFunnel, segSegClosest, type FunnelDoor } from '../src/game/assist';

// a 3 m door in a wall at z = -10, spanning x, centre x = 0
const door: FunnelDoor = { axis: 'x', base: new THREE.Vector3(0, 1.75, -10), open: 1, halfWidth: 1.5 };
const f = (x: number, z: number, vx: number, vz: number, d = door) => doorFunnel([d], new THREE.Vector3(x, 0, z), new THREE.Vector3(vx, 0, vz), 0.4, 5);

describe('doorway funnel', () => {
  it('steers an off-centre runner toward the opening', () => {
    expect(f(1.4, -8, 0, -11).x).toBeLessThan(-1);
    expect(f(-1.4, -8, 0, -11).x).toBeGreaterThan(1);
  });
  it('leaves a centred runner alone', () => { expect(f(0.2, -8, 0, -11).x).toBe(0); });
  it('ignores you when moving away or along the wall', () => {
    expect(f(1.4, -8, 0, 11).x).toBe(0);
    expect(f(1.4, -8, 11, 0).x).toBe(0);
  });
  it('does nothing for closed doors or doors far to the side', () => {
    expect(f(1.4, -8, 0, -11, { ...door, open: 0 }).x).toBe(0);
    expect(f(4, -8, 0, -11).x).toBe(0);
  });
  it('works for z-axis doors', () => {
    const zd: FunnelDoor = { axis: 'z', base: new THREE.Vector3(10, 1.75, 0), open: 1, halfWidth: 1.5 };
    expect(doorFunnel([zd], new THREE.Vector3(8, 0, 1.4), new THREE.Vector3(11, 0, 0), 0.4, 5).z).toBeLessThan(-1);
  });
});

describe('segSegClosest (shot vs robot capsule)', () => {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  it('a shot passing beside a capsule axis reports the gap', () => {
    const h = segSegClosest(V(-5, 1, 0.6), V(5, 1, 0.6), V(0, 0, 0), V(0, 2, 0));
    expect(Math.sqrt(h.d2)).toBeCloseTo(0.6, 5); expect(h.s).toBeCloseTo(0.5, 5); expect(h.t).toBeCloseTo(0.5, 5);
  });
  it('clamps to the ends of the capsule axis', () => {
    const h = segSegClosest(V(-5, 4, 0), V(5, 4, 0), V(0, 0, 0), V(0, 2, 0));
    expect(h.t).toBe(1); expect(Math.sqrt(h.d2)).toBeCloseTo(2, 5);
  });
  it('a shot that stops short of the robot does not reach it', () => {
    const h = segSegClosest(V(-5, 1, 0), V(-2, 1, 0), V(0, 0, 0), V(0, 2, 0));
    expect(h.s).toBe(1); expect(Math.sqrt(h.d2)).toBeCloseTo(2, 5);
  });
  it('handles a point-sized robot (ball collider, no axis)', () => {
    const h = segSegClosest(V(-1, 0, 0.3), V(1, 0, 0.3), V(0, 0, 0), V(0, 0, 0));
    expect(Math.sqrt(h.d2)).toBeCloseTo(0.3, 5);
  });
});
