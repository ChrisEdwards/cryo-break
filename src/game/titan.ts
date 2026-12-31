// THE FOUNDRY TITAN (boss). An 8 m loader on two legs. The casting floor supplies
// its own pursuit and charge limits, breaks the plate on damage and skips the strike.
// Original Foundry phases:
//  1. LOADER: twin grabs sweep the floor, heavy footfalls launch jumpable shockwaves.
//     Shoot out its hydraulic lines to slow its limbs. Freeze it with the coolant mains and a hard
//     hit on a frozen arm shatters the forearm.
//  2. THE STRIKE (the level's Director event): it digs in against the decompression; the vacuum flash frosts it and
//     tears the chest plate away.
//  3. EXPOSED: the power core shows. Faster, desperate: charges, slams. The core takes heavy damage; Nova shells and
//     Cryo-Breaks are the tools.
// Every attack has a long, readable wind-up: a hydraulic groan, the shoulder work-lights swinging onto where it will
// land, dust off the floor. Movement is procedural: planted feet (two-bone IK), servo springs on every joint.
import * as THREE from 'three';
import { Enemy, type DamageInfo, type BossBar, type HitPart } from './enemies';
import { G_ENEMY_PART, Q_ROBOT_WAY, Q_WORLD, RAPIER } from './physics';
import type { Game } from './game';
import { audio } from '../audio';
import { T } from '../tuning';
import { buildTitan, titanSkin, solveLeg, aimPiston, type TitanRig } from '../render/titan';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
/** a damped spring toward a target (servo lag) */
class Servo {
  v = 0;
  target?: number;
  constructor(public x = 0, public k = 40, public d = 11) {}
  step(to: number, dt: number, speed = 1) {
    // Keep the fast arm and neck servos stable through long render frames.
    const steps = Math.max(1, Math.ceil(dt * 60));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.v += (this.k * speed * speed * (to - this.x) - this.d * speed * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

// Integral of a smoothstep velocity ramp. Differencing distance keeps the same
// 19.8 m attack at every tick rate, including the partial tick at either end.
function rampArea(time: number, duration: number) {
  const u = THREE.MathUtils.clamp(time / duration, 0, 1);
  return duration * u * u * u * (1 - 0.5 * u);
}

const CHARGE_SPEED = T.titan.charge.distance / (T.titan.charge.duration - (T.titan.charge.launch + T.titan.charge.brake) / 2);
export function chargeDistance(time: number) {
  const { distance, duration, launch, brake } = T.titan.charge;
  const peak = CHARGE_SPEED;
  if (time < launch) return peak * rampArea(time, launch);
  if (time > duration - brake) return distance - peak * rampArea(duration - time, brake);
  return peak * (time - launch / 2);
}

/**
 * The walking body: gait, IK, springs, pistons. Used by the boss and by non-combat cameos (feed it a velocity and a
 * heading). Knows nothing about combat.
 */
export class TitanMotor {
  readonly feet = [-1, 1].map(side => ({
    side, plant: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(),
    ankle: new THREE.Vector3(), yaw: 0, landingYaw: 0, t: -1, pitch: 0, lift: 0,
  }));
  private lastYaw = 0;
  private next = 0;
  private supportTime = 0;
  private shift = new Servo(0, 110, 18);
  private twist = new Servo(0, 200, 24);
  private grips = Array.from({ length: 6 }, () => new Servo(0, 70, 12));
  lookPitch = 0;
  private elevation = new Servo(0, 105, 18);
  private swing = new Servo(0, 155, 21);
  private clock = 0;
  stompSide = 0;
  stompLift = 0;
  gripping = false;
  sweeping = false;
  staggered = false;
  // Seconds from release. Negative time winds the loader up.
  chargeTime: number | null = null;
  lookYaw = 0;
  private gaze = new Servo(0, 145, 21);
  private drive = new Servo(0, 110, 18);
  private readonly landing = new THREE.Vector3();
  private readonly orientation = new THREE.Euler();
  private readonly pole = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  bob = new Servo(0, 60, 9); pitch = new Servo(0, 30, 7); roll = new Servo(0, 30, 7); slew = new Servo(0, 22, 8);
  arm = [-1, 1].map(side => ({
    sx: new Servo(-0.1, 48, 11), sz: new Servo(0.21 * side, 48, 11),
    sy: new Servo(0, 48, 11), ex: new Servo(0.64, 54, 12),
  }));
  lightAim = [0, 1].map(() => ({ x: new Servo(0.35, 18, 7), y: new Servo(0, 18, 7) }));
  private lastVel = new THREE.Vector3();
  /** set by the owner each frame */
  crouch = 0; limbSpeed = [1, 1]; legSpeed = 1;
  onStep: (p: THREE.Vector3, side: number) => void = () => {};
  ground: (x: number, z: number, y: number) => number = (_x, _z, y) => y;
  constructor(public root: THREE.Object3D, public rig: TitanRig) {}
  settle() {
    this.lastYaw = this.root.rotation.y;
    this.supportTime = 0;
    this.lastVel.setScalar(0);
    this.next = 0;
    for (const f of this.feet) {
      f.yaw = this.lastYaw;
      this.home(f.plant, f.side, f.yaw);
      f.plant.y = this.ground(f.plant.x, f.plant.z, f.plant.y);
      f.t = -1;
    }
  }
  private home(out: THREE.Vector3, side: number, yaw: number) {
    const width = this.rig.legs[1]!.hip.position.x;
    out.set(side * width * Math.cos(yaw), 0, -side * width * Math.sin(yaw)).add(this.root.position);
  }
  /** One swing at a time. Land ahead by half the next stance so the hip travels
   * through the support foot. A turn advances the outside socket even at zero speed. */
  private stride(dt: number, vel: THREE.Vector3, speed: number, yaw: number) {
    const G = T.titan, turn = yaw - this.lastYaw;
    this.lastYaw = yaw;
    const omega = THREE.MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)) / Math.max(dt, 0.001), -2.2, 2.2);
    const travel = speed + Math.abs(omega) * 1.55;
    const lateral = vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw);
    if (this.lastVel.lengthSq() < 0.001 && Math.abs(lateral) > 0.05 && this.feet.every(f => f.t < 0)) {
      this.next = lateral > 0 ? 1 : 0;
    }
    const stride = this.chargeTime === null ? G.stepLength :
      THREE.MathUtils.lerp(G.stepLength, G.charge.stride, THREE.MathUtils.smoothstep(speed, 5, 10));
    const period = Math.min(G.period / this.legSpeed, G.sideStep / Math.max(0.01, Math.abs(lateral)), stride / Math.max(travel, 0.01));
    const duration = period * G.swingFraction;
    this.supportTime -= dt;
    const f = this.feet[this.next]!;
    if (f.t < 0) {
      if (this.stompSide || this.supportTime > 0) return;
      this.home(this.offset, f.side, yaw);
      const error = Math.hypot(f.plant.x - this.offset.x, f.plant.z - this.offset.z);
      if (travel < 0.08 && error < G.restTolerance) {
        const other = this.feet[1 - this.next]!;
        this.home(this.offset, other.side, yaw);
        if (Math.hypot(other.plant.x - this.offset.x, other.plant.z - this.offset.z) > G.restTolerance) this.next = 1 - this.next;
        return;
      }
      f.from.copy(f.plant);
      f.t = 0;
    }
    // Finish a walking step before the stomp winds up. Commit the landing late
    // enough to follow steering, early enough that the sole never hunts on contact.
    if (f.t < 0.72) {
      const lead = (1 - f.t) * duration + period * (1 - G.swingFraction / 2);
      const prediction = yaw + omega * lead;
      const correction = Math.atan2(Math.sin(prediction - f.landingYaw), Math.cos(prediction - f.landingYaw));
      f.landingYaw = f.t === 0 ? prediction : f.landingYaw + correction * Math.min(1, dt * 12);
      this.home(this.landing, f.side, f.landingYaw);
      this.landing.addScaledVector(vel, lead);
      f.to.lerp(this.landing, f.t === 0 ? 1 : Math.min(1, dt * 12));
      // A trailing foot cannot cross the planted one when steering reverses.
      const support = this.feet[1 - this.next]!.plant;
      const c = Math.cos(f.landingYaw), s = Math.sin(f.landingYaw);
      const gap = f.side * ((f.to.x - support.x) * c - (f.to.z - support.z) * s);
      if (gap < G.minGap) {
        f.to.x += f.side * c * (G.minGap - gap);
        f.to.z -= f.side * s * (G.minGap - gap);
      }
      const ground = this.ground(f.to.x, f.to.z, this.root.position.y);
      f.to.y = THREE.MathUtils.clamp(ground, this.root.position.y - G.maxStep, this.root.position.y + G.maxStep);
      f.lift = Math.min(G.clearance, 0.12 + f.from.distanceTo(f.to) * 0.18);
    }
    f.t += dt / (this.stompSide ? Math.min(duration, 0.2) : duration);
    if (f.t < 1) return;
    f.t = -1;
    f.plant.copy(f.to);
    f.yaw = f.landingYaw;
    this.next = 1 - this.next;
    this.supportTime = period - duration;
    this.bob.v -= G.impact * f.lift;
    this.onStep(f.plant, f.side);
  }
  update(dt: number, vel: THREE.Vector3, torsoYaw: number) {
    const rig = this.rig, yaw = this.root.rotation.y, G = T.titan;
    const lc = Math.cos(yaw), ls = Math.sin(yaw), speed = Math.hypot(vel.x, vel.z);
    this.clock += dt;
    this.stride(dt, vel, speed, yaw);
    const moving = this.feet[this.next]!;
    const t = Math.max(0, moving.t);
    const load = moving.t < 0 ? 0 : -moving.side * (1 - THREE.MathUtils.smootherstep(t, 0.48, 1) * 2);
    const transfer = this.shift.step(this.stompSide ? -this.stompSide * 1.6 : load, dt);
    let split = 0;
    for (const f of this.feet) {
      const p = f.ankle;
      let heading = f.yaw;
      f.pitch = 0;
      p.copy(f.plant);
      if (f.t >= 0) {
        // Peel, pass, then drive down. Reverse the ankle roll when backing up.
        const u = THREE.MathUtils.smootherstep(t, 0.05, 0.96);
        const arc = Math.sin(Math.PI * t) * THREE.MathUtils.smoothstep(t, 0, 0.2);
        const forward = (f.from.x - f.to.x) * ls + (f.from.z - f.to.z) * lc;
        p.lerpVectors(f.from, f.to, u);
        p.y += f.lift * arc * (0.72 + 0.56 * t);
        const out = f.side * G.outward * arc * arc;
        p.x += lc * out; p.z -= ls * out;
        const delta = f.landingYaw - f.yaw;
        heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * u;
        f.pitch = -Math.sin(2 * Math.PI * t) * THREE.MathUtils.smoothstep(t, 0, 0.2) * Math.tanh(forward) * f.lift * 0.23;
      }
      if (f.side === this.stompSide) p.y += this.stompLift;
      p.y += G.ankleHeight;
      split -= f.side * ((p.x - this.root.position.x) * ls + (p.z - this.root.position.z) * lc);
      const leg = rig.legs[f.side > 0 ? 1 : 0]!;
      (leg.footYaw ??= new THREE.Quaternion()).setFromEuler(this.orientation.set(f.pitch, heading, 0, 'YXZ'));
    }
    // Pelvis follows the leading hip. Shoulders counter-rotate and the grabs trail.
    const twist = this.twist.step(Math.tanh(split * 0.55), dt);
    const acc = _v.copy(vel).sub(this.lastVel).divideScalar(Math.max(dt, 1e-3)); this.lastVel.copy(vel);
    const fwdA = -(acc.x * ls + acc.z * lc), sideA = acc.x * lc - acc.z * ls;
    const C = G.charge;
    const time = this.chargeTime;
    const active = time !== null;
    const loadUp = active ? THREE.MathUtils.smootherstep(time, -C.wind, -0.12) : 0;
    const launch = active ? THREE.MathUtils.smootherstep(time, -0.09, C.launch) : 0;
    const brake = active ? THREE.MathUtils.smootherstep(time, C.duration - C.brake, C.duration) : 0;
    const drive = this.drive.step(loadUp * (1 - brake), dt);
    // Fold first, extend through takeoff, catch the mass with bent knees.
    const compression = active ? C.compression * loadUp - 0.58 * launch + 0.32 * brake : this.crouch;
    const bob = this.bob.step(-compression - 0.1 * Math.min(speed, 1), dt, active ? 1.55 : 1);
    rig.pelvis.position.set(G.shift * transfer, rig.hipY + bob + G.rise * Math.sin(Math.PI * t), 0);
    rig.pelvis.rotation.set(0, twist * G.twist, transfer * 0.038);
    // Local forward is -Z. A negative X rotation brings the shoulders over the toes.
    const forward = -vel.x * ls - vel.z * lc;
    const cruising = -forward * 0.016 - fwdA * 0.008 + this.crouch * (this.staggered ? -0.105 : this.sweeping ? 0.055 : 0.22);
    const lean = -C.tuck * loadUp - (C.lean - C.tuck) * launch + (C.lean - 0.06) * brake;
    const pt = this.pitch.step(active ? lean : THREE.MathUtils.clamp(cruising, -0.24, 0.32), dt, active ? 2.1 : 1);
    const rl = this.roll.step(THREE.MathUtils.clamp(-sideA * 0.02 - transfer * 0.09, -0.18, 0.18), dt);
    rig.torso.rotation.set(pt + Math.sin(this.clock * 1.7) * 0.008, this.slew.step(torsoYaw, dt, this.sweeping ? 1.9 : 1) - twist * G.twist * 1.65, rl, 'YXZ');
    // The sensor turns before the hips catch up and stays on the target through footfalls.
    const look = this.lookYaw - rig.pelvis.rotation.y - rig.torso.rotation.y;
    rig.head.rotation.y = this.gaze.step(THREE.MathUtils.clamp(look, -0.46, 0.46), dt);
    const limit = T.motion.titan.elevation;
    rig.head.rotation.x = THREE.MathUtils.clamp(this.elevation.step(this.lookPitch, dt)
      - pt * (0.45 + 0.44 * drive), -limit, limit);
    rig.head.rotation.z = -rl * 0.55;
    const swing = this.swing.step(Math.tanh(split * 0.6) * (active ? C.pump * launch : this.gripping ? 0 : G.armSwing), dt, 1 + drive);
    // The jaws take up hydraulic pressure in sequence. A severed line slows that grab alone.
    rig.fingers.forEach((finger, i) => {
      const speed = this.limbSpeed[i < 3 ? 0 : 1] * (1 - i % 3 * T.motion.titan.gripDelay);
      const grip = this.grips[i].step(this.gripping ? -0.26 : 0.1, dt, speed);
      finger.rotation.z = grip + (i < 3 ? swing : -swing) * 0.3;
    });
    // ---- arms (servo springs; a cut hydraulic line slows its arm)
    rig.arms.forEach((a, i) => {
      const s = this.arm[i]!, sp = this.limbSpeed[i] ?? 1;
      // Keep one grab shielding the core. The trailing arm opens to balance braking.
      const reach = i ? -0.34 + brake * 0.52 : 0.72 - brake * 0.23;
      const spread = a.side * (0.28 + brake * 0.23);
      const shoulder = s.sx.step(active ? reach : s.sx.target ?? s.sx.x, dt, sp);
      const elbow = s.ex.step(active ? (i ? 0.88 : 0.71) : s.ex.target ?? s.ex.x, dt, sp);
      a.shoulder.rotation.set(shoulder - a.side * swing, s.sy.step(s.sy.target ?? s.sy.x, dt, sp),
        s.sz.step(active ? spread : s.sz.target ?? s.sz.x, dt, sp), 'YXZ');
      a.elbow.rotation.x = elbow - a.side * swing * 0.42;
      a.hand.rotation.x = -drive * elbow * 0.36 + a.side * swing * 0.2;
    });
    rig.lights.forEach((l, i) => { const a = this.lightAim[i]!; l.pivot.rotation.set(a.x.step(a.x.target ?? a.x.x, dt), a.y.step(a.y.target ?? a.y.x, dt), 0, 'YXZ'); });
    this.root.updateMatrixWorld(true);
    rig.legs.forEach((l, i) => {
      this.pole.set(-ls + l.side * lc * 0.12, 0.15, -lc - l.side * ls * 0.12).normalize();
      solveLeg(l, this.feet[i]!.ankle, this.pole);
    });
    for (const l of rig.legs) for (const pp of l.pistons) aimPiston(pp);
    for (const a of rig.arms) for (const pp of a.pistons) aimPiston(pp);
  }
}

/** the Titan's health by difficulty (~2400, ~1700 on Operator) */
export const titanHp = (difficulty: string) => Math.round(2400 * (difficulty === 'operator' ? 0.71 : 1));
/** phase thresholds: 2 is the strike (the level fires it once the fight is under way), 3 starts when it is over */
export const TITAN_PHASE = { armourFloor: 0.5 };
/**
 * What a hit actually takes off. Until the strike has happened its armour holds at half health (it can be chipped below
 * that only by a trickle), so the fight can't skip the set piece; after the strike everything lands.
 */
export function titanArmour(hp: number, maxHp: number, dmg: number, strikeDone: boolean) {
  const floor = maxHp * TITAN_PHASE.armourFloor;
  if (strikeDone || hp - dmg >= floor) return dmg;
  // the trickle fades out toward 30%: it can't be whittled down past the set piece
  const trickle = 0.04 * THREE.MathUtils.clamp((Math.min(hp, floor) / maxHp - 0.3) / 0.2, 0, 1);
  return Math.max(0, hp - floor) + dmg * trickle;
}

type Mode = 'idle' | 'enter' | 'walk' | 'sweepWind' | 'sweep' | 'stompWind' | 'stomp' | 'chargeWind' | 'charge' | 'staggered' | 'anchored';

/** metres along a walk or deck that a ram shakes */
const RAM_REACH = 6.5;
/** metres from the middle of its foot that you are kept: half the foot, and you */
const LEG_ROOM = 0.92;
/** the share of its health that breaks off with the ice */
const CHUNK = 0.045;

export class Titan extends Enemy {
  type = 'titan' as const; radius = 2.0; halfH = 1.9; centerY = 4.1;
  rig: TitanRig; motor!: TitanMotor;
  mode: Mode = 'idle'; mt = 0; phase = 1;
  /** hydraulic lines: arms L, R, legs L, R */
  lines = [90, 90, 110, 110]; armBroken = [false, false];
  strikeDone = false; plateGone = false;
  /** circles it walks round (the furnace), set by the level */
  obstacles: { x: number; z: number; r: number }[] = [];
  casting?: {
    centre: THREE.Vector3;
    retreat(pos: THREE.Vector3, player: THREE.Vector3): THREE.Vector3;
    pursuit(pos: THREE.Vector3, goal: THREE.Vector3, stand?: number): THREE.Vector3;
    limit(pos: THREE.Vector3, step: THREE.Vector3): void;
    ahead(pos: THREE.Vector3, vel: THREE.Vector3, time: number): THREE.Vector3;
    lane(pos: THREE.Vector3, dir: THREE.Vector3, max: number): { length: number; stop: 'wall' | 'lip' | 'open' };
  };
  /** the straight run it is on: how far, and what ends it */
  private lane: { length: number; stop: 'wall' | 'lip' | 'open' } = { length: 0, stop: 'open' };
  /** the height of the floor the player last stood on, so that a jump doesn't read as being up on a walk */
  private footing = 0;
  private recoil?: THREE.Vector3;
  private lastAttack: Mode = 'idle';
  private torsoYaw = 0; private aimPt = new THREE.Vector3();
  private sweepDir = 1; private hitOnce = false;
  private ring: THREE.Mesh | null = null; private ringR = 0;
  private chargeDir = new THREE.Vector3(); private stompIndex = 0; private orbit = 1; private lightHot = 0;
  constructor(g: Game) {
    // its own skin: one generated atlas painted piece by piece (render/titan-skin.ts)
    super(g, titanHp(g.difficulty), titanSkin().paint, titanSkin().frame);
    this.boss = true; this.threat = 1.6; this.dropValue = 14;
    this.rig = buildTitan(this.root, this.rm);
    // an industrial loader, not a shielded combat frame: the energy lattice (sized for 2 m robots) would hang over its
    // skin like chain-link, so it keeps only a faint rim and the flare on a hit
    (this.armorMat.userData.uEAmt as { value: number }).value = 0.06; (this.darkMat.userData.uEAmt as { value: number }).value = 0.03;
  }
  // ------------------------------------------------------------------ its body on the casting floor
  /** what shots and the wrench meet: legs, arms and hull apart, so you can run between its legs */
  private readonly limbs: { on: THREE.Object3D; at: THREE.Vector3; r: number; arm?: number; collider: RAPIER.Collider }[] = [];
  private embody() {
    const { rig, g } = this, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const add = (on: THREE.Object3D, at: THREE.Vector3, r: number, arm?: number) => {
      const collider = g.physics.world.createCollider(RAPIER.ColliderDesc.ball(r).setCollisionGroups(G_ENEMY_PART));
      g.physics.owners.set(collider.handle, this);
      this.limbs.push({ on, at, r, arm, collider });
    };
    for (const { thigh, shin, foot } of rig.legs) {
      add(foot, V(0, -0.15, -0.5), 0.72); add(shin, V(0, -1.2, 0), 0.55); add(shin, V(0, -0.1, 0), 0.6); add(thigh, V(0, -0.8, 0), 0.65);
    }
    rig.arms.forEach((a, i) => { add(a.elbow, V(0, 0, 0), 0.6, i); add(a.elbow, V(0, -1.1, 0), 0.6, i); add(a.hand, V(0, -0.5, 0), 0.6, i); });
    add(rig.pelvis, V(0, 0.1, 0), 1.15); add(rig.torso, V(0, 1, 0), 1.6); add(rig.torso, V(0, 2.3, 0), 1.5);
    // its walking body is felt by nothing else now: the capsule filled the gap between its legs
    this.collider.setSensor(true); this.collider.setCollisionGroups(0); g.physics.owners.delete(this.collider.handle);
    this.walksInto = Q_ROBOT_WAY; this.wrenchReach = 1;
    this.frostShed = 4; // so much steel holds the cold
  }
  update(dt: number, ceasefire = false) {
    super.update(dt, ceasefire);
    if (!this.casting || this.dead) return;
    if (!this.limbs.length) this.embody();
    for (const l of this.limbs) l.collider.setTranslation(l.on.localToWorld(_v.copy(l.at)));
    this.shoulderAside(dt);
  }
  /** its legs move you out of their way. They never trap you, and the gap between them is open */
  private shoulderAside(dt: number) {
    const pl = this.g.player, out = new THREE.Vector3();
    if (pl.dead || Math.abs(pl.pos.y - this.pos.y) > 2.2) return;
    for (const { foot } of this.rig.legs) {
      const toe = foot.localToWorld(new THREE.Vector3(0, 0, -1.1)), heel = foot.localToWorld(new THREE.Vector3(0, 0, 0.6));
      if (Math.min(toe.y, heel.y) > pl.pos.y + 1.9) continue;
      // always off to the side, and into the gap from dead ahead: pushed straight back you would stick on a foot
      const length = toe.sub(heel).setY(0).length(), ahead = toe.divideScalar(Math.max(0.01, length)), to = pl.pos.clone().sub(heel).setY(0);
      const past = to.dot(ahead) - THREE.MathUtils.clamp(to.dot(ahead), 0, length);
      const aside = new THREE.Vector3(-ahead.z, 0, ahead.x), over = to.dot(aside);
      if (Math.abs(past) >= LEG_ROOM) continue;
      const deep = Math.sqrt(LEG_ROOM ** 2 - past ** 2) - Math.abs(over);
      if (deep > 0) out.addScaledVector(aside, deep * (Math.abs(over) > 0.05 ? Math.sign(over) : Math.sign(this.pos.clone().sub(heel).dot(aside)) || 1));
    }
    if (out.lengthSq() > 1e-6) pl.nudge(out.clampLength(0, 14 * dt));
  }
  /** a wrench or a cloud of coolant meets the nearest piece of it, which up close is a leg */
  nearestPart(from: THREE.Vector3, facing?: THREE.Vector3): HitPart {
    if (!this.limbs.length) return super.nearestPart(from, facing);
    let best: HitPart | null = null, least = Infinity;
    for (const { collider, r, arm } of this.limbs) {
      if (arm !== undefined && this.armBroken[arm]) continue;
      const c = new THREE.Vector3().copy(collider.translation() as THREE.Vector3), d = c.distanceTo(from) - r;
      if (d >= least || (facing && d > 0.3 && c.clone().sub(from).normalize().dot(facing) < 0.55)) continue;
      best = { c, r }; least = d;
    }
    return best ?? super.nearestPart(from);
  }
  // Aimed shots must also reach the hoses, which hang clear of the rest of it.
  get parts() {
    if (!this.casting) return null;
    return [ ...this.rig.arms, ...this.rig.legs ].flatMap(({ line }, i) =>
      this.lines[i] > 0 ? [{ c: line.localToWorld(line.userData.anchor.clone()), r: 0.68 }] : []);
  }
  bossBar(): BossBar {
    const max = [90, 90, 110, 110], lab = ['ARM L', 'ARM R', 'LEG L', 'LEG R'];
    const cue = this.casting && (this.mode === 'chargeWind' || this.mode === 'charge' ? (this.above ? 'RAM  ·  JUMP WHEN IT HITS' : 'CHARGE  ·  STEP ASIDE')
      : this.mode === 'sweepWind' ? (this.aimPt.y > 1 ? 'HIGH SWING' : this.aimPt.y < -1 ? 'LOW GRAB' : 'GRAB') + '  ·  DODGE'
      : this.mode === 'stompWind' ? 'STOMP  ·  JUMP THE RING' : '');
    const ice = this.casting && (this.frozen > 0 ? `FROZEN  ${this.frozen.toFixed(1)}s  ·  HIT IT HARD` : this.frost > 0 ? `FREEZING  ${Math.min(99, Math.round(this.frost))}%` : '');
    const status = [cue, ice].filter(Boolean).join("  ·  ") || (this.phase === 1 ? (this.strikeDone ? 'ARMOUR BREACHED' : 'CHEST PLATE INTACT')
      : this.phase === 2 ? 'BRACED · HOLD ON' : 'CORE EXPOSED · AIM FOR THE CORE');
    return {
      phase: this.casting && this.plateGone ? 2 : this.phase, phases: this.casting ? 2 : 3, notches: [TITAN_PHASE.armourFloor], floor: this.strikeDone ? 0 : TITAN_PHASE.armourFloor,
      parts: this.lines.map((v, i) => ({ label: lab[i]!, v: this.armBroken[i] && i < 2 ? 0 : Math.max(0, v / max[i]!), kind: 'line' as const })),
      status, alert: !!cue || !!ice || this.phase >= 2,
    };
  }
  spawn(p: THREE.Vector3) {
    super.spawn(p);
    this.root.position.copy(p); this.root.rotation.y = this.yaw;
    this.motor = new TitanMotor(this.root, this.rig);
    this.motor.ground = (x, z, y) => { const h = this.g.physics.ray(new THREE.Vector3(x, y + 2.5, z), new THREE.Vector3(0, -1, 0), 5, Q_WORLD); return h ? h.point.y : y; };
    this.motor.onStep = (pp, side) => this.footfall(pp, side);
    this.motor.settle();
  }
  private footfall(p: THREE.Vector3, side: number) {
    const g = this.g, d = p.distanceTo(g.player.pos);
    audio.play('titan_step', { pos: p });
    g.fx.addTrauma(Math.max(0, 0.32 - d * 0.012));
    for (let i = 0; i < 10; i++) g.fx.smoke.spawn(p.clone().add(_v.set(rnd(-1, 1), 0.1, rnd(-1, 1))), _v.set(rnd(-2, 2), rnd(0.2, 0.8), rnd(-2, 2)), new THREE.Color(0.3, 0.29, 0.28), rnd(0.5, 1), rnd(1, 1.8), -0.1, 2, 1, 0.35);
    if (this.phase === 3 && Math.random() < 0.5) g.fx.sparkBurst(p, { x: 0, y: 1, z: 0 } as THREE.Vector3, 12, 0xffb060, 5);
    void side;
  }

  // ------------------------------------------------------------------ the fight
  think(dt: number) {
    const g = this.g, pl = g.player, rig = this.rig, M = this.motor;
    const beforeMove = this.root.position;
    this.mt += dt; this.cooldown -= dt;
    const toP = pl.pos.clone().sub(this.pos).setY(0), dist = toP.length();
    const fast = this.phase === 3 ? 1.35 : 1;
    M.legSpeed = (this.lines[2]! > 0 && this.lines[3]! > 0 ? 1 : 0.65) * fast;
    if (this.casting) M.legSpeed *= 1 - 0.45 * Math.min(1, this.frost / 100); // the cold stiffens it before it stops it
    M.limbSpeed = [this.lines[0]! > 0 ? 1 : 0.55, this.lines[1]! > 0 ? 1 : 0.55].map((x) => x * fast);
    const A = M.arm, L = M.lightAim;
    // A leading grab and a trailing guard.
    const rest = () => {
      if (!this.armBroken[0]) { tgt(A[0]!.sx, 0.12); tgt(A[0]!.sz, -0.16); tgt(A[0]!.sy, 0); tgt(A[0]!.ex, 0.48); }
      if (!this.armBroken[1]) { tgt(A[1]!.sx, -0.15); tgt(A[1]!.sz, 0.21); tgt(A[1]!.sy, 0); tgt(A[1]!.ex, 0.65); }
      this.aimLights(pl.pos, 1);
    };
    let wantSpeed = 0, crouch = 0, strafe = 0;
    M.stompSide = 0; M.stompLift = 0;
    if (pl.grounded) this.footing = pl.pos.y;
    M.chargeTime = this.mode === 'chargeWind' ? this.mt - T.titan.charge.wind : this.mode === 'charge' ? this.casting ? this.strideTime() : this.mt : null;
    M.staggered = this.mode === 'staggered';
    M.sweeping = this.mode === 'sweepWind' || this.mode === 'sweep';
    M.gripping = this.mode !== 'walk' && this.mode !== 'enter' && this.mode !== 'idle';
    const startingMode = this.mode;
    switch (this.mode) {
      case 'idle': rest(); break;
      case 'enter': {
        // the script walks it in through the charging doors
        rest(); wantSpeed = 2.4;
        if (this.casting) {
          wantSpeed = 4.8;
          if (this.mt > 2.4) { this.mode = 'walk'; this.mt = 0; this.cooldown = 0.35; }
          break;
        }
        if (this.mt > 7) { this.mode = 'walk'; this.mt = 0; this.alerted = true; }
        break;
      }
      case 'walk': {
        rest();
        if (this.casting) {
          this.face(pl.pos, dt, 2.7 * fast);
          wantSpeed = (dist > 14 ? 8 : 5.4);
          if (this.cooldown <= 0 && (dist < 0.5 || this.forward().dot(toP) > dist * 0.84) && this.wantToken()) {
            const next = this.choose(dist);
            if (next) this.begin(next); else this.releaseToken();
          }
          break;
        }
        const range = this.phase === 3 ? [3, 9] : [6, 12];
        wantSpeed = dist > range[1]! ? T.titan.advance : dist < range[0]! ? -T.titan.retreat : 0;
        strafe = wantSpeed ? 0 : this.orbit * T.titan.circle;
        this.face(pl.pos, dt, T.titan.turn * fast);
        if (this.cooldown <= 0 && this.wantToken()) this.pick(dist);
        break;
      }
      case 'sweepWind': {
        if (this.casting) {
          const high = this.aimPt.y > 1;
          const claw = A[this.sweepDir > 0 ? 1 : 0];
          crouch = high ? 0.12 : 1.45;
          tgt(claw.sx, high ? 1.65 : 0.98); tgt(claw.sz, 0.54 * this.sweepDir);
          tgt(claw.ex, 0.28); tgt(claw.sy, 0);
          this.torsoYaw = -0.36 * this.sweepDir;
          this.aimLights(this.aimPt, 2);
          if (this.mt < dt * 1.5) { audio.play('titan_groan', { follow: this.mid, pitch: high ? 1.3 : 0.75 }); this.dust(); }
          if (this.mt >= 1.02) { this.mode = 'sweep'; this.mt = 0; audio.play('torch_sweep', { follow: this.mid, pitch: 0.4 }); }
          break;
        }
        // draw the claw back across the body, crouch, lights flick to the far side of the sweep
        const claw = A[this.sweepDir > 0 ? 1 : 0]!;
        crouch = T.titan.sweepCrouch;
        tgt(claw.sx, 0.44); tgt(claw.sz, 0.37 * this.sweepDir); tgt(claw.ex, 0.16); tgt(claw.sy, 0);
        this.face(pl.pos, dt, 0.5);
        this.torsoYaw = -0.38 * this.sweepDir;
        this.aimLights(this.pos.clone().addScaledVector(this.forward(), 5).addScaledVector(this.right(), -this.sweepDir * 5), 2);
        if (this.mt < dt * 1.5) { audio.play('titan_groan', { follow: this.mid, pitch: 1.2 }); this.dust(); }
        if (this.mt > 1.1) { this.mode = 'sweep'; this.mt = 0; this.hitOnce = false; audio.play('torch_sweep', { follow: this.mid, pitch: 0.4 }); }
        break;
      }
      case 'sweep': {
        if (this.casting) {
          crouch = this.aimPt.y > 1 ? 0.12 : 1.45;
          this.torsoYaw = this.sweepDir * (-0.36 + 0.93 * THREE.MathUtils.smootherstep(this.mt, 0, 0.5));
          if (this.mt >= 0.86) this.endAttack(1.8);
          break;
        }
        crouch = T.titan.sweepCrouch; const k = Math.min(1, this.mt / 0.72);
        this.torsoYaw = this.sweepDir * (-0.38 + 2.25 * THREE.MathUtils.smootherstep(k, 0, 0.65));
        // Sweep with the visible grab, including servo lag and hydraulic damage.
        const hand = rig.arms[this.sweepDir > 0 ? 1 : 0]!.hand;
        const tip = hand.localToWorld(_w.set(0, -1, 0));
        if (!this.hitOnce && Math.hypot(tip.x - pl.pos.x, tip.z - pl.pos.z) < 1.75 && Math.abs(tip.y - pl.pos.y - 1) < 1.8) {
          this.hitOnce = true; pl.damage(26, this.chest); pl.impulse(toP.clone().normalize().multiplyScalar(11).setY(5)); g.fx.addTrauma(0.5); audio.play('bulwark_slam', { pos: pl.pos, pitch: 0.6 });
        }
        if (k >= 1) this.endAttack(rnd(3.5, 5));
        break;
      }
      case 'stompWind': {
        const f = M.feet[this.stompIndex]!;
        M.stompSide = f.side;
        const lift = THREE.MathUtils.smootherstep(this.mt, 0.19, 0.56);
        const drive = THREE.MathUtils.smoothstep(this.mt, 0.72, 0.9);
        M.stompLift = 1.65 * lift * (1 - drive);
        crouch = 0.38 * (1 - lift) + 0.7 * drive;
        this.torsoYaw = -f.side * lift * (0.35 - 0.55 * drive);
        for (const [i, arm] of A.entries()) {
          tgt(arm.sx, i === this.stompIndex ? -0.42 : 0.48);
          tgt(arm.sz, (i ? 1 : -1) * (0.25 + 0.42 * lift)); tgt(arm.ex, 0.49);
        }
        this.aimLights(this.pos, 2);
        if (this.mt < dt * 1.5) audio.play('titan_groan', { follow: this.mid, pitch: 0.8 });
        if (this.mt > 0.9) { M.bob.v -= 4; this.mode = 'stomp'; this.mt = 0; this.slam(f.plant); }
        break;
      }
      case 'stomp': crouch = 0.55 * (1 - THREE.MathUtils.smoothstep(this.mt, 0, 0.48)); if (this.mt > 0.6) this.endAttack(this.casting ? rnd(1.7, 2.3) : rnd(2.5, 3.5)); break;
      case 'chargeWind': {
        // it tracks where you are heading, then commits: a change of direction after that beats it
        if (this.casting && this.mt < T.titan.charge.wind - 0.2) this.aimPt.copy(this.lead(T.titan.charge.wind - this.mt));
        this.face(this.casting ? this.aimPt : pl.pos, dt, this.casting ? 4.5 : 2.2);
        this.aimLights(this.casting ? this.aimPt : pl.pos, 2); rig.lensMat.emissive.setHex(Math.sin(this.mt * 30) > 0 ? 0xff5a20 : 0xdff2ff);
        if (this.mt < dt * 1.5) { audio.play('titan_horn', { follow: this.mid }); this.dust(); }
        if (this.mt >= T.titan.charge.wind) { this.mode = 'charge'; this.mt = 0; this.chargeDir.copy(this.forward()); this.hitOnce = false; rig.lensMat.emissive.setHex(0xdff2ff); if (this.casting) this.launch(); }
        break;
      }
      case 'charge': {
        if (this.casting) { this.rush(dt, beforeMove); break; }
        const distance = chargeDistance(this.mt) - chargeDistance(this.mt - dt);
        this.vel.copy(this.chargeDir).multiplyScalar(distance / Math.max(dt, 1e-6));
        const step = _v.copy(this.chargeDir).multiplyScalar(distance).setY(-8 * dt);
        this.move(step);
        if (!this.hitOnce && this.pos.distanceTo(pl.pos) < 3.6) { this.hitOnce = true; pl.damage(30, this.chest); pl.impulse(this.chargeDir.clone().multiplyScalar(14).setY(6)); g.fx.addTrauma(0.6); audio.play('boss_slam', { pos: pl.pos }); }
        const moved = _v.subVectors(this.pos, beforeMove).dot(this.chargeDir);
        // Ignore sub-centimetre motion rejected by the controller as the motors brake.
        if (distance > T.titan.charge.impactSpeed * dt && moved < distance * 0.3 && this.mt > T.titan.charge.launch) {
          this.crash();
        } else if (this.mt >= T.titan.charge.duration) {
          this.vel.setScalar(0); this.endAttack(2);
        }
        break;
      }
      case 'staggered': {
        const recover = THREE.MathUtils.smootherstep(this.mt, 0.65, 2.2);
        crouch = 1.4 * (1 - recover);
        this.torsoYaw = 0.28 * (1 - recover);
        for (const [i, arm] of A.entries()) {
          tgt(arm.sx, 0.48 - recover * 0.46);
          tgt(arm.sz, (i ? 1 : -1) * (0.62 - recover * 0.4));
          tgt(arm.ex, 0.25 + recover * 0.35);
        }
        if (this.recoil && this.casting) {
          this.face(pl.pos, dt, 5);
          const ease = (t: number) => 1 - (1 - THREE.MathUtils.clamp(t / 0.6, 0, 1)) ** 2;
          const step = this.recoil.clone().multiplyScalar(ease(this.mt) - ease(this.mt - dt));
          const offset = this.pos.clone().sub(pl.pos).setY(0);
          if (offset.dot(step) >= 0 && this.casting.lane(this.pos, step.clone().normalize(), 0.25).length > 0)
            this.move(step.setY(-8 * dt));
          if (this.mt >= 0.6) {
            this.recoil = undefined;
            this.mode = 'walk'; this.cooldown = 0; this.mt = 0;
            const answer = this.choose(dist);
            if (answer && this.wantToken()) this.begin(answer);
          }
          break;
        }
        if (this.mt > 2.2) { this.mode = 'walk'; this.mt = 0; this.cooldown = this.casting ? 1 : 1.5; }
        break;
      }
      case 'anchored': {
        // braced against the decompression: crouched low, claws in the floor, lights thrashing
        crouch = 1.5; tgt(A[1]!.sx, 0.5); tgt(A[1]!.ex, 0.3);
        tgt(A[0]!.sx, 0.5); tgt(A[0]!.ex, 0.3);
        L.forEach((l, i) => { tgt(l.x, 0.2 + Math.sin(this.mt * 7 + i) * 0.5); tgt(l.y, Math.sin(this.mt * 5 + i * 2) * 0.9); });
        break;
      }
    }
    // walking: toward the target speed along the heading, round obstacles
    if (startingMode === this.mode && (this.mode === 'walk' || this.mode === 'enter')) {
      const approach = this.casting && this.mode === 'walk' ? this.casting.pursuit(this.pos, this.above ? pl.pos : this.casting.ahead(pl.pos, pl.vel, 1.2), this.above && (this.lastAttack === 'sweepWind' || this.armBroken.every(Boolean)) ? 17.5 : undefined) : null;
      if (approach) wantSpeed = Math.min(wantSpeed, approach.length() * 2);
      const dir = approach ? approach.normalize() : this.mode === 'enter' ? this.forward() : this.steer(strafe ? this.right().multiplyScalar(this.orbit) : toP.clone().normalize().multiplyScalar(Math.sign(wantSpeed) || 1));
      const want = dir.multiplyScalar(Math.abs(wantSpeed || strafe) * M.legSpeed);
      this.vel.lerp(want, Math.min(1, dt * T.titan.response));
      const step = this.vel.clone().multiplyScalar(dt).setY(-8 * dt);
      if (approach) this.casting!.limit(this.pos, step);
      this.move(step);
    } else if (this.mode !== 'charge' && startingMode !== 'charge') { this.vel.multiplyScalar(Math.max(0, 1 - dt * 4)); this.move(_v.set(0, -8 * dt, 0)); }
    M.crouch = crouch;
    const travel = _w.subVectors(this.pos, beforeMove).setY(0).divideScalar(Math.max(dt, 0.001));
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    const bearing = Math.atan2(-toP.x, -toP.z) - this.yaw;
    M.lookYaw = this.mode === 'walk' || this.mode === 'chargeWind' || this.mode === 'sweepWind'
      ? Math.atan2(Math.sin(bearing), Math.cos(bearing)) : 0;
    const sensorY = this.pos.y + rig.pelvis.position.y + rig.head.position.y;
    M.lookPitch = this.alerted && !M.staggered ? Math.atan2(pl.pos.y + T.player.eye - sensorY, dist) : 0;
    M.update(dt, travel, this.torsoYaw);
    if (this.casting) {
      const warning = this.mode.endsWith('Wind');
      this.eyeMat.emissive.setHex(this.mode === 'enter' ? 0xdff2ff : 0xff8a10);
      rig.lensMat.emissive.setHex(warning ? 0xff3000 : this.mode === 'enter' ? 0xdff2ff : 0xffaa20);
      for (const arm of rig.arms) arm.fore.scale.y = arm.hand.scale.y = 1;
      if (this.mode === 'sweep') this.reach();
    }
    if (this.mode === 'walk' || this.mode === 'idle' || this.mode === 'enter') this.torsoYaw *= Math.max(0, 1 - dt * 5);
    this.ringTick(dt);
    // exhaust, the exposed core's pulse and spill of sparks
    if (Math.random() < dt * 6) for (const s of rig.stacks) g.fx.smoke.spawn(s.getWorldPosition(_w), _v.set(rnd(-0.3, 0.3), rnd(2, 3.5), rnd(-0.3, 0.3)), new THREE.Color(0.1, 0.1, 0.11), rnd(0.4, 0.7), rnd(1.5, 2.5), -0.2, 2, 1.2, 0.4);
    if (this.plateGone) { rig.coreMat.emissiveIntensity = 3.5 + Math.sin(g.time.now * 9) * 1.5; if (Math.random() < dt * 12) g.fx.sparkBurst(rig.core.getWorldPosition(_w), this.forward(), 3, 0x9fe8ff, 5); }
    for (let i = 0; i < 4; i++) if (this.lines[i]! <= 0 && Math.random() < dt * 10) { const ln = i < 2 ? rig.arms[i]!.line : rig.legs[i - 2]!.line; g.fx.smoke.spawn(ln.localToWorld((ln.userData.anchor as THREE.Vector3).clone()), _v.set(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)), new THREE.Color(0.08, 0.07, 0.06), 0.2, 0.8, 0, 1.5, 0.4, 0.5); }
  }
  /** Slew a telescoping grab across a fixed mark. Only the steel jaws deal damage. */
  private reach() {
    const i = this.sweepDir > 0 ? 1 : 0;
    const arm = this.rig.arms[i], pl = this.g.player;
    const t = this.mt * (this.lines[i] > 0 ? 1 : 0.8);
    const k = THREE.MathUtils.smootherstep(t, 0, 0.28) * (1 - THREE.MathUtils.smootherstep(t, 0.48, 0.68));
    const mark = this.aimPt.clone().addScaledVector(this.right(), this.sweepDir * (0.36 - t) * 17);
    mark.y += 0.95;
    const local = arm.shoulder.parent!.worldToLocal(mark).sub(arm.shoulder.position);
    const down = new THREE.Vector3(0, -1, 0);
    const extension = Math.max(1, (local.length() - 3.3) / 2.25);
    arm.shoulder.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(down, local.normalize()), k);
    arm.elbow.rotation.x *= 1 - k;
    arm.fore.scale.y = 1 + (extension - 1) * k;
    arm.hand.scale.y = 1 / arm.fore.scale.y;
    const tip = arm.hand.localToWorld(down);
    for (const p of arm.pistons) aimPiston(p);
    if (this.hitOnce || k < 0.8 || Math.hypot(tip.x-pl.pos.x,tip.z-pl.pos.z) > 1.65 || Math.abs(tip.y-pl.pos.y-1) > 1.45) return;
    this.hitOnce = true;
    pl.damage(9, tip);
    pl.impulse(this.chest.sub(pl.pos).setY(0).setLength(14).setY(pl.pos.y < -1 ? 15 : 9));
    this.g.fx.addTrauma(0.5);
    audio.play('bulwark_slam', {pos:tip});
  }
  private get above() { return this.footing > 0.85; }
  private get below() { return this.footing < -0.85; }
  /** the casting floor: what it can really do to someone at that height and distance, and not what it did last */
  private choose(dist: number): Mode | null {
    const last = this.lastAttack, grab = dist <= 11.8 && this.armBroken.some((broken) => !broken);
    if (dist < 3) return 'stompWind'; // you are under it
    if (this.below) return grab ? 'sweepWind' : dist < 9 ? 'stompWind' : null; // at the lip: reach in, or shake it
    const at = this.lead(T.titan.charge.wind), to = at.clone().sub(this.pos).setY(0), d = to.length();
    const lane = this.casting!.lane(this.pos, to.normalize(), 32);
    if (this.above) {
      if (grab && last !== 'sweepWind') return 'sweepWind';
      // ram what they are standing on: it needs a run-up, and has to end up against it
      return lane.stop === 'wall' && lane.length > 4.5 && d - lane.length < 2 + RAM_REACH - 0.5 ? 'chargeWind' : null;
    }
    const run = d > 6 && d < 18 && lane.length > d - 1.5;
    if (run && last !== 'chargeWind' && (last === 'stompWind' || !grab)) return 'chargeWind';
    if (grab && last !== 'sweepWind') return 'sweepWind';
    if (dist < 15) return 'stompWind';
    return run && this.mt > 0.4 ? 'chargeWind' : null; // out of reach: keep walking
  }
  /** where to run at: where they will be when it gets there. Up high they can't be led, only what holds them up hit */
  private lead(delay: number) {
    const pl = this.g.player;
    if (this.above) return pl.pos.clone();
    let at = this.casting!.ahead(pl.pos, pl.vel, delay);
    for (let i = 0; i < 2; i++) at = this.casting!.ahead(pl.pos, pl.vel, delay + T.titan.charge.launch / 2 + Math.max(0, at.distanceTo(this.pos) - 2) / CHARGE_SPEED);
    return at;
  }
  private launch() {
    const to = this.aimPt.clone().sub(this.pos).setY(0), d = to.length(); to.normalize();
    if (to.dot(this.chargeDir) > 0.85) this.chargeDir.copy(to);
    this.lane = this.casting!.lane(this.pos, this.chargeDir, this.above ? 32 : d + 15);
  }
  /** seconds a run of this length takes: at full speed into a wall, or braked */
  private get runTime() { const { launch, brake } = T.titan.charge; return this.lane.length / CHARGE_SPEED + (launch + (this.lane.stop === 'wall' ? 0 : brake)) / 2; }
  /** the body's drive, cruise and brake poses are timed for one fixed distance: hold the cruise for as long as this run lasts */
  private strideTime() {
    const { duration, brake } = T.titan.charge, left = this.runTime - this.mt;
    return this.lane.stop !== 'wall' && left < brake ? duration - left : Math.min(this.mt, duration - brake);
  }
  /** the charge on the casting floor. Only its body hurts, and it ends in a crash if there is anything to hit */
  private rush(dt: number, before: THREE.Vector3) {
    const g = this.g, pl = g.player, { launch, brake } = T.titan.charge, wall = this.lane.stop === 'wall', end = this.runTime;
    const run = (t: number) => t <= 0 ? 0 : t < launch ? CHARGE_SPEED * rampArea(t, launch)
      : !wall && t > end - brake ? this.lane.length - CHARGE_SPEED * rampArea(Math.max(0, end - t), brake) : CHARGE_SPEED * (t - launch / 2);
    const step = Math.max(0, Math.min(this.lane.length, run(this.mt)) - Math.min(this.lane.length, run(this.mt - dt)));
    this.vel.copy(this.chargeDir).multiplyScalar(step / Math.max(dt, 1e-6));
    this.face(this.pos.clone().add(this.chargeDir), dt, 6);
    this.move(this.chargeDir.clone().multiplyScalar(step).setY(-8 * dt));
    const off = pl.pos.clone().sub(this.pos), y = off.y; off.y = 0;
    if (!this.hitOnce && off.length() < 2.9 && y > -0.85 && y < 1.6) {
      this.hitOnce = true;
      pl.damage(15, this.chest);
      const side = off.addScaledVector(this.chargeDir, -off.dot(this.chargeDir));
      pl.impulse(this.chargeDir.clone().multiplyScalar(9).addScaledVector(side.lengthSq() > 0.01 ? side.normalize() : this.right(), 9).setY(7));
      g.fx.addTrauma(0.6); audio.play('boss_slam', { pos: pl.pos });
    }
    const moved = this.pos.clone().sub(before).dot(this.chargeDir);
    const blocked = step > T.titan.charge.impactSpeed * dt && moved < step * 0.3 && this.mt > launch;
    if (blocked || (wall && this.mt >= end)) this.crash();
    else if (this.mt >= end) { this.vel.setScalar(0); this.endAttack(1.3); }
  }
  /** a charge that ran into something: it reels, and whatever it hit shakes */
  private crash() {
    const g = this.g, M = this.motor;
    this.mode = 'staggered'; this.mt = 0; this.vel.setScalar(0);
    M.bob.v -= 3.2;
    M.pitch.v += 1.5;
    audio.play('boss_slam', { follow: this.mid });
    audio.play('titan_groan', { follow: this.mid, pitch: 0.6 });
    g.fx.addTrauma(0.5);
    g.fx.sparkBurst(this.chest.addScaledVector(this.chargeDir, 2), this.chargeDir.clone().negate(), 60, 0xffc070, 12);
    this.releaseToken();
    if (!this.casting) return;
    const at = this.pos.clone().addScaledVector(this.chargeDir, 2), pl = g.player;
    g.fx.explosion(at.clone().setY(this.pos.y + 2.5), 0xff9030, 4);
    // it jars the walk or deck it rammed, out to a few metres along: jump as it hits
    if (!pl.grounded || pl.pos.y < 0.85 || pl.pos.y > 9 || Math.hypot(pl.pos.x - at.x, pl.pos.z - at.z) > RAM_REACH) return;
    for (let i = -2; i <= 2; i++) g.fx.sparkBurst(at.clone().addScaledVector(this.right(), i * 1.4).setY(pl.pos.y), new THREE.Vector3(0, 1, 0), 14, 0xffc070, 7);
    pl.damage(11, this.chest);
    pl.impulse(this.casting.centre.clone().sub(pl.pos).setY(0).setLength(18).setY(11));
  }
  /** choose the next attack by range and phase */
  private pick(dist: number) {
    const canSweep = this.armBroken.some(broken => !broken);
    if (this.phase === 3) {
      if (dist < 4.5) this.begin('stompWind');
      else if (dist > 6.7 || Math.random() < 0.5) this.begin('chargeWind');
      else if (canSweep) this.begin('sweepWind'); else this.begin('stompWind');
      return;
    }
    if (dist < 4.5) this.begin('stompWind');
    else if (canSweep && dist < 6.7 && Math.random() < 0.7) this.begin('sweepWind');
    else if (dist < 16) this.begin('stompWind');
    else { this.releaseToken(); this.cooldown = 1; }
  }
  private begin(m: Mode) {
    this.mode = m; this.mt = 0;
    if (this.casting) {
      this.lastAttack = m;
      this.hitOnce = false;
      this.aimPt.copy(this.g.player.pos).setY(this.footing);
    }
    this.torsoYaw = 0;
    if (m === 'stompWind') this.stompIndex = 1 - this.stompIndex;
    if (m === 'sweepWind') this.sweepDir = this.armBroken[0] ? 1 : this.armBroken[1] ? -1 : -this.sweepDir;
    this.orbit *= -1;
  }
  private endAttack(cd: number) { this.mode = 'walk'; this.mt = 0; this.cooldown = cd * (this.phase === 3 ? this.casting ? 0.8 : 0.6 : 1) * (this.g.difficulty === 'operator' ? 1.3 : this.g.difficulty === 'ironclad' ? 0.8 : 1); this.releaseToken(); }
  /** the stomp: a shock ring along the floor (jump it) */
  private slam(p: THREE.Vector3) {
    const g = this.g;
    audio.play('boss_slam', { pos: p }); audio.play('titan_step', { pos: p, pitch: 0.7 }); g.fx.addTrauma(0.6);
    g.fx.explosion(p.clone().add(_v.set(0, 0.3, 0)), 0xffb060, 3);
    if (!this.ring) { this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.ring.rotation.x = -Math.PI / 2; g.scene.add(this.ring); }
    this.ring.visible = true; this.ring.position.copy(p).add(_v.set(0, 0.15, 0)); this.ringR = 1; this.ring.userData.hit = false;
    // stomped on the lip, it runs along the bottom of the trench
    if (this.casting && this.below) this.ring.position.y = this.footing + 0.15;
  }
  private ringTick(dt: number) {
    if (!this.ring?.visible) return;
    const pl = this.g.player; this.ringR += dt * 14;
    this.ring.scale.set(this.ringR, this.ringR, 1); (this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - this.ringR / 18);
    const d = Math.hypot(pl.pos.x - this.ring.position.x, pl.pos.z - this.ring.position.z);
    if (!this.ring.userData.hit && Math.abs(d - this.ringR) < 0.8 && pl.pos.y < this.ring.position.y + 0.6 && (!this.casting || pl.pos.y >= this.ring.position.y - 0.6)) { this.ring.userData.hit = true; pl.damage(this.casting ? 8 : 24, this.ring.position); pl.impulse(_v.set(0, 7, 0)); }
    if (this.ringR > 18) this.ring.visible = false;
  }
  private dust() { const g = this.g; for (let i = 0; i < 16; i++) g.fx.smoke.spawn(this.chest.add(_v.set(rnd(-2, 2), rnd(0, 3), rnd(-1.5, 1.5))), _v.set(rnd(-0.4, 0.4), rnd(-1.5, -0.5), rnd(-0.4, 0.4)), new THREE.Color(0.55, 0.55, 0.56), rnd(0.2, 0.5), rnd(1, 2), 0.4, 1, 0.6, 0.3); }
  private aimLights(at: THREE.Vector3, rate: number) {
    // the beam pivots aim from the torso: convert the target into the torso's frame (yaw from the hips, pitch down)
    const L = this.motor.lightAim, head = this.chest.add(_v.set(0, 3, 0)), to = at.clone().sub(head);
    const ya = Math.atan2(-to.x, -to.z) - this.yaw - this.torsoYaw, pa = Math.atan2(-to.y, Math.hypot(to.x, to.z));
    L.forEach((l) => { tgt(l.x, -THREE.MathUtils.clamp(pa, -0.2, 1.3)); tgt(l.y, Math.atan2(Math.sin(ya), Math.cos(ya))); l.x.k = l.y.k = 18 * rate; });
  }
  private face(p: THREE.Vector3, dt: number, rate: number) { return this.faceToward(p, rate, dt); }
  private right() { return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
  /** head toward `want`, swinging round any obstacle circle in the way */
  private steer(want: THREE.Vector3) {
    for (const o of this.obstacles) {
      const tx = o.x - this.pos.x, tz = o.z - this.pos.z, along = tx * want.x + tz * want.z;
      if (along <= 0) continue;
      const perp = Math.abs(tx * want.z - tz * want.x), R = o.r + this.radius + 0.8;
      if (perp < R && Math.hypot(tx, tz) < along + R) {
        const side = tx * want.z - tz * want.x > 0 ? 1 : -1;
        return new THREE.Vector3(want.x + -want.z * side * 1.2, 0, want.z + want.x * side * 1.2).normalize();
      }
    }
    return want;
  }

  // ------------------------------------------------------------------ damage, parts, freezing
  modifyDamage(d: DamageInfo) {
    const g = this.g, rig = this.rig;
    let k = 0.7;
    if (this.mode === 'anchored') k *= 0.5;
    // the hydraulic lines
    for (let i = 0; i < 4; i++) {
      if (this.lines[i]! <= 0) continue;
      const ln = i < 2 ? rig.arms[i]!.line : rig.legs[i - 2]!.line;
      if (d.point.distanceTo(ln.localToWorld((ln.userData.anchor as THREE.Vector3).clone())) < 0.9 || d.kind === 'blast' && d.point.distanceTo(ln.getWorldPosition(_w)) < 2) {
        this.lines[i]! -= d.amount;
        g.fx.sparkBurst(d.point, d.dir.clone().negate(), 8, 0x8a6a40, 4);
        if (this.lines[i]! <= 0) {
          ln.visible = false; audio.play('steam_burst', { pos: d.point, pitch: 0.6 }); audio.play('enemy_part_break', { pos: d.point }); g.hud.hitmarker('weak');
          for (let j = 0; j < 30; j++) g.fx.smoke.spawn(d.point, _v.set(rnd(-3, 3), rnd(0, 3), rnd(-3, 3)), new THREE.Color(0.06, 0.05, 0.04), rnd(0.2, 0.4), rnd(0.8, 1.6), 4, 1.5, 0.6, 0.6);
          if (this.casting && i < 2 && !this.armBroken[i]) this.breakArm(i);
          else g.onBossPhase(this, this.phase); // let the level react (no new phase: a part)
        }
        k = 0.45;
        break;
      }
    }
    // The casting floor accepts a front shot aimed through the capsule at the buried core.
    const c = rig.core.getWorldPosition(_w), onCore = d.point.distanceTo(c) < 1.3 ||
      !!this.casting && d.point.clone().sub(c).dot(this.forward()) > 0 && d.point.clone().sub(c).cross(d.dir).length() < 1.25;
    if (onCore) k = this.plateGone ? 2.5 : 0.3;
    else if (this.plateGone && d.kind === 'blast' && d.point.distanceTo(c) < 3.5) k = 1.8;
    if (this.frozen > 0) {
      k *= 2;
      // a heavy hit on a frozen arm shatters the forearm
      for (let i = 0; i < 2; i++) if (!this.armBroken[i] && d.amount >= 40 && d.point.distanceTo(rig.arms[i]!.elbow.getWorldPosition(_v)) < 1.8) this.breakArm(i);
      // a Cryo-Break on a boss: not the end, a great chunk off
      if (d.amount >= T.combat.shatterMinDamage * 4) {
        this.frozen = 0;
        this.cryoChunk(d);
        if (!this.casting) return d.amount * k + this.maxHp * 0.06;
        g.coldBlow(this);
        const lost = this.plateDamage(d.amount * k + this.maxHp * CHUNK);
        this.releaseToken(); this.mode = 'staggered'; this.mt = 0; this.vel.setScalar(0); // it reels: your time to get clear, or to hit it again
        this.recoil = this.casting.retreat(this.pos, g.player.pos);
        // Leave the orb at its feet, below the sightline to the returning grab.
        g.addPickup('health', this.pos.clone().setY(this.pos.y + 0.45), 15, true);
        g.pickups.at(-1)!.vel?.set(0, 1.5, 0);
        return lost;
      }
    }
    return this.casting ? this.plateDamage(d.amount * k) : titanArmour(this.hp, this.maxHp, d.amount * k, this.strikeDone);
  }
  private plateDamage(amount: number) {
    if (this.casting && !this.plateGone && this.hp - amount <= this.maxHp * TITAN_PHASE.armourFloor) {
      this.flash(this.chest.add(this.forward()));
      this.releaseToken();
      this.expose();
    }
    return amount;
  }
  private cryoChunk(d: DamageInfo) {
    const g = this.g, p = d.point.clone();
    g.fx.shards(p, 50, g.fx.iceMat, 0.2, 10, 1.2); g.fx.frostCloud(p, this.casting ? 1.2 : 3); g.fx.flash(p, 0xdff6ff, this.casting ? 55 : 160, 16, this.casting ? 0.12 : 0.3);
    g.fx.addTrauma(0.5); audio.play('cryo_break', { pos: p }); g.hitstop(T.combat.hitstopCryo); g.stats.cryo++;
  }
  private breakArm(i: number) {
    const g = this.g, a = this.rig.arms[i]!;
    this.armBroken[i] = true;
    const at = a.elbow.getWorldPosition(new THREE.Vector3());
    audio.play('cryo_break', { pos: at }); audio.play('enemy_part_break', { pos: at }); g.hud.hitmarker('weak');
    g.fx.shards(at, 40, g.fx.iceMat, 0.18, 9, 1); g.fx.frostCloud(at, 2.5); g.fx.addTrauma(0.4);
    g.fx.breakApart(a.fore, at, 6);
    if (this.mode === 'sweep' || this.mode === 'sweepWind') { this.endAttack(1.5); }
    g.onBossPhase(this, this.phase);
  }
  freeze() {
    if (this.dead || (this.casting && this.mode === 'enter')) return;
    this.recoil = undefined;
    this.frozen = this.casting ? 4.5 : 3.2; this.frost = 0; this.releaseToken(); this.g.onFrozen(this);
    if (this.mode !== 'anchored' && this.mode !== 'enter') { this.mode = 'walk'; this.mt = 0; }
    audio.play('freeze', { follow: this.mid }); this.g.fx.frostCloud(this.chest, this.casting ? 2.5 : 5);
    // LINE TODO (spark): it's frozen: hit an arm hard, now
  }
  quenchHit(amount: number) {
    if (!this.casting) return super.quenchHit(amount);
    if (this.dead || this.mode === 'enter') return;
    if (this.frozen > 0) this.frozen += T.quench.extend;
    else super.applyFrost(T.quench.loader); // the same for every canister, wherever it bursts
  }
  /** Worth one canister. When one blow froze it, the wrench alone beat it in half the gun's time. */
  thermalShock() { if (this.casting) this.quenchHit(0); else this.freeze(); }
  get chargedDoes() { return this.casting && this.frozen <= 0 && this.frost + T.quench.loader < T.combat.frostThreshold ? 'CHILL' : super.chargedDoes; }
  get holdsQuench() { return !!this.casting; }
  applyFrost(amount: number) {
    if (this.dead || (this.casting && this.mode === 'enter')) return;
    super.applyFrost(amount * (this.casting ? 0.6 : 0.4));
  }

  // ------------------------------------------------------------------ the strike (called by the level)
  /** the impact: brace against the decompression */
  brace() { this.releaseToken(); this.mode = 'anchored'; this.mt = 0; this.phase = 2; this.g.onBossPhase(this, 2); }
  /** the vacuum flash: frost, the plate torn off toward `breach` */
  flash(breach: THREE.Vector3) {
    const g = this.g, rig = this.rig;
    const f = this.armorMat.userData.uFrost as { value: number } | undefined; if (f && !this.casting) f.value = 1;
    const pw = rig.plate.getWorldPosition(new THREE.Vector3());
    g.fx.breakApart(rig.plate, pw.clone().sub(breach.clone().sub(pw).normalize()), 10);
    this.plateGone = true;
    audio.play('enemy_part_break', { pos: pw }); audio.play('boss_slam', { pos: pw });
    rig.coreMat.emissive.setHex(0x9fe8ff);
  }
  /** decompression over: phase 3 */
  expose() { this.strikeDone = true; this.phase = 3; this.mode = 'walk'; this.mt = 0; this.cooldown = 1.2; this.g.onBossPhase(this, 3); }
  destroy() {
    super.destroy();
    for (const { collider } of this.limbs) { this.g.physics.owners.delete(collider.handle); this.g.physics.world.removeCollider(collider, false); }
    this.limbs.length = 0; this.ring?.removeFromParent();
  }
}
function tgt(s: { target?: number }, v: number) { s.target = v; }
