// The Spire Lift closes on Deck 2 and carries the Engineer toward Hydroponics.
// The farewell plays over a moving car. The actual stop belongs to the next story level.
import * as THREE from 'three';
import { Kit } from '../../render/models';
import { SPIRE } from './build';
import { LiftCar, CAR_HALF, GATE_UP, blk, plateTexture } from '../shared/liftcar';
import { audio } from '../../audio';
import type { Game } from '../../game/game';

export const PRIME_FAREWELL = 'prime-farewell';
const LIFT_FAREWELL = 'spire-farewell';
const SHAFT_ROPE_TOP = SPIRE.top - 1.1;
const CW_Z = -108.5, CW_H = 3.2, CW_TOP0 = SPIRE.landing + 3.6;
const GATE_TIME = 0.92, HORN_TIME = 1.12, BRAKE_TIME = 2.05;
const FADE_TIME = 1.5, BLACK_TIME = 0.22;
const ACCEL_TIME = 1.35, CRUISE_SPEED = 2.05, CRUISE_END = 5.1;
const HEIGHT = SPIRE.landing - SPIRE.y0;
const APPROACH_START = CRUISE_SPEED * (CRUISE_END - ACCEL_TIME / 2);
const APPROACH_ROOM = HEIGHT - APPROACH_START - 1.65;

/** Accelerate and climb, then ease into the approach with clearance below the sill for any dialogue pace. */
export function liftTravel(t: number): number {
  if (t <= 0) return 0;
  if (t < ACCEL_TIME) return CRUISE_SPEED * t * t / (2 * ACCEL_TIME);
  if (t <= CRUISE_END) return CRUISE_SPEED * (t - ACCEL_TIME / 2);
  return APPROACH_START - APPROACH_ROOM * Math.expm1(-CRUISE_SPEED * (t - CRUISE_END) / APPROACH_ROOM);
}

export class SpireLift {
  active = false;
  carY = SPIRE.y0;
  private t = 0;
  private climbT = -1;
  private fadeT = -1;
  private lc: LiftCar;
  private cw = new THREE.Group();
  private ropes: THREE.Mesh[] = [];
  private cwRopes: THREE.Mesh[] = [];
  private sag = 0;
  private sagVel = 0;
  private nextClack = 0;
  private cwPassed = false;
  private done = false;

  get climbing() { return this.climbT >= 0; }

  constructor(private g: Game) {
    const { mats: M, scene } = g;
    this.lc = new LiftCar(g, SPIRE.x, SPIRE.y0, SPIRE.z);

    // The counterweight drops in the recess behind the cage.
    const ck = new Kit();
    for (const sx of [-1, 1]) ck.add(M.hullDark, blk(sx * 1.05 - 0.08, 0, -0.32, sx * 1.05 + 0.08, CW_H, 0.32));
    ck.add(M.hullDark, blk(-1.1, CW_H - 0.25, -0.3, 1.1, CW_H, 0.3), blk(-1.1, 0, -0.3, 1.1, 0.25, 0.3));
    for (let i = 0; i < 9; i++) ck.add(i % 4 === 0 ? M.hazard : M.robotDark, blk(-0.95, 0.3 + i * 0.29, -0.26, 0.95, 0.3 + i * 0.29 + 0.27, 0.26, 0.02));
    ck.into(this.cw);
    this.cw.position.set(SPIRE.x, CW_TOP0 - CW_H, CW_Z);
    scene.add(this.cw);

    const unit = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
    unit.translate(0, 0.5, 0);
    for (const [x, z] of [[-0.18, -0.06], [-0.06, 0.06], [0.06, -0.06], [0.18, 0.06]]) {
      const r = new THREE.Mesh(unit, M.pipe); r.position.set(SPIRE.x + x, 0, SPIRE.z + z); scene.add(r); this.ropes.push(r);
      const c = new THREE.Mesh(unit, M.pipe); c.position.set(SPIRE.x + x * 2, 0, CW_Z + z); scene.add(c); this.cwRopes.push(c);
    }

    // The sill fascia faces riders looking up. Its pale green light is visible from farther down the shaft.
    const label = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 0.55), new THREE.MeshBasicMaterial({
      map: plateTexture([[`DECK ${SPIRE.deck}`, 52, '#a9eacb'], [SPIRE.destination, 58, '#e7fff0']], 768, 144, '#10231f', '#5b997f'),
      toneMapped: false,
    }));
    label.position.set(SPIRE.x, SPIRE.landing - 0.58, SPIRE.south - 0.243);
    label.rotation.y = Math.PI;
    scene.add(label);

    this.place(SPIRE.y0);
    this.drawScreen(true, 0, 0);
  }

  start() {
    if (this.active) return;
    this.active = true;
    audio.play('lift_gate', { pos: this.lc.gatePos() });
    audio.setMusicCue('lift');
  }

  /** A checkpoint restart aboard the cage puts you back on its current deck. */
  reseat() {
    if (!this.active) return;
    this.g.player.teleport(new THREE.Vector3(SPIRE.x, this.carY, SPIRE.z + 1), 0);
  }

  private launch() {
    this.climbT = 0;
    const g = this.g, lc = this.lc;
    audio.play('lift_start');
    g.fx.addTrauma(0.32);
    this.sagVel = -0.9;
    lc.lamp.def.flicker = 'faulty';
    g.fx.sparkBurst(lc.local(2.7, 4.45, 0), new THREE.Vector3(0, -1, 0), 18, 0xffc080, 3);

    g.dialogue.flush('urgent');
    const lines = { priority: 'story' as const, group: LIFT_FAREWELL };
    g.say('spark', 'Up we go. Get you to the transmitter, call Earth — and everybody goes home.', lines);
    g.say('halcyon', 'There is no one to call, Engineer.', {
      ...lines, cue: false,
      onStart: () => audio.stopMusic(),
    });
  }

  update(dt: number) {
    if (!this.active || this.done) return;
    const g = this.g, lc = this.lc;
    const prevT = this.t;
    this.t += dt;
    const t = this.t, crossed = (at: number) => prevT < at && t >= at;
    const gate = Math.min(1, t / GATE_TIME), seated = Math.max(0, t - GATE_TIME);
    const bounce = 0.03 * Math.max(0, Math.sin(seated * 18)) * Math.exp(-seated * 8);
    lc.gate.position.y = GATE_UP * (1 - gate * gate) + bounce;
    if (crossed(GATE_TIME)) g.fx.addTrauma(0.12);
    if (crossed(HORN_TIME)) {
      audio.play('lift_klaxon', { pos: lc.lamp.pos });
      for (const b of lc.beacons) b.on = true;
      lc.button.emissive.setHex(0xffb020);
    }

    const prevClimbT = this.climbT;
    if (prevClimbT >= 0) this.climbT += dt;
    else if (t >= BRAKE_TIME && !g.dialogue.pending(PRIME_FAREWELL)) this.launch();
    if (prevClimbT < 1.1 && this.climbT >= 1.1) lc.lamp.def.flicker = 'hum';

    this.sagVel += (-this.sag * 90 - this.sagVel * 9) * dt;
    this.sag += this.sagVel * dt;
    const travel = liftTravel(this.climbT), y = SPIRE.y0 + travel + this.sag * 0.06;
    const dy = y - this.carY;
    this.place(y);
    this.carryRider(y, dy);

    const v = (liftTravel(this.climbT + 0.05) - travel) / 0.05;
    const speed = v / CRUISE_SPEED;
    if (speed > 0.05) g.fx.trauma = Math.max(g.fx.trauma, 0.08 + 0.10 * speed);
    if (travel >= this.nextClack + 2 && speed > 0.1) {
      this.nextClack = Math.floor(travel / 2) * 2;
      audio.play('lift_clack', { pos: lc.local(this.nextClack % 4 ? -2.7 : 2.7, 2, 0), volume: 0.4 + 0.6 * speed, pitch: 0.9 + 0.2 * speed });
    }
    if (!this.cwPassed && this.cwY(y) + CW_H / 2 < y + 2.2) {
      this.cwPassed = true;
      audio.play('lift_pass', { pos: new THREE.Vector3(SPIRE.x, y + 2.2, CW_Z), volume: 0.9, pitch: 0.7 });
      g.fx.addTrauma(0.08);
    }

    this.drawScreen(false, travel, v);
    if (this.fadeT < 0 && this.climbT >= ACCEL_TIME && !g.dialogue.pending(LIFT_FAREWELL)) this.fadeT = 0;
    if (this.fadeT < 0) return;
    this.fadeT += dt;
    g.hud.fade(THREE.MathUtils.smootherstep(this.fadeT, 0, FADE_TIME));
    if (this.fadeT >= FADE_TIME + BLACK_TIME) { this.done = true; g.finishLevel(); }
  }

  private carryRider(y: number, dy: number) {
    const g = this.g, p = g.player;
    p.pos.y = Math.max(p.pos.y + dy, y);
    if (p.pos.y <= y + 0.001) { p.vel.y = Math.max(0, p.vel.y); p.grounded = true; p.lastGrounded = g.time.now; }
    const lim = CAR_HALF - 0.38;
    const x = THREE.MathUtils.clamp(p.pos.x, SPIRE.x - lim, SPIRE.x + lim);
    const z = THREE.MathUtils.clamp(p.pos.z, SPIRE.z - lim, SPIRE.z + lim);
    if (p.pos.x !== x) { p.pos.x = x; p.vel.x = 0; }
    if (p.pos.z !== z) { p.pos.z = z; p.vel.z = 0; }
    p.body.setNextKinematicTranslation({ x: p.pos.x, y: p.pos.y + 0.9, z: p.pos.z });
  }

  private cwY(carY: number) { return CW_TOP0 - CW_H - (carY - SPIRE.y0); }

  private place(y: number) {
    this.carY = y;
    this.lc.place(y);
    const hitch = y + 5.1;
    for (const r of this.ropes) { r.position.y = hitch; r.scale.y = Math.max(0.01, SHAFT_ROPE_TOP - hitch); }
    const cy = this.cwY(y); this.cw.position.y = cy;
    for (const r of this.cwRopes) { r.position.y = cy + CW_H; r.scale.y = Math.max(0.01, SHAFT_ROPE_TOP - cy - CW_H); }
  }

  private drawScreen(force: boolean, travel: number, v: number) {
    const ascending = this.climbT >= 0, locked = this.t >= GATE_TIME;
    const state = ascending ? 'ASCENDING' : !this.active ? 'READY' : locked ? 'GATE LOCKED' : 'GATE CLOSING';
    this.lc.drawScreen({
      deck: SPIRE.deck - 1, state, ascending, arrived: false, active: this.active,
      gate: !this.active ? 'OPEN' : locked ? 'LOCKED' : '···', brake: ascending ? 'OFF' : 'SET', speed: v,
      chevrons: ascending ? (this.climbT * 3) % 1 : null,
      pos01: travel / HEIGHT, ticks: 2, from: 'D2', to: `D${SPIRE.deck} ${SPIRE.destination}`, blink: Math.floor(this.t * 2.5) % 2,
    }, force);
  }
}
