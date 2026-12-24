import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { PATCH, PLAIN, ShadowCones, eachPiece, gather, mayFall, onlyPieces, screenRect, shadowSpace, twinOf, type Mover, type Rect } from '../src/render/moving-shadow-draws';

let seed = 1; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const between = (a: number, b: number) => a + rand() * (b - a), within = (s: number) => new THREE.Vector3(between(-s, s), between(-s, s), between(-s, s));

/** What getMovingShadow and three.js ask before a lamp's light is darkened at a point, for a ball of a thing. */
function darkens(p: THREE.Vector3, m: Mover, l: THREE.PointLight | THREE.SpotLight) {
  const from = l.getWorldPosition(new THREE.Vector3()), ray = from.clone().sub(p), far = ray.length();
  if (l.intensity <= 0 || (l.distance > 0 && far > l.distance) || p.distanceTo(m.at) >= m.reach) return false;
  if ((l as THREE.SpotLight).isSpotLight) { const s = l as THREE.SpotLight; if (s.target.getWorldPosition(new THREE.Vector3()).sub(from).normalize().dot(ray.clone().negate().normalize()) < Math.cos(s.angle)) return false; }
  const offset = m.at.clone().sub(p), along = offset.dot(ray) / far;
  if (along <= 0) return false;
  return p.clone().addScaledVector(ray, Math.min(1, along / far)).distanceTo(m.at) <= m.body;
}

describe('which draws get the moving shadows', () => {
  it('never leaves out a place the shader would darken, in the box or on the screen, and leaves out most others', () => {
    let dark = 0, kept = 0, tried = 0; const cones = new ShadowCones(), camera = new THREE.PerspectiveCamera(90, 16 / 9, 0.05, 200);
    for (let round = 0; round < 400; round++) {
      const spot = rand() < 0.4, l = spot ? new THREE.SpotLight(0xffffff, 1, between(3, 20), between(0.15, 1.56)) : new THREE.PointLight(0xffffff, 1, rand() < 0.2 ? 0 : between(3, 20));
      l.position.copy(within(5)); l.updateMatrixWorld();
      if (spot) { const t = (l as THREE.SpotLight).target; t.position.copy(within(5)); t.updateMatrixWorld(); }
      const scale = between(0.2, 3), mover: Mover = { at: rand() < 0.1 ? l.position.clone().add(within(0.3)) : within(5), reach: 8 * scale, body: between(0.1, 1) * scale };
      camera.position.copy(within(6)); camera.lookAt(within(6)); camera.updateMatrixWorld();
      cones.set([mover], [l]);
      for (let i = 0; i < 60; i++) {
        // Half of them where the shadow's edge is: along a line from the lamp that only just meets the thing.
        const away = mover.at.clone().sub(l.position), side = within(1).cross(away).normalize(), d = away.length();
        const edge = away.clone().normalize().multiplyScalar(Math.sqrt(Math.max(0, d * d - mover.body ** 2))).addScaledVector(side, mover.body * between(0.95, 0.999)).normalize();
        const p = i % 2 ? within(10) : l.position.clone().addScaledVector(edge, d + between(-0.2, 1) * mover.reach);
        const size = i % 4 < 2 ? 0.02 : 4, low = p.clone().sub(new THREE.Vector3(rand(), rand(), rand()).multiplyScalar(size)), box = new THREE.Box3(low, p.clone().add(new THREE.Vector3(rand(), rand(), rand()).multiplyScalar(size)));
        const pairs = cones.reaching(box), hit = darkens(p, mover, l); tried++; if (pairs.length) kept++;
        if (!hit) continue;
        dark++; expect(pairs).toHaveLength(1); const ball = box.getBoundingSphere(new THREE.Sphere()); expect(mayFall(ball, pairs[0]!)).toBe(true);
        const seen = p.clone().applyMatrix4(camera.matrixWorldInverse); if (seen.z > -0.05) continue;
        const { x, y } = p.clone().project(camera); if (Math.abs(x) > 1 || Math.abs(y) > 1) continue;
        const rect = screenRect(shadowSpace(box, pairs[0]!), camera);
        expect(rect).not.toBeNull(); const [l0, b0, r0, t0] = rect!;
        expect(x).toBeGreaterThanOrEqual(l0 - 1e-6); expect(x).toBeLessThanOrEqual(r0 + 1e-6); expect(y).toBeGreaterThanOrEqual(b0 - 1e-6); expect(y).toBeLessThanOrEqual(t0 + 1e-6);
      }
    }
    expect(dark).toBeGreaterThan(2000); expect(kept / tried).toBeLessThan(0.75);
    // A room away, to the side of the shadow.
    const l = new THREE.PointLight(0xffffff, 1, 20); l.position.set(0, 3, 0); l.updateMatrixWorld(); cones.set([{ at: new THREE.Vector3(0, 1.5, 0), reach: 6, body: 0.4 }], [l]);
    const at = (x: number) => new THREE.Box3(new THREE.Vector3(x, -0.1, -1), new THREE.Vector3(x + 2, 0, 1));
    expect(mayFall(at(-1).getBoundingSphere(new THREE.Sphere()), cones.pairs[0]!)).toBe(true); expect(mayFall(new THREE.Sphere(new THREE.Vector3(4, 0, 0), 1), cones.pairs[0]!)).toBe(false);
    expect(cones.reaching(at(-1))).toHaveLength(1); expect(cones.reaching(at(3))).toHaveLength(0);
  });

  it('asks nothing of lamps that are out', () => {
    const l = new THREE.PointLight(0xffffff, 0, 20), cones = new ShadowCones(); cones.set([{ at: new THREE.Vector3(0, 1, 0), reach: 6, body: 0.4 }], [l]);
    expect(cones.pairs).toHaveLength(0);
  });

  it('brings patches together without losing any of them', () => {
    const all: Rect[] = Array.from({ length: 12 }, () => { const x = between(-1, 0.8), y = between(-1, 0.8); return [x, y, x + between(0.01, 0.2), y + between(0.01, 0.2)]; });
    const some = gather(all.map((r) => [...r] as Rect));
    expect(some.length).toBeLessThanOrEqual(4);
    for (const r of all) expect(some.some((s) => s[0] <= r[0] && s[1] <= r[1] && s[2] >= r[2] && s[3] >= r[3])).toBe(true);
  });
});

/** The two tests in the patch's shader (moving-shadows.ts), for one thing and one lamp, in the world. */
const may = (p: THREE.Vector3, m: Mover, l: { at: THREE.Vector3; range: number; axis: THREE.Vector3; cos: number }) => {
  const offset = m.at.clone().sub(p), ray = l.at.clone().sub(p), along = offset.dot(ray), far2 = ray.lengthSq(), d2 = offset.lengthSq(), b2 = m.body ** 2;
  if (d2 >= m.reach ** 2 || along <= 0 || far2 > l.range ** 2 || (d2 - b2) * far2 > along * along) return false;
  if (along > far2 && offset.sub(ray).lengthSq() > b2) return false;
  return -l.axis.dot(ray) >= l.cos * Math.sqrt(far2);
};
const mayNear = (p: THREE.Vector3, near: number, m: Mover, l: Parameters<typeof may>[2]) => {
  const offset = m.at.clone().sub(p), ray = l.at.clone().sub(p), along = offset.dot(ray), far2 = ray.lengthSq(), d2 = offset.lengthSq(), b2 = (m.body + near) ** 2;
  if (d2 >= (m.reach + near) ** 2 || far2 > (l.range + near) ** 2 || (d2 > b2 && (along <= 0 || (d2 - b2) * far2 > along * along))) return false;
  if (along > far2 && offset.sub(ray).lengthSq() > b2) return false;
  return 2 * near - l.axis.dot(ray) >= l.cos * Math.sqrt(far2);
};
it('a pixel is only dropped early where no pixel beside it can be in a shadow', () => {
  let hit = 0, dropped = 0;
  for (let i = 0; i < 200_000; i++) {
    const m = { at: within(3), reach: between(1, 6), body: between(0.1, 1.5) }, l = { at: within(4), range: between(2, 12), axis: within(1).normalize(), cos: rand() < 0.5 ? -2 : between(0.05, 0.99) };
    const p = within(4), near = rand() < 0.5 ? between(0, 0.05) : between(0, 1), beside = p.clone().addScaledVector(within(1).normalize(), near * 0.999);
    const loose = mayNear(p, near, m, l); if (!loose) dropped++;
    if (may(beside, m, l)) { hit++; if (!loose) expect.fail(`dropped ${p.toArray()} beside ${beside.toArray()}`); }
  }
  expect(hit).toBeGreaterThan(1500); expect(dropped).toBeGreaterThan(50_000);
});

describe('a lit material\'s twins', () => {
  it('follow the original in everything but their one define', () => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.3 }); m.defines = { STANDARD: '', OWN: 1 };
    const plain = twinOf(m, PLAIN) as THREE.MeshStandardMaterial, patch = twinOf(m, PATCH) as THREE.MeshStandardMaterial;
    expect(twinOf(m, PLAIN)).toBe(plain); expect(new Set([m.id, plain.id, patch.id]).size).toBe(3);
    expect(plain.defines).toEqual({ STANDARD: '', OWN: 1, [PLAIN]: '' }); expect(patch.defines).toEqual({ STANDARD: '', OWN: 1, [PATCH]: '' }); expect(m.defines).toEqual({ STANDARD: '', OWN: 1 });
    m.roughness = 0.8; m.onBeforeCompile = () => {}; m.defines.LATER = 2;
    expect(plain.roughness).toBe(0.8); expect(plain.onBeforeCompile).toBe(m.onBeforeCompile); expect(plain.defines!.LATER).toBe(2);
  });

  it('leave the original in charge when three.js draws the back, then the front', () => {
    const m = new THREE.MeshStandardMaterial({ transparent: true, side: THREE.DoubleSide }), plain = twinOf(m, PLAIN), version = m.version;
    plain.side = THREE.BackSide; plain.needsUpdate = true; expect(m.side).toBe(THREE.BackSide); expect(m.version).toBe(version + 1);
    m.side = THREE.FrontSide; m.needsUpdate = true; expect(plain.side).toBe(THREE.FrontSide); expect(plain.version).toBe(m.version);
  });

  it('are let go with the original', () => {
    const m = new THREE.MeshStandardMaterial(), freed = vi.fn(), own = vi.fn(); m.addEventListener('dispose', own);
    twinOf(m, PLAIN).addEventListener('dispose', freed); twinOf(m, PATCH).addEventListener('dispose', freed);
    m.dispose(); expect(freed).toHaveBeenCalledTimes(2); expect(own).toHaveBeenCalledTimes(1);
  });
});

it('draws only the pieces of a batch it is asked for, each in its own place in the list', () => {
  const b = new THREE.BatchedMesh(4, 100, 200, new THREE.MeshStandardMaterial()), small = b.addGeometry(new THREE.BoxGeometry()), large = b.addGeometry(new THREE.BoxGeometry(4, 4, 4));
  const ids = [-20, -5, 5, 20].map((x, i) => { const id = b.addInstance(i % 2 ? large : small); b.setMatrixAt(id, new THREE.Matrix4().makeTranslation(x, 0, -30)); return id; });
  const camera = new THREE.PerspectiveCamera(90, 1, 0.1, 100); camera.updateMatrixWorld(); b.setVisibleAt(ids[1]!, false);
  b.onBeforeRender({} as THREE.WebGLRenderer, new THREE.Scene(), camera, b.geometry, b.material as THREE.Material, null as unknown as THREE.Group);
  const at = new Map<number, number>(); eachPiece(b, ({ center }, k) => at.set(Math.round(center.x), k));
  expect([...at.keys()].sort((p, q) => p - q)).toEqual([-20, 5, 20]);
  const o = b as unknown as { _multiDrawCounts: Int32Array; _multiDrawCount: number }, all = o._multiDrawCounts, before = [...all];
  onlyPieces(b, new Set([at.get(5)!]), () => { expect([...o._multiDrawCounts.slice(0, 3)].map((n, k) => n > 0 ? k : -1).filter((k) => k >= 0)).toEqual([at.get(5)]); expect(o._multiDrawCount).toBe(3); });
  expect(o._multiDrawCounts).toBe(all); expect([...all]).toEqual(before);
  // Moved, or another shape in its place: its ball follows.
  b.setMatrixAt(ids[2]!, new THREE.Matrix4().makeTranslation(7, 0, -30)); const xs: number[] = []; eachPiece(b, ({ center }) => xs.push(Math.round(center.x))); expect(xs).toContain(7);
  b.position.y = 50; b.updateMatrixWorld(); eachPiece(b, ({ center }) => expect(center.y).toBeCloseTo(50));
  b.setGeometryIdAt(ids[2]!, large); eachPiece(b, ({ center, radius }) => { if (Math.round(center.x) === 7) expect(radius).toBeGreaterThan(3.4); });
});
