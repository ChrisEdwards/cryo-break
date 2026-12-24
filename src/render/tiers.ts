// Distance detail for static geometry, with nothing to do per part. A `Tiered` geometry is an ordinary triangle soup that
// also knows, piece by piece, how far off its detail falls below about a pixel, and carries the coarse version to draw
// from there on. `CellMesh` draws a whole room of them: cut into cells a few metres across, each cell culled by the view
// and drawn only as finely as its distance needs, all of it one draw call.
import * as THREE from 'three';
import { weld } from './weld';
import { Tiered, cook, whenMade } from './later';

export { Tiered, eachTier, type TierPiece } from './later';


/** Pixels a metre covers one metre off, at 1080 lines and the game's own lens: what the distances below are reckoned in. */
const LENS = 806;
/** The same for the view being drawn: how many pixels a metre covers one metre off. */
export const lensNow = { value: LENS };
/** Detail this deep is let go once it covers about half a pixel: rubbed edges are bright, and show thinner than they are. */
export const goneBy = (depth: number) => depth * LENS / 0.55;
/** A whole small thing is let go at under two pixels across. */
const TINY = 0.075, vanishesBy = (size: number) => Math.max(5, size * LENS / 1.7);
/** Keep a shape's detail this many times as far: for what outshines its size, such as a lit lens. */
export function keepLonger(g: THREE.BufferGeometry, times: number) { whenMade(g, (t) => { if (t instanceof Tiered) for (const p of t.pieces) p.until *= times; }); }

/** Give a primitive its tiers. `depth` is the largest thing `coarse` leaves out, in metres. */
export function tiered(near: THREE.BufferGeometry, depth: number, coarse?: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const g = near as Tiered, n = near.getAttribute('position').count;
  if (!n) return near;
  near.computeBoundingBox();
  const s = near.boundingBox!.getSize(_v).toArray().sort((a, b) => b - a), size = Math.sqrt(s[0]! * s[1]!);
  near.boundingBox = null;
  if (size < TINY) { g.pieces = [{ n, m: 0, until: vanishesBy(size) }]; return g; }
  const far = coarse?.(), m = far?.getAttribute('position').count ?? 0;
  if (!far || !m || m > n * 0.75) { g.pieces = [{ n, m: 0, until: Infinity }]; return g; }
  g.coarse = far; g.pieces = [{ n, m, until: goneBy(depth) }];
  return g;
}
const _v = new THREE.Vector3();

export interface Cell { box: THREE.Box3; sphere: THREE.Sphere; near: Float32Array; nearAt: Uint32Array; far: Float32Array; farAt: Uint32Array }
const CELL = 4, LONG = 7;
type Internals = { _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _matricesTexture: THREE.DataTexture; _indirectTexture: THREE.DataTexture };

/**
 * A cell's triangles lie in one run: first its fine detail, soonest gone first; then what is always drawn; then the
 * coarse pieces, soonest needed first. So whatever the distance, a cell is one contiguous range, and each bolt and bevel
 * gives way by itself, at its own distance.
 *
 * This borrows BatchedMesh's one-call multi-draw and fills in its ranges itself (tests/tiers.test.ts fails if an upgrade
 * of three moves what it uses).
 */
export class CellMesh extends THREE.BatchedMesh {
  private cells: Cell[] = [];
  /** The cells of the draw's ranges, in their order. */
  private drawn: Cell[] = [];
  /** About `count` cells, to be filled before the first frame. (A few over: a shape on the line between two may fall on
   * the other side in another browser.) */
  constructor(count: number, material: THREE.Material) {
    super(count + 16, 3, 3, material);
    // Every range uses instance 0: where it was built.
    const { _matricesTexture: matrices, _indirectTexture: which } = this as unknown as Internals;
    new THREE.Matrix4().toArray(matrices.image.data as Float32Array);
    matrices.needsUpdate = which.needsUpdate = true;
  }
  fill(cells: Cell[], geometry: THREE.BufferGeometry) {
    if (cells.length > this.maxInstanceCount) throw new Error(`CellMesh: ${cells.length} cells`);
    this.cells = cells;
    this.geometry.dispose(); this.geometry = geometry;
    this.boundingBox = new THREE.Box3(); for (const c of cells) this.boundingBox.union(c.box);
    this.boundingSphere = this.boundingBox.getBoundingSphere(new THREE.Sphere());
    geometry.boundingBox = this.boundingBox.clone(); geometry.boundingSphere = this.boundingSphere.clone();
    // Once it is on the card nothing here reads it again, and a level's worth is hundreds of megabytes. (Its type and length still tell.)
    for (const a of [...Object.values(geometry.attributes), geometry.index!] as THREE.BufferAttribute[]) a.onUpload(() => { a.array = new (a.array.constructor as new (n: number) => THREE.TypedArray)(0); });
    return this;
  }
  /** Seen only through a doorway: the planes of the wedge that opens from the eye through it. Shadows ignore it. */
  within: THREE.Plane[] | null = null;
  override computeBoundingBox() {} override computeBoundingSphere() {}
  override raycast() {}
  /** Finest triangles, all cells: what stands in the room. */
  get standing() { return this.cells.reduce((s, c) => s + c.farAt[0]! - c.nearAt[0]!, 0) / 3; }

  override onBeforeRender = (renderer: THREE.WebGLRenderer, _scene: THREE.Scene, camera: THREE.Camera) => { this.choose(renderer, camera, camera, false); };
  override onBeforeShadow = (renderer: THREE.WebGLRenderer, _object: THREE.Object3D, camera: THREE.Camera, shadow: THREE.Camera) => { this.choose(renderer, camera, shadow, true); };
  /** The cells about to be drawn, with their places in the draw. */
  eachDrawn(see: (cell: Cell, k: number) => void) { for (let k = 0; k < (this as unknown as Internals)._multiDrawCount; k++) see(this.drawn[k]!, k); }
  /** Draw some of them and no others. */
  only(some: readonly number[], draw: () => void) {
    const o = this as unknown as Internals, { _multiDrawStarts: starts, _multiDrawCounts: counts, _multiDrawCount: all } = o;
    o._multiDrawStarts = Int32Array.from(some, (k) => starts[k]!); o._multiDrawCounts = Int32Array.from(some, (k) => counts[k]!); o._multiDrawCount = some.length;
    try { draw(); } finally { o._multiDrawStarts = starts; o._multiDrawCounts = counts; o._multiDrawCount = all; }
  }
  private choose(renderer: THREE.WebGLRenderer, eye: THREE.Camera, view: THREE.Camera, shadow: boolean) {
    const o = this as unknown as Internals, bytes = this.geometry.index!.array.BYTES_PER_ELEMENT;
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
    at.setFromMatrixPosition(eye.matrixWorld);
    // More lines or a longer lens show detail from farther off.
    const lens = eye.projectionMatrix.elements[5]! * renderer.domElement.height / 2, scale = Math.min(1.6, Math.max(0.6, LENS / lens));
    if (!shadow) lensNow.value = lens;
    let k = 0;
    for (const c of this.cells) {
      if (!frustum.intersectsSphere(c.sphere) || !frustum.intersectsBox(c.box) || (!shadow && this.within && !reaches(c.box, this.within))) continue;
      // Shadows are drawn from the coarse version: they come out the same wherever you stand.
      const d = shadow ? Infinity : c.box.distanceToPoint(at) * scale, from = c.nearAt[past(c.near, d)]!, to = c.farAt[past(c.far, d)]!;
      if (to <= from) continue;
      this.drawn[k] = c; o._multiDrawStarts[k] = from * bytes; o._multiDrawCounts[k++] = to - from;
    }
    o._multiDrawCount = k;
  }
}
const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), at = new THREE.Vector3();
/** Whether some of a box lies inside the planes, or within half a metre of it. */
export const reaches = (box: THREE.Box3, planes: THREE.Plane[]) => planes.every(({ normal: n, constant }) => n.x * (n.x > 0 ? box.max.x : box.min.x) + n.y * (n.y > 0 ? box.max.y : box.min.y) + n.z * (n.z > 0 ? box.max.z : box.min.z) + constant > -0.5);
/** How many of the sorted distances are at most d. */
function past(sorted: Float32Array, d: number) { let a = 0, b = sorted.length; while (a < b) { const m = (a + b) >> 1; if (sorted[m]! <= d) a = m + 1; else b = m; } return a; }

const NAMES = ['position', 'normal', 'uv', 'color', 'fine'] as const;
/** Merge soups, tiered or not, into one CellMesh. */
export function cellMesh(parts: THREE.BufferGeometry[], material: THREE.Material): CellMesh {
  const { cells, geometry } = packCells(parts); return new CellMesh(cells.length, material).fill(cells, geometry);
}
/** The work of it, which needs no page: the cells, and one welded geometry they are ranges of. */
export function packCells(parts: THREE.BufferGeometry[]): { cells: Cell[]; geometry: THREE.BufferGeometry } {
  interface Bit { g: THREE.BufferGeometry; from: number; n: number; until: number }
  interface Bin { box: THREE.Box3; near: Bit[]; always: Bit[]; far: Bit[] }
  const bins = new Map<string, Bin>(), a = new THREE.Box3(), b = new THREE.Box3(), centre = new THREE.Vector3(), size = new THREE.Vector3();
  const measure = (g: THREE.BufferGeometry, from: number, n: number, into: THREE.Box3) => {
    const p = g.getAttribute('position').array; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = from * 3, e = (from + n) * 3; i < e; i += 3) {
      const x = p[i]!, y = p[i + 1]!, z = p[i + 2]!;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    into.min.set(x0, y0, z0); into.max.set(x1, y1, z1);
  };
  let total = 0;
  for (const g of parts) {
    const coarse = g instanceof Tiered ? g.coarse : null, count = g.getAttribute('position').count;
    let pieces = g instanceof Tiered ? g.pieces : [];
    if (pieces.reduce((s, p) => s + p.n, 0) !== count) pieces = [{ n: count, m: 0, until: Infinity }];
    let from = 0, low = 0;
    for (const p of pieces) {
      measure(g, from, p.n, a); a.getCenter(centre); a.getSize(size);
      const long = Math.max(size.x, size.y, size.z) > LONG, grid = long ? CELL * 3 : CELL;
      const key = `${long}${Math.floor(centre.x / grid)},${Math.floor(centre.y / grid)},${Math.floor(centre.z / grid)}`;
      let bin = bins.get(key); if (!bin) bins.set(key, (bin = { box: new THREE.Box3(), near: [], always: [], far: [] }));
      bin.box.union(a);
      let { until, m } = p;
      if (m) {
        // Something bent, stretched or mapped anew after it was made no longer matches its coarse version: keep it whole.
        measure(coarse!, low, m, b);
        if (Math.max(b.min.distanceTo(a.min), b.max.distanceTo(a.max)) > 0.035 || remapped(g, from, p.n, coarse!, low, m)) { until = Infinity; m = 0; }
      }
      // No two in step: a row of bolts goes one by one.
      const step = Math.abs(Math.sin(centre.x * 12.9898 + centre.y * 78.233 + centre.z * 37.719) * 43758.5453) % 1;
      if (until < Infinity) until *= 0.88 + 0.24 * step;
      (until < Infinity ? bin.near : bin.always).push({ g, from, n: p.n, until });
      total += p.n;
      if (m) {
        recolour(g, from, p.n, coarse!, low, m);
        bin.far.push({ g: coarse!, from: low, n: m, until }); total += m;
      }
      from += p.n; low += p.m;
    }
  }
  const first = parts[0]!, out = new THREE.BufferGeometry();
  const kept = NAMES.filter((k) => first.getAttribute(k)).map((k) => {
    // A direction needs no more than 16 bits. (Four of them: a vertex's columns start on whole words.)
    if (k === 'normal') return { k, size: 4, array: new Int16Array(total * 4), normalized: true };
    const s = first.getAttribute(k) as THREE.BufferAttribute, Type = s.array.constructor as new (n: number) => THREE.TypedArray;
    return { k, size: s.itemSize, array: new Type(total * s.itemSize), normalized: s.normalized };
  });
  let v = 0;
  const write = ({ g, from, n }: Bit) => { for (const { k, size: w, array } of kept) if (k === 'normal') {
    const from3 = g.getAttribute(k).array as Float32Array;
    for (let i = 0; i < n; i++) {
      const at = (from + i) * 3, x = from3[at]!, y = from3[at + 1]!, z = from3[at + 2]!, k16 = 32767 / Math.max(1, Math.hypot(x, y, z)), to = (v + i) * 4;
      array[to] = Math.round(x * k16); array[to + 1] = Math.round(y * k16); array[to + 2] = Math.round(z * k16);
    }
  } else array.set((g.getAttribute(k).array as Float32Array).subarray(from * w, (from + n) * w), v * w); v += n; };
  const soonest = (p: Bit, q: Bit) => p.until - q.until, cells: Cell[] = [];
  for (const { box, near, always, far } of bins.values()) {
    near.sort(soonest); far.sort(soonest);
    const nearAt = new Uint32Array(near.length + 1), farAt = new Uint32Array(far.length + 1);
    near.forEach((bit, i) => { nearAt[i] = v; write(bit); }); nearAt[near.length] = v;
    always.forEach(write);
    farAt[0] = v; far.forEach((bit, i) => { write(bit); farAt[i + 1] = v; });
    cells.push({ box, sphere: box.getBoundingSphere(new THREE.Sphere()), near: Float32Array.from(near, (q) => q.until), nearAt, far: Float32Array.from(far, (q) => q.until), farAt });
  }
  for (const { k, size: w, array, normalized } of kept) out.setAttribute(k, new THREE.BufferAttribute(array, w, normalized));
  // Welding keeps the triangles' order, so the ranges stand.
  return { cells, geometry: weld(out) };
}

/** Whether the two cover different stretches of texture. */
function remapped(g: THREE.BufferGeometry, from: number, n: number, coarse: THREE.BufferGeometry, low: number, m: number) {
  const span = (of: THREE.BufferGeometry, start: number, count: number) => {
    const uv = of.getAttribute('uv').array; let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
    for (let i = start * 2, e = i + count * 2; i < e; i += 2) { const u = uv[i]!, v = uv[i + 1]!; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    return [u0, v0, u1, v1];
  };
  const a = span(g, from, n), b = span(coarse, low, m);
  return a.some((v, i) => Math.abs(v - b[i]!) > 0.2);
}

/** Give a coarse piece the paint and cold of the piece it stands for. Where those were changed vertex by
 * vertex after it was made (a tank tinted to its level), each of its corners copies the nearest one. */
function recolour(g: THREE.BufferGeometry, from: number, n: number, coarse: THREE.BufferGeometry, low: number, m: number) {
  const c = g.getAttribute('color')?.array, to = coarse.getAttribute('color')?.array;
  if (!c || !to || g.getAttribute('color').itemSize !== 4) return;
  const paint = c[from * 4]!, cold = c[from * 4 + 3]!;
  let own = false;
  for (let i = from * 4, e = i + n * 4; i < e; i += 4) if (c[i] !== paint || c[i + 3] !== cold) { own = true; break; }
  if (!own) { for (let i = low; i < low + m; i++) { to[i * 4] = paint; to[i * 4 + 3] = cold; } return; }
  const p = g.getAttribute('position').array, q = coarse.getAttribute('position').array;
  for (let i = low; i < low + m; i++) {
    let best = Infinity, at = from;
    for (let j = from; j < from + n; j++) { const d = (p[j * 3]! - q[i * 3]!) ** 2 + (p[j * 3 + 1]! - q[i * 3 + 1]!) ** 2 + (p[j * 3 + 2]! - q[i * 3 + 2]!) ** 2; if (d < best) { best = d; at = j; } }
    for (let k = 0; k < 4; k++) to[i * 4 + k] = c[at * 4 + k]!;
  }
}

/** Leave out points that lie within `tol` of the line between those kept. Any number of dimensions. */
export function thin<T extends readonly number[]>(points: T[], tol: number): T[] {
  const n = points.length; if (n < 3) return points;
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const split = (a: number, b: number) => {
    if (b - a < 2) return;
    const p = points[a]!, q = points[b]!, d = p.map((v, i) => q[i]! - v), l2 = d.reduce((s, v) => s + v * v, 0);
    let worst = tol, at = -1;
    for (let i = a + 1; i < b; i++) {
      const r = points[i]!, t = l2 ? Math.min(1, Math.max(0, d.reduce((s, v, k) => s + v * (r[k]! - p[k]!), 0) / l2)) : 0;
      const e = Math.hypot(...d.map((v, k) => r[k]! - p[k]! - v * t));
      if (e > worst) { worst = e; at = i; }
    }
    if (at < 0) return;
    keep[at] = 1; split(a, at); split(at, b);
  };
  split(0, n - 1);
  return points.filter((_, i) => keep[i]);
}
/** `thin` for a closed outline: from its two farthest corners, so that it keeps its shape. */
export function thinLoop<T extends readonly number[]>(loop: T[], tol: number): T[] {
  if (loop.length < 5) return loop;
  let far = 1; const d = (i: number) => Math.hypot(...loop[i]!.map((v, k) => v - loop[0]![k]!));
  for (let i = 2; i < loop.length; i++) if (d(i) > d(far)) far = i;
  const out = [...thin(loop.slice(0, far + 1), tol).slice(0, -1), ...thin([...loop.slice(far), loop[0]!], tol).slice(0, -1)];
  return out.length > 2 ? out : loop;
}
