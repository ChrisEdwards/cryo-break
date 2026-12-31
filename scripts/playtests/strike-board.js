// npm run playtest -- wake-cycle --sheet --run scripts/playtests/strike-board.js
// The board's own shot in the strike, frame by frame, timed to SPARK's words. It starts from under the walk, where the board
// can't be seen, so what you get is the camera's. The view must come back to you afterwards, played out or skipped.
const r1 = (n) => +n.toFixed(2), CLIP = 10.24, out = {};
for (const skip of [false, true]) {
  await c.load('wake-cycle'); await new Promise((ok) => setTimeout(ok, 3000)); // the title card fades on the browser's clock
  const g = c.game, a = g.script.atrium;
  p.ready(() => c.thaw()); g.waves.forEach((w) => { if (w.def.id !== 'purge') w.done = true; }); p.clearRobots(); g.cards.add('amber');
  g.flags.add('ev:cold_return').add('ev:lockdown');
  p.pose([3, 0, -93.5], [0, 1.6, -81]); g.dialogue.clear();
  let left = 0; g.dialogue.sink = { start: (l) => { left = l.text.startsWith('The board.') ? CLIP : 1.2; return true; }, end() { left = 0; }, voiceBusy: () => left > 0 };
  const step = (n, o) => { for (let i = 0; i < n; i++) { p.step(1 / 60, o); left -= 1 / 60; } };
  a.arrive(); for (let i = 0; i < 1800 && a.readAt === Infinity; i++) step(1);
  if (a.readAt === Infinity) throw new Error('SPARK never read the board');
  const said = () => g.time.now - a.readAt, seen = [];
  if (skip) { step(120); step(70, { keys: ['Space'] }); }
  else for (const t of [0.35, 1.2, 2, 2.8, 3.6, 4.6, 5.6, 8, 10.1]) { while (said() < t) step(1); seen.push([t, g.sleepers.residents]); await shot(`${t} s`); }
  for (let i = 0; i < 300 && g.guide.frame.id === 'atrium-sleeper-board'; i++) step(1);
  if (g.guide.frame.shot) throw new Error('the camera never came back');
  if (g.sleepers.residents !== 1472) throw new Error(`the count ended on ${g.sleepers.residents}`);
  await shot(skip ? 'skipped: back to you' : 'back to you');
  out[skip ? 'skipped' : 'played'] = { seen, handedBack: r1(said()), phase: a.phase };
}
return out;
