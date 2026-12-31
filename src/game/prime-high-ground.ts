// What Bulwark Prime does about a player who shoots down at it from a walk it can't climb to (docs/DECISIONS.md 301).
//   Out in the open it squares up, coils and leaps onto the walk where you are standing. A ring on the floor shows where,
//   and stops following you just before it goes. Hit, you are thrown over the rail. Miss, and it lands badly: down on its
//   heels with its back to the hall, open even through its shields. Either way it springs back down.
//   Freeze it in the air (every second leap a coolant canister falls past it) and it drops like a stone and shatters: a
//   layer of armour gone.
//   Right underneath you it doesn't need to: it punches the walk from below.
import * as THREE from 'three';
import { G_ENEMY, G_ENEMY_PART, Q_WORLD } from './physics';
import { T } from '../tuning';
import { audio } from '../audio';
import type { Prime } from './prime';
import { FallShadow, GroundMark } from './ground-mark';
import { quake } from './quake';
import { rumble } from './rumble';
import { Arc, dropFrom, facing, floorAt, Survey, findPerch, perchNear, planArc, type Frame, type Perch } from './leap-plan';

const P = T.prime, H = P.high, UP = new THREE.Vector3(0, 1, 0);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const { clamp, smoothstep } = THREE.MathUtils;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Prime as something that has to fit: 5.4 m, heels a metre behind it, its breastplate and guard 1.3 m in front */
const BODY: Frame = { height: 5.4, heel: 1.2, front: 1.3, tuck: 0.8 };

type Move = 'leap' | 'hop' | 'punch';
interface Act { move: Move; stage: 'gather' | 'air' | 'land'; t: number; arc: Arc | null; perch: Perch | null; yaw0: number; yaw1: number; locked: boolean; missed: boolean; lost: number; plan: number; to: THREE.Vector3 | null; struck: boolean;
  /** shot out of the air: which way it was going, and how far it has toppled */
  crash: boolean }

export class HighGround {
  act: Act | null = null;
  /** standing on a walk it leapt to: nowhere it can fight from, so it goes back down */
  perched = false;
  /** s you have been up there */
  wait = 0;
  private perch: Perch | null = null; private plan = 0; private survey: Survey | null = null; private next: Survey | null = null; private stuck = { at: new THREE.Vector3(), t: 0 }; private home: THREE.Vector3 | null = null;
  private mark: GroundMark; private shadow: FallShadow; private leaps = 0; private quiet = false; private coming?: (() => void) | undefined;
  /** rad it has toppled, falling as a block of ice. It rights itself as it breaks out */
  topple = 0;
  private ghost = false; private linger = 0; private told = false;
  /** you, on your way over the rail */
  private thrown: { dir: THREE.Vector3; t: number; deck: number } | null = null;
  constructor(private e: Prime) { this.mark = new GroundMark(e.g.physics, e.g.scene, H.radius); this.shadow = new FallShadow(e.g.physics, e.g.scene); }

  get airborne() { return this.act?.stage === 'air'; }
  /** landed badly, back open */
  get dazed() { const a = this.act; return !!a && a.move === 'leap' && a.stage === 'land' && a.missed && a.t < H.daze + 0.3; }
  get above() { const { player } = this.e.g; return !player.dead && player.pos.y - this.e.pos.y > H.over; }
  /** the wait before it acts, at the layer it is wearing */
  private get grace() { return H.grace[this.e.lost]!; }
  status(): string | null {
    const a = this.act;
    if (a?.crash && this.airborne) return 'FALLING';
    if (this.dazed) return 'OFF BALANCE · HIT THE CELL ON ITS BACK';
    if (!a) return null;
    return a.move === 'punch' ? (a.t < H.punch.hit ? 'UNDER YOU · GET CLEAR' : null) : a.move === 'leap' && a.stage !== 'land' ? 'LEAPING · GET CLEAR' : null;
  }

  // ------------------------------------------------------------------ every frame
  /** true while it has the body: nothing else may move it */
  think(dt: number): boolean {
    const e = this.e, act = this.act;
    this.throwing(dt); this.solid();
    if (act) { this.perform(act, dt); return true; }
    if (e.reel > 0 || !e.alerted) return false; // its armour has just gone, or it hasn't seen you
    if (this.perched) {
      this.learn(); e.rest(dt); this.linger -= dt;
      if (this.linger <= 0) this.begin('hop');
      return true;
    }
    this.wait = this.above ? this.wait + dt : Math.max(0, this.wait - dt * 1.5);
    e.motion.gaze = this.above ? 1 : 0;
    if (this.above && this.wait > 1 && !this.told) {
      this.told = true;
      e.g.say('halcyon', 'Come down from there, Engineer. You will hurt yourself.', { priority: 'chatter', maxWait: 2, valid: () => !e.dead && this.above });
    }
    if (!this.above || e.mode !== 'walk' || e.slamWind >= 0) return false;
    this.stalk(dt);
    return true;
  }
  /** You're up there: get to where it can jump at you from, or right underneath, watching you all the way. */
  private stalk(dt: number) {
    const e = this.e, pl = e.g.player, flat = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z);
    e.stagger -= dt; e.cooldown -= dt;
    if (flat < H.punch.near && this.wait > this.grace * H.punch.share && this.overhead() !== null) { this.begin('punch'); return; }
    this.learn();
    this.plan -= dt;
    if (this.plan <= 0) {
      this.plan = 0.2;
      this.perch = perchNear(e.g.physics, pl.pos, BODY, this.perch?.drop);
      if (this.perch) this.look(this.perch);
      if (this.perch && this.wait > this.grace && this.arcTo(this.perch.at)) { this.begin('leap'); return; }
    }
    // no way to jump at you (you're on a ramp, or it is under the walk with you): walk at you
    const stand = this.perch && flat > H.punch.near ? this.nearest() : null;
    const goal = stand ?? pl.pos, to = new THREE.Vector3(goal.x - e.pos.x, 0, goal.z - e.pos.z), left = to.length(), stop = stand ? 0.5 : 0.8;
    // wedged against something it can't walk round (a bridge, down in the well): over it, then
    if (left < 1.5 || e.pos.distanceTo(this.stuck.at) > 0.6) { this.stuck.at.copy(e.pos); this.stuck.t = 0; } else this.stuck.t += dt;
    // or a long way round the hall with you still shooting: straight across it
    const late = this.wait > this.grace + H.patience && left > 5;
    if (this.stuck.t > 1.8 || late) {
      this.stuck.t = Math.min(this.stuck.t, 0.8); this.wait = Math.min(this.wait, this.grace + H.patience - 0.6);
      const out = this.survey?.spots.map((q) => q.p).filter((q) => q.distanceTo(e.pos) > 3).sort((q, r) => q.distanceTo(e.pos) - r.distanceTo(e.pos)).slice(0, 4) ?? [];
      for (const q of out) { const arc = this.arcTo(q, 3); if (arc) { this.begin('hop', arc); return; } }
    }
    const speed = left > stop ? e.walkSpeed * H.hurry * (e.stagger > 0 ? 0.2 : 1) * smoothstep(left, stop * 0.5, stop + 1.2) : 0;
    const step = new THREE.Vector3(0, -9 * dt, 0);
    if (speed > 0.2) {
      const way = e.steerRound(to, speed, dt, true);
      e.faceToward(e.pos.clone().add(way), 2.8, dt);
      step.addScaledVector(e.forward(), speed * dt);
    } else e.faceToward(pl.pos, 2.4, dt);
    e.move(step); e.animLegs(dt);
  }
  /** find the ground round a landing it could jump from or come down on, unless it knows it already */
  private look(perch: Perch) {
    if (this.next || (this.survey && this.survey.perch.at.distanceTo(perch.at) < 4)) return;
    this.next = new Survey(this.e.g.physics, perch, BODY, H.gravity, H.lifts);
  }
  /** a little more of it each frame. The old one serves until the new one is finished, so running about up there can't keep it dithering */
  private learn() {
    if (!this.next) return;
    this.next.step(); this.survey ??= this.next;
    if (this.next.done) { this.survey = this.next; this.next = null; }
  }
  /** the nearest of them. One is as good as another, but it won't turn round for a metre */
  private nearest(): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, least = Infinity;
    for (const { p } of this.survey?.spots ?? []) { const d = p.distanceTo(this.e.pos); if (d < least) { best = p; least = d; } }
    return best;
  }
  private arcTo(to: THREE.Vector3, near: number = H.near) {
    const from = this.e.pos, d = Math.hypot(to.x - from.x, to.z - from.z);
    return d < near || d > H.far ? null : planArc(this.e.g.physics, from, to, BODY, H.gravity, H.lifts);
  }
  /** m over its feet of what its fist would meet under you: the walk's underside, or you, if nothing is between */
  private overhead(): number | null {
    const e = this.e, pl = e.g.player.pos, from = e.pos.clone().setY(e.pos.y + 3), [least, most] = H.punch.reach;
    const deck = e.g.physics.ray(new THREE.Vector3(pl.x, from.y, pl.z), UP, 6, Q_WORLD);
    const y = Math.min(deck ? deck.point.y : Infinity, pl.y) - e.pos.y;
    return y >= least! && y <= most! ? y : null;
  }

  // ------------------------------------------------------------------ the moves
  private begin(move: Move, over?: Arc) {
    const e = this.e, g = e.g, c = e.motion.cue;
    const act: Act = { move, stage: 'gather', t: 0, arc: null, perch: this.perch, yaw0: e.yaw, yaw1: e.yaw, locked: false, missed: false, lost: 0, plan: 0, to: null, struck: false, crash: false };
    e.releaseToken(); e.mode = 'walk'; e.mt = 0; e.stagger = 0; e.motion.gaze = 0;
    Object.assign(c, { t: 0, dazed: false, spin: 0, smash: move !== 'hop', rise: 16, ahead: 6 });
    if (move === 'hop') {
      const to = over ?? this.wayDown();
      if (!to) { this.linger = 0.3; return; }
      act.arc = to; act.locked = true;
      c.time = H.hopGather; this.launchCue(act);
      // it turns as it comes, to land facing you: the shorter way round, or over the shoulder nearer you
      const look = g.player.pos.clone().sub(to.to).setY(0), want = look.lengthSq() > 1 ? facing(look) : facing(to.run);
      act.yaw1 = e.yaw + wrap(want - e.yaw); c.spin = (act.yaw1 - act.yaw0) / to.time;
      this.mark.aim(H.hopRadius);
      audio.play('bulwark_windup', { follow: e.mid, pitch: 0.95 });
    } else if (move === 'leap') {
      c.time = H.gather[e.lost]!;
      this.mark.aim(H.radius);
      audio.play('bulwark_windup', { follow: e.mid, pitch: 0.6, volume: 1.2 }); audio.play('prime_surge', { follow: e.mid, volume: 0.8 });
      g.say('spark', "It's coming up after you! Move!", { key: 'prime_leap', cooldown: 25, limit: 2, priority: 'urgent', maxWait: 0.5, valid: () => this.act?.move === 'leap' && this.act.stage !== 'land' });
    } else {
      const pl = g.player.pos, away = Math.atan2(-(pl.z - e.pos.z), pl.x - e.pos.x);
      // turn the shoulder that has least far to go in under you
      const right = wrap(away - e.yaw), left = wrap(away + Math.PI - e.yaw);
      c.arm = Math.abs(right) <= Math.abs(left) ? 1 : 0; act.yaw1 = e.yaw + (c.arm ? right : left);
      c.hit = H.punch.hit; c.time = H.punch.time; c.reach = this.overhead() ?? 5.7;
      this.mark.aim(H.punch.radius);
      audio.play('bulwark_windup', { follow: e.mid, pitch: 0.8, volume: 1.2 });
      g.say('spark', "It's right underneath you! Get clear!", { key: 'prime_under', cooldown: 25, limit: 2, priority: 'urgent', maxWait: 0.4, valid: () => this.act?.move === 'punch' && !this.act.struck });
    }
    this.act = act;
  }
  private launchCue(a: Act) {
    const c = this.e.motion.cue, arc = a.arc!, f = this.e.forward();
    c.rise = arc.rise; c.fall = arc.fall; c.ahead = arc.run.x * f.x + arc.run.z * f.z;
  }
  /** the spot on the floor it goes back to: near you, not on you. Nothing open: back the way it came */
  private wayDown(): Arc | null {
    const from = this.e.pos.clone(), pl = this.e.g.player.pos;
    let best: Arc | null = null, least = Infinity;
    for (const { p, lift } of this.survey?.spots ?? []) {
      const d = p.distanceTo(pl), cost = Math.abs(d - 5) + (d < 3.5 ? 20 : 0) + p.distanceTo(from) * 0.1;
      if (cost < least) { best = new Arc(from, p, lift, H.gravity); least = cost; }
    }
    return best ?? (this.home ? new Arc(from, this.home.clone(), H.lifts[1]!, H.gravity) : null);
  }

  private perform(a: Act, dt: number) {
    const e = this.e, c = e.motion.cue;
    a.t += dt;
    if (a.move === 'punch') { this.punch(a, dt); return; }
    if (a.stage === 'gather') {
      e.rest(dt); e.eyes(a.t * 30);
      if (a.move === 'leap' && !this.track(a, dt)) { this.cancel(); e.animLegs(dt); return; }
      if (a.t > c.time * 0.5) this.jets(dt, 0.35);
      const strain = clamp(a.t / c.time, 0, 1) ** 2 * this.near(1); rumble.hold('prime', 0.22 * strain, 0.6 * strain);
      if (!a.struck && a.t > c.time - 0.22) { a.struck = true; audio.play('prime_leap', { follow: e.mid, volume: 1.3 }); } // the recording's own wind-up: its blast comes as it leaves the floor
      if (a.t < c.time) { c.t = a.t; this.show(a, (a.t / (c.time + (a.arc?.time ?? 1.1)))); e.animLegs(dt, 'gather'); return; }
      this.launch(a);
    }
    if (a.stage === 'air') { this.fly(dt, 0); return; }
    // down
    this.learn();
    c.t = a.t; e.animLegs(dt, 'land');
    if (a.missed && Math.random() < dt * 12) e.g.fx.sparkBurst(e.chest.add(new THREE.Vector3(rnd(-1, 1), rnd(0, 1.4), rnd(-0.6, 0.6))), UP, 6, 0x9fd8ff, 5);
    if (a.t < c.hold + 0.85) return;
    this.act = null;
    if (a.move === 'leap') { this.linger = 0; this.wait = this.grace * H.again; }
    else e.cooldown = Math.max(e.cooldown, 0.5);
  }
  /** Follow you along the walk with the ring, then stop: from there it goes where it said it would. False: you've got away. */
  private track(a: Act, dt: number) {
    const e = this.e, g = e.g, pl = g.player, c = e.motion.cue;
    if (!a.locked) {
      a.lost = this.above ? 0 : a.lost + dt;
      if (a.lost > 0.3) return false;
      const lock = a.t > c.time - H.commit;
      a.plan -= dt;
      if (a.plan <= 0 || lock) {
        a.plan = 0.08;
        // lead you, as long as there is walk there to lead you along
        const left = Math.max(0, c.time - a.t) + (a.arc?.time ?? 1.1);
        for (const k of H.lead) {
          const at = pl.pos.clone().add(new THREE.Vector3(pl.vel.x, 0, pl.vel.z).multiplyScalar(k * left));
          const ground = floorAt(g.physics, at, 1.8);
          if (!ground || Math.abs(ground.point.y - pl.pos.y) > 2) continue;
          const perch = (k ? findPerch : perchNear)(g.physics, ground.point, BODY, a.perch?.drop), arc = perch && this.arcTo(perch.at);
          if (perch && arc) { a.perch = perch; a.arc = arc; break; }
        }
      }
      if (lock) {
        if (!a.arc || !a.perch) return false;
        a.locked = true; this.offer(a);
        audio.play('gate_bolt', { pos: a.arc.to, volume: 0.7, pitch: 0.8 });
      }
    }
    if (a.arc) { e.faceToward(a.arc.to, a.locked ? 9 : 4.5, dt); this.launchCue(a); }
    return true;
  }
  /** HALCYON's chutes keep dropping coolant. Every second leap one of them falls past it, in the open, for whoever sees it */
  private offer(a: Act) {
    const { g } = this.e, arc = a.arc!, t = arc.time * H.coolant;
    if (++this.leaps % 2 || g.canisters.some((c) => !c.dead && c.drop)) return;
    const side = new THREE.Vector3(-arc.run.z, 0, arc.run.x).normalize(), meet = arc.at(t), wait = H.commit + t, high = 7 * wait * wait; // it falls at 14 m/s²
    for (const s of [2.6, -2.6]) {
      const at = meet.clone().addScaledVector(side, s), roof = g.physics.ray(at, UP, high + 2, Q_WORLD), top = at.clone().setY(at.y + 2 + Math.min(high, (roof?.dist ?? 99) - 3.5));
      if (top.y < at.y || !g.physics.ballClear(top, at, 0.4)) continue;
      g.dropCanister(top);
      g.say('spark', 'Coolant in the air! Shoot it!', { key: 'coolant_air', cooldown: 30, limit: 3, priority: 'urgent', maxWait: 0.3, valid: () => this.airborne && !this.act?.crash });
      return;
    }
  }
  private show(a: Act, k: number) {
    const to = a.arc?.to ?? a.perch?.at;
    if (!to) return;
    a.to ??= to.clone();
    a.to.lerp(to, a.locked ? 0.35 : 0.22);
    this.mark.update(a.to, clamp(k, 0, 1), a.locked, this.e.g.time.now);
  }

  private launch(a: Act) {
    const e = this.e, g = e.g, arc = a.arc!, over = a.t - e.motion.cue.time;
    a.stage = 'air'; a.t = Math.max(0, over); a.yaw0 = e.yaw;
    if (a.move === 'leap') { this.home = e.pos.clone(); a.yaw1 = e.yaw + wrap(a.perch!.yaw - e.yaw); e.motion.cue.spin = (a.yaw1 - a.yaw0) / arc.time; }
    e.motion.cue.time = arc.time; this.ghosted(true);
    this.perched = false;
    // the floor takes the push
    const f = e.pos.clone().add(new THREE.Vector3(0, 0.15, 0));
    g.fx.groundBlast(f, 26, 7); g.fx.sparkBurst(f, UP, 40, 0xffa050, 10); g.fx.flash(f, 0xff8a3a, 70, 11, 0.2); g.fx.addTrauma(this.near(0.35));
    audio.play('steam_burst', { follow: e.mid, volume: 1 });
    quake(g, e.pos, { power: 0.4 });
  }
  /** Along the arc. Nothing in the air can change its mind: not gunfire, not ice (`statue`: frozen on the way) */
  fly(dt: number, advance: number, statue = false) {
    const a = this.act!, e = this.e, arc = a.arc!, c = e.motion.cue;
    a.t += advance;
    const u = clamp(a.t / arc.time, 0, 1), turn = 0.6 * u + 0.4 * smoothstep(u, 0, 1);
    arc.at(Math.min(a.t, arc.time), e.pos);
    if (!statue) e.yaw = a.yaw0 + (a.yaw1 - a.yaw0) * turn;
    e.place();
    if (!a.crash) this.show(a, (c.time * 0.5 + a.t) / (c.time * 0.5 + arc.time));
    this.approach(a, arc.time - a.t);
    if (a.crash) this.topple = Math.min(0.75, this.topple + dt * 1.15);
    if (a.t < arc.time) {
      c.t = a.t;
      if (!statue) {
        e.animLegs(dt, 'air');
        if (u < 0.4) this.jets(dt, 1 - u / 0.4);
      } else e.root.position.copy(e.pos);
      return;
    }
    this.touch(a, statue); c.t = a.t = Math.max(0.001, a.t - arc.time);
    if (statue) { this.act = null; e.root.position.copy(e.pos); } else e.animLegs(dt, 'land');
  }
  /** What it is like to stand under it: its shadow closes on you and the light goes; the music and the hall fall away, and
   *  there is only the air it is pushing in front of it. */
  private approach(a: Act, left: number) {
    const e = this.e, g = e.g, pl = g.player, d = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z), dy = e.pos.y - pl.pos.y;
    this.shadow.update(e.pos, 2.5);
    if (d < H.under * 1.6 && dy > -1) g.shade = Math.max(g.shade, smoothstep(H.under * 1.6 - d, 0, H.under * 0.9) * clamp(1.3 - dy / 9, 0, 1));
    if (a.crash || pl.dead) return;
    const there = a.arc!.to.distanceTo(pl.pos);
    if (a.move === 'leap' && there < H.hushWithin) {
      if (!this.coming && left < H.windup) this.coming = audio.play('prime_fall', { pos: a.arc!.to, volume: 1.9, swell: H.windup * 0.95, interruptible: true }) ?? (() => {});
      if (!this.quiet && left < H.hush) { this.quiet = true; audio.hush(true); }
    }
    const k = clamp(1 - left / 0.7, 0, 1) ** 2 * clamp(1.2 - there / 12, 0, 1); rumble.hold('prime', 0.1 * k, 0.55 * k);
  }
  /** the quiet is over, however it ended */
  private arrive() { this.shadow.hide(); this.coming?.(); this.coming = undefined; if (this.quiet) { this.quiet = false; audio.hush(false); } }
  /** frozen solid in the air: the blast takes the way off it, and it drops */
  shotDown() {
    const a = this.act;
    if (!a || a.stage !== 'air' || a.crash) return;
    const e = this.e, fall = dropFrom(e.g.physics, a.arc!, a.t, BODY);
    a.crash = true; this.topple = 0; this.unmark(); this.arrive();
    if (fall) { a.arc = fall; a.t = 0; a.move = 'hop'; a.perch = null; }
    e.g.fx.shards(e.chest, 60, e.g.fx.iceMat, 0.14, 9, 1.4); e.g.fx.flash(e.chest, 0xcff2ff, 130, 18, 0.3); e.g.hitstop(0.07); e.g.fx.addTrauma(0.25);
    audio.play('ice_creak', { follow: e.mid, volume: 1.2 });
  }
  private touch(a: Act, statue: boolean) {
    const e = this.e, g = e.g, pl = g.player, c = e.motion.cue, up = a.move === 'leap';
    a.stage = 'land'; e.pos.copy(a.arc!.to); this.perched = up; this.linger = 0.25; this.unmark(); this.arrive(); e.place();
    if (a.crash && statue) { this.smash(up); return; }
    if (up && a.perch) { this.perch = a.perch; this.look(a.perch); }
    // shot to pieces on the way (or frozen): it only falls there
    const spent = statue || e.reel > 0, R = up ? H.radius : H.hopRadius;
    const dx = pl.pos.x - e.pos.x, dz = pl.pos.z - e.pos.z, d = Math.hypot(dx, dz), dy = pl.pos.y - e.pos.y;
    const level = Math.abs(dy) < 0.7, hit = !spent && !pl.dead && ((level && d < R) || (d < H.body && dy > -0.5 && dy < 4));
    if (hit) {
      pl.damage(up ? H.damage : H.hopDamage, e.chest);
      if (up) this.over(a.perch!.drop);
      else pl.impulse(new THREE.Vector3(dx, 0, dz).setLength(8).setY(6));
    }
    a.missed = up && !hit;
    c.dazed = a.missed; c.hold = up ? (a.missed ? H.daze : H.settle) : 0.12; c.time = c.hold + 0.85;
    if (!spent) e.spend(); // that was its rush
    if (a.missed && !spent) g.say('spark', "It landed badly! Hit the cell on its back!", { key: 'prime_dazed', cooldown: 20, limit: 2, priority: 'urgent', maxWait: 0.8, valid: () => this.dazed && !e.dead });
    const f = e.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), k = up ? 1 : 0.75;
    g.fx.addTrauma(this.near(0.7 * k)); if (d < 14) g.hitstop(0.05);
    g.fx.groundBlast(f, 44, 11); g.fx.sparkBurst(f, UP, 80, 0xffb060, 14); g.fx.flash(f, 0xff9a4a, 150 * k, 16, 0.25);
    audio.play('prime_land', { follow: e.mid, volume: up ? 1.5 : 1.15, pitch: up ? 1 : 1.06 }); audio.play('impact_sub', { follow: e.mid, volume: 0.7 * k }); audio.play('bulwark_slam', { follow: e.mid, volume: 1.1 * k, pitch: 0.82 }); // the boom, and the crunch that small speakers can carry
    if (d < H.ring && !pl.dead) audio.play('ears_ring', { bypass: true, volume: 1 - 0.7 * d / H.ring });
    const drop = a.perch?.drop; quake(g, e.pos, { power: k, along: up && drop ? new THREE.Vector3(-drop.z, 0, drop.x) : undefined });
    if (up) { audio.play('structure_strain', { follow: e.mid, volume: 0.9 }); this.shake(e.pos, a.perch!.drop); }
  }

  /** It comes down as a block of ice, and breaks: the hammer blow it was working up to, landed on itself */
  private smash(up: boolean) {
    const e = this.e, g = e.g, f = e.pos.clone().add(new THREE.Vector3(0, 0.2, 0));
    this.act = null; this.perched = up; this.linger = 0.4;
    audio.play('prime_crash', { follow: e.mid, volume: 1.5 }); audio.play('impact_sub', { follow: e.mid, volume: 1 });
    g.fx.groundBlast(f, 44, 12); g.fx.shards(f, 60, g.fx.iceMat, 0.24, 13, 2);
    quake(g, e.pos, { power: 1 });
    e.breakIce();
    g.hud.sticker('SHOT OUT OF THE AIR');
    g.say('spark', 'You knocked it right out of the air!', { priority: 'urgent', maxWait: 3, limit: 2, key: 'prime_shot_down' });
  }

  /** From below: a shoulder under you, a fist drawn back, and the walk jumps. */
  private punch(a: Act, dt: number) {
    const e = this.e, g = e.g, c = e.motion.cue, pl = g.player, K = H.punch, side = c.arm ? 1 : -1;
    e.rest(dt); e.eyes(a.t * 30); c.t = a.t;
    if (a.t < K.hit) rumble.hold('prime', 0.15 * a.t / K.hit, 0.5 * (a.t / K.hit) ** 2 * this.near(1));
    if (a.t < K.hit * 0.6) e.yaw += clamp(a.yaw1 - e.yaw, -K.turn * dt, K.turn * dt);
    // the knuckles come up straight over the shoulder
    const fist = new THREE.Vector3(Math.cos(e.yaw), 0, -Math.sin(e.yaw)).multiplyScalar(side * 0.64 * e.scale).add(e.pos);
    if (!a.to && pl.pos.y > e.pos.y + H.over) a.to = fist.clone().setY(floorAt(g.physics, pl.pos, 3)?.point.y ?? pl.pos.y);
    if (a.to) { a.to.x = fist.x; a.to.z = fist.z; }
    if (a.t < K.hit) { if (a.to) this.mark.update(a.to, a.t / K.hit, a.t > K.hit * 0.6, g.time.now); }
    else if (!a.struck) {
      a.struck = true; this.unmark();
      const top = a.to ?? fist.setY(e.pos.y + c.reach), d = Math.hypot(pl.pos.x - top.x, pl.pos.z - top.z), dy = pl.pos.y - top.y;
      if (!pl.dead && d < K.radius && dy > -1.2 && dy < 0.8) {
        pl.damage(K.damage, top);
        const perch = perchNear(g.physics, pl.pos, BODY);
        this.over(perch?.drop ?? pl.pos.clone().sub(e.pos).setY(0).normalize());
      }
      const under = top.clone().setY(e.pos.y + c.reach);
      g.fx.groundBlast(top, 22, 6); g.fx.sparkBurst(under, { x: 0, y: -1, z: 0 }, 50, 0xffb060, 11); g.fx.sparkBurst(top, UP, 50, 0xffb060, 10); g.fx.flash(top, 0xff9a4a, 90, 10, 0.2);
      g.fx.addTrauma(this.near(0.6)); g.hitstop(0.05);
      audio.play('walk_punch', { pos: top, volume: 1.5 }); audio.play('impact_sub', { pos: top, volume: 0.8 }); audio.play('structure_strain', { pos: top, volume: 0.8 });
      const drop = this.perch?.drop; quake(g, top, { power: 0.6, along: drop && new THREE.Vector3(-drop.z, 0, drop.x) });
    }
    e.animLegs(dt, 'punch');
    if (a.t < K.time) return;
    this.act = null; this.wait = this.grace * H.again; e.cooldown = Math.max(e.cooldown, 0.6);
  }

  // ------------------------------------------------------------------ helpers
  /** you go up and over the rail, whatever you were leaning on */
  private over(dir: THREE.Vector3) {
    const pl = this.e.g.player;
    pl.dashTime = 0; pl.vel.set(0, 0, 0); pl.impulse(new THREE.Vector3(dir.x * 2, H.throwUp, dir.z * 2));
    pl.throwOver(dir, 1.05);
    this.thrown = { dir: dir.clone(), t: H.throwFor, deck: pl.pos.y };
  }
  private throwing(dt: number) {
    const o = this.thrown, pl = this.e.g.player;
    if (!o) return;
    o.t -= dt;
    // sideways only once your boots are over the rail: before that it would just press you against it
    if (pl.pos.y > o.deck + 1.05) { pl.vel.x = o.dir.x * H.throwOut; pl.vel.z = o.dir.z * H.throwOut; }
    if (o.t <= 0 || pl.dead) this.thrown = null;
  }
  private near(k: number) { return k * clamp(1.25 - this.e.pos.distanceTo(this.e.g.player.pos) / 24, 0.15, 1); }
  /** its exhaust stacks, blowing down and back as it shoves off */
  private jets(dt: number, k: number) {
    const e = this.e, back = e.forward().negate();
    for (const s of [-1, 1]) if (Math.random() < dt * 55 * k) {
      const at = e.biped.torso.localToWorld(new THREE.Vector3(s * 0.3, 1.1, 0.34));
      e.g.fx.smoke.spawn(at, back.clone().multiplyScalar(rnd(2, 4)).add(new THREE.Vector3(rnd(-0.4, 0.4), rnd(-1.5, 0.5), rnd(-0.4, 0.4))), new THREE.Color(0.62, 0.66, 0.7), rnd(0.12, 0.22), rnd(0.35, 0.7), -0.3, 1.4, 1.5, 0.26 * k + 0.08);
    }
  }
  /** the walk rings: dust shaken off its edge, falling into the hall */
  private shake(at: THREE.Vector3, drop: THREE.Vector3) {
    const along = new THREE.Vector3(-drop.z, 0, drop.x), fx = this.e.g.fx;
    for (let i = 0; i < 40; i++) {
      const d = rnd(-7, 7), p = at.clone().addScaledVector(along, d).addScaledVector(drop, BODY.heel + 0.1).setY(at.y - 0.25);
      this.e.g.after(Math.abs(d) * 0.03, () => fx.smoke.spawn(p, new THREE.Vector3(rnd(-0.3, 0.3), rnd(-1.5, -0.3), rnd(-0.3, 0.3)), new THREE.Color(0.42, 0.42, 0.44), rnd(0.12, 0.3), rnd(0.8, 1.6), 2.2, 0.6, 0.7, 0.3));
    }
  }
  /** In the air, and until you are clear of it, shots hit it but you can't be caught inside it. */
  private ghosted(on: boolean) { if (this.ghost !== on) { this.ghost = on; this.e.collider.setCollisionGroups(on ? G_ENEMY_PART : G_ENEMY); } }
  private solid() {
    if (!this.ghost || this.airborne) return;
    const { pos, radius } = this.e, pl = this.e.g.player.pos;
    if (Math.hypot(pl.x - pos.x, pl.z - pos.z) > radius + 0.55 || pl.y > pos.y + 6 || pl.y < pos.y - 2) this.ghosted(false);
  }
  private unmark() { this.mark.hide(); }
  /** drop whatever it was doing. In the air there is no stopping: it lands first */
  cancel() { if (this.airborne) return; this.arrive(); this.act = null; this.unmark(); }
  reset() { this.act = null; this.perched = false; this.perch = this.survey = this.next = null; this.wait = 0; this.unmark(); this.arrive(); this.topple = 0; if (!this.e.dead) this.ghosted(false); }
  dispose() { this.arrive(); this.mark.dispose(); this.shadow.dispose(); }
}
