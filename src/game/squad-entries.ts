// The everyday ways HALCYON's squads come in: through what a room already has (Chris, 2026-12-13: the big housings in
// squad-port.ts are a showpiece for a few rooms, not a fixture in every room). No new models.
//   door  any door the level already has: nothing is placed for it, and nothing about the door changes (Chris,
//         2026-12-13). A shut, unlocked door with room behind it (on the far side from you) can take a squad: they
//         appear behind it, unseen, and when the warning is up the door simply opens and they walk through.
//   vent  a ceiling grille the level already has. Scrabbling in the duct and dust sifting down; then the grille bangs
//         and crawlers drop out one at a time, each masked by the burst (the duct itself isn't modelled).

import * as THREE from 'three';
import { audio } from '../audio';
import type { Door, Game } from './game';
import { Q_WORLD } from './physics';
import { PORT_ACCEPTS, PORT_CAPACITY, type Berth, type PortState, type SquadEntry, type SquadPortDef } from './squad-port';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class DoorEntry implements SquadEntry {
  readonly def: SquadPortDef;
  readonly accepts = PORT_ACCEPTS.door;
  readonly capacity = PORT_CAPACITY.door;
  readonly mouth = new THREE.Vector3();
  /** out of the door into the room the squad arrives in: toward you, fixed while a squad is using it */
  readonly normal = new THREE.Vector3();
  state: PortState = 'idle';
  squad: number | null = null;
  open = 0;
  lastUsed = -1e9;
  private floor: number;
  private arrive = new THREE.Vector3();
  private across: THREE.Vector3;
  private along: THREE.Vector3;
  /** for each side of the door (+across, -across): room behind it for a squad to wait in, and to walk out into */
  private room: [boolean, boolean] | null = null;
  /** any level door: the level places nothing for it */
  constructor(private g: Game, private door: Door) {
    this.def = { id: `door:${door.def.id}`, kind: 'door', door: door.def.id, pos: door.def.pos };
    this.floor = door.base.y - door.def.size[1] / 2;
    this.mouth.copy(door.base);
    const x = door.def.axis === 'x';
    this.across = new THREE.Vector3(x ? 0 : 1, 0, x ? 1 : 0);
    this.along = new THREE.Vector3(x ? 1 : 0, 0, x ? 0 : 1);
    this.normal.copy(this.across);
  }

  get busy() { return this.state !== 'idle'; }
  /** a door HALCYON may open, standing shut, with room on the far side from you to hide a squad and walk it out */
  usable() {
    if (this.state !== 'idle') return true;
    if (!this.g.doorAllowed(this.door) || this.door.open > 0) return false;
    this.room ??= [this.clear(1), this.clear(-1)];
    const side = this.across.dot(this.g.player.pos.clone().sub(this.mouth)) >= 0 ? 1 : -1;
    if (!this.room[side > 0 ? 0 : 1]) return false;
    this.normal.copy(this.across).multiplyScalar(side);
    this.arrive.copy(this.mouth).addScaledVector(this.normal, 4).setY(this.floor);
    return true;
  }

  arm(squad: number) { this.squad = squad; this.state = 'armed'; }
  hush() { if (this.state === 'armed') this.state = 'hushed'; }
  disarm() { this.squad = null; this.state = 'idle'; this.g.doorHolds.delete(this.door.def.id); }
  /** the door just opens, as it would for you */
  openDoors() { this.state = 'open'; this.g.doorHolds.add(this.door.def.id); }
  closeDoors() { if (this.state === 'open') { this.state = 'closing'; this.g.doorHolds.delete(this.door.def.id); } }

  update() {
    this.open = this.door.open;
    if (this.state === 'closing' && this.door.open <= 0) { this.state = 'idle'; this.squad = null; this.lastUsed = this.g.time.now; }
  }

  berths(units: readonly string[]): Berth[] {
    const w = (this.door.def.axis === 'x' ? this.door.def.size[0] : this.door.def.size[2]) / 2;
    return units.map((u, i) => {
      const row = Math.floor(i / 2), side = i % 2 ? 1 : -1, lat = u === 'crawler' || u === 'wasp' ? side * Math.min(0.7, w * 0.5) : 0;
      const y = u === 'wasp' ? this.floor + 1.7 : this.floor + 0.06;
      const pos = this.behind(2.2 + row * 1.5).addScaledVector(this.along, lat).setY(y);
      const through = this.mouth.clone().addScaledVector(this.along, lat * 0.6).setY(y);
      const out = this.arrive.clone().addScaledVector(this.along, lat * 2 + Math.sin(i * 2.3) * 0.8).setY(u === 'wasp' ? this.floor + 2 : this.floor + 0.06);
      return { pos, yaw: Math.atan2(-this.normal.x, -this.normal.z), path: [through, out], hang: false };
    });
  }

  inLane(p: THREE.Vector3, clearance: number) {
    const a = this.mouth, ab = this.arrive.clone().sub(a).setY(0), ap = p.clone().sub(a).setY(0);
    const k = THREE.MathUtils.clamp(ap.dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1);
    return ap.distanceTo(ab.multiplyScalar(k)) < clearance && Math.abs(p.y - this.floor) < 2.4;
  }

  private behind(d: number) { return this.mouth.clone().addScaledVector(this.normal, -d); }

  /** room on side `s` to wait (behind, 4.5 m deep, with floor) and on the other side to walk out into (4 m) */
  private clear(s: number) {
    const ph = this.g.physics, n = this.across.clone().multiplyScalar(s);
    const open = (dir: THREE.Vector3, len: number) => {
      for (const h of [0.5, 1.4]) {
        const from = this.mouth.clone().setY(this.floor + h).addScaledVector(dir, 0.6);
        if (ph.ray(from, dir, len, Q_WORLD)) return false;
      }
      return true;
    };
    const floored = (dir: THREE.Vector3, d: number) => {
      const hit = ph.ray(this.mouth.clone().setY(this.floor + 1).addScaledVector(dir, d), DOWN, 1.6, Q_WORLD);
      return !!hit && Math.abs(hit.point.y - this.floor) < 0.35;
    };
    const back = n.clone().negate();
    return open(back, 4.5) && floored(back, 2.2) && floored(back, 3.7) && open(n, 4) && floored(n, 3);
  }
}

const DOWN = new THREE.Vector3(0, -1, 0);

export class VentEntry implements SquadEntry {
  readonly accepts = PORT_ACCEPTS.vent;
  readonly capacity = PORT_CAPACITY.vent;
  readonly mouth: THREE.Vector3;
  readonly normal = new THREE.Vector3(0, -1, 0);
  readonly spawnOnRelease = true;
  state: PortState = 'idle';
  squad: number | null = null;
  open = 0;
  lastUsed = -1e9;
  private warnF = 0;
  private rattleT = 0;
  private dustT = 0;

  constructor(private g: Game, readonly def: SquadPortDef) { this.mouth = new THREE.Vector3(...def.pos); }

  get busy() { return this.state !== 'idle'; }
  arm(squad: number) { this.squad = squad; this.state = 'armed'; this.warnF = 0; }
  hush() { if (this.state === 'armed') this.state = 'hushed'; }
  disarm() { this.squad = null; this.state = 'idle'; }
  openDoors() {
    this.state = 'open'; this.open = 1;
    const g = this.g, p = this.mouth;
    audio.play('impact_metal', { pos: p, pitch: 0.7, volume: 1 });
    audio.play('door_bang', { pos: p, volume: 0.6 });
    g.fx.sparkBurst(p, this.normal, 18, 0xffd8a0, 5);
    this.dust(26, 3);
  }
  /** a vent has no doors: it's done the moment the last crawler is out */
  closeDoors() { if (this.state === 'open') { this.state = 'idle'; this.open = 0; this.squad = null; this.lastUsed = this.g.time.now; } }

  update(dt: number, warnF: number) {
    if (this.state !== 'armed') return;
    this.warnF = warnF;
    // the scrabbling quickens and the dust thickens as they reach the grille
    this.rattleT -= dt;
    if (this.rattleT <= 0) {
      this.rattleT = THREE.MathUtils.lerp(0.75, 0.14, this.warnF) * rnd(0.7, 1.3);
      audio.play(Math.random() < 0.7 ? 'crawler_skitter' : 'impact_metal', { pos: this.mouth, volume: 0.35 + 0.45 * this.warnF, pitch: rnd(1.4, 2) });
    }
    this.dustT -= dt;
    if (this.dustT <= 0) { this.dustT = THREE.MathUtils.lerp(0.5, 0.08, this.warnF); this.dust(2, 0.4); }
  }

  berths(units: readonly string[]): Berth[] {
    return units.map((_, i) => {
      const a = i * 2.4;
      return { pos: this.mouth.clone().add(new THREE.Vector3(Math.cos(a) * 0.18, -0.85, Math.sin(a) * 0.18)), yaw: a, path: [], hang: true };
    });
  }

  inLane(p: THREE.Vector3, clearance: number) { return Math.hypot(p.x - this.mouth.x, p.z - this.mouth.z) < clearance && p.y < this.mouth.y; }

  released(at: THREE.Vector3) {
    void at;
    this.dust(14, 2.2);
    audio.play('impact_metal', { pos: this.mouth, pitch: rnd(1.5, 1.9), volume: 0.7 });
  }

  private dust(n: number, speed: number) {
    const fx = this.g.fx;
    for (let i = 0; i < n; i++) {
      const at = this.mouth.clone().add(new THREE.Vector3(rnd(-0.45, 0.45), -0.05, rnd(-0.45, 0.45)));
      fx.smoke.spawn(at, new THREE.Vector3(rnd(-0.4, 0.4), -rnd(0.3, 1) * speed, rnd(-0.4, 0.4)), new THREE.Color(0.55, 0.53, 0.5), rnd(0.12, 0.3), rnd(0.8, 1.8), 0.4, 1.3, 0.6, 0.18);
    }
  }
}

/** make the right kind of entry for a placed def (doors aren't placed: see HeatDirector) */
export function makeEntry(g: Game, def: SquadPortDef, build: () => SquadEntry): SquadEntry {
  if (def.kind === 'vent') return new VentEntry(g, def);
  return build();
}
