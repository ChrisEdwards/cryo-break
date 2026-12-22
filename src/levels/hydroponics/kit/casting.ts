// What throws a shadow. Every lamp near the player draws every caster six times, so a dressed wall costs far more in
// shadow than in the picture. Dress a room's shell inside `casting(b, false, …)`, its machines and walkways inside
// `casting(b, true, …)`, and stand a plain `shadowShell` behind the walls to keep one room's lamps out of the next.
import type { LevelBuilder } from '../../../game/level';
import type { Outline } from '../../shared/blockout';
import { put } from './paint';
import { runs, type Opening } from './run';
import { box } from './shape';

const SHELL = 'shadow-shell';
/** Too small, thin or dark for its shadow to be missed: bolts, rime, cables, linings. */
const NEVER = new Set(['stainless', 'frost', 'rubber', 'rubberGrey', 'black', 'copper', 'verdigris', 'quilt', 'perf']);

const now = new WeakMap<LevelBuilder, boolean>();

/** Calls nest: the innermost decides. */
export function casting<T>(b: LevelBuilder, on: boolean, build: () => T): T {
  const outer = now.get(b), geo = b.geo;
  now.set(b, on);
  if (outer === undefined) b.geo = function (mat, g, o) {
    const paint = String(g.userData.skin ?? '').split(':')[1] ?? '';
    return geo.call(b, mat, g, o?.batch === SHELL ? o : { ...o, castShadow: now.get(b) && o?.castShadow !== false && !NEVER.has(paint) });
  };
  try { return build(); } finally {
    if (outer === undefined) { delete (b as { geo?: unknown }).geo; now.delete(b); } else now.set(b, outer);
  }
}

/** Blank slabs just behind a room's walls: the only part of the walls the lamps see. */
export function shadowShell(b: LevelBuilder, o: { outline: Outline; floor: number; roof: number; openings?: Opening[]; back?: number }) {
  const back = o.back ?? 0.2, h = o.roof - o.floor;
  for (const run of runs(o.outline, { openings: o.openings })) {
    const slab = (x0: number, x1: number, y0: number, y1: number) => { if (x1 - x0 > 0.05 && y1 - y0 > 0.05) put(b, 'black', box(x1 - x0, y1 - y0, 0.04, 0.002).translate((x0 + x1) / 2, (y0 + y1) / 2, -back).applyMatrix4(run.matrix), { batch: SHELL, shadow: true }); };
    const gap = run.gaps[0];
    if (!gap) { slab(-0.1, run.length + 0.1, o.floor, o.floor + h); continue; }
    slab(-0.1, gap.from, o.floor, o.roof); slab(gap.to, run.length + 0.1, o.floor, o.roof);
    slab(gap.from, gap.to, o.floor, gap.bottom); slab(gap.from, gap.to, gap.top, o.roof);
  }
}
