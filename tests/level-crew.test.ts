// A level built by a crew of workers (game/level-crew.ts) must be the level the page would have built: the kit's shapes
// come out the same whether they are made at once or later (render/later.ts), and the meshes match number for number.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LevelBuilder } from '../src/game/level';
import { markPiece, shareOut, type Bake } from '../src/game/level-bake';
import { makeShare, shapesOf } from '../src/game/level-share';
import { Physics } from '../src/game/physics';
import type { Piece } from '../src/game/coplanar';
import { cellsOf, whole, type Load } from '../src/game/static-lots';
import { CREWED } from '../src/levels/crewed';
import { CREW_LEVELS, FIRST_LEVEL } from '../src/game/crew-staff';
import { EVERY_LEVEL } from '../src/dev/every-level';
import { LEVELS } from '../src/levels';
import { box, join, tube } from '../src/levels/kit/shape';
import { makeAtOnce, unmade } from '../src/render/later';

it('is hired by name before the levels are read: the names are right', () => {
  expect([...CREW_LEVELS].sort()).toEqual(Object.keys(CREWED).sort()); expect(FIRST_LEVEL).toBe(LEVELS[0]!.id);
});

// Without a crew the page makes every mesh by itself: Level 3's refit took 5.5 s to load where 2.9 would do, for weeks.
it('builds every level there is, but for the old Foundry, which the refit replaces', () => {
  expect(EVERY_LEVEL.map((l) => l.id).filter((id) => id !== 'foundry').sort(), 'add a new level to CREWED (src/levels/crewed.ts) and CREW_LEVELS (src/game/crew-staff.ts)').toEqual([...CREW_LEVELS].sort());
});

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

/** Every triangle a mesh draws, whatever their order: how many, from how far, and a sum over all their corners' numbers. A
 * mesh made in parts must come to the same as one made whole. */
function drawn(l: Load) {
  const words = l.columns.map((c) => ({ w: c.size * c.array.BYTES_PER_ELEMENT / 4, u: new Uint32Array(c.array.buffer, c.array.byteOffset, c.array.byteLength / 4) }));
  let n = 0, a = 0, b = 0; const f = new Float32Array(1), bits = new Uint32Array(f.buffer);
  const run = (from: number, to: number, until: number) => {
    f[0] = until;
    for (let i = from; i < to; i += 3) {
      let h = bits[0]! ^ 0x811c9dc5; for (let k = i; k < i + 3; k++) { const v = l.index![k]!; for (const { w, u } of words) for (let j = v * w; j < (v + 1) * w; j++) { h = Math.imul(h ^ u[j]!, 0x01000193); h ^= h >>> 15; } }
      n++; a = (a + h) | 0; b = (b + Math.imul(h ^ (h >>> 13), 0x5bd1e995)) | 0;
    }
  };
  for (const c of cellsOf(l.cells!)) {
    c.near.forEach((until, i) => run(c.nearAt[i]!, c.nearAt[i + 1]!, until)); run(c.nearAt.at(-1)!, c.farAt[0]!, Infinity); c.far.forEach((until, i) => run(c.farAt[i]!, c.farAt[i + 1]!, -until));
  }
  expect(n * 3).toBe(l.index!.length); return [n, a, b];
}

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
    const HANDS = 5, shares = shareOut(bake, HANDS), all = shares.flat(), got = new Map<number, Load[]>(); shapes.of = shapesOf(id);
    // Every run of every lot is dealt out, once.
    for (const [i, { marks }] of bake.lots!.entries()) { let at = 0; const own = all.filter((t) => t.lot === i).sort((p, q) => p.part - q.part); own.forEach((t, k) => { expect([t.from, t.part, t.parts]).toEqual([at, k, own.length]); at = t.to; }); expect(at).toBe(marks.length); }
    // (one worker's share will do, and all that is made in parts)
    const tasks = all.filter((t) => t.parts > 1 || shares.at(-1)!.includes(t));
    for (const r of makeShare(shapes.of, bake, tasks)) { if ('refused' in r) throw new Error(r.refused); const l = got.get(r.task.lot) ?? []; l[r.task.part] = r.load; got.set(r.task.lot, l); }
    for (const [i, parts] of got) {
      const a = loads[i]!, b = whole(parts), name = `${bake.lots![i]!.mat} in ${bake.lots![i]!.zone}`;
      if (parts.length === 1) expect([a.index, a.cells, ...a.columns.map((c) => c.array)].every((x, k) => same(x, [b.index, b.cells, ...b.columns.map((c) => c.array)][k])), name).toBe(true);
      else { expect(b.cells![0], name).toBeLessThanOrEqual(a.cells![0]! * parts.length); expect(drawn(b), name).toEqual(drawn(a)); }
    }
  }, SLOW);

  it('refuses a bake of another build', () => {
    const pieces = shapes.of, one = shareOut(bake, 1)[0]!.slice(0, 1), stale = structuredClone(bake); stale.lots![one[0]!.lot]!.marks[0]!.forEach((_, k, m) => { if (k) (m as unknown as number[])[k]! += 1; });
    expect([...makeShare(pieces, stale, one)].some((r) => 'refused' in r)).toBe(true);
    expect([...makeShare(pieces.slice(1), bake, one)]).toEqual([{ refused: 'its shapes have changed' }]);
  }, SLOW);
});
