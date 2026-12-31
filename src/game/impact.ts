// AN IMPACT: something huge hits the station. The half of a strike that needs no hole (src/game/strike.ts adds the
// breach on top): what a room full of people would feel, see and hear when a satellite rams the station at orbital
// speed, here or on another section entirely.
//
//   the hit      a concussion through the frame (no air crack when it lands elsewhere: the steel carries it), felt in the
//                legs as the deck jumps away from it. Everything loose, you included, is thrown toward the hit; your
//                hearing swims for a moment; the HULL ΔT screens tear (the heat it adds is tagged IMPACT).
//   the wobble   a hit off the station's axis sets its spin precessing: the floor leans toward the hit, then the other
//                way, wandering in a slow ellipse that settles over ten seconds (camera roll and pitch).
//   pendants     hanging fixtures swing as damped pendulums of their own length, their light cones and shadows sweeping
//                the room, creaking at each turn, still swaying half a minute later.
//   the brownout breakers trip: the room drops dark with a thunk, then the lamps come back bank by bank with a relay
//                clack, each flickering as it strikes. Some come back unstable (faulty from then on); some short out for
//                good in a spray of sparks.
//   what falls   dust and rime sifting off the ceiling in sheets (glinting where the light catches it, chips pinging on
//                the deck), spark showers from cut conduits arcing on and off, a cracked line venting.
//   the alarms   the structure groaning as it takes the new load, then the impact klaxon; emergency bulkheads drop shut
//                with rotating beacons over them (they stay sealed until the level releases them: `game.unseal`).
//
// Use: `impact(game, { origin, bulkheads: ['dCD', …], onImpact })`. Everything runs on game time and is settled by a
// respawn (`clear`). The pure model (Sway, Wobble, planBrownout, brownoutGain) is tested in tests/impact.test.ts.
import * as THREE from 'three';
import type { Game, Lamp } from './game';
import { audio } from '../audio';
import { Q_WORLD } from './physics';
import { T } from '../tuning';
import { LIGHT, buildBeam } from '../render/lighting';

const G = 9.81;
type K = typeof T.impact;

// ================================================================================================ the model (pure)

/** a hanging fixture as a damped spherical pendulum, small angles: (ux, uz) is how far it hangs off vertical toward
 *  +x / +z, rad. It hangs along the floor's lean, and lags when its mount is jolted. */
export class Sway {
  ux = 0; uz = 0; vx = 0; vz = 0;
  readonly w2: number;
  constructor(public len: number, public damp: number = T.impact.swingDamp) { this.w2 = G / Math.max(0.3, len); }
  /** the natural angular frequency, rad/s (a 7 m drop: a 5.3 s period) */
  get w() { return Math.sqrt(this.w2); }
  /** the mount jumps by dv (m/s, horizontal): the fixture lags behind, swinging the other way */
  jolt(dvx: number, dvz: number) { this.vx -= dvx / this.len; this.vz -= dvz / this.len; }
  /** the jolt that swings it to `angle` rad at the first turn (along (dx, dz), a unit vector): dv = θ·√(g·L) */
  joltFor(angle: number) { return angle * Math.sqrt(G * this.len); }
  /** advance; leanX/Z: the floor's lean (rad), which it hangs along. Sub-stepped, so any frame rate swings alike */
  step(dt: number, leanX = 0, leanZ = 0) {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, c = 2 * this.damp;
    for (let i = 0; i < n; i++) {
      this.vx += (-this.w2 * (this.ux - leanX) - c * this.vx) * h; this.vz += (-this.w2 * (this.uz - leanZ) - c * this.vz) * h;
      this.ux += this.vx * h; this.uz += this.vz * h;
    }
  }
  /** how wide it is swinging (rad): the angle its energy would carry it to */
  get amp() { return Math.sqrt(this.ux * this.ux + this.uz * this.uz + (this.vx * this.vx + this.vz * this.vz) / this.w2); }
  /** moving outward (> 0) or back (< 0): a turn is where this changes sign */
  get radial() { return this.ux * this.vx + this.uz * this.vz; }
}

/** the station's wobble after an off-axis hit: the lean of the floor (rad, toward +x / +z), two damped oscillators at
 *  slightly different rates so the lean wanders round in an ellipse rather than rocking on one line */
export class Wobble {
  x = 0; z = 0; vx = 0; vz = 0;
  constructor(public hz: readonly number[] = T.impact.wobbleHz, public damp: number = T.impact.wobbleDamp) {}
  /** lean toward (dx, dz) (a unit vector), peaking near `amount` rad; a second kick adds to the first */
  kick(dx: number, dz: number, amount: number) {
    const [wx, wz] = this.hz.map((f) => 2 * Math.PI * f) as [number, number];
    this.vx += dx * amount * wx; this.vz += dz * amount * wz;
    // a touch across the line of the hit: the precession that makes it wander
    this.vz += dx * amount * wz * 0.35; this.vx -= dz * amount * wx * 0.35;
  }
  step(dt: number) {
    const [wx, wz] = this.hz.map((f) => 2 * Math.PI * f) as [number, number], c = 2 * this.damp;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vx += (-wx * wx * this.x - c * this.vx) * h; this.vz += (-wz * wz * this.z - c * this.vz) * h;
      this.x += this.vx * h; this.z += this.vz * h;
    }
  }
  get settled() { return Math.abs(this.x) + Math.abs(this.z) + (Math.abs(this.vx) + Math.abs(this.vz)) * 0.3 < 2e-4; }
  zero() { this.x = this.z = this.vx = this.vz = 0; }
}

export type Fate = 'restore' | 'sputter' | 'fail';
/** one lamp through the brownout: when it drops, when its bank comes back, how long it takes to strike, how it ends */
export interface LampPlan { drop: number; back: number; strike: number; fate: Fate; bank: number; seed: number }

/**
 * Plan a brownout for lamps sorted into circuits by `keys` (neighbouring keys share a bank: pass each lamp's angle round
 * the room). The banks come back in a shuffled order, one after another; inside a bank the lamps strike a few frames
 * apart. Some come back unstable, some never: but at least one lamp of every bank comes back, so no part of the room
 * is left black.
 */
export function planBrownout(keys: number[], rnd: () => number = Math.random, k: Pick<K, 'banks' | 'darkFor' | 'bankGap' | 'restrike' | 'sputter' | 'fail'> = T.impact): LampPlan[] {
  const n = keys.length; if (!n) return [];
  const r = (a: readonly number[]) => a[0]! + rnd() * (a[1]! - a[0]!);
  const banks = Math.max(1, Math.min(k.banks, n));
  const order = keys.map((key, i) => ({ key, i })).sort((a, b) => a.key - b.key);
  const bankOf = new Array<number>(n);
  order.forEach((o, j) => (bankOf[o.i] = Math.floor((j * banks) / n)));
  // the banks' return times, in a shuffled order
  const seq = [...Array(banks).keys()];
  for (let i = seq.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [seq[i], seq[j]] = [seq[j]!, seq[i]!]; }
  const backAt = new Array<number>(banks);
  let t = r(k.darkFor);
  for (const b of seq) { backAt[b] = t; t += r(k.bankGap); }
  const plans = keys.map((_, i): LampPlan => {
    const roll = rnd(), fate: Fate = roll < k.fail ? 'fail' : roll < k.fail + k.sputter ? 'sputter' : 'restore';
    return { drop: rnd() * 0.09, back: backAt[bankOf[i]!]! + rnd() * 0.22, strike: r(k.restrike), fate, bank: bankOf[i]!, seed: Math.floor(rnd() * 1e6) };
  });
  // every bank keeps a light: if all of one failed, the first is spared
  for (let b = 0; b < banks; b++) {
    const mine = plans.filter((p) => p.bank === b);
    if (mine.length && mine.every((p) => p.fate === 'fail')) mine[0]!.fate = 'sputter';
  }
  return plans;
}

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** a lamp's supply (0..1) at t seconds after the hit */
export function brownoutGain(p: LampPlan, t: number): number {
  if (t < p.drop) return 1;
  const s = t - p.drop;
  // the surge: the arc in the tube gutters for a few frames before it lets go
  if (s < 0.16) return hash(Math.floor(s * 50) + p.seed) > 0.35 + s * 3.5 ? 0.85 : 0.05;
  if (p.fate === 'fail' || t < p.back) return p.fate === 'fail' ? 0 : 0.015;
  const r = t - p.back;
  // striking: ragged blinks that hold longer and brighter as the tube warms
  if (r < p.strike) { const k = r / p.strike; return hash(Math.floor(r * 22) + p.seed * 3) < 0.2 + 0.75 * k ? 0.45 + 0.55 * k : 0.03; }
  if (p.fate === 'sputter') {
    // unstable: mostly on, but every so often its starter stutters
    const slot = Math.floor(r / 0.45 + (p.seed % 97)), burst = hash(slot * 1.7 + p.seed) > 0.62;
    return burst ? (hash(Math.floor(r * 26) + p.seed) > 0.5 ? 0.9 : 0.08) : 0.94;
  }
  return 1;
}

// ================================================================================================ the event (in play)

export interface ImpactOpts {
  /** where it hit, outside the hull (for an impact elsewhere: off toward the section that was hit) */
  origin: THREE.Vector3;
  /** the room it's felt in: lamps, pendants and debris within `reach` of it respond. Default: where you stand */
  centre?: THREE.Vector3;
  reach?: number;
  /** 0..1: how hard (1 = a satellite strike). Scales the jolt, wobble, swing, falling dust and showers */
  power?: number;
  /** it landed on another section and arrives through the frame (default); false: it hit this room */
  far?: boolean;
  /** station heat it adds (default T.impact.heat × power; 0 for none) */
  heat?: number;
  /** seconds of klaxon (default T.impact.alarm) */
  alarm?: number;
  /** the breakers trip (default true) */
  brownout?: boolean;
  /** lamps the brownout leaves alone (a boss's own lights, a level's set-piece lamp) */
  spare?: Lamp[];
  /** doors that seal as emergency bulkheads: they drop shut with a beacon over them, until `game.unseal` */
  bulkheads?: string[];
  onImpact?(): void;
  /** the room has settled: the klaxon is over, the lights are as they'll stay */
  onSettled?(): void;
}

interface Shower { pos: THREE.Vector3; floor: number; t: number; at: number; dur: number; next: number; arc: boolean }
interface Jet { pos: THREE.Vector3; n: THREE.Vector3; t: number; at: number; dur: number; next: number }
interface Beacon { door: string; lamp: Lamp; root: THREE.Group; spin: THREE.Group; dome: THREE.MeshStandardMaterial; yaw: number; seed: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _d = new THREE.Vector3();

export class Impact {
  t = 0; active = true;
  readonly power: number; readonly far: boolean; readonly centre: THREE.Vector3; readonly reach: number;
  /** horizontal unit vector from the room toward the hit */
  readonly toward = new THREE.Vector3();
  private plans = new Map<Lamp, LampPlan>(); private struck = new Set<Lamp>(); private banksBack = new Set<number>();
  private showers: Shower[] = []; private jets: Jet[] = [];
  private speakers: THREE.Vector3[] = []; private klaxonT = 0.9; private klaxonN = 0;
  private strains = [1.1, 3.0, 5.8, 9.6]; private strainN = 0;
  private dustAcc = 0; private seals: { id: string; at: number; done: boolean }[] = [];
  private end = 10;
  constructor(private g: Game, private sys: ImpactSystem, private o: ImpactOpts) {
    this.power = THREE.MathUtils.clamp(o.power ?? 1, 0, 1.5); this.far = o.far ?? true;
    this.centre = (o.centre ?? g.player.pos).clone(); this.reach = o.reach ?? T.impact.reach;
    this.toward.set(o.origin.x - this.centre.x, 0, o.origin.z - this.centre.z);
    if (this.toward.lengthSq() < 1e-6) this.toward.set(1, 0, 0); this.toward.normalize();
  }

  /** the hit */
  start() {
    const g = this.g, o = this.o, P = this.power, K = T.impact, pl = g.player, eye = pl.eye();
    // the sound: from the side it came from when it hit elsewhere (the frame carries it from there), all round when here
    if (this.far) audio.play('impact_far', { pos: eye.clone().addScaledVector(this.toward, 18).add(_v.set(0, 5, 0)), volume: 0.75 + 0.35 * P });
    else audio.play('strike_impact');
    audio.play('impact_sub', { volume: 0.6 + 0.4 * P });
    audio.duck(13, 3.2);
    // the boom swamps your hearing for a moment (a hit on this room leaves that to the breach, if there is one)
    if (this.far) { audio.setVacuum(0.42 * P, 0.05); g.after(0.2, () => audio.setVacuum(0, 1.8)); }
    g.stationHeat.add(o.heat ?? K.heat * P, 'strike');
    // the jolt
    g.fx.addTrauma(this.far ? K.trauma * P : 1); g.hitstop(0.06 * P); g.fx.fovPunch = this.far ? 4 * P : 8; g.post.aberration(K.aberration * P);
    if (!this.far) g.fx.flash(this.centre, 0xfff2e0, 400, 60, 0.25);
    pl.shove.addScaledVector(this.toward, K.shove * P); pl.landVel -= K.knees * P;
    // ...and your head goes with it: a snap of roll for the sideways part, a nod for fore and aft, so the slide reads
    // as being thrown, not pushed. You catch yourself a moment later
    const side = this.toward.x * Math.cos(pl.yaw) - this.toward.z * Math.sin(pl.yaw), ahead = -this.toward.x * Math.sin(pl.yaw) - this.toward.z * Math.cos(pl.yaw);
    pl.rollKick -= side * K.lurchRoll * P; pl.nodVel -= ahead * K.lurchNod * P;
    g.after(0.24, () => { if (!pl.dead) audio.play('land_heavy', { pos: pl.pos, volume: 0.5 * P, pitch: 0.86 }); });
    this.liftDust();
    this.sys.wobble.kick(this.toward.x, this.toward.z, K.tilt * P);
    // hanging fixtures lag behind the deck jumping away from the hit: they swing toward it
    for (const l of g.lamps) {
      if (!l.hang || l.pos.distanceTo(this.centre) > this.reach) continue;
      const s = this.sys.sway(l), dv = s.joltFor(K.swing * P * rnd(0.75, 1.15)), side = rnd(-0.3, 0.3);
      s.jolt(-(this.toward.x - this.toward.z * side) * dv, -(this.toward.z + this.toward.x * side) * dv);
    }
    // loose wreckage on the floor jumps; small robots are thrown
    for (const d of g.fx.debris) {
      if (!d.body || d.mesh.position.distanceTo(this.centre) > this.reach) continue;
      const v = d.body.linvel(), k = rnd(1, 3) * P;
      d.body.setLinvel({ x: v.x + this.toward.x * k, y: v.y + rnd(1.5, 3.5) * P, z: v.z + this.toward.z * k }, true);
      d.body.setAngvel({ x: rnd(-8, 8), y: rnd(-8, 8), z: rnd(-8, 8) }, true);
    }
    for (const e of g.enemies) if (!e.dead && !e.boss && e.pos.distanceTo(this.centre) < this.reach) e.move(this.toward.clone().multiplyScalar(0.35 * P));
    // the breakers
    if (o.brownout !== false) this.planLights();
    // alarm speakers up in the structure round the room
    for (let i = 0; i < 6 && this.speakers.length < 3; i++) {
      const a = (i / 6) * Math.PI * 2, from = this.centre.clone().add(_v.set(Math.cos(a) * 9, 2, Math.sin(a) * 9));
      const h = g.physics.ray(from, UP, 30, Q_WORLD); this.speakers.push(h ? h.point.clone().add(_v.set(0, -0.5, 0)) : from.clone().add(_v.set(0, 6, 0)));
    }
    // what breaks loose: conduits shorting, a cracked line
    for (let i = 0; i < Math.round(K.showers * P); i++) this.addShower(rnd(0.1, 1.6), true);
    for (let i = 0; i < Math.round(K.steam * P); i++) this.addJet(rnd(0.4, 1.4));
    (o.bulkheads ?? []).forEach((id, i) => this.seals.push({ id, at: 0.22 + i * 0.16 + rnd(0, 0.08), done: false }));
    this.end = Math.max(o.alarm ?? K.alarm, ...[...this.plans.values()].map((p) => p.back + p.strike + 1), 10);
    o.onImpact?.();
  }

  /** the deck jumps out from under everything resting on it: a skin of dust lifts off the floor all round you at once
   *  and slides toward the hit, the way you just did */
  private liftDust() {
    const g = this.g, P = this.power, eye = g.player.eye(), grey = new THREE.Color();
    for (let i = 0; i < Math.round(T.impact.floorDust * P); i++) {
      const a = rnd(0, Math.PI * 2), r = 1.2 + Math.sqrt(Math.random()) * 13;
      const from = _d.set(eye.x + Math.cos(a) * r, eye.y + 0.6, eye.z + Math.sin(a) * r);
      if (from.distanceTo(this.centre) > this.reach || !g.physics.los(eye, from)) continue;
      const y = this.floorUnder(from); if (from.y - y > 6) continue;
      const k = rnd(0.2, 0.34); grey.setRGB(k, k * 0.96, k * 0.9);
      g.fx.smoke.spawn(_v.set(from.x, y + rnd(0.03, 0.2), from.z), _d.copy(this.toward).multiplyScalar(rnd(1.2, 3.4)).setY(rnd(0.25, 1.1)), grey, rnd(0.16, 0.42), rnd(1.4, 2.6), 0.15, 1.7, 0.7, rnd(0.1, 0.2));
    }
  }

  /** every lamp in reach drops with the breakers; circuits are slices of the room round its centre */
  private planLights() {
    const g = this.g, spare = new Set(this.o.spare ?? []);
    const lamps = g.lamps.filter((l) => l.on && !spare.has(l) && !this.sys.isBeacon(l) && l.pos.distanceTo(this.centre) < this.reach);
    const plans = planBrownout(lamps.map((l) => Math.atan2(l.pos.z - this.centre.z, l.pos.x - this.centre.x)));
    lamps.forEach((l, i) => this.plans.set(l, plans[i]!));
    if (lamps.length) audio.play('power_drop', { pos: this.centre.clone().add(_v.set(0, 6, 0)), volume: 0.9 });
  }

  update(dt: number) {
    if (!this.active) return;
    const g = this.g, K = T.impact, P = this.power, pl = g.player, t = (this.t += dt);
    // the frame keeps rumbling for a moment under the shake
    if (t < K.rumbleFor) g.fx.trauma = Math.max(g.fx.trauma, K.rumble * P * (1 - t / K.rumbleFor));
    this.lights(t);
    // the bulkheads drop as the station isolates the damage
    this.sealDue(t);
    // the structure groaning as it takes the load
    if (this.strainN < this.strains.length && t >= this.strains[this.strainN]!) {
      const vol = [1, 0.8, 0.6, 0.42][this.strainN]! * (0.6 + 0.4 * P); this.strainN++;
      const p = this.structurePoint(pl.eye(), 0.2);
      if (p) audio.play('structure_strain', { pos: p, volume: vol, pitch: rnd(0.78, 1) });
    }
    // the klaxon, fading through its last blasts
    const alarm = this.o.alarm ?? K.alarm;
    if (t >= this.klaxonT && t < alarm + 0.9) {
      this.klaxonT += K.klaxonEvery;
      const fade = THREE.MathUtils.clamp((alarm + 0.9 - t) / (K.klaxonEvery * 3), 0.25, 1);
      audio.play('impact_klaxon', { pos: this.speakers[this.klaxonN++ % Math.max(1, this.speakers.length)] ?? this.centre, volume: fade });
    }
    // dust and rime shaken off the ceiling, thinning out
    if (t < K.dustFor) {
      this.dustAcc += dt * K.dust * P * (1 - t / K.dustFor) ** 1.5;
      while (this.dustAcc >= 1) { this.dustAcc--; this.shed(); }
    }
    this.tickShowers(dt); this.tickJets(dt);
    if (t >= this.end && !this.showers.length && !this.jets.length) this.finish();
  }

  private sealDue(t: number) {
    for (const s of this.seals) {
      if (s.done || t < s.at) continue;
      s.done = true;
      this.g.seal([s.id]);
      this.sys.beacon(s.id, this.centre);
    }
  }

  /** the brownout: each lamp's supply from its plan; the room's ambient follows the lamps; banks clack back on */
  private lights(t: number) {
    if (!this.plans.size) return;
    const g = this.g;
    let sum = 0;
    for (const [l, p] of this.plans) {
      l.gain = brownoutGain(p, t); sum += l.gain;
      if (t < p.back || this.struck.has(l)) continue;
      this.struck.add(l);
      if (!this.banksBack.has(p.bank)) {
        this.banksBack.add(p.bank);
        const bank = [...this.plans].filter(([, q]) => q.bank === p.bank).map(([m]) => m.pos), c = bank.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / bank.length);
        audio.play('power_restore', { pos: c, volume: 0.85 });
      }
      // a lamp that shorts as the power hits it: an arc, a pop, sparks pouring off it, then dark for good
      if (p.fate === 'fail') {
        if (l.mesh) g.breakLamp(l, null);
        else { audio.play('light_pop', { pos: l.pos }); g.fx.shards(l.pos, 6, g.fx.glassMat, 0.04, 2.5); }
        this.fixtureShort(l.pos, 1.8);
      } else if (p.fate === 'sputter' && Math.random() < 0.5) g.fx.sparkBurst(l.pos, DOWN, 14, 0xffd8a0, 3);
    }
    g.mains = 0.15 + 0.85 * sum / this.plans.size;
  }

  /** a fixture or conduit shorting: the buzz and snap, a blue-white arc flash, and a shower that keeps pouring */
  private fixtureShort(p: THREE.Vector3, dur: number) {
    audio.play('fixture_short', { pos: p });
    this.g.fx.flash(p, 0xcfe4ff, 60, 9, 0.12);
    this.g.fx.sparkBurst(p, DOWN, 40, 0xffd090, 6);
    this.showers.push({ pos: p.clone(), floor: this.floorUnder(p), t: 0, at: 0, dur, next: 0.05, arc: false });
  }

  /** a ceiling point in front of you (dust, showers come down where you can see them), or null under open sky */
  private ceilingPoint(minR: number, maxR: number, cone = 1.1): THREE.Vector3 | null {
    const g = this.g, pl = g.player, eye = pl.eye();
    for (let i = 0; i < 6; i++) {
      const a = pl.yaw + rnd(-cone, cone), r = rnd(minR, maxR); // your forward is (-sin yaw, 0, -cos yaw)
      const from = _d.set(eye.x - Math.sin(a) * r, eye.y, eye.z - Math.cos(a) * r);
      if (from.distanceTo(this.centre) > this.reach) continue;
      if (!g.physics.los(eye, from)) continue;
      const h = g.physics.ray(from, UP, 32, Q_WORLD);
      // Under a high roof it is already on its way down: grit let go twenty metres up is gone before it reaches you.
      if (h && h.normal.y < -0.3) { h.point.y = Math.min(h.point.y, eye.y + 17); return h.point.clone().add(_v.set(0, -0.15, 0)); }
    }
    return null;
  }
  /** somewhere on the structure round you (walls, ceiling), for a groan */
  private structurePoint(eye: THREE.Vector3, upBias: number): THREE.Vector3 | null {
    for (let i = 0; i < 6; i++) {
      _d.set(rnd(-1, 1), rnd(upBias, 1), rnd(-1, 1)).normalize();
      const h = this.g.physics.ray(eye, _d, 30, Q_WORLD);
      if (h && h.dist > 3) return h.point.clone();
    }
    return null;
  }
  private floorUnder(p: THREE.Vector3) { const h = this.g.physics.ray(p.clone().add(_v.set(0, -0.2, 0)), DOWN, 40, Q_WORLD); return h ? h.point.y + 0.01 : p.y - 40; }

  /** one shedding: a sheet of grit falling from the ceiling, glints of rime catching the light, a few chips pinging */
  private shed() {
    const g = this.g, c = this.ceilingPoint(2.5, 16); if (!c) return;
    dustSheet(g, c);
    if (Math.random() < 0.7) g.fx.shards(c, Math.floor(rnd(1, 4)), (g.mats['hullDark'] ?? g.fx.glassMat) as THREE.Material, rnd(0.02, 0.04), 0.6, 0.5);
    if (Math.random() < 0.5) audio.play('debris_rain', { pos: c.clone().setY(this.floorUnder(c)), volume: rnd(0.5, 0.9) });
  }

  /** a cut conduit up in the ceiling: arcing on and off, pouring sparks */
  private addShower(at: number, arc: boolean) {
    const p = this.ceilingPoint(5, 22, 0.9); if (!p) return;
    this.showers.push({ pos: p, floor: this.floorUnder(p), t: 0, at, dur: rnd(2.5, 5) * (0.7 + 0.3 * this.power), next: 0, arc });
  }
  private tickShowers(dt: number) {
    const g = this.g, hot = new THREE.Color();
    for (const s of this.showers) {
      if (this.t < s.at) continue;
      s.t += dt;
      const k = 1 - s.t / s.dur;
      // a steady pour of embers, thinning out
      const n = Math.random() < dt * 60 ? Math.ceil(k * 4) : 0;
      for (let i = 0; i < n; i++) {
        hot.setRGB(1, rnd(0.55, 0.85), rnd(0.25, 0.5));
        g.fx.sparks.spawn(s.pos.clone().add(_v.set(rnd(-0.08, 0.08), 0, rnd(-0.08, 0.08))), _d.set(rnd(-1.2, 1.2), rnd(-3, 0.6), rnd(-1.2, 1.2)), hot, rnd(0.6, 1.4), s.floor);
      }
      // the arc catching: a blue-white snap and a spray
      if (s.arc && (s.next -= dt) <= 0 && k > 0.15) {
        s.next = rnd(0.08, 0.45) / Math.max(0.3, k);
        g.fx.flash(s.pos, 0xbfd8ff, rnd(25, 55) * k, 8, 0.06);
        g.fx.sparkBurst(s.pos, DOWN, Math.floor(rnd(10, 26) * k), 0xffe0b0, rnd(4, 8));
        if (Math.random() < 0.55) audio.play('arc_crackle', { pos: s.pos, volume: 0.5 + 0.5 * k });
      }
    }
    this.showers = this.showers.filter((s) => s.t < s.dur);
  }

  /** a cracked line: a jet of vapour off a wall near you, hissing down */
  private addJet(at: number) {
    const g = this.g, eye = g.player.eye();
    for (let i = 0; i < 8; i++) {
      const a = g.player.yaw + rnd(-1.2, 1.2), d = _d.set(-Math.sin(a), 0, -Math.cos(a));
      const from = eye.clone().add(_v.set(0, rnd(0.5, 3.5), 0)), h = g.physics.ray(from, d, 16, Q_WORLD);
      if (!h || h.dist < 4 || Math.abs(h.normal.y) > 0.4) continue;
      this.jets.push({ pos: h.point.clone().addScaledVector(h.normal, 0.05), n: h.normal.clone(), t: 0, at, dur: rnd(5, 8), next: 0 });
      return;
    }
  }
  private tickJets(dt: number) {
    const g = this.g, white = new THREE.Color(0.86, 0.89, 0.92);
    for (const j of this.jets) {
      if (this.t < j.at) continue;
      if (j.t === 0) audio.play('steam_burst', { pos: j.pos, volume: 0.9 });
      j.t += dt;
      const k = Math.sqrt(Math.max(0, 1 - j.t / j.dur));
      // a hard jet off the crack, opening into a plume that hangs and rises
      for (let i = 0; i < 3; i++) if (Math.random() < k) g.fx.smoke.spawn(j.pos, _d.copy(j.n).multiplyScalar(rnd(7, 12) * k).add(_v.set(rnd(-0.5, 0.5), rnd(-0.2, 0.6), rnd(-0.5, 0.5))), white, rnd(0.05, 0.12), rnd(0.7, 1.4), -0.4, 2.4, 1.2, 0.1 * k);
      if ((j.next -= dt) <= 0 && j.t > 1.6) { j.next = 1.8; audio.play('steam_burst', { pos: j.pos, volume: 0.6 * k }); }
    }
    this.jets = this.jets.filter((j) => j.t < j.dur);
  }

  /** the room as it stays: lamps that failed are dead, the unstable ones flicker from now on, the power is back */
  finish() {
    if (!this.active) return;
    this.active = false;
    this.sealDue(Infinity);
    for (const [l, p] of this.plans) {
      l.gain = 1;
      if (p.fate === 'fail') l.on = false;
      else if (p.fate === 'sputter' && (l.def.flicker ?? 'steady') !== 'dying') l.def.flicker = 'faulty';
    }
    this.g.mains = 1; this.showers = []; this.jets = [];
    this.o.onSettled?.();
  }
}

/** the station's motion and the things that outlast any one impact: the wobble, the swinging pendants, the beacons over
 *  sealed bulkheads. One per Game (`game.system('impact')`); respawn settles it. */
export class ImpactSystem {
  impacts: Impact[] = [];
  wobble = new Wobble();
  private sways = new Map<Lamp, Sway>();
  private beacons: Beacon[] = [];
  constructor(private g: Game) {}

  sway(l: Lamp) {
    let s = this.sways.get(l);
    if (!s) { s = new Sway(l.hang ? l.hang.pos0.distanceTo(l.hang.mount) : 1); this.sways.set(l, s); }
    return s;
  }
  isBeacon(l: Lamp) { return this.beacons.some((b) => b.lamp === l); }

  update(dt: number) {
    const g = this.g, pl = g.player, K = T.impact;
    for (const i of this.impacts) i.update(dt);
    this.impacts = this.impacts.filter((i) => i.active);
    // the lean, seen from where you stand: roll about your view, pitch along it
    if (!this.wobble.settled) {
      this.wobble.step(dt);
      const w = this.wobble, cy = Math.cos(pl.yaw), sy = Math.sin(pl.yaw);
      pl.worldRoll = w.x * cy - w.z * sy; pl.worldPitch = -(w.x * sy + w.z * cy);
      if (this.wobble.settled) { this.wobble.zero(); pl.worldRoll = 0; pl.worldPitch = 0; }
    }
    // pendants: each swings on its own length, hanging along the lean; creaking at the turns of a wide swing
    for (const [l, s] of this.sways) {
      const before = s.radial;
      s.step(dt, this.wobble.x, this.wobble.z);
      const d = _d.set(Math.tan(s.ux), -1, Math.tan(s.uz)).normalize();
      g.swingLamp(l, _q.setFromUnitVectors(DOWN, d));
      l.moving = s.amp > 0.004;
      if (before > 0 && s.radial <= 0 && s.amp > K.creakAt) audio.play('lamp_creak', { pos: l.hang?.mount ?? l.pos, volume: Math.min(1, s.amp / 0.15), pitch: rnd(0.85, 1.1) });
      if (s.amp < 0.0015) { g.swingLamp(l, _q.identity()); l.moving = false; this.sways.delete(l); }
    }
    // beacons: lit and turning while their door is sealed
    for (const b of this.beacons) {
      const on = g.sealed.has(b.door); b.lamp.on = on; b.root.visible = on;
      if (!on) continue;
      const a = ((g.time.real * 1.6 + b.seed) % 1) * Math.PI * 2;
      b.spin.rotation.y = b.yaw - a;
      b.dome.emissiveIntensity = 1.2 + 2.8 * Math.max(0, Math.cos(a)) ** 6;
    }
  }

  /** a rotating red beacon over a sealed bulkhead, on the face toward `room` */
  beacon(id: string, room: THREE.Vector3) {
    const g = this.g, d = g.level.doors.find((x) => x.id === id);
    if (!d || this.beacons.some((b) => b.door === id)) return;
    const base = new THREE.Vector3(...d.pos), x = d.axis === 'x', n = new THREE.Vector3(x ? 0 : 1, 0, x ? 1 : 0);
    const side = Math.sign(_v.copy(room).sub(base).dot(n)) || 1, out = n.clone().multiplyScalar(side);
    const pos = base.clone().addScaledVector(out, 0.42).add(_v.set(0, d.size[1] / 2 + 0.95, 0));
    const root = new THREE.Group(); root.position.copy(pos);
    const metal = (g.mats['hullDark'] ?? new THREE.MeshStandardMaterial({ color: 0x222 })) as THREE.Material;
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.4), metal); bracket.position.copy(out).multiplyScalar(-0.2).setY(-0.1);
    bracket.rotation.y = Math.atan2(out.x, out.z); root.add(bracket);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.09, 20), metal); plinth.position.y = -0.07; root.add(plinth);
    const dome = new THREE.MeshStandardMaterial({ color: 0x3a0604, emissive: LIGHT.emergency, emissiveIntensity: 1.5, roughness: 0.15, transparent: true, opacity: 0.85 });
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), dome); glass.scale.y = 1.5; root.add(glass);
    // the turning mirror inside, and the beam it throws round the room
    const spin = new THREE.Group(); root.add(spin);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(LIGHT.emergency).multiplyScalar(3), side: THREE.DoubleSide, toneMapped: false }));
    mirror.position.set(-0.03, 0.06, 0); mirror.rotation.y = Math.PI / 2; spin.add(mirror);
    const beam = buildBeam(new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(1, -0.12, 0).normalize(), 0.12, 6.5, LIGHT.emergency, 0.13); spin.add(beam);
    g.scene.add(root); g.tagZone(root, pos);
    const lamp = g.addLamp({ pos: [pos.x + out.x * 0.3, pos.y, pos.z + out.z * 0.3], color: LIGHT.emergency, intensity: 22, dist: 11, flicker: 'beacon', seed: this.beacons.length * 0.37 });
    this.beacons.push({ door: id, lamp, root, spin, dome, yaw: Math.atan2(-out.z, out.x), seed: this.beacons.length * 0.37 });
    g.refreshLights();
  }

  /** respawn: whatever was under way is settled at once (the room stays as the impact left it) */
  clear() {
    for (const i of this.impacts) i.finish();
    this.impacts = []; this.wobble.zero();
    const pl = this.g.player; pl.worldRoll = 0; pl.worldPitch = 0; pl.shove.set(0, 0, 0);
    audio.setVacuum(0, 0.3);
  }
}

/** a sheet of dust and rime let go by the ceiling at `c` */
export function dustSheet(g: Game, c: THREE.Vector3) {
  const along = _q.setFromAxisAngle(UP, rnd(0, Math.PI)), len = rnd(1, 3.2), dust = new THREE.Color(), rime = new THREE.Color(0.55, 0.62, 0.7);
  // the sheet: fine grit pouring in thin streams (it falls faster than it spreads), and a faint haze where it let go
  for (let i = 0; i < 40; i++) {
    const p = c.clone().add(_v.set(rnd(-len / 2, len / 2), rnd(-0.1, 0), rnd(-0.12, 0.12)).applyQuaternion(along));
    const k = rnd(0.3, 0.48); dust.setRGB(k, k * 0.95, k * 0.88);
    g.fx.smoke.spawn(p, _d.set(rnd(-0.08, 0.08), -rnd(0.3, 2.6), rnd(-0.08, 0.08)), dust, rnd(0.035, 0.1), rnd(2.2, 4), 2.2, 0.9, 0.1, rnd(0.14, 0.26));
  }
  for (let i = 0; i < 4; i++) {
    const p = c.clone().add(_v.set(rnd(-len / 2, len / 2), -rnd(0.1, 0.5), 0).applyQuaternion(along));
    g.fx.smoke.spawn(p, _d.set(rnd(-0.1, 0.1), -rnd(0.05, 0.3), rnd(-0.1, 0.1)), dust, rnd(0.25, 0.45), rnd(2, 3), 0.05, 0.8, 0.15, 0.03);
  }
  // rime flakes drifting slower than the grit, only now and then catching the light
  for (let i = 0; i < 10; i++) {
    const p = c.clone().add(_v.set(rnd(-len / 2, len / 2), 0, rnd(-0.6, 0.6)).applyQuaternion(along));
    g.fx.glow.spawn(p, _d.set(rnd(-0.25, 0.25), -rnd(0.1, 0.6), rnd(-0.25, 0.25)), rime, rnd(0.015, 0.03), rnd(3.5, 6), 0.6, 1.2, 0, rnd(0.12, 0.35));
  }
}

/** fire an impact: it starts at once and runs itself (the Game ticks it); returns it to follow along */
export function impact(g: Game, o: ImpactOpts): Impact {
  const sys = g.system('impact', () => new ImpactSystem(g));
  const i = new Impact(g, sys, o); sys.impacts.push(i); i.start();
  return i;
}

/** A local blast can jolt the pendants without the station-wide impact sequence. */
export function joltFixture(g: Game, lamp: Lamp, dx: number, dz: number, angle: number) {
  if (!lamp.hang) return;
  const sway = g.system('impact', () => new ImpactSystem(g)).sway(lamp);
  const speed = sway.joltFor(angle);
  sway.jolt(dx * speed, dz * speed);
}
