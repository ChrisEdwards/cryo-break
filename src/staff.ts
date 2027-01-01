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

/** How many workers build a level and paint its pictures. Each holds its own copy of the level's code and shapes, or the scratch
 *  for a 3072 picture: with eleven, loading Level 2 took the page to 7.9 GB, and a machine whose 16 GB is shared with the graphics
 *  card kills the page (Chrome on Linux: "Error code: 5"). With five it is 5 GB, and the load at most 0.7 s longer. */
export function staffing(n: { hardwareConcurrency?: number; deviceMemory?: number } = navigator) {
  const roomy = (n.deviceMemory ?? 0) > 16, threads = n.hardwareConcurrency || 4;
  return { builders: Math.max(2, Math.min(roomy ? 5 : 2, threads - 3)), painters: Math.max(1, Math.min(roomy ? 6 : 3, threads - 2)) };
}
