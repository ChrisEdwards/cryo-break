// Squad ports: the visible, telegraphed ways HALCYON's reinforcements come in (docs/building-blocks.md: no pop-in). A level
// places them with `b.squadPort()`; the heat Director (heat-director.ts) arms, opens and closes them.
//
// Three kinds, each a self-contained housing (mount it against a wall or ceiling, or recess it into an opening):
//   gate   a floor-level service gate: bi-parting armoured leaves that slide into pocket jambs. Walkers and crawlers.
//   bay    a wall-mounted drone launch bay: a roll-up slat shutter over a flared bellmouth. Wasps.
//   hatch  a ceiling drop chute: an octagonal drum whose clamshell leaves swing down. Crawlers drop out of it.
//
// Every port telegraphs the same way, so it reads once learned: amber beacons and a positional klaxon, a lit countdown
// (a lightbar filling over the lintel, or a chase round the chute) that runs exactly as long as the warning, units
// spooling up behind the doors, the locking bolts drawing back with a vent of steam, then the doors. Light spills out
// of the housing as it opens. Colliders move with the doors, so nothing passes through a closed one and the robots
// waiting inside stay out of sight (and out of the occlusion culler's view).

import * as THREE from 'three';
import { audio } from '../audio';
import { T } from '../tuning';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { at, cbox, cyl, Kit, plan, rod, sphere, torus } from '../render/models';
import { ensureMaterials } from '../render/materials';
import type { Game, Lamp } from './game';
import type { V3 } from './level';
import type { RAPIER } from './physics';

/** gate, bay, hatch: the big housings (a showpiece for a few rooms). vent: a grille the room has. door: every level
 *  door, found by the Director, never placed (squad-entries.ts) */
export type PortKind = 'gate' | 'bay' | 'hatch' | 'door' | 'vent';

export interface SquadPortDef {
  id: string;
  kind: PortKind;
  /** the mouth's centre. gate: on the floor at the threshold. bay: the middle of the opening. hatch: the middle of the
   *  opening on the drum's underside */
  pos: V3;
  /** gate and bay: the way the mouth faces, into the room (radians about y; 0 faces +z). The housing is behind it */
  yaw?: number;
  /** the player zones it may deliver to (default: wherever the player is in range) */
  zones?: string[];
  /** stencilled on the frame: "EGRESS 3-B" */
  label?: string;
  /** body paint (a level palette's material); default the station teal */
  paint?: string;
  /** hatch: hanger rods up to the ceiling this far above the drum's top */
  reach?: number;
  /** door entries only (made by the Director for the level's own doors, never placed): the door's id */
  door?: string;
}

export const PORT_ACCEPTS: Record<PortKind, readonly string[]> = {
  gate: ['crawler', 'bulwark', 'strider', 'torch'],
  bay: ['wasp'],
  hatch: ['crawler'],
  door: ['crawler', 'bulwark', 'strider', 'torch', 'wasp'],
  vent: ['crawler'],
};
export const PORT_CAPACITY: Record<PortKind, number> = { gate: 4, bay: 3, hatch: 4, door: 4, vent: 3 };

/** what the heat Director needs from any way in: a housing (SquadPort), a level door or a ceiling vent */
export interface SquadEntry {
  readonly def: SquadPortDef;
  readonly accepts: readonly string[];
  readonly capacity: number;
  readonly mouth: THREE.Vector3;
  readonly normal: THREE.Vector3;
  state: PortState;
  squad: number | null;
  open: number;
  lastUsed: number;
  readonly busy: boolean;
  /** robots appear at their berth as they're released (a vent: out of a duct the level doesn't model), masked by
   *  the burst out of the grille; otherwise they wait in their berths, unseen, from the promise */
  readonly spawnOnRelease?: boolean;
  /** usable right now (a door: not locked, sealed or already standing open) */
  usable?(): boolean;
  arm(squad: number): void;
  hush(): void;
  disarm(): void;
  openDoors(): void;
  closeDoors(): void;
  update(dt: number, warnF: number): void;
  berths(units: readonly string[]): Berth[];
  inLane(p: THREE.Vector3, clearance: number): boolean;
  /** a robot just came out (spawnOnRelease: the burst that masks it) */
  released?(at: THREE.Vector3): void;
}

export type PortState = 'idle' | 'armed' | 'hushed' | 'open' | 'closing';

/** where one robot waits and the lane it takes out (world space) */
export interface Berth { pos: THREE.Vector3; yaw: number; path: THREE.Vector3[]; hang: boolean }

const AMBER = 0xff9a2e;
const SEG_OFF = new THREE.Color(0x1a0d04), SEG_ON = new THREE.Color(0xffa63d), SEG_GO = new THREE.Color(0xff3b2a);

/** dimensions, local space (+z out of the mouth for gate and bay; the hatch's mouth faces down) */
const GATE = { W: 2.8, H: 3.0, D: 3.0, jamb: 1.55, t: 0.18 };
const BAY = { W: 2.4, H: 1.7, D: 2.7, slats: 8 };
const HATCH = { R: 0.86, H: 1.65 };

export class SquadPort implements SquadEntry {
  readonly root = new THREE.Group();
  readonly mouth = new THREE.Vector3();
  /** out of the mouth, world space */
  readonly normal = new THREE.Vector3();
  readonly accepts: readonly string[];
  readonly capacity: number;
  state: PortState = 'idle';
  /** squad using it (arming, open or closing) */
  squad: number | null = null;
  /** 0 shut … 1 open */
  open = 0;
  /** game time it last closed (the Director spreads squads over ports) */
  lastUsed = -1e9;
  /** the lane points the player must keep clear of at dispatch (world) */
  readonly lane: THREE.Vector3[] = [];

  private warnF = 0;
  private klaxonT = 0;
  private unlocked = false;
  private beaconK = 0;
  private spill = 0;
  /** the countdown: every segment in one mesh, lit through its vertex colours (one draw call however many) */
  private segGeos: THREE.BufferGeometry[] = [];
  private segRanges: [number, number][] = [];
  private segColor: THREE.BufferAttribute | null = null;
  private beaconMat: THREE.MeshStandardMaterial;
  private glowMat: THREE.MeshStandardMaterial;
  private reflectors: THREE.Object3D[] = [];
  private beacon: Lamp; private inner: Lamp;
  /** moving parts: each with its collider, posed from `open` */
  private movers: { obj: THREE.Object3D; pose(k: number): void; collider?: RAPIER.Collider; colliderAt?(k: number): THREE.Vector3 | null }[] = [];
  private vents: THREE.Vector3[] = [];

  constructor(private g: Game, readonly def: SquadPortDef, mats: Record<string, THREE.Material>) {
    this.accepts = PORT_ACCEPTS[def.kind]; this.capacity = PORT_CAPACITY[def.kind];
    const paint = def.paint ?? 'paintTeal';
    ensureMaterials(mats, [paint, 'hullDark', 'steel', 'hazard', 'rubber', 'grate', 'pipe']);
    this.root.position.set(...def.pos); this.root.rotation.y = def.yaw ?? 0;
    this.root.updateMatrixWorld(true);
    this.root.name = `squad-port:${def.id}`;
    this.beaconMat = new THREE.MeshStandardMaterial({ color: 0x3a1c06, emissive: AMBER, emissiveIntensity: 0.15, roughness: 0.3, toneMapped: false });
    this.glowMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd2a0, emissiveIntensity: 0, toneMapped: false });
    const m = { paint: mats[paint]!, dark: mats.hullDark!, steel: mats.steel!, hazard: mats.hazard!, rubber: mats.rubber!, grate: mats.grate!, pipe: mats.pipe! };
    if (def.kind === 'gate') this.buildGate(m);
    else if (def.kind === 'bay') this.buildBay(m);
    else this.buildHatch(m);
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = !o.userData.noShadow; o.receiveShadow = true; } });
    g.scene.add(this.root);
    this.root.updateMatrixWorld(true);
    const local = def.kind === 'hatch' ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 0, 1);
    this.mouth.copy(this.root.localToWorld(new THREE.Vector3(0, def.kind === 'bay' ? 0 : def.kind === 'gate' ? 1 : 0, 0)));
    this.normal.copy(local).applyQuaternion(this.root.quaternion);
    // light: an amber beacon outside, and the housing's own work light that spills out as the doors open
    const bpos = this.root.localToWorld(def.kind === 'hatch' ? new THREE.Vector3(0, -0.4, 0) : def.kind === 'gate' ? new THREE.Vector3(0, GATE.H + 0.9, 0.9) : new THREE.Vector3(0, BAY.H / 2 + 0.7, 0.8));
    this.beacon = g.addLamp({ pos: [bpos.x, bpos.y, bpos.z], color: AMBER, intensity: 30, dist: 14, flicker: 'beacon', seed: def.id.length * 0.37 });
    const ipos = this.root.localToWorld(def.kind === 'hatch' ? new THREE.Vector3(0, 0.9, 0) : def.kind === 'gate' ? new THREE.Vector3(0, GATE.H - 0.4, -1.2) : new THREE.Vector3(0, 0.3, -1.2));
    this.inner = g.addLamp({ pos: [ipos.x, ipos.y, ipos.z], color: 0xffc98a, intensity: 22, dist: 9 });
    this.beacon.on = false; this.inner.on = false;
    for (const mv of this.movers) this.place(mv, 0);
    this.buildSegments();
  }

  get armed() { return this.state === 'armed'; }
  /** in use by a squad (not available for a new one) */
  get busy() { return this.state !== 'idle'; }

  // ------------------------------------------------------------------ the sequence (heat-director.ts drives it)
  arm(squad: number) {
    const fresh = this.squad !== squad || this.state === 'idle';
    this.squad = squad; this.state = 'armed'; this.warnF = 0; this.unlocked = false; this.klaxonT = 0;
    this.beacon.on = true;
    if (fresh) audio.play('port_spool', { pos: this.mouth, volume: 0.9 });
  }
  hush() { if (this.state === 'armed') this.state = 'hushed'; }
  /** back to idle with the doors shut (a rerouted or called-off squad) */
  disarm() { this.squad = null; this.state = 'idle'; this.warnF = 0; }
  openDoors() {
    this.state = 'open';
    if (!this.unlocked) this.unlock();
    audio.play('port_open', { pos: this.mouth });
  }
  closeDoors() { if (this.state === 'open') { this.state = 'closing'; audio.play('port_close', { pos: this.mouth, volume: 0.9 }); } }

  /** warnF: how far the squad's warning has run, 0..1 (drives the countdown and the unlock) */
  update(dt: number, warnF: number) {
    const g = this.g, R = T.reinforce;
    const live = this.state === 'armed';
    if (live) {
      this.warnF = warnF;
      this.klaxonT -= dt;
      if (this.klaxonT <= 0) { this.klaxonT = 1.2; audio.play('port_klaxon', { pos: this.mouth, volume: 0.85 }); }
      if (!this.unlocked && warnF >= 1 - R.unlockAt / R.warn) this.unlock();
    }
    // doors
    const want = this.state === 'open' ? 1 : 0;
    const before = this.open;
    this.open = want > this.open ? Math.min(1, this.open + dt / R.open) : Math.max(0, this.open - dt / (R.open * 1.25));
    if (this.open !== before) for (const mv of this.movers) this.place(mv, ease(this.open));
    if (this.state === 'closing' && this.open <= 0) {
      this.state = 'idle'; this.squad = null; this.lastUsed = g.time.now; this.unlocked = false;
      audio.play('gear_latch', { pos: this.mouth, volume: 0.9, pitch: 0.6 });
    }
    // light: beacon while armed or open, the work light spilling out as the doors part
    const lit = this.state === 'armed' || this.state === 'open' || (this.state === 'closing' && this.open > 0.2);
    this.beaconK += ((lit ? 1 : 0) - this.beaconK) * Math.min(1, dt * 5);
    this.beacon.on = this.beaconK > 0.02; this.beacon.gain = this.beaconK;
    this.spill += ((this.state === 'idle' ? 0 : this.state === 'hushed' ? 0.15 : 0.35 + this.open * 0.65) - this.spill) * Math.min(1, dt * 4);
    this.inner.on = this.spill > 0.03 && this.open > 0.02; this.inner.gain = this.spill;
    const pulse = Math.pow(Math.max(0, Math.cos(((g.time.real * 1.6) % 1) * Math.PI * 2)), 4);
    this.beaconMat.emissiveIntensity = 0.15 + this.beaconK * (2 + pulse * 7);
    this.glowMat.emissiveIntensity = this.spill * 5;
    for (const r of this.reflectors) r.rotation.y += dt * 10 * this.beaconK;
    // the countdown: segments fill over the warning; at the open they all flash red
    const n = this.segRanges.length, filled = this.state === 'armed' || this.state === 'hushed' ? Math.floor(this.warnF * n + 0.001) : 0;
    const flash = this.state === 'open' || (this.state === 'armed' && this.warnF >= 0.999);
    const blink = Math.sin(g.time.real * 22) > 0, head = 0.5 + 0.5 * Math.sin(g.time.real * 14);
    for (let i = 0; i < n; i++) {
      if (flash) { this.paintSeg(i, SEG_GO, blink ? 6 : 1.5); continue; }
      const on = i < filled, lead = this.state === 'armed' && i === filled;
      this.paintSeg(i, on || lead ? SEG_ON : SEG_OFF, on ? 4.5 : lead ? 1 + 3 * head : this.state === 'hushed' ? 4 : 6);
    }
  }
  private paintSeg(i: number, c: THREE.Color, k: number) {
    const col = this.segColor!, [a, b] = this.segRanges[i]!;
    const r = c.r * k, gg = c.g * k, bb = c.b * k;
    if (col.getX(a) === r && col.getY(a) === gg && col.getZ(a) === bb) return;
    for (let v = a; v < b; v++) col.setXYZ(v, r, gg, bb);
    col.needsUpdate = true;
  }
  private buildSegments() {
    if (!this.segGeos.length) return;
    const flat = this.segGeos.map((geo) => geo.index ? geo.toNonIndexed() : geo);
    let n = 0;
    for (const geo of flat) { const c = geo.getAttribute('position').count; this.segRanges.push([n, n + c]); n += c; }
    const merged = mergeGeometries(flat, false)!;
    this.segColor = new THREE.BufferAttribute(new Float32Array(merged.getAttribute('position').count * 3), 3);
    merged.setAttribute('color', this.segColor);
    const mesh = new THREE.Mesh(merged, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    mesh.castShadow = false; mesh.userData.noShadow = true; this.root.add(mesh);
    for (let i = 0; i < this.segRanges.length; i++) this.paintSeg(i, SEG_OFF, 6);
  }

  /** the berths for these robots, front first, each with its lane out (world space) */
  berths(units: readonly string[]): Berth[] {
    const out: Berth[] = [], L = (x: number, y: number, z: number) => this.root.localToWorld(new THREE.Vector3(x, y, z));
    const yaw = (this.def.yaw ?? 0);
    const jitter = (i: number) => Math.sin(i * 2.7 + this.def.id.length) * 0.5;
    if (this.def.kind === 'hatch') {
      const R = 0.31;
      units.forEach((_, i) => {
        const a = Math.PI / 4 + i * Math.PI / 2;
        out.push({ pos: L(Math.cos(a) * R, HATCH.H - 0.9, Math.sin(a) * R), yaw: a, path: [], hang: true });
      });
      return out;
    }
    if (this.def.kind === 'bay') {
      const spots: [number, number, number][] = [[-0.55, -0.05, -0.85], [0.55, 0.05, -0.85], [0, 0, -1.95]];
      units.forEach((_, i) => {
        const [x, y, z] = spots[i % spots.length]!;
        out.push({ pos: L(x, y, z), yaw, path: [L(x * 0.4, y, 0.5), L(x * 1.8 + jitter(i), -0.55 + y, 3.4)], hang: false });
      });
      return out;
    }
    // gate: rows of two from the doors back; a big robot takes a row to itself
    let row = 0, col = 0;
    units.forEach((u, i) => {
      const big = u !== 'crawler';
      if (big && col) { row++; col = 0; }
      const x = big ? 0 : col ? 0.68 : -0.68, z = -0.95 - row * 1.2;
      out.push({ pos: L(x, 0.06, z), yaw, path: [L(x * 0.5, 0.06, 0.7), L(x * 1.6 + jitter(i), 0.06, 3.1)], hang: false });
      if (big || col) { row++; col = 0; } else col = 1;
    });
    return out;
  }

  /** is this point standing in the port's lane (or under its chute)? */
  inLane(p: THREE.Vector3, clearance: number) {
    if (this.def.kind === 'hatch') return Math.hypot(p.x - this.mouth.x, p.z - this.mouth.z) < clearance && p.y < this.mouth.y;
    return this.lane.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < clearance && Math.abs(p.y - q.y) < 2.4);
  }

  // ------------------------------------------------------------------ the bolts let go
  private unlock() {
    this.unlocked = true;
    audio.play('port_unlock', { pos: this.mouth });
    const fx = this.g.fx;
    for (const v of this.vents) {
      const dir = v.clone().sub(this.mouth).setY(0).normalize().add(this.normal).normalize();
      for (let i = 0; i < 7; i++) fx.smoke.spawn(v.clone(), dir.clone().multiplyScalar(2.6 + Math.random() * 2).add(new THREE.Vector3(0, Math.random() * 0.8, 0)), new THREE.Color(0.82, 0.86, 0.9), 0.18, 0.5 + Math.random() * 0.4, 0.1, 1.4, 1.2, 0.22);
    }
  }

  private place(mv: SquadPort['movers'][0], k: number) {
    mv.pose(k);
    if (!mv.collider || !mv.colliderAt) return;
    const at = mv.colliderAt(k);
    mv.collider.setEnabled(!!at);
    if (at) mv.collider.setTranslation({ x: at.x, y: at.y, z: at.z });
  }

  /** a static collider in this port's frame (centre and half-extents local) */
  private solid(c: [number, number, number], half: [number, number, number]) {
    this.root.updateMatrixWorld(true);
    const centre = this.root.localToWorld(new THREE.Vector3(...c));
    return this.g.physics.addStaticBox(centre, new THREE.Vector3(...half), this.root.quaternion.clone());
  }
  /** a countdown segment (port-local geometry): merged into one lit mesh by buildSegments */
  private seg(g: THREE.BufferGeometry) { this.segGeos.push(g); }
  /** a rotating amber beacon: base, a glowing dome and a mirror turning inside it */
  private beaconPod(k: Kit, m: Mats, x: number, y: number, z: number, down = false) {
    const s = down ? -1 : 1;
    k.add(m.dark, at(cyl(0.13, 0.1, 12), x, y, z));
    k.add(m.steel, at(torus(0.125, 0.018, 6, 16), x, y + 0.05 * s, z, Math.PI / 2));
    const dome = new THREE.Mesh(sphere(0.11, 14, 10), this.beaconMat); dome.position.set(x, y + 0.1 * s, z); dome.scale.set(1, 1.25, 1); dome.userData.noShadow = true;
    this.root.add(dome);
    const mirror = new THREE.Group(); mirror.position.copy(dome.position);
    const blade = new THREE.Mesh(cbox(0.15, 0.1, 0.02, 0.005), this.glowMat); blade.userData.noShadow = true; mirror.add(blade);
    this.root.add(mirror); this.reflectors.push(mirror);
    k.add(m.steel, ...[0, 1, 2, 3].map((i) => rod([x + Math.cos(i * 1.57) * 0.12, y + 0.05 * s, z + Math.sin(i * 1.57) * 0.12], [x + Math.cos(i * 1.57) * 0.03, y + 0.24 * s, z + Math.sin(i * 1.57) * 0.03], 0.008, 5)));
  }
  /** a stencilled plate: EGRESS + label, chevrons either side */
  private stencil(w: number, h: number, x: number, y: number, z: number, text: string) {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1b1d1c'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#d99a2a';
    for (let i = -2; i < 14; i++) { ctx.beginPath(); const x0 = i * 40; ctx.moveTo(x0, c.height); ctx.lineTo(x0 + 20, c.height); ctx.lineTo(x0 + 20 + c.height * 0.25, c.height * 0.75); ctx.lineTo(x0 + c.height * 0.25, c.height * 0.75); ctx.fill(); }
    ctx.font = `800 ${Math.round(c.height * 0.42)}px "Arial Narrow", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8e2cf'; ctx.fillText(text, c.width / 2, c.height * 0.38);
    // scuffs
    for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(20,20,18,${Math.random() * 0.35})`; ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 1 + Math.random() * 6, 1); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.2 }));
    mesh.position.set(x, y, z); mesh.userData.noShadow = true; this.root.add(mesh);
  }

  // ------------------------------------------------------------------ gate
  private buildGate(m: Mats) {
    const { W, H, D, jamb, t } = GATE, k = new Kit(), r = this.root;
    // housing: walls, roof and back, braced outside with ribs; a grated floor plate inside
    for (const s of [-1, 1]) {
      k.add(m.paint, at(cbox(t, H + 0.2, D, 0.03), s * (W / 2 + t / 2), (H + 0.2) / 2, -D / 2));
      for (const z of [-0.75, -1.65, -2.55]) k.add(m.dark, at(cbox(0.1, H + 0.1, 0.16, 0.02), s * (W / 2 + t + 0.05), (H + 0.1) / 2, z));
      k.add(m.pipe, rod([s * (W / 2 + t + 0.16), 0.3, -0.3], [s * (W / 2 + t + 0.16), 0.3, -D + 0.2], 0.06, 10));
      k.add(m.pipe, rod([s * (W / 2 + t + 0.16), 0.3, -0.3], [s * (W / 2 + t + 0.16), H - 0.2, -0.3], 0.06, 10));
    }
    k.add(m.paint, at(cbox(W + 2 * t, 0.2, D, 0.03), 0, H + 0.1, -D / 2));
    for (const z of [-0.6, -1.5, -2.4]) k.add(m.dark, at(cbox(W + 2 * t + 0.1, 0.12, 0.16, 0.02), 0, H + 0.26, z));
    k.add(m.dark, at(cbox(W + 2 * t, H + 0.2, t, 0.03), 0, (H + 0.2) / 2, -D - t / 2));
    k.add(m.grate, at(cbox(W, 0.05, D, 0.01), 0, 0.03, -D / 2));
    // inside: a docking cradle on the back wall, cable runs, the work-light strips
    k.add(m.steel, ...[-0.9, 0, 0.9].map((x) => at(cbox(0.12, H - 0.6, 0.14, 0.02), x, (H - 0.6) / 2 + 0.3, -D + 0.12)));
    k.add(m.hazard, at(cbox(W - 0.2, 0.14, 0.1, 0.02), 0, 1.2, -D + 0.12));
    k.add(m.rubber, ...[-1, 1].map((s) => rod([s * (W / 2 - 0.12), H - 0.15, -0.4], [s * (W / 2 - 0.12), H - 0.15, -D + 0.3], 0.05, 8)));
    for (const z of [-0.8, -2.0]) { const strip = new THREE.Mesh(at(cbox(W - 0.6, 0.04, 0.12, 0.01), 0, H - 0.03, z), this.glowMat); strip.userData.noShadow = true; r.add(strip); }
    // the portal: pocket jambs the leaves slide into, a heavy lintel, chamfered corners, a hazard threshold
    for (const s of [-1, 1]) {
      const cx = s * (W / 2 + jamb / 2);
      k.add(m.dark, at(cbox(jamb, H + 0.55, 0.46, 0.05), cx, (H + 0.55) / 2, 0.2));
      k.add(m.hazard, at(cbox(0.14, H + 0.3, 0.03, 0.01), s * (W / 2 + 0.1), (H + 0.3) / 2, 0.44));
      k.add(m.paint, at(cbox(jamb - 0.3, H - 0.6, 0.04, 0.02), cx + s * 0.06, H / 2, 0.44));
      for (const y of [0.55, 1.5, 2.45]) k.add(m.steel, at(cbox(jamb - 0.5, 0.05, 0.06, 0.015), cx + s * 0.06, y, 0.47)); // vent louvres
      // the leaf rams, on the jamb face
      k.add(m.steel, rod([cx + s * 0.55, H - 0.25, 0.5], [cx - s * 0.45, H - 0.25, 0.5], 0.05, 10));
      k.add(m.pipe, rod([cx + s * 0.6, H - 0.25, 0.5], [cx + s * 0.05, H - 0.25, 0.5], 0.085, 12));
      k.add(m.rubber, rod([cx + s * 0.6, H - 0.25, 0.5], [cx + s * 0.62, 0.2, 0.5], 0.03, 6));
      k.add(m.dark, at(cbox(0.7, 0.24, 0.5, 0.05), s * (W / 2 - 0.25), H - 0.12, 0.2, 0, 0, s * Math.PI / 4)); // chamfer
      this.vents.push(this.root.localToWorld(new THREE.Vector3(s * (W / 2 + 0.1), 0.25, 0.6)), this.root.localToWorld(new THREE.Vector3(s * (W / 2 + 0.1), H - 0.3, 0.6)));
    }
    k.add(m.dark, at(cbox(W + 2 * jamb, 0.62, 0.5, 0.05), 0, H + 0.31, 0.2));
    k.add(m.steel, at(cbox(W + 2 * jamb + 0.1, 0.06, 0.56, 0.02), 0, H + 0.65, 0.2));
    k.add(m.hazard, at(cbox(W + 0.6, 0.05, 0.62, 0.01), 0, 0.025, 0.36));
    k.add(m.steel, ...[-1, 1].map((s) => at(cbox(0.05, 0.06, 0.6, 0.01), s * (W / 2 + 0.3), 0.03, 0.36)));
    this.beaconPod(k, m, -(W / 2 + 0.6), H + 0.68, 0.25);
    this.beaconPod(k, m, W / 2 + 0.6, H + 0.68, 0.25);
    k.into(r);
    // the countdown lightbar across the lintel, and the stencil
    for (let i = 0; i < 10; i++) this.seg(at(cbox(0.22, 0.12, 0.04, 0.01), -1.35 + i * 0.3, H + 0.47, 0.46));
    this.stencil(2.2, 0.26, 0, H + 0.14, 0.452, `UNIT EGRESS ${this.def.label ?? this.def.id.toUpperCase()}`);
    // leaves: armoured slabs, stiffened, hazard-banded, with a vision slit that glows when the housing is lit
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group(), lk = new Kit(), lw = W / 2 + 0.06;
      lk.add(m.paint, at(cbox(lw, H - 0.02, 0.14, 0.03), -s * lw / 2, H / 2, 0));
      for (const y of [0.45, 1.25, 2.05, 2.75]) lk.add(m.dark, at(cbox(lw - 0.1, 0.1, 0.06, 0.02), -s * lw / 2, y, 0.09));
      lk.add(m.hazard, at(cbox(lw - 0.1, 0.3, 0.03, 0.01), -s * lw / 2, 0.85, 0.125));
      lk.add(m.rubber, at(cbox(0.06, H - 0.1, 0.16, 0.02), -s * (lw - 0.03), H / 2, 0));
      lk.add(m.steel, ...[0.3, 1.1, 1.9, 2.7].map((y) => at(cyl(0.035, 0.04, 8), -s * 0.12, y, 0.1, Math.PI / 2)));
      lk.into(leaf);
      const slit = new THREE.Mesh(at(cbox(0.5, 0.06, 0.02, 0.008), -s * lw / 2, 1.62, 0.13), this.glowMat); slit.userData.noShadow = true; leaf.add(slit);
      r.add(leaf);
      const collider = this.solid([0, 0, 0], [lw / 2, H / 2, 0.07]);
      this.movers.push({
        obj: leaf, collider,
        pose: (k) => { leaf.position.set(s * (lw + k * (lw - 0.02)), 0, 0.2); },
        colliderAt: (k) => k > 0.98 ? null : this.root.localToWorld(new THREE.Vector3(s * (lw / 2 + k * (lw - 0.02)), H / 2, 0.2)),
      });
    }
    // solid: walls, roof, back, jambs, lintel, the floor plate
    for (const s of [-1, 1]) {
      this.solid([s * (W / 2 + t / 2), H / 2, -D / 2], [t / 2, H / 2 + 0.1, D / 2]);
      this.solid([s * (W / 2 + jamb / 2), (H + 0.55) / 2, 0.2], [jamb / 2, (H + 0.55) / 2, 0.23]);
    }
    this.solid([0, H + 0.1, -D / 2], [W / 2 + t, 0.1, D / 2]);
    this.solid([0, H / 2, -D - t / 2], [W / 2 + t, H / 2 + 0.1, t / 2]);
    this.solid([0, H + 0.31, 0.2], [W / 2 + jamb, 0.31, 0.25]);
    this.solid([0, 0.0275, -D / 2], [W / 2, 0.0275, D / 2]);
    this.lane.push(...[0.4, 1.4, 2.4, 3.2].map((z) => this.root.localToWorld(new THREE.Vector3(0, 0, z))));
  }

  // ------------------------------------------------------------------ bay
  private buildBay(m: Mats) {
    const { W, H, D, slats } = BAY, k = new Kit(), r = this.root, t = 0.14;
    // housing
    k.add(m.paint, at(cbox(W + 2 * t, t, D, 0.03), 0, H / 2 + t / 2, -D / 2));
    k.add(m.paint, at(cbox(W + 2 * t, t, D, 0.03), 0, -H / 2 - t / 2, -D / 2));
    for (const s of [-1, 1]) k.add(m.paint, at(cbox(t, H, D, 0.03), s * (W / 2 + t / 2), 0, -D / 2));
    k.add(m.dark, at(cbox(W + 2 * t, H + 2 * t, t, 0.03), 0, 0, -D - t / 2));
    for (const z of [-0.55, -1.35, -2.15]) { // ring frames round the outside
      for (const s of [-1, 1]) {
        k.add(m.dark, at(cbox(W + 2 * t + 0.14, 0.09, 0.12, 0.02), 0, s * (H / 2 + t + 0.045), z));
        k.add(m.dark, at(cbox(0.09, H + 2 * t + 0.14, 0.12, 0.02), s * (W / 2 + t + 0.045), 0, z));
      }
    }
    // underside struts down to the wall, and a cable trunk
    for (const s of [-1, 1]) k.add(m.steel, rod([s * (W / 2), -H / 2 - t, -0.4], [s * (W / 2 - 0.2), -H / 2 - 1.1, -D + 0.1], 0.05, 8));
    k.add(m.rubber, rod([W / 2 + t + 0.1, H / 2, -0.4], [W / 2 + t + 0.1, H / 2 + 1.4, -D + 0.3], 0.07, 8));
    // inside: launch rails and cradles, the work-light strip
    for (const x of [-0.55, 0.55]) k.add(m.steel, rod([x, -H / 2 + 0.05, -0.3], [x, -H / 2 + 0.05, -D + 0.2], 0.035, 8));
    for (const [x, z] of [[-0.55, -0.85], [0.55, -0.85], [0, -1.95]] as const) {
      k.add(m.dark, at(cbox(0.5, 0.1, 0.5, 0.03), x, -H / 2 + 0.12, z));
      k.add(m.hazard, at(cbox(0.52, 0.03, 0.06, 0.01), x, -H / 2 + 0.18, z + 0.22));
      k.add(m.rubber, rod([x, H / 2, z], [x, 0.45, z], 0.025, 6)); // the umbilical each drone hangs off
    }
    const strip = new THREE.Mesh(at(cbox(W - 0.4, 0.035, 0.1, 0.01), 0, H / 2 - 0.02, -1.3), this.glowMat); strip.userData.noShadow = true; r.add(strip);
    // the flared bellmouth
    const f = 0.55, fl = 0.5;
    k.add(m.dark, at(cbox(W + 2 * f, 0.1, fl, 0.03), 0, H / 2 + 0.2, fl / 2 - 0.05, -0.32));
    k.add(m.dark, at(cbox(W + 2 * f, 0.1, fl, 0.03), 0, -H / 2 - 0.2, fl / 2 - 0.05, 0.32));
    for (const s of [-1, 1]) k.add(m.dark, at(cbox(0.1, H + 2 * f - 0.1, fl, 0.03), s * (W / 2 + 0.2), 0, fl / 2 - 0.05, 0, s * 0.32));
    k.add(m.hazard, at(cbox(W + 0.1, 0.06, 0.06, 0.01), 0, -H / 2 - 0.03, 0.06));
    // the shutter drum over the mouth
    k.add(m.dark, at(cyl(0.34, W + 0.5, 16), 0, H / 2 + 0.34, 0.05, 0, 0, Math.PI / 2));
    for (const s of [-1, 1]) k.add(m.steel, at(cyl(0.36, 0.08, 16), s * (W / 2 + 0.2), H / 2 + 0.34, 0.05, 0, 0, Math.PI / 2));
    k.add(m.pipe, at(cyl(0.12, 0.3, 12), W / 2 + 0.42, H / 2 + 0.34, 0.05, 0, 0, Math.PI / 2)); // the drum motor
    this.beaconPod(k, m, -(W / 2 + 0.35), H / 2 + 0.72, 0.1);
    this.beaconPod(k, m, W / 2 + 0.35, H / 2 + 0.72, 0.1);
    k.into(r);
    // chevron countdown down both sides of the mouth (lowest first)
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const y = -H / 2 + 0.2 + i * (H - 0.3) / 4;
      this.seg(at(cbox(0.24, 0.07, 0.03, 0.01), s * (W / 2 + 0.42), y, 0.32, 0, s * 0.32, s * 0.6));
    }
    this.stencil(1.5, 0.2, 0, -H / 2 - 0.42, 0.2, `DRONE LAUNCH ${this.def.label ?? this.def.id.toUpperCase()}`);
    // the shutter: slats rolling up into the drum one after another
    const sh = H / slats;
    for (let i = 0; i < slats; i++) {
      const slat = new THREE.Mesh(cbox(W + 0.06, sh - 0.012, 0.06, 0.012), m.paint as THREE.Material);
      const rib = new THREE.Mesh(cbox(W - 0.1, 0.025, 0.03, 0.008), m.steel as THREE.Material); rib.position.set(0, 0, 0.04); slat.add(rib);
      r.add(slat);
      const y0 = H / 2 - sh / 2 - i * sh; // top slat first
      this.movers.push({ obj: slat, pose: (k) => { const y = y0 + k * H * 1.08; slat.position.set(0, y, 0.06); slat.visible = y < H / 2 + sh * 0.2; } });
    }
    const shutter = this.solid([0, 0, 0.06], [W / 2, H / 2, 0.04]);
    this.movers.push({ obj: r, collider: shutter, pose: () => {}, colliderAt: (k) => k > 0.6 ? null : this.root.localToWorld(new THREE.Vector3(0, k * H, 0.06)) });
    this.vents.push(...[-1, 1].map((s) => this.root.localToWorld(new THREE.Vector3(s * (W / 2), H / 2, 0.3))));
    this.solid([0, H / 2 + t / 2, -D / 2], [W / 2 + t, t / 2, D / 2]);
    this.solid([0, -H / 2 - t / 2, -D / 2], [W / 2 + t, t / 2, D / 2]);
    for (const s of [-1, 1]) this.solid([s * (W / 2 + t / 2), 0, -D / 2], [t / 2, H / 2, D / 2]);
    this.solid([0, 0, -D - t / 2], [W / 2 + t, H / 2 + t, t / 2]);
    this.lane.push(...[0.5, 1.8, 3.2].map((z) => this.root.localToWorld(new THREE.Vector3(0, -0.5, z))));
  }

  // ------------------------------------------------------------------ hatch
  private buildHatch(m: Mats) {
    const { R, H } = HATCH, k = new Kit(), r = this.root, a = R * Math.cos(Math.PI / 8), side = 2 * R * Math.tan(Math.PI / 8);
    // the octagonal drum: eight plates (the inside you see when the leaves drop is the same steel), banded and bolted
    for (let i = 0; i < 8; i++) {
      const phi = i * Math.PI / 4, nx = Math.cos(phi), nz = Math.sin(phi);
      k.add(i % 2 ? m.paint : m.dark, at(cbox(side + 0.03, H, 0.08, 0.02), nx * (a + 0.04), H / 2, nz * (a + 0.04), 0, Math.PI / 2 - phi));
      k.add(m.steel, at(cbox(0.06, H - 0.1, 0.05, 0.015), Math.cos(phi + Math.PI / 8) * (R + 0.06), H / 2, Math.sin(phi + Math.PI / 8) * (R + 0.06)));
    }
    for (const y of [0.42, 1.1]) k.add(m.dark, at(torus(R + 0.09, 0.05, 6, 8), 0, y, 0, Math.PI / 2, 0, Math.PI / 8));
    k.add(m.steel, at(torus(R + 0.14, 0.07, 8, 8), 0, 0.02, 0, Math.PI / 2, 0, Math.PI / 8)); // the mouth collar
    for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8 + Math.PI / 16; k.add(m.steel, at(cyl(0.025, 0.04, 6), Math.cos(q) * (R + 0.14), -0.06, Math.sin(q) * (R + 0.14))); }
    k.add(m.dark, at(cyl(R + 0.14, 0.14, 8), 0, H + 0.07, 0, 0, Math.PI / 8));
    k.add(m.pipe, at(cyl(0.3, 0.3, 12), 0, H + 0.28, 0)); // the drive head
    const reach = this.def.reach ?? 0.5;
    for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + Math.PI / 4; k.add(m.steel, rod([Math.cos(q) * (R - 0.05), H + 0.12, Math.sin(q) * (R - 0.05)], [Math.cos(q) * (R + 0.1), H + 0.14 + reach, Math.sin(q) * (R + 0.1)], 0.04, 8)); }
    k.add(m.rubber, rod([0.15, H + 0.4, 0], [0.4, H + 0.14 + reach, 0.25], 0.06, 8));
    // hinge blocks and the rams that swing the leaves
    for (const s of [-1, 1]) {
      k.add(m.dark, at(cbox(0.2, 0.16, side + 0.2, 0.03), s * (a + 0.08), -0.02, 0));
      k.add(m.pipe, rod([s * (a + 0.16), 0.9, 0.3], [s * (a + 0.16), 0.08, 0.3], 0.055, 10));
      k.add(m.steel, rod([s * (a + 0.16), 0.5, -0.3], [s * (a + 0.16), 0.08, -0.3], 0.03, 8));
    }
    // beacons under the collar, fore and aft of the hinges
    this.beaconPod(k, m, 0, -0.05, R + 0.3, true);
    this.beaconPod(k, m, 0, -0.05, -(R + 0.3), true);
    k.into(r);
    // the countdown chases round the collar: eight lights, one per drum plate
    for (let i = 0; i < 8; i++) { const q = -Math.PI / 2 + i * Math.PI / 4; this.seg(at(cbox(0.2, 0.05, 0.06, 0.012), Math.cos(q) * (R + 0.24), 0.2, Math.sin(q) * (R + 0.24), 0, -q + Math.PI / 2)); }
    const lamp = new THREE.Mesh(at(torus(R * 0.55, 0.02, 6, 24), 0, H - 0.04, 0, Math.PI / 2), this.glowMat); lamp.userData.noShadow = true; r.add(lamp);
    // the clamshell leaves: half an octagon each, hinged on the flats, hazard-striped underneath
    const c = Math.cos(Math.PI / 8) * R, sn = Math.sin(Math.PI / 8) * R;
    for (const s of [-1, 1]) {
      const half: [number, number][] = [[0, -c], [s * sn, -c], [s * c, -sn], [s * c, sn], [s * sn, c], [0, c]].map(([x, y]) => [x - s * c + s * 0.0, y] as [number, number]);
      const pts = s > 0 ? half : [...half].reverse();
      const leaf = new THREE.Group(), lk = new Kit();
      lk.add(m.dark, plan(pts.map(([x, y]) => [x * 0.985, y * 0.985] as [number, number]), 0.08, 0.015).translate(0, -0.02, 0));
      lk.add(m.hazard, plan(pts.map(([x, y]) => [x * 0.9, y * 0.9] as [number, number]), 0.01, 0.003).translate(0, -0.035, 0));
      lk.add(m.steel, ...[-0.4, 0, 0.4].map((z) => at(cbox(c * 0.8, 0.04, 0.06, 0.01), -s * c * 0.45, 0.075, z)));
      lk.into(leaf);
      leaf.position.set(s * c, 0, 0);
      r.add(leaf);
      this.movers.push({ obj: leaf, pose: (k) => { leaf.rotation.z = s * k * (Math.PI * 0.56); } });
    }
    const floor = this.solid([0, -0.02, 0], [a, 0.04, a]);
    this.movers.push({ obj: r, collider: floor, pose: () => {}, colliderAt: (k) => k > 0.25 ? null : this.root.localToWorld(new THREE.Vector3(0, -0.02, 0)) });
    for (const s of [-1, 1]) { this.solid([s * (a + 0.05), H / 2, 0], [0.05, H / 2, a]); this.solid([0, H / 2, s * (a + 0.05)], [a, H / 2, 0.05]); }
    this.solid([0, H + 0.07, 0], [R, 0.07, R]);
    this.vents.push(...[0, 1, 2, 3].map((i) => this.root.localToWorld(new THREE.Vector3(Math.cos(i * 1.57) * (R + 0.2), 0, Math.sin(i * 1.57) * (R + 0.2)))));
  }
}

type Mats = { paint: THREE.Material; dark: THREE.Material; steel: THREE.Material; hazard: THREE.Material; rubber: THREE.Material; grate: THREE.Material; pipe: THREE.Material };
const ease = (k: number) => k * k * (3 - 2 * k);
