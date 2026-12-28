// The drive lever every lift leaves by: a small quadrant bolted to the front of its control pedestal, with the arm swinging over the
// edge of the desk. You hold E and pull it across. Boarding alone starts nothing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { at, cbox, cyl } from '../../render/models';
import { LEVER_REST, LEVER_THROW, leverArm, PIVOT_OUT, type Drawn, type HandGearDef } from '../../game/hand-gear';

/** A pedestal: the middle of its foot, the way its face looks, and how far that face stands from the middle. */
export interface Pedestal { x: number; y: number; z: number; yaw: number; front: number }

/** The pivot's height: low enough that the bar clears the screen, high enough for a glove (T.suit.contactRange from the eye). */
const HEIGHT = 0.88;
/** The mount's centre sits this far inside the pedestal's face, which puts the arm just clear of the desk's edge. */
const SUNK = 0.06;

/** One mesh per material. */
const merged = (parts: Drawn): Drawn => [...new Set(parts.map((p) => p.mat))].map((mat) => ({ mat, geometry: mergeGeometries(parts.filter((p) => p.mat === mat).map((p) => p.geometry))! }));

function housing(): Drawn {
  const out = (mat: string, ...parts: THREE.BufferGeometry[]) => parts.map((geometry) => ({ mat, geometry })), face = SUNK + 0.05;
  // All of it stays under the desk's lip: only the arm comes up past the edge.
  const bolts = [-0.145, 0.145].flatMap((x) => [-0.108, 0.018].map((y) => at(cyl(0.011, 0.01, 6), x, y, face + 0.004, Math.PI / 2)));
  return merged([
    ...out('hullDark', at(cbox(0.34, 0.17, 0.05, 0.014), 0, -0.045, SUNK + 0.025)),
    ...out('steel', at(cyl(0.044, PIVOT_OUT - SUNK + 0.02, 24), 0, 0, (PIVOT_OUT + SUNK) / 2 + 0.01, Math.PI / 2), ...bolts),
    ...out('hazard', at(cbox(0.22, 0.014, 0.004, 0.001), 0, -0.072, face + 0.001)),
  ]);
}

export function startLever(signal: string, { x, y, z, yaw, front }: Pedestal): HandGearDef {
  const out = front - SUNK;
  return {
    kind: 'lever', signal, label: 'START THE LIFT', yaw, pos: [x + Math.sin(yaw) * out, y + HEIGHT, z + Math.cos(yaw) * out],
    art: { fixed: housing(), turning: merged(leverArm()), lamp: at(cyl(0.013, 0.008, 16), 0, -0.108, SUNK + 0.052, Math.PI / 2) },
    interaction: { range: 3.4, aimDot: 0.86 }, // offered as you step aboard, from the middle of the car
    // Looking at any of the pedestal is enough.
    volume: { center: [x, y + 0.66, z], half: [0.36, 0.66, front + 0.12], yaw },
  };
}

/** The same lever, already pulled, on a lift that has left: nothing to work, only to see. */
export function thrownLever(mats: Record<string, THREE.Material>, { x, y, z, yaw, front }: Pedestal) {
  const root = new THREE.Group(), arm = new THREE.Group(), out = front - SUNK;
  root.position.set(x + Math.sin(yaw) * out, y + HEIGHT, z + Math.cos(yaw) * out); root.rotation.y = yaw;
  arm.position.z = PIVOT_OUT; arm.rotation.z = LEVER_REST + LEVER_THROW; root.add(arm);
  for (const [to, parts] of [[root, housing()], [arm, merged(leverArm())]] as const) for (const { mat, geometry } of parts) {
    const mesh = new THREE.Mesh(geometry, mats[mat]); mesh.castShadow = mesh.receiveShadow = true; to.add(mesh);
  }
  return root;
}
