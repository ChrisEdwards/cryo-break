// Turns a grown plant into triangles: four detail levels and a cheap shape for shadows. Each level drops leaves at
// random and enlarges the rest to cover the same area ("stochastic simplification", Cook et al. 2007), so a plant keeps
// its volume and colour as it recedes.
import * as THREE from 'three';
import { Grower, seeded, UP, vec, type Fruit, type Leaf, type Tube } from './grower';
import { layerIndex, PROFILES, type Layer } from './sheet';
import { kindOf, type LivingKind } from './species';

/** What a shot can hit, in the plant's own space: where each leaf starts, where it ends, and how wide it is. */
export interface Hit { a: THREE.Vector3; b: THREE.Vector3; radius: number; tint: readonly number[]; fruit: boolean }
export interface PlantModel {
  /** Four, or three for a kind whose furthest level is a card. */
  levels: THREE.BufferGeometry[]; shadow: THREE.BufferGeometry | null; hits: Hit[];
  /** Tight sphere round the plant, and its height or drop. */
  sphere: THREE.Sphere; height: number;
}

/** Kinds whose furthest mesh would be smaller than this are drawn as cards instead. Trees are too large and too few. */
const CARD_BELOW = 1000;
/** Attributes as the shader reads them. Sway and flutter are packed: see the vertex shader. */
class Pile {
  position: number[] = []; normal: number[] = []; uv: number[] = []; plantA: number[] = []; plantB: number[] = []; plantC: number[] = []; plantT: number[] = []; index: number[] = [];
  get count() { return this.position.length / 3; }
  get triangles() { return this.index.length / 3; }
  vertex(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, layer: number, ao: number, sway: number, flutter: number, mass: THREE.Vector3, leaf: number, pivot: THREE.Vector3, phase: number, tint: readonly number[], along: number) {
    this.position.push(p.x, p.y, p.z); this.normal.push(n.x * 127, n.y * 127, n.z * 127, 0); this.uv.push(u, v);
    this.plantA.push(layer, ao * 255, Math.min(255, sway * 1500), Math.min(255, flutter * 6000));
    this.plantB.push(mass.x * 127, mass.y * 127, mass.z * 127, leaf * 127);
    this.plantC.push(pivot.x, pivot.y, pivot.z, phase);
    this.plantT.push(...tint.map((c) => Math.min(255, c * 127)), along * 255);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.normal), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('plantA', new THREE.BufferAttribute(new Uint8Array(this.plantA), 4));
    g.setAttribute('plantB', new THREE.BufferAttribute(new Int8Array(this.plantB), 4, true));
    g.setAttribute('plantC', new THREE.BufferAttribute(new Float32Array(this.plantC), 4));
    g.setAttribute('plantT', new THREE.BufferAttribute(new Uint8Array(this.plantT), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.index), 1));
    return g;
  }
}

/** Widest reach of a leaf's outline between two heights. */
function extent(layer: Layer, t0: number, t1: number): [number, number] {
  const { outline } = PROFILES[layer], n = outline.length - 1;
  let l = 1, r = -1;
  const take = (t: number) => {
    const at = Math.max(0, Math.min(1, t)) * n, i = Math.min(n - 1, Math.floor(at)), k = at - i;
    l = Math.min(l, outline[i]![0]! * (1 - k) + outline[i + 1]![0]! * k); r = Math.max(r, outline[i]![1]! * (1 - k) + outline[i + 1]![1]! * k);
  };
  take(t0); take(t1);
  for (let i = Math.ceil(t0 * n); i <= t1 * n; i++) take(i / n);
  return [l, r];
}

/** Light that reaches a point through the plant's own leaves, from a coarse grid of how much leaf is where. */
class Shade {
  private cells: Float32Array;
  private dims: [number, number, number];
  private size: number;
  private min: THREE.Vector3;
  private static readonly RAYS = Array.from({ length: 11 }, (_, i) => { const y = 0.12 + 0.88 * (i + 0.5) / 11, r = Math.sqrt(1 - y * y); return vec(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r); });
  constructor(g: Grower, box: THREE.Box3) {
    const span = box.getSize(vec()).addScalar(0.02);
    this.size = Math.max(span.x, span.y, span.z) / 22;
    this.min = box.min.clone().addScalar(-0.01);
    this.dims = [span.x, span.y, span.z].map((s) => Math.max(1, Math.ceil(s / this.size))) as [number, number, number];
    this.cells = new Float32Array(this.dims[0] * this.dims[1] * this.dims[2]);
    const cell = this.size ** 3, add = (p: THREE.Vector3, area: number) => { const i = this.at(p); if (i >= 0) this.cells[i]! += area / cell; };
    for (const l of g.leaves) {
      const area = l.length * l.length * PROFILES[l.layer].aspect * l.wide * 0.55;
      for (const t of [0.25, 0.5, 0.75]) add(l.at.clone().addScaledVector(l.dir, l.length * t), area / 3);
    }
    for (const t of g.tubes) for (let i = 1; i < t.points.length; i++) add(t.points[i]!, t.points[i]!.distanceTo(t.points[i - 1]!) * t.radii[i]! * 2);
  }
  private at(p: THREE.Vector3) {
    const x = Math.floor((p.x - this.min.x) / this.size), y = Math.floor((p.y - this.min.y) / this.size), z = Math.floor((p.z - this.min.z) / this.size);
    return x < 0 || y < 0 || z < 0 || x >= this.dims[0] || y >= this.dims[1] || z >= this.dims[2] ? -1 : (y * this.dims[2] + z) * this.dims[0] + x;
  }
  open(p: THREE.Vector3) {
    let light = 0;
    const q = vec();
    for (const ray of Shade.RAYS) {
      let depth = 0;
      for (let s = 1.2; s < 24; s += 1.25) {
        const i = this.at(q.copy(p).addScaledVector(ray, s * this.size));
        if (i < 0) break;
        depth += this.cells[i]!;
      }
      light += Math.exp(-0.32 * depth * this.size * 1.25);
    }
    return light / Shade.RAYS.length;
  }
}

interface Lit { ao(p: THREE.Vector3): number; mass(p: THREE.Vector3): THREE.Vector3 }

const P = vec(), N = vec(), T = vec(), SIDE = vec(), FACE = vec(), Q = vec();
/** One leaf as a grid bent along its spine. */
function meshLeaf(pile: Pile, leaf: Leaf, rows: number, cols: number, scale: number, lit: Lit) {
  const { attach, aspect } = PROFILES[leaf.layer], length = leaf.length * scale, half = length * aspect * leaf.wide / 2;
  SIDE.crossVectors(leaf.dir, leaf.face).normalize();
  if (SIDE.lengthSq() < 0.5) SIDE.crossVectors(leaf.dir, vec(1, 0.1, 0.2)).normalize();
  FACE.crossVectors(SIDE, leaf.dir).normalize();
  const bend = leaf.droop / Math.max(0.2, 1 - attach) / length, layer = layerIndex(leaf.layer), first = pile.count, points: THREE.Vector3[] = [], ruffle = cols > 2 ? leaf.ruffle : leaf.ruffle * 0.3;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, s = (t - attach) * length, a = bend * s;
    // A circular arc: the lobes behind the stalk fall away the same way the tip does.
    const run = Math.abs(bend) < 1e-3 ? s : Math.sin(a) / bend, fall = Math.abs(bend) < 1e-3 ? 0 : (1 - Math.cos(a)) / bend;
    P.copy(leaf.at).addScaledVector(leaf.dir, run).addScaledVector(FACE, -fall);
    N.copy(FACE).multiplyScalar(Math.cos(a)).addScaledVector(leaf.dir, Math.sin(a));
    const [l, r] = extent(leaf.layer, t - (rows > 5 ? 0.5 : 0.75) / rows, t + (rows > 5 ? 0.5 : 0.75) / rows);
    for (let j = 0; j <= cols; j++) {
      const x = cols === 1 ? (j ? r : l) : j * 2 <= cols ? l * (1 - j * 2 / cols) : r * (j * 2 / cols - 1), q = Math.abs(x);
      const lift = half * (leaf.fold * q + leaf.cup * q * q) * 1.6 + ruffle * length * q * q * Math.sin(t * 23 + leaf.phase * 40 + (x < 0 ? 2.1 : 0)) * (0.35 + 0.65 * t);
      points.push(P.clone().addScaledVector(SIDE, x * half).addScaledVector(N, lift));
      pile.uv.push(x * 0.5 + 0.5, t);
    }
  }
  const w = cols + 1, grid = (i: number, j: number) => points[Math.max(0, Math.min(rows, i)) * w + Math.max(0, Math.min(cols, j))]!;
  const base = lit.ao(leaf.at), tipPoint = grid(rows, cols >> 1), tip = lit.ao(tipPoint);
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const p = grid(i, j), t = i / rows;
    T.subVectors(grid(i + 1, j), grid(i - 1, j)); Q.subVectors(grid(i, j + 1), grid(i, j - 1));
    N.crossVectors(Q, T).normalize();
    pile.position.push(p.x, p.y, p.z); pile.normal.push(N.x * 127, N.y * 127, N.z * 127, 0);
    // Darker down in the fold and at the stalk, whatever the light.
    const crease = 1 - 0.2 * (1 - Math.min(1, Math.abs(j / cols - 0.5) * 4)) * (cols > 1 ? 1 : 0) * leaf.fold * 3;
    pile.plantA.push(layer, 255 * (base + (tip - base) * t) * crease * (0.8 + 0.2 * Math.min(1, t * 3)), Math.min(255, leaf.sway * 1500), Math.min(255, leaf.flutter * 6000));
    const m = lit.mass(p);
    pile.plantB.push(m.x * 127, m.y * 127, m.z * 127, 127);
    pile.plantC.push(leaf.at.x, leaf.at.y, leaf.at.z, leaf.phase);
    pile.plantT.push(...leaf.tint.map((c) => Math.min(255, c * 127)), t * 255);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = first + i * w + j, b = a + 1, c = a + w, d = c + 1;
    pile.index.push(a, b, d, a, d, c);
  }
}

function meshTube(pile: Pile, tube: Tube, sides: number, stride: number, lit: Lit) {
  const keep = tube.points.map((_, i) => i).filter((i) => i % stride === 0 || i === tube.points.length - 1), n = keep.length, first = pile.count, layer = layerIndex(tube.layer);
  const length = tube.points.reduce((sum, p, i) => sum + (i ? p.distanceTo(tube.points[i - 1]!) : 0), 0), round = Math.max(1, Math.round(tube.radii[0]! * 6.28 / 0.45)), tile = tube.woody ? 0.45 : 0.12;
  const x = vec(), y = vec(), out = vec(), at = vec(), far = vec(0, 0, 0);
  let run = 0;
  for (let k = 0; k < n; k++) {
    const i = keep[k]!, p = tube.points[i]!, before = tube.points[keep[Math.max(0, k - 1)]!]!, after = tube.points[keep[Math.min(n - 1, k + 1)]!]!;
    T.subVectors(after, before).normalize();
    if (!k) x.crossVectors(T, Math.abs(T.y) < 0.9 ? UP : vec(1, 0, 0)).normalize();
    x.addScaledVector(T, -x.dot(T)).normalize(); y.crossVectors(T, x);
    if (k) run += p.distanceTo(before);
    const t = run / length, ao = lit.ao(p), mass = lit.mass(p);
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2;
      out.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
      at.copy(p).addScaledVector(out, tube.radii[i]!);
      pile.vertex(at, out, j / sides * round, run / tile, layer, ao, tube.sway + (tube.swayTo - tube.sway) * t, 0, mass, 0, far, -1, tube.tint, 0);
    }
  }
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < sides; j++) {
    const a = first + k * (sides + 1) + j, b = a + 1, c = a + sides + 1, d = c + 1;
    pile.index.push(a, d, c, a, b, d);
  }
}

function meshFruit(pile: Pile, fruit: Fruit, around: number, rings: number, lit: Lit) {
  const first = pile.count, layer = layerIndex('skin'), x = vec(), y = vec(), out = vec(), at = vec(), ao = lit.ao(fruit.at), mass = lit.mass(fruit.at);
  x.crossVectors(fruit.axis, Math.abs(fruit.axis.y) < 0.9 ? UP : vec(1, 0, 0)).normalize(); y.crossVectors(fruit.axis, x);
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= around; j++) {
    const v = i / rings * Math.PI, a = j / around * Math.PI * 2, r = Math.sin(v) * fruit.radius * (1 + fruit.ribs * Math.cos(a * 5));
    // A dimple at the stalk.
    const h = -Math.cos(v) * fruit.radius * fruit.long * (i === 0 ? 0.82 : 1);
    out.copy(x).multiplyScalar(Math.cos(a) * Math.sin(v)).addScaledVector(y, Math.sin(a) * Math.sin(v)).addScaledVector(fruit.axis, -Math.cos(v)).normalize();
    at.copy(fruit.at).addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).addScaledVector(fruit.axis, h);
    pile.vertex(at, out, j / around, i / rings, layer, ao, fruit.sway, 0, mass, -1, fruit.at, fruit.phase, fruit.tint, 0);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < around; j++) {
    const a = first + i * (around + 1) + j, b = a + 1, c = a + around + 1, d = c + 1;
    if (i) pile.index.push(a, b, d); if (i < rings - 1) pile.index.push(a, d, c);
  }
}

/** Leaf meshes from most to least detailed: rows, columns. */
const LEAF_MESHES: [number, number][] = [[4, 2], [3, 2], [2, 2], [2, 1], [1, 1]];
const cache = new Map<string, PlantModel>();

export function plantModel(kind: LivingKind, variant: number): PlantModel {
  const key = `${kind} ${variant}`;
  let model = cache.get(key);
  if (!model) cache.set(key, model = build(kind, variant));
  return model;
}
export const clearPlantModels = () => cache.clear();

function build(name: LivingKind, variant: number): PlantModel {
  const kind = kindOf(name), g = new Grower([...name].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) + variant * 7919);
  kind.grow(g);
  const box = new THREE.Box3();
  for (const l of g.leaves) box.expandByPoint(l.at).expandByPoint(Q.copy(l.at).addScaledVector(l.dir, l.length));
  for (const t of g.tubes) for (const p of t.points) box.expandByPoint(p);
  const shade = new Shade(g, box), height = kind.height, crowd = kind.crowd ?? 0.4, masses = g.masses;
  const centre = vec(0, height * 0.3, 0);
  const near0: Lit = {
    ao: (p) => {
      const deep = kind.hangs ? 1 : 1 - crowd * (1 - THREE.MathUtils.smoothstep(p.y, 0, height * 0.8));
      return Math.max(masses.length ? 0.34 : 0.1, shade.open(p) ** 0.75 * deep);
    },
    mass: (p) => {
      if (kind.hangs) return vec(1, 0.3, p.z * 1.6).normalize();
      if (!masses.length) return vec().subVectors(p, centre).add(vec(0, height * 0.35 + 0.02, 0)).normalize();
      let near = masses[0]!, best = Infinity;
      for (let i = 1; i < masses.length; i++) { const d = masses[i]!.at.distanceToSquared(p); if (d < best) { best = d; near = masses[i]!; } }
      return vec().subVectors(p, masses[0]!.at).multiplyScalar(0.62 / masses[0]!.radius).add(vec().subVectors(p, near.at).multiplyScalar(0.38 / near.radius)).add(vec(0, 0.12, 0)).normalize();
    },
  };
  // Which leaves survive is decided once, so each level is a subset of the one before.
  const leaves = g.leaves.filter((l) => !l.near).sort((a, b) => Number(b.keep) - Number(a.keep) || a.order - b.order);
  const tubes = g.tubes.filter((t) => !t.near).map((t) => ({ t, size: t.radii[0]! * t.points[0]!.distanceTo(t.points.at(-1)!) })).sort((a, b) => b.size - a.size).map(({ t }) => t);
  const fruits = g.fruits.filter((f) => !f.near);
  const simplify = (budget: number, level: number) => {
    // The few leaves left stand for the plant's outside, not its dark middle.
    const lit = level < 2 ? near0 : { ...near0, ao: (p: THREE.Vector3) => near0.ao(p) ** (level === 2 ? 0.75 : 0.6) };
    const pile = new Pile();
    // Wood and stems first, thickest first, on a share of the budget.
    const share = level === 1 ? 0.32 : level === 2 ? 0.2 : 0.12, sides = level === 1 ? 4 : 3;
    for (const t of tubes) {
      const stride = level === 1 ? Math.max(1, Math.round(t.points.length / 6)) : Math.max(1, Math.ceil(t.points.length / (level === 2 ? 3 : 2))), cost = Math.ceil((t.points.length - 1) / stride) * sides * 2;
      if (pile.triangles + cost > budget * share) break;
      meshTube(pile, t, t.radii[0]! > 0.06 && level < 3 ? sides + 2 : sides, stride, lit);
    }
    // Fruit is what tells a crop apart from afar, so it always gets its share: fewer, and larger to keep the colour.
    const [a, r] = ([[6, 4], [4, 3], [3, 2]] as const)[level - 1]!, some = Math.min(fruits.length, Math.max(1, Math.floor(budget * 0.24 / (a * (r - 1) * 2))));
    const swell = fruits.length ? Math.min(2.1, Math.sqrt(fruits.length / some)) : 1;
    for (let i = 0; i < some && fruits.length; i++) { const f = fruits[Math.floor((i + 0.5) * fruits.length / some)]!; meshFruit(pile, { ...f, radius: f.radius * swell }, a, r, lit); }
    const room = Math.max(4, budget - pile.triangles), n = leaves.length;
    const [rows, cols] = LEAF_MESHES.find(([r, c]) => (level === 1 || r * c <= 2) && r * c * 2 * n <= room) ?? (level === 1 ? [2, 1] : [1, 1]);
    const count = Math.min(n, Math.floor(room / (rows * cols * 2))), scale = Math.min(2.1, Math.sqrt(n / count) ** 0.94);
    for (let i = 0; i < count; i++) {
      const l = leaves[i]!, long = level < 3 && l.rows > 7 && scale < 1.3; // fronds and paddles need their arch more than their number
      meshLeaf(pile, l, long ? Math.max(rows, level === 1 ? 5 : 3) : rows, cols, scale, lit);
    }
    return pile.geometry();
  };
  const near = new Pile(), lit = near0;
  for (const t of g.tubes) { const r = t.radii[0]!; meshTube(near, t, r > 0.08 ? 12 : r > 0.03 ? 8 : r > 0.008 ? 6 : 4, 1, lit); }
  for (const f of g.fruits) meshFruit(near, f, f.radius > 0.028 ? 12 : f.radius > 0.012 ? 8 : 6, f.radius > 0.028 ? 8 : f.radius > 0.012 ? 6 : 4, lit);
  for (const l of g.leaves) meshLeaf(near, l, l.rows, l.rows < 2 ? 1 : l.ruffle > 0.05 ? 4 : 2, 1, lit);
  const card = kind.budget[3] <= CARD_BELOW, levels = [near.geometry(), ...kind.budget.slice(1, card ? 3 : 4).map((b, i) => simplify(b, i + 1))];
  const shadow = kind.casts === false ? null : simplify(kind.budget[3] * (kind.budget[3] > 1000 ? 1.4 : 0.85), 3);
  const sphere = new THREE.Sphere();
  levels[0]!.computeBoundingSphere(); sphere.copy(levels[0]!.boundingSphere!);
  const hits: Hit[] = g.leaves.map((l) => ({ a: l.at, b: l.at.clone().addScaledVector(l.dir, l.length * (1 - PROFILES[l.layer].attach)), radius: l.length * PROFILES[l.layer].aspect * l.wide * 0.3, tint: l.tint, fruit: false }));
  for (const f of g.fruits) hits.push({ a: f.at, b: f.at.clone().addScaledVector(f.axis, f.radius * 0.1), radius: f.radius, tint: f.tint, fruit: true });
  return { levels, shadow, hits, sphere, height };
}

/** The same dice everywhere: for planners that place plants. */
export { seeded };
