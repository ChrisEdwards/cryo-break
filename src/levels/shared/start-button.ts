// The green button every lift leaves by: on the desk of its control pedestal, where the Engineer slaps it with an open palm.
// One tap of E is enough. Boarding alone starts nothing.
import * as THREE from 'three';
import { BUTTON, type HandGearDef } from '../../game/hand-gear';

/** A pedestal: the middle of its foot, and the way its face looks. */
export interface Pedestal { x: number; y: number; z: number; yaw: number }
/** The button's seat in the pedestal's frame (its face looks along +Z), and how far the desk leans back from upright, in radians. */
export interface Seat { at: readonly [number, number, number]; tilt: number }

export function startButton(signal: string, { x, y, z, yaw }: Pedestal, { at: [sx, sy, sz], tilt }: Seat): HandGearDef {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {
    kind: 'button', signal, label: 'START THE LIFT', yaw, tilt, pos: [x + sx * c + sz * s, y + sy, z - sx * s + sz * c],
    interaction: { range: 3.4, aimDot: 0.86 }, // offered as you step aboard, from the middle of the car
    volume: { center: [x, y + 0.66, z], half: [0.36, 0.66, 0.34], yaw }, // looking at any of the pedestal is enough
  };
}

/** The same button on a lift that has already left: only to see. In the pedestal's frame. */
export function spentButton(lit: THREE.Material, collar: THREE.Material, { at, tilt }: Seat) {
  const root = new THREE.Group();
  root.position.set(...at); root.rotation.x = -tilt;
  root.add(new THREE.Mesh(BUTTON.collar(), collar), new THREE.Mesh(BUTTON.cap(), lit));
  for (const m of root.children) m.castShadow = m.receiveShadow = true;
  return root;
}
