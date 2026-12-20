import * as THREE from 'three';
import { audio, type SfxName } from '../audio';
import { T } from '../tuning';
import { at, cbox, cyl, Kit, rod, torus } from '../render/models';
import type { Game } from './game';
import type { V3 } from './level';
import type { Input } from './player';
import { Q_WORLD, type RAPIER } from './physics';

export interface HandGearDef {
  kind: 'lever' | 'valve' | 'crank';
  /** Centre of the mount. Its working face is +Z rotated by yaw. */
  pos: V3;
  yaw: number;
  label: string;
  seconds?: number;
  /** Game event on completion. Use the same id as a door's openOn or a level script's onEmit. */
  signal: string;
  /** Keeps its place when released, instead of running back. */
  ratchet?: boolean;
  /** Optional focus range in metres and minimum look-direction dot product. Sight must still be clear. */
  interaction?: { range: number; aimDot: number };
  /** Play at the start of movement and again at this fraction of the stroke. */
  strokeSound?: { cue: SfxName; accentAt: number };
}

interface Gear {
  def: HandGearDef;
  pivot: THREE.Group;
  spinner?: THREE.Group;
  lamp: THREE.MeshStandardMaterial;
  collider: RAPIER.Collider;
  grip: THREE.Vector3;
  progress: number;
}

const AMBER = new THREE.Color(0xffab43);
const GREEN = new THREE.Color(0x78ffc1);
const seconds = { lever: 0.46, valve: T.valve.seconds, crank: 1.05 };
const travel = { lever: -1.55, valve: -(1 + 2 * T.valve.pulls) * Math.PI / 6, crank: -Math.PI * 3 };

// The first pull breaks the wheel free. Give each following pull its own
// acceleration and catch, with the same boundaries for the metal clicks.
function valvePhase(progress: number) {
  const { plant, opening, pulls } = T.valve;
  return Math.max(0, (progress - plant - opening) * pulls / (1 - plant - opening));
}

export function valveTurn(progress: number) {
  const { plant, opening, pulls } = T.valve;
  const total = 1 + 2 * pulls; // one unit = 30 degrees
  if (progress <= plant + opening) return THREE.MathUtils.smoothstep(progress, plant, plant + opening) / total;
  const phase = valvePhase(progress);
  const completed = Math.floor(phase);
  const motion = THREE.MathUtils.smoothstep(phase - completed, 0, 1);
  return (1 + 2 * (completed + motion)) / total;
}

export class HandGear {
  private gears: Gear[] = [];
  private rejected: Gear | null = null;
  private last: Gear | null = null;
  private limits = new Map<string, number>();
  focused: Gear | null = null;
  engaged = false;
  /** Stiff past this point (0..1): the work stops there until the level script frees it. 1 is free. */
  limit(signal: string, to: number) { this.limits.set(signal, to); }
  /** Make a completed control usable again (a drive master that can be tried more than once). Its signal is
   * cleared so it can fire again, and the handle runs back on its own. */
  rearm(signal: string) { this.game.flags.delete(signal); this.game.flags.delete('ev:' + signal); }
  /** How far the gear for this signal has been worked, 0..1. */
  turned(signal: string) { return this.gears.find(({ def }) => def.signal === signal)?.progress ?? 0; }
  workingGrip() {
    const gear = this.last;
    if (!gear) return null;
    const wheel = gear.def.kind === 'valve';
    const rotation = gear.pivot.getWorldQuaternion(new THREE.Quaternion());
    const center = gear.pivot.localToWorld(new THREE.Vector3(0, wheel ? 0 : 0.248, wheel ? 0.055 : 0.105));
    // The wheel turns beneath alternating hands. Its stationary frame sets the pull arc.
    if (wheel || gear.spinner) gear.pivot.parent!.getWorldQuaternion(rotation);
    return { center, rotation, kind: gear.def.kind, progress: wheel ? valveTurn(gear.progress) : gear.progress };
  }

  constructor(private game: Game, defs: readonly HandGearDef[], mats: Record<string, THREE.Material>) {
    for (const def of defs) this.add(def, mats);
  }

  private add(def: HandGearDef, mats: Record<string, THREE.Material>) {
    const g = this.game, root = new THREE.Group();
    root.position.set(...def.pos); root.rotation.y = def.yaw;
    const lamp = new THREE.MeshStandardMaterial({ color: 0x242009, emissive: AMBER, emissiveIntensity: 1.7, toneMapped: false });
    const guard = new Kit();
    const wheel = def.kind === 'valve';
    const halfWidth = wheel ? T.valve.rimRadius + 0.085 : 0.265;
    const halfHeight = wheel ? T.valve.rimRadius + 0.105 : 0.31;
    const rail = halfWidth - 0.04;
    guard.add(mats.hullDark, at(cbox(2 * halfWidth, 2 * halfHeight, 0.14, 0.045), 0, 0, -0.045));
    guard.add(mats.steel, at(cyl(0.115, 0.085, 16), 0, 0, 0.065, Math.PI / 2));
    for (const x of [-rail, rail]) {
      guard.add(mats.hazard, at(cbox(0.064, 2 * halfHeight - 0.10, 0.095, 0.018), x, 0, 0.044));
      for (const y of [0.07 - halfHeight, halfHeight - 0.07]) guard.add(mats.steel, at(cyl(0.026, 0.025, 6), x, y, 0.098, Math.PI / 2));
    }
    guard.add(lamp, at(cbox(0.12, 0.032, 0.021, 0.007), 0, halfHeight - (wheel ? 0.04 : 0.063), 0.043));
    guard.into(root);
    const pivot = new THREE.Group();
    pivot.position.z = 0.135; pivot.rotation.z = def.kind === 'lever' ? 0.72 : 0;
    root.add(pivot);
    const handle = new Kit();
    let spinner: THREE.Group | undefined;
    handle.add(mats.steel, at(cyl(0.072, 0.08, 12), 0, 0, 0, Math.PI / 2));
    if (wheel) {
      const { rimRadius, tubeRadius } = T.valve;
      handle.add(mats.steel, at(cyl(0.085, 0.026, 24), 0, 0, 0.046, Math.PI / 2));
      handle.add(mats.hullDark, at(cyl(0.058, 0.02, 24), 0, 0, 0.065, Math.PI / 2));
      handle.add(mats.steel, at(cyl(0.032, 0.024, 6), 0, 0, 0.078, Math.PI / 2));
      handle.add(mats.hazard, at(torus(rimRadius, tubeRadius, 16, 64), 0, 0, 0.055));
      for (const a of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
        handle.add(mats.steel, rod([0, 0, 0.04], [Math.sin(a) * rimRadius, Math.cos(a) * rimRadius, 0.055], 0.019));
      }
    } else {
      const crank = def.kind === 'crank';
      handle.add(mats.steel, rod([0, 0, 0.028], [0, 0.248, 0.07], 0.025));
      if (crank) {
        // Vertical grip on a free bearing. The throw rotates, the fist stays upright.
        spinner = new THREE.Group();
        spinner.position.set(0, 0.248, 0.105);
        pivot.add(spinner);
        const grip = new Kit();
        grip.add(mats.rubber, cyl(0.034, 0.11, 20));
        for (const y of [-0.055, 0.055]) grip.add(mats.steel, at(cyl(0.036, 0.007, 20), 0, y, 0));
        grip.into(spinner);
      } else {
        handle.add(mats.rubber, at(cyl(0.034, 0.11, 20), 0, 0.248, 0.105, 0, 0, Math.PI / 2));
      }
      handle.add(mats.steel, at(cyl(0.026, 0.024, 8), 0, 0.248, 0.152, Math.PI / 2));
    }
    handle.into(pivot);
    g.scene.add(root);
    root.updateMatrixWorld(true);
    // The fixed guard is solid and keeps the actuator within its working envelope.
    const collider = g.physics.addStaticBox(root.localToWorld(new THREE.Vector3(0, 0, 0.01)), new THREE.Vector3(halfWidth, halfHeight, 0.08), root.quaternion);
    this.gears.push({ def, pivot, spinner, lamp, collider, grip: root.localToWorld(new THREE.Vector3(0, 0.08, 0.24)), progress: 0 });
  }

  private target(eye: THREE.Vector3, aim: THREE.Vector3) {
    let best: Gear | null = null, score = 0;
    for (const gear of this.gears) {
      const { def } = gear;
      if (this.game.flags.has(def.signal)) continue;
      const delta = gear.grip.clone().sub(eye), range = delta.length();
      if (range > (def.interaction?.range ?? T.climb.workRange) || range < 0.001) continue;
      delta.divideScalar(range);
      const align = aim.dot(delta);
      if (align < (def.interaction?.aimDot ?? T.climb.workAimDot)) continue;
      const rank = align - range * 0.025;
      if (rank <= score || this.game.physics.ray(eye, delta, range - 0.025, Q_WORLD, gear.collider)) continue;
      best = gear; score = rank;
    }
    return best;
  }

  /** While E is held, walk the last few steps through the normal character controller.
   * Mouse look stays free. Never steer a strafing player or walk over a drop. */
  approach(dt: number, desired: THREE.Vector3) {
    const g = this.game, p = g.player, gear = this.focused;
    if (dt <= 0 || !gear || gear === this.rejected || p.dead || p.handsBusy || !g.restraint.allows('act')
      || !g.restraint.allows('look') || this.target(p.eye(), p.forward()) !== gear) return;
    const delta = gear.grip.clone().sub(p.eye()), range = delta.length();
    if (range <= T.suit.contactRange) return;
    const horizontal = Math.hypot(delta.x, delta.z);
    if (horizontal < 0.1 || Math.abs(delta.y) >= T.suit.contactRange) return;
    const stop = Math.sqrt(T.suit.contactRange ** 2 - delta.y ** 2);
    const travel = Math.min(T.suit.stepSpeed * dt, (horizontal - stop + 0.015) * (1 - Math.exp(-T.suit.stepEase * dt)));
    delta.setY(0).setLength(travel);
    const probe = p.pos.clone().add(delta).addScaledVector(delta, T.player.radius / travel);
    probe.y += 0.15;
    const floor = g.physics.ray(probe, new THREE.Vector3(0, -1, 0), 0.15 + T.suit.maxStepDown, Q_WORLD);
    if (!floor || floor.normal.y < 0.7) return;
    desired.x = delta.x; desired.z = delta.z;
  }

  update(dt: number, input: Input) {
    if (this.gears.length === 0) return;
    const g = this.game, p = g.player;
    const allowed = !p.dead && !p.handsBusy && p.dashTime <= 0
      && g.restraint.allows('act') && g.restraint.allows('look') && g.restraint.allows('move');
    const held = allowed && input.down('KeyE');
    if (!input.down('KeyE')) this.rejected = null;
    this.focused = allowed ? this.target(p.eye(), p.forward()) : null;
    const requested = held && this.focused !== this.rejected ? this.focused : null;
    const active = requested && p.eye().distanceTo(requested.grip) <= T.suit.contactRange ? requested : null;
    this.engaged = active !== null;
    const grabbed = active !== this.last;
    if (active && grabbed && !active.def.strokeSound) {
      audio.play(active.def.kind === 'valve' ? 'valve_turn' : 'gear_ratchet', { pos: active.grip, volume: 0.68 });
    }
    this.last = active;

    for (const gear of this.gears) {
      const { def } = gear;
      const committed = g.flags.has(def.signal);
      if (committed) gear.progress = 1;
      else if (gear === active) {
        const before = gear.progress;
        gear.progress = Math.max(before, Math.min(1, this.limits.get(def.signal) ?? 1, before + dt / (def.seconds ?? seconds[def.kind])));
        const stroke = def.strokeSound;
        if (stroke && gear.progress > before && (grabbed || (before < stroke.accentAt && gear.progress >= stroke.accentAt))) {
          audio.play(stroke.cue, { pos: gear.grip });
        }
        if (gear.progress === 1) {
          g.emit(def.signal);
          if (g.flags.has(def.signal)) audio.play(def.kind === 'valve' ? 'valve_stop' : 'gear_latch', { pos: gear.grip });
          else {
            this.rejected = gear;
            gear.progress = 0;
            audio.play('door_locked', { pos: gear.grip, volume: 0.55 });
          }
        } else if (def.kind === 'valve') {
          const start = T.valve.plant + T.valve.opening;
          if ((before < start && gear.progress >= start) ||
            Math.floor(valvePhase(before)) !== Math.floor(valvePhase(gear.progress))) {
            audio.play('valve_turn', { pos: gear.grip, volume: 0.83, pitch: 1.06 - gear.progress * 0.24 });
          }
        } else if (def.kind === 'crank' && Math.floor(before * 6) !== Math.floor(gear.progress * 6)) {
          audio.play('gear_ratchet', { pos: gear.grip, volume: 0.42, pitch: 1.06 });
        }
      } else if (!def.ratchet) gear.progress = Math.max(0, gear.progress - dt * T.climb.workReturn);
      this.pose(gear);
    }
    if (this.focused && g.flags.has(this.focused.def.signal)) this.focused = null;
  }

  private pose(gear: Gear) {
    const { def, progress } = gear;
    gear.pivot.rotation.z = (def.kind === 'lever' ? 0.72 : 0) + travel[def.kind] * (def.kind === 'valve' ? valveTurn(progress) : progress);
    if (gear.spinner) gear.spinner.rotation.z = -gear.pivot.rotation.z;
    gear.lamp.emissive.copy(AMBER).lerp(GREEN, this.game.flags.has(def.signal) ? 1 : progress * 0.35);
  }

  reset() {
    this.last = null; this.rejected = null; this.focused = null; this.engaged = false;
    for (const gear of this.gears) {
      gear.progress = this.game.flags.has(gear.def.signal) ? 1 : 0;
      this.pose(gear);
    }
  }
}
