import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAPIER, G_ENEMY, Q_MOVE_ENEMY, Q_SHOT_ENEMY, Q_WORLD } from './physics';
import { BipedMotion, type BipedAction } from './biped-motion';
import { T } from '../tuning';
import type { Canister, Game } from './game';
import { coolantFirst } from './coolant';
import { audio } from '../audio';
import { frostify, ensureMaterials } from '../render/materials';
import { energize, energyUniforms } from '../render/materials/energy';
import { ShieldState, ShieldFx, shieldGeometry } from './shield';
import { PRIME_SCALE, type RobotMats, type BipedRig } from '../render/robots';
import { ROBOT_SKINS } from '../render/robot-skins';
import type { ModelSkin } from '../render/skin/model';
import { sphere, skinify } from '../render/models';
import { Laser } from '../render/laser';

export type EnemyType = 'wasp' | 'bulwark' | 'strider' | 'prime' | 'crawler' | 'torch' | 'hauler' | 'titan' | 'harvester' | 'eel' | 'pollinator';
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const PASSIVE = new THREE.Color(0xa9c7ff), ENGAGED = new THREE.Color(0xff8a2a), ALARM = new THREE.Color(0xff2b3a);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
/** spawn height above the placed point: more than the enemy character controller's 0.03 m offset (Game.enemyCC) */
const SPAWN_LIFT = 0.06;
/** fallen this far below its spawn point, a robot has gone through the floor: put it back (Game.recoverFallen). Well past any real drop (hook to floor is ~12 m) */
export const FALL_LIMIT = 30;

/** One trigger pull: every pellet of a blast shares it. `coolant`: the canisters it also strikes. */
export interface Shot { coolant: Canister[] }
export interface DamageInfo { amount: number; point: THREE.Vector3; dir: THREE.Vector3; kind: 'bolt' | 'pellet' | 'lance' | 'melee' | 'charged' | 'blast' | 'shard'; shot?: Shot }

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

/** one of the places a robot can be hit: a sphere, in the world */
export interface HitPart { c: THREE.Vector3; r: number }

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

  /** a robot that isn't one body (an Eel's links, a flock's drones) lists where it can be hit. Null: its collider is all of it */
  get parts(): readonly HitPart[] | null { return null; }
  /** its parts have no colliders, so shots find them by `parts` alone (Game.padHit) */
  looseParts = false;
  /** the part nearest `from`: what a blast, a cloud of coolant or a wrench reaches. With `facing`, only parts in front of the swing */
  nearestPart(from: THREE.Vector3, facing?: THREE.Vector3): HitPart {
    const all = this.parts;
    let best: HitPart | null = null, least = Infinity;
    if (all) for (const p of all) {
      const d = p.c.distanceTo(from) - p.r;
      if (d >= least || (facing && _v.copy(p.c).sub(from).normalize().dot(facing) < 0.55)) continue;
      best = p; least = d;
    }
    return best ? { c: best.c.clone(), r: best.r } : { c: this.chest, r: this.radius };
  }
  /** frost it sheds a second, and how long what it has clings before it starts to */
  protected frostShed = 12; frostHold = 0;
  /** points to test for being in view (Game.cullEnemies). Null: its top, middle and feet */
  sightPoints(): THREE.Vector3[] | null { return null; }
  /** break up its own way when it dies (`cryo`: shattered frozen). False: the game's usual wreck */
  shatter(_d: DamageInfo, _cryo: boolean): boolean { return false; }

  /** what stops it walking (a physics filter); by default the world, the player and what only robots feel */
  protected walksInto: number | undefined;
  /** extra metres a wrench reaches to it: for something so big that its nearest leg is hard to judge */
  wrenchReach = 0;

  move(delta: THREE.Vector3) {
    // killed earlier this frame: its body is out of the world, and touching it panics Rapier and stops the game loop
    if (this.dead) return { moved: new THREE.Vector3(), grounded: true };
    const { moved, grounded } = this.flightCollider
      ? this.g.physics.stride(this.g.flightCC, this.flightCollider, delta)
      : this.g.physics.stride(this.g.enemyCC, this.collider, delta, this.walksInto);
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
  /** Minimum recovery after giving up a firing slot. Zero leaves the robot’s own timing in charge. */
  attackInterval = 0;
  /** Shared spacing between telegraph starts. Longer attacks can still overlap. */
  cadence?: { next: number };
  tellGap = 0;
  private nextAttack = 0;
  wantToken() {
    if (this.token) return true;
    if (this.attackInterval && this.g.time.now < this.nextAttack) return false;
    if (this.cadence && this.g.time.now < this.cadence.next) return false;
    if (this.g.tokensInUse() >= this.g.maxTokens()) return false;
    if (this.cadence) this.cadence.next = this.g.time.now + this.tellGap;
    this.token = true;
    return true;
  }
  releaseToken() {
    if (this.token && this.attackInterval) this.nextAttack = this.g.time.now + this.attackInterval;
    this.token = false;
  }
  /** a quiet beat is starting, and it won't move again until that ends: give up the attack, and let go of the player */
  standDown() { this.releaseToken(); }

  quenchHit(amount: number) { this.applyFrost(amount); }
  /** A full burst anywhere in range, even through existing ice. */
  get holdsQuench() { return false; }
  applyFrost(amount: number) {
    if (this.dead || this.frozen > 0) return;
    this.frost += amount;
    if (this.frost >= T.combat.frostThreshold) this.freeze();
  }
  freeze() {
    this.frozen = T.combat.frozenTime; this.frost = 0; this.releaseToken(); this.onFreeze(); this.g.onFrozen(this);
    audio.play('freeze', { pos: this.chest });
    this.freezeCloud();
    // Only for a player who leaves it standing there: anyone who shatters it at once has understood.
    const g = this.g, waiting = () => this.frozen > 0.4 && !this.dead && g.stats.cryo < 2;
    if (g.def.teachesCryo && g.stats.cryo < 2) g.after(T.combat.frozenTip, () => {
      if (waiting()) g.say('spark', "It's frozen — one hard hit and it shatters!", { key: 'frozen_tip', limit: 2, cooldown: 30, priority: 'urgent', maxWait: 1, finish: true, valid: waiting });
    });
  }
  onFreeze() {}
  /** the burst of cold as it locks */
  protected freezeCloud() { this.g.fx.frostCloud(this.chest, 1.2); }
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
    if (this.hp <= 0) this.finish(d);
  }
  /** out of health: down the hot way, unless the same shot let coolant loose on it */
  protected finish(d: DamageInfo) { if (coolantFirst(this.g, this, d)) this.g.cryoBreak(this, d); else this.g.killEnemy(this, d); }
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
    const target = this.frozen > 0 ? 1 : T.combat.chilledLook * this.frost / T.combat.frostThreshold;
    if (f) { f.value += (target - f.value) * Math.min(1, dt * 6); (this.darkMat.userData.uFrost as { value: number }).value = f.value; }
    this.frostHold = Math.max(0, this.frostHold - dt);
    if (this.frostHold <= 0) this.frost = Math.max(0, this.frost - dt * this.frostShed);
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
  private thrustSpeed = new THREE.Vector3();
  private kickAge = Infinity;
  onWarp() { this.thrustSpeed.setScalar(0); this.kickAge = Infinity; }
  private spin(dt: number, rate: number) {
    for (let i = 0; i < this.rotors.length; i++) {
      const r = this.rotors[i], hub = r.parent!.position;
      const throttle = 1 + hub.x * this.root.rotation.z - hub.z * this.root.rotation.x;
      r.rotation.y += dt * rate * throttle * (i === 0 || i === 3 ? 1 : -1);
    }
  }
  private bank(dt: number, moved: THREE.Vector3) {
    const k = T.motion.wasp, r = this.root.rotation, inv = 1 / Math.max(dt, 0.001);
    const vx = moved.x * inv, vz = moved.z * inv;
    // Thrust follows the motor command. Only drag follows actual travel.
    // Differentiating collision corrections makes the craft rock between
    // full thrust and full braking at the edge of a jamb.
    const v = this.thrustSpeed, blend = 1 - Math.exp(-dt * k.velocityResponse);
    const dx = (this.vel.x - v.x) * blend, dz = (this.vel.z - v.z) * blend;
    v.x += dx; v.z += dz;
    const x = k.drag * vx + k.thrust * dx * inv;
    const z = k.drag * vz + k.thrust * dz * inv;
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
    const response = 1 - Math.exp(-k.response * dt);
    // Arrest the drift, steady for the shot, then absorb the impulse.
    const steady = 1 - 0.62 * THREE.MathUtils.smoothstep(this.charge, 0, 0.4);
    this.kickAge += dt;
    const kick = this.kickAge < 0.38 ? k.kick * Math.sin(20 * this.kickAge) * Math.exp(-7 * this.kickAge) : 0;
    r.y = this.yaw;
    r.z += (steady * THREE.MathUtils.clamp(sn*z - cs*x, -k.bank, k.bank) - r.z) * response;
    r.x += (steady * THREE.MathUtils.clamp(sn*x + cs*z, -k.bank, k.bank) + kick - r.x) * response;
    this.spin(dt, 40 + Math.min(14, Math.abs(this.vel.y) * 3));
  }
  onFreeze() { this.onWarp(); this.vel.set(0, 0, 0); this.nose.scale.setScalar(1); (this.nose.material as THREE.MeshStandardMaterial).emissiveIntensity = 0; this.charge = -1; }
  /** in its launch bay: rotors spool up with the warning, the airframe twitching on its cradle */
  idle(dt: number) {
    this.spin(dt, 2 + this.readiness * 46);
    this.root.position.y += Math.sin(this.g.time.now * 31 + this.phase) * 0.006 * this.readiness;
  }
  /** flying out of the bay: full rotors, nose down into the climb-out */
  stride(dt: number) { this.bank(dt, _v2.copy(this.vel).multiplyScalar(dt)); }
  onEgressDone() { this.vel.copy(this.forward()).multiplyScalar(4); }
  /** A 3 m doorway leaves only ~45 cm either side of the rotor envelope.
   * Centre before entering and carry through until the rear ducts clear the frame. */
  private throughDoor(want: THREE.Vector3, player: THREE.Vector3) {
    const k = T.motion.wasp;
    for (const { base, def, open } of this.g.doors) {
      if (open < 0.9) continue;
      const along = def.axis, across = along === 'x' ? 'z' : 'x';
      const toPlayer = player[across] - base[across];
      const direction = Math.sign(toPlayer);
      const depth = (this.pos[across] - base[across]) * direction;
      if (Math.abs(toPlayer) < k.doorExit || depth < -k.doorApproach || depth >= k.doorExit) continue;
      const side = base[along] - this.pos[along], rise = base.y - this.pos.y;
      const width = def.size[along === 'x' ? 0 : 2];
      if (Math.abs(side) > width * 0.5 + 2 || Math.abs(rise) > def.size[1]) continue;
      // Don't pull a drone flying past the doorway back to the centre of the room.
      if (depth > 0 && (Math.abs(side) > width * 0.5 || this.vel[across] * direction <= 0)) continue;
      const error = Math.hypot(side, rise);
      const align = THREE.MathUtils.smoothstep(error, 0.24, 1.35);
      want[along] = side * 3.4;
      want.y = rise * 3.4;
      // A pair can't fit abreast. Leave room for the leading drone instead
      // of applying orbit separation sideways into the jamb.
      let pace = 1 - align * 0.87;
      for (const other of this.g.enemies) {
        if (other === this || other.type !== 'wasp' || other.dead || other.stowed || other.frozen > 0) continue;
        const gap = (other.pos[across] - this.pos[across]) * direction;
        if (gap < 0 || gap > 2.2 || (gap === 0 && other.id > this.id)) continue;
        if (Math.abs(other.pos[along] - base[along]) < width * 0.5 && Math.abs(other.pos.y - base.y) < 1.5)
          pace = Math.min(pace, THREE.MathUtils.smoothstep(gap, 0.6, 2.2));
      }
      want[across] = direction * k.doorSpeed * pace;
      want.clampLength(0, 8);
      return true;
    }
    return false;
  }
  think(dt: number) {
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
    const crossing = this.alerted && this.stagger <= 0 && this.throughDoor(want, pl);
    this.vel.lerp(want, crossing ? 1 - Math.exp(-dt * T.motion.wasp.doorSteer) : Math.min(1, dt * 2.5));
    const st = this.stagger > 0 ? (this.stagger -= dt, 0.2) : 1;
    const { moved } = this.move(this.vel.clone().multiplyScalar(dt * st));
    // face player, bank into motion
    this.faceToward(this.alerted ? pl : this.pos.clone().add(this.vel), 6, dt);
    this.bank(dt, moved);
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
          this.fireOrb(from, 17, 9); this.kickAge = 0;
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
  mode: 'walk' | 'windup' | 'charge' | 'stunned' | 'recover' | 'slam' = 'walk'; mt = 0; chargeDir = new THREE.Vector3();
  scale = 1; chargeSpeed = 16; windup = 0.6; cell: THREE.Mesh;
  joints: { knee: THREE.Group; ankle: THREE.Group }[] = []; private motor: BipedMotion;
  /** the legs, torso pivot and weak point, as built */
  biped: BipedRig;
  /** skin: which Bulwark-type robot this is (its body and its unique skin: the B-7 by default, Prime, the Torch) */
  constructor(g: Game, hp = 140, scale = 1, o: { skin?: ModelSkin<BipedRig> } = {}) {
    const skin = o.skin ?? ROBOT_SKINS.bulwark;
    super(g, hp, skin.materials().paint, skin.materials().frame);
    this.scale = scale;
    this.biped = skin.build(this.root, this.rm);
    this.motor = new BipedMotion(this.biped, scale);
    this.legs = this.biped.legs; this.joints = this.biped.joints; this.torso = this.biped.torso; this.cell = this.biped.cell;
    this.shield = new THREE.Mesh(shieldGeometry(), new THREE.MeshBasicMaterial());
    this.shieldFx = new ShieldFx(g, this.shield);
    this.shield.position.set(0, 0.6, 0.35); this.shield.userData.noDebris = true; this.torso.add(this.shield);
    this.root.scale.setScalar(scale);
    this.radius *= scale; this.halfH *= scale; this.centerY *= scale;
  }
  onFreeze() { this.motor.reset(); this.mode = 'walk'; this.shield.visible = false; }
  idle(dt: number) { this.animLegs(dt); }
  stride(dt: number) { this.animLegs(dt); }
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
    if (!this.alerted) { this.move(delta); this.animLegs(dt); return; }
    const action = this.mode;
    const progress = this.mt / (action === 'windup' ? this.windup : action === 'slam' ? 0.5 : 1);
    switch (this.mode) {
      case 'walk': {
        const sp = 3.6 * (this.stagger > 0 ? 0.2 : 1);
        const way = this.steerRound(toP, dist > 2.2 ? sp : 0, dt, true);
        this.faceToward(this.pos.clone().add(way), 2.6, dt);
        this.stagger -= dt;
        if (dist > 2.2) delta.addScaledVector(this.forward(), sp * dt);
        this.cooldown -= dt;
        if (this.cooldown <= 0 && dist < 2.6 * reach) { this.mode = 'slam'; this.mt = 0; audio.play('bulwark_windup', { pos: this.chest, pitch: 1.3 }); }
        else if (this.cooldown <= 0 && dist < 11 * s && dist > 3.5 && this.canSee() && this.wantToken()) {
          this.mode = 'windup'; this.mt = 0; audio.play('bulwark_windup', { pos: this.chest });
        }
        break;
      }
      case 'windup': {
        this.faceToward(pl, 5, dt);
        this.eyeMat.emissive.copy(Math.sin(this.mt * 40) > 0 ? ALARM : ENGAGED);
        if (this.mt >= this.windup) { this.mode = 'charge'; this.mt = 0; this.chargeDir.copy(this.forward()); audio.play('bulwark_stomp', { pos: this.chest }); this.g.fx.addTrauma(0.08 * s); }
        break;
      }
      case 'charge': {
        const step = this.chargeDir.clone().multiplyScalar(this.chargeSpeed * dt);
        delta.add(step);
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
        this.eyeMat.emissive.setScalar(Math.random() < 0.3 ? 0 : 0.6);
        if (Math.random() < dt * 12) this.g.fx.sparkBurst(this.chest.add(new THREE.Vector3(rnd(-0.5, 0.5), rnd(0, 0.8), rnd(-0.3, 0.3))), { x: 0, y: 1, z: 0 } as THREE.Vector3, 6, 0x9fd8ff, 5);
        if (this.mt > 2.0) { this.mode = 'walk'; this.torso.rotation.z = 0; this.cooldown = rnd(1, 2); }
        break;
      }
      case 'recover': if (this.mt > 0.8) this.mode = 'walk'; break;
      case 'slam': {
        this.faceToward(pl, 4, dt);
        this.move(delta);
        this.animLegs(dt, action, progress);
        if (this.mt > 0.5) {
          const contact = this.joints[1].ankle.localToWorld(new THREE.Vector3(0, -0.1, -0.22));
          audio.play('bulwark_slam', { pos: contact }); this.g.fx.addTrauma(0.15);
          this.g.fx.sparkBurst(contact, { x: 0, y: 1, z: 0 } as THREE.Vector3, 30, 0x9fd8ff, 8);
          this.g.fx.flash(this.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x9fd8ff, 40, 6, 0.15);
          if (dist < 3 * reach && Math.abs(pl.y - this.pos.y) < 1.5) { this.g.player.damage(18, this.chest); this.g.player.vel.add(toP.setLength(9)).add(new THREE.Vector3(0, 5, 0)); }
          this.mode = 'recover'; this.mt = 0; this.cooldown = rnd(1.2, 2);
        }
        return;
      }
    }
    if (delta.lengthSq() > 0) this.move(delta);
    this.animLegs(dt, action, progress);
  }
  onWarp() { this.motor.reset(); }
  private landing = (fp: THREE.Vector3) => {
    audio.play('bulwark_stomp', { pos: fp, volume: 0.35 * this.scale });
    for (let k = 0; k < 5; k++) this.g.fx.smoke.spawn(fp.clone().add(new THREE.Vector3(rnd(-0.2, 0.2), 0.05, rnd(-0.2, 0.2))), new THREE.Vector3(rnd(-0.8, 0.8), rnd(0.1, 0.4), rnd(-0.8, 0.8)), new THREE.Color(0.35, 0.36, 0.38), 0.25 * this.scale, rnd(0.5, 0.9), 0, 1.5, 1, 0.22);
    if (this.scale > 1.2) this.g.fx.addTrauma(0.05);
  };
  animLegs(dt: number, action: BipedAction = 'walk', progress = 0) {
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    this.motor.pose(dt, this.pos, this.yaw, action, progress, this.hitFlash, this.landing);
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
/** where its laser leaves the hull, just clear of the glass */
const LENS = new THREE.Vector3(0, 0.25, -0.86), LASER_RED = new THREE.Color(1, 0.12, 0.14);
export class Strider extends Enemy {
  /** In open arenas the deck guns must show their lens until the player has had fair warning. */
  visibleLock = 0;
  private exposed(from: THREE.Vector3, eye: THREE.Vector3) {
    const { camera, player, physics } = this.g;
    const local = from.clone().sub(eye).applyAxisAngle(new THREE.Vector3(0, 1, 0), -player.yaw).applyAxisAngle(new THREE.Vector3(1, 0, 0), -player.pitch);
    const height = -local.z * Math.tan(camera.fov * Math.PI / 360) * 0.85;
    return Math.abs(local.y) < height && Math.abs(local.x) < height * camera.aspect && physics.los(eye, from);
  }
  type = 'strider' as const; radius = 0.55; halfH = 0.5; centerY = 1.8;
  legs: { hip: THREE.Object3D; upper: THREE.Object3D; lower: THREE.Object3D; knee: THREE.Mesh; foot: THREE.Vector3; angle: number }[] = [];
  hull: THREE.Group; laser = new Laser(); aim = new THREE.Vector3(); phase: 'roam' | 'anchor' | 'paint' | 'fire' | 'cool' = 'roam'; pt = 0;
  constructor(g: Game) {
    super(g, 90, ROBOT_SKINS.strider.materials().paint, ROBOT_SKINS.strider.materials().frame);
    const rig = ROBOT_SKINS.strider.build(this.root, this.rm);
    this.hull = rig.hull;
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), this.eyeMat); lens.position.set(0, 0.25, -0.76); this.hull.add(lens);
    for (const l of rig.legs) this.legs.push({ ...l, foot: new THREE.Vector3() });
    g.scene.add(this.laser.root);
  }
  spawn(p: THREE.Vector3) { super.spawn(p); this.onWarp(); }
  /** The lens in the world. Never ask the lens's own mesh: spawn() melts it into the robot's skin, and what is left of it
   *  sits at the world's origin. For weeks every shot was fired there, seen by nobody and hitting nothing. */
  private muzzle() { return this.hull.localToWorld(LENS.clone()); }
  /** drop the attack: nothing of the beam may stay hanging in the air */
  private lower(phase: 'roam' | 'cool') { this.laser.off(); this.phase = phase; this.pt = 0; this.releaseToken(); }
  standDown() { super.standDown(); this.lower('roam'); }
  onWarp() {
    this.lower('roam');
    this.lastPos.copy(this.pos); this.lastYaw = this.yaw; this.stepping = null;
    for (const l of this.legs) {
      const a = l.angle + this.yaw;
      l.foot.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(T.motion.strider.reach).add(this.pos);
      this.plant(l.foot);
    }
  }
  // The capsule ends 75 cm above the root. Sample at touchdown, never chase the floor in stance.
  private plant(point: THREE.Vector3) {
    const deck = this.pos.y + this.centerY - this.radius - this.halfH;
    const hit = this.g.physics.ray(this.footHome.copy(point).setY(deck + 0.46), _down, 1.36, Q_WORLD, this.collider);
    point.y = hit?.point.y ?? deck;
  }
  destroy() { super.destroy(); this.laser.root.removeFromParent(); }
  onFreeze() { this.lower('cool'); }
  idle(dt: number) { this.ik(dt); }
  stride(dt: number) { this.ik(dt); }
  think(dt: number) {
    const pl = this.g.player.eye();
    this.pt += dt;
    this.laser.update(dt);
    let delta = new THREE.Vector3(0, -9 * dt, 0);
    const toP = new THREE.Vector3(pl.x - this.pos.x, 0, pl.z - this.pos.z);
    const dist = toP.length();
    this.faceToward(pl, 1.8, dt);
    if (!this.alerted) { this.move(delta); this.ik(dt); return; }

    switch (this.phase) {
      case 'roam': {
        // A sniper holds its range, but not from a hole: stood well below you (the bottom of a sunken floor, under the
        // coolant) it has no shot worth keeping, so it climbs out toward you. A straggler holding its wave open comes too.
        const press = this.hunting || this.g.player.pos.y - this.pos.y > 2.2;
        const want = press ? (dist > 7 ? 1 : 0) : dist < 10 ? -1 : dist > 22 ? 1 : 0, sp = press ? 3.4 : 2.4;
        delta.addScaledVector(this.steerRound(toP.normalize().multiplyScalar(want), Math.abs(want) * sp, dt, want > 0), Math.abs(want) * sp * dt);
        delta.addScaledVector(new THREE.Vector3(-toP.z, 0, toP.x), Math.sin(this.g.time.now * 0.4 + this.id) * (press ? 0.6 : 1.6) * dt);
        if (this.pt > 1.2 && this.canSee() && (!this.visibleLock || this.exposed(this.muzzle(), pl)) && this.wantToken()) { this.phase = 'anchor'; this.pt = 0; audio.play('bulwark_stomp', { pos: this.pos, pitch: 1.6, volume: 0.6 }); this.aim.copy(pl).add(new THREE.Vector3(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2))); }
        break;
      }
      case 'anchor':
        if (this.visibleLock && !this.exposed(this.muzzle(), pl)) { this.lower('roam'); break; }
        if (this.pt > 0.45) { this.phase = 'paint'; this.pt = 0; audio.play('strider_laser', { pos: this.chest }); } break;
      case 'paint': {
        // the telegraph: a visible laser that lags behind the player, then holds its aim until discharge
        if (this.pt < 0.85) this.aim.lerp(pl.clone().add(new THREE.Vector3(0, -0.2, 0)), Math.min(1, dt * 3.2));
        this.move(delta); this.ik(dt);
        const from = this.muzzle(), dir = this.aim.clone().sub(from).normalize(), locked = this.pt > 0.85, charge = Math.min(1, this.pt / 0.85);
        if (this.visibleLock && this.pt - dt < T.combat.beamWarning && !this.exposed(from, pl)) { this.lower('roam'); return; }
        const hit = this.g.physics.ray(from, dir, 80, Q_SHOT_ENEMY, this.collider);
        const end = hit ? hit.point : from.clone().addScaledVector(dir, 80);
        this.laser.paint(from, end, charge, locked, dt);
        if (!locked && Math.random() < dt * (20 + charge * 50)) { // light drawn in out of the air
          const off = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).setLength(rnd(0.4, 0.8));
          this.g.fx.glow.spawn(off.clone().add(from), off.multiplyScalar(-3.2), LASER_RED, rnd(0.012, 0.035), 0.3);
        }
        if (hit && Math.random() < dt * 22 && this.g.physics.owners.get(hit.collider.handle) !== this.g.player) this.g.fx.sparkBurst(hit.point, hit.normal, 2, 0xff5040, 3); // it scorches what it rests on
        if (this.pt >= (this.visibleLock || 1)) { this.phase = 'fire'; this.pt = 0; this.fire(from, dir); }
        return;
      }
      case 'fire': if (this.pt > 0.15) { this.phase = 'cool'; this.pt = 0; this.releaseToken(); } break;
      case 'cool': if (this.pt > 2.0) { this.phase = 'roam'; this.pt = 0; } break;
    }
    this.move(delta);
    this.ik(dt);
  }
  fire(from: THREE.Vector3, dir: THREE.Vector3) {
    const hit = this.g.physics.ray(from, dir, 80, Q_SHOT_ENEMY, this.collider);
    const end = hit ? hit.point : from.clone().addScaledVector(dir, 80);
    this.laser.fire(from, end);
    audio.play('strider_fire', { pos: from });
    this.g.fx.flash(from, 0xff4050, 60, 10, 0.15);
    // embers shaken off all along it, more of them than you can count and none in your face
    const run = from.distanceTo(end), eye = this.g.player.eye(), at = new THREE.Vector3();
    for (let i = Math.min(70, Math.round(run * 3)); i-- > 0;) {
      at.copy(from).addScaledVector(dir, Math.random() * run);
      if (at.distanceToSquared(eye) > 2) this.g.fx.glow.spawn(at, new THREE.Vector3(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).addScaledVector(dir, rnd(0, 3)), LASER_RED, rnd(0.008, 0.026), rnd(0.35, 1), 0.6, 2.5);
    }
    if (hit) {
      const owner = this.g.physics.owners.get(hit.collider.handle);
      if (owner === this.g.player) this.g.player.damage(22, from);
      else this.g.fx.impact(hit.point, hit.normal, 0xff4050, true);
    }
    // the beam also passes close to the player? A graze burns, a near miss rattles you
    const toP = eye.sub(from), along = toP.dot(dir);
    if (along <= 0 || along >= (hit ? hit.dist : 80) || (hit && this.g.physics.owners.get(hit.collider.handle) === this.g.player)) return;
    const miss = toP.addScaledVector(dir, -along).length();
    if (!this.visibleLock && miss < 0.55) this.g.player.damage(22, from);
    else if (miss < 3.5) this.g.fx.addTrauma(0.28 * (1 - miss / 3.5));
  }
  /**
   * Legs step, they don't slide: a foot stays planted until its body has moved it too far from home, then it lifts in
   * an arc and plants a little ahead of where the body is going. One foot in the air at a time (a tripod keeps its
   * balance), unless the body has run far ahead.
   */
  private stepping: { leg: number; t: number; duration: number } | null = null;
  private lastPos = new THREE.Vector3();
  private lastYaw = 0;
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();
  private footHome = new THREE.Vector3();
  private toe = new THREE.Vector3();
  private direction = new THREE.Vector3();
  private velocity = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);
  ik(dt: number) {
    const k = T.motion.strider, inv = 1 / Math.max(dt, 0.001);
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    const vel = this.velocity.subVectors(this.pos, this.lastPos).setY(0).multiplyScalar(inv);
    const turn = Math.atan2(Math.sin(this.yaw - this.lastYaw), Math.cos(this.yaw - this.lastYaw)) * inv;
    this.lastPos.copy(this.pos); this.lastYaw = this.yaw;
    const duration = k.step / Math.max(1, (vel.length() + k.reach * Math.abs(turn)) / 2.45);
    let worst = -1, error = 0.49;
    for (let i = 0; i < this.legs.length; i++) {
      const l = this.legs[i], a = l.angle + this.yaw;
      const home = this.footHome.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(k.reach).add(this.pos);
      const d = Math.hypot(l.foot.x - home.x, l.foot.z - home.z);
      if (d > 2.6 || Math.abs(l.foot.y - (this.pos.y + this.centerY - this.radius - this.halfH)) > 1.1) { l.foot.copy(home); this.plant(l.foot); }
      else if (d > error) { worst = i; error = d; }
    }
    if (!this.stepping && worst >= 0) {
      const leg = this.legs[worst], a = leg.angle + this.yaw + turn * duration * 1.8;
      this.from.copy(leg.foot);
      this.to.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(k.reach)
        .add(this.pos).addScaledVector(vel, duration * 1.8);
      this.plant(this.to);
      this.stepping = { leg: worst, t: 0, duration };
    }
    let shift = 0, angle = 0;
    if (this.stepping) {
      const st = this.stepping, l = this.legs[st.leg];
      const t = st.t = Math.min(1, st.t + dt / st.duration);
      angle = l.angle; shift = -k.transfer * Math.sin(t * Math.PI);
      l.foot.lerpVectors(this.from, this.to, THREE.MathUtils.smoothstep(t, 0.09, 0.97));
      l.foot.y += Math.sin(t * Math.PI) * k.lift;
      if (t === 1) { this.stepping = null; audio.play('bulwark_stomp', { pos: l.foot, volume: 0.18, pitch: 1.9 }); }
    }
    const brace = this.phase === 'anchor' ? THREE.MathUtils.smoothstep(this.pt, 0, 0.4)
      : this.phase === 'cool' ? Math.exp(-this.pt * 4) : this.phase === 'roam' ? 0 : 1;
    const recoilTime = this.phase === 'fire' ? this.pt : this.phase === 'cool' ? 0.15 + this.pt : 0;
    const kick = k.kick * Math.sin(20 * recoilTime) * Math.exp(-8 * recoilTime);
    const hull = this.hull;
    hull.position.set(shift * Math.sin(angle), 2 - 0.35 * brace - 0.35 * shift, shift * Math.cos(angle) + kick);
    hull.rotation.z = -hull.position.x * 0.52;
    hull.rotation.x = kick + 0.4 * shift * Math.cos(angle);
    hull.updateMatrix();
    // Solve in root space from the actual tilted sockets. No per-link scene traversal.
    for (const l of this.legs) {
      const hip = l.hip.position.set(Math.sin(l.angle) * 0.45, -0.2, Math.cos(l.angle) * 0.45).applyMatrix4(hull.matrix);
      const toe = this.toe.copy(l.foot).sub(this.pos).applyAxisAngle(this.up, -this.yaw);
      const mid = l.knee.position.lerpVectors(hip, toe, 0.5);
      mid.x += Math.sin(l.angle) * 0.5; mid.z += Math.cos(l.angle) * 0.5; mid.y += 0.7;
      this.place(l.upper, hip, mid); this.place(l.lower, mid, toe);
    }
  }
  private place(link: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
    const dir = this.direction.subVectors(b, a);
    link.position.copy(a);
    link.scale.y = dir.length() / link.userData.len;
    link.quaternion.setFromUnitVectors(this.up, dir.normalize());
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
      this.eyeMat.emissive.copy(Math.sin(this.slamWind * 30) > 0 ? ALARM : ENGAGED);
      this.move(new THREE.Vector3(0, -9 * dt, 0));
      this.animLegs(dt, 'slam', this.slamWind / 0.8);
      if (this.slamWind > 0.8) {
        this.slamWind = -1; this.cooldown = 1.5;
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
