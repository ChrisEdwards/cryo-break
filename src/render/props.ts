// Interactive props: SPARK, doors, coolant canisters, the surgical lamp.
import * as THREE from 'three';
import { Kit, at, cbox, front, lathe, latheZ, cyl, sphere, torus, rod } from './models';

type M = Record<string, THREE.Material>;

/** SPARK: mint maintenance drone. Returns the group (unscaled) */
export function buildSpark(mats: M, mint: number, eyeMat: THREE.Material) {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x1fcf86, roughness: 0.3, metalness: 0.2, emissive: mint, emissiveIntensity: 0.5, toneMapped: false });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf2fff9, emissive: mint, emissiveIntensity: 2.5, toneMapped: false });
  const k = new Kit();
  k.add(shell, latheZ([[0, -0.15], [0.07, -0.14], [0.12, -0.09], [0.14, 0.0], [0.13, 0.07], [0.1, 0.11]], 22));
  k.add(mats.robotDark, latheZ([[0.1, 0.1], [0.11, 0.115], [0.085, 0.13], [0.06, 0.13]], 22));
  k.add(trim, at(torus(0.141, 0.012, 6, 28), 0, 0, 0.0, 0, 0, 0));
  for (const s of [-1, 1]) {
    // side thruster pods
    k.add(mats.steel, at(rod([s * 0.1, 0, 0.02], [s * 0.17, 0, 0.02], 0.02, 8)));
    k.add(shell, at(latheZ([[0, -0.07], [0.035, -0.06], [0.045, 0.0], [0.04, 0.05], [0.025, 0.06]], 12), s * 0.19, 0, 0.02));
    k.add(trim, at(cyl(0.022, 0.01, 10), s * 0.19, 0, 0.09, Math.PI / 2));
  }
  k.add(mats.steel, rod([0.05, 0.1, 0.02], [0.06, 0.24, 0.05], 0.005, 6));
  k.into(g);
  const eye = new THREE.Mesh(sphere(0.045, 14, 10), eyeMat); eye.position.z = -0.115; g.add(eye);
  const tip = new THREE.Mesh(sphere(0.016, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(mint).multiplyScalar(4), toneMapped: false })); tip.position.set(0.06, 0.245, 0.05); g.add(tip);
  return g;
}

/** sliding door leaf, built with its width along x; rotate for z-axis doors. size = [w, h, t] */
/** window: a vision panel in the middle (see into the next room) or, without one, a solid riveted plate. sealed: the plate
 *  reaches both edges; otherwise there's a slot down each side that shows the next room */
export function buildDoorLeaf(mats: M, w: number, h: number, t: number, window = true, sealed = false) {
  const g = new THREE.Group(), k = new Kit(), c = 0.18, hw = w / 2, hh = h / 2;
  // lower and upper slabs with cut corners
  k.add(mats.hullDark, front([[-hw, -hh + c], [-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, -0.5], [-hw, -0.5]], t, 0.03));
  k.add(mats.hullDark, front([[-hw, 0.7], [hw, 0.7], [hw, hh - c], [hw - c, hh], [-hw + c, hh], [-hw, hh - c]], t, 0.03));
  // proud steel ribs, window frame, centre seam, hinge blocks
  for (const y of [-1.25, 1.2]) k.add(mats.steel, at(cbox(w - 0.3, 0.14, t + 0.06, 0.02), 0, y, 0));
  k.add(mats.steel, at(cbox(w * 0.9, 0.1, t + 0.04, 0.02), 0, -0.52, 0), at(cbox(w * 0.9, 0.1, t + 0.04, 0.02), 0, 0.72, 0));
  for (const x of [-hw * 0.9 + 0.05, hw * 0.9 - 0.05]) k.add(mats.steel, at(cbox(0.1, 1.3, t + 0.04, 0.02), x, 0.1, 0));
  k.add(mats.robotDark, at(cbox(0.05, h - 0.1, t + 0.02, 0.01), 0, 0, 0));
  for (const x of [-hw + 0.25, hw - 0.25]) for (const y of [-1.25, 1.2]) k.add(mats.robotDark, at(cyl(0.07, t + 0.1, 10), x, y, 0, Math.PI / 2));
  if (!window) {
    // solid: the mid section is plate too, with a recessed panel, a rivet line and a pull bar
    k.add(mats.hullDark, at(cbox(w * (sealed ? 0.99 : 0.86), 1.22, t * 0.7, 0.01), 0, 0.1, 0));
    k.add(mats.steel, at(cbox(w * 0.6, 0.86, t + 0.02, 0.02), 0, 0.1, 0));
    k.add(mats.hullDark, at(cbox(w * 0.52, 0.74, t + 0.04, 0.015), 0, 0.1, 0));
    for (let x = -w * 0.38; x <= w * 0.38 + 1e-3; x += w * 0.095) for (const y of [-0.42, 0.62]) k.add(mats.robotDark, at(cyl(0.018, t + 0.08, 6), x, y, 0, Math.PI / 2));
    for (const z of [-1, 1]) k.add(mats.steel, at(cbox(0.6, 0.05, 0.05, 0.012), 0, -0.25, z * (t / 2 + 0.06)));
  }
  k.into(g);
  if (window) { const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 1.1, t * 0.4), mats.glass); win.position.y = 0.1; g.add(win); }
  const stripe = new THREE.Mesh(cbox(w - 0.4, 0.26, t + 0.02, 0.01), mats.hazard); stripe.position.y = -hh + 0.32; g.add(stripe);
  return g;
}

export function buildCanister(mats: M, glow: THREE.Material) {
  const g = new THREE.Group(), k = new Kit();
  k.add(mats.pipe, lathe([[0.25, 0], [0.3, 0.02], [0.3, 0.08], [0.32, 0.1], [0.32, 0.98], [0.3, 1.03], [0.23, 1.09], [0.18, 1.11]], 24));
  k.add(mats.steel, lathe([[0.33, 0.08], [0.345, 0.1], [0.345, 0.16], [0.33, 0.18]], 24), lathe([[0.33, 0.9], [0.345, 0.92], [0.345, 0.98], [0.33, 1.0]], 24));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; k.add(mats.steel, at(cbox(0.04, 0.72, 0.03, 0.008), Math.cos(a) * 0.33, 0.54, Math.sin(a) * 0.33, 0, -a)); }
  // valve: neck, body, handwheel with spokes
  k.add(mats.steel, at(cyl(0.06, 0.12, 12), 0, 1.15, 0), at(cbox(0.14, 0.08, 0.1, 0.015), 0, 1.22, 0));
  k.add(mats.hazard, at(torus(0.12, 0.016, 6, 20), 0, 1.3, 0, Math.PI / 2));
  k.add(mats.steel, at(cbox(0.24, 0.015, 0.02, 0.004), 0, 1.3, 0), at(cbox(0.02, 0.015, 0.24, 0.004), 0, 1.3, 0), at(cyl(0.02, 0.08, 8), 0, 1.27, 0));
  k.add(mats.hazard, at(cbox(0.28, 0.18, 0.02, 0.005), 0, 0.53, -0.3).rotateY(0));
  k.into(g);
  const b = new Kit();
  for (const y of [0.35, 0.7]) b.add(glow, at(cyl(0.335, 0.1, 24), 0, y, 0));
  b.into(g);
  return g;
}

/** The plant decks' coolant cylinder: bright blue, so it reads as the thing to shoot from across a room. Same body as
 * `buildCanister`, whose collider it shares: a pressed cylinder in a bolted foot ring, a guarded valve, rime where the cold
 * sits, and the same lit bands. */
export function buildColdCanister(mats: M, glow: THREE.Material) {
  const g = new THREE.Group(), k = new Kit(), base = mats.steel as THREE.MeshStandardMaterial;
  const blue = base.clone(); blue.map = null; blue.color.setHex(0x1a7fe0); blue.metalness = 0.18; blue.roughness = 0.62; blue.emissive.setHex(0x0b4fa8); blue.emissiveIntensity = 0.34; blue.emissiveMap = null;
  const rime = base.clone(); rime.map = null; rime.color.setHex(0xd3e6ef); rime.metalness = 0; rime.roughness = 0.95;
  k.add(blue, lathe([[0.27, 0.07], [0.3, 0.1], [0.3, 0.3], [0.306, 0.31], [0.306, 0.33], [0.3, 0.34], [0.3, 0.74], [0.306, 0.75], [0.306, 0.77], [0.3, 0.78], [0.3, 0.88], [0.285, 0.95], [0.24, 1.01], [0.17, 1.05], [0.1, 1.065], [0.08, 1.07]], 32));
  k.add(mats.robotDark, lathe([[0.25, 0], [0.32, 0], [0.32, 0.09], [0.3, 0.11], [0.29, 0.11]], 32));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.add(mats.steel, at(cyl(0.014, 0.02, 6), Math.cos(a) * 0.322, 0.05, Math.sin(a) * 0.322, Math.PI / 2, Math.PI / 2 - a)); }
  // Rime: a ragged cap on the shoulder and a collar above the foot.
  const crust = (y: number, r: number, h: number, seed: number) => { const c = cyl(r, h, 40, r * 0.985), v = c.getAttribute('position'); for (let i = 0; i < v.count; i++) { const a = Math.atan2(v.getZ(i), v.getX(i)); v.setY(i, v.getY(i) * (0.62 + 0.38 * Math.sin(a * 5 + seed) * Math.sin(a * 11 + seed * 2))); } c.computeVertexNormals(); return at(c, 0, y, 0); };
  k.add(rime, crust(0.16, 0.304, 0.09, 1), lathe([[0.292, 0.93], [0.25, 1.012], [0.175, 1.06], [0.1, 1.075]], 32));
  // Valve under a guard ring on three posts.
  k.add(mats.steel, at(cyl(0.075, 0.05, 6), 0, 1.09, 0), at(cyl(0.045, 0.12, 14), 0, 1.16, 0), at(cyl(0.028, 0.16, 10), 0.09, 1.16, 0, 0, 0, Math.PI / 2), at(torus(0.17, 0.014, 8, 28), 0, 1.26, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; k.add(mats.steel, rod([Math.cos(a) * 0.17, 1.03, Math.sin(a) * 0.17], [Math.cos(a) * 0.17, 1.26, Math.sin(a) * 0.17], 0.011, 8)); }
  k.add(mats.hazard, at(torus(0.075, 0.014, 8, 22), 0, 1.23, 0, Math.PI / 2));
  k.add(rime, at(cbox(0.3, 0.14, 0.008, 0.003), 0, 0.55, -0.299), at(cbox(0.3, 0.14, 0.008, 0.003), 0, 0.55, 0.299));
  k.into(g);
  const b = new Kit();
  for (const y of [0.41, 0.68]) b.add(glow, at(cyl(0.306, 0.035, 32), 0, y, 0));
  b.into(g);
  return g;
}

/** surgical lamp housing (the emissive lens is the caller's mesh) */
export function buildLampHousing(mats: M) {
  const k = new Kit();
  k.add(mats.steel, lathe([[0.78, -0.12], [0.8, -0.06], [0.7, 0.12], [0.4, 0.22], [0.12, 0.26], [0.1, 0.26]], 28));
  k.add(mats.robotDark, at(torus(0.66, 0.035, 6, 28), 0, -0.12, 0, Math.PI / 2), at(cyl(0.08, 1.2, 10), 0, 0.85, 0));
  const g = new THREE.Group(); k.into(g); return g;
}
