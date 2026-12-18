// The hero tier of a foliage cluster: full leaves, six-sided stems, tendrils, pods and blossoms for the plants near the
// eye, streamed into one shared pool per kind.
//
// Plants are packed at load into tray-sized chunks. Each frame the chunks are ranked by distance, those in front of the
// camera first, and loaded into the pool while it has room. A small residency texture tells both tiers, per chunk, how
// far it has faded in: a chunk dissolves in over a third of a second once loaded, and out before it is evicted. The
// base and hero shaders test the same dither threshold from opposite sides, so each pixel of a plant belongs to exactly
// one tier: nothing pops and nothing doubles. The dissolve runs on time, not distance, so a player who stands still
// never sees a half-dithered plant. A full pool just leaves the farthest chunks in the base tier.
import * as THREE from 'three';

/** Chunks load within this distance of the eye (metres), and leave a little beyond it. */
export const HERO_REACH = 7;
const LINGER = 0.8;
/** Seconds for a chunk to fade in once loaded, or out before it is evicted. */
const FADE = 0.32;
/** A jump this long (metres in one update) is a teleport or a respawn: no fade, the new place is simply there. */
const CUT = 3;
export type HeroKind = 'blade' | 'stem';
const KINDS: HeroKind[] = ['blade', 'stem'];

export interface HeroInstance {
  kind: HeroKind; matrix: THREE.Matrix4; color: THREE.Color;
  anchor: THREE.Vector4; style: THREE.Vector4; wind: THREE.Vector2;
}
/** Where a part's hero copy lives, so a shot that cuts the plant cuts its hero too. */
export interface HeroRef { chunk: Chunk; kind: HeroKind; index: number }

interface Packed { n: number; matrix: Float32Array; color: Float32Array; anchor: Float32Array; style: Float32Array; wind: Float32Array; health: Float32Array }
interface Chunk {
  id: number; bounds: THREE.Box3; centre: THREE.Vector3; data: Record<HeroKind, Packed>; offset: Record<HeroKind, number>;
  pending: HeroInstance[]; resident: boolean; fade: number; wanted: boolean;
}
interface Pool {
  mesh: THREE.InstancedMesh; capacity: number;
  anchor: THREE.InstancedBufferAttribute; style: THREE.InstancedBufferAttribute;
  wind: THREE.InstancedBufferAttribute; health: THREE.InstancedBufferAttribute;
}

export class HeroPool {
  /** Per chunk, how far its hero version has faded in (red channel). */
  readonly residency: { value: THREE.DataTexture };
  readonly root = new THREE.Group();
  private chunks = new Map<string, Chunk>();
  private list: Chunk[] = [];
  private pools = {} as Record<HeroKind, Pool>;
  private resident: Chunk[] = [];
  private dirty = false;
  private last = new THREE.Vector3(Infinity, 0, 0);
  private toCentre = new THREE.Vector3();
  /** The most the pool has held, and the most chunks it had to leave out, for tests and tuning. */
  peak = { blade: 0, stem: 0, deferred: 0 };

  constructor(sources: Record<HeroKind, { geometry: THREE.BufferGeometry; material: THREE.Material; capacity: number }>, maxChunks = 2048) {
    this.root.name = 'Hero foliage';
    const texture = new THREE.DataTexture(new Uint8Array(maxChunks * 4), maxChunks, 1);
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    this.residency = { value: texture };
    for (const kind of KINDS) {
      const { geometry, material, capacity } = sources[kind];
      const geo = geometry.clone();
      const attr = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(THREE.DynamicDrawUsage);
      const anchor = attr(4), style = attr(4), wind = attr(2), health = attr(1), bend = attr(2);
      geo.setAttribute('plantAnchor', anchor); geo.setAttribute('plantStyle', style);
      geo.setAttribute('plantWind', wind); geo.setAttribute('plantBend', bend); geo.setAttribute('plantHealth', health);
      const mesh = new THREE.InstancedMesh(geo, material, capacity);
      mesh.name = `hero ${kind}`;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
      // The pool only ever holds plants within a few metres of the eye: culling it would cost more than drawing it.
      mesh.frustumCulled = false; mesh.receiveShadow = true;
      mesh.count = 0; mesh.visible = false;
      this.root.add(mesh);
      this.pools[kind] = { mesh, capacity, anchor, style, wind, health };
    }
  }

  /** The chunk a plant rooted here belongs to: about a tray quarter, the unit the pool streams. */
  chunkOf(root: THREE.Vector3) {
    const key = `${Math.round(root.x / 1.5)},${Math.floor(root.y / 2.2)},${Math.round(root.z / 1.5)}`;
    let chunk = this.chunks.get(key);
    if (!chunk) {
      if (this.list.length >= this.residency.value.image.width) throw new Error('Hero foliage: too many chunks');
      chunk = { id: this.list.length, bounds: new THREE.Box3(), centre: new THREE.Vector3(), data: {} as Record<HeroKind, Packed>,
        offset: { blade: -1, stem: -1 }, pending: [], resident: false, fade: 0, wanted: false };
      this.chunks.set(key, chunk); this.list.push(chunk);
    }
    return chunk.id;
  }

  /** Add one plant's hero parts to its chunk. */
  add(chunkId: number, bounds: THREE.Box3, instances: HeroInstance[]): HeroRef[] {
    const chunk = this.list[chunkId]!;
    chunk.bounds.union(bounds);
    const counts = { blade: 0, stem: 0 };
    for (const i of chunk.pending) counts[i.kind]++;
    const refs = instances.map((i) => ({ chunk, kind: i.kind, index: counts[i.kind]++ }));
    chunk.pending.push(...instances);
    return refs;
  }

  /** Pack every chunk once all plants are in. */
  seal() {
    for (const chunk of this.list) {
      chunk.bounds.getCenter(chunk.centre);
      for (const kind of KINDS) {
        const items = chunk.pending.filter((i) => i.kind === kind), n = items.length;
        const p: Packed = { n, matrix: new Float32Array(n * 16), color: new Float32Array(n * 3), anchor: new Float32Array(n * 4),
          style: new Float32Array(n * 4), wind: new Float32Array(n * 2), health: new Float32Array(n).fill(1) };
        items.forEach((i, k) => {
          i.matrix.toArray(p.matrix, k * 16); i.color.toArray(p.color, k * 3);
          i.anchor.toArray(p.anchor, k * 4); i.style.toArray(p.style, k * 4); i.wind.toArray(p.wind, k * 2);
        });
        chunk.data[kind] = p;
      }
      chunk.pending = [];
    }
  }

  get chunkCount() { return this.list.length; }

  /** A part was cut: its hero copy goes too. */
  kill(ref: HeroRef) {
    const { chunk, kind, index } = ref;
    chunk.data[kind].health[index] = 0;
    if (chunk.offset[kind] < 0) return;
    const pool = this.pools[kind];
    pool.health.setX(chunk.offset[kind] + index, 0);
    pool.health.needsUpdate = true;
  }

  update(dt: number, view: THREE.Vector3, forward: THREE.Vector3 | null) {
    if (!this.list.length) return;
    const cut = !(view.distanceToSquared(this.last) < CUT * CUT);
    this.last.copy(view);
    // Rank by distance, with chunks behind the camera counted further away: they can wait their turn.
    const ranked: { chunk: Chunk; score: number }[] = [];
    for (const chunk of this.list) {
      chunk.wanted = false;
      const d = chunk.bounds.distanceToPoint(view);
      if (d > HERO_REACH + (chunk.resident ? LINGER : 0)) continue;
      const behind = forward ? Math.max(0, -this.toCentre.subVectors(chunk.centre, view).normalize().dot(forward)) : 0;
      // A chunk already loaded keeps its place over an equal rival, so two can't trade places every frame.
      ranked.push({ chunk, score: d * (1 + 1.5 * behind) - (chunk.resident ? 0.6 : 0) });
    }
    ranked.sort((a, b) => a.score - b.score);
    // The chunks that deserve the pool: the best-ranked that fit. Anything else resident fades out, then is evicted.
    const fit = { blade: 0, stem: 0 };
    for (const { chunk } of ranked) {
      if (KINDS.some((k) => fit[k] + chunk.data[k].n > this.pools[k].capacity)) continue;
      for (const k of KINDS) fit[k] += chunk.data[k].n;
      chunk.wanted = true;
    }
    const texels = this.residency.value.image.data as Uint8Array;
    if (cut) {
      for (const c of this.resident) if (!c.wanted) { c.resident = false; c.fade = 0; texels[c.id * 4] = 0; }
      this.resident = this.resident.filter((c) => c.resident);
      this.dirty = true;
    }
    // Load what is wanted while there is room beside everything still resident (fading-out chunks included).
    const used = { blade: 0, stem: 0 };
    for (const c of this.resident) for (const k of KINDS) used[k] += c.data[k].n;
    let deferred = 0;
    for (const { chunk } of ranked) {
      if (!chunk.wanted || chunk.resident) continue;
      if (KINDS.some((k) => used[k] + chunk.data[k].n > this.pools[k].capacity)) { deferred++; continue; }
      for (const k of KINDS) used[k] += chunk.data[k].n;
      chunk.resident = true; chunk.fade = 0;
      this.resident.push(chunk); this.dirty = true;
    }
    this.peak.deferred = Math.max(this.peak.deferred, deferred);
    let changed = cut;
    for (const c of this.resident) {
      const fade = cut ? 1 : THREE.MathUtils.clamp(c.fade + (c.wanted ? dt : -dt) / FADE, 0, 1);
      if (fade !== c.fade) { c.fade = fade; changed = true; }
      if (!c.wanted && c.fade <= 0) { c.resident = false; this.dirty = true; }
      const v = Math.round(c.fade * 255);
      if (texels[c.id * 4] !== v) { texels[c.id * 4] = v; changed = true; }
    }
    if (this.dirty) {
      for (const c of this.resident) if (!c.resident) { texels[c.id * 4] = 0; changed = true; }
      this.resident = this.resident.filter((c) => c.resident);
      this.rebuild();
    }
    if (changed) this.residency.value.needsUpdate = true;
  }

  private rebuild() {
    this.dirty = false;
    for (const c of this.list) c.offset.blade = c.offset.stem = -1;
    for (const kind of KINDS) {
      const pool = this.pools[kind], mesh = pool.mesh;
      let at = 0;
      for (const c of this.resident) {
        const p = c.data[kind];
        c.offset[kind] = at;
        (mesh.instanceMatrix.array as Float32Array).set(p.matrix, at * 16);
        (mesh.instanceColor!.array as Float32Array).set(p.color, at * 3);
        (pool.anchor.array as Float32Array).set(p.anchor, at * 4);
        (pool.style.array as Float32Array).set(p.style, at * 4);
        (pool.wind.array as Float32Array).set(p.wind, at * 2);
        (pool.health.array as Float32Array).set(p.health, at);
        at += p.n;
      }
      mesh.count = at; mesh.visible = at > 0;
      this.peak[kind] = Math.max(this.peak[kind], at);
      for (const [a, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor!, 3], [pool.anchor, 4], [pool.style, 4],
        [pool.wind, 2], [pool.health, 1]] as [THREE.InstancedBufferAttribute, number][]) {
        a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, at) * size); a.needsUpdate = true;
      }
    }
  }

  get meshes() { return KINDS.map((k) => this.pools[k].mesh); }
}
