import * as THREE from 'three';
import { Enemy, type DamageInfo } from './enemies';
import type { Game } from './game';
import { Q_ROBOT_WAY, Q_WORLD } from './physics';
import { buildPorter } from '../render/robots-habitation';
import { audio } from '../audio';
import { T } from '../tuning';

const K = T.porter, down = new THREE.Vector3(0, -1, 0);
export class Porter extends Enemy {
  type = 'porter' as const; radius = 0.66; halfH = 0.42; centerY = 1.08;
  chasePoint?: (from: THREE.Vector3) => THREE.Vector3 | null;
  mode: 'walk' | 'tell' | 'charge' | 'pin' | 'stunned' = 'walk';
  private elapsed = 0;
  private rig = buildPorter(this.root, this.rm);
  private dir = new THREE.Vector3();
  private carried = 0;
  private attacks = 0;
  private backing = 0;
  private owner = 'porter-' + this.id;
  constructor(g: Game) { super(g, K.hp); this.cooldown = 0; this.threat = 0.6; }

  private stop(stun = false) {
    this.backing = 0;
    if (this.mode === 'pin') {
      this.backing = K.backOff;
      this.g.restraint.release(this.owner);
      this.g.player.pinImmuneUntil = this.g.time.now + K.gap;
    }
    this.releaseToken();
    this.mode = stun ? 'stunned' : 'walk';
    this.elapsed = 0; this.cooldown = K.recover;
    this.vel.setScalar(0); this.eyeMat.emissiveIntensity = 6;
    this.rig.pose(0, 0, 0);
  }
  standDown() { this.stop(); }
  onWarp() { this.stop(); this.backing = 0; }
  onFreeze() { this.stop(); }
  destroy() { this.stop(); super.destroy(); }
  update(dt: number, ceasefire = false) {
    if ((ceasefire || this.hold || this.stowed || this.suspended) && this.mode !== 'walk') this.stop();
    super.update(dt, ceasefire || this.hold);
  }

  modifyDamage(d: DamageInfo) {
    if (this.mode === 'pin' && d.kind !== 'blast') this.stop();
    return this.mode === 'stunned' && d.point.clone().sub(this.chest).dot(this.dir) < -0.12
      ? d.amount * K.rear : d.amount;
  }

  // Limit a rush to one deck. Ramps and turns are taken under route control.
  private supported(p: THREE.Vector3) {
    const hit = this.g.physics.ray(p.clone().setY(p.y + 0.26), down, 0.52, Q_WORLD);
    return hit && hit.normal.y > 0.9 && Math.abs(hit.point.y - p.y) < 0.13;
  }
  private clear(dir: THREE.Vector3, distance: number) {
    // Check fork height as well as the chest. Short crates stop the tines first.
    const low = this.pos.clone().setY(this.pos.y + 0.6);
    return this.g.physics.ballClear(this.chest, this.chest.addScaledVector(dir, distance), this.radius, Q_ROBOT_WAY)
      && this.g.physics.ballClear(low, low.clone().addScaledVector(dir, distance), 0.54, Q_ROBOT_WAY);
  }
  private lane(dir: THREE.Vector3, distance: number) {
    if (!this.clear(dir, distance)) return false;
    for (let d = 0; d < distance; d += 0.75) {
      if (!this.supported(this.pos.clone().addScaledVector(dir, d))) return false;
    }
    return this.supported(this.pos.clone().addScaledVector(dir, distance));
  }

  private rush(dt: number) {
    const pl = this.g.player, to = pl.pos.clone().sub(this.pos), along = to.dot(this.dir);
    if (along >= 0 && along <= K.reach && Math.abs(to.y) < 0.55 &&
        to.setY(0).addScaledVector(this.dir, -along).length() < 0.87 && this.canSee() &&
        this.g.physics.ballClear(this.chest, pl.eye(), 0.27, Q_ROBOT_WAY)) {
      if (!this.g.restraint.allows('move') || pl.pinImmuneUntil > this.g.time.now || !this.supported(pl.pos)) {
        this.stop(); return;
      }
      this.mode = 'pin'; this.elapsed = this.carried = 0;
      this.attacks = this.g.weapons.attacks;
      this.g.restraint.hold(this.owner, ['move']);
      pl.vel.setScalar(0); pl.dashTime = 0;
      pl.damage(K.damage, this.chest);
      audio.play('bulwark_slam', { follow: this.mid }); this.g.fx.addTrauma(0.22);
      return;
    }
    const step = dt * K.speed;
    const clear = this.clear(this.dir, step + 0.16);
    if (this.elapsed * K.speed > K.run || clear && !this.supported(this.pos.clone().addScaledVector(this.dir, step + this.radius))) {
      this.stop(); return;
    }
    if (!clear || this.move(this.dir.clone().multiplyScalar(step).setY(-dt * 6)).moved.dot(this.dir) < step * 0.55) {
      this.stop(true);
      audio.play('bulwark_slam', { follow: this.mid }); this.g.fx.addTrauma(0.19);
      this.g.fx.sparkBurst(this.chest.addScaledVector(this.dir, this.radius), this.dir.clone().negate(), 32, 0xffbb55, 9);
    }
  }

  private carry(dt: number) {
    const pl = this.g.player;
    if (this.g.weapons.attacks !== this.attacks || !this.g.restraint.holding(this.owner)
      || pl.pos.distanceTo(this.pos) > K.reach + 0.45 || this.elapsed >= K.hold + K.carry / K.speed) {
      this.stop(); return;
    }
    if (this.carried >= K.carry) return;
    const step = Math.min(dt * K.speed, K.carry - this.carried);
    const next = pl.pos.clone().addScaledVector(this.dir, step);
    // Leave a full stride of exit space. Never push the player into a corner or over a lip.
    const exit = next.clone().addScaledVector(this.dir, 1);
    if (!this.supported(next) || !this.supported(exit) || !this.g.physics.traversalClear(pl.pos, exit)
      || !this.lane(this.dir, step)) { this.carried = K.carry; return; }
    const before = pl.pos.clone();
    pl.nudge(this.dir.clone().multiplyScalar(step));
    const travel = pl.pos.clone().sub(before).dot(this.dir);
    if (travel < step * 0.95) { this.carried = K.carry; return; }
    this.carried += travel;
    this.move(this.dir.clone().multiplyScalar(travel).setY(-6 * dt));
  }

  think(dt: number) {
    const pl = this.g.player, start = this.pos.clone(), yaw = this.yaw;
    this.elapsed += dt; this.cooldown -= dt;
    switch (this.mode) {
      case 'walk': {
        if (this.backing > 0) {
          const back = this.dir.clone().negate(), step = Math.min(this.backing, dt * K.walk);
          if (this.lane(back, step + this.radius)) this.move(back.multiplyScalar(step).setY(-6 * dt));
          this.backing -= step;
          break;
        }
        const goal = this.alerted ? (this.chasePoint ? this.chasePoint(this.pos) : pl.pos) : null;
        const want = goal ? goal.clone().sub(this.pos).setY(0) : new THREE.Vector3();
        const distance = want.length(), direct = goal === pl.pos || !!goal && goal.distanceToSquared(pl.pos) < 0.01;
        if (goal) this.faceToward(goal, 10, dt);
        want.normalize();
        if (direct && this.cooldown <= 0 && distance > 0 && distance <= K.range &&
            Math.abs(pl.pos.y - this.pos.y) < 0.65 && this.canSee() && this.lane(want, distance) && this.wantToken()) {
          this.mode = 'tell'; this.elapsed = 0; this.dir.copy(want);
          this.vel.setScalar(0); audio.play('bulwark_windup', { follow: this.mid, pitch: 1.2 });
          break;
        }
        const speed = direct ? (distance < K.reach ? 0 : K.walk) : K.walk * Math.min(1, distance / 0.85);
        this.vel.lerp(want.multiplyScalar(speed), Math.min(1, dt * 8));
        this.move(this.vel.clone().multiplyScalar(dt).setY(-6 * dt));
        break;
      }
      case 'tell':
        this.faceToward(this.pos.clone().add(this.dir), 14, dt);
        if (this.elapsed >= K.tell) {
          this.yaw = Math.atan2(-this.dir.x, -this.dir.z);
          this.mode = 'charge'; this.elapsed = 0;
          audio.play('bulwark_stomp', { follow: this.mid });
        }
        break;
      case 'charge': this.rush(dt); break;
      case 'pin': this.carry(dt); break;
      case 'stunned': if (this.elapsed >= K.stun) this.stop(); break;
    }
    const armed = this.mode === 'tell' || this.mode === 'charge' || this.mode === 'pin';
    if (armed) this.eyeMat.emissive.setRGB(1, 1, 1);
    this.rig.roll(this.pos.clone().sub(start).dot(this.forward()), this.yaw - yaw);
    const load = this.mode === 'tell' ? THREE.MathUtils.smoothstep(this.elapsed / K.tell, 0, 0.8) : +armed;
    this.rig.pose(load, this.mode === 'pin' ? Math.min(1, this.elapsed * 10) : 0,
      this.mode === 'stunned' ? Math.min(1, this.elapsed * 8) : 0);
  }
}
