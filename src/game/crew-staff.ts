// Hiring a level's crew (level-crew.ts).
import { hire, staffing, type Hired } from '../staff';

export interface Orders { id: string; bake: string; hand: number; hands: number }
/** The levels a crew can build (levels/crewed.ts), and the one behind the title. */
export const CREW_LEVELS = ['wake-cycle', 'hydroponics', 'foundry-refit', 'habitation'], FIRST_LEVEL = 'wake-cycle';
/** What the build worked out about the level (scripts/level-bake.ts). Without it the level loads all the same, slower. */
export const bakedAt = (id: string) => new URL(`${import.meta.env.BASE_URL}baked/${id}.json`, location.href).href;

/** They start on the level at once: a message to a worker that is starting up waits for the page to have a moment, so their orders are in their name. */
function hireCrew(id: string) {
  // The painters are at work too, and so is the page.
  const hands = staffing().builders;
  return Array.from({ length: hands }, (_, hand) => {
    const name = JSON.stringify({ id, bake: bakedAt(id), hand, hands } satisfies Orders);
    return hire(id === 'foundry-refit'
      ? new Worker(new URL('./foundry.worker.ts', import.meta.url), { type: 'module', name })
      : id === 'habitation' ? new Worker(new URL('./habitation.worker.ts', import.meta.url), { type: 'module', name })
      : new Worker(new URL('./level.worker.ts', import.meta.url), { type: 'module', name }));
  });
}
let ahead: { id: string; hands: Hired[] } | null = null;
/** For the level that is about to be asked for, by the page's address. */
export function hireCrewAhead(asked: string | null) { const id = asked ?? FIRST_LEVEL; if (CREW_LEVELS.includes(id)) ahead = { id, hands: hireCrew(id) }; }
/** The crew for a level. One hired ahead for another is sent home. */
export function crew(id: string): Hired[] {
  const had = ahead; ahead = null; if (had?.id === id) return had.hands;
  for (const { worker } of had?.hands ?? []) worker.terminate();
  return hireCrew(id);
}
