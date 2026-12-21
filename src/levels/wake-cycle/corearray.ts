// HALCYON's core array over the atrium's well: hundreds of vital-sign panels orbiting her core, the closest thing she has
// to a face. The strike kills one bank. The surviving panels spin up coolant-blue through the purge and gutter
// when Bulwark Prime falls.
//
// It can also look at you (todo 4.c, HALCYON's first warning, STORY.md Part 7). As she says "You are the warmest thing
// aboard, Engineer. Warm things are easy to see.", the orbit slows to a stop and every panel turns on its servo to face
// you, the nearest first, a ripple across the array, the cool lavender warming toward a thermal amber, the core's spin
// winding down. It holds while she speaks and a beat after, then lets you go and the orbit picks up again. On a first
// play it is the jailer saying "I can see you"; on a replay the line means orbit. The array only ever shows the first.
//
// It braces too (the strike, STORY.md Part 7 beat 6): seconds before the impact every panel snaps round to face the
// thing coming in, flaring alarm red, so you see where it will land before it does. At the hit the bank facing it dies
// in a ragged flicker and the rest turn slowly back.
import * as THREE from 'three';
import { audio } from '../../audio';
import { T } from '../../tuning';
import type { Game } from '../../game/game';

const N = 260;
const IDLE = new THREE.Color(0xa9c7ff).multiplyScalar(0.85), PURGE = new THREE.Color(0x6fdbff).multiplyScalar(1.4), DIM = new THREE.Color(0x30406a);
const THERMAL = new THREE.Color(0xffa45c).multiplyScalar(0.9), ALARM = new THREE.Color(0xff3a26).multiplyScalar(1.5);
/** minimum-jerk ease: how a servo (or a head) turns */
const mj = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (10 - 15 * t + 6 * t * t); };

/** where the panels look (world space), how fast they turn and what colour they take while they look */
interface Gaze { t: number; release: number; delay: Float32Array; holding: () => boolean; heldFor: number; at: () => THREE.Vector3; tint: THREE.Color; turn: number; ripple: number; minHold: number }

export class CoreArray {
  readonly group = new THREE.Group();
  private standbyAge = -1;
  private inst: InstancedMesh;
  private mat: THREE.MeshBasicMaterial;
  private core: THREE.Mesh<THREE.IcosahedronGeometry, THREE.MeshStandardMaterial>;
  private column: THREE.MeshBasicMaterial;
  private pos: THREE.Vector3[] = [];
  private rest: THREE.Quaternion[] = [];
  private gaze: Gaze | null = null;
  private failed: { index: number; at: number }[] = [];
  private strikeAge = Infinity;
  private orbit = 0.08;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private look = new THREE.Matrix4(); private eye = new THREE.Vector3();
  private one = new THREE.Vector3(1, 1, 1); private up = new THREE.Vector3(0, 1, 0); private col = new THREE.Color();
  private panelColor = new THREE.Color();

  constructor(private g: Game, centre: THREE.Vector3) {
    const grp = this.group; grp.position.copy(centre);
    // each panel: a faint vitals trace in a frame
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(169,199,255,0.12)'; x.fillRect(0, 0, 128, 64); x.strokeStyle = 'rgba(200,220,255,0.9)'; x.lineWidth = 3;
    x.beginPath(); for (let i = 0; i <= 128; i += 4) { const y = 34 + (i > 50 && i < 62 ? (i % 8 ? -24 : 18) : Math.sin(i * 0.3) * 2); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke();
    x.strokeRect(2, 2, 124, 60);
    const tex = new THREE.CanvasTexture(c);
    this.mat = new THREE.MeshBasicMaterial({ map: tex, color: IDLE.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.45), this.mat, N);
    for (let i = 0; i < N; i++) {
      const ring = i % 5, a = (i / N) * Math.PI * 2 * 7 + ring, r = 2.5 + ring * 1.1, y = Math.sin(i * 1.7) * 2.4;
      this.pos.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      this.rest.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0))); // facing out from the core
      this.m.compose(this.pos[i]!, this.rest[i]!, this.one); this.inst.setMatrixAt(i, this.m);
      this.inst.setColorAt(i, this.panelColor.setScalar(1));
    }
    grp.add(this.inst);
    this.column = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6f8fff).multiplyScalar(0.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const column = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 13, 32, 1, true), this.column);
    column.position.y = -1.5; grp.add(column);
    this.core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xa9c7ff, emissiveIntensity: 1.5, toneMapped: false, wireframe: true }));
    grp.add(this.core);
    g.scene.add(grp);
  }

  /** is it looking at you (or still turning away)? */
  get looking() { return this.gaze !== null; }
  get failedPanels() { return this.failed.length; }
  get dim() { return this.standbyAge >= 0; }

  /** The purge bus drops; the remaining bank falls back to standby while the struck bank stays dark. */
  standby() {
    if (this.dim) return;
    this.standbyAge = 0;
    this.gaze = null;
    this.restPanels();
  }

  loseBank(origin: THREE.Vector3) {
    if (this.failed.length) return;
    const incoming = this.group.worldToLocal(origin.clone());
    const bearing = Math.atan2(incoming.z, incoming.x);
    // A tripped bank has a coherent edge across the rings, with stragglers on neighbouring buses.
    this.failed = this.pos.map((p, index) => ({
      index, score: Math.cos(Math.atan2(p.z, p.x) - bearing) + Math.sin(index * 2.39) * 0.14 - p.y * 0.055,
    })).sort((a, b) => b.score - a.score).slice(0, Math.round(N / 3))
      .map(({ index }, order) => ({ index, at: 0.06 + order / (N / 3) * 0.67 }));
    this.strikeAge = 0;
    // braced toward the hit, the survivors turn slowly back; otherwise the array is simply knocked off its orbit
    if (this.gaze && this.gaze.release < 0) this.gaze.release = 0;
    else { this.gaze = null; this.restPanels(); }
    this.orbit = -0.24;
  }

  /**
   * HALCYON looks at you: every panel turns to face your eyes, nearest first. It holds while `holding()` is true (her
   * line is playing), at least T.coreGaze.minHold, and a beat after; then it turns away and the orbit resumes.
   */
  lookAtYou(holding: () => boolean) {
    const G = T.coreGaze;
    this.turnTo(() => this.eye.copy(this.g.camera.position), holding, THERMAL, G.turnFor, G.ripple, G.minHold);
    audio.play('core_gaze', { pos: this.group.position, volume: G.volume });
  }

  /** Something is coming: every panel snaps round to face `origin` (world), alarm red, until the hit (loseBank). */
  brace(origin: THREE.Vector3) {
    const B = T.coreBrace, at = origin.clone();
    this.turnTo(() => at, () => this.failed.length === 0, ALARM, B.turnFor, B.ripple, 0);
    audio.play('core_gaze', { pos: this.group.position, volume: B.volume, pitch: 0.72 });
  }

  private turnTo(at: () => THREE.Vector3, holding: () => boolean, tint: THREE.Color, turn: number, ripple: number, minHold: number) {
    const target = this.group.worldToLocal(at().clone()), d = this.pos.map((p) => p.distanceTo(target));
    const lo = Math.min(...d), hi = Math.max(...d), delay = new Float32Array(N);
    for (let i = 0; i < N; i++) delay[i] = ripple * (d[i]! - lo) / Math.max(1e-3, hi - lo);
    this.gaze = { t: 0, release: -1, delay, holding, heldFor: 0, at, tint, turn, ripple, minHold };
  }

  update(dt: number, purge: boolean) {
    const G = T.coreGaze, gz = this.gaze;
    if (this.strikeAge < 1.8) {
      this.strikeAge += dt;
      for (const { index, at } of this.failed) {
        // each panel on the dead bank flares, gutters two or three times on the collapsing bus, and goes out for good
        const age = this.strikeAge - at, s = Math.sin(index * 12.9898) * 43758.5453, seed = s - Math.floor(s);
        const gutter = age > 0.1 && age < 0.55 + seed * 0.45 && Math.sin(age * (38 + seed * 30) + seed * 6) > 0.35 ? 0.55 + seed * 0.5 : 0;
        const flash = age < 0 ? 1 : age < 0.095 ? 2.4 * (1 - age / 0.095) : gutter;
        this.inst.setColorAt(index, this.panelColor.setScalar(flash));
      }
      this.inst.instanceColor!.needsUpdate = true;
    }
    // how much of the array is looking at you, 0..1 (drives the orbit, the colour, the core)
    let w = 0;
    if (gz) {
      gz.t += dt;
      if (gz.release < 0) {
        gz.heldFor = gz.holding() || gz.t < gz.minHold ? 0 : gz.heldFor + dt;
        if (gz.heldFor >= G.hold) { gz.release = 0; audio.play('core_gaze', { pos: this.group.position, volume: G.volume * 0.55, pitch: 1.18 }); }
        w = mj(gz.t / (gz.turn + gz.ripple));
      } else {
        gz.release += dt;
        w = 1 - mj(gz.release / (G.releaseFor + G.ripple));
      }
      this.turnPanels(gz);
      if (gz.release >= G.releaseFor + G.ripple) { this.gaze = null; this.restPanels(); w = 0; }
    }
    this.orbit = THREE.MathUtils.lerp(this.orbit, this.dim ? 0.035 : purge ? 0.47 : 0.08, 1 - Math.exp(-dt * 1.35));
    this.group.rotation.y += dt * this.orbit * (1 - w);
    this.core.rotation.x += dt * 0.5 * (1 - 0.85 * w);
    const target = this.col.copy(this.dim ? DIM : purge ? PURGE : IDLE);
    if (!this.dim && !purge && gz) target.lerp(gz.tint, (gz.tint === ALARM ? 1 : G.warm) * w);
    target.multiplyScalar(this.failed.length ? 0.34 + this.g.mains * 0.66 : 1);
    if (this.dim) {
      this.standbyAge += dt;
      const age = this.standbyAge;
      // A brief dropout and restrike, then a low, irregular ripple on the surviving emergency supply.
      const restrike = Math.exp(-((age - 0.34) ** 2) / 0.012);
      target.multiplyScalar(0.72 + 0.13 * Math.sin(age * 17) * Math.sin(age * 2.1) + 2.6 * restrike);
    }
    this.mat.color.lerp(target, Math.min(1, dt * (this.dim ? 13 : w > 0 ? 4 : 2)));
    if (this.failed.length) {
      this.core.material.emissive.copy(this.mat.color);
      this.column.opacity = THREE.MathUtils.lerp(this.column.opacity, this.dim ? 0.18 : 0.43, Math.min(1, dt * 3));
    }
  }

  private turnPanels(gz: Gaze) {
    const G = T.coreGaze, eye = this.group.worldToLocal(this.eye.copy(gz.at()));
    for (let i = 0; i < N; i++) {
      const on = mj((gz.t - gz.delay[i]!) / gz.turn), off = gz.release < 0 ? 0 : mj((gz.release - gz.delay[i]! * 0.6) / G.releaseFor);
      const k = on * (1 - off), p = this.pos[i]!;
      // a plane faces +z: lookAt(eye, p) points its +z from the panel toward you
      this.look.lookAt(eye, p, this.up); this.q.setFromRotationMatrix(this.look);
      this.q.slerpQuaternions(this.rest[i]!, this.q, k);
      this.m.compose(p, this.q, this.one); this.inst.setMatrixAt(i, this.m);
    }
    this.inst.instanceMatrix.needsUpdate = true;
  }

  private restPanels() {
    for (let i = 0; i < N; i++) { this.m.compose(this.pos[i]!, this.rest[i]!, this.one); this.inst.setMatrixAt(i, this.m); }
    this.inst.instanceMatrix.needsUpdate = true;
  }
}

type InstancedMesh = THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
