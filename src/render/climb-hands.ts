// The player's hands on what they hold: ladder rungs, valve wheels, levers, cranks and buttons, and the edge they pull themselves over.
//
// The weapon scene has its own lens and is drawn over the world, so three things keep a hand on its bar:
// - `stage` squeezes the picture so that it matches the world's lens, whatever the field of view.
// - The arms and what they hold are drawn nearer than they are by one shared scale, `k`, which leaves everything where it was on screen.
// - An unseen copy of the held thing (`Stand`) hides whatever is behind it, so fingers go round a bar and out of sight.
import * as THREE from 'three';
import { pressureArm, suitMaterials } from './pressure-suit';
import { HAND, pose as fingersFor, REACH, shoulderAt, solveArm, type Fingers, type Solved } from './grip';
import { LEVER, slap, type HandGear } from '../game/hand-gear';
import type { Player } from '../game/player';
import { HAND_STRIDE, type Ladder } from '../game/climb';
import { T } from '../tuning';

type Grip = ReturnType<HandGear['workingGrip']>;
const V = THREE.Vector3, Z = new V(0, 0, 1), { clamp, lerp, smoothstep } = THREE.MathUtils;
const suit = T.suit;

/** Stretch a length of sleeve from one joint to the next. */
function fit(segment: THREE.Group, start: THREE.Vector3, end: THREE.Vector3, width: number, normal: THREE.Vector3) {
  const y = start.clone().sub(end);
  segment.scale.set(width, y.length() / 0.30, width);
  y.normalize();
  const x = new V().crossVectors(y, normal);
  if (x.lengthSq() < 0.0001) x.set(1, 0, 0);
  x.normalize();
  segment.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new V().crossVectors(x, y)));
  segment.position.copy(start);
}

// Shared by every level's hands: only the one in use is in the scene when a level is thrown away.
const RUNG = new THREE.CylinderGeometry(T.climb.rungGrip, T.climb.rungGrip, 1.02, 20).rotateZ(Math.PI / 2);
const SLAB = new THREE.BoxGeometry(2.4, 0.8, 0.8).translate(0, -0.4, -0.4);

/** Copies of what is being held that only fill the depth buffer. */
class Stand {
  readonly group = new THREE.Group();
  private mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  private pool: THREE.Mesh[] = [];
  private used = 0;
  constructor() {
    this.group.matrixAutoUpdate = false;
    this.add(RUNG, new THREE.Matrix4()); // one is always there, for the shaders to be made ready with the level
    this.group.visible = false;
  }
  private add(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4) {
    let mesh = this.pool[this.used++];
    if (!mesh) {
      mesh = new THREE.Mesh(geometry, this.mat);
      mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = -10;
      this.pool.push(mesh); this.group.add(mesh);
    }
    mesh.geometry = geometry; mesh.matrix.copy(matrix); mesh.visible = true;
  }
  private frame(x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, at: THREE.Vector3) { return new THREE.Matrix4().makeBasis(x, y, z).setPosition(at); }
  rungs(ladder: Ladder, heights: readonly number[]) {
    this.used = 0;
    for (const y of heights) this.add(RUNG, this.frame(ladder.side, Y, ladder.out, ladder.base.clone().setY(ladder.base.y + y)));
    this.trim();
  }
  meshes(solid: readonly THREE.Mesh[]) {
    this.used = 0;
    for (const m of solid) { m.updateWorldMatrix(true, false); this.add(m.geometry, m.matrixWorld); }
    this.trim();
  }
  /** The top and face of the edge being climbed over. */
  ledge(lip: THREE.Vector3, ahead: THREE.Vector3, right: THREE.Vector3) {
    this.used = 0;
    this.add(SLAB, this.frame(right, Y, ahead.clone().negate(), lip));
    this.trim();
  }
  private trim() { for (let i = this.used; i < this.pool.length; i++) this.pool[i]!.visible = false; }
}
const Y = new V(0, 1, 0);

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
  // The rim runs straight across the palm, so the hand's X follows it round. The back of the glove faces out.
  rotation.multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), -Math.PI / 2));
  return { offset, rotation, release };
}

/** What one hand is doing, in view space before the shared scale is applied. */
interface Want { at: THREE.Vector3; axis: THREE.Vector3; radius: number; release: number; flat: THREE.Vector3 | null; weight: number }
interface Pose { socket: THREE.Vector3; axis: THREE.Vector3; radius: number; close: number; slant: number; flat: boolean }

/** From this weight on the hand is on the bar, and only then is it closed. */
const HELD = 0.97;
const tight = (hold: number) => smoothstep(hold, 0.62, HELD);

/** Plant each glove on a physical rung for half the cycle. Reversing the climb reverses the same pose. */
export class ClimbHands {
  private stage = new THREE.Group();
  private stand = new Stand();
  private hands;
  private work = 0;
  private inverse = new THREE.Quaternion();
  private elapsed = Infinity;
  /** How much nearer than life the arms and what they hold are drawn. */
  private k: number = suit.viewScale;

  get weaponLower() {
    return 1 - smoothstep(this.elapsed, suit.drawStart, suit.drawStart + suit.drawDuration);
  }

  // A deliberate attack can interrupt the cosmetic recovery.
  finishReturn() { this.elapsed = Infinity; }

  private lastMechanism: Grip = null;
  private workSide = 1;

  constructor(private camera: THREE.PerspectiveCamera, mats = suitMaterials()) {
    camera.add(this.stage);
    this.stage.add(this.stand.group);
    this.hands = [-1, 1].map(side => {
      const arm = pressureArm(side, mats);
      const root = new THREE.Group();
      root.add(arm.hand, arm.forearm, arm.upper);
      root.visible = false;
      this.stage.add(root);
      const pose: Pose = { socket: new V(), axis: new V(1, 0, 0), radius: 0, close: 0, slant: 0, flat: false };
      return { ...arm, root, pose, surface: null as THREE.Vector3 | null, joints: null as Solved['joints'] | null, fingers: null as Fingers | null };
    });
  }

  /** The hands as they are drawn: joint angles, and where each one is in view space. For tests and playtest scripts. */
  get posed() {
    return this.hands.filter(h => h.root.visible).map(({ side, root, hand, pose, joints, fingers }) => ({ side, root, hand, pose, joints: joints!, fingers: fingers! }));
  }
  /** View space as the arms see it, to the world. */
  toWorld(world: THREE.Camera) { return new THREE.Matrix4().makeScale(1 / this.k, 1 / this.k, 1 / this.k).premultiply(world.matrixWorld); }

  private rung(ladder: Ladder, p: Player, side: number) {
    const { rungSpacing, rungStart, rungsPerReach } = T.climb;
    const cycle = p.climb.cadence / 2 + (side > 0 ? 0.5 : 0);
    const phase = cycle - Math.floor(cycle);
    // let go, travel, then close again: the hand is off the rungs whenever it is moving past one
    const reach = smoothstep(phase, 0.56, 0.95);
    const contactHeight = (p.climb.cadence - 2 * phase) * HAND_STRIDE + T.player.eye + 0.33;
    const rung = Math.round((contactHeight - rungStart) / rungSpacing);
    const last = Math.floor((ladder.top.y - ladder.base.y + 0.22 - rungStart) / rungSpacing);
    const from = clamp(rung, 0, last), to = clamp(rung + 2 * rungsPerReach, 0, last);
    const release = to === from ? 0 : smoothstep(phase, 0.5, 0.62) * (1 - smoothstep(phase, 0.88, 0.99));
    const at = ladder.base.clone().addScaledVector(ladder.side, side * 0.326).addScaledVector(ladder.out, release * suit.rungClear);
    at.y += rungStart + lerp(from, to, reach) * rungSpacing;
    return { at, release, heights: [from, to].map(i => rungStart + i * rungSpacing) };
  }

  /** What each hand should be holding, from the player's eye. */
  private wants(p: Player, world: THREE.PerspectiveCamera, control: Grip): (Want | null)[] {
    const ladder = p.climb.ladder, view = (v: THREE.Vector3) => v.sub(world.position).applyQuaternion(this.inverse);
    const turn = (v: THREE.Vector3) => v.applyQuaternion(this.inverse);
    if (ladder) {
      const heights = new Set<number>();
      const wants = this.hands.map(({ side }) => {
        const { at, release, heights: h } = this.rung(ladder, p, side);
        for (const y of h) heights.add(y);
        return { at: view(at), axis: turn(ladder.side.clone()), radius: T.climb.rungGrip, release, flat: null, weight: p.climb.blend };
      });
      this.stand.rungs(ladder, [...heights]);
      return wants;
    }
    if (control) {
      this.stand.meshes(control.solid);
      const { center, rotation, kind } = control;
      return this.hands.map(({ side }) => {
        if (kind === 'valve') {
          const stroke = valveStroke(control.progress, side), frame = rotation.clone().multiply(stroke.rotation);
          return { at: view(stroke.offset.applyQuaternion(rotation).add(center)), axis: turn(new V(1, 0, 0).applyQuaternion(frame)),
            radius: T.valve.tubeRadius, release: stroke.release, flat: null, weight: this.work };
        }
        if (side !== this.workSide) return null;
        if (kind === 'button') {
          // An open palm, square to you: up, then down flat on the cap.
          const normal = new V(0, 0, 1).applyQuaternion(rotation), across = new V(1, 0, 0).applyQuaternion(world.quaternion);
          across.addScaledVector(normal, -across.dot(normal)).normalize();
          const swing = slap(control.progress);
          return { at: view(center.clone().addScaledVector(normal, swing.off)), axis: turn(across), radius: 0, release: 0,
            flat: turn(normal.clone().applyAxisAngle(across, swing.cock)), weight: this.work };
        }
        // A crank's grip stands upright on its own bearing: hold it thumb up.
        const axis = (kind === 'crank' ? new V(0, -side, 0) : new V(1, 0, 0)).applyQuaternion(rotation);
        return { at: view(center.clone()), axis: turn(axis), radius: LEVER.radius, release: 0, flat: null, weight: this.work };
      });
    }
    const m = p.mantle!, ahead = m.to.clone().sub(m.crest).setY(0).normalize(), right = new V().crossVectors(ahead, Y);
    const lip = m.to.clone().addScaledVector(ahead, -(T.player.radius + 0.16)).setY(m.to.y - T.climb.landingSkin);
    this.stand.ledge(lip, ahead, right);
    // Palms down on the deck, then off it as you rise over them.
    const weight = this.work * (1 - smoothstep(m.t, 0.72, 1));
    return this.hands.map(({ side }) => ({ at: view(lip.clone().addScaledVector(ahead, 0.2).addScaledVector(right, side * 0.23)),
      axis: turn(right.clone().addScaledVector(ahead, side * 0.22).normalize()), radius: 0, release: 0, flat: turn(Y.clone()), weight }));
  }

  update(p: Player, world: THREE.PerspectiveCamera, mechanism: Grip, dt: number) {
    const returning = !p.climb.ladder && !p.mantle && !mechanism;
    this.elapsed = returning ? this.elapsed + dt : 0;
    this.stand.group.visible = !returning || this.elapsed < suit.withdraw * 0.45;
    if (returning) {
      this.lastMechanism = null;
      this.work = 0;
      if (this.elapsed >= suit.withdraw) {
        for (const arm of this.hands) arm.root.visible = false;
        return;
      }
    }
    // Settle both palms before the first visible movement of the wheel.
    const rate = mechanism?.kind === 'valve' ? 5 / (T.valve.seconds * T.valve.plant) : mechanism?.kind === 'button' ? 5 / (T.button.seconds * T.button.windup) : suit.reachRate;
    this.work = lerp(this.work, p.mantle || mechanism ? 1 : 0, 1 - Math.exp(-dt * rate));
    // Match the world's lens, so that a hand on a bar stays on it at every field of view.
    const lens = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(world.fov / 2));
    this.stage.scale.set(lens, lens, 1);
    this.inverse.copy(world.quaternion).invert();
    // Choose once per pull. Crossing the centre of the screen during the
    // stroke must never swap hands.
    if (mechanism && !this.lastMechanism) {
      const x = mechanism.center.clone().sub(world.position).applyQuaternion(this.inverse).x;
      this.workSide = (mechanism.kind === 'lever' || mechanism.kind === 'button') && x < suit.leftReach ? -1 : 1;
    }
    this.lastMechanism = mechanism;
    if (returning) this.withdraw(); else this.hold(this.wants(p, world, mechanism));
    this.stand.group.matrix.makeScale(this.k, this.k, this.k).multiply(new THREE.Matrix4().compose(world.position, world.quaternion, ONE).invert());
  }

  /** Bring each hand to its bar and close it there. */
  private hold(wants: (Want | null)[]) {
    for (const want of wants) if (want) want.weight *= smoothstep(-want.at.z, 0.06, 0.24); // it has gone behind the eye
    // One scale for both arms, or the bar would hide the wrong hand. Draw everything nearer until both can reach.
    this.k = suit.viewScale;
    this.hands.forEach(({ side }, i) => {
      const want = wants[i];
      if (!want || want.weight <= 0.035) return;
      const shoulder = shoulderAt(side), d = want.at.length(), dir = want.at.clone().divideScalar(d), dot = dir.dot(shoulder);
      const far = dot + Math.sqrt(Math.max(0, dot * dot + REACH ** 2 - shoulder.lengthSq()));
      this.k = Math.min(this.k, Math.max(far, suit.nearest) / d);
    });
    this.hands.forEach((arm, i) => {
      const { root, side, pose } = arm, want = wants[i];
      root.visible = !!want && want.weight > 0.035;
      if (!want || !root.visible) return;
      const w = want.weight, away = Math.max(0, 1 - w / HELD);
      pose.socket.copy(want.at).multiplyScalar(this.k);
      pose.axis.copy(want.axis);
      if (away > 0.003) {
        pose.socket.lerp(new V(side * 0.21, -0.5, -0.3), away);
        pose.axis.lerp(new V(1, side * -0.35, 0).normalize(), away).normalize();
      }
      pose.radius = want.radius * this.k; pose.flat = !!want.flat; arm.surface = want.flat;
      // Fingers open before the hand leaves the bar, and close only once it is back.
      pose.close = tight(w) * (1 - smoothstep(want.release, 0, 0.45));
      this.place(arm, want.flat);
    });
  }

  /** Leave the last contact in camera space. Looking away or jumping off a ladder mustn't drag a released hand back to it. */
  private withdraw() {
    const t = this.elapsed / suit.withdraw, open = smoothstep(t, 0, 0.3), lift = smoothstep(t, 0.08, 0.5), drop = smoothstep(t, 0.2, 1);
    for (const arm of this.hands) {
      if (!arm.root.visible) continue;
      const { side, pose } = arm, kept = { ...pose, socket: pose.socket.clone(), axis: pose.axis.clone() };
      // up off the bar toward you, then down out of the picture
      pose.socket.x += side * 0.03 * lift; pose.socket.y += 0.035 * lift; pose.socket.z += 0.06 * lift;
      pose.socket.lerp(new V(side * 0.21, -0.5, -0.3), drop);
      pose.axis.lerp(new V(1, side * -0.35, 0).normalize(), drop).normalize();
      pose.close = kept.close * (1 - open);
      this.place(arm, arm.surface); // a palm comes off a surface open, not as a fist
      Object.assign(pose, kept);
    }
  }

  private place(arm: ClimbHands['hands'][number], flat: THREE.Vector3 | null) {
    const { side, pose, shapeTo } = arm;
    const solved = solveArm(side, { socket: pose.socket, axis: pose.axis, radius: pose.radius, flat: flat ?? undefined });
    arm.joints = solved.joints; pose.slant = solved.slant;
    shapeTo(arm.fingers = fingersFor(side, pose.close, pose.radius / suit.gloveScale, solved.slant, pose.flat));
    drawArm(arm, solved);
  }
}
/** Put a hand and both lengths of sleeve where the solver has them. */
export function drawArm({ hand, forearm, upper }: Pick<ReturnType<typeof pressureArm>, 'hand' | 'forearm' | 'upper'>, { shoulder, elbow, wrist, orientation }: Solved) {
  hand.scale.setScalar(suit.gloveScale);
  hand.quaternion.copy(orientation);
  hand.position.copy(wrist).add(new V(0, -HAND.wrist * suit.gloveScale, 0).applyQuaternion(orientation));
  fit(forearm, wrist, elbow, suit.sleeveScale, Z.clone().applyQuaternion(orientation));
  fit(upper, elbow, shoulder, suit.sleeveScale, Z);
}
const ONE = new V(1, 1, 1);
