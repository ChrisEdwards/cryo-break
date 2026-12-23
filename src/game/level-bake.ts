// What the build works out about a level's static geometry, once, so that the game needn't (scripts/level-bake.ts). The
// moves that part surfaces sharing a plane: finding them means reading millions of triangles (coplanar.ts). And, for a
// level that a crew of workers builds (level-crew.ts), which pieces go into which mesh. It all hangs on the geometry
// alone, and carries marks of the geometry it was made for: if a level has changed since, it is refused, and the game does
// the work itself. So a bake can make a load slow, never wrong.
import type { BufferGeometry } from 'three';
import type { Move, Piece } from './coplanar';
import type { Frame, Lot } from './static-lots';

/** Of a run of pieces: how many numbers in all, a sum over every corner, and one over the pieces' bounds alone. */
type Mark = readonly [count: number, corners: number, bounds: number];
export interface BakedLot extends Omit<Lot, 'of'> { frame: Frame; /** steps to the next run of pieces, and its length, by turns */ runs: number[]; marks: Mark[] }
export interface Bake {
  v: number; pieces: number; text: number; marks: Mark[];
  moves: [number, number, number, number, number[]?][];
  lots?: BakedLot[];
  /** made by the browser that will read it: nothing may differ */
  exact?: boolean;
}
const VERSION = 3, RUN = 64;
/** Two builds of one geometry on different browsers part by the last bit of a sine. A bolt moved by a millimetre is far more. */
const SLACK = 0.01;

/** One piece's part of a mark. */
export function markPiece(g: BufferGeometry, i: number): Mark {
  const p = g.getAttribute('position').array, ix = g.index?.array, weight = 1 + (i & 7) * 0.13;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, s = 0;
  for (let k = 0; k + 2 < p.length; k += 3) {
    const x = p[k]!, y = p[k + 1]!, z = p[k + 2]!; s += (x + y * 1.37 + z * 1.71) * (1 + (k & 15) * 0.1);
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  let order = 0; if (ix) for (let k = 0; k < ix.length; k++) order = (order * 31 + ix[k]!) % 1000003;
  return [p.length + order, s * weight, p.length ? (x0 + x1 * 2 + y0 * 1.37 + y1 * 2.31 + z0 * 1.74 + z1 * 2.62) * weight : 0];
}
export const markPieces = (pieces: readonly Piece[]) => pieces.map(({ g }, i) => markPiece(g, i));
/** Whether a run of pieces is the one that was marked. `named`: a move names triangles in it. */
export function sameMark(now: Mark, then: Mark, named: boolean) {
  if (now[0] !== then[0]) return false;
  // That last bit of a sine can also turn the diagonal of a square between two holes. The same outline will do, unless a
  // move names triangles there.
  return Math.abs(now[1] - then[1]) < SLACK || (!named && Math.abs(now[2] - then[2]) < SLACK);
}
/** Marks of every RUN pieces, in the order given. */
export function runsOf(marks: readonly Mark[], order?: readonly number[]): Mark[] {
  const out: Mark[] = [], n = order?.length ?? marks.length;
  for (let i = 0; i < n; i += RUN) {
    const sum = [0, 0, 0]; for (let k = i; k < Math.min(n, i + RUN); k++) marks[order ? order[k]! : k]!.forEach((v, j) => { sum[j]! += v; });
    out.push([sum[0]!, +sum[1]!.toFixed(4), +sum[2]!.toFixed(4)]);
  }
  return out;
}
/** What the pieces are called and how they are batched, which takes no triangles to know. */
function textOf(pieces: readonly Piece[]) {
  let text = 2166136261, last = '';
  const say = (n: number) => { text = Math.imul(text ^ n, 16777619); };
  for (const { mat, structural, inner, lot = '' } of pieces) {
    const name = mat + lot; if (name !== last) { for (let i = 0; i < name.length; i++) say(name.charCodeAt(i)); last = name; }
    say(structural ? 1 : 2); if (inner) say(Math.round(inner.x * 9) * 512 + Math.round(inner.y * 9) * 64 + Math.round(inner.z * 9));
  }
  return text | 0;
}

/** `marks` were taken before the moves were made. */
export function writeBake(pieces: readonly Piece[], marks: readonly Mark[], moves: readonly Move[], lots?: readonly (Lot & { frame: Frame })[]): Bake {
  return {
    v: VERSION, pieces: pieces.length, text: textOf(pieces), marks: runsOf(marks),
    // which triangles, as steps from one to the next: a third of the size
    moves: moves.map(({ pi, x, y, z, tris }) => tris ? [pi, x, y, z, tris.map((t, i) => t - (i ? tris[i - 1]! : 0))] : [pi, x, y, z]),
    lots: lots?.map(({ of, ...lot }) => {
      const runs: number[] = []; let at = 0;
      for (let i = 0; i < of.length;) { let n = 1; while (of[i + n] === of[i]! + n) n++; runs.push(of[i]! - at, n); at = of[i]! + n; i += n; }
      return { ...lot, runs, marks: runsOf(marks, of) };
    }),
  };
}
/** Some of a lot's runs of pieces, or all of them: one of the `parts` its mesh is made in. */
export interface Task { lot: number; from: number; to: number; part: number; parts: number }
/** What there is to do between so many hands. A lot too big for one of them is cut in parts of about one size: Level 1's
 * hall was a third of the work, and four hands waited half a second for the fifth. */
export function tasksOf({ lots }: Bake, hands: number): (Task & { cost: number })[] {
  const dear = (l: BakedLot) => l.marks.reduce((s, m) => s + m[0], 0), fair = lots!.reduce((s, l) => s + dear(l), 0) / hands;
  return lots!.flatMap((l, lot) => {
    // (only what is drawn cell by cell can be made in parts)
    const all = dear(l), parts = l.frame.cells < 0 ? 1 : Math.min(l.marks.length, Math.ceil(all / fair / 1.15)) || 1, out: (Task & { cost: number })[] = [];
    let from = 0, cost = 0, sum = 0;
    l.marks.forEach(([n], i) => {
      cost += n; sum += n; const left = l.marks.length - 1 - i, due = parts - out.length - 1;
      if (left === 0 || (due > 0 && (sum >= all * (out.length + 1) / parts || left === due))) { out.push({ lot, from, to: i + 1, part: out.length, parts, cost }); from = i + 1; cost = 0; }
    });
    return out;
  });
}
/** Deal it out, dearest first, each to whoever has least to do. */
export function shareOut(bake: Bake, hands: number): Task[][] {
  const out = Array.from({ length: hands }, () => ({ load: 0, tasks: [] as Task[] }));
  for (const { cost, ...task } of tasksOf(bake, hands).sort((a, b) => b.cost - a.cost || a.lot - b.lot || a.part - b.part)) { const h = out.reduce((a, b) => (b.load < a.load ? b : a)); h.tasks.push(task); h.load += cost; }
  return out.map((h) => h.tasks);
}
/** The pieces of a lot. */
export function piecesOf({ runs }: BakedLot) { const of: number[] = []; let at = 0; for (let i = 0; i < runs.length; i += 2) { at += runs[i]!; for (let k = 0; k < runs[i + 1]!; k++) of.push(at++); } return of; }
export const movesOf = (bake: Bake): Move[] => bake.moves.map(([pi, x, y, z, steps]) => { let t = 0; return { pi, x, y, z, tris: steps?.map((d) => (t += d)) }; });

/** The same pieces by name and number: as much as can be told before any of them is made. */
export const fits = (bake: Bake | null | undefined, pieces: readonly Piece[]): bake is Bake => !!bake && bake.v === VERSION && bake.pieces === pieces.length && bake.text === textOf(pieces);
/** The moves, if they were made for exactly these pieces. */
export function readMoves(bake: Bake | null | undefined, pieces: readonly Piece[]): Move[] | null {
  if (!fits(bake, pieces)) return null;
  const moves = movesOf(bake), named = new Set(moves.filter((m) => m.tris).map((m) => Math.floor(m.pi / RUN)));
  return runsOf(markPieces(pieces)).every((m, i) => sameMark(m, bake.marks[i]!, !!bake.exact || named.has(i))) ? moves : null;
}
export { RUN };
