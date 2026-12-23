// A door's moving leaf and where it goes as it opens. The game draws it from here and tests/zfight.test.ts checks it
// from here, at rest and open, so the two can't drift apart.
import * as THREE from 'three';
import type { DoorDef } from '../game/level';
import { buildDoorLeaf } from './props';

/** How far a sliding leaf rises. */
export const LEAF_LIFT = 3.45;
/** A leaf is often as thick as the wall it slides into, and as wide as its opening, so its faces would share the wall's planes. It gives up this much. */
const CLEAR = 0.012;

/** The leaf, centred on the door's position and turned to its axis. */
export function doorLeaf(mats: Record<string, THREE.Material>, { axis, size: [x, h, z], leaf: art, window, hatch, sight }: DoorDef): THREE.Object3D {
  const [w, t] = axis === 'x' ? [x, z] : [z, x];
  const leaf = art ? new THREE.Group().add(new THREE.Mesh(art.geometry, mats[art.mat]), ...(art.glass ? [new THREE.Mesh(art.glass, mats.glass)] : [])) : buildDoorLeaf(mats as Parameters<typeof buildDoorLeaf>[0], w, h, t, window ?? false, sight);
  if (!hatch) leaf.scale.set((w - CLEAR) / w, 1, (t - CLEAR) / t);
  if (axis === 'z') leaf.rotation.y = Math.PI / 2;
  return leaf;
}

/** Where the leaf's centre is at `open` 0..1. */
export function doorPlace({ axis, pos, hatch }: DoorDef, open: number, out = new THREE.Vector3()) {
  out.set(...pos);
  if (hatch) {
    out[axis === 'x' ? 'z' : 'x'] += hatch.recess * THREE.MathUtils.smoothstep(open, 0, 0.42);
    out.y += hatch.lift * THREE.MathUtils.smoothstep(open, 0.42, 1);
  } else out.y += open * LEAF_LIFT;
  return out;
}
