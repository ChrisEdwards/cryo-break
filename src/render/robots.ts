// Robot models built from the shape kit. Each function adds merged meshes to the given parents and
// returns the animated pieces the enemy AI drives. Forward = -z.
// Every piece wears its robot's unique skin (render/skin): `P(geometry, spec)` maps it into the atlas in its own frame,
// before it is placed. Build through the robot's ModelSkin (robot-skins.ts), never directly.
import * as THREE from 'three';
import { Kit, warp, at, cbox, taper, prof, lathe, latheZ, cyl, sphere, torus, rod, piston, fins, norm, type P3 } from './models';
import { P } from './skin/model';
import type { SkinSpec } from './skin';
import { WA, ST, type LegArt, type BulwarkArt, type PrimeArt } from './robots-skin';

export interface RobotMats { armor: THREE.Material; dark: THREE.Material; steel: THREE.Material; rubber: THREE.Material; eye: THREE.Material }

/** scale a piece in its own frame (before it is mapped, so the skin isn't stretched) */
const S = <G extends THREE.BufferGeometry>(g: G, s: [number, number, number]) => at(g, 0, 0, 0, 0, 0, 0, s);
const Z = new THREE.Vector3(0, 0, 1);
/** a rod a -> b, skinned round its own axis */
function prod(a: P3, b: P3, r: number, seg: number, s: SkinSpec) {
  const ax = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  return P(rod(a, b, r, seg), { map: 'wrap', axis: ax, ...s });
}
/** a hydraulic a -> b: barrel and rod, each skinned round the stroke */
function ppiston(a: P3, b: P3, r: number, barrel: SkinSpec, rodS: SkinSpec) {
  const ax = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const [c, d] = piston(a, b, r);
  return [P(c, { map: 'wrap', axis: ax, ...barrel }), P(d, { map: 'wrap', axis: ax, ...rodS })];
}

// ------------------------------------------------------------------ WASP (ducted-fan drone)
export function buildWasp(root: THREE.Object3D, m: RobotMats) {
  const k = new Kit();
  // teardrop fuselage, flattened
  k.add(m.armor, P(S(latheZ([[0, -0.42], [0.09, -0.41], [0.17, -0.33], [0.23, -0.14], [0.245, 0.06], [0.21, 0.23], [0.14, 0.34], [0.05, 0.4], [0, 0.41]], 18), [1.3, 0.62, 1]), WA.fuselage()));
  // dorsal spine + intake
  k.add(m.dark, P(prof([[-0.34, 0.1], [0.22, 0.1], [0.14, 0.19], [-0.24, 0.2], [-0.38, 0.15]], 0.14, 0.012), WA.spine()));
  k.add(m.steel, at(P(fins(4, 0.12, 0.05, 0.008, 0.022), WA.intake()), 0, 0.17, 0.2, Math.PI / 2));
  // brow over the sensor slit
  k.add(m.dark, P(prof([[0.2, 0.04], [0.38, 0.06], [0.34, 0.1], [0.18, 0.12]], 0.3, 0.01), WA.brow()));
  // belly gun pod
  k.add(m.dark, at(P(S(latheZ([[0, -0.2], [0.1, -0.18], [0.12, 0.05], [0.09, 0.2], [0.05, 0.24]], 12), [1, 0.75, 1]), WA.pod()), 0, -0.15, 0.02));
  k.add(m.steel, at(P(torus(0.06, 0.014, 6, 16), WA.muzzle()), 0, -0.2, -0.24));
  // tail fins
  for (const s of [-1, 1]) k.add(m.armor, at(P(prof([[-0.3, 0], [-0.1, 0], [-0.18, 0.05], [-0.38, 0.16], [-0.42, 0.14]], 0.02, 0.005), WA.tailFin(s)), s * 0.09, 0.06, 0, 0, 0, s * 0.45));
  // swept arms with struts
  const hubs: P3[] = [[-0.5, 0.06, -0.38], [0.5, 0.06, -0.38], [-0.5, 0.06, 0.38], [0.5, 0.06, 0.38]];
  for (const [x, , z] of hubs) {
    const sx = Math.sign(x), sz = Math.sign(z);
    k.add(m.dark, prod([sx * 0.16, 0.02, sz * 0.12], [x * 0.92, 0.06, z * 0.92], 0.034, 8, WA.arm()));
    k.add(m.steel, prod([sx * 0.18, -0.05, sz * 0.08], [x * 0.75, 0.02, z * 0.75], 0.014, 6, WA.strut()));
  }
  k.into(root);
  // eye slit
  const eye = new THREE.Mesh(cbox(0.24, 0.035, 0.03, 0.008), m.eye); eye.position.set(0, 0.035, -0.37); root.add(eye);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(sphere(0.022, 8, 6), m.eye); l.position.set(s * 0.15, 0.02, -0.31); root.add(l); }
  // ducted fans
  const rotors: THREE.Object3D[] = [];
  const blur = new THREE.MeshStandardMaterial({ color: 0x222428, transparent: true, opacity: 0.22, roughness: 0.4, metalness: 0.6, depthWrite: false });
  hubs.forEach(([x, y, z], i) => {
    const d = new Kit();
    d.add(m.armor, P(lathe([[0.27, -0.05], [0.31, -0.04], [0.33, 0.02], [0.32, 0.06], [0.28, 0.07], [0.27, 0.05]], 24), WA.duct(i)));
    d.add(m.steel, P(lathe([[0, -0.07], [0.05, -0.07], [0.065, -0.02], [0.055, 0.04], [0, 0.05]], 12), WA.hub()));
    d.add(m.dark, at(P(cbox(0.56, 0.018, 0.03, 0.006), WA.ductStrut('x')), 0, -0.04, 0), at(P(cbox(0.03, 0.018, 0.56, 0.006), WA.ductStrut('z')), 0, -0.04, 0));
    const duct = d.group(root, x, y, z);
    duct.rotation.set(-Math.sign(z) * 0.08, 0, Math.sign(x) * 0.12);
    const light = new THREE.Mesh(sphere(0.02, 8, 6), m.eye); light.position.set(Math.sign(x) * 0.33, 0, 0); duct.add(light);
    const rotor = new THREE.Group(); rotor.position.y = 0.02; duct.add(rotor);
    const b = new Kit();
    for (let j = 0; j < 3; j++) b.add(m.dark, at(P(cbox(0.23, 0.006, 0.05, 0.002), WA.blade()), 0.13 * Math.cos((j / 3) * Math.PI * 2), 0, -0.13 * Math.sin((j / 3) * Math.PI * 2), 0.3, (j / 3) * Math.PI * 2));
    b.into(rotor);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24).rotateX(-Math.PI / 2), blur); disc.userData.noDebris = true; rotor.add(disc);
    rotors.push(rotor);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff7a1a, emissiveIntensity: 0, toneMapped: false }));
  nose.position.set(0, -0.2, -0.27); root.add(nose);
  nose.userData.noShadow = true;
  return { rotors, nose, blur };
}

// ------------------------------------------------------------------ BULWARK-TYPE BIPEDS (Bulwark, Prime, Torch)
export interface BipedArm { shoulder: THREE.Group; elbow: THREE.Group }
/** Bolts a plate on as a piece of its own (a joint that can be shed) instead of melting it into the body. `stage`: which
 *  of the Prime's two losses takes it (game/prime.ts). */
export type PlateMount = (name: string, stage: 1 | 2, parent: THREE.Object3D) => THREE.Object3D;
/** the mount: every plate a group of its own, marked for whoever sheds it */
export const shedding: PlateMount = (name, stage, parent) => {
  const g = new THREE.Group(); g.name = name; g.userData.plate = stage; parent.add(g); return g;
};
export interface BipedRig { arms: BipedArm[]; legs: THREE.Group[]; joints: { knee: THREE.Group; ankle: THREE.Group }[]; torso: THREE.Group; cell: THREE.Mesh }
/** two jointed legs and an upper body (returns its glowing weak point) on a torso pivot at the hips */
export function buildBiped(root: THREE.Object3D, m: RobotMats, A: LegArt, upper: (torso: THREE.Group, m: RobotMats, arms: BipedArm[]) => THREE.Mesh, hip = 0.32, plate?: PlateMount): BipedRig {
  const legs: THREE.Group[] = [], joints: BipedRig['joints'] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * hip, 1.0, 0);
    joints.push(buildBulwarkLeg(leg, side, m, A, plate));
    root.add(leg); legs.push(leg);
  }
  const torso = new THREE.Group(); torso.position.y = 1.0; root.add(torso);
  const arms: BipedArm[] = [];
  return { legs, joints, torso, arms, cell: upper(torso, m, arms) };
}

/**
 * Bulwark leg as a jointed chain: thigh (pivots at the hip, the `leg` group), shin (pivots at the knee, y -0.56),
 * foot (pivots at the ankle, y -0.9). Parts are modelled in hip space and offset into their joint's frame.
 * Returns the knee and ankle groups for the gait to drive.
 */
export function buildBulwarkLeg(leg: THREE.Object3D, side: number, m: RobotMats, A: LegArt, plate?: PlateMount): { knee: THREE.Group; ankle: THREE.Group } {
  const KY = -0.56, AY = -0.9;
  const knee = new THREE.Group(); knee.position.y = KY; leg.add(knee);
  const ankle = new THREE.Group(); ankle.position.y = AY - KY; knee.add(ankle);
  const into = (kit: Kit, g: THREE.Object3D, oy: number) => { for (const mesh of kit.into(g)) mesh.position.y = -oy; };
  // thigh
  const t = new Kit();
  t.add(m.steel, at(P(cyl(0.12, 0.24, 14), A.hipAxle()), 0, 0, 0, 0, 0, Math.PI / 2));
  t.add(m.dark, at(P(taper(0.24, 0.48, 0.3, 0.2, 0.24, 0.02), A.thigh(side)), 0, -0.28, 0));
  t.add(m.steel, ...ppiston([0, -0.12, 0.18], [0, -0.5, 0.18], 0.035, A.ram('thigh'), A.rod('thigh')));
  const guard = at(P(prof([[0.17, -0.04], [0.13, -0.44], [-0.08, -0.5], [-0.16, -0.12], [-0.06, 0.04]], 0.06, 0.012), A.thighGuard(side)), side * 0.15, 0, 0);
  if (plate) new Kit().add(m.armor, guard).into(plate('thighGuard', 2, leg)); else t.add(m.armor, guard);
  into(t, leg, 0);
  // shin: knee joint, kneecap, greave, the lower hydraulic, ankle axle
  const k = new Kit();
  k.add(m.steel, at(P(sphere(0.11, 12, 10), A.kneeBall()), 0, -0.56, 0), at(P(cyl(0.085, 0.38, 12), A.ankleAxle()), 0, -0.9, 0.02, 0, 0, Math.PI / 2));
  k.add(m.steel, ...ppiston([0, -0.6, 0.17], [0, -0.84, 0.15], 0.03, A.ram('shin'), A.rod('shin')));
  k.add(m.armor, P(prof([[0.1, -0.44], [0.2, -0.5], [0.2, -0.64], [0.1, -0.7]], 0.2, 0.02), A.kneecap(side)));
  k.add(m.armor, P(prof([[0.16, -0.6], [0.19, -0.72], [0.15, -0.88], [-0.12, -0.88], [-0.15, -0.62], [-0.04, -0.56]], 0.3, 0.025), A.greave(side)));
  into(k, knee, KY);
  // foot
  const f = new Kit();
  f.add(m.dark, P(prof([[-0.18, -1.0], [0.3, -1.0], [0.34, -0.96], [0.22, -0.88], [-0.08, -0.85], [-0.2, -0.92]], 0.36, 0.02), A.foot()));
  for (const x of [-0.1, 0.1]) f.add(m.armor, at(P(prof([[0.18, -1.0], [0.37, -1.0], [0.35, -0.95], [0.2, -0.9]], 0.15, 0.015), A.toe()), x, 0, 0));
  f.add(m.rubber, at(P(cbox(0.38, 0.03, 0.56, 0.01), A.sole()), 0, -0.99, -0.06));
  into(f, ankle, AY);
  return { knee, ankle };
}

/** the Bulwark's upper body; returns its rear power cell (the glowing weak point) */
export function buildBulwarkTorso(torso: THREE.Object3D, m: RobotMats, A: BulwarkArt, arms: BipedArm[], plate?: PlateMount) {
  const k = new Kit();
  /** a plate that can come off, or part of the body */
  const shell = (name: string, stage: 1 | 2, whole: Kit, mat: THREE.Material, ...g: THREE.BufferGeometry[]) => { if (plate) new Kit().add(mat, ...g).into(plate(name, stage, torso)); else whole.add(mat, ...g); };
  // pelvis + waist
  k.add(m.dark, at(P(taper(0.72, 0.22, 0.42, 0.82, 0.46, 0.03), A.pelvis()), 0, 0.05, 0));
  k.add(m.steel, P(lathe([[0.2, 0.14], [0.22, 0.18], [0.19, 0.2], [0.22, 0.24], [0.19, 0.26], [0.21, 0.3]], 16), A.waist()));
  // chest: sloped barrel chest
  shell('chest', 2, k, m.armor, P(warp(prof([[-0.3, 0.26], [0.2, 0.26], [0.34, 0.48], [0.33, 0.78], [0.18, 0.95], [-0.26, 0.96], [-0.36, 0.7], [-0.36, 0.42]], 1.06, 0.05),
    (v) => { v.x *= THREE.MathUtils.lerp(0.62, 1, THREE.MathUtils.clamp((v.y - 0.26) / 0.55, 0, 1)) * (1 - 0.22 * Math.max(0, -v.z - 0.1) / 0.26); }), A.chest()));
  // sternum keel
  shell('keel', 2, k, m.dark, P(warp(prof([[0.3, 0.42], [0.37, 0.5], [0.36, 0.8], [0.22, 0.93], [0.12, 0.9], [0.24, 0.5]], 0.16, 0.015), (v) => { v.x *= 1 - Math.max(0, -v.z - 0.3) * 4; }), A.keel()));
  // collar + head
  k.add(m.dark, at(P(taper(0.62, 0.12, 0.5, 0.46, 0.42, 0.02), A.collar()), 0, 0.98, -0.02));
  k.add(m.dark, P(prof([[-0.08, 0.92], [0.28, 0.93], [0.31, 1.02], [0.26, 1.16], [-0.04, 1.19], [-0.13, 1.06]], 0.4, 0.03), A.head()));
  // ab plates + chest seam
  for (let i = 0; i < 3; i++) k.add(m.dark, at(P(cbox(0.46 - i * 0.04, 0.07, 0.06, 0.015), A.ab(i)), 0, 0.33 + i * 0.085, -0.22 - i * 0.025, 0.35));
  // brow
  k.add(m.armor, P(prof([[0.24, 1.09], [0.34, 1.1], [0.3, 1.16], [0.2, 1.17]], 0.42, 0.012), A.brow()));
  // rear power-cell cage + exhaust stacks
  k.add(m.steel, at(P(torus(0.19, 0.025, 8, 20), A.cage()), 0, 0.6, 0.5), at(P(torus(0.19, 0.025, 8, 20), A.cage()), 0, 0.6, 0.64));
  for (const s of [-1, 1]) {
    k.add(m.steel, at(P(cyl(0.06, 0.26, 10), A.exhaust()), s * 0.3, 1.02, 0.26, -0.25));
    k.add(m.dark, at(P(lathe([[0.075, 0], [0.085, 0.05], [0.07, 0.08], [0.05, 0.08]], 10), A.exhaustTip()), s * 0.3, 1.13, 0.29, -0.25));
  }
  k.into(torso);
  for (const s of [-1, 1]) {
    const a = new Kit();
    // pauldron
    shell('pauldron', 1, a, m.armor, at(P(S(lathe([[0.27, -0.1], [0.29, 0], [0.24, 0.12], [0.13, 0.19], [0, 0.2]], 18), [1, 0.9, 1.1]), A.pauldron(s)), s * 0.64, 0.86, 0, 0, 0, s * -0.25));
    shell('rim', 1, a, m.dark, at(P(S(torus(0.27, 0.025, 6, 20), [1, 1.1, 1]), { map: 'wrap', axis: Z, ...A.rim() }), s * 0.64, 0.78, 0, Math.PI / 2, 0, s * -0.25));
    a.into(torso);
    const arm = new Kit();
    arm.add(m.steel, at(P(sphere(0.13, 12, 10), A.shoulder()), s * 0.6, 0.76, 0), at(P(cyl(0.08, 0.2, 12), A.elbow()), s * 0.66, 0.38, 0, 0, 0, Math.PI / 2));
    arm.add(m.dark, at(P(taper(0.18, 0.34, 0.22, 0.16, 0.2), A.upperArm()), s * 0.66, 0.58, 0));
    // Keep the authored bind pose. The pauldron stays bolted to the shell.
    const shoulder = new THREE.Group(), elbow = new THREE.Group();
    shoulder.position.set(s * 0.6, 0.76, 0);
    elbow.position.set(s * 0.06, -0.38, 0);
    torso.add(shoulder); shoulder.add(elbow);
    arms.push({ shoulder, elbow });
    for (const mesh of arm.into(shoulder)) mesh.position.sub(shoulder.position);
    const gauntlet = new Kit();
    // gauntlet
    gauntlet.add(m.armor, at(P(taper(0.26, 0.42, 0.32, 0.32, 0.36, 0.035), A.gauntlet(s)), s * 0.68, 0.12, -0.04, -0.08));
    const fist = new Kit();
    fist.add(m.dark, at(P(cbox(0.27, 0.16, 0.3, 0.03), A.fist()), s * 0.68, -0.14, -0.08));
    for (let i = 0; i < 3; i++) fist.add(m.steel, at(P(cbox(0.07, 0.09, 0.09, 0.015), A.knuckle()), s * 0.68 + (i - 1) * 0.085, -0.23, -0.17));
    fist.add(m.steel, at(P(cbox(0.07, 0.07, 0.1, 0.015), A.thumb()), s * 0.68 - s * 0.15, -0.16, -0.16));
    for (const mesh of [...gauntlet.into(elbow), ...fist.into(elbow)]) mesh.position.sub(shoulder.position).sub(elbow.position);
  }
  // visor + status lights
  const visor = new THREE.Mesh(cbox(0.32, 0.055, 0.04, 0.01), m.eye); visor.position.set(0, 1.06, -0.3); torso.add(visor);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(cbox(0.05, 0.02, 0.02, 0.004), m.eye); l.position.set(s * 0.28, 0.82, -0.34); l.rotation.x = 0.5; torso.add(l); }
  const cellMat = new THREE.MeshStandardMaterial({ color: 0x110800, emissive: 0xff7a1a, emissiveIntensity: 3, toneMapped: false });
  const cell = new THREE.Mesh(lathe([[0.13, -0.25], [0.16, -0.22], [0.16, 0.22], [0.13, 0.25], [0.08, 0.27], [0, 0.27]], 16), cellMat);
  cell.rotation.x = Math.PI / 2; cell.position.set(0, 0.6, 0.42); torso.add(cell);
  return cell;
}

/** Bulwark Prime is a B-7 frame at 2.3×: about 5.4 m to the crest (clear of the 5.7 m catwalks), so even at the bottom of the atrium's 2.4 m well it
 *  looks down on you up on the deck (at 1.75, ~4 m, it read as small in the rebuilt hall) */
export const PRIME_SCALE = 2.3;
/** how far apart the Prime plants its feet: a wider, heavier stance than the B-7's 0.32 */
export const PRIME_HIP = 0.38;
/**
 * Prime extras: what makes the command frame read as heavy from across the atrium. A crest, shoulder spikes and glowing
 * chest vents, then the plate a riot frame doesn't carry: a slab mantle and a lower lame layered over each shoulder,
 * flared tassets over the hips, and a reactor pack on its back between the exhaust stacks, with cooling fins and a
 * coolant tank either side of the power cell. The cell itself stays bare: it is still the weak point.
 * Every plate is a piece of its own (`plate`), and under the breastplate there is a machine to find: see buildPrimeCore.
 */
export function buildPrimeExtras(torso: THREE.Object3D, m: RobotMats, glow: THREE.Material, A: PrimeArt, plate: PlateMount) {
  const k = new Kit();
  const shell = (name: string, stage: 1 | 2, fill: (q: Kit) => void) => { const q = new Kit(); fill(q); q.into(plate(name, stage, torso)); };
  shell('crest', 1, (q) => q.add(m.armor, P(prof([[-0.2, 1.12], [0.22, 1.16], [0.1, 1.24], [-0.32, 1.36], [-0.3, 1.2]], 0.06, 0.01), A.crest())));
  for (const s of [-1, 1]) {
    // the mantle: a thick slab riding over the pauldron, raked down and out, its spikes bolted through it, and a lower
    // lame under its edge
    shell('mantle', 1, (q) => {
      const slab = prof([[-0.36, 0], [0.3, 0], [0.38, 0.06], [0.3, 0.14], [-0.28, 0.15], [-0.4, 0.07]], 0.46, 0.025);
      q.add(m.armor, at(P(slab, A.mantle(s)), s * 0.68, 1.0, 0.02, 0, 0, s * -0.34));
      for (let i = 0; i < 3; i++) q.add(m.steel, at(P(cyl(0.04, 0.22 - i * 0.04, 6, 0.001), A.spike(i)), s * (0.6 + i * 0.07), 1.06 - i * 0.03, -0.1 + i * 0.12, -0.2 + i * 0.2, 0, s * -0.6));
    });
    shell('lame', 1, (q) => {
      const lame = prof([[-0.3, 0], [0.26, 0], [0.31, 0.05], [0.24, 0.1], [-0.24, 0.1], [-0.33, 0.05]], 0.24, 0.018);
      q.add(m.armor, at(P(lame, A.mantle(s)), s * 0.93, 0.83, 0.02, 0, 0, s * -0.78));
    });
    // tasset: a flared plate hung off the pelvis outside the thigh, clear of the stride
    shell('tasset', 1, (q) => {
      const tasset = prof([[0.2, 0.06], [-0.18, 0.06], [-0.22, -0.2], [-0.12, -0.34], [0.16, -0.3]], 0.05, 0.012);
      q.add(m.armor, at(P(tasset, A.tasset(s)), s * 0.62, 0.02, 0.02, 0, 0, s * 0.16));
    });
    // coolant tanks flanking the power cell, strapped to the back plate
    k.add(m.steel, at(P(cyl(0.065, 0.44, 14), A.tank()), s * 0.31, 0.6, 0.47));
    for (const y of [0.46, 0.74]) k.add(m.dark, at(P(cbox(0.17, 0.035, 0.16, 0.008), A.reactor()), s * 0.31, y, 0.44));
  }
  // the reactor pack, above the cell cage, between the exhaust stacks
  k.add(m.dark, at(P(cbox(0.44, 0.38, 0.32, 0.04), A.reactor()), 0, 1.04, 0.46));
  k.add(m.steel, at(P(fins(5, 0.36, 0.07, 0.016, 0.062), A.ventFin()), 0, 1.03, 0.645));
  k.into(torso);
  // the vents are slots in the breastplate, and go with it; the pack's own slot stays
  const g = new Kit(), chest = torso.children.find((c) => c.name === 'chest')!;
  for (const s of [-1, 1]) g.add(glow, at(fins(3, 0.16, 0.02, 0.018, 0.05), s * 0.26, 0.62, -0.345, 0.05));
  const vents = g.into(chest);
  g.add(glow, at(cbox(0.3, 0.018, 0.05, 0.006), 0, 1.232, 0.46));
  for (const v of [...vents, ...g.into(torso)]) v.userData.noDebris = true;
}

/**
 * What the Prime's breastplate hides: a spine and back plate that carry the cell, a yoke between the shoulders, rams
 * down to the pelvis, and an open cage of ribs round a reactor vessel. Returns the burning core, hidden until the plate
 * is off. Everything here sits inside the shell's walls.
 */
export const REACTOR_AT = new THREE.Vector3(0, 0.655, -0.06);
export function buildPrimeCore(torso: THREE.Object3D, m: RobotMats, A: PrimeArt): THREE.Mesh {
  const k = new Kit(), { y: RY, z: RZ } = REACTOR_AT;
  k.add(m.dark, at(P(cbox(0.2, 0.66, 0.13, 0.025), A.spine()), 0, 0.6, 0.2));
  k.add(m.dark, at(P(cbox(0.62, 0.52, 0.05, 0.015), A.backPlate()), 0, 0.62, 0.29));
  for (let i = 0; i < 4; i++) k.add(m.steel, at(P(cbox(0.25, 0.05, 0.17, 0.014), A.vertebra()), 0, 0.38 + i * 0.145, 0.19));
  // the yoke the arms hang from
  k.add(m.steel, at(P(cyl(0.062, 1.12, 14), A.yoke()), 0, 0.79, 0.1, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) {
    k.add(m.dark, at(P(taper(0.15, 0.24, 0.2, 0.12, 0.15, 0.02), A.bearing()), s * 0.44, 0.76, 0.1));
    k.add(m.steel, ...ppiston([s * 0.2, 0.27, 0.02], [s * 0.41, 0.68, 0.08], 0.036, A.ram('torso'), A.rod('torso')));
    // ribs: open at the front, so the vessel shows
    for (let i = 0; i < 4; i++) {
      const rib = norm(new THREE.TorusGeometry(1, 0.085, 8, 18, 1.95), 1); // from the spine round to beside the vessel
      k.add(m.dark, at(P(at(rib, 0, 0, 0, Math.PI / 2, 0, 0, [0.31 - Math.abs(i - 2) * 0.018, 0.27, 0.27]), A.rib()), 0, 0.44 + i * 0.13, -0.01, 0, s > 0 ? 0.38 : -1.57, 0));
    }
    // coolant lines from the tanks into the vessel
    k.add(m.steel, prod([s * 0.3, 0.5, 0.3], [s * 0.15, RY - 0.15, RZ + 0.08], 0.022, 10, A.line()), prod([s * 0.3, 0.82, 0.3], [s * 0.13, RY + 0.17, RZ + 0.08], 0.022, 10, A.line()));
  }
  // the vessel: end caps, four tie rods and a hoop round the middle of the light
  for (const s of [-1, 1]) k.add(m.steel, at(P(lathe([[0, 0], [0.17, 0], [0.19, 0.03], [0.17, 0.075], [0.09, 0.1], [0, 0.1]], 20), A.vesselCap()), 0, RY + s * 0.15, RZ, s > 0 ? 0 : Math.PI));
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI * 2, x = Math.sin(a) * 0.172, z = RZ + Math.cos(a) * 0.172; k.add(m.steel, prod([x, RY - 0.16, z], [x, RY + 0.16, z], 0.013, 8, A.tieRod())); }
  k.add(m.steel, at(P(torus(0.172, 0.016, 8, 28), A.hoop()), 0, RY, RZ, Math.PI / 2));
  k.into(torso);
  const core = new THREE.Mesh(lathe([[0, -0.15], [0.115, -0.15], [0.14, -0.08], [0.146, 0], [0.14, 0.08], [0.115, 0.15], [0, 0.15]], 24),
    new THREE.MeshStandardMaterial({ color: 0x140600, emissive: 0xff6a1a, emissiveIntensity: 5, toneMapped: false }));
  core.name = 'reactorCore'; core.position.copy(REACTOR_AT); core.visible = false;
  core.userData.noDebris = core.userData.noMerge = core.userData.noShadow = true;
  torso.add(core);
  return core;
}

// ------------------------------------------------------------------ STRIDER (tripod laser sniper)
export const STRIDER_LEGS = [0, 1, 2].map((i) => (i / 3) * Math.PI * 2 + Math.PI / 3);
export interface StriderRig { hull: THREE.Group; legs: { hip: THREE.Object3D; upper: THREE.Object3D; lower: THREE.Object3D; knee: THREE.Mesh; angle: number }[] }
/** the whole tripod: the hull (raised 2 m) and three two-segment legs the IK places every frame */
export function buildStrider(root: THREE.Object3D, m: RobotMats): StriderRig {
  const hull = new THREE.Group(); hull.position.y = 2.0; root.add(hull);
  buildStriderHull(hull, m, STRIDER_LEGS);
  const legs: StriderRig['legs'] = [];
  STRIDER_LEGS.forEach((angle, i) => {
    const hip = new THREE.Object3D(); root.add(hip);
    const upper = buildStriderSegment(false, m, 1.4, i), lower = buildStriderSegment(true, m, 1.6, i);
    const knee = new THREE.Mesh(P(sphere(0.12, 12, 10), ST.knee()), m.steel);
    knee.userData.noMerge = true; // moved every frame by the IK, not by a parent bone
    root.add(upper, lower, knee);
    legs.push({ hip, upper, lower, knee, angle });
  });
  return { hull, legs };
}
export function buildStriderHull(hull: THREE.Object3D, m: RobotMats, legAngles: number[]) {
  const k = new Kit();
  k.add(m.armor, at(P(S(lathe([[0.58, -0.08], [0.62, 0], [0.57, 0.12], [0.42, 0.24], [0.22, 0.3], [0, 0.31]], 24), [1, 1, 1.15]), ST.shell()), 0, 0, 0.05));
  k.add(m.dark, at(P(S(lathe([[0, -0.5], [0.22, -0.46], [0.4, -0.32], [0.54, -0.15], [0.59, -0.08]], 24), [1, 1, 1.15]), ST.belly()), 0, 0, 0.05));
  k.add(m.steel, at(P(S(torus(0.61, 0.03, 6, 32), [1, 1.15, 1]), { map: 'wrap', axis: Z, ...ST.rim() }), 0, -0.07, 0.05, Math.PI / 2));
  // hip sockets
  for (const a of legAngles) k.add(m.steel, at(P(sphere(0.12, 12, 10), ST.socket()), Math.sin(a) * 0.45, -0.2, Math.cos(a) * 0.45));
  // sensor turret
  k.add(m.dark, at(P(prof([[-0.1, 0.1], [0.2, 0.1], [0.32, 0.2], [0.28, 0.36], [0.0, 0.39], [-0.12, 0.3]], 0.36, 0.025), ST.turret()), 0, 0, -0.42));
  k.add(m.steel, at(P(torus(0.105, 0.02, 6, 16), { map: 'wrap', axis: Z, ...ST.lensRing() }), 0, 0.25, -0.735));
  // rail barrel with cooling rings + muzzle
  k.add(m.steel, prod([0, 0.05, -0.38], [0, 0.05, -1.05], 0.05, 12, ST.barrel()));
  for (let i = 0; i < 5; i++) k.add(m.dark, at(P(cyl(0.08, 0.025, 12), ST.coolRing()), 0, 0.05, -0.55 - i * 0.07, Math.PI / 2));
  k.add(m.dark, at(P(cbox(0.18, 0.08, 0.1, 0.015), ST.muzzle()), 0, 0.05, -1.06));
  // rear heat sink + antenna mast
  k.add(m.dark, at(P(fins(4, 0.4, 0.14, 0.014, 0.04), ST.sink()), 0, 0.28, 0.42, 0.35));
  k.add(m.steel, prod([0.18, 0.25, 0.25], [0.24, 0.72, 0.38], 0.01, 6, ST.mast()));
  k.into(hull);
  const tip = new THREE.Mesh(sphere(0.022, 8, 6), m.eye); tip.position.set(0.24, 0.73, 0.38); hull.add(tip);
}
/** a leg segment built along +y from 0 to `len` (the IK stretches it along y); i: which leg (each is numbered) */
export function buildStriderSegment(lower: boolean, m: RobotMats, len: number, i = 0) {
  const g = new THREE.Group(); const k = new Kit();
  if (!lower) {
    k.add(m.dark, P(lathe([[0.075, 0], [0.105, 0.08], [0.1, 0.5], [0.08, 0.92], [0.06, 1]].map(([r, y]) => [r, y * len] as [number, number]), 8), ST.upper(i)));
    k.add(m.steel, at(P(cyl(0.11, 0.05, 8), ST.collar('a')), 0, len * 0.14, 0), at(P(cyl(0.09, 0.05, 8), ST.collar('b')), 0, len * 0.84, 0));
  } else {
    k.add(m.armor, P(lathe([[0.08, 0], [0.105, 0.05], [0.08, 0.3], [0.055, 0.82], [0.035, 0.94], [0.012, 1]].map(([r, y]) => [r, y * len] as [number, number]), 8), ST.lower(i)));
    k.add(m.steel, at(P(cyl(0.1, 0.06, 8), ST.collar('c')), 0, len * 0.08, 0));
    k.add(m.rubber, at(P(cyl(0.05, 0.12, 8, 0.03), ST.stake()), 0, len * 0.93, 0));
  }
  k.into(g);
  g.userData.len = len;
  return g;
}
