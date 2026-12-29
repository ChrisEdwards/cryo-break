---
name: archive-todos
description: Move the finished items of TODO.md to TODO-ARCHIVE.md under the same headings. Use when the user types /archive-todos, or asks to archive, clear out or tidy the completed todos.
---

# Archive the finished todos

```sh
node scripts/archive-todos.ts
```

Don't move items by hand: the script moves them word for word and writes nothing if a line would be lost.

- Every `- [x]` item goes, with its sub-points, to the end of the same heading in `TODO-ARCHIVE.md`. A heading the archive lacks is added, in `TODO.md`'s order.
- `TODO.md` keeps every heading. One with no items left gets an empty `- [ ] `.
- A ticked item with an open `- [ ]` sub-point stays, and the script names it. Tell the user; don't split it. Tick the sub-point only if you know it is done.

Then look at `git diff TODO.md TODO-ARCHIVE.md`, commit the two files on their own, and report how many items moved and how many are open. Don't reword or reorder anything: the lists are Chris's words. Tick finished items first (rule in `AGENTS.md`).
