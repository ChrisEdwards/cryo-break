// Distance detail (src/render/tiers.ts): what is drawn at each distance, and the parts of three's BatchedMesh it leans on.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { box, join, rod, tube, turn } from '../src/levels/kit/shape';
import { bentSheet } from '../src/levels/kit/surface';
import { cook, reachOf } from '../src/render/later';
import { type CellMesh, Tiered, cellMesh, thin } from '../src/render/tiers';

const count = (g: THREE.BufferGeometry | null) => (g?.getAttribute('position').count ?? 0) / 3;
const drawn = (mesh: CellMesh, z: number, shadow = false) => {
  const camera = new THREE.PerspectiveCamera(67, 16 / 9, 0.03, 400); camera.position.set(0, 0, z); camera.updateMatrixWorld();
  const renderer = { domElement: { height: 1080 } } as THREE.WebGLRenderer, scene = new THREE.Scene();
  if (shadow) mesh.onBeforeShadow(renderer, mesh, camera, camera); else mesh.onBeforeRender(renderer, scene, camera);
  const o = mesh as unknown as { _multiDrawCounts: Int32Array; _multiDrawCount: number };
  return { ranges: o._multiDrawCount, tris: [...o._multiDrawCounts.slice(0, o._multiDrawCount)].reduce((a, n) => a + n, 0) / 3 };
};

it('draws full detail close by, the coarse version far off, and nothing behind you', () => {
  const casing = box(0.6, 0.6, 0.6), screws = join(...Array.from({ length: 5 }, (_, i) => turn([[0.01, 0], [0.008, 0.004], [0, 0.006]], 6).translate(i * 0.1 - 0.2, 0.3, 0)));
  const all = join(casing, screws).translate(0.5, 0.5, 0.5) as Tiered, mesh = cellMesh([all], new THREE.MeshStandardMaterial());
  expect(mesh.standing).toBe(count(all));
  expect(drawn(mesh, 2)).toEqual({ ranges: 1, tris: count(all) });
  expect(drawn(mesh, 60)).toEqual({ ranges: 1, tris: 12 });
  expect(drawn(mesh, 2, true).tris).toBe(12);
  expect(drawn(mesh, -2).ranges).toBe(0);
});
it('moves and joins the coarse version with the shape', () => {
  const pipe = tube(Array.from({ length: 20 }, (_, i) => [0, 0, i / 10]), 0.1, 24) as Tiered, g = join(pipe.clone().translate(5, 1, 0), box(1, 1, 1)) as Tiered;
  g.coarse!.computeBoundingBox(); g.computeBoundingBox();
  expect(g.coarse!.boundingBox!.max.distanceTo(g.boundingBox!.max)).toBeLessThan(0.02);
  expect(count(pipe.coarse)).toBeLessThan(count(pipe) / 10);
});
it('keeps something bent after it was made whole at any distance', () => {
  const g = box(1, 1, 1) as Tiered, p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) + 0.5);
  expect(drawn(cellMesh([g], new THREE.MeshStandardMaterial()), 60).tris).toBe(count(g));
});
it('carries over a tint given vertex by vertex', () => {
  const g = turn([[0, 0], [0.4, 0], [0.4, 0.5], [0.4, 1], [0, 1]], 32) as Tiered, p = g.getAttribute('position'), c = g.getAttribute('color').array as Uint8Array;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.6) c[i * 4] = 7;
  cellMesh([g], new THREE.MeshStandardMaterial());
  const q = g.coarse!.getAttribute('position'), to = g.coarse!.getAttribute('color').array;
  for (let i = 0; i < q.count; i++) expect(to[i * 4]).toBe(q.getY(i) < 0.6 ? 7 : 0);
});
it('keeps a shape whole once its texture is laid out anew', () => {
  const g = turn([[0, 0], [0.4, 0], [0.4, 0.5], [0.4, 1], [0, 1]], 32), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const full = g.getAttribute('position').count; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) - 0.7);
  expect(drawn(cellMesh([g], new THREE.MeshStandardMaterial()), 60).tris).toBe(full / 3);
});
it('thins a line only where it is straight', () => {
  expect(thin([[0, 0], [1, 0.001], [2, 0], [2, 1]], 0.01)).toEqual([[0, 0], [2, 0], [2, 1]]);
});
it('finds the BatchedMesh internals it fills in', () => {
  const b = new THREE.BatchedMesh(4, 3, 3, new THREE.MeshBasicMaterial()) as unknown as Record<string, { length?: number; image?: { data: Float32Array } }>;
  expect(b._multiDrawStarts!.length).toBe(4); expect(b._multiDrawCounts!.length).toBe(4); expect(b._multiDrawCount).toBe(0);
  expect(b._matricesTexture!.image!.data.length).toBeGreaterThanOrEqual(16);
  expect([...(b._indirectTexture as unknown as THREE.DataTexture).image.data as Uint32Array].every((v) => v === 0)).toBe(true);
});

describe('how big a shape is, without making it', () => {
  // `Part.add` asks this of every shape to tell a bolt from a beam. A wrong bound gives a beam no shadow; a loose one makes
  // the page build a shape that only the workers need (300 ms of Level 1's load).
  it('holds the true size between its bounds', () => {
    const skew = new THREE.Matrix4().makeScale(1.3, 0.8, 1).multiply(new THREE.Matrix4().makeRotationZ(0.7)), arc = Array.from({ length: 9 }, (_, i): [number, number, number] => [i * 0.03, Math.sin(i), 0]);
    const all = [box(0.1, 0.07, 0.05), box(0.1, 0.07, 0.05, 0.01, { open: ['-x', '-y'] }), box(0.3, 0.2, 0.05, 0.01, { open: ['-x', '+x', '-y', '+y', '-z'], border: 0.3 }), tube(arc, 0.02, 12, { caps: true }), tube(arc.slice(0, 2), 0.05), box(0.4, 0.02, 0.3, 0.01, { open: ['+x', '-x', '+y'] }), box(0.1, 0.07, 0.05).applyMatrix4(skew), turn([[0.04, 0], [0.06, 0.05], [0.02, 0.09]], 14), turn([[0.05, 0], [0.05, 0.1]], 12, { from: 0.4, arc: 1.2 }),
      turn([[0.05, 0], [0.05, 0.1]], 24, { flute: (a) => 1 + 0.2 * Math.cos(6 * a) }), rod(0.01, 0.12), tube(arc, 0.02), tube(arc, (t) => 0.01 + 0.02 * t), bentSheet([arc, arc.map(([x, y, z]) => [x, y, z + 0.2])], [0, 5, 0])];
    all.forEach((g, i) => {
      const p = cook(g).getAttribute('position').array; let far = 0;
      for (let k = 3; k < p.length; k += 3) far = Math.max(far, Math.hypot(p[k]! - p[0]!, p[k + 1]! - p[1]!, p[k + 2]! - p[2]!));
      for (const closely of [false, true]) { const [lo, hi] = reachOf(g, closely)!; expect(far, `shape ${i} at least`).toBeGreaterThanOrEqual(lo - 1e-6); expect(far, `shape ${i} at most`).toBeLessThanOrEqual(hi + 1e-6); }
    });
  });
});

it('draws some of its cells and then is as it was', () => {
  const mesh = cellMesh([-9, 0, 9].map((x) => box(1, 1, 1).translate(x, 0, 0)), new THREE.MeshStandardMaterial()), all = drawn(mesh, 30), at: number[] = [];
  expect(all.ranges).toBe(3); mesh.eachDrawn((b, k) => { if (b.box.min.x > 5) at.push(k); }); expect(at).toHaveLength(1);
  const o = mesh as unknown as { _multiDrawCount: number; _multiDrawStarts: Int32Array }, starts = o._multiDrawStarts, own = starts[at[0]!];
  mesh.only(at, () => { expect(o._multiDrawCount).toBe(1); expect([...o._multiDrawStarts]).toEqual([own]); });
  expect(o._multiDrawCount).toBe(3); expect(o._multiDrawStarts).toBe(starts);
});
