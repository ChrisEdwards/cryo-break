// Frost that has built up on an edge: a soft, lumpy roll along a pipe, a rail, a window frame or the foot of a wall.
// `hoarfrost` whitens the surface itself; this gives the frost its thickness where you see it against the dark.
import * as THREE from 'three';
import { hoarfrost } from './materials/hoarfrost';
import { makeRng } from './materials/noise';
import type { V3 } from '../game/level';

export interface FrostLipOptions {
  /** Width across the surface and height off it, metres. */
  width?: number; height?: number;
  /** Which way the frost stands: up for a ledge, out from a wall, down for the underside of a pipe. */
  out?: V3;
  /** Share of the edge left bare, 0..1. */
  gaps?: number;
  seed?: number; closed?: boolean;
}
let material: THREE.MeshStandardMaterial | undefined;
export const frostLipMaterial = () => material ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0xb9cbd0, roughness: 0.8 }),
  { cover: 0.85, up: 0.2, scale: 0.9, relief: 1, sparkle: 0.9, through: 0.35 }), { name: 'frost-lip' });

const wave = (t: number, p: number[]) => 0.5 + 0.22 * Math.sin(t * 3.1 + p[0]) + 0.17 * Math.sin(t * 7.3 + p[1]) + 0.11 * Math.sin(t * 17.9 + p[2]);

/** One strip of geometry along `path` (corners are rounded by the strip itself). Merge several, then use `frostLipMaterial()`. */
export function frostLip(path: V3[], { width = 0.09, height = 0.045, out = [0, 1, 0], gaps = 0.2, seed = 1, closed = false }: FrostLipOptions = {}) {
  const random = makeRng(seed), phase = Array.from({ length: 9 }, () => random() * 6.28), up = new THREE.Vector3(...out).normalize();
  const line = new THREE.CurvePath<THREE.Vector3>(), points = path.map((p) => new THREE.Vector3(...p));
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) line.add(new THREE.LineCurve3(points[i], points[(i + 1) % points.length]));
  const length = line.getLength(), n = Math.max(4, Math.round(length / 0.055)), SIDES = 5, at: number[] = [], index: number[] = [];
  const along = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3(), before = new THREE.Vector3(), after = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const d = i / n * length, end = closed ? 1 : Math.min(1, Math.min(i, n - i) / 3);
    line.getPointAt(i / n, p);
    after.copy(line.getPointAt(Math.min(1, (i + 0.6) / n))); before.copy(line.getPointAt(Math.max(0, (i - 0.6) / n)));
    side.crossVectors(along.subVectors(after, before).normalize(), up).normalize();
    // It thins to nothing over the gaps, and never ends in a cut.
    const body = THREE.MathUtils.smoothstep(wave(d * 0.6, phase), gaps - 0.08, gaps + 0.22) * end, w = width * (0.35 + 0.95 * wave(d * 2.3, phase.slice(3))) * body / 2, h = height * (0.3 + 1.1 * wave(d * 3.7, phase.slice(6))) * body;
    for (let k = 0; k < SIDES; k++) {
      const a = k / (SIDES - 1) * Math.PI, rough = 0.86 + 0.28 * random();
      const q = p.clone().addScaledVector(side, Math.cos(a) * w * rough).addScaledVector(up, Math.sin(a) * h * rough - 0.004);
      at.push(q.x, q.y, q.z);
      if (i < n && k < SIDES - 1) { const o = i * SIDES + k; index.push(o, o + 1, o + SIDES, o + 1, o + SIDES + 1, o + SIDES); }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geometry.setIndex(index);
  geometry.computeVertexNormals();
  // Winding follows the path's direction: turn it out if it came out inside.
  const normal = geometry.getAttribute('normal'), facing = Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3().fromBufferAttribute(normal, i * SIDES + 2).dot(up)).reduce((s, v) => s + v, 0);
  if (facing < 0) { geometry.setIndex(index.map((_, i) => index[i - i % 3 + [0, 2, 1][i % 3]])); geometry.computeVertexNormals(); }
  return geometry;
}
