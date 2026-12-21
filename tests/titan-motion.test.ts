import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TitanMotor, chargeDistance } from '../src/game/titan';
import { buildTitan } from '../src/render/titan';
import { T } from '../src/tuning';

function loader() {
  const root = new THREE.Group(), m = new THREE.MeshStandardMaterial();
  const motor = new TitanMotor(root, buildTitan(root, { armor: m, dark: m, rubber: m, steel: m, eye: m }));
  motor.settle();
  return motor;
}

describe('Titan contact', () => {
  it.each([
    ['cameo', 0, -1.9, 0], ['advance', 0, -3.65, 0], ['reverse', 0, 2.4, 0],
    ['sidestep', 2.9, 0, 0], ['pivot', 0, 0, 1.65], ['charge', 0, -11, 0],
  ] as const)('%s keeps a sole locked and alternates contacts', (_, x, z, turn) => {
    const motor = loader(), velocity = new THREE.Vector3(x, 0, z);
    const contacts: number[] = [];
    motor.onStep = (_, side) => contacts.push(side);
    if (z === -11) motor.crouch = 0.6;
    let drift = 0, minWidth = Infinity;
    for (let frame = 0; frame < 180; frame++) {
      motor.root.position.addScaledVector(velocity, 1 / 60);
      motor.root.rotation.y += turn / 60;
      motor.update(1 / 60, velocity, 0);
      expect(motor.feet.some(f => f.t < 0)).toBe(true);
      minWidth = Math.min(minWidth, motor.feet[0]!.ankle.distanceTo(motor.feet[1]!.ankle));
      motor.feet.forEach((f, i) => {
        if (f.t >= 0) return;
        const foot = motor.rig.legs[i]!.foot;
        const sole = foot.localToWorld(new THREE.Vector3(0, -T.titan.ankleHeight, 0));
        drift = Math.max(drift, sole.distanceTo(f.plant));
        expect(foot.getWorldQuaternion(new THREE.Quaternion()).angleTo(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.yaw))).toBeLessThan(1e-5);
      });
    }
    expect(drift).toBeLessThan(0.001);
    expect(minWidth).toBeGreaterThan(1.3);
    expect(contacts.length).toBeGreaterThan(4);
    expect(contacts.every((side, i) => side !== contacts[i - 1])).toBe(true);
  });
});

it('keeps the supporting ankle in reach through a fast arc and stop', () => {
  const motor = loader();
  const velocity = new THREE.Vector3();
  let error = 0;
  for (let i = 0; i < 240; i++) {
    const dt = 1 / 60;
    const yaw = motor.root.rotation.y;
    if (i < 120) {
      motor.root.rotation.y += 0.43 * dt;
      velocity.set(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(2.9);
    } else velocity.setScalar(0);
    motor.root.position.addScaledVector(velocity, dt);
    motor.update(dt, velocity, 0);
    motor.feet.forEach((f, j) => {
      if (f.t < 0) error = Math.max(error, motor.rig.legs[j]!.foot.getWorldPosition(new THREE.Vector3()).distanceTo(f.ankle));
    });
  }
  expect(error).toBeLessThan(0.001);
  expect(motor.feet.every(f => f.t < 0)).toBe(true);
});

it.each([30, 60, 120])('drives forward, locks the support foot and brakes at %i Hz', hz => {
  const m = loader(), velocity = new THREE.Vector3();
  const { duration, wind } = T.titan.charge;
  m.gripping = true;
  m.legSpeed = 1.35;
  let drift = 0;
  for (let i = -Math.ceil(wind * hz); i <= (duration + 1) * hz; i++) {
    const t = i / hz;
    const step = chargeDistance(t) - chargeDistance(t - 1 / hz);
    m.chargeTime = t <= duration ? t : null;
    velocity.z = -step * hz;
    m.root.position.z -= step;
    m.update(1 / hz, velocity, 0);
    if (t > 0.25 && t < 1.5) {
      // Check the rendered chassis in world space, including the pelvis.
      const axis = new THREE.Vector3(0, 1, 0).transformDirection(m.rig.torso.matrixWorld);
      expect(axis.z).toBeLessThan(-0.19);
      expect(axis.z).toBeGreaterThan(-0.42);
    }
    m.feet.forEach((foot, j) => {
      drift = Math.max(drift, m.rig.legs[j]!.foot.getWorldPosition(new THREE.Vector3()).distanceTo(foot.ankle));
    });
  }
  expect(drift).toBeLessThan(0.001);
  expect(m.root.position.z).toBeCloseTo(-19.8);
  expect(Math.abs(m.rig.torso.rotation.x)).toBeLessThan(0.03);
});
