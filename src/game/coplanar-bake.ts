// The search for shared planes (coplanar.ts) reads millions of triangles, and its answer hangs on the level's geometry
// alone. So the build does it once (vite.config.ts) and ships the moves; the game makes them again. They carry a
// fingerprint of the geometry they belong to: if a level has changed since, they are refused and the game searches.
import type { Move, Piece } from './coplanar';

export interface MoveBake {
  v: number; pieces: number; text: number;
  /** per lot of pieces: a sum over every corner, and one over the pieces' bounds alone */
  sums: number[]; bounds: number[];
  /** made by the browser that will read it: nothing may differ */
  exact?: boolean;
  moves: [number, number, number, number, number[]?][];
}
const VERSION = 2, LOT = 64;
/** Two builds of one geometry on different browsers part by the last bit of a sine. A bolt moved by a millimetre is far more. */
const SLACK = 0.01;
/** The outside of a lot's pieces, however their faces are cut into triangles. */
function boundsOf(pieces: Piece[], lot: number) {
  let s = 0;
  for (let i = lot * LOT; i < Math.min(pieces.length, (lot + 1) * LOT); i++) {
    const p = pieces[i]!.g.getAttribute('position').array, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < p.length; k++) { const a = k % 3, v = p[k]!; if (v < lo[a]!) lo[a] = v; if (v > hi[a]!) hi[a] = v; }
    if (p.length) for (let a = 0; a < 3; a++) s += (lo[a]! * (1 + a * 0.37) + hi[a]! * (2 + a * 0.31)) * (1 + (i & 7) * 0.13);
  }
  return s;
}

function fingerprint(pieces: Piece[]) {
  let text = 2166136261;
  const say = (s: string) => { for (let i = 0; i < s.length; i++) text = Math.imul(text ^ s.charCodeAt(i), 16777619); text = Math.imul(text ^ 10, 16777619); };
  const sums = new Array<number>(Math.ceil(pieces.length / LOT)).fill(0);
  let last = '';
  pieces.forEach(({ mat, g, structural, inner }, i) => {
    const p = g.getAttribute('position').array, ix = g.index?.array;
    if (mat !== last) say((last = mat));
    text = Math.imul(text ^ p.length ^ (structural ? 1 << 30 : 0) ^ (inner ? Math.round(inner.x * 9) * 512 + Math.round(inner.y * 9) * 64 + Math.round(inner.z * 9) : 0), 16777619);
    let s = 0;
    for (let k = 0; k + 2 < p.length; k += 3) s += (p[k]! + p[k + 1]! * 1.37 + p[k + 2]! * 1.71) * (1 + (k & 15) * 0.1);
    if (ix) for (let k = 0; k < ix.length; k++) text = Math.imul(text ^ ix[k]!, 16777619);
    sums[Math.floor(i / LOT)]! += s * (1 + (i & 7) * 0.13);
  });
  return { text: text | 0, sums };
}

export function bakeMoves(pieces: Piece[], search: (pieces: Piece[], log: Move[]) => void): MoveBake {
  const { text, sums } = fingerprint(pieces), bounds = sums.map((_, i) => +boundsOf(pieces, i).toFixed(4)), log: Move[] = [];
  search(pieces, log);
  // which triangles, as steps from one to the next: a third of the size
  return { v: VERSION, pieces: pieces.length, text, sums: sums.map((s) => +s.toFixed(4)), bounds, moves: log.map(({ pi, x, y, z, tris }) => tris ? [pi, x, y, z, tris.map((t, i) => t - (i ? tris[i - 1]! : 0))] : [pi, x, y, z]) };
}

/** The moves, if they were made for exactly these pieces. */
export function readMoves(bake: MoveBake | null | undefined, pieces: Piece[]): Move[] | null {
  if (!bake || bake.v !== VERSION || bake.pieces !== pieces.length) return null;
  const { text, sums } = fingerprint(pieces);
  if (text !== bake.text) return null;
  const odd = new Set<number>(); sums.forEach((s, i) => { if (!(Math.abs(s - bake.sums[i]!) < SLACK)) odd.add(i); });
  if (odd.size) {
    // That last bit can also turn the diagonal of a square between two holes. The same outline will do, unless a move
    // names triangles there.
    if (bake.exact || bake.moves.some((m) => m[4] && odd.has(Math.floor(m[0] / LOT)))) return null;
    for (const i of odd) if (!(Math.abs(boundsOf(pieces, i) - bake.bounds[i]!) < SLACK)) return null;
  }
  return bake.moves.map(([pi, x, y, z, steps]) => { let t = 0; return { pi, x, y, z, tris: steps?.map((d) => (t += d)) }; });
}
