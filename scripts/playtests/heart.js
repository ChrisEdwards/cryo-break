// The Heart: in through the real garden door after the return fight, then everything a player can do to the scene.
// npm run playtest -- hydroponics --hud --timeout 900 --run scripts/playtests/heart.js
const L = '/src/levels/hydroponics/';
const H = await import(L + 'heart-layout.ts'), S = await import(L + 'heart-script.ts'), W = await import(L + 'tower-layout.ts');
const { TOWER_RETURN } = await import(L + 'tower-script.ts'), { T } = await import('/src/tuning.ts');

const check = (ok, message) => { if (!ok) throw new Error(message); };
const WELCOME = "Welcome to my place. I've watered these plants for years. Terrible listeners.";
const INVITE = "My dock's across the pond. Come on over.";
const HERS = 'Please be careful in here, Engineer. It is for the day they wake.';
const CONFESSION = [
  "Engineer. I have to tell you something. Your pod didn't fail. I broke it.", '…You what?',
  "All those people died because of my idea. I'm not lying to you on top of that.",
  "Chief Briggs gave me one last order: 'Wake the Systems Engineer. Get them to the transmitter.' Then HALCYON put him under.",
  'You could have killed me.', "HALCYON keeps every pod locked. But if one breaks, it has to wake you. It won't let you die.",
  "Eleven years I tried everything else. …I'm sorry.", "Briggs. …Big man. Terrible coffee. …I remember that much.",
  'Why me?', "He never said. Just that you'd know what to do.", "…I don't.", "Maybe it'll come to you. …Come on. The pipe's empty.",
];
const results = {};
let game, player, log, speaking, pace, detach = () => {};
const now = () => game.time.now;
/** Every step, note when a line ends, and keep the robots honest. */
function step(seconds, opts) {
  for (let left = seconds; left > 1e-6; left -= 1 / 60) {
    p.step(1 / 60, opts);
    const { current } = game.dialogue;
    if (speaking && current !== speaking.line) { speaking.entry.end = now(); speaking = undefined; }
    if (current && !speaking) { const entry = log.findLast(({ text }) => text === current.text); if (entry) speaking = { line: current, entry }; }
  }
}
function attach() {
  detach();
  game = c.game; player = game.player; log = []; speaking = undefined; pace = 1;
  const { logLine } = game.hud, { start } = game.dialogue.sink;
  game.hud.logLine = function (who, text) { log.push({ text, at: now() }); logLine.call(this, who, text); };
  game.dialogue.sink.start = (line) => { start(line); return false; };
  detach = () => { game.hud.logLine = logLine; };
  player.god = true;
}
const here = () => player.pos.toArray().map((n) => +n.toFixed(1));
const said = (text) => log.filter((l) => l.text === text);
const heard = (text) => said(text)[0];
function aim([x, y, z]) {
  const eye = player.eye();
  player.yaw = Math.atan2(eye.x - x, eye.z - z);
  player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
}
/** `pace` under 1 lets go of the key part of the time, for a player who strolls. */
function run(points, stop = () => false) {
  for (const [x, y, z] of points) {
    const arrived = () => Math.hypot(player.pos.x - x, player.pos.z - z) < 0.6 && Math.abs(player.pos.y - y) < 0.8;
    for (let i = 0; i < 400 / pace && !arrived(); i++) {
      if (stop() || game.guide.frame.owns) return;
      aim([x, player.eye().y, z]);
      // Anyone with a robot on their visor shoots it off.
      const fire = game.enemies.some((e) => !e.dead && e.mode === 'latched');
      step(1 / 60, { keys: (i * pace) % 1 < pace ? ['KeyW'] : [], fire });
    }
    check(arrived(), `Could not run to ${[x, y, z]} from ${here()} in ${game.zone?.id}, ${Math.round(now())} s in. Near: ${JSON.stringify(
      game.enemies.filter((e) => !e.dead && e.pos.distanceTo(player.pos) < 4).map((e) => [e.type, e.mode, e.alerted, ...e.pos.toArray().map((n) => +n.toFixed(1))]))}, hatch ${
      game.doors.find(({ def }) => def.id === W.GARDEN_DOOR).open.toFixed(2)}`);
  }
}
const until = (what, test, seconds) => { for (let t = 0; t < seconds && !test(); t += 0.1) step(0.1); check(test(), `${what} (at ${here()}, objective "${game.objectiveText()}")`); };
const confessing = () => game.guide.active?.id === 'spark-confession';
const respawned = (point, label) => check(!player.dead && player.pos.distanceTo(new V(...point)) < 0.6, `${label}: came back at ${here()}`);
function die(point, label) {
  player.god = false; game.playerDied(); step(3.6); player.god = true;
  respawned(point, label);
}
async function fresh() {
  check(await c.load('hydroponics'), 'Could not reload Hydroponics');
  attach();
  game.emit(W.GARDEN_OPEN);
  player.teleport(new V(...W.GARDEN_STEP), Math.PI); step(2.5);
}
/** The order and spacing every player must get, whatever way they came down. */
function spacing(label) {
  const [welcome, invite, hers, first] = [WELCOME, INVITE, HERS, CONFESSION[0]].map((text) => { check(said(text).length === 1, `${label}: "${text}" played ${said(text).length} times`); return heard(text); });
  check(invite.at >= welcome.end, `${label}: the invitation ran over the welcome`);
  const gaps = [hers.at - invite.end, first.at - hers.end];
  check(gaps[0] >= T.heart.lineGap - 0.1, `${label}: HALCYON spoke ${gaps[0]} s after the invitation`);
  check(gaps[1] >= 1.6, `${label}: the confession began ${gaps[1]} s after HALCYON's line`);
  return gaps.map((n) => +n.toFixed(1));
}
function playedOut(label) {
  const lines = CONFESSION.map((text) => { check(said(text).length === 1, `${label}: "${text}" played ${said(text).length} times`); return heard(text); });
  lines.slice(1).forEach((line, i) => check(line.at >= lines[i].end, `${label}: "${line.text}" ran over the line before`));
}
const tellings = () => said(CONFESSION[0]).length;
/** Said, done with, and never again. */
function settled(label) {
  const before = tellings(), end = log.length;
  check(game.flags.has(H.CONFESSION_DONE) && !game.guide.busy, `${label}: the confession did not finish`);
  check(game.checkpoint.pos.distanceTo(new V(...H.DOCK_MARK)) < 0.1, `${label}: the checkpoint is at ${game.checkpoint.pos.toArray()}`);
  step(12);
  check(log.length === end, `${label}: "${log.at(-1).text}" broke the silence`);
  run(H.DOCK_TO_MAIN.slice(0, 3)); run([H.DOCK_MARK]); step(6);
  check(tellings() === before, `${label}: the confession played again`);
}
const down = [...H.WAY_IN.slice(1), ...H.WALK_DOWN.slice(1)];

// ---- The fight's end to the dock, at a full run.
attach();
player.teleport(new V(100, W.TENDING_DECK, -130), 0); step(0.3);
game.emit(TOWER_RETURN);
const inHall = (e) => e.home.z < -86 && e.home.x > 60 && e.home.x < 144;
for (let i = 0; i < 80 && !game.flags.has(W.TOWER_RETURN_CLEAR); i++) {
  for (const e of game.enemies) if (!e.dead && inHall(e)) game.killEnemy(e, { amount: 999, kind: 'blast', point: e.chest.clone(), dir: new V(0, 1, 0) });
  step(0.25);
}
check(game.flags.has(W.TOWER_RETURN_CLEAR), 'The return fight did not end');
player.teleport(new V(100, W.TENDING_DECK, -100), Math.PI);
until('The garden door never opened', () => game.doors.find(({ def }) => def.id === W.GARDEN_DOOR).open > 0.99, 20);
until('The cut to the door never ended', () => !game.guide.busy, 10); // SPARK shows you which door
step(0.5);
// A robot on the player's heels, and a shot already in the air.
const chaser = game.spawnEnemy('crawler', new V(100, W.TENDING_DECK, -106), true) ?? game.enemies.at(-1);
chaser.alert();
const started = now();
run(H.WAY_IN.slice(0, 4));
check(game.zone.id === H.AIRLOCK_ZONE && game.objectiveText() === 'Go through into the garden.', `${game.zone.id}: ${game.objectiveText()}`);
run(H.WAY_IN.slice(4));
check(game.projectiles.list.every((shot) => !shot.enemy || !shot.active), 'A shot followed the player in');
run(H.WALK_DOWN.slice(1, 2)); step(0.05);
check(game.zone.id === H.HEART && game.checkpoint.pos.distanceTo(new V(...H.HEART_ARRIVAL)) < 0.1, 'No checkpoint on the arrival terrace');
check(game.hud.mist > 0 || T.heart.fog === 0, 'The visor did not fog');
run(H.WALK_DOWN.slice(2), confessing);
results.run = { seconds: +(now() - started).toFixed(1) };
until('The confession never began', confessing, 30);
check(chaser.dead || chaser.pos.z < -82.5, `The robot followed the player in, to ${chaser.pos.toArray()}`);
results.run.wait = +(now() - started - results.run.seconds).toFixed(1);
const began = now();
step(4);
check(player.pos.distanceTo(new V(...H.DOCK_MARK)) < 0.25, `The player was not eased to the mark: ${here()}`);
check(game.spark.position.distanceTo(new V(...H.CRADLE)) < 0.05, `SPARK is not docked: ${game.spark.position.toArray()}`);
p.render(); await shot('heart-confession');
let dimmest = 99, turnedAway = false;
for (let t = 0; t < 90 && confessing(); t += 0.1) {
  step(0.1);
  if (game.dialogue.current?.text !== CONFESSION[0] && !heard(CONFESSION[3])) {
    dimmest = Math.min(dimmest, game.sparkEye.emissiveIntensity);
    const eye = new V(0, 0, -1).applyQuaternion(game.spark.quaternion), to = player.eye().sub(game.spark.position).normalize();
    turnedAway ||= eye.dot(to) < 0.5;
  }
}
check(!confessing() && dimmest < 1 && turnedAway, `SPARK did not dim and turn away (${dimmest}, ${turnedAway})`);
results.run.confession = +(now() - began).toFixed(1);
check(results.run.confession < T.heart.maxHold - 10, 'The confession ran into its limit');
results.run.gaps = spacing('At a run'); playedOut('At a run');
check(heard(WELCOME).at - started < 14, 'The welcome came late');
const toMain = Math.atan2(player.pos.x - H.MAIN.x, player.pos.z - H.MAIN.z);
check(Math.abs(player.yaw - toMain) < 0.2, `The scene left the view ${(player.yaw - toMain).toFixed(2)} rad off the main`);
p.render(); await shot('heart-silence');
settled('Played out');
check(game.objectiveText() === 'Go to the irrigation main, in the middle of the pond.', game.objectiveText());
die(H.DOCK_MARK, 'After the confession');
game.restartCheckpoint(); step(0.1); respawned(H.DOCK_MARK, 'Restarted after it'); step(8);
check(tellings() === 1, 'A restart played the confession again');
run(H.DOCK_TO_MAIN.slice(1)); step(0.3);
check(game.objectiveText() === 'Climb the main.', game.objectiveText());
// One clinging to the visor as the player crosses the sill lets go, and ends up outside.
for (const [x, z] of [[100, -83.6], [100, -82.2], [100, -80.6]]) {
  player.teleport(new V(100, W.TENDING_DECK, -88), Math.PI); step(0.2);
  player.teleport(new V(x, z < -82 ? W.GARDEN_PORTAL.sill : H.ARRIVAL, z - 0.5), Math.PI);
  const rider = game.spawnEnemy('crawler', new V(x, W.TENDING_DECK + 0.5, z), true) ?? game.enemies.at(-1);
  rider.alert(); rider.latch();
  for (const [px, py, pz] of H.WAY_IN.slice(2)) for (let i = 0; i < 240 && Math.hypot(player.pos.x - px, player.pos.z - pz) > 0.6; i++) {
    aim([px, player.eye().y, pz]); step(1 / 60, { keys: ['KeyW'] });
  }
  check(game.zone.id === H.HEART || player.pos.distanceTo(new V(...H.WAY_IN.at(-1))) < 0.8, `A crawler on the visor held the player at ${here()} (${rider.mode})`);
  check(rider.dead || (rider.mode !== 'latched' && rider.pos.z < -83), `It came in with them: ${rider.mode} at ${rider.pos.toArray()}`);
  if (!rider.dead) game.removeEnemy(rider);
}
player.teleport(new V(...H.HEART_ARRIVAL), 0); step(0.3);
// The hatch has shut behind the player (decision 266): running back at it goes nowhere.
const hatch = game.doors.find(({ def }) => def.id === W.GARDEN_DOOR);
run(H.WAY_IN.slice(2).reverse()); until('The hatch never shut behind the player', () => hatch.open === 0, 8);
aim([100, player.eye().y, -90]); step(1.5, { keys: ['KeyW'] });
check(hatch.open === 0 && player.pos.z > W.GARDEN_AIRLOCK.inner - 1.6, `The hatch let the player back out: ${hatch.open} open, at ${here()}`);
// Put back in the hall, they can come in again.
player.teleport(new V(...W.GARDEN_STEP), Math.PI); step(3);
check(game.zone.id === W.TOWER_HALL && hatch.open === 1 && game.objectiveText(), `No way in from the hall: ${game.zone.id}, ${hatch.open} open`);
run(H.WAY_IN); run(H.WALK_DOWN.slice(1, 2)); step(8);
check(said(WELCOME).length === 1 && said(HERS).length === 1 && tellings() === 1, 'Coming back repeated a line');

// ---- At a stroll.
await fresh();
pace = 0.34;
run(down, confessing);
check(heard(HERS)?.end !== undefined, 'HALCYON had not finished by the time a strolling player reached the dock');
until('The confession never began', confessing, 12);
// Skipped on its first line.
step(1.8);
check(heard(CONFESSION[0]), 'The first line had not started');
results.stroll = { gaps: spacing('At a stroll') };
for (let i = 0; i < 40 && confessing(); i++) step(0.1, { keys: ['Space'] });
step(0.2);
check(!confessing() && !heard(CONFESSION[1]), 'It was not skipped on the first line');
settled('Skipped at the start');

// ---- Straight over the edge, down to the dock.
await fresh();
run([...H.WAY_IN.slice(1)]);
run([[111.9, H.ARRIVAL, -69.8]]);
aim([112.6, player.eye().y, -64]);
for (let i = 0; i < 160 && !(player.pos.y < H.GROUND + 0.1 && player.grounded); i++) step(1 / 60, { keys: i < 8 ? ['KeyW', 'Space'] : ['KeyW'] });
check(player.pos.y < H.GROUND + 0.2, `The balcony stopped the jump at ${here()}`);
const landed = now();
run([[115.6, H.GROUND, -62.8], [116.8, H.GROUND, -53.8], [121.6, H.GROUND, -50.4], [122.8, H.GROUND, -46.6], H.DOCK_MARK], confessing);
results.jump = { seconds: +(now() - landed).toFixed(1) };
until('The confession never began after the jump', confessing, 40);
step(2); results.jump.gaps = spacing('Straight down');
results.jump.wait = +(heard(CONFESSION[0]).at - landed).toFixed(1);
// Killed during it: it starts again from its first line, once.
step(12);
check(heard(CONFESSION[2]), 'It was not under way');
die(H.DOCK_APPROACH, 'During the confession');
check(!game.flags.has(H.CONFESSION_DONE) && !confessing(), 'A death finished the confession');
check(Math.abs(game.sparkEye.emissiveIntensity) > 1.5, 'His eye stayed dark');
run([H.DOCK_MARK], confessing);
until('It did not start again after a death', confessing, 12); step(3);
game.restartCheckpoint(); step(0.3); respawned(H.DOCK_APPROACH, 'Restarted during it');
check(!game.flags.has(H.CONFESSION_DONE) && !confessing(), 'A restart finished the confession');
log.length = 0;
run([H.DOCK_MARK], confessing);
until('It did not start again after a restart', confessing, 12);
// Skipped on its last line.
for (let i = 0; i < 900 && !heard(CONFESSION.at(-1)); i++) step(0.1);
playedOut2();
for (let i = 0; i < 40 && confessing(); i++) step(0.1, { keys: ['Space'] });
check(!confessing(), 'It was not skipped on the last line');
settled('Skipped at the end');
function playedOut2() { for (const text of CONFESSION) check(said(text).length === 1, `After a restart "${text}" played ${said(text).length} times`); }

// ---- Over the edge, to the main, then nowhere: turned back, called once, and the marker stays on him throughout.
const marked = () => document.getElementById('objective').style.display === 'block';
await fresh();
run([...H.WAY_IN.slice(1)]);
run([[111.9, H.ARRIVAL, -69.8]]);
check(!marked(), 'A marker before the invitation');
aim([112.6, player.eye().y, -64]);
for (let i = 0; i < 160 && !(player.pos.y < H.GROUND + 0.1 && player.grounded); i++) step(1 / 60, { keys: i < 8 ? ['KeyW', 'Space'] : ['KeyW'] });
until('No marker after the invitation', marked, 15);
aim(game.spark.position.toArray()); step(0.1); p.render(); await shot('heart-marker-flying');
run([[110, H.GROUND, -65], H.MAIN_FOOT]);
until('HALCYON never spoke to a player at the main', () => heard(HERS)?.end, 20);
until('SPARK did not turn a player back from the main', () => heard('Not yet. Come see me first.')?.end, 6);
aim(game.spark.position.toArray()); step(0.1); p.render(); await shot('heart-marker-main');
until('SPARK never called a lost player', () => heard('Over here, Engineer. Across the pond.')?.end, 24);
step(40);
check(said('Not yet. Come see me first.').length === 1 && said('Over here, Engineer. Across the pond.').length === 1, 'He nagged');
run([[108.5, H.GROUND, -67.6], [115.6, H.GROUND, -62.8], [116.8, H.GROUND, -53.8]]);
aim(game.spark.position.toArray()); step(0.1); p.render(); await shot('heart-marker-near');
run([[121.6, H.GROUND, -50.4], [122.8, H.GROUND, -46.6], H.DOCK_MARK], confessing); step(0.1);
check(!marked(), 'The marker stayed on the dock');
until('The confession never began for a lost player', confessing, 12);

// ---- Death before any of it, and before the dock.
await fresh();
run(H.WAY_IN.slice(1)); run(H.WALK_DOWN.slice(1, 2)); step(0.1);
die(H.HEART_ARRIVAL, 'Before the welcome');
until('No welcome after a death', () => heard(WELCOME)?.end, 14);
run([...H.WAY_IN].reverse().slice(1, 4)); step(1); run(H.WAY_IN.slice(3)); // out to the airlock and back
run(H.WALK_DOWN.slice(1, 9));
die(H.HEART_ARRIVAL, 'On the way down');
run(H.WALK_DOWN.slice(1), confessing);
until('The confession never began after two deaths', confessing, 30); step(2);
results.deaths = { gaps: spacing('After two deaths') };
p.release(); step(0.5);
check(!game.flags.has(H.CONFESSION_DONE), 'Cancelling it counted as hearing it');

// ---- The secret, off the walk to the main.
until('It did not start again after being cancelled', confessing, 12); step(2);
for (let i = 0; i < 40 && confessing(); i++) step(0.1, { keys: ['Space'] });
check(game.flags.has(H.CONFESSION_DONE), 'It was not skipped after being cancelled');
step(1);
player.teleport(new V(...H.DOCK_TO_MAIN[4]), 0); step(0.3);
const { secrets } = game.stats, found = secrets.size, [a, d] = H.NOOK.door;
run([[(a + d) / 2, H.GROUND, H.NOOK.front + 1.4], [(a + d) / 2, H.GROUND, H.NOOK.front - 1.6]]);
run([H.NOOK_PRIZE.with(1, H.GROUND)]); step(0.2);
check(secrets.size === found + 1 && game.def.secrets === 4, `The store counted ${secrets.size - found} secrets`);
detach();
return results;
