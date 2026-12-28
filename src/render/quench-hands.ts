// The arms that work the quench gun: the same suit as on every ladder and lever (`climb-hands.ts`), here in the gun's own space, with
// no lens to match. The right hand keeps the grip. The left brings the next canister up by its base, slides it into the collar and
// shoves it home with the palm. It is placed by the canister it carries, and the canister by the chamber: nothing can miss.
import * as THREE from 'three';
import { PointSystem } from '../game/fx';
import { T } from '../tuning';
import { drawArm } from './climb-hands';
import { HAND, pose as fingersFor, solveArm, type Bends, type Fingers, type Solved } from './grip';
import { pressureArm, type suitMaterials } from './pressure-suit';
import { bottle, FLASK, GUN, SEAT, type FlaskMaterials } from './quench-gun';
import type { ReloadPose } from './quench-pose';

const V = THREE.Vector3, { lerp, smoothstep } = THREE.MathUtils, S = T.suit.gloveScale;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** A canister held by its base: it stands in the palm, fingers up one side of it and the thumb up the other. In the hand's own units. */
export const CUP: Fingers = {
  fingers: [
    { splay: -0.02, bends: [1.46, 0.62, 0.42] },
    { splay: 0, bends: [1.36, 0.42, 0.34] },
    { splay: 0, bends: [1.38, 0.42, 0.34] },
    { splay: 0.02, bends: [1.46, 0.6, 0.42] },
  ],
  thumb: { sweep: 0.13, bends: [0.02, 0.06, 0.16] },
};
/** Where on the palm its base stands. */
export const CUP_AT = 0.034;
const PALM = fingersFor(-1, 1, 0, 0, true), LOOSE = fingersFor(-1, 0, 0);
const mix = (a: Fingers, b: Fingers, t: number): Fingers => {
  const bends = (p: Bends, q: Bends) => p.map((v, i) => lerp(v, q[i]!, t)) as Bends;
  return {
    fingers: a.fingers.map((f, i) => ({ splay: lerp(f.splay, b.fingers[i]!.splay, t), bends: bends(f.bends, b.fingers[i]!.bends) })),
    thumb: { sweep: lerp(a.thumb.sweep, b.thumb.sweep, t), bends: bends(a.thumb.bends, b.thumb.bends) },
  };
};

/** Below the picture, in view space: where the hand sets out from and goes back to. Then how it holds the canister on the way: which way
 *  the fuse points, and the fingers. */
const TURNED = 0.65;
const FROM = new V(-0.14, -0.47, -0.26), BACK = new V(-0.24, -0.52, -0.14);
/** The hand as it carries a canister: its back square to the base, fingers up one side. */
function frame(nose: THREE.Vector3, fingers: THREE.Vector3) {
  const back = nose.clone().normalize().negate(), y = fingers.clone().addScaledVector(back, -fingers.dot(back)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(y, back), y, back));
}
/** On the way up it stands on the open palm like a bottle. On the way down the hand is empty, palm to the floor. */
const CARRIED = frame(new V(0.42, 0.88, -0.2), new V(0.25, 0.25, -1)), LEAVING = frame(new V(0.35, -0.7, -0.6), new V(0.35, 0.3, -0.85));

/** Cold air a hand from the eye: torn wisps that turn and thin out. Each puff's `color` carries its own shape, turn and brightness. */
function wisps(puffs: PointSystem) {
  const m = puffs.points.material as THREE.ShaderMaterial;
  m.vertexShader = `attribute float size, alpha; attribute vec3 color; varying vec3 vOwn; varying float vA; uniform float uScale;
    void main(){ vOwn = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = size * uScale / max(-mv.z, .05); gl_Position = projectionMatrix * mv; }`;
  m.fragmentShader = `varying vec3 vOwn; varying float vA;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    void main(){ vec2 p = gl_PointCoord * 2. - 1.; float c = cos(vOwn.y), s = sin(vOwn.y); p = mat2(c, s, -s, c) * p;
      vec2 q = p * vec2(1.5, 2.6) + vOwn.x * 37.; q += 0.9 * vec2(noise(q * 1.3), noise(q * 1.3 + 9.)); // drawn out one way, and folded
      float n = noise(q) * .6 + noise(q * 2.3 + 4.) * .3 + noise(q * 5.1) * .1;
      float edge = 1. - smoothstep(.15, 1., length(p) + (n - .5) * .7);
      float a = edge * smoothstep(.28, .75, n) * vA; if (a < .004) discard;
      gl_FragColor = vec4(vec3(.74, .89, .97) * vOwn.z * (.8 + .35 * n), a); }`;
}

export class QuenchHands {
  private right; private left;
  private rightSolved: Solved | null = null; private leftSolved: Solved | null = null;
  private held: THREE.Group;
  readonly mist = new PointSystem(160, THREE.NormalBlending, 2);
  private puff = 0; private trail = 0;
  /** where the chamber last was with the gun in hand */
  private anchor = new THREE.Object3D();
  /** the last pose, for a hand that has to leave in the middle of something */
  private last: ReloadPose['hand'] = null;
  private was = new V();

  constructor(camera: THREE.Object3D, mats: ReturnType<typeof suitMaterials>, flasks: FlaskMaterials) {
    const arm = (side: number) => {
      const a = pressureArm(side, mats), root = new THREE.Group();
      root.add(a.hand, a.forearm, a.upper);
      root.visible = false;
      camera.add(root);
      return { ...a, root };
    };
    this.right = arm(1); this.left = arm(-1);
    this.held = bottle(flasks.cold, flasks.liquid, flasks.cap);
    this.held.scale.setScalar(GUN.scale);
    this.held.traverse((o) => { o.frustumCulled = false; });
    this.held.visible = false;
    camera.add(this.held);
    const { points } = this.mist;
    points.renderOrder = 4;
    wisps(this.mist);
    points.onBeforeRender = (renderer) => { // soft discs are sized in pixels: match the picture being drawn
      const target = renderer.getRenderTarget(), h = target?.height ?? renderer.domElement.height;
      (points.material as THREE.ShaderMaterial).uniforms.uScale!.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(31)));
    };
    camera.add(points);
    this.anchor.matrixAutoUpdate = false;
  }

  /** For tests and playtest scripts. */
  get posed() {
    return { right: this.right.root.visible ? this.rightSolved : null, left: this.left.root.visible ? this.leftSolved : null, holding: this.held.visible };
  }
  hide() { this.right.root.visible = this.left.root.visible = this.held.visible = false; this.last = null; }

  /** `gun`: the weapon's group, `barrel`: its moving half, both in place for this frame. `gone`: 0..1, how far the hands have sunk out
   *  of the picture because the gun is put away or they are wanted elsewhere. `light`: how bright the room is. */
  update(dt: number, gun: THREE.Object3D, barrel: THREE.Object3D, pose: ReloadPose, gone: number, light: number) {
    this.mist.update(dt);
    if (gone >= 1) { this.hide(); return; }
    gun.updateWorldMatrix(true, true);
    // The gun is swapped at once. The arm that was loading it drops from where it was, not from where the next gun comes up.
    this.right.root.visible = gun.visible;
    if (gun.visible) { this.anchor.matrix.copy(barrel.matrixWorld); this.anchor.updateMatrixWorld(true); }
    else if (gone > 0) barrel = this.anchor;
    if (gun.visible) this.grip(gun, gone);
    const hand = pose.hand ?? (gone > 0 ? this.last : null);
    this.last = hand;
    this.feed(dt, barrel, hand, gone, light);
    if (gun.visible) this.vapour(dt, barrel, pose.mist * (1 - gone), light);
  }

  /** The right hand never leaves the grip. */
  private grip(gun: THREE.Object3D, gone: number) {
    // Palm to the side of the grip, fingers round the front, thumb over the top. The forearm trails it from below, and the rest is behind
    // the eye: the solver for bars finds two ways round so near the shoulder, and hops between them.
    const socket = gun.localToWorld(new V(0, -0.082, 0.008)), axis = new V(0, -1, 0.13).transformDirection(gun.matrixWorld);
    socket.y -= 0.2 * gone;
    const radius = 0.026 * GUN.scale, back = new V(1, 0, 0.3).transformDirection(gun.matrixWorld);
    back.addScaledVector(axis, -back.dot(axis)).normalize();
    const along = new V().crossVectors(back, axis), orientation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(axis, along, back));
    const wrist = socket.clone().addScaledVector(along, -(HAND.seat - HAND.wrist) * S).addScaledVector(back, HAND.palm * S + radius);
    const elbow = new V(0.1, -0.42, 0.25).addScaledVector(along, -0.8).normalize().multiplyScalar(T.suit.foreLength).add(wrist);
    const shoulder = new V(0.05, 0.3, 0.6).normalize().multiplyScalar(T.suit.upperLength).add(elbow);
    this.rightSolved = { shoulder, elbow, wrist, orientation, slant: 0, joints: { back: 0, side: 0, roll: 0 } };
    this.right.shapeTo(fingersFor(1, 1, radius / S));
    drawArm(this.right, this.rightSolved);
    this.right.root.visible = true;
  }

  private feed(dt: number, barrel: THREE.Object3D, hand: ReloadPose['hand'], gone: number, light: number) {
    this.left.root.visible = !!hand;
    this.held.visible = !!hand?.holding;
    if (!hand) { this.trail = 0; return; }
    // Lined up with the chamber: the canister's base, which way its fuse points, and fingers running on from the forearm, turned so the wrist stays clear of the receiver.
    const seat = barrel.localToWorld(SEAT.clone().setZ(SEAT.z + hand.feed + FLASK.base));
    const nose = new V(0, 0, -1).transformDirection(barrel.matrixWorld);
    const fingers = seat.clone().sub(new V(-0.24, -0.4, 0.02)).normalize();
    fingers.addScaledVector(nose, -fingers.dot(nose)).normalize().applyAxisAngle(nose, TURNED);
    const w = hand.carry, base = seat, turn = frame(nose, fingers);
    if (w < 1) {
      base.lerpVectors(FROM, seat, w);
      const bow = Math.sin(Math.PI * w);
      base.x -= 0.035 * bow; base.y += 0.05 * bow; base.z += 0.03 * bow;
      turn.slerpQuaternions(CARRIED, turn.clone(), smoothstep(w, 0.3, 1));
    }
    if (hand.leave > 0) { // straight back off the button first, then down and away
      base.addScaledVector(nose, -0.05 * smoothstep(hand.leave, 0, 0.25));
      base.lerp(BACK, smoothstep(hand.leave, 0.12, 1));
      turn.slerp(LEAVING, smoothstep(hand.leave, 0.1, 0.9));
    }
    base.y -= 0.42 * gone ** 1.5; base.x -= 0.08 * gone;
    if (this.trail === 0) this.was.copy(base);

    // The hand from the canister: its back is square to the base, and the base stands CUP_AT up the palm.
    const across = new V(1, 0, 0).applyQuaternion(turn), back = new V(0, 0, 1).applyQuaternion(turn);
    fingers.set(0, 1, 0).applyQuaternion(turn); nose.copy(back).negate();
    const socket = base.clone().addScaledVector(fingers, (HAND.seat - CUP_AT) * S).addScaledVector(back, -0.006 * S);
    this.leftSolved = solveArm(-1, { socket, axis: across, radius: 0, flat: back });
    drawArm(this.left, this.leftSolved);
    this.left.shapeTo(mix(mix(PALM, CUP, hand.grip), LOOSE, smoothstep(hand.leave, 0.1, 0.7)));

    // A wrist at its limit tilts the hand. On the way up the canister goes with the hand; at the chamber the hand goes with the canister.
    const { orientation, wrist } = this.leftSolved, off = 1 - smoothstep(w, 0.8, 1);
    if (off > 0) {
      const palm = new V(0, (CUP_AT - HAND.wrist) * S, -(HAND.palm + 0.002) * S).applyQuaternion(orientation).add(wrist);
      base.lerp(palm, off); nose.lerp(new V(0, 0, -1).applyQuaternion(orientation), off).normalize();
    }
    this.held.position.copy(base).addScaledVector(nose, FLASK.base * GUN.scale);
    this.held.quaternion.setFromUnitVectors(new V(0, 1, 0), nose);
    // Cold air falls off it, and hangs along the way it came.
    if (hand.holding) {
      const from = this.trail === 0 ? 0 : this.was.distanceTo(base);
      this.trail += (dt * 26 + from * 70) * (1 - smoothstep(w, 0.9, 1));
      for (; this.trail > 1; this.trail--) {
        const at = this.was.clone().lerp(base, Math.random()).addScaledVector(nose, rnd(0.01, 0.12) * GUN.scale);
        at.x += rnd(-0.02, 0.02); at.y += rnd(-0.02, 0.01);
        this.spawn(at, new V(rnd(-0.03, 0.03), rnd(-0.12, -0.03), rnd(-0.02, 0.03)), rnd(0.018, 0.034), rnd(0.3, 0.6), 0.06, 0.1, light);
      }
      this.trail = Math.max(this.trail, 0.01);
    }
    this.was.copy(base);
  }

  /** The open breech: a burst as it drops, then cold air pouring over its lip. */
  private vapour(dt: number, barrel: THREE.Object3D, amount: number, light: number) {
    if (amount <= 0) { this.puff = 0; return; }
    this.puff += dt * 70 * amount;
    const out = new V(0, 0, 1).transformDirection(barrel.matrixWorld);
    for (; this.puff > 1; this.puff--) {
      const at = barrel.localToWorld(new V(rnd(-0.03, 0.03), SEAT.y + rnd(-0.03, 0.03), -0.13));
      const v = out.clone().multiplyScalar(rnd(0.1, 0.55) * amount).add(new V(rnd(-0.08, 0.08), rnd(-0.1, 0.05), 0));
      this.spawn(at, v, rnd(0.016, 0.034), rnd(0.25, 0.6), 0.1, 0.17 * (0.4 + 0.6 * amount), light);
    }
  }
  /** The latch gives: a ring of pressure let go at once. */
  burst(barrel: THREE.Object3D, light: number) {
    barrel.updateWorldMatrix(true, false);
    const out = new V(0, 0, 1).transformDirection(barrel.matrixWorld);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, at = barrel.localToWorld(new V(Math.cos(a) * 0.042, SEAT.y + Math.sin(a) * 0.042, -0.118));
      const v = new V(Math.cos(a), Math.sin(a), 0).transformDirection(barrel.matrixWorld).multiplyScalar(rnd(0.35, 0.9)).addScaledVector(out, rnd(0.05, 0.5));
      this.spawn(at, v, rnd(0.016, 0.03), rnd(0.2, 0.5), 0.16, 0.24, light);
    }
  }
  /** The relief ports: a jet either side of the muzzle, across the shot and clear of its path. */
  jets(muzzle: THREE.Object3D, light: number) {
    muzzle.updateWorldMatrix(true, false);
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1, at = muzzle.localToWorld(new V(side * 0.05, rnd(-0.01, 0.02), 0.05));
      this.spawn(at, new V(side * rnd(0.5, 1.9), rnd(-0.15, 0.35), rnd(-0.6, 0.1)).transformDirection(muzzle.matrixWorld).multiplyScalar(rnd(0.5, 1.7)), rnd(0.02, 0.04), rnd(0.12, 0.34), 0.28, 0.3, light);
    }
  }
  private spawn(at: THREE.Vector3, v: THREE.Vector3, size: number, life: number, grow: number, alpha: number, light: number) {
    this.mist.spawn(at, v, new THREE.Color(Math.random(), rnd(0, 6.28), Math.min(1, 0.2 + 0.5 * light)), size * 1.7, life, 0.25, 4.5, grow, Math.min(1, alpha * 2.6));
  }
}
