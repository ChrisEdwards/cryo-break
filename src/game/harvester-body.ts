// The Harvester's body with no game attached (render/robots-harvester.ts is the model): puts a hand anywhere and solves
// the arm behind it. The upper arm never changes length; the forearm runs its tube out when the reach needs it.
import * as THREE from 'three';
import type { RobotMats } from '../render/robots';
import { HARVESTER, type HarvesterRig } from '../render/robots-harvester';
import { ROBOT_SKINS } from '../render/robot-skins';

type V = THREE.Vector3;
const v = () => new THREE.Vector3();
const { upper: U, fore: [IN, OUT], wrist: WRIST, center: CENTER, shoulder: [SX, SY, SZ], knuckle: KNUCKLE } = HARVESTER;
const _wrist = v(), _dir = v(), _bend = v(), _elbow = v(), _x = v(), _y = v(), _z = v(), _m = new THREE.Matrix4(), _turn = new THREE.Quaternion();
/** rad/s: how fast an elbow can swing round the line from shoulder to wrist */
const ELBOW_SPEED = 13;

/** A turn whose y runs along `y` and whose z is as near `z` as that allows. */
export function handTurn(y: V, z: V, out = new THREE.Quaternion()) {
  _y.copy(y).normalize(); _x.crossVectors(_y, z).normalize(); _z.crossVectors(_x, _y);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
/** the hand held as a foot: knuckles down, its bar across the way it faces */
export const footTurn = (yaw: number, out = new THREE.Quaternion()) => handTurn(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), out);

export class HarvesterBody {
  readonly rig: HarvesterRig;
  constructor(readonly root: THREE.Object3D, mats: RobotMats) { this.rig = ROBOT_SKINS.harvester.build(root, mats); }

  private bends: { dir: V; bend: V }[] = [];

  /** how far the chest was last moved */
  readonly shift = v();

  /** Tips the chest about its own middle and moves it by `shift`. */
  chest(pitch: number, roll: number, shift: V, yaw = 0) {
    const t = this.rig.torso;
    this.shift.copy(shift);
    t.rotation.set(pitch, yaw, roll, 'YXZ');
    t.position.set(0, -CENTER, 0).applyQuaternion(t.quaternion).add(shift);
    t.position.y += CENTER;
    t.updateMatrix();
  }

  /** Hand `i` at `grip` (the middle of what it holds, in the root's space), its elbow bent toward `pole`. `open`: fingers, 0 shut.
   *  `slack`: m of tube run out beyond what the reach needs, which bends the elbow.
   *  `dt`: s since the last pose. The elbow then swings round the arm at a joint's speed instead of jumping to a new side. */
  reach(i: number, grip: V, turn: THREE.Quaternion, pole: V, open = 0, blade = 0, slack = 0, dt = Infinity) {
    const arm = this.rig.arms[i]!, hip = _bend.set(arm.side * SX, CENTER + SY, arm.fore * SZ).applyMatrix4(this.rig.torso.matrix).clone();
    _wrist.set(0, -WRIST, 0).applyQuaternion(turn).add(grip);
    _dir.copy(_wrist).sub(hip);
    const d = Math.max(0.12, _dir.length()); _dir.divideScalar(d);
    // With a hand right under its shoulder the elbow could only fold down to the deck. Running the tube out lifts it.
    const cramped = THREE.MathUtils.lerp(slack, 0.42 * (1 - THREE.MathUtils.smoothstep(d, 0.45, 1.1)), THREE.MathUtils.smoothstep(-_dir.y * d, 0, 0.4));
    const L = Math.min(U + d - 0.04, cramped + THREE.MathUtils.clamp(Math.max(THREE.MathUtils.lerp(IN, OUT, THREE.MathUtils.smoothstep(d, 1.5, 2.8)), d - U + 0.03), IN, Math.max(OUT, d - U)));
    const along = THREE.MathUtils.clamp((U * U + d * d - L * L) / (2 * d), -U, U), rise = Math.sqrt(Math.max(0, U * U - along * along));
    _bend.copy(pole).addScaledVector(_dir, -pole.dot(_dir)).normalize();
    const was = this.bends[i];
    if (was && dt < 1) {
      was.bend.applyQuaternion(_turn.setFromUnitVectors(was.dir, _dir)).addScaledVector(_dir, -was.bend.dot(_dir)).normalize();
      const angle = Math.atan2(_y.crossVectors(was.bend, _bend).dot(_dir), was.bend.dot(_bend)), most = ELBOW_SPEED * dt;
      _bend.copy(was.bend.applyAxisAngle(_dir, THREE.MathUtils.clamp(angle, -most, most)));
      was.dir.copy(_dir);
    } else this.bends[i] = { dir: _dir.clone(), bend: _bend.clone() };
    _elbow.copy(hip).addScaledVector(_dir, along).addScaledVector(_bend, rise);
    const axle = v().crossVectors(_bend, _dir).normalize();
    this.lay(arm.upper, hip, _elbow, axle);
    this.lay(arm.lower, _elbow, _wrist, axle);
    arm.tube.position.copy(_wrist); arm.tube.quaternion.copy(arm.lower.quaternion);
    arm.hand.position.copy(grip); arm.hand.quaternion.copy(turn);
    for (const { bone, out } of arm.fingers) bone.rotation.z = -out * open * 0.95;
    if (arm.blade) arm.blade.rotation.z = arm.side * Math.PI * (1 - blade);
  }
  private lay(bone: THREE.Bone, from: V, to: V, axle: V) {
    bone.position.copy(from);
    _y.copy(to).sub(from).normalize(); _z.crossVectors(axle, _y);
    bone.quaternion.setFromRotationMatrix(_m.makeBasis(axle, _y, _z));
  }

  /** Poses to judge the model by, standing at the origin: `hang` holds a rail 2.88 m up. */
  show(pose: 'stand' | 'hang' | 'windup' | 'lunge') {
    const up = new THREE.Vector3(0, 1, 0), ahead = new THREE.Vector3(0, 0, -1), foot = footTurn(0), lift = v();
    if (pose === 'windup') this.chest(0.2, 0, lift.set(0, -0.12, 0)); else this.chest(pose === 'lunge' ? -0.28 : 0, 0, lift.set(0, 0, 0));
    for (const [i, { side, fore }] of this.rig.arms.entries()) {
      const s = side;
      if (pose === 'hang') this.reach(i, v().set(0, CENTER + 2.23, (fore < 0 ? -1 : 1) * (side < 0 ? 0.22 : 0.39)), handTurn(up, ahead), v().set(s, -0.25, 0));
      else if (pose === 'stand' || fore > 0) this.reach(i, v().set(s * (pose === 'stand' ? 1.05 : 1.2), KNUCKLE, fore * (pose === 'stand' ? 0.85 : 1.15)), foot, v().set(s * 0.6, 0.7, fore * 0.2));
      else if (pose === 'windup') this.reach(i, v().set(s * 1.0, 1.42, -0.42), handTurn(v().set(s * 0.2, 0.75, -0.6), v().set(0, 0.6, 0.75)), v().set(s, 0.35, 0.4), 0.5, 1);
      else this.reach(i, v().set(s * 0.32, 0.75, -1.9), handTurn(v().set(-s * 0.12, 0, -1), up), v().set(s, 0.35, 0), 0.8, 1);
    }
  }
}
