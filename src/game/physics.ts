import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { T } from '../tuning';

export { RAPIER };
/** ENEMY_BLOCK: invisible keep-out volumes only robots collide with (closed doors) */
export const GROUP = { WORLD: 1, PLAYER: 2, ENEMY: 4, DEBRIS: 8, ENEMY_BLOCK: 16 } as const;
export const groups = (member: number, filter: number) => (member << 16) | filter;
export const G_WORLD = groups(GROUP.WORLD, 0xffff);
export const G_PLAYER = groups(GROUP.PLAYER, GROUP.WORLD | GROUP.ENEMY);
export const G_ENEMY = groups(GROUP.ENEMY, GROUP.WORLD | GROUP.PLAYER | GROUP.ENEMY);
export const G_DEBRIS = groups(GROUP.DEBRIS, GROUP.WORLD | GROUP.DEBRIS);
export const G_ENEMY_BLOCK = groups(GROUP.ENEMY_BLOCK, GROUP.ENEMY);
/** Movement queries: only world geometry blocks (enemies don't stop the player / each other in KCC). */
export const Q_MOVE_PLAYER = groups(0xffff, GROUP.WORLD | GROUP.ENEMY);
export const Q_MOVE_ENEMY = groups(0xffff, GROUP.WORLD | GROUP.PLAYER | GROUP.ENEMY_BLOCK);
export const Q_WORLD = groups(0xffff, GROUP.WORLD);
export const Q_SHOT_PLAYER = groups(0xffff, GROUP.WORLD | GROUP.ENEMY);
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

  /** true if nothing in world geometry between a and b */
  los(a: THREE.Vector3, b: THREE.Vector3) {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len < 1e-4) return true;
    d.divideScalar(len);
    return !this.ray(a, d, len - 0.05, Q_WORLD);
  }
}
