import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAPIER, G_ENEMY, Q_MOVE_ENEMY, Q_SHOT_ENEMY, Q_WORLD } from './physics';
import { T } from '../tuning';
import type { Game } from './game';
import { audio } from '../audio';
import { frostify, ensureMaterials } from '../render/materials';
import { energize, energyUniforms } from '../render/materials/energy';
import { ShieldState, ShieldFx, shieldGeometry } from './shield';
import { PRIME_SCALE, type RobotMats, type BipedRig } from '../render/robots';
import { ROBOT_SKINS } from '../render/robot-skins';
import type { ModelSkin } from '../render/skin/model';
import { sphere, skinify } from '../render/models';

export type EnemyType = 'wasp' | 'bulwark' | 'strider' | 'prime' | 'crawler' | 'torch' | 'hauler' | 'titan' | 'harvester';
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const PASSIVE = new THREE.Color(0xa9c7ff), ENGAGED = new THREE.Color(0xff8a2a), ALARM = new THREE.Color(0xff2b3a);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
/** spawn height above the placed point: more than the enemy character controller's 0.03 m offset (Game.enemyCC) */
const SPAWN_LIFT = 0.06;
/** fallen this far below its spawn point, a robot has gone through the floor: put it back (Game.recoverFallen). Well past any real drop (hook to floor is ~12 m) */
export const FALL_LIMIT = 30;

export interface DamageInfo { amount: number; point: THREE.Vector3; dir: THREE.Vector3; kind: 'bolt' | 'pellet' | 'lance' | 'melee' | 'charged' | 'blast' | 'shard' }

/** Shared kit of geometries/materials for robot construction */
export class RobotKit {
  armor: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial; steel: THREE.MeshStandardMaterial; rubber: THREE.MeshStandardMaterial;
  /** HALCYON's civilian livery (white enamel, blue service bands), generated the first time a level fields one */
  get white(): THREE.MeshStandardMaterial { ensureMaterials(this.mats, ['robotWhite']); return this.mats.robotWhite as THREE.MeshStandardMaterial; }
  /** any shared surface by name (generated on demand) */
  mat(name: string): THREE.MeshStandardMaterial { ensureMaterials(this.mats, [name]); return this.mats[name] as THREE.MeshStandardMaterial; }
  constructor(private mats: Record<string, THREE.Material>) {
    this.armor = mats.robotArmor as THREE.MeshStandardMaterial; this.dark = mats.robotDark as THREE.MeshStandardMaterial;
    this.steel = mats.steel as THREE.MeshStandardMaterial; this.rubber = mats.rubber as THREE.MeshStandardMaterial;
  }
  rbox(w: number, h: number, d: number, r = 0.04) { return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); }
}

let uid = 0;
/** a boss's HUD readout (see Hud.boss): fractions of max health, parts 0..1 */
export interface BossBar {
  phase: number; phases: number;
  /** health fractions where the fight changes phase */
  notches: number[];
  /** health fraction its armour holds it at (hatched on the bar), 0 or absent when none */
  floor?: number;
  parts?: { label: string; v: number; kind?: 'shield' | 'line' }[];
  status?: string; alert?: boolean;
}

export abstract class Enemy {
  id = uid++;
  root = new THREE.Group();
  body!: RAPIER.RigidBody; collider!: RAPIER.Collider;
  protected flightCollider?: RAPIER.Collider;
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0;
  /** where it was spawned: known to stand on solid floor */
  home = new THREE.Vector3();
  /** pre-placed reinforcement: stands passive and ignores the player until its wave releases it */
  hold = false;
  /** Play the general freeze and shatter tips for this enemy. */
  /** hanging where it was placed (on a conveyor hook, inside a vent): no gravity, no thinking, until released */
  suspended = false;
  /** waiting in a squad port's berth behind closed doors (heat-director.ts): no gravity, no thinking, no senses */
  stowed = false;
  /** 0..1 while stowed: how far its port's warning has run (rotors spool up, legs flex) */
  readiness = 0;
  /** leaving a squad port along its lane: no attacks until it clears the mouth, then its own AI takes over */
  egress: { path: THREE.Vector3[]; i: number; speed: number; stall: number } | null = null;
  hp: number; maxHp: number; frost = 0; frozen = 0; dead = false; alerted = false; alertT = 0;
  hitFlash = 0; stagger = 0; token = false; firstShot = true; cooldown = rnd(0.6, 1.4);
  /** seconds this enemy has been out of the player's sight while its wave is live (director watchdog) */
  unseen = 0;
  /** one of the last robots holding its wave open (director watchdog): it stops keeping its distance and comes for you */
  hunting = false;
  /** seconds with no line of sight from the camera (renderer culling, see Game.cullEnemies) */
  hidden = 0;
  eyeMat = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: PASSIVE.clone(), emissiveIntensity: 6, toneMapped: false });
  armorMat: THREE.MeshStandardMaterial; darkMat: THREE.MeshStandardMaterial;
  /** energy-armor layer: tinted by the eye state, flares on hits, powers down when frozen */
  energy = energyUniforms();
  abstract type: EnemyType;
  abstract radius: number; abstract halfH: number; flying = false;
  centerY = 1; // collider center above pos
  /** threat weight for the music's intensity, and how many supply drops it leaves */
  threat = 0.3; dropValue = 3;
  /** a boss: the HUD shows its bar, it can't be Cryo-Broken outright (it handles a frozen hit itself) */
  boss = false;
  /** what a boss's HUD bar shows beyond its health: phase notches, an armour floor, damageable parts, a status line */
  bossBar(): BossBar { return { phase: 1, phases: 1, notches: [] }; }
  /** level of detail the Game last applied (see Game.applyLod) */
  lod = 0;
  /** paint: the armour's material (default the station grey); frame: the frame's (default the dark robot steel) */
  constructor(public g: Game, hp: number, paint?: THREE.MeshStandardMaterial, frame?: THREE.MeshStandardMaterial) {
    this.hp = this.maxHp = hp;
    // turn first, then pitch and roll about the robot's own axes: with three's default XYZ order a lean applied to a
    // robot facing along x became a sideways roll (a lunging crawler showed you one side of its legs)
    this.root.rotation.order = 'YXZ';
    this.armorMat = frostify(paint ?? g.kit.armor) as THREE.MeshStandardMaterial;
    this.darkMat = frostify(frame ?? g.kit.dark) as THREE.MeshStandardMaterial;
    this.armorMat.emissive = new THREE.Color(0xffffff); this.armorMat.emissiveIntensity = 0;
    // the energy lattice (the state cue: blue passive, amber engaged, red alarm) over a skin painted for each piece:
    // strong enough to read across a room, light enough that the markings show through it
    energize(this.armorMat, this.energy, 0.7); energize(this.darkMat, this.energy, 0.3);
  }
  spawn(p: THREE.Vector3) {
    // one skinned mesh per shared material instead of one mesh per part: a robot costs a handful of draw calls
    const k = this.g.kit;
    skinify(this.root, new Set<THREE.Material>([this.armorMat, this.darkMat, k.steel, k.rubber, this.eyeMat]));
    // start clear of the character controller's 0.03 m skin: spawned inside it, the first step is resolved as a
    // penetration, which on some floors (a point on a box's diagonal) comes back sideways and the robot sinks through
    this.pos.copy(p).setY(p.y + SPAWN_LIFT);
    this.home.copy(this.pos);
    const w = this.g.physics.world;
    this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, this.pos.y + this.centerY, p.z));
    const desc = this.halfH > 0 ? RAPIER.ColliderDesc.capsule(this.halfH, this.radius) : RAPIER.ColliderDesc.ball(this.radius);
    this.collider = w.createCollider(desc.setCollisionGroups(G_ENEMY), this.body);
    this.g.physics.owners.set(this.collider.handle, this);
    this.root.position.copy(p);
    this.g.scene.add(this.root);
    this.root.userData.ownShadows = true; // and its level of detail turns them off far away
    this.root.traverse((o) => { o.castShadow = !o.userData.noShadow && (o as THREE.Mesh).material !== this.eyeMat; });
  }
  /** materials handed to the model builders: every robot wears a unique skin, so steel and rubber are painted in its frame half */
  get rm(): RobotMats { return { armor: this.armorMat, dark: this.darkMat, steel: this.darkMat, rubber: this.darkMat, eye: this.eyeMat }; }
  get center() { return _v2.set(this.pos.x, this.pos.y + this.centerY, this.pos.z); }
  get chest() { return new THREE.Vector3(this.pos.x, this.pos.y + this.centerY, this.pos.z); }

  move(delta: THREE.Vector3) {
    // killed earlier this frame: its body is out of the world, and touching it panics Rapier and stops the game loop
    if (this.dead) return { moved: new THREE.Vector3(), grounded: true };
    const { moved, grounded } = this.flightCollider
      ? this.g.physics.stride(this.g.flightCC, this.flightCollider, delta)
      : this.g.physics.stride(this.g.enemyCC, this.collider, delta);
    this.pos.add(moved);
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + this.centerY, z: this.pos.z });
    return { moved, grounded };
  }

  /** hard reposition (director recovery, respawn clearance): moves the physics body too, so it can't desync into a wall */
  warp(p: THREE.Vector3) {
    this.pos.copy(p); this.vel.set(0, 0, 0); this.unseen = 0;
    const t = { x: p.x, y: p.y + this.centerY, z: p.z };
    this.body.setTranslation(t, true); this.body.setNextKinematicTranslation(t);
    this.root.position.copy(p);
    this.onWarp();
  }
  onWarp() {}
  toPlayer() { return this.g.player.eye().sub(this.chest); }
  canSee() { return this.g.physics.los(this.chest, this.g.player.eye()); }
  alert() {
    if (this.alerted || this.dead) return;
    this.alerted = true; this.alertT = 0;
    audio.play(this.type === 'wasp' ? 'drone_alert' : 'enemy_alert', { pos: this.chest, volume: 0.7 });
  }
  wantToken() {
    if (this.token) return true;
    if (this.g.tokensInUse() < this.g.maxTokens()) { this.token = true; return true; }
    return false;
  }
  releaseToken() { this.token = false; }
  /** a quiet beat is starting, and it won't move again until that ends: give up the attack, and let go of the player */
  standDown() { this.releaseToken(); }

  applyFrost(amount: number) {
    if (this.dead || this.frozen > 0) return;
    this.frost += amount;
    if (this.frost >= T.combat.frostThreshold) this.freeze();
  }
  freeze() {
    this.frozen = T.combat.frozenTime; this.frost = 0; this.releaseToken(); this.onFreeze(); this.g.onFrozen(this);
    audio.play('freeze', { pos: this.chest });
    this.g.fx.frostCloud(this.chest, 1.2);
    // teach the core mechanic at the moment it matters, until the player has shattered a couple themselves
    if (this.g.def.teachesCryo && this.g.stats.cryo < 2) this.g.say('spark', "It's frozen — one hard hit and it shatters!", { key: 'frozen_tip', limit: 2, cooldown: 30, priority: 'urgent', maxWait: 1, valid: () => this.frozen > 0.4 && !this.dead });
  }
  onFreeze() {}
  /** caught in a blast (k: 1 at the centre, 0 at the edge): heavy units shed parts here */
  onBlast(at: THREE.Vector3, k: number) { void at; void k; }

  damage(d: DamageInfo) {
    if (this.dead) return;
    this.alert();
    if (this.frozen > 0 && d.amount >= T.combat.shatterMinDamage && !this.boss) { this.g.cryoBreak(this, d); return; }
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

  baseUpdate(dt: number, ceasefire = false) {
    this.hitFlash = Math.max(0, this.hitFlash - dt * 14);
    this.armorMat.emissiveIntensity = this.hitFlash * 0.6;
    const en = this.energy;
    en.uETime.value += dt; en.uEHit.value = this.hitFlash;
    en.uEPower.value += ((this.frozen > 0 ? 0 : 1) - en.uEPower.value) * Math.min(1, dt * 5);
    en.uEColor.value.copy(this.eyeMat.emissive).multiplyScalar(0.55);
    const f = this.armorMat.userData.uFrost as { value: number } | undefined;
    const target = this.frozen > 0 ? 1 : this.frost / 140;
    if (f) { f.value += (target - f.value) * Math.min(1, dt * 6); (this.darkMat.userData.uFrost as { value: number }).value = f.value; }
    this.frost = Math.max(0, this.frost - dt * 12);
    const col = this.frozen > 0 ? PASSIVE : this.alerted ? ENGAGED : PASSIVE;
    this.eyeMat.emissive.lerp(col, Math.min(1, dt * 10));
    if (!this.alerted) {
      const d = this.toPlayer().length();
      if (!ceasefire && !this.hold && d < 26 && Math.random() < dt * 6 && this.canSee()) this.alert();
    } else this.alertT += dt;
  }
  update(dt: number, ceasefire = false) {
    if (this.stowed) {
      this.baseUpdate(dt, true);
      this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
      this.idle(dt);
      return;
    }
    if (this.suspended || ceasefire) {
      this.baseUpdate(dt, ceasefire);
      this.root.position.copy(this.pos);
      this.root.rotation.y = this.yaw;
      if (this.suspended) this.hang(dt);
      return;
    }
    this.baseUpdate(dt);
    if (this.frozen > 0) {
      this.frozen -= dt;
      if (!this.flying || this.type !== 'wasp') this.move(new THREE.Vector3(0, -8 * dt, 0));
      else { this.vel.y -= 20 * dt; this.move(this.vel.clone().multiplyScalar(dt)); }
      if (this.frozen <= 0) audio.play('enemy_part_break', { pos: this.chest, volume: 0.4 });
      this.egress = null; // frozen on its way out: it drops where it is, and thaws into its own AI
      this.root.position.copy(this.pos);
      return;
    }
    if (this.egress) { this.travel(dt); this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; return; }
    this.think(dt);
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
  }
  abstract think(dt: number): void;
  /** follow the egress lane: walkers on the floor (with gravity), fliers straight through the air. The character
   *  controller still collides, so a unit never passes through you or the port; with no progress for a moment its own
   *  AI takes over where it stands */
  private travel(dt: number) {
    const eg = this.egress!, target = eg.path[eg.i]!;
    const d = _v.copy(target).sub(this.pos);
    if (!this.flying) d.y = 0;
    const dist = d.length();
    if (dist < 0.3) {
      if (++eg.i >= eg.path.length) { this.egress = null; this.onEgressDone(); }
      return;
    }
    // brake into the last point, so it settles into the room rather than arriving on a conveyor
    const k = eg.i === eg.path.length - 1 ? THREE.MathUtils.clamp(dist / 1.4, 0.35, 1) : 1;
    const want = Math.min(dist, eg.speed * k * dt);
    const step = d.multiplyScalar(want / dist);
    if (this.flying) {
      // a flier's lane is authored clear and checked clear of you at dispatch: it flies it exactly. Its clearance
      // sphere (wider than the bay it waits in) only starts steering once it's out in the room
      this.pos.add(step); this.vel.copy(step).divideScalar(Math.max(dt, 1e-4));
      this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + this.centerY, z: this.pos.z });
      this.faceToward(target, 9, dt); this.stride(dt, eg.speed);
      return;
    }
    step.y = -9 * dt;
    const r = this.move(step.clone());
    eg.stall = Math.hypot(r.moved.x, r.moved.z) < want * 0.2 ? eg.stall + dt : 0;
    if (eg.stall > T.reinforce.egress.stall) { this.egress = null; this.onEgressDone(); return; }
    this.faceToward(target, 9, dt);
    this.stride(dt, eg.speed);
  }
  /** while stowed: a waiting pose (override: rotors spooling, legs flexing) */
  idle(_dt: number) {}
  /** walking or flying out of a port at `speed`: drive the gait (override per body) */
  stride(_dt: number, _speed: number) {}
  /** out of the port's lane: its own AI takes it from here */
  onEgressDone() {}
  /** while suspended: a slow sway on the hook (override for a better idle) */
  hang(_dt: number) { this.root.rotation.z = Math.sin(this.g.time.now * 0.7 + this.id) * 0.03; }
  /** let go of the hook: it drops and fights */
  release() { if (!this.suspended) return; this.suspended = false; this.root.rotation.z = 0; this.vel.set(0, 0, 0); this.onRelease(); }
  onRelease() {}
  faceToward(target: THREE.Vector3, rate: number, dt: number) {
    const want = Math.atan2(-(target.x - this.pos.x), -(target.z - this.pos.z));
    let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += THREE.MathUtils.clamp(d, -rate * dt, rate * dt);
    return Math.abs(d);
  }
  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  private detour: { dir: THREE.Vector3; t: number; age: number } | null = null;
  private routeStall = 0; private routeSide = 1; private routeFrom = new THREE.Vector3(); private routeExpect = 0;
  private pitCheck = 0; private pitAhead = false;
  /** would a couple of steps along `dir` take it down into a pit (more than a stair's worth) when you aren't down there? */
  private pit(dir: THREE.Vector3) {
    const down = _v.set(0, -1, 0), at = this.pos.clone().setY(this.pos.y + this.centerY);
    const here = this.g.physics.ray(at, down, this.centerY + 3, Q_WORLD, this.collider);
    if (!here || this.g.player.pos.y < here.point.y - 0.5) return false;
    const ahead = this.g.physics.ray(at.addScaledVector(dir, 3.5), down, this.centerY + 4, Q_WORLD, this.collider);
    return !ahead || ahead.point.y < here.point.y - 0.9;
  }
  /**
   * A walker's way round what blocks it (a bridge overhead, a pillar, a crate): `want` is the horizontal direction it
   * means to go. Making next to no headway on it for half a second, it feels to either side with its own movement
   * controller (so slopes and steps count as open) and commits to the first opening for a moment, then aims again.
   * `avoidPits`: a sniper closing in won't walk down into a sunken floor to get to you. Returns the direction to walk.
   */
  steerRound(want: THREE.Vector3, speed: number, dt: number, avoidPits = false): THREE.Vector3 {
    const moved = Math.hypot(this.pos.x - this.routeFrom.x, this.pos.z - this.routeFrom.z);
    const expected = this.routeExpect;
    this.routeFrom.copy(this.pos); this.routeExpect = speed * dt;
    if (speed < 0.3 || want.lengthSq() < 1e-6) { this.routeStall = 0; return want; }
    const dir = want.clone().setY(0).normalize();
    if (this.detour) {
      // a body that turns before it walks (a Bulwark) needs a moment to come round onto the new heading
      this.detour.t -= dt; this.detour.age += dt;
      if (this.detour.t > 0 && (this.detour.age < 0.8 || moved > expected * 0.3)) return this.detour.dir;
      this.detour = null;
    }
    this.routeStall = expected > 0 && moved < expected * 0.3 ? this.routeStall + dt : Math.max(0, this.routeStall - dt * 2);
    // going after you, it won't walk down into a pit (a sunken floor) unless you're down there too
    this.pitCheck -= dt;
    if (this.pitCheck <= 0) { this.pitCheck = 0.2; this.pitAhead = avoidPits && this.pit(dir); }
    if (this.pitAhead) this.routeStall = Math.max(this.routeStall, 0.45);
    if (this.routeStall < 0.45) return dir;
    this.routeStall = 0;
    // Feel round: every opening either side, scored. Small turns first; never down into a pit if there's another way;
    // and stood in a pit below you (the bottom of a sunken floor, a bridge or a pillar in the way) it climbs out first.
    const probe = new THREE.Vector3(), at = this.pos.clone().setY(this.pos.y + this.centerY);
    const here = this.groundAt(at, at.y);
    const climbOut = here > -Infinity && this.g.player.pos.y > here + 1.2;
    let pick: THREE.Vector3 | null = null, pickSide = this.routeSide, best = -Infinity;
    for (const side of [this.routeSide, -this.routeSide]) for (const deg of [55, 95, 140, 180]) {
      if (deg === 180 && side !== this.routeSide) continue;
      const a = side * deg * Math.PI / 180;
      probe.set(dir.x * Math.cos(a) - dir.z * Math.sin(a), 0, dir.x * Math.sin(a) + dir.z * Math.cos(a));
      const r = this.g.physics.stride(this.g.enemyCC, this.collider, probe.clone().multiplyScalar(0.7).setY(-0.05));
      if (r.run < 0.45) continue;
      let score = -deg / 90 + (side === this.routeSide ? 0.1 : 0);
      if (climbOut) score += (this.groundAt(at.clone().addScaledVector(probe, 2.5), at.y + 1.5) - here) * 2;
      if (avoidPits && !climbOut && this.pit(probe)) score -= 6;
      if (score > best) { best = score; pick = probe.clone(); pickSide = side; }
    }
    if (!pick) { this.routeSide = -this.routeSide; return dir; }
    this.routeSide = pickSide;
    this.detour = { dir: pick, t: rnd(1.1, 1.6), age: 0 };
    return this.detour.dir;
  }
  /** the floor under a point (from height `from`), or -Infinity over nothing */
  private groundAt(p: THREE.Vector3, from: number) {
    const h = this.g.physics.ray(_v2.set(p.x, from, p.z), _down, 6, Q_WORLD, this.collider);
    return h ? h.point.y : -Infinity;
  }
  destroy() {
    this.dead = true; this.releaseToken(); this.energy.uEPower.value = 0; this.energy.uEHit.value = 0;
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
  static readonly clearanceRadius = 0.99;
  type = 'wasp' as const; radius = 0.45; halfH = 0; flying = true; centerY = 0;
  rotors: THREE.Object3D[] = []; nose: THREE.Mesh; private blur: THREE.Material; phase = rnd(0, 6.28); charge = -1; orbitR = rnd(5, 8.5); heightOff = rnd(1.8, 3.8);
  constructor(g: Game) {
    super(g, 30, ROBOT_SKINS.wasp.materials().paint, ROBOT_SKINS.wasp.materials().frame);
    const w = ROBOT_SKINS.wasp.build(this.root, this.rm);
    this.rotors = w.rotors; this.nose = w.nose; this.blur = w.blur;
  }
  spawn(p: THREE.Vector3) {
    for (const discs of skinify(this.root, new Set([this.blur]))) discs.userData.noShadow = discs.userData.noDebris = true;
    super.spawn(p);
    // The outer ducts reach nearly a metre from the pivot at any yaw or bank. Sweep their envelope
    // against obstacles while keeping the central combat hitbox for weapons and aim assist.
    const clearance = RAPIER.ColliderDesc.ball(Wasp.clearanceRadius).setSensor(true).setCollisionGroups(0);
    this.flightCollider = this.g.physics.world.createCollider(clearance, this.body);
  }
  onFreeze() { this.vel.set(0, 0, 0); this.nose.scale.setScalar(1); (this.nose.material as THREE.MeshStandardMaterial).emissiveIntensity = 0; this.charge = -1; }
  /** in its launch bay: rotors spool up with the warning, the airframe twitching on its cradle */
  idle(dt: number) {
    for (const r of this.rotors) r.rotation.y += dt * (2 + this.readiness * 46);
    this.root.position.y += Math.sin(this.g.time.now * 31 + this.phase) * 0.006 * this.readiness;
  }
  /** flying out of the bay: full rotors, nose down into the climb-out */
  stride(dt: number, speed: number) {
    for (const r of this.rotors) r.rotation.y += dt * 40;
    this.root.rotation.x = -0.05 * speed * 0.6; this.root.rotation.z = Math.sin(this.g.time.now * 5 + this.phase) * 0.06;
  }
  onEgressDone() { this.root.rotation.x = 0; this.root.rotation.z = 0; this.vel.copy(this.forward()).multiplyScalar(4); }
  think(dt: number) {
    for (const r of this.rotors) r.rotation.y += dt * 40;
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
    this.nose.visible = this.charge >= 0 || this.pos.distanceToSquared(pl) < 100; // an unlit lens is a speck from further off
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
  legs: THREE.Group[] = []; torso: THREE.Group; shield: THREE.Mesh; shieldUp = true; shieldDown = 0;
  shieldState = new ShieldState(T.bulwark.shieldHp); shieldFx: ShieldFx; frontShield = true;
  mode: 'walk' | 'windup' | 'charge' | 'stunned' | 'recover' | 'slam' = 'walk'; mt = 0; chargeDir = new THREE.Vector3(); walkPhase = 0;
  scale = 1; chargeSpeed = 16; windup = 0.6; cell: THREE.Mesh;
  joints: { knee: THREE.Group; ankle: THREE.Group }[] = []; gaitAmp = 0; drop = 0; idleT = rnd(0, 6);
  /** the legs, torso pivot and weak point, as built */
  biped: BipedRig;
  /** skin: which Bulwark-type robot this is (its body and its unique skin: the B-7 by default, Prime, the Torch) */
  constructor(g: Game, hp = 140, scale = 1, o: { skin?: ModelSkin<BipedRig> } = {}) {
    const skin = o.skin ?? ROBOT_SKINS.bulwark;
    super(g, hp, skin.materials().paint, skin.materials().frame);
    this.scale = scale;
    this.biped = skin.build(this.root, this.rm);
    this.legs = this.biped.legs; this.joints = this.biped.joints; this.torso = this.biped.torso; this.cell = this.biped.cell;
    this.shield = new THREE.Mesh(shieldGeometry(), new THREE.MeshBasicMaterial());
    this.shieldFx = new ShieldFx(g, this.shield);
    this.shield.position.set(0, 0.6, 0.35); this.shield.userData.noDebris = true; this.torso.add(this.shield);
    this.root.scale.setScalar(scale);
    this.radius *= scale; this.halfH *= scale; this.centerY *= scale;
  }
  onFreeze() { this.mode = 'walk'; this.shield.visible = false; }
  idle(dt: number) { this.animLegs(dt, 0); }
  stride(dt: number, speed: number) { this.animLegs(dt, speed); }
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
    // melee reach grows with the frame, but not without limit: a Prime's fists swing wide, its stomp stays dodgeable
    const s = this.scale, reach = Math.min(s, 2);
    if (!this.alerted) { this.animLegs(dt, 0); this.move(delta); return; }
    switch (this.mode) {
      case 'walk': {
        const sp = 3.6 * (this.stagger > 0 ? 0.2 : 1);
        const way = this.steerRound(toP, dist > 2.2 ? sp : 0, dt, true);
        this.faceToward(this.pos.clone().add(way), 2.6, dt);
        this.stagger -= dt;
        if (dist > 2.2) delta.addScaledVector(this.forward(), sp * dt);
        this.animLegs(dt, sp);
        this.cooldown -= dt;
        if (this.cooldown <= 0 && dist < 2.6 * reach) { this.mode = 'slam'; this.mt = 0; audio.play('bulwark_windup', { pos: this.chest, pitch: 1.3 }); }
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
        if (pd < 1.4 * reach && Math.abs(pl.y - this.pos.y) < 2) {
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
          if (dist < 3 * reach && Math.abs(pl.y - this.pos.y) < 1.5) { this.g.player.damage(18, this.chest); this.g.player.vel.add(toP.setLength(9)).add(new THREE.Vector3(0, 5, 0)); }
          this.mode = 'recover'; this.mt = 0; this.cooldown = rnd(1.2, 2);
        }
        break;
      }
    }
    if (delta.lengthSq() > 0) this.move(delta);
  }
  /**
   * Gait. Each leg's phase φ: hip swings forward while cos φ > 0 (swing) with the knee bent to clear the floor, and
   * pushes back with a near-straight knee while cos φ < 0 (stance). The ankle counter-rotates so the sole stays flat,
   * and the whole body drops by however much the planted leg's angle shortens it, so the stance foot never floats.
   * The stride rate is tied to ground speed, so feet don't skate. Weight shifts over the planted foot, the torso
   * twists against the stride and leans into it, and starts/stops ease in.
   */
  animLegs(dt: number, speed: number) {
    const L = 1.0 * this.scale, DUTY = 0.6;
    const ampT = speed < 0.3 ? 0 : Math.min(0.55, 0.28 + speed * 0.035);
    this.gaitAmp += (ampT - this.gaitAmp) * Math.min(1, dt * 6);
    const A = this.gaitAmp;
    const prev = this.walkPhase;
    // cycles per second so the planted foot sweeps back exactly as fast as the body moves forward
    if (A > 0.02) this.walkPhase += dt * Math.min(3.2, (speed * DUTY) / (2 * Math.sin(A) * L));
    let stanceDrop = 0;
    const frac = (x: number) => x - Math.floor(x);
    this.legs.forEach((leg, i) => {
      const u = frac(this.walkPhase + i * 0.5), up = frac(prev + i * 0.5);
      let th: number, kneeB: number, toe = 0;
      if (u < DUTY) { // stance: straight-ish leg sweeping back at constant ground speed (linear in the foot's position)
        const k = u / DUTY; th = Math.asin(Math.sin(A) * (1 - 2 * k)); kneeB = 0.12 * A * Math.sin(Math.PI * k); toe = k > 0.75 ? (k - 0.75) * 4 * A * 0.6 : 0;
        stanceDrop = Math.max(stanceDrop, 1 - Math.cos(th));
      } else { // swing: lift the knee, carry the foot forward, reach for the next step
        const k = (u - DUTY) / (1 - DUTY), e = k * k * (3 - 2 * k);
        th = -A + 2 * A * e; kneeB = (1.5 * A + 0.25) * Math.sin(Math.PI * k);
      }
      // the robot's local front is -z: +x rotation swings a foot forward, the knee folds the other way
      leg.rotation.x = th;
      const j = this.joints[i]!;
      j.knee.rotation.x = -kneeB;
      j.ankle.rotation.x = -th + kneeB - toe;
      // footfall: the cycle wrapped back to the start of stance
      if (A > 0.15 && u < up) {
        audio.play('bulwark_stomp', { pos: this.pos, volume: 0.35 * this.scale });
        const fp = new THREE.Vector3(i ? 0.32 : -0.32, 0, -0.3).multiplyScalar(this.scale).applyQuaternion(this.root.quaternion).add(this.pos);
        for (let k = 0; k < 5; k++) this.g.fx.smoke.spawn(fp.clone().add(new THREE.Vector3(rnd(-0.2, 0.2), 0.05, rnd(-0.2, 0.2))), new THREE.Vector3(rnd(-0.8, 0.8), rnd(0.1, 0.4), rnd(-0.8, 0.8)), new THREE.Color(0.35, 0.36, 0.38), 0.25 * this.scale, rnd(0.5, 0.9), 0, 1.5, 1, 0.22);
        if (this.scale > 1.2) this.g.fx.addTrauma(0.05);
      }
    });
    if (A <= 0.02) for (let i = 0; i < 2; i++) { const leg = this.legs[i]!, j = this.joints[i]!; leg.rotation.x *= 0.9; j.knee.rotation.x *= 0.9; j.ankle.rotation.x *= 0.9; }
    this.drop += (stanceDrop - this.drop) * Math.min(1, dt * 20);
    this.idleT += dt;
    const idle = A < 0.05 ? Math.sin(this.idleT * 1.8) * 0.012 : 0; // hydraulics breathing while it stands
    const sway = Math.sin(this.walkPhase * Math.PI * 2);
    for (const leg of this.legs) leg.position.y = 1.0 - this.drop;
    this.torso.position.y = 1.0 - this.drop + idle;
    this.torso.rotation.z = sway * A * 0.09;          // weight over the planted foot
    this.torso.rotation.y = -sway * A * 0.12;         // counter-twist against the stride
    this.torso.rotation.x = -Math.min(0.14, speed * 0.012) * Math.min(1, A * 3); // lean into the walk
  }
  private hitShield(d: DamageInfo, amount: number) {
    const r = this.shieldState.hit(amount);
    this.shieldFx.impact(d.point, r, this.shieldState.frac);
    this.g.hud.hitmarker(r.broken ? 'weak' : 'blocked');
    if (r.broken) {
      this.stagger = 0.8;
      if (!toldShieldBreak) { toldShieldBreak = true; this.g.say('spark', "Its shield overloaded — it's exposed. Hit it now!", { priority: 'urgent', maxWait: 1.5, valid: () => !this.dead && this.shieldState.broken }); }
    }
  }
  /** a blast at close range knocks the shield arm wide for a few seconds */
  onBlast(at: THREE.Vector3, k: number) { void at; if (k > 0.5 && this.frontShield) { this.shieldDown = Math.max(this.shieldDown, 2.5); this.stagger = Math.max(this.stagger, 0.6); } }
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
  legs: { hip: THREE.Object3D; upper: THREE.Object3D; lower: THREE.Object3D; knee: THREE.Mesh; foot: THREE.Vector3; angle: number }[] = [];
  hull: THREE.Group; lens: THREE.Mesh; laser: THREE.Mesh; aim = new THREE.Vector3(); phase: 'roam' | 'anchor' | 'paint' | 'fire' | 'cool' = 'roam'; pt = 0;
  laserMat = new THREE.MeshBasicMaterial({ color: 0xff2b3a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  constructor(g: Game) {
    super(g, 90, ROBOT_SKINS.strider.materials().paint, ROBOT_SKINS.strider.materials().frame);
    const rig = ROBOT_SKINS.strider.build(this.root, this.rm);
    this.hull = rig.hull;
    this.lens = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), this.eyeMat); this.lens.position.set(0, 0.25, -0.76); this.hull.add(this.lens);
    for (const l of rig.legs) this.legs.push({ ...l, foot: new THREE.Vector3() });
    this.laser = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1, true), this.laserMat);
    this.laser.userData.noDebris = true; this.laser.visible = false;
    g.scene.add(this.laser);
  }
  spawn(p: THREE.Vector3) { super.spawn(p); this.onWarp(); }
  onWarp() { const p = this.pos; this.lastPos.copy(p); this.stepping = null; for (const l of this.legs) l.foot.set(p.x + Math.sin(l.angle + this.yaw) * 1.4, p.y, p.z + Math.cos(l.angle + this.yaw) * 1.4); }
  destroy() { super.destroy(); this.laser.removeFromParent(); }
  onFreeze() { this.laser.visible = false; this.phase = 'cool'; this.pt = 0; }
  idle(dt: number) { this.ik(dt); }
  stride(dt: number) { this.ik(dt); }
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
        // A sniper holds its range, but not from a hole: stood well below you (the bottom of a sunken floor, under the
        // coolant) it has no shot worth keeping, so it climbs out toward you. A straggler holding its wave open comes too.
        const press = this.hunting || this.g.player.pos.y - this.pos.y > 2.2;
        const want = press ? (dist > 7 ? 1 : 0) : dist < 10 ? -1 : dist > 22 ? 1 : 0, sp = press ? 3.4 : 2.4;
        delta.addScaledVector(this.steerRound(toP.normalize().multiplyScalar(want), Math.abs(want) * sp, dt, want > 0), Math.abs(want) * sp * dt);
        delta.addScaledVector(new THREE.Vector3(-toP.z, 0, toP.x), Math.sin(this.g.time.now * 0.4 + this.id) * (press ? 0.6 : 1.6) * dt);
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
  /**
   * Legs step, they don't slide: a foot stays planted until its body has moved it too far from home, then it lifts in
   * an arc and plants a little ahead of where the body is going. One foot in the air at a time (a tripod keeps its
   * balance), unless the body has run far ahead.
   */
  private stepping: { leg: number; t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  private lastPos = new THREE.Vector3();
  ik(dt: number) {
    const hipY = this.hull.position.y - 0.2;
    const vel = this.pos.clone().sub(this.lastPos).divideScalar(Math.max(1e-3, dt)); vel.y = 0; this.lastPos.copy(this.pos);
    const homeOf = (l: typeof this.legs[0]) => new THREE.Vector3(this.pos.x + Math.sin(l.angle + this.yaw) * 1.4, this.pos.y, this.pos.z + Math.cos(l.angle + this.yaw) * 1.4);
    if (this.stepping) {
      const st = this.stepping, l = this.legs[st.leg]!;
      st.t = Math.min(1, st.t + dt / 0.2);
      const e = st.t * st.t * (3 - 2 * st.t);
      l.foot.lerpVectors(st.from, st.to, e); l.foot.y += Math.sin(st.t * Math.PI) * 0.45;
      if (st.t >= 1) { this.stepping = null; audio.play('bulwark_stomp', { pos: l.foot, volume: 0.18, pitch: 1.9 }); }
    }
    if (!this.stepping) {
      let worst = -1, wd = 0.6;
      this.legs.forEach((l, i) => { const d = l.foot.distanceTo(homeOf(l)); if (d > wd) { wd = d; worst = i; } });
      if (worst >= 0) { const l = this.legs[worst]!; this.stepping = { leg: worst, t: 0, from: l.foot.clone(), to: homeOf(l).addScaledVector(vel, 0.22) }; }
    }
    // a foot left behind by a lunge or warp catches up at once
    for (const l of this.legs) if (l.foot.distanceTo(homeOf(l)) > 2.6) l.foot.copy(homeOf(l));
    // the hull sways a little toward the planted feet and bobs as the step lands
    this.hull.rotation.z = this.stepping ? Math.sin(this.stepping.t * Math.PI) * 0.04 * (this.stepping.leg % 2 ? 1 : -1) : this.hull.rotation.z * 0.9;
    for (const l of this.legs) {
      const hipW = new THREE.Vector3(this.pos.x + Math.sin(l.angle + this.yaw) * 0.45, this.pos.y + hipY, this.pos.z + Math.cos(l.angle + this.yaw) * 0.45);
      const mid = hipW.clone().lerp(l.foot, 0.5); mid.add(hipW.clone().sub(this.pos).setY(0).normalize().multiplyScalar(0.5)); mid.y += 0.7;
      place(l.upper, hipW, mid); place(l.lower, mid, l.foot);
      l.knee.position.copy(l.upper.position).add(_v.set(0, l.upper.userData.len * l.upper.scale.y, 0).applyQuaternion(l.upper.quaternion));
    }
    function place(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
      // meshes are children of root (which moves/rotates); convert to root-local
      const root = m.parent!;
      root.updateMatrixWorld();
      const inv = root.matrixWorld.clone().invert();
      const la = a.clone().applyMatrix4(inv), lb = b.clone().applyMatrix4(inv);
      m.position.copy(la);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lb.clone().sub(la).normalize());
      m.scale.set(1, la.distanceTo(lb) / m.userData.len, 1);
    }
  }
  modifyDamage(d: DamageInfo) { if (this.phase === 'roam') this.pt = Math.max(this.pt, 1); return d.amount; }
}

// ======================================================= BULWARK PRIME (boss)
/** its shield array was laid out for a 1.75 frame: orbit, height and segment size grow with it */
const SEG_K = PRIME_SCALE / 1.75;
export class Prime extends Bulwark {
  type: EnemyType = 'prime';
  segs: { mesh: THREE.Mesh; hp: number; collider: RAPIER.Collider; body: RAPIER.RigidBody }[] = [];
  ring: THREE.Mesh | null = null; ringR = 0; slamWind = -1; phaseN = 1; spin = 0;
  constructor(g: Game) {
    super(g, 1400 * (g.difficulty === 'operator' ? 0.72 : 1), PRIME_SCALE, { skin: ROBOT_SKINS.prime });
    this.chargeSpeed = 18; this.windup = 0.75; this.frontShield = false; // Prime's shields are its orbiting segments
    this.boss = true;
  }
  bossBar(): BossBar {
    const up = this.segs.filter((s) => s.hp > 0).length;
    return {
      phase: this.phaseN, phases: 3, notches: [0.66, 0.33],
      parts: this.segs.map((s, i) => ({ label: i === 0 ? 'SHIELD' : '', v: Math.max(0, s.hp / 160), kind: 'shield' as const })),
      status: up ? `SHIELD ARRAY ${up}/${this.segs.length}` : this.phaseN === 3 ? 'REACTOR OVERLOAD' : 'SHIELDS DOWN · OPEN FIRE', alert: !up || this.phaseN === 3,
    };
  }
  spawn(p: THREE.Vector3) {
    super.spawn(p);
    const w = this.g.physics.world;
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.0 * SEG_K, 1.0 * SEG_K, 1.6 * SEG_K, 12, 1, true, 0, 1.1), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa040, emissiveIntensity: 2.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false }));
      this.g.scene.add(mesh);
      const body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + 2 * SEG_K, p.z));
      const collider = w.createCollider(RAPIER.ColliderDesc.ball(0.75 * SEG_K).setCollisionGroups(G_ENEMY), body);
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
      const all = this.segs.every((x) => x.hp <= 0);
      this.g.say('spark', all ? 'Shields are down — hit it!' : 'Shield segment down.', all ? { priority: 'urgent', valid: () => !this.dead } : { key: 'prime_seg', cooldown: 12, priority: 'chatter', maxWait: 1.5, valid: () => !this.dead });
    }
  }
  destroy() { super.destroy(); for (const s of this.segs) if (s.hp > 0) { s.mesh.removeFromParent(); this.g.physics.world.removeRigidBody(s.body); } this.ring?.removeFromParent(); }
  think(dt: number) {
    const frac = this.hp / this.maxHp;
    const newPhase = frac < 0.33 ? 3 : frac < 0.66 ? 2 : 1;
    if (newPhase !== this.phaseN) {
      this.phaseN = newPhase;
      this.g.onBossPhase(this, newPhase);
      this.chargeSpeed = newPhase === 3 ? 22 : 19; this.windup = newPhase === 3 ? 0.5 : 0.65;
    }
    // orbiting shield segments
    this.spin += dt * (this.phaseN === 3 ? 2.2 : 1.4);
    this.segs.forEach((s, i) => {
      if (s.hp <= 0) return;
      const a = this.spin + (i / 3) * Math.PI * 2;
      const p = new THREE.Vector3(this.pos.x + Math.sin(a) * 2.5 * SEG_K, this.pos.y + (2.0 + Math.sin(this.spin * 2 + i) * 0.2) * SEG_K, this.pos.z + Math.cos(a) * 2.5 * SEG_K);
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
  freeze() { this.frozen = 3; this.frost = 0; this.releaseToken(); this.onFreeze(); this.g.onFrozen(this); audio.play('freeze', { pos: this.chest }); this.g.fx.frostCloud(this.chest, 2.5); this.g.say('spark', "It's frozen — the core takes triple damage!", { key: 'prime_frozen', cooldown: 25, limit: 3, priority: 'urgent', maxWait: 1, valid: () => this.frozen > 0.5 && !this.dead }); }
  applyFrost(amount: number) { super.applyFrost(amount * 0.45); }
}
