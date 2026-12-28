import * as THREE from 'three';
import { audio, type SfxName } from '../audio';
import { T } from '../tuning';
import { at, cbox, cyl, Kit, rod, sphere, torus } from '../render/models';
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
  /** A box that also focuses the control: the console or panel it is wired to, so looking at the machine is
   * enough. World centre, half extents and yaw. It should enclose that machine's colliders. */
  volume?: { center: V3; half: V3; yaw: number };
  /** The level's own look for it, in place of the stock plate and handle. The grip stays where the stock one is, so hands
   * still land: a valve's rim is T.valve.rimRadius from the pivot, 0.055 in front of it. */
  art?: HandGearArt;
  /** Draw it only while its room is in view. */
  inRoom?: boolean;
  /** Play at the start of movement and again at this fraction of the stroke. */
  strokeSound?: { cue: SfxName; accentAt: number };
}

export type Drawn = { mat: string; geometry: THREE.BufferGeometry }[];
export interface HandGearArt {
  /** Turns with the work. Built round the pivot, which stands PIVOT_OUT in front of `pos`. */
  turning: Drawn;
  /** Swings from one angle to the other as the work runs: a pointer. Built round its own pin, `at` in the mount's frame. */
  pointer?: { parts: Drawn; at: V3; from: number; to: number };
  /** What stands still: the housing, in the mount's frame. */
  fixed?: Drawn;
  /** The status lamp's lens, in the mount's frame. Amber until the work is done, then green. */
  lamp?: THREE.BufferGeometry;
}
/** The bar of a stock lever or crank: long enough for a glove, and slim enough for its fingers to meet. */
export const LEVER = { radius: 0.024, half: 0.072 };
/** The stock lever's moving part, built round its pivot: a forked arm holds the bar by its ends, so a glove can close all the way round it. */
export function leverArm(): Drawn {
  const { half, radius } = LEVER, end = half + 0.013, crotch = 0.125;
  const steel = [rod([0, 0, 0.028], [0, crotch, 0.066], 0.023, 14), at(sphere(0.0265, 16, 12), 0, crotch, 0.066)];
  for (const x of [-end, end]) {
    steel.push(rod([0, crotch, 0.066], [x, crotch + 0.052, 0.088], 0.0155, 12), at(sphere(0.0165, 14, 10), x, crotch + 0.052, 0.088),
      rod([x, crotch + 0.052, 0.088], [x, 0.248, 0.105], 0.0135, 12), at(cyl(0.027, 0.016, 20), x, 0.248, 0.105, 0, 0, Math.PI / 2),
      at(cyl(0.015, 0.012, 6), x + Math.sign(x) * 0.013, 0.248, 0.105, 0, 0, Math.PI / 2));
  }
  const rubber = [at(cyl(radius, 2 * half, 24), 0, 0.248, 0.105, 0, 0, Math.PI / 2)];
  for (const x of [-0.75, -0.25, 0.25, 0.75]) rubber.push(at(torus(radius, 0.0022, 8, 28), x * half, 0.248, 0.105, 0, Math.PI / 2));
  return [...steel.map((geometry) => ({ mat: 'steel', geometry })), ...rubber.map((geometry) => ({ mat: 'rubber', geometry }))];
}
/** A lever's angle about its pivot, at rest and thrown. */
export const LEVER_REST = 0.72, LEVER_THROW = -1.55;
/** The turning axis stands this far in front of the mount's centre. */
export const PIVOT_OUT = 0.135;

interface Gear {
  pointer?: { group: THREE.Group; from: number; to: number };
  def: HandGearDef;
  pivot: THREE.Group;
  spinner?: THREE.Group;
  lamp: THREE.MeshStandardMaterial;
  /** Fresnel rim light over the handle, shown while the control is focused. */
  rim: THREE.ShaderMaterial;
  rims: THREE.Mesh[];
  /** 0..1, eased toward 1 while focused. */
  glow: number;
  collider: RAPIER.Collider;
  grip: THREE.Vector3;
  progress: number;
  /** Rides on a moving part (see `carry`). */
  carried?: boolean;
  /** The volume's inverse rotation, ready to bring the aim ray into its frame. */
  volume?: { center: THREE.Vector3; half: THREE.Vector3; inverse: THREE.Quaternion };
}

/** Entry distance of a ray into a box in its own frame, or null if it misses. 0 when the ray starts inside. */
function rayBox(origin: THREE.Vector3, dir: THREE.Vector3, half: THREE.Vector3) {
  let near = -Infinity, far = Infinity;
  for (const axis of ['x', 'y', 'z'] as const) {
    const o = origin[axis], d = dir[axis], h = half[axis];
    if (Math.abs(d) < 1e-9) { if (o < -h || o > h) return null; continue; }
    const a = (-h - o) / d, b = (h - o) / d;
    near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
  }
  return far >= Math.max(near, 0) ? Math.max(near, 0) : null;
}

const RIM_VERT = `varying vec3 vN; varying vec3 vV;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
// HDR and dark rooms: a few hundredths already outshine shadowed steel. Silhouette edges glow, faces keep their metal: the handle reads as lit from inside the visor, not repainted.
const RIM_FRAG = `uniform vec3 color; uniform float strength; varying vec3 vN; varying vec3 vV;
void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(color * strength * (0.006 + 0.55 * f * f * f), 1.0); }`;

const AMBER = new THREE.Color(0xffab43);
const GREEN = new THREE.Color(0x78ffc1);
const RIM = new THREE.Color(0xffc35a);
const UP = new THREE.Vector3(0, 1, 0);
const seconds = { lever: 0.46, valve: T.valve.seconds, crank: 1.05 };
const travel = { lever: LEVER_THROW, valve: -(1 + 2 * T.valve.pulls) * Math.PI / 6, crank: -Math.PI * 3 };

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
  private locks = new Set<string>();
  focused: Gear | null = null;
  engaged = false;
  /** The control just refused (a locked drive): true while E is still held on it. */
  get refused() { return this.rejected !== null && this.rejected === this.focused; }
  private unfocused = Infinity;
  private acquired: Gear | null = null;
  /** An interlock: while it is on, the control refuses the hand with a buzz and doesn't move. */
  lock(signal: string, on: boolean) { if (on) this.locks.add(signal); else this.locks.delete(signal); }
  /** Draw a control on something that moves once its work is done: the wheel on the door it frees. Its collider goes
   * when the signal does, so the doorway behind it clears. */
  carry(signal: string, by: THREE.Object3D) {
    const gear = this.gears.find(({ def }) => def.signal === signal)!;
    by.attach(gear.pivot.parent!);
    gear.carried = true;
  }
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
    return {
      center, rotation, kind: gear.def.kind, progress: wheel ? valveTurn(gear.progress) : gear.progress,
      /** What the hands close on, for hiding the fingers that are behind it. */
      solid: gear.rims as readonly THREE.Mesh[],
    };
  }

  constructor(private game: Game, defs: readonly HandGearDef[], mats: Record<string, THREE.Material>) {
    for (const def of defs) this.add(def, mats);
  }

  private add(def: HandGearDef, mats: Record<string, THREE.Material>) {
    const g = this.game, root = new THREE.Group();
    root.position.set(...def.pos); root.rotation.y = def.yaw;
    const lamp = new THREE.MeshStandardMaterial({ color: 0x242009, emissive: AMBER, emissiveIntensity: 1.7, toneMapped: false });
    const guard = new Kit(), { art } = def;
    const drawn = (parts: Drawn, to: THREE.Group) => parts.map(({ mat, geometry }) => {
      const mesh = new THREE.Mesh(geometry, mats[mat]);
      mesh.castShadow = mesh.receiveShadow = true;
      to.add(mesh);
      return mesh;
    });
    const wheel = def.kind === 'valve';
    const halfWidth = wheel ? T.valve.rimRadius + 0.085 : 0.265;
    const halfHeight = wheel ? T.valve.rimRadius + 0.105 : 0.31;
    const rail = halfWidth - 0.04;
    if (art) { if (art.lamp) root.add(new THREE.Mesh(art.lamp, lamp)); if (art.fixed) drawn(art.fixed, root); }
    else {
      guard.add(mats.hullDark, at(cbox(2 * halfWidth, 2 * halfHeight, 0.14, 0.045), 0, 0, -0.045));
      guard.add(mats.steel, at(cyl(0.115, 0.085, 16), 0, 0, 0.065, Math.PI / 2));
      for (const x of [-rail, rail]) {
        guard.add(mats.hazard, at(cbox(0.064, 2 * halfHeight - 0.10, 0.095, 0.018), x, 0, 0.044));
        for (const y of [0.07 - halfHeight, halfHeight - 0.07]) guard.add(mats.steel, at(cyl(0.026, 0.025, 6), x, y, 0.098, Math.PI / 2));
      }
      guard.add(lamp, at(cbox(0.12, 0.032, 0.021, 0.007), 0, halfHeight - (wheel ? 0.04 : 0.063), 0.043));
    }
    guard.into(root);
    const pivot = new THREE.Group();
    pivot.position.z = PIVOT_OUT; pivot.rotation.z = def.kind === 'lever' ? LEVER_REST : 0;
    root.add(pivot);
    const handle = new Kit();
    let spinner: THREE.Group | undefined;
    const handleMeshes: THREE.Mesh[] = [];
    let pointer: Gear['pointer'];
    if (art) {
      handleMeshes.push(...drawn(art.turning, pivot));
      if (art.pointer) {
        const group = new THREE.Group(), { at: pin, from, to, parts } = art.pointer;
        group.position.set(...pin); root.add(group); drawn(parts, group);
        pointer = { group, from, to };
      }
    } else {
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
        if (crank) {
          handle.add(mats.steel, rod([0, 0, 0.028], [0, 0.248, 0.032], 0.021, 12), at(cyl(0.026, 0.02, 20), 0, 0.248, 0.032, Math.PI / 2));
          // Vertical grip on a free bearing. The throw rotates, the fist stays upright.
          spinner = new THREE.Group();
          spinner.position.set(0, 0.248, 0.105);
          pivot.add(spinner);
          const grip = new Kit();
          grip.add(mats.rubber, cyl(LEVER.radius, 2 * LEVER.half, 24));
          for (const y of [-1, 1]) {
            grip.add(mats.steel, at(cyl(LEVER.radius + 0.004, 0.008, 24), 0, y * (LEVER.half + 0.004), 0));
            grip.add(mats.steel, rod([0, y * (LEVER.half + 0.012), 0.012], [0, y * (LEVER.half + 0.012), -0.073], 0.009, 10));
          }
          grip.add(mats.steel, rod([0, -LEVER.half - 0.012, -0.073], [0, LEVER.half + 0.012, -0.073], 0.011, 12));
          handleMeshes.push(...grip.into(spinner));
        } else {
          for (const { mat, geometry } of leverArm()) handle.add(mats[mat], geometry);
        }
      }
    }
    handleMeshes.push(...handle.into(pivot));
    const rim = new THREE.ShaderMaterial({
      uniforms: { color: { value: RIM.clone() }, strength: { value: 0 } }, vertexShader: RIM_VERT, fragmentShader: RIM_FRAG,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    });
    const rims = handleMeshes.map((mesh) => {
      const overlay = new THREE.Mesh(mesh.geometry, rim);
      overlay.visible = false; overlay.renderOrder = 2; overlay.castShadow = overlay.receiveShadow = false; overlay.userData.noShadow = true;
      mesh.parent!.add(overlay);
      return overlay;
    });
    g.scene.add(root);
    root.updateMatrixWorld(true);
    if (def.inRoom) g.tagZone(root, root.localToWorld(new THREE.Vector3(0, 0, 0.5)));
    // The fixed guard is solid and keeps the actuator within its working envelope.
    const collider = g.physics.addStaticBox(root.localToWorld(new THREE.Vector3(0, 0, 0.01)), new THREE.Vector3(halfWidth, halfHeight, 0.08), root.quaternion);
    const volume = def.volume && {
      center: new THREE.Vector3(...def.volume.center), half: new THREE.Vector3(...def.volume.half),
      inverse: new THREE.Quaternion().setFromAxisAngle(UP, -def.volume.yaw),
    };
    this.gears.push({ def, pivot, spinner, pointer, lamp, rim, rims, glow: 0, collider, grip: root.localToWorld(new THREE.Vector3(0, 0.08, 0.24)), progress: 0, volume });
  }

  /** How well this control is focused from the eye along the aim, or -Infinity. Three ways in, best one wins:
   * - the aim cone at the grip (long range, the control's own `interaction` or the defaults);
   * - the near bubble: within reach, facing it in plan is enough, so standing over it and looking at the
   *   machine (not down at the handle) still works;
   * - the volume: the aim ray meets the console or panel the control belongs to.
   * None of them from behind the control's own face: no hand gets round to it from there, so E would do nothing.
   * The focused control is judged on looser limits, so focus holds steady at every edge. */
  private reach(gear: Gear, eye: THREE.Vector3, aim: THREE.Vector3) {
    const { def } = gear, I = T.interact, sticky = gear === this.focused ? 1 : 0;
    const front = (eye.x - def.pos[0]) * Math.sin(def.yaw) + (eye.z - def.pos[2]) * Math.cos(def.yaw);
    if (front < -I.stickyBehind * sticky) return -Infinity;
    const maxRange = (def.interaction?.range ?? T.climb.workRange) * (1 + (I.stickyRange - 1) * sticky);
    const delta = gear.grip.clone().sub(eye), range = delta.length();
    if (range < 0.001) return 1;
    delta.divideScalar(range);
    const align = aim.dot(delta);
    let rank = -Infinity;
    if (range <= maxRange && align >= (def.interaction?.aimDot ?? T.climb.workAimDot) - I.stickyDot * sticky) rank = align;
    if (range <= I.nearRange * (1 + (I.stickyRange - 1) * sticky)) {
      const flat = Math.hypot(delta.x, delta.z), aimFlat = Math.hypot(aim.x, aim.z);
      // Straight overhead there is no plan direction left to face; any heading over the handle counts.
      const facing = flat < 0.12 ? 1 : aimFlat < 1e-4 ? 0 : (aim.x * delta.x + aim.z * delta.z) / (flat * aimFlat);
      if (facing >= I.nearFacing - I.stickyDot * sticky) rank = Math.max(rank, 0.7 + 0.25 * facing);
    }
    // Sight must be clear: to the handle itself, or to where the aim enters the machine's volume.
    if (rank > -Infinity && this.game.physics.ray(eye, delta, range - 0.025, Q_WORLD, gear.collider)) rank = -Infinity;
    const v = gear.volume;
    if (v && rank < 0.9) {
      const enter = rayBox(eye.clone().sub(v.center).applyQuaternion(v.inverse), aim.clone().applyQuaternion(v.inverse), v.half);
      if (enter !== null && enter <= maxRange && (enter < 0.05 || !this.game.physics.ray(eye, aim, enter - 0.025, Q_WORLD, gear.collider))) rank = 0.9;
    }
    return rank === -Infinity ? rank : rank - range * 0.025 + 0.05 * sticky;
  }

  private target(eye: THREE.Vector3, aim: THREE.Vector3) {
    let best: Gear | null = null, score = 0;
    for (const gear of this.gears) {
      if (this.game.flags.has(gear.def.signal)) continue;
      const rank = this.reach(gear, eye, aim);
      if (rank > score) { best = gear; score = rank; }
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
    const focus = allowed ? this.target(p.eye(), p.forward()) : null;
    if (focus && (focus !== this.acquired || this.unfocused >= T.interact.acquireGap)) {
      audio.play('interact_focus');
      this.acquired = focus;
    }
    this.unfocused = focus ? 0 : this.unfocused + dt;
    this.focused = focus;
    const requested = held && this.focused !== this.rejected ? this.focused : null;
    let active = requested && p.eye().distanceTo(requested.grip) <= T.suit.contactRange ? requested : null;
    if (active && this.locks.has(active.def.signal)) {
      this.rejected = active;
      audio.play('door_locked', { pos: active.grip, volume: 0.55 });
      active = null;
    }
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
        gear.progress = Math.max(before, Math.min(1, before + dt / (def.seconds ?? seconds[def.kind])));
        const stroke = def.strokeSound;
        if (stroke && gear.progress > before && (grabbed || (before < stroke.accentAt && gear.progress >= stroke.accentAt))) {
          audio.play(stroke.cue, { pos: gear.grip });
        }
        if (gear.progress === 1) {
          g.emit(def.signal);
          if (g.flags.has(def.signal)) {
            audio.play(def.kind === 'valve' ? 'valve_stop' : 'gear_latch', { pos: gear.grip });
            if (gear.carried && gear.collider.isValid()) g.physics.world.removeCollider(gear.collider, false);
          } else {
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
      const lit = gear === this.focused && !committed ? 1 : 0;
      gear.glow += (lit - gear.glow) * (1 - Math.exp(-(lit ? T.interact.glowIn : T.interact.glowOut) * dt));
      this.pose(gear);
    }
    if (this.focused && g.flags.has(this.focused.def.signal)) this.focused = null;
  }

  private pose(gear: Gear) {
    const { def, progress } = gear;
    gear.pivot.rotation.z = (def.kind === 'lever' ? LEVER_REST : 0) + travel[def.kind] * (def.kind === 'valve' ? valveTurn(progress) : progress);
    if (gear.spinner) gear.spinner.rotation.z = -gear.pivot.rotation.z;
    if (gear.pointer) gear.pointer.group.rotation.z = THREE.MathUtils.lerp(gear.pointer.from, gear.pointer.to, def.kind === 'valve' ? valveTurn(progress) : progress);
    gear.lamp.emissive.copy(AMBER).lerp(GREEN, this.game.flags.has(def.signal) ? 1 : progress * 0.35);
    // Focused: the status lamp flares and the handle takes a breathing rim light, brightening as the stroke runs.
    const breathe = 0.78 + 0.22 * Math.sin(this.game.time.now * 7.5);
    gear.lamp.emissiveIntensity = 1.7 + gear.glow * (2.6 * breathe + 1.5 * progress);
    gear.rim.uniforms.strength!.value = gear.glow * (0.55 + 0.45 * breathe) * (1 + 0.6 * progress);
    (gear.rim.uniforms.color!.value as THREE.Color).copy(RIM).lerp(GREEN, progress * 0.6);
    for (const rim of gear.rims) rim.visible = gear.glow > 0.004;
  }

  reset() {
    this.last = null; this.rejected = null; this.focused = null; this.engaged = false; this.acquired = null; this.unfocused = Infinity;
    for (const gear of this.gears) {
      gear.glow = 0;
      gear.progress = this.game.flags.has(gear.def.signal) ? 1 : 0;
      this.pose(gear);
    }
  }
}
