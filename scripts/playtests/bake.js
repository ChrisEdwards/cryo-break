// Does Chrome take what the build worked out in Node about this level (src/game/level-bake.ts)? When it doesn't, the level
// still loads, seconds slower, and nothing on screen says so. Run `npx vite build` first; `npm run check -- <level>` does both.
//   npm run -s playtest -- foundry-refit --run scripts/playtests/bake.js
// Fails with the runs of pieces that differ: a count that differs is a number of parts that hangs on the last bit of a sine.
const { EVERY_LEVEL } = await import('/src/dev/every-level.ts'), { LevelBuilder } = await import('/src/game/level.ts'), { Physics } = await import('/src/game/physics.ts');
const { fits, markPieces, movesOf, readMoves, runsOf, sameMark, RUN } = await import('/src/game/level-bake.ts');
const id = g.def.id, answer = await fetch(`/dist/baked/${id}.json`), text = answer.ok ? await answer.text() : '';
if (!text.startsWith('{')) throw new Error(`the build made no bake for ${id}: has the build run, and does its folder's index.ts export it?`);
const bake = JSON.parse(text), physics = new Physics(); await physics.init();
const b = new LevelBuilder(physics); EVERY_LEVEL.find((l) => l.id === id).build(b);
const pieces = b.staticPieces();
if (!fits(bake, pieces)) throw new Error(`other names, or another number of pieces: ${bake.pieces} in Node, ${pieces.length} here`);
if (readMoves(bake, pieces)) return `bake taken: ${pieces.length} pieces, ${bake.moves.length} moves`;
const named = new Set(movesOf(bake).filter((m) => m.tris).map((m) => Math.floor(m.pi / RUN)));
const bad = runsOf(markPieces(pieces)).flatMap((m, i) => (sameMark(m, bake.marks[i], named.has(i)) ? [] : [`pieces ${i * RUN} on: ${m[0] === bake.marks[i][0] ? 'moved' : 'another count'}, ${[...new Set(pieces.slice(i * RUN, (i + 1) * RUN).map((p) => `${p.mat} (${p.lot.split(' ')[1]})`))].slice(0, 6).join(', ')}`]));
throw new Error(`bake refused: ${bad.join(' | ')}`);
