// A place to start the level from: `?level=habitation&at=home`.
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';

/** `after` leaves the level as it is once this stage has been played. Starting at a stage runs it for every stage before. */
export interface Stage { id: string; at: V3; look: V3; after(): void; /** what this stage alone needs when you start at it */ begin?(): void }

/** Flags as if these had happened, and fights as if they had been won. */
export const settle = (g: Game) => {
  const done = (...ids: string[]) => ids.forEach((id) => { g.flags.add(id); g.flags.add('ev:' + id); });
  const beat = (...ids: string[]) => {
    for (const w of g.waves) if (ids.includes(w.def.id)) {
      for (const e of w.stages.flat()) g.removeEnemy(e);
      w.idx = w.def.waves.length; w.done = true; done(w.def.trigger, w.def.onDone!);
    }
  };
  return { done, beat };
};
