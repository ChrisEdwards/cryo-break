// What one of a level's crew does (level.worker.ts), without the worker round it.
import { CREWED } from '../levels/crewed';
import { cook } from '../render/later';
import { move, type Move, type Piece } from './coplanar';
import { LevelBuilder } from './level';
import { fits, markPiece, movesOf, piecesOf, runsOf, sameMark, RUN, type Bake, type Task } from './level-bake';
import type { Physics } from './physics';
import { pack, type Load } from './static-lots';

export type Report = { task: Task; load: Load } | { refused: string };

/** Takes every call and answers with itself: the colliders are the page's business. */
const nothing: unknown = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, construct: () => nothing as object, set: () => true });
/** The level's shapes, most of them not made yet. */
export function shapesOf(id: string): Piece[] { const b = new LevelBuilder(nothing as Physics); CREWED[id]!(b); return b.staticPieces(); }

/** Make these meshes of the level, or parts of them, one at a time; or say that the bake is of another level than this. */
export function* makeShare(pieces: readonly Piece[], bake: Bake | null, tasks: readonly Task[]): Generator<Report> {
  if (!bake?.lots || !fits(bake, pieces)) { yield { refused: bake?.lots ? 'its shapes have changed' : 'there is nothing to go by' }; return; }
  const moves = new Map<number, Move[]>(); for (const m of movesOf(bake)) { const l = moves.get(m.pi); if (l) l.push(m); else moves.set(m.pi, [m]); }
  for (const task of tasks) {
    const plan = bake.lots[task.lot]!, of = piecesOf(plan).slice(task.from * RUN, task.to * RUN), made = of.map((i): Piece => ({ ...pieces[i]!, g: cook(pieces[i]!.g) }));
    const named = (r: number) => of.slice(r * RUN, (r + 1) * RUN).some((i) => moves.get(i)?.some((m) => m.tris));
    if (!runsOf(made.map(({ g }, k) => markPiece(g, of[k]!))).every((m, r) => sameMark(m, plan.marks[task.from + r]!, !!bake.exact || named(r)))) { yield { refused: `${plan.mat} in ${plan.zone} has changed` }; return; }
    of.forEach((i, k) => moves.get(i)?.forEach((m) => move(made, { ...m, pi: k })));
    yield { task, load: pack(made.map(({ g }) => g), task.parts > 1) };
  }
}
