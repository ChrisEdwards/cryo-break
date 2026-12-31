// foundry-refit --hud --sheet --size 960x540 --run scripts/playtests/freight-door.js
// The button in the crane cab: the view goes down to the freight door, it opens with you watching, SPARK says so, and you
// are back at the button. Played, skipped, died in and restarted. A labelled strip of the first.
const check = (ok, what) => { if (!ok) throw Error(what); };
const clip = Object.values((await (await fetch('/voice/manifest.json')).json()).lines).find((l) => l.text.startsWith("The big door's open!"));
const SECONDS = (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch('/voice/' + clip.file)).arrayBuffer())).duration;
const LINE = "The big door's open! Come on, let's go get that amber card.", results = {};
async function press(name, act) {
  check(await c.load('foundry-refit'), 'load');
  const game = c.game, { player } = game, door = game.script.blue, said = [], sink = game.dialogue.sink;
  // Stepped play runs faster than sound: the line lasts as long as its recording, on the game's clock.
  let talking = 0;
  sink.start = (line) => { said.push(line.text); talking = game.time.now + SECONDS; return true; };
  sink.voiceBusy = () => game.time.now < talking;
  player.god = true;
  game.script.skipArrival(); p.step(0.5);
  p.clearRobots();
  game.flags.add('casting_clear');
  await new Promise((done) => setTimeout(done, 1600)); // the loading card fades on the page's clock
  player.teleport(new V(-72.95, 16.05, -28.67), Math.atan2(-72.95 + 73.46, -28.67 + 27.93));
  p.step(0.3);
  const to = new V(...game.level.handGear.find((d) => d.signal === 'freight_open').pos).sub(player.eye());
  player.yaw = Math.atan2(-to.x, -to.z); player.pitch = Math.atan2(to.y, Math.hypot(to.x, to.z));
  p.step(0.2);
  game.dialogue.cut('issue'); // teleporting here hands you the quench gun, and SPARK would explain it first
  const until = (test, seconds, what, input) => { let i = 0; for (; i < seconds * 60 && !test(); i++) p.step(1 / 60, input); check(test(), `${name}: ${what}`); return i / 60; };
  p.step(1 / 60, { keys: ['KeyE'] });
  until(() => game.flags.has('freight_open'), 1.2, 'button');
  const pressed = game.time.now;
  until(() => game.guide.frame.shot, 3, 'no cut to the door');
  check(door.shut, `${name}: it opened before you could see it`);
  await act({ game, player, until, door, said });
  until(() => !game.guide.busy, 12, 'the view never came back');
  results[name] = { seconds: +(game.time.now - pressed).toFixed(1), said: said.filter((s) => s === LINE).length };
  until(() => door.travel > 0.99, 4, 'the door is shut');
  p.step(0.6);
  check(player.pos.y > 15.9 && game.zone.id === 'cast', `${name}: not in the cab`);
  await shot(name + ': after');
  return { game, player };
}
const { game } = await press('played', async ({ until, door }) => {
  await shot('cut');
  until(() => door.travel > 0.01, 2, 'the door never moved');
  for (const t of [0.5, 0.6, 0.8, 1]) { p.step(t); await shot('door ' + door.travel.toFixed(2)); }
});
check(results.played.said === 1 && results.played.seconds < 7.5, 'SPARK said nothing, or it dragged: ' + JSON.stringify(results));
game.restartCheckpoint(); p.step(1);
check(!game.guide.busy && !game.script.blue.shut, 'restart: shown again, or shut');
await press('skipped', async ({ until, game }) => { until(() => !game.guide.busy, 3, 'no skip', { keys: ['Space'] }); });
check(results.skipped.seconds < 3, 'slow skip');
await press('died', async ({ game }) => { p.step(0.5); game.playerDied(); p.step(2.6); check(!game.player.dead, 'still dead'); });
return results;
