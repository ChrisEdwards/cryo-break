// TORCH: a biped welding unit off HALCYON's repair line, turned on you. It advances steadily, plants, lights its torch
// (a hiss, a blue cone, a white flash: 0.6 s) and sweeps a 6 m plasma cutting arc across in front of it. Jump the arc or
// dash through it. Shoot the gas tanks on its back: they vent, then burst and stun the robots around it. Shoot its torch
// arm off and it can only shove.
import * as THREE from 'three';
import { Bulwark, type DamageInfo } from './enemies';
import type { Game } from './game';
import type { TorchRig } from '../render/robots-foundry';
import { ROBOT_SKINS } from '../render/robot-skins';
import { Q_WORLD } from './physics';
import { audio } from '../audio';
import { T } from '../tuning';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const REACH = 6.2;

export class Torch extends Bulwark {
  type = 'torch' as const;
  rig: TorchRig; tmode: 'walk' | 'ignite' | 'sweep' | 'cool' | 'shove' = 'walk'; tt = 0;
  tankHp = 30; venting = -1; armHp = 45; armOff = false; sweepHit = false; prevSide = 0; sweepDir = 1;
  blade: THREE.Mesh; cone: THREE.Mesh; bladeMat: THREE.MeshBasicMaterial; coneMat: THREE.MeshBasicMaterial;
  constructor(g: Game) {
    super(g, 110, 1, { skin: ROBOT_SKINS.torch });
    this.rig = (this.biped as typeof this.biped & { torch: TorchRig }).torch;
    this.frontShield = false; this.threat = 0.45; this.dropValue = 3;
    this.coneMat = new THREE.MeshBasicMaterial({ color: 0x6fb8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.25), this.coneMat);
    this.bladeMat = new THREE.MeshBasicMaterial({ color: 0x9fd2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.blade = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.05, 1, 8, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5), this.bladeMat);
    for (const m of [this.cone, this.blade]) { m.userData.noDebris = true; m.visible = false; this.rig.nozzle.add(m); }
  }
  onFreeze() { super.onFreeze(); this.douse(); this.tmode = 'walk'; }
  private douse() { this.cone.visible = this.blade.visible = false; this.coneMat.opacity = this.bladeMat.opacity = 0; }

  think(dt: number) {
    const pl = this.g.player, toP = new THREE.Vector3(pl.pos.x - this.pos.x, 0, pl.pos.z - this.pos.z), dist = toP.length();
    this.tt += dt; this.cooldown -= dt; this.stagger -= dt;
    this.shield.visible = false;
    this.ventTick(dt);
    if (this.dead) return; // its tanks just blew it apart: its physics body is gone
    const down = new THREE.Vector3(0, -9 * dt, 0);
    if (!this.alerted) { this.move(down); this.animLegs(dt); return; }
    if (this.stagger > 0) { this.move(down); this.animLegs(dt); this.torso.rotation.z = Math.sin(this.tt * 30) * 0.04; return; }
    switch (this.tmode) {
      case 'walk': {
        this.faceToward(pl.pos, 2.4, dt);
        const want = this.armOff ? 1.4 : 4.6, sp = 2.7;
        const d = down.clone();
        if (dist > want) d.addScaledVector(this.forward(), sp * dt);
        else d.addScaledVector(new THREE.Vector3(-toP.z, 0, toP.x).normalize(), Math.sin(this.tt * 0.7 + this.id) * 1.2 * dt);
        this.move(d); this.animLegs(dt);
        if (this.cooldown <= 0 && this.canSee()) {
          if (!this.armOff && dist < REACH + 0.3 && this.wantToken()) { this.tmode = 'ignite'; this.tt = 0; this.cone.visible = true; audio.play('torch_ignite', { follow: this.mid }); audio.play('arc_crackle', { follow: this.mid, volume: 0.5 }); }
          else if (this.armOff && dist < 2.4 && this.wantToken()) { this.tmode = 'shove'; this.tt = 0; audio.play('bulwark_windup', { follow: this.mid, pitch: 1.4 }); }
        }
        break;
      }
      case 'ignite': {
        // telegraph: it plants, swings the torch out to its right, and the flame lights blue, then flashes white
        this.faceToward(pl.pos, 3, dt);
        this.move(down); this.animLegs(dt);
        const k = Math.min(1, this.tt / 0.6);
        this.sweepDir = this.sweepDir || 1;
        this.torso.rotation.y = THREE.MathUtils.lerp(0, -1.15 * this.sweepDir, k * k);
        this.coneMat.opacity = 0.4 + k * 0.5; this.cone.scale.set(1 + k, 1 + k, 1 + k * 2);
        if (this.tt > 0.5) this.coneMat.color.setHex(0xffffff);
        if (this.tt >= 0.6) {
          this.tmode = 'sweep'; this.tt = 0; this.sweepHit = false; this.prevSide = 0;
          this.cone.visible = false; this.blade.visible = true; this.bladeMat.opacity = 1; this.coneMat.color.setHex(0x6fb8ff);
          const n = this.rig.nozzle.getWorldPosition(new THREE.Vector3());
          this.g.fx.flash(n, 0xcfe6ff, 90, 9, 0.12); audio.play('torch_sweep', { pos: n }); audio.play('strider_fire', { pos: n, pitch: 0.55, volume: 0.5 });
        }
        break;
      }
      case 'sweep': {
        // the cut: 0.75 s from its right to its left, a blade of plasma reaching 6 m (shorter where it meets a wall)
        this.move(down); this.animLegs(dt);
        const k = Math.min(1, this.tt / 0.75), e = k * k * (3 - 2 * k);
        this.torso.rotation.y = THREE.MathUtils.lerp(-1.15, 1.15, e) * this.sweepDir;
        this.torso.updateMatrixWorld(true);
        const o = this.rig.nozzle.getWorldPosition(new THREE.Vector3()), q = this.rig.nozzle.getWorldQuaternion(new THREE.Quaternion());
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(q); dir.y = 0; dir.normalize();
        const hit = this.g.physics.ray(o, dir, REACH, Q_WORLD);
        const len = hit ? hit.dist : REACH;
        this.blade.scale.set(1, 1, len); this.bladeMat.opacity = 0.45 + Math.random() * 0.3;
        if (hit && Math.random() < 0.7) this.g.fx.sparkBurst(hit.point, hit.normal, 6, 0xbfe0ff, 7);
        if (Math.random() < 0.5) this.g.fx.flash(o.clone().addScaledVector(dir, len * 0.5), 0x9fd0ff, 30, 8, 0.05);
        // did the blade pass through the player? (sign change of their side of the blade, within reach, at blade height)
        const rel = pl.pos.clone().add(new THREE.Vector3(0, 0.9, 0)).sub(o), along = rel.dot(dir), side = Math.sign(dir.x * rel.z - dir.z * rel.x);
        const atHeight = o.y > pl.pos.y + 0.05 && o.y < pl.pos.y + 1.95;
        if (!this.sweepHit && along > 0 && along < len + 0.4 && atHeight && (this.prevSide !== 0 && side !== this.prevSide || Math.abs(dir.x * rel.z - dir.z * rel.x) < 0.35)) {
          this.sweepHit = true;
          if (pl.dashTime <= 0) { pl.damage(26, o); pl.vel.addScaledVector(dir.clone().cross(new THREE.Vector3(0, -this.sweepDir, 0)).normalize(), 6); this.g.fx.sparkBurst(pl.eye(), dir, 30, 0xdff0ff, 8); }
        }
        this.prevSide = side;
        if (this.tt >= 0.75) { this.tmode = 'cool'; this.tt = 0; this.douse(); this.releaseToken(); this.cooldown = rnd(1.6, 2.6); this.sweepDir = -this.sweepDir; }
        break;
      }
      case 'cool': {
        const yaw = this.torso.rotation.y;
        this.move(down); this.animLegs(dt);
        this.torso.rotation.y = yaw * Math.exp(-dt * 5);
        if (this.tt > 0.9) this.tmode = 'walk';
        break;
      }
      case 'shove': {
        this.faceToward(pl.pos, 5, dt); this.move(down); this.animLegs(dt);
        this.torso.rotation.x = -Math.min(1, this.tt / 0.5) * 0.25;
        if (this.tt > 0.5) {
          this.torso.rotation.x = 0; audio.play('bulwark_slam', { follow: this.mid, pitch: 1.3 });
          if (dist < 2.6) { pl.damage(16, this.chest); pl.vel.add(toP.clone().setLength(9)).add(new THREE.Vector3(0, 4, 0)); this.g.fx.addTrauma(0.2); }
          this.tmode = 'cool'; this.tt = 0; this.releaseToken(); this.cooldown = rnd(1.2, 2);
        }
        break;
      }
    }
  }
  /** a punctured tank: it vents a jet for 1.4 s, then goes up */
  private ventTick(dt: number) {
    if (this.venting < 0) return;
    this.venting += dt;
    const back = this.forward().negate(), p = this.pos.clone().add(new THREE.Vector3(0, 1.62, 0)).addScaledVector(back, 0.36);
    this.rig.tankMat.emissiveIntensity = 1 + Math.sin(this.venting * 40) * 0.8 + this.venting * 3;
    for (let i = 0; i < 3; i++) this.g.fx.smoke.spawn(p.clone().addScaledVector(back, 0.4), back.clone().multiplyScalar(rnd(4, 8)).add(new THREE.Vector3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1))), new THREE.Color(0.7, 0.75, 0.8), 0.25, 0.6, 0, 2, 2, 0.4);
    if (Math.random() < 0.4) this.g.fx.sparkBurst(p, back, 6, 0xffb060, 6);
    if (this.venting > 1.4) { this.venting = -1; this.burst(p); }
  }
  private burst(p: THREE.Vector3) {
    audio.play('explosion', { pos: p }); audio.play('canister_burst', { pos: p, pitch: 0.7 });
    this.g.fx.explosion(p, 0xffa040, 3.2); this.g.fx.addTrauma(0.35); this.g.fx.flash(p, 0xffc070, 120, 14, 0.25);
    this.g.stationHeat.add(T.heat.cookOff, 'cookOff');
    for (const e of this.g.enemies) if (e !== this && !e.dead && e.chest.distanceTo(p) < 4.5) { e.stagger = Math.max(e.stagger, 1.8); this.g.after(0.05, () => e.damage({ amount: 45, point: e.chest, dir: e.chest.sub(p).normalize(), kind: 'blast' })); }
    if (this.g.player.eye().distanceTo(p) < 4) this.g.player.damage(18, p);
    this.g.hud.hitmarker('weak');
    this.damage({ amount: 9999, point: p, dir: this.forward(), kind: 'blast' });
  }
  modifyDamage(d: DamageInfo) {
    if (this.tmode === 'ignite' || this.tmode === 'sweep') { /* committed: it doesn't flinch mid-cut */ } else if (d.kind === 'melee' || d.kind === 'charged') this.stagger = 0.35;
    const rel = d.point.clone().sub(this.chest), f = this.forward();
    // the tanks on its back
    if (rel.dot(f) < -0.12 && rel.y > 0.1 && this.venting < 0 && this.tankHp > 0) {
      this.tankHp -= d.amount;
      this.g.fx.sparkBurst(d.point, d.dir.clone().negate(), 10, 0xffc080, 5);
      if (this.tankHp <= 0) { this.venting = 0; audio.play('steam_burst', { pos: d.point, pitch: 0.8 }); this.g.hud.hitmarker('weak'); }
      return d.amount * 1.5;
    }
    // the torch arm (its right side, out in front)
    if (!this.armOff) {
      const a = this.rig.arm.getWorldPosition(new THREE.Vector3()), fw = a.clone().addScaledVector(f, 0.6).add(new THREE.Vector3(0, -0.38, 0));
      if (d.point.distanceTo(fw) < 0.5 || d.point.distanceTo(a) < 0.3) {
        this.armHp -= d.amount;
        if (this.armHp <= 0) this.loseArm(d.point);
      }
    }
    return d.amount;
  }
  private loseArm(at: THREE.Vector3) {
    if (this.armOff) return;
    const a = this.rig.arm.getWorldPosition(new THREE.Vector3()), f = this.forward();
    this.armOff = true; this.douse(); if (this.tmode === 'ignite' || this.tmode === 'sweep') { this.tmode = 'cool'; this.tt = 0; this.releaseToken(); }
    for (const h of this.rig.hoses) h.visible = false;
    audio.play('enemy_part_break', { pos: at }); this.g.fx.sparkBurst(a, f, 40, 0x9fd0ff, 8); this.g.hud.hitmarker('weak');
    this.g.fx.breakApart(this.rig.arm, a, 6);
  }
  /** a Nova blast close by tears the torch arm off and can split the tanks */
  onBlast(at: THREE.Vector3, k: number) {
    if (k > 0.55) this.loseArm(at);
    if (k > 0.4 && this.venting < 0 && this.tankHp > 0) { this.tankHp = 0; this.venting = 0; audio.play('steam_burst', { follow: this.mid, pitch: 0.8 }); }
  }
}
