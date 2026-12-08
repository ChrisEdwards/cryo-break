// The Spire Lift: a freight car that really climbs its shaft at the end of the level.
// The car is the floor of zone G. Step on and the gate rattles down behind you, the horn sounds, the brake dumps and the
// hoist takes the weight. You can walk around and look about while it climbs past sealed landings, the ladder, the rail
// brackets and the counterweight coming the other way, until the foundry's furnace light floods in from above.
import * as THREE from 'three';
import { Kit } from '../../render/models';
import { SPIRE } from './build';
import { LiftCar, CAR_HALF, GATE_UP, blk, plateTexture } from '../shared/liftcar';
import { audio } from '../../audio';
import type { Game } from '../../game/game';

const HALF = CAR_HALF;
const SHAFT_ROPE_TOP = SPIRE.top - 1.1; // the sheave
const CW_Z = -108.5, CW_H = 3.2, CW_TOP0 = 36; // counterweight starts high and passes the car mid-ride
// timeline (seconds after the trigger)
const T_GATE = 1.0, T_HORN = 1.3, T_BRAKE = 2.6, T_MOVE = 2.9, ACC = 2.0, DEC = 2.4, TRAVEL = 9.4;
const T_ARRIVE = T_MOVE + TRAVEL, T_FADE = T_ARRIVE + 0.3, T_END = T_FADE + 2.6;
const HEIGHT = SPIRE.foundry - SPIRE.y0;
const VMAX = HEIGHT / (TRAVEL - (ACC + DEC) / 2);

/** distance travelled t seconds into the run: linear ramp up, cruise, linear ramp down (trapezoidal velocity) */
export function liftTravel(t: number): number {
  if (t <= 0) return 0;
  if (t >= TRAVEL) return HEIGHT;
  if (t < ACC) return 0.5 * (VMAX / ACC) * t * t;
  const sa = 0.5 * VMAX * ACC;
  if (t < TRAVEL - DEC) return sa + VMAX * (t - ACC);
  const r = TRAVEL - t;
  return HEIGHT - 0.5 * (VMAX / DEC) * r * r;
}

export class SpireLift {
  /** the climb has begun (gate closing onwards) */
  active = false;
  /** player is aboard and the ride owns their vertical position */
  get riding() { return this.active; }
  t = 0;
  carY = SPIRE.y0;
  private lc: LiftCar;
  private car: THREE.Group;
  private gate: THREE.Group;
  private cw = new THREE.Group();
  private ropes: THREE.Mesh[] = [];
  private cwRopes: THREE.Mesh[] = [];
  private get lamp() { return this.lc.lamp; }
  private get beacons() { return this.lc.beacons; }
  private get button() { return this.lc.button; }
  private sag = 0; private sagVel = 0;
  private nextClack = 0; private passed = new Set<number>(); private cwPassed = false;
  private done = false;
  private beats = new Set<string>();

  constructor(private g: Game) {
    const M = g.mats, scene = g.scene;
    this.lc = new LiftCar(g, SPIRE.x, SPIRE.y0, SPIRE.z);
    this.car = this.lc.car; this.gate = this.lc.gate;

    // ---------------- the counterweight, coming down its recess in the north wall
    const ck = new Kit();
    for (const sx of [-1, 1]) ck.add(M.hullDark, blk(sx * 1.05 - 0.08, 0, -0.32, sx * 1.05 + 0.08, CW_H, 0.32));
    ck.add(M.hullDark, blk(-1.1, CW_H - 0.25, -0.3, 1.1, CW_H, 0.3), blk(-1.1, 0, -0.3, 1.1, 0.25, 0.3));
    for (let i = 0; i < 9; i++) ck.add(i % 4 === 0 ? M.hazard : M.robotDark, blk(-0.95, 0.3 + i * 0.29, -0.26, 0.95, 0.3 + i * 0.29 + 0.27, 0.26, 0.02));
    ck.into(this.cw);
    this.cw.position.set(0, CW_TOP0 - CW_H, CW_Z);
    scene.add(this.cw);

    // ---------------- hoist ropes (unit cylinders, stretched every frame between hitch and sheave)
    const ropeMat = M.pipe, unit = new THREE.CylinderGeometry(0.014, 0.014, 1, 6); unit.translate(0, 0.5, 0);
    for (const [x, z] of [[-0.18, -0.06], [-0.06, 0.06], [0.06, -0.06], [0.18, 0.06]]) {
      const r = new THREE.Mesh(unit, ropeMat); r.position.set(x, 0, SPIRE.z + z); scene.add(r); this.ropes.push(r);
      const c = new THREE.Mesh(unit, ropeMat); c.position.set(x * 2, 0, CW_Z + z); scene.add(c); this.cwRopes.push(c);
    }

    // ---------------- landing plates: which deck you're passing
    SPIRE.labels.forEach((label, i) => {
      const [deck, name] = label.split(' · ');
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.62), new THREE.MeshStandardMaterial({ map: plateTexture([[deck, 64, '#f0c030'], [name, 38, '#c8ccd0']]), roughness: 0.7, metalness: 0.2 }));
      m.position.set(0, SPIRE.landings[i] + 4.15, -102.02); m.rotation.y = Math.PI; scene.add(m);
    });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.62), new THREE.MeshBasicMaterial({ map: plateTexture([['DECK 6', 64, '#ffb040'], ['FOUNDRY', 40, '#ffd8a0']], 512, 160, '#140802', '#ff7a20'), toneMapped: false, color: new THREE.Color(0.9, 0.9, 0.9) }));
    fl.position.set(0, SPIRE.foundry + 4.15, -102.02); fl.rotation.y = Math.PI; scene.add(fl);

    this.place(SPIRE.y0);
    this.drawScreen(true);
  }

  start() {
    if (this.active) return;
    this.active = true; this.t = 0;
    audio.play('lift_gate', { pos: this.gatePos() });
    this.g.dialogue.flush('urgent'); // nothing from the atrium matters now
    this.g.say('spark', "Gate's down. Hold on to something — it's a long way up.", { priority: 'story' });
  }

  /** call once per frame (game time). Moves the car, the counterweight and the ropes; owns the rider while it runs. */
  update(dt: number) {
    if (!this.active) { this.place(this.carY); return; }
    const g = this.g, p = g.player, prevT = this.t;
    this.t += dt;
    const t = this.t, crossed = (at: number) => prevT < at && t >= at;
    // gate: drops under its own weight, bounces once on the sill
    const gt = Math.min(1, t / T_GATE);
    this.gate.position.y = GATE_UP * (1 - gt * gt) + (t > T_GATE ? Math.max(0, Math.sin((t - T_GATE) * 18) * 0.03 * Math.exp(-(t - T_GATE) * 8)) : 0);
    if (crossed(T_GATE)) { g.fx.addTrauma(0.12); this.drawScreen(true); }
    if (crossed(T_HORN)) { audio.play('lift_klaxon', { pos: this.lamp.pos }); for (const b of this.beacons) b.on = true; this.button.emissive.setHex(0xffb020); }
    if (crossed(T_BRAKE)) {
      audio.play('lift_start'); g.fx.addTrauma(0.32);
      this.sagVel = -0.9; this.lamp.def.flicker = 'faulty'; // the brake dumps: the car drops a hair on its ropes and the lamp stutters
      g.fx.sparkBurst(new THREE.Vector3(2.7, this.carY + 4.45, SPIRE.z), { x: 0, y: -1, z: 0 } as THREE.Vector3, 18, 0xffc080, 3);
    }
    if (crossed(T_BRAKE + 1.1)) this.lamp.def.flicker = 'hum';
    if (crossed(T_MOVE + 1.2)) this.g.say('halcyon', 'Nothing up there but furnaces and cold. Come back down when you are tired.');
    if (crossed(T_ARRIVE)) { audio.play('lift_stop', { pos: this.lamp.pos }); g.fx.addTrauma(0.4); this.sagVel = -1.3; this.drawScreen(true); }
    // ride height: travel profile + a spring for the rope stretch at the jolts
    this.sagVel += (-this.sag * 90 - this.sagVel * 9) * dt; this.sag += this.sagVel * dt;
    const travel = liftTravel(t - T_MOVE), y = SPIRE.y0 + travel + this.sag * 0.06;
    const dy = y - this.carY;
    this.place(y);
    const v = t > T_MOVE && t < T_ARRIVE ? (liftTravel(t - T_MOVE + 0.05) - travel) / 0.05 : 0;
    // the rider: carried up with the deck, free to walk and look, kept inside the cage
    p.pos.y = Math.max(p.pos.y + dy, y);
    if (p.pos.y <= y + 0.001) { p.vel.y = Math.max(0, p.vel.y); p.grounded = true; p.lastGrounded = g.time.now; }
    const lim = HALF - 0.38;
    if (Math.abs(p.pos.x - SPIRE.x) > lim) { p.pos.x = SPIRE.x + Math.sign(p.pos.x - SPIRE.x) * lim; p.vel.x = 0; }
    if (p.pos.z < SPIRE.z - lim) { p.pos.z = SPIRE.z - lim; p.vel.z = 0; }
    if (p.pos.z > SPIRE.z + HALF - 0.4) { p.pos.z = SPIRE.z + HALF - 0.4; p.vel.z = 0; }
    p.body.setNextKinematicTranslation({ x: p.pos.x, y: p.pos.y + 0.9, z: p.pos.z });
    // the climb, felt: a hum in the frame, a clack at every rail joint, landings and the counterweight whipping past
    const speed = v / VMAX;
    if (speed > 0.05) g.fx.trauma = Math.max(g.fx.trauma, 0.1 + 0.12 * speed);
    if (travel >= this.nextClack + 2 && speed > 0.1) {
      this.nextClack = Math.floor(travel / 2) * 2;
      audio.play('lift_clack', { pos: new THREE.Vector3(SPIRE.x + (Math.random() < 0.5 ? -2.7 : 2.7), y + 2, SPIRE.z), volume: 0.4 + 0.6 * speed, pitch: 0.9 + 0.2 * speed });
      if (speed > 0.6) g.fx.addTrauma(0.03);
    }
    for (const ly of SPIRE.landings) if (!this.passed.has(ly) && y + 1.6 > ly + 1.75) {
      this.passed.add(ly); audio.play('lift_pass', { pos: new THREE.Vector3(0, ly + 1.8, -101.8), volume: 0.8 });
    }
    const cwY = this.cwY(y);
    if (!this.cwPassed && cwY + CW_H / 2 < y + 2.2) { this.cwPassed = true; audio.play('lift_pass', { pos: new THREE.Vector3(0, y + 2.2, CW_Z), volume: 1, pitch: 0.7 }); g.fx.addTrauma(0.08); }
    // nearing the foundry: furnace light warms the shaft, embers drift down past the car
    const near = THREE.MathUtils.clamp((travel - (HEIGHT - 14)) / 14, 0, 1);
    if (near > 0) {
      g.tintAtmosphere(near);
      const n = Math.floor(near * 60 * dt + Math.random());
      for (let i = 0; i < n; i++) g.fx.glow.spawn(
        new THREE.Vector3(SPIRE.x + (Math.random() - 0.5) * 5, y + 5 + Math.random() * 6, SPIRE.z + (Math.random() - 0.5) * 5),
        new THREE.Vector3((Math.random() - 0.5) * 0.6, -0.8 - Math.random() * 1.6, (Math.random() - 0.5) * 0.6),
        new THREE.Color().setHSL(0.06 + Math.random() * 0.04, 1, 0.55), 0.03 + Math.random() * 0.05, 2.5 + Math.random() * 2, 0, 0.3);
      if (!this.beats.has('foundry') && near > 0.35) { this.beats.add('foundry'); g.say('spark', "…That's the foundry loader. We're not equipped for that. Yet."); }
    }
    this.drawScreen(false, travel, v);
    if (t > T_FADE) g.hud.fade(Math.min(1, (t - T_FADE) / (T_END - T_FADE - 0.3)));
    if (t > T_END && !this.done) { this.done = true; g.finishLevel(); }
  }

  private cwY(carY: number) { return CW_TOP0 - CW_H - (carY - SPIRE.y0); }
  private gatePos() { return this.lc.gatePos(); }

  private place(y: number) {
    this.carY = y;
    this.lc.place(y);
    const hitch = y + 5.1;
    for (const r of this.ropes) { r.position.y = hitch; r.scale.y = Math.max(0.01, SHAFT_ROPE_TOP - hitch); }
    const cy = this.cwY(y); this.cw.position.y = cy;
    for (const r of this.cwRopes) { r.position.y = cy + CW_H; r.scale.y = Math.max(0.01, SHAFT_ROPE_TOP - cy - CW_H); }
  }

  /** the pedestal's status screen: deck readout, direction, gate and brake state, speed */
  private drawScreen(force: boolean, travel = 0, v = 0) {
    const y = SPIRE.y0 + travel;
    const decks = [SPIRE.y0, ...SPIRE.landings, SPIRE.foundry];
    let di = 0; for (let i = 0; i < decks.length; i++) if (y >= decks[i] - 1) di = i;
    const deck = di + 2, t = this.t, arrived = this.active && t >= T_ARRIVE;
    const state = !this.active ? 'READY' : t < T_GATE ? 'GATE CLOSING' : t < T_BRAKE ? 'GATE LOCKED' : arrived ? 'ARRIVED' : 'ASCENDING';
    this.lc.drawScreen({
      deck, state, ascending: state === 'ASCENDING', arrived, active: this.active,
      gate: !this.active ? 'OPEN' : t < T_GATE ? '···' : 'LOCKED', brake: this.active && t >= T_BRAKE && !arrived ? 'OFF' : 'SET', speed: v,
      chevrons: this.active && t >= T_BRAKE && !arrived ? (t * 3) % 1 : null,
      pos01: (y - SPIRE.y0) / HEIGHT, ticks: decks.length, from: 'D2', to: 'D6 FOUNDRY', blink: Math.floor(t * 2.5) % 2,
    }, force);
  }
}
