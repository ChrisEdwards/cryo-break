// Cold Storage's freight hardware. X is the direction of carriage travel, +X is the docking side.
import { icePhoto, rimeDetail } from '../../render/materials/ice-detail';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { whenPainted } from '../../render/painters';
import { Prop } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, cyl, front, norm, plan, prof, rod, torus, type P2 } from '../../render/models';
import { plateTexture } from '../shared/liftcar';

export const CRANE = { home: 33.8, dock: 41.52, z: -82.4, railY: 9.25, parkY: 6.15, dockY: 5, gauge: 1.02 };
export const CONSOLE: V3 = [46.15, CRANE.dockY, CRANE.z + 0.28];
export const CONSOLE_YAW = Math.PI * 0.625;
/** The drive master: a hand lever beside the console, worked with E like Level 2's levers and valves. */
export const CRANE_DRIVE = 'crane_drive';
/** A point in the console's own frame (x across its face, z toward its back), in world space. */
export function consolePoint(x: number, y: number, z: number): V3 {
  const c = Math.cos(CONSOLE_YAW), s = Math.sin(CONSOLE_YAW);
  return [CONSOLE[0] + x * c + z * s, CONSOLE[1] + y, CONSOLE[2] - x * s + z * c];
}
const MASTER = { x: 0.98, z: -0.22, grip: 1.08 };
/**
 * The frost on Crane 2 and its rail. `rail` and `crane` are how heavy it lies; `melt` is the front the fireball drives
 * out along the rail. Shared by the level's rail materials and the moving crane's; ColdStorage resets them per load.
 */
export const CRANE_FROST = {
  rail: { value: 0 }, crane: { value: 0 },
  /** the cab's lit window, for the streak it leaves in the wet ice */
  cab: { value: new THREE.Vector3(0, -500, 0) },
  melt: { centre: { value: new THREE.Vector3(0, -500, 0) }, radius: { value: 0 } },
};
export const DEWARS = [
  { base: [33.5, 0, -81.2] as V3, r: 0.82, h: 2.8, gas: 'O₂', name: 'LIQUID OXYGEN', paint: 'dewarOrange', id: 'A-02', vent: true },
  { base: [35.5, 0, -79.7] as V3, r: 0.69, h: 2.46, gas: 'H₂', name: 'LIQUID HYDROGEN', paint: 'dewarCopper', id: 'B-04', vent: false },
  { base: [38.8, 0, -89.45] as V3, r: 0.73, h: 2.63, gas: 'O₂', name: 'LIQUID OXYGEN', paint: 'dewarOrange', id: 'A-05', vent: false },
];
export const VALVE: V3 = [32.45, 1.34, -81.2];
const IVORY = '#e4edf1';
/** Propellant orange, sRGB. Nothing else in the deck is painted with it. */
const CLEAN = [232, 98, 26];

export function plate(w: number, h: number, lines: [string, number, string][], bg = '#132226', edge = '#889ea8', lit = 0.22) {
  const map = plateTexture(lines, 512, Math.round(512 * h / w), bg, edge);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
    map, roughness: 0.66, metalness: 0.15, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: lit,
  }));
}

export function buildCraneBay(b: LevelBuilder) {
  driveMaster(b);
  for (const x of [30.9, 37.4]) b.geo('hazard', at(cbox(0.17, 0.012, 5.8, 0.005), x, 0.073, -81.45));
  for (const end of [-84.3, -78.6]) for (const x of [31.37, 36.93]) {
    b.geo('hazard', at(cbox(0.82, 0.012, 0.17, 0.005), x, 0.073, end));
  }
  b.lamp([31.25, 7.9, -80.65], 0xd8efff, 26, 9);
  b.flood([30.6, 5.4, -78.6], [0.65, -0.84, -0.52], { mount: 8.4, color: 0xffe2c4, intensity: 80, angle: 0.44, len: 7, beam: 0.02 });
  b.wallpack(46.94, CONSOLE[1] + 3.05, CONSOLE[2], Math.PI / 2, { color: 0xb4eaff, intensity: 12, dist: 6 });
  b.geo('gunmetal', rod([46.63, CONSOLE[1] + 0.08, CONSOLE[2]], [46.92, CONSOLE[1] + 0.08, CONSOLE[2]], 0.055));
  b.geo('steel', rod([46.92, CONSOLE[1] + 0.08, CONSOLE[2]], [46.92, CONSOLE[1] + 2.7, CONSOLE[2]], 0.038));
}

/** A pedestal beside the console carrying the drive master lever, with a conduit into the console's flank. */
function driveMaster(b: LevelBuilder) {
  const { x, z: front } = MASTER, p = new Prop();
  p.add('gunmetal', at(cbox(0.66, 0.16, 0.46, 0.04), x, 0.08, front + 0.02));
  p.add('craneEnamel', at(prof([[-0.15, 0.16], [0.15, 0.16], [0.15, 1.42], [0.05, 1.56], [-0.15, 1.56]], 0.56, 0.04), x, 0, front));
  p.add('gunmetal', at(cbox(0.62, 0.08, 0.34, 0.03), x, 1.6, front + 0.01));
  p.add('hazard', at(cbox(0.52, 0.07, 0.012, 0.004), x, 0.30, front - 0.152));
  for (const side of [-1, 1]) p.add('steel', at(cbox(0.035, 1.2, 0.05, 0.01), x + side * 0.29, 0.78, front - 0.13));
  // Armoured conduit from the console's flank into the back of the pedestal, with two clamp collars.
  const from: V3 = [0.6, 0.55, 0.12], to: V3 = [x - 0.14, 0.55, front + 0.1];
  p.add('steel', rod(from, to, 0.045, 10));
  for (const t of [0.25, 0.7]) {
    const c = from.map((v, i) => v + (to[i]! - v) * t) as V3, d = to.map((v, i) => (v - from[i]!) * 0.04) as V3;
    p.add('gunmetal', rod([c[0] - d[0], c[1], c[2] - d[2]], [c[0] + d[0], c[1], c[2] + d[2]], 0.062, 10));
  }
  p.solid([x, 0.78, front + 0.01], [0.28, 0.78, 0.19]);
  p.place(b, CONSOLE[0], CONSOLE[1], CONSOLE[2], CONSOLE_YAW);
  b.handGear({
    kind: 'lever', pos: consolePoint(x, MASTER.grip, front - 0.265), yaw: CONSOLE_YAW + Math.PI, label: 'ENGAGE CRANE 2 DRIVE', signal: CRANE_DRIVE, inRoom: true,
    interaction: { range: 3.2, aimDot: 0.7 }, strokeSound: { cue: 'lever_pull', accentAt: 0.64 },
    // The whole machine answers to E: console and pedestal both, so walking up to the screen is enough.
    volume: { center: consolePoint(0.285, 0.975, -0.01), half: [1.035, 0.975, 0.61], yaw: CONSOLE_YAW },
  });
}

/** Above the drive master's handle: where the objective marker points. */
export const MASTER_MARKER = consolePoint(MASTER.x, MASTER.grip + 0.62, MASTER.z - 0.3);
/** Where the drive master's stencil sits: on the pedestal face under the lever, facing the operator. */
export const MASTER_LABEL = { pos: consolePoint(MASTER.x, 0.58, MASTER.z - 0.152), yaw: CONSOLE_YAW + Math.PI };

export function trolleyModel(mats: Record<string, THREE.Material>) {
  const p = new Prop(), g = CRANE.gauge;
  p.add('gunmetal', cbox(2.85, 0.24, 2.47, 0.06), at(cbox(1.72, 0.34, 1.52, 0.07), 0, -0.18, 0));
  p.add('craneEnamel', at(front([[-1.38, -0.35], [-1.14, -0.55], [1.14, -0.55], [1.38, -0.35], [1.18, -0.2], [-1.18, -0.2]], 0.20), 0, 0, 0.92));
  for (const side of [-1, 1]) {
    p.add('steel', at(cbox(2.55, 0.07, 0.19, 0.02), 0, -0.14, side * 0.9));
    p.add('hullDark', at(cyl(0.23, 0.56, 24), 0, -0.29, side * 0.57, Math.PI / 2));
    for (let i = 0; i < 8; i++) p.add('steel', at(torus(0.237, 0.019, 5, 20), 0, -0.29, side * (0.34 + i * 0.055)));
    for (const x of [-0.94, 0.94]) {
      p.add('steel', at(cyl(0.245, 0.19, 24), x, 0.06, side * g, Math.PI / 2));
      p.add('gunmetal', at(cyl(0.16, 0.28, 18), x, 0.06, side * g, Math.PI / 2));
      p.add('dewarCopper', at(front([[-0.41, -0.22], [-0.41, 0.05], [-0.24, 0.25], [0.24, 0.25], [0.41, 0.05], [0.41, -0.22], [0.22, -0.31], [-0.22, -0.31]], 0.15, 0.03), x, -0.01, side * (g + 0.18)));
      p.add('hazard', at(cbox(0.53, 0.083, 0.16, 0.013), x, -0.3, side * (g + 0.185)));
      for (const dx of [-0.28, 0.28]) p.add('steel', at(cyl(0.042, 0.04, 6), x + dx, -0.04, side * (g + 0.27), Math.PI / 2));
    }
  }
  // Boxed outriggers and triangular gussets carry the cargo hoist outside the cab's path.
  const hoistZ = 1.78;
  p.add('gunmetal', at(cbox(1.11, 0.22, 0.98, 0.043), 0.12, -0.10, 1.39));
  for (const x of [-0.35, 0.60]) {
    p.add('steel', at(prof([[-1.86, 0.015], [-1.86, -0.18], [-1.59, -0.30], [-1.04, -0.47], [-1.04, 0.005]], 0.115, 0.025), x, 0));
  }
  // The drum never moves on the trolley: it is drawn as part of it. Only the block below swings.
  const { upper, suspended } = cargoHoist(mats), hoist = new THREE.Group();
  hoist.name = 'Cargo hoist';
  hoist.position.set(0.10, -0.22, hoistZ);
  hoist.rotation.y = -Math.PI / 2;
  hoist.updateMatrix();
  for (const part of upper.parts) p.parts.push({ ...part, g: part.g.applyMatrix4(hoist.matrix) });
  const trolley = p.object(mats);
  hoist.add(suspended);
  trolley.add(hoist);
  return { trolley, suspended };
}

/** One rope leaves the drum, passes under the lower sheave, and returns to a fixed termination. */
function cargoHoist(mats: Record<string, THREE.Material>) {
  const upper = new Prop(), lower = new Prop();
  const wheelY = -3.36, r = 0.28, cableR = 0.025;
  const drumX = -0.53, drumY = -0.12;
  const drumRopeRadius = -r - drumX;
  const disc = (radius: number, depth: number, x: number, y: number, z = 0) =>
    at(cyl(radius, depth, 28), x, y, z, Math.PI / 2);

  upper.add('gunmetal', at(cbox(1.29, 0.21, 0.68, 0.06), -0.18, 0.09),
    disc(0.216, 0.61, drumX, drumY), disc(0.289, 0.17, drumX, drumY, -0.34));
  for (const z of [-0.285, 0.285]) {
    upper.add('steel', disc(0.304, 0.084, drumX, drumY, z), disc(0.11, 0.11, drumX, drumY, z * 1.36));
    upper.add('craneEnamel', at(cbox(0.48, 0.32, 0.14, 0.047), drumX, 0.025, z * 1.28));
  }
  for (let i = -4; i <= 4; i++) upper.add('steel', at(torus(drumRopeRadius, 0.020, 5, 26), drumX, drumY, i * 0.049));
  upper.add('gunmetal', disc(0.168, 0.25, r, drumY), at(cbox(0.13, 0.16, 0.13, 0.021), r, -0.29));
  upper.add('steel', at(cyl(0.055, 0.22, 12), r, -0.32));

  // Thick cheek plates leave the running rope visible on the sides and the underside of the sheave.
  const cheek: P2[] = [[-0.205, 0.28], [0.205, 0.28], [0.246, 0.16], [0.216, -0.16], [0.15, -0.35],
    [-0.15, -0.35], [-0.216, -0.16], [-0.246, 0.16]];
  lower.add('gunmetal', disc(0.263, 0.17, 0, wheelY), at(cyl(0.16, 0.21, 20), 0, wheelY - 0.35));
  for (const side of [-1, 1]) {
    lower.add('steel', at(torus(0.243, 0.021, 6, 32), 0, wheelY, side * 0.07));
    lower.add('craneEnamel', at(front(cheek, 0.095, 0.028), 0, wheelY, side * 0.15));
    lower.add('hazard', at(cbox(0.36, 0.105, 0.018, 0.008), 0, wheelY - 0.13, side * 0.206));
    lower.add('gunmetal', disc(0.123, 0.09, 0, wheelY + 0.037, side * 0.219));
    lower.add('steel', disc(0.067, 0.052, 0, wheelY + 0.037, side * 0.269));
    for (const x of [-0.133, 0.133]) lower.add('steel', at(cyl(0.033, 0.028, 6), x, wheelY + 0.19, side * 0.205, Math.PI / 2));
  }
  lower.add('steel', rod([-r, drumY, 0], [-r, wheelY, 0], cableR),
    rod([r, -0.40, 0], [r, wheelY, 0], cableR), at(torus(r, cableR, 8, 28, Math.PI), 0, wheelY, 0, 0, 0, Math.PI));

  // Forged C-profile, broad at the heel, tapering toward the nose, with a spring latch at the throat.
  const heel = wheelY - 0.44;
  const hook: P2[] = [[-0.11, 0.06], [0.13, 0.06], [0.14, -0.18], [0.08, -0.29], [-0.10, -0.39],
    [-0.18, -0.50], [-0.16, -0.61], [-0.06, -0.68], [0.055, -0.66], [0.15, -0.58], [0.20, -0.38],
    [0.27, -0.36], [0.34, -0.44], [0.38, -0.59], [0.32, -0.77], [0.21, -0.90], [0.035, -0.97],
    [-0.14, -0.97], [-0.30, -0.89], [-0.414, -0.75], [-0.465, -0.58], [-0.44, -0.42], [-0.38, -0.32],
    [-0.24, -0.20], [-0.11, -0.145]];
  lower.add('gunmetal', at(front(hook, 0.245, 0.045), 0, heel, 0));
  lower.add('steel', at(cyl(0.142, 0.074, 20), 0, heel + 0.015, 0),
    rod([0.073, heel - 0.24, 0], [0.238, heel - 0.415, 0], 0.032, 10));
  lower.add('steel', disc(0.045, 0.025, 0.082, heel - 0.23, 0.104), disc(0.045, 0.025, 0.082, heel - 0.23, -0.104));

  const suspended = lower.object(mats);
  suspended.name = 'Cargo hook and lower block';
  return { upper, suspended };
}

export function cabModel(mats: Record<string, THREE.Material>) {
  const p = new Prop();
  const perimeter: [number, number][] = [[-1.48, -0.8], [-1.13, -1.19], [1.14, -1.19], [1.48, -0.81], [1.48, 0.81], [1.14, 1.19], [-1.13, 1.19], [-1.48, 0.8]];
  p.add('gunmetal', at(plan(perimeter, 0.32, 0.055), 0, -0.32), at(plan(perimeter, 0.21, 0.045), 0, 2.13));
  p.add('grate', at(cbox(2.55, 0.047, 1.91), 0, 0.025));
  p.add('craneEnamel', at(plan(perimeter, 0.1, 0.03), 0, -0.13));
  // Belly panels are the most exposed silhouette from the floor.
  p.add('craneEnamel', at(plan([[-1.18, -0.55], [0.96, -0.55], [1.33, -0.2], [1.33, 0.43], [1.04, 0.61], [-1.14, 0.61], [-1.37, 0.3], [-1.37, -0.3]], 0.12, 0.023), 0, -0.42));
  for (const z of [-0.65, 0.65]) {
    p.add('steel', at(cbox(2.55, 0.11, 0.13, 0.023), 0, -0.37, z));
    p.add('hazard', at(cbox(0.32, 0.053, 0.22, 0.017), -1.10, -0.40, z));
    for (const x of [-0.79, -0.4, 0.41, 0.8]) p.add('gunmetal', at(cyl(0.037, 0.07, 6), x, -0.44, z));
  }
  p.add('gunmetal', at(cbox(0.53, 0.14, 0.42, 0.039), -0.90, -0.435));
  p.add('emi_ffae4c_1.3', at(cbox(0.33, 0.02, 0.15, 0.005), -0.90, -0.515));
  for (const side of [-1, 1]) {
    const z = side * 1.175;
    p.add('craneEnamel', at(front([[-1.14, 0], [1.14, 0], [1.14, 0.75], [0.66, 0.82], [-0.8, 0.79], [-1.14, 0.64]], 0.12, 0.03), 0, 0, z));
    p.add('glass', at(front([[-1.12, 0.67], [1.12, 0.71], [1.12, 2.14], [-1.12, 2.15]], 0.016, 0), 0, 0, z));
    p.add('steel', at(cbox(2.32, 0.10, 0.12), 0, 2.08, z), at(cbox(2.29, 0.10, 0.14), 0, 0.77, z));
    p.add('gunmetal', rod([-0.64, 0.78, z], [-0.91, 2.1, z], 0.055), rod([0.92, 0.78, z], [1.10, 2.1, z], 0.062));
    p.add('hazard', at(cbox(1.04, 0.11, 0.055, 0.012), 0.48, 0.18, z + side * 0.068));
    p.add('emi_9eddff_1.4', at(cbox(1.80, 0.037, 0.052, 0.01), -0.04, 2.104, side * 0.81));
    for (const x of [-0.92, 0.92]) p.add('gunmetal', at(cbox(0.3, 0.20, 0.21, 0.035), x, 2.29, side * 0.7));
    for (const x of [-1, 1]) {
      const a: V3 = [x * 1.48, 0.03, side * 0.81], b: V3 = [x * 1.14, 0.03, side * 1.19];
      p.add('gunmetal', rod(a, [a[0], 2.15, a[2]], 0.069), rod(b, [b[0], 2.15, b[2]], 0.063));
      p.add('glass', at(cbox(0.52, 2.02, 0.018, 0.008), x * 1.31, 1.074, side * 1.00, 0, -x * side * Math.PI * 0.268));
    }
  }
  p.add('glass', at(cbox(1.62, 1.47, 0.018, 0.008), -1.48, 1.40, 0, 0, Math.PI / 2));
  p.add('craneEnamel', at(cbox(0.14, 0.66, 1.66, 0.045), -1.48, 0.34, 0));
  p.add('steel', at(cbox(0.12, 0.093, 1.65), -1.49, 0.69, 0), at(cbox(0.13, 0.11, 1.65), -1.48, 2.10, 0));
  // Keycard cradle, a sloped operator desk and its amber recess.
  p.add('gunmetal', at(prof([[-0.29, 0], [0.34, 0], [0.34, 0.84], [0.10, 1.01], [-0.29, 0.88]], 0.72, 0.04), -0.72, 0, 0));
  p.add('dewarCopper', at(cbox(0.12, 0.13, 0.53, 0.024), -0.75, 0.95, 0));
  p.add('emi_ffae4c_1.3', at(cbox(0.095, 0.012, 0.37, 0.005), -0.75, 1.02, 0));
  p.add('hazard', at(cbox(0.16, 0.045, 1.63, 0.01), 1.40, 0.028, 0));
  const cab = p.object(mats);
  cab.getObjectByName('glass')!.castShadow = false;
  // One plate on each side and one on the nose, in one draw.
  const id = plate(1.55, 0.45, [['CRANE 2', 72, IVORY], ['D2  /  COLD FREIGHT', 22, '#9fd6dd']]), face = id.geometry;
  (id as THREE.Mesh).geometry = mergeGeometries([
    ...[-1, 1].map((side) => face.clone().rotateY(side > 0 ? 0 : Math.PI).translate(-0.1, 0.49, side * 1.249)),
    face.clone().scale(1.49 / 1.55, 0.4 / 0.45, 1).rotateY(-Math.PI / 2).translate(-1.553, 0.36, 0),
  ]);
  cab.add(id);
  return cab;
}

export function cabDoors(mats: Record<string, THREE.Material>) {
  return [-1, 1].map((side) => {
    const p = new Prop();
    p.add('gunmetal', at(cbox(0.105, 0.68, 0.80, 0.025), 0, 0.35, 0), at(cbox(0.096, 0.10, 0.80, 0.022), 0, 2.03, 0),
      at(cbox(0.093, 1.7, 0.08), 0, 1.13, -0.37), at(cbox(0.093, 1.7, 0.08), 0, 1.13, 0.37));
    p.add('glass', at(cbox(0.019, 1.29, 0.71, 0.008), 0, 1.34, 0));
    p.add('hazard', at(cbox(0.021, 0.51, 0.075, 0.008), 0.057, 0.37, -side * 0.33));
    const o = p.object(mats); o.getObjectByName('glass')!.castShadow = false; o.position.set(1.46, 0, side * 0.41);
    return o;
  });
}

export function consoleModel(mats: Record<string, THREE.Material>) {
  const p = new Prop();
  p.add('gunmetal', at(cbox(1.34, 0.17, 0.88, 0.073), 0, 0.085), at(prof([[-0.34, 0.12], [0.31, 0.12], [0.31, 1.20], [0.07, 1.48], [-0.34, 1.33]], 0.71, 0.055), 0, 0));
  p.add('craneEnamel', at(prof([[-0.41, 0.99], [0.35, 1.04], [0.4, 1.63], [0.24, 1.93], [-0.22, 1.81], [-0.42, 1.29]], 1.35, 0.082), 0, 0));
  p.add('gunmetal', at(cbox(1.17, 0.63, 0.117, 0.037), 0, 1.49, -0.414, 0.31));
  p.add('steel', at(cbox(1.40, 0.09, 0.37, 0.029), 0, 1.869, -0.174, -0.12));
  p.add('gunmetal', at(cbox(1.25, 0.12, 0.30, 0.033), 0, 1.146, -0.421, -0.19));
  p.add('hazard', at(cbox(0.98, 0.065, 0.026, 0.008), 0, 1.092, -0.568));
  for (const side of [-1, 1]) {
    p.add('steel', at(rod([side * 0.58, 1.21, -0.46], [side * 0.72, 1.32, -0.62], 0.035), 0, 0, 0),
      rod([side * 0.72, 1.32, -0.62], [side * 0.72, 1.76, -0.47], 0.035),
      rod([side * 0.72, 1.76, -0.47], [side * 0.58, 1.80, -0.34], 0.035));
    for (let i = 0; i < 4; i++) p.add('steel', at(cbox(0.17, 0.034, 0.018, 0.006), side * 0.20, 0.79 + i * 0.065, -0.339));
  }
  for (let i = -2; i <= 2; i++) p.add(i === 2 ? 'emi_ffae4c_1.3' : 'steel', at(cyl(0.035, 0.037, 8), i * 0.14, 1.226, -0.454));
  const root = p.object(mats);
  root.position.set(...CONSOLE); root.rotation.y = CONSOLE_YAW;
  return root;
}

const enamelled = (sum: number, k: number) => CLEAN[k]! * THREE.MathUtils.lerp(1, Math.min(1.2, sum / 330), 0.16);
let lately: { of: THREE.DataTexture; px: Uint8ClampedArray } | null = null;
/** The enamel wiped clean: the same tile under every jacket's markings. */
function cleaned(enamel: THREE.DataTexture) {
  if (lately?.of === enamel) return lately.px;
  const paint = enamel.image.data!, px = new Uint8ClampedArray(paint.length), tone = Float64Array.from({ length: 766 * 3 }, (_, i) => enamelled(Math.floor(i / 3), i % 3));
  for (let i = 0; i < px.length; i += 4) { const c = (paint[i]! + paint[i + 1]! + paint[i + 2]!) * 3; px[i] = tone[c]!; px[i + 1] = tone[c + 1]!; px[i + 2] = tone[c + 2]!; px[i + 3] = 255; }
  lately = { of: enamel, px }; return px;
}
/** Spray the markings into the jacket's albedo. The enamel is the one bright, clean thing in here: only its grain and the
 *  ghost of its old chips are left. */
function stencilledEnamel(base: THREE.MeshStandardMaterial, { h, name, id, gas }: typeof DEWARS[number]) {
  const enamel = base.map as THREE.DataTexture;
  const packed = base.metalnessMap as THREE.DataTexture, map = new THREE.DataTexture(null, 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  whenPainted(enamel, () => {
    const { width: tile, height } = enamel.image;
    const width = tile * 2;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const fonts = '"Arial Narrow", Arial, sans-serif';
    const px = height / h;
    for (const centre of [0.25, 0.75]) {
      const x = centre * width;
      c.fillStyle = '#26271f';
      c.font = `900 41px ${fonts}`;
      c.fillText('PROPELLANT', x, 0.76 * px, 218);
      c.fillRect(x - 105, 0.855 * px, 210, 5);
      c.font = `bold 24px ${fonts}`;
      c.fillText(name, x, 0.96 * px, 215);
      c.font = 'bold 27px monospace';
      c.fillText(`${id} / ${gas}`, x, 1.125 * px, 203);
    }
    const ink = c.getImageData(0, 0, width, height).data;
    const paint = enamel.image.data!, orm = packed.image.data!;
    const albedo = new Uint8ClampedArray(width * height * 4), clean = cleaned(enamel);
    for (let y = 0; y < height; y++) { const row = clean.subarray(y * tile * 4, (y + 1) * tile * 4); albedo.set(row, y * width * 4); albedo.set(row, (y * width + tile) * 4); }
    // Only where there is ink: two million texels a jacket, and most of them have none.
    const inked = new Uint32Array(ink.buffer);
    for (let i = 0; i < inked.length; i++) {
      if (!(inked[i]! >>> 24)) continue;
      const x = i % width, y = height - 1 - Math.floor(i / width), dst = (y * width + x) * 4, src = (y * tile + x % tile) * 4; // canvas starts at the top of the jacket
      const covers = ink[i * 4 + 3]! / 255 * (0.95 - 0.5 * THREE.MathUtils.smoothstep(orm[src + 2]! / 255, 0.14, 0.84)), sum = paint[src]! + paint[src + 1]! + paint[src + 2]!;
      for (let k = 0; k < 3; k++) albedo[dst + k] = THREE.MathUtils.lerp(enamelled(sum, k), ink[i * 4 + k]!, covers);
    }
    Object.assign(map.image, { data: albedo, width, height }); map.needsUpdate = true;
  });
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter;
  map.anisotropy = enamel.anisotropy; map.generateMipmaps = true;
  const normal = base.normalMap!.clone(), ormAtlas = packed.clone();
  normal.repeat.set(2, 1); ormAtlas.repeat.set(2, 1);
  const material = base.clone();
  material.metalness = 0; material.roughness = 0.62; material.normalScale.setScalar(0.25);
  material.map = map; material.normalMap = normal;
  material.aoMap = material.roughnessMap = ormAtlas; material.metalnessMap = null;
  // The cold liquid stands to a line. Frost lies along it, with a few hard-edged ferns just below: a soft blend of white
  // over orange is pink. It goes with the melt front.
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uFern: { value: rimeDetail() }, uFernPhoto: { value: icePhoto() }, uMeltCentre: CRANE_FROST.melt.centre, uMeltRadius: CRANE_FROST.melt.radius });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vJacket;').replace('#include <project_vertex>', '#include <project_vertex>\nvJacket = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vJacket; uniform sampler2D uFern, uFernPhoto; uniform vec3 uMeltCentre; uniform float uMeltRadius;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 fernAt = vec2(vMapUv.x * ${(Math.PI * 2 * 0.75).toFixed(2)}, vJacket.y);
        vec4 fernA = texture2D(uFern, fernAt / 0.9), fernB = texture2D(uFern, fernAt / 0.33 + 0.4);
        float under = ${(h - 1.36).toFixed(3)} - vJacket.y + (fernA.b - 0.5) * 0.1, thick = under < 0.0 ? smoothstep(-0.07, 0.0, under) * 0.8 : 0.32 * exp(-under * 5.0) + 0.5 * exp(-under * 24.0);
        float melted = uMeltRadius < 0.01 ? 0.0 : 1.0 - smoothstep(-0.12, 0.12, distance(vJacket, uMeltCentre) - uMeltRadius);
        float fern = smoothstep(1.06 - thick, 1.18 - thick, fernB.b * 0.5 + fernA.b * 0.25 + texture2D(uFernPhoto, fernAt / 0.7).g * 0.4) * (1.0 - melted);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.88, 0.94), fern * 0.95); roughnessFactor = mix(roughnessFactor, 0.85, fern);`);
  };
  material.customProgramCacheKey = () => `propellant-${h}`;
  return material;
}

export function dewarModel(mats: Record<string, THREE.Material>, spec: typeof DEWARS[number]) {
  const { r, h, paint } = spec, p = new Prop();
  const profile: P2[] = [[0, 0.26], [r * 0.39, 0.25], [r * 0.72, 0.32], [r * 0.92, 0.49], [r, 0.69], [r, h - 0.59],
    [r * 0.98, h - 0.45], [r * 0.90, h - 0.25], [r * 0.72, h - 0.11], [r * 0.45, h - 0.03], [0, h]];
  // Put opposing stencils on the aisle and service faces. V follows height across the profile rings.
  const jacket = norm(new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), 56, -5 * Math.PI / 6), 1);
  const uv = jacket.getAttribute('uv'), positions = jacket.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setY(i, positions.getY(i) / h);
  p.parts.push({ mat: paint, g: jacket, raw: true });
  const root = p.object(mats); root.position.set(...spec.base);
  const shell = root.getObjectByName(paint) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  shell.material = stencilledEnamel(shell.material, spec);
  return root;
}

export function ventWheel(mats: Record<string, THREE.Material>) {
  const p = new Prop();
  p.add('dewarCopper', at(torus(0.163, 0.029, 8, 24), 0, 0, 0, 0, Math.PI / 2));
  p.add('steel', at(cyl(0.069, 0.092, 8), 0, 0, 0, 0, Math.PI / 2));
  const spokes: V3[] = [[0, 0.16, 0], [0, -0.08, 0.139], [0, -0.08, -0.139]];
  for (const tip of spokes) p.add('dewarOrange', rod([0, 0, 0], tip, 0.026, 8));
  const wheel = p.object(mats); wheel.position.set(...VALVE);
  return wheel;
}
