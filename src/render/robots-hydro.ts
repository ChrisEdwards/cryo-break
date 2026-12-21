// Hydroponics' own machines, built from the shape kit like render/robots.ts. Forward = -z.
//   Eel         a pipe-inspection snake: a head with a three-petal cutter jaw, ten jointed links, a bladed tail. Every other
//               link is a drive module with three sprung wheel arms at 120°, the way real in-pipe robots brace on a bore.
//   Pollinator  a palm-sized four-rotor drone with a pollen hopper for an abdomen. Drawn instanced (game/pollinators.ts).
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { at, cbox, cyl, latheZ, norm, prof, rod, SkinKit, sphere, torus, Kit, type P2 } from './models';
import type { RobotMats } from './robots';
import { EE, PO } from './robots-hydro-skin';
import { measuring, P } from './skin/model';
import type { SkinSpec } from './skin';

type G = THREE.BufferGeometry;
const S = <T extends G>(g: T, s: [number, number, number]) => at(g, 0, 0, 0, 0, 0, 0, s);

/** A curved plate: a closed [radius, forward] section swept part of the way round the body, with its cut ends capped.
 *  phi is measured from the top toward the robot's right. */
export function scale(section: P2[], phi: number, width: number, seg = 9): G {
  const from = phi - width / 2, zs = section.map((p) => p[1]), z0 = Math.min(...zs), span = Math.max(...zs) - z0;
  const flat = section.map(([r, z]) => new THREE.Vector2(r, z));
  const pos: number[] = [], uv: number[] = [];
  const put = (r: number, z: number, t: number) => { const a = from + t * width; pos.push(r * Math.sin(a), r * Math.cos(a), -z); uv.push(t, (z - z0) / span); };
  // the section runs clockwise as authored (out over the top, back underneath): walls wind to face outward
  const area = THREE.ShapeUtils.area(flat), pts = area > 0 ? [...section].reverse() : section;
  for (let i = 0; i < pts.length; i++) {
    const [r0, a0] = pts[i]!, [r1, a1] = pts[(i + 1) % pts.length]!;
    for (let k = 0; k < seg; k++) {
      const t0 = k / seg, t1 = (k + 1) / seg;
      put(r0, a0, t0); put(r1, a1, t0); put(r1, a1, t1); put(r0, a0, t0); put(r1, a1, t1); put(r0, a0, t1);
    }
  }
  for (const face of THREE.ShapeUtils.triangulateShape(flat, [])) for (const end of [0, 1]) {
    const f = face.map((i) => section[i]!), cw = (f[1]![0] - f[0]![0]) * (f[2]![1] - f[0]![1]) - (f[1]![1] - f[0]![1]) * (f[2]![0] - f[0]![0]) < 0;
    for (const v of cw === (end === 1) ? f : [...f].reverse()) {
      put(v[0], v[1], end);
      // the cut edge borrows the art beside it, laid flat, rather than one stretched column
      const inset = (Math.max(...section.map((q) => q[0])) - v[0]) / (Math.max(...section.map((q) => q[0])) * width);
      uv[uv.length - 2] = end ? 1 - inset : inset;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return norm(toCreasedNormals(g, 0.6), 1);
}
/** a plate and its skin. The art is laid out flat: width along the robot, height round it, the right way up seen from
 *  that side. `nose`: laid out nose-up instead */
function plate(section: P2[], phi: number, width: number, s: SkinSpec, seg = 9, nose = false): G {
  const g = scale(section, phi, width, seg), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const R = Math.max(...section.map((p) => p[0])), zs = section.map((p) => p[1]), L = Math.max(...zs) - Math.min(...zs);
  if (!nose) for (let i = 0; i < uv.count; i++) { const t = uv.getX(i), z = uv.getY(i); if (phi < -0.01) uv.setXY(i, 1 - z, t); else uv.setXY(i, z, 1 - t); }
  return P(g, { ...s, map: 'native', native: nose ? [R * width, L] : [L, R * width] });
}

// ------------------------------------------------------------------ THE EEL
export const EEL = {
  links: 11,
  /** joint to joint */
  pitch: 0.46,
  /** height of the body's axis over the floor it runs on */
  ride: 0.3,
  wheel: 0.088, arm: 0.3, armRoot: 0.165,
};
/** how thick each link is, nose to tail */
export const eelGirth = (i: number) => (i === 0 ? 1.02 : [0, 0.86, 0.94, 1, 1.05, 1.07, 1.05, 1, 0.92, 0.82, 0.68][i] ?? 0.68);
const wrapPhi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const isDrive = (i: number) => i % 2 === 1 && i < EEL.links - 1;

export interface EelRig {
  links: THREE.Object3D[];
  jaws: THREE.Object3D[];
  cutter: THREE.Object3D;
  arms: { link: number; phi: number; arm: THREE.Object3D; wheel: THREE.Object3D }[];
  /** the middle of the lens: shots leave from here */
  lens: THREE.Object3D;
}

/** the scale's section: a rolled front edge, a proud spine, and a flared skirt that covers the next one's front */
const SECTION = (s: number): P2[] => [
  [0.218 * s, -0.205], [0.262 * s, -0.215], [0.272 * s, -0.19], [0.252 * s, -0.12], [0.256 * s, 0.05], [0.246 * s, 0.13], [0.222 * s, 0.17], [0.198 * s, 0.17], [0.212 * s, 0.05], [0.21 * s, -0.12],
];
const rodP = (a: [number, number, number], b: [number, number, number], r: number, seg: number, s: SkinSpec) => P(rod(a, b, r, seg), s);

export function buildEel(root: THREE.Object3D, m: RobotMats): EelRig {
  const k = new SkinKit(), links: THREE.Bone[] = [], arms: EelRig['arms'] = [];
  for (let i = 0; i < EEL.links; i++) { const b = k.bone(root, 0, 0, i * EEL.pitch); b.name = `eel-link-${i}`; b.userData.link = i; links.push(b); }
  const third = (Math.PI * 2) / 3, polar = (phi: number, r: number, z: number): [number, number, number] => [Math.sin(phi) * r, Math.cos(phi) * r, z];

  for (let i = 1; i < EEL.links - 1; i++) {
    const b = links[i]!, s = eelGirth(i), drive = isDrive(i);
    k.add(m.dark, b, P(latheZ([[0, -0.2], [0.15, -0.2], [0.17, -0.12], [0.15, -0.06], [0.17, 0], [0.15, 0.06], [0.17, 0.12], [0.15, 0.18], [0, 0.18]], 16), EE.core()));
    for (const z of [-0.155, 0.155]) k.add(m.steel, b, at(P(latheZ([[0.15, -0.014], [0.205, -0.014], [0.205, 0.014], [0.15, 0.014]], 20), EE.ring('eelRing')), 0, 0, z));
    // drive links leave slots at the top and lower sides for their wheels. The ones between close them
    for (let j = 0; j < 3; j++) {
      const phi = j * third + (drive ? Math.PI / 3 : 0);
      k.add(m.armor, b, plate(SECTION(s), wrapPhi(phi), drive ? 1.42 : 1.66, EE.scale(i, j, wrapPhi(phi) < -0.01, drive)));
    }
    if (drive) {
      for (let j = 0; j < 3; j++) k.add(m.armor, b, plate([[0.225 * s, 0.135], [0.268 * s, 0.135], [0.272 * s, 0.15], [0.262 * s, 0.186], [0.225 * s, 0.186]], j * third + Math.PI / 3, 1.38, EE.collar(`eelCollar${i}`), 8, true));
      for (let j = 0; j < 3; j++) {
        const phi = j * third;
        // the arm hinges at the back of its slot and swings out, wheel leading
        const mount = k.bone(b); mount.rotation.z = -phi; mount.userData.link = i;
        const arm = k.bone(mount, 0, EEL.armRoot, 0.12); arm.userData.link = i;
        const L = EEL.arm;
        for (const x of [-0.05, 0.05]) k.add(m.steel, arm, at(P(cbox(0.018, 0.045, L, 0.007), EE.arm()), x, 0, -L / 2));
        k.add(m.armor, arm, at(P(cbox(0.075, 0.03, 0.13, 0.009), EE.armCover()), 0, 0.026, -0.085));
        k.add(m.steel, arm, rodP([-0.075, 0, 0], [0.075, 0, 0], 0.026, 12, { ...EE.ring('eelPin'), axis: new THREE.Vector3(1, 0, 0) }), rodP([0, -0.022, -0.03], [0, -0.014, -0.17], 0.013, 12, EE.hose('eelSpring')));
        const wheel = k.bone(arm, 0, 0, -L); wheel.userData.link = i;
        const R = EEL.wheel;
        k.add(m.rubber, wheel, P(norm(new THREE.LatheGeometry([[R * 0.66, -0.034], [R * 0.93, -0.034], [R, -0.018], [R, 0.018], [R * 0.93, 0.034], [R * 0.66, 0.034]].map(([r, y]) => new THREE.Vector2(r, y)), 18)), EE.tire()).rotateZ(Math.PI / 2));
        k.add(m.steel, wheel, P(cyl(R * 0.68, 0.052, 14), EE.hub()).rotateZ(Math.PI / 2));
        for (let n = 0; n < 5; n++) k.add(m.steel, wheel, at(P(cyl(0.008, 0.06, 6), EE.clamp()), 0, Math.cos(n * 1.2566) * R * 0.45, Math.sin(n * 1.2566) * R * 0.45, 0, 0, Math.PI / 2));
        arms.push({ link: i, phi, arm, wheel });
      }
    } else {
      // a crest along the back: with the drive links' wheels between, it reads as a spine
      k.add(m.armor, b, at(P(prof([[0.13, 0], [-0.16, 0], [-0.235, 0.105 * s], [-0.15, 0.1 * s], [-0.03, 0.045]], 0.026, 0.006), EE.fin(i)), 0, 0.247 * s, 0));
      k.add(m.steel, b, at(P(cbox(0.07, 0.018, 0.3, 0.007), EE.keel()), 0, -0.262 * s, -0.01));
    }
    // service lines along the flanks, clipped down
    for (const side of [-1, 1]) for (const [phi, r] of [[2.02, 0.009], [2.13, 0.012]] as const) {
      const rad = 0.24 * s;
      k.add(m.rubber, b, rodP(polar(side * phi, rad, -0.2), polar(side * phi, rad, 0.2), r, 11, EE.hose(`eelHose${r}`)));
    }
  }

  // ---- the joints: one ribbed rubber boot between each pair of links, stretched and bent by both
  const boots: G[] = [], N = 26, RIBS = 6;
  for (let i = 0; i < EEL.links - 1; i++) {
    const pts: P2[] = [];
    for (let r = 0; r <= RIBS; r++) { const z = -0.115 + (0.23 * r) / RIBS; pts.push([0.168, z]); if (r < RIBS) pts.push([0.2, z + 0.23 / RIBS / 2]); }
    const g = P(latheZ(pts, N), EE.bellows());
    const c = g.getAttribute('position').count, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4), p = g.getAttribute('position');
    const thick = Math.min(1, (eelGirth(i) + eelGirth(i + 1)) / 2);
    for (let v = 0; v < c; v++) {
      const w = THREE.MathUtils.smoothstep(p.getZ(v), -0.115, 0.115);
      // three vertices of a triangle share their first bone, so a torn-off joint splits cleanly (splitSkinned)
      si[v * 4] = i; si[v * 4 + 1] = i + 1; sw[v * 4] = 1 - w; sw[v * 4 + 1] = w;
    }
    g.scale(thick, thick, 1).translate(0, 0, (i + 0.5) * EEL.pitch);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    boots.push(g);
  }

  // ---- the head
  const head = links[0]!;
  k.add(m.dark, head, P(latheZ([[0, -0.21], [0.17, -0.21], [0.2, -0.16], [0.19, -0.1], [0, -0.1]], 20), { ...EE.core(), share: undefined }));
  k.add(m.armor, head, P(latheZ([[0.17, -0.185], [0.225, -0.19], [0.262, -0.15], [0.29, -0.06], [0.302, 0.04], [0.3, 0.1], [0.27, 0.125], [0.24, 0.125]], 30), EE.skull()));
  k.add(m.dark, head, at(P(latheZ([[0, -0.03], [0.245, -0.03], [0.245, 0], [0, 0.0]], 24), EE.maw()), 0, 0, -0.085));
  for (const s of [-1, 1]) {
    k.add(m.dark, head, at(P(prof([[-0.17, -0.045], [0.08, -0.05], [0.13, 0], [0.08, 0.05], [-0.13, 0.055]], 0.075, 0.014), EE.pod(s)), s * 0.305, 0.055, 0.02, 0, 0, s * -0.25));
    k.add(m.eye, head, at(cbox(0.012, 0.022, 0.14, 0.005), s * 0.347, 0.062, 0.0, 0, 0, s * -0.25), at(sphere(0.022, 10, 8), s * 0.305, 0.055, -0.115));
  }
  // a swept crest and the aerial it hides
  k.add(m.armor, head, at(P(prof([[0.06, 0], [-0.17, 0], [-0.3, 0.13], [-0.19, 0.125], [-0.02, 0.05]], 0.03, 0.007), EE.fin(0)), 0, 0.285, 0.03));
  // the lens in its barrel, and the lamp ring round it
  k.add(m.steel, head, P(latheZ([[0.085, 0.08], [0.112, 0.08], [0.115, 0.2], [0.098, 0.215], [0.085, 0.2]], 22), EE.barrel()));
  k.add(m.eye, head, at(S(sphere(0.086, 20, 14), [1, 1, 0.55]), 0, 0, -0.185));
  for (let n = 0; n < 12; n++) k.add(m.eye, head, at(sphere(0.0135, 7, 5), Math.cos((n / 12) * Math.PI * 2) * 0.14, Math.sin((n / 12) * Math.PI * 2) * 0.14, -0.122));
  const cutter = k.bone(head, 0, 0, -0.15); cutter.name = 'eel-cutter'; cutter.userData.link = 0;
  k.add(m.steel, cutter, P(torus(0.19, 0.017, 7, 30), EE.cutter()));
  for (let n = 0; n < 9; n++) { const a = (n / 9) * Math.PI * 2; k.add(m.steel, cutter, at(P(prof([[0, -0.016], [0.062, 0.004], [0.052, 0.022], [0, 0.02]], 0.022, 0.003), { ...EE.tooth(), share: 'eelBit' }), 0, 0, 0).rotateZ(0.4).translate(0.19, 0, 0).rotateZ(a)); }
  // three petals close into a nose cone, and open like a flower
  const jaws: THREE.Bone[] = [], HINGE = 0.262, HZ = -0.115;
  for (let j = 0; j < 3; j++) {
    const mount = k.bone(head); mount.rotation.z = -j * third; mount.userData.link = 0;
    const jaw = k.bone(mount, 0, HINGE, HZ); jaw.name = `eel-jaw-${j}`; jaw.userData.link = 0;
    const toHinge = (g: G) => g.translate(0, -HINGE, -HZ);
    const outer: P2[] = [[0.255, 0.125], [0.292, 0.12], [0.298, 0.2], [0.272, 0.31], [0.215, 0.41], [0.13, 0.49], [0.045, 0.53], [0.03, 0.505], [0.11, 0.455], [0.185, 0.385], [0.238, 0.3], [0.262, 0.2]];
    k.add(m.armor, jaw, toHinge(plate(outer, 0, 1.92, EE.petal(j), 14, true)));
    k.add(m.dark, jaw, toHinge(plate([[0.225, 0.16], [0.255, 0.16], [0.23, 0.3], [0.178, 0.38], [0.11, 0.44], [0.09, 0.425], [0.155, 0.36], [0.2, 0.28]], 0, 1.7, EE.gum(), 10, true)));
    k.add(m.steel, jaw, at(P(cbox(0.16, 0.05, 0.06, 0.014), EE.jawMotor()), 0, 0.012, 0.012), at(P(rod([-0.115, 0, 0], [0.115, 0, 0], 0.02, 12), { ...EE.ring('eelJawPin'), axis: new THREE.Vector3(1, 0, 0) }), 0, 0, 0));
    // teeth down both cutting edges, raked back toward the throat
    for (const side of [-1, 1]) for (let n = 0; n < 5; n++) {
      const t = n / 4, z = -(0.23 + t * 0.235), r = [0.247, 0.232, 0.2, 0.158, 0.105][n]!, phi = side * 0.9;
      const g = P(S(cyl(0.017, 0.062, 5, 0.002), [1, 1, 0.7]), EE.tooth());
      g.rotateX(Math.PI - 0.5).translate(0, r - 0.028, z).rotateZ(-phi);
      k.add(m.steel, jaw, toHinge(g));
    }
    jaws.push(jaw);
  }

  // ---- the tail: a taper, two blades, and the gland its tether used to run through
  const tail = links[EEL.links - 1]!;
  k.add(m.armor, tail, P(latheZ([[0, -0.36], [0.045, -0.35], [0.07, -0.22], [0.115, -0.08], [0.165, 0.06], [0.175, 0.15], [0.15, 0.17], [0, 0.17]], 18), EE.tail()));
  for (const s of [-1, 1]) k.add(m.armor, tail, at(P(prof([[0.05, 0.1], [-0.12, 0.07], [-0.44, 0.23], [-0.4, 0.13], [-0.3, 0.03]], 0.02, 0.005), EE.fin(90 + s)), 0, 0, 0, 0, 0, s > 0 ? 0 : Math.PI));
  k.add(m.steel, tail, at(P(latheZ([[0, -0.03], [0.04, -0.03], [0.046, 0.02], [0, 0.02]], 12), { ...EE.ring('eelGland') }), 0, 0, 0.36));
  k.add(m.eye, tail, at(sphere(0.026, 10, 8), 0, 0, 0.395));

  const cache = measuring() ? undefined : 'eel';
  for (const mesh of k.into(root, cache)) mesh.frustumCulled = false;
  if (!measuring()) {
    BOOTS ??= mergeGeometries(boots)!;
    BOOTS.computeBoundingSphere(); BOOTS.computeBoundingBox();
    const boot = new THREE.SkinnedMesh(BOOTS, m.rubber);
    boot.name = 'eel-boots'; boot.frustumCulled = false;
    root.add(boot); boot.bind(new THREE.Skeleton(links), new THREE.Matrix4());
  } else new Kit().add(m.rubber, ...boots.map((g) => { g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; })).into(root);
  const lens = new THREE.Object3D(); lens.position.set(0, 0, -0.24); head.add(lens);
  return { links, jaws, cutter, arms, lens };
}
let BOOTS: G | null = null;

/** the light strips one link wears: a pair along the upper flanks. One instanced mesh per Eel, a colour per link */
export function eelLights(): G {
  const gs: G[] = [];
  for (const side of [-1, 1]) {
    const phi = side * 1.045, r = 0.262;
    gs.push(at(cbox(0.024, 0.014, 0.2, 0.006), Math.sin(phi) * r, Math.cos(phi) * r, -0.03, 0, 0, -phi), at(cbox(0.012, 0.012, 0.05, 0.005), Math.sin(phi) * r, Math.cos(phi) * r, 0.115, 0, 0, -phi));
  }
  return mergeGeometries(gs.map((g) => norm(g, 1)))!;
}

// ------------------------------------------------------------------ THE POLLINATOR
/** rotor hubs, x y z. The two in front sit a little wider */
export const POLLEN_HUBS: [number, number, number][] = [[-0.105, 0.032, -0.07], [0.105, 0.032, -0.07], [-0.095, 0.036, 0.075], [0.095, 0.036, 0.075]];
export const POLLEN_ROTOR = 0.066;
/** one drone, about 0.35 m across its rotors. Everything lands in a single mesh when every material is the same one */
export function buildPollinator(root: THREE.Object3D, m: RobotMats) {
  const k = new Kit();
  k.add(m.armor, P(S(latheZ([[0, -0.03], [0.034, -0.026], [0.047, 0], [0.043, 0.03], [0.026, 0.05], [0, 0.054]], 12), [1.05, 0.95, 1]), PO.thorax()));
  k.add(m.armor, at(P(latheZ([[0, -0.115], [0.014, -0.105], [0.034, -0.07], [0.043, -0.03], [0.038, 0.005], [0.02, 0.022], [0, 0.022]], 12), PO.abdomen()), 0, -0.012, 0.055, -0.22));
  k.add(m.dark, at(P(latheZ([[0, -0.02], [0.026, -0.016], [0.031, 0.004], [0.02, 0.024], [0, 0.028]], 12), PO.head()), 0, 0.002, -0.062));
  // Everything in `rubber` is too fine to see from across a room, and is left off there (PollenRenderer).
  // the brush: charged bristles that carried the pollen
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; k.add(m.rubber, at(P(cyl(0.0046, 0.034, 3, 0.001), PO.brush()), 0, 0.05, 0).rotateX(0.35).rotateZ(a).translate(0, 0, 0.004)); }
  for (const [x, y, z] of POLLEN_HUBS) {
    k.add(m.dark, P(rod([x * 0.25, 0.012, z * 0.3], [x * 0.94, y - 0.012, z * 0.94], 0.0055, 5), PO.arm()));
    k.add(m.rubber, at(P(torus(POLLEN_ROTOR + 0.007, 0.0054, 3, 12).rotateX(Math.PI / 2), PO.duct()), x, y, z));
    k.add(m.rubber, at(P(cyl(0.011, 0.024, 5, 0.007), PO.motor()), x, y - 0.006, z));
  }
  // the sting it was never meant to have: a pollination probe, run hot
  k.add(m.steel, P(rod([0, -0.012, -0.075], [0, -0.026, -0.158], 0.0036, 5), PO.probe()));
  for (const s of [-1, 1]) {
    k.add(m.rubber, P(rod([s * 0.012, 0.022, -0.072], [s * 0.036, 0.058, -0.128], 0.0022, 4), PO.leg()));
    for (const z of [-0.02, 0.02]) k.add(m.rubber, P(rod([s * 0.03, -0.028, z], [s * 0.048, -0.072, z * 1.9], 0.003, 4), PO.leg()));
  }
  k.into(root);
}
/** what glows: two compound eyes, and the lit windows of the hopper */
export function pollinatorLights(): G {
  const gs: G[] = [at(sphere(0.0048, 4, 3), 0, -0.026, -0.158), at(sphere(0.0064, 4, 3), 0, 0.022, -0.085)];
  for (const s of [-1, 1]) gs.push(at(S(sphere(0.0128, 7, 4), [0.55, 0.62, 1.15]), s * 0.0215, 0.006, -0.078, 0.35, 0, s * 0.5));
  for (const [z, r] of [[-0.018, 0.0445], [-0.05, 0.0425]] as const) gs.push(at(latheZ([[r, z - 0.005], [r, z + 0.005]], 12), 0, -0.012, 0.055, -0.22));
  return mergeGeometries(gs.map((g) => norm(g, 1)))!;
}
/** four discs, uv = blade radius and angle for the rotor shader */
export function pollinatorRotors(): G {
  const gs = POLLEN_HUBS.map(([x, y, z], i) => {
    const g = new THREE.CircleGeometry(POLLEN_ROTOR, 14).toNonIndexed(), p = g.getAttribute('position'), uv = new Float32Array(p.count * 2);
    for (let v = 0; v < p.count; v++) { uv[v * 2] = p.getX(v) / POLLEN_ROTOR * (i % 3 ? 1 : -1); uv[v * 2 + 1] = p.getY(v) / POLLEN_ROTOR; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g.rotateX(-Math.PI / 2).translate(x, y + 0.004, z);
  });
  return mergeGeometries(gs)!;
}
