// HALCYON's foundry machines, built from the shape kit like render/robots.ts. White-and-blue civilian industrial units:
// maintenance crawlers, welders, slag haulers and the great loader. Forward = -z, origin on the floor.
import * as THREE from 'three';
import { Kit, SkinKit, at, cbox, taper, prof, lathe, latheZ, cyl, sphere, torus, rod, piston, fins } from './models';
import type { RobotMats } from './robots';

// ------------------------------------------------------------------ RIVET CRAWLER (six-legged maintenance swarm unit)
export interface CrawlerRig { hull: THREE.Object3D; legs: { hip: THREE.Object3D; thigh: THREE.Object3D; knee: THREE.Object3D; side: number; base: number }[]; mag: THREE.Mesh; magMat: THREE.MeshStandardMaterial; muzzle: THREE.Object3D }
/** skinned: the whole swarm unit is ~5 draw calls (armour, dark, steel, eyes, magazine), its geometry shared by every crawler */
export function buildCrawler(root: THREE.Object3D, m: RobotMats): CrawlerRig {
  const k = new SkinKit();
  const hull = k.bone(root, 0, 0.36, 0);
  // carapace: a low lathe shell, flattened, with a raised spine and two armour plates
  k.add(m.armor, hull, at(latheZ([[0, -0.4], [0.12, -0.38], [0.22, -0.28], [0.27, -0.08], [0.27, 0.16], [0.22, 0.3], [0.12, 0.38], [0, 0.4]], 18), 0, 0.02, 0, 0, 0, 0, [1.15, 0.46, 1]));
  k.add(m.dark, hull, at(latheZ([[0, -0.36], [0.2, -0.3], [0.26, -0.05], [0.24, 0.25], [0, 0.34]], 14), 0, -0.05, 0, 0, 0, 0, [1.1, 0.3, 1]));
  k.add(m.dark, hull, prof([[-0.3, 0.08], [0.25, 0.08], [0.18, 0.15], [-0.22, 0.16]], 0.1, 0.01));
  for (const s of [-1, 1]) k.add(m.armor, hull, at(prof([[-0.22, 0.05], [0.2, 0.05], [0.16, 0.12], [-0.18, 0.13]], 0.16, 0.01), s * 0.14, 0.02, 0, 0, 0, s * -0.25));
  // sensor head and the rivet gun slung under it
  k.add(m.dark, hull, at(prof([[-0.48, -0.06], [-0.32, -0.08], [-0.3, 0.06], [-0.4, 0.08], [-0.5, 0.02]], 0.26, 0.015), 0, 0, 0));
  k.add(m.steel, hull, rod([0, -0.1, -0.3], [0, -0.12, -0.56], 0.035, 10), at(torus(0.04, 0.01, 6, 12), 0, -0.12, -0.56), at(cbox(0.1, 0.06, 0.14, 0.01), 0, -0.1, -0.3));
  k.add(m.steel, hull, at(cbox(0.5, 0.06, 0.62, 0.015), 0, -0.03, 0)); // hip ring
  for (let i = 0; i < 6; i++) k.add(m.steel, hull, at(cbox(0.05, 0.03, 0.04, 0.006), 0, 0.12 - i * 0.012, 0.28 - i * 0.07)); // feed belt
  for (const s of [-1, 1]) k.add(m.steel, hull, at(cyl(0.12, 0.02, 16), s * 0.16, 0.13, 0.3, 0, 0, Math.PI / 2));
  k.add(m.dark, hull, at(cbox(0.36, 0.05, 0.08, 0.01), 0, 0.03, 0.3));
  k.add(m.eye, hull, at(cbox(0.14, 0.025, 0.02, 0.006), 0, 0.03, -0.49), at(sphere(0.018, 8, 6), -0.09, -0.02, -0.48), at(sphere(0.018, 8, 6), 0.09, -0.02, -0.48));
  // six legs: hip yaw -> thigh lift -> knee
  const legs: CrawlerRig['legs'] = [];
  for (const s of [-1, 1]) for (const z of [-0.24, 0, 0.24]) {
    const base = s * (z * -1.6);
    const hip = k.bone(hull, s * 0.25, -0.03, z); hip.rotation.y = base;
    const thigh = k.bone(hip);
    k.add(m.armor, thigh, at(sphere(0.05, 8, 6), 0, 0, 0), rod([0, 0, 0], [s * 0.3, 0.16, 0], 0.035, 7), at(cbox(0.2, 0.05, 0.07, 0.01), s * 0.15, 0.1, 0, 0, 0, s * 0.5));
    const knee = k.bone(thigh, s * 0.3, 0.16, 0);
    k.add(m.dark, knee, at(sphere(0.04, 7, 5), 0, 0, 0), rod([0, 0, 0], [s * 0.14, -0.5, 0], 0.025, 7), at(cyl(0.02, 0.06, 6, 0.008), s * 0.15, -0.54, 0));
    legs.push({ hip, thigh, knee, side: s, base });
  }
  for (const mesh of k.into(root, 'crawler')) mesh.userData.noShadow = true; // small and many: no shadow passes
  // the rear rivet magazine: a drum that glows as it cycles (the telegraph, and the weak point)
  const magMat = new THREE.MeshStandardMaterial({ color: 0x0a0d12, emissive: 0xffb040, emissiveIntensity: 0, roughness: 0.35, metalness: 0.7 });
  const mag = new THREE.Mesh(CRAWLER_MAG, magMat);
  mag.rotation.z = Math.PI / 2; mag.position.set(0, 0.13, 0.3); hull.add(mag);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, -0.12, -0.58); hull.add(muzzle);
  return { hull, legs, mag, magMat, muzzle };
}
const CRAWLER_MAG = lathe([[0, -0.15], [0.1, -0.15], [0.115, -0.12], [0.115, 0.12], [0.1, 0.15], [0, 0.15]], 16);
void taper; void piston; void fins;
