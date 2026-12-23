// Workers hired before the page can listen to them: `start.ts` hires the first level's crew before the game itself has been
// read. So this and `game/crew-staff.ts` import nothing big.
/** A worker, and what it said before anyone was listening. */
export interface Hired { worker: Worker; heard: MessageEvent[]; broke: ErrorEvent | null }

export function hire(worker: Worker): Hired {
  const h: Hired = { worker, heard: [], broke: null };
  worker.onmessage = (e) => { h.heard.push(e); }; worker.onerror = (e) => { e.preventDefault(); h.broke = e; };
  return h;
}
/** Listen to one from now on, and hear what it has already said. */
export function attend<T>({ worker, heard, broke }: Hired, message: (e: MessageEvent<T>) => void, error: (e: ErrorEvent) => void) {
  worker.onmessage = message; worker.onerror = error;
  for (const e of heard.splice(0)) message(e);
  if (broke) error(broke);
}
