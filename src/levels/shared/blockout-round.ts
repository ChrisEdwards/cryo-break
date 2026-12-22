// Curved checkerboard pieces: pipe and drum walls with openings, floors that follow a ring, and rails along them.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, type BlockoutSurface } from './blockout';

export type Quad = [V3, V3, V3, V3];
/** Triangles from quads given as four corners, in order round the face. */
export function quads(list: Quad[]) {
  const g = new THREE.BufferGeometry(), at = list.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flat());
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** A straight round bar. */
export const between = (a: V3, b: V3, r: number, sides = 8) => {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)], run = to.clone().sub(from);
  return new THREE.CylinderGeometry(r, r, run.length(), sides).applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize())).translate(...from.lerp(to, 0.5).toArray());
};

/** A vertical axis. Angles run from east through south, in degrees. */
export interface Axis { x: number; z: number }
const on = ({ x, z }: Axis, r: number, degrees: number, y: number): V3 => {
  const t = degrees * Math.PI / 180;
  return [x + r * Math.cos(t), y, z + r * Math.sin(t)];
};
/** An opening centred on a facet's edge, a whole even number of facets wide. */
export interface Gap { angle: number; facets: number; y0: number; y1: number }

/** One skin of a round wall, facing out or in. */
export function tube(axis: Axis, r: number, y0: number, y1: number, facets: number, side: 'out' | 'in', gaps: Gap[] = []) {
  const step = 360 / facets, list: Quad[] = [];
  for (let i = 0; i < facets; i++) {
    const a = i * step, b = a + step;
    const cut = gaps.filter(({ angle, facets: wide }) => Math.abs(((a + step / 2 - angle + 540) % 360) - 180) < wide * step / 2).sort((p, q) => p.y0 - q.y0);
    let from = y0;
    for (const { y0: lo, y1: hi } of [...cut, { y0: y1, y1 }]) {
      const to = Math.min(lo, y1);
      if (to > from + 1e-4) {
        const face: Quad = [on(axis, r, b, from), on(axis, r, a, from), on(axis, r, a, to), on(axis, r, b, to)];
        list.push(side === 'out' ? face : [face[1], face[0], face[3], face[2]]);
      }
      from = Math.max(from, hi);
    }
  }
  return quads(list);
}

export interface Sweep { inner: number; outer: number; from: number; to: number; y0: number; y1: number; thick?: number; foot?: number }
/** A floor that follows a ring, level or climbing at a steady rate. `foot` fills it in down to that height. */
export function sweep(axis: Axis, { inner, outer, from, to, y0, y1, thick = 0.3, foot }: Sweep) {
  const n = Math.ceil(Math.abs(to - from) / 4), list: Quad[] = [], turn = to > from;
  const edge = (i: number) => {
    const deg = from + (to - from) * i / n, y = y0 + (y1 - y0) * i / n, under = foot ?? y - thick;
    return { a: on(axis, inner, deg, y), b: on(axis, outer, deg, y), c: on(axis, outer, deg, under), d: on(axis, inner, deg, under) };
  };
  const push = (face: Quad) => list.push(turn ? face : [face[3], face[2], face[1], face[0]]);
  for (let i = 0; i < n; i++) {
    const [p, q] = [edge(i), edge(i + 1)];
    push([p.a, q.a, q.b, p.b]);
    if (foot === undefined) push([p.d, p.c, q.c, q.d]);
    push([p.b, q.b, q.c, p.c]);
    push([p.a, p.d, q.d, q.a]);
  }
  const [first, last] = [edge(0), edge(n)];
  push([first.a, first.b, first.c, first.d]);
  push([last.a, last.d, last.c, last.b]);
  return quads(list);
}

/** A waist-high rail. Its parapet is a solid panel that stops shots and hides a knee-high robot; only draw one there if it has one.
 *  The bar and posts stop bodies, which can jump them, and let shots through. */
export function railing(b: LevelBuilder, points: V3[], { parapet = 0.6, surface = 'cover' as BlockoutSurface } = {}) {
  const panel: THREE.BufferGeometry[] = [], bar: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 1; i < points.length; i++) {
    const a = new THREE.Vector3(...points[i - 1]), c = new THREE.Vector3(...points[i]), run = c.clone().sub(a);
    const frame = new THREE.Matrix4().lookAt(new THREE.Vector3(), run, up), middle = a.lerp(c, 0.5);
    const piece = (w: number, h: number, y: number) =>
      new THREE.BoxGeometry(w, h, run.length() + w * 0.6).applyMatrix4(frame).translate(middle.x, middle.y + y, middle.z);
    if (parapet) panel.push(piece(0.07, parapet + 0.06, parapet / 2 - 0.03));
    bar.push(piece(0.1, 0.09, 0.96));
  }
  points.forEach(([x, y, z], i) => { if (i % 2 === 0 || i === points.length - 1) bar.push(new THREE.BoxGeometry(0.08, 1, 0.08).translate(x, y + 0.46, z)); });
  for (const g of panel) blockMesh(b, surface, g);
  for (const g of bar) blockMesh(b, 'drum', g, false);
  for (let i = 1; i < points.length; i++) b.physics.addRail(new THREE.Vector3(...points[i - 1]), new THREE.Vector3(...points[i]), 1.005, 0.05);
}
