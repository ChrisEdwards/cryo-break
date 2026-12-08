// THE FOUNDRY TITAN: HALCYON's foundry loader, an 8 m walking industrial frame in white-and-blue livery. Built as a
// hierarchy of joints the AI drives (IK legs, servo-sprung arms, a torso on a slewing ring) so the same rig serves the
// boss fight and a non-combat cameo (seen through a window, or from the Level 1 lift). Forward = -z, origin on the floor.
// Every part that must come off in the fight (chest plate, hydraulic lines, forearms, the ladle) is its own object.
import * as THREE from 'three';
import { Kit, at, cbox, taper, prof, lathe, cyl, sphere, torus, rod, fins } from './models';
import type { RobotMats } from './robots';
import { buildBeam } from './lighting';
import { SkinAtlas, bakeSkin, skinMaterial, type SkinSpec } from './skin';
import { TS } from './titan-skin';

export interface Piston { a: THREE.Object3D; b: THREE.Object3D; cyl: THREE.Object3D; rod: THREE.Object3D }
export interface TitanLeg { side: number; hip: THREE.Object3D; thigh: THREE.Object3D; shin: THREE.Object3D; foot: THREE.Object3D; L1: number; L2: number; pistons: Piston[]; line: THREE.Object3D; footYaw?: THREE.Quaternion }
export interface TitanArm { side: number; shoulder: THREE.Object3D; upper: THREE.Object3D; elbow: THREE.Object3D; fore: THREE.Object3D; hand: THREE.Object3D; pistons: Piston[]; line: THREE.Object3D }
export interface TitanRig {
  pelvis: THREE.Object3D; torso: THREE.Object3D; head: THREE.Object3D;
  legs: TitanLeg[]; arms: TitanArm[];
  plate: THREE.Object3D; core: THREE.Mesh; coreMat: THREE.MeshStandardMaterial;
  lights: { pivot: THREE.Object3D; lens: THREE.Mesh; cone: THREE.Mesh }[]; lensMat: THREE.MeshStandardMaterial;
  stacks: THREE.Object3D[];
  /** where the ladle hangs (left hand) and the claw's fingers (right hand) */
  ladleMount: THREE.Object3D; fingers: THREE.Object3D[];
  hipY: number;
}

// ------------------------------------------------------------------ the skin: one atlas, every piece painted for itself
const SKIN = new SkinAtlas<SkinSpec>(3072);
/** UV-map a piece into its own region of the Titan's skin (call before placing it) */
const P = <G extends THREE.BufferGeometry>(g: G, s: SkinSpec): G => SKIN.piece(g, s);
/** the Titan's atlas, laid out (tests, tools) */
export function titanAtlas() { if (!SKIN.packed) { const d = new THREE.MeshStandardMaterial(); SKIN.measure(() => body(new THREE.Group(), { armor: d, dark: d, steel: d, rubber: d, eye: d })); } return SKIN; }
let skinMats: { paint: THREE.MeshStandardMaterial; frame: THREE.MeshStandardMaterial } | null = null;
/**
 * The Titan's two skin materials (enamel armour, everything else), sharing one generated atlas. Built on first use:
 * a measuring build lays the atlas out, then every piece is painted and aged (~1 s, once per session).
 */
export function titanSkin() {
  if (skinMats) return skinMats;
  const t = bakeSkin(titanAtlas());
  console.info(`titan skin: ${SKIN.faces.length} faces at ${SKIN.density.toFixed(0)} px/m, baked in ${t.ms.toFixed(0)} ms`);
  skinMats = { paint: skinMaterial(t, 'titanPaint'), frame: skinMaterial(t, 'titanFrame') };
  return skinMats;
}

/** a hydraulic ram between two joints: cylinder on a, rod on b, each re-aimed at the other every frame (aimPiston) */
function piston(D: THREE.Material, a: THREE.Object3D, pa: THREE.Vector3, b: THREE.Object3D, pb: THREE.Vector3, r: number): Piston {
  const ca = new THREE.Object3D(); ca.position.copy(pa); a.add(ca);
  const cb = new THREE.Object3D(); cb.position.copy(pb); b.add(cb);
  const c = new THREE.Object3D(); ca.add(c); const rd = new THREE.Object3D(); cb.add(rd);
  const k = new Kit(); k.add(D, at(P(cyl(r, 1.2, 12), TS.ramBarrel(r)), 0, 0, -0.6, Math.PI / 2), at(P(cyl(r * 1.25, 0.12, 12), TS.steel(`ramGland${r}`)), 0, 0, -0.06, Math.PI / 2), at(P(cyl(r * 1.15, 0.1, 12), TS.steel(`ramCap${r}`)), 0, 0, -1.18, Math.PI / 2)); k.into(c);
  const kr = new Kit(); kr.add(D, at(P(cyl(r * 0.5, 1.3, 10), TS.ramRod(r)), 0, 0, -0.65, Math.PI / 2), at(P(sphere(r * 0.8, 10, 8), TS.steel(`ramEye${r}`)), 0, 0, 0)); kr.into(rd);
  return { a: ca, b: cb, cyl: c, rod: rd };
}
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
/** point a piston's two halves at each other (call after the joints have moved) */
export function aimPiston(p: Piston) {
  p.a.getWorldPosition(_p); p.b.getWorldPosition(_q);
  p.cyl.lookAt(_q); p.rod.lookAt(_p);
  // lookAt aims +z: the halves are modelled along -z, so turn them round
  p.cyl.rotateY(Math.PI); p.rod.rotateY(Math.PI);
}
/** a braided hydraulic hose along a curve, its end fittings */
function hose(curve: THREE.CatmullRomCurve3, r: number, share: string) { return P(new THREE.TubeGeometry(curve, 16, r, 8), TS.hose(curve.getLength(), r, share)); }

/**
 * Build the Titan into `root`. m.armor wears the enamel half of the skin, m.dark everything else (m.steel and m.rubber
 * are not used: the skin paints steel and rubber where they are). m.eye lights the visor. Give it titanSkin()'s
 * materials (or clones of them): the pieces' UVs point into that atlas.
 */
export function buildTitan(root: THREE.Object3D, m: RobotMats): TitanRig {
  return titanAtlas().build(() => body(root, m));
}

function body(root: THREE.Object3D, m: RobotMats): TitanRig {
  const A = m.armor, D = m.dark, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const hipY = 4.3;
  // ---------------- pelvis: a heavy hip casting with armour skirts and the slewing ring the torso turns on
  const pelvis = new THREE.Object3D(); pelvis.position.set(0, hipY, 0); root.add(pelvis);
  const pk = new Kit();
  pk.add(D, at(P(cbox(2.6, 1.0, 1.8, 0.12), TS.hipCasting()), 0, 0, 0));
  pk.add(D, at(P(cyl(1.25, 0.3, 32), TS.slewRing()), 0, 0.62, 0), at(P(torus(1.28, 0.08, 8, 32), TS.rubber('slewSeal', { detail: 0.2 })), 0, 0.72, 0, Math.PI / 2));
  for (const s of [-1, 1]) { pk.add(A, at(P(taper(0.9, 1.1, 1.9, 0.7, 1.8, 0.05), TS.hipSkirt(s)), s * 1.0, -0.55, 0, 0, 0, s * 0.18)); pk.add(D, at(P(cyl(0.42, 0.5, 18), TS.pin('hipAxle')), s * 1.3, 0, 0, 0, 0, Math.PI / 2)); }
  pk.add(A, at(P(cbox(2.62, 0.16, 0.04, 0.01), TS.hazard()), 0, -0.25, -0.91));
  pk.into(pelvis);
  // ---------------- legs: thigh, shin, a broad foot with toes and a heel spur; rams down the front of each segment
  const legs: TitanLeg[] = [];
  for (const s of [-1, 1]) {
    const L1 = 2.0, L2 = 2.15;
    const hip = new THREE.Object3D(); hip.position.set(s * 1.55, 0, 0); pelvis.add(hip);
    const thigh = new THREE.Object3D(); hip.add(thigh);
    const tk = new Kit();
    tk.add(D, at(P(sphere(0.5, 16, 12), TS.steel('hipBall')), 0, 0, 0));
    tk.add(A, at(P(taper(0.9, L1 - 0.3, 1.0, 0.7, 0.8, 0.06), TS.thighPlate(s)), 0, -L1 / 2, 0.05));
    tk.add(D, at(P(cbox(0.95, 0.3, 1.05, 0.04), TS.frame('thighBandA')), 0, -0.3, 0.05), at(P(cbox(0.75, 0.25, 0.85, 0.04), TS.frame('thighBandB')), 0, -L1 + 0.25, 0));
    tk.add(A, at(P(prof([[-0.5, -0.2], [0.5, -0.4], [0.55, -1.6], [-0.3, -1.7]], 0.2, 0.03), TS.thighSide(s)), s * 0.52, 0, 0));
    tk.into(thigh);
    const shin = new THREE.Object3D(); shin.position.set(0, -L1, 0); thigh.add(shin);
    const sk = new Kit();
    sk.add(D, at(P(sphere(0.42, 14, 10), TS.steel('kneeBall')), 0, 0, 0));
    sk.add(D, at(P(taper(0.7, L2 - 0.2, 0.8, 0.55, 0.6, 0.05), TS.shinCore()), 0, -L2 / 2, 0));
    sk.add(A, at(P(prof([[-0.45, -0.1], [0.42, -0.25], [0.3, -1.5], [-0.35, -1.35]], 0.8, 0.05), TS.shinGuard(s)), 0, 0, -0.38)); // the shin guard
    sk.add(A, at(P(cbox(0.82, 0.14, 0.04, 0.01), TS.hazard('shinHazard')), 0, -0.55, -0.63));
    sk.into(shin);
    const foot = new THREE.Object3D(); foot.position.set(0, -L2, 0); shin.add(foot);
    const fk = new Kit();
    fk.add(D, at(P(sphere(0.34, 12, 10), TS.steel('ankleBall')), 0, 0, 0));
    fk.add(D, at(P(cbox(1.3, 0.42, 2.1, 0.08), TS.footCasting()), 0, -0.36, -0.25));
    for (const x of [-0.42, 0, 0.42]) fk.add(A, at(P(taper(0.36, 0.34, 0.9, 0.28, 0.6, 0.04), TS.toe()), x, -0.42, -1.45, Math.PI / 2 + 0.25));
    fk.add(A, at(P(cbox(0.6, 0.3, 0.6, 0.05), TS.heel()), 0, -0.42, 0.95), at(P(cbox(1.34, 0.1, 2.14, 0.02), TS.footDeck()), 0, -0.12, -0.25));
    fk.add(D, at(P(cbox(1.24, 0.08, 2.0, 0.02), TS.sole()), 0, -0.58, -0.25));
    fk.into(foot);
    const pistons = [piston(D, pelvis, V(s * 1.55, -0.2, -0.9), shin, V(0, -0.4, -0.5), 0.13), piston(D, thigh, V(0, -0.5, 0.55), foot, V(0, -0.1, 0.55), 0.11)];
    // the exposed hydraulic line: a fat hose from the hip down the back of the knee (shoot it to cripple the leg)
    const line = new THREE.Object3D(); thigh.add(line);
    const curve = new THREE.CatmullRomCurve3([V(s * 0.35, 0.2, 0.55), V(s * 0.55, -0.9, 0.75), V(s * 0.45, -1.8, 0.65), V(s * 0.2, -2.3, 0.45)]);
    const lk = new Kit(); lk.add(D, hose(curve, 0.1, 'legHose')); lk.add(D, at(P(cyl(0.14, 0.12, 10), TS.steel('legHoseFit')), s * 0.35, 0.2, 0.55), at(P(cyl(0.14, 0.12, 10), TS.steel('legHoseFit')), s * 0.2, -2.3, 0.45));
    for (const mesh of lk.into(line)) mesh.userData.noMerge = true;
    line.userData.anchor = V(s * 0.5, -1.0, 0.7);
    legs.push({ side: s, hip, thigh, shin, foot, L1, L2, pistons, line });
  }
  // ---------------- torso: an open loader frame round a power core, the chest plate over it, the back pack
  const torso = new THREE.Object3D(); torso.position.set(0, 0.9, 0); pelvis.add(torso);
  const ok = new Kit();
  // the frame: four posts and ring beams, a waist casting
  ok.add(D, at(P(taper(2.4, 0.6, 1.8, 2.8, 2.0, 0.08), TS.waist()), 0, 0.3, 0));
  for (const x of [-1.35, 1.35]) for (const z of [-0.85, 0.85]) ok.add(D, at(P(cbox(0.3, 2.4, 0.3, 0.04), TS.post()), x, 1.8, z));
  for (const y of [0.75, 2.95]) { ok.add(D, at(P(cbox(3.0, 0.3, 0.3, 0.04), TS.beam('beamX')), 0, y, -0.85), at(P(cbox(3.0, 0.3, 0.3, 0.04), TS.beam('beamX')), 0, y, 0.85)); ok.add(D, at(P(cbox(0.3, 0.3, 1.9, 0.04), TS.beam('beamZ')), -1.35, y, 0), at(P(cbox(0.3, 0.3, 1.9, 0.04), TS.beam('beamZ')), 1.35, y, 0)); }
  // side armour (white, a blue service band), the roof plate, the station livery stripe
  for (const s of [-1, 1]) ok.add(A, at(P(prof([[-1.0, 0.6], [1.0, 0.6], [1.1, 2.0], [0.9, 3.1], [-0.9, 3.1], [-1.1, 2.0]], 0.2, 0.05), TS.sideArmour(s)), s * 1.55, 0, 0));
  ok.add(A, at(P(cbox(3.2, 0.3, 2.2, 0.08), TS.roof(['-y'])), 0, 3.25, 0), at(P(taper(3.1, 0.4, 2.1, 2.6, 1.6, 0.06), TS.roof(['-y'])), 0, 3.6, 0.05));
  // back: a power pack with radiator fins, a counterweight with hazard chevrons, two exhaust stacks
  ok.add(D, at(P(cbox(2.6, 2.0, 1.0, 0.08), TS.powerPack()), 0, 1.9, 1.4));
  ok.add(D, at(P(fins(9, 1.5, 0.22, 0.04, 0.27), TS.radiator()), 0, 1.85, 2.0, 0, 0, Math.PI / 2)); // vertical fins across the pack's back
  ok.add(A, at(P(cbox(2.8, 0.9, 1.2, 0.08), TS.counterweight()), 0, 0.55, 1.45));
  ok.add(A, at(P(cbox(2.82, 0.3, 0.04, 0.01), TS.hazard()), 0, 0.55, 2.06));
  const stacks: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { ok.add(D, at(P(cyl(0.16, 1.6, 12), TS.stack()), s * 0.9, 3.4, 1.6), at(P(cyl(0.2, 0.14, 12), TS.stackCap()), s * 0.9, 4.2, 1.6)); const st = new THREE.Object3D(); st.position.set(s * 0.9, 4.3, 1.6); torso.add(st); stacks.push(st); }
  // hydraulic manifolds and the hoses that run from them to the shoulders
  for (const s of [-1, 1]) ok.add(D, at(P(cbox(0.5, 0.6, 0.5, 0.05), TS.manifold()), s * 1.05, 2.5, 0.6));
  ok.into(torso);
  // the power core: a caged glowing drum behind the chest plate (exposed in phase 3)
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x040a10, emissive: 0x7fd8ff, emissiveIntensity: 3, roughness: 0.3, metalness: 0.2, toneMapped: false });
  const core = new THREE.Mesh(lathe([[0, -0.6], [0.45, -0.55], [0.62, -0.3], [0.62, 0.3], [0.45, 0.55], [0, 0.6]], 24), coreMat); core.position.set(0, 1.9, 0); core.userData.noMerge = true; torso.add(core);
  const ck = new Kit(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ck.add(D, P(rod([Math.cos(a) * 0.72, 1.2, Math.sin(a) * 0.72], [Math.cos(a) * 0.72, 2.6, Math.sin(a) * 0.72], 0.04, 6), TS.steel('cageRod'))); } ck.add(D, at(P(torus(0.72, 0.06, 6, 24), TS.steel('cageRing', { map: 'box' })), 0, 1.2, 0, Math.PI / 2), at(P(torus(0.72, 0.06, 6, 24), TS.steel('cageRing', { map: 'box' })), 0, 2.6, 0, Math.PI / 2)); ck.into(torso);
  // the chest plate: armour over the front, bolted on (it tears away in the strike)
  const plate = new THREE.Group(); plate.position.set(0, 1.85, -1.05); torso.add(plate);
  const plk = new Kit();
  plk.add(A, P(prof([[-0.25, -1.15], [0.15, -1.2], [0.28, -0.4], [0.28, 0.9], [0.1, 1.2], [-0.25, 1.15]], 2.7, 0.06), TS.chest()));
  plk.add(D, at(P(cbox(2.0, 0.5, 0.06, 0.02), TS.chestVent()), 0, 0.2, -0.3), at(P(cbox(1.8, 0.12, 0.06, 0.02), TS.chestVent()), 0, -0.6, -0.3));
  plk.add(A, at(P(cbox(2.68, 0.2, 0.04, 0.01), TS.hazard()), 0, -0.95, -0.27));
  for (const x of [-1.15, 1.15]) for (const y of [-0.9, 0.9]) plk.add(D, at(P(cyl(0.07, 0.08, 8), TS.plateBolt()), x, y, -0.3, Math.PI / 2));
  for (const mesh of plk.into(plate)) mesh.userData.noMerge = true;
  // ---------------- head: a low sensor block with the visor slit, flanked by the two shoulder work-lights
  const head = new THREE.Object3D(); head.position.set(0, 3.9, -0.35); torso.add(head);
  const hk = new Kit();
  hk.add(A, at(P(taper(1.3, 0.7, 1.1, 1.0, 0.9, 0.08), TS.head()), 0, 0.3, 0));
  hk.add(D, at(P(cbox(1.1, 0.24, 0.2, 0.04), TS.visor()), 0, 0.32, -0.5));
  hk.add(m.eye, at(cbox(0.9, 0.07, 0.05, 0.02), 0, 0.33, -0.6));
  hk.add(D, P(rod([0.4, 0.65, 0.2], [0.5, 1.4, 0.3], 0.025, 6), TS.steel()), P(rod([-0.4, 0.65, 0.2], [-0.45, 1.1, 0.3], 0.02, 6), TS.steel()));
  hk.into(head);
  // work-lights: a lamp housing on each shoulder, its beam a soft cone (the swing of these beams is the tell)
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xdff2ff, emissiveIntensity: 5, toneMapped: false });
  const lights: TitanRig['lights'] = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Object3D(); pivot.position.set(s * 1.25, 3.55, -0.7); torso.add(pivot);
    const lk = new Kit(); lk.add(D, at(P(cbox(0.5, 0.42, 0.55, 0.05), TS.lamp()), 0, 0, 0), at(P(cyl(0.05, 0.4, 8), TS.steel('lampMount')), 0, -0.3, 0.1)); lk.add(D, at(P(cbox(0.58, 0.06, 0.06, 0.01), TS.steel('lampBrow', { map: 'box' })), 0, 0.22, -0.26)); lk.into(pivot);
    const lens = new THREE.Mesh(cyl(0.18, 0.05, 16), lensMat); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0, -0.29); lens.userData.noMerge = true; pivot.add(lens);
    const cone = buildBeam(V(0, 0, -0.3), V(0, 0, -1), 0.26, 16, 0xcfe6ff, 0.1);
    cone.userData.noMerge = true; cone.userData.noDebris = true; cone.castShadow = false; pivot.add(cone);
    lights.push({ pivot, lens, cone });
  }
  // ---------------- arms: a shoulder casting on a slewing pin, the upper arm, elbow, forearm; the left ends in the ladle
  // cradle, the right in a three-finger grab
  const arms: TitanArm[] = []; let ladleMount: THREE.Object3D = torso; const fingers: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Object3D(); shoulder.position.set(s * 2.05, 2.8, -0.1); torso.add(shoulder);
    const shk = new Kit();
    shk.add(D, at(P(cyl(0.55, 0.7, 20), TS.pin('shoulderPin')), 0, 0, 0, 0, 0, Math.PI / 2));
    shk.add(A, at(P(taper(1.3, 1.0, 1.5, 1.1, 1.3, 0.08), TS.pauldron(s)), s * 0.15, 0.35, 0, 0, 0, s * -0.12));
    shk.add(A, at(P(cbox(1.32, 0.14, 1.52, 0.01), TS.hazard('pauldronHazard')), s * 0.15, 0.05, 0));
    shk.into(shoulder);
    const upper = new THREE.Object3D(); upper.position.set(s * 0.25, 0, 0); shoulder.add(upper);
    const uk = new Kit();
    uk.add(D, at(P(cbox(0.7, 2.3, 0.8, 0.06), TS.upperArm(s)), 0, -1.15, 0));
    uk.add(A, at(P(prof([[-0.45, -0.2], [0.45, -0.35], [0.4, -1.8], [-0.4, -1.9]], 0.86, 0.05), TS.upperArmour(s)), 0, 0, -0.42));
    uk.into(upper);
    const elbow = new THREE.Object3D(); elbow.position.set(0, -2.3, 0); upper.add(elbow);
    const ek = new Kit(); ek.add(D, at(P(cyl(0.42, 0.9, 18), TS.pin('elbowPin')), 0, 0, 0, 0, 0, Math.PI / 2)); ek.into(elbow);
    const fore = new THREE.Group(); elbow.add(fore);
    const fk = new Kit();
    fk.add(D, at(P(cbox(0.6, 2.2, 0.7, 0.06), TS.forearm(s)), 0, -1.1, 0));
    fk.add(A, at(P(taper(0.75, 1.6, 0.85, 0.6, 0.7, 0.05), TS.foreArmour(s)), 0, -0.9, -0.05));
    fk.add(A, at(P(cbox(0.77, 0.14, 0.87, 0.01), TS.hazard('foreHazard')), 0, -1.55, -0.05));
    for (const mesh of fk.into(fore)) mesh.userData.noMerge = true;
    const hand = new THREE.Object3D(); hand.position.set(0, -2.25, 0); fore.add(hand);
    const hk2 = new Kit(); hk2.add(D, at(P(cyl(0.36, 0.5, 16), TS.steel('wrist')), 0, 0, 0)); for (const mesh of hk2.into(hand)) mesh.userData.noMerge = true;
    if (s < 0) {
      // the ladle cradle: a C-frame with trunnion sockets; the ladle hangs from ladleMount
      const ck2 = new Kit();
      ck2.add(D, at(P(cbox(2.7, 0.3, 0.4, 0.04), TS.cradle()), 0, -0.25, 0));
      for (const x of [-1.25, 1.25]) ck2.add(D, at(P(cbox(0.3, 1.2, 0.4, 0.04), TS.cradle('cradleArm')), x, -0.85, 0), at(P(cyl(0.22, 0.34, 14), TS.cradle('trunnion')), x, -1.4, 0, 0, 0, Math.PI / 2));
      for (const mesh of ck2.into(hand)) mesh.userData.noMerge = true;
      ladleMount = new THREE.Object3D(); ladleMount.position.set(0, -1.4, 0); hand.add(ladleMount);
    } else {
      const segA = V(0.35, -0.7, 0), segB = V(-0.25, -0.55, 0);
      for (let i = 0; i < 3; i++) {
        const f = new THREE.Object3D(); const a = (i / 3) * Math.PI * 2; f.position.set(Math.cos(a) * 0.3, -0.2, Math.sin(a) * 0.3); f.rotation.y = -a; hand.add(f);
        const fk2 = new Kit(); fk2.add(D, P(rod([0, 0, 0], [0.35, -0.7, 0], 0.11, 8), TS.finger('fingerA', segA)), P(rod([0.35, -0.7, 0], [0.1, -1.25, 0], 0.09, 8), TS.finger('fingerB', segB))); fk2.add(D, at(P(sphere(0.13, 10, 8), TS.steel('knuckle')), 0.35, -0.7, 0), at(P(taper(0.16, 0.3, 0.16, 0.04, 0.06, 0.01), TS.fingerTip()), 0.08, -1.35, 0, 0, 0, 0.4));
        for (const mesh of fk2.into(f)) mesh.userData.noMerge = true;
        fingers.push(f);
      }
    }
    const pistons = [piston(D, shoulder, V(s * 0.4, 0.7, -0.5), elbow, V(0, 0.3, -0.45), 0.13)];
    const line = new THREE.Object3D(); upper.add(line);
    const curve = new THREE.CatmullRomCurve3([V(-s * 0.4, 0.3, 0.45), V(s * 0.1, -0.8, 0.6), V(s * 0.45, -1.7, 0.5), V(s * 0.3, -2.4, 0.3)]);
    const lk = new Kit(); lk.add(D, hose(curve, 0.09, 'armHose')); lk.add(D, at(P(cyl(0.13, 0.12, 10), TS.steel('armHoseFit')), -s * 0.4, 0.3, 0.45));
    for (const mesh of lk.into(line)) mesh.userData.noMerge = true;
    line.userData.anchor = V(s * 0.2, -1.2, 0.6);
    arms.push({ side: s, shoulder, upper, elbow, fore, hand, pistons, line });
  }
  return { pelvis, torso, head, legs, arms, plate, core, coreMat, lights, lensMat, stacks, ladleMount, fingers, hipY };
}

/** two-bone leg IK: aim the thigh and shin so the ankle lands on `target` (world), knee bending toward `pole` (world dir) */
const _h = new THREE.Vector3(), _d = new THREE.Vector3(), _k = new THREE.Vector3(), _n = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _qq = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
export function solveLeg(leg: TitanLeg, target: THREE.Vector3, pole: THREE.Vector3) {
  leg.hip.updateWorldMatrix(true, false);
  leg.hip.getWorldPosition(_h);
  _d.copy(target).sub(_h); let d = _d.length();
  const L1 = leg.L1, L2 = leg.L2; d = THREE.MathUtils.clamp(d, Math.abs(L1 - L2) + 0.05, L1 + L2 - 0.02);
  _d.normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _n.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  _k.copy(_h).addScaledVector(_d, a).addScaledVector(_n, h); // the knee, world
  // thigh: local -y toward the knee (in the hip's frame)
  _m4.copy(leg.hip.matrixWorld).invert();
  const kl = _k.clone().applyMatrix4(_m4).normalize();
  leg.thigh.quaternion.setFromUnitVectors(DOWN, kl);
  leg.thigh.updateWorldMatrix(false, false);
  // shin: local -y toward the ankle (in the thigh's frame, from the knee)
  _m4.copy(leg.thigh.matrixWorld).invert();
  const tl = target.clone().applyMatrix4(_m4).sub(leg.shin.position).normalize();
  leg.shin.quaternion.setFromUnitVectors(DOWN, tl);
  leg.shin.updateWorldMatrix(false, false);
  // the foot stays level with the body's heading
  leg.foot.parent!.getWorldQuaternion(_qq);
  leg.foot.quaternion.copy(_qq.invert()).multiply(leg.footYaw ?? new THREE.Quaternion());
}
