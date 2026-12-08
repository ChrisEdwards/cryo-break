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
void piston; void fins;

// ------------------------------------------------------------------ TORCH (biped welder: gas-torch arm, back tanks)
export interface TorchRig { tank: THREE.Mesh; tankMat: THREE.MeshStandardMaterial; arm: THREE.Group; nozzle: THREE.Object3D; hoses: THREE.Mesh[] }
/** the upper body on Bulwark-type legs (torso origin at the hips). Returns the parts the AI drives */
export function buildTorchTorso(torso: THREE.Object3D, m: RobotMats): TorchRig {
  const k = new Kit();
  k.add(m.dark, at(taper(0.62, 0.2, 0.38, 0.7, 0.42, 0.03), 0, 0.05, 0));
  k.add(m.steel, lathe([[0.18, 0.14], [0.2, 0.18], [0.17, 0.2], [0.2, 0.24], [0.17, 0.26], [0.19, 0.3]], 16));
  // chest: an upright, slab-sided body with a sloped bib
  k.add(m.armor, prof([[-0.26, 0.28], [0.18, 0.28], [0.27, 0.46], [0.26, 0.8], [0.14, 0.92], [-0.24, 0.92], [-0.3, 0.6]], 0.82, 0.045));
  k.add(m.dark, prof([[0.27, 0.5], [0.3, 0.52], [0.29, 0.76], [0.26, 0.78]], 0.5, 0.01));
  for (let i = 0; i < 3; i++) k.add(m.dark, at(cbox(0.42, 0.05, 0.05, 0.012), 0, 0.36 + i * 0.07, -0.22 - i * 0.012, 0.3));
  // welding hood head: a deep box with a dark lens plate
  k.add(m.armor, at(cbox(0.34, 0.32, 0.38, 0.05), 0, 1.1, -0.04));
  k.add(m.dark, at(cbox(0.3, 0.16, 0.04, 0.02), 0, 1.11, -0.24, -0.15));
  k.add(m.dark, at(cbox(0.26, 0.08, 0.3, 0.02), 0, 0.96, 0));
  // left arm: shoulder, a clamp hand for holding work
  k.add(m.steel, at(sphere(0.11, 12, 8), -0.47, 0.82, 0));
  k.add(m.dark, rod([-0.47, 0.8, 0], [-0.52, 0.45, -0.05], 0.07, 10));
  k.add(m.armor, at(taper(0.2, 0.36, 0.22, 0.17, 0.2, 0.03), -0.53, 0.3, -0.1, -0.3));
  for (const s of [-1, 1]) k.add(m.steel, at(cbox(0.04, 0.2, 0.08, 0.01), -0.53 + s * 0.06, 0.08, -0.2, -0.4));
  k.into(torso);
  // back tanks: oxygen and fuel, domed, strapped on, with a regulator: the weak point
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x3a1a14, roughness: 0.45, metalness: 0.6, emissive: 0xff5a10, emissiveIntensity: 0 });
  const tk = new Kit();
  for (const s of [-1, 1]) tk.add(tankMat, lathe([[0, -0.32], [0.08, -0.31], [0.12, -0.26], [0.12, 0.26], [0.08, 0.31], [0.03, 0.34], [0, 0.34]], 14).translate(s * 0.13, 0.62, 0.36));
  const tank = tk.into(torso)[0]!;
  const st = new Kit(); st.add(m.steel, at(cbox(0.45, 0.04, 0.3, 0.01), 0, 0.42, 0.36), at(cbox(0.45, 0.04, 0.3, 0.01), 0, 0.8, 0.36), at(cyl(0.04, 0.12, 8), 0, 1.0, 0.36)); st.into(torso);
  // the torch arm: shoulder pivot, upper arm, forearm, the lance and its copper nozzle
  const arm = new THREE.Group(); arm.position.set(0.47, 0.82, 0); torso.add(arm);
  const a = new Kit();
  a.add(m.steel, at(sphere(0.12, 12, 8), 0, 0, 0));
  a.add(m.armor, at(taper(0.22, 0.36, 0.24, 0.18, 0.2, 0.03), 0.04, -0.2, 0));
  a.add(m.dark, rod([0.05, -0.36, 0], [0.05, -0.38, -0.36], 0.075, 10));
  a.add(m.armor, at(cbox(0.18, 0.16, 0.36, 0.03), 0.05, -0.38, -0.42));
  a.add(m.steel, rod([0.05, -0.38, -0.6], [0.05, -0.38, -1.08], 0.03, 10));
  a.add(m.steel, at(cyl(0.05, 0.08, 10), 0.05, -0.38, -0.66, Math.PI / 2));
  for (const mesh of a.into(arm)) mesh.userData.noMerge = true; // the arm can be shot off whole
  const ck = new Kit(); ck.add(m.eye, at(cyl(0.032, 0.1, 10, 0.022), 0.05, -0.38, -1.12, Math.PI / 2)); for (const mesh of ck.into(arm)) mesh.userData.noMerge = true;
  const nozzle = new THREE.Object3D(); nozzle.position.set(0.05, -0.38, -1.18); arm.add(nozzle);
  // gas hoses from the tanks round to the arm
  const hoses: THREE.Mesh[] = [];
  for (const [dx, col] of [[-0.02, m.rubber], [0.04, m.dark]] as const) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0.1 + dx, 0.95, 0.38), new THREE.Vector3(0.45, 1.0, 0.2), new THREE.Vector3(0.62, 0.6, 0.05), new THREE.Vector3(0.55, 0.42, -0.35)]);
    const h = new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.022, 6), col); h.userData.noDebris = true; h.userData.noMerge = true; torso.add(h); hoses.push(h);
  }
  // visor: a narrow slit in the hood
  const eye = new THREE.Mesh(cbox(0.22, 0.03, 0.02, 0.006), m.eye); eye.position.set(0, 1.12, -0.27); torso.add(eye);
  return { tank, tankMat, arm, nozzle, hoses };
}
