// THE STRIKE: a reusable Director event. Something hits the hull from outside at `origin`; the pre-split hull pieces
// over `breach` (an xz polygon at height breachY) blow out; the room decompresses toward the hole for `duration`
// seconds, then breach curtains inflate and seal it. The level supplies the pieces and the moment; this file does the
// rest: the lurch (camera roll and the station's tilt), hanging lights swinging, alarms, the pull on the player (a
// Thruster Dash outruns it), loose debris and small robots dragged up and out, the audio (a roaring rush, the near-
// silence of thin air, sound coming back as the curtains seal). Uses game time throughout (`after`, dt).
import * as THREE from 'three';
import type { Game, Lamp } from './game';
import type { Enemy } from './enemies';
import { audio } from '../audio';
import { Q_WORLD } from './physics';
import { T } from '../tuning';

export interface StrikeOpts {
  /** where it hit, outside the hull */
  origin: THREE.Vector3;
  /** the hole: an xz polygon, at height breachY */
  breach: [number, number][];
  breachY: number;
  /** the hull surface over the hole, if it isn't flat (the curtains follow it) */
  surface?: (x: number, z: number) => number;
  /** peak pull on the player at the hole's foot, m/s (walking speed is 11: above that you need to dash) */
  force: number;
  /** seconds from the hole opening to the curtains sealing it */
  duration: number;
  /** hull pieces over the hole that blow out (left in the scene until they're far away, then removed) */
  fragments?: THREE.Object3D[];
  /** how far from the hole the pull and the swinging lamps reach */
  reach?: number;
  /** enemies at most this size get dragged out (bosses never) */
  dragRadius?: number;
  onImpact?(): void;
  /** the hole is open: air is going */
  onBreach?(): void;
  onSealed?(): void;
  /** after the sealing settles: sound is back */
  onDone?(): void;
}

/** when the level's strike may fire: not before minS after the trigger (ignition), and not before the boss has been
 *  fought for minEngaged; then as soon as the boss is down to frac, or at maxS regardless */
export const STRIKE_TIMING = { minS: 120, maxS: 180, minEngaged: 35, frac: 0.62 };
export function strikeDue(o: { since: number; engaged: number; bossFrac: number }, t = STRIKE_TIMING) {
  if (o.since < t.minS || o.engaged < t.minEngaged) return false;
  return o.bossFrac <= t.frac || o.since >= t.maxS;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _v = new THREE.Vector3();

/** is (x, z) inside the polygon? */
export function inPoly(poly: [number, number][], x: number, z: number) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!, [xj, zj] = poly[j]!;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

interface Frag { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; t: number }
interface Chunk { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; lift: number }
interface Swing { lamp: Lamp; dir0: THREE.Vector3; q0: THREE.Quaternion; len: number; a: number; av: number; b: number; bv: number }

export class Strike {
  t = 0; active = true;
  /** 0..1: how strongly the room is venting now */
  pull = 0;
  centre: THREE.Vector3;
  private frags: Frag[] = []; private chunks: Chunk[] = []; private swings: Swing[] = [];
  private roll = 0; private rollV = 0; private alarmT = 0; private curtains: THREE.Mesh[] = []; private curtainK = 0;
  private sealed = false; private dragged = new Set<Enemy>();
  constructor(private g: Game, private o: StrikeOpts) {
    const n = o.breach.length;
    this.centre = new THREE.Vector3(o.breach.reduce((s, p) => s + p[0], 0) / n, o.breachY, o.breach.reduce((s, p) => s + p[1], 0) / n);
  }

  /** the hit */
  start() {
    const g = this.g, o = this.o, reach = o.reach ?? 45;
    audio.play('strike_impact'); audio.duck(-4, 1.2);
    g.stationHeat.add(T.heat.strike, 'strike'); // the impact flash and a compartment venting its warm air
    g.fx.addTrauma(1); g.hitstop(0.08); g.fx.fovPunch = 8;
    // the station lurches: the view kicks over and rocks back on a slow spring
    const side = Math.sign((o.origin.x - g.player.pos.x) * Math.cos(g.player.yaw) - (o.origin.z - g.player.pos.z) * Math.sin(g.player.yaw)) || 1;
    this.rollV = -side * 0.55;
    g.fx.flash(this.centre, 0xfff2e0, 400, 60, 0.25);
    // hanging lights near the hole start swinging
    for (const l of g.lamps) {
      if (!l.beam || !l.def.spot || l.pos.distanceTo(this.centre) > reach) continue;
      const dir0 = new THREE.Vector3(...l.def.spot.dir).normalize();
      this.swings.push({ lamp: l, dir0, q0: l.beam.quaternion.clone(), len: l.def.spot.len, a: 0, av: rnd(0.5, 0.9) * side, b: 0, bv: rnd(-0.4, 0.4) });
    }
    o.onImpact?.();
    g.after(0.35, () => this.open());
  }
  /** the hull pieces go and the air goes after them */
  private open() {
    const g = this.g, o = this.o;
    audio.play('decompress_rush', { pos: this.centre, volume: 1.2 }); audio.play('door_burst', { pos: this.centre });
    g.fx.addTrauma(0.6);
    for (const f of o.fragments ?? []) {
      const p = f.getWorldPosition(new THREE.Vector3());
      const out = p.clone().sub(o.origin).setY(0).normalize().multiplyScalar(rnd(3, 9)).add(_v.set(0, rnd(14, 26), 0));
      this.frags.push({ o: f, v: out, w: new THREE.Vector3(rnd(-1.5, 1.5), rnd(-1.5, 1.5), rnd(-1.5, 1.5)), t: 0 });
    }
    // loose stuff on the floor: plates, cable offcuts, sheet; they skid toward the hole and are gone
    const mat = (g.mats['steel'] ?? new THREE.MeshStandardMaterial({ color: 0x777777 })) as THREE.Material;
    const reach = o.reach ?? 45;
    for (let i = 0; i < 40; i++) {
      const a = rnd(0, Math.PI * 2), r = rnd(6, reach * 0.7);
      const p = new THREE.Vector3(this.centre.x + Math.cos(a) * r, 0, this.centre.z + Math.sin(a) * r);
      const h = g.physics.ray(p.clone().setY(1.5), new THREE.Vector3(0, -1, 0), 4, Q_WORLD); if (!h) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(rnd(0.1, 0.6), rnd(0.02, 0.1), rnd(0.1, 0.5)), mat);
      m.position.copy(h.point).add(_v.set(0, 0.05, 0)); m.castShadow = true; g.scene.add(m); g.tagZone(m, m.position);
      this.chunks.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), lift: 0 });
    }
    this.pull = 1;
    o.onBreach?.();
    g.after(Math.min(2.2, o.duration * 0.4), () => audio.setVacuum(1, 2.2));
    g.after(o.duration, () => this.seal());
  }
  /** the breach curtains inflate across the hole */
  private seal() {
    const g = this.g, o = this.o;
    this.sealed = true;
    audio.play('curtain_inflate', { pos: this.centre, volume: 1.4 });
    // the curtain: a membrane over the polygon, bellied a little inward, unfolding from its edges
    const n = o.breach.length, pos: number[] = [], c = this.centre;
    for (let i = 0; i < n; i++) {
      const [ax, az] = o.breach[i]!, [bx, bz] = o.breach[(i + 1) % n]!;
      // each edge sector, subdivided so the belly can sag
      const S = 6;
      for (let s = 0; s < S; s++) for (let r = 0; r < S; r++) {
        const pt = (u: number, v: number) => { const ex = ax + (bx - ax) * u, ez = az + (bz - az) * u; const x = c.x + (ex - c.x) * v, z = c.z + (ez - c.z) * v; return [x, (o.surface ? o.surface(x, z) - 0.8 : o.breachY) - 1.6 * (1 - v * v), z]; };
        const u0 = s / S, u1 = (s + 1) / S, v0 = r / S, v1 = (r + 1) / S;
        const p00 = pt(u0, v0), p10 = pt(u1, v0), p01 = pt(u0, v1), p11 = pt(u1, v1);
        pos.push(...p00, ...p01, ...p11, ...p00, ...p11, ...p10);
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    geo.translate(-c.x, -o.breachY, -c.z);
    const mat = new THREE.MeshStandardMaterial({ color: 0xd8c890, emissive: 0x403520, emissiveIntensity: 0.6, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(geo, mat); m.position.set(c.x, o.breachY, c.z); m.scale.setScalar(0.01); m.userData.noDebris = true; m.renderOrder = 4;
    g.scene.add(m); g.tagZone(m, c); this.curtains.push(m);
    // a second, inner skin a beat later (the curtains double up)
    const m2 = m.clone(); m2.material = mat.clone(); (m2.material as THREE.MeshStandardMaterial).opacity = 0.3; m2.position.y -= 0.5; g.scene.add(m2); g.tagZone(m2, c); this.curtains.push(m2);
    g.after(1.2, () => { audio.setVacuum(0, 2.5); this.pull = 0; o.onSealed?.(); });
    g.after(4, () => { o.onDone?.(); });
  }

  update(dt: number) {
    if (!this.active) return;
    const g = this.g, o = this.o, pl = g.player, reach = o.reach ?? 45;
    this.t += dt;
    // the lurch: a slow spring on the camera's roll
    this.rollV += (-this.roll * 3.2 - this.rollV * 1.1) * dt; this.roll += this.rollV * dt;
    pl.worldRoll = this.roll * 0.22;
    for (const s of this.swings) {
      s.av += (-s.a * 2.4 - s.av * 0.18) * dt; s.a += s.av * dt; s.bv += (-s.b * 2.0 - s.bv * 0.2) * dt; s.b += s.bv * dt;
      if (this.pull > 0) { s.av += dt * 0.4 * Math.sin(this.t * 3 + s.len); }
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.b * 0.5, 0, s.a * 0.5));
      const dir = s.dir0.clone().applyQuaternion(q);
      const l = s.lamp; l.beam!.quaternion.copy(q).multiply(s.q0); l.beam!.position.copy(l.pos).addScaledVector(dir, s.len / 2);
      l.motes?.position.copy(l.beam!.position).addScaledVector(dir, -s.len / 2).sub(l.pos);
      l.def.spot!.dir = [dir.x, dir.y, dir.z];
    }
    // alarms until it has settled
    this.alarmT -= dt; if (this.alarmT <= 0 && this.t < o.duration + 8) { this.alarmT = 1.6; audio.play('hull_alarm', { pos: pl.eye().add(_v.set(0, 6, 0)) }); }
    // the hull pieces tumble out
    for (const f of this.frags) {
      f.t += dt; f.v.y -= dt * 2; f.o.position.addScaledVector(f.v, dt);
      f.o.rotation.x += f.w.x * dt; f.o.rotation.y += f.w.y * dt; f.o.rotation.z += f.w.z * dt;
      if (f.t > 6) f.o.removeFromParent();
    }
    this.frags = this.frags.filter((f) => f.t <= 6);
    // the pull: toward the foot of the hole, then up it
    const k = this.pull * Math.min(1, (this.t - 0.35) * 2) * (this.sealed ? Math.max(0, 1 - (this.t - o.duration - 0.35)) : 1);
    if (k > 0) {
      const to = _v.set(this.centre.x - pl.pos.x, 0, this.centre.z - pl.pos.z), d = to.length();
      const fall = THREE.MathUtils.clamp(1 - (d - 4) / reach, 0.15, 1);
      pl.wind.copy(to.normalize()).multiplyScalar(o.force * fall * k);
      if (d < 5) pl.wind.y = 4 * k; // under the hole your feet leave the deck
      // grit and air streaming to the hole: fast streaks, and a thin haze far from you
      for (let i = 0; i < 10; i++) {
        const a = rnd(0, Math.PI * 2), r = rnd(3, reach * 0.6);
        const p = new THREE.Vector3(this.centre.x + Math.cos(a) * r, rnd(0.2, 6), this.centre.z + Math.sin(a) * r);
        const v = this.centre.clone().sub(p).normalize().multiplyScalar(rnd(16, 30) * k);
        const c = rnd(0.18, 0.35); g.fx.sparks.spawn(p, v, new THREE.Color(c, c * 1.04, c * 1.1), rnd(0.3, 0.7), -100);
      }
      if (Math.random() < dt * 14) {
        const a = rnd(0, Math.PI * 2), r = rnd(8, reach * 0.6), p = new THREE.Vector3(this.centre.x + Math.cos(a) * r, rnd(0.5, 4), this.centre.z + Math.sin(a) * r);
        if (p.distanceTo(pl.pos) > 7) g.fx.smoke.spawn(p, this.centre.clone().sub(p).normalize().multiplyScalar(rnd(8, 14)), new THREE.Color(0.5, 0.52, 0.55), rnd(1.5, 3), rnd(1.5, 2.5), 0, 0.5, 1.2, 0.07);
      }
      if (Math.random() < dt * 20) g.fx.smoke.spawn(this.centre.clone().add(_v.set(rnd(-4, 4), -rnd(2, 6), rnd(-4, 4))), _v.set(0, 24, 0), new THREE.Color(0.8, 0.85, 0.9), rnd(2, 4), rnd(0.6, 1), 0, 2, 2, 0.12);
      // small robots skid and are pulled out
      for (const e of g.enemies) {
        if (e.dead || e.boss || e.radius > (o.dragRadius ?? 0.9)) continue;
        const ed = _v.set(this.centre.x - e.pos.x, 0, this.centre.z - e.pos.z); const dd = ed.length();
        if (dd > reach) continue;
        this.dragged.add(e);
        const f = o.force * THREE.MathUtils.clamp(1 - (dd - 4) / reach, 0.15, 1) * k * 1.3;
        e.move(ed.normalize().multiplyScalar(f * dt).add(new THREE.Vector3(0, dd < 6 ? 6 * dt : 0, 0)));
        e.root.position.copy(e.pos); e.root.rotation.z = Math.sin(this.t * 9 + dd) * 0.3;
        if (dd < 4.5 || e.pos.y > o.breachY - 10) g.ventEnemy(e, new THREE.Vector3(0, 1, 0));
      }
    } else pl.wind.set(0, 0, 0);
    // loose debris
    for (const c of this.chunks) {
      if (!c.m.parent) continue;
      const to = new THREE.Vector3(this.centre.x - c.m.position.x, 0, this.centre.z - c.m.position.z), d = to.length();
      if (k > 0) { c.v.addScaledVector(to.normalize(), dt * 30 * k * THREE.MathUtils.clamp(1 - d / reach, 0.2, 1)); if (d < 6) c.lift += dt * 30; }
      c.v.y = c.lift; c.v.multiplyScalar(Math.max(0, 1 - dt * (k > 0 ? 0.8 : 6)));
      c.m.position.addScaledVector(c.v, dt);
      if (c.v.lengthSq() > 1) { c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt; }
      if (c.m.position.y > o.breachY + 3 || (this.sealed && c.m.position.y > o.breachY - 3)) c.m.removeFromParent();
    }
    // the curtains unfold and snap taut, then breathe with the pressure
    if (this.curtains.length) {
      this.curtainK = Math.min(1, this.curtainK + dt * 1.4);
      const e = 1 - Math.pow(1 - this.curtainK, 3), wob = Math.sin(this.t * 7) * 0.04 * (1 - this.curtainK);
      this.curtains.forEach((m, i) => { const kk = Math.max(0.01, Math.min(1, e * 1.08 - i * 0.12)); m.scale.set(kk, kk * (1 + wob), kk); });
    }
    if (this.t > o.duration + 12) { this.active = false; pl.worldRoll = 0; pl.wind.set(0, 0, 0); }
  }
  /** respawn: leave the hole sealed, put the room right */
  clear() {
    const pl = this.g.player; pl.wind.set(0, 0, 0); pl.worldRoll = 0;
    for (const f of this.frags) f.o.removeFromParent();
    for (const c of this.chunks) c.m.removeFromParent();
    this.frags = []; this.chunks = []; this.pull = 0;
    audio.setVacuum(0, 0.3);
  }
}
