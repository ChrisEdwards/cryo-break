import * as THREE from 'three';
import { pressureArm, suitMaterials } from './pressure-suit';
import type { HandGear } from '../game/hand-gear';
import type { Player } from '../game/player';
import { HAND_STRIDE, type Ladder } from '../game/climb';
import { T } from '../tuning';

type Grip = ReturnType<HandGear['workingGrip']>;
const V = THREE.Vector3, Z = new V(0, 0, 1);
const suit = T.suit;

// The cuff is fixed to the hand. Bend the sleeve around an outward elbow,
// keeping the shoulder end entirely behind the view camera even at wide FOV.
function fit(segment: THREE.Group, start: THREE.Vector3, end: THREE.Vector3, width: number) {
  const y = start.clone().sub(end);
  segment.scale.set(width, y.length() / 0.30, width);
  y.normalize();
  const x = new V().crossVectors(y, Z);
  if (x.lengthSq() < 0.0001) x.set(1, 0, 0);
  x.normalize();
  segment.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new V().crossVectors(x, y)));
  segment.position.copy(start);
}

/** Plant each glove on a physical rung for half the cycle. Reversing the climb reverses the same pose. */
export class ClimbHands {
  private hands;
  private work = 0;
  private view = new THREE.Vector3();
  private inverse = new THREE.Quaternion();
  private grip = new THREE.Vector3();
  private lastLadder: Ladder | null = null;
  private lastMechanism: Grip = null;

  constructor(private camera: THREE.PerspectiveCamera) {
    const mats = suitMaterials();
    this.hands = [-1, 1].map(side => {
      const arm = pressureArm(side, mats);
      const root = new THREE.Group();
      root.add(arm.hand, arm.forearm, arm.upper);
      root.visible = false;
      camera.add(root);
      return { ...arm, root };
    });
  }

  private rung(ladder: Ladder, p: Player, side: number) {
    const { rungSpacing, rungStart } = T.climb;
    const cycle = p.climb.cadence / 2 + (side > 0 ? 0.5 : 0);
    const phase = cycle - Math.floor(cycle);
    const reach = THREE.MathUtils.smoothstep(phase, 0.5, 1);
    const contactHeight = (p.climb.cadence - 2 * phase) * HAND_STRIDE + T.player.eye + 0.33;
    const rung = Math.round((contactHeight - rungStart) / rungSpacing);
    const last = Math.floor((ladder.top.y - ladder.base.y + 0.22 - rungStart) / rungSpacing);
    const y = THREE.MathUtils.lerp(THREE.MathUtils.clamp(rung, 0, last),
      THREE.MathUtils.clamp(rung + 2 * T.climb.rungsPerReach, 0, last), reach);
    const release = phase > 0.5 ? Math.sin((phase - 0.5) * Math.PI * 2) : 0;
    this.grip.copy(ladder.base).addScaledVector(ladder.side, side * 0.326)
      .addScaledVector(ladder.out, release * 0.13);
    this.grip.y += rungStart + y * rungSpacing;
    return release;
  }

  update(p: Player, world: THREE.PerspectiveCamera, mechanism: Grip, dt: number) {
    this.work = THREE.MathUtils.lerp(this.work, p.mantle || mechanism ? 1 : 0, 1 - Math.exp(-dt * suit.reachRate));
    const vmFovScale = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(world.fov / 2));
    this.inverse.copy(world.quaternion).invert();
    this.lastLadder = p.climb.ladder ?? (p.climb.blend > 0.035 ? this.lastLadder : null);
    this.lastMechanism = mechanism ?? (this.work > 0.035 && !p.mantle ? this.lastMechanism : null);
    const ladder = this.lastLadder, control = this.lastMechanism;
    for (const { root, hand, forearm, upper, side, curl } of this.hands) {
      const wheel = control?.kind === 'valve';
      let weight = Math.max(p.climb.blend, control && !wheel && side < 0 ? 0 : this.work);
      root.visible = weight > 0.035;
      if (!root.visible) continue;
      let release = 0, radius = 0.034, size = 1;
      const frame = new THREE.Quaternion();
      if (ladder || control) {
        if (ladder) {
          release = this.rung(ladder, p, side);
          radius = 0.051;
          frame.setFromUnitVectors(Z, ladder.out);
        } else if (control) {
          this.grip.copy(control.center);
          frame.copy(control.rotation);
          if (wheel) {
            radius = 0.021;
            const cycle = (control.progress * T.climb.valveStrokes + (side < 0 ? 1 : 0)) % 2;
            const t = cycle <= 1 ? cycle : 1 - THREE.MathUtils.smoothstep(cycle, 1, 2);
            release = cycle <= 1 ? 0 : Math.sin((cycle - 1) * Math.PI);
            const angle = (side + 0.5 - t) * Math.PI / 2;
            frame.multiply(new THREE.Quaternion().setFromAxisAngle(Z, angle));
            this.grip.add(new V(0, -0.176 - release * 0.046, release * 0.095).applyQuaternion(frame));
          } else if (control.kind === 'crank') {
            frame.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2));
          }
        }
        this.view.copy(this.grip).sub(world.position).applyQuaternion(this.inverse);
        const distance = -this.view.z;
        weight *= THREE.MathUtils.smoothstep(distance, 0.08, 0.26);
        root.visible = weight > 0.035;
        if (!root.visible) continue;
        const depth = THREE.MathUtils.clamp(distance, suit.nearDepth, suit.farDepth);
        const projection = vmFovScale * depth / Math.max(distance, 0.08);
        this.view.set(this.view.x * projection, this.view.y * projection, -depth);
        size = THREE.MathUtils.clamp(projection, 0.78, 1.18);
        frame.premultiply(this.inverse);
      } else {
        this.view.set(side * 0.19, -0.15, -0.43);
        release = 0.85;
        frame.setFromEuler(new THREE.Euler(-0.98, 0, side * 0.18));
      }
      const close = weight * (1 - release);
      curl(close, radius);
      hand.scale.setScalar(size);
      hand.quaternion.copy(frame);
      hand.rotateX(-0.14 - release * 0.42);
      hand.position.copy(this.view).add(new V(0, -0.048, radius + 0.025).multiplyScalar(size).applyQuaternion(frame));
      hand.position.y -= (1 - weight) * 0.58;
      const wrist = new V(0, -0.034 * size, 0).applyQuaternion(hand.quaternion).add(hand.position);
      const shoulder = new V(side * suit.shoulderWidth, -0.24, 0.2);
      const elbow = wrist.clone().lerp(shoulder, 0.37);
      elbow.x += side * 0.16;
      elbow.y -= suit.elbowDrop;
      fit(forearm, wrist, elbow, size);
      fit(upper, elbow, shoulder, size);
    }
  }
}
