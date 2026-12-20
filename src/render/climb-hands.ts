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
function fit(segment: THREE.Group, start: THREE.Vector3, end: THREE.Vector3, width: number, normal = Z) {
  const y = start.clone().sub(end);
  segment.scale.set(width, y.length() / 0.30, width);
  y.normalize();
  const x = new V().crossVectors(y, normal);
  if (x.lengthSq() < 0.0001) x.set(1, 0, 0);
  x.normalize();
  segment.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new V().crossVectors(x, y)));
  segment.position.copy(start);
}

// Solve from the palm socket, not the cuff. The offset from the elbow to
// the cylinder centre includes the bent wrist and the thickness of the grip.
export function solveArm(side: number, socket: THREE.Vector3, preferred: THREE.Quaternion,
  radius: number, release: number, overhand = false) {
  const shoulder = new V(side * suit.shoulderWidth, -0.22, 0.14);
  const bend = suit.wristLimit * (0.68 - 0.55 * release);
  const along = suit.foreLength * Math.cos(bend) + 0.082 * suit.gloveScale;
  const across = suit.foreLength * Math.sin(bend) + (radius + 0.021) * suit.gloveScale;
  const reach = Math.hypot(along, across);
  const max = suit.upperLength + reach - 0.012;
  // Slide distant targets along their view ray. Their screen position stays
  // fixed and the elbow never locks or forces the fabric to stretch.
  if (socket.distanceToSquared(shoulder) > max * max) {
    socket.normalize();
    const dot = socket.dot(shoulder);
    socket.multiplyScalar(dot + Math.sqrt(dot * dot + max * max - shoulder.lengthSq()));
  }
  const axis = socket.clone().sub(shoulder);
  const d = axis.length();
  axis.normalize();
  const run = (d * d + suit.upperLength ** 2 - reach ** 2) / (2 * d);
  const pole = overhand ? new V(side * 0.45, -1, 0) : new V(side * 0.65, -1, -0.12);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const elbow = shoulder.clone().addScaledVector(axis, run)
    .addScaledVector(pole, Math.sqrt(Math.max(0, suit.upperLength ** 2 - run ** 2)));
  const forward = socket.clone().sub(elbow).normalize();
  // Preserve roll around the approach vector. Swing the entire forearm with
  // the handle instead of twisting the cuff away from the sleeve.
  const desired = new V(0, along, -across).normalize().applyQuaternion(preferred);
  const orientation = new THREE.Quaternion().setFromUnitVectors(desired, forward).multiply(preferred);
  const wrist = elbow.clone().add(new V(0, Math.cos(bend), -Math.sin(bend))
    .applyQuaternion(orientation).multiplyScalar(suit.foreLength));
  return { shoulder, elbow, wrist, orientation };
}

/** Both hands grip the upper rim from outside. The returning glove
 * lifts away from the rim while the other follows its rotation. */
export function valveStroke(progress: number, side: number) {
  // One clock hour is 30 degrees. Start at ten and two, push together
  // through 15 degrees, then let the left hand return to nine.
  const hours = progress * (1 + 2 * T.valve.pulls);
  let clock: number, release = 0;
  if (hours < 1) {
    clock = side * 2 + hours;
    if (side < 0 && hours > 0.5) {
      const t = 2 * hours - 1;
      clock = THREE.MathUtils.lerp(-1.5, -3, THREE.MathUtils.smoothstep(t, 0, 1));
      release = Math.sin(t * Math.PI) ** 2;
    }
  } else {
    // Left pulls 9 → 11, right pulls 1 → 3. Each return stays outside
    // the rim and keeps the other hand clear of the twelve o'clock spoke.
    const phase = ((hours - 1) / 2 + (side > 0 ? 1 : 0)) % 2;
    // Let the pulling hand lead while the other unhooks, then catch up
    // before the next stroke. Mirrored travel reads as pumping both arms.
    const returning = phase - 1;
    const t = phase <= 1 ? phase : 1 - returning + 0.19 * Math.sin(Math.PI * returning);
    clock = side * 2 - 1 + 2 * t;
    if (phase > 1) release = Math.sin(returning * Math.PI);
  }
  const angle = -clock * Math.PI / 6;
  const rotation = new THREE.Quaternion().setFromAxisAngle(Z, angle);
  const offset = new V(0, T.valve.rimRadius + release * suit.wheelLift, release * suit.wheelRetreat).applyQuaternion(rotation);
  // The back of the glove faces out, fingers hooked over the rim toward
  // the wall. Let the elbow absorb part of the roll at the end of the pull.
  rotation.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, angle * 0.48, 'ZXY'));
  return { offset, rotation, release };
}

/** Plant each glove on a physical rung for half the cycle. Reversing the climb reverses the same pose. */
export class ClimbHands {
  private hands;
  private work = 0;
  private view = new THREE.Vector3();
  private inverse = new THREE.Quaternion();
  private grip = new THREE.Vector3();
  private elapsed = Infinity;

  get weaponLower() {
    return 1 - THREE.MathUtils.smoothstep(this.elapsed, suit.drawStart, suit.drawStart + suit.drawDuration);
  }

  // A deliberate attack can interrupt the cosmetic recovery.
  finishReturn() { this.elapsed = Infinity; }

  private lastMechanism: Grip = null;
  private workSide = 1;

  constructor(private camera: THREE.PerspectiveCamera) {
    const mats = suitMaterials();
    this.hands = [-1, 1].map(side => {
      const arm = pressureArm(side, mats);
      const root = new THREE.Group();
      root.add(arm.hand, arm.forearm, arm.upper);
      root.visible = false;
      camera.add(root);
      const pose = { socket: new V(), frame: new THREE.Quaternion(), radius: 0, close: 0, release: 0, wheel: false };
      return { ...arm, root, pose };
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
    const ladder = p.climb.ladder;
    const returning = !ladder && !p.mantle && !mechanism;
    this.elapsed = returning ? this.elapsed + dt : 0;
    if (returning) {
      this.lastMechanism = null;
      this.work = 0;
      if (this.elapsed >= suit.withdraw) {
        for (const arm of this.hands) arm.root.visible = false;
        return;
      }
    }
    // Settle both palms before the first visible movement of the wheel.
    const rate = mechanism?.kind === 'valve' ? 5 / (T.valve.seconds * T.valve.plant) : suit.reachRate;
    this.work = THREE.MathUtils.lerp(this.work, p.mantle || mechanism ? 1 : 0, 1 - Math.exp(-dt * rate));
    const vmFovScale = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(world.fov / 2));
    this.inverse.copy(world.quaternion).invert();
    // Choose once per pull. Crossing the centre of the screen during the
    // stroke must never swap hands.
    if (mechanism && !this.lastMechanism) {
      const x = this.view.copy(mechanism.center).sub(world.position).applyQuaternion(this.inverse).x;
      this.workSide = mechanism.kind === 'lever' && x < suit.leftReach ? -1 : 1;
    }
    this.lastMechanism = mechanism;
    const control = mechanism;
    for (const arm of this.hands) {
      const { root, side, curl, pose } = arm;
      if (returning) {
        if (!root.visible) continue;
        // Leave the last contact in camera space. Looking away or jumping
        // off a ladder mustn't drag a released hand back to the object.
        const t = this.elapsed / suit.withdraw;
        const detach = THREE.MathUtils.smoothstep(t, 0, 0.45);
        const drop = THREE.MathUtils.smoothstep(t, 0.14, 1);
        const socket = this.view.copy(pose.socket);
        socket.x += (side * 0.21 - socket.x) * drop + side * 0.035 * detach;
        socket.y += 0.036 * detach - (0.405 + pose.socket.y) * drop;
        socket.z += (-0.33 - socket.z) * THREE.MathUtils.smoothstep(t, 0, 0.86);
        const frame = pose.frame.clone().slerp(new THREE.Quaternion().setFromEuler(
          new THREE.Euler(-0.7, 0, side * 0.22)), drop);
        curl(THREE.MathUtils.lerp(pose.close, 0.28, detach), pose.radius);
        this.place(arm, frame, pose.radius, pose.release, pose.wheel);
        continue;
      }
      const wheel = control?.kind === 'valve';
      let weight = ladder ? p.climb.blend : control && !wheel && side !== this.workSide ? 0 : this.work;
      root.visible = weight > 0.035;
      if (!root.visible) continue;
      let release = 0, radius = 0.034;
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
            radius = T.valve.tubeRadius;
            const stroke = valveStroke(control.progress, side);
            release = stroke.release;
            this.grip.add(stroke.offset.applyQuaternion(frame));
            frame.multiply(stroke.rotation);
          } else if (control.kind === 'crank') {
            frame.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2));
          }
        }
        this.view.copy(this.grip).sub(world.position).applyQuaternion(this.inverse);
        const distance = -this.view.z;
        weight *= THREE.MathUtils.smoothstep(distance, 0.08, 0.26);
        root.visible = weight > 0.035;
        if (!root.visible) continue;
        const depth = THREE.MathUtils.clamp(distance, suit.nearDepth, wheel ? suit.wheelDepth : suit.farDepth);
        const projection = vmFovScale * depth / Math.max(distance, 0.08);
        this.view.set(this.view.x * projection, this.view.y * projection, -depth);
        frame.premultiply(this.inverse);
      } else {
        this.view.set(side * 0.19, -0.15, -0.43);
        release = 0.85;
        frame.setFromEuler(new THREE.Euler(-0.98, 0, side * 0.18));
      }
      const close = weight * (1 - release * (wheel ? 0.52 : 1));
      curl(close, radius);
      this.view.y -= (1 - weight) * 0.62;
      pose.socket.copy(this.view);
      pose.frame.copy(frame);
      Object.assign(pose, { radius, close, release, wheel });
      this.place(arm, frame, radius, release, wheel);
    }
  }

  private place({ side, hand, forearm, upper }: ReturnType<typeof pressureArm>, frame: THREE.Quaternion,
    radius: number, release: number, wheel: boolean) {
    const { shoulder, elbow, wrist, orientation } = solveArm(side, this.view, frame, radius, release, wheel);
    hand.scale.setScalar(suit.gloveScale);
    hand.quaternion.copy(orientation);
    hand.position.copy(wrist).add(new V(0, 0.034 * suit.gloveScale, 0).applyQuaternion(orientation));
    fit(forearm, wrist, elbow, suit.sleeveScale, Z.clone().applyQuaternion(orientation));
    fit(upper, elbow, shoulder, suit.sleeveScale);
  }
}
