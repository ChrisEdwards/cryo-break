// UNIQUE SKINS, layout half. A hero model (the Foundry Titan) gets one texture atlas in which every piece owns its own
// region, so its paint, markings and wear are drawn for THAT piece: a stencil sized to the plate, chips on the plate's
// real edges, oil running down from its real fittings. Tiling materials can't do that.
//
// Each piece is UV-mapped by projection in its own frame, before it is placed (`at()`):
//  - 'box'    every triangle onto the bounding-box face its normal points at (plates, castings, housings)
//  - 'wrap'   cylindrical round an axis (default local y), caps planar (pistons, pins, stacks, joint balls)
//  - 'native' the geometry's own uv scaled to metres (tubes: u along the hose, v round it)
// Faces are then shelf-packed at one texel density (fitted to fill the atlas) and the UVs written.
//
// Build twice: once to MEASURE (record every piece, then `pack()`), then for real (same calls in the same order: each
// piece takes the region recorded for it). Pieces with the same `share` key reuse one region (pistons, fingers).
import * as THREE from 'three';

export type Axis = '+x' | '-x' | '+y' | '-y' | '+z' | '-z' | 'wrap';
const AXES: Axis[] = ['+x', '-x', '+y', '-y', '+z', '-z', 'wrap'];

export interface MapSpec {
  map?: 'box' | 'wrap' | 'native';
  /** wrap: the axis to wrap round, in the piece's frame (default +y) */
  axis?: THREE.Vector3;
  /** native: the uv rectangle's size in metres [along u, along v] */
  native?: [number, number];
  /** texel density multiplier (hero pieces > 1, hidden ones < 1) */
  detail?: number;
  /** pieces with the same key share one region (they must measure the same) */
  share?: string;
  /** faces nobody sees (the back of a bolted-on plate): mapped at a fifth of the density */
  hide?: Axis[];
}

/** one face of a piece: its size in metres and, once packed, its pixel rect in the atlas (top-left origin, no gutter) */
export interface Face<S> {
  spec: S; axis: Axis; w: number; h: number;
  /** which borders are real geometric edges (paint wears there) */
  edgeX: boolean; edgeY: boolean;
  /** for wrap faces: the x (metres) that faces the piece's -z (its front) */
  front: number;
  px: number; py: number; pw: number; ph: number;
  /** index in the atlas's face list (stable across builds) */
  id: number;
}

interface Proj { tri: Uint8Array; xm: Float32Array; ym: Float32Array; dims: Map<Axis, { w: number; h: number; edgeX: boolean; edgeY: boolean; front: number }> }

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();

/** project a non-indexed geometry: per triangle the face it maps to, per vertex its face-local metres (x right, y up) */
export function project(g: THREE.BufferGeometry, s: MapSpec): Proj {
  const pos = g.getAttribute('position') as THREE.BufferAttribute, nv = pos.count, nt = nv / 3;
  const tri = new Uint8Array(nt), xm = new Float32Array(nv), ym = new Float32Array(nv);
  const dims = new Map<Axis, { w: number; h: number; edgeX: boolean; edgeY: boolean; front: number }>();
  const mode = s.map ?? 'box';
  if (mode === 'native') {
    const uv = g.getAttribute('uv') as THREE.BufferAttribute, [L, C] = s.native ?? [1, 1];
    for (let i = 0; i < nv; i++) { xm[i] = uv.getX(i) * L; ym[i] = uv.getY(i) * C; }
    tri.fill(AXES.indexOf('wrap'));
    dims.set('wrap', { w: L, h: C, edgeX: true, edgeY: false, front: L / 2 });
    return { tri, xm, ym, dims };
  }
  // the projection frame: wrap turns its axis onto +y
  const q = s.axis ? new THREE.Quaternion().setFromUnitVectors(s.axis.clone().normalize(), new THREE.Vector3(0, 1, 0)) : null;
  const P = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) { _a.fromBufferAttribute(pos, i); if (q) _a.applyQuaternion(q); P[i * 3] = _a.x; P[i * 3 + 1] = _a.y; P[i * 3 + 2] = _a.z; }
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]!; if (v < mn[k]!) mn[k] = v; if (v > mx[k]!) mx[k] = v; }
  const ext = [0, 1, 2].map((k) => Math.max(0.01, mx[k]! - mn[k]!)) as [number, number, number];
  const cx = (mn[0]! + mx[0]!) / 2, cz = (mn[2]! + mx[2]!) / 2;
  let R = 0;
  if (mode === 'wrap') for (let i = 0; i < nv; i++) R = Math.max(R, Math.hypot(P[i * 3]! - cx, P[i * 3 + 2]! - cz));
  R = Math.max(R, 0.01);
  const used = new Set<Axis>();
  const ang = [0, 0, 0];
  for (let t = 0; t < nt; t++) {
    const o = t * 9;
    _a.set(P[o]!, P[o + 1]!, P[o + 2]!); _b.set(P[o + 3]!, P[o + 4]!, P[o + 5]!); _c.set(P[o + 6]!, P[o + 7]!, P[o + 8]!);
    _c.sub(_a); _b.sub(_a); _n.crossVectors(_b, _c); // (b-a) x (c-a)
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    let axis: Axis;
    if (mode === 'wrap' && ay < 0.7 * _n.length()) axis = 'wrap';
    else if (mode === 'wrap') axis = _n.y > 0 ? '+y' : '-y';
    else axis = ax >= ay && ax >= az ? (_n.x > 0 ? '+x' : '-x') : ay >= az ? (_n.y > 0 ? '+y' : '-y') : (_n.z > 0 ? '+z' : '-z');
    tri[t] = AXES.indexOf(axis); used.add(axis);
    if (axis === 'wrap') {
      // angle round the axis, 0 at -z (the front), unwrapped across the seam at +z
      for (let k = 0; k < 3; k++) ang[k] = Math.atan2(-(P[o + k * 3]! - cx), -(P[o + k * 3 + 2]! - cz));
      if (Math.max(ang[0]!, ang[1]!, ang[2]!) - Math.min(ang[0]!, ang[1]!, ang[2]!) > Math.PI) for (let k = 0; k < 3; k++) if (ang[k]! < 0) ang[k]! += Math.PI * 2;
      for (let k = 0; k < 3; k++) { const v = t * 3 + k; xm[v] = (ang[k]! + Math.PI) * R; ym[v] = P[o + k * 3 + 1]! - mn[1]!; }
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const v = t * 3 + k, x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!;
      // as seen from outside the face, upright (top faces: the front at the top of the image)
      switch (axis) {
        case '+z': xm[v] = x - mn[0]!; ym[v] = y - mn[1]!; break;
        case '-z': xm[v] = mx[0]! - x; ym[v] = y - mn[1]!; break;
        case '+x': xm[v] = mx[2]! - z; ym[v] = y - mn[1]!; break;
        case '-x': xm[v] = z - mn[2]!; ym[v] = y - mn[1]!; break;
        case '+y': xm[v] = x - mn[0]!; ym[v] = mx[2]! - z; break;
        case '-y': xm[v] = mx[0]! - x; ym[v] = mx[2]! - z; break;
      }
    }
  }
  for (const a of used) {
    if (a === 'wrap') dims.set(a, { w: R * (Math.PI * 2 + 0.6), h: ext[1], edgeX: false, edgeY: true, front: Math.PI * R });
    else if (a === '+z' || a === '-z') dims.set(a, { w: ext[0], h: ext[1], edgeX: true, edgeY: true, front: ext[0] / 2 });
    else if (a === '+x' || a === '-x') dims.set(a, { w: ext[2], h: ext[1], edgeX: true, edgeY: true, front: a === '+x' ? ext[2] : 0 });
    else dims.set(a, { w: ext[0], h: ext[2], edgeX: true, edgeY: true, front: ext[0] / 2 });
  }
  return { tri, xm, ym, dims };
}

/** gutter round every face, in pixels: mip levels 0-2 never sample a neighbour */
export const GUTTER = 5;

export class SkinAtlas<S extends MapSpec> {
  faces: Face<S>[] = [];
  private pieces: { faces: Face<S>[]; share?: string }[] = [];
  private shared = new Map<string, Face<S>[]>();
  private cursor = 0; private mode: 'idle' | 'measure' | 'build' = 'idle';
  /** pixels per metre, set by pack() */
  density = 0;
  constructor(public size = 2048) {}
  get packed() { return this.density > 0; }
  /** a measuring build is running (pieces get no UVs yet: nothing built now may be cached) */
  get measuring() { return this.mode === 'measure'; }

  /** measure pass: run the build, then fit the faces into the atlas */
  measure(build: () => void) {
    this.pieces = []; this.faces = []; this.shared.clear();
    this.mode = 'measure'; build(); this.mode = 'idle';
    this.pack();
  }
  /** a real build (after measure): every piece takes the region it measured into */
  build<T>(fn: () => T): T {
    this.cursor = 0; this.mode = 'build';
    try { const out = fn(); if (this.cursor !== this.pieces.length) throw new Error('skin: fewer pieces than were measured'); return out; } finally { this.mode = 'idle'; }
  }

  /** UV-map one piece (call on the geometry in its own frame, before placing it). Returns the geometry. */
  piece<G extends THREE.BufferGeometry>(g: G, spec: S): G {
    const geo = g.index ? (g.toNonIndexed() as G) : g;
    if (geo !== g) { g.setIndex(null); for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.getAttribute(k)); }
    const pr = project(g, spec);
    if (this.mode === 'measure') { this.record(pr, spec); return g; }
    if (this.mode !== 'build') throw new Error('skin: piece() outside measure() / build()');
    const rec = this.pieces[this.cursor++];
    if (!rec) throw new Error('skin: more pieces than were measured');
    const S = this.size, uv = new Float32Array(pr.xm.length * 2);
    const byAxis = new Map(rec.faces.map((f) => [f.axis, f]));
    for (let v = 0; v < pr.xm.length; v++) {
      const f = byAxis.get(AXES[pr.tri[(v / 3) | 0]!]!);
      if (!f) throw new Error('skin: a piece changed shape since it was measured');
      uv[v * 2] = (f.px + (pr.xm[v]! / f.w) * f.pw) / S;
      uv[v * 2 + 1] = 1 - (f.py + (1 - pr.ym[v]! / f.h) * f.ph) / S;
    }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }

  private record(pr: Proj, spec: S) {
    const key = spec.share;
    const prev = key ? this.shared.get(key) : undefined;
    if (prev) {
      for (const f of prev) { const d = pr.dims.get(f.axis); if (!d || Math.abs(d.w - f.w) > 0.01 * f.w + 1e-3 || Math.abs(d.h - f.h) > 0.01 * f.h + 1e-3) throw new Error(`skin: pieces sharing '${key}' differ in shape`); }
      this.pieces.push({ faces: prev, share: key }); return;
    }
    const faces: Face<S>[] = [];
    for (const a of AXES) {
      const d = pr.dims.get(a); if (!d) continue;
      const f: Face<S> = { spec, axis: a, ...d, px: 0, py: 0, pw: 0, ph: 0, id: this.faces.length };
      faces.push(f); this.faces.push(f);
    }
    this.pieces.push({ faces, share: key });
    if (key) this.shared.set(key, faces);
  }

  /** pack every face (skyline, tallest first) at the highest density that fits */
  pack() {
    const S = this.size, G = GUTTER;
    // undersides of boxes are seldom seen: half the density; faces marked hidden a fifth
    const k = (f: Face<S>) => (f.spec.detail ?? 1) * (f.spec.hide?.includes(f.axis) ? 0.2 : f.axis === '-y' && (f.spec.map ?? 'box') === 'box' ? 0.5 : 1);
    const area = this.faces.reduce((s, f) => s + f.w * f.h * k(f) ** 2, 0);
    let d = Math.sqrt((S * S * 0.92) / Math.max(area, 1e-6));
    for (let tries = 0; tries < 80; tries++, d *= 0.985) {
      for (const f of this.faces) { f.pw = Math.max(4, Math.round(f.w * d * k(f))); f.ph = Math.max(4, Math.round(f.h * d * k(f))); }
      const order = [...this.faces].sort((a, b) => b.ph - a.ph || b.pw - a.pw);
      if (skyline(order, S, G)) { this.density = d; return; }
    }
    throw new Error('skin: the pieces do not fit the atlas');
  }
}

/** skyline bottom-left packing: each rect goes where its top would be lowest. Returns false if they don't all fit. */
function skyline(rects: { px: number; py: number; pw: number; ph: number }[], S: number, G: number): boolean {
  let sky: { x: number; y: number; w: number }[] = [{ x: 0, y: 0, w: S }];
  for (const r of rects) {
    const w = r.pw + 2 * G, h = r.ph + 2 * G;
    let best = -1, bestY = Infinity, bestX = 0;
    for (let i = 0; i < sky.length; i++) {
      const x = sky[i]!.x; if (x + w > S) break;
      // the height this rect would rest at, spanning segments i..
      let y = 0, span = 0;
      for (let j = i; j < sky.length && span < w; j++) { y = Math.max(y, sky[j]!.y); span += sky[j]!.w; }
      if (y + h <= S && y < bestY) { bestY = y; best = i; bestX = x; }
    }
    if (best < 0) return false;
    r.px = bestX + G; r.py = bestY + G;
    // raise the skyline under the rect
    const next: typeof sky = [];
    for (const sg of sky) {
      const a = sg.x, b = sg.x + sg.w;
      if (b <= bestX || a >= bestX + w) { next.push(sg); continue; }
      if (a < bestX) next.push({ x: a, y: sg.y, w: bestX - a });
      if (b > bestX + w) next.push({ x: bestX + w, y: sg.y, w: b - bestX - w });
    }
    next.push({ x: bestX, y: bestY + h, w }); next.sort((p, q) => p.x - q.x);
    // merge level neighbours
    sky = [];
    for (const sg of next) { const l = sky[sky.length - 1]; if (l && l.y === sg.y && l.x + l.w === sg.x) l.w += sg.w; else sky.push({ ...sg }); }
  }
  return true;
}
