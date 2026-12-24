// The files a level needs, fetched ahead of whoever asks for them, with every byte counted. They land in the browser's
// cache, and the game's own loaders then find them there. The build writes the list (scripts/load-files.ts).
/** Path from the page: [bytes as they come over the wire, bytes unpacked]. */
export interface FileList { files: Record<string, [wire: number, full: number]>; engine: string[]; levels: Record<string, string[]> }

/** Null while developing: the dev server has no list, and nothing is fetched ahead. */
export function fileList(): FileList | null {
  const el = document.getElementById('files'); if (!el) return null;
  try { return JSON.parse(el.textContent!) as FileList; } catch { return null; }
}

const got = new Set<string>();
/** What is still to fetch for a level (or for the engine alone). */
export const missing = (list: FileList | null, level: string, engine = false) =>
  list ? [...(engine ? list.engine : []), ...(list.levels[level] ?? [])].filter((f) => !got.has(f) && list.files[f]) : [];

export interface Tally { done: number; total: number; file: string; /** all of it was in the browser's cache already */ cached: boolean }

/**
 * Fetch them all. `tell` hears how many bytes have come. The size of a packed file is what the server says it is; how much of
 * it has come is judged by how much of the unpacked file has. The game's own pictures let the loading screen's `picture` go first. A file that fails is left to whoever needs it, who will say so.
 */
export function fetchAll(list: FileList, files: readonly string[], tell: (t: Tally) => void, picture: Promise<void> = Promise.resolve(), base = document.baseURI): { all: Promise<void>; each(file: string): Promise<void> } {
  const wire = new Map(files.map((f) => [f, list.files[f]![0]])), come = new Map<string, number>();
  let cached = true, left = files.length;
  const say = (file: string) => { let done = 0, total = 0; for (const [f, size] of wire) { total += size; done += Math.min(size, come.get(f) ?? 0); } tell({ done, total, file, cached: cached && !left }); };
  const each = new Map(files.map((file) => [file, (async () => {
    const url = new URL(file, base).href, full = list.files[file]![1], code = /\.(js|json)$/.test(file);
    if (!code) await picture;
    try {
      const r = await fetch(url, { priority: code ? 'high' : 'low' } as RequestInit);
      if (!r.ok || !r.body) throw new Error(`${r.status}`);
      const size = wire.get(file)!, reader = r.body.getReader(); let read = 0;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        read += value.length; come.set(file, Math.min(size, size * read / full)); say(file);
      }
      got.add(file); come.set(file, size);
      const [entry] = performance.getEntriesByName(url).slice(-1) as PerformanceResourceTiming[];
      if (!entry || entry.transferSize > 0) cached = false;
    } catch (e) { console.warn(`${file} could not be fetched ahead:`, e); cached = false; wire.delete(file); }
    left--; say(file);
  })()] as const));
  return { all: Promise.all(each.values()).then(() => {}), each: (file) => each.get(file) ?? Promise.resolve() };
}
