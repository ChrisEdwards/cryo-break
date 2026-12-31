// The Harvester: Hydroponics' four-armed crop robot (reference-images/hydroponics/HV1, HV2). Forward = -z, up = +y.
//   A broad low chest of pressed sage cowls round a drive hub, with a rack of nursery trays on its back. Four long arms:
//   a bearing in a yoke, a cut-out box beam with a ram, a motor drum at the elbow, a forearm that telescopes so its
//   length is real at any reach, and a three-fingered hook that closes on a 12 cm rail. The front wrists carry blades.
// game/harvester-body.ts poses it.
import * as THREE from 'three';
import { at, cbox, cyl, front, latheZ, norm, prof, rod, SkinKit, sphere, type P2, type P3 } from './models';
import type { RobotMats } from './robots';
import { HV } from './robots-harvester-skin';
import { P } from './skin/model';
import type { SkinSpec } from './skin';

type G = THREE.BufferGeometry;

export const HARVESTER = {
  /** the chest's middle over the root */
  center: 0.65,
  /** from the chest's middle to a shoulder: out, up, fore or aft */
  shoulder: [0.5, 0.13, 0.31] as const,
  /** shoulder to elbow, and elbow to wrist drawn in and run out */
  upper: 1.1, fore: [1.0, 1.9] as const,
  /** wrist to the middle of what the hand holds, and from there to the outside of its closed fingers */
  wrist: 0.27, knuckle: 0.115,
  /** half the rail it was made for */
  rail: [0.06, 0.055] as const,
};

/** What the lamps see of it: plain boxes and bars on the same bones, drawn only into their shadow maps. */
export const HARVESTER_SHADE = new THREE.MeshStandardMaterial({ colorWrite: false, depthWrite: false });

export interface HarvesterArm {
  side: 1 | -1; fore: 1 | -1;
  upper: THREE.Bone; lower: THREE.Bone; tube: THREE.Bone; hand: THREE.Bone;
  /** open by turning about z: out is positive on the hand's +x side */
  fingers: { bone: THREE.Bone; out: 1 | -1 }[];
  /** the front pair's: rotation.z is PI folded back along the arm, 0 pointing past the fingers */
  blade?: THREE.Bone;
}
export interface HarvesterRig { torso: THREE.Bone; optic: THREE.Bone; rack: THREE.Bone; arms: HarvesterArm[] }

/** A plate cut to an outline in y and z, `t` thick across x, with holes through it. */
function cutPlate(outline: P2[], holes: P2[][], t: number): G {
  const s = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  const c = 0.004, g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: 1, curveSegments: 4 });
  return norm(g.translate(0, 0, -(t - 2 * c) / 2).rotateY(-Math.PI / 2));
}
/** a slot with cut corners: middle, half width, half height */
const slot = (z: number, y: number, w: number, h: number): P2[] => { const k = Math.min(w, h) * 0.55; return [[z - w + k, y - h], [z + w - k, y - h], [z + w, y - h + k], [z + w, y + h - k], [z + w - k, y + h], [z - w + k, y + h], [z - w, y + h - k], [z - w, y - h + k]]; };
const flip = (pts: P2[]): P2[] => pts.map(([x, y]): P2 => [-x, y]).reverse();
/** a bent tube through its points */
const bent = (pts: P3[], r: number, s: SkinSpec, seg = 7, steps = 12) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), L = curve.getLength();
  return P(norm(new THREE.TubeGeometry(curve, steps, r, seg), 1), { ...s, map: 'native', native: [L, Math.PI * 2 * r] });
};
const turnX = (g: G) => g.rotateZ(Math.PI / 2);

export function buildHarvester(root: THREE.Object3D, m: RobotMats): HarvesterRig {
  const k = new SkinKit(), C = HARVESTER.center, [sx, sy, sz] = HARVESTER.shoulder;
  const torso = k.bone(root), on = (mat: THREE.Material, g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => k.add(mat, torso, at(g, x, C + y, z, rx, ry, rz));

  // ---- the chest: a dark frame, a pressed cowl front and back, side hatches between, a skid plate under it all
  on(m.dark, P(cbox(1.02, 0.36, 0.86, 0.03), HV.frame()), 0, -0.07);
  const face: P2[] = [[-0.7, -0.18], [-0.62, -0.26], [0.62, -0.26], [0.7, -0.18], [0.7, 0.05], [0.62, 0.11], [0.34, 0.11], [0.2, 0.24], [-0.2, 0.24], [-0.34, 0.11], [-0.62, 0.11], [-0.7, 0.05]];
  const tail: P2[] = [[-0.68, -0.18], [-0.6, -0.25], [0.6, -0.25], [0.68, -0.18], [0.68, 0.04], [0.6, 0.1], [-0.6, 0.1], [-0.68, 0.04]];
  on(m.armor, P(front(face, 0.3, 0.018), HV.face()), 0, 0, -0.38);
  on(m.armor, P(front(tail, 0.3, 0.018), HV.tail()), 0, 0, 0.38);
  // a folded lip round the front, so the face is a door and not a block
  on(m.armor, P(front([[-0.655, -0.165], [-0.6, -0.22], [-0.29, -0.22], [-0.29, 0.07], [-0.6, 0.07], [-0.655, 0.03]], 0.026, 0.007), HV.door(1)), 0, 0, -0.538);
  on(m.armor, P(front([[0.655, 0.03], [0.6, 0.07], [0.29, 0.07], [0.29, -0.22], [0.6, -0.22], [0.655, -0.165]], 0.026, 0.007), HV.door(-1)), 0, 0, -0.538);
  for (const s of [-1, 1] as const) {
    on(m.armor, P(cbox(0.1, 0.26, 0.4, 0.014), HV.hatch(s)), s * 0.605, -0.1);
    on(m.steel, P(rod([0, 0, -0.13], [0, 0, 0.13], 0.011, 7), HV.rail('hvHatchGrip', new THREE.Vector3(0, 0, 1))), s * 0.69, -0.05);
    for (const z of [-0.12, 0.12]) on(m.steel, P(cbox(0.05, 0.022, 0.022, 0.004), HV.zinc('hvHatchFoot')), s * 0.67, -0.05, z);
    // grab rail under each front door, and the latch that holds it
    on(m.steel, bent([[s * 0.24, -0.13, -0.545], [s * 0.25, -0.2, -0.6], [s * 0.3, -0.235, -0.612], [s * 0.56, -0.235, -0.612], [s * 0.61, -0.225, -0.6], [s * 0.62, -0.19, -0.545]], 0.014, HV.bar(`hvGrab${s}`)));
    on(m.steel, P(cbox(0.04, 0.12, 0.024, 0.006), HV.latch()), s * 0.31, 0.02, -0.558);
    on(m.steel, P(cbox(0.022, 0.07, 0.022, 0.005), HV.zinc('hvLever')), s * 0.31, 0.012, -0.576);
  }
  on(m.dark, P(front([[-0.62, -0.25], [-0.5, -0.37], [0.5, -0.37], [0.62, -0.25]], 0.92, 0.016), HV.skid()));
  for (const x of [-0.34, 0.34]) on(m.steel, P(cbox(0.07, 0.03, 0.8, 0.008), HV.runner()), x, -0.382);
  // the deck between the cowls: ribs and a pump
  for (let i = 0; i < 4; i++) on(m.dark, P(cbox(0.74, 0.05, 0.026, 0.006), HV.rib()), 0, 0.125, -0.15 + i * 0.1);
  on(m.dark, P(turnX(cyl(0.075, 0.34, 14)), HV.pump()), 0, 0.17, -0.1);

  // ---- the drive hub: a bolted ochre ring, a finned bowl, and one small lens deep in it that turns to look at you
  const Z = -0.53;
  on(m.armor, P(latheZ([[0.185, 0], [0.262, 0], [0.27, 0.012], [0.27, 0.052], [0.258, 0.064], [0.195, 0.064], [0.185, 0.052]], 36), HV.hubRing()), 0, 0, Z);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; on(m.steel, P(cyl(0.0135, 0.016, 6), HV.zinc('hvHubBolt')).rotateX(Math.PI / 2), Math.cos(a) * 0.229, Math.sin(a) * 0.229, Z - 0.07); }
  on(m.dark, P(latheZ([[0, 0.012], [0.105, 0.012], [0.19, 0.05], [0.19, 0.0], [0, 0.0]], 32), HV.bowl()), 0, 0, Z);
  const vane: P2[] = [[0.1, 0], [0.184, 0], [0.184, 0.062], [0.165, 0.092], [0.112, 0.112], [0.1, 0.1]];
  for (let i = 0; i < 20; i++) { const g = P(front(vane, 0.011, 0.003), HV.vane()).rotateX(-Math.PI / 2).rotateZ(i / 20 * Math.PI * 2); on(m.dark, g, 0, 0, Z); }
  const optic = k.bone(torso, 0, C, Z - 0.03);
  k.add(m.dark, optic, P(latheZ([[0, -0.02], [0.096, -0.02], [0.1, 0.03], [0.092, 0.085], [0.066, 0.1], [0.062, 0.078], [0, 0.07]], 26), HV.barrel()));
  k.add(m.steel, optic, P(latheZ([[0.06, 0.09], [0.078, 0.09], [0.08, 0.1], [0.076, 0.108], [0.06, 0.106]], 26), HV.bezel()));
  k.add(m.eye, optic, at(sphere(0.05, 16, 10), 0, 0, -0.056, 0, 0, 0, [1, 1, 0.7]));

  // ---- shoulders: a guard over each, and the fixed half of its bearing
  const guard: P2[] = [[-0.09, -0.15], [0.13, -0.15], [0.15, -0.13], [0.15, 0.03], [0.05, 0.11], [-0.09, 0.11]];
  for (const s of [-1, 1] as const) for (const f of [-1, 1] as const) {
    on(m.armor, P(front(s > 0 ? guard : flip(guard), 0.27, 0.012), HV.guard(s, f)), s * 0.6, 0.1, f * 0.385);
    on(m.dark, P(turnX(cyl(0.135, 0.12, 20)), HV.housing()), s * (sx - 0.17), sy, f * sz);
    on(m.steel, P(turnX(cyl(0.1, 0.018, 18)), HV.cap()), s * (sx - 0.105), sy, f * sz);
    on(m.dark, P(cbox(0.13, 0.12, 0.2, 0.012), HV.saddle()), s * (sx - 0.17), 0.07, f * sz);
  }

  // ---- the rack: a bent rail round two nursery trays, one of them jolted out of line
  const rack = k.bone(torso, 0, C + 0.1, 0.3), R = (mat: THREE.Material, g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => k.add(mat, rack, at(g, x, y, z, rx, ry, rz));
  for (const y of [0.13, 0.31]) R(m.steel, bent([[-0.3, y, -0.2], [-0.33, y, -0.17], [-0.33, y, 0.2], [-0.3, y, 0.23], [0.3, y, 0.23], [0.33, y, 0.2], [0.33, y, -0.17], [0.3, y, -0.2], [-0.3, y, -0.2]], 0.0115, HV.bar(`hvRack${y}`), 5, 28));
  for (const x of [-0.33, 0.33]) for (const z of [-0.14, 0.17]) R(m.steel, P(cyl(0.011, 0.31, 7), HV.rail('hvRackPost')), x, 0.155, z);
  for (const z of [-0.09, 0.11]) R(m.steel, P(cbox(0.66, 0.016, 0.03, 0.004), HV.zinc('hvRackSlat')), 0, 0.13, z);
  for (const [x, ry, rx] of [[-0.157, 0, 0], [0.157, 0.05, 0.035]] as const) {
    const tray = (g: G) => at(g, x, 0.148, 0.015, rx, ry);
    R(m.armor, tray(P(cbox(0.27, 0.014, 0.37, 0.004), HV.trayFloor())));
    for (const s of [-1, 1]) {
      R(m.armor, tray(at(P(cbox(0.012, 0.085, 0.37, 0.004), HV.traySide()), s * 0.139, 0.036, 0, 0, 0, -s * 0.12)));
      R(m.armor, tray(at(P(cbox(0.27, 0.085, 0.012, 0.004), HV.trayEnd()), 0, 0.036, s * 0.184, s * 0.12)));
      R(m.armor, tray(at(P(cbox(0.02, 0.01, 0.4, 0.003), HV.trayLip('hvTrayLipZ')), s * 0.148, 0.08, 0)));
      R(m.armor, tray(at(P(cbox(0.31, 0.01, 0.02, 0.003), HV.trayLip('hvTrayLipX')), 0, 0.08, s * 0.194)));
    }
    for (const z of [-0.09, 0, 0.09]) R(m.armor, tray(at(P(cbox(0.25, 0.04, 0.006, 0.002), HV.trayLip('hvTrayRib')), 0, 0.025, z)));
  }

  // ---- the arms, front pair first
  const arms: HarvesterArm[] = [];
  for (const f of [-1, 1] as const) for (const s of [-1, 1] as const) arms.push(arm(k, root, m, s, f, arms.length));
  k.add(HARVESTER_SHADE, torso, at(cbox(1.3, 0.42, 1.04, 0.1), 0, C - 0.06, 0), at(cbox(0.66, 0.04, 0.44, 0.01), 0, C + 0.26, 0.31));
  for (const a of arms) {
    k.add(HARVESTER_SHADE, a.upper, at(cbox(0.15, HARVESTER.upper, 0.18, 0.02), 0, HARVESTER.upper / 2, 0), at(cyl(0.13, 0.26, 10), 0, HARVESTER.upper, 0, 0, 0, Math.PI / 2));
    k.add(HARVESTER_SHADE, a.lower, at(cyl(0.085, 0.8, 7), 0, 0.42, 0)); k.add(HARVESTER_SHADE, a.tube, at(cyl(0.05, 0.9, 6), 0, -0.45, 0));
    k.add(HARVESTER_SHADE, a.hand, at(cbox(0.2, 0.36, 0.15, 0.03), 0, -0.06, 0));
  }
  for (const mesh of k.into(root)) if (mesh.material === HARVESTER_SHADE) { mesh.name = 'harvester-shade'; mesh.userData.noDebris = true; }
  return { torso, optic, rack, arms };
}

/** One arm. In each of its bones +y runs out along the limb and x is the elbow's axle; the forearm folds toward +z. */
function arm(k: SkinKit, root: THREE.Object3D, m: RobotMats, s: 1 | -1, f: 1 | -1, n: number): HarvesterArm {
  const upper = k.bone(root), lower = k.bone(root), tube = k.bone(root), hand = k.bone(root), U = HARVESTER.upper;
  hand.name = `harvester-grip-${n}`;
  const add = (b: THREE.Bone, mat: THREE.Material, g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => k.add(mat, b, at(g, x, y, z, rx, ry, rz));

  // the shoulder's moving half: a ball in a forked yoke, and the ochre link that drives it
  add(upper, m.steel, P(sphere(0.088, 14, 9), HV.ball()));
  const cheek: P2[] = [[-0.07, -0.06], [-0.035, -0.095], [0.035, -0.095], [0.07, -0.06], [0.095, 0.16], [0.085, 0.27], [-0.085, 0.27], [-0.095, 0.16]];
  for (const x of [-0.098, 0.098]) { add(upper, m.dark, P(cutPlate(cheek, [], 0.026), HV.cheek()), x); add(upper, m.steel, P(turnX(cyl(0.05, 0.018, 12)), HV.cap2()), x * 1.2); }
  add(upper, m.armor, P(prof([[0.05, -0.02], [0.095, 0.03], [0.1, 0.2], [0.05, 0.25], [0.0, 0.2], [0.0, 0.03]], 0.024, 0.006), HV.link()), s * 0.135, 0.02);

  // the beam: two cut plates, a back flange, webs between
  const beam: P2[] = [[-0.098, 0.2], [0.098, 0.2], [0.088, U - 0.16], [0.05, U - 0.09], [-0.05, U - 0.09], [-0.088, U - 0.16]];
  const holes = [0.36, 0.545, 0.73].map((y) => slot(0, y, 0.04, 0.062));
  for (const x of [-0.066, 0.066]) add(upper, m.armor, P(cutPlate(beam, holes, 0.02), HV.beam(x * s > 0 ? 1 : -1, n)), x);
  add(upper, m.armor, P(cbox(0.13, U - 0.4, 0.016, 0.005), HV.flange()), 0, (U + 0.03) / 2, -0.088);
  for (const y of [0.27, 0.452, 0.638, 0.825]) add(upper, m.dark, P(cbox(0.114, 0.018, 0.15, 0.004), HV.web()), 0, y);
  // the ram on the inside of the bend
  add(upper, m.dark, P(cyl(0.033, 0.36, 14), HV.ram()), 0, 0.43, 0.128); add(upper, m.steel, P(cyl(0.0165, 0.36, 10), HV.rodS('hvRamRod')), 0, 0.76, 0.128);
  for (const y of [0.24, 0.94]) add(upper, m.steel, P(turnX(cyl(0.028, 0.09, 10)), HV.pin()), 0, y, 0.118);
  // a hose down the outside, with slack at the elbow
  add(upper, m.rubber, bent([[s * 0.03, 0.1, -0.1], [s * 0.035, 0.3, -0.118], [s * 0.035, 0.62, -0.116], [s * 0.05, 0.88, -0.14], [s * 0.075, 1.02, -0.185], [s * 0.095, U + 0.05, -0.17], [s * 0.1, U + 0.1, -0.11]], 0.0165, HV.hose('hvHoseU', s), 7, 14));
  for (const y of [0.3, 0.62]) add(upper, m.steel, P(cbox(0.06, 0.022, 0.05, 0.005), HV.zinc('hvClip')), s * 0.035, y, -0.112);
  // the elbow: a fat motor drum with cooling ribs
  add(upper, m.dark, P(turnX(cyl(0.118, 0.2, 24)), HV.drum()), 0, U);
  for (const x of [-0.06, -0.02, 0.02, 0.06]) add(upper, m.dark, P(turnX(cyl(0.13, 0.014, 24)), HV.drumRib()), x, U);

  // the forearm: cheeks on the drum's ends, a short box with slots, a collar, the sleeve and its seal
  const fork: P2[] = [[-0.05, -0.09], [0.05, -0.09], [0.1, -0.04], [0.1, 0.05], [0.072, 0.2], [-0.072, 0.2], [-0.1, 0.05], [-0.1, -0.04]];
  for (const x of [-0.12, 0.12]) {
    add(lower, m.dark, P(cutPlate(fork, [], 0.026), HV.fork()), x);
    add(lower, m.steel, P(turnX(cyl(0.086, 0.022, 20)), HV.elbowCap()), x * 1.18);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(lower, m.steel, P(turnX(cyl(0.0095, 0.014, 6)), HV.zinc('hvElbowBolt')), x * 1.32, Math.sin(a) * 0.063, Math.cos(a) * 0.063); }
  }
  const box: P2[] = [[-0.078, 0.14], [0.078, 0.14], [0.07, 0.56], [-0.07, 0.56]];
  for (const x of [-0.077, 0.077]) add(lower, m.armor, P(cutPlate(box, [slot(0, 0.28, 0.03, 0.055), slot(0, 0.43, 0.03, 0.055)], 0.018), HV.foreBox(x * s > 0 ? 1 : -1, n)), x);
  for (const z of [-0.07, 0.07]) add(lower, m.armor, P(cbox(0.15, 0.4, 0.014, 0.004), HV.foreFlange()), 0, 0.36, z);
  const lathe = (pts: P2[], seg = 20) => norm(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
  add(lower, m.dark, P(lathe([[0.055, 0.54], [0.094, 0.54], [0.1, 0.55], [0.1, 0.6], [0.086, 0.615], [0.066, 0.63], [0.064, 0.77], [0.076, 0.78], [0.076, 0.83], [0.068, 0.842], [0.054, 0.842]], 20), HV.sleeve()));
  add(lower, m.rubber, P(lathe([[0.053, 0.836], [0.066, 0.836], [0.064, 0.862], [0.053, 0.866]], 16), HV.seal()));
  add(lower, m.rubber, bent([[s * 0.1, 0.02, -0.12], [s * 0.07, 0.12, -0.125], [s * 0.03, 0.26, -0.096], [s * 0.025, 0.46, -0.092], [s * 0.02, 0.62, -0.112], [s * 0.015, 0.72, -0.082]], 0.0145, HV.hose('hvHoseF', s), 7, 10));

  // the tube that runs out of it, from the wrist back
  add(tube, m.steel, P(cyl(0.052, 1.1, 18), HV.rodS('hvTube')), 0, -0.56);
  add(tube, m.steel, P(sphere(0.066, 14, 9), HV.ball2()));

  // ---- the hand. The origin is the middle of the rail it holds; the fingers reach up +y round it, the rail lies along z
  const W = HARVESTER.wrist;
  add(hand, m.dark, P(lathe([[0.03, -W + 0.02], [0.07, -W + 0.03], [0.076, -W + 0.05], [0.076, -W + 0.085], [0.06, -W + 0.1]], 18), HV.cuff()));
  add(hand, m.armor, P(cbox(0.17, 0.05, 0.13, 0.01), HV.wristBlock()), 0, -0.15);
  add(hand, m.dark, P(cbox(0.19, 0.045, 0.15, 0.01), HV.palm()), 0, -0.113);
  add(hand, m.rubber, P(cbox(0.1, 0.03, 0.14, 0.006), HV.pad('hvPalmPad')), 0, -0.077);
  const fingers: HarvesterArm['fingers'] = [];
  const hook: P2[] = [[-0.03, -0.022], [0.028, -0.022], [0.05, 0.03], [0.052, 0.15], [0.028, 0.2], [-0.01, 0.219], [-0.074, 0.216], [-0.08, 0.186], [-0.02, 0.18], [0.002, 0.16], [0.01, 0.06], [-0.012, 0.024]];
  const grip: P2[] = [[-0.022, 0.05], [0.011, 0.05], [0.004, 0.15], [-0.02, 0.15]], shoe: P2[] = [[0.045, 0.158], [0.055, 0.162], [0.034, 0.208], [-0.01, 0.229], [-0.076, 0.226], [-0.076, 0.212], [-0.012, 0.215], [0.024, 0.196]];
  for (const [z, out] of [[-0.052, 1], [0.052, 1], [0, -1]] as const) {
    const bone = k.bone(hand, out * 0.092, -0.118, z), shape = (p: P2[]) => out > 0 ? p : flip(p);
    k.add(m.steel, bone, P(front(shape(hook), 0.044, 0.006), HV.finger(out)), P(front(shape(shoe), 0.05, 0), HV.pad(`hvShoe${out}`)), P(front(shape(grip), 0.038, 0), HV.pad(`hvGrip${out}`)));
    k.add(m.steel, bone, P(cyl(0.017, 0.056, 10), HV.pin2('hvKnuckle')).rotateX(Math.PI / 2));
    fingers.push({ bone, out });
  }
  if (f > 0) return { side: s, fore: f, upper, lower, tube, hand, fingers };
  // the pruning blade: hung on the wrist's front, its hollow edge turned inward
  const blade = k.bone(hand, 0, -0.17, -0.092), cut: P2[] = [[-0.028, -0.03], [0.034, -0.03], [0.044, 0.07], [0.078, 0.18], [0.082, 0.29], [0.05, 0.39], [-0.012, 0.455], [0.022, 0.37], [0.034, 0.28], [0.022, 0.18], [-0.01, 0.09]];
  k.add(m.steel, blade, P(front(s > 0 ? cut : flip(cut), 0.012, 0.0045), HV.blade(s)));
  k.add(m.armor, blade, at(P(cbox(0.082, 0.13, 0.03, 0.008), HV.bladeRoot()), 0, 0.01, 0.002));
  k.add(m.steel, blade, at(P(cyl(0.024, 0.05, 12), HV.pin2('hvBladePin')).rotateX(Math.PI / 2), 0, 0, 0.012));
  return { side: s, fore: f, upper, lower, tube, hand, fingers, blade };
}
