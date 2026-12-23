// Cold Storage: the ice holding Crane 2 to its rail, and the thaw.
//
// Frozen: rime over the whole runway and the crane (a shared frost layer), a few hundred icicles hung in clusters off
// the rail, the power bus, the trolley, the cab and the hook block, and clear glaze welding each wheel truck to the rail.
// Thawing (the fireball): the glaze cracks and drops in slabs, icicles let go nearest the heat first and smash on the
// ice below, the smaller ones melt back where they hang, the frost recedes from the fireball along the rail, steam
// lifts off the steel and melt water keeps dripping for a while after.
// Straining (the drive surging against it): the crane shakes a few icicles loose.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { Q_WORLD } from '../../game/physics';
import { frostify } from '../../render/materials/frost';
import { makeRng } from '../../render/materials/noise';
import { clearIce } from '../../render/materials/clear-ice';
import { CRANE, CRANE_FROST } from './coldstorage-props';

/** how heavily the rime lies before the fire, on the runway and on the moving crane */
const RAIL_RIME = 0.64, CRANE_RIME = 0.68;
/** the trolley's and wheels' place on the rail */
const TROLLEY_Y = CRANE.railY - 0.34;
const WHEELS: [number, number][] = [[-0.94, -1], [0.94, -1], [-0.94, 1], [0.94, 1]];
const DOWN = new THREE.Vector3(0, -1, 0);
const WATER = new THREE.Color(0.42, 0.62, 0.78);
const STEAM = new THREE.Color(0.86, 0.92, 0.98);
const POWDER = new THREE.Color(0.83, 0.92, 1);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** value noise without allocation, for shaping the ice */
function lumpy(x: number, y: number, z: number, seed: number) {
  return Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 1.7) * Math.sin(z * 3.4 + seed * 0.6) * 0.6
    + Math.sin(x * 7.3 + y * 5.1 + seed * 2.3) * Math.sin(z * 6.7 - y * 4.2 + seed) * 0.4;
}

/**
 * One icicle, a metre long and unit radius at the root, hanging from y = 0. A frosted flare where it froze on, a
 * tapering body with drip rings, a slight bend and an uneven cross-section. Vertex colour says how white it is: rime at
 * the root, clear at the tip.
 */
function icicleGeometry() {
  const profile: [number, number][] = [[0, -1], [0.1, -0.93], [0.24, -0.77], [0.38, -0.63], [0.35, -0.56], [0.47, -0.41],
    [0.58, -0.29], [0.54, -0.23], [0.70, -0.12], [0.84, -0.05], [1.05, 0.0], [0.6, 0.06], [0, 0.06]];
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 8);
  geo.deleteAttribute('normal');
  const welded = mergeVertices(geo, 1e-4);
  const pos = welded.getAttribute('position') as THREE.BufferAttribute;
  const colour = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i);
    const y = pos.getY(i), a = Math.atan2(z, x);
    const k = 1 + 0.16 * Math.sin(a * 3 + y * 6.5) + 0.08 * Math.sin(a * 5 - y * 11);
    x *= k; z *= k;
    x += 0.09 * y * y; // a hang that drifted while it grew
    pos.setXYZ(i, x, y, z);
    const rime = THREE.MathUtils.smoothstep(y, -0.3, 0.0);
    // Snowed on down one side: clear ice alone vanishes against a pale wall.
    const side = 0.62 * THREE.MathUtils.smoothstep(Math.sin(a + 0.6 * Math.sin(y * 9)), 0.1, 0.8) * THREE.MathUtils.smoothstep(y, -1, -0.5);
    const white = Math.max(rime, side); colour.set([white, white, white], i * 3);
  }
  welded.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  welded.computeVertexNormals();
  return welded;
}

/** A lump of clear glaze, unit size, sagging into drip lobes underneath. */
function glazeGeometry(seed: number) {
  const geo = mergeVertices(new THREE.IcosahedronGeometry(1, 7).deleteAttribute('uv').deleteAttribute('normal'), 1e-4);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, white = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.multiplyScalar(1 + 0.2 * lumpy(v.x, v.y, v.z, seed));
    if (v.y < -0.25) v.y -= (-v.y - 0.25) * (0.5 + 0.9 * Math.max(0, lumpy(v.x * 1.9, 0, v.z * 1.9, seed + 4)));
    pos.setXYZ(i, v.x, v.y, v.z);
    white.fill(THREE.MathUtils.smoothstep(v.y, 0.45, 1.1), i * 3, i * 3 + 3); // snowed on from above
  }
  geo.setAttribute('color', new THREE.BufferAttribute(white, 3));
  geo.computeVertexNormals();
  return geo;
}

interface Hang { p: THREE.Vector3; length: number; radius: number; yaw: number; lean: number }

/** Clusters of icicles along an edge: a long one now and then with smaller ones crowding it. */
function edge(out: Hang[], from: THREE.Vector3, to: THREE.Vector3, rng: () => number,
  { gap = [0.1, 0.24], len = [0.07, 0.32], big = 0.22, bigLen = [0.45, 1.05], skip }: {
    gap?: [number, number]; len?: [number, number]; big?: number; bigLen?: [number, number]; skip?: (p: THREE.Vector3) => boolean;
  } = {}) {
  const span = from.distanceTo(to), dir = to.clone().sub(from).normalize();
  for (let d = rng() * gap[0]; d < span; d += gap[0] + rng() * (gap[1] - gap[0])) {
    const p = from.clone().addScaledVector(dir, d);
    if (skip?.(p)) continue;
    const long = rng() < big;
    const length = long ? bigLen[0] + rng() * (bigLen[1] - bigLen[0]) : len[0] + rng() ** 1.6 * (len[1] - len[0]);
    out.push({ p, length, radius: 0.012 + length * (0.055 + rng() * 0.03), yaw: rng() * Math.PI * 2, lean: (rng() - 0.5) * 0.1 });
    // Smaller ones crowd a long one, as melt runs off it.
    for (let k = long ? 1 + Math.floor(rng() * 2) : 0; k > 0; k--) {
      const l = length * (0.18 + rng() * 0.4);
      out.push({ p: p.clone().addScaledVector(dir, (rng() - 0.5) * 0.16).add(new THREE.Vector3(0, 0, (rng() - 0.5) * 0.04)),
        length: l, radius: 0.01 + l * 0.07, yaw: rng() * 6.28, lean: (rng() - 0.5) * 0.14 });
    }
  }
}

type State = 'hung' | 'falling' | 'melting' | 'gone';
interface Icicle extends Hang { set: IcicleSet; index: number; state: State; release: number; drops: boolean; drip: number }

class IcicleSet {
  readonly mesh: THREE.InstancedMesh;
  readonly items: Icicle[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private s = new THREE.Vector3();
  constructor(readonly parent: THREE.Object3D, hangs: Hang[], geo: THREE.BufferGeometry, mat: THREE.Material) {
    this.mesh = new THREE.InstancedMesh(geo, mat, hangs.length);
    this.mesh.name = 'Icicles';
    this.mesh.userData.treatAsOpaque = true; // it writes depth, so the AO pass needn't draw it again
    // Hanging instances only shrink. Detached ice moves in its own unculled batch.
    this.mesh.userData.noShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    hangs.forEach((h, index) => {
      this.items.push({ ...h, set: this, index, state: 'hung', release: Infinity, drops: true, drip: rnd(0, 0.6) });
      this.write(this.items[index]!);
    });
    parent.add(this.mesh);
  }
  write(i: Icicle, scale = 1) {
    this.e.set(i.lean, i.yaw, i.lean * 0.6);
    this.q.setFromEuler(this.e);
    this.s.set(i.radius, i.length * scale, i.radius).multiplyScalar(i.state === 'gone' ? 0 : 1);
    this.m.compose(i.p, this.q, this.s);
    this.mesh.setMatrixAt(i.index, this.m);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** an icicle's root, and its tip, in world space */
  root(i: Icicle, out: THREE.Vector3) { return this.parent.localToWorld(out.copy(i.p)); }
  tip(i: Icicle, out: THREE.Vector3) { return this.parent.localToWorld(out.copy(i.p).setY(i.p.y - i.length)); }
  world(i: Icicle, out: THREE.Matrix4) {
    this.mesh.getMatrixAt(i.index, out);
    return out.premultiply(this.parent.matrixWorld);
  }
}

interface Falling { pos: THREE.Vector3; vel: THREE.Vector3; quat: THREE.Quaternion; spin: THREE.Quaternion; scale: THREE.Vector3; floor: number; size: number }
interface Slab { index: number; pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; vel: THREE.Vector3; spin: THREE.Vector3; floor: number; size: number; falling: boolean }

/** Frost, icicles and glaze for the crane, and the thaw that takes them off. */
export class CraneIce {
  private sets: IcicleSet[] = [];
  private falling: Falling[] = [];
  private fallMesh: THREE.InstancedMesh;
  private slabs: Slab[] = [];
  private glaze!: THREE.InstancedMesh;
  private thawT = -1;
  private broken = false;
  private centre = new THREE.Vector3();
  private drips: THREE.Vector3[] = [];
  private smashGap = 0;
  private dripSound = 0;
  /** the steel the ice comes off, and how rough it is dry: it runs wet and glossy for a while after the thaw */
  private wet: { mat: THREE.MeshStandardMaterial; dry: number; env: number }[] = [];
  private v = new THREE.Vector3();
  private w = new THREE.Vector3();
  private m = new THREE.Matrix4();
  readonly iceMat: THREE.MeshPhysicalMaterial;

  constructor(private g: Game, parts: { trolley: THREE.Object3D; cab: THREE.Object3D; hook: THREE.Object3D; frost: THREE.Object3D[]; keepClear: THREE.Object3D[] }) {
    CRANE_FROST.rail.value = RAIL_RIME;
    CRANE_FROST.crane.value = CRANE_RIME;
    CRANE_FROST.melt.radius.value = 0;
    CRANE_FROST.melt.centre.value.set(0, -500, 0);
    this.frost(parts.frost, parts.keepClear);

    this.iceMat = clearIce('icicle', { body: 0.42 });
    const geo = icicleGeometry();
    const rng = makeRng(77031);
    const { home, z, railY, gauge } = CRANE;
    const P = (x: number, y: number, zz: number) => new THREE.Vector3(x, y, zz);

    // The runway: under both running rails, both girder flanges and the power bus, thickest round the crane.
    const rail: Hang[] = [];
    const nearCrane = (p: THREE.Vector3) => Math.abs(p.x - home) < 1.6;
    for (const side of [-1, 1]) {
      const rz = z + side * gauge;
      edge(rail, P(home - 5.4, railY - 0.122, rz), P(home + 4.6, railY - 0.122, rz), rng, { skip: nearCrane, gap: [0.1, 0.24], big: 0.2 });
      for (const dz of [-0.165, 0.165]) {
        edge(rail, P(home - 6.2, railY + 0.04, rz + dz), P(home + 4.6, railY + 0.04, rz + dz), rng, { skip: nearCrane, gap: [0.18, 0.42], big: 0.34, bigLen: [0.5, 1.25] });
      }
    }
    edge(rail, P(home - 6.5, railY + 0.25, z - 1.37), P(home + 5.2, railY + 0.25, z - 1.37), rng, { gap: [0.16, 0.34], len: [0.06, 0.26], big: 0.2, bigLen: [0.35, 0.8] });
    // Beneath the transverse roof steel the girders hang from.
    for (const x of [31.97, 36.15]) for (const dx of [-0.15, 0.15]) {
      edge(rail, P(x + dx, railY + 0.51, z - gauge - 0.4), P(x + dx, railY + 0.51, z + gauge + 0.4), rng, { gap: [0.16, 0.34], len: [0.08, 0.34], big: 0.25, bigLen: [0.4, 0.62] });
    }
    // The glaze's own drips, off each locked truck.
    for (const [wx, side] of WHEELS) {
      edge(rail, P(home + wx - 0.42, TROLLEY_Y - 0.33, z + side * (gauge + 0.16)), P(home + wx + 0.42, TROLLEY_Y - 0.33, z + side * (gauge + 0.16)), rng,
        { gap: [0.06, 0.14], len: [0.1, 0.38], big: 0.35, bigLen: [0.5, 0.95] });
    }
    this.sets.push(new IcicleSet(g.scene, rail, geo, this.iceMat));

    // The trolley: its front skirt, its back edge, its ends and the hoist outrigger.
    const trolley: Hang[] = [];
    edge(trolley, P(-1.12, -0.55, 0.9), P(1.12, -0.55, 0.9), rng, { gap: [0.07, 0.16], big: 0.3, bigLen: [0.4, 0.8] });
    edge(trolley, P(-1.38, -0.12, -1.18), P(1.38, -0.12, -1.18), rng, { gap: [0.08, 0.18], big: 0.25 });
    for (const x of [-1.38, 1.38]) edge(trolley, P(x, -0.12, -1.1), P(x, -0.12, 0.75), rng, { gap: [0.09, 0.2], big: 0.2 });
    edge(trolley, P(-0.4, -0.21, 1.86), P(0.64, -0.21, 1.86), rng, { gap: [0.08, 0.16], big: 0.3, bigLen: [0.35, 0.7] });
    this.sets.push(new IcicleSet(parts.trolley, trolley, geo, this.iceMat));

    // The cab: a fringe off the roof over the glazing, a heavier one under the floor pan and the belly.
    const cab: Hang[] = [];
    const rim: [number, number][] = [[-1.46, -0.78], [-1.11, -1.17], [1.12, -1.17], [1.46, -0.79], [1.46, 0.79], [1.12, 1.17], [-1.11, 1.17], [-1.46, 0.78], [-1.46, -0.78]];
    for (let i = 0; i < rim.length - 1; i++) {
      const [ax, az] = rim[i]!, [bx, bz] = rim[i + 1]!;
      edge(cab, P(ax, 2.12, az), P(bx, 2.12, bz), rng, { gap: [0.11, 0.24], len: [0.05, 0.22], big: 0.14, bigLen: [0.3, 0.5] });
      edge(cab, P(ax * 0.98, -0.33, az * 0.98), P(bx * 0.98, -0.33, bz * 0.98), rng, { gap: [0.1, 0.22], len: [0.08, 0.34], big: 0.32, bigLen: [0.5, 1.15] });
    }
    for (const zz of [-0.58, 0.58]) edge(cab, P(-1.12, -0.43, zz), P(1.28, -0.43, zz), rng, { gap: [0.12, 0.26], len: [0.08, 0.3], big: 0.28, bigLen: [0.45, 0.9] });
    this.sets.push(new IcicleSet(parts.cab, cab, geo, this.iceMat));

    // The hook block: its cheek plates and the hook's heel.
    const hook: Hang[] = [];
    for (const side of [-0.15, 0.15]) edge(hook, P(-0.2, -3.71, side), P(0.2, -3.71, side), rng, { gap: [0.05, 0.1], len: [0.06, 0.22], big: 0.3, bigLen: [0.3, 0.5] });
    edge(hook, P(-0.25, -4.73, 0), P(0.15, -4.75, 0), rng, { gap: [0.06, 0.1], len: [0.05, 0.18], big: 0.25, bigLen: [0.25, 0.4] });
    this.sets.push(new IcicleSet(parts.hook, hook, geo, this.iceMat));

    this.fallMesh = new THREE.InstancedMesh(geo, this.iceMat, this.sets.reduce((n, s) => n + s.items.length, 0));
    this.fallMesh.name = 'Falling icicles';
    this.fallMesh.userData.treatAsOpaque = true;
    this.fallMesh.frustumCulled = false;
    this.fallMesh.userData.noShadow = true; this.fallMesh.receiveShadow = true;
    this.fallMesh.count = 0;
    this.fallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.scene.add(this.fallMesh);

    this.buildGlaze();
  }

  /** Rime the crane's own steel. Glass, screens, the card and lit parts stay clear. */
  private frost(roots: THREE.Object3D[], keepClear: THREE.Object3D[]) {
    const made = new Map<THREE.Material, THREE.Material>();
    const skip = new Set<THREE.Object3D>();
    for (const k of keepClear) k.traverse((o) => skip.add(o));
    for (const root of roots) root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || skip.has(mesh) || Array.isArray(mesh.material)) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat.isMeshStandardMaterial || mat.transparent || !mat.name || mat.name === 'glass' || mat.name.startsWith('emi_')) return;
      if (!made.has(mat)) {
        const frosted = frostify(mat, CRANE_FROST.crane, undefined, true);
        made.set(mat, frosted);
        this.wet.push({ mat: frosted, dry: frosted.roughness, env: frosted.envMapIntensity });
      }
      mesh.material = made.get(mat)!;
    });
  }

  /** Clear ice welding each wheel truck to the running rail, with a sheath running along the rail either side. */
  private buildGlaze() {
    const { home, z, gauge } = CRANE;
    const mat = clearIce('brake-glaze', { body: 0.3, cracks: 0.8 });
    const rng = makeRng(4417);
    const lumps: [number, number, number, number, number, number][] = [];
    for (const [wx, side] of WHEELS) {
      const x = home + wx, zz = z + side * (gauge + 0.1);
      lumps.push([x, TROLLEY_Y - 0.05, zz, 0.56, 0.34, 0.27], [x + rnd(-0.12, 0.12), TROLLEY_Y + 0.22, zz - side * 0.06, 0.48, 0.2, 0.24]);
      for (const dx of [-0.62, 0.62]) lumps.push([x + dx, TROLLEY_Y + 0.27, z + side * gauge, 0.42, 0.13, 0.2]);
    }
    // Rail sheaths beyond the trolley's ends, where the frozen runway starts.
    for (const side of [-1, 1]) for (const dx of [-1.9, 1.95]) lumps.push([home + dx, CRANE.railY - 0.08, z + side * gauge, 0.55, 0.11, 0.17]);
    this.glaze = new THREE.InstancedMesh(glazeGeometry(1.37), mat, lumps.length);
    this.glaze.name = 'Brake glaze';
    this.glaze.userData.treatAsOpaque = true;
    this.glaze.frustumCulled = false;
    this.glaze.receiveShadow = true;
    lumps.forEach(([x, y, zz, sx, sy, sz], index) => {
      const slab: Slab = {
        index, pos: new THREE.Vector3(x, y, zz), rot: new THREE.Euler((rng() - 0.5) * 0.3, rng() * 6.28, (rng() - 0.5) * 0.3),
        scale: new THREE.Vector3(sx, sy, sz), vel: new THREE.Vector3(), spin: new THREE.Vector3(), floor: 0, size: Math.max(sx, sy, sz), falling: false,
      };
      this.slabs.push(slab);
      this.writeSlab(slab);
    });
    this.g.scene.add(this.glaze);
  }

  private writeSlab(s: Slab, gone = false) {
    this.glaze.setMatrixAt(s.index, this.m.compose(s.pos, new THREE.Quaternion().setFromEuler(s.rot), gone ? this.w.set(0, 0, 0) : s.scale));
    this.glaze.instanceMatrix.needsUpdate = true;
  }

  /** Icicles shaken off the crane by a drive surge: up to `count` of the hanging ones on the moving parts. */
  shed(count: number) {
    const loose = this.sets.slice(1, 3).flatMap((s) => s.items.filter((i) => i.state === 'hung' && i.length > 0.14));
    for (let n = 0; n < count && loose.length; n++) {
      const i = loose.splice(Math.floor(Math.random() * loose.length), 1)[0]!;
      this.drop(i, this.v.set(rnd(-0.4, 0.4), rnd(-0.2, 0.3), rnd(-0.4, 0.4)));
    }
    // Powder off the glaze.
    for (const [wx, side] of WHEELS) {
      const p = this.v.set(CRANE.home + wx + rnd(-0.4, 0.4), TROLLEY_Y - 0.25, CRANE.z + side * (CRANE.gauge + 0.2));
      this.g.fx.smoke.spawn(p, this.w.set(rnd(-0.3, 0.3), -1.4, side * 0.3), POWDER, rnd(0.14, 0.26), rnd(1.1, 1.8), 0.5, 1.1, 0.9, 0.26);
    }
  }

  /** The fire reached the crane. `at` is the heart of the blast; the melt spreads from above it. */
  thaw(at: THREE.Vector3) {
    this.thawT = 0;
    this.centre.set(at.x + 1.2, CRANE.railY - 0.8, CRANE.z + 0.4);
    CRANE_FROST.melt.centre.value.copy(this.centre);
    for (const set of this.sets) for (const i of set.items) {
      if (i.state !== 'hung') continue;
      const d = set.root(i, this.v).distanceTo(this.centre);
      i.drops = i.length > 0.11 ? Math.random() < 0.74 : Math.random() < 0.4;
      i.release = 0.22 + d * 0.19 + rnd(0, 0.85) + (i.drops ? 0 : 0.3);
      this.drips.push(set.root(i, new THREE.Vector3()));
    }
  }

  /** every icicle and slab in the crane's path is down or melted */
  get clear() { return this.broken && this.falling.length === 0 && this.sets.every((s) => s.items.every((i) => i.state === 'gone')); }

  private drop(i: Icicle, vel: THREE.Vector3) {
    i.set.world(i, this.m);
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scale = new THREE.Vector3();
    this.m.decompose(pos, quat, scale);
    const hit = this.g.physics.ray(this.w.copy(pos).addScaledVector(DOWN, i.length + 0.02), DOWN, 30, Q_WORLD);
    // Icicles fall nearly point-first, with a slow topple as they go.
    const spin = new THREE.Quaternion().setFromAxisAngle(this.w.set(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), rnd(0.15, 0.7));
    this.falling.push({ pos, vel: vel.clone(), quat, spin, scale, floor: hit ? hit.point.y : 0.06, size: i.length });
    i.state = 'gone';
    i.set.write(i);
  }

  private smash(f: Falling) {
    const g = this.g, p = f.pos.setY(f.floor + 0.03);
    g.fx.shards(p, f.size > 0.4 ? 5 : 2, g.fx.iceMat, 0.03 + f.size * 0.06, 1.6 + f.size * 2.2, 0.25);
    for (let k = 0; k < 4; k++) g.fx.glow.spawn(p, this.w.set(rnd(-1.5, 1.5), rnd(0.6, 2.4), rnd(-1.5, 1.5)), POWDER, rnd(0.02, 0.04), rnd(0.25, 0.5), 6, 1, 0, 0.5);
    g.fx.smoke.spawn(p, this.w.set(0, 0.25, 0), POWDER, 0.12 + f.size * 0.3, rnd(0.6, 1.0), -0.1, 1.6, 1.2, 0.35);
    if (this.smashGap <= 0) {
      this.smashGap = 0.05;
      audio.play('impact_glass', { pos: p, volume: Math.min(0.85, 0.28 + f.size * 0.55), pitch: rnd(1.2, 1.75) - f.size * 0.4 });
    }
  }

  private breakGlaze() {
    const g = this.g;
    this.broken = true;
    g.scene.updateMatrixWorld();
    for (const slab of this.slabs) {
      const hit = g.physics.ray(this.v.copy(slab.pos), DOWN, 30, Q_WORLD);
      slab.falling = true;
      slab.floor = hit ? hit.point.y : 0.06;
      slab.vel.set(rnd(-0.8, 0.8), rnd(0.3, 1.6), (slab.pos.z - CRANE.z) * rnd(0.6, 1.4));
      slab.spin.set(rnd(-3, 3), rnd(-2, 2), rnd(-3, 3));
    }
    for (const [wx, side] of WHEELS) {
      const p = this.v.set(CRANE.home + wx, TROLLEY_Y, CRANE.z + side * CRANE.gauge);
      g.fx.shards(p, 8, g.fx.iceMat, 0.07, 4.5, 0.6);
      for (let k = 0; k < 6; k++) g.fx.smoke.spawn(p, this.w.set(rnd(-1, 1), rnd(-1.2, 0.6), side * rnd(0.2, 1.4)), POWDER, rnd(0.3, 0.6), rnd(1.4, 2.6), 0.2, 0.9, 0.8, 0.38);
    }
    audio.play('glass_shatter', { pos: this.centre, volume: 1.0, pitch: 0.62 });
    audio.play('ice_creak', { pos: this.centre, volume: 1.0, pitch: 0.8 });
  }

  update(dt: number) {
    const g = this.g;
    this.smashGap -= dt;
    this.updateFalling(dt);
    if (this.thawT < 0) return;
    const before = this.thawT, t = (this.thawT += dt);
    if (before < 0.3 && t >= 0.3) this.breakGlaze();
    CRANE_FROST.melt.radius.value = 8.5 * (1 - Math.exp(-Math.max(0, t - 0.15) * 0.75));
    CRANE_FROST.crane.value = CRANE_RIME * (1 - THREE.MathUtils.smootherstep(t, 0.3, 3.2));
    const wet = THREE.MathUtils.smoothstep(t, 0.8, 3.2) * (1 - THREE.MathUtils.smoothstep(t, 14, 40));
    for (const { mat, dry, env } of this.wet) { mat.roughness = dry * (1 - 0.6 * wet); mat.envMapIntensity = env * (1 + 0.7 * wet); }
    let hanging = false;
    for (const set of this.sets) for (const i of set.items) {
      if (i.state === 'hung' && t >= i.release) {
        if (i.drops) this.drop(i, this.v.set(rnd(-0.15, 0.15), 0, rnd(-0.15, 0.15)));
        else i.state = 'melting';
      }
      if (i.state === 'melting') {
        i.length *= Math.exp(-dt * rnd(0.6, 1.4));
        i.drip -= dt;
        if (i.drip <= 0) { i.drip = rnd(0.12, 0.4); this.drip(set.tip(i, this.v)); }
        if (i.length < 0.02) i.state = 'gone';
        set.write(i);
      }
      if (i.state === 'hung' || i.state === 'melting') hanging = true;
    }
    // Melt water off the steel the ice let go of, easing off over ten seconds or so.
    const rate = 60 * (1 - THREE.MathUtils.smoothstep(t, 1.5, 12));
    for (let n = rate * dt + Math.random(); n >= 1 && this.drips.length; n--) this.drip(this.drips[Math.floor(Math.random() * this.drips.length)]!);
    this.dripSound -= dt;
    if (t > 1.2 && rate > 6 && this.dripSound <= 0) {
      this.dripSound = rnd(0.18, 0.5);
      audio.play('drip', { pos: this.drips[Math.floor(Math.random() * this.drips.length)], volume: rnd(0.35, 0.65), pitch: rnd(0.85, 1.3) });
    }
    // Steam lifting off the steel as the fire's heat goes into the ice.
    if (t > 0.25 && t < 4) {
      const strength = 1 - THREE.MathUtils.smoothstep(t, 0.6, 4);
      for (let n = 0; n < 3; n++) if (Math.random() < strength) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const p = this.v.set(CRANE.home + rnd(-3.5, 3.5), CRANE.railY + rnd(-0.4, 0.2), CRANE.z + side * CRANE.gauge + rnd(-0.3, 0.3));
        g.fx.smoke.spawn(p, this.w.set(rnd(-0.25, 0.25), rnd(0.5, 1.3), rnd(-0.25, 0.25)), STEAM, rnd(0.3, 0.7), rnd(1.4, 2.6), -0.35, 0.8, 0.9, 0.3);
      }
    }
    // And a thin breath of it for a while after, off the rail and the wet ice below.
    if (t > 3 && t < 34 && Math.random() < dt * 5) {
      const low = Math.random() < 0.4, p = this.v.set(CRANE.home + rnd(-4.5, 4.5), low ? 0.25 : CRANE.railY + rnd(-0.6, 0.2), CRANE.z + rnd(low ? -4 : -1.4, low ? 4 : 1.4));
      g.fx.smoke.spawn(p, this.w.set(rnd(-0.12, 0.12), rnd(0.15, 0.4), rnd(-0.12, 0.12)), STEAM, rnd(0.4, 0.7), rnd(3, 5), -0.06, 0.4, 0.7, 0.045 * (1 - THREE.MathUtils.smoothstep(t, 20, 34)));
    }
    if (t > 40 && !hanging && !this.slabs.length && !this.falling.length) this.thawT = -1;
  }

  private drip(at: THREE.Vector3) {
    this.g.fx.glow.spawn(at, this.w.set(rnd(-0.05, 0.05), -rnd(0.2, 0.8), rnd(-0.05, 0.05)), WATER, rnd(0.03, 0.05), rnd(1.1, 1.5), 9.8, 0, 0, 0.9);
  }

  private updateFalling(dt: number) {
    const g = this.g;
    for (let k = this.falling.length - 1; k >= 0; k--) {
      const f = this.falling[k]!;
      f.vel.y -= 9.8 * dt;
      f.pos.addScaledVector(f.vel, dt);
      f.quat.slerp(f.quat.clone().multiply(f.spin), Math.min(1, dt * 1.5));
      if (f.pos.y <= f.floor) { this.smash(f); this.falling.splice(k, 1); }
    }
    for (let k = 0; k < this.falling.length; k++) {
      const f = this.falling[k]!;
      this.fallMesh.setMatrixAt(k, this.m.compose(f.pos, f.quat, f.scale));
    }
    this.fallMesh.count = this.falling.length;
    this.fallMesh.instanceMatrix.needsUpdate = true;

    for (let k = this.slabs.length - 1; k >= 0; k--) {
      const s = this.slabs[k]!;
      if (!s.falling) continue;
      s.vel.y -= 9.8 * dt;
      s.pos.addScaledVector(s.vel, dt);
      s.rot.set(s.rot.x + s.spin.x * dt, s.rot.y + s.spin.y * dt, s.rot.z + s.spin.z * dt);
      const landed = s.pos.y - s.size * 0.3 <= s.floor;
      this.writeSlab(s, landed);
      if (!landed) continue;
      // A slab of glaze bursts on the ice.
      const p = this.v.copy(s.pos).setY(s.floor + 0.05);
      g.fx.shards(p, 10, g.fx.iceMat, 0.06 + s.size * 0.08, 3.4, 0.45);
      for (let n = 0; n < 5; n++) g.fx.smoke.spawn(p, this.w.set(rnd(-1.4, 1.4), rnd(0.2, 0.9), rnd(-1.4, 1.4)), POWDER, rnd(0.3, 0.6), rnd(1, 1.8), 0.1, 1.4, 1, 0.42);
      if (this.smashGap <= 0.02) audio.play('glass_shatter', { pos: p, volume: 0.75, pitch: rnd(0.75, 1.0) });
      this.smashGap = 0.05;
      this.slabs.splice(k, 1);
    }
  }

  dispose() {
    this.fallMesh.geometry.dispose();
    this.glaze.geometry.dispose();
  }
}
