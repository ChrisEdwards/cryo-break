import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { runsOf } from '../src/levels/kit/pipes';
import { buildHydroponics } from '../src/levels/hydroponics/build';

/** How far past its end a pipe may look before it must meet something, and how far back along it for the wall it came through. */
const AHEAD = 0.25, BEHIND = 0.4;
/** Thinner lines than this are conduit and sample tube. */
const THIN = 0.04;

/** The Tower Hall with its channel and basin, the ways from it to the rooms round it, and the Pump Hall with the shelf
 * under its ice: x, y and z from and to. */
const LOOKED_AT: [number, number, number, number, number, number][] = [
  [59, 6, -146, 146, 45, -74], [44, 14, -104, 60.5, 19, -83], [143, 19, -122, 172, 26, -100], [146, 8, -100, 196, 32, -35],
];

/** Pipe ends that stop in the open. An end is joined when another run starts there, when it is inside or against something
 * drawn, or when what it passed through (a wall, a gland, a box) closes round it. */
function openEnds(b: LevelBuilder) {
  const ends = runsOf(b).filter(({ r }) => r >= THIN).flatMap(({ a, c, outA, outC, r }) => [{ at: a, out: outA, r }, { at: c, out: outC, r }]);
  for (let i = ends.length - 1; i >= 0; i--) { const { x, y, z } = ends[i]!.at; if (!LOOKED_AT.some(([x0, y0, z0, x1, y1, z1]) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1)) ends.splice(i, 1); }
  const near: number[][][] = ends.map(() => []), cells = new Map<string, number[]>(), size = 1.5, key = (x: number, y: number, z: number) => `${x} ${y} ${z}`;
  ends.forEach(({ at }, i) => {
    const lo = at.clone().addScalar(-1).divideScalar(size).floor(), hi = at.clone().addScalar(1).divideScalar(size).floor();
    for (let x = lo.x; x <= hi.x; x++) for (let y = lo.y; y <= hi.y; y++) for (let z = lo.z; z <= hi.z; z++) { const k = key(x, y, z); cells.set(k, [...(cells.get(k) ?? []), i]); }
  });
  for (const [mat, list] of b.geometry()) if (!/^(decal|emi_)|lens|leaf|print|wash|cast/i.test(mat)) for (const g of list) {
    const p = g.getAttribute('position'), n = g.index?.count ?? p.count, v = (i: number) => { const k = g.index ? g.index.getX(i) : i; return [p.getX(k), p.getY(k), p.getZ(k)]; };
    for (let i = 0; i < n; i += 3) {
      const t = [...v(i), ...v(i + 1), ...v(i + 2)], lo = [0, 1, 2].map((k) => Math.floor(Math.min(t[k]!, t[k + 3]!, t[k + 6]!) / size)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(t[k]!, t[k + 3]!, t[k + 6]!) / size));
      if ((hi[0]! - lo[0]! + 1) * (hi[1]! - lo[1]! + 1) * (hi[2]! - lo[2]! + 1) > 4000) continue;
      const met = new Set<number>();
      for (let x = lo[0]!; x <= hi[0]!; x++) for (let y = lo[1]!; y <= hi[1]!; y++) for (let z = lo[2]!; z <= hi[2]!; z++) for (const e of cells.get(key(x, y, z)) ?? []) met.add(e);
      for (const e of met) near[e]!.push(t);
    }
  }
  const [ab, ac, h, s, q] = Array.from({ length: 5 }, () => new Vector3());
  /** Either side of a triangle counts: from inside a solid you meet its back. */
  const hits = (from: Vector3, dir: Vector3, reach: number, tris: number[][]) => tris.some((t) => {
    ab!.set(t[3]! - t[0]!, t[4]! - t[1]!, t[5]! - t[2]!); ac!.set(t[6]! - t[0]!, t[7]! - t[1]!, t[8]! - t[2]!); h!.crossVectors(dir, ac!);
    const det = ab!.dot(h!); if (Math.abs(det) < 1e-10) return false;
    s!.set(from.x - t[0]!, from.y - t[1]!, from.z - t[2]!); const u = s!.dot(h!) / det; if (u < 0 || u > 1) return false;
    q!.crossVectors(s!, ab!); const w = dir.dot(q!) / det; if (w < 0 || u + w > 1) return false;
    const d = ac!.dot(q!) / det; return d > 0 && d < reach;
  });
  return ends.flatMap(({ at, out, r }, i) => {
    if (ends.some((o, k) => k !== i && o.at.distanceTo(at) < 0.08 && o.out.dot(out) < 0.2)) return [];
    if (hits(at.clone().addScaledVector(out, 0.012), out, Math.max(AHEAD, r * 1.5), near[i]!)) return [];
    const u = new Vector3(Math.abs(out.y) < 0.9 ? 0 : 1, Math.abs(out.y) < 0.9 ? 1 : 0, 0).cross(out).normalize(), v = u.clone().cross(out), back = out.clone().negate();
    const round = Array.from({ length: 12 }, (_, k) => at.clone().addScaledVector(out, 0.012).addScaledVector(u, Math.cos(k * Math.PI / 6 + 0.1) * (r * 1.12 + 0.01)).addScaledVector(v, Math.sin(k * Math.PI / 6 + 0.1) * (r * 1.12 + 0.01)));
    if (round.filter((from) => hits(from, back, BEHIND, near[i]!)).length >= 9) return [];
    return [`${at.toArray().map((n) => n.toFixed(2)).join(', ')} r ${r.toFixed(3)} facing ${out.toArray().map((n) => n.toFixed(1)).join(', ')}`];
  });
}

describe('pipe ends', () => {
  it('leaves none in the open round the Tower Hall and the Pump Hall', async () => {
    const physics = new Physics(); await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    const b = new LevelBuilder(physics);
    buildHydroponics(b);
    vi.unstubAllGlobals();
    expect(runsOf(b).length).toBeGreaterThan(150);
    expect(openEnds(b)).toEqual([]);
  });
});
