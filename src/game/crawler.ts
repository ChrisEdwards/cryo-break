// RIVET CRAWLER: HALCYON's knee-high six-legged maintenance unit, fielded as a swarm. It skitters in a zig-zag, crouches
// (magazine clacking and glowing: the 0.4 s telegraph), then leaps. If it reaches you it latches on in front of your
// face and fires rivets until you shoot it off. Shoot its legs to cripple it (no more leaps), or its rear magazine for a
// pop that hurts its neighbours. It freezes easily and shatters in chains.
import * as THREE from 'three';
import { Enemy, type DamageInfo } from './enemies';
import type { Game } from './game';
import type { CrawlerRig } from '../render/robots-foundry';
import { ROBOT_SKINS } from '../render/robot-skins';
import { audio } from '../audio';
import { T } from '../tuning';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const GRAV = 26;
/** how far in front of your eyes it clings */
const VISOR = 0.78;

export class Crawler extends Enemy {
  type = 'crawler' as const; radius = 0.34; halfH = 0; centerY = 0.36;
  private lastX = 0; private lastZ = 0; private stuck = 0;
  rig: CrawlerRig; mode: 'skitter' | 'crouch' | 'leap' | 'latched' | 'recover' | 'burst' = 'skitter'; mt = 0;
  chasePoint?: (from: THREE.Vector3) => THREE.Vector3 | null;
  walk = rnd(0, 6); legHp = 12; crippled = false; ranged = false; shots = 0; air = false;
  constructor(g: Game) {
    super(g, 22, ROBOT_SKINS.crawler.materials().paint, ROBOT_SKINS.crawler.materials().frame);
    this.threat = 0.12; this.dropValue = 0.7;
    this.rig = ROBOT_SKINS.crawler.build(this.root, this.rm);
    this.cooldown = rnd(0.5, 2);
  }
  /** Cross a grate on planted feet before running off its open end. */
  grate?: { end: number; start: number; speed: number };
  /** Hang under a vent, or cross the grate before dropping. */
  hang(dt: number) {
    if (this.grate) {
      const speed = this.g.player.pos.z > this.grate.start ? this.grate.speed : 0;
      this.yaw = this.root.rotation.y = Math.PI;
      const travel = Math.min(speed * dt, this.grate.end - this.pos.z);
      this.pos.z += travel;
      this.body.setNextKinematicTranslation(this.chest);
      this.root.position.copy(this.pos);
      this.gait(dt, travel / Math.max(dt, 1e-6), 0);
      return;
    }
    this.root.rotation.z = Math.PI;
    this.root.position.y += 0.72;
    this.gait(dt, 0, -0.4);
  }
  /** in a port's berth: legs flex and the magazine glows as the warning runs */
  unfolding = false;
  idle(dt: number) {
    if (this.unfolding) this.gait(dt, 0, 1 - this.readiness);
    else this.gait(dt, this.readiness * 2.5, 0.35 * this.readiness);
    this.rig.magMat.emissiveIntensity = this.readiness * 2.5;
  }
  stride(dt: number, speed: number) { this.gait(dt, speed * 1.6, 0); if (Math.random() < dt * 3) audio.play('crawler_skitter', { follow: this.mid, volume: 0.5 }); }
  onWarp() {
    this.mode = 'skitter'; this.mt = 0; this.air = false; this.cooldown = 1;
    this.stuck = 0; this.root.rotation.x = 0; this.releaseToken();
  }
  applyFrost(amount: number) { super.applyFrost(amount * 1.6); }
  onFreeze() {
    if (this.suspended) this.release();
    this.mode = 'skitter'; this.rig.magMat.emissiveIntensity = 0; this.unlatch();
  }
  onRelease() { this.vel.set(rnd(-1, 1), 0, rnd(-1, 1)); this.air = true; this.root.rotation.z = 0; audio.play('impact_metal', { follow: this.mid, pitch: 1.8, volume: 0.6 }); this.g.fx.sparkBurst(this.chest, { x: 0, y: -1, z: 0 } as THREE.Vector3, 16, 0xffd8a0, 4); }

  think(dt: number) {
    const pl = this.g.player, eye = pl.eye();
    const toP = new THREE.Vector3(pl.pos.x - this.pos.x, 0, pl.pos.z - this.pos.z), dist = toP.length();
    this.mt += dt; this.cooldown -= dt;
    const mm = this.rig.magMat;
    mm.emissiveIntensity *= Math.max(0, 1 - dt * 4);
    // dropped from a vent / knocked into the air: fall
    if (this.air) {
      this.vel.y -= GRAV * dt;
      const r = this.move(this.vel.clone().multiplyScalar(dt));
      if (r.grounded && this.vel.y < 0) { this.air = false; this.vel.set(0, 0, 0); audio.play('land_heavy', { follow: this.mid, pitch: 2.2, volume: 0.4 }); }
      this.gait(dt, 0, 0); return;
    }
    if (!this.alerted) { this.move(new THREE.Vector3(0, -6 * dt, 0)); this.gait(dt, 0, 0); this.yaw += Math.sin(this.g.time.now * 0.6 + this.id) * dt * 0.4; return; }
    switch (this.mode) {
      case 'skitter': {
        const sp = this.crippled ? 3 : 6.8;
        const goal = this.chasePoint ? this.chasePoint(this.pos) : pl.pos;
        const dir = goal ? goal.clone().sub(this.pos).setY(0) : new THREE.Vector3();
        const followingRoute = this.chasePoint && goal !== pl.pos;
        const arrival = followingRoute ? Math.min(1, dir.length() / 0.85) : 1;
        dir.normalize();
        const side = new THREE.Vector3(-dir.z, 0, dir.x)
          .multiplyScalar(Math.sin(this.g.time.now * 3.2 + this.id * 1.7) * (followingRoute ? 0.13 : 0.75));
        const want = dir.add(side);
        // keep a little apart from the swarm so it spreads instead of stacking
        for (const e of this.g.enemies) if (e !== this && e.type === 'crawler' && !e.dead) { const d = this.pos.distanceTo(e.pos); if (d < 1.1) want.add(this.pos.clone().sub(e.pos).setY(0).setLength((1.1 - d) * 2.5)); }
        if (dist < 2.2 && !this.crippled && Math.abs(pl.pos.y - this.pos.y) < 1) want.multiplyScalar(-0.4);
        want.y = 0; want.normalize().multiplyScalar(sp * arrival * (this.stagger > 0 ? 0.3 : 1));
        this.stagger -= dt;
        this.vel.lerp(want, Math.min(1, dt * 8));
        const { moved: travel } = this.move(new THREE.Vector3(this.vel.x * dt, -6 * dt, this.vel.z * dt));
        this.faceToward(this.pos.clone().add(this.vel), 10, dt);
        this.gait(dt, Math.hypot(travel.x, travel.z) / Math.max(dt, 0.001), 0);
        if (Math.random() < dt * 2.5 && this.vel.lengthSq() > 4) audio.play('crawler_skitter', { follow: this.mid, volume: 0.6 });
        // stuck at the foot of a wall with you up on the ledge (a casting pit, a rack): jump up after you
        const moved = Math.hypot(this.pos.x - this.lastX, this.pos.z - this.lastZ); this.lastX = this.pos.x; this.lastZ = this.pos.z;
        this.stuck = moved < sp * dt * 0.25 && pl.pos.y > this.pos.y + 1.2 ? this.stuck + dt : 0;
        if (this.stuck > 0.5 && !this.crippled && !this.chasePoint) {
          const climb = pl.pos.y - this.pos.y + 1.4, h = toP.clone().setY(0).normalize();
          this.vel.set(h.x * 4.5, Math.sqrt(2 * GRAV * climb), h.z * 4.5);
          this.mode = 'leap'; this.mt = 0; this.stuck = 0; audio.play('wasp_fire', { follow: this.mid, pitch: 0.8, volume: 0.4 });
          break;
        }
        const see = dist < 22 && this.canSee();
        if (this.cooldown <= 0 && see && this.wantToken()) {
          if (!this.crippled && dist > 2 && dist < 7.5) { this.mode = 'crouch'; this.ranged = false; }
          else if (dist >= 7.5 || this.crippled) { this.mode = 'crouch'; this.ranged = true; }
          if (this.mode === 'crouch') { this.mt = 0; audio.play('wasp_charge', { follow: this.mid, pitch: 1.9, volume: 0.8 }); }
        }
        break;
      }
      case 'crouch': {
        // telegraph: legs splay and crouch, the magazine clacks round and glows
        this.faceToward(pl.pos, 12, dt);
        const k = Math.min(1, this.mt / 0.4);
        mm.emissiveIntensity = 1 + k * 7 * (0.6 + 0.4 * Math.sin(this.mt * 60));
        this.rig.mag.rotation.x += dt * 30;
        this.gait(dt, 0, k);
        this.move(new THREE.Vector3(0, -6 * dt, 0));
        if (this.mt >= 0.4) {
          this.mt = 0;
          if (this.ranged) { this.mode = 'burst'; this.shots = 3; }
          else {
            // leap: a ballistic arc at where you'll be, a little high so it meets your chest
            const t = 0.5, aim = pl.pos.clone().addScaledVector(new THREE.Vector3(pl.vel.x, 0, pl.vel.z), t * 0.5).add(new THREE.Vector3(0, 1.0, 0));
            this.vel.set((aim.x - this.pos.x) / t, (aim.y - this.pos.y + 0.5 * GRAV * t * t) / t, (aim.z - this.pos.z) / t);
            this.mode = 'leap'; audio.play('wasp_fire', { follow: this.mid, pitch: 0.7, volume: 0.6 });
            this.g.fx.smoke.spawn(this.pos.clone(), new THREE.Vector3(0, 0.5, 0), new THREE.Color(0.4, 0.4, 0.42), 0.3, 0.5, 0, 2, 1, 0.3);
          }
        }
        break;
      }
      case 'leap': {
        this.vel.y -= GRAV * dt;
        const r = this.move(this.vel.clone().multiplyScalar(dt));
        this.root.rotation.x = THREE.MathUtils.clamp(this.vel.y * 0.05, -0.6, 0.7); // nose up as it rises, down as it drops onto you
        this.gait(dt, 0, -0.6);
        if (this.chest.distanceTo(eye) < 1.25 || this.chest.distanceTo(pl.pos.clone().add(new THREE.Vector3(0, 0.9, 0))) < 1.0) { this.latch(); break; }
        if (this.mt > 0.12 && r.grounded) { this.root.rotation.x = 0; this.mode = 'recover'; this.mt = 0; this.releaseToken(); this.cooldown = rnd(1.2, 2.2); }
        if (this.mt > 2) { this.root.rotation.x = 0; this.mode = 'skitter'; this.releaseToken(); }
        break;
      }
      case 'latched': {
        // clinging to your visor: it sits in front of your face and rivets you until you shoot it off
        const f = pl.forward(); f.y = 0; f.normalize();
        const p = eye.clone().addScaledVector(f, VISOR).add(new THREE.Vector3(Math.sin(this.mt * 23) * 0.03, -0.62, 0));
        this.pos.copy(p).sub(new THREE.Vector3(0, this.centerY, 0));
        this.body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
        this.faceToward(pl.pos, 30, dt); this.root.rotation.x = 1.15; // belly to your visor, legs wrapped round the view
        this.gait(dt, 6, 0);
        if (Math.floor(this.mt / 0.17) !== Math.floor((this.mt - dt) / 0.17)) {
          pl.damage(3.2, this.chest); audio.play('crawler_rivet', { pos: p });
          mm.emissiveIntensity = 8; this.g.fx.sparkBurst(this.rig.muzzle.getWorldPosition(new THREE.Vector3()), f.clone().negate(), 8, 0xffd080, 5);
          this.g.fx.addTrauma(0.06);
        }
        if (this.mt > 1.5) this.unlatch(true);
        return; // no root copy fight with update(): pos is already set
      }
      case 'burst': {
        this.faceToward(pl.pos, 10, dt);
        this.move(new THREE.Vector3(0, -6 * dt, 0));
        this.gait(dt, 0, 0.65);
        if (this.shots > 0 && this.mt > 0.09) {
          this.mt = 0; this.shots--; this.recoil = 1;
          const from = this.rig.muzzle.getWorldPosition(new THREE.Vector3());
          this.fireOrb(from, 30, 4, 0xffd27a, 0.06); audio.play('wasp_fire', { pos: from, pitch: 1.9, volume: 0.6 });
          this.g.fx.flash(from, 0xffc060, 8, 3, 0.05); mm.emissiveIntensity = 6;
        }
        if (this.shots <= 0 && this.mt > 0.3) { this.mode = 'skitter'; this.releaseToken(); this.cooldown = rnd(1.4, 2.6); }
        break;
      }
      case 'recover': this.move(new THREE.Vector3(0, -6 * dt, 0)); this.gait(dt, 0, 0.3); if (this.mt > 0.5) this.mode = 'skitter'; break;
    }
  }
  standDown() { super.standDown(); this.unlatch(); }
  private latch() {
    this.mode = 'latched'; this.mt = 0; this.vel.set(0, 0, 0);
    audio.play('bulwark_slam', { follow: this.mid, pitch: 2.4, volume: 0.7 }); this.g.fx.addTrauma(0.3);
    this.g.player.damage(6, this.chest);
  }
  /** let go (hurled off, or done): it springs away from your face, or along the wall if you're up against one */
  unlatch(jump = false) {
    if (this.mode !== 'latched') return;
    const f = this.leaveVisor();
    this.mode = 'recover'; this.mt = 0; this.releaseToken(); this.root.rotation.x = 0; this.cooldown = rnd(1.5, 2.5);
    if (jump) { this.vel.copy(f).multiplyScalar(5).setY(5); this.air = true; }
    else { this.vel.copy(f).multiplyScalar(8).setY(4); this.air = true; }
  }
  /** On your visor it rides in front of your face whatever is there, so it can be inside a wall. Put it where its body
   *  fits, as near to straight ahead as there is room, and return the way it faces from you. */
  private leaveVisor() {
    const f = this.g.player.forward().setY(0).normalize();
    const you = this.g.player.pos.clone().setY(this.chest.y), up = new THREE.Vector3(0, 1, 0);
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, Math.PI]) {
      const way = f.clone().applyAxisAngle(up, turn), to = you.clone().addScaledVector(way, VISOR);
      if (!this.g.physics.ballClear(you, to, this.radius + 0.04)) continue;
      this.pos.set(to.x, to.y - this.centerY, to.z);
      this.body.setTranslation(to, true); this.body.setNextKinematicTranslation(to);
      return way;
    }
    return f;
  }

  private recoil = 0;
  private drive = 0;
  private bend = 0;
  private toe = new THREE.Vector3();
  private inverse = new THREE.Matrix4();
  /** Each side is built front/middle/rear. Opposite front legs must use opposite tripods.
   * Solve the two angled rods to the pin at the bottom of the toe, after body roll. */
  gait(dt: number, speed: number, crouch: number) {
    const k = T.motion.crawler, hull = this.rig.hull;
    const response = 1 - Math.exp(-dt * k.settle);
    this.drive += (Math.min(1, speed / 2) - this.drive) * response;
    this.bend += (crouch - this.bend) * response;
    this.recoil *= Math.exp(-dt * 21);
    this.walk = (this.walk + speed * dt / k.stride) % 1;
    const pulse = Math.sin(this.walk * Math.PI * 2);
    const tucked = Math.max(0, -this.bend), load = Math.max(0, this.bend);
    hull.position.y = 0.36 - load * 0.14 + pulse * pulse * 0.027 * this.drive;
    hull.rotation.x = k.lean * (load - this.drive) + this.recoil * 0.22;
    hull.rotation.z = this.drive * pulse * (this.crippled ? 0.13 : 0.055);
    hull.updateMatrix(); this.inverse.copy(hull.matrix).invert();
    if (!this.suspended) this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    for (let i = 0; i < this.rig.legs.length; i++) {
      const l = this.rig.legs[i], side = l.side;
      const phase = (this.walk * 2 + i) % 2;
      const swing = phase > 1;
      const u = swing ? phase - 1 : phase;
      const advance = (swing ? 0.5 - THREE.MathUtils.smoothstep(u, 0, 1) : u - 0.5) * k.stride * 0.5;
      const lift = swing ? Math.sin(u * Math.PI) * k.lift : 0;
      const width = 0.45 + 0.13 * load - 0.22 * tucked;
      const target = this.toe.set(side * (0.25 + width * Math.cos(l.base)),
        lift * this.drive + tucked * 0.45, l.hip.position.z - side * width * Math.sin(l.base) + advance * this.drive)
        .applyMatrix4(this.inverse).sub(l.hip.position);
      const horizontal = Math.hypot(target.x, target.z);
      const a = Math.hypot(0.3, 0.16), b = Math.hypot(0.15, 0.57);
      const d = THREE.MathUtils.clamp(target.length(), b - a + 0.001, a + b - 0.001);
      const thigh = Math.atan2(target.y, horizontal) + Math.acos((a*a + d*d - b*b) / (2*a*d));
      const knee = -Math.acos((d*d - a*a - b*b) / (2*a*b));
      l.hip.rotation.y = Math.atan2(-side * target.z, side * target.x);
      l.thigh.rotation.z = side * (thigh - Math.atan2(0.16, 0.3));
      l.knee.rotation.z = side * (knee + Math.atan2(0.16, 0.3) + Math.atan2(0.57, 0.15));
    }
  }

  modifyDamage(d: DamageInfo) {
    if (this.mode === 'latched') this.unlatch();
    const rel = d.point.clone().sub(this.chest), f = this.forward();
    // the rear magazine: it cooks off and takes the neighbours with it
    if (rel.dot(f) < -0.18 && rel.y > -0.02 && d.kind !== 'blast') { this.cookOff(); return this.hp + 1; }
    if (rel.y < -0.1) { this.legHp -= d.amount; if (this.legHp <= 0 && !this.crippled) { this.crippled = true; audio.play('enemy_part_break', { pos: d.point, pitch: 1.6 }); this.g.fx.sparkBurst(d.point, d.dir.clone().negate(), 14, 0xffc080, 5); this.g.hud.hitmarker('weak'); } }
    this.vel.addScaledVector(d.dir, d.kind === 'melee' || d.kind === 'charged' || d.kind === 'blast' ? 9 : 2.5);
    if (d.kind === 'melee' || d.kind === 'charged' || d.kind === 'blast') { this.vel.y = 4; this.air = true; }
    this.stagger = 0.15;
    return d.amount;
  }
  private cookOff() {
    const c = this.chest;
    audio.play('explosion', { pos: c, volume: 0.5, pitch: 1.6 }); this.g.fx.explosion(c, 0xffb040, 1.3); this.g.fx.addTrauma(0.12);
    this.g.stationHeat.add(T.heat.cookOff, 'cookOff');
    this.g.hud.hitmarker('weak');
    for (const e of this.g.enemies) if (e !== this && !e.dead && e.chest.distanceTo(c) < 2.6) this.g.after(0.06, () => e.damage({ amount: 30, point: e.chest, dir: e.chest.sub(c).normalize(), kind: 'blast' }));
    if (this.g.player.eye().distanceTo(c) < 2) this.g.player.damage(8, c);
  }
}
