// The ice that locks round Bulwark Prime: crystals driven out of its joints, plates and feet, one mesh to each part that
// moves so a frozen pose keeps its shape. Hidden until it freezes; `grow(0..1)` drives it out of the metal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from './materials/noise';
import type { BipedRig } from './robots';

const UP = new THREE.Vector3(0, 1, 0);
/** one crystal: a five-sided shaft with a slanted point, its root at the origin, growing along +y */
function crystal(r: number, h: number, lean: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r * 0.72, r, h, 5, 2).translate(0, h / 2, 0), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.9) { const x = p.getX(i); p.setXYZ(i, x * 0.2 + lean * r, h * (1 + 0.16 * (x / r)), p.getZ(i) * 0.2); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  return flat;
}
type Spot = [x: number, y: number, z: number, dx: number, dy: number, dz: number, n: number, size: number];
function cluster(spots: Spot[], random: () => number) {
  const out: THREE.BufferGeometry[] = [], dir = new THREE.Vector3(), q = new THREE.Quaternion();
  for (const [x, y, z, dx, dy, dz, n, size] of spots) for (let i = 0; i < n; i++) {
    const j = () => (random() - 0.5) * 1.1, h = size * (i ? 0.35 + random() * 0.6 : 1.15);
    dir.set(dx + j(), dy + j(), dz + j()).normalize();
    const g = crystal(h * (0.16 + random() * 0.1), h, random() - 0.5);
    g.applyQuaternion(q.setFromUnitVectors(UP, dir)).translate(x + j() * size * 0.3, y + j() * size * 0.3, z + j() * size * 0.3);
    out.push(g);
  }
  return mergeGeometries(out, false)!;
}

/** Hangs the ice on the rig (its sizes are the B-7's, before the Prime's scale). */
export interface PrimeIce { on: boolean; show(on: boolean): void; grow(k: number): void }
let glass: THREE.MeshPhysicalMaterial | null = null;
export function primeIce(rig: BipedRig, shards: THREE.MeshPhysicalMaterial): PrimeIce {
  // paler than the flying shards, and barely lit from inside: this much of it at their teal read as plastic
  if (!glass) { glass = shards.clone(); glass.color.set(0xe4f4ff); glass.emissive.set(0x3d8fb5); glass.emissiveIntensity = 0.16; glass.roughness = 0.16; }
  const mat = glass;
  const random = makeRng(716), parts: THREE.Mesh[] = [];
  const hang = (on: THREE.Object3D, spots: Spot[]) => {
    const mesh = new THREE.Mesh(cluster(spots, random), mat);
    Object.assign(mesh.userData, { noDebris: true, noMerge: true, noShadow: true }); mesh.visible = false;
    on.add(mesh); parts.push(mesh);
  };
  const both = (f: (s: number) => Spot[]) => [...f(-1), ...f(1)];
  hang(rig.torso, [
    ...both((s): Spot[] => [[s * 0.72, 1.02, 0, s * 0.8, 1, 0, 11, 0.46], [s * 0.5, 0.86, -0.3, s * 0.4, 0.5, -1, 8, 0.28], [s * 0.5, 0.5, -0.24, s * 0.7, -0.1, -0.8, 8, 0.22], [s * 0.45, 0.9, 0.36, s * 0.4, 0.7, 1, 8, 0.36]]),
    [0, 1.16, 0, 0, 1, -0.2, 9, 0.28], [0, 0.42, -0.32, 0, -0.5, -1, 8, 0.2], [0, 0.1, -0.25, 0, -0.8, -0.8, 9, 0.26], [0, 0.7, -0.36, 0, 0.2, -1, 6, 0.14],
  ]);
  rig.arms.forEach(({ elbow }, i) => { const s = i ? 1 : -1; hang(elbow, [[s * 0.1, -0.2, -0.1, s, 0.2, -0.6, 10, 0.28], [s * 0.02, -0.5, -0.1, 0, -1, -0.2, 9, 0.28]]); });
  // rooted to the deck: a collar of ice round each foot, reaching up the shin
  rig.joints.forEach(({ ankle }, i) => { const s = i ? 1 : -1; hang(ankle, [[0, -0.08, -0.26, 0, 0.7, -1, 10, 0.32], [s * 0.18, -0.08, 0, s, 0.8, 0, 10, 0.36], [-s * 0.16, -0.08, 0, -s, 0.7, 0, 7, 0.24], [0, -0.08, 0.2, 0, 0.8, 1, 9, 0.3]]); });
  return {
    on: false,
    show(on) { this.on = on; for (const p of parts) p.visible = on; },
    grow(k) { for (const p of parts) p.scale.setScalar(Math.max(0.01, k)); },
  };
}
