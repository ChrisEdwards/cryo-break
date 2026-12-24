// Which surfaces a moving thing's shadow can fall on this frame. The code that draws such shadows costs its time in every
// pixel of a shader that holds it, reached or not (9 to 25 ms at 4K), so each lit material has a twin compiled without
// it, and every draw gets the twin unless a shadow can land there. A shadow lies in the cone from a lamp past the thing
// that casts it: anything clear of every cone looks the same with either.
import * as THREE from 'three';
import { CellMesh } from './tiers';

/** Defines for the two twins of a lit material (moving-shadows.ts and lampshadows.ts read them). `PLAIN` leaves the
 *  moving shadows out. `PATCH` draws nothing but the pixels one could fall on, over the plain surface. */
export const PLAIN = 'NO_MOVING_SHADOWS', PATCH = 'MOVING_SHADOW_PATCH';

/** The pairs of lamp and thing that a patch's shader tests, at most: past this the whole shader is as good. */
export const MOST = 64;
const pairData = new Float32Array(MOST * 8), pairCount = new Float32Array(4); // (arrays: every material shares them)
export const patchUniforms = { movingShadowPairs: { value: pairCount }, movingShadowPair: { value: pairData } };

/** World space: where it is, how far from it its shadow has faded out, and a ball that holds its silhouette. */
export interface Mover { at: THREE.Vector3; reach: number; body: number }
interface Beam { at: THREE.Vector3; range: number; axis: THREE.Vector3; tan: number }
interface Pair { lamp: Beam; mover: Mover; axis: THREE.Vector3; tan: number; from: number; /** where on the screen its shadow can show at all */ rect?: Rect | null; square?: ReturnType<typeof squareOf> }

// Areas are of a screen of 4 (-1 to 1 each way). At 4K a draw takes three.js about 0.03 ms, a screenful of patch the card
// about 0.6 ms, and a screenful of the whole shader about 18 ms.
const DRAW = 0.1; // patches come together where that wastes less than this
const SMALL = 0.01; // a mesh under this is drawn once, with the whole shader
const BIG = 0.4; // over this, patches are cut to the shape of the shadow inside the mesh
const EDGE = 0.02; // of the screen: more than the pixels a patch has to spare
const SLACK = 0.03; // metres: a shadow's edge may round either way
const u = new THREE.Vector3(), n = new THREE.Vector3(), centre = new THREE.Vector3();

/** The largest and smallest a box reaches along a direction, from a point. */
const most = (b: THREE.Box3, d: THREE.Vector3, from: THREE.Vector3) => (d.x > 0 ? b.max.x : b.min.x) * d.x + (d.y > 0 ? b.max.y : b.min.y) * d.y + (d.z > 0 ? b.max.z : b.min.z) * d.z - d.dot(from);
const least = (b: THREE.Box3, d: THREE.Vector3, from: THREE.Vector3) => (d.x > 0 ? b.min.x : b.max.x) * d.x + (d.y > 0 ? b.min.y : b.max.y) * d.y + (d.z > 0 ? b.min.z : b.max.z) * d.z - d.dot(from);

/** Whether a flat side of the cone (its tip at `tip`, opening along `axis`) has all of the box outside it. Any plane that
 *  touches the cone will do; the one that faces the box finds nearly every miss. */
function clearOfCone(box: THREE.Box3, tip: THREE.Vector3, axis: THREE.Vector3, tan: number): boolean {
  box.getCenter(centre).sub(tip);
  u.copy(centre).addScaledVector(axis, -centre.dot(axis));
  const off = u.length();
  if (off < 1e-4) return false;
  if (least(box, n.copy(u.divideScalar(off)).addScaledVector(axis, -tan), tip) > SLACK) return true;
  // The box's own directions, for a long one lying across.
  for (let i = 0; i < 6; i++) {
    u.setComponent(0, 0).setComponent(1, 0).setComponent(2, 0).setComponent(i % 3, i < 3 ? 1 : -1);
    u.addScaledVector(axis, -u.dot(axis));
    const l = u.length();
    if (l > 0.05 && least(box, n.copy(u.divideScalar(l)).addScaledVector(axis, -tan), tip) > SLACK) return true;
  }
  return false;
}

const EVERYWHERE = new THREE.Box3(new THREE.Vector3().setScalar(-1e6), new THREE.Vector3().setScalar(1e6));
/** Every lamp with every mover it can cast. */
export class ShadowCones {
  pairs: Pair[] = [];
  /** With a camera, only those whose shadow could show in its view. */
  set(movers: readonly Mover[], lights: readonly THREE.Light[], camera?: THREE.Camera) {
    this.pairs.length = 0;
    if (!movers.length) return;
    for (const light of lights) {
      const l = light as THREE.SpotLight & THREE.PointLight;
      if (l.intensity <= 0 || !(l.isPointLight || l.isSpotLight)) continue;
      const lamp: Beam = { at: new THREE.Vector3().setFromMatrixPosition(l.matrixWorld), range: l.distance > 0 ? l.distance : Infinity, axis: new THREE.Vector3(), tan: Infinity };
      if (l.isSpotLight && l.angle < 1.5) { lamp.axis.setFromMatrixPosition(l.target.matrixWorld).sub(lamp.at).normalize(); lamp.tan = Math.tan(l.angle); }
      for (const mover of movers) {
        const axis = new THREE.Vector3().subVectors(mover.at, lamp.at), d = axis.length(), r = mover.body + SLACK;
        // The mover's light has to reach it, and the shadow starts at the mover.
        if (d - r > lamp.range) continue;
        // A lamp inside or against the thing: its shadow may go anywhere within reach.
        const near = d < r * 1.05;
        const pair: Pair = { lamp, mover, axis: axis.divideScalar(d || 1), tan: near ? Infinity : r / Math.sqrt(d * d - r * r), from: near ? -Infinity : (d - r) * Math.sqrt(1 - (r / d) ** 2) };
        if (camera && !(pair.rect = screenRect(shadowSpace(EVERYWHERE, pair), camera))) continue;
        this.pairs.push(pair);
      }
    }
  }
  /** The pairs whose shadow can fall in the box. Never leaves one out that the shader would draw there. */
  reaching(box: THREE.Box3, among: readonly Pair[] = this.pairs): Pair[] { return among.filter((p) => falls(box, p)); }
}

/** A quick look first: whether a ball around the place is clear of the cone. */
export function mayFall({ center: c, radius }: THREE.Sphere, { lamp, mover, axis, tan }: Pair) {
  const r = radius + SLACK, mx = c.x - mover.at.x, my = c.y - mover.at.y, mz = c.z - mover.at.z;
  if (mx * mx + my * my + mz * mz > (mover.reach + r) ** 2) return false;
  if (tan === Infinity) return true;
  const x = c.x - lamp.at.x, y = c.y - lamp.at.y, z = c.z - lamp.at.z, along = x * axis.x + y * axis.y + z * axis.z;
  return Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)) - along * tan <= r * Math.sqrt(1 + tan * tan);
}
function falls(box: THREE.Box3, { lamp, mover, axis, tan, from }: Pair) {
  if (box.distanceToPoint(mover.at) > mover.reach + SLACK || box.distanceToPoint(lamp.at) > lamp.range + SLACK) return false;
  if (tan < Infinity && (most(box, axis, lamp.at) < from - SLACK || clearOfCone(box, lamp.at, axis, tan))) return false;
  return lamp.tan === Infinity || !(most(box, lamp.axis, lamp.at) < -SLACK || clearOfCone(box, lamp.at, lamp.axis, lamp.tan));
}

const EDGES = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
// This runs hundreds of times a frame, so it works in the same few points each time.
const scratch: THREE.Vector3[] = [], space: THREE.Vector3[] = [], eight = Array.from({ length: 8 }, () => new THREE.Vector3()), cutBox = new THREE.Box3();
const keep = (x: number, y: number, z: number) => { const k = space.length; space.push((scratch[k] ??= new THREE.Vector3()).set(x, y, z)); };
const cornersOf = ({ min, max }: THREE.Box3) => { eight.forEach((q, i) => q.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)); return eight; };
const AXES = ['x', 'y', 'z'] as const;
/** What is left of a line inside a box, or on the inner side of every plane, kept in `space`. */
function clip(a: THREE.Vector3, b: THREE.Vector3, within: THREE.Box3 | readonly THREE.Plane[]) {
  let t0 = 0, t1 = 1;
  const side = (da: number, db: number) => { if (da < 0 && db < 0) t0 = 2; else if (da < 0) t0 = Math.max(t0, da / (da - db)); else if (db < 0) t1 = Math.min(t1, da / (da - db)); };
  if (within instanceof THREE.Box3) for (const k of AXES) { side(a[k] - within.min[k] + SLACK, b[k] - within.min[k] + SLACK); side(within.max[k] - a[k] + SLACK, within.max[k] - b[k] + SLACK); }
  else for (const plane of within) side(plane.distanceToPoint(a) + SLACK, plane.distanceToPoint(b) + SLACK);
  if (t0 > t1) return;
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
  keep(a.x + x * t0, a.y + y * t0, a.z + z * t0); keep(a.x + x * t1, a.y + y * t1, a.z + z * t1);
}
/** The cone past the thing, taken as square: its corners and its sides. */
function squareOf({ lamp, mover, axis, tan, from }: Pair) {
  const to = lamp.at.distanceTo(mover.at) + mover.reach + SLACK, x = new THREE.Vector3(Math.abs(axis.x) > 0.8 ? 0 : 1, Math.abs(axis.x) > 0.8 ? 1 : 0, 0).cross(axis).normalize(), y = axis.clone().cross(x);
  const ends = [from, to].flatMap((z) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => lamp.at.clone().addScaledVector(axis, z).addScaledVector(x, i! * z * tan).addScaledVector(y, j! * z * tan)));
  const side = (d: THREE.Vector3) => { const normal = axis.clone().multiplyScalar(tan).sub(d); return new THREE.Plane(normal, -normal.dot(lamp.at)); };
  return { ends, planes: [side(x), side(x.clone().negate()), side(y), side(y.clone().negate()), new THREE.Plane(axis.clone(), -axis.dot(lamp.at) - from), new THREE.Plane(axis.clone().negate(), axis.dot(lamp.at) + to)] };
}
/** The corners of the space where the pair's shadow can lie inside the box. Good until the next call. */
export function shadowSpace(within: THREE.Box3, p: Pair): readonly THREE.Vector3[] {
  const { mover: { at, reach }, tan } = p, r = reach + SLACK, { min, max } = cutBox.copy(within);
  space.length = 0;
  min.set(Math.max(min.x, at.x - r), Math.max(min.y, at.y - r), Math.max(min.z, at.z - r)); max.set(Math.min(max.x, at.x + r), Math.min(max.y, at.y + r), Math.min(max.z, at.z + r));
  if (cutBox.isEmpty()) return space;
  cornersOf(cutBox);
  if (tan === Infinity) { for (const q of eight) keep(q.x, q.y, q.z); return space; }
  const { ends, planes } = p.square ??= squareOf(p);
  for (const [i, j] of EDGES) { clip(ends[i]!, ends[j]!, cutBox); clip(eight[i]!, eight[j]!, planes); }
  return space;
}

/** Left, bottom, right, top, in the screen's own -1 to 1. */
export type Rect = [number, number, number, number];
const area = (r: Rect) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
const WHOLE: Rect = [-1, -1, 1, 1];
const overlap = (a: Rect, b: Rect): Rect | null => { const r: Rect = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; return r[2] > r[0] && r[3] > r[1] ? r : null; };
const join = (a: Rect, b: Rect): Rect => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
const NEAR = 0.01, seen: THREE.Vector3[] = [], cutAt = new THREE.Vector3();
/** The part of the screen a convex shape covers, from its corners; null when none of it shows. */
export function screenRect(points: readonly THREE.Vector3[], camera: THREE.Camera): Rect | null {
  const n = points.length; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (q: THREE.Vector3) => { q.applyMatrix4(camera.projectionMatrix); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); };
  for (let i = 0; i < n; i++) (seen[i] ??= new THREE.Vector3()).copy(points[i]!).applyMatrix4(camera.matrixWorldInverse);
  // What passes the eye is cut where it does.
  for (let i = 0; i < n; i++) if (seen[i]!.z >= -NEAR) for (let j = 0; j < n; j++) if (seen[j]!.z < -NEAR) add(cutAt.lerpVectors(seen[j]!, seen[i]!, (seen[j]!.z + NEAR) / (seen[j]!.z - seen[i]!.z)));
  for (let i = 0; i < n; i++) if (seen[i]!.z < -NEAR) add(seen[i]!);
  x0 = Math.max(-1, x0); y0 = Math.max(-1, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
  return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null;
}
/** Whether a ball could show in a patch of the screen. */
export function showsIn({ center, radius: r }: THREE.Sphere, rect: Rect, camera: THREE.Camera) {
  const { x, y, z } = cutAt.copy(center).applyMatrix4(camera.matrixWorldInverse), d = -z, e = camera.projectionMatrix.elements;
  if (d + r < NEAR) return false;
  if (d - r <= NEAR) return true;
  const low = (v: number, f: number, o: number) => f * (v - r) / (v > r ? d + r : d - r) - o, high = (v: number, f: number, o: number) => f * (v + r) / (v > -r ? d - r : d + r) - o;
  return low(x, e[0]!, e[8]!) < rect[2] + EDGE && high(x, e[0]!, e[8]!) > rect[0] - EDGE && low(y, e[5]!, e[9]!) < rect[3] + EDGE && high(y, e[5]!, e[9]!) > rect[1] - EDGE;
}
/** Bring patches of screen together where that costs less than another draw. */
export function gather(patches: Rect[], most = 3): Rect[] {
  for (;;) {
    let best = Infinity, a = -1, b = -1;
    for (let i = 0; i < patches.length; i++) for (let j = i + 1; j < patches.length; j++) {
      const p = patches[i]!, q = patches[j]!, waste = area(join(p, q)) - area(p) - area(q);
      if (waste < best) { best = waste; a = i; b = j; }
    }
    if (a < 0 || (best > DRAW && patches.length <= most)) return patches;
    patches[a] = join(patches[a]!, patches.splice(b, 1)[0]!);
  }
}

const twins = { [PLAIN]: new WeakMap<THREE.Material, THREE.Material>(), [PATCH]: new WeakMap<THREE.Material, THREE.Material>() };
const isLit = (m: THREE.Material) => { const k = m as THREE.MeshStandardMaterial & THREE.MeshLambertMaterial & THREE.MeshPhongMaterial & THREE.MeshToonMaterial; return k.isMeshStandardMaterial || k.isMeshLambertMaterial || k.isMeshPhongMaterial || k.isMeshToonMaterial; };
/** A material's twin: the original seen through one extra define. Whatever is set on the original, now or later, holds
 *  for both, shader hooks and cache key included. */
export function twinOf(material: THREE.Material, kind: typeof PLAIN | typeof PATCH): THREE.Material {
  let twin = twins[kind].get(material);
  if (twin) return twin;
  twin = Object.create(material) as THREE.Material;
  Object.defineProperties(twin, {
    id: { value: new THREE.Material().id }, // three.js tells materials apart by it
    uuid: { value: THREE.MathUtils.generateUUID() },
    defines: { get: () => ({ ...(material as THREE.MeshStandardMaterial).defines, [kind]: '' }) },
    // three.js writes these two as it compiles and draws see-through surfaces, back then front: they stay the original's.
    side: { get: () => material.side, set: (v: THREE.Side) => { material.side = v; } },
    version: { get: () => material.version, set: (v: number) => { (material as { version: number }).version = v; } },
    _listeners: { value: undefined, writable: true }, // its own: three.js frees a material's shaders by them
  });
  // Its depth is there already. Not writing it again lets the card skip hidden pixels before their shader runs.
  if (kind === PATCH) Object.defineProperty(twin, 'depthWrite', { value: false });
  twins[kind].set(material, twin);
  const own = twin;
  material.addEventListener('dispose', () => own.dispatchEvent({ type: 'dispose' }));
  return twin;
}

/** What the next frame is drawn with. Another scene, such as the title's or a baked card's, keeps the whole material. */
export const now = { scene: null as THREE.Scene | null, movers: [] as Mover[], /** they have moved since the cones were made */ fresh: true };
const cones = new ShadowCones();

type Draw = (camera: THREE.Camera, scene: THREE.Scene | null, geometry: THREE.BufferGeometry, material: THREE.Material, object: THREE.Object3D, group: unknown) => void;

const tip = new THREE.Vector3(), box = new THREE.Box3(), parts: THREE.Box3[] = [];
const boxes = new WeakMap<THREE.Object3D, { box: THREE.Box3; version: number; count: number }>();
/** The object's bounds in the world, or null where they can't be trusted: its shader moves its vertices
 *  (`userData.reshapes` says so where the kind of mesh doesn't), and it is looked for wherever a shadow could be. */
function boundsOf(object: THREE.Object3D, geometry: THREE.BufferGeometry): THREE.Box3 | null {
  const o = object as THREE.InstancedMesh & THREE.SkinnedMesh & THREE.BatchedMesh;
  if (o.userData.reshapes || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences || (geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) return null;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  box.copy(geometry.boundingBox!);
  if (o.isInstancedMesh) {
    const had = boxes.get(o), { version } = o.instanceMatrix;
    if (had && had.version === version && had.count === o.count) box.copy(had.box);
    else { o.computeBoundingBox(); box.copy(o.boundingBox!); boxes.set(o, { box: box.clone(), version, count: o.count }); }
  }
  if (box.isEmpty()) return null;
  return box.applyMatrix4(o.matrixWorld);
}

/** Drawn again over itself, the same surface comes out the same: solid, and nearest wins. */
const redraws = (m: THREE.Material) => !m.transparent && m.depthWrite && m.depthTest && m.colorWrite && m.blending === THREE.NormalBlending && m.depthFunc === THREE.LessEqualDepth;

/** Have the renderer pick a twin for every draw: the whole surface plain, then once more with its moving shadows, only
 *  in the patches of screen where one can fall. */
export function installShadowDraws(renderer: THREE.WebGLRenderer) {
  const target = renderer as unknown as { renderBufferDirect: Draw }, draw = target.renderBufferDirect;
  let lit = -1, from: THREE.Camera | null = null; const seenFrom = new THREE.Matrix4();
  const view = new THREE.Vector4(), cut = new THREE.Vector4(), uncut = new THREE.Vector4();
  /** Draw inside one patch, a pixel or two to spare. */
  const inPatch = ([x0, y0, x1, y1]: Rect, then: () => void) => {
    renderer.getCurrentViewport(view);
    const at = (f: number, from: number, size: number) => from + (f * 0.5 + 0.5) * size;
    const l = Math.max(view.x, Math.floor(at(x0, view.x, view.z)) - 2), b = Math.max(view.y, Math.floor(at(y0, view.y, view.w)) - 2);
    const r = Math.min(view.x + view.z, Math.ceil(at(x1, view.x, view.z)) + 2), t = Math.min(view.y + view.w, Math.ceil(at(y1, view.y, view.w)) + 2);
    renderer.state.setScissorTest(true); renderer.state.scissor(cut.set(l, b, r - l, t - b));
    try { then(); } finally { renderer.state.setScissorTest(false); renderer.state.scissor(uncut.copy(renderer.getRenderTarget()?.scissor ?? view)); }
  };
  target.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    if (scene !== now.scene || !isLit(material)) { draw(camera, scene, geometry, material, object, group); return; }
    const plain = () => draw(camera, scene, geometry, twinOf(material, PLAIN), object, group), patch = () => draw(camera, scene, geometry, twinOf(material, PATCH), object, group), full = () => draw(camera, scene, geometry, material, object, group);
    if (!object.receiveShadow || !cones.pairs.length) { plain(); return; }
    const cells = object instanceof CellMesh ? object : null, bounds = cells ? cells.boundingBox! : boundsOf(object, geometry) ?? EVERYWHERE;
    let near = cones.reaching(bounds);
    if (!near.length) { plain(); return; }
    if (!redraws(material) || renderer.getRenderTarget()?.scissorTest) { full(); return; }
    const patches: Rect[] = [], all = bounds === EVERYWHERE ? WHOLE : screenRect(cornersOf(bounds), camera);
    if (!cells && all && area(all) < SMALL) { full(); return; }
    const look = (box: THREE.Box3, p: Pair) => { const rect = screenRect(shadowSpace(box, p), camera); if (rect) patches.push(rect); };
    if (cells) {
      while (parts.length < near.length) parts.push(new THREE.Box3());
      near.forEach((_, i) => parts[i]!.makeEmpty());
      cells.eachDrawn(({ box, sphere }) => near.forEach((p, i) => { if (mayFall(sphere, p) && falls(box, p)) parts[i]!.union(box); }));
      near = near.filter((p, i) => { if (parts[i]!.isEmpty()) return false; look(parts[i]!, p); return true; });
    } else for (const p of near) {
      // Cutting the cone to the box is exact and dear: a big thing's patches are worth it.
      if (bounds !== EVERYWHERE && (!all || area(all) > BIG)) look(bounds, p);
      else { const r = overlap(all!, p.rect ?? WHOLE); if (r) patches.push(r); }
    }
    if (patches.length && near.length > MOST) { full(); return; }
    plain();
    if (!patches.length) return;
    gather(patches);
    // three.js sends these when the material changes, as it does from plain to patch: the same for all of a mesh's patches.
    near.forEach(({ lamp, mover }, i) => {
      tip.copy(lamp.at).applyMatrix4(camera.matrixWorldInverse).toArray(pairData, i * 8); pairData[i * 8 + 3] = (mover.body + SLACK) ** 2;
      tip.copy(mover.at).applyMatrix4(camera.matrixWorldInverse).toArray(pairData, i * 8 + 4); pairData[i * 8 + 7] = (mover.reach + SLACK) ** 2;
    });
    pairCount[0] = near.length;
    for (const rect of patches) {
      if (!cells) { inPatch(rect, patch); continue; }
      // Every cell that shows in the patch, in the same order: where two meet at the same depth, the same one stays on top.
      const some: number[] = []; cells.eachDrawn(({ sphere }, k) => { if (showsIn(sphere, rect, camera)) some.push(k); });
      if (some.length) inPatch(rect, () => cells.only(some, patch));
    }
  };
  return {
    /** the lamps that cast shadows in the frame about to be drawn, as the shader will count them */
    lamps(scene: THREE.Scene, lights: readonly THREE.Light[], camera: THREE.Camera) {
      // The contact shadows draw the scene twice more, from the same place.
      if (scene !== now.scene || (!now.fresh && lights.length === lit && camera === from && seenFrom.equals(camera.matrixWorldInverse))) return;
      cones.set(now.movers, lights, camera); now.fresh = false; lit = lights.length; from = camera; seenFrom.copy(camera.matrixWorldInverse);
    },
  };
}

/** Compile a scene's shaders as they will be used, so no surface waits for one when a shadow comes to it. */
export function compileScene(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  if (!renderer.shadowMap.enabled) { renderer.compile(scene, camera); return; }
  const had: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.material) return;
    had.push([mesh, mesh.material]);
  });
  const as = (swap: (m: THREE.Material, of: THREE.Mesh) => THREE.Material) => {
    for (const [mesh, material] of had) mesh.material = Array.isArray(material) ? material.map((m) => swap(m, mesh)) : swap(material, mesh);
    renderer.compile(scene, camera);
  };
  try {
    as((m) => isLit(m) ? twinOf(m, PLAIN) : m);
    as((m, mesh) => !isLit(m) ? m : !mesh.receiveShadow ? twinOf(m, PLAIN) : redraws(m) ? twinOf(m, PATCH) : m);
  } finally { for (const [mesh, material] of had) mesh.material = material; }
}
