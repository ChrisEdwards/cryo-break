import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { T } from '../tuning';

export { RAPIER };
/** ENEMY_BLOCK: invisible keep-out volumes only robots collide with (closed doors). RAIL: guard rails, which stop bodies and
 *  let shots, sight lines and debris through. */
export const GROUP = { WORLD: 1, PLAYER: 2, ENEMY: 4, DEBRIS: 8, ENEMY_BLOCK: 16, ENEMY_PART: 32, RAIL: 64 } as const;
export const groups = (member: number, filter: number) => (member << 16) | filter;
export const G_WORLD = groups(GROUP.WORLD, 0xffff);
export const G_PLAYER = groups(GROUP.PLAYER, GROUP.WORLD | GROUP.ENEMY | GROUP.RAIL);
export const G_ENEMY = groups(GROUP.ENEMY, GROUP.WORLD | GROUP.PLAYER | GROUP.ENEMY | GROUP.RAIL);
export const G_DEBRIS = groups(GROUP.DEBRIS, GROUP.WORLD | GROUP.DEBRIS);
/** a robot's own hit volumes, apart from the body it moves with: shots stop at them, the player and robots walk through */
export const G_ENEMY_PART = groups(GROUP.ENEMY_PART, 0xffff);
export const G_ENEMY_BLOCK = groups(GROUP.ENEMY_BLOCK, GROUP.ENEMY);
/** Movement queries: only world geometry blocks (enemies don't stop the player / each other in KCC). */
export const G_RAIL = groups(GROUP.RAIL, GROUP.PLAYER | GROUP.ENEMY);
export const Q_MOVE_PLAYER = groups(0xffff, GROUP.WORLD | GROUP.ENEMY | GROUP.RAIL);
export const Q_MOVE_ENEMY = groups(0xffff, GROUP.WORLD | GROUP.PLAYER | GROUP.ENEMY_BLOCK | GROUP.RAIL);
export const Q_WORLD = groups(0xffff, GROUP.WORLD);
/** What stops a body on foot: the world, and the rails shots pass through. */
export const Q_FOOTING = groups(0xffff, GROUP.WORLD | GROUP.RAIL);
/** What stops a robot, other robots and the player aside. */
export const Q_ROBOT_WAY = groups(0xffff, GROUP.WORLD | GROUP.RAIL | GROUP.ENEMY_BLOCK);
export const Q_SHOT_PLAYER = groups(0xffff, GROUP.WORLD | GROUP.ENEMY | GROUP.ENEMY_PART);
export const Q_SHOT_ENEMY = groups(0xffff, GROUP.WORLD | GROUP.PLAYER);
export const PLAYER_CENTER = T.player.halfHeight + T.player.radius;
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

export interface RayHit {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  dist: number;
  collider: RAPIER.Collider;
}

export class Physics {
  world!: RAPIER.World;
  /** collider handle -> owner (enemy, door, fracturable ...) */
  owners = new Map<number, unknown>();
  private traversalCapsule = new RAPIER.Capsule(T.player.halfHeight, T.player.radius);

  async init() {
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: -26, z: 0 });
    this.world.timestep = 1 / 60;
  }

  step() {
    this.world.step();
  }

  /** Sweep the same capsule as the movement controller, between feet positions. */
  traversalClear(from: THREE.Vector3, to: THREE.Vector3) {
    const center = { x: from.x, y: from.y + PLAYER_CENTER, z: from.z };
    const delta = new THREE.Vector3().subVectors(to, from);
    return !this.world.castShape(center, UPRIGHT, delta, this.traversalCapsule, 0, 1, false,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, Q_MOVE_PLAYER)
      && !this.world.intersectionWithShape({ x: to.x, y: to.y + PLAYER_CENTER, z: to.z }, UPRIGHT,
        this.traversalCapsule, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, Q_MOVE_PLAYER);
  }

  /**
   * The character controller can't leave a collider it starts inside: every direction, a jump and a dash come back zero,
   * and gravity can carry it down through the floor into the hollow under it. Something that moves by teleport (a
   * dropped canister, a closing door) can put a capsule there. `embedded` says whether a capsule (feet at `feet`) sinks
   * more than `slop` into anything in `filter`; `freeSpot` finds the nearest place it fits standing on a floor: above
   * first, then rings outward. It is judged where you would stand, not only in the air over it: beside a low box the
   * air is clear and the floor is not, and a rescue that puts you back inside the box every frame never lets you go.
   */
  embedded(feet: THREE.Vector3, halfH: number, radius: number, filter: number, exclude?: RAPIER.Collider, slop = 0.05) {
    const shape = new RAPIER.Capsule(halfH, Math.max(0.05, radius - slop));
    return !!this.world.intersectionWithShape({ x: feet.x, y: feet.y + halfH + radius, z: feet.z }, UPRIGHT, shape,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter, exclude);
  }
  freeSpot(feet: THREE.Vector3, halfH: number, radius: number, filter: number, exclude?: RAPIER.Collider, reach = 2.2) {
    const shape = new RAPIER.Capsule(halfH, radius + 0.02), down = new THREE.Vector3(0, -1, 0), f = new THREE.Vector3();
    // a short first ring, so a body a few centimetres into a corner is eased out of it, not thrown
    for (let r = 0; r <= reach + 1e-6; r = r === 0 ? 0.12 : r < 0.35 ? 0.35 : r + 0.35) {
      const n = r === 0 ? 1 : Math.max(8, Math.round(r * 10));
      for (const dy of [0.05, 0.45, 0.95]) for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        f.set(feet.x + Math.cos(a) * r, feet.y + dy, feet.z + Math.sin(a) * r);
        if (this.world.intersectionWithShape({ x: f.x, y: f.y + halfH + radius, z: f.z }, UPRIGHT, shape,
          RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter, exclude)) continue;
        const floor = this.ray(f.clone().setY(f.y + 0.3), down, 0.3 + dy + 0.6, Q_WORLD, exclude);
        if (!floor || floor.normal.y <= 0.55) continue;
        const stand = floor.point;
        stand.y += radius * (1 / floor.normal.y - 1); // a round foot rests a little above a slope's surface
        if (!this.embedded(stand.clone().setY(stand.y + 0.03), halfH, radius, filter, exclude, 0)) return stand;
      }
    }
    return null;
  }

  /** is there something to stand on within `depth` below a ball of `radius` centred at `c`? */
  groundUnder(c: THREE.Vector3, radius: number, depth: number, filter: number, exclude?: RAPIER.Collider) {
    return !!this.world.castShape(c, UPRIGHT, { x: 0, y: -depth, z: 0 }, new RAPIER.Ball(radius), 0, 1, true,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter, exclude);
  }
  /** Can a ball travel from a to b without touching the world or a rail? */
  ballClear(a: THREE.Vector3, b: THREE.Vector3, radius: number, filter = Q_FOOTING) {
    return !this.world.castShape(a, UPRIGHT, new THREE.Vector3().subVectors(b, a), new RAPIER.Ball(radius), 0, 1, true,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter);
  }

  /** One step of a robot's character controller. On open floor Rapier sometimes loses the whole stride of a step that
   *  also presses down, and a body that keeps its heading then stands there for good. Ask again without the downward part. */
  stride(cc: RAPIER.KinematicCharacterController, collider: RAPIER.Collider, delta: THREE.Vector3, meets = Q_MOVE_ENEMY) {
    const solve = (by: { x: number; y: number; z: number }) => {
      cc.computeColliderMovement(collider, by, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, meets);
      const m = cc.computedMovement();
      return { moved: new THREE.Vector3(m.x, m.y, m.z), grounded: cc.computedGrounded(), run: Math.hypot(m.x, m.z) };
    };
    const step = solve(delta), wanted = Math.hypot(delta.x, delta.z);
    if (!step.grounded || delta.y >= 0 || step.run >= wanted * 0.5) return step;
    const level = solve({ x: delta.x, y: 0, z: delta.z });
    return level.run > step.run + wanted * 0.1 ? level : step;
  }

  /** A guard rail between two foot points: bodies stop at it and can jump it, shots pass between its bars. `thick` is half its width. */
  addRail(from: THREE.Vector3, to: THREE.Vector3, height: number, thick = 0.036) {
    const run = to.clone().sub(from), length = run.length(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.asin(run.y / length), Math.atan2(run.x, run.z), 0, 'YXZ'));
    const c = this.addStaticBox(from.clone().add(to).multiplyScalar(0.5).add(new THREE.Vector3(0, height / 2, 0)), new THREE.Vector3(thick, height / 2, length / 2), q);
    c.setCollisionGroups(G_RAIL);
    return c;
  }
  /** A box only robots feel: a doorway none of them may follow you through. */
  addRobotBlock(center: THREE.Vector3, half: THREE.Vector3, yaw: number) {
    const c = this.addStaticBox(center, half, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
    c.setCollisionGroups(G_ENEMY_BLOCK);
    return c;
  }
  addStaticBox(center: THREE.Vector3, half: THREE.Vector3, quat?: THREE.Quaternion, owner?: unknown) {
    const d = RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z)
      .setTranslation(center.x, center.y, center.z)
      .setCollisionGroups(G_WORLD);
    if (quat) d.setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w });
    const c = this.world.createCollider(d);
    if (owner) this.owners.set(c.handle, owner);
    return c;
  }

  /** static convex solid from a point cloud (xyz triples) */
  addStaticHull(points: Float32Array) {
    const d = RAPIER.ColliderDesc.convexHull(points);
    if (!d) return null;
    return this.world.createCollider(d.setCollisionGroups(G_WORLD));
  }

  /** Fill the wedge under a ramp where nothing can stand, so a small robot can't run in and jam. `low` and `high` are its
   *  walking line, `floor` the ground below it. */
  fillUnderRamp([lx, ly, lz]: readonly number[], [hx, hy, hz]: readonly number[], width: number, floor = ly) {
    const run = Math.hypot(hx - lx, hz - lz), rise = hy - ly;
    const top = Math.min(floor + 2 * PLAYER_CENTER + 0.5, hy - 0.1);
    this.addStaticHull(new Float32Array([-1, 1].flatMap((side) => {
      const across = side * (width / 2 - 0.02) / run, ox = (hz - lz) * across, oz = (lx - hx) * across;
      const at = (y: number, level: number) => {
        const t = (y - ly) / rise;
        return [lx + (hx - lx) * t + ox, level, lz + (hz - lz) * t + oz];
      };
      return [...at(floor + 0.08, floor), ...at(top, floor), ...at(top, top - 0.08)];
    })));
  }

  /** static triangle mesh collider (world-space geometry) */
  addStaticTrimesh(g: THREE.BufferGeometry) {
    const pos = g.getAttribute('position');
    const v = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { v[i * 3] = pos.getX(i); v[i * 3 + 1] = pos.getY(i); v[i * 3 + 2] = pos.getZ(i); }
    const idx = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: pos.count }, (_, i) => i);
    return this.world.createCollider(RAPIER.ColliderDesc.trimesh(v, idx).setCollisionGroups(G_WORLD));
  }

  ray(origin: THREE.Vector3, dir: THREE.Vector3, max: number, filter: number, exclude?: RAPIER.Collider): RayHit | null {
    const r = new RAPIER.Ray(origin, dir);
    const h = this.world.castRayAndGetNormal(r, max, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter, exclude);
    if (!h) return null;
    const point = origin.clone().addScaledVector(dir, h.timeOfImpact);
    return { point, normal: new THREE.Vector3(h.normal.x, h.normal.y, h.normal.z), dist: h.timeOfImpact, collider: h.collider };
  }

  /** true if nothing in world geometry between a and b. You can see and shoot through a guard rail; pass `Q_FOOTING` to ask about walking. */
  los(a: THREE.Vector3, b: THREE.Vector3, filter = Q_WORLD) {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len < 1e-4) return true;
    d.divideScalar(len);
    return !this.ray(a, d, len - 0.05, filter);
  }
}
