// Shape kit for hard-surface models: chamfered extrusions, lathed bodies, tubes, and a merger that
// turns many small pieces into one mesh per material (few draw calls, sensible debris chunks).
// Conventions: forward = -z, up = +y. Profile points are [forward, up] (side view), [x, forward] (plan) or [x, y] (front).
import * as THREE from 'three';
import { unmade } from './later';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type G = THREE.BufferGeometry;
export type P2 = [number, number];

/** non-indexed, position/normal/uv only, uv scaled to roughly `uvk` repeats per metre */
export function norm(g: G, uvk = 3): G {
  if (uvk === 1 && unmade(g)) return g; // kit shapes come with all they need
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) n.deleteAttribute(k); // color: baked shading (LevelBuilder.derive)
  if (!n.getAttribute('normal')) n.computeVertexNormals();
  if (!n.getAttribute('uv')) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.getAttribute('position').count * 2), 2));
  if (uvk !== 1) { const uv = n.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvk, uv.getY(i) * uvk); }
  return n;
}

/** transform in place: rotate (XYZ euler) then translate */
export function at(g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1): G {
  const sv = typeof s === 'number' ? [s, s, s] : s;
  if (sv[0] !== 1 || sv[1] !== 1 || sv[2] !== 1) g.scale(sv[0], sv[1], sv[2]);
  if (rx || ry || rz) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return g;
}
export const mirrorX = (g: G) => { const c = g.clone(); c.scale(-1, 1, 1); flipWinding(c); return c; };
function flipWinding(g: G) {
  const ng = g.index ? g.toNonIndexed() : g;
  const p = ng.getAttribute('position') as THREE.BufferAttribute, n = ng.getAttribute('normal') as THREE.BufferAttribute | undefined, uv = ng.getAttribute('uv') as THREE.BufferAttribute | undefined;
  for (let i = 0; i < p.count; i += 3) for (const a of [p, n, uv]) {
    if (!a) continue;
    for (let c = 0; c < a.itemSize; c++) { const t = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, t); }
  }
  if (ng !== g) { g.setIndex(null); for (const k of Object.keys(ng.attributes)) g.setAttribute(k, ng.getAttribute(k)); }
}

function shape(pts: P2[]) { const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath(); return s; }
function extrude(pts: P2[], depth: number, c: number) {
  const d = Math.max(0.001, depth - 2 * c);
  const g = new THREE.ExtrudeGeometry(shape(pts), { depth: d, bevelEnabled: c > 0, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -d / 2);
  return g;
}
/** side profile [forward, up], extruded across x (width), hard chamfer `c` on every edge */
export function prof(pts: P2[], width: number, c = 0.01): G { const g = extrude(pts, width, c); g.rotateY(Math.PI / 2); return norm(g); }
/** plan profile [x, forward], extruded up from y=0 to y=height */
export function plan(pts: P2[], height: number, c = 0.01): G { const g = extrude(pts, height, c); g.translate(0, 0, height / 2); g.rotateX(-Math.PI / 2); return norm(g); }
/** front profile [x, up], extruded along z (depth), centred */
export function front(pts: P2[], depth: number, c = 0.01): G { return norm(extrude(pts, depth, c)); }
/** box with chamfered edges, centred */
export function cbox(w: number, h: number, d: number, c = 0.015): G {
  c = Math.min(c, w / 2.2, h / 2.2, d / 2.2);
  return front([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, c);
}
/** box whose top is narrower than its base (tapered block), centred */
export function taper(w: number, h: number, d: number, topW: number, topD: number, c = 0.012): G {
  const g = cbox(w, h, d, c); const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; p.setX(i, p.getX(i) * (1 + (topW / w - 1) * t)); p.setZ(i, p.getZ(i) * (1 + (topD / d - 1) * t)); }
  g.computeVertexNormals(); return g;
}
/** deform vertices in place: fn receives a scratch vector to modify */
export function warp(g: G, fn: (v: THREE.Vector3) => void): G {
  const p = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
/** lathe around y. pts are [radius, y] from bottom to top */
export function lathe(pts: P2[], seg = 20, phi0 = 0, phiLen = Math.PI * 2): G {
  return norm(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg, phi0, phiLen));
}
/** lathe along the forward axis: pts are [radius, forward] from back to front */
export function latheZ(pts: P2[], seg = 20): G { const g = lathe(pts, seg); g.rotateX(-Math.PI / 2); return g; }
export const cyl = (r: number, h: number, seg = 16, r2 = r) => norm(new THREE.CylinderGeometry(r2, r, h, seg));
export const sphere = (r: number, w = 16, h = 12) => norm(new THREE.SphereGeometry(r, w, h));
export const torus = (r: number, t: number, rs = 8, ts = 24, arc = Math.PI * 2) => norm(new THREE.TorusGeometry(r, t, rs, ts, arc));
/** cylinder from a to b */
export function rod(a: THREE.Vector3 | P3, b: THREE.Vector3 | P3, r: number, seg = 10): G {
  const A = Array.isArray(a) ? new THREE.Vector3(...a) : a, B = Array.isArray(b) ? new THREE.Vector3(...b) : b;
  const d = B.clone().sub(A), g = cyl(r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  const c = A.clone().add(B).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); return g;
}
export type P3 = [number, number, number];
/** hydraulic: fat cylinder + thin chrome rod, a -> b */
export function piston(a: P3, b: P3, r: number): [G, G] {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = A.clone().lerp(B, 0.55);
  return [rod(A, m, r, 10), rod(m.clone().lerp(A, 0.1), B, r * 0.5, 8)];
}
/** a ring of bolt heads (small cylinders) on a plane facing +z, centred at origin */
export function boltRing(R: number, n: number, r = 0.012, h = 0.01): G {
  const gs: G[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; gs.push(at(cyl(r, h, 6), Math.cos(a) * R, Math.sin(a) * R, 0, Math.PI / 2)); }
  return mergeGeometries(gs)!;
}
/** vertical row of cooling fins along y */
export function fins(n: number, w: number, d: number, t: number, gap: number): G {
  const gs: G[] = []; for (let i = 0; i < n; i++) gs.push(at(cbox(w, t, d, t / 3), 0, (i - (n - 1) / 2) * gap, 0)); return mergeGeometries(gs)!;
}

/** Collects geometry per material and adds one merged mesh per material to a parent. */
export class Kit {
  private m = new Map<THREE.Material, G[]>();
  add(mat: THREE.Material, ...gs: G[]) { if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat)!.push(...gs.map((g) => norm(g, 1))); return this; }
  /** merged meshes, added to parent (if given). Mesh order follows first-use order of materials. */
  into(parent?: THREE.Object3D): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const [mat, gs] of this.m) {
      const mesh = new THREE.Mesh(gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!, mat);
      mesh.geometry.computeBoundingBox(); mesh.geometry.computeBoundingSphere();
      parent?.add(mesh); out.push(mesh);
    }
    this.m.clear();
    return out;
  }
  /** a positioned group holding the merged meshes */
  group(parent: THREE.Object3D | null, x = 0, y = 0, z = 0): THREE.Group {
    const g = new THREE.Group(); g.position.set(x, y, z); this.into(g); parent?.add(g); return g;
  }
}

/**
 * Skinned kit: an articulated model drawn as ONE skinned mesh per material. Every rigid part is bound 100% to one bone
 * (the joint Group it hangs from), so a six-legged robot costs a handful of draw calls instead of one per segment.
 * Add parts in their bone's local space, then `into(root)` once the bones are posed at rest. Geometry can be shared
 * between instances: pass a cache key and the merged buffers are reused (bones are per-instance).
 */
export class SkinKit {
  private parts = new Map<THREE.Material, { g: G; bone: number }[]>();
  bones: THREE.Bone[] = [];
  /** a joint: a Bone at local position under parent (another bone, or the model root) */
  bone(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Bone { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); this.bones.push(b); return b; }
  add(mat: THREE.Material, bone: THREE.Bone, ...gs: G[]) {
    const i = this.bones.indexOf(bone); if (i < 0) throw new Error('unknown bone');
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    for (const g of gs) this.parts.get(mat)!.push({ g: norm(g, 1), bone: i });
    return this;
  }
  into(root: THREE.Object3D, cacheKey?: string): THREE.SkinnedMesh[] {
    root.updateMatrixWorld(true);
    const rootInv = root.matrixWorld.clone().invert(), skeleton = new THREE.Skeleton(this.bones), out: THREE.SkinnedMesh[] = [];
    let k = 0;
    for (const [mat, list] of this.parts) {
      const key = cacheKey ? `${cacheKey}:${k++}` : '';
      let geo = key ? SKIN_CACHE.get(key) : undefined;
      if (!geo) {
        const gs = list.map(({ g, bone }) => {
          const c = g.clone(); c.applyMatrix4(rootInv.clone().multiply(this.bones[bone]!.matrixWorld));
          const n = c.getAttribute('position').count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
          for (let v = 0; v < n; v++) { si[v * 4] = bone; sw[v * 4] = 1; }
          c.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); c.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
          return c;
        });
        geo = gs.length === 1 ? gs[0]! : mergeGeometries(gs, false)!;
        geo.computeBoundingBox(); geo.computeBoundingSphere(); geo.boundingSphere!.radius *= 1.4; // room for the limbs to swing
        if (key) SKIN_CACHE.set(key, geo);
      }
      const mesh = new THREE.SkinnedMesh(geo, mat);
      root.add(mesh); mesh.bind(skeleton, new THREE.Matrix4());
      out.push(mesh);
    }
    this.parts.clear();
    return out;
  }
}
const SKIN_CACHE = new Map<string, G>();
/**
 * A rigidly-skinned mesh cut back into its parts (one per bone), each placed where its bone is now: what a skinned
 * robot breaks into when it dies.
 */
export function splitSkinned(m: THREE.SkinnedMesh): { geo: G; matrix: THREE.Matrix4; bone: THREE.Object3D }[] {
  let parts = SPLIT_CACHE.get(m.geometry);
  if (!parts) {
    const g = m.geometry, si = g.getAttribute('skinIndex'), by = new Map<number, number[]>();
    for (let v = 0; v < si.count; v += 3) { const b = si.getX(v); if (!by.has(b)) by.set(b, []); by.get(b)!.push(v); }
    parts = [...by].map(([bone, verts]) => {
      const out = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv'] as const) {
        const a = g.getAttribute(name); if (!a) continue;
        const arr = new Float32Array(verts.length * 3 * a.itemSize);
        verts.forEach((v, i) => { for (let t = 0; t < 3; t++) for (let c = 0; c < a.itemSize; c++) arr[(i * 3 + t) * a.itemSize + c] = a.getComponent(v + t, c); });
        out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
      }
      // bind pose -> bone space
      out.applyMatrix4(m.skeleton.boneInverses[bone]!.clone().multiply(m.bindMatrix));
      return { bone, geo: out };
    });
    SPLIT_CACHE.set(g, parts);
  }
  return parts.map(({ bone, geo }) => ({ geo, matrix: m.skeleton.bones[bone]!.matrixWorld.clone(), bone: m.skeleton.bones[bone]! }));
}
const SPLIT_CACHE = new WeakMap<G, { bone: number; geo: G }[]>();

/**
 * Collapse a built model's rigid meshes into one skinned mesh per material. Each mesh is bound to its parent node
 * (which becomes a bone), so the model animates exactly as before: rotating a leg group still swings the leg. Meshes
 * the game drives on their own (visibility, scale, a unique material) are left alone: `keep` says which, and any
 * mesh with userData.noMerge or a material outside `mats` is kept too.
 */
export function skinify(root: THREE.Object3D, mats: Set<THREE.Material>): THREE.SkinnedMesh[] {
  root.updateMatrixWorld(true);
  const rootInv = root.matrixWorld.clone().invert(), take: THREE.Mesh[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.noMerge && !Array.isArray(m.material) && mats.has(m.material) && m.visible) take.push(m); });
  if (take.length < 2) return [];
  const bones: THREE.Object3D[] = [], boneOf = new Map<THREE.Object3D, number>();
  const by = new Map<THREE.Material, G[]>();
  for (const m of take) {
    const parent = m.parent!;
    let bi = boneOf.get(parent); if (bi === undefined) { bi = bones.length; bones.push(parent); boneOf.set(parent, bi); }
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone());
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
    g.applyMatrix4(rootInv.clone().multiply(m.matrixWorld));
    const n = g.getAttribute('position').count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let v = 0; v < n; v++) { si[v * 4] = bi; sw[v * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    const mat = m.material as THREE.Material;
    if (!by.has(mat)) by.set(mat, []);
    by.get(mat)!.push(g);
    m.removeFromParent();
  }
  // any Object3D works as a bone: the skeleton reads only matrixWorld
  const skeleton = new THREE.Skeleton(bones as THREE.Bone[]), out: THREE.SkinnedMesh[] = [];
  for (const [mat, gs] of by) {
    const geo = gs.length === 1 ? gs[0]! : mergeGeometries(gs, false)!;
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const sm = new THREE.SkinnedMesh(geo, mat);
    // bound at the root's own pose: the vertices are in root space, so the bind matrix is the root's world matrix. An
    // identity bind cancelled any scale on the root: Bulwark Prime drew as a plain B-7 while its body stayed 1.75×.
    root.add(sm); sm.bind(skeleton); // bind matrix: its own world matrix, which is the root's
    out.push(sm);
  }
  return out;
}
