import * as THREE from 'three';
import { audio } from '../audio';
import { at, cbox, cyl, SkinKit } from '../render/models';
import { T } from '../tuning';
import { Enemy, type DamageInfo } from './enemies';
import type { Game } from './game';
import { gripPath, type GripCourse } from './harvester-grips';
import { Q_WORLD } from './physics';

const K = T.harvester;
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
type V = THREE.Vector3;
type Mode = 'rail' | 'warning' | 'fall' | 'ground' | 'windup' | 'lunge';

interface Course {
  graph: GripCourse;
  climbs: number[];
  patrol: number[];
  groundTarget(from: V, to: V): V | null;
  playerTarget(): V;
  onGrip?(from: V, to: V): void;
}

export function swingBody(a: V, b: V, t: number) {
  const half = Math.hypot(b.x - a.x, b.z - a.z) / 2;
  const angle = Math.asin(clamp(half / K.swingRadius, 0, 1));
  const phase = angle * (2 * t - 1);
  const travel = half > 0.001 ? 0.5 + Math.sin(phase) * K.swingRadius / (2 * half) : t;
  const dip = K.swingRadius * (Math.cos(phase) - Math.cos(angle));
  const p = a.clone().lerp(b, travel);
  p.y -= K.hang + K.center + dip;
  return p;
}

export class Harvester extends Enemy {
  type = 'harvester' as const;
  radius = K.radius;
  halfH = K.halfHeight;
  centerY = K.center;
  /** Hangs where it is, until the script lets it start its round. */
  waiting = false;
  mode: Mode = 'ground';

  private course?: Course;
  private points: V[] = [];
  private here = -1;
  private next = -1;
  private route: number[] = [];
  private blocked = new Set<string>();
  private phase = 0;
  private patrolIndex = 1;
  private pair = 0;
  private groundAge = 0;
  private gaitPhase = 0;
  private drive = 0;
  private compression = 0;
  private braced = 0;
  private extension = 0;
  private repath = 0;
  private waypoint: V | null = null;
  private target = new THREE.Vector3();
  private impact = new THREE.Vector3();
  private launch = new THREE.Vector3();
  private shatterOnImpact = false;
  private struck = false;
  private lungeStall = 0;
  private torso: THREE.Bone;
  private arms: { upper: THREE.Bone; fore: THREE.Bone; hand: THREE.Bone }[] = [];
  private shadow = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x060b09, transparent: true, opacity: 0.7, depthWrite: false }));

  constructor(g: Game) {
    const shell = new THREE.MeshStandardMaterial({ color: 0xa8b6a7, metalness: 0.35, roughness: 0.63 });
    super(g, K.hp, shell);
    this.threat = 0.72;
    this.dropValue = 2;
    const kit = new SkinKit();
    const torso = this.torso = kit.bone(this.root);
    const { armor, dark, eye } = this.rm;
    kit.add(armor, torso, at(cbox(1.46, 0.58, 1.06, 0.205), 0, K.center, 0));
    kit.add(eye, torso, at(cyl(0.24, 0.19, 10, 0.22), 0, K.center, -0.57, Math.PI / 2));
    for (const x of [-0.54, 0.54]) {
      kit.add(eye, torso, at(cbox(0.16, 0.12, 0.52, 0.05), x, K.center - 0.18, 0.10));
    }
    kit.add(dark, torso, at(cbox(0.72, 0.27, 0.8, 0.1), 0, K.center - 0.26, 0.1));
    for (let i = 0; i < 4; i++) {
      const upper = kit.bone(this.root), fore = kit.bone(this.root), hand = kit.bone(this.root);
      hand.name = `harvester-grip-${i}`;
      kit.add(armor, upper, at(cyl(0.12, 1, 6, 0.19), 0, 0.5, 0));
      kit.add(dark, fore, at(cyl(0.075, 1, 6, 0.135), 0, 0.5, 0));
      for (const sign of [-1, 1]) {
        kit.add(armor, hand, at(cbox(0.084, 0.43, 0.13, 0.038), sign * 0.10, -0.095, 0, 0, 0, sign * 0.26));
      }
      this.arms.push({ upper, fore, hand });
    }
    kit.into(this.root);
    this.poseArms();
    this.shadow.visible = false;
    this.shadow.userData.noShadow = true;
    this.shadow.name = 'harvester drop shadow';
  }

  setup(course: Course, start: number) {
    this.course = course;
    this.points = course.graph.grips.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.warp(swingBody(this.points[start], this.points[start], 0));
    this.mount(start);
    this.poseArms();
    this.g.scene.add(this.shadow);
  }

  spawn(p: V) {
    super.spawn(p);
    this.root.traverse((node) => { if ((node as THREE.SkinnedMesh).isSkinnedMesh) node.frustumCulled = false; });
  }

  private mount(i: number) {
    this.mode = 'rail';
    this.here = i;
    this.next = -1;
    this.route = [];
    this.phase = 0;
    this.groundAge = 0;
    this.vel.set(0, 0, 0);
  }

  onWarp() {
    this.mode = 'ground';
    this.groundAge = this.phase = 0;
    this.waypoint = null;
    this.shadow.visible = false;
    this.releaseToken();
  }

  onFreeze() {
    this.shadow.visible = false;
    this.shatterOnImpact = this.mode === 'rail' || this.mode === 'warning' || this.mode === 'fall';
    if (this.shatterOnImpact) this.mode = 'fall';
    else this.mode = 'ground';
  }

  update(dt: number, ceasefire = false) {
    if (this.frozen <= 0 || !this.shatterOnImpact || ceasefire) {
      super.update(dt, ceasefire);
      return;
    }
    this.baseUpdate(dt, true);
    this.frozen = Math.max(dt, this.frozen - dt);
    this.fall(dt);
  }

  destroy() {
    super.destroy();
    this.shadow.removeFromParent();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
  }

  modifyDamage(d: DamageInfo) {
    const hub = this.chest.addScaledVector(this.forward(), 0.52);
    return d.point.distanceTo(hub) < 0.35 ? d.amount * 1.45 : d.amount;
  }

  think(dt: number) {
    const x = this.pos.x, z = this.pos.z;
    this.phase += dt;
    this.cooldown -= dt;
    const target = this.course?.playerTarget() ?? this.g.player.pos;
    switch (this.mode) {
      case 'rail': this.swing(dt, target); break;
      case 'warning':
        this.shadow.material.opacity = 0.46 + 0.27 * Math.sin(this.phase * 32) ** 2;
        this.shadow.scale.setScalar(1.28 - 0.28 * clamp(this.phase / K.dropWarn, 0, 1));
        if (this.phase >= K.dropWarn) {
          this.mode = 'fall';
          this.vel.copy(this.launch);
        }
        break;
      case 'fall': this.fall(dt); break;
      case 'ground': this.stalk(dt, target); break;
      case 'windup':
        if (this.phase >= K.lungeWarn) {
          this.mode = 'lunge';
          this.phase = 0;
          this.struck = false;
          this.lungeStall = 0;
          this.vel.copy(this.target).sub(this.pos).setY(0).normalize().multiplyScalar(K.lungeSpeed);
          audio.play('harvester_grip', { pos: this.chest, pitch: 0.65 });
        }
        break;
      case 'lunge': this.lunge(dt); break;
    }
    this.poseArms(dt, Math.hypot(this.pos.x - x, this.pos.z - z));
  }

  private swing(dt: number, target: V) {
    if (!this.course) return;
    const { graph, patrol } = this.course;
    if (this.waiting && !this.alerted) return;
    if (this.next === -1) {
      if (this.alerted && this.cooldown <= 0 && this.warnDrop(target)) return;
      const distance = (i: number) => {
        const p = this.points[i];
        return Math.hypot(p.x - target.x, p.z - target.z) + Math.abs(p.y - target.y - K.hang - 5) * 0.36;
      };
      let goal: number;
      if (this.alerted) {
        goal = graph.grips.reduce((best, _, i) => distance(i) < distance(best) ? i : best, this.here);
      } else {
        if (patrol[this.patrolIndex] === this.here) this.patrolIndex = (this.patrolIndex + 1) % patrol.length;
        goal = patrol[this.patrolIndex] ?? this.here;
      }
      if (this.route[this.route.length - 1] !== goal || this.route[0] !== this.here) {
        this.route = gripPath(graph, this.here, goal, (a, b) => this.clearLink(a, b));
      }
      this.next = this.route[1] ?? -1;
      this.phase = 0;
      if (this.next === -1) {
        this.vel.set(0, 0, 0);
        return;
      }
    }

    const a = this.points[this.here], b = this.points[this.next];
    const duration = a.distanceTo(b) / (Math.abs(a.y - b.y) > 0.02 ? K.climbSpeed : K.swingSpeed);
    const t = Math.min(1, this.phase / duration);
    const dest = swingBody(a, b, t);
    const delta = dest.sub(this.pos);
    const step = this.move(delta);
    this.vel.copy(step.moved).multiplyScalar(1 / dt);
    this.faceToward(this.pos.clone().add(this.vel), 18, dt);
    if (delta.distanceToSquared(step.moved) > 0.1 ** 2) {
      this.blocked.add(this.linkKey(this.here, this.next));
      this.mode = 'fall';
      this.cooldown = K.dropCooldown;
      return;
    }
    if (t === 1) {
      this.here = this.next;
      this.next = -1;
      this.route.shift();
      this.pair ^= 1;
      audio.play('harvester_grip', { pos: b, volume: this.alerted ? 0.5 : 0.25 });
      this.course.onGrip?.(a, b);
    }
  }

  private linkKey(a: number, b: number) { return a < b ? `${a}:${b}` : `${b}:${a}`; }

  private clearLink(a: number, b: number) {
    if (this.blocked.has(this.linkKey(a, b))) return false;
    const start = swingBody(this.points[a], this.points[b], 0).addScaledVector(UP, K.center);
    const mid = swingBody(this.points[a], this.points[b], 0.5).addScaledVector(UP, K.center);
    const end = swingBody(this.points[a], this.points[b], 1).addScaledVector(UP, K.center);
    return this.g.physics.los(start, mid) && this.g.physics.los(mid, end);
  }

  private warnDrop(target: V) {
    const dy = this.pos.y - target.y;
    const toward = target.clone().sub(this.pos).setY(0);
    if (dy < 2 || toward.length() > K.dropMaxReach || !this.g.physics.los(this.chest, target.clone().addScaledVector(UP, 0.7))) return false;
    const travelTime = Math.sqrt(2 * dy / K.gravity);
    this.launch.copy(toward).multiplyScalar(1 / travelTime).clampLength(0, K.dropSpeed);
    const above = this.pos.clone().addScaledVector(this.launch, travelTime);
    const landing = this.g.physics.ray(above, DOWN, dy + 2, Q_WORLD);
    if (!landing || Math.abs(landing.point.y - target.y) > 2) return false;
    this.impact.copy(landing.point);
    this.shadow.position.copy(this.impact).addScaledVector(UP, 0.045);
    this.shadow.visible = true;
    this.shadow.scale.setScalar(1.3);
    this.vel.set(0, 0, 0);
    this.mode = 'warning';
    this.phase = 0;
    audio.play('harvester_warning', { pos: this.chest });
    return true;
  }

  private fall(dt: number) {
    this.vel.y -= K.gravity * dt;
    const impactSpeed = -this.vel.y;
    const step = this.move(this.vel.clone().multiplyScalar(dt));
    this.root.position.copy(this.pos);
    if (!step.grounded) return;
    this.shadow.visible = false;
    if (this.shatterOnImpact && impactSpeed >= K.freezeImpact) {
      this.g.cryoBreak(this, { amount: 0, point: this.chest, dir: this.vel.clone().normalize(), kind: 'shard' });
      return;
    }
    this.shatterOnImpact = false;
    this.mode = 'ground';
    this.groundAge = this.phase = 0;
    this.compression = 1;
    this.cooldown = K.dropRecovery;
    this.vel.set(0, 0, 0);
    audio.play('harvester_grip', { pos: this.pos, pitch: 0.6 });
  }

  private stalk(dt: number, target: V) {
    if (!this.alerted) return;
    this.groundAge += dt;
    const dist = this.pos.distanceTo(target);
    const sameFloor = Math.abs(this.pos.y - target.y) < 1.2;
    const actualPlayer = target.distanceToSquared(this.g.player.pos) < 0.2;
    if (actualPlayer && sameFloor && this.cooldown <= 0 && dist < K.lungeReach && this.canSee() && this.wantToken()) {
      this.target.copy(target);
      this.faceToward(target, 100, dt);
      this.mode = 'windup';
      this.phase = 0;
      audio.play('harvester_warning', { pos: this.chest, pitch: 1.35, volume: 0.75 });
      return;
    }
    this.repath -= dt;
    if (this.repath <= 0) {
      const seekRail = (!sameFloor && dist > 4) || (this.groundAge > K.groundTime && dist > K.lungeReach);
      const climb = seekRail ? this.findClimb() : null;
      if (climb && climb.distance < 0.32) {
        this.mount(climb.id);
        this.cooldown = K.dropCooldown;
        return;
      }
      this.waypoint = climb?.waypoint ?? (this.course ? this.course.groundTarget(this.pos, target) : target);
      this.repath = 0.18;
    }
    const dir = (this.waypoint ?? this.pos).clone().sub(this.pos).setY(0);
    this.vel.lerp(dir.clampLength(0, 1).multiplyScalar(K.groundSpeed), Math.min(1, dt * 11));
    this.faceToward(this.pos.clone().add(this.vel), 14, dt);
    this.move(this.vel.clone().multiplyScalar(dt).setY(-7 * dt));
  }

  private findClimb() {
    if (!this.course) return null;
    const climbs = this.course.climbs.map((id) => {
      const base = swingBody(this.points[id], this.points[id], 0);
      return { id, base, distance: this.pos.distanceTo(base) };
    }).filter(({ base }) => Math.abs(this.pos.y - base.y) < 1.25).sort((a, b) => a.distance - b.distance);
    for (const { id, base, distance } of climbs) {
      const waypoint = this.course.groundTarget(this.pos, base);
      if (waypoint) return { id, distance, waypoint };
    }
    return null;
  }

  private lunge(dt: number) {
    const step = this.move(this.vel.clone().multiplyScalar(dt).setY(-7 * dt));
    const victim = this.g.player.pos;
    if (!this.struck && this.pos.distanceTo(victim) < 1.57 && this.canSee()) {
      this.struck = true;
      this.g.player.damage(K.lungeDamage, this.chest);
    }
    const moved = Math.hypot(step.moved.x, step.moved.z);
    this.lungeStall = moved < 0.35 * K.lungeSpeed * dt ? this.lungeStall + dt : 0;
    if (this.phase >= K.lungeTime || this.lungeStall >= 0.08) {
      this.mode = 'ground';
      this.cooldown = K.dropCooldown;
      this.releaseToken();
    }
  }

  private poseArms(dt = 0, distance = 0) {
    const attached = this.mode === 'rail' || this.mode === 'warning';
    const start = attached ? this.points[this.here] : undefined;
    const end = attached && this.next >= 0 ? this.points[this.next] : start;
    const duration = start && end ? Math.max(0.001, start.distanceTo(end) /
      (Math.abs(start.y - end.y) > 0.02 ? K.climbSpeed : K.swingSpeed)) : 1;
    const swing = clamp(this.phase / duration, 0, 1);
    const yaw = this.yaw;
    const k = T.motion.harvester, follow = 1 - Math.exp(-k.response * dt);
    if (this.mode === 'ground') this.gaitPhase = (this.gaitPhase + distance / k.stride) % 1;
    this.drive += ((this.mode === 'ground' ? Math.min(1, distance / Math.max(0.001, dt * 3)) : 0) - this.drive) * follow;
    this.compression *= Math.exp(-dt * 9);
    this.braced += ((this.mode === 'windup' ? THREE.MathUtils.smoothstep(this.phase / K.lungeWarn, 0, 0.72) : 0) - this.braced) * follow;
    this.extension += ((this.mode === 'lunge' ? 1 : 0) - this.extension) * (1 - Math.exp(-dt * 27));
    // Pitch about the hub. Shoulders ride the moving shell, rail grips remain in world space.
    const pendulum = attached && this.next >= 0 ? Math.sin(2 * Math.PI * swing) : 0;
    const shell = this.torso;
    shell.rotation.x += (k.windPitch * this.braced + k.lungePitch * this.extension
      + 0.21 * pendulum - 0.09 * this.drive - shell.rotation.x) * follow;
    shell.rotation.z = this.drive * 0.087 * Math.sin(this.gaitPhase * Math.PI * 2);
    shell.position.set(0, -K.center, 0).applyQuaternion(shell.quaternion);
    shell.position.y += K.center - k.drop * (this.compression + this.braced);
    shell.updateMatrix();
    for (const [i, arm] of this.arms.entries()) {
      const side = i % 2 === 0 ? -1 : 1, front = i < 2 ? -1 : 1;
      const hip = new THREE.Vector3(side * 0.55, K.center, front * 0.32).applyMatrix4(shell.matrix);
      let hand: V;
      if (start && end) {
        // At least one pair is planted. The second pair catches the next cleat before the first opens.
        const first = Math.floor(i / 2) === this.pair;
        const reach = THREE.MathUtils.smootherstep(swing, first ? 0.08 : 0.67, first ? 0.6 : 1);
        hand = start.clone().lerp(end, reach);
        hand.x += side * 0.11;
        hand.z += front * 0.09;
        hand.y -= Math.sin(reach * Math.PI) * 0.46;
        hand.sub(this.pos).applyAxisAngle(UP, -yaw);
      } else {
        const phase = (this.gaitPhase * 2 + (side === front ? 0 : 1)) % 2;
        const lift = phase > 1 ? Math.sin((phase - 1) * Math.PI) : 0;
        const pass = phase > 1 ? 0.5 - THREE.MathUtils.smoothstep(phase, 1, 2) : phase - 0.5;
        hand = new THREE.Vector3(side * (1.15 + 0.4 * this.braced),
          this.mode === 'fall' ? 0.7 + front * 0.5 : 0.08 + lift * 0.33 * this.drive,
          front * (0.9 + 0.63 * this.braced) + pass * k.stride * 0.5 * this.drive);
        if (front < 0) hand.z += (-2.08 - hand.z) * this.extension;
      }
      const elbow = hip.clone().lerp(hand, 0.48).add(new THREE.Vector3(side * 0.63, attached ? -0.15 : 0.68, 0));
      this.segment(arm.upper, hip, elbow);
      this.segment(arm.fore, elbow, hand);
      arm.hand.position.copy(hand);
      arm.hand.quaternion.copy(arm.fore.quaternion);
    }
  }

  private segment(group: THREE.Bone, from: V, to: V) {
    const delta = to.clone().sub(from);
    group.position.copy(from);
    group.quaternion.setFromUnitVectors(UP, delta.clone().normalize());
    group.scale.y = delta.length();
  }
}
