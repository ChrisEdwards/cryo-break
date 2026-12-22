// Icicles: where they hang and how they look. Plan them with `icicleRow` along an edge, `icicleLoop` round one or
// `icicleScatter` under a surface, then make one instanced mesh of the lot with `icicles`.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { V3 } from '../game/level';
import { makeRng } from './materials/noise';
import { hoarfrost } from './materials/hoarfrost';

export interface Icicle { at: V3; length: number; radius: number; yaw: number; lean: number }
export interface IcicleOptions {
  /** Metres between one and the next, and the range of ordinary lengths. */
  gap?: [number, number]; length?: [number, number];
  /** The chance of a long one, and how long those are. Smaller ones crowd round it. */
  big?: number; bigLength?: [number, number];
  /** Leave these places bare: doorways, handholds, anything that hangs or climbs there. */
  skip?(x: number, y: number, z: number): boolean;
}

export function icicleRow(from: V3, to: V3, random: () => number, { gap = [0.07, 0.24], length = [0.08, 0.4], big = 0.16, bigLength = [0.6, 1.3], skip }: IcicleOptions = {}) {
  const out: Icicle[] = [], span = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const at = (t: number, aside = 0): V3 => [from[0] + (to[0] - from[0]) * t + (random() - 0.5) * aside, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + (random() - 0.5) * aside];
  for (let d = random() * gap[1]; d < span; d += gap[0] + random() * (gap[1] - gap[0])) {
    const p = at(d / span, 0.05);
    if (skip?.(...p)) continue;
    const long = random() < big, l = long ? bigLength[0] + random() ** 1.5 * (bigLength[1] - bigLength[0]) : length[0] + random() ** 2 * (length[1] - length[0]);
    const put = (point: V3, size: number) => out.push({ at: point, length: size, radius: 0.010 + size ** 0.8 * (0.022 + random() * 0.024), yaw: random() * 6.28, lean: (random() - 0.5) * 0.07 });
    put(p, l);
    for (let k = long ? 2 + Math.floor(random() * 3) : 0; k > 0; k--) put(at((d + (random() - 0.5) * 0.24) / span, 0.09), l * (0.1 + 0.6 * random() ** 1.7));
  }
  return out;
}
export const icicleLoop = (loop: [number, number][], y: number, random: () => number, options?: IcicleOptions) =>
  loop.flatMap(([x, z], i) => { const [u, w] = loop[(i + 1) % loop.length]; return icicleRow([x, y, z], [u, y, w], random, options); });

/** A metre long, one unit across at the root, hanging from y = 0: a flared root, drip rings, a wandering line and an
 *  uneven section. `color` is what `hoarfrost` reads: frosted at the root, clear below. */
function icicleGeometry(seed: number, small: boolean) {
  const sides = small ? 4 : 6, profile: [number, number][] = small ? [[0, -1], [0.2, -0.8], [0.45, -0.45], [0.8, -0.08], [1.4, 0.02]] : [[0, -1], [0.09, -0.965], [0.17, -0.87], [0.31, -0.74], [0.28, -0.69], [0.43, -0.55], [0.40, -0.50],
    [0.55, -0.37], [0.52, -0.32], [0.68, -0.19], [0.80, -0.09], [1.12, -0.012], [1.5, 0.02], [0.7, 0.05]];
  const lathe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  lathe.deleteAttribute('normal'); lathe.deleteAttribute('uv');
  const g = mergeVertices(lathe, 1e-4), p = g.getAttribute('position'), color = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.17 * Math.sin(a * 3 + y * 5 + seed) + 0.09 * Math.sin(a * 5 - y * 12 + seed * 2);
    p.setXYZ(i, p.getX(i) * k + 0.45 * Math.sin(y * 3.1 + seed) * y * y, y, p.getZ(i) * k + 0.35 * Math.sin(y * 2.3 + seed * 1.7) * y);
    const root = THREE.MathUtils.smoothstep(y, -0.24, 0.0);
    color.set([root * 0.75, 0, 1 - root * 0.6], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  g.computeVertexNormals();
  return g;
}

let material: THREE.MeshStandardMaterial | null = null;
/** One clear-ice material for every hanging icicle. It is opaque: at this size what sells ice is the lamp behind it. */
export const icicleMaterial = () => material ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0xa9c4c8, roughness: 0.12, metalness: 0 }),
  { cover: 0, up: 0.1, vertex: true, scale: 0.8, through: 1, sparkle: 0.7 }), { name: 'icicle' });

/** Two instanced meshes, so the many short ones cost a quarter of what the long ones do. */
export function icicles(list: Icicle[], { seed = 1, mat = icicleMaterial() as THREE.Material, long = 0.42 } = {}) {
  const group = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), s = new THREE.Vector3();
  group.name = 'Icicles';
  for (const small of [false, true]) {
    const some = list.filter(({ length }) => length < long === small);
    if (!some.length) continue;
    const mesh = new THREE.InstancedMesh(icicleGeometry(seed, small), mat, some.length);
    some.forEach((icicle, i) => {
      q.setFromEuler(e.set(icicle.lean, icicle.yaw, icicle.lean * 0.6, 'YXZ'));
      mesh.setMatrixAt(i, m.compose(at.set(...icicle.at), q, s.set(icicle.radius, icicle.length, icicle.radius)));
    });
    mesh.castShadow = false; mesh.receiveShadow = true;
    mesh.userData.shadowSet = mesh.userData.noShadow = true;
    mesh.computeBoundingSphere(); mesh.computeBoundingBox();
    group.add(mesh);
  }
  return group;
}
