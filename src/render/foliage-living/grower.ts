// What a living plant is made of before it becomes triangles: leaves on curved spines, tapering tubes and round fruit.
// Growth recipes (species.ts) write these; mesh.ts turns them into detail levels.
import * as THREE from 'three';
import type { Layer } from './sheet';

export const UP = new THREE.Vector3(0, 1, 0);
export const TAU = Math.PI * 2, GOLDEN = 2.3999632;
export const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A unit vector `turn` round the plant and `pitch` radians above level. */
export const aim = (turn: number, pitch: number) => vec(Math.cos(turn) * Math.cos(pitch), Math.sin(pitch), Math.sin(turn) * Math.cos(pitch));

export type Tint = [number, number, number];
export interface LeafDef {
  layer: Layer;
  /** Where the blade starts, which way it sets off, and which way its face looks. */
  at: THREE.Vector3; dir: THREE.Vector3; face?: THREE.Vector3;
  /** From the back of its lobes to its tip. Its width follows from the photograph; `wide` stretches it. */
  length: number; wide?: number;
  /** Radians the spine turns away from its face along its length: positive arches over and down. */
  droop?: number;
  /** How far the two halves lift from the midrib (a V), how cupped they are, and how far the margin ruffles. */
  fold?: number; cup?: number; ruffle?: number;
  /** Metres this leaf's twig sways at full strength, and its own flutter. */
  sway?: number; flutter?: number;
  tint?: Tint;
  /** Rows of the full-detail mesh. */
  rows?: number;
  /** Never dropped when the plant is simplified. */
  keep?: boolean;
  /** Only grown for the nearest detail level. */
  near?: boolean;
}
export interface Leaf extends Required<LeafDef> { phase: number; order: number }
export interface Tube {
  layer: Layer; points: THREE.Vector3[]; radii: number[]; tint: Tint; sway: number; swayTo: number; phase: number; near: boolean; woody: boolean;
}
export interface Fruit {
  at: THREE.Vector3; axis: THREE.Vector3; radius: number; long: number; tint: Tint; sway: number; phase: number; ribs: number; near: boolean;
}
interface TubeOptions { layer?: Layer; tint?: Tint; sway?: number; swayTo?: number; near?: boolean; phase?: number; flare?: number }

export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export class Grower {
  leaves: Leaf[] = [];
  tubes: Tube[] = [];
  fruits: Fruit[] = [];
  /** Middles of the masses the plant is made of. Leaves are lit as part of the mass they sit on. */
  masses: { at: THREE.Vector3; radius: number }[] = [];
  readonly random: () => number;
  constructor(readonly seed: number) { this.random = seeded(seed); }

  r(lo: number, hi: number) { return lo + (hi - lo) * this.random(); }
  pick<T>(list: readonly T[]): T { return list[Math.min(list.length - 1, Math.floor(this.random() * list.length))]!; }
  /** A leaf's own colour: a little brighter or darker, a little yellower or bluer. */
  shade(spread = 0.12, warm = 0): Tint {
    const v = 1 + this.r(-spread, spread), w = this.r(-spread, spread) * 0.7 + warm;
    return [v * (1 + w), v, v * (1 - w)];
  }

  leaf(def: LeafDef) {
    this.leaves.push({
      face: UP, wide: 1, droop: 0.5, fold: 0.12, cup: 0.1, ruffle: 0, sway: 0.012, flutter: Math.min(0.02, def.length * 0.07), tint: this.shade(), rows: 4,
      ...def, at: def.at.clone(), dir: def.dir.clone().normalize(), keep: !!def.keep, near: !!def.near, phase: this.random(), order: this.random(),
    });
  }
  tube(points: THREE.Vector3[], r0: number, r1: number, { layer = 'stem', tint = this.shade(0.08), sway = 0, swayTo = sway, near = false, phase = this.random(), flare = 0 }: TubeOptions = {}) {
    const n = points.length - 1;
    this.tubes.push({
      layer, points, tint, sway, swayTo, phase, near, woody: layer.startsWith('bark'),
      radii: points.map((_, i) => (r0 + (r1 - r0) * i / n) * (1 + flare * Math.max(0, 1 - i / n * 5) ** 2)),
    });
  }
  /** A petiole or stalk that sets off along `dir` and bends toward `bend` as it goes. Returns its end and final direction. */
  stalk(at: THREE.Vector3, dir: THREE.Vector3, length: number, r0: number, r1: number, bend: THREE.Vector3, steps = 3, opts: TubeOptions = {}) {
    const points = [at.clone()], d = dir.clone().normalize(), p = at.clone();
    for (let i = 0; i < steps; i++) {
      d.addScaledVector(bend, 1 / steps).normalize();
      p.addScaledVector(d, length / steps);
      points.push(p.clone());
    }
    this.tube(points, r0, r1, opts);
    return { end: p, dir: d };
  }
  fruit(at: THREE.Vector3, axis: THREE.Vector3, radius: number, long: number, tint: Tint, { sway = 0.02, ribs = 0, near = false } = {}) {
    this.fruits.push({ at: at.clone(), axis: axis.clone().normalize(), radius, long, tint, sway, phase: this.random(), ribs, near });
  }
  /** A small open flower on one cupped card, `across` metres wide. */
  bloom(at: THREE.Vector3, face: THREE.Vector3, across: number, layer: 'blossom' | 'star', { sway = 0.02, near = false, tint = [1, 1, 1] as Tint } = {}) {
    const axis = face.clone().normalize(), dir = vec().crossVectors(axis, Math.abs(axis.y) < 0.9 ? UP : vec(1)).normalize().applyAxisAngle(axis, this.r(0, TAU));
    this.leaf({ layer, at: at.clone().addScaledVector(dir, -across / 2), dir, face: axis, length: across, droop: -0.5, fold: 0, cup: 0.22, sway, flutter: 0.003, rows: 2, near, tint: layer === 'star' ? [tint[0] * 1.05, tint[1] * 1.45, tint[2] * 0.1] : tint });
  }
  /** An open flower built petal by petal, facing `face`. */
  flower(at: THREE.Vector3, face: THREE.Vector3, size: number, petals: number, layer: Layer, tint: Tint, { open = 0.9, sway = 0.02, keep = false, near = true, rows = 2, rings = 1 } = {}) {
    const axis = face.clone().normalize(), side = vec().crossVectors(axis, Math.abs(axis.y) < 0.9 ? UP : vec(1)).normalize(), turn = this.r(0, TAU);
    for (let ring = 0; ring < rings; ring++) for (let i = 0; i < petals; i++) {
      const spread = open * (1 - ring / rings * 0.55), out = side.clone().applyAxisAngle(axis, turn + (i + ring * 0.5) * TAU / petals);
      const dir = out.clone().multiplyScalar(Math.sin(spread)).addScaledVector(axis, Math.cos(spread));
      // The petal's face looks into the flower.
      const inward = out.multiplyScalar(-Math.cos(spread)).addScaledVector(axis, Math.sin(spread));
      this.leaf({ layer, at, dir, face: inward, length: size * (1 - ring * 0.12), droop: -0.28, fold: 0, cup: 0.25, sway, flutter: 0.002, tint, rows, keep, near });
    }
  }
  mass(at: THREE.Vector3, radius: number) { this.masses.push({ at: at.clone(), radius }); }
}
