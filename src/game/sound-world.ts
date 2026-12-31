// The level's walls, as sound meets them: rays through the physics world for the audio engine (src/audio/space.ts).
import { RAPIER, Q_WORLD, type Physics } from './physics';
import type { SoundHit, SoundWorld } from '../audio/space';
import type { Vec3 } from '../audio/types';

const FLAGS = RAPIER.QueryFilterFlags;

export class LevelSound implements SoundWorld {
  private hit: SoundHit = { dist: 0, id: 0, glass: false };
  private line = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  /** colliders a sound bends round without noticing: a post, a crate, a rail hides a robot but not its footsteps */
  private small = new Map<number, boolean>();
  private skip: readonly number[] = [];
  constructor(private physics: Physics) {}

  private stops = (c: RAPIER.Collider) => {
    if (this.skip.includes(c.handle)) return false;
    let small = this.small.get(c.handle);
    if (small === undefined) this.small.set(c.handle, small = slight(c));
    return !small;
  };

  ray(from: Vec3, dir: Vec3, max: number, skip: readonly number[]): SoundHit | null {
    this.line.origin = from; this.line.dir = dir; this.skip = skip;
    const h = this.physics.world.castRay(this.line, max, true, FLAGS.EXCLUDE_SENSORS, Q_WORLD, undefined, undefined, this.stops);
    if (!h) return null;
    this.hit.dist = h.timeOfImpact; this.hit.id = h.collider.handle;
    this.hit.glass = (this.physics.owners.get(h.collider.handle) as { def?: { kind?: string } } | undefined)?.def?.kind === 'glass';
    return this.hit;
  }
}

/** it takes two big sides to throw a shadow in sound */
function slight(c: RAPIER.Collider): boolean {
  const s = c.shape;
  if (s instanceof RAPIER.Cuboid) { const [, b, a] = [s.halfExtents.x, s.halfExtents.y, s.halfExtents.z].sort((p, q) => p - q) as [number, number, number]; return b < 0.45 || a < 0.8; }
  if (s instanceof RAPIER.Ball) return s.radius < 1;
  if (s instanceof RAPIER.Cylinder || s instanceof RAPIER.Capsule) return s.radius < 0.6 || s.halfHeight < 0.45;
  if (s instanceof RAPIER.ConvexPolyhedron) return extent(s.vertices);
  return false;
}
function extent(v: Float32Array): boolean {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < v.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k]!, v[i]!); hi[k] = Math.max(hi[k]!, v[i]!); }
  const [, b, a] = [0, 1, 2].map((k) => (hi[k]! - lo[k]!) / 2).sort((p, q) => p - q) as [number, number, number];
  return b < 0.45 || a < 0.8;
}
