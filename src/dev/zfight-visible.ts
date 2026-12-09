// Which z-fights can the player actually see? A shared patch counts only if the point just off its surface is open
// space (not inside a solid) and, a little further out along its normal, there is somewhere a camera could be: clear
// line back to the patch and a floor under it (undersides of floors, faces pressed into walls and the backs of things
// against walls are all left out).
import * as THREE from 'three';
import { Q_WORLD, type Physics } from '../game/physics';
export interface ZFight { a: string; b: string; at: [number, number, number]; normal: [number, number, number]; area: number }

export function visibleZFights(physics: Physics, list: ZFight[]): ZFight[] {
  const inside = (p: THREE.Vector3) => { let hit = false; physics.world.intersectionsWithPoint(p, () => { hit = true; return false; }, undefined, Q_WORLD); return hit; };
  const down = new THREE.Vector3(0, -1, 0);
  return list.filter((f) => {
    const P = new THREE.Vector3(...f.at), n = new THREE.Vector3(...f.normal);
    if (inside(P.clone().addScaledVector(n, 0.012))) return false;
    for (const k of [0.25, 0.6, 1.2, 2.5]) {
      const Q = P.clone().addScaledVector(n, k);
      if (inside(Q)) continue;
      const back = physics.ray(P.clone().addScaledVector(n, 0.012), n, k - 0.012, Q_WORLD);
      if (back) return false; // blocked right in front of the patch
      if (physics.ray(Q, down, 9, Q_WORLD)) return true;
    }
    return false;
  });
}
