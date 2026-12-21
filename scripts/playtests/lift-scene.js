// Level 2's opening in the stranded lift car, played out, skipped, died in and restarted: every way must leave the
// readout on, one ladder, the score playing once and you free to climb.
// npm run playtest -- hydroponics --intro --hud --run scripts/playtests/lift-scene.js
const { audio } = await import('/src/audio/index.ts');
const { T } = await import('/src/tuning.ts');
const { STRANDED_Y, CAR_ROOF } = await import('/src/levels/hydroponics/layout.ts');
const check = (ok, message) => { if (!ok) throw new Error(message); };
const DT = 1 / 60, HATCH = "Roof hatch. I'll light the way.";
let started = 0;
const startMusic = audio.startMusic;
audio.startMusic = function (...a) { started++; return startMusic.apply(this, a); };

const results = {};
async function play(name, { pace = 1, act } = {}) {
  check(await c.load('hydroponics'), 'Could not load Hydroponics');
  const game = c.game, said = [], sink = game.dialogue.sink, { start } = sink;
  let t = 0;
  sink.start = (line) => { said.push({ text: line.text, at: t }); return start.call(sink, line); };
  game.settings.pace = pace;
  started = 0;
  const step = (seconds, input) => { for (let left = seconds; left > 0; left -= DT) { p.step(DT, input); t += DT; } };
  const until = (done, limit, message) => { for (const end = t + limit; !done();) { check(t < end, `${name}: ${message}`); step(DT); } };
  const carLadders = () => game.level.ladders.filter((l) => Math.abs(l.base.y - STRANDED_Y) < 0.1).length;
  step(2);
  check(!game.restraint.allows('move') && started === 0 && carLadders() === 0, `${name}: the scene is not holding you`);
  await act?.({ game, said, step, until, line: (n) => until(() => said.length >= n, 130, `line ${n} never came`) });
  until(() => game.restraint.allows('move') && !game.player.dead, 140, 'control never came back');
  const length = t, before = game.player.pos.clone();
  step(4);
  check(game.player.pos.distanceTo(before) < 0.3, `${name}: moved without being asked to`);
  check(carLadders() === 1, `${name}: ${carLadders()} ladders in the car`);
  check(started === 1, `${name}: the score started ${started} times`);
  check(game.flags.has('heat_readout'), `${name}: no readout`);
  check(said.filter(({ text }) => text === HATCH).length === 1, `${name}: the hatch line played ${said.filter(({ text }) => text === HATCH).length} times`);
  check(Number(getComputedStyle(document.querySelector('#fade') ?? document.body).opacity) !== 1 || !document.querySelector('#fade'), `${name}: still black`);
  await shot(name);
  // out through the hatch, and the next line waits its turn
  Object.assign(game.player, { yaw: 0, pitch: 0.9 });
  for (const end = t + 8; game.player.pos.y < CAR_ROOF - 0.1 && t < end;) step(DT, { keys: ['KeyW'] });
  check(game.player.pos.y > CAR_ROOF - 0.2, `${name}: could not climb out, at ${game.player.pos.y.toFixed(2)}`);
  step(6);
  const next = said.find(({ text }) => text.startsWith('The Foundry'));
  check(next && next.at > said.find(({ text }) => text === HATCH).at + 2, `${name}: the next line collided, or never came`);
  results[name] = { length: +length.toFixed(1), lines: said.length, last: said.at(-1).text.slice(0, 40) };
}
const skip = ({ step }) => step(T.guided.skipHold + 0.3, { keys: ['Space'] });
const die = ({ game }) => { game.player.shield = 0; game.playerDied(); };

await play('natural');
await play('relaxed', { pace: 1.5 });
await play('skip-first', { act: (s) => { s.line(1); skip(s); } });
await play('skip-last', { act: (s) => { s.line(11); skip(s); } });
await play('died-in-the-dark', { act: die });
await play('died-mid-scene', { act: (s) => { s.line(7); die(s); } });
await play('restarted', { act: (s) => { s.line(9); s.game.restartCheckpoint(); } });
await play('died-and-restarted-after', { act: (s) => { s.line(12); s.step(3); die(s); s.step(1); s.until(() => !s.game.player.dead, 8, 'never came back'); s.game.restartCheckpoint(); } });
return results;
