// COPLANAR OVERLAPS (z-fighting) in static level geometry. Two surfaces of different materials lying in one plane and
// overlapping flicker as the camera moves: the depth test can't tell which is in front (the doorway, window-sill and
// jamb shimmer). This finds every such overlap between the pieces a level pushed, before they are merged:
// triangles are bucketed by plane (oriented normal + offset), and only planes holding more than one material are
// examined, triangle against triangle, for shared area (Sutherland-Hodgman clipping in the plane).
//
// resolveCoplanar() then fixes them where they are made, for every generator at once: details (trim, plates, signs,
// frames) stand a few millimetres proud of the structure they sit on; where two structural surfaces coincide (rooms
// built back to back) the smaller one yields behind the other; between two details the smaller stands proud.
import * as THREE from 'three';
import { Tiered } from '../render/tiers';

export interface Piece {
  mat: string; g: THREE.BufferGeometry;
  /** structure (a room's wall, floor, ceiling): `inner` is the normal of its face that looks into its room */
  structural?: boolean; inner?: THREE.Vector3;
  /** what else decides which mesh it goes into: its room, its batch */
  lot?: string;
}
export interface Overlap {
  i: number; j: number; n: THREE.Vector3; d: number; area: number; at: THREE.Vector3;
  /** the plane's triangles per piece (index into the piece's geometry, in threes) */
  tris: Map<number, number[]>;
  /** an underside with something facing up in the same plane (things standing on a floor): a contact, unseen */
  contact: boolean;
}

/** materials meant to lie on a surface (drawn with polygonOffset) */
const SKIP = /^decal/;
const QN = 400; // normal quantisation: ~0.15 degrees

/** only: look only at planes holding a triangle of one of these pieces (the second pass, after pieces moved) */
export function coplanarOverlaps(pieces: Piece[], o: { tol?: number; minArea?: number; only?: Set<number> } = {}): Overlap[] {
  const tol = o.tol ?? 0.002, minArea = o.minArea ?? 2e-5;
  const pk = (nx: number, ny: number, nz: number, dq: number) => ((Math.round(nx * QN) + QN) * (2 * QN + 1) + (Math.round(ny * QN) + QN)) * (2 * QN + 1) * 1048576 + (Math.round(nz * QN) + QN) * 1048576 + (dq + 524288);
  // pass 1, numbers only (millions of triangles): each triangle's plane key, and per key the first material seen or
  // a marker that several share it
  // per triangle only its table slot and its plane offset (8 bytes: a million triangles, every load)
  const ds: Float32Array[] = [], slots: Int32Array[] = [];
  let total = 0; for (const pc of pieces) { const pos = pc.g.getAttribute('position'); total += Math.floor((pc.g.index ? pc.g.index.count : pos.count) / 3); }
  // per plane key: the first material seen, or -1 when several share it (an open-addressing table: a Map with
  // 50-bit number keys boxes every one of a million lookups)
  const first = new F64Table(total); // sized for every triangle: never grows, so slots stay put
  const matId = new Map<string, number>(), touched = o.only ? new Uint8Array(first.vals.length) : null;
  pieces.forEach((pc, pi) => {
    const pos = pc.g.getAttribute('position'), idx = pc.g.index, count = idx ? idx.count : pos.count, nt = Math.floor(count / 3);
    const D = new Float32Array(nt), S = new Int32Array(nt).fill(-1); ds.push(D); slots.push(S);
    if (SKIP.test(pc.mat)) return;
    let mid = matId.get(pc.mat); if (mid === undefined) matId.set(pc.mat, (mid = matId.size));
    const P = pos.array as Float32Array, mine = !!touched && o.only!.has(pi);
    let lastKey = NaN, lastSlot = -1;
    for (let t = 0; t < nt; t++) {
      const i0 = idx ? idx.getX(t * 3) * 3 : t * 9, i1 = idx ? idx.getX(t * 3 + 1) * 3 : t * 9 + 3, i2 = idx ? idx.getX(t * 3 + 2) * 3 : t * 9 + 6;
      const ax = P[i0]!, ay = P[i0 + 1]!, az = P[i0 + 2]!, bx = P[i1]!, by = P[i1 + 1]!, bz = P[i1 + 2]!;
      // (c - b) x (a - b): the winding three uses for front faces
      const ux = P[i2]! - bx, uy = P[i2 + 1]! - by, uz = P[i2 + 2]! - bz, vx = ax - bx, vy = ay - by, vz = az - bz;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz); if (len < 1e-7) continue;
      nx /= len; ny /= len; nz /= len;
      const d = nx * ax + ny * ay + nz * az, key = pk(nx, ny, nz, Math.round(d / tol));
      D[t] = d;
      // a quad's two triangles share a plane: reuse the slot (the table is big; every probe is a cache miss)
      if (key === lastKey) { S[t] = lastSlot; continue; }
      const slot = first.slot(key), f = first.vals[slot]!; S[t] = slot; if (mine) touched![slot] = 1;
      if (f === EMPTY) first.vals[slot] = mid; else if (f !== mid && f !== -1) first.vals[slot] = -1;
      lastKey = key; lastSlot = slot;
    }
  });
  // a key is worth a look if it, or a neighbouring offset bucket (a plane on a bucket edge), holds another material
  const hotSlot = new Uint8Array(first.vals.length), HOT = 1, UNDER = 2;
  let anyHot = false;
  for (let i = 0; i < first.vals.length; i++) {
    // (in a later round only a moved piece's planes, and what neighbours them, can be: a small part of the table)
    const m = first.vals[i]!; if (m === EMPTY || (touched && !touched[i])) continue;
    if (m === -1) { hotSlot[i] = 1; anyHot = true; }
    for (const dd of [-1, 1]) {
      const key = first.keys[i]! + dd, o2 = first.get(key);
      if (o2 === EMPTY || o2 === m) continue;
      hotSlot[i] = 1; hotSlot[first.slot(key)] = 1; anyHot = true;
    }
  }
  // undersides (normal down) that are hot: the upward-facing plane at the same height is gathered with them, so each
  // overlap can tell whether it lies ON something (a thing standing on a floor: a contact nobody sees)
  const QW = 2 * QN + 1, decode = (k: number) => { const dp = k % 1048576, r = (k - dp) / 1048576, iz = r % QW, r2 = (r - iz) / QW, iy = r2 % QW, ix = (r2 - iy) / QW; return [ix, iy, iz, dp] as const; };
  const oppOf = new Map<number, number>(); // up-facing key -> the hot down-facing key it lies under
  for (let i = 0; i < first.vals.length; i++) {
    if (!(hotSlot[i]! & HOT)) continue;
    const [ix, iy, iz, dp] = decode(first.keys[i]!);
    if ((iy - QN) / QN > -0.7) continue;
    const ok = (((2 * QN - ix) * QW + (2 * QN - iy)) * QW + (2 * QN - iz)) * 1048576 + (1048576 - dp);
    for (const dd of [-1, 0, 1]) if (first.get(ok + dd) !== EMPTY) { oppOf.set(ok + dd, first.keys[i]!); hotSlot[first.slot(ok + dd)]! |= UNDER; }
  }
  const groups = new Map<number, number[]>(); // canonical key -> piece, tri pairs
  const canon = (k: number) => { let c = k; for (;;) { const v2 = first.get(c - 1); if (v2 === EMPTY || !(hotSlot[first.slot(c - 1)]! & HOT)) break; c--; } return c; };
  const opp = new Map<number, number[]>(); // canonical down key -> the up-facing triangles under it
  if (anyHot) pieces.forEach((_, pi) => {
    const S = slots[pi]!;
    for (let t = 0; t < S.length; t++) {
      const sl = S[t]!; if (sl < 0) continue;
      const look = hotSlot[sl]!; if (!look) continue;
      if (look & UNDER) { const dk = oppOf.get(first.keys[sl]!); if (dk !== undefined) { const c = canon(dk); let l = opp.get(c); if (!l) opp.set(c, (l = [])); l.push(pi, t); } }
      if (!(look & HOT)) continue;
      // canonical: the lowest hot key in this run of neighbours
      const c = canon(first.keys[sl]!);
      let l = groups.get(c); if (!l) groups.set(c, (l = [])); l.push(pi, t);
    }
  });
  const out: Overlap[] = [];
  const tri2 = (pi: number, t: number, u: THREE.Vector3, v: THREE.Vector3) => {
    const g = pieces[pi]!.g, pos = g.getAttribute('position'), idx = g.index, r: THREE.Vector2[] = [];
    for (let k = 0; k < 3; k++) { _a.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + k) : t * 3 + k); r.push(new THREE.Vector2(_a.dot(u), _a.dot(v))); }
    return r;
  };
  // Neighbouring buckets chain: a floor, the trim 2 mm over it and the plate 2 mm over that share one key run. Cut each
  // run where the real offsets part by more than the tolerance; inside a cut, every pair is judged by its own distance.
  // (Measuring against the run's first triangle instead dropped whole floors: the Pump Hall sill flickered for weeks.)
  const planes: { gk: number; tris: number[] }[] = [];
  for (const [gk, tris] of groups) {
    const order = Array.from({ length: tris.length / 2 }, (_, k) => k * 2).sort((a, b) => ds[tris[a]!]![tris[a + 1]!]! - ds[tris[b]!]![tris[b + 1]!]!);
    let run: number[] = [], last = NaN;
    for (const k of order) {
      const at = ds[tris[k]!]![tris[k + 1]!]!;
      if (at - last > tol) { planes.push({ gk, tris: run }); run = []; }
      run.push(tris[k]!, tris[k + 1]!); last = at;
    }
    planes.push({ gk, tris: run });
  }
  for (const { gk, tris } of planes) {
    const p0 = tris[0]!, t0 = tris[1]!, byPiece = new Map<number, number[]>();
    const n = triNormal(pieces[p0]!.g, t0), d = ds[p0]![t0]!, reach = ds[tris[tris.length - 2]!]![tris[tris.length - 1]!]! - d + tol;
    if (tris.length < 4 || tris.every((v, k) => k % 2 || pieces[v]!.mat === pieces[p0]!.mat)) continue;
    const u = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(n).normalize() : new THREE.Vector3(1, 0, 0).cross(n).normalize(), v = n.clone().cross(u);
    // what lies under this underside, on a 1 m grid in the plane's own coordinates
    const under = new Map<string, { p: THREE.Vector2[]; size: number }[]>(), ol = opp.get(gk);
    if (ol) for (let k = 0; k < ol.length; k += 2) {
      const below = -ds[ol[k]!]![ol[k + 1]!]!;
      if (below < d - tol || below > d + reach) continue;
      const p = tri2(ol[k]!, ol[k + 1]!, u, v), e = { p, size: size(pieces[ol[k]!]!.g) };
      for (let gx = Math.floor(Math.min(p[0]!.x, p[1]!.x, p[2]!.x)); gx <= Math.floor(Math.max(p[0]!.x, p[1]!.x, p[2]!.x)); gx++)
        for (let gy = Math.floor(Math.min(p[0]!.y, p[1]!.y, p[2]!.y)); gy <= Math.floor(Math.max(p[0]!.y, p[1]!.y, p[2]!.y)); gy++) { const key = gx + ',' + gy; const l = under.get(key); if (l) l.push(e); else under.set(key, [e]); }
    }
    // a thing rests on something bigger than itself (a crate on the floor), never on a trim strip under a wall
    const resting = (x: number, y: number, s: number) => (under.get(Math.floor(x) + ',' + Math.floor(y)) ?? []).some((e) => e.size >= s && inTri(x, y, e.p));
    const T: { pi: number; t: number; d: number; p: THREE.Vector2[]; x0: number; y0: number; x1: number; y1: number }[] = [];
    for (let k = 0; k < tris.length; k += 2) {
      const pi = tris[k]!, t = tris[k + 1]!;
      const p = tri2(pi, t, u, v);
      const bl = byPiece.get(pi); if (bl) bl.push(t); else byPiece.set(pi, [t]);
      T.push({ pi, t, d: ds[pi]![t]!, p, x0: Math.min(p[0]!.x, p[1]!.x, p[2]!.x), y0: Math.min(p[0]!.y, p[1]!.y, p[2]!.y), x1: Math.max(p[0]!.x, p[1]!.x, p[2]!.x), y1: Math.max(p[0]!.y, p[1]!.y, p[2]!.y) });
    }
    // broad phase: sweep along x
    T.sort((a, b) => a.x0 - b.x0);
    const pair = new Map<number, Overlap>();
    for (let a = 0; a < T.length; a++) {
      const A = T[a]!;
      for (let b = a + 1; b < T.length && T[b]!.x0 < A.x1; b++) {
        const B = T[b]!;
        if (A.pi === B.pi || pieces[A.pi]!.mat === pieces[B.pi]!.mat || B.y0 >= A.y1 || A.y0 >= B.y1 || Math.abs(A.d - B.d) > tol) continue;
        const poly = clip(A.p, B.p), area = polyArea(poly);
        if (area < 1e-7) continue;
        if (gap(pieces[A.pi]!.g, A.t, polyArea(A.p), pieces[B.pi]!.g, B.t, polyArea(B.p)) > tol * 1.25) continue;
        const i = Math.min(A.pi, B.pi), j = Math.max(A.pi, B.pi), k2 = i * 1e7 + j;
        const cx = poly.reduce((s, q) => s + q.x, 0) / poly.length, cy = poly.reduce((s, q) => s + q.y, 0) / poly.length;
        if (under.size && resting(cx, cy, Math.max(size(pieces[A.pi]!.g), size(pieces[B.pi]!.g)))) continue; // this patch lies on something facing up: a contact, unseen
        const f = pair.get(k2);
        if (f) { if (area > f.area) f.at = u.clone().multiplyScalar(cx).addScaledVector(v, cy).addScaledVector(n, A.d); f.area += area; }
        else pair.set(k2, { i, j, n: n.clone(), d: A.d, area, at: u.clone().multiplyScalar(cx).addScaledVector(v, cy).addScaledVector(n, A.d), tris: byPiece, contact: false });
      }
    }
    for (const f of pair.values()) if (f.area >= minArea) out.push(f);
  }
  return out;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
/** a triangle's unit normal, (c - b) x (a - b) as for front faces */
function triNormal(g: THREE.BufferGeometry, t: number) {
  const pos = g.getAttribute('position'), idx = g.index, at = (k: number) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  _a.fromBufferAttribute(pos, at(0)); _b.fromBufferAttribute(pos, at(1)); _c.fromBufferAttribute(pos, at(2));
  return _c.sub(_b).cross(_a.sub(_b)).normalize().clone();
}

/**
 * How far apart two triangles really are: the smaller one's centre from the larger one's plane. A plane's offset is
 * measured from the world's origin, so a thin facet (a ladder's rung) a hundred metres out, whose normal is only as good
 * as its rounded corners, can look centimetres from where it is and land on the surface beneath it.
 */
function gap(ga: THREE.BufferGeometry, ta: number, areaA: number, gb: THREE.BufferGeometry, tb: number, areaB: number) {
  if (areaB > areaA) return gap(gb, tb, areaB, ga, ta, areaA);
  const n = triNormal(ga, ta), corner = (g: THREE.BufferGeometry, t: number, k: number, to: THREE.Vector3) => to.fromBufferAttribute(g.getAttribute('position'), g.index ? g.index.getX(t * 3 + k) : t * 3 + k);
  const on = corner(ga, ta, 0, _a);
  let sum = 0;
  for (let k = 0; k < 3; k++) sum += corner(gb, tb, k, _b).sub(on).dot(n);
  return Math.abs(sum / 3);
}

const EMPTY = -2;
/** number -> int32, open addressing with linear probing (keys are exact integers below 2^53) */
class F64Table {
  keys: Float64Array; vals: Int32Array; private mask: number; n = 0;
  constructor(expect: number) { let cap = 16; while (cap < expect * 2) cap *= 2; this.keys = new Float64Array(cap); this.vals = new Int32Array(cap).fill(EMPTY); this.mask = cap - 1; }
  private hash(k: number) { const lo = k % 4294967296 | 0, hi = (k / 4294967296) | 0; return (Math.imul(lo ^ Math.imul(hi, 0x9e3779b1), 0x85ebca6b) ^ (lo >>> 13)) & this.mask; }
  /** the slot for k: its own, or the empty one it would take (claimed for k) */
  slot(k: number): number {
    let i = this.hash(k);
    while (this.vals[i] !== EMPTY && this.keys[i] !== k) i = (i + 1) & this.mask;
    if (this.vals[i] === EMPTY) { this.keys[i] = k; if (++this.n * 2 > this.keys.length) { this.grow(); return this.slot(k); } }
    return i;
  }
  get(k: number) { let i = this.hash(k); while (this.vals[i] !== EMPTY) { if (this.keys[i] === k) return this.vals[i]!; i = (i + 1) & this.mask; } return EMPTY; }
  set(k: number, v: number) { const i = this.slot(k); this.vals[i] = v; }
  forEach(f: (k: number, v: number) => void) { for (let i = 0; i < this.vals.length; i++) if (this.vals[i] !== EMPTY) f(this.keys[i]!, this.vals[i]!); }
  private grow() {
    const ok = this.keys, ov = this.vals; this.keys = new Float64Array(ok.length * 2); this.vals = new Int32Array(ov.length * 2).fill(EMPTY); this.mask = this.keys.length - 1; this.n = 0;
    for (let i = 0; i < ov.length; i++) if (ov[i] !== EMPTY) { const j = this.slot(ok[i]!); this.vals[j] = ov[i]!; }
  }
}

/** how much surface a piece has (its bounding box's): the smaller of two overlapping pieces is the one that moves */
function size(g: THREE.BufferGeometry) { if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingBox!.getSize(_a); return s.x * s.y + s.y * s.z + s.z * s.x; }

/**
 * Separate every coplanar overlap (see the header). Per plane the overlapping pieces are layered: a room's own face
 * (structure seen from inside its room) at 0, other visible structure stepping behind it (smaller first), the back
 * faces of neighbouring rooms behind everything, each detail one layer above whatever it overlaps, so stacks of three
 * or more (slab, plate, grating) come apart in order. eps: the step between layers (4 mm stays resolved by the depth
 * buffer to ~45 m with a 3 cm near plane, and is invisible as a step).
 *  - structure moves only the face in that plane (its vertices, along the normal): a wall shared by two rooms can
 *    yield on both of its sides, and the step hides in the wall's own thickness
 *  - a detail moves whole (no cracks along its edges); where two planes ask for opposite moves, the larger visible
 *    overlap wins
 * Returns how many pieces moved.
 */
export function resolveCoplanar(pieces: Piece[], eps = 0.004, log?: Move[]): number {
  const moved = new Set<number>(), make = (m: Move) => { log?.push(m); move(pieces, m); moved.add(m.pi); };
  for (let pass = 0; pass < 4; pass++) {
    // later passes look only where an earlier one moved something (a piece stepped into another's plane)
    const list = coplanarOverlaps(pieces, pass ? { only: new Set(moved) } : {});
    if (!list.length) break;
    // group the overlaps by plane (they share one tris map per plane)
    const planes = new Map<Map<number, number[]>, Overlap[]>();
    // contacts (the undersides of things standing on a floor) are left alone: moving them only pushes the thing into
    // what it stands on (a flush inlay would sink out of sight)
    for (const f of list) { if (f.contact) continue; const l = planes.get(f.tris); if (l) l.push(f); else planes.set(f.tris, [f]); }
    const whole = new Map<number, { v: THREE.Vector3; score: number; tris: number[] }[]>();
    const faces: { pi: number; tris: number[]; v: THREE.Vector3 }[] = [];
    for (const [tris, fs] of planes) {
      const n = fs[0]!.n, nb = new Map<number, Set<number>>(), area = new Map<number, number>();
      for (const f of fs) for (const [a, b] of [[f.i, f.j], [f.j, f.i]] as const) { let sN = nb.get(a); if (!sN) nb.set(a, (sN = new Set())); sN.add(b); area.set(a, (area.get(a) ?? 0) + f.area); }
      // rank: 0 a room's own face, 1 other structure seen from its room... 2 detail, 3 a back face of structure
      const rank = (id: number) => { const P = pieces[id]!; if (!P.structural) return 1; return P.inner && P.inner.dot(n) > 0.98 ? 0 : 2; };
      const ids = [...nb.keys()].sort((a, b) => rank(a) - rank(b) || size(pieces[b]!.g) - size(pieces[a]!.g) || (pieces[a]!.mat < pieces[b]!.mat ? -1 : 1));
      const layer = new Map<number, number>();
      // a run of planes can hold two faces of one piece: only the triangles that overlapped are its face here. Each is
      // measured by its own normal: a bent facet a tenth of a degree off shares the run, and a hundred metres out that is
      // a hand's width
      const own = (id: number) => (tris.get(id) ?? []).filter((t) => { const g = pieces[id]!.g, m = triNormal(g, t), at = m.dot(_a.fromBufferAttribute(g.getAttribute('position'), g.index ? g.index.getX(t * 3) : t * 3)); return fs.some((f) => (f.i === id || f.j === id) && Math.abs(f.d - at) < 0.0025); });
      for (const id of ids) {
        const below = [...nb.get(id)!].filter((o) => layer.has(o)).map((o) => layer.get(o)!), r = rank(id);
        const L = !below.length ? 0 : r === 1 ? Math.max(0, ...below) + 1 : Math.min(0, ...below) - 1;
        layer.set(id, L);
        if (!L) continue;
        const v = n.clone().multiplyScalar(L * eps);
        if (r === 1) { const w = whole.get(id) ?? []; w.push({ v, score: area.get(id)! * (n.y < -0.7 ? 0.1 : 1), tris: own(id) }); whole.set(id, w); }
        else faces.push({ pi: id, tris: own(id), v });
      }
    }
    // details: one move each, the strongest request per axis
    for (const [pi, reqs] of whole) {
      reqs.sort((a, b) => b.score - a.score);
      const keep: THREE.Vector3[] = [];
      for (const r of reqs) {
        if (!keep.some((k) => Math.abs(k.clone().normalize().dot(r.v.clone().normalize())) > 0.98)) keep.push(r.v);
        // a request the piece can't honour whole (it moves the other way): that face retreats into the piece instead,
        // so what it overlaps ends up in front; its sides overhang it by a hair (a skirt, never a slit)
        else if (!keep.some((k) => k.clone().normalize().dot(r.v.clone().normalize()) > 0.98)) faces.push({ pi, tris: r.tris, v: r.v.clone().negate() });
      }
      const dv = keep.reduce((a, b) => a.add(b), new THREE.Vector3());
      make({ pi, x: dv.x, y: dv.y, z: dv.z });
    }
    // structure: only the face in that plane
    for (const f of faces) make({ pi: f.pi, x: f.v.x, y: f.v.y, z: f.v.z, tris: f.tris });
    if (!whole.size && !faces.length) break;
  }
  return moved.size;
}

/** One step of resolveCoplanar: a piece shifted whole, or only the named triangles of it. */
export interface Move { pi: number; x: number; y: number; z: number; tris?: number[] }
export function move(pieces: Piece[], { pi, x, y, z, tris }: Move) {
  const g = pieces[pi]!.g;
  g.boundingBox = null; g.boundingSphere = null;
  if (!tris) { g.translate(x, y, z); g.boundingBox = null; g.boundingSphere = null; return; }
  const pos = g.getAttribute('position') as THREE.BufferAttribute, idx = g.index, done = new Set<number>();
  if (g instanceof Tiered && g.coarse) followFace(g, tris, g.coarse, new THREE.Vector3(x, y, z));
  for (const t of tris) for (let k = 0; k < 3; k++) {
    const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k; if (done.has(vi)) continue; done.add(vi);
    pos.setXYZ(vi, pos.getX(vi) + x, pos.getY(vi) + y, pos.getZ(vi) + z);
  }
  pos.needsUpdate = true;
}

/** Move the same face of a shape's coarse version (render/tiers.ts), which has its own triangles. */
function followFace(g: THREE.BufferGeometry, tris: number[], coarse: THREE.BufferGeometry, v: THREE.Vector3) {
  if (!tris.length) return;
  const from = g.getAttribute('position'), to = coarse.getAttribute('position') as THREE.BufferAttribute, n = v.clone().normalize(), box = new THREE.Box3(), p = new THREE.Vector3();
  for (const t of tris) for (let k = 0; k < 3; k++) box.expandByPoint(p.fromBufferAttribute(from, g.index ? g.index.getX(t * 3 + k) : t * 3 + k));
  const d = n.dot(p); box.expandByScalar(0.02);
  for (let i = 0; i < to.count; i += 3) {
    if ([0, 1, 2].every((k) => box.containsPoint(p.fromBufferAttribute(to, i + k)) && Math.abs(n.dot(p) - d) < 0.002)) for (let k = 0; k < 3; k++) to.setXYZ(i + k, to.getX(i + k) + v.x, to.getY(i + k) + v.y, to.getZ(i + k) + v.z);
  }
}

/** Sutherland-Hodgman: a polygon clipped by a convex polygon (either winding) */
function clip(subject: THREE.Vector2[], clipPoly: THREE.Vector2[]): THREE.Vector2[] {
  let out = subject;
  const ccw = signedArea(clipPoly) > 0;
  for (let i = 0; i < clipPoly.length && out.length; i++) {
    const A = clipPoly[i]!, B = clipPoly[(i + 1) % clipPoly.length]!, input = out; out = [];
    const inside = (p: THREE.Vector2) => { const s = (B.x - A.x) * (p.y - A.y) - (B.y - A.y) * (p.x - A.x); return ccw ? s >= -1e-9 : s <= 1e-9; };
    for (let k = 0; k < input.length; k++) {
      const P = input[k]!, Q = input[(k + 1) % input.length]!, pin = inside(P), qin = inside(Q);
      if (pin) out.push(P);
      if (pin !== qin) {
        const rx = Q.x - P.x, ry = Q.y - P.y, sx = B.x - A.x, sy = B.y - A.y, den = rx * sy - ry * sx;
        if (Math.abs(den) > 1e-12) { const t = ((A.x - P.x) * sy - (A.y - P.y) * sx) / den; out.push(new THREE.Vector2(P.x + rx * t, P.y + ry * t)); }
      }
    }
  }
  return out;
}
/** point in triangle (either winding, edges count) */
function inTri(x: number, y: number, p: THREE.Vector2[]) {
  const s = (a: THREE.Vector2, b: THREE.Vector2) => (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
  const d1 = s(p[0]!, p[1]!), d2 = s(p[1]!, p[2]!), d3 = s(p[2]!, p[0]!);
  return !((d1 < -1e-9 || d2 < -1e-9 || d3 < -1e-9) && (d1 > 1e-9 || d2 > 1e-9 || d3 > 1e-9));
}
const signedArea = (p: THREE.Vector2[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; s += a.x * b.y - b.x * a.y; } return s / 2; };
const polyArea = (p: THREE.Vector2[]) => (p.length < 3 ? 0 : Math.abs(signedArea(p)));
