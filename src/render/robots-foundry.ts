// The station's foundry machines, built from the shape kit like render/robots.ts. White-and-blue civilian industrial units:
// maintenance crawlers, welders, slag haulers and the great loader. Forward = -z, origin on the floor.
import * as THREE from 'three';
import { Kit, SkinKit, at, cbox, taper, prof, lathe, latheZ, cyl, sphere, torus, rod, piston, fins } from './models';
import { buildBiped, type RobotMats, type BipedRig } from './robots';
import { P, measuring } from './skin/model';
import type { SkinSpec } from './skin';
import { CR, TO, HA } from './robots-foundry-skin';

/** scale a piece in its own frame (before it is mapped, so the skin isn't stretched) */
const S = <G extends THREE.BufferGeometry>(g: G, s: [number, number, number]) => at(g, 0, 0, 0, 0, 0, 0, s);
const Z = new THREE.Vector3(0, 0, 1);
/** a rod a -> b, skinned round its own axis */
function prod(a: [number, number, number], b: [number, number, number], r: number, seg: number, sp: SkinSpec) {
  return P(rod(a, b, r, seg), { map: 'wrap', axis: new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), ...sp });
}

// ------------------------------------------------------------------ RIVET CRAWLER (six-legged maintenance swarm unit)
export interface CrawlerRig { hull: THREE.Object3D; legs: { hip: THREE.Object3D; thigh: THREE.Object3D; knee: THREE.Object3D; side: number; base: number }[]; mag: THREE.Mesh; magMat: THREE.MeshStandardMaterial; muzzle: THREE.Object3D }
/** skinned: the whole swarm unit is ~5 draw calls (armour, dark, steel, eyes, magazine), its geometry shared by every crawler */
export function buildCrawler(root: THREE.Object3D, m: RobotMats): CrawlerRig {
  const k = new SkinKit();
  const hull = k.bone(root, 0, 0.36, 0);
  // carapace: a low lathe shell, flattened, with a raised spine and two armour plates
  k.add(m.armor, hull, at(P(S(latheZ([[0, -0.4], [0.12, -0.38], [0.22, -0.28], [0.27, -0.08], [0.27, 0.16], [0.22, 0.3], [0.12, 0.38], [0, 0.4]], 18), [1.15, 0.46, 1]), CR.carapace()), 0, 0.02, 0));
  k.add(m.dark, hull, P(S(latheZ([[0, -0.36], [0.2, -0.3], [0.26, -0.05], [0.24, 0.25], [0, 0.34]], 14), [1.1, 0.3, 1]), CR.belly()).translate(0, -0.05, 0));
  k.add(m.dark, hull, P(prof([[-0.3, 0.08], [0.25, 0.08], [0.18, 0.15], [-0.22, 0.16]], 0.1, 0.01), CR.spine()));
  for (const s of [-1, 1]) k.add(m.armor, hull, at(P(prof([[-0.22, 0.05], [0.2, 0.05], [0.16, 0.12], [-0.18, 0.13]], 0.16, 0.01), CR.plate(s)), s * 0.14, 0.02, 0, 0, 0, s * -0.25));
  // sensor head and the rivet gun slung under it
  k.add(m.dark, hull, P(prof([[-0.48, -0.06], [-0.32, -0.08], [-0.3, 0.06], [-0.4, 0.08], [-0.5, 0.02]], 0.26, 0.015), CR.head()));
  k.add(m.steel, hull, prod([0, -0.1, -0.3], [0, -0.12, -0.56], 0.035, 10, CR.barrel()), at(P(torus(0.04, 0.01, 6, 12), { map: 'wrap', axis: Z, ...CR.muzzle() }), 0, -0.12, -0.56), at(P(cbox(0.1, 0.06, 0.14, 0.01), CR.breech()), 0, -0.1, -0.3));
  k.add(m.steel, hull, at(P(cbox(0.5, 0.06, 0.62, 0.015), CR.hipRing()), 0, -0.03, 0)); // hip ring
  for (let i = 0; i < 6; i++) k.add(m.steel, hull, at(P(cbox(0.05, 0.03, 0.04, 0.006), CR.belt()), 0, 0.12 - i * 0.012, 0.28 - i * 0.07)); // feed belt
  for (const s of [-1, 1]) k.add(m.steel, hull, at(P(cyl(0.12, 0.02, 16), CR.reel()), s * 0.16, 0.13, 0.3, 0, 0, Math.PI / 2));
  k.add(m.dark, hull, at(P(cbox(0.36, 0.05, 0.08, 0.01), CR.magMount()), 0, 0.03, 0.3));
  k.add(m.eye, hull, at(cbox(0.14, 0.025, 0.02, 0.006), 0, 0.03, -0.49), at(sphere(0.018, 8, 6), -0.09, -0.02, -0.48), at(sphere(0.018, 8, 6), 0.09, -0.02, -0.48));
  // six legs: hip yaw -> thigh lift -> knee
  const legs: CrawlerRig['legs'] = [];
  for (const s of [-1, 1]) for (const z of [-0.24, 0, 0.24]) {
    const base = s * (z * -1.6);
    const hip = k.bone(hull, s * 0.25, -0.03, z); hip.rotation.y = base;
    const thigh = k.bone(hip);
    k.add(m.armor, thigh, P(sphere(0.05, 8, 6), CR.hipBall()), prod([0, 0, 0], [s * 0.3, 0.16, 0], 0.035, 7, CR.thighRod()), at(P(cbox(0.2, 0.05, 0.07, 0.01), CR.thighPlate()), s * 0.15, 0.1, 0, 0, 0, s * 0.5));
    const knee = k.bone(thigh, s * 0.3, 0.16, 0);
    k.add(m.dark, knee, P(sphere(0.04, 7, 5), CR.kneeBall()), prod([0, 0, 0], [s * 0.14, -0.5, 0], 0.025, 7, CR.shin()), at(P(cyl(0.02, 0.06, 6, 0.008), CR.foot()), s * 0.15, -0.54, 0));
    legs.push({ hip, thigh, knee, side: s, base });
  }
  // The measuring build's pieces have no UVs yet. In game, the carapace and upper legs share one animated shadow caster.
  for (const mesh of k.into(root, measuring() ? undefined : 'crawler')) mesh.userData.noShadow = mesh.material !== m.armor;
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
/** the whole welder: Bulwark-type legs (painted for the foundry) under the torch torso */
export function buildTorch(root: THREE.Object3D, m: RobotMats): BipedRig & { torch: TorchRig } {
  let torch!: TorchRig;
  const b = buildBiped(root, m, TO, (t, mm) => { torch = buildTorchTorso(t, mm); return torch.tank; });
  return Object.assign(b, { torch });
}
/** the upper body on Bulwark-type legs (torso origin at the hips). Returns the parts the AI drives */
export function buildTorchTorso(torso: THREE.Object3D, m: RobotMats): TorchRig {
  const k = new Kit();
  k.add(m.dark, at(P(taper(0.62, 0.2, 0.38, 0.7, 0.42, 0.03), TO.pelvis()), 0, 0.05, 0));
  k.add(m.steel, P(lathe([[0.18, 0.14], [0.2, 0.18], [0.17, 0.2], [0.2, 0.24], [0.17, 0.26], [0.19, 0.3]], 16), TO.waist()));
  // chest: an upright, slab-sided body with a sloped bib
  k.add(m.armor, P(prof([[-0.26, 0.28], [0.18, 0.28], [0.27, 0.46], [0.26, 0.8], [0.14, 0.92], [-0.24, 0.92], [-0.3, 0.6]], 0.82, 0.045), TO.chest()));
  k.add(m.dark, P(prof([[0.27, 0.5], [0.3, 0.52], [0.29, 0.76], [0.26, 0.78]], 0.5, 0.01), TO.bib()));
  for (let i = 0; i < 3; i++) k.add(m.dark, at(P(cbox(0.42, 0.05, 0.05, 0.012), TO.abBar()), 0, 0.36 + i * 0.07, -0.22 - i * 0.012, 0.3));
  // welding hood head: a deep box with a dark lens plate
  k.add(m.armor, at(P(cbox(0.34, 0.32, 0.38, 0.05), TO.hood()), 0, 1.1, -0.04));
  k.add(m.dark, at(P(cbox(0.3, 0.16, 0.04, 0.02), TO.lens()), 0, 1.11, -0.24, -0.15));
  k.add(m.dark, at(P(cbox(0.26, 0.08, 0.3, 0.02), TO.neck()), 0, 0.96, 0));
  // left arm: shoulder, a clamp hand for holding work
  k.add(m.steel, at(P(sphere(0.11, 12, 8), TO.ball('shoulderL')), -0.47, 0.82, 0));
  k.add(m.dark, prod([-0.47, 0.8, 0], [-0.52, 0.45, -0.05], 0.07, 10, TO.limb('upperL')));
  k.add(m.armor, at(P(taper(0.2, 0.36, 0.22, 0.17, 0.2, 0.03), TO.clampArm()), -0.53, 0.3, -0.1, -0.3));
  for (const s of [-1, 1]) k.add(m.steel, at(P(cbox(0.04, 0.2, 0.08, 0.01), TO.jaw()), -0.53 + s * 0.06, 0.08, -0.2, -0.4));
  k.into(torso);
  // back tanks: oxygen and fuel, domed, strapped on, with a regulator: the weak point. They wear the skin (the frame
  // half) and glow through it when they vent
  const tankMat = (m.dark as THREE.MeshStandardMaterial).clone();
  tankMat.onBeforeCompile = () => {}; tankMat.customProgramCacheKey = () => 'torchTank';
  tankMat.emissive = new THREE.Color(0xff5a10); tankMat.emissiveIntensity = 0;
  const tk = new Kit();
  for (const s of [-1, 1]) tk.add(tankMat, P(lathe([[0, -0.32], [0.08, -0.31], [0.12, -0.26], [0.12, 0.26], [0.08, 0.31], [0.03, 0.34], [0, 0.34]], 14), TO.tank(s)).translate(s * 0.13, 0.62, 0.36));
  const tank = tk.into(torso)[0]!;
  const st = new Kit(); st.add(m.steel, at(P(cbox(0.45, 0.04, 0.3, 0.01), TO.strap()), 0, 0.42, 0.36), at(P(cbox(0.45, 0.04, 0.3, 0.01), TO.strap()), 0, 0.8, 0.36), at(P(cyl(0.04, 0.12, 8), TO.regulator()), 0, 1.0, 0.36)); st.into(torso);
  // the torch arm: shoulder pivot, upper arm, forearm, the lance and its copper nozzle
  const arm = new THREE.Group(); arm.position.set(0.47, 0.82, 0); torso.add(arm);
  const a = new Kit();
  a.add(m.steel, P(sphere(0.12, 12, 8), TO.ball('shoulderR')));
  a.add(m.armor, at(P(taper(0.22, 0.36, 0.24, 0.18, 0.2, 0.03), TO.torchUpper()), 0.04, -0.2, 0));
  a.add(m.dark, prod([0.05, -0.36, 0], [0.05, -0.38, -0.36], 0.075, 10, TO.limb('foreR')));
  a.add(m.armor, at(P(cbox(0.18, 0.16, 0.36, 0.03), TO.torchBody()), 0.05, -0.38, -0.42));
  a.add(m.steel, prod([0.05, -0.38, -0.6], [0.05, -0.38, -1.08], 0.03, 10, TO.lance()));
  a.add(m.steel, at(P(cyl(0.05, 0.08, 10), TO.valve()), 0.05, -0.38, -0.66, Math.PI / 2));
  for (const mesh of a.into(arm)) mesh.userData.noMerge = true; // the arm can be shot off whole
  const ck = new Kit(); ck.add(m.eye, at(cyl(0.032, 0.1, 10, 0.022), 0.05, -0.38, -1.12, Math.PI / 2)); for (const mesh of ck.into(arm)) mesh.userData.noMerge = true;
  const nozzle = new THREE.Object3D(); nozzle.position.set(0.05, -0.38, -1.18); arm.add(nozzle);
  // gas hoses from the tanks round to the arm
  const hoses: THREE.Mesh[] = [];
  ([[-0.02, m.rubber, 'oxy'], [0.04, m.dark, 'fuel']] as const).forEach(([dx, col, gas]) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0.1 + dx, 0.95, 0.38), new THREE.Vector3(0.45, 1.0, 0.2), new THREE.Vector3(0.62, 0.6, 0.05), new THREE.Vector3(0.55, 0.42, -0.35)]);
    const h = new THREE.Mesh(P(new THREE.TubeGeometry(c, 14, 0.022, 6), TO.hose(gas, c.getLength(), 0.022)), col); h.userData.noDebris = true; h.userData.noMerge = true; torso.add(h); hoses.push(h);
  });
  // visor: a narrow slit in the hood
  const eye = new THREE.Mesh(cbox(0.22, 0.03, 0.02, 0.006), m.eye); eye.position.set(0, 1.12, -0.27); torso.add(eye);
  return { tank, tankMat, arm, nozzle, hoses };
}

// ------------------------------------------------------------------ SLAG HAULER (tracked crucible carrier)
export interface HaulerRig { chassis: THREE.Group; wheels: THREE.Object3D[]; crucible: THREE.Group; coilMat: THREE.MeshStandardMaterial; meltMat: THREE.MeshStandardMaterial; head: THREE.Object3D; stacks: THREE.Object3D[]; lip: THREE.Object3D }
/**
 * A squat tracked carrier, ~2.7 m long: two track units under a white upper hull, a power pack with radiator fins and
 * exhaust stacks at the back, a little sensor mast, and up front a yoke holding an induction-heated crucible on
 * trunnions. The crucible tips back to load a throw (the telegraph) and snaps forward to lob.
 */
export function buildHauler(root: THREE.Object3D, m: RobotMats): HaulerRig {
  const k = new Kit(), wheels: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const x = s * 0.86;
    // the track loop, its side skirt, road wheels and the drive sprocket
    k.add(m.rubber, at(P(cbox(0.4, 0.62, 2.62, 0.28), HA.track()), x, 0.31, 0));
    for (let i = 0; i < 13; i++) k.add(m.dark, at(P(cbox(0.42, 0.05, 0.06, 0.01), HA.pad()), x, 0.62, -1.08 + i * 0.18));
    k.add(m.armor, at(P(prof([[-1.35, 0.5], [1.3, 0.5], [1.42, 0.68], [1.36, 0.82], [-1.25, 0.82], [-1.45, 0.66]], 0.06, 0.012), HA.skirt(s)), x + s * 0.23, 0, 0));
    k.add(m.armor, at(P(cbox(0.48, 0.05, 2.75, 0.015), HA.fender(s)), x, 0.84, 0));
    for (const [z, r, y] of [[-1.02, 0.25, 0.3], [-0.42, 0.21, 0.24], [0.14, 0.21, 0.24], [0.7, 0.21, 0.24], [1.04, 0.29, 0.34]] as const) {
      const w = new THREE.Group(); w.position.set(x + s * 0.21, y, z); w.userData.radius = r; root.add(w); wheels.push(w);
      const wk = new Kit(); wk.add(m.steel, at(P(cyl(r, 0.06, 16), HA.wheel(r)), 0, 0, 0, 0, 0, Math.PI / 2)); wk.add(m.dark, at(P(cyl(r * 0.45, 0.08, 8), HA.wheelHub(r)), 0, 0, 0, 0, 0, Math.PI / 2));
      for (let i = 0; i < 4; i++) wk.add(m.dark, at(P(cbox(0.07, r * 1.6, 0.04, 0.008), HA.spoke(r)), 0, 0, 0, (i * Math.PI) / 4));
      wk.into(w);
    }
  }
  k.into(root);
  const chassis = new THREE.Group(); root.add(chassis);
  // hull: a dark lower body, the white upper hull with a sloped glacis, service bands, a grab rail
  k.add(m.dark, at(P(cbox(1.34, 0.46, 2.5, 0.05), HA.lowerHull()), 0, 0.62, 0));
  k.add(m.armor, P(prof([[-1.32, 0.84], [1.2, 0.84], [1.3, 1.0], [1.24, 1.34], [-0.62, 1.34], [-1.08, 1.12], [-1.34, 1.0]], 1.46, 0.05), HA.hull()));
  k.add(m.dark, at(P(cbox(1.48, 0.06, 0.08, 0.01), HA.rubStrip()), 0, 1.05, 1.22), at(P(cbox(1.48, 0.06, 0.08, 0.01), HA.rubStrip()), 0, 0.92, -1.3));
  for (const s of [-1, 1]) k.add(m.steel, prod([s * 0.62, 1.34, 0.2], [s * 0.62, 1.52, 0.3], 0.02, 6, HA.rail('a')), prod([s * 0.62, 1.52, 0.3], [s * 0.62, 1.52, 1.0], 0.02, 6, HA.rail('b')), prod([s * 0.62, 1.52, 1.0], [s * 0.62, 1.34, 1.1], 0.02, 6, HA.rail('c')));
  // the power pack at the back: radiator fins, two exhaust stacks
  k.add(m.dark, at(P(cbox(1.1, 0.5, 0.78, 0.04), HA.pack()), 0, 1.58, 0.74));
  k.add(m.steel, at(P(fins(7, 1.0, 0.04, 0.03, 0.06), HA.radiator()), 0, 1.6, 1.15, Math.PI / 2));
  const stacks: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { k.add(m.steel, at(P(cyl(0.07, 0.75, 10), HA.stack()), s * 0.42, 2.12, 0.9), at(P(cyl(0.085, 0.08, 10), HA.stackCap()), s * 0.42, 2.5, 0.9)); const t = new THREE.Object3D(); t.position.set(s * 0.42, 2.55, 0.9); chassis.add(t); stacks.push(t); }
  // the yoke: two uprights with trunnion bearings and the tipping rams
  for (const s of [-1, 1]) {
    k.add(m.dark, at(P(prof([[-0.95, 1.3], [-0.15, 1.3], [-0.3, 2.05], [-0.55, 2.2], [-0.8, 2.05]], 0.14, 0.02), HA.yoke(s)), s * 0.86, 0, 0));
    k.add(m.steel, at(P(cyl(0.14, 0.2, 14), HA.bearing()), s * 0.95, 2.02, -0.5, 0, 0, Math.PI / 2));
    const A: [number, number, number] = [s * 0.62, 1.34, 0.15], B: [number, number, number] = [s * 0.62, 1.86, -0.25], ax = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize();
    const [a, b] = piston(A, B, 0.07); k.add(m.steel, P(a, { map: 'wrap', axis: ax, ...HA.ram() })); k.add(m.dark, P(b, { map: 'wrap', axis: ax, ...HA.ramRod() }));
  }
  k.into(chassis);
  // sensor mast and head (rear right): the eye slit faces forward
  const head = new THREE.Group(); head.position.set(0.48, 1.84, 0.3); chassis.add(head);
  const hk = new Kit();
  hk.add(m.dark, prod([0, -0.5, 0], [0, 0, 0], 0.04, 8, HA.mast()));
  hk.add(m.armor, at(P(cbox(0.3, 0.2, 0.3, 0.04), HA.head()), 0, 0.08, 0));
  hk.add(m.eye, at(cbox(0.2, 0.035, 0.02, 0.008), 0, 0.1, -0.155));
  hk.into(head);
  // the crucible: refractory shell, copper induction coils, a lip and the melt inside (all one piece: it can be torn off)
  const crucible = new THREE.Group(); crucible.position.set(0, 2.02, -0.5); crucible.scale.setScalar(1.32); chassis.add(crucible);
  const coilMat = new THREE.MeshStandardMaterial({ color: 0x5a2a10, roughness: 0.35, metalness: 0.9, emissive: 0xff6a18, emissiveIntensity: 0.8 });
  const meltMat = new THREE.MeshStandardMaterial({ color: 0x100604, emissive: 0xff7a20, emissiveIntensity: 3, roughness: 0.9, toneMapped: false });
  const ck = new Kit();
  ck.add(m.dark, P(lathe([[0, -0.5], [0.3, -0.5], [0.4, -0.42], [0.5, 0.25], [0.56, 0.36], [0.5, 0.4], [0.44, 0.3], [0.36, -0.36], [0, -0.38]], 20), HA.crucible()));
  for (const y of [-0.28, -0.12, 0.04]) ck.add(coilMat, at(torus(0.44 + y * 0.18, 0.035, 6, 24), 0, y, 0, Math.PI / 2));
  ck.add(m.steel, at(P(cbox(0.14, 0.18, 0.12, 0.02), HA.pourLip()), 0, 0.32, -0.54)); // the pour lip
  ck.add(meltMat, at(cyl(0.45, 0.02, 20), 0, 0.26, 0));
  for (const s of [-1, 1]) ck.add(m.steel, at(P(cyl(0.08, 0.18, 10), HA.trunnion()), s * 0.56, 0, 0, 0, 0, Math.PI / 2));
  for (const mesh of ck.into(crucible)) mesh.userData.noMerge = true;
  const lip = new THREE.Object3D(); lip.position.set(0, 0.42, -0.6); crucible.add(lip);
  return { chassis, wheels, crucible, coilMat, meltMat, head, stacks, lip };
}
