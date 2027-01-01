// Which surfaces a moving thing's shadow can fall on this frame. The code that draws such shadows costs its time in every
// pixel of a shader that holds it, reached or not (9 to 25 ms at 4K), so each lit material has a twin compiled without
// it, and every draw gets the twin unless a shadow can land there. A shadow lies in the cone from a lamp past the thing
// that casts it: anything clear of every cone looks the same with either.
import * as THREE from 'three';
import { T } from '../tuning';
import { CellMesh } from './tiers';

/** Defines for the two twins of a lit material (moving-shadows.ts and lampshadows.ts read them). `PLAIN` leaves the
 *  moving shadows out. `PATCH` draws nothing but the pixels one could fall on, over the plain surface. */
export const PLAIN = 'NO_MOVING_SHADOWS', PATCH = 'MOVING_SHADOW_PATCH';

/** The pairs of lamp and thing that a patch's shader tests at a time, and the things. (Of more, each lot draws its own pixels.) */
export const MOST = 64, MOST_THINGS = T.shadows.moving.maxCasters;
const things = new Float32Array(MOST_THINGS * 8), lamps = new Float32Array(MOST * 8); // (arrays, so every material shares them)
export const patchUniforms = { movingShadowThing: { value: things }, movingShadowLamp: { value: lamps } };
/** Tell the patch shader its pairs. */
export function sendPairs(pairs: readonly Pair[], toView: THREE.Matrix4) {
  const sorted = new Map<Mover, Beam[]>(); for (const { mover, lamp } of pairs) { const l = sorted.get(mover); if (l) l.push(lamp); else sorted.set(mover, [lamp]); }
  let i = 0, k = 0;
  for (const [mover, its] of sorted) {
    tip.copy(mover.at).applyMatrix4(toView).toArray(things, i); things[i + 3] = (mover.reach + SLACK) ** 2; things[i + 4] = k;
    for (const { at, range, axis, tan } of its) {
      tip.copy(at).applyMatrix4(toView).toArray(lamps, k * 8); lamps[k * 8 + 3] = Math.min(range * range, 1e9);
      tip.copy(axis).transformDirection(toView).toArray(lamps, k * 8 + 4); lamps[k * 8 + 7] = tan < Infinity ? 1 / Math.sqrt(1 + tan * tan) - 1e-4 : -2;
      k++;
    }
    things[i + 5] = k; things[i + 6] = (mover.body + SLACK) ** 2; i += 8;
  }
  if (i < things.length) things[i + 5] = 0;
}

/** World space: where it is, how far from it its shadow has faded out, and a ball that holds its silhouette. */
export interface Mover { at: THREE.Vector3; reach: number; body: number }
interface Beam { at: THREE.Vector3; range: number; axis: THREE.Vector3; tan: number }
interface Pair { lamp: Beam; mover: Mover; axis: THREE.Vector3; tan: number; from: number; /** where on the screen its shadow can show at all */ rect?: Rect | null; square?: ReturnType<typeof squareOf> }

// Areas are of a screen of 4 (-1 to 1 each way). At 4K a draw takes three.js about 0.03 ms, and a screenful of patch the card
// about 0.6 ms.
const DRAW = 0.1; // patches come together where that wastes less than this
const BIG = 0.4; // over this, patches are cut to the shape of the shadow inside the mesh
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
/** Materials whose shader with the moving shadows isn't there yet (`Warming`), and how many draws it still needs. Until then
 *  a surface goes without them: waiting would hold the page. */
const unready = new Map<THREE.Material, number>();
/** Nobody has asked for any of those shaders yet. */
let unasked = false;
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

const tip = new THREE.Vector3(), box = new THREE.Box3(), around = new THREE.Box3(), parts: THREE.Box3[] = [];
const boxes = new WeakMap<THREE.Object3D, { box: THREE.Box3; version: number; count: number; geometry: THREE.BufferGeometry }>();
/** The object's bounds in the world, or null where they can't be trusted: its shader moves its vertices
 *  (`userData.reshapes` says so where the kind of mesh doesn't), and a shadow could be anywhere on it. */
function boundsOf(object: THREE.Object3D, geometry: THREE.BufferGeometry): THREE.Box3 | null {
  const o = object as THREE.InstancedMesh & THREE.SkinnedMesh & THREE.BatchedMesh;
  if (o.userData.reshapes || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences || (geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) return null;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  box.copy(geometry.boundingBox!);
  if (o.isInstancedMesh) {
    const had = boxes.get(o), { version } = o.instanceMatrix;
    if (had && had.version === version && had.count === o.count && had.geometry === geometry) box.copy(had.box);
    else { o.computeBoundingBox(); box.copy(o.boundingBox!); boxes.set(o, { box: box.clone(), version, count: o.count, geometry }); }
  }
  if (box.isEmpty()) return null;
  return box.applyMatrix4(o.matrixWorld);
}

let roomy = true; // a patch's shader takes over 350 uniforms before any lights: a card near WebGL2's least (224) keeps the whole one
/** Drawn again over itself, the same surface comes out the same: solid, and nearest wins. */
const redraws = (m: THREE.Material) => roomy && !m.transparent && m.depthWrite && m.depthTest && m.colorWrite && m.blending === THREE.NormalBlending && m.depthFunc === THREE.LessEqualDepth;

type Batch = { _multiDrawCounts: Int32Array; _multiDrawCount: number; _indirectTexture: THREE.DataTexture; _matricesTexture: THREE.DataTexture; _instanceInfo: { geometryIndex: number }[] };
const BENDS = 1; // metres a batched thing's shader may move it: a branch pushed aside
const balls = new WeakMap<THREE.BatchedMesh, { version: number; world: THREE.Matrix4; of: Int32Array; at: THREE.Sphere[] }>();
const place = new THREE.Matrix4();
/** The pieces a batch is about to draw, and the ball each lies in. */
export function eachPiece(o: THREE.BatchedMesh, see: (ball: THREE.Sphere, k: number, box?: THREE.Box3) => void) {
  if (o instanceof CellMesh) { o.eachDrawn(({ sphere, box }, k) => see(sphere, k, box)); return; }
  const b = o as unknown as Batch, ids = b._indirectTexture.image.data as Uint32Array, { version } = b._matricesTexture;
  let had = balls.get(o); if (had?.version !== version || !had.world.equals(o.matrixWorld)) balls.set(o, had = { version, world: o.matrixWorld.clone(), of: new Int32Array(o.maxInstanceCount).fill(-1), at: [] });
  for (let k = 0; k < b._multiDrawCount; k++) {
    const id = ids[k]!, shape = b._instanceInfo[id]!.geometryIndex;
    if (had!.of[id] !== shape) { had!.of[id] = shape; const ball = o.getBoundingSphereAt(shape, had!.at[id] ??= new THREE.Sphere())!.applyMatrix4(o.getMatrixAt(id, place)).applyMatrix4(o.matrixWorld); ball.radius += BENDS; }
    see(had!.at[id]!, k);
  }
}
let some = new Int32Array(0);
/** Draw only the pieces asked for. The others keep their place in the list, with nothing in it. */
export function onlyPieces(o: THREE.BatchedMesh, wanted: ReadonlySet<number>, draw: () => void) {
  const b = o as unknown as Batch, all = b._multiDrawCounts;
  if (some.length < all.length) some = new Int32Array(all.length);
  for (let k = 0; k < b._multiDrawCount; k++) some[k] = wanted.has(k) ? all[k]! : 0;
  b._multiDrawCounts = some;
  try { draw(); } finally { b._multiDrawCounts = all; }
}

/** What the patches of moving shadow cost this frame, for the shadows' share of the count (lampshadows.ts). */
export const patched = { calls: 0, triangles: 0 };

const SOLIDS_DONE = 'solids done';
/** Put one in the scene: it is drawn first of the see-through things, which is how the patches know that all the solid ones are done. */
export function solidsDone() {
  const mark = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
  mark.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  mark.name = SOLIDS_DONE; mark.renderOrder = -Infinity; mark.frustumCulled = false; mark.userData = { noShadow: true, treatAsOpaque: true }; mark.raycast = () => {};
  return mark;
}

/** Have the renderer pick a twin for every draw: the whole surface plain, then once more with its moving shadows, only
 *  in the patches of screen where one can fall. The patches wait until everything solid is drawn: a patch leaves pixels
 *  out, and one among the solid draws makes an Apple card shade all that came before it, seen in the end or not. */
export function installShadowDraws(renderer: THREE.WebGLRenderer) {
  const target = renderer as unknown as { renderBufferDirect: Draw }, draw = target.renderBufferDirect;
  roomy = renderer.capabilities.maxFragmentUniforms >= 1024;
  let lit = -1, from: THREE.Camera | null = null; const seenFrom = new THREE.Matrix4();
  const view = new THREE.Vector4(), cut = new THREE.Vector4(), uncut = new THREE.Vector4();
  /** Draw inside one patch, with two pixels to spare. */
  const inPatch = ([x0, y0, x1, y1]: Rect, then: () => void) => {
    const { x, y, z: w, w: h } = renderer.getCurrentViewport(view), at = (f: number, from: number, size: number) => from + (f * 0.5 + 0.5) * size;
    const l = Math.max(x, Math.floor(at(x0, x, w)) - 2), b = Math.max(y, Math.floor(at(y0, y, h)) - 2), r = Math.min(x + w, Math.ceil(at(x1, x, w)) + 2), t = Math.min(y + h, Math.ceil(at(y1, y, h)) + 2);
    renderer.state.setScissorTest(true); renderer.state.scissor(cut.set(l, b, r - l, t - b));
    try { then(); } finally { renderer.state.setScissorTest(false); renderer.state.scissor(uncut.copy(renderer.getRenderTarget()?.scissor ?? view)); }
  };
  const waiting: (() => void)[] = []; let canWait = false, last: THREE.Material | null = null;
  const drawPatches = () => { for (const one of waiting.splice(0)) one(); last = null; };
  /** three.js sends a material's uniforms only when the material changes. Two meshes of one material, one after the other, still need their own pairs. */
  const send = (near: readonly Pair[], camera: THREE.Camera, material: THREE.Material) => {
    sendPairs(near, camera.matrixWorldInverse);
    const program = material === last ? (renderer.properties.get(material) as { currentProgram?: { getUniforms(): { setValue(gl: unknown, name: string, value: unknown): void } } }).currentProgram : undefined;
    if (program) for (const name of ['movingShadowThing', 'movingShadowLamp'] as const) program.getUniforms().setValue(renderer.getContext(), name, patchUniforms[name].value);
    last = material;
  };
  target.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    // What goes over the solid things without a depth of its own must find them finished.
    if (canWait && scene === now.scene && (material.transparent || !material.depthWrite || !material.depthTest)) { drawPatches(); canWait = !material.transparent; }
    if (object.name === SOLIDS_DONE) return;
    if (scene !== now.scene || !isLit(material)) { draw(camera, scene, geometry, material, object, group); return; }
    const plain = () => draw(camera, scene, geometry, twinOf(material, PLAIN), object, group), patch = () => draw(camera, scene, geometry, twinOf(material, PATCH), object, group), full = () => draw(camera, scene, geometry, material, object, group);
    if (!object.receiveShadow || !cones.pairs.length) { plain(); return; }
    const batch = (object as THREE.BatchedMesh).isBatchedMesh ? object as THREE.BatchedMesh : null, bounds = object instanceof CellMesh ? object.boundingBox! : boundsOf(object, geometry) ?? EVERYWHERE;
    let near = cones.reaching(bounds);
    if (!near.length || unasked || unready.has(material)) { plain(); return; }
    if (!redraws(material) || renderer.getRenderTarget()?.scissorTest) { full(); return; }
    const patches: Rect[] = [], all = bounds === EVERYWHERE ? WHOLE : screenRect(cornersOf(bounds), camera);
    const look = (box: THREE.Box3, p: Pair) => { const rect = screenRect(shadowSpace(box, p), camera); if (rect) patches.push(rect); };
    const wanted = new Set<number>();
    if (batch) {
      while (parts.length < near.length) parts.push(new THREE.Box3());
      near.forEach((_, i) => parts[i]!.makeEmpty());
      eachPiece(batch, (ball, k, box) => near.forEach((p, i) => { if (mayFall(ball, p) && (!box || falls(box, p))) { parts[i]!.union(box ?? ball.getBoundingBox(around)); wanted.add(k); } }));
      near = near.filter((p, i) => { if (parts[i]!.isEmpty()) return false; look(parts[i]!, p); return true; });
    } else for (const p of near) {
      // Cutting the cone to the box is exact and dear: a big thing's patches are worth it.
      if (bounds !== EVERYWHERE && (!all || area(all) > BIG)) look(bounds, p);
      else { const r = overlap(all!, p.rect ?? WHOLE); if (r) patches.push(r); }
    }
    plain();
    if (!patches.length) return;
    gather(patches);
    const drawThem = () => {
      const { calls, triangles } = renderer.info.render;
      for (let i = 0; i < near.length; i += MOST) {
        send(near.slice(i, i + MOST), camera, twinOf(material, PATCH));
        for (const rect of patches) inPatch(rect, batch ? () => onlyPieces(batch, wanted, patch) : patch);
      }
      patched.calls += renderer.info.render.calls - calls; patched.triangles += renderer.info.render.triangles - triangles;
    };
    if (canWait) waiting.push(drawThem); else { last = null; drawThem(); }
  };
  return {
    /** the lamps that cast shadows in the frame about to be drawn, as the shader will count them */
    lamps(scene: THREE.Scene, lights: readonly THREE.Light[], camera: THREE.Camera) {
      if (scene !== now.scene) return; // a leaf card baked in the middle of a frame leaves that frame's patches waiting
      waiting.length = 0; canWait = false;
      // The contact shadows draw the scene twice more, from the same place, and without the mark.
      if (!now.fresh && lights.length === lit && camera === from && seenFrom.equals(camera.matrixWorldInverse)) return;
      cones.set(now.movers, lights, camera); now.fresh = false; canWait = true; lit = lights.length; from = camera; seenFrom.copy(camera.matrixWorldInverse);
    },
  };
}

/** Three points with the same attributes as a geometry: all that the card's own compiler looks at. */
function standIn(g: THREE.BufferGeometry, made: Map<string, THREE.BufferGeometry>): THREE.BufferGeometry {
  const kinds = Object.entries(g.attributes).map(([name, a]) => { const b = a as THREE.BufferAttribute & THREE.InstancedBufferAttribute; return { name, size: b.itemSize, normalized: b.normalized, each: b.isInstancedBufferAttribute ? b.meshPerAttribute : 0, Of: b.array.constructor as new (n: number) => THREE.TypedArray, integer: b.gpuType }; });
  const key = `${kinds.map((k) => `${k.name}${k.size}${k.normalized}${k.each}${k.Of.name}${k.integer}`).join()}|${!!g.index}|${Object.keys(g.morphAttributes)}`, had = made.get(key);
  if (had) return had;
  const to = (g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? Object.assign(new THREE.InstancedBufferGeometry(), { instanceCount: 1 }) : new THREE.BufferGeometry();
  for (const { name, size, normalized, each, Of, integer } of kinds) {
    const a = each ? new THREE.InstancedBufferAttribute(new Of(3 * size), size, normalized, each) : new THREE.BufferAttribute(new Of(3 * size), size, normalized);
    a.gpuType = integer; to.setAttribute(name, a);
  }
  if (g.index) to.setIndex([0, 1, 2]);
  made.set(key, to); return to;
}

/** Use these materials in place of a scene's own while `then` runs. */
function dressed(meshes: readonly THREE.Mesh[], as: (m: THREE.Material, of: THREE.Mesh) => THREE.Material, then: () => void) {
  const had = meshes.map((m) => m.material);
  try { for (const m of meshes) m.material = Array.isArray(m.material) ? m.material.map((q) => as(q, m)) : as(m.material, m); then(); }
  finally { meshes.forEach((m, i) => { m.material = had[i]!; }); }
}
const drawable = (scene: THREE.Scene) => { const all: THREE.Mesh[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).material) all.push(o as THREE.Mesh); }); return all; };
/** The shader that can darken a surface: its patch, or for see-through things the whole one. */
const darkened = (m: THREE.Material, of: THREE.Mesh) => !of.receiveShadow ? twinOf(m, PLAIN) : redraws(m) ? twinOf(m, PATCH) : m;

const STOP = Symbol();
/** Start on the shaders of some meshes, lit as they are in their scene. A few meshes at a time: `pause` comes between, and hears
 *  how many are left. */
async function compile(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, meshes: readonly THREE.Mesh[], as: (m: THREE.Material, of: THREE.Mesh) => THREE.Material, into: (then: () => void) => void, pause: (left: number) => Promise<unknown>, atOnce = 16) {
  for (let i = 0; i < meshes.length; i += atOnce) {
    const some = meshes.slice(i, i + atOnce);
    // As much of an Object3D as `compile` looks at: these meshes, and no lights of its own.
    const few = { traverse: (f: (o: THREE.Object3D) => void) => some.forEach(f), traverseVisible() {} } as unknown as THREE.Object3D;
    into(() => dressed(some, as, () => renderer.compile(few, camera, scene)));
    if (await pause(Math.max(0, meshes.length - i - atOnce)) === STOP) return;
  }
}
/** Start on a scene's shaders as the game will use them, but for those with the moving shadows: they are for `Warming`. (The
 *  hands' scene has no shadows, and draws its materials as they are.) */
export async function compileScene(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, pause: (left: number) => Promise<void> = async () => {}, atOnce?: number) {
  // As they will be used: a shader for a render target isn't the one for the screen.
  let shadows = false; if (renderer.shadowMap.enabled) scene.traverse((o) => { if ((o as THREE.Light).isLight && o.castShadow) shadows = true; });
  const target = new THREE.WebGLRenderTarget(1, 1), into = (then: () => void) => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); try { then(); } finally { renderer.setRenderTarget(was); } };
  try { await compile(renderer, scene, camera, drawable(scene), (m) => shadows && isLit(m) ? twinOf(m, PLAIN) : m, into, pause, atOnce); }
  finally { target.dispose(); }
}

/** One small draw that finishes a shader. `extra`: the picture is whole without it but for moving shadows. */
interface Warm { mesh: THREE.Mesh; /** the materials that wait for it, if they do */ owns: Set<THREE.Material> | null }
/** Gets every lit shader ready, so that no surface waits for one when it, or the first shadow on it, comes into view. Linking
 *  isn't enough: the card's driver finishes a shader for the buffer and the attributes at its first draw. So each is drawn once,
 *  as three points, into a scrap of the buffer the game draws to (`like`), and only once its program is linked: a draw before
 *  that holds the page. The card's process works through its draws in order, so one counts only when a fence behind it has passed,
 *  and few are under way at once: a queue of them held one frame for 10 s. First the plain ones, behind the loading screen, then those with moving shadows (`extra`), behind the
 *  title, behind the loading screen or, if the driver takes too long over them, while you play. */
export class Warming {
  private queue: Warm[] = [];
  private made = new Map<string, THREE.BufferGeometry>();
  private seen = new Map<string, Warm>();
  private flying: { sync: WebGLSync; owns: Warm['owns'] }[] = [];
  private gone = false;
  /** All those with moving shadows have been asked for. */
  listed = false;
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera, private like: THREE.WebGLRenderTarget) { unasked = renderer.shadowMap.enabled; this.listed = !unasked; }
  private get gl() { return this.renderer.getContext() as WebGL2RenderingContext; }
  get done() { return this.gone || (this.listed && !this.left); }
  get left() { return this.queue.length + this.flying.length; }
  dispose() { this.gone = true; for (const g of this.made.values()) g.dispose(); this.made.clear(); this.queue = []; for (const f of this.flying) this.gl.deleteSync(f.sync); this.flying = []; unready.clear(); unasked = false; }
  private into(then: () => void) {
    const { renderer } = this, target = this.like.clone(), was = renderer.getRenderTarget(); target.setSize(4, 4); renderer.setRenderTarget(target);
    try { then(); } finally { renderer.setRenderTarget(was); target.dispose(); }
  }
  /** List the draws that finish the plain shaders. They must have been asked for (`compileScene`). */
  plain() { if (!this.listed) this.list(drawable(this.scene), false); }
  /** Ask for the shaders with moving shadows, so many meshes' at a time, and list theirs. */
  async extra(pause: (left: number) => Promise<void>, atOnce = 16) {
    if (this.listed) return;
    const { renderer, scene, camera } = this, meshes = drawable(scene).filter((m) => m.receiveShadow && [m.material].flat().some(isLit));
    await compile(renderer, scene, camera, meshes, (m, of) => isLit(m) ? darkened(m, of) : m, (then) => this.into(then), async (left) => { if (!this.gone) await pause(left); return this.gone ? STOP : null; }, atOnce);
    if (this.gone) return;
    this.list(meshes, true); this.listed = true; unasked = false;
  }
  private list(meshes: readonly THREE.Mesh[], extra: boolean) {
    for (const mesh of meshes) for (const own of [mesh.material].flat()) {
      if (!isLit(own) || !own.visible) continue;
      const o = mesh as unknown as THREE.BatchedMesh & THREE.InstancedMesh & THREE.SkinnedMesh & { _colorsTexture?: unknown }; if (o.morphTargetInfluences?.length) continue;
      const geometry = standIn(mesh.geometry, this.made), material = extra ? darkened(own, mesh) : twinOf(own, PLAIN);
      const programs = this.programs(material).map((q) => q.id).join('+');
      const key = `${programs || material.id} ${geometry.id} ${material.blending} ${material.transparent} ${o.isBatchedMesh} ${!!o._colorsTexture} ${o.isInstancedMesh} ${!!o.instanceColor} ${o.isSkinnedMesh}`;
      const same = this.seen.get(key); if (same) { if (same.owns && !same.owns.has(own) && (this.queue.includes(same) || this.flying.some((f) => f.owns === same.owns))) { same.owns.add(own); unready.set(own, (unready.get(own) ?? 0) + 1); } continue; }
      const warm: Warm = { mesh: this.small(mesh, material, geometry), owns: extra ? new Set([own]) : null }; this.seen.set(key, warm); this.queue.push(warm);
      if (extra) unready.set(own, (unready.get(own) ?? 0) + 1);
    }
  }
  /** One of each kind of thing that casts a shadow, as three points in one place. Drawn with the level's first picture, they
   *  have the lamps' own shaders made then, not when the first of a kind comes near a lamp. Returns what takes them away again. */
  casters(): () => void {
    const kinds = new Map<string, THREE.Mesh>();
    for (const mesh of drawable(this.scene)) for (const own of [mesh.material].flat()) {
      const m = own as THREE.MeshStandardMaterial, o = mesh as unknown as THREE.BatchedMesh & THREE.InstancedMesh & THREE.SkinnedMesh & { _colorsTexture?: unknown };
      if (!mesh.castShadow || !m.visible || o.morphTargetInfluences?.length) continue;
      const geometry = standIn(mesh.geometry, this.made), cut = m.alphaTest > 0 || m.alphaToCoverage;
      const key = `${geometry.id} ${o.isBatchedMesh} ${!!o._colorsTexture} ${o.isInstancedMesh} ${!!o.instanceColor} ${o.isSkinnedMesh} ${m.shadowSide ?? m.side} ${cut && !!m.map} ${cut && !!m.alphaMap} ${m.wireframe} ${mesh.customDepthMaterial?.id} ${mesh.customDistanceMaterial?.id}`;
      if (!kinds.has(key)) kinds.set(key, this.small(mesh, own, geometry));
    }
    const all = [...kinds.values()]; this.scene.children.push(...all);
    return () => { this.scene.children = this.scene.children.filter((o) => !all.includes(o as THREE.Mesh)); };
  }
  /** The same thing, but for these. */
  private small(mesh: THREE.Mesh, material: THREE.Material, geometry: THREE.BufferGeometry): THREE.Mesh {
    const one = Object.create(mesh) as THREE.Mesh, o = mesh as unknown as THREE.BatchedMesh & THREE.InstancedMesh, batch = mesh as unknown as { _indirectTexture?: THREE.Texture; _matricesTexture?: THREE.Texture; _colorsTexture?: THREE.Texture | null };
    Object.assign(one, { geometry, material, children: [], visible: true, frustumCulled: false, boundingSphere: new THREE.Sphere(), layers: new THREE.Layers(), matrixAutoUpdate: false, matrixWorldAutoUpdate: false, onBeforeRender() {}, onAfterRender() {}, onBeforeShadow() {}, onAfterShadow() {} });
    // A batch fills these as it is first drawn. Until then three.js binds a blank one of another type, and the card refuses the draw.
    if (o.isBatchedMesh) for (const t of [batch._indirectTexture, batch._matricesTexture, batch._colorsTexture]) if (t && !t.version) t.needsUpdate = true;
    if (o.isBatchedMesh) Object.assign(one, { _multiDrawStarts: new Int32Array(1), _multiDrawCounts: new Int32Array([3]), _multiDrawCount: 1 });
    if (o.isInstancedMesh) (one as THREE.InstancedMesh).count = 1;
    return one;
  }
  private programs(m: THREE.Material) { return [...(this.renderer.properties.get(m) as { programs?: Map<string, { id: number; isReady(): boolean }> }).programs?.values() ?? []]; }
  /** Take in the draws the card has finished, and send the next whose shaders are linked: so many under way at once. Whether anything moved. */
  step(atOnce = 1): boolean {
    const { gl, flying, queue } = this; let moved = false;
    while (flying.length && gl.getSyncParameter(flying[0]!.sync, gl.SYNC_STATUS) === gl.SIGNALED) {
      const { sync, owns } = flying.shift()!; gl.deleteSync(sync); moved = true;
      for (const own of owns ?? []) { const left = unready.get(own)! - 1; if (left > 0) unready.set(own, left); else unready.delete(own); }
    }
    for (let i = 0; i < queue.length && flying.length < atOnce;) {
      if (!this.programs(queue[i]!.mesh.material as THREE.Material).every((q) => q.isReady())) { i++; continue; }
      const [{ mesh, owns }] = queue.splice(i, 1) as [Warm]; this.draw([mesh]); moved = true;
      flying.push({ sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!, owns });
    }
    if (moved) gl.flush();
    return moved;
  }
  private draw(some: THREE.Object3D[]) {
    if (!some.length) return;
    const { renderer, scene, camera } = this, meshes = drawable(scene), masks = meshes.map((m) => m.layers.mask), { autoUpdate } = renderer.shadowMap, was = now.scene;
    this.into(() => {
      try {
        for (const m of meshes) m.layers.mask = 0;
        scene.children.push(...some); now.scene = null; renderer.shadowMap.autoUpdate = false;
        renderer.render(scene, camera);
      } finally {
        scene.children.length -= some.length; now.scene = was; renderer.shadowMap.autoUpdate = autoUpdate; meshes.forEach((m, i) => { m.layers.mask = masks[i]!; });
      }
    });
  }
}
