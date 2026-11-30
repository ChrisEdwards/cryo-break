// Robot models built from the shape kit. Each function adds merged meshes to the given parents and
// returns the animated pieces the enemy AI drives. Forward = -z.
import * as THREE from 'three';
import { Kit, warp, at, cbox, taper, prof, lathe, latheZ, cyl, sphere, torus, rod, piston, fins, type P3 } from './models';

export interface RobotMats { armor: THREE.Material; dark: THREE.Material; steel: THREE.Material; rubber: THREE.Material; eye: THREE.Material }

// ------------------------------------------------------------------ WASP (ducted-fan drone)
export function buildWasp(root: THREE.Object3D, m: RobotMats) {
  const k = new Kit();
  // teardrop fuselage, flattened
  k.add(m.armor, at(latheZ([[0, -0.42], [0.09, -0.41], [0.17, -0.33], [0.23, -0.14], [0.245, 0.06], [0.21, 0.23], [0.14, 0.34], [0.05, 0.4], [0, 0.41]], 18), 0, 0, 0, 0, 0, 0, [1.3, 0.62, 1]));
  // dorsal spine + intake
  k.add(m.dark, prof([[-0.34, 0.1], [0.22, 0.1], [0.14, 0.19], [-0.24, 0.2], [-0.38, 0.15]], 0.14, 0.012));
  k.add(m.steel, at(fins(4, 0.12, 0.05, 0.008, 0.022), 0, 0.17, 0.2, Math.PI / 2));
  // brow over the sensor slit
  k.add(m.dark, prof([[0.2, 0.04], [0.38, 0.06], [0.34, 0.1], [0.18, 0.12]], 0.3, 0.01));
  // belly gun pod
  k.add(m.dark, at(latheZ([[0, -0.2], [0.1, -0.18], [0.12, 0.05], [0.09, 0.2], [0.05, 0.24]], 12), 0, -0.15, 0.02, 0, 0, 0, [1, 0.75, 1]));
  k.add(m.steel, at(torus(0.06, 0.014, 6, 16), 0, -0.2, -0.24));
  // tail fins
  for (const s of [-1, 1]) k.add(m.armor, at(prof([[-0.3, 0], [-0.1, 0], [-0.18, 0.05], [-0.38, 0.16], [-0.42, 0.14]], 0.02, 0.005), s * 0.09, 0.06, 0, 0, 0, s * 0.45));
  // swept arms with struts
  const hubs: P3[] = [[-0.5, 0.06, -0.38], [0.5, 0.06, -0.38], [-0.5, 0.06, 0.38], [0.5, 0.06, 0.38]];
  for (const [x, , z] of hubs) {
    const sx = Math.sign(x), sz = Math.sign(z);
    k.add(m.dark, rod([sx * 0.16, 0.02, sz * 0.12], [x * 0.92, 0.06, z * 0.92], 0.034, 8));
    k.add(m.steel, rod([sx * 0.18, -0.05, sz * 0.08], [x * 0.75, 0.02, z * 0.75], 0.014, 6));
  }
  k.into(root);
  // eye slit
  const eye = new THREE.Mesh(cbox(0.24, 0.035, 0.03, 0.008), m.eye); eye.position.set(0, 0.035, -0.37); root.add(eye);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(sphere(0.022, 8, 6), m.eye); l.position.set(s * 0.15, 0.02, -0.31); root.add(l); }
  // ducted fans
  const rotors: THREE.Object3D[] = [];
  const blur = new THREE.MeshStandardMaterial({ color: 0x222428, transparent: true, opacity: 0.22, roughness: 0.4, metalness: 0.6, depthWrite: false });
  for (const [x, y, z] of hubs) {
    const d = new Kit();
    d.add(m.armor, lathe([[0.27, -0.05], [0.31, -0.04], [0.33, 0.02], [0.32, 0.06], [0.28, 0.07], [0.27, 0.05]], 24));
    d.add(m.steel, lathe([[0, -0.07], [0.05, -0.07], [0.065, -0.02], [0.055, 0.04], [0, 0.05]], 12));
    d.add(m.dark, at(cbox(0.56, 0.018, 0.03, 0.006), 0, -0.04, 0), at(cbox(0.03, 0.018, 0.56, 0.006), 0, -0.04, 0));
    const duct = d.group(root, x, y, z);
    duct.rotation.set(-Math.sign(z) * 0.08, 0, Math.sign(x) * 0.12);
    const light = new THREE.Mesh(sphere(0.02, 8, 6), m.eye); light.position.set(Math.sign(x) * 0.33, 0, 0); duct.add(light);
    const rotor = new THREE.Group(); rotor.position.y = 0.02; duct.add(rotor);
    const b = new Kit();
    for (let i = 0; i < 3; i++) b.add(m.dark, at(cbox(0.23, 0.006, 0.05, 0.002), 0.13 * Math.cos((i / 3) * Math.PI * 2), 0, -0.13 * Math.sin((i / 3) * Math.PI * 2), 0.3, (i / 3) * Math.PI * 2));
    b.into(rotor);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24).rotateX(-Math.PI / 2), blur); disc.userData.noDebris = true; rotor.add(disc);
    rotors.push(rotor);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff7a1a, emissiveIntensity: 0, toneMapped: false }));
  nose.position.set(0, -0.2, -0.27); root.add(nose);
  return { rotors, nose };
}

// ------------------------------------------------------------------ BULWARK (shield brute)
/**
 * Bulwark leg as a jointed chain: thigh (pivots at the hip, the `leg` group), shin (pivots at the knee, y -0.56),
 * foot (pivots at the ankle, y -0.9). Parts are modelled in hip space and offset into their joint's frame.
 * Returns the knee and ankle groups for the gait to drive.
 */
export function buildBulwarkLeg(leg: THREE.Object3D, side: number, m: RobotMats): { knee: THREE.Group; ankle: THREE.Group } {
  const KY = -0.56, AY = -0.9;
  const knee = new THREE.Group(); knee.position.y = KY; leg.add(knee);
  const ankle = new THREE.Group(); ankle.position.y = AY - KY; knee.add(ankle);
  const into = (kit: Kit, g: THREE.Object3D, oy: number) => { for (const mesh of kit.into(g)) mesh.position.y = -oy; };
  // thigh
  const t = new Kit();
  t.add(m.steel, at(cyl(0.12, 0.24, 14), 0, 0, 0, 0, 0, Math.PI / 2));
  t.add(m.dark, at(taper(0.24, 0.48, 0.3, 0.2, 0.24, 0.02), 0, -0.28, 0));
  t.add(m.steel, ...piston([0, -0.12, 0.18], [0, -0.5, 0.18], 0.035));
  t.add(m.armor, at(prof([[0.17, -0.04], [0.13, -0.44], [-0.08, -0.5], [-0.16, -0.12], [-0.06, 0.04]], 0.06, 0.012), side * 0.15, 0, 0));
  into(t, leg, 0);
  // shin: knee joint, kneecap, greave, the lower hydraulic, ankle axle
  const k = new Kit();
  k.add(m.steel, at(sphere(0.11, 12, 10), 0, -0.56, 0), at(cyl(0.085, 0.38, 12), 0, -0.9, 0.02, 0, 0, Math.PI / 2));
  k.add(m.steel, ...piston([0, -0.6, 0.17], [0, -0.84, 0.15], 0.03));
  k.add(m.armor, prof([[0.1, -0.44], [0.2, -0.5], [0.2, -0.64], [0.1, -0.7]], 0.2, 0.02));
  k.add(m.armor, prof([[0.16, -0.6], [0.19, -0.72], [0.15, -0.88], [-0.12, -0.88], [-0.15, -0.62], [-0.04, -0.56]], 0.3, 0.025));
  into(k, knee, KY);
  // foot
  const f = new Kit();
  f.add(m.dark, prof([[-0.18, -1.0], [0.3, -1.0], [0.34, -0.96], [0.22, -0.88], [-0.08, -0.85], [-0.2, -0.92]], 0.36, 0.02));
  for (const x of [-0.1, 0.1]) f.add(m.armor, at(prof([[0.18, -1.0], [0.37, -1.0], [0.35, -0.95], [0.2, -0.9]], 0.15, 0.015), x, 0, 0));
  f.add(m.rubber, at(cbox(0.38, 0.03, 0.56, 0.01), 0, -0.99, -0.06));
  into(f, ankle, AY);
  return { knee, ankle };
}

export function buildBulwarkTorso(torso: THREE.Object3D, m: RobotMats, cellMat: THREE.Material) {
  const k = new Kit();
  // pelvis + waist
  k.add(m.dark, at(taper(0.72, 0.22, 0.42, 0.82, 0.46, 0.03), 0, 0.05, 0));
  k.add(m.steel, lathe([[0.2, 0.14], [0.22, 0.18], [0.19, 0.2], [0.22, 0.24], [0.19, 0.26], [0.21, 0.3]], 16));
  // chest: sloped barrel chest
  k.add(m.armor, warp(prof([[-0.3, 0.26], [0.2, 0.26], [0.34, 0.48], [0.33, 0.78], [0.18, 0.95], [-0.26, 0.96], [-0.36, 0.7], [-0.36, 0.42]], 1.06, 0.05),
    (v) => { v.x *= THREE.MathUtils.lerp(0.62, 1, THREE.MathUtils.clamp((v.y - 0.26) / 0.55, 0, 1)) * (1 - 0.22 * Math.max(0, -v.z - 0.1) / 0.26); }));
  // sternum keel
  k.add(m.dark, warp(prof([[0.3, 0.42], [0.37, 0.5], [0.36, 0.8], [0.22, 0.93], [0.12, 0.9], [0.24, 0.5]], 0.16, 0.015), (v) => { v.x *= 1 - Math.max(0, -v.z - 0.3) * 4; }));
  // collar + head
  k.add(m.dark, at(taper(0.62, 0.12, 0.5, 0.46, 0.42, 0.02), 0, 0.98, -0.02));
  k.add(m.dark, prof([[-0.08, 0.92], [0.28, 0.93], [0.31, 1.02], [0.26, 1.16], [-0.04, 1.19], [-0.13, 1.06]], 0.4, 0.03));
  // ab plates + chest seam
  for (let i = 0; i < 3; i++) k.add(m.dark, at(cbox(0.46 - i * 0.04, 0.07, 0.06, 0.015), 0, 0.33 + i * 0.085, -0.22 - i * 0.025, 0.35));
  // brow
  k.add(m.armor, prof([[0.24, 1.09], [0.34, 1.1], [0.3, 1.16], [0.2, 1.17]], 0.42, 0.012));
  // rear power-cell cage + exhaust stacks
  k.add(m.steel, at(torus(0.19, 0.025, 8, 20), 0, 0.6, 0.5), at(torus(0.19, 0.025, 8, 20), 0, 0.6, 0.64));
  for (const s of [-1, 1]) {
    k.add(m.steel, at(cyl(0.06, 0.26, 10), s * 0.3, 1.02, 0.26, -0.25));
    k.add(m.dark, at(lathe([[0.075, 0], [0.085, 0.05], [0.07, 0.08], [0.05, 0.08]], 10), s * 0.3, 1.13, 0.29, -0.25));
  }
  k.into(torso);
  for (const s of [-1, 1]) {
    const a = new Kit();
    // pauldron
    a.add(m.armor, at(lathe([[0.27, -0.1], [0.29, 0], [0.24, 0.12], [0.13, 0.19], [0, 0.2]], 18), s * 0.64, 0.86, 0, 0, 0, s * -0.25, [1, 0.9, 1.1]));
    a.add(m.dark, at(torus(0.27, 0.025, 6, 20), s * 0.64, 0.78, 0, Math.PI / 2, 0, s * -0.25, [1, 1.1, 1]));
    a.into(torso);
    const arm = new Kit();
    arm.add(m.steel, at(sphere(0.13, 12, 10), s * 0.6, 0.76, 0), at(cyl(0.08, 0.2, 12), s * 0.66, 0.38, 0, 0, 0, Math.PI / 2));
    arm.add(m.dark, at(taper(0.18, 0.34, 0.22, 0.16, 0.2), s * 0.66, 0.58, 0));
    // gauntlet
    arm.add(m.armor, at(taper(0.26, 0.42, 0.32, 0.32, 0.36, 0.035), s * 0.68, 0.12, -0.04, -0.08));
    arm.into(torso);
    const fist = new Kit();
    fist.add(m.dark, at(cbox(0.27, 0.16, 0.3, 0.03), s * 0.68, -0.14, -0.08));
    for (let i = 0; i < 3; i++) fist.add(m.steel, at(cbox(0.07, 0.09, 0.09, 0.015), s * 0.68 + (i - 1) * 0.085, -0.23, -0.17));
    fist.add(m.steel, at(cbox(0.07, 0.07, 0.1, 0.015), s * 0.68 - s * 0.15, -0.16, -0.16));
    fist.into(torso);
  }
  // visor + status lights
  const visor = new THREE.Mesh(cbox(0.32, 0.055, 0.04, 0.01), m.eye); visor.position.set(0, 1.06, -0.3); torso.add(visor);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(cbox(0.05, 0.02, 0.02, 0.004), m.eye); l.position.set(s * 0.28, 0.82, -0.34); l.rotation.x = 0.5; torso.add(l); }
  const cell = new THREE.Mesh(lathe([[0.13, -0.25], [0.16, -0.22], [0.16, 0.22], [0.13, 0.25], [0.08, 0.27], [0, 0.27]], 16), cellMat);
  cell.rotation.x = Math.PI / 2; cell.position.set(0, 0.6, 0.42); torso.add(cell);
  return cell;
}

/** Prime extras: head crest, shoulder spikes, glowing chest vents */
export function buildPrimeExtras(torso: THREE.Object3D, m: RobotMats, glow: THREE.Material) {
  const k = new Kit();
  k.add(m.armor, prof([[-0.2, 1.12], [0.22, 1.16], [0.1, 1.24], [-0.32, 1.36], [-0.3, 1.2]], 0.06, 0.01));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    k.add(m.steel, at(cyl(0.04, 0.22 - i * 0.04, 6, 0.001), s * (0.6 + i * 0.07), 1.06 - i * 0.03, -0.1 + i * 0.12, -0.2 + i * 0.2, 0, s * -0.6));
  }
  k.into(torso);
  const g = new Kit();
  for (const s of [-1, 1]) g.add(glow, at(fins(3, 0.16, 0.02, 0.018, 0.05), s * 0.26, 0.62, -0.345, 0.05));
  const vents = g.into(torso); vents.forEach((v) => (v.userData.noDebris = true));
}

// ------------------------------------------------------------------ STRIDER (tripod laser sniper)
export function buildStriderHull(hull: THREE.Object3D, m: RobotMats, legAngles: number[]) {
  const k = new Kit();
  k.add(m.armor, at(lathe([[0.58, -0.08], [0.62, 0], [0.57, 0.12], [0.42, 0.24], [0.22, 0.3], [0, 0.31]], 24), 0, 0, 0.05, 0, 0, 0, [1, 1, 1.15]));
  k.add(m.dark, at(lathe([[0, -0.5], [0.22, -0.46], [0.4, -0.32], [0.54, -0.15], [0.59, -0.08]], 24), 0, 0, 0.05, 0, 0, 0, [1, 1, 1.15]));
  k.add(m.steel, at(torus(0.61, 0.03, 6, 32), 0, -0.07, 0.05, Math.PI / 2, 0, 0, [1, 1.15, 1]));
  // hip sockets
  for (const a of legAngles) k.add(m.steel, at(sphere(0.12, 12, 10), Math.sin(a) * 0.45, -0.2, Math.cos(a) * 0.45));
  // sensor turret
  k.add(m.dark, at(prof([[-0.1, 0.1], [0.2, 0.1], [0.32, 0.2], [0.28, 0.36], [0.0, 0.39], [-0.12, 0.3]], 0.36, 0.025), 0, 0, -0.42));
  k.add(m.steel, at(torus(0.105, 0.02, 6, 16), 0, 0.25, -0.735));
  // rail barrel with cooling rings + muzzle
  k.add(m.steel, rod([0, 0.05, -0.38], [0, 0.05, -1.05], 0.05, 12));
  for (let i = 0; i < 5; i++) k.add(m.dark, at(cyl(0.08, 0.025, 12), 0, 0.05, -0.55 - i * 0.07, Math.PI / 2));
  k.add(m.dark, at(cbox(0.18, 0.08, 0.1, 0.015), 0, 0.05, -1.06));
  // rear heat sink + antenna mast
  k.add(m.dark, at(fins(4, 0.4, 0.14, 0.014, 0.04), 0, 0.28, 0.42, 0.35));
  k.add(m.steel, rod([0.18, 0.25, 0.25], [0.24, 0.72, 0.38], 0.01, 6));
  k.into(hull);
  const tip = new THREE.Mesh(sphere(0.022, 8, 6), m.eye); tip.position.set(0.24, 0.73, 0.38); hull.add(tip);
}
/** a leg segment built along +y from 0 to `len` (the IK stretches it along y) */
export function buildStriderSegment(lower: boolean, m: RobotMats, len: number) {
  const g = new THREE.Group(); const k = new Kit();
  if (!lower) {
    k.add(m.dark, lathe([[0.075, 0], [0.105, 0.08], [0.1, 0.5], [0.08, 0.92], [0.06, 1]].map(([r, y]) => [r, y * len] as [number, number]), 8));
    k.add(m.steel, at(cyl(0.11, 0.05, 8), 0, len * 0.14, 0), at(cyl(0.09, 0.05, 8), 0, len * 0.84, 0));
  } else {
    k.add(m.armor, lathe([[0.08, 0], [0.105, 0.05], [0.08, 0.3], [0.055, 0.82], [0.035, 0.94], [0.012, 1]].map(([r, y]) => [r, y * len] as [number, number]), 8));
    k.add(m.steel, at(cyl(0.1, 0.06, 8), 0, len * 0.08, 0));
    k.add(m.rubber, at(cyl(0.05, 0.12, 8, 0.03), 0, len * 0.93, 0));
  }
  k.into(g);
  g.userData.len = len;
  return g;
}

