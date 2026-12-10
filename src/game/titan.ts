// THE FOUNDRY TITAN (boss). An 8 m loader on two legs. Three phases:
//  1. LOADER: it carries a ladle and pours molten arcs that cut lanes across the floor, sweeps with its claw, stomps
//     when you get close. Shoot out its hydraulic lines to slow its limbs; freeze it with the coolant mains and a hard
//     hit on a frozen arm shatters the forearm (the ladle arm drops the ladle).
//  2. THE STRIKE (the level's Director event): it digs in against the decompression; the vacuum flash frosts it and
//     tears the chest plate away.
//  3. EXPOSED: the power core shows. Faster, desperate: charges, slams. The core takes heavy damage; Nova shells and
//     Cryo-Breaks are the tools.
// Every attack has a long, readable wind-up: a hydraulic groan, the shoulder work-lights swinging onto where it will
// land, dust off the floor. Movement is procedural: planted feet (two-bone IK), servo springs on every joint.
import * as THREE from 'three';
import { Enemy, type DamageInfo, type BossBar } from './enemies';
import { Q_WORLD } from './physics';
import type { Game } from './game';
import { audio } from '../audio';
import { T } from '../tuning';
import { buildTitan, titanSkin, solveLeg, aimPiston, type TitanRig } from '../render/titan';
import { slag } from './hauler';
import { ladle } from '../levels/foundry/props';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
/** a damped spring toward a target (servo lag) */
class Servo { v = 0; constructor(public x = 0, public k = 40, public d = 11) {} step(to: number, dt: number, speed = 1) { const k = this.k * speed * speed, d = this.d * speed; this.v += (k * (to - this.x) - d * this.v) * dt; this.x += this.v * dt; return this.x; } }

/**
 * The walking body: gait, IK, springs, pistons. Used by the boss and by non-combat cameos (feed it a velocity and a
 * heading). Knows nothing about combat.
 */
export class TitanMotor {
  feet: { plant: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number }[] = [];
  bob = new Servo(0, 60, 9); pitch = new Servo(0, 30, 7); roll = new Servo(0, 30, 7); slew = new Servo(0, 22, 8);
  arm = [0, 1].map(() => ({ sx: new Servo(0.1, 30, 9), sz: new Servo(0, 30, 9), sy: new Servo(0, 30, 9), ex: new Servo(-0.4, 34, 9) }));
  lightAim = [0, 1].map(() => ({ x: new Servo(0.35, 18, 7), y: new Servo(0, 18, 7) }));
  private lastVel = new THREE.Vector3();
  /** set by the owner each frame */
  crouch = 0; limbSpeed = [1, 1]; legSpeed = 1;
  onStep: (p: THREE.Vector3, side: number) => void = () => {};
  ground: (x: number, z: number, y: number) => number = (_x, _z, y) => y;
  constructor(public root: THREE.Object3D, public rig: TitanRig) {
    for (const l of rig.legs) { const p = root.position.clone().add(new THREE.Vector3(l.side * 1.55, 0, 0)); this.feet.push({ plant: p.clone(), from: p.clone(), to: p.clone(), t: -1 }); }
  }
  /** snap the feet under the body (after a teleport) */
  settle() { this.root.updateMatrixWorld(true); this.rig.legs.forEach((l, i) => { const f = this.feet[i]!; f.plant.copy(this.footHome(l.side, new THREE.Vector3())); f.t = -1; }); }
  private footHome(side: number, vel: THREE.Vector3) {
    const yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
    const p = new THREE.Vector3(this.root.position.x + side * 1.55 * c, this.root.position.y, this.root.position.z - side * 1.55 * s).addScaledVector(vel, 0.55);
    p.y = this.ground(p.x, p.z, this.root.position.y);
    return p;
  }
  /** pose for one frame: vel = the body's world velocity, torsoYaw relative to the hips */
  update(dt: number, vel: THREE.Vector3, torsoYaw: number) {
    const rig = this.rig, yaw = this.root.rotation.y;
    // ---- feet: step when a foot falls behind its home and the other foot is down (or nearly)
    const speed = Math.hypot(vel.x, vel.z), turning = Math.abs(this.slew.v) > 0.5;
    rig.legs.forEach((l, i) => {
      const f = this.feet[i]!, o = this.feet[1 - i]!;
      const home = this.footHome(l.side, vel);
      if (f.t < 0) {
        const far = Math.hypot(home.x - f.plant.x, home.z - f.plant.z);
        if ((far > 1.25 || (turning && far > 0.6) || (speed < 0.1 && far > 0.35 && o.t < 0 && Math.random() < dt * 2)) && (o.t < 0 || o.t > 0.65)) { f.from.copy(f.plant); f.to.copy(home).addScaledVector(vel, 0.25); f.to.y = this.ground(f.to.x, f.to.z, this.root.position.y); f.t = 0; }
      } else {
        f.t += dt / (0.62 / Math.max(0.5, this.legSpeed));
        if (f.t >= 1) { f.t = -1; f.plant.copy(f.to); this.bob.v -= 2.6; this.onStep(f.plant, l.side); }
      }
    });
    // ---- body: crouch, bob from the footfalls, hydraulic lag pitches and rolls the torso against acceleration
    const acc = _v.copy(vel).sub(this.lastVel).divideScalar(Math.max(dt, 1e-3)); this.lastVel.copy(vel);
    const lc = Math.cos(yaw), ls = Math.sin(yaw), fwdA = -(acc.x * -ls + acc.z * -lc), sideA = acc.x * lc - acc.z * ls;
    const bob = this.bob.step(-this.crouch - (this.feet.some((f) => f.t >= 0) ? 0 : 0.08 * Math.min(1, speed)), dt);
    rig.pelvis.position.y = rig.hipY + bob;
    const pt = this.pitch.step(THREE.MathUtils.clamp(fwdA * 0.03 + speed * 0.035 + this.crouch * 0.25, -0.3, 0.4), dt);
    const rl = this.roll.step(THREE.MathUtils.clamp(-sideA * 0.02, -0.15, 0.15), dt);
    rig.torso.rotation.set(pt, this.slew.step(torsoYaw, dt), rl, 'YXZ');
    // ---- arms (servo springs; a cut hydraulic line slows its arm)
    rig.arms.forEach((a, i) => {
      const s = this.arm[i]!, sp = this.limbSpeed[i] ?? 1;
      a.shoulder.rotation.set(s.sx.step(s.sx.target ?? s.sx.x, dt, sp), s.sy.step(s.sy.target ?? s.sy.x, dt, sp), s.sz.step(s.sz.target ?? s.sz.x, dt, sp), 'YXZ');
      a.elbow.rotation.x = s.ex.step(s.ex.target ?? s.ex.x, dt, sp);
    });
    rig.lights.forEach((l, i) => { const a = this.lightAim[i]!; l.pivot.rotation.set(a.x.step(a.x.target ?? a.x.x, dt), a.y.step(a.y.target ?? a.y.x, dt), 0, 'YXZ'); });
    // ---- legs: IK to the feet (lifted along an arc while stepping)
    this.root.updateMatrixWorld(true);
    const pole = new THREE.Vector3(-Math.sin(yaw), 0.15, -Math.cos(yaw)).normalize();
    rig.legs.forEach((l, i) => {
      const f = this.feet[i]!;
      const p = f.t < 0 ? f.plant.clone() : f.from.clone().lerp(f.to, THREE.MathUtils.smoothstep(f.t, 0, 1)).addScaledVector(UP, Math.sin(Math.PI * f.t) * 0.85);
      p.y += 0.6; // ankle above the sole
      l.footYaw = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
      solveLeg(l, p, pole);
    });
    for (const l of rig.legs) for (const pp of l.pistons) aimPiston(pp);
    for (const a of rig.arms) for (const pp of a.pistons) aimPiston(pp);
  }
}
/** where a servo is heading (the AI sets it; the motor steps toward it) */
interface Servo { target?: number }

/** the Titan's health by difficulty (~2400, ~1700 on Operator) */
export const titanHp = (difficulty: string) => Math.round(2400 * (difficulty === 'operator' ? 0.71 : 1));
/** phase thresholds: 2 is the strike (the level fires it once the fight is under way), 3 starts when it is over */
export const TITAN_PHASE = { armourFloor: 0.5 };
/** the ladle arm (left): shoulder pitch sx (+ = forward), elbow ex (+ = forearm forward/up), shoulder splay sz.
 *  Carried in front at the waist; for the pour, raised out ahead so the stream falls clear of its own feet. */
export const LADLE_CARRY = { sx: 0.2, ex: 0.85, sz: -0.12 };
export const LADLE_POUR = { sx: 0.95, ex: 0.55, sz: -0.2 };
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

type Mode = 'idle' | 'enter' | 'walk' | 'pourWind' | 'pour' | 'sweepWind' | 'sweep' | 'stompWind' | 'stomp' | 'chargeWind' | 'charge' | 'staggered' | 'anchored';

export class Titan extends Enemy {
  type = 'titan' as const; radius = 2.0; halfH = 1.9; centerY = 4.1;
  rig: TitanRig; motor!: TitanMotor;
  mode: Mode = 'idle'; mt = 0; phase = 1;
  /** hydraulic lines: arms L, R, legs L, R */
  lines = [90, 90, 110, 110]; armBroken = [false, false];
  strikeDone = false; plateGone = false;
  /** circles it walks round (the furnace), set by the level */
  obstacles: { x: number; z: number; r: number }[] = [];
  private ladleObj: THREE.Group | null = null; private moltenMat: THREE.MeshStandardMaterial | null = null;
  /** the ladle's pivot on the cradle trunnions, and how far it is tipped forward (radians) */
  private trunnion: THREE.Group | null = null; private tip = 0;
  private torsoYaw = 0; private aimPt = new THREE.Vector3();
  private pourFrom = 0; private pourTo = 0; private pourT = 0; private sweepDir = 1; private hitOnce = false;
  private stream: THREE.Group | null = null; private ring: THREE.Mesh | null = null; private ringR = 0;
  private chargeDir = new THREE.Vector3(); private stepN = 0; private lightHot = 0;
  constructor(g: Game) {
    // its own skin: one generated atlas painted piece by piece (render/titan-skin.ts)
    super(g, titanHp(g.difficulty), titanSkin().paint, titanSkin().frame);
    this.boss = true; this.threat = 1.6; this.dropValue = 14;
    this.rig = buildTitan(this.root, this.rm);
    // an industrial loader, not a shielded combat frame: the energy lattice (sized for 2 m robots) would hang over its
    // skin like chain-link, so it keeps only a faint rim and the flare on a hit
    (this.armorMat.userData.uEAmt as { value: number }).value = 0.06; (this.darkMat.userData.uEAmt as { value: number }).value = 0.03;
  }
  bossBar(): BossBar {
    const max = [90, 90, 110, 110], lab = ['ARM L', 'ARM R', 'LEG L', 'LEG R'];
    const status = this.phase === 1 ? (this.strikeDone ? 'ARMOUR BREACHED' : 'CHEST PLATE INTACT')
      : this.phase === 2 ? 'BRACED · HOLD ON' : 'CORE EXPOSED · AIM FOR THE CORE';
    return {
      phase: this.phase, phases: 3, notches: [TITAN_PHASE.armourFloor], floor: this.strikeDone ? 0 : TITAN_PHASE.armourFloor,
      parts: this.lines.map((v, i) => ({ label: lab[i]!, v: this.armBroken[i] && i < 2 ? 0 : Math.max(0, v / max[i]!), kind: 'line' as const })),
      status, alert: this.phase >= 2,
    };
  }
  spawn(p: THREE.Vector3) {
    super.spawn(p);
    this.root.position.copy(p); this.root.rotation.y = this.yaw;
    this.motor = new TitanMotor(this.root, this.rig);
    this.motor.ground = (x, z, y) => { const h = this.g.physics.ray(new THREE.Vector3(x, y + 2.5, z), new THREE.Vector3(0, -1, 0), 5, Q_WORLD); return h ? h.point.y : y; };
    this.motor.onStep = (pp, side) => this.footfall(pp, side);
    this.motor.settle();
    // the ladle in the left hand, full of the melt it took from HALCYON's crucible
    // it hangs on the cradle's trunnions: a gimbal there keeps it level whatever the arm does (levelLadle), and the
    // pour tips it forward about the trunnion axis, lip first
    const l = ladle({ fill: 'molten', bail: false }).object(this.g.mats);
    this.trunnion = new THREE.Group(); this.rig.ladleMount.add(this.trunnion);
    l.scale.setScalar(0.72); l.position.set(0, -1.55, 0); this.trunnion.add(l); this.ladleObj = l;
    l.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && m.emissiveIntensity > 0.5) this.moltenMat = m; });
    this.motor.arm[0]!.sx.x = LADLE_CARRY.sx; this.motor.arm[0]!.ex.x = LADLE_CARRY.ex;
  }
  private footfall(p: THREE.Vector3, side: number) {
    const g = this.g, d = p.distanceTo(g.player.pos);
    audio.play('titan_step', { pos: p }); this.stepN++;
    g.fx.addTrauma(Math.max(0, 0.32 - d * 0.012));
    for (let i = 0; i < 10; i++) g.fx.smoke.spawn(p.clone().add(_v.set(rnd(-1, 1), 0.1, rnd(-1, 1))), _v.set(rnd(-2, 2), rnd(0.2, 0.8), rnd(-2, 2)), new THREE.Color(0.3, 0.29, 0.28), rnd(0.5, 1), rnd(1, 1.8), -0.1, 2, 1, 0.35);
    if (this.phase === 3 && Math.random() < 0.5) g.fx.sparkBurst(p, { x: 0, y: 1, z: 0 } as THREE.Vector3, 12, 0xffb060, 5);
    void side;
  }

  // ------------------------------------------------------------------ the fight
  think(dt: number) {
    const g = this.g, pl = g.player, rig = this.rig, M = this.motor;
    this.mt += dt; this.cooldown -= dt;
    const toP = pl.pos.clone().sub(this.pos).setY(0), dist = toP.length();
    const fast = this.phase === 3 ? 1.35 : 1;
    M.legSpeed = (this.lines[2]! > 0 && this.lines[3]! > 0 ? 1 : 0.65) * fast;
    M.limbSpeed = [this.lines[0]! > 0 ? 1 : 0.55, this.lines[1]! > 0 ? 1 : 0.55].map((x) => x * fast);
    const A = M.arm, L = M.lightAim;
    // default poses: the ladle carried in front, the claw hanging ready; the lights on you
    const rest = () => {
      if (!this.armBroken[0]) { tgt(A[0]!.sx, this.ladleObj ? LADLE_CARRY.sx : 0.05); tgt(A[0]!.sz, this.ladleObj ? LADLE_CARRY.sz : 0); tgt(A[0]!.sy, 0); tgt(A[0]!.ex, this.ladleObj ? LADLE_CARRY.ex : 0.4); }
      if (!this.armBroken[1]) { tgt(A[1]!.sx, -0.15); tgt(A[1]!.sz, 0.1); tgt(A[1]!.sy, 0); tgt(A[1]!.ex, -0.6); }
      this.aimLights(pl.pos, 1);
    };
    let wantSpeed = 0, crouch = 0;
    switch (this.mode) {
      case 'idle': rest(); break;
      case 'enter': {
        // the script walks it in through the charging doors
        rest(); wantSpeed = 2.4;
        if (this.mt > 7) { this.mode = 'walk'; this.mt = 0; this.alerted = true; }
        break;
      }
      case 'walk': {
        rest();
        const range = this.phase === 3 ? [3, 9] : [8, 15];
        wantSpeed = dist > range[1]! ? 2.3 : dist < range[0]! ? -1.2 : 0.6;
        this.face(pl.pos, dt, 0.8 * fast);
        if (this.cooldown <= 0 && this.wantToken()) this.pick(dist);
        break;
      }
      case 'pourWind': {
        // raise the ladle, groan, swing the lights to where the pour starts; dust shakes off the frame
        tgt(A[0]!.sx, LADLE_POUR.sx); tgt(A[0]!.ex, LADLE_POUR.ex); tgt(A[0]!.sz, LADLE_POUR.sz);
        this.face(pl.pos, dt, 0.6);
        this.torsoYaw = this.pourFrom;
        this.aimLights(this.pourPoint(this.pourFrom), 2);
        if (this.mt < dt * 1.5) { audio.play('titan_groan', { pos: this.chest }); this.dust(); }
        if (this.mt > 1.4) { this.mode = 'pour'; this.mt = 0; this.pourT = 0; audio.play('titan_pour', { pos: this.chest }); }
        break;
      }
      case 'pour': {
        // tip the ladle and slew the torso across the arc: the stream cuts a lane of burning slag
        const dur = 2.3, k = Math.min(1, this.mt / dur);
        tgt(A[0]!.sx, LADLE_POUR.sx); tgt(A[0]!.ex, LADLE_POUR.ex); tgt(A[0]!.sz, LADLE_POUR.sz);
        this.torsoYaw = this.pourFrom + (this.pourTo - this.pourFrom) * THREE.MathUtils.smoothstep(k, 0, 1);
        this.tip = Math.min(1.05, this.mt * 2.2) * (k < 0.92 ? 1 : (1 - k) / 0.08);
        const floor = this.pourPoint(this.torsoYaw); this.aimLights(floor, 2);
        this.streamTo(floor, k < 0.95);
        this.pourT -= dt; if (this.pourT <= 0 && k < 0.95) { this.pourT = 0.17; slag(g).pool(floor, 1.55); }
        if (k >= 1) { this.endAttack(rnd(5.5, 7.5)); this.streamTo(null, false); }
        break;
      }
      case 'sweepWind': {
        // draw the claw back across the body, crouch, lights flick to the far side of the sweep
        crouch = 0.9; tgt(A[1]!.sx, -0.8); tgt(A[1]!.sz, 1.15); tgt(A[1]!.ex, -0.25); tgt(A[1]!.sy, 0.6);
        this.face(pl.pos, dt, 0.5);
        this.torsoYaw = 0.95 * this.sweepDir;
        this.aimLights(this.pos.clone().addScaledVector(this.forward(), 5).addScaledVector(this.right(), -this.sweepDir * 5), 2);
        if (this.mt < dt * 1.5) { audio.play('titan_groan', { pos: this.chest, pitch: 1.2 }); this.dust(); }
        if (this.mt > 1.1) { this.mode = 'sweep'; this.mt = 0; this.hitOnce = false; audio.play('torch_sweep', { pos: this.chest, pitch: 0.4 }); }
        break;
      }
      case 'sweep': {
        crouch = 0.9; const k = Math.min(1, this.mt / 0.55);
        this.torsoYaw = this.sweepDir * (0.95 - 2.1 * THREE.MathUtils.smootherstep(k, 0, 1));
        // the claw passes through a ring 3.5-6.8 m out at waist-to-head height: out of reach or inside it is safe
        const rel = Math.atan2(-(pl.pos.x - this.pos.x), -(pl.pos.z - this.pos.z)) - this.yaw;
        const a = Math.atan2(Math.sin(rel - this.torsoYaw), Math.cos(rel - this.torsoYaw));
        if (!this.hitOnce && dist > 3.3 && dist < 6.9 && Math.abs(a) < 0.35 && pl.pos.y < this.pos.y + 3.2) {
          this.hitOnce = true; pl.damage(26, this.chest); pl.impulse(toP.clone().normalize().multiplyScalar(11).setY(5)); g.fx.addTrauma(0.5); audio.play('bulwark_slam', { pos: pl.pos, pitch: 0.6 });
        }
        if (k >= 1) this.endAttack(rnd(3.5, 5));
        break;
      }
      case 'stompWind': {
        // lift a foot high (it hangs there: the tell), the lights drop to the floor round it
        const f = M.feet[this.stepN % 2]!; f.t = -1; f.plant.y = this.pos.y + Math.min(1.8, this.mt * 2.4);
        this.aimLights(this.pos, 2);
        if (this.mt < dt * 1.5) audio.play('titan_groan', { pos: this.chest, pitch: 0.8 });
        if (this.mt > 0.9) { f.plant.y = this.pos.y; this.mode = 'stomp'; this.mt = 0; this.slam(f.plant); }
        break;
      }
      case 'stomp': if (this.mt > 0.6) this.endAttack(rnd(2.5, 3.5)); break;
      case 'chargeWind': {
        crouch = 1.2; this.face(pl.pos, dt, 2.2);
        this.aimLights(pl.pos, 2); rig.lensMat.emissive.setHex(Math.sin(this.mt * 30) > 0 ? 0xff5a20 : 0xdff2ff);
        if (this.mt < dt * 1.5) { audio.play('titan_horn', { pos: this.chest }); this.dust(); }
        if (this.mt > 0.95) { this.mode = 'charge'; this.mt = 0; this.chargeDir.copy(this.forward()); this.hitOnce = false; rig.lensMat.emissive.setHex(0xdff2ff); }
        break;
      }
      case 'charge': {
        crouch = 0.6; wantSpeed = 0;
        const step = this.chargeDir.clone().multiplyScalar(11 * dt);
        const before = this.pos.clone(); this.move(step.add(_v.set(0, -8 * dt, 0)));
        this.vel.copy(this.chargeDir).multiplyScalar(11);
        if (!this.hitOnce && this.pos.distanceTo(pl.pos) < 3.6) { this.hitOnce = true; pl.damage(30, this.chest); pl.impulse(this.chargeDir.clone().multiplyScalar(14).setY(6)); g.fx.addTrauma(0.6); audio.play('boss_slam', { pos: pl.pos }); }
        const moved = this.pos.distanceTo(before);
        if (moved < 11 * dt * 0.3 && this.mt > 0.2) { this.mode = 'staggered'; this.mt = 0; audio.play('boss_slam', { pos: this.chest }); audio.play('titan_groan', { pos: this.chest, pitch: 0.6 }); g.fx.addTrauma(0.5); g.fx.sparkBurst(this.chest.addScaledVector(this.chargeDir, 2), this.chargeDir.clone().negate(), 60, 0xffc070, 12); this.releaseToken(); }
        else if (this.mt > 1.8) this.endAttack(2);
        break;
      }
      case 'staggered': crouch = 1.4; if (this.mt > 2.2) { this.mode = 'walk'; this.mt = 0; this.cooldown = 1.5; } break;
      case 'anchored': {
        // braced against the decompression: crouched low, claws in the floor, lights thrashing
        // (the claw reaches down and forward into the deck; the ladle arm keeps its carry until the flash takes the ladle)
        crouch = 1.5; tgt(A[1]!.sx, 0.5); tgt(A[1]!.ex, 0.3);
        if (this.ladleObj) { tgt(A[0]!.sx, LADLE_CARRY.sx); tgt(A[0]!.ex, LADLE_CARRY.ex); } else { tgt(A[0]!.sx, 0.5); tgt(A[0]!.ex, 0.3); }
        L.forEach((l, i) => { tgt(l.x, 0.2 + Math.sin(this.mt * 7 + i) * 0.5); tgt(l.y, Math.sin(this.mt * 5 + i * 2) * 0.9); });
        break;
      }
    }
    // walking: toward the target speed along the heading, round obstacles
    if (this.mode === 'walk' || this.mode === 'enter') {
      const dir = this.mode === 'enter' ? this.forward() : this.steer(toP.clone().normalize().multiplyScalar(Math.sign(wantSpeed) || 1));
      const want = dir.multiplyScalar(Math.abs(wantSpeed) * M.legSpeed);
      this.vel.lerp(want, Math.min(1, dt * 1.5));
      this.move(this.vel.clone().multiplyScalar(dt).add(_v.set(0, -8 * dt, 0)));
    } else if (this.mode !== 'charge') { this.vel.multiplyScalar(Math.max(0, 1 - dt * 4)); this.move(_v.set(0, -8 * dt, 0)); }
    M.crouch = crouch;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    M.update(dt, this.vel, this.torsoYaw);
    this.levelLadle(dt);
    if (this.mode === 'walk' || this.mode === 'idle' || this.mode === 'enter') this.torsoYaw *= Math.max(0, 1 - dt * 2);
    this.ringTick(dt);
    // exhaust, the exposed core's pulse and spill of sparks
    if (Math.random() < dt * 6) for (const s of rig.stacks) g.fx.smoke.spawn(s.getWorldPosition(_w), _v.set(rnd(-0.3, 0.3), rnd(2, 3.5), rnd(-0.3, 0.3)), new THREE.Color(0.1, 0.1, 0.11), rnd(0.4, 0.7), rnd(1.5, 2.5), -0.2, 2, 1.2, 0.4);
    if (this.plateGone) { rig.coreMat.emissiveIntensity = 3.5 + Math.sin(g.time.now * 9) * 1.5; if (Math.random() < dt * 12) g.fx.sparkBurst(rig.core.getWorldPosition(_w), this.forward(), 3, 0x9fe8ff, 5); }
    for (let i = 0; i < 4; i++) if (this.lines[i]! <= 0 && Math.random() < dt * 10) { const ln = i < 2 ? rig.arms[i]!.line : rig.legs[i - 2]!.line; g.fx.smoke.spawn(ln.localToWorld((ln.userData.anchor as THREE.Vector3).clone()), _v.set(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)), new THREE.Color(0.08, 0.07, 0.06), 0.2, 0.8, 0, 1.5, 0.4, 0.5); }
    if (this.moltenMat) this.moltenMat.emissiveIntensity = 2.6 + Math.sin(g.time.now * 4) * 0.3;
  }
  /** choose the next attack by range and phase */
  private pick(dist: number) {
    const canPour = !!this.ladleObj && !this.armBroken[0], canSweep = !this.armBroken[1];
    if (this.phase === 3) {
      if (dist < 5.5) this.begin('stompWind');
      else if (dist > 8 || Math.random() < 0.5) this.begin('chargeWind');
      else if (canSweep) this.begin('sweepWind'); else this.begin('stompWind');
      return;
    }
    if (dist < 4.5) this.begin('stompWind');
    else if (canSweep && dist < 7.5 && Math.random() < 0.7) this.begin('sweepWind');
    else if (canPour && dist > 5) this.begin('pourWind');
    else if (canSweep && dist < 9) this.begin('sweepWind');
    else { this.releaseToken(); this.cooldown = 1; }
  }
  private begin(m: Mode) {
    this.mode = m; this.mt = 0;
    if (m === 'pourWind') { const s = Math.random() < 0.5 ? 1 : -1; this.pourFrom = 0.75 * s; this.pourTo = -0.75 * s; }
    if (m === 'sweepWind') this.sweepDir = Math.random() < 0.5 ? 1 : -1;
  }
  private endAttack(cd: number) { this.mode = 'walk'; this.mt = 0; this.cooldown = cd * (this.phase === 3 ? 0.6 : 1) * (this.g.difficulty === 'operator' ? 1.3 : this.g.difficulty === 'ironclad' ? 0.8 : 1); this.releaseToken(); }
  /**
   * The ladle hangs level from its trunnions whatever the arm is doing (the gimbal undoes the hand's world turn), faces
   * where the torso faces, swings a little as the hand accelerates (a damped pendulum, so the heavy melt lags the
   * arm), and tips forward about the trunnion axis to pour.
   */
  private levelLadle(dt: number) {
    const tr = this.trunnion; if (!tr || !this.ladleObj || dt <= 0) return;
    if (this.mode !== 'pour') this.tip = Math.max(0, this.tip - dt * 1.6);
    const mount = this.rig.ladleMount; mount.updateWorldMatrix(true, false);
    const mp = mount.getWorldPosition(_w), fy = this.yaw + this.torsoYaw;
    // the pendulum: driven by the mount's acceleration along the torso's forward and side axes
    if (this.swingPrev) {
      const v = mp.clone().sub(this.swingPrev).divideScalar(dt), a = v.clone().sub(this.swingVel).divideScalar(dt); this.swingVel.copy(v);
      const fwd = -(a.x * -Math.sin(fy) + a.z * -Math.cos(fy)), side = a.x * Math.cos(fy) - a.z * Math.sin(fy);
      for (const [i, f] of [[0, fwd], [1, side]] as const) {
        const acc = THREE.MathUtils.clamp(f, -30, 30) * 0.012 - this.swing[i]! * 9 - this.swingV[i]! * 2.2;
        this.swingV[i]! += acc * dt; this.swing[i]! = THREE.MathUtils.clamp(this.swing[i]! + this.swingV[i]! * dt, -0.35, 0.35);
      }
    }
    this.swingPrev = mp.clone();
    const want = _q.setFromEuler(_e.set(-this.tip + this.swing[0]!, fy, this.swing[1]!, 'YXZ'));
    tr.quaternion.copy(mount.getWorldQuaternion(_q2).invert().multiply(want));
  }
  private swingPrev: THREE.Vector3 | null = null; private swingVel = new THREE.Vector3(); private swing = [0, 0]; private swingV = [0, 0];
  /** where the pour stream meets the floor for a torso angle */
  private pourPoint(ty: number) {
    const a = this.yaw + ty, d = 7.5;
    const p = new THREE.Vector3(this.pos.x - Math.sin(a) * d, this.pos.y, this.pos.z - Math.cos(a) * d);
    const h = this.g.physics.ray(p.clone().add(_v.set(0, 3, 0)), new THREE.Vector3(0, -1, 0), 6, Q_WORLD); if (h) p.y = h.point.y;
    return p;
  }
  /** the molten stream from the ladle lip to the floor (null: stop) */
  private streamTo(floor: THREE.Vector3 | null, on: boolean) {
    const g = this.g;
    if (!floor || !on) { if (this.stream) this.stream.visible = false; return; }
    if (!this.stream) {
      // the stream: a chain of tapering segments along a falling curve (rebuilt as the lip and the floor move)
      this.stream = new THREE.Group(); this.stream.userData.noDebris = true;
      const geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.5, 0.12).multiplyScalar(4), toneMapped: false });
      for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(geo, mat); m.userData.noDebris = true; this.stream.add(m); }
      g.scene.add(this.stream);
    }
    const lip = this.ladleObj ? this.ladleObj.localToWorld(new THREE.Vector3(0, 3.0, -1.5)) : this.chest;
    // leaves the lip outward and a little up, then falls: a quadratic curve from the lip to the floor
    const ctl = lip.clone().lerp(floor, 0.55); ctl.y = lip.y + 0.6;
    const P = (t: number) => new THREE.Vector3().copy(lip).multiplyScalar((1 - t) * (1 - t)).addScaledVector(ctl, 2 * t * (1 - t)).addScaledVector(floor, t * t);
    const n = this.stream.children.length, wob = this.g.time.now * 18;
    this.stream.visible = true;
    for (let i = 0; i < n; i++) {
      const a = P(i / n), b = P((i + 1) / n), m = this.stream.children[i]!, r = 0.22 - 0.1 * (i / n) + Math.sin(wob + i * 1.7) * 0.025;
      m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(r, a.distanceTo(b) * 1.08, r);
      m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
    }
    if (Math.random() < 0.8) g.fx.glow.spawn(floor, _v.set(rnd(-2, 2), rnd(1, 3), rnd(-2, 2)), new THREE.Color(1, 0.5, 0.15), rnd(0.1, 0.22), rnd(0.4, 0.8), 14, 1.4, -0.3);
    if (Math.random() < 0.3) g.fx.smoke.spawn(floor, _v.set(0, rnd(1, 2), 0), new THREE.Color(0.2, 0.16, 0.14), rnd(0.6, 1.2), rnd(1.5, 2.5), -0.1, 1.6, 1.2, 0.35);
    g.fx.flash(floor, 0xff7a20, 40, 9, 0.05);
  }
  /** the stomp: a shock ring along the floor (jump it) */
  private slam(p: THREE.Vector3) {
    const g = this.g;
    audio.play('boss_slam', { pos: p }); audio.play('titan_step', { pos: p, pitch: 0.7 }); g.fx.addTrauma(0.6);
    g.fx.explosion(p.clone().add(_v.set(0, 0.3, 0)), 0xffb060, 3);
    if (!this.ring) { this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.ring.rotation.x = -Math.PI / 2; g.scene.add(this.ring); }
    this.ring.visible = true; this.ring.position.copy(p).add(_v.set(0, 0.15, 0)); this.ringR = 1; this.ring.userData.hit = false;
  }
  private ringTick(dt: number) {
    if (!this.ring?.visible) return;
    const pl = this.g.player; this.ringR += dt * 14;
    this.ring.scale.set(this.ringR, this.ringR, 1); (this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - this.ringR / 18);
    const d = Math.hypot(pl.pos.x - this.ring.position.x, pl.pos.z - this.ring.position.z);
    if (!this.ring.userData.hit && Math.abs(d - this.ringR) < 0.8 && pl.pos.y < this.ring.position.y + 0.6) { this.ring.userData.hit = true; pl.damage(24, this.ring.position); pl.impulse(_v.set(0, 7, 0)); }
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
          g.onBossPhase(this, this.phase); // let the level react (no new phase: a part)
        }
        k = 0.45;
        break;
      }
    }
    // the core: armoured over by the chest plate until the strike tears it away
    const c = rig.core.getWorldPosition(_w), onCore = d.point.distanceTo(c) < 1.3;
    if (onCore) k = this.plateGone ? 2.5 : 0.3;
    else if (this.plateGone && d.kind === 'blast' && d.point.distanceTo(c) < 3.5) k = 1.8;
    if (this.frozen > 0) {
      k *= 2;
      // a heavy hit on a frozen arm shatters the forearm
      for (let i = 0; i < 2; i++) if (!this.armBroken[i] && d.amount >= 40 && d.point.distanceTo(rig.arms[i]!.elbow.getWorldPosition(_v)) < 1.8) this.breakArm(i);
      // a Cryo-Break on a boss: not the end, a great chunk off
      if (d.amount >= T.combat.shatterMinDamage * 4) { this.frozen = 0; this.cryoChunk(d); return d.amount * k + this.maxHp * 0.06; }
    }
    return titanArmour(this.hp, this.maxHp, d.amount * k, this.strikeDone);
  }
  private cryoChunk(d: DamageInfo) {
    const g = this.g, p = d.point.clone();
    g.fx.shards(p, 50, g.fx.iceMat, 0.2, 10, 1.2); g.fx.frostCloud(p, 3); g.fx.flash(p, 0xdff6ff, 160, 16, 0.3);
    g.fx.addTrauma(0.5); audio.play('cryo_break', { pos: p }); g.hitstop(T.combat.hitstopCryo); g.stats.cryo++;
  }
  private breakArm(i: number) {
    const g = this.g, a = this.rig.arms[i]!;
    this.armBroken[i] = true;
    const at = a.elbow.getWorldPosition(new THREE.Vector3());
    audio.play('cryo_break', { pos: at }); audio.play('enemy_part_break', { pos: at }); g.hud.hitmarker('weak');
    g.fx.shards(at, 40, g.fx.iceMat, 0.18, 9, 1); g.fx.frostCloud(at, 2.5); g.fx.addTrauma(0.4);
    if (i === 0 && this.ladleObj) this.dropLadle();
    g.fx.breakApart(a.fore, at, 6);
    if (this.mode === 'pour' || this.mode === 'pourWind' || this.mode === 'sweep' || this.mode === 'sweepWind') { this.streamTo(null, false); this.endAttack(1.5); }
    g.onBossPhase(this, this.phase);
  }
  /** the ladle falls and spills */
  dropLadle() {
    const g = this.g, l = this.ladleObj; if (!l) return;
    this.ladleObj = null; this.moltenMat = null;
    const at = l.getWorldPosition(new THREE.Vector3()); at.y = this.pos.y;
    g.fx.breakApart(l, at.clone().add(_v.set(0, 2, 0)), 3);
    slag(g).pool(at.clone().add(this.forward().multiplyScalar(1.5)), 3.4); slag(g).pool(at.clone().add(this.right().multiplyScalar(2.2)), 2.4);
    audio.play('slag_lob', { pos: at, pitch: 0.6 }); audio.play('boss_slam', { pos: at });
    this.streamTo(null, false);
  }
  freeze() {
    this.frozen = 3.2; this.frost = 0; this.releaseToken(); this.streamTo(null, false); this.g.onFrozen(this);
    if (this.mode !== 'anchored' && this.mode !== 'enter') { this.mode = 'walk'; this.mt = 0; }
    audio.play('freeze', { pos: this.chest }); this.g.fx.frostCloud(this.chest, 5);
    // LINE TODO (spark): it's frozen: hit an arm hard, now
  }
  applyFrost(amount: number) { super.applyFrost(amount * 0.4); }

  // ------------------------------------------------------------------ the strike (called by the level)
  /** the impact: brace against the decompression */
  brace() { this.releaseToken(); this.streamTo(null, false); this.mode = 'anchored'; this.mt = 0; this.phase = 2; this.g.onBossPhase(this, 2); }
  /** the vacuum flash: frost, the plate torn off toward `breach`, the ladle ripped away */
  flash(breach: THREE.Vector3) {
    const g = this.g, rig = this.rig;
    const f = this.armorMat.userData.uFrost as { value: number } | undefined; if (f) f.value = 1;
    const pw = rig.plate.getWorldPosition(new THREE.Vector3());
    g.fx.breakApart(rig.plate, pw.clone().sub(breach.clone().sub(pw).normalize()), 10);
    this.plateGone = true;
    if (this.ladleObj) this.dropLadle();
    audio.play('enemy_part_break', { pos: pw }); audio.play('boss_slam', { pos: pw });
    rig.coreMat.emissive.setHex(0x9fe8ff);
  }
  /** decompression over: phase 3 */
  expose() { this.strikeDone = true; this.phase = 3; this.mode = 'walk'; this.mt = 0; this.cooldown = 1.2; this.g.onBossPhase(this, 3); }
  destroy() {
    super.destroy(); this.stream?.removeFromParent(); this.ring?.removeFromParent();
  }
}
function tgt(s: { target?: number }, v: number) { s.target = v; }
