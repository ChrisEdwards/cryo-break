// A level built by a crew of workers (game/level-crew.ts) must be the level the page would have built: the kit's shapes
// come out the same whether they are made at once or later (render/later.ts), and the meshes match number for number.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LevelBuilder } from '../src/game/level';
import { markPiece, shareOut, type Bake } from '../src/game/level-bake';
import { makeShare, shapesOf } from '../src/game/level-share';
import { Physics } from '../src/game/physics';
import type { Piece } from '../src/game/coplanar';
import type { Load } from '../src/game/static-lots';
import { CREWED } from '../src/levels/crewed';
import { box, join, tube } from '../src/levels/hydroponics/kit/shape';
import { makeAtOnce, unmade } from '../src/render/later';

describe('a shape made later', () => {
  it('is made by the first look at it, with all that was done to it', () => {
    const g = box(1, 2, 3).translate(1, 0, 0).rotateY(0.3), twin = g.clone().translate(5, 0, 0), both = join(g, tube([[0, 0, 0], [0, 1, 0]], 0.1));
    g.translate(0, 9, 0); // after the join: no business of the join's
    expect([g, twin, both].every(unmade)).toBe(true);
    both.computeBoundingBox(); twin.computeBoundingBox(); g.computeBoundingBox();
    expect([g, twin, both].some(unmade)).toBe(false);
    expect(both.boundingBox!.max.y).toBeCloseTo(1); expect(g.boundingBox!.max.y).toBeCloseTo(10); expect(twin.boundingBox!.max.x - g.boundingBox!.max.x).toBeCloseTo(5);
    expect(g).toBeInstanceOf(THREE.BufferGeometry);
  });
});

/** A whole level, several times over, on a busy machine. */
const SLOW = 240000;
const same = (a: ArrayLike<number> | null | undefined, b: ArrayLike<number> | null | undefined) => { if (!a || !b) return a === b; if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

describe.each(Object.keys(CREWED))('%s', (id) => {
  let bake: Bake, loads: Load[];
  const names: string[] = [], marks: ReturnType<typeof markPiece>[] = [], shapes = { of: [] as Piece[] };
  const build = async (crewed: boolean) => { const p = new Physics(); await p.init(); const b = new LevelBuilder(p); b.crewed = crewed; CREWED[id]!(b); return b; };
  beforeAll(async () => {
    const b = await build(true); b.bake = { from: null, keep: (made) => { bake = JSON.parse(JSON.stringify(made)) as Bake; } };
    let i = 0; for (const { mat, g } of b.staticPieces()) { names.push(mat); marks.push(markPiece(g, i)); if (g.getAttribute('position').count) i++; }
    loads = b.prepare().loads;
  }, SLOW);

  it('has the same shapes made at once and later', async () => {
    let now: Piece[]; makeAtOnce(true); try { now = (await build(false)).staticPieces(); } finally { makeAtOnce(false); }
    // (at once, a shape without triangles isn't even pushed)
    const later = names.map((mat, i) => ({ mat, mark: marks[i]! })).filter((q) => q.mark[0]), wrong: string[] = [];
    now = now.filter((q) => q.g.getAttribute('position').count);
    expect(later.length).toBe(now.length);
    now.forEach(({ mat, g }, i) => {
      const { mat: other, mark: b } = later[i]!, a = markPiece(g, i); // (its place in the list weighs in: the same in both once the empty ones are out)
      if (mat !== other || a[0] !== b[0] || Math.abs(a[1] - b[1]) > 0.002 + a[0] * 3e-5 || Math.abs(a[2] - b[2]) > 0.002) wrong.push(`${mat} #${i}`);
    });
    // Something a shape was made from had changed by the time it was made: copy it (`const at = d`) before the kit call.
    expect(wrong).toEqual([]);
  }, SLOW);

  it('comes out of the crew as the page would build it', () => {
    const shares = shareOut(bake, 4), got = new Map<number, Load>(); shapes.of = shapesOf(id);
    expect(shares.flat().sort((a, b) => a - b)).toEqual(loads.map((_, i) => i));
    // (one worker's share will do)
    for (const r of makeShare(shapes.of, bake, shares[3]!)) { if ('refused' in r) throw new Error(r.refused); got.set(r.lot, r.load); }
    const differ = [...got].filter(([i, b]) => { const a = loads[i]!; return [a.index, a.cells, ...a.columns.map((c) => c.array)].some((x, k) => { const y = [b.index, b.cells, ...b.columns.map((c) => c.array)][k]; return !same(x, y); }); });
    expect(differ.length).toBe(0);
  }, SLOW);

  it('refuses a bake of another build', () => {
    const pieces = shapes.of, one = shareOut(bake, 1)[0]!.slice(0, 1), stale = structuredClone(bake); (stale.lots![one[0]!]!.marks[0] as unknown as number[])[1]! += 1; (stale.lots![one[0]!]!.marks[0] as unknown as number[])[2]! += 1;
    expect([...makeShare(pieces, stale, one)].some((r) => 'refused' in r)).toBe(true);
    expect([...makeShare(pieces.slice(1), bake, one)]).toEqual([{ refused: 'its shapes have changed' }]);
  }, SLOW);
});
