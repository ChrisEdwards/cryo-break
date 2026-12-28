// Level 3 — FOUNDRY: the story beats and set pieces. The geometry is in ./build.ts (one file per zone); coordinates in
// ./layout.ts. No spoken lines yet: Chris is writing them. Where one belongs there is a `LINE TODO` comment.
//
// The furnace hall (G) runs the level's spine:
//  1. three electrode clamp breakers (floor, +7, +14): shoot or wrench each one free;
//  2. the ignition console in furnace control (F): walk up to it and the furnace lights (electrodes down, the arc,
//     the hall thaws from blue to orange, the music swells);
//  3. something beats on the charging-bay doors, then the Foundry Titan comes through them;
//  4. mid-fight, the strike (src/game/strike.ts): the dome over the east side blows out, the hall decompresses, the
//     curtains seal it, and the Titan comes out of it with its core exposed;
//  5. the Titan down, the quench channel (H) opens and the freight lift (I) takes you down.
import * as THREE from 'three';
import { setLevelMeshShadows } from '../../render/lampshadows';
import type { Game, Lamp } from '../../game/game';
import type { Zone } from '../../game/level';
import type { Enemy } from '../../game/enemies';
import type { CueId } from '../../audio/score';
import type { LevelScript } from '../types';
import { audio } from '../../audio';
import { FROST, ensureMaterials } from '../../render/materials';
import { LiftCar, GATE_UP } from '../shared/liftcar';
import { Titan, TitanMotor } from '../../game/titan';
import { buildTitan, titanSkin } from '../../render/titan';
import { Strike, strikeDue } from '../../game/strike';
import { CAR, BREAKERS, CHARGING as CB, FURNACE as FU, MAINS, BREACH, HALL, hallPt, hallInYaw, inHall, CONTROL, FREIGHT } from './layout';
import { electrodeRig, breakerCabinet, breakerLever, chargingLeaf, ELECTRODES, RIG } from './furnace';
import { BREACH_CELLS, dome } from './hall';
import { FreightLift } from './freight';
import { T } from '../../tuning';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _v = new THREE.Vector3();
const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

interface Breaker { id: string; pos: THREE.Vector3; lever: THREE.Object3D; lamp: Lamp; led: THREE.MeshStandardMaterial; thrown: number; done: boolean; collider: import('@dimforge/rapier3d-compat').Collider }
interface Valve { pos: THREE.Vector3; dir: THREE.Vector3; state: 'ready' | 'spraying' | 'spent'; t: number }
interface Leaf { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; down: boolean; base: number }

/** the cameo's heading across the casting floor */
const CAMEO_DIR = new THREE.Vector3(-0.93, 0, 0.36).normalize();
/** furnace-lit colours: the hall's cold blue-white goes to sodium and melt-orange */
const HOT = { fog: 0x24140a, sky: 0xffa868, ground: 0x2a1408, amb: 0.75, exposure: 1.2, lamp: 0xffb070 };

export class Foundry implements LevelScript {
  private fadeIn = -1;
  private fadeOut = -1;
  /** arrival: seconds since start, -1 once you've stepped out */
  private arriveT = -1;
  car!: LiftCar;
  freight!: FreightLift;
  private gateBlock: import('@dimforge/rapier3d-compat').Collider | null = null;
  // the furnace hall
  private breakers: Breaker[] = [];
  private rig!: THREE.Group;
  private rigY = 0;
  /** ignition: seconds since it started (-1 before) */
  private ignT = -1;
  private hallLamps: { lamp: Lamp; cold: THREE.Color }[] = [];
  private arcLamp: Lamp | null = null;
  private glowLamp: Lamp | null = null;
  private tips: THREE.Mesh[] = [];
  private leaves: Leaf[] = [];
  private doorBlock: import('@dimforge/rapier3d-compat').Collider | null = null;
  titan: Titan | null = null;
  private titanT = -1;
  private titanLamps: Lamp[] = [];
  private valves: Valve[] = [];
  strike: Strike | null = null;
  private fragments: THREE.Object3D[] = [];
  private addT = 0;
  private alarmT = 0;
  private exitT = -1;
  /** the cameo: the Titan seen through the hoist house window, crossing the casting floor in the dark */
  private cameo: { root: THREE.Object3D; motor: TitanMotor; t: number; gone: boolean } | null = null;
  constructor(private g: Game) {}

  init() {
    const g = this.g;
    // eleven years cold: everything up here wears frost; the furnace hall's frost thaws when the furnace lights
    FROST.cold.value = 0.38; FROST.hall.value = 0.72;
    this.car = new LiftCar(g, CAR.x, CAR.y, CAR.z, CAR.yaw, { gateUp: false });
    this.car.drawScreen({ deck: 6, state: 'ARRIVED', ascending: false, arrived: true, active: false, gate: 'CLOSED', brake: 'SETTING', speed: 0, chevrons: null, pos01: 1, ticks: 6, from: 'D2', to: 'D6 FOUNDRY', blink: 0 }, true);
    // parked for good: the car's closed sides are walls, the gate is one until it rises
    const box = (c: [number, number, number], h: [number, number, number]) => g.physics.addStaticBox(new THREE.Vector3(...c), new THREE.Vector3(...h));
    box([CAR.x + 2.55, CAR.y + 1.3, CAR.z], [0.06, 1.3, 2.55]); box([CAR.x, CAR.y + 1.3, CAR.z - 2.55], [2.55, 1.3, 0.06]); box([CAR.x, CAR.y + 1.3, CAR.z + 2.55], [2.55, 1.3, 0.06]);
    this.gateBlock = box([CAR.x - 2.55, CAR.y + 1.3, CAR.z], [0.06, 1.3, 1.7]);
    this.buildHallSet();
    this.buildCameo();
    this.freight = new FreightLift(g);
  }

  // ------------------------------------------------------------------ the cameo
  /** the Titan, unarmed and passive (pale-blue optics), walking the length of the casting floor, seen from A */
  private buildCameo() {
    const g = this.g;
    const eye = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0x9fd8ff, emissiveIntensity: 4, toneMapped: false });
    // it crosses in front of the window from the south and walks away west, into the casting floor's dark
    const root = new THREE.Group(); root.position.set(-26, 0, -18); root.rotation.y = Math.atan2(-CAMEO_DIR.x, -CAMEO_DIR.z);
    const { paint, frame } = titanSkin();
    const rig = buildTitan(root, { armor: paint, dark: frame, steel: frame, rubber: frame, eye });
    rig.lensMat.emissive.setHex(0x9fd8ff);
    root.traverse((o) => { if (o instanceof THREE.Mesh) setLevelMeshShadows(o, false); });
    root.visible = false; g.scene.add(root);
    const motor = new TitanMotor(root, rig); motor.ground = () => 0; motor.settle();
    motor.onStep = (p) => { const d = p.distanceTo(g.player.pos); audio.play('titan_step', { pos: p, volume: 0.7 }); g.fx.addTrauma(Math.max(0, 0.12 - d * 0.0015)); };
    this.cameo = { root, motor, t: -1, gone: false };
  }
  private cameoTick(dt: number) {
    const c = this.cameo, g = this.g;
    if (!c || c.gone) return;
    // it starts once you've stepped out of the car, and walks while you're in the hoist house
    if (c.t < 0) { if (this.arriveT < 0 && g.zone?.id === 'A') { c.t = 0; c.root.visible = true; } else return; }
    c.t += dt;
    const vel = CAMEO_DIR.clone().multiplyScalar(1.9);
    c.root.position.addScaledVector(vel, dt);
    c.motor.update(dt, vel, Math.sin(c.t * 0.4) * 0.25);
    c.motor.lightAim.forEach((l, i) => { l.x.target = 0.35 + Math.sin(c.t * 0.7 + i) * 0.1; l.y.target = Math.sin(c.t * 0.3 + i * 1.3) * 0.5; });
    // gone into the dark at the far end (once you're not looking), or the moment you leave the hoist house
    const cam = g.camera, fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const seen = fr.containsPoint(c.root.position.clone().add(_v.set(0, 5, 0)));
    if ((c.root.position.x < -66 && !seen) || c.root.position.x < -80 || (g.zone && g.zone.id !== 'A' && g.zone.id !== 'B')) { c.gone = true; c.root.removeFromParent(); }
  }

  /** after ignition the quench channel's ice cracks and smokes */
  private quenchTick(dt: number) {
    const g = this.g;
    if (this.ignT < 9 || g.zone?.id !== 'H') return;
    if (Math.random() < dt * 14) { const x = rnd(-40, 16), z = rnd(-161, -158.8); g.fx.smoke.spawn(new THREE.Vector3(x, -0.2, z), _v.set(rnd(-0.2, 0.2), rnd(0.4, 0.9), rnd(-0.2, 0.2)), new THREE.Color(0.8, 0.82, 0.85), rnd(1.2, 2.4), rnd(2.5, 4), -0.05, 1, 1.4, 0.09); }
    if (Math.random() < dt * 0.5) audio.play('ice_creak', { pos: new THREE.Vector3(rnd(-40, 16), 0, -160), volume: 0.6 });
    // after the strike the station's alarms run down here too, and air vents from the pipe racks
    if (this.strike) {
      this.alarmT -= dt; if (this.alarmT <= 0) { this.alarmT = 3.2; audio.play('hull_alarm', { pos: new THREE.Vector3(g.player.pos.x + 10, 4, -160), volume: 0.6 }); }
      if (Math.random() < dt * 3) { const x = rnd(-38, 14); g.fx.smoke.spawn(new THREE.Vector3(x, 4.2, -160), _v.set(rnd(-1, 1), -rnd(1, 3), rnd(-1, 1)), new THREE.Color(0.7, 0.72, 0.75), rnd(0.4, 0.8), rnd(0.8, 1.4), 0, 2, 1.5, 0.12); }
    }
  }

  // ------------------------------------------------------------------ the hall's live pieces
  private buildHallSet() {
    const g = this.g;
    const add = (o: THREE.Object3D, p: THREE.Vector3) => { g.scene.add(o); g.tagZone(o, p); return o; };
    // the electrode rig, raised
    this.rig = electrodeRig().object(g.mats); this.rig.position.set(FU.x, 0, FU.z); add(this.rig, new THREE.Vector3(FU.x, 10, FU.z));
    // electrode tips: white-hot once the arc strikes (hidden till then)
    for (const [ex, ez] of ELECTRODES) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfefff).multiplyScalar(6), toneMapped: false }));
      m.position.set(ex, RIG.bottom, ez); m.scale.y = 0.5; m.visible = false; m.userData.noDebris = true; this.rig.add(m); this.tips.push(m);
    }
    // the clamp breakers: a cabinet, a lever (shoot it or wrench it), a status lamp
    for (const k of BREAKERS) {
      const pos = v3(k.pos), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k.yaw);
      const cab = breakerCabinet().object(g.mats); cab.position.copy(pos); cab.quaternion.copy(q); add(cab, pos);
      const lever = breakerLever().object(g.mats); lever.position.copy(new THREE.Vector3(0.42, 1.25, 0.32)); cab.add(lever);
      const led = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff2a10, emissiveIntensity: 5, toneMapped: false });
      const ledM = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), led); ledM.rotation.x = Math.PI / 2; ledM.position.set(-0.1, 1.68, 0.27); cab.add(ledM);
      const lp = new THREE.Vector3(0, 2.2, 0.6).applyQuaternion(q).add(pos);
      const lamp = g.addLamp({ pos: [lp.x, lp.y, lp.z], color: 0xff3020, intensity: 4, dist: 6 });
      const collider = g.physics.addStaticBox(pos.clone().add(_v.set(0, 1, 0)), new THREE.Vector3(0.62, 1.0, 0.62));
      const b: Breaker = { id: k.id, pos, lever, lamp, led, thrown: -1, done: false, collider };
      g.physics.owners.set(collider.handle, { onHit: () => this.throwBreaker(b) });
      this.breakers.push(b);
    }
    // the charging-bay doors: two leaves and the wall they make until the Titan comes through
    for (const s of [-1, 1]) {
      const leaf = chargingLeaf(CB.x1 - CB.x - 0.1, CB.h).object(g.mats); leaf.position.set(CB.x + s * (CB.x1 - CB.x) / 2, 0, CB.z0 + 0.4); leaf.rotation.y = Math.PI;
      add(leaf, leaf.position);
      this.leaves.push({ o: leaf, v: new THREE.Vector3(), w: new THREE.Vector3(), down: false, base: leaf.position.x });
    }
    this.doorBlock = g.physics.addStaticBox(new THREE.Vector3(CB.x, CB.h / 2, CB.z0 + 0.4), new THREE.Vector3((CB.x1 - CB.x0) / 2, CB.h / 2, 0.3));
    // the hull pieces over the breach: the dome's own surface, cut into tumbling slabs
    ensureMaterials(g.mats, ['hullDark~f']);
    const chunks = new Map<string, [number, number][]>();
    for (const [x, z] of BREACH_CELLS) { const key = `${Math.floor(x / 4)}_${Math.floor(z / 4)}`; if (!chunks.has(key)) chunks.set(key, []); chunks.get(key)!.push([x, z]); }
    for (const cells of chunks.values()) {
      const pos: number[] = [];
      const cx = cells.reduce((a, c) => a + c[0], 0) / cells.length, cz = cells.reduce((a, c) => a + c[1], 0) / cells.length, cy = dome(cx, cz);
      for (const [x, z] of cells) {
        const x0 = x - 0.5, x1 = x + 0.5, z0 = z - 0.5, z1 = z + 0.5;
        const P = (px: number, pz: number, up = 0) => [px - cx, dome(px, pz) - cy + up, pz - cz];
        const a = P(x0, z0), b2 = P(x1, z0), c = P(x1, z1), d = P(x0, z1);
        pos.push(...a, ...b2, ...c, ...a, ...c, ...d); // underside (matches the shell's winding)
        const A = P(x0, z0, 0.35), B = P(x1, z0, 0.35), C = P(x1, z1, 0.35), D = P(x0, z1, 0.35);
        pos.push(...A, ...C, ...B, ...A, ...D, ...C); // the outer skin
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 0 ? [pos[i]! * 0.5, pos[i + 2]! * 0.5] : [])), 2));
      const m = new THREE.Mesh(geo, g.mats['hullDark~f']); m.position.set(cx, cy, cz); setLevelMeshShadows(m, false);
      add(m, m.position); this.fragments.push(m);
    }
    // the coolant mains' rupture valves (shoot one: it sprays cryogenic coolant across the floor for a few seconds)
    for (const mn of MAINS) for (const r of mn.ruptures) {
      const [x, z] = hallPt(r, 0.9), yaw = hallInYaw(r);
      const pos = new THREE.Vector3(x, 3.5, z), dir = new THREE.Vector3(Math.sin(yaw), -0.55, Math.cos(yaw)).normalize();
      const v: Valve = { pos, dir, state: 'ready', t: 0 };
      const col = g.physics.addStaticBox(pos, new THREE.Vector3(0.75, 0.65, 0.75));
      g.physics.owners.set(col.handle, { onHit: () => this.rupture(v) });
      this.valves.push(v);
    }
    // the hall's lamps, remembered cold so the ignition can warm them
    for (const l of g.lamps) if (inHall(l.pos.x, l.pos.z, -2) && l.pos.y < 34 && !this.breakers.some((b) => b.lamp === l)) this.hallLamps.push({ lamp: l, cold: new THREE.Color(l.def.color) });
  }

  start() {
    const g = this.g;
    this.fadeIn = 0; this.arriveT = 0; g.hud.fade(1);
    g.restraint.hold('arrival', ['act']); // look around the car while the brake sets and the gate lifts
    g.hud.caption(['AEGIS-9  ·  DECK 6  ·  FOUNDRY', 'HOIST HOUSE', 'THERMAL OPERATIONS SUSPENDED  ·  11 YEARS']);
    audio.setReverb('hall');
    for (const b of this.car.beacons) b.on = true;
  }

  update(dt: number, real: number) {
    const g = this.g;
    if (this.fadeIn >= 0) { this.fadeIn += real; g.hud.fade(Math.max(0, 1 - Math.max(0, this.fadeIn - 0.6) / 2.2)); if (this.fadeIn > 2.8) this.fadeIn = -1; }
    if (this.fadeOut >= 0) { this.fadeOut += real; g.hud.fade(Math.min(1, this.fadeOut / 1.2)); if (this.fadeOut > 1.6) { this.fadeOut = -1; g.finishLevel(); } }
    this.arrival(dt);
    this.breakerTick(dt);
    this.ignition(dt);
    this.doorsTick(dt);
    this.titanTick(dt);
    this.valveTick(dt);
    this.strike?.update(dt);
    this.exitTick(dt);
    this.cameoTick(dt);
    this.quenchTick(dt);
  }

  /** the car settles, the brake sets with a bang, the beacons stop, the gate lifts and you step out */
  private arrival(dt: number) {
    if (this.arriveT < 0) return;
    const g = this.g, prev = this.arriveT, t = (this.arriveT += dt), at = (s: number) => prev < s && t >= s;
    // the car still swaying on its ropes from the climb
    this.car.place(CAR.y + Math.sin(t * 5) * 0.025 * Math.max(0, 1 - t / 2.2));
    if (at(1.6)) { audio.play('lift_stop', { pos: this.car.lamp.pos }); g.fx.addTrauma(0.25); this.car.drawScreen({ deck: 6, state: 'ARRIVED', ascending: false, arrived: true, active: false, gate: 'OPENING', brake: 'SET', speed: 0, chevrons: null, pos01: 1, ticks: 6, from: 'D2', to: 'D6 FOUNDRY', blink: 0 }, true); }
    if (at(2.2)) { audio.play('lift_gate', { pos: this.car.gatePos() }); for (const b of this.car.beacons) b.on = false; }
    if (t > 2.2) this.car.setGate(Math.min(GATE_UP, ((t - 2.2) / 2.2) * GATE_UP));
    if (at(3.6)) {
      if (this.gateBlock) { g.physics.world.removeCollider(this.gateBlock, false); this.gateBlock = null; }
      g.restraint.release('arrival');
      g.hud.objective(null);
      // LINE TODO (spark): first look at the Foundry: cold, dark, and far too big
    }
    if (t > 4.5) this.arriveT = -1;
  }

  // ------------------------------------------------------------------ 1. the clamp breakers
  private throwBreaker(b: Breaker) {
    const g = this.g;
    if (b.done) return;
    b.done = true; b.thrown = 0;
    audio.play('breaker_throw', { pos: b.pos });
    g.fx.sparkBurst(b.pos.clone().add(_v.set(0, 1.4, 0)), { x: 0, y: 1, z: 0 } as THREE.Vector3, 30, 0x9fd8ff, 6);
    g.fx.flash(b.pos.clone().add(_v.set(0, 1.4, 0)), 0x9fd8ff, 40, 6, 0.12);
    b.led.emissive.setHex(0x40ff70); b.lamp.def.color = 0x40ff70;
    const n = this.breakers.filter((x) => x.done).length;
    g.hud.toast(`ELECTRODE CLAMP ${n}/3 RELEASED`, 2.2);
    // the matching clamp lets go up on the mast: a clunk, and the rig settles a hand's width
    g.after(0.4, () => { audio.play('door_bang', { pos: new THREE.Vector3(FU.mastX, RIG.arm, FU.z), volume: 0.5, pitch: 1.4 }); this.rigY -= 0.12; });
    if (n === 3) g.after(0.8, () => { g.emit('clamps_released'); g.hud.toast('ELECTRODE CLAMPS RELEASED  ·  FURNACE READY', 3); audio.play('ui_confirm'); });
    // LINE TODO (halcyon): a clamp released: notices, asks you to stop
  }
  private breakerTick(dt: number) {
    for (const b of this.breakers) if (b.thrown >= 0 && b.thrown < 1) { b.thrown = Math.min(1, b.thrown + dt / 0.22); b.lever.rotation.x = 2.3 * THREE.MathUtils.smootherstep(b.thrown, 0, 1); }
    if (this.ignT < 0) this.rig.position.y += (this.rigY - this.rig.position.y) * Math.min(1, dt * 6);
  }

  // ------------------------------------------------------------------ 2. ignition
  private ignite() {
    const g = this.g;
    this.ignT = 0;
    g.hud.objective(null);
    // LINE TODO (halcyon): pleads plainly not to light the furnace (this console, as you reach it)
    audio.play('lift_start', { pos: new THREE.Vector3(FU.mastX, RIG.arm, FU.z), pitch: 0.6 });
    audio.setMusicCue('furnace');
    this.arcLamp = g.addLamp({ pos: [FU.x, FU.top + 1.2, FU.z], color: 0xdff0ff, intensity: 0, dist: 40 });
    this.glowLamp = g.addLamp({ pos: [FU.x, FU.top + 3, FU.z], color: 0xff7a28, intensity: 0, dist: 34 });
    g.refreshLights();
  }
  private ignition(dt: number) {
    if (this.ignT < 0) return;
    const g = this.g, prev = this.ignT, t = (this.ignT += dt), at = (s: number) => prev < s && t >= s;
    // 0-2.2 s: the electrodes come down into the furnace roof
    const drop = THREE.MathUtils.smootherstep(Math.min(1, t / 2.2), 0, 1);
    this.rig.position.y = this.rigY - RIG.drop * drop;
    if (at(2.2)) {
      // the arc strikes
      audio.play('arc_ignite', { pos: new THREE.Vector3(FU.x, FU.top, FU.z) }); audio.play('furnace_roar', { pos: new THREE.Vector3(FU.x, FU.top, FU.z) });
      g.fx.addTrauma(0.55); g.fx.fovPunch = -4;
      for (const m of this.tips) m.visible = true;
      g.stationHeat.emitter('furnace', T.heat.furnace); // a lit furnace is the warmest thing on the deck
    }
    if (t > 2.2) {
      const k = Math.min(1, (t - 2.2) / 6), arc = Math.max(0, 1 - (t - 2.2) / 9);
      // the arc: white, crackling, settling down as the bath comes up; the furnace glow takes over
      if (this.arcLamp) this.arcLamp.def.intensity = (40 + 50 * Math.random()) * (0.3 + 0.7 * arc);
      if (this.glowLamp) this.glowLamp.def.intensity = 60 * k;
      for (const m of this.tips) { m.scale.setScalar(0.8 + Math.random() * 0.5); m.scale.y = 0.4 + Math.random() * 0.3; }
      if (Math.random() < dt * 22) { const [ex, ez] = ELECTRODES[Math.floor(Math.random() * 3)]!; const p = new THREE.Vector3(FU.x + ex, FU.top + 0.4, FU.z + ez); g.fx.sparkBurst(p, { x: rnd(-1, 1), y: 1, z: rnd(-1, 1) } as THREE.Vector3, 14, Math.random() < 0.5 ? 0xffe0a0 : 0xbfe6ff, 10); }
      // the thaw: frost off, the blue-white hall going to sodium and melt-orange; drips and steam everywhere
      FROST.hall.value = 0.72 * (1 - k);
      const hot = new THREE.Color(HOT.lamp);
      for (const h of this.hallLamps) { h.lamp.def.color = h.cold.clone().lerp(hot, k * 0.85).getHex(); h.lamp.mat?.emissive.copy(h.cold).lerp(hot, k * 0.85); }
      if (k < 1) {
        if (Math.random() < dt * 24) { const a = rnd(0, Math.PI * 2), r = rnd(4, HALL.b - 2), x = HALL.cx + Math.cos(a) * r, z = HALL.cz + Math.sin(a) * r; if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) > 7) g.fx.smoke.spawn(new THREE.Vector3(x, rnd(0.1, 1.2), z), _v.set(rnd(-0.2, 0.2), rnd(0.4, 0.9), rnd(-0.2, 0.2)), new THREE.Color(0.75, 0.72, 0.7), rnd(1.6, 3.2), rnd(3, 5), -0.05, 1.2, 1.2, 0.08); }
        if (Math.random() < dt * 40) { const a = rnd(0, Math.PI * 2), r = rnd(2, HALL.b - 3), x = HALL.cx + Math.cos(a) * r, z = HALL.cz + Math.sin(a) * r; g.fx.glow.spawn(new THREE.Vector3(x, dome(x, z) - 1, z), _v.set(0, -9, 0), new THREE.Color(0.5, 0.6, 0.7), 0.05, 2.5, 26, 0.6, 0); }
      }
      if (Math.random() < dt * 4) g.fx.smoke.spawn(new THREE.Vector3(FU.x + rnd(-2, 2), FU.top + 1, FU.z + rnd(-2, 2)), _v.set(rnd(-0.5, 0.5), rnd(2, 4), rnd(-0.5, 0.5)), new THREE.Color(0.3, 0.22, 0.18), rnd(1.5, 3), rnd(3, 5), 0.4, 1.4, 2, 0.3);
    }
    if (at(2.6)) {
      // the zones' air warms with it
      for (const z of g.level.zones) if (z.id === 'G' || z.id === 'F') { z.fog = HOT.fog; z.sky = HOT.sky; z.ground = HOT.ground; z.amb = HOT.amb; z.exposure = HOT.exposure; }
      g.zoneAtmosphere();
    }
    if (at(8.4)) { g.emit('furnace_lit'); audio.setReverb('vault'); g.refreshLights(); }
    // something is coming for its heat: blows on the charging-bay doors, then it's through
    for (const s of [10, 11.4, 12.9]) if (at(s)) this.doorBang();
    if (at(14.6)) this.doorBurst();
  }

  // ------------------------------------------------------------------ 3. the Titan comes through the doors
  private doorBang() {
    const g = this.g, p = new THREE.Vector3(CB.x, 4, CB.z0);
    audio.play('door_bang', { pos: p }); g.fx.addTrauma(Math.max(0.12, 0.5 - g.player.pos.distanceTo(p) * 0.012));
    for (const l of this.leaves) { l.w.x -= 0.06; l.v.z -= 0.6; }
    for (let i = 0; i < 24; i++) g.fx.smoke.spawn(p.clone().add(_v.set(rnd(-5, 5), rnd(-3, 5), -0.6)), _v.set(rnd(-0.5, 0.5), rnd(-1.5, -0.3), rnd(-1.5, -0.4)), new THREE.Color(0.5, 0.48, 0.46), rnd(0.3, 0.7), rnd(1.5, 2.5), 0.5, 1, 0.8, 0.3);
    g.fx.sparkBurst(p.clone().add(_v.set(rnd(-3, 3), rnd(-2, 3), -0.4)), { x: 0, y: 0, z: -1 } as THREE.Vector3, 16, 0xffc080, 6);
  }
  private doorBurst() {
    const g = this.g, p = new THREE.Vector3(CB.x, 4, CB.z0);
    audio.play('door_burst', { pos: p }); audio.play('titan_horn', { pos: p }); g.fx.addTrauma(0.75); g.hitstop(0.06);
    if (this.doorBlock) { g.physics.world.removeCollider(this.doorBlock, false); this.doorBlock = null; }
    for (const l of this.leaves) { const s = Math.sign(l.base - CB.x); l.v.set(s * rnd(2, 4), rnd(4, 6), -rnd(9, 12)); l.w.set(-rnd(1.2, 2), rnd(-0.6, 0.6), s * rnd(0.3, 0.8)); }
    for (let i = 0; i < 60; i++) g.fx.smoke.spawn(p.clone().add(_v.set(rnd(-5, 5), rnd(-3, 5), 0)), _v.set(rnd(-3, 3), rnd(-1, 2), -rnd(3, 9)), new THREE.Color(0.42, 0.4, 0.38), rnd(0.6, 1.4), rnd(2, 3.5), 0.5, 1.2, 1.5, 0.35);
    g.fx.sparkBurst(p, { x: 0, y: 0, z: -1 } as THREE.Vector3, 80, 0xffc080, 12);
    // the Titan, in the bay's dark, already walking
    const t = g.spawnEnemy('titan', new THREE.Vector3(CB.x, 0.05, CB.z0 + 7), true, undefined, false) as Titan;
    t.yaw = 0; t.root.rotation.y = 0; t.motor.settle(); t.mode = 'enter'; t.mt = 0;
    t.obstacles = [{ x: FU.x, z: FU.z, r: FU.r + 1.5 }, { x: FU.mastX, z: FU.z, r: 1.6 }, { x: -64, z: -149.5, r: 4.2 }, { x: -64, z: -124.5, r: 2.5 }];
    this.titan = t; this.titanT = 0;
    // its two work-lights are real spots: their sweep is the tell for every attack
    for (const lt of t.rig.lights) {
      const lp = lt.lens.getWorldPosition(new THREE.Vector3());
      this.titanLamps.push(g.addLamp({ pos: [lp.x, lp.y, lp.z], color: 0xdff2ff, intensity: 120, dist: 30, spot: { dir: [0, -0.4, -1], angle: 0.32, len: 22 } }));
    }
    g.refreshLights();
    g.hud.boss('FOUNDRY TITAN', 'HX-8 HEAVY LOADER · AEGIS-9 HEAVY WORKS');
    audio.setMusicCue('titan');
    // LINE TODO (halcyon): the Titan arrives through the charging bay
    // LINE TODO (spark): what is that
  }
  private doorsTick(dt: number) {
    for (const l of this.leaves) {
      if (l.down) continue;
      if (this.doorBlock) {
        // shuddering on its hinges under the blows
        l.w.x += (-l.o.rotation.x * 40 - l.w.x * 6) * dt; l.o.rotation.x += l.w.x * dt;
        l.v.z += (-(l.o.position.z - (CB.z0 + 0.4)) * 60 - l.v.z * 8) * dt; l.o.position.z += l.v.z * dt;
        continue;
      }
      // blown in: tumble and crash flat on the hall floor
      l.v.y -= 26 * dt; l.o.position.addScaledVector(l.v, dt);
      l.o.rotation.x += l.w.x * dt; l.o.rotation.z += l.w.z * dt; l.o.rotation.y += l.w.y * dt;
      if (l.o.position.y < 0.2 && l.v.y < 0) {
        if (Math.abs(l.v.y) > 3) { l.v.y *= -0.25; l.v.x *= 0.5; l.v.z *= 0.5; l.w.multiplyScalar(0.4); audio.play('door_bang', { pos: l.o.position, volume: 0.6, pitch: 0.8 }); this.g.fx.addTrauma(0.2); }
        else { l.down = true; l.o.position.y = 0.2; l.o.rotation.set(-Math.PI / 2, l.o.rotation.y, 0); }
      }
    }
  }

  private titanTick(dt: number) {
    const g = this.g, t = this.titan;
    if (!t || t.dead) return;
    if (t.mode !== 'enter') this.titanT += dt;
    // its work-lights follow the shoulder lamps
    t.rig.lights.forEach((lt, i) => {
      const L = this.titanLamps[i]; if (!L) return;
      lt.lens.getWorldPosition(L.pos); L.def.pos = [L.pos.x, L.pos.y, L.pos.z];
      const d = new THREE.Vector3(0, 0, -1).applyQuaternion(lt.pivot.getWorldQuaternion(new THREE.Quaternion()));
      L.def.spot!.dir = [d.x, d.y, d.z]; L.on = !t.dead && t.frozen <= 0;
    });
    // small robots come with it through the bay: crawlers to keep you moving (and for the strike to take)
    if (this.titanT > 12 && !this.strike) {
      this.addT -= dt;
      const crawlers = g.enemies.filter((e) => !e.dead && e.type === 'crawler').length;
      if (this.addT <= 0 && crawlers < (g.difficulty === 'operator' ? 2 : 3)) { this.addT = rnd(16, 24); g.spawnEnemy('crawler', new THREE.Vector3(CB.x + rnd(-3, 3), 0.1, CB.z0 + 3), true); }
    }
    // 4. the strike: when the fight is well under way
    if (!this.strike && strikeDue({ since: this.ignT, engaged: this.titanT, bossFrac: t.hp / t.maxHp })) this.beginStrike();
  }

  // ------------------------------------------------------------------ coolant: shoot a flange, freeze what's under it
  private rupture(v: Valve) {
    const g = this.g;
    if (v.state !== 'ready') return;
    v.state = 'spraying'; v.t = 0;
    audio.play('coolant_jet', { pos: v.pos }); g.fx.addTrauma(0.15);
    g.fx.frostCloud(v.pos, 2);
  }
  private valveTick(dt: number) {
    const g = this.g;
    for (const v of this.valves) {
      if (v.state === 'ready') { if (Math.random() < dt * 0.6) g.fx.smoke.spawn(v.pos.clone().add(_v.set(rnd(-0.6, 0.6), 0.5, rnd(-0.6, 0.6))), _v.set(0, 0.3, 0), new THREE.Color(0.8, 0.9, 1), 0.15, 1.2, 0, 1, 0.4, 0.2); continue; }
      v.t += dt;
      if (v.state === 'spent') { if (v.t > 30) { v.state = 'ready'; audio.play('breaker_throw', { pos: v.pos, volume: 0.4, pitch: 0.7 }); } continue; }
      // spraying: a cryogenic jet down and across the floor; anything in it freezes
      for (let i = 0; i < 5; i++) {
        const d = v.dir.clone().add(_v.set(rnd(-0.12, 0.12), rnd(-0.1, 0.1), rnd(-0.12, 0.12))).normalize();
        g.fx.smoke.spawn(v.pos.clone().addScaledVector(v.dir, 0.8), d.multiplyScalar(rnd(9, 15)), new THREE.Color(0.85, 0.93, 1), rnd(0.3, 0.7), rnd(0.6, 1.1), 0.4, 2.2, 1.2, 0.45);
      }
      const a = v.pos, b = v.pos.clone().addScaledVector(v.dir, 9);
      const seg = new THREE.Line3(a, b), cp = new THREE.Vector3();
      for (const e of g.enemies) {
        if (e.dead) continue;
        const r = e.type === 'titan' ? 3.4 : 1.4;
        for (const p of [e.chest, e.pos.clone().add(_v.set(0, 1, 0))]) { seg.closestPointToPoint(p, true, cp); if (cp.distanceTo(p) < r) { e.applyFrost(160 * dt); break; } }
      }
      seg.closestPointToPoint(g.player.pos, true, cp); if (cp.distanceTo(g.player.pos) < 1.4) g.player.frostSlow = 0.3;
      if (v.t > 5) { v.state = 'spent'; v.t = 0; }
    }
  }

  // ------------------------------------------------------------------ 4. the strike
  private beginStrike() {
    const g = this.g, t = this.titan!;
    const surface = (x: number, z: number) => dome(x, z);
    const n = BREACH.poly.length, cx = BREACH.poly.reduce((a, p) => a + p[0], 0) / n, cz = BREACH.poly.reduce((a, p) => a + p[1], 0) / n;
    this.strike = new Strike(g, {
      origin: v3(BREACH.origin), breach: BREACH.poly, breachY: dome(cx, cz) - 1, surface, force: g.difficulty === 'operator' ? 11 : 14, duration: 6, fragments: this.fragments, reach: 52,
      impact: { spare: this.titanLamps }, // the Titan's own lights stay on through the brownout: it's the thing you have to see
      onImpact: () => {
        t.brace(); this.titanLamps.forEach((l) => (l.def.intensity = 160));
        audio.setMusicCue('breach');
        // something to drag out: two crawlers caught on the apron
        for (let i = 0; i < 2; i++) g.spawnEnemy('crawler', new THREE.Vector3(CB.x + rnd(-4, 4), 0.1, CB.z0 - rnd(4, 9)), true);
        // LINE TODO (spark): the satellite strike: the furnace's heat drew it
      },
      onBreach: () => { g.after(1.0, () => { if (!t.dead) t.flash(new THREE.Vector3(cx, 20, cz)); }); },
      onSealed: () => { /* LINE TODO (spark): curtains holding: breathe */ },
      onDone: () => { if (!t.dead) { t.expose(); this.titanLamps.forEach((l) => (l.def.intensity = 120)); } audio.setMusicCue('titan'); },
    });
    this.strike.start();
    g.emit('strike');
  }

  // ------------------------------------------------------------------ 5. the way out
  onEnemyDeath(e: Enemy) {
    const g = this.g;
    if (e !== this.titan) return;
    const c = e.chest.clone();
    for (const l of this.titanLamps) { l.on = false; l.def.intensity = 0; }
    g.hud.boss('');
    g.fx.explosion(c, 0x9fe8ff, 6); g.fx.flash(c, 0x9fe8ff, 600, 40, 0.5); g.fx.addTrauma(1);
    g.time.slowmo = 1.2; audio.play('strike_impact', { pos: c, volume: 0.7 });
    for (let i = 0; i < 4; i++) g.after(0.25 + i * 0.3, () => g.fx.explosion(c.clone().add(_v.set(rnd(-2.5, 2.5), rnd(-2, 2), rnd(-2.5, 2.5))), 0xffa050, 3));
    g.after(1.6, () => { g.emit('titan_dead'); audio.setMusicCue('aftermath'); g.hud.toast('QUENCH CHANNEL  ·  UNLOCKED', 3); });
    // LINE TODO (halcyon): the Titan down: grief, or something like it
  }

  private exitTick(dt: number) {
    if (this.exitT < 0) return;
    const g = this.g; this.exitT += dt;
    // the gate drops, the brake lets go, the platform sinks down the shaft with you on it, then black
    this.freight.update(dt);
    if (this.exitT > 4.2 && this.fadeOut < 0 && !g.finished) { g.restraint.hold('exit'); g.stats.end = g.time.now; this.fadeOut = 0; }
  }

  onEmit(id: string): boolean | void {
    const g = this.g;
    if (id === 'ignite') {
      // the console only takes once the three clamps are off
      if (!g.flags.has('clamps_released')) { const n = this.breakers.filter((b) => b.done).length; g.hud.toast(`ELECTRODE CLAMPS ENGAGED  ·  ${n}/3 RELEASED`, 2.5); audio.play('door_locked', { pos: g.player.pos }); return false; }
      this.ignite();
    }
    if (id === 'exit') {
      if (!g.flags.has('titan_dead')) return false;
      audio.play('lift_start', { pos: v3([FREIGHT.cx, 1, FREIGHT.cz]) }); g.fx.addTrauma(0.3); this.exitT = 0; this.freight.go();
      // LINE TODO (spark): going down: lower decks
    }
  }

  objective() {
    const f = this.g.flags;
    if (f.has('titan_dead')) return 'Through the quench channel to the heavy freight lift. Press the green button on its pedestal.';
    if (this.titan) return this.strike ? 'Its core is exposed: finish it.' : 'Survive the Titan. The coolant mains freeze what they spray.';
    if (this.ignT >= 0) return 'The furnace is lit.';
    if (f.has('clamps_released')) return 'Climb to furnace control on the upper ring and start the furnace.';
    if (f.has('zone:G')) return `Release the three electrode clamp breakers (${this.breakers.filter((b) => b.done).length}/3): floor, the +7 ring, the +14 ring.`;
    if (f.has('zone:D')) return 'The repair line runs south to the furnace hall.';
    if (f.has('gallery_clear')) return 'The casting floor is through the vestibule at the gallery\'s west end.';
    if (f.has('zone:B')) return 'Cross the ingot gallery.';
    return 'Take the gantry stair down to the gallery.';
  }

  musicCue(z: Zone): CueId {
    if (z.id === 'G' || z.id === 'F') return this.titan && !this.titan.dead ? (this.strike?.active && this.strike.pull > 0 ? 'breach' : 'titan') : this.ignT >= 0 ? (this.titan?.dead ? 'aftermath' : 'furnace') : 'foundry_cold';
    if (z.id === 'H' || z.id === 'I') return 'aftermath';
    return 'foundry_cold';
  }

  checkpointAllowed(z: Zone) {
    // no checkpoint mid-boss: you come back to the hall's door, not into the Titan's reach
    return !(this.titan && !this.titan.dead && (z.id === 'G' || z.id === 'F'));
  }
}
void CONTROL;
