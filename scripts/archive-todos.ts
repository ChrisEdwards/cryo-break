// Moves the finished items of TODO.md to TODO-ARCHIVE.md:  node scripts/archive-todos.ts   (skill: archive-todos)
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { archive, content } from './todo-lists.ts';

const root = resolve(import.meta.dirname, '..'), paths = ['TODO.md', 'TODO-ARCHIVE.md'].map((f) => resolve(root, f)) as [string, string];
const [todo, old] = paths.map((p) => readFileSync(p, 'utf8')) as [string, string], r = archive(todo, old);
if (content(todo, old).join('\n') !== content(r.todo, r.archive).join('\n')) { console.error('A line would be lost or changed. Nothing was written.'); process.exit(1); }
writeFileSync(paths[1], r.archive); writeFileSync(paths[0], r.todo); // the archive first: stopped halfway, an item is there twice, never gone
console.log(`${r.moved} finished items moved to TODO-ARCHIVE.md; ${content(r.todo).filter((l) => /^- \[ \]/.test(l)).length} open items left in TODO.md.`);
for (const h of r.held) console.log(`Stays, ticked but with an open part: ${h.slice(0, 120)}`);
