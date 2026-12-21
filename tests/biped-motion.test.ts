import { expect, it } from 'vitest';
import { Group, MeshStandardMaterial, Vector3 } from 'three';
import { BipedMotion } from '../src/game/biped-motion';
import { ROBOT_SKINS } from '../src/render/robot-skins';
import { PRIME_SCALE } from '../src/render/robots';

function robot(kind: 'bulwark' | 'prime' | 'torch') {
  const root = new Group(), m = new MeshStandardMaterial();
  const rig = ROBOT_SKINS[kind].build(root, { armor: m, dark: m, rubber: m, eye: m, steel: m });
  const scale = kind === 'prime' ? PRIME_SCALE : 1;
  root.scale.setScalar(scale);
  const motor = new BipedMotion(rig, scale);
  const soles = () => rig.joints.map(j => j.ankle.localToWorld(new Vector3(0, -0.1, -0.22)));
  return { root, motor, rig, soles };
}

for (const kind of ['bulwark', 'prime', 'torch'] as const) {
  it.each([30, 60, 120])(kind + ' keeps a planted toe through travel and turns at %i Hz', hz => {
    const { root, motor, soles } = robot(kind);
    let contacts = 0, drift = 0;
    const tick = () => motor.pose(1/hz, root.position, root.rotation.y, 'walk', 0, 0, () => contacts++);
    tick();
    for (const [speed, side, turn] of [[3.6,0,0], [0,0,2.6], [0,1.2,0], [-2,0,0], [3.6,0,-2.6]]) {
      let last = soles();
      for (let i = 0; i < hz; i++) {
        root.rotation.y += turn/hz;
        root.translateZ(-speed/hz); root.translateX(side/hz);
        tick();
        const now = soles();
        drift = Math.max(drift, Math.min(...now.map((v,i) => v.distanceTo(last[i]))));
        last = now;
      }
      for (let i = 0; i < hz; i++) tick();
      const stopped = contacts;
      for (let i = 0; i < hz; i++) tick();
      expect(contacts).toBe(stopped);
      for (const v of soles()) expect(Math.abs(v.y)).toBeLessThan(0.001);
    }
    expect(contacts).toBeGreaterThan(12);
    expect(drift).toBeLessThan(0.001);
  });
}

it('Prime raises both gauntlets, strikes on cue and recovers after a warp', () => {
  const { root, motor, rig, soles } = robot('prime');
  const hands = () => rig.arms.map(a => a.elbow.localToWorld(new Vector3(0, -0.55, 0)).y);
  for (let i = 0; i <= 48; i++) {
    motor.pose(1/60, root.position, 0, 'slam', i/48, 0, () => {});
    if (i === 33) {
      for (const y of hands()) expect(y).toBeGreaterThan(4);
      expect(soles()[0].y).toBeCloseTo(0, 5);
      expect(soles()[1].y).toBeGreaterThan(0.75);
    }
  }
  for (const y of hands()) expect(y).toBeLessThan(2.1);
  for (const toe of soles()) expect(toe.y).toBeCloseTo(0, 5);
  root.position.set(34, 12, -25); motor.reset();
  for (let i = 0; i < 60; i++) motor.pose(1/60, root.position, 0, 'walk', 0, 0, () => { throw Error('phantom landing'); });
  for (const v of soles()) expect(v.y).toBeCloseTo(12, 5);
});
