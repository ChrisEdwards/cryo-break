// THE POLLINATORS: a clump of palm-sized drones that flies as one animal. It mills round you, gathers into a spinning ring
// that faces you (the telegraph), then pours at the spot you were standing on. Each sting is small. They want room and
// time: one good blast ruins a clump, one bolt drops one drone, and coolant brings the lot down like hail.
// The flying is in flock.ts. Every clump in the level is drawn by one PollenRenderer, in four draw calls.
import * as THREE from 'three';
import { audio } from '../audio';
import { frostify } from '../render/materials';
import { localFrost } from '../render/materials/frost-front';
import { ROBOT_SKINS } from '../render/robot-skins';
import { pollinatorLights, pollinatorRotors } from '../render/robots-hydro';
import { T } from '../tuning';
import { attitude, flock, makeDrone, move, ringSlot, tumble, type Drone, type FlockField } from './flock';
import { Enemy, type DamageInfo, type HitPart } from './enemies';
import type { Game } from './game';
import { Q_ROBOT_WAY, Q_WORLD } from './physics';

type V = THREE.Vector3;
const K = T.pollinators;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const POLLEN = new THREE.Color(0xffc23a), CALM = new THREE.Color(0xd8ff6a), HOT = new THREE.Color(0xfff0c8), ICE = new THREE.Color(0x7fd8ff);
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Color(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
/** drawn a little over life size: at ten metres they must still read as machines */
const SCALE = 1.2;
/** m from its middle to its guards */
const GUARD = 0.1;
const _in = new THREE.Vector3(), _at = new THREE.Vector3();

export class Pollinators extends Enemy {
  type = 'pollinator' as const;
  radius = 0.42; halfH = 0; centerY = 0; flying = true;
  looseParts = true;
  drones: Drone[] = [];
  mode: 'roost' | 'mill' | 'gather' | 'dive' = 'mill';
  /** stay inside this box (a room with water or glass it shouldn't cross) */
  bounds?: THREE.Box3;

  private t = 0; private phase = rnd(0, 6.28); private way = Math.random() < 0.5 ? -1 : 1;
  private field: FlockField;
  private hits: HitPart[] = [];
  private ringAt = new THREE.Vector3(); private ringTurn = 0; private stings = 0; private hum = 0; private climb = 0;
  private wasFrozen = false;

  constructor(g: Game, size: number = K.size) {
    const skin = ROBOT_SKINS.pollinator.materials();
    super(g, size * K.droneHp, skin.paint, skin.frame);
    this.threat = 0.35; this.dropValue = 2.2;
    this.field = {
      centre: this.pos, drift: this.vel, axis: new THREE.Vector3(0, 1, 0), radius: 0.72, swirl: 4.1 * this.way,
      solid: (from, dir, reach) => { const h = g.physics.ray(from, dir, reach, Q_WORLD); return h ? { d: from.distanceTo(h.point), n: h.normal } : null; },
    };
    for (let i = 0; i < size; i++) this.drones.push(makeDrone(new THREE.Vector3()));
    pollenRenderer(g);
  }
  spawn(p: V) {
    super.spawn(p);
    this.collider.setSensor(true); this.collider.setCollisionGroups(0);
    this.g.physics.owners.delete(this.collider.handle);
    this.scatter();
  }
  private scatter() {
    this.drones.forEach((b, i) => {
      const a = (i / this.drones.length) * Math.PI * 2;
      b.p.set(this.pos.x + Math.cos(a) * 0.8, this.pos.y + rnd(-0.2, 0.2), this.pos.z + Math.sin(a) * 0.8);
      b.v.set(-Math.sin(a) * 4, 0, Math.cos(a) * 4);
      b.mode = 'fly'; b.rest = false; b.frost = 0;
      this.within(b, this.pos);
    });
    this.list();
  }
  /** Nothing takes a drone through a wall: its place on the ring, a shove or a fall ends where its guards touch. One that got to
   *  the far side stayed there, out of reach, and the nursery's door never opened. */
  private within(b: Drone, from: V) {
    const way = _in.copy(b.p).sub(from), far = way.length();
    if (far < 1e-5) return;
    const hit = this.g.physics.ray(from, way.divideScalar(far), far + GUARD, Q_WORLD);
    if (!hit || b.mode === 'fall' && hit.normal.y > 0.7) return; // `tumble` lands it: held off the floor here, 1 frozen clump in 16 kept a drone hanging 3 cm up
    b.p.copy(from).addScaledVector(way, Math.max(0, hit.dist - GUARD));
    const into = b.v.dot(hit.normal);
    if (into < 0) b.v.addScaledVector(hit.normal, -into);
  }
  /** All of it somewhere else, at once: for a clump that has got out of the room it belongs to (a door shut behind it) */
  recall(at: V) { this.leg = this.round = this.dodge = null; this.trail.length = 0; this.releaseToken(); this.mode = 'mill'; this.t = 0; this.settle(at); this.scatter(); }
  onWarp() { this.mode = 'mill'; this.t = 0; this.scatter(); }
  /** settle on these spots until woken: machines asleep where they were left */
  roost(spots: V[], yaw = 0) {
    this.mode = 'roost'; this.hold = true;
    this.drones.length = Math.min(this.drones.length, spots.length);
    const middle = spots.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(spots.length);
    this.pos.copy(middle).y += 0.9;
    this.vel.setScalar(0);
    this.body.setTranslation(this.pos, true); this.body.setNextKinematicTranslation(this.pos);
    this.drones.forEach((b, i) => {
      b.mode = 'perch'; b.p.copy(spots[i]!); b.p.y += 0.075 * SCALE; b.v.setScalar(0);
      b.q.setFromAxisAngle(_v.set(0, 1, 0), yaw + rnd(-0.5, 0.5));
    });
    this.list();
    this.hp = this.live * K.droneHp;
    this.maxHp = this.drones.length * K.droneHp;
  }
  get roosting() { return this.mode === 'roost'; }
  /** they lift off one after another, outward from the first to stir */
  wake() {
    if (this.mode !== 'roost' || this.dead) return;
    const first = this.drones.reduce((a, b) => (a.p.distanceToSquared(this.g.player.pos) < b.p.distanceToSquared(this.g.player.pos) ? a : b));
    for (const b of this.drones) { b.wait = first.p.distanceTo(b.p) * 0.42 + rnd(0, 0.08); b.t = 0; }
    this.mode = 'mill'; this.t = 0; this.hold = false; this.cooldown = rnd(2.2, 3); this.alerted = true;
    audio.play('swarm_wake', { follow: this.mid });
  }

  // ------------------------------------------------------------------ what can be hit
  get parts() { return this.hits; }
  private list() {
    this.hits.length = 0;
    for (const b of this.drones) if (b.alive) this.hits.push({ c: b.p, r: K.radius });
  }
  get live() { return this.hits.length; }
  /** the drone nearest the middle: markers, blasts and sounds need somewhere that is really there */
  get chest() {
    let best: Drone | null = null, least = Infinity;
    for (const b of this.drones) if (b.alive) { const d = b.p.distanceToSquared(this.pos); if (d < least) { least = d; best = b; } }
    return (best?.p ?? this.pos).clone();
  }
  sightPoints() { return this.drones.filter((b, i) => b.alive && i % 3 === 0).map((b) => b.p.clone()).concat(this.chest); }

  /** who a hit takes */
  private struck(d: DamageInfo): Drone[] {
    const live = this.drones.filter((b) => b.alive);
    const gap = (b: Drone) => b.p.distanceTo(d.point);
    if (d.kind === 'lance') return live.filter((b) => { _v.copy(b.p).sub(d.point); const s = _v.dot(d.dir); return s > -0.6 && _v.addScaledVector(d.dir, -s).length() < 0.42; });
    // a blast is strongest at its middle, and these are made of nothing: it takes a wide bite
    if (d.kind === 'blast') { const reach = 0.7 + d.amount / 24; return live.filter((b) => gap(b) < reach); }
    if (d.kind === 'melee' || d.kind === 'charged') return live.filter((b) => gap(b) < K.swat * (d.kind === 'charged' ? 1.5 : 1));
    const first = live.sort((a, b) => gap(a) - gap(b))[0];
    return first ? live.filter((b) => b === first || (d.kind === 'bolt' && b.p.distanceTo(first.p) < K.splash)).slice(0, 2) : [];
  }
  damage(d: DamageInfo) {
    if (this.dead) return;
    if (this.mode === 'roost') this.wake();
    this.alert();
    if (this.frozen > 0 && d.amount >= T.combat.shatterMinDamage) { this.g.cryoBreak(this, d); return; }
    const gone = this.struck(d);
    if (!gone.length) return;
    this.g.hud.hitmarker('hit');
    const left = this.live - gone.length;
    this.hp = left * K.droneHp;
    if (left <= K.least) { this.hp = 0; this.finish(d); return; }
    for (const b of gone) this.pop(b, d);
    // the hole it leaves: its neighbours scatter from it
    for (const b of this.drones) if (b.alive && b.mode !== 'fall') { _v.copy(b.p).sub(d.point); const k = 1 - _v.length() / 1.6; if (k > 0) b.v.addScaledVector(_v.normalize(), 7 * k).addScaledVector(d.dir, 3 * k); }
    this.list();
  }
  private pop(b: Drone, d: DamageInfo, iced = this.frozen > 0) {
    const g = this.g;
    b.alive = false;
    if (iced) {
      g.fx.shards(b.p, 5, g.fx.iceMat, 0.07, 6, 0.2);
      for (let k = 0; k < 4; k++) g.fx.glow.spawn(b.p, _v.set(rnd(-2, 2), rnd(0.5, 3), rnd(-2, 2)), ICE, rnd(0.04, 0.1), rnd(0.3, 0.7), 3, 1);
    } else {
      g.fx.sparkBurst(b.p, d.dir.clone().negate(), 9, 0xffc060, 6);
      g.fx.shards(b.p, 3, CHIP, 0.05, 5, 0.12);
      // its hopper bursts: a puff of lit pollen hangs where it was
      for (let k = 0; k < 9; k++) g.fx.glow.spawn(b.p, _v.set(rnd(-1.2, 1.2), rnd(-0.2, 1.4), rnd(-1.2, 1.2)).addScaledVector(d.dir, 1.2), POLLEN, rnd(0.03, 0.09), rnd(0.6, 1.5), 0.35, 2.4);
    }
    audio.play(iced ? 'hail_tick' : 'drone_pop', { pos: b.p, pitch: rnd(0.9, 1.15) });
  }
  shatter(d: DamageInfo, cryo: boolean) {
    // the first goes at the blow, and the rest in a crackle spreading away from it
    const left = this.drones.filter((b) => b.alive).sort((a, b) => a.p.distanceToSquared(d.point) - b.p.distanceToSquared(d.point));
    left.forEach((b, i) => {
      if (i < 3) this.pop(b, d, cryo);
      else { b.alive = false; const p = { ...b, alive: true }; pollenRenderer(this.g).loose.push(p); this.g.after(i * 0.028, () => { if (p.alive) this.pop(p, d, cryo); }); }
    });
    this.list();
    return true;
  }
  modifyDamage(d: DamageInfo) { return d.amount; }

  // ------------------------------------------------------------------ frost
  onFreeze() {
    if (this.mode === 'roost') this.mode = 'mill';
    if (this.mode !== 'mill') { this.mode = 'mill'; this.t = 0; }
    for (const b of this.drones) if (b.alive) { b.mode = 'fall'; b.wait = rnd(0, 0.16); b.rest = false; b.stung = true; b.spin.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); }
    this.wasFrozen = true;
  }
  private apart = 0;
  private settle(at: V, up = 0) {
    this.pos.copy(at).y += up;
    this.body.setTranslation(this.pos, true); this.body.setNextKinematicTranslation(this.pos);
    this.vel.setScalar(0);
  }
  private thaw() {
    this.wasFrozen = false;
    // lift the middle back over them, clear of the floor
    const c = this.chest, roof = this.g.physics.ray(c, UP, 0.9 + this.radius, Q_WORLD); this.settle(c, roof ? Math.max(0, roof.dist - this.radius) : 0.9);
    for (const b of this.drones) if (b.alive) { b.mode = 'perch'; b.wait = rnd(0.05, 0.5); b.t = 0; }
    this.cooldown = rnd(1.6, 2.4);
    audio.play('swarm_wake', { pos: c, volume: 0.7 });
  }
  standDown() { super.standDown(); if (this.mode === 'gather' || this.mode === 'dive') this.regroup(); }
  private regroup() {
    this.mode = 'mill'; this.t = 0; this.releaseToken();
    this.cooldown = rnd(K.cooldown[0]!, K.cooldown[1]!);
    for (const b of this.drones) if (b.mode === 'ring' || b.mode === 'dive') { b.mode = 'fly'; b.t = 0; }
  }

  // ------------------------------------------------------------------ the clump's mind
  move(delta: V) {
    if (this.frozen > 0) return { moved: new THREE.Vector3(), grounded: true };
    return super.move(delta);
  }
  update(dt: number, ceasefire = false) {
    super.update(dt, ceasefire);
    if (this.dead) return;
    if (this.wasFrozen && this.frozen <= 0) this.thaw();
    if (this.egress || this.stowed || ceasefire) this.vel.multiplyScalar(this.egress ? 1 : 0.9);
    this.fly(dt);
    this.list();
  }
  /** Out of sight of you, over the top isn't always a way: find somewhere close by, in a clear line, that can see you, and
   *  go there first. True while it's on its way. */
  private blind = 0; private round: V | null = null;
  private lookRound(sees: boolean, chest: V, dt: number) {
    if (sees) { this.blind = 0; this.round = null; return false; }
    this.blind += dt;
    if (this.follow(chest, dt)) return true;
    if (this.round && (this.pos.distanceToSquared(this.round) < 0.8 || this.blind > 4)) { this.round = null; this.blind = 1; }
    if (this.round || this.blind < 1.4) return this.round !== null;
    let best = Infinity;
    for (let i = 0; i < 6; i++) {
      const to = new THREE.Vector3(rnd(-1, 1), rnd(-0.6, 0.8), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 13)).add(this.pos);
      if (to.y > chest.y + 5 || (this.bounds && !this.bounds.containsPoint(to))) continue;
      const far = to.distanceTo(chest) + to.distanceTo(this.pos);
      if (far < best && this.clear(this.pos, to) && this.clear(to, chest)) { best = far; this.round = to; this.blind = 1.4; }
    }
    return this.round !== null;
  }
  /** Where you have been since it last saw you, from where it was then. Anywhere you could walk, it can fly: so however well
   *  you hide, it comes. It cuts across to the newest place it has a clear line to. */
  private trail: V[] = []; private lost = 0; private scan = 0; private leg: V | null = null; private stuck = 0;
  private track(sees: boolean, chest: V, dt: number) {
    if (sees) { this.trail = [this.pos.clone()]; this.leg = null; this.lost = 0; }
    else this.lost += dt;
    if (!((this.trail.at(-1)?.distanceToSquared(chest) ?? Infinity) <= K.crumb ** 2)) this.trail.push(chest.clone());
    if (this.trail.length > K.trail) this.trail.splice(1, 1);
  }
  /** Whether the clump would get along a line. Sight won't do: you can see through a guard rail, and nothing flies through one. */
  private clear(a: V, b: V) { return this.g.physics.ballClear(a, b, this.radius, Q_ROBOT_WAY); }
  private follow(chest: V, dt: number) {
    if (this.lost < K.lost) return false;
    this.stuck = this.vel.lengthSq() < 1 ? this.stuck + dt : 0;
    if (this.leg && (this.pos.distanceToSquared(this.leg) < 0.5 || this.stuck > 1)) { this.trail.splice(0, this.trail.indexOf(this.leg) + 1); this.leg = null; this.stuck = 0; }
    // Newest first, two a frame, back as far as the one it is making for.
    const oldest = this.leg ? this.trail.indexOf(this.leg) + 1 : 0;
    for (let i = 0; i < 2; i++) {
      if (this.scan < oldest || this.scan >= this.trail.length) this.scan = this.trail.length - 1;
      const at = this.trail[this.scan--];
      if (at && at !== this.leg && this.clear(this.pos, at)) { this.leg = at; this.scan = -1; break; }
    }
    if (!this.leg && this.lost > K.lost * 3) this.scout(chest);
    if (!this.leg) return false;
    this.round = this.leg;
    return true;
  }
  /** It never saw you, or you came by a way it can't: feel out from you, a few guesses a frame, until one is in its sight. */
  private web: { at: V; from: number }[] = [];
  private scout(chest: V) {
    const web = this.web;
    if (!web.length || web.length > 240 || web[0]!.at.distanceToSquared(chest) > 9) { web.length = 0; web.push({ at: chest.clone(), from: -1 }); }
    for (let i = 0; i < 4; i++) {
      const from = Math.floor(Math.random() * web.length), start = web[from]!.at;
      const at = new THREE.Vector3(rnd(-1, 1), rnd(-0.6, 0.6), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 11)).add(start);
      if ((this.bounds && !this.bounds.containsPoint(at)) || !this.clear(start, at)) continue;
      web.push({ at, from });
      if (!this.clear(at, this.pos)) continue;
      this.trail = [];
      for (let k = web.length - 1; k >= 0; k = web[k]!.from) this.trail.push(web[k]!.at);
      web.length = 0; this.scan = -1;
      return;
    }
  }
  /** Up against a rail it can see you through: back off to one side, then come on again. True while it does. */
  private jammed = false; private mark = new THREE.Vector3(); private marked = 0; private dodge: V | null = null; private dodging = 0;
  private sidestep(dt: number) {
    if (this.dodge) {
      if ((this.dodging -= dt) > 0 && this.pos.distanceToSquared(this.dodge) > 0.5) return true;
      this.dodge = null;
    }
    if (!this.jammed || this.mode !== 'mill') return false;
    this.jammed = false;
    const into = this.vel.clone().normalize();
    for (let i = 0; i < 6 && !this.dodge; i++) {
      const way = new THREE.Vector3(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize(), to = way.clone().multiplyScalar(rnd(2.5, 6)).add(this.pos);
      if (way.dot(into) < 0.4 && !(this.bounds && !this.bounds.containsPoint(to)) && this.clear(this.pos, to)) { this.dodge = to; this.dodging = 1.4; }
    }
    // Nowhere to go: its middle has sunk into something, and nothing walks out of that (Physics.freeSpot). The drones are all
    // that shows, so it slips to the nearest air.
    for (let i = 0; i < 12 && !this.dodge; i++) {
      const to = new THREE.Vector3(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize().multiplyScalar(0.4 + i * 0.18).add(this.pos);
      if (this.clear(to, to.clone().setY(to.y + 0.01)) && this.g.physics.los(this.pos, to)) { this.settle(to); break; }
    }
    return this.dodge !== null;
  }
  think(dt: number) {
    this.t += dt; this.cooldown -= dt; this.stagger = Math.max(0, this.stagger - dt);
    if (this.mode === 'roost') return;
    const pl = this.g.player, chest = _w.copy(pl.pos).setY(pl.pos.y + 1.15).clone();
    const sees = this.canSee(), dist = this.pos.distanceTo(chest);
    // It can sting from here, or fly straight at you. Seeing you through a railing is neither.
    const open = sees && (dist < K.diveRange * 0.8 || this.clear(this.pos, chest));
    if (this.alerted) this.track(open, chest, dt);
    this.climb = clamp(this.climb + (sees ? -1.5 : 0.9) * dt, 0, 2.4); // no line to you: go up and over
    // the middle circles you, sinking and rising, and never hangs still
    const want = _v;
    if (!this.alerted) want.set(Math.sin(this.g.time.now * 0.6 + this.phase) * 0.6, Math.sin(this.g.time.now * 0.9 + this.phase) * 0.25, Math.cos(this.g.time.now * 0.5 + this.phase) * 0.6);
    else {
      const a = Math.atan2(this.pos.z - pl.pos.z, this.pos.x - pl.pos.x) + this.way * 0.75;
      const r = this.hunting ? K.orbit * 0.7 : K.orbit;
      want.set(pl.pos.x + Math.cos(a) * r, pl.pos.y + K.height + 0.55 * Math.sin(this.g.time.now * 1.1 + this.phase) + this.climb, pl.pos.z + Math.sin(a) * r).sub(this.pos).multiplyScalar(1.6);
      if (this.mode !== 'mill') want.multiplyScalar(this.mode === 'gather' ? 0.12 : 0.4);
      else if (this.lookRound(open, chest, dt)) want.copy(this.round!).sub(this.pos).normalize().multiplyScalar(this.leg ? K.chaseSpeed : K.centreSpeed);
    }
    for (const e of this.g.enemies) if (e !== this as Enemy && e.type === 'pollinator' && !e.dead) { const d = e.pos.distanceTo(this.pos); if (d < 3 && d > 0.01) want.addScaledVector(_w.copy(this.pos).sub(e.pos).normalize(), (3 - d) * 2.4); }
    if (this.bounds && !this.bounds.containsPoint(this.pos)) want.add(this.bounds.clampPoint(this.pos, _w).sub(this.pos).multiplyScalar(5));
    if (this.sidestep(dt)) want.copy(this.dodge!).sub(this.pos).normalize().multiplyScalar(K.centreSpeed);
    want.clampLength(0, this.leg ? K.chaseSpeed : this.alerted ? K.centreSpeed : 0.8);
    // The middle is a thought; the drones are what flies. It waits for them round a corner, and goes back if they are caught.
    const near = this.chest, behind = near.distanceTo(this.pos);
    if (this.alerted && this.mode === 'mill') {
      want.multiplyScalar(1 - smooth(behind, 1.3, 3));
      this.apart = behind > 2.4 ? this.apart + dt : 0;
      if (this.apart > 0.8) { this.apart = 0; this.leg = this.round = this.dodge = null; this.settle(near); } // and thinks again from there
    }
    this.vel.lerp(want, ease(2.6, dt));
    const { moved } = this.move(this.vel.clone().multiplyScalar(dt));
    if (this.alerted && moved.length() < this.vel.length() * dt * 0.3 && this.mode === 'mill') this.way = Math.random() < dt * 2 ? -this.way : this.way;
    // Ground gained, not steps taken: against a rail it shudders on the spot.
    if ((this.marked += dt) > 0.8 || !this.alerted) {
      this.jammed = this.alerted && this.mode === 'mill' && this.vel.lengthSq() > 2 && this.mark.distanceTo(this.pos) < 0.4;
      this.mark.copy(this.pos); this.marked = 0;
    }
    this.yaw = Math.atan2(this.pos.x - chest.x, this.pos.z - chest.z);

    if (this.mode === 'mill') {
      if (this.alerted && this.cooldown <= 0 && sees && dist < K.diveRange && this.t > K.regroup && this.wantToken()) this.gather();
    } else if (this.mode === 'gather') {
      this.ringTurn += dt * (4 + 20 * smooth(this.t, 0, K.gather)) * this.way;
      if (this.t >= K.gather) this.dive(chest);
    } else if (this.t > K.diveTime + this.live * K.diveGap || !this.drones.some((b) => b.alive && b.mode !== 'fly')) this.regroup();
  }
  private gather() {
    this.mode = 'gather'; this.t = 0; this.ringTurn = rnd(0, 6);
    this.ringAt.copy(this.pos);
    let i = 0;
    for (const b of this.drones) if (b.alive && b.mode === 'fly') { b.mode = 'ring'; b.t = 0; b.wait = 0.012 * i++; }
    audio.play('swarm_gather', { follow: this.mid });
  }
  private dive(chest: V) {
    this.mode = 'dive'; this.t = 0; this.stings = 0;
    // where you were, with a touch of lead: keep moving and turn, and the stream goes by
    const aim = chest.clone().addScaledVector(_v.copy(this.g.player.vel).setY(0), 0.14);
    let i = 0;
    for (const b of this.drones) if (b.alive && b.mode === 'ring') {
      b.mode = 'dive'; b.t = 0; b.wait = i++ * K.diveGap; b.stung = false; b.rest = false;
      b.target.copy(aim).add(_v.set(rnd(-0.3, 0.3), rnd(-0.45, 0.35), rnd(-0.3, 0.3)));
    }
    this.g.fx.flash(this.pos.clone(), 0xffc860, 40, 9, 0.16);
    audio.play('swarm_dive', { follow: this.mid });
  }

  // ------------------------------------------------------------------ every drone, every frame
  private fly(dt: number) {
    const g = this.g, now = g.time.now, pl = g.player, f = this.field, frozen = this.frozen > 0;
    // the swirl's axis wanders, so the ring of them tips, folds through itself and opens again
    const a = now * 0.55 + this.phase;
    f.axis.set(Math.sin(a) * 0.75, 1, Math.cos(a * 1.3) * 0.75).normalize();
    f.radius = (this.egress ? 0.55 : 0.72 + 0.2 * Math.sin(now * 0.8 + this.phase)) * Math.sqrt(Math.max(this.live, 5) / K.size);
    const eye = pl.eye(), close = this.pos.distanceToSquared(eye) < 500;
    flock(this.drones, f, dt);
    const facing = _w.copy(eye).sub(this.pos).normalize().clone();
    const n = this.live;
    let slot = 0, crunched: Drone | null = null;
    for (const b of this.drones) {
      if (!b.alive) continue;
      b.t += dt; b.wait -= dt;
      b.frost += ((frozen ? 1 : Math.min(0.55, this.frost / 110)) - b.frost) * ease(frozen ? 9 : 5, dt);
      const at = slot++;
      _at.copy(b.p); const was = b.mode;
      switch (b.mode) {
        case 'perch':
          if (this.mode === 'roost' || b.wait > 0) break;
          b.mode = 'fly'; b.t = 0; b.rest = false; b.v.set(rnd(-0.8, 0.8), rnd(3, 4.4), rnd(-0.8, 0.8));
          for (let k = 0; k < 3; k++) g.fx.glow.spawn(b.p, _v.set(rnd(-0.8, 0.8), rnd(0, 0.5), rnd(-0.8, 0.8)), POLLEN, rnd(0.02, 0.05), rnd(0.7, 1.4), 0.2, 2);
          break;
        case 'fly': attitude(b, dt); break;
        case 'ring': {
          const spread = 0.62 + 0.4 * (1 - smooth(this.t, 0.3, K.gather));
          ringSlot(this.pos, facing, at, n, spread, this.ringTurn, b.target);
          move(b, _v.copy(b.target).sub(b.p).multiplyScalar(120).addScaledVector(b.v, -15).clone(), 17, dt);
          attitude(b, dt, eye);
          break;
        }
        case 'dive': this.dart(b, dt); break;
        case 'fall': {
          if (b.wait > 0) { b.p.addScaledVector(b.v, dt * 0.4); break; }
          if (b.rest) { if (_v.copy(b.p).sub(pl.pos).setY(0).length() < K.crunch && Math.abs(b.p.y - pl.pos.y) < 0.7) crunched = b; break; }
          const floor = g.physics.ray(_v.copy(b.p).setY(b.p.y + 0.25), DOWN, 14, Q_WORLD);
          const hit = tumble(b, floor ? floor.point.y : b.p.y - 1, dt);
          if (hit > 1.4) { audio.play('hail_tick', { pos: b.p, volume: clamp(hit / 7, 0.25, 1), pitch: rnd(0.85, 1.3) }); if (hit > 3) g.fx.shards(b.p, 1, g.fx.iceMat, 0.05, 3, 0.1); }
          break;
        }
      }
      if (was === 'ring' || was === 'fall' || was === 'dive') this.within(b, _at);
      // pollen shakes loose as they turn, and streams off them in a dive
      if (close && !frozen && b.mode !== 'perch' && Math.random() < dt * (b.mode === 'dive' ? 34 : b.mode === 'ring' ? 10 + 30 * (this.t / K.gather) : 3.2))
        g.fx.glow.spawn(b.p, _v.copy(b.v).multiplyScalar(0.12).add(_w.set(rnd(-0.2, 0.2), rnd(-0.1, 0.2), rnd(-0.2, 0.2))), POLLEN, rnd(0.018, b.mode === 'dive' ? 0.07 : b.mode === 'ring' ? 0.06 : 0.045), rnd(0.5, 1.3), 0.12, 1.4);
    }
    if (crunched && frozen) g.cryoBreak(this, { amount: 40, point: (crunched as Drone).p.clone(), dir: new THREE.Vector3(pl.vel.x, 0.5, pl.vel.z).normalize(), kind: 'melee' });
    this.hum -= dt;
    if (this.hum <= 0 && !frozen && this.mode !== 'roost' && !this.stowed) {
      this.hum = rnd(0.5, 0.62);
      audio.play('swarm_hum', { follow: this.mid, volume: 0.35 + 0.5 * Math.min(1, n / K.size), pitch: this.mode === 'gather' ? 1.15 + 0.5 * (this.t / K.gather) : this.mode === 'dive' ? 1.4 : rnd(0.94, 1.06) });
    }
  }
  private dart(b: Drone, dt: number) {
    const g = this.g, pl = g.player;
    if (b.wait > 0) {
      ringSlot(this.pos, _w.copy(b.target).sub(this.pos).normalize().clone(), Math.round(b.seed * 40), 40, 0.62, this.ringTurn, _v);
      move(b, _v.sub(b.p).multiplyScalar(60).addScaledVector(b.v, -10).clone(), 12, dt); attitude(b, dt, b.target); return;
    }
    if (b.t > 90) return;
    const from = b.p.clone();
    if (!b.rest) { b.rest = true; b.t = 0; b.v.copy(b.target).sub(b.p).normalize().multiplyScalar(K.diveSpeed); audio.play('drone_zip', { pos: b.p, pitch: rnd(0.9, 1.2) }); }
    b.a.set(0, 0, 0);
    b.p.addScaledVector(b.v, dt);
    attitude(b, dt);
    const hit = g.physics.ray(from, _v.copy(b.v).normalize(), K.diveSpeed * dt + 0.2, Q_WORLD);
    const past = _v.copy(b.p).sub(b.target).dot(b.v) > 0 && _v.length() > 2.2;
    if (!b.stung && this.stings < K.stingMost) {
      const body = _w.set(pl.pos.x, clamp(b.p.y, pl.pos.y + 0.3, pl.pos.y + 1.65), pl.pos.z);
      if (new THREE.Line3(from, b.p).closestPointToPoint(body, true, _v).distanceTo(body) < K.stingRadius) {
        b.stung = true; this.stings++;
        pl.damage(K.sting, from);
        g.fx.sparkBurst(b.p, b.v.clone().normalize().negate(), 5, 0xffd890, 4);
        audio.play('drone_sting', { pos: b.p, pitch: rnd(0.9, 1.15) });
        b.v.reflect(_v.copy(b.p).sub(body).setY(0.4).normalize()).multiplyScalar(0.6);
      }
    }
    if (hit) { b.p.copy(from); b.v.reflect(hit.normal).multiplyScalar(0.55); g.fx.sparkBurst(hit.point, hit.normal, 4, 0xffd890, 3); }
    if (hit || past || b.stung || b.t > K.diveTime) { b.mode = 'fly'; b.rest = false; b.t = 0; b.v.y += 3; }
  }
  /** how bright a drone's lamps burn, and what colour */
  /** 0..1: how far its halo has swelled */
  glare(b: Drone) { return b.mode === 'dive' ? 0.85 : b.mode === 'ring' ? 0.25 + 0.75 * Math.min(1, this.t / K.gather) : 0; }
  lamp(b: Drone, out: THREE.Color) {
    if (this.frozen > 0) return out.copy(ICE).multiplyScalar(0.12);
    if (b.mode === 'perch') return out.copy(CALM).multiplyScalar(0.25 + 0.2 * Math.sin(this.g.time.now * 1.6 + b.seed * 20));
    const charge = this.mode === 'gather' ? smooth(this.t, 0, K.gather) : b.mode === 'dive' ? 1 : 0;
    return out.copy(this.alerted ? POLLEN : CALM).lerp(HOT, charge * 0.8).multiplyScalar(2 + 0.7 * Math.sin(this.g.time.now * 5 + b.seed * 30) + 11 * charge);
  }
}

// ------------------------------------------------------------------ drawing them
const CAPACITY = 128;
/** m. Further off than this a drone is a pixel or two, and in another room */
const FAR = 50, FINE = 11, BEHIND = 3.5;
const _f = new THREE.Vector3();
/** bits of drone. Not emissive: a glowing material gets a cooling copy, and a draw call, for every burst (fx.shards) */
const CHIP = new THREE.MeshStandardMaterial({ color: 0x34392a, roughness: 0.6, metalness: 0.7, emissiveIntensity: 0 });
/** every drone in the level: hull, frame, lamps, rotor discs */
export class PollenRenderer {
  readonly group = new THREE.Group();
  /** drones whose clump has died, waiting their turn to burst */
  loose: Drone[] = [];
  /** bristles, legs and motors: only on the drones near you, which are written first */
  private trim?: THREE.InstancedMesh;
  private bodies: THREE.InstancedMesh[] = []; private lamps: THREE.InstancedMesh; private rotors: THREE.InstancedMesh; private halos: THREE.InstancedMesh;
  private glare: THREE.BufferAttribute;
  private frost = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1);
  private time = { value: 0 };

  constructor(private g: Game) {
    const skin = ROBOT_SKINS.pollinator.materials();
    const icy = (m: THREE.MeshStandardMaterial) => {
      const c = localFrost(frostify(m) as THREE.MeshStandardMaterial, 'drone', 'attribute float aFrost;', 'aFrost');
      (c.userData.uFrost as { value: number }).value = 1;
      return c;
    };
    const paint = icy(skin.paint), frame = icy(skin.frame), fine = icy(skin.frame), eye = new THREE.MeshBasicMaterial();
    const model = new THREE.Group();
    ROBOT_SKINS.pollinator.build(model, { armor: paint, dark: frame, steel: frame, rubber: fine, eye: eye as unknown as THREE.MeshStandardMaterial });
    model.updateMatrixWorld(true);
    model.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
      const batch = this.batch(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material as THREE.Material);
      if (m.material === fine) this.trim = batch;
      this.bodies.push(batch);
    });
    this.lamps = this.batch(pollinatorLights(), new THREE.MeshBasicMaterial({ toneMapped: false }));
    this.lamps.setColorAt(0, POLLEN);
    this.rotors = this.batch(pollinatorRotors(), new THREE.ShaderMaterial({
      uniforms: { time: this.time },
      vertexShader: /* glsl */ `attribute float aFrost; varying vec2 vP; varying float vIce; varying vec3 vN, vV;
        void main(){ vP = uv; vIce = aFrost; mat4 im = instanceMatrix; vec4 mv = modelViewMatrix * im * vec4(position, 1.);
          vN = normalize(normalMatrix * mat3(im) * vec3(0., 1., 0.)); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      // spinning: a glassy disc with two ghost blades beating against the frame rate, tinted like an insect's wing by the
      // angle you see it at. Iced: the two real blades, stopped
      fragmentShader: /* glsl */ `varying vec2 vP; varying float vIce; varying vec3 vN, vV; uniform float time;
        void main(){ float r = length(vP), a = atan(vP.y, vP.x); if (r > 1.) discard;
          float beat = pow(abs(cos(a + time * 23.)), 14.), still = pow(abs(cos(a)), 60.);
          float face = abs(dot(normalize(vN), normalize(vV)));
          vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + face * 1.5 + r * .55));
          float disc = smoothstep(.14, .3, r) * (.055 + .1 * smoothstep(.7, .97, r) + .16 * beat);
          vec3 c = mix(mix(vec3(.75, .8, .7), film, .65) * disc, vec3(.5, .62, .7) * still * step(.12, r) * .8, smoothstep(.5, .9, vIce));
          gl_FragColor = vec4(c * (1. + .8 * (1. - face)), 1.); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    // what makes the ring read across a dark hall: every lamp blooms into a halo as its drone charges
    const card = new THREE.PlaneGeometry(1, 1);
    this.glare = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1).setUsage(THREE.DynamicDrawUsage);
    card.setAttribute('aGlare', this.glare);
    this.halos = this.batch(card, new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `attribute float aGlare; varying vec2 vP; varying float vG;
        void main(){ vP = position.xy * 2.; vG = aGlare; vec4 mv = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.);
          mv.xy += position.xy * (.25 + .75 * aGlare) * step(.001, aGlare); mv.z += .12; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `varying vec2 vP; varying float vG;
        void main(){ float r = length(vP); if (r > 1.) discard; float f = 1. - r;
          gl_FragColor = vec4(mix(vec3(1., .5, .1), vec3(1., .85, .5), f * f) * (f * f * .55 + pow(f, 9.) * 2.4) * vG, 1.); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.group.name = 'pollinators';
    this.group.userData.ownShadows = true;
    g.scene.add(this.group);
  }
  private batch(geo: THREE.BufferGeometry, mat: THREE.Material) {
    geo.setAttribute('aFrost', this.frost);
    const m = new THREE.InstancedMesh(geo, mat, CAPACITY);
    m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(m);
    return m;
  }
  get count() { return this.lamps.count; }
  update(dt: number) {
    let n = 0, lit = false;
    this.time.value = (this.time.value + dt) % 1000;
    const put = (b: Drone, lamp: THREE.Color, glare = 0) => {
      if (n >= CAPACITY) return;
      _m.compose(b.p, b.q, _s.setScalar(SCALE * (0.92 + 0.16 * b.seed)));
      for (const m of this.bodies) m.setMatrixAt(n, _m);
      this.lamps.setMatrixAt(n, _m); this.rotors.setMatrixAt(n, _m); this.halos.setMatrixAt(n, _m); this.glare.setX(n, b.frost > 0.4 ? 0 : glare); lit ||= glare > 0;
      this.lamps.setColorAt(n, lamp); this.frost.setX(n, b.frost);
      n++;
    };
    this.loose = this.loose.filter((b) => b.alive);
    for (const b of this.loose) put(b, _c.copy(b.frost > 0.6 ? ICE : HOT).multiplyScalar(b.frost > 0.6 ? 0.1 : 3));
    // One batch can't be culled by its bounds, so leave out whole clumps that are far off or well behind you.
    const { camera } = this.g, facing = camera.getWorldDirection(_f), distant: Pollinators[] = [];
    for (const e of this.g.enemies) {
      if (!(e instanceof Pollinators) || e.dead) continue;
      const off = _s.copy(e.pos).sub(camera.position), d2 = off.lengthSq();
      if (d2 > FAR * FAR || off.dot(facing) < -BEHIND) continue;
      if (d2 > FINE * FINE) distant.push(e); else for (const b of e.drones) if (b.alive) put(b, e.lamp(b, _c), e.glare(b));
    }
    const close = n;
    for (const e of distant) for (const b of e.drones) if (b.alive) put(b, e.lamp(b, _c), e.glare(b));
    for (const m of [...this.bodies, this.lamps, this.rotors, this.halos]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = n > 0; }
    this.halos.visible = lit;
    if (this.trim) { this.trim.count = close; this.trim.visible = close > 0; }
    this.lamps.instanceColor!.needsUpdate = this.frost.needsUpdate = this.glare.needsUpdate = n > 0;
  }
  clear() { this.loose = []; this.update(0); }
}
/** make it as a level loads, so its shaders compile with the rest */
export const pollenRenderer = (g: Game) => g.system('pollinators', () => new PollenRenderer(g));
