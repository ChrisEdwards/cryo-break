import * as THREE from 'three';
import { at, cbox, cyl, Kit, rod } from './models';
import type { Player } from '../game/player';
import { HAND_STRIDE, type Ladder } from '../game/climb';
import { T } from '../tuning';

function glove(side: number, mats: Record<string, THREE.Material>) {
  const wrist = new THREE.Group(), fingers: THREE.Group[] = [];
  const shell = new Kit();
  shell.add(mats.rubber, at(cbox(0.092, 0.103, 0.047, 0.016), 0, 0.003, 0));
  shell.add(mats.hullDark, at(cbox(0.077, 0.074, 0.023, 0.012), 0, -0.007, 0.023));
  shell.add(mats.steel, at(cbox(0.063, 0.025, 0.016, 0.006), 0, 0.018, 0.035));
  shell.add(mats.hazard, at(cbox(0.076, 0.018, 0.015, 0.004), 0, -0.033, 0.036));
  shell.add(mats.rubber, rod([0, -0.044, -0.006], [side * 0.075, -0.35, 0.15], 0.044, 12));
  shell.add(mats.hullDark, at(cyl(0.057, 0.10, 10), side * 0.024, -0.11, 0.029, -0.4, 0, side * 0.18));
  shell.add(mats.steel, rod([side * 0.041, -0.12, 0.066], [side * 0.07, -0.275, 0.133], 0.027, 8));
  shell.add(mats.rubber, rod([-side * 0.036, -0.032, 0], [-side * 0.068, 0.026, -0.016], 0.014, 8));
  shell.into(wrist);
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Group();
    finger.position.set(side * (i - 1.5) * 0.022, 0.042, 0.001);
    const h = [0.046, 0.054, 0.05, 0.038][i];
    const k = new Kit();
    k.add(mats.rubber, at(cbox(0.019, h, 0.025, 0.006), 0, h * 0.35, -0.004));
    k.add(mats.hullDark, at(cbox(0.016, h * 0.48, 0.011, 0.004), 0, h * 0.28, 0.011));
    k.add(mats.rubber, rod([0, h * 0.67, -0.006], [0, h * 0.84, -0.023], 0.009, 8));
    k.into(finger);
    wrist.add(finger); fingers.push(finger);
  }
  wrist.traverse((part) => { part.frustumCulled = false; });
  return { wrist, fingers, side };
}

/** Plant each glove on a physical rung for half the cycle. Reversing the climb reverses the same pose. */
export class ClimbHands {
  private hands;
  private work = 0;
  private view = new THREE.Vector3();
  private inverse = new THREE.Quaternion();
  private grip = new THREE.Vector3();
  private lastLadder: Ladder | null = null;
  private lastMechanism: THREE.Vector3 | null = null;

  constructor(private camera: THREE.PerspectiveCamera, mats: Record<string, THREE.Material>) {
    this.hands = [-1, 1].map((side) => glove(side, mats));
    for (const { wrist } of this.hands) camera.add(wrist);
  }

  private rung(ladder: Ladder, p: Player, side: number) {
    const { rungSpacing, rungStart } = T.climb;
    const cycle = p.climb.cadence / 2 + (side > 0 ? 0.5 : 0);
    const phase = cycle - Math.floor(cycle);
    const reach = THREE.MathUtils.smoothstep(phase, 0.5, 1);
    const contactHeight = (p.climb.cadence - 2 * phase) * HAND_STRIDE + T.player.eye + 0.46;
    const rung = Math.round((contactHeight - rungStart) / rungSpacing);
    const last = Math.floor((ladder.top.y - ladder.base.y + 0.22 - rungStart) / rungSpacing);
    const y = THREE.MathUtils.lerp(THREE.MathUtils.clamp(rung, 0, last),
      THREE.MathUtils.clamp(rung + 2 * T.climb.rungsPerReach, 0, last), reach);
    const release = phase > 0.5 ? Math.sin((phase - 0.5) * Math.PI * 2) : 0;
    this.grip.copy(ladder.base).addScaledVector(ladder.side, side * 0.326)
      .addScaledVector(ladder.out, 0.049 + release * 0.15);
    this.grip.y += rungStart + y * rungSpacing - 0.051;
    return release;
  }

  update(p: Player, world: THREE.PerspectiveCamera, mechanism: THREE.Vector3 | null, dt: number) {
    this.work = THREE.MathUtils.lerp(this.work, p.mantle || mechanism ? 1 : 0, 1 - Math.exp(-dt * 24));
    const vmFovScale = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(world.fov / 2));
    this.inverse.copy(world.quaternion).invert();
    this.lastLadder = p.climb.ladder ?? (p.climb.blend > 0.035 ? this.lastLadder : null);
    this.lastMechanism = mechanism ?? (this.work > 0.035 && !p.mantle ? this.lastMechanism : null);
    const ladder = this.lastLadder, control = this.lastMechanism;
    for (const { wrist, fingers, side } of this.hands) {
      const hold = control && side < 0 ? 0 : this.work;
      let weight = Math.max(p.climb.blend, hold);
      let reach = 0;
      this.view.set(side * 0.22, -0.16, -0.48);
      if (ladder || (control && side > 0)) {
        if (ladder) reach = this.rung(ladder, p, side);
        else this.grip.copy(control!);
        this.view.copy(this.grip).sub(world.position).applyQuaternion(this.inverse);
        weight *= THREE.MathUtils.smoothstep(-this.view.z, 0.08, 0.26);
        // Match the rung on-screen with the separate viewmodel camera's FOV.
        const depth = THREE.MathUtils.clamp(-this.view.z, 0.36, 0.68);
        const projection = vmFovScale * depth / Math.max(-this.view.z, 0.08);
        this.view.set(this.view.x * projection, this.view.y * projection, -depth);
      }
      wrist.visible = weight > 0.035;
      if (!wrist.visible) continue;
      wrist.position.set(this.view.x, this.view.y - (1 - weight) * 0.45, this.view.z);
      wrist.rotation.set(-0.20 - reach * 0.44 + p.pitch * 0.42, side * 0.14, side * (-0.14 + reach * 0.12));
      for (const finger of fingers) finger.rotation.x = 0.83 - reach * 1.12;
    }
  }
}
