// Level 2 — FOUNDRY: the story beats and set pieces. The geometry is in ./build.ts (one file per zone); coordinates in
// ./layout.ts. No spoken lines yet: Chris is writing them. Where one belongs there is a `LINE TODO` comment.
import * as THREE from 'three';
import type { Game } from '../../game/game';
import type { Zone } from '../../game/level';
import type { CueId } from '../../audio/score';
import type { LevelScript } from '../types';
import { audio } from '../../audio';
import { FROST } from '../../render/materials';
import { LiftCar, GATE_UP } from '../shared/liftcar';
import { CAR } from './layout';

const ZONE_MUSIC: Record<string, CueId> = { A: 'lift', B: 'cold', C: 'atrium', D: 'ward', E: 'cold', F: 'lift', G: 'atrium', H: 'cold', I: 'lift' };

export class Foundry implements LevelScript {
  private fadeIn = -1;
  private fadeOut = -1;
  /** arrival: seconds since start, -1 once you've stepped out */
  private arriveT = -1;
  car!: LiftCar;
  private gateBlock: import('@dimforge/rapier3d-compat').Collider | null = null;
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
  }

  start() {
    const g = this.g;
    this.fadeIn = 0; this.arriveT = 0; g.hud.fade(1);
    g.inputEnabled = false; g.carried = true; // look around the car while the brake sets and the gate lifts
    g.hud.caption(['AEGIS-9  ·  DECK 6  ·  FOUNDRY', 'HOIST HOUSE', 'THERMAL OPERATIONS SUSPENDED  ·  11 YEARS']);
    audio.setReverb('hall');
    for (const b of this.car.beacons) b.on = true;
  }

  update(dt: number, real: number) {
    const g = this.g;
    if (this.fadeIn >= 0) { this.fadeIn += real; g.hud.fade(Math.max(0, 1 - Math.max(0, this.fadeIn - 0.6) / 2.2)); if (this.fadeIn > 2.8) this.fadeIn = -1; }
    if (this.fadeOut >= 0) { this.fadeOut += real; g.hud.fade(Math.min(1, this.fadeOut / 1.2)); if (this.fadeOut > 1.6) { this.fadeOut = -1; g.finishLevel(); } }
    this.arrival(dt);
  }

  /** the car settles, the brake sets with a bang, the beacons stop, the gate lifts and you step out */
  private arrival(dt: number) {
    if (this.arriveT < 0) return;
    const g = this.g, prev = this.arriveT, t = (this.arriveT += dt), at = (s: number) => prev < s && t >= s;
    // the car still swaying on its ropes from the climb
    this.car.place(CAR.y + Math.sin(t * 5) * 0.025 * Math.max(0, 1 - t / 2.2));
    if (at(1.6)) { audio.play('lift_stop', { pos: this.car.lamp.pos }); g.fx.addTrauma(0.25); this.car.drawScreen({ deck: 6, state: 'ARRIVED', ascending: false, arrived: true, active: false, gate: 'OPENING', brake: 'SET', speed: 0, chevrons: null, pos01: 1, ticks: 6, from: 'D2', to: 'D6 FOUNDRY', blink: 0 }, true); }
    if (at(2.2)) { audio.play('lift_gate', { pos: this.car.gatePos() }); for (const b of this.car.beacons) b.on = false; }
    if (t > 2.2) this.car.gate.position.y = Math.min(GATE_UP, ((t - 2.2) / 2.2) * GATE_UP);
    if (at(3.6)) {
      if (this.gateBlock) { g.physics.world.removeCollider(this.gateBlock, false); this.gateBlock = null; }
      g.inputEnabled = true; g.carried = false;
      g.hud.objective(null);
      // LINE TODO (spark): first look at the Foundry: cold, dark, and far too big
    }
    if (t > 4.5) this.arriveT = -1;
  }

  onEmit(id: string): boolean | void {
    if (id === 'exit') { const g = this.g; g.inputEnabled = false; g.stats.end = g.time.now; this.fadeOut = 0; }
  }

  objective() {
    const f = this.g.flags;
    if (f.has('gallery_clear')) return 'The casting floor is through the vestibule at the gallery\'s west end.';
    if (f.has('zone:B')) return 'Cross the ingot gallery.';
    return 'Take the gantry stair down to the gallery.';
  }

  musicCue(z: Zone) { return ZONE_MUSIC[z.id] ?? 'lift'; }
}
