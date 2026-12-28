// The todo lists as text, for scripts/archive-todos.ts: finished items go to the archive under the same headings, and the
// list keeps every heading, with an empty item where nothing is left.

/** A heading with what stands right under it. `key` is the heading with the ones above it: two levels may both have an "Atrium". */
interface Section { key: string; depth: number; head: string | null; /** an item with the lines that belong to it, or a line outside any item */ blocks: string[][] }

const EMPTY = '- [ ] ', isItem = (b: string[]) => /^- \[[ xX]\]/.test(b[0]!), isBlank = (b: string[]) => b.length === 1 && !b[0]!.trim();
const isDone = (b: string[]) => /^- \[[xX]\]/.test(b[0]!), hasOpenPart = (b: string[]) => b.slice(1).some((l) => /^\s+[-*] \[ \]/.test(l));

function parse(text: string): Section[] {
  const above: string[] = [], out: Section[] = [{ key: '', depth: 0, head: null, blocks: [] }];
  let fenced = false;
  for (const line of text.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n')) {
    const now = out.at(-1)!, last = now.blocks.at(-1), depth = fenced ? 0 : line.match(/^(#+) /)?.[1]!.length ?? 0;
    if (/^\s*```/.test(line)) fenced = !fenced;
    if (depth) { above.length = depth - 1; above[depth - 1] = line.trim(); out.push({ key: above.join('\n'), depth, head: line, blocks: [] }); }
    // what is indented under an item belongs to it, also after a blank line
    else if (last && isItem(last) && /^\s+\S/.test(line)) last.push(line);
    else if (last && isBlank(last) && /^\s+\S/.test(line) && now.blocks.length > 1 && isItem(now.blocks.at(-2)!)) { now.blocks.pop(); now.blocks.at(-1)!.push(last[0]!, line); }
    else now.blocks.push([line]);
  }
  return out;
}
const print = (sections: Section[]) => `${sections.flatMap((s) => [...(s.head === null ? [] : [s.head]), ...s.blocks.flat()]).join('\n').trimEnd()}\n`;
/** Put items after the last thing in a section, before the blank lines that part it from the next. */
function append(s: Section, items: string[][]) { if (!s.blocks.length) s.blocks.push(['']); let at = s.blocks.length; while (at && isBlank(s.blocks[at - 1]!)) at--; s.blocks.splice(at, 0, ...items); }

export function archive(todoText: string, archiveText: string): { todo: string; archive: string; moved: number; /** ticked, but with an open part: these stay */ held: string[] } {
  const todo = parse(todoText), old = parse(archiveText), held: string[] = [];
  let moved = 0;
  for (const [i, s] of todo.entries()) {
    const done = s.blocks.filter((b) => isDone(b) && !hasOpenPart(b));
    held.push(...s.blocks.filter((b) => isDone(b) && hasOpenPart(b)).map((b) => b[0]!));
    s.blocks = s.blocks.filter((b) => !done.includes(b));
    if (s.head !== null && !s.blocks.some(isItem)) append(s, [[EMPTY]]);
    if (!done.length) continue;
    moved += done.length;
    append(place(todo, i, old), done);
  }
  // print() ends a file without its trailing space, which an empty last item needs
  const text = print(todo).replace(/- \[ \]\n$/, `${EMPTY}\n`);
  return { todo: text, archive: moved ? print(old) : archiveText, moved, held };
}

/** The archive's section for todo[i]: the one with the same heading, or a new one in the order TODO.md has. */
function place(todo: Section[], i: number, old: Section[]): Section {
  const want = todo[i]!, found = old.find((s) => s.key === want.key); if (found) return found;
  let up = i - 1; while (up > 0 && todo[up]!.depth >= want.depth) up--;
  const parent = want.depth > 1 && up > 0 ? place(todo, up, old) : null;
  // after the nearest heading before it, of the same rank under the same parent, that the archive has; with all that is under that one
  let at = parent ? old.indexOf(parent) + 1 : old.length;
  for (let j = i - 1; j > (parent ? up : 0); j--) {
    const near = todo[j]!.depth === want.depth ? old.findIndex((s) => s.key === todo[j]!.key) : -1; if (near < 0) continue;
    at = near + 1; while (at < old.length && old[at]!.depth > want.depth) at++;
    break;
  }
  const made: Section = { key: want.key, depth: want.depth, head: want.head, blocks: [] }, before = old[at - 1];
  if (at < old.length) made.blocks.push(['']);
  if (before && before === parent && before.blocks.every(isBlank)) before.blocks = []; // a level's first room comes right under it
  if (before && (before.blocks.length ? !isBlank(before.blocks.at(-1)!) : before.head !== null && before !== parent)) before.blocks.push(['']);
  old.splice(at, 0, made); return made;
}

/** Every line that says something, sorted, without headings and empty items: the move may not change these. */
export const content = (...texts: string[]) => texts.flatMap((t) => t.replace(/\r\n/g, '\n').split('\n')).filter((l) => l.trim() && !/^#+ /.test(l) && l.trim() !== '- [ ]').sort();
