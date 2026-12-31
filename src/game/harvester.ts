import * as THREE from 'three';
import { audio } from '../audio';
import { HARVESTER, HARVESTER_SHADE } from '../render/robots-harvester';
import { ROBOT_SKINS } from '../render/robot-skins';
import { T } from '../tuning';
import { Enemy, type DamageInfo } from './enemies';
import type { Game } from './game';
import { footTurn, handTurn, HarvesterBody } from './harvester-body';
import { gripPath, type GripCourse } from './harvester-grips';
import { Q_WORLD } from './physics';

const K = T.harvester;
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
type V = THREE.Vector3;
type Q = THREE.Quaternion;
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = THREE.MathUtils.smoothstep;
/** A hand's hold on the world: where, and turned how. */
interface Hold { at: V; turn: Q }
/** A hand used as a foot. `t` runs 0 to 1 through a step; 1 is standing. */
interface Foot extends Hold { from: V; to: V; turned: Q; t: number; time: number }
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
  private model: HarvesterBody;
  /** On a rail: where each hand holds now, and where it goes on this link. */
  private holds: Hold[] = [];
  private goals: Hold[] = [];
  private feet: Foot[] = [];
  /** Where each hand was last shown, in the root's space, and how much of that is left in the picture after a change of mode. */
  private shown: Hold[] = Array.from({ length: 4 }, () => ({ at: vec(), turn: new THREE.Quaternion() }));
  private left: Hold[] = [];
  private carry = 0;
  private posed: Mode | null = null;
  /** How far the chest leans back from an upright it is climbing. */
  private aside = 0;
  private gaze = new THREE.Vector2();
  private rack = { angle: 0, speed: 0, pitch: 0 };
  private shadow = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x060b09, transparent: true, opacity: 0.7, depthWrite: false }));

  constructor(g: Game) {
    const skin = ROBOT_SKINS.harvester.materials();
    super(g, K.hp, skin.paint, skin.frame);
    this.threat = 0.72;
    this.dropValue = 2;
    // Its enamel and its markings carry it: the lattice only shimmers on hits.
    this.armorMat.userData.uEAmt.value = 0.16;
    this.darkMat.userData.uEAmt.value = 0.08;
    this.model = new HarvesterBody(this.root, this.rm);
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
    this.root.traverse((node) => {
      const mesh = node as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.material === HARVESTER_SHADE;
      mesh.userData.shadowSet = true;
    });
  }

  private mount(i: number) {
    this.mode = 'rail';
    this.here = i;
    this.next = -1;
    this.route = [];
    const near = this.course!.graph.neighbors[i].map((n) => this.points[n].clone().sub(this.points[i]).normalize());
    this.holds = this.goals = [0, 1, 2, 3].map((h) => this.holdAt(this.points[i], near[0] ?? null, near[1] ?? null, h, h < 2));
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
      // The front pair reaches past the cleat, along whatever it takes next. The back pair stops short of it, so arms never cross.
      const on = this.points[this.next], back = this.points[this.here].clone().sub(on).normalize();
      const after = this.route[2] ?? graph.neighbors[this.next].find((n) => n !== this.here);
      const ahead = after === undefined ? null : this.points[after].clone().sub(on).normalize();
      this.goals = [0, 1, 2, 3].map((h) => this.holdAt(on, ahead, back, h, h < 2));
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
      this.holds = this.goals;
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

  /** A hold on the rail beside a cleat: `ahead` or `back` along the beams that meet there, far enough apart for four hands. */
  private holdAt(node: V, ahead: V | null, back: V | null, hand: number, first: boolean): Hold {
    let along = K.holds[hand % 2];
    let beam = first ? ahead : back;
    if (!beam) { beam = first ? back : ahead; along += K.holds[1] * 1.5; }
    if (!beam) return { at: node.clone(), turn: handTurn(UP, this.forward()) };
    const at = node.clone().addScaledVector(beam, along), face = this.forward();
    if (Math.abs(beam.y) > 0.5) return { at, turn: handTurn(face, UP) }; // round an upright, reaching in from behind
    return { at, turn: handTurn(UP, beam.dot(face) < 0 ? beam.clone().negate() : beam) };
  }

  private poseArms(dt = 0, distance = 0) {
    const mode = this.mode, attached = mode === 'rail' || mode === 'warning', yaw = this.yaw, body = this.model;
    const k = T.motion.harvester, ease = (rate: number) => 1 - Math.exp(-rate * dt), follow = ease(k.response);
    const local = (p: V) => p.clone().sub(this.pos).applyAxisAngle(UP, -yaw);
    const unturn = new THREE.Quaternion().setFromAxisAngle(UP, -yaw);
    if (mode !== this.posed) {
      this.left = this.shown.map(({ at, turn }) => ({ at: at.clone(), turn: turn.clone() }));
      this.carry = this.posed === null || dt === 0 ? 0 : 1;
      if (mode === 'ground' && this.posed !== 'windup') this.feet = [];
      this.posed = mode;
    }
    this.carry = Math.max(0, this.carry - dt / k.carry);

    const start = attached ? this.points[this.here] : undefined;
    const end = attached && this.next >= 0 ? this.points[this.next] : start;
    const climbing = !!start && !!end && Math.abs(start.y - end.y) > 0.02;
    const duration = start && end ? Math.max(0.001, start.distanceTo(end) / (climbing ? K.climbSpeed : K.swingSpeed)) : 1;
    const swing = clamp(this.phase / duration, 0, 1);
    const speed = dt > 0 ? distance / dt : 0;
    this.drive += ((mode === 'ground' ? Math.min(1, speed / 3) : 0) - this.drive) * follow;
    this.compression *= Math.exp(-dt * 9);
    this.braced += ((mode === 'windup' ? smooth(this.phase / K.lungeWarn, 0, 0.72) : 0) - this.braced) * follow;
    this.extension += ((mode === 'lunge' ? 1 : 0) - this.extension) * ease(27);
    this.aside += ((attached && (climbing || this.holds.some(({ at }) => Math.abs(at.y - start!.y) > 0.1)) ? 1 : 0) - this.aside) * ease(9);

    // The chest pitches about its own middle. Hands on a rail or the floor stay where they are.
    const pendulum = attached && this.next >= 0 && !climbing ? Math.sin(2 * Math.PI * swing) : 0;
    const torso = body.rig.torso;
    if (mode === 'ground') this.gaitPhase = (this.gaitPhase + distance / k.stride) % 1;
    const pitch = torso.rotation.x + (k.windPitch * this.braced + k.lungePitch * this.extension + 0.21 * pendulum - 0.09 * this.drive - torso.rotation.x) * follow;
    const roll = this.drive * 0.06 * Math.sin(this.gaitPhase * Math.PI * 2);
    body.chest(pitch, roll, vec(0, -k.drop * (this.compression + this.braced), K.aside * this.aside));
    this.look(dt, pitch);

    if (this.feet.some((f) => f.at.distanceToSquared(this.pos) > 3 ** 2)) this.feet = []; // it was put somewhere else
    if (!attached && this.feet.length === 0) this.feet = body.rig.arms.map((_, i) => this.plantFoot(i));
    if (mode === 'ground' || mode === 'windup') this.stepFeet(dt, speed);
    const ready = mode === 'windup' ? smooth(this.phase / K.lungeWarn, 0, 0.55) : mode === 'lunge' ? 1 : 0;
    const keep = this.carry * this.carry * (3 - 2 * this.carry);
    for (const [i, { side, fore }] of body.rig.arms.entries()) {
      let at: V, turn: Q, open = 0, pole = vec(side * 0.4, 1, fore * 0.15);
      if (attached && this.holds.length) {
        // At least one pair is holding. The second catches the next cleat before the first lets go.
        const first = i < 2, a = this.holds[i], b = this.goals[i];
        const u = this.next < 0 ? 0 : clamp(first ? swing / 0.6 : (swing - 0.6) / 0.4, 0, 1), go = THREE.MathUtils.smootherstep(u, 0.1, 0.92);
        const world = a.at.clone().lerp(b.at, go);
        world.y -= Math.sin(go * Math.PI) * (climbing ? 0 : 0.34);
        if (climbing) world.addScaledVector(this.forward(), -Math.sin(go * Math.PI) * 0.24);
        at = local(world);
        turn = unturn.clone().multiply(a.turn.clone().slerp(b.turn, go));
        open = smooth(u, 0, 0.12) * (1 - smooth(u, 0.9, 1));
        pole = vec(side, -0.25, fore * 0.12);
      } else if (mode === 'fall') {
        at = vec(side * 0.98, 0.16 + 0.08 * fore, fore * 0.95);
        turn = footTurn(0); open = 0.7;
      } else if (mode === 'lunge' && fore > 0) {
        at = vec(side * 0.72, 0.3, 1.45); turn = handTurn(vec(0, -0.7, 0.7), vec(0, -0.7, -0.7)); pole = vec(side * 0.8, 0.8, 0);
      } else {
        at = local(this.feet[i].at); turn = unturn.clone().multiply(this.feet[i].turn);
        if (mode === 'windup' && fore < 0) {
          at = vec(side, 1.42, -0.42); turn = handTurn(vec(side * 0.2, 0.75, -0.6), vec(0, 0.6, 0.75)); open = 0.5; pole = vec(side, 0.35, 0.4);
        } else if (mode === 'lunge') {
          at = vec(side * 0.32, 0.75, -1.9); turn = handTurn(vec(-side * 0.12, 0, -1), UP); open = 0.8; pole = vec(side, 0.35, 0);
        }
      }
      if (keep > 0) { at.lerp(this.left[i].at, keep); turn.slerp(this.left[i].turn, keep); }
      this.shown[i].at.copy(at); this.shown[i].turn.copy(turn);
      const out = fore < 0 ? Math.max(ready, this.extension, this.braced * 0.9) : 0;
      body.reach(i, at, turn, pole, open, out);
    }
  }

  /** The lens finds you before the chest turns; idle, it sweeps the trays. The trays on its back swing after everything. */
  private look(dt: number, pitch: number) {
    const optic = this.model.rig.optic, limit = T.motion.harvester.gaze;
    let x = 0.12 * Math.sin(this.phase * 1.7), y = 0.4 * Math.sin(this.phase * 0.9);
    if (this.alerted) {
      const eye = this.g.player.eye().sub(this.chest).applyAxisAngle(UP, -this.yaw);
      y = Math.atan2(-eye.x, -eye.z); x = Math.atan2(eye.y, Math.hypot(eye.x, eye.z)) - pitch;
    }
    const f = 1 - Math.exp(-14 * dt);
    this.gaze.x += (clamp(x, -limit, limit) - this.gaze.x) * f;
    this.gaze.y += (clamp(y, -limit, limit) - this.gaze.y) * f;
    optic.rotation.set(this.gaze.x, this.gaze.y, 0);
    const r = this.rack, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    r.speed -= (pitch - r.pitch) * 9 - this.compression * dt * 20; r.pitch = pitch;
    for (let i = 0; i < n; i++) { r.speed += (-240 * r.angle - 9 * r.speed) * h; r.angle += r.speed * h; }
    this.model.rig.rack.rotation.x = clamp(r.angle, -0.16, 0.16);
  }

  /** Where hand `i` stands under a chest at rest, `lead` ahead of that, on whatever floor is there. */
  private stance(i: number, lead?: V) {
    const { side, fore } = this.model.rig.arms[i];
    const p = vec(side * (1.05 + 0.16 * this.braced), 0, fore * (0.86 + 0.3 * this.braced)).applyAxisAngle(UP, this.yaw).add(this.pos);
    if (lead) p.add(lead);
    const floor = this.g.physics.ray(p.clone().setY(this.pos.y + 0.8), DOWN, 1.7, Q_WORLD);
    p.y = (floor ? floor.point.y : this.pos.y) + HARVESTER.knuckle;
    return p;
  }
  private plantFoot(i: number): Foot {
    const at = this.stance(i), turn = footTurn(this.yaw);
    return { at, turn, from: at.clone(), to: at.clone(), turned: turn.clone(), t: 1, time: 1 };
  }

  /** Two opposite hands step while the other two stand still. A foot goes when the body has left it behind. */
  private stepFeet(dt: number, speed: number) {
    const k = T.motion.harvester, heading = this.vel.clone().setY(0), moving = speed > 0.5;
    if (moving && heading.lengthSq() > 0.01) heading.setLength(speed); else heading.set(0, 0, 0);
    const pairOf = (i: number) => (i === 0 || i === 3 ? 0 : 1);
    const busy = [0, 1].map((n) => this.feet.some((f, i) => pairOf(i) === n && f.t < 1));
    for (const [i, foot] of this.feet.entries()) {
      if (this.mode === 'windup' && i < 2) continue;
      if (foot.t >= 1) {
        const off = foot.at.clone().sub(this.stance(i)), high = Math.abs(off.y) > 0.3;
        off.y = 0;
        const behind = moving ? off.dot(heading) < 0 && off.length() > k.behind : off.length() > 0.26;
        // Out of the chest's reach in a fast turn, or caught under it, a hand doesn't wait for the others.
        const under = foot.at.clone().sub(this.pos).applyAxisAngle(UP, -this.yaw).x * this.model.rig.arms[i].side < 0.62;
        if (under || off.length() > 0.95 || ((behind || high) && !busy[1 - pairOf(i)])) {
          foot.t = 0; foot.from.copy(foot.at); foot.turned.copy(foot.turn);
          foot.time = clamp(k.behind * 2 / Math.max(speed, 0.1), k.stepMin, k.stepMax);
          busy[pairOf(i)] = true;
        } else continue;
      }
      foot.t = Math.min(1, foot.t + dt / foot.time);
      // It steers early and commits before it lands.
      if (foot.t < 0.6) foot.to.copy(this.stance(i, heading.clone().multiplyScalar(foot.time * (1 - foot.t)).add(heading.clone().setLength(moving ? k.behind : 0))));
      const go = smooth(foot.t, 0, 1);
      foot.at.lerpVectors(foot.from, foot.to, go);
      foot.at.y += Math.sin(foot.t * Math.PI) * (0.15 + 0.1 * this.drive);
      foot.turn.copy(foot.turned).slerp(footTurn(this.yaw), go);
    }
  }
}
