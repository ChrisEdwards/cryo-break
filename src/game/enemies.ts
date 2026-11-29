import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAPIER, G_ENEMY, Q_MOVE_ENEMY, Q_SHOT_ENEMY } from './physics';
import { T } from '../tuning';
import type { Game } from './game';
import { audio } from '../audio';
import { frostify } from '../render/materials';
import { ShieldState, ShieldFx, shieldGeometry } from './shield';

export type EnemyType = 'wasp' | 'bulwark' | 'strider' | 'prime';
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const PASSIVE = new THREE.Color(0xa9c7ff), ENGAGED = new THREE.Color(0xff8a2a), ALARM = new THREE.Color(0xff2b3a);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();

export interface DamageInfo { amount: number; point: THREE.Vector3; dir: THREE.Vector3; kind: 'bolt' | 'pellet' | 'lance' | 'melee' | 'charged' | 'blast' | 'shard' }

/** Shared kit of geometries/materials for robot construction */
export class RobotKit {
  armor: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial; steel: THREE.MeshStandardMaterial; rubber: THREE.MeshStandardMaterial;
  constructor(mats: Record<string, THREE.Material>) {
    this.armor = mats.robotArmor as THREE.MeshStandardMaterial; this.dark = mats.robotDark as THREE.MeshStandardMaterial;
    this.steel = mats.steel as THREE.MeshStandardMaterial; this.rubber = mats.rubber as THREE.MeshStandardMaterial;
  }
  rbox(w: number, h: number, d: number, r = 0.04) { return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); }
}

let uid = 0;
export abstract class Enemy {
  id = uid++;
  root = new THREE.Group();
  body!: RAPIER.RigidBody; collider!: RAPIER.Collider;
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0;
  /** pre-placed reinforcement: stands passive and ignores the player until its wave releases it */
  hold = false;
  hp: number; maxHp: number; frost = 0; frozen = 0; dead = false; alerted = false; alertT = 0;
  hitFlash = 0; stagger = 0; token = false; firstShot = true; cooldown = rnd(0.6, 1.4);
  eyeMat = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: PASSIVE.clone(), emissiveIntensity: 6, toneMapped: false });
  armorMat: THREE.MeshStandardMaterial; darkMat: THREE.MeshStandardMaterial;
  abstract type: EnemyType;
  abstract radius: number; abstract halfH: number; flying = false;
  centerY = 1; // collider center above pos
  constructor(public g: Game, hp: number) {
    this.hp = this.maxHp = hp;
    this.armorMat = frostify(g.kit.armor) as THREE.MeshStandardMaterial;
    this.darkMat = frostify(g.kit.dark) as THREE.MeshStandardMaterial;
    this.armorMat.emissive = new THREE.Color(0xffffff); this.armorMat.emissiveIntensity = 0;
  }
  spawn(p: THREE.Vector3) {
    this.pos.copy(p);
    const w = this.g.physics.world;
    this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + this.centerY, p.z));
    const desc = this.halfH > 0 ? RAPIER.ColliderDesc.capsule(this.halfH, this.radius) : RAPIER.ColliderDesc.ball(this.radius);
    this.collider = w.createCollider(desc.setCollisionGroups(G_ENEMY), this.body);
    this.g.physics.owners.set(this.collider.handle, this);
    this.root.position.copy(p);
    this.g.scene.add(this.root);
    this.root.traverse((o) => { o.castShadow = true; });
  }
  get center() { return _v2.set(this.pos.x, this.pos.y + this.centerY, this.pos.z); }
  get chest() { return new THREE.Vector3(this.pos.x, this.pos.y + this.centerY, this.pos.z); }

  move(delta: THREE.Vector3) {
    const cc = this.g.enemyCC;
    cc.computeColliderMovement(this.collider, delta, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, Q_MOVE_ENEMY);
    const m = cc.computedMovement();
    this.pos.x += m.x; this.pos.y += m.y; this.pos.z += m.z;
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + this.centerY, z: this.pos.z });
    return { moved: new THREE.Vector3(m.x, m.y, m.z), grounded: cc.computedGrounded() };
  }

  toPlayer() { return this.g.player.eye().sub(this.chest); }
  canSee() { return this.g.physics.los(this.chest, this.g.player.eye()); }
  alert() {
    if (this.alerted || this.dead) return;
    this.alerted = true; this.alertT = 0;
    audio.play('enemy_alert', { pos: this.chest, volume: 0.7 });
  }
  wantToken() {
    if (this.token) return true;
    if (this.g.tokensInUse() < this.g.maxTokens()) { this.token = true; return true; }
    return false;
  }
  releaseToken() { this.token = false; }

  applyFrost(amount: number) {
    if (this.dead || this.frozen > 0) return;
    this.frost += amount;
    if (this.frost >= T.combat.frostThreshold) this.freeze();
  }
  freeze() {
    this.frozen = T.combat.frozenTime; this.frost = 0; this.releaseToken(); this.onFreeze();
    audio.play('freeze', { pos: this.chest });
    this.g.fx.frostCloud(this.chest, 1.2);
  }
  onFreeze() {}

  damage(d: DamageInfo) {
    if (this.dead) return;
    this.alert();
    if (this.frozen > 0 && d.amount >= T.combat.shatterMinDamage && this.type !== 'prime') { this.g.cryoBreak(this, d); return; }
    const amt = this.modifyDamage(d);
    if (amt <= 0) return;
    this.hp -= amt;
    this.hitFlash = 1;
    this.g.hud.hitmarker(amt > d.amount ? 'weak' : 'hit');
    audio.play('enemy_hit', { pos: d.point, volume: 0.6 });
    if (this.hp <= 0) this.g.killEnemy(this, d);
  }
  /** returns damage actually applied (shields, weak points) */
  modifyDamage(d: DamageInfo) { return d.amount; }

  baseUpdate(dt: number) {
    this.hitFlash = Math.max(0, this.hitFlash - dt * 14);
    this.armorMat.emissiveIntensity = this.hitFlash * 1.5;
    const f = this.armorMat.userData.uFrost as { value: number } | undefined;
    const target = this.frozen > 0 ? 1 : this.frost / 140;
    if (f) { f.value += (target - f.value) * Math.min(1, dt * 6); (this.darkMat.userData.uFrost as { value: number }).value = f.value; }
    this.frost = Math.max(0, this.frost - dt * 12);
    const col = this.frozen > 0 ? PASSIVE : this.alerted ? ENGAGED : PASSIVE;
    this.eyeMat.emissive.lerp(col, Math.min(1, dt * 10));
    if (!this.alerted) {
      const d = this.toPlayer().length();
      if (!this.hold && d < 26 && Math.random() < dt * 6 && this.canSee()) this.alert();
    } else this.alertT += dt;
  }
  update(dt: number) {
    this.baseUpdate(dt);
    if (this.frozen > 0) {
      this.frozen -= dt;
      if (!this.flying || this.type !== 'wasp') this.move(new THREE.Vector3(0, -8 * dt, 0));
      else { this.vel.y -= 20 * dt; this.move(this.vel.clone().multiplyScalar(dt)); }
      if (this.frozen <= 0) audio.play('enemy_part_break', { pos: this.chest, volume: 0.4 });
      this.root.position.copy(this.pos);
      return;
    }
    this.think(dt);
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
  }
  abstract think(dt: number): void;
  faceToward(target: THREE.Vector3, rate: number, dt: number) {
    const want = Math.atan2(-(target.x - this.pos.x), -(target.z - this.pos.z));
    let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += THREE.MathUtils.clamp(d, -rate * dt, rate * dt);
    return Math.abs(d);
  }
  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  destroy() {
    this.dead = true; this.releaseToken();
    this.g.physics.owners.delete(this.collider.handle);
    this.g.physics.world.removeRigidBody(this.body);
  }
  fireOrb(from: THREE.Vector3, speed: number, dmg: number, color = 0xff8a2a, size = 0.18) {
    const aim = this.g.player.eye().add(new THREE.Vector3(0, -0.25, 0));
    // lead the target a little
    const t = aim.distanceTo(from) / speed;
    aim.addScaledVector(new THREE.Vector3(this.g.player.vel.x, 0, this.g.player.vel.z), t * 0.45);
    if (this.firstShot) { aim.add(new THREE.Vector3(rnd(-1, 1), rnd(0.2, 1), rnd(-1, 1)).setLength(1.5)); this.firstShot = false; }
    const dir = aim.sub(from).normalize();
    this.g.projectiles.enemyOrb(from, dir.multiplyScalar(speed * this.g.diff.projSpeed), dmg, color, size);
  }
}

// ======================================================= WASP
export class Wasp extends Enemy {
  type = 'wasp' as const; radius = 0.45; halfH = 0; flying = true; centerY = 0;
  rotors: THREE.Object3D[] = []; nose: THREE.Mesh; phase = rnd(0, 6.28); charge = -1; orbitR = rnd(5, 8.5); heightOff = rnd(1.8, 3.8);
  constructor(g: Game) {
    super(g, 30);
    const k = g.kit;
    const body = new THREE.Mesh(k.rbox(0.62, 0.26, 0.74, 0.08), this.armorMat); this.root.add(body);
    const belly = new THREE.Mesh(k.rbox(0.42, 0.18, 0.5, 0.06), this.darkMat); belly.position.y = -0.17; this.root.add(belly);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.02), this.eyeMat); eye.position.set(0, 0.03, -0.375); this.root.add(eye);
    this.nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff7a1a, emissiveIntensity: 0, toneMapped: false }));
    this.nose.position.set(0, -0.2, -0.3); this.root.add(this.nose);
    for (const [x, z] of [[-0.5, -0.38], [0.5, -0.38], [-0.5, 0.38], [0.5, 0.38]]) {
      const arm = new THREE.Mesh(k.rbox(0.42, 0.05, 0.07, 0.02), this.darkMat); arm.position.set(x * 0.6, 0.02, z * 0.85); arm.rotation.y = Math.atan2(z, x); this.root.add(arm);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), k.steel); hub.position.set(x, 0.06, z); this.root.add(hub);
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.008, 20), new THREE.MeshStandardMaterial({ color: 0x222428, transparent: true, opacity: 0.35, roughness: 0.4, metalness: 0.6 }));
      rotor.position.set(x, 0.12, z); rotor.userData.noDebris = true; this.root.add(rotor); this.rotors.push(rotor);
    }
  }
  onFreeze() { this.vel.set(0, 0, 0); this.nose.scale.setScalar(1); (this.nose.material as THREE.MeshStandardMaterial).emissiveIntensity = 0; this.charge = -1; }
  think(dt: number) {
    for (const r of this.rotors) r.rotation.y += dt * 60;
    const t = this.g.time.now;
    const pl = this.g.player.pos;
    let target: THREE.Vector3;
    if (!this.alerted) {
      target = _v.set(this.pos.x + Math.sin(t * 0.7 + this.phase) * 0.3, this.pos.y + Math.sin(t * 1.3 + this.phase) * 0.2, this.pos.z);
    } else {
      // with only a melee weapon the player can't reach orbiting drones: dive in close instead
      const melee = !this.g.weapons.owned.has('pulse');
      const orbitR = melee ? 2.0 : this.orbitR, hOff = melee ? 0.9 : this.heightOff;
      const a = this.phase + t * 0.55;
      target = _v.set(pl.x + Math.cos(a) * orbitR, pl.y + hOff + Math.sin(t * 1.7 + this.phase) * 0.8, pl.z + Math.sin(a) * orbitR);
      // erratic jitter
      target.x += Math.sin(t * 3.1 + this.phase * 3) * 1.2; target.z += Math.cos(t * 2.7 + this.phase) * 1.2;
    }
    // separation from other wasps
    for (const e of this.g.enemies) if (e !== this && e.type === 'wasp' && !e.dead) {
      const d = this.pos.distanceTo(e.pos);
      if (d < 1.6) target.add(this.pos.clone().sub(e.pos).setLength((1.6 - d) * 3));
    }
    const want = target.clone().sub(this.pos).clampLength(0, 8);
    this.vel.lerp(want, Math.min(1, dt * 2.5));
    const st = this.stagger > 0 ? (this.stagger -= dt, 0.2) : 1;
    this.move(this.vel.clone().multiplyScalar(dt * st));
    // face player, bank into motion
    this.faceToward(this.alerted ? pl : this.pos.clone().add(this.vel), 6, dt);
    this.root.rotation.z = THREE.MathUtils.clamp(-this.vel.dot(new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw))) * 0.06, -0.5, 0.5);
    this.root.rotation.x = THREE.MathUtils.clamp(this.vel.dot(this.forward()) * -0.05, -0.4, 0.4);
    this.root.position.copy(this.pos);
    // shooting
    const nm = this.nose.material as THREE.MeshStandardMaterial;
    if (this.alerted) {
      this.cooldown -= dt;
      if (this.charge < 0 && this.cooldown <= 0 && this.toPlayer().length() < 32 && this.canSee() && this.wantToken()) { this.charge = 0; audio.play('wasp_charge', { pos: this.pos }); }
      if (this.charge >= 0) {
        this.charge += dt;
        nm.emissiveIntensity = 2 + this.charge * 30; this.nose.scale.setScalar(1 + this.charge * 3);
        if (this.charge >= 0.4) {
          const from = this.nose.getWorldPosition(new THREE.Vector3());
          this.fireOrb(from, 17, 9);
          audio.play('wasp_fire', { pos: from });
          this.g.fx.flash(from, 0xff8a2a, 12, 5, 0.1);
          this.charge = -1; nm.emissiveIntensity = 0; this.nose.scale.setScalar(1);
          this.cooldown = rnd(1.3, 2.0); this.releaseToken();
        }
      }
    }
  }
  modifyDamage(d: DamageInfo) {
    this.vel.addScaledVector(d.dir, d.kind === 'melee' || d.kind === 'charged' ? 14 : d.kind === 'pellet' ? 2.5 : 4);
    this.stagger = 0.12;
    return d.amount;
  }
}

// ======================================================= BULWARK
let toldShieldBreak = false;
export class Bulwark extends Enemy {
  type: EnemyType = 'bulwark'; radius = 0.6; halfH = 0.5; centerY = 1.1;
  legs: THREE.Group[] = []; torso = new THREE.Group(); shield: THREE.Mesh; shieldUp = true; shieldDown = 0;
  shieldState = new ShieldState(T.bulwark.shieldHp); shieldFx: ShieldFx; frontShield = true;
  mode: 'walk' | 'windup' | 'charge' | 'stunned' | 'recover' | 'slam' = 'walk'; mt = 0; chargeDir = new THREE.Vector3(); walkPhase = 0;
  scale = 1; chargeSpeed = 16; windup = 0.6; cell: THREE.Mesh;
  constructor(g: Game, hp = 140, scale = 1) {
    super(g, hp);
    this.scale = scale;
    const k = g.kit;
    for (const side of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(side * 0.32, 1.0, 0);
      const thigh = new THREE.Mesh(k.rbox(0.26, 0.55, 0.32), this.darkMat); thigh.position.y = -0.25; leg.add(thigh);
      const shin = new THREE.Mesh(k.rbox(0.3, 0.5, 0.36), this.armorMat); shin.position.set(0, -0.72, 0.04); leg.add(shin);
      const foot = new THREE.Mesh(k.rbox(0.36, 0.12, 0.55), this.darkMat); foot.position.set(0, -0.96, -0.06); leg.add(foot);
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), k.steel); piston.position.set(side * 0.16, -0.45, 0.14); leg.add(piston);
      this.root.add(leg); this.legs.push(leg);
    }
    this.torso.position.y = 1.0; this.root.add(this.torso);
    const hips = new THREE.Mesh(k.rbox(0.8, 0.22, 0.45), this.darkMat); hips.position.y = 0.05; this.torso.add(hips);
    const chest = new THREE.Mesh(k.rbox(1.05, 0.75, 0.68, 0.08), this.armorMat); chest.position.y = 0.55; this.torso.add(chest);
    const plate = new THREE.Mesh(k.rbox(0.8, 0.45, 0.1, 0.03), this.armorMat); plate.position.set(0, 0.6, -0.38); this.torso.add(plate);
    const head = new THREE.Mesh(k.rbox(0.42, 0.28, 0.4, 0.06), this.darkMat); head.position.set(0, 1.05, -0.08); this.torso.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.02), this.eyeMat); visor.position.set(0, 1.07, -0.29); this.torso.add(visor);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(k.rbox(0.24, 0.75, 0.3), this.darkMat); arm.position.set(side * 0.66, 0.35, -0.05); this.torso.add(arm);
      const fist = new THREE.Mesh(k.rbox(0.3, 0.3, 0.34), this.armorMat); fist.position.set(side * 0.66, -0.1, -0.12); this.torso.add(fist);
    }
    this.cell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0x110800, emissive: 0xff7a1a, emissiveIntensity: 3, toneMapped: false }));
    this.cell.rotation.x = Math.PI / 2; this.cell.position.set(0, 0.6, 0.42); this.torso.add(this.cell);
    this.shield = new THREE.Mesh(shieldGeometry(), new THREE.MeshBasicMaterial());
    this.shieldFx = new ShieldFx(g, this.shield);
    this.shield.position.set(0, 0.6, 0.35); this.shield.userData.noDebris = true; this.torso.add(this.shield);
    this.root.scale.setScalar(scale);
    this.radius *= scale; this.halfH *= scale; this.centerY *= scale;
  }
  onFreeze() { this.mode = 'walk'; this.shield.visible = false; }
  think(dt: number) {
    const pl = this.g.player.pos;
    const toP = new THREE.Vector3(pl.x - this.pos.x, 0, pl.z - this.pos.z);
    const dist = toP.length();
    this.mt += dt;
    this.shieldDown -= dt;
    this.shieldUp = this.frontShield && !this.shieldState.broken && this.shieldDown <= 0 && this.mode !== 'stunned';
    this.shield.visible = this.shieldUp || this.shieldFx.shattering;
    this.shieldFx.update(dt, this.shieldState.frac, this.shieldUp);
    let delta = new THREE.Vector3(0, -9 * dt, 0);
    const s = this.scale;
    if (!this.alerted) { this.animLegs(dt, 0); this.move(delta); return; }
    switch (this.mode) {
      case 'walk': {
        this.faceToward(pl, 2.6, dt);
        const sp = 3.6 * (this.stagger > 0 ? 0.2 : 1);
        this.stagger -= dt;
        if (dist > 2.2) delta.addScaledVector(this.forward(), sp * dt);
        this.animLegs(dt, sp);
        this.cooldown -= dt;
        if (this.cooldown <= 0 && dist < 2.6 * s) { this.mode = 'slam'; this.mt = 0; audio.play('bulwark_windup', { pos: this.chest, pitch: 1.3 }); }
        else if (this.cooldown <= 0 && dist < 11 * s && dist > 3.5 && this.canSee() && this.wantToken()) {
          this.mode = 'windup'; this.mt = 0; audio.play('bulwark_windup', { pos: this.chest });
        }
        break;
      }
      case 'windup': {
        this.faceToward(pl, 5, dt);
        // two heavy stomps + visor flashes red
        const k = this.mt / this.windup;
        this.torso.position.y = 1.0 - Math.abs(Math.sin(k * Math.PI * 2)) * 0.12;
        this.eyeMat.emissive.copy(Math.sin(this.mt * 40) > 0 ? ALARM : ENGAGED);
        if (this.mt >= this.windup) { this.mode = 'charge'; this.mt = 0; this.chargeDir.copy(this.forward()); audio.play('bulwark_stomp', { pos: this.chest }); this.g.fx.addTrauma(0.08 * s); }
        break;
      }
      case 'charge': {
        const step = this.chargeDir.clone().multiplyScalar(this.chargeSpeed * dt);
        delta.add(step);
        this.animLegs(dt, 14);
        const before = this.pos.clone();
        const r = this.move(delta);
        delta = new THREE.Vector3();
        const horiz = Math.hypot(r.moved.x, r.moved.z);
        if (Math.random() < 0.5) this.g.fx.smoke.spawn(this.pos.clone().add(new THREE.Vector3(rnd(-0.4, 0.4), 0.1, rnd(-0.4, 0.4))), new THREE.Vector3(0, 0.5, 0), new THREE.Color(0.4, 0.4, 0.42), 0.4, 0.8, 0, 2, 1, 0.3);
        // hit player?
        const pd = this.pos.distanceTo(new THREE.Vector3(pl.x, this.pos.y, pl.z));
        if (pd < 1.4 * s && Math.abs(pl.y - this.pos.y) < 2) {
          this.g.player.damage(25 * (s > 1 ? 1.4 : 1), this.chest);
          this.g.player.vel.addScaledVector(this.chargeDir, 14).add(new THREE.Vector3(0, 6, 0));
          audio.play('bulwark_slam', { pos: this.chest });
          this.mode = 'recover'; this.mt = 0; this.releaseToken(); this.cooldown = rnd(1.5, 2.5);
        } else if (horiz < step.length() * 0.35 && this.mt > 0.08) {
          // slammed into something solid: stunned, back exposed
          this.mode = 'stunned'; this.mt = 0; this.releaseToken();
          audio.play('bulwark_slam', { pos: this.chest }); this.g.fx.addTrauma(0.2);
          this.g.fx.sparkBurst(this.chest.addScaledVector(this.chargeDir, this.radius + 0.2), this.chargeDir.clone().negate(), 40, 0xffc070, 10);
          this.g.onWallSlam(this, before);
        } else if (this.mt > 1.3) { this.mode = 'recover'; this.mt = 0; this.releaseToken(); this.cooldown = rnd(1.2, 2); }
        break;
      }
      case 'stunned': {
        this.torso.rotation.z = Math.sin(this.mt * 30) * 0.05 * (1 - this.mt / 2);
        this.eyeMat.emissive.setScalar(Math.random() < 0.3 ? 0 : 0.6);
        if (Math.random() < dt * 12) this.g.fx.sparkBurst(this.chest.add(new THREE.Vector3(rnd(-0.5, 0.5), rnd(0, 0.8), rnd(-0.3, 0.3))), { x: 0, y: 1, z: 0 } as THREE.Vector3, 6, 0x9fd8ff, 5);
        if (this.mt > 2.0) { this.mode = 'walk'; this.torso.rotation.z = 0; this.cooldown = rnd(1, 2); }
        break;
      }
      case 'recover': if (this.mt > 0.8) this.mode = 'walk'; this.animLegs(dt, 1); break;
      case 'slam': {
        this.faceToward(pl, 4, dt);
        this.torso.position.y = 1.0 + Math.min(1, this.mt / 0.5) * 0.15;
        if (this.mt > 0.5) {
          this.torso.position.y = 1.0;
          audio.play('bulwark_slam', { pos: this.pos }); this.g.fx.addTrauma(0.15);
          this.g.fx.sparkBurst(this.pos.clone().add(new THREE.Vector3(0, 0.1, 0)).addScaledVector(this.forward(), 1), { x: 0, y: 1, z: 0 } as THREE.Vector3, 30, 0x9fd8ff, 8);
          this.g.fx.flash(this.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x9fd8ff, 40, 6, 0.15);
          if (dist < 3 * s && Math.abs(pl.y - this.pos.y) < 1.5) { this.g.player.damage(18, this.chest); this.g.player.vel.add(toP.setLength(9)).add(new THREE.Vector3(0, 5, 0)); }
          this.mode = 'recover'; this.mt = 0; this.cooldown = rnd(1.2, 2);
        }
        break;
      }
    }
    if (delta.lengthSq() > 0) this.move(delta);
  }
  animLegs(dt: number, speed: number) {
    this.walkPhase += dt * speed * 1.6;
    const a = Math.sin(this.walkPhase) * Math.min(0.5, speed * 0.1);
    this.legs[0].rotation.x = a; this.legs[1].rotation.x = -a;
    this.torso.position.y = 1.0 - Math.abs(Math.sin(this.walkPhase)) * 0.05 * Math.min(1, speed);
    if (speed > 0.5 && Math.sin(this.walkPhase) * Math.sin(this.walkPhase - dt * speed * 1.6) < 0) audio.play('bulwark_stomp', { pos: this.pos, volume: 0.35 * this.scale });
  }
  private hitShield(d: DamageInfo, amount: number) {
    const r = this.shieldState.hit(amount);
    this.shieldFx.impact(d.point, r, this.shieldState.frac);
    this.g.hud.hitmarker(r.broken ? 'weak' : 'blocked');
    if (r.broken) {
      this.stagger = 0.8;
      if (!toldShieldBreak) { toldShieldBreak = true; this.g.say('spark', "Its shield overloaded — it's exposed. Hit it now!"); }
    }
  }
  modifyDamage(d: DamageInfo) {
    const f = this.forward();
    const fromFront = d.dir.dot(f) < -0.35;
    const guarded = this.shieldUp && fromFront;
    if (d.kind === 'charged') {
      if (guarded) this.hitShield(d, T.bulwark.chargedShieldDmg);
      this.shieldDown = 4; this.stagger = 0.5;
    } else if (guarded && d.kind !== 'lance' && d.kind !== 'blast') {
      this.hitShield(d, d.amount); // the shield soaks it, but only so many times
      return 0;
    }
    // rear power cell is a weak point
    const rel = d.point.clone().sub(this.chest);
    const weak = rel.dot(f) < -0.15 * this.scale;
    if (d.kind === 'melee' || d.kind === 'charged') this.stagger = 0.4;
    return d.amount * (weak ? 2 : 1);
  }
}

// ======================================================= STRIDER
export class Strider extends Enemy {
  type = 'strider' as const; radius = 0.55; halfH = 0.5; centerY = 1.8;
  legs: { hip: THREE.Object3D; upper: THREE.Mesh; lower: THREE.Mesh; foot: THREE.Vector3; angle: number }[] = [];
  hull = new THREE.Group(); lens: THREE.Mesh; laser: THREE.Mesh; aim = new THREE.Vector3(); phase: 'roam' | 'anchor' | 'paint' | 'fire' | 'cool' = 'roam'; pt = 0;
  laserMat = new THREE.MeshBasicMaterial({ color: 0xff2b3a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  constructor(g: Game) {
    super(g, 90);
    const k = g.kit;
    this.hull.position.y = 2.0; this.root.add(this.hull);
    const shell = new THREE.Mesh(k.rbox(0.9, 0.5, 1.0, 0.12), this.armorMat); this.hull.add(shell);
    const under = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.3, 16), this.darkMat); under.position.y = -0.35; this.hull.add(under);
    const head = new THREE.Mesh(k.rbox(0.36, 0.3, 0.5, 0.06), this.darkMat); head.position.set(0, 0.25, -0.5); this.hull.add(head);
    this.lens = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), this.eyeMat); this.lens.position.set(0, 0.25, -0.76); this.hull.add(this.lens);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 10), k.steel); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.05, -0.75); this.hull.add(barrel);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2 + Math.PI / 3;
      const hip = new THREE.Object3D(); this.root.add(hip);
      const upper = new THREE.Mesh(k.rbox(0.14, 1.4, 0.14), this.darkMat); const lower = new THREE.Mesh(k.rbox(0.11, 1.6, 0.11), this.armorMat);
      this.root.add(upper, lower);
      this.legs.push({ hip, upper, lower, foot: new THREE.Vector3(), angle });
    }
    this.laser = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1, true), this.laserMat);
    this.laser.userData.noDebris = true; this.laser.visible = false;
    g.scene.add(this.laser);
  }
  spawn(p: THREE.Vector3) { super.spawn(p); for (const l of this.legs) l.foot.set(p.x + Math.sin(l.angle) * 1.3, p.y, p.z + Math.cos(l.angle) * 1.3); }
  destroy() { super.destroy(); this.laser.removeFromParent(); }
  onFreeze() { this.laser.visible = false; this.phase = 'cool'; this.pt = 0; }
  think(dt: number) {
    const pl = this.g.player.eye();
    this.pt += dt;
    let delta = new THREE.Vector3(0, -9 * dt, 0);
    const toP = new THREE.Vector3(pl.x - this.pos.x, 0, pl.z - this.pos.z);
    const dist = toP.length();
    this.faceToward(pl, 1.8, dt);
    if (!this.alerted) { this.move(delta); this.ik(dt); return; }
    const lensW = this.lens.getWorldPosition(new THREE.Vector3());
    switch (this.phase) {
      case 'roam': {
        const want = dist < 10 ? -1 : dist > 22 ? 1 : 0;
        delta.addScaledVector(toP.normalize(), want * 2.4 * dt);
        delta.addScaledVector(new THREE.Vector3(-toP.z, 0, toP.x), Math.sin(this.g.time.now * 0.4 + this.id) * 1.6 * dt);
        if (this.pt > 1.2 && this.canSee() && this.wantToken()) { this.phase = 'anchor'; this.pt = 0; audio.play('bulwark_stomp', { pos: this.pos, pitch: 1.6, volume: 0.6 }); this.aim.copy(pl).add(new THREE.Vector3(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2))); }
        break;
      }
      case 'anchor': this.hull.position.y = 2.0 - Math.min(1, this.pt / 0.4) * 0.35; if (this.pt > 0.45) { this.phase = 'paint'; this.pt = 0; audio.play('strider_laser', { pos: lensW }); } break;
      case 'paint': {
        // the telegraph: a visible laser that lags behind the player, then locks for 0.15 s
        if (this.pt < 0.85) this.aim.lerp(pl.clone().add(new THREE.Vector3(0, -0.2, 0)), Math.min(1, dt * 3.2));
        const dir = this.aim.clone().sub(lensW).normalize();
        const hit = this.g.physics.ray(lensW, dir, 80, Q_SHOT_ENEMY, this.collider);
        const end = hit ? hit.point : lensW.clone().addScaledVector(dir, 80);
        this.setBeam(lensW, end, this.pt > 0.85 ? 0.03 : 0.008 + this.pt * 0.012, this.pt > 0.85 ? 0xffffff : 0xff2b3a, this.pt > 0.85 ? 1 : 0.55 + Math.sin(this.pt * 50) * 0.2);
        if (this.pt >= 1.0) { this.phase = 'fire'; this.pt = 0; this.fire(lensW, dir); }
        break;
      }
      case 'fire': { this.laserMat.opacity = Math.max(0, 1 - this.pt / 0.15); if (this.pt > 0.15) { this.laser.visible = false; this.phase = 'cool'; this.pt = 0; this.releaseToken(); } break; }
      case 'cool': this.hull.position.y += (2.0 - this.hull.position.y) * Math.min(1, dt * 4); if (this.pt > 2.0) { this.phase = 'roam'; this.pt = 0; } break;
    }
    this.move(delta);
    this.ik(dt);
  }
  fire(from: THREE.Vector3, dir: THREE.Vector3) {
    const hit = this.g.physics.ray(from, dir, 80, Q_SHOT_ENEMY, this.collider);
    const end = hit ? hit.point : from.clone().addScaledVector(dir, 80);
    this.setBeam(from, end, 0.09, 0xffd0d0, 1);
    audio.play('strider_fire', { pos: from });
    this.g.fx.flash(from, 0xff4050, 60, 10, 0.15);
    if (hit) {
      const owner = this.g.physics.owners.get(hit.collider.handle);
      if (owner === this.g.player) this.g.player.damage(22, from);
      else this.g.fx.impact(hit.point, hit.normal, 0xff4050, true);
    }
    // the beam also passes close to the player? graze check
    const toP = this.g.player.eye().sub(from); const along = toP.dot(dir);
    if (along > 0 && along < (hit ? hit.dist : 80) && toP.clone().sub(dir.clone().multiplyScalar(along)).length() < 0.55 && !(hit && this.g.physics.owners.get(hit.collider.handle) === this.g.player)) this.g.player.damage(22, from);
  }
  setBeam(a: THREE.Vector3, b: THREE.Vector3, r: number, color: number, op: number) {
    const L = a.distanceTo(b);
    this.laser.visible = true;
    this.laser.position.copy(a).add(b).multiplyScalar(0.5);
    this.laser.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.laser.scale.set(r / 0.012, L, r / 0.012);
    this.laserMat.color.set(color); this.laserMat.opacity = op;
  }
  ik(dt: number) {
    const hipY = this.hull.position.y - 0.2;
    for (const l of this.legs) {
      const home = new THREE.Vector3(this.pos.x + Math.sin(l.angle + this.yaw) * 1.4, this.pos.y, this.pos.z + Math.cos(l.angle + this.yaw) * 1.4);
      if (l.foot.distanceTo(home) > 0.9) l.foot.lerp(home, Math.min(1, dt * 10));
      const hipW = new THREE.Vector3(this.pos.x + Math.sin(l.angle + this.yaw) * 0.45, this.pos.y + hipY, this.pos.z + Math.cos(l.angle + this.yaw) * 0.45);
      const mid = hipW.clone().lerp(l.foot, 0.5); mid.add(hipW.clone().sub(this.pos).setY(0).normalize().multiplyScalar(0.5)); mid.y += 0.7;
      place(l.upper, hipW, mid); place(l.lower, mid, l.foot);
    }
    function place(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
      // meshes are children of root (which moves/rotates); convert to root-local
      const root = m.parent!;
      root.updateMatrixWorld();
      const inv = root.matrixWorld.clone().invert();
      const la = a.clone().applyMatrix4(inv), lb = b.clone().applyMatrix4(inv);
      m.position.copy(la).add(lb).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lb.clone().sub(la).normalize());
      m.scale.set(1, la.distanceTo(lb) / ((m.geometry as THREE.BufferGeometry & { parameters?: { height?: number } }).parameters?.height ?? 1.4), 1);
    }
  }
  modifyDamage(d: DamageInfo) { if (this.phase === 'roam') this.pt = Math.max(this.pt, 1); return d.amount; }
}

// ======================================================= BULWARK PRIME (boss)
export class Prime extends Bulwark {
  type: EnemyType = 'prime';
  segs: { mesh: THREE.Mesh; hp: number; collider: RAPIER.Collider; body: RAPIER.RigidBody }[] = [];
  ring: THREE.Mesh | null = null; ringR = 0; slamWind = -1; phaseN = 1; spin = 0;
  constructor(g: Game) {
    super(g, 1400 * (g.difficulty === 'operator' ? 0.72 : 1), 1.75);
    this.chargeSpeed = 18; this.windup = 0.75; this.frontShield = false; // Prime's shields are its orbiting segments
  }
  spawn(p: THREE.Vector3) {
    super.spawn(p);
    const w = this.g.physics.world;
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.6, 12, 1, true, 0, 1.1), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa040, emissiveIntensity: 2.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false }));
      this.g.scene.add(mesh);
      const body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + 2, p.z));
      const collider = w.createCollider(RAPIER.ColliderDesc.ball(0.75).setCollisionGroups(G_ENEMY), body);
      this.g.physics.owners.set(collider.handle, { segmentOf: this, index: i });
      this.segs.push({ mesh, hp: 160, collider, body });
    }
    this.shield.visible = false;
  }
  segmentHit(i: number, d: DamageInfo) {
    const s = this.segs[i]; if (!s || s.hp <= 0) return;
    s.hp -= d.amount; this.alert();
    this.g.hud.hitmarker('hit');
    (s.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 6;
    audio.play('impact_metal', { pos: d.point, pitch: 1.5, volume: 0.6 });
    if (s.hp <= 0) {
      audio.play('glass_shatter', { pos: d.point }); audio.play('enemy_part_break', { pos: d.point });
      this.g.fx.shards(s.mesh.position.clone(), 24, new THREE.MeshStandardMaterial({ color: 0x110800, emissive: 0xffa040, emissiveIntensity: 3, toneMapped: false }), 0.14, 9);
      this.g.fx.flash(s.mesh.position, 0xffa040, 60, 10, 0.2); this.g.fx.addTrauma(0.25);
      s.mesh.removeFromParent(); this.g.physics.owners.delete(s.collider.handle); this.g.physics.world.removeRigidBody(s.body);
      this.g.say('spark', this.segs.every((x) => x.hp <= 0) ? 'Shields are down — hit it!' : 'Shield segment down.');
    }
  }
  destroy() { super.destroy(); for (const s of this.segs) if (s.hp > 0) { s.mesh.removeFromParent(); this.g.physics.world.removeRigidBody(s.body); } this.ring?.removeFromParent(); }
  think(dt: number) {
    const frac = this.hp / this.maxHp;
    const newPhase = frac < 0.33 ? 3 : frac < 0.66 ? 2 : 1;
    if (newPhase !== this.phaseN) {
      this.phaseN = newPhase;
      this.g.onPrimePhase(newPhase);
      this.chargeSpeed = newPhase === 3 ? 22 : 19; this.windup = newPhase === 3 ? 0.5 : 0.65;
    }
    // orbiting shield segments
    this.spin += dt * (this.phaseN === 3 ? 2.2 : 1.4);
    this.segs.forEach((s, i) => {
      if (s.hp <= 0) return;
      const a = this.spin + (i / 3) * Math.PI * 2;
      const p = new THREE.Vector3(this.pos.x + Math.sin(a) * 2.5, this.pos.y + 2.0 + Math.sin(this.spin * 2 + i) * 0.2, this.pos.z + Math.cos(a) * 2.5);
      s.mesh.position.copy(p); s.mesh.rotation.y = a + Math.PI - 0.55;
      s.body.setNextKinematicTranslation(p);
      const m = s.mesh.material as THREE.MeshStandardMaterial; m.emissiveIntensity += (2.2 - m.emissiveIntensity) * Math.min(1, dt * 8);
    });
    // ground slam shockwave
    if (this.ring) {
      this.ringR += dt * 13;
      this.ring.scale.set(this.ringR, 1, this.ringR);
      (this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - this.ringR / 16);
      const pl = this.g.player;
      const d = Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
      if (!this.ring.userData.hit && Math.abs(d - this.ringR) < 0.7 && pl.pos.y < this.pos.y + 0.7) { this.ring.userData.hit = true; pl.damage(28, this.pos); pl.vel.y = 8; }
      if (this.ringR > 16) { this.ring.removeFromParent(); this.ring = null; }
    }
    if (this.mode === 'walk' && this.alerted && this.cooldown < -0.5 && this.slamWind < 0 && Math.random() < dt * 0.8) { this.slamWind = 0; audio.play('bulwark_windup', { pos: this.chest, pitch: 0.7 }); }
    if (this.slamWind >= 0) {
      this.slamWind += dt;
      this.torso.position.y = 1.0 + Math.min(1, this.slamWind / 0.8) * 0.25;
      this.eyeMat.emissive.copy(Math.sin(this.slamWind * 30) > 0 ? ALARM : ENGAGED);
      this.move(new THREE.Vector3(0, -9 * dt, 0));
      if (this.slamWind > 0.8) {
        this.slamWind = -1; this.cooldown = 1.5; this.torso.position.y = 1.0;
        audio.play('boss_slam', { pos: this.pos }); this.g.fx.addTrauma(0.6);
        this.g.fx.explosion(this.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xff9a40, 3);
        this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0xff6030, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        this.ring.rotation.x = -Math.PI / 2; this.ring.position.copy(this.pos).add(new THREE.Vector3(0, 0.15, 0)); this.ringR = 0.5;
        this.g.scene.add(this.ring);
        if (this.phaseN >= 2) this.g.spawnEnemy('wasp', this.pos.clone().add(new THREE.Vector3(rnd(-6, 6), 10, rnd(-6, 6))), true);
        if (this.phaseN >= 2 && Math.random() < 0.6) this.g.dropCanister();
      }
      this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
      return;
    }
    super.think(dt);
  }
  modifyDamage(d: DamageInfo) {
    const shielded = this.segs.some((s) => s.hp > 0);
    const base = super.modifyDamage({ ...d, kind: d.kind === 'charged' ? 'melee' : d.kind });
    if (this.frozen > 0) return d.amount * 3;
    return base * (shielded ? 0.15 : 1);
  }
  freeze() { this.frozen = 3; this.frost = 0; this.releaseToken(); this.onFreeze(); audio.play('freeze', { pos: this.chest }); this.g.fx.frostCloud(this.chest, 2.5); this.g.say('spark', "It's frozen — the core takes triple damage!"); }
  applyFrost(amount: number) { super.applyFrost(amount * 0.45); }
}
