// Bulwark Prime, Level 1's boss: a command frame behind three orbiting shield segments. The fight is three layers deep,
// and each one has to be broken: plated, stripped, bare reactor (docs/DECISIONS.md 248).
//   Shields up: guns wear a segment down, a charged wrench smashes one outright. Broken ones stay broken.
//   Shields down: a charged wrench freezes it. The next heavy hit explodes the ice: a third of its health and a layer of
//   armour go, and you are thrown clear. It tears loose and rushes you, its reactor too hot for the wrench until it has.
//   A bursting coolant canister freezes it at any time. Guns alone burn the layers off instead, slower.
//   Shoot down at it from the walk and it comes up after you: prime-high-ground.ts.
import * as THREE from 'three';
import { Bulwark, PASSIVE, type BossBar, type DamageInfo, type EnemyType } from './enemies';
import { RAPIER, G_ENEMY } from './physics';
import { T } from '../tuning';
import type { Game } from './game';
import { audio } from '../audio';
import { PRIME_SCALE, REACTOR_AT } from '../render/robots';
import { ROBOT_SKINS } from '../render/robot-skins';
import { primeIce, type PrimeIce } from '../render/prime-ice';
import { HighGround } from './prime-high-ground';

const P = T.prime, THIRD = 1 / 3;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ENGAGED = new THREE.Color(0xff8a2a), ALARM = new THREE.Color(0xff2b3a), UP = new THREE.Vector3(0, 1, 0);
const CORE_HOT = new THREE.Color(0xff5a14), CORE_WHITE = new THREE.Color(0xffb060), CORE_COLD = new THREE.Color(0x2a9fd0);
/** its shield array was laid out for a 1.75 frame: orbit, height and segment size grow with it */
const SEG_K = PRIME_SCALE / 1.75;

export class Prime extends Bulwark {
  type: EnemyType = 'prime';
  segs: { mesh: THREE.Mesh; hp: number; collider: RAPIER.Collider; body: RAPIER.RigidBody }[] = [];
  ring: THREE.Mesh | null = null; ringR = 0; slamWind = -1; spin = 0;
  /** layers of armour gone: 0 plated, 1 stripped, 2 bare reactor */
  lost: 0 | 1 | 2 = 0;
  /** s left of its flailing loose, and of its reactor running too hot to freeze */
  reel = 0; surge = 0;
  /** what you have done to it, so that nobody explains it to you: shields a charged wrench took, a freeze by coolant */
  smashed = 0; cooled = false;
  /** what the ice on it has taken so far */
  private cracked = 0; private rushed = false; private spit = 0;
  private plates: THREE.Object3D[] = []; private core: THREE.Mesh; private ice: PrimeIce; private iceT = 0;
  /** what it does about you being up on a walk */
  readonly high = new HighGround(this);
  /** how far in its shields orbit: 1 as built, less when it needs the room */
  private tuck = 1;

  constructor(g: Game) {
    super(g, P.hp * (g.difficulty === 'operator' ? 0.72 : 1), PRIME_SCALE, { skin: ROBOT_SKINS.prime });
    this.frontShield = false; // its shields are the orbiting segments
    this.boss = true;
    this.root.traverse((o) => { if (o.userData.plate) this.plates.push(o); });
    this.core = this.torso.getObjectByName('reactorCore') as THREE.Mesh;
    this.ice = primeIce(this.biped, g.fx.iceMat);
    this.pace();
  }
  /** for prime-high-ground.ts: the legs, gravity where there is a floor to stand on, eyes flashing, its body where it says */
  get motion() { return this.motor; }
  rest(dt: number) { if (!this.high.perched) this.move(new THREE.Vector3(0, -9 * dt, 0)); }
  eyes(phase: number) { this.eyeMat.emissive.copy(Math.sin(phase) > 0 ? ALARM : ENGAGED); }
  place() { this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + this.centerY, z: this.pos.z }); }
  get coldReach() { return this.high.airborne ? P.high.coldReach : 1; }
  /** it hit the floor as a block of ice */
  breakIce() { this.strikeIce({ kind: 'blast', amount: P.heavy, dir: new THREE.Vector3(0, -1, 0), point: this.chest }); }
  /** it has made its rush: the wrench's cold takes again */
  spend() { this.surge = 0; }
  protected get onMyLevel() { return !this.high.above; }
  protected sink(dt: number) { if (this.high.airborne) { this.high.fly(dt, dt, true); if (!this.dead) this.orbit(dt); } else if (!this.high.perched) super.sink(dt); }
  onWarp() { super.onWarp(); this.high.reset(); }

  private pace() { this.walkSpeed = P.walk[this.lost]!; this.chargeSpeed = P.charge[this.lost]!; this.windup = P.windup[this.lost]!; }
  get shieldsUp() { return this.segs.some((s) => s.hp > 0); }
  /** health it can't be taken below before the layer it is wearing comes off */
  private get floor() { return this.maxHp * (1 - (this.lost + 1) * THIRD); }
  /** the wrench's cold only takes on a chassis with no shields round it and no surge running through it */
  get takesCold() { return !this.shieldsUp && this.frozen <= 0 && this.reel <= 0 && this.surge <= 0; }

  get chargedDoes() { return this.frozen > 0 ? 'SHATTER' : this.shieldsUp ? 'SMASH' : this.takesCold ? 'FREEZE' : 'STRIKE'; }

  bossBar(): BossBar {
    const up = this.segs.filter((s) => s.hp > 0).length;
    return {
      phase: this.lost + 1, phases: 3, notches: [2 * THIRD, THIRD],
      parts: this.segs.map((s, i) => ({ label: i === 0 ? 'SHIELD' : '', v: Math.max(0, s.hp / P.segmentHp), kind: 'shield' as const })),
      status: this.frozen > 0 ? `FROZEN ${this.frozen.toFixed(1)}s · HIT IT HARD` : this.high.status() ?? (this.reel > 0 || this.surge > 0 ? 'REACTOR SURGING · KEEP CLEAR'
        : up ? `SHIELD ARRAY ${up}/${this.segs.length}` : 'SHIELDS DOWN · FREEZE IT'),
      alert: this.frozen > 0 || !up || this.high.status() !== null,
    };
  }
  spawn(p: THREE.Vector3) {
    super.spawn(p);
    const w = this.g.physics.world;
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.0 * SEG_K, 1.0 * SEG_K, 1.6 * SEG_K, 12, 1, true, 0, 1.1), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa040, emissiveIntensity: 2.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
      this.g.scene.add(mesh);
      const body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + 2 * SEG_K, p.z));
      const collider = w.createCollider(RAPIER.ColliderDesc.ball(0.75 * SEG_K).setCollisionGroups(G_ENEMY), body);
      this.g.physics.owners.set(collider.handle, { segmentOf: this, index: i });
      this.segs.push({ mesh, hp: P.segmentHp, collider, body });
    }
    this.shield.visible = false;
  }
  destroy() {
    super.destroy(); this.high.dispose();
    for (const s of this.segs) if (s.hp > 0) { s.mesh.removeFromParent(); this.g.physics.owners.delete(s.collider.handle); this.g.physics.world.removeRigidBody(s.body); }
    this.ring?.removeFromParent();
  }

  // ------------------------------------------------------------------ being hit
  segmentHit(i: number, d: DamageInfo) {
    const s = this.segs[i]; if (!s || s.hp <= 0) return;
    const smashed = d.kind === 'charged', g = this.g;
    s.hp -= smashed ? P.segmentHp : d.amount; this.alert(); if (smashed) this.smashed++;
    g.hud.hitmarker(s.hp <= 0 ? 'weak' : 'hit');
    (s.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 6;
    audio.play('impact_metal', { pos: d.point, pitch: 1.5, volume: 0.6 });
    if (s.hp > 0) return;
    const at = s.mesh.position;
    audio.play('prime_segment', { pos: at });
    g.fx.shards(at.clone(), smashed ? 40 : 24, new THREE.MeshStandardMaterial({ color: 0x110800, emissive: 0xffa040, emissiveIntensity: 3, toneMapped: false }), 0.14, smashed ? 12 : 9);
    g.fx.flash(at, 0xffa040, smashed ? 110 : 60, 10, 0.2); g.fx.addTrauma(smashed ? 0.4 : 0.25);
    if (smashed) { g.hitstop(0.09); this.stagger = 0.8; }
    s.mesh.removeFromParent(); g.physics.owners.delete(s.collider.handle); g.physics.world.removeRigidBody(s.body);
    if (this.shieldsUp) g.say('spark', 'Shield segment down.', { key: 'prime_seg', cooldown: 12, priority: 'chatter', maxWait: 1.5, valid: () => !this.dead });
    else g.say('spark', 'Shields are down! Charge the wrench and freeze it!', { priority: 'urgent', valid: () => !this.dead && this.frozen <= 0 && this.lost === 0 });
  }
  damage(d: DamageInfo) {
    if (this.dead) return;
    if (this.frozen > 0) { this.strikeIce(d); return; }
    const wrench = d.kind === 'melee' || d.kind === 'charged';
    if (wrench && this.shieldsUp) { // the array is between the two of you: the swing lands on the nearest segment
      let near = -1, least = Infinity;
      this.segs.forEach((s, i) => { const r = s.mesh.position.distanceTo(d.point); if (s.hp > 0 && r < least) { near = i; least = r; } });
      this.segmentHit(near, d);
      return;
    }
    super.damage(d);
    if (!this.dead && this.lost < 2 && this.hp <= this.floor + 0.5) this.breakLayer(d, false);
  }
  modifyDamage(d: DamageInfo) {
    const hot = d.kind === 'charged' && !this.takesCold; // the cold boils off a surging reactor
    if (hot) this.steam(12);
    const hit = super.modifyDamage({ ...d, kind: d.kind === 'charged' ? 'melee' : d.kind }) * (this.shieldsUp && !this.high.dazed ? P.shielded : 1) * (this.lost === 2 ? P.bare : 1);
    return this.lost < 2 ? Math.min(hit, Math.max(0.01, this.hp - this.floor)) : hit;
  }
  private strikeIce(d: DamageInfo) {
    const g = this.g;
    this.cracked += d.amount;
    if (d.amount < P.heavy && this.cracked < P.iceHolds) {
      g.hud.hitmarker('weak'); g.fx.shards(d.point, 4, g.fx.iceMat, 0.09, 6, 0.3);
      audio.play('impact_glass', { pos: d.point, volume: 0.7 });
      return;
    }
    this.frozen = 0;
    if (this.lost === 2) { this.burstFx(d); this.hp = 0; this.throwPlayer(0.75); g.cryoBreak(this, d); return; }
    g.stats.cryo++;
    this.breakLayer(d, true);
  }

  // ------------------------------------------------------------------ losing its armour
  /** a layer comes off: blown away with the ice, or burned through by gunfire */
  private breakLayer(d: DamageInfo, iced: boolean) {
    const g = this.g, c = this.chest, layer = this.lost + 1;
    // a third of its health, but never so much that the next layer has no fight in it
    if (iced) this.hp = Math.max(this.hp - this.maxHp * THIRD, this.floor - this.maxHp * THIRD * 0.5);
    const off = this.plates.filter((p) => p.userData.plate === layer), gone = new Set(off);
    // away from behind it and from below, so the plates come over your head and not straight at your face
    const from = c.clone().addScaledVector(this.forward(), -0.9).setY(c.y - 0.8);
    g.fx.breakApart(this.root, from, iced ? 11 : 7.5, iced ? g.fx.iceMat : undefined, (b) => gone.has(b));
    for (const p of off) { p.scale.setScalar(0); p.visible = false; }
    this.lost = layer as 1 | 2;
    this.core.visible = this.lost === 2;
    this.pace();
    if (iced) { this.burstFx(d); g.hud.hitmarker('cryo'); g.hud.sticker(this.lost === 1 ? 'ARMOR STRIPPED' : 'REACTOR EXPOSED'); }
    else {
      g.fx.explosion(c, 0xff9a40, 3); g.fx.sparkBurst(c, this.forward(), 70, 0xffb060, 13); g.fx.addTrauma(0.4); g.hitstop(0.05);
      audio.play('enemy_part_break', { pos: c }); audio.play('boss_slam', { pos: c, volume: 0.7 });
    }
    this.throwPlayer(iced ? 1 : 0.5);
    this.thaw();
    this.slamWind = -1; this.mode = 'walk'; this.mt = 0; this.stagger = 0; this.frost = 0; this.releaseToken(); this.high.cancel();
    this.reel = P.reel; this.surge = P.surge; this.rushed = false;
    g.onBossPhase(this, this.lost + 1);
  }
  private burstFx(d: DamageInfo) {
    const g = this.g, c = this.chest;
    g.fx.shards(c, 110, g.fx.iceMat, 0.2, 15, 1.5); g.fx.shards(d.point, 30, g.fx.iceMat, 0.1, 9, 0.5);
    g.fx.frostCloud(c, 4.5); g.fx.flash(c, 0xdff6ff, 240, 20, 0.35); g.fx.sparkBurst(c, UP, 60, 0x9fe8ff, 14);
    g.fx.addTrauma(0.75); g.fx.fovPunch = -7;
    audio.play('prime_shatter', { pos: c }); audio.duck(-8, 0.9);
    g.hitstop(0.12); g.time.slowmo = T.combat.cryoSlowmoTime;
  }
  /** the blast throws you clear, unhurt and steering */
  private throwPlayer(k: number) {
    const pl = this.g.player, away = pl.pos.clone().sub(this.pos), d = away.length();
    if (pl.dead || d > P.throwReach) return;
    away.setY(0); if (away.lengthSq() < 0.01) away.copy(pl.forward()).negate().setY(0);
    k *= 1 - 0.55 * THREE.MathUtils.smoothstep(d, P.throwReach * 0.45, P.throwReach);
    pl.dashTime = 0; pl.vel.set(0, 0, 0);
    pl.impulse(away.normalize().multiplyScalar(P.throwOut * k).setY(P.throwUp * Math.sqrt(k)));
    pl.rollKick = (Math.random() < 0.5 ? -1 : 1) * 0.03 * k;
  }
  steam(n: number) {
    for (let i = 0; i < n; i++) this.g.fx.smoke.spawn(this.chest.add(new THREE.Vector3(rnd(-0.8, 0.8), rnd(-0.4, 1.2), rnd(-0.8, 0.8))), new THREE.Vector3(rnd(-1.5, 1.5), rnd(1.5, 4), rnd(-1.5, 1.5)), new THREE.Color(0.75, 0.8, 0.85), rnd(0.4, 0.8), rnd(0.7, 1.4), -0.5, 1, 1.6, 0.4);
    if (n > 5) audio.play('steam_burst', { follow: this.mid, volume: 0.8 });
  }

  // ------------------------------------------------------------------ cold
  freeze() {
    if (this.dead || this.frozen > 0 || this.reel > 0) return;
    this.frozen = P.frozenTime; this.frost = 0; this.cracked = 0; this.slamWind = -1; this.stagger = 0; this.surge = 0;
    this.releaseToken(); this.high.cancel(); this.onFreeze(); this.g.onFrozen(this);
    this.high.shotDown();
    this.ice.show(true); this.iceT = 0; this.g.fx.addTrauma(0.25);
    audio.play('freeze', { follow: this.mid }); audio.play('ice_creak', { follow: this.mid }); this.g.fx.frostCloud(this.chest, 1.4);
    this.g.say('spark', "It's frozen! Hit it hard!", { key: 'prime_frozen', cooldown: 6, limit: 3, priority: 'urgent', maxWait: 1, valid: () => this.frozen > 0.5 && !this.dead });
  }
  private thaw() { this.ice.show(false); this.cracked = 0; }
  applyFrost(amount: number) {
    if (this.dead || this.frozen > 0) return;
    if (amount >= P.canisterCold) { this.freeze(); this.cooled ||= this.frozen > 0; } // a canister's worth at once goes through the shields
    else if (this.takesCold) super.applyFrost(amount * 0.45);
  }

  // ------------------------------------------------------------------ every frame
  update(dt: number, ceasefire = false) {
    const held = this.frozen > 0;
    super.update(dt, ceasefire);
    if (this.dead) return;
    // toppling as it falls frozen, about its middle; then righting itself as it breaks free
    const lean = this.high.topple;
    if (lean || this.root.rotation.x) {
      if (!this.high.airborne) this.high.topple = lean < 0.01 ? 0 : lean * Math.exp(-dt * 9);
      this.root.rotation.x = -this.high.topple; this.root.rotation.z = this.high.topple * 0.3;
      const mid = new THREE.Vector3(0, this.centerY * 1.05, 0); this.root.position.copy(this.pos).add(mid).sub(mid.clone().applyEuler(this.root.rotation));
    }
    if (ceasefire && this.high.airborne) this.high.fly(dt, dt); // a scene has taken over: it still comes down
    if (held && this.frozen <= 0 && this.ice.on) { // nobody hit it: it breaks out by itself
      this.g.fx.shards(this.chest, 40, this.g.fx.iceMat, 0.14, 9, 1.2); audio.play('glass_shatter', { follow: this.mid }); this.thaw();
    }
    if (this.ice.on) {
      this.iceT = Math.min(1, this.iceT + dt / 0.22);
      const k = 1 - (1 - this.iceT) ** 3; this.ice.grow(k * (1 + 0.12 * Math.sin(k * Math.PI)));
    }
    this.updateRing(dt);
    this.glow(dt);
  }
  /** the reactor in its open chest: a slow beat, a hard flutter in a surge, a cold ember in the ice */
  private glow(dt: number) {
    if (!this.core.visible) return;
    const m = this.core.material as THREE.MeshStandardMaterial, t = this.g.time.now, surging = this.surge > 0 || this.reel > 0;
    const beat = surging ? 0.75 + 0.25 * Math.sin(t * 34) : 0.7 + 0.3 * Math.pow(Math.max(0, Math.sin(t * 5.2)), 3);
    m.emissive.lerp(this.frozen > 0 ? CORE_COLD : surging ? CORE_WHITE : CORE_HOT, Math.min(1, dt * 8));
    m.emissiveIntensity = (this.frozen > 0 ? 1.6 : surging ? 8 : 5.5) * beat + this.hitFlash * 5;
  }
  /** what leaks out of it where the armour was */
  private leak(dt: number) {
    if (!this.lost || (this.spit -= dt * (this.surge > 0 ? 3 : 1)) > 0) return;
    this.spit = rnd(0.18, 0.5) / this.lost;
    const side = Math.random() < 0.5 ? -1 : 1;
    const at = this.torso.localToWorld(this.lost === 2 && Math.random() < 0.6 ? REACTOR_AT.clone().setZ(-0.28) : new THREE.Vector3(side * 0.62, 0.86, 0));
    this.g.fx.sparkBurst(at, UP, 5, 0xffa050, 5);
    this.g.fx.smoke.spawn(at, new THREE.Vector3(rnd(-0.4, 0.4), rnd(1, 2), rnd(-0.4, 0.4)), new THREE.Color(0.2, 0.19, 0.19), 0.3, rnd(0.8, 1.6), -0.4, 1, 1.4, 0.45);
  }
  private updateRing(dt: number) {
    if (!this.ring) return;
    this.ringR += dt * 13;
    this.ring.scale.set(this.ringR, this.ringR, 1);
    (this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - this.ringR / 16);
    const pl = this.g.player, d = Math.hypot(pl.pos.x - this.ring.position.x, pl.pos.z - this.ring.position.z);
    if (!this.ring.userData.hit && Math.abs(d - this.ringR) < 0.7 && Math.abs(pl.pos.y - this.ring.position.y) < 0.6) { this.ring.userData.hit = true; pl.damage(28, this.pos); pl.vel.y = 8; }
    if (this.ringR > 16) { this.ring.removeFromParent(); this.ring = null; }
  }
  private orbit(dt: number) {
    this.segs.forEach((s, i) => {
      if (s.hp <= 0) return;
      const a = this.spin + (i / 3) * Math.PI * 2;
      const p = new THREE.Vector3(this.pos.x + Math.sin(a) * 2.5 * SEG_K * this.tuck, this.pos.y + (2.0 + Math.sin(this.spin * 2 + i) * 0.2) * SEG_K, this.pos.z + Math.cos(a) * 2.5 * SEG_K * this.tuck);
      s.mesh.position.copy(p); s.mesh.rotation.y = a + Math.PI - 0.55;
      s.body.setNextKinematicTranslation(p);
      const m = s.mesh.material as THREE.MeshStandardMaterial; // while it leaps they thin, and one that close to your eye all but clears: never a wall of orange in your face
      const thin = (1 - 3.4 * (1 - this.tuck)) * (0.12 + 0.88 * THREE.MathUtils.smoothstep(p.distanceTo(this.g.player.eye()), 1.8, 4.2));
      m.emissiveIntensity += (2.2 * thin - m.emissiveIntensity) * Math.min(1, dt * 8);
      m.opacity = 0.55 * thin; // thinner while it leaps, so you can read the body behind them
    });
  }
  think(dt: number) {
    const high = this.high, room = high.act || high.perched ? 0.8 : 1;
    this.tuck += (room - this.tuck) * Math.min(1, dt * 5);
    this.spin += dt * (high.dazed ? 0.3 : 1.4 + 0.4 * this.lost);
    this.orbit(dt);
    this.leak(dt);
    if (this.surge > 0 && this.reel <= 0) {
      this.surge -= dt;
      if (this.mode === 'charge') this.rushed = true;
      else if (this.rushed && this.mode !== 'windup') this.surge = 0; // spent: it can be frozen again
      if (Math.random() < dt * 14) this.steam(1);
    }
    if (high.think(dt)) return;
    if (this.reel > 0) { this.flail(dt); return; }
    if (this.mode === 'walk' && this.alerted && this.surge <= 0 && this.cooldown < -0.5 && this.slamWind < 0 && Math.random() < dt * 0.8) { this.slamWind = 0; audio.play('bulwark_windup', { follow: this.mid, pitch: 0.7 }); }
    if (this.slamWind >= 0) { this.groundSlam(dt); return; }
    super.think(dt);
  }
  /** its armour has just gone: it throws itself about, gets its feet, and comes */
  private flail(dt: number) {
    this.reel -= dt;
    this.eyeMat.emissive.copy(Math.sin(this.reel * 50) > 0 ? ALARM : PASSIVE);
    this.faceToward(this.g.player.pos, 3, dt);
    this.rest(dt);
    this.animLegs(dt, 'stunned', 1 - this.reel / P.reel);
    if (this.reel > 0) return;
    audio.play('prime_surge', { follow: this.mid }); this.steam(10); this.g.fx.addTrauma(0.2);
    this.cooldown = 0;
    if (this.high.perched) return; // back down first
    // straight at you if there is a straight way; round to you, at its new pace, if not
    if (Math.abs(this.g.player.pos.y - this.pos.y) < 2.5 && this.canSee()) { this.wantToken(); this.mode = 'windup'; this.mt = 0; }
  }
  private groundSlam(dt: number) {
    this.slamWind += dt;
    this.eyeMat.emissive.copy(Math.sin(this.slamWind * 30) > 0 ? ALARM : ENGAGED);
    this.move(new THREE.Vector3(0, -9 * dt, 0));
    this.animLegs(dt, 'slam', this.slamWind / 0.8);
    if (this.slamWind <= 0.8) return;
    const g = this.g;
    this.slamWind = -1; this.cooldown = 1.5;
    audio.play('boss_slam', { follow: this.mid }); g.fx.addTrauma(0.6);
    g.fx.explosion(this.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xff9a40, 3);
    this.ring?.removeFromParent();
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0xff6030, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.copy(this.pos).add(new THREE.Vector3(0, 0.15, 0)); this.ringR = 0.5;
    g.scene.add(this.ring);
    if (this.lost > 0) {
      g.spawnEnemy('wasp', this.pos.clone().add(new THREE.Vector3(rnd(-6, 6), 10, rnd(-6, 6))), true);
      if (Math.random() < 0.4 && !g.canisters.some((c) => !c.dead && c.pos.y > -1)) g.dropCanister(); // one within reach at a time
    }
  }
}
