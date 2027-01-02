// Blockout rigs. Feet at zero, tools point down -Z. Both service units roll on powered drums.
import * as THREE from 'three';
import { SkinKit, at, cbox, cyl } from './models';
import type { RobotMats } from './robots';

function chassis(root: THREE.Object3D, m: RobotMats, r: number, width: number) {
  const k = new SkinKit(), base = k.bone(root);
  k.add(m.dark, base, at(cbox(width * 2, r, r * 2.4, 0.06), 0, r * 1.5));
  const wheels = [-1, 1].flatMap(s => [-1, 1].map(z => {
    const hub = k.bone(base, width * s, r, z * r);
    k.add(m.dark, hub, at(cyl(r, r * 0.8), 0, 0, 0, 0, 0, Math.PI / 2));
    k.add(m.armor, hub, at(cbox(r * 0.86, r * 1.5, r * 0.41), 0));
    return hub;
  }));
  return { k, base, roll(distance: number, turn: number) {
    wheels.forEach(w => w.rotation.x -= (distance + turn * w.position.x) / r);
  } };
}

// The lift carriage drops along the mast, then squeezes the load between the tines.
export function buildPorter(root: THREE.Object3D, m: RobotMats) {
  const { k, base, roll } = chassis(root, m, 0.31, 0.51);
  const lift = k.bone(base, 0, 1.24, -0.38);
  k.add(m.armor, base, at(cbox(1.22, 1.52, 0.86, 0.12), 0, 1.31),
    at(cbox(1.04, 0.12, 0.76, 0.04), 0, 2.08));
  k.add(m.dark, base, at(cbox(1.16, 0.32, 0.26), 0, 1.83, -0.37),
    at(cbox(0.92, 1.16, 0.09), 0, 1.3, 0.44));
  k.add(m.dark, lift, at(cbox(1.36, 0.32, 0.27), 0));
  const forks = [-1, 1].map(s => {
    k.add(m.eye, base, at(cbox(0.35, 0.15, 0.05), s * 0.31, 1.83, -0.5));
    k.add(m.dark, base, at(cbox(0.13, 1.52, 0.19), s * 0.58, 1.22, -0.38));
    const tine = k.bone(lift, s * 0.62);
    k.add(m.armor, tine, at(cbox(0.21, 0.28, 1.48, 0.06), 0, 0, -0.66),
      at(cbox(0.21, 0.4, 0.2), 0, 0.1, -1.34));
    k.add(m.eye, tine, at(cbox(0.16, 0.08, 0.04), 0, 0.19, -1.45));
    const shutter = k.bone(base, s * 0.23, 1.31, 0.52);
    k.add(m.armor, shutter, at(cbox(0.45, 1.1, 0.07), 0));
    k.add(m.eye, base, at(cbox(0.15, 0.9, 0.04), s * 0.1, 1.31, 0.49));
    return { tine, shutter, s };
  });
  k.into(root, 'porter');
  return { roll, pose(load: number, clamp: number, open: number) {
    lift.position.y = 1.24 - 0.6 * load + 0.22 * clamp;
    for (const { tine, shutter, s } of forks) {
      tine.rotation.y = s * 0.14 * clamp;
      shutter.position.x = s * (0.23 + 0.32 * open);
    }
  } };
}

// A retracting pickup above the visor and two long, independently swinging service arms.
export function buildAttendant(root: THREE.Object3D, m: RobotMats) {
  const { k, base, roll } = chassis(root, m, 0.17, 0.3);
  const torso = k.bone(base, 0, 0.84), hook = k.bone(base, 0, 1.38);
  k.add(m.dark, base, at(cyl(0.22, 0.66), 0, 0.59));
  k.add(m.armor, torso, at(cyl(0.25, 0.72, 10, 0.43)),
    at(cbox(0.61, 0.23, 0.5, 0.06), 0, 0.44));
  k.add(m.dark, torso, at(cbox(0.56, 0.22, 0.24), 0, 0.36, -0.27));
  k.add(m.eye, torso, at(cbox(0.38, 0.09, 0.04), 0, 0.36, -0.4));
  k.add(m.dark, hook, at(cyl(0.07, 0.65), 0, -0.31), at(cbox(0.34, 0.12, 0.24), 0));
  const arms = [-1, 1].map(s => {
    const arm = k.bone(torso, s * 0.42, 0.17);
    k.add(m.dark, arm, at(cyl(0.09, 0.84), 0, -0.36));
    k.add(m.armor, arm, at(cbox(0.22, 0.5, 0.28, 0.06), 0, -0.56));
    k.add(m.eye, arm, at(cbox(0.19, 0.06, 0.21), 0, -0.83));
    return arm;
  });
  k.into(root, 'attendant');
  return { roll, pose(hang: number, fold: number, left: number, right: number, dip: number) {
    hook.position.y = 1.38 + hang * 0.54;
    torso.position.y = 0.84 - dip * 0.16;
    torso.rotation.y = (right - left) * 0.53;
    arms.forEach((arm, i) => {
      arm.rotation.x = 0.35 + fold * 2.35 + (i ? right : left) * 1.27;
      arm.rotation.z = (i ? 1 : -1) * (0.22 + 0.6 * fold);
    });
  } };
}
