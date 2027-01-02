import * as THREE from 'three';
import { Enemy, type DamageInfo } from './enemies';
import type { Game } from './game';
import { Q_ROBOT_WAY, Q_WORLD } from './physics';
import { GroundMark } from './ground-mark';
import { buildAttendant } from '../render/robots-habitation';
import { audio } from '../audio';
import { T } from '../tuning';

const K = T.attendant, down = new THREE.Vector3(0, -1, 0);

// Distances along the rail, in metres. The seam of a loop is just another corner.
class Rail {
  segments: { line: THREE.Line3; start: number; length: number }[] = [];
  length = 0;
  loop: boolean;
  constructor(readonly points: THREE.Vector3[]) {
    this.loop = points.length > 1 && points[0].equals(points[points.length - 1]);
    for (let i = 1; i < points.length; i++) {
      const line = new THREE.Line3(points[i-1], points[i]), length = line.distance();
      if (!length) continue;
      this.segments.push({ line, start: this.length, length });
      this.length += length;
    }
  }
  nearest(p: THREE.Vector3) {
    let best = Infinity, at = 0;
    const q = new THREE.Vector3();
    for (const { line, start } of this.segments) {
      line.closestPointToPoint(p, true, q);
      const d = q.distanceToSquared(p);
      if (d < best) { at = start + line.start.distanceTo(q); best = d; }
    }
    return at;
  }
  point(at: number) {
    const q = this.points[0].clone();
    for (const { line, start, length } of this.segments) {
      if (at <= start + length) return line.at((at - start) / length, q);
    }
    return q;
  }
  advance(at: number, target: number, step: number) {
    let delta = target - at;
    if (this.loop && Math.abs(delta) > this.length / 2) delta -= Math.sign(delta) * this.length;
    const next = at + THREE.MathUtils.clamp(delta, -step, step);
    return this.loop && this.length ? THREE.MathUtils.euclideanModulo(next, this.length) : next;
  }
}

export class Attendant extends Enemy {
  type = 'attendant' as const; radius = 0.42; halfH = 0.3; centerY = 0.72;
  chasePoint?: (from: THREE.Vector3) => THREE.Vector3 | null;
  mode: 'ride' | 'tell' | 'fall' | 'stunned' | 'walk' | 'swipe' | 'climb' = 'walk';
  private rig = buildAttendant(this.root, this.rm);
  private track?: Rail;
  private at = 0;
  private elapsed = 0; private floorTime = 0; private quiet = 0;
  private disrupted = false; private hits = 0; private cuts = 0;
  private floor = new THREE.Vector3();
  private origin = new THREE.Vector3();
  private mark: GroundMark;
  private cable = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1, 6),
    new THREE.MeshStandardMaterial({ color: 0x939ba1, metalness: 0.5 }));
  private cone = new THREE.Mesh(new THREE.ConeGeometry(K.radius, 1, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff7524, transparent: true, opacity: 0.15, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  constructor(g: Game) {
    super(g, K.hp); this.cooldown = 0;
    this.mark = new GroundMark(g.physics, g.scene, K.radius); this.mark.hide();
    this.cable.visible = false; this.cable.userData.noShadow = true; g.scene.add(this.cable);
    this.cone.userData.noShadow = true; this.cone.visible = false; g.scene.add(this.cone);
    this.rig.pose(0, 0, 0, 0, 0);
  }
  get rail() { return this.track?.points; }
  set rail(points: THREE.Vector3[] | undefined) {
    this.track = points?.length ? new Rail(points) : undefined;
    if (this.track) {
      this.at = this.track.nearest(this.chest);
      this.warp(this.berth());
      this.mode = 'ride'; this.rig.pose(1, 0, 0, 0, 0);
    } else if (this.mode === 'ride' || this.mode === 'tell' || this.mode === 'climb') this.drop(true);
  }
  private berth() {
    const p = this.track!.point(this.at);
    p.y -= K.hang + this.centerY;
    return p;
  }
  private place(p: THREE.Vector3) {
    this.pos.copy(p);
    this.body.setNextKinematicTranslation(this.chest);
  }
  private cancel() {
    this.cable.visible = false; this.releaseToken(); this.mark.hide(); this.cone.visible = false;
    this.elapsed = 0; this.vel.setScalar(0);
  }
  onWarp() { this.cancel(); this.mode = 'walk'; this.floorTime = 0; this.cooldown = 0; this.rig.pose(0, 0, 0, 0, 0); }
  standDown() {
    if (this.mode === 'tell') this.mode = 'ride';
    if (this.mode === 'swipe') this.mode = 'walk';
    if (this.mode === 'climb' || this.mode === 'fall') this.drop(true);
    this.cancel();
    this.rig.pose(+(this.mode === 'ride'), 0, 0, 0, 0);
  }
  update(dt: number, ceasefire = false) {
    if ((ceasefire || this.hold || this.stowed || this.suspended) && (this.token || this.mode === 'climb')) this.standDown();
    super.update(dt, ceasefire || this.hold);
  }
  destroy() {
    this.cable.removeFromParent(); this.cable.geometry.dispose(); this.cable.material.dispose();
    this.mark.dispose(); this.cone.removeFromParent(); this.cone.geometry.dispose(); this.cone.material.dispose();
    super.destroy();
  }
  onFreeze() { this.drop(true); }
  protected sink(dt: number) { if (this.mode === 'fall') this.fall(dt); else super.sink(dt); }
  modifyDamage(d: DamageInfo) {
    this.quiet = 0;
    if (this.mode === 'climb' || (this.mode === 'tell' && (this.hits += d.amount) >= K.interrupt)) this.drop(true);
    return d.amount;
  }
  private drop(stunned: boolean) {
    if (stunned) this.cancel();
    this.cone.visible = false; this.mode = 'fall'; this.elapsed = 0;
    this.disrupted = stunned; this.vel.setScalar(0);
  }
  private ride(dt: number) {
    const rail = this.track!, pl = this.g.player.pos;
    const next = rail.advance(this.at, rail.nearest(pl), dt * K.ride);
    // A player out of reach of the rail still draws it down at the nearest stop.
    const stopped = Math.abs(this.at - next) < 1e-5;
    this.at = next; this.place(this.berth());
    this.faceToward(pl, 9, dt);
    if (Math.hypot(pl.x - this.pos.x, pl.z - this.pos.z) > K.near && !(stopped && this.hunting)) return;
    const hit = this.g.physics.ray(this.chest, down, 45, Q_WORLD);
    if (!hit || hit.dist < this.centerY || !this.wantToken()) return;
    this.floor.copy(hit.point); this.mode = 'tell'; this.elapsed = this.hits = 0;
    this.mark.aim(K.radius);
    this.cone.position.lerpVectors(this.floor, this.chest, 0.5); this.cone.scale.y = hit.dist;
    this.cone.visible = true;
    audio.play('wasp_charge', { follow: this.mid, pitch: 0.85 });
  }
  private fall(dt: number) {
    this.vel.y -= K.gravity * dt;
    const { grounded } = this.move(this.vel.clone().multiplyScalar(dt));
    if (!grounded) return;
    const pl = this.g.player;
    const above = this.pos.y - pl.pos.y;
    if (!this.disrupted && Math.abs(above) < 2 && Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) <= K.radius
        && this.canSee()) pl.damage(K.damage, this.chest);
    audio.play('land_heavy', { follow: this.mid });
    this.g.fx.sparkBurst(this.pos, down.clone().negate(), 22, 0xffb760, 6);
    this.cancel(); this.floorTime = 0; this.cooldown = K.swipe;
    this.mode = this.disrupted ? 'stunned' : 'walk';
  }
  private startClimb() {
    if (!this.track || this.floorTime < K.floor || this.quiet < K.quiet) return false;
    this.at = this.track.nearest(this.chest);
    const to = this.berth(), center = to.clone().setY(to.y + this.centerY);
    if (to.y < this.pos.y + 0.5 || Math.hypot(to.x - this.pos.x, to.z - this.pos.z) > K.returnRange ||
        !this.g.physics.ballClear(this.chest, center, this.radius, Q_ROBOT_WAY)) return false;
    this.origin.copy(this.pos); this.mode = 'climb'; this.elapsed = 0;
    audio.play('impact_metal', { follow: this.mid, pitch: 1.8 });
    return true;
  }
  private walk(dt: number) {
    const pl = this.g.player.pos;
    if (this.startClimb()) return;
    const goal = this.chasePoint ? this.chasePoint(this.pos) : pl;
    const dir = goal ? goal.clone().sub(this.pos).setY(0) : new THREE.Vector3();
    const near = this.pos.distanceTo(pl) <= K.reach && this.canSee();
    if (near && this.cooldown <= 0 && this.wantToken()) {
      this.mode = 'swipe'; this.elapsed = this.cuts = 0;
      audio.play('impact_metal', { follow: this.mid, pitch: 2 });
    }
    if (goal) this.faceToward(goal, 14, dt);
    const speed = near ? 0 : K.walk * Math.min(1, dir.length() / 0.85);
    this.vel.lerp(dir.normalize().multiplyScalar(speed), Math.min(1, dt * 10));
    // If the player caught the drop on their helmet, roll off instead of balancing there.
    if (this.pos.y > pl.y + 1.3 && Math.hypot(this.pos.x - pl.x, this.pos.z - pl.z) < 0.9) this.vel.copy(this.forward()).multiplyScalar(-4);
    this.move(this.vel.clone().multiplyScalar(dt).setY(-8 * dt));
  }
  think(dt: number) {
    const pl = this.g.player, start = this.pos.clone(), yaw = this.yaw;
    this.elapsed += dt; this.cooldown -= dt; this.quiet += dt;
    if (this.mode === 'walk' || this.mode === 'swipe' || this.mode === 'stunned') this.floorTime += dt;
    let left = 0, right = 0;
    switch (this.mode) {
      case 'ride': if (this.alerted) this.ride(dt); break;
      case 'tell':
        this.cone.material.opacity = 0.09 + 0.12 * this.elapsed / K.tell;
        if (this.elapsed >= K.tell) this.drop(false);
        break;
      case 'fall': this.fall(dt); break;
      case 'stunned':
        this.move(new THREE.Vector3(0, -8 * dt, 0));
        if (this.elapsed >= K.stun) { this.mode = 'walk'; this.elapsed = 0; }
        break;
      case 'walk':
        if (this.alerted) this.walk(dt);
        else this.move(new THREE.Vector3(0, -8 * dt, 0));
        break;
      case 'swipe': {
        this.faceToward(pl.pos, 14, dt);
        const t = this.elapsed / K.swipe;
        const swing = (x: number) => Math.max(0, 1 - Math.abs(x - 0.65) / 0.35);
        left = swing(t); right = swing(t - 1);
        if (this.cuts < 2 && t >= this.cuts + 0.65) {
          this.cuts++;
          audio.play('wrench_swing', { follow: this.mid, pitch: 1.5 });
          if (this.pos.distanceTo(pl.pos) <= K.reach && this.canSee() &&
            pl.pos.clone().sub(this.pos).setY(0).normalize().dot(this.forward()) > 0.25) pl.damage(K.cut, this.chest);
        }
        if (t >= 2) { this.cancel(); this.mode = 'walk'; this.cooldown = K.pause; }
        break;
      }
      case 'climb': {
        const t = THREE.MathUtils.smoothstep(this.elapsed, 0, K.climb);
        this.place(this.origin.clone().lerp(this.berth(), t));
        const hook = this.pos.clone().setY(this.pos.y + 1.38 + 0.54 * this.elapsed / K.climb);
        const anchor = this.track!.point(this.at);
        this.cable.visible = t < 1;
        this.cable.position.lerpVectors(hook, anchor, 0.5);
        this.cable.scale.y = hook.distanceTo(anchor);
        this.cable.quaternion.setFromUnitVectors(down, hook.sub(anchor).normalize());
        if (t >= 1) { this.mode = 'ride'; this.elapsed = 0; }
        break;
      }
    }
    if (this.mode === 'tell' || (this.mode === 'fall' && !this.disrupted))
      this.mark.update(this.floor, Math.min(1, this.mode === 'tell' ? this.elapsed / K.tell : 1), true, this.g.time.now);
    const hang = this.mode === 'ride' || this.mode === 'tell' ? 1 : this.mode === 'climb' ? this.elapsed / K.climb : 0;
    const fold = this.mode === 'tell' ? THREE.MathUtils.smoothstep(this.elapsed, 0, K.tell * 0.7) : +(this.mode === 'fall');
    this.rig.roll(this.pos.clone().sub(start).dot(this.forward()), this.yaw - yaw);
    this.rig.pose(hang, fold, left, right, this.mode === 'stunned' ? 1 : this.mode === 'walk' ? Math.exp(-12 * this.floorTime) : 0);
  }
}
