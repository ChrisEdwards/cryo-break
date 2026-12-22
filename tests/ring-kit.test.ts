// The ring kit as a whole: everything in the lab builds without a GPU, wears a real paint, and has a baked surface.
import { beforeAll, describe, expect, it } from 'vitest';
import { kitLab } from '../src/dev/kit-lab';
import { coplanarOverlaps, resolveCoplanar, type Piece } from '../src/game/coplanar';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { visibleZFights } from '../src/dev/zfight-visible';
import { runs } from '../src/levels/hydroponics/kit/run';
import { RING_LAYERS } from '../src/render/materials/ring-layers';
import { RING_MEANS } from '../src/render/materials/ring-means';
import { RING_PAINT_NAMES } from '../src/render/materials/ring-paints';
import type { Outline } from '../src/levels/shared/blockout';
import * as THREE from 'three';
import { weld } from '../src/render/weld';

describe('ring kit', () => {
  let b: LevelBuilder, physics: Physics;
  beforeAll(async () => { physics = new Physics(); await physics.init(); b = new LevelBuilder(physics); kitLab.build(b); physics.world.step(); }, 60000);

  it('draws whole, finite, painted geometry', () => {
    const ring = [...b.geometry()].find(([mat]) => mat === 'ring')![1];
    expect(ring.length).toBeGreaterThan(200);
    for (const g of ring) {
      const p = g.getAttribute('position'), c = g.getAttribute('color'), n = g.getAttribute('normal');
      expect(c?.itemSize).toBe(4); expect(c.count).toBe(p.count);
      expect(Math.round(c.getX(0) * 255)).toBeLessThan(RING_PAINT_NAMES.length);
      let bad = 0;
      for (let i = 0; i < p.count; i++) {
        if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) bad++;
        const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); if (!(l > 0.9 && l < 1.1)) bad++;
      }
      g.computeBoundingBox(); expect(bad, `${g.userData.skin} near ${g.boundingBox!.min.toArray().map((v) => v.toFixed(1))}`).toBe(0);
    }
  });
  it('faces the way its normals say', () => {
    const ring = [...b.geometry()].find(([mat]) => mat === 'ring')![1];
    const wrong = new Map<string, number>(); let all = 0;
    for (const g of ring) {
      const p = g.getAttribute('position').array as Float32Array, n = g.getAttribute('normal').array as Float32Array;
      for (let i = 0; i < p.length; i += 9) {
        const ux = p[i + 3]! - p[i]!, uy = p[i + 4]! - p[i + 1]!, uz = p[i + 5]! - p[i + 2]!, vx = p[i + 6]! - p[i]!, vy = p[i + 7]! - p[i + 1]!, vz = p[i + 8]! - p[i + 2]!;
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-9) continue;
        all++;
        if ((x * (n[i]! + n[i + 3]! + n[i + 6]!) + y * (n[i + 1]! + n[i + 4]! + n[i + 7]!) + z * (n[i + 2]! + n[i + 5]! + n[i + 8]!)) / l < -0.05) wrong.set(g.userData.skin, (wrong.get(g.userData.skin) ?? 0) + 1);
      }
    }
    // A tapering tube may fold a sliver at a tight bend.
    expect([...wrong.values()].reduce((a, k) => a + k, 0), JSON.stringify([...wrong])).toBeLessThan(all * 1e-4);
  });
  it('has no two paints in one plane', () => {
    const pieces: Piece[] = []; for (const [mat, list] of b.geometry()) for (const g of list) pieces.push({ mat: g.userData.skin ?? mat, g });
    resolveCoplanar(pieces);
    const seen = visibleZFights(physics, coplanarOverlaps(pieces).map((o) => ({ a: pieces[o.i]!.mat, b: pieces[o.j]!.mat, at: o.at.toArray() as [number, number, number], normal: o.n.toArray() as [number, number, number], area: o.area }))).sort((x, y) => y.area - x.area);
    const area = seen.reduce((s, z) => s + z.area, 0);
    expect(area, seen.slice(0, 8).map((z) => JSON.stringify(z)).join('\n')).toBeLessThan(0.1);
  }, 60000);
  it('has every surface baked', () => {
    const files = new Set(Object.keys(import.meta.glob('/public/textures/ring/*.avif')).map((f) => f.split('/').pop()));
    for (const { name } of RING_LAYERS) {
      expect(RING_MEANS[name], name).toHaveLength(3);
      for (const kind of ['color', 'data']) expect(files.has(`${name}.${kind}.avif`), `${name}.${kind}`).toBe(true);
    }
  });
});

it('puts the room on +z of every run, whichever way the outline goes', () => {
  const room: Outline = [[0, 0], [6, 0], [8, 4], [0, 5]];
  for (const outline of [room, [...room].reverse()]) for (const run of runs(outline)) {
    const [x, , z] = run.at(run.length / 2, 0, 0.3);
    expect(x > 0 && z > 0 && z < 5 && Math.hypot(x - 3, z - 2.4) < 5).toBe(true);
    expect(run.turn[0]).toBeGreaterThan(0);
  }
});

it('welds a soup without changing a triangle', () => {
  const soup = new THREE.TorusGeometry(1, 0.3, 12, 40).toNonIndexed(), g = weld(soup), p = soup.getAttribute('position'), q = g.getAttribute('position');
  expect(q.count).toBeLessThan(p.count / 4);
  for (let i = 0; i < p.count; i++) for (const get of ['getX', 'getY', 'getZ'] as const) expect(q[get](g.index!.getX(i))).toBe(p[get](i));
});
