import * as THREE from 'three';
import { Eel } from '../../game/eel';
import type { Game } from '../../game/game';
import { INSPECTION_FLANGE, INSPECTION_Y } from './quarantine';

/** The first Eel anyone sees: a small one, in a cage, before you know what they do. It notices you, and leaves by the pipe. */
const SIZE = 0.68, START_DISTANCE = 3.45, NOTICE = 0.46;
const CALM = new THREE.Color(0x56cdfb), AWAKE = new THREE.Color(0xffa33c);

export function makeInspectionEel(g: Game) {
  const eel = new Eel(g), { root, motion } = eel;
  root.name = 'Quarantine inspection Eel';
  root.scale.setScalar(SIZE);
  g.scene.add(root);
  g.tagZone(root, new THREE.Vector3(20.15, INSPECTION_Y, -95.4));
  const y = INSPECTION_Y - 0.02;
  // A supported trolley bed opens into the dry inspection main.
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(17.02, y, -95.63), new THREE.Vector3(18.53, y, -95.53),
    new THREE.Vector3(19.58, y + 0.05, -95.24), new THREE.Vector3(20.59, y + 0.03, -95.25),
    new THREE.Vector3(21.65, y, -95.61), new THREE.Vector3(22.78, y, -95.68),
    new THREE.Vector3(INSPECTION_FLANGE[0], y + 0.01, INSPECTION_FLANGE[2]), new THREE.Vector3(28, y + 0.01, -95.62),
  ]);
  const length = path.getLength(), at = (d: number) => path.getPointAt(Math.min(1, Math.max(0, d / length))).divideScalar(SIZE);
  motion.trail.seed(Array.from({ length: 40 }, (_, i) => at((START_DISTANCE * i) / 39)));
  motion.aim.copy(at(START_DISTANCE + 1));
  eel.eyeMat.emissive.copy(CALM);
  eel.puppet(0, at(START_DISTANCE));
  const head = new THREE.Object3D();
  head.position.copy(at(START_DISTANCE)).multiplyScalar(SIZE);
  let last = 0;
  return {
    root, head,
    update(time: number) {
      const dt = time - last, travel = Math.max(0, time - NOTICE);
      last = time;
      // Accelerate under load, then hold close to a constant belt speed.
      const distance = Math.min(length, START_DISTANCE + 2.36 * (travel - 0.38 * (1 - Math.exp(-travel / 0.38))));
      eel.eyeMat.emissive.copy(time < 0.19 ? CALM : AWAKE);
      // It turns its head to you and opens its jaws a little, then thinks better of it.
      const look = Math.sin(Math.PI * Math.min(1, time / (NOTICE + 0.3)));
      motion.rear = 0.26 * look;
      motion.jaw = motion.cutter = 0.45 * look;
      motion.aim.copy(g.player.eye()).divideScalar(SIZE);
      eel.puppet(dt, at(distance));
      head.position.copy(motion.at[0]!).multiplyScalar(SIZE);
      root.visible = distance < length;
      return root.visible;
    },
  };
}
