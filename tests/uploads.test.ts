import { expect, it } from 'vitest';
import * as THREE from 'three';
import { Uploads } from '../src/render/uploads';

/** A card that remembers what it was sent. */
const card = () => {
  const has = new Map<unknown, { __version?: number }>(), sent: THREE.Texture[] = [];
  const get = (t: unknown) => { if (!has.has(t)) has.set(t, {}); return has.get(t)!; };
  return { sent, renderer: { properties: { get }, initTexture(t: THREE.Texture) { get(t).__version = t.version; sent.push(t); } } as unknown as THREE.WebGLRenderer };
};
const picture = (n: number, ready = true) => { const t = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n); t.needsUpdate = ready; return t; };

it('sends the pictures a scene wears once each, the biggest first, unseen things included', () => {
  const { renderer, sent } = card(), scene = new THREE.Scene(), small = picture(2), big = picture(16), there = picture(8), blank = picture(4, false);
  const wear = (map: THREE.Texture, normalMap: THREE.Texture | null = null) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map, normalMap })); scene.add(m); return m; };
  wear(small, there); wear(big, small).visible = false; wear(blank);
  renderer.initTexture(there); sent.length = 0;
  const uploads = new Uploads(renderer, scene);
  expect(uploads.left).toBe(2);
  uploads.step(); expect(sent).toEqual([big]);
  renderer.initTexture(small); uploads.step(); // it came into view meanwhile
  expect(sent).toEqual([big, small]); expect(uploads.left).toBe(0);
});
