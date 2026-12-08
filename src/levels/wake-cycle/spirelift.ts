// The Spire Lift: a freight car that really climbs its shaft at the end of the level.
// The car is the floor of zone G. Step on and the gate rattles down behind you, the horn sounds, the brake dumps and the
// hoist takes the weight. You can walk around and look about while it climbs past sealed landings, the ladder, the rail
// brackets and the counterweight coming the other way, until the foundry's furnace light floods in from above.
import * as THREE from 'three';
import { Kit, cbox, cyl, at, rod, sphere, lathe } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import { SPIRE } from './build';
import { RAPIER } from '../../game/physics';
import { audio } from '../../audio';
import type { Game, Lamp } from '../../game/game';

const HALF = 2.5;                       // car is 5 m x 5 m
const GATE_W = 3.2, GATE_H = 2.2, GATE_UP = 2.35;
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

/** planar UVs in the car's own space (1 uv = 2 m), so tiled materials read at the same scale as the station's */
function boxUV(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) * 0.5, p.getZ(i) * 0.5);
    else if (ax >= az) uv.setXY(i, p.getZ(i) * 0.5, p.getY(i) * 0.5);
    else uv.setXY(i, p.getX(i) * 0.5, p.getY(i) * 0.5);
  }
  return g;
}
/** chamfered box from min/max corners, UV'd in car space */
const blk = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c = 0.01) =>
  boxUV(at(cbox(x1 - x0, y1 - y0, z1 - z0, c), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));

function plateTexture(lines: [string, number, string][], w = 512, h = 160, bg = '#101214', edge = '#d8a020'): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = edge; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [text, size, col] of lines) { x.font = `bold ${size}px "DIN Condensed", "Arial Narrow", sans-serif`; x.fillStyle = col; }
  let y = 0; const total = lines.reduce((a, l) => a + l[1] * 1.1, 0); y = (h - total) / 2;
  for (const [text, size, col] of lines) { x.font = `bold ${size}px "DIN Condensed", "Arial Narrow", sans-serif`; x.fillStyle = col; x.fillText(text, w / 2, y + size * 0.55); y += size * 1.1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class SpireLift {
  /** the climb has begun (gate closing onwards) */
  active = false;
  /** player is aboard and the ride owns their vertical position */
  get riding() { return this.active; }
  t = 0;
  carY = SPIRE.y0;
  private car = new THREE.Group();
  private gate = new THREE.Group();
  private cw = new THREE.Group();
  private ropes: THREE.Mesh[] = [];
  private cwRopes: THREE.Mesh[] = [];
  private deck: RAPIER.RigidBody;
  private lamp!: Lamp; private beacons: Lamp[] = [];
  private screen: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; last: string };
  private button!: THREE.MeshStandardMaterial;
  private sag = 0; private sagVel = 0;
  private nextClack = 0; private passed = new Set<number>(); private cwPassed = false;
  private done = false;
  private beats = new Set<string>();

  constructor(private g: Game) {
    const M = g.mats, scene = g.scene;
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: LIGHT.halogen, emissiveIntensity: 4, roughness: 0.4 });
    const beaconMat = new THREE.MeshStandardMaterial({ color: 0x221100, emissive: 0xffa020, emissiveIntensity: 5, roughness: 0.3 });
    this.button = new THREE.MeshStandardMaterial({ color: 0x0a2a10, emissive: 0x30ff70, emissiveIntensity: 1.6, roughness: 0.35 });
    const stop = new THREE.MeshStandardMaterial({ color: 0x3a0606, emissive: 0xff2020, emissiveIntensity: 0.5, roughness: 0.35 });

    // ---------------- the car
    const k = new Kit();
    // deck: tread plate on a channel frame, under-beams, hazard-striped threshold at the entrance (+z)
    k.add(M.grate, blk(-HALF, -0.06, -HALF, HALF, 0, HALF, 0.004));
    k.add(M.hullDark, blk(-HALF, -0.3, -HALF, HALF, -0.06, -HALF + 0.12), blk(-HALF, -0.3, HALF - 0.12, HALF, -0.06, HALF), blk(-HALF, -0.3, -HALF, -HALF + 0.12, -0.06, HALF), blk(HALF - 0.12, -0.3, -HALF, HALF, -0.06, HALF));
    for (const x of [-1.25, 0, 1.25]) k.add(M.hullDark, blk(x - 0.07, -0.42, -HALF, x + 0.07, -0.06, HALF));
    k.add(M.hazard, blk(-HALF, 0, HALF - 0.32, HALF, 0.012, HALF, 0.002));
    // corner posts and the cage's header ring at 2.4 m
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(M.steel, blk(sx * HALF - 0.07, 0, sz * HALF - 0.07, sx * HALF + 0.07, 4.6, sz * HALF + 0.07));
    k.add(M.steel, blk(-HALF, 2.36, -HALF, HALF, 2.46, -HALF + 0.08), blk(-HALF, 2.36, HALF - 0.08, HALF, 2.46, HALF), blk(-HALF, 2.36, -HALF, -HALF + 0.08, 2.46, HALF), blk(HALF - 0.08, 2.36, -HALF, HALF, 2.46, HALF));
    // three walled sides: kick plate, a waist-high panel, a rounded handrail and open straps above (so you see the shaft go by)
    const side = (axis: 'x' | 'z', s: number, from: number, to: number) => {
      const wall = (a: number, b: number, y0: number, y1: number, d: number) => axis === 'z' ? blk(a, y0, s * HALF - (s > 0 ? d : 0), b, y1, s * HALF + (s < 0 ? d : 0)) : blk(s * HALF - (s > 0 ? d : 0), y0, a, s * HALF + (s < 0 ? d : 0), y1, b);
      k.add(M.steel, wall(from, to, 0, 0.18, 0.05));
      k.add(M.hullDark, wall(from, to, 0.18, 1.02, 0.03));
      const inset = -s * 0.06;
      const rail = axis === 'z' ? rod([from, 1.06, s * HALF + inset], [to, 1.06, s * HALF + inset], 0.03, 10) : rod([s * HALF + inset, 1.06, from], [s * HALF + inset, 1.06, to], 0.03, 10);
      k.add(M.steel, boxUV(rail));
      for (let a = from + 1.0; a < to - 0.3; a += 1.0) k.add(M.steel, axis === 'z' ? blk(a - 0.03, 1.02, s * HALF - 0.02, a + 0.03, 2.36, s * HALF + 0.02) : blk(s * HALF - 0.02, 1.02, a - 0.03, s * HALF + 0.02, 2.36, a + 0.03));
    };
    side('z', -1, -HALF, HALF); side('x', -1, -HALF, HALF); side('x', 1, -HALF, HALF);
    side('z', 1, -HALF, -GATE_W / 2 - 0.05); side('z', 1, GATE_W / 2 + 0.05, HALF);
    // gate channels either side of the entrance, up to the header
    for (const sx of [-1, 1]) k.add(M.hullDark, blk(sx * (GATE_W / 2 + 0.02) - 0.05, 0, HALF - 0.1, sx * (GATE_W / 2 + 0.02) + 0.05, 4.6, HALF + 0.06));
    // the sling: stiles up each side to a crosshead, with roller guide shoes riding the shaft rails
    for (const sx of [-1, 1]) {
      k.add(M.hullDark, blk(sx * HALF - 0.1, -0.42, -0.14, sx * HALF + 0.1, 4.6, 0.14));
      for (const y of [-0.3, 4.45]) {
        k.add(M.steel, blk(sx * HALF, y - 0.1, -0.18, sx * 2.66, y + 0.1, 0.18));
        for (const z of [-0.11, 0.11]) k.add(M.robotDark, boxUV(at(cyl(0.07, 0.05, 14), sx * 2.72, y, z, Math.PI / 2)));
        k.add(M.robotDark, boxUV(at(cyl(0.07, 0.05, 14), sx * 2.66, y, 0, 0, 0, Math.PI / 2)));
      }
    }
    k.add(M.hullDark, blk(-HALF - 0.1, 4.6, -0.2, HALF + 0.1, 4.95, 0.2, 0.02));
    k.add(M.steel, blk(-0.35, 4.95, -0.25, 0.35, 5.1, 0.25)); // rope hitch
    // the car's own work-light: a caged bulkhead slung under the crosshead
    k.add(M.hullDark, blk(-0.35, 4.42, -0.16, 0.35, 4.6, 0.16));
    k.add(lampMat, blk(-0.3, 4.36, -0.12, 0.3, 4.42, 0.12, 0.004));
    for (let i = -2; i <= 2; i++) k.add(M.steel, blk(i * 0.14 - 0.008, 4.34, -0.14, i * 0.14 + 0.008, 4.42, 0.14, 0.002));
    // amber beacons at the crosshead's ends
    for (const sx of [-1, 1]) {
      k.add(M.hullDark, boxUV(at(cyl(0.1, 0.06, 14), sx * 2.1, 4.98, 0)));
      k.add(beaconMat, boxUV(at(lathe([[0.08, 0], [0.08, 0.08], [0.055, 0.14], [0, 0.16]], 14), sx * 2.1, 5.01, 0)));
    }
    // control pedestal by the back corner, angled toward the gate: a status screen, a green RUN button and a red STOP
    const ped = new THREE.Group(); ped.position.set(1.75, 0, -1.85); ped.rotation.y = -0.55;
    const pk = new Kit();
    pk.add(M.hullDark, blk(-0.24, 0, -0.18, 0.24, 1.0, 0.18, 0.02));
    pk.add(M.steel, boxUV(at(cbox(0.56, 0.06, 0.44, 0.015), 0, 1.06, 0.04, 0.5)));
    pk.add(M.steel, blk(-0.28, 0, -0.22, 0.28, 0.06, 0.22));
    pk.add(this.button, boxUV(at(cyl(0.05, 0.04, 16), -0.14, 1.055, 0.15, 0.5)));
    pk.add(stop, boxUV(at(sphere(0.055, 12, 8), 0.15, 1.06, 0.15)));
    pk.add(M.hazard, boxUV(at(cyl(0.075, 0.015, 16), 0.15, 1.04, 0.15, 0.5)));
    pk.into(ped);
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 160;
    const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.21), new THREE.MeshBasicMaterial({ map: stex, toneMapped: false, color: new THREE.Color(0.8, 0.8, 0.8) }));
    scr.position.set(0, 1.15, -0.06); scr.rotation.set(-1.07, 0, 0); // flush on the sloped desk, tipped toward the rider
    ped.add(scr);
    this.screen = { ctx: sc.getContext('2d')!, tex: stex, last: '' };
    // capacity plate on the back wall
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshStandardMaterial({ map: plateTexture([['SPIRE LIFT  ·  CAR 1', 46, '#e8b030'], ['RATED LOAD 6 000 KG  ·  NO RIDERS ON CAR TOP', 26, '#b8c0c8']]), roughness: 0.6, metalness: 0.3 }));
    cap.position.set(-0.9, 1.75, -HALF + 0.04);
    this.car.add(ped, cap);
    k.into(this.car);
    for (const m of this.car.children) if (m instanceof THREE.Mesh) { m.castShadow = true; m.receiveShadow = true; }

    // the gate: a vertical-lift grille of round bars and flat straps, parked up in the header until you're aboard
    const gk = new Kit();
    for (let x = -GATE_W / 2 + 0.06; x <= GATE_W / 2 - 0.05; x += 0.11) gk.add(M.steel, boxUV(at(cyl(0.011, GATE_H, 6), x, GATE_H / 2, 0)));
    for (const y of [0.04, GATE_H * 0.5, GATE_H - 0.04]) gk.add(M.steel, blk(-GATE_W / 2, y - 0.035, -0.015, GATE_W / 2, y + 0.035, 0.015));
    gk.add(M.hazard, blk(-GATE_W / 2, 0, -0.03, GATE_W / 2, 0.1, 0.03, 0.006));
    gk.into(this.gate);
    this.gate.position.set(0, GATE_UP, HALF + 0.02);
    this.car.add(this.gate);
    this.car.position.set(SPIRE.x, SPIRE.y0, SPIRE.z);
    scene.add(this.car);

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

    // ---------------- lights that ride with the car
    this.lamp = g.addLamp({ pos: [SPIRE.x, SPIRE.y0 + 4.2, SPIRE.z], color: LIGHT.halogen, intensity: 11, dist: 9, flicker: 'hum', seed: 7 });
    this.lamp.mat = lampMat; this.lamp.matK = lampMat.emissiveIntensity;
    for (const sx of [-1, 1]) {
      const b = g.addLamp({ pos: [SPIRE.x + sx * 2.1, SPIRE.y0 + 5.3, SPIRE.z], color: 0xffa020, intensity: 8, dist: 7, flicker: 'beacon', seed: sx > 0 ? 0.5 : 0 });
      b.mat = beaconMat; b.matK = beaconMat.emissiveIntensity; b.on = false; this.beacons.push(b);
    }

    // the deck you stand on (kinematic: it carries the collision up the shaft with the car)
    const w = g.physics.world;
    this.deck = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(SPIRE.x, SPIRE.y0 - 0.1, SPIRE.z));
    w.createCollider(RAPIER.ColliderDesc.cuboid(HALF, 0.1, HALF).setCollisionGroups((1 << 16) | 0xffff), this.deck);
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
  private gatePos() { return new THREE.Vector3(SPIRE.x, this.carY + 1.2, SPIRE.z + HALF); }

  private place(y: number) {
    this.carY = y;
    this.car.position.y = y;
    this.deck.setNextKinematicTranslation({ x: SPIRE.x, y: y - 0.1, z: SPIRE.z });
    this.lamp.pos.set(SPIRE.x, y + 4.2, SPIRE.z);
    this.beacons.forEach((b, i) => b.pos.set(SPIRE.x + (i ? 2.1 : -2.1), y + 5.3, SPIRE.z));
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
    const key = `${deck}|${state}|${v.toFixed(1)}|${Math.floor(t * 2.5) % 2}`;
    if (!force && key === this.screen.last) return;
    this.screen.last = key;
    const x = this.screen.ctx, W = 256, H = 160;
    x.fillStyle = '#050806'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(80,255,140,0.05)'; for (let i = 0; i < H; i += 3) x.fillRect(0, i, W, 1);
    const amber = '#ffb030', green = '#5cff9a', dim = '#2c5a3c';
    x.font = 'bold 18px "DIN Condensed", "Arial Narrow", sans-serif'; x.fillStyle = dim; x.textBaseline = 'top';
    x.fillText('SPIRE LIFT · CAR 1', 10, 8);
    x.font = 'bold 72px "DIN Condensed", "Arial Narrow", sans-serif'; x.fillStyle = this.active && !arrived ? amber : green;
    x.fillText(String(deck).padStart(2, '0'), 12, 30);
    // direction chevrons
    if (this.active && t >= T_BRAKE && !arrived) {
      const ph = (t * 3) % 1;
      for (let i = 0; i < 3; i++) { const yy = 96 - ((i + ph) / 3) * 60; x.fillStyle = `rgba(255,176,48,${0.25 + 0.75 * (1 - (i + ph) / 3)})`; x.beginPath(); x.moveTo(110, yy + 14); x.lineTo(126, yy); x.lineTo(142, yy + 14); x.lineTo(136, yy + 14); x.lineTo(126, yy + 6); x.lineTo(116, yy + 14); x.fill(); }
    }
    x.font = 'bold 16px "DIN Condensed", "Arial Narrow", sans-serif';
    x.fillStyle = state === 'ASCENDING' ? amber : green; x.fillText(state, 160, 34);
    x.fillStyle = dim; x.fillText('GATE', 160, 60); x.fillText('BRAKE', 160, 80); x.fillText('SPEED', 160, 100);
    x.fillStyle = green;
    x.fillText(!this.active ? 'OPEN' : t < T_GATE ? '···' : 'LOCKED', 206, 60);
    x.fillText(this.active && t >= T_BRAKE && !arrived ? 'OFF' : 'SET', 206, 80);
    x.fillText(`${v.toFixed(1)} m/s`, 206, 100);
    // shaft position bar: decks as ticks, the car as a marker
    const bx = 12, bw = W - 24, by = 136;
    x.fillStyle = dim; x.fillRect(bx, by, bw, 3);
    for (let i = 0; i < decks.length; i++) { const px = bx + (i / (decks.length - 1)) * bw; x.fillRect(px - 1, by - 5, 2, 13); }
    const fx = bx + ((y - SPIRE.y0) / HEIGHT) * bw; x.fillStyle = amber; x.fillRect(fx - 4, by - 7, 8, 17);
    x.font = 'bold 12px "DIN Condensed", "Arial Narrow", sans-serif'; x.fillStyle = dim; x.fillText('D2', bx - 4, by + 12); x.fillText('D6 FOUNDRY', bx + bw - 52, by + 12);
    this.screen.tex.needsUpdate = true;
  }
}
