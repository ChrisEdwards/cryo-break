// Distance detail (src/render/tiers.ts): what is drawn at each distance, and the parts of three's BatchedMesh it leans on.
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { box, join, tube, turn } from '../src/levels/hydroponics/kit/shape';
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
