// Which lamps a wet floor should mirror. Every lit fixture notes its glowing line as it is placed; the room's floor asks
// for those over it when its material is made, which is after everything stands.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import type { Glint } from '../../render/materials/lamp-glints';
import type { Part } from './paint';
import type { V3 } from './shape';

const lit = new WeakMap<LevelBuilder, Glint[]>();
/** The part shines along a..c. `power` is roughly lens brightness times its size; `level` follows a lamp that changes. */
export function glint(p: Part, a: V3, c: V3, color: number, power: number, level?: { value: number }) {
  if (power < 0.4) return p;
  return p.then((b, m) => {
    let list = lit.get(b); if (!list) lit.set(b, (list = []));
    list.push({ a: new THREE.Vector3(...a).applyMatrix4(m), b: new THREE.Vector3(...c).applyMatrix4(m), color: new THREE.Color(color), power, level });
  });
}
/** Lamps within `reach` metres of a floor's bounds. */
export function glintsOver(b: LevelBuilder, [x0, z0, x1, z1]: readonly number[], [low, high]: readonly number[], reach = 1.5) {
  return (lit.get(b) ?? []).filter(({ a }) => a.x > x0! - reach && a.x < x1! + reach && a.z > z0! - reach && a.z < z1! + reach && a.y > low! - 0.1 && a.y < high! + 12);
}
