// The Spire Lift closes on Deck 2 and carries the Engineer toward Hydroponics.
// The farewell plays over a moving car. The actual stop belongs to the next story level.
import * as THREE from 'three';
import { RING } from '../../render/materials/ring';
import { hangingSpireRopes, makeSpireCar, spireLandingLabel, SHAFT_ROPE_TOP, SPIRE } from '../shared/spire-shaft';
import { type LiftCar, CAR_HALF, GATE_UP, plateTexture, ROPE_HITCH } from '../shared/liftcar';
import { dressCar } from '../shared/car-dress';
import { counterweight } from '../shared/shaft-dress';
import { audio } from '../../audio';
import type { Game } from '../../game/game';

export const PRIME_FAREWELL = 'prime-farewell';
const LIFT_FAREWELL = 'spire-farewell';
const CW_Z = -108.5, CW_H = 3.2, CW_TOP0 = SPIRE.landing + 3.6;
/** The weight is 60 cm shorter than the space it's timed by. Its own ropes end at CW_STUBS; the moving ones carry on. */
const CW_FOOT = 0.3, CW_STUBS = 4.7, CW_REACH = SHAFT_ROPE_TOP - CW_STUBS;
const GATE_TIME = 0.92, HORN_TIME = 1.12, BRAKE_TIME = 2.05;
/** Paler than the kit's halogen: black steel under that turns to rust. */
const PALE = 0xffe6d2;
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

const SPARK_ROOM = 1.95, SPARK_CLEAR = 1.05;
/** Where SPARK floats in the car, for a rider at x, z looking along `yaw` (metres from the car's middle). */
export function sparkSpot(x: number, z: number, yaw: number) {
  const { clamp } = THREE.MathUtils;
  let best = { x: 0, z: 0 }, score = -Infinity;
  for (let i = 0; i < 24; i++) {
    const turn = i * Math.PI / 12, a = yaw + turn; // to your left of where you look
    const sx = clamp(x - Math.sin(a) * 1.9, -SPARK_ROOM, SPARK_ROOM), sz = clamp(z - Math.cos(a) * 1.9, -SPARK_ROOM, SPARK_ROOM);
    const off = Math.hypot(sx - x, sz - z), ahead = (-(sx - x) * Math.sin(yaw) - (sz - z) * Math.cos(yaw)) / Math.max(off, 1e-3);
    const s = 1 - Math.abs(ahead - 0.77) - 20 * Math.max(0, SPARK_CLEAR - off) + (Math.sin(turn) < 0 ? 0.05 : 0); // 40 degrees off, to the right for choice
    if (s > score) { score = s; best = { x: sx, z: sz }; }
  }
  return best;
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
  private sparkAt: THREE.Vector3 | null = null;

  get climbing() { return this.climbT >= 0; }

  constructor(private g: Game) {
    const { mats: M, scene } = g;
    this.lc = makeSpireCar(g, SPIRE.y0, true);
    // The car you'll wake up stuck in, before the frost.
    dressCar(g, this.lc, { value: new THREE.Vector3() })(0.05);
    // Its deck's grating is bare steel here: the shared texture is rust between the bars.
    const deck = M.grate.clone(); (deck as THREE.MeshStandardMaterial).color.setRGB(0.62, 0.8, 1.02);
    this.lc.car.traverse((o) => { if (o instanceof THREE.Mesh && o.material === M.grate) o.material = deck; });
    Object.assign(this.lc.lamp.def, { color: PALE, intensity: 17 });

    // The counterweight drops in the recess behind the cage.
    const weight = new THREE.Mesh(counterweight(undefined, CW_REACH).bake(), g.mats[RING]);
    weight.castShadow = weight.receiveShadow = true;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), new THREE.MeshStandardMaterial({ map: plateTexture([['4 200 KG', 84, '#c9c2b4']], 512, 114, '#2b2e33', '#2b2e33'), roughness: 0.7, metalness: 0.3 }));
    plate.position.set(0, 1.4, 0.182);
    this.cw.add(weight, plate);
    this.cw.position.set(SPIRE.x, CW_TOP0 - CW_H, CW_Z);
    scene.add(this.cw);

    const unit = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
    unit.translate(0, 0.5, 0);
    this.ropes = hangingSpireRopes(scene, M.pipe, SPIRE.y0);
    for (const x of [-0.27, -0.09, 0.09, 0.27]) {
      const c = new THREE.Mesh(unit, M.pipe); c.position.set(SPIRE.x + x, 0, CW_Z); scene.add(c); this.cwRopes.push(c);
    }

    scene.add(spireLandingLabel());

    this.place(SPIRE.y0);
    g.handGear.carry('exit', this.lc.car);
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
    lc.setGate(GATE_UP * (1 - gate * gate) + bounce);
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

  /** SPARK rides in the car's own frame, as near to where you look as leaves you room. (Following your eye, it lagged the climb
   *  and ended up inside your helmet when you stood at the lever.) False: you aren't aboard, so it follows you as usual. */
  placeSpark(dt: number) {
    const g = this.g, eye = g.player.eye(), x = eye.x - SPIRE.x, z = eye.z - SPIRE.z, spark = g.spark.position;
    if (Math.max(Math.abs(x), Math.abs(z)) > CAR_HALF || Math.abs(g.player.pos.y - this.carY) > 2) { this.sparkAt = null; return false; }
    this.sparkAt ??= spark.clone().setY(spark.y - this.carY);
    const spot = sparkSpot(x, z, g.player.yaw), to = new THREE.Vector3(SPIRE.x + spot.x, eye.y - this.carY + 0.4 + Math.sin(g.time.now * 2) * 0.06, SPIRE.z + spot.z);
    this.sparkAt.lerp(to, 1 - Math.exp(-dt * 4));
    spark.copy(this.sparkAt).setY(this.sparkAt.y + this.carY);
    g.spark.lookAt(eye.multiplyScalar(-1).addScaledVector(spark, 2));
    return true;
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
    this.lc.lamp.pos.y -= 0.24; // a hand's breadth under the lens it burns a star into the roof
    const hitch = y + ROPE_HITCH;
    for (const r of this.ropes) { r.position.y = hitch; r.scale.y = Math.max(0.01, SHAFT_ROPE_TOP - hitch); }
    const cy = this.cwY(y) + CW_FOOT; this.cw.position.y = cy;
    for (const r of this.cwRopes) { r.position.y = cy + CW_STUBS; r.scale.y = Math.max(0.01, SHAFT_ROPE_TOP - cy - CW_STUBS); }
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
