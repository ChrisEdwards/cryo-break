// The end of the Tower Hall's return fight: the cut to the garden door and the marker on it, with the player left in the rink,
// on the far stairs and on the deck; skipped; died in; restarted. A labelled strip of the first and what you see after each.
// npm run playtest -- hydroponics --hud --sheet --run scripts/playtests/garden-door.js
const L = '/src/levels/hydroponics/';
const W = await import(L + 'tower-layout.ts'), { TOWER_RETURN } = await import(L + 'tower-script.ts'), { T } = await import('/src/tuning.ts');
const check = (ok, message) => { if (!ok) throw new Error(message); };
const LINE = "Pipe's empty. Door's open. Inside, quick, before the heat gets out.";
const y = W.TENDING_DECK, marker = () => { const o = document.getElementById('objective'); return o.style.display === 'block' ? o.querySelector('.ol').textContent : null; };
const results = {};
async function won(name, at, yaw, act) {
  check(await c.load('hydroponics'), 'Could not load Hydroponics');
  const game = c.game, { player } = game, said = [], sink = game.dialogue.sink, { start } = sink;
  sink.start = (line) => { said.push(line.text); return start.call(sink, line); };
  player.god = true;
  player.teleport(new V(100, y, -125), 0); p.step(0.3);
  game.emit(TOWER_RETURN); p.step(0.6);
  player.teleport(new V(...at), yaw); p.step(0.3);
  for (const e of [...game.enemies]) if (!e.dead) game.killEnemy(e, { amount: 999, kind: 'blast', point: e.chest.clone(), dir: new V(0, 1, 0) });
  const until = (test, seconds, what, input) => { for (let i = 0; i < seconds * 60 && !test(); i++) p.step(1 / 60, input); check(test(), `${name}: ${what}`); };
  const door = game.doors.find(({ def }) => def.id === W.GARDEN_DOOR);
  check(!game.guide.busy, `${name}: it took the view at once`);
  until(() => game.guide.frame.shot, 6, 'no cut to the door');
  check(!game.sealed.size, `${name}: still sealed`);
  await act({ game, player, until, door, said });
  until(() => !game.guide.busy, 12, 'it never ended');
  until(() => door.open > 0.99, 3, 'the door is shut');
  p.step(0.7);
  check(marker()?.startsWith('GARDEN DOOR'), `${name}: no marker (${marker()})`);
  check(said.filter((s) => s === LINE).length >= 1, `${name}: SPARK said nothing`);
  await shot(`${name}: after`);
  results[name] = marker();
  return { game, player, until, said };
}
const strip = async ({ until, door }) => {
  p.step(0.35); await shot('cut'); until(() => door.open > 0.02, 4, 'the door stays shut'); await shot("Door's open"); p.step(0.8); await shot('lifting'); p.step(1.4); await shot('Inside, quick'); p.step(1); await shot('before the heat gets out');
};
const { player } = await won('rink', [96, W.BASIN_ICE + 0.05, -112], 0.4, strip);
// the marker leads there; the way in clears it
player.teleport(new V(100, y, -100), Math.PI); p.step(1); await shot('on the bridge');
for (let i = 0; i < 400 && c.game.zone.id === W.TOWER_HALL; i++) p.step(1 / 60, { keys: ['KeyW'] });
check(c.game.zone.id === W.GARDEN_AIRLOCK.zone, `Could not run in: ${c.game.zone.id} at ${player.pos.toArray()}`);
check(marker() === null, 'The marker outlived the door');
// It comes down behind the player, and stays down when they turn back to it. Back in the hall it opens again.
{
  const door = c.game.doors.find(({ def }) => def.id === W.GARDEN_DOOR), inside = (z) => player.teleport(new V(100, y, z), 0);
  inside(-79.5);
  for (let i = 0; i < 150 && door.open === 1; i++) p.step(1 / 60); // it gives SPARK a moment to follow
  check(door.open < 1, 'The hatch did not start down behind the player'); p.step(0.3);
  inside(-82.2); p.step(0.5); check(door.open > 0.5, 'It came down on a player who ran back under it');
  inside(-79.5); p.step(4); check(door.open === 0, `The hatch is still ${door.open} open`);
  await shot('shut behind you');
  p.step(1.5, { keys: ['KeyW'] }); check(door.open === 0 && player.pos.z > W.GARDEN_AIRLOCK.inner - 1.6, `It opened to a player walking back, or let them through: ${player.pos.z}`);
  player.teleport(new V(...W.GARDEN_STEP), Math.PI); p.step(3); check(door.open === 1, 'It stayed shut to a player in the hall');
}
await won('stairs', [71, y - 2.4, -109.7], 2, async () => {});
await won('skipped', [122, W.HALL_FLOOR, -104], 1, async ({ until, game }) => { p.step(0.2); until(() => !game.guide.busy, 2, 'would not skip', { keys: ['Space'] }); });
await won('died in', [105, y, -135], 3, async ({ game, until }) => { p.step(1); game.player.god = false; game.player.shield = 0; game.playerDied(); p.step(1); until(() => !game.player.dead, 8, 'never came back'); until(() => game.guide.busy, 4, 'it did not play again'); });
await won('restarted', [105, y, -135], 3, async ({ game, until }) => { p.step(1); game.restartCheckpoint(); until(() => game.guide.busy, 4, 'it did not play again'); });
c.game.restartCheckpoint(); p.step(1);
check(marker()?.startsWith('GARDEN DOOR') && !c.game.guide.busy, 'A later restart lost the marker, or replayed the cut');
return results;
