// The way out: from the dock up the main, through the tank and its fight, the plan, the hatch's wheel, and the last climb to the report.
// Three parts that don't need each other: PART is 'straight', 'deaths' or 'skip', and all of them without one. Side by side:
//   for part in straight deaths skip; do npm run -s playtest -- hydroponics --hud --timeout 120 --out playtest-out/ending-$part \
//     -e "globalThis.PART = '$part'" --run scripts/playtests/ending.js & done; wait
const part = (name) => !globalThis.PART || globalThis.PART === name;
const L = '/src/levels/hydroponics/';
const R = await import(L + 'riser-layout.ts'), S = await import(L + 'riser-script.ts'), H = await import(L + 'heart-layout.ts');
const { HEART_CONFESSED } = await import(L + 'heart-script.ts'), { groundNavigation } = await import(L + 'ground-navigation.ts');
const { T } = await import('/src/tuning.ts');
const K = T.headerTank, { around, TANK_FLOOR: F, HIGH_SHELF: TOP } = R;
const PLAN = [
  "The transmitter has no power. Only the reactor can charge it. And that's at the top of the station.", "The reactor. Aren't we trying to avoid heat?",
  "I know. But it's as far from the sleepers as you can get.", 'And if we do nothing?', 'Then they never wake up.',
];
const DECIDE = '…Get us there. We decide when we see it.', CLIMB = 'Up the pipe, then. Climb.';

const check = (ok, message) => { if (!ok) throw new Error(message); };
const results = {};
let game, player, log, finished, detach = () => {};
const now = () => game.time.now, zone = () => game.zone?.id;
const here = () => `${player.pos.toArray().map((n) => +n.toFixed(1))} in ${zone()}`;
const step = (seconds, opts) => p.step(seconds, opts);
function attach() {
  detach();
  game = c.game; player = game.player; log = []; finished = 0;
  const { logLine } = game.hud, { start } = game.dialogue.sink, finish = game.onFinish;
  game.hud.logLine = function (who, text) { log.push({ text, at: now() }); logLine.call(this, who, text); };
  game.dialogue.sink.start = (line) => { start(line); return false; };
  game.onFinish = () => { finished++; finish?.(); };
  detach = () => { game.hud.logLine = logLine; };
  player.god = true;
}
async function fresh() { check(await c.load('hydroponics'), 'Could not reload Hydroponics'); attach(); step(0.5); }
const said = (text) => log.filter((l) => l.text === text), heard = (text) => said(text)[0];
function aim([x, y, z]) {
  const eye = player.eye();
  player.yaw = Math.atan2(eye.x - x, eye.z - z);
  player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
}
const near = ([x, y, z], flat = 0.5) => Math.hypot(player.pos.x - x, player.pos.z - z) < flat && Math.abs(player.pos.y - y) < 0.9;
function run(points, stop = () => false) {
  for (const point of points) {
    for (let i = 0; i < 420 && !near(point); i++) { if (stop()) return; aim([point[0], player.eye().y, point[2]]); step(1 / 60, { keys: ['KeyW'] }); }
    check(near(point), `Could not run to ${point} from ${here()}`);
  }
}
const until = (what, test, seconds, opts) => { for (let t = 0; t < seconds && !test(); t += 0.1) step(0.1, opts); check(test(), `${what} (${here()}, "${game.objectiveText()}")`); };
/** Up a ladder with W held, on to the deck at its head. */
function climb(angle, to, stop) {
  for (let i = 0; i < 60 * 8 && !(player.grounded && Math.abs(player.pos.y - to) < 0.3); i++) {
    if (stop?.()) return;
    player.yaw = R.facing(angle); player.pitch = 0.3;
    step(1 / 60, { keys: ['KeyW'] });
  }
  check(Math.abs(player.pos.y - to) < 0.3, `The ladder stopped at ${here()}, short of ${to}`);
}
/** The outside of the main: three ladders and the decks between them. */
function climbOut() {
  const times = [now()];
  R.LADDERS.forEach((ladder, i) => {
    run([R.ladderFoot(ladder, 1.1)]);
    climb(ladder.angle - 90, ladder.to);
    const end = i < 2 ? R.LADDERS[i + 1].angle + 28 : 4;
    run(Array.from({ length: 4 }, (_, k) => around(3.15, ladder.angle - 18 + (end - ladder.angle + 18) * (k + 1) / 4, ladder.to)));
  });
  times.push(now());
  return +(times[1] - times[0]).toFixed(1);
}
function intoTank() {
  run([around(0.3, 0, R.SIDE_HATCH.floor)]);
  check(zone() === R.RISER, `Not in the riser: ${here()}`);
  climb(180, F);
}
function turn(seconds) { aim(R.HATCH_WHEEL); step(seconds, { keys: ['KeyE'] }); }
const held = () => game.guide.frame.owns;
const planned = () => log.map((l) => l.text).filter((t) => PLAN.includes(t)).join('|');
const robots = () => game.enemies.filter((e) => !e.dead && e.pos.y > F - 1 && e.type === 'eel');
/** Fights the way a person does: a fifth of a second to notice a target, a hand that turns at a limited speed and is a
 *  little off, bursts that let the gun cool. A perfect aim ends this fight in seconds and says nothing about it. */
function fight(limit = 150) {
  player.god = false; player.health = 100;
  const nav = groundNavigation(game.physics, R.TANK_ROUTES), began = now(), hurt = game.stats.damageTaken;
  let seen = 0, calls = 0, triangles = 0, shadows = [0, 0], target = null, since = 0, low = 100, used = 0, cells = game.weapons.cells;
  const TURN = 7 / 60, REACT = 0.22, off = { yaw: 0, pitch: 0 };
  for (let i = 0; i < limit * 60 && !game.flags.has(R.TANK_FIGHT_CLEAR); i++) {
    const foes = robots(), latched = foes.find((e) => e.mode === 'latched');
    seen = Math.max(seen, foes.length);
    if (!target || target.dead || i % 45 === 0 || (latched && target !== latched)) {
      const pick = latched ?? foes.sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos))[0] ?? null;
      if (pick !== target) { target = pick; since = now(); }
    }
    if (i % 20 === 0) { off.yaw = (Math.random() - 0.5) * 0.1; off.pitch = (Math.random() - 0.5) * 0.06; }
    const bearing = Math.atan2(player.pos.z - H.MAIN.z, player.pos.x - H.MAIN.x) * 180 / Math.PI;
    const goal = new V(...around(6.6, bearing - 28, R.dishHeight(6.6))), way = nav(player.pos.clone(), goal, true) ?? goal;
    const keys = []; let fire = false;
    if (target && now() - since > REACT) {
      const at = target.chest, eye = player.eye();
      const yaw = Math.atan2(eye.x - at.x, eye.z - at.z) + off.yaw, pitch = Math.atan2(at.y - eye.y, Math.hypot(eye.x - at.x, eye.z - at.z)) + off.pitch;
      const dy = ((yaw - player.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI, dp = pitch - player.pitch;
      player.yaw += Math.max(-TURN, Math.min(TURN, dy * 0.22)); player.pitch += Math.max(-TURN, Math.min(TURN, dp * 0.22));
      fire = Math.abs(dy) < 0.16 && i % 70 < 46 && (target.mode === 'latched' || target.canSee());
    }
    const d = way.clone().sub(player.pos).setY(0).normalize(), f = new V(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)), r = new V(-f.z, 0, f.x);
    if (d.dot(f) > 0.38) keys.push('KeyW'); if (d.dot(f) < -0.38) keys.push('KeyS');
    if (d.dot(r) > 0.38) keys.push('KeyD'); if (d.dot(r) < -0.38) keys.push('KeyA');
    step(1 / 60, { keys, fire });
    used += Math.max(0, cells - game.weapons.cells); cells = game.weapons.cells;
    low = Math.min(low, player.health);
    if (player.health < 25) { player.health = 60; }
    if (cells < 10) game.weapons.cells = cells = 60;
    if (i % 30 === 0) { p.render(); const r2 = c.render(); calls = Math.max(calls, r2.calls - r2.shadowCalls); triangles = Math.max(triangles, r2.triangles - r2.shadowTriangles); shadows = [Math.max(shadows[0], r2.shadowCalls), Math.max(shadows[1], r2.shadowTriangles)]; }
  }
  player.god = true;
  check(game.flags.has(R.TANK_FIGHT_CLEAR), `The fight did not end: ${robots().map((e) => [e.mode, ...e.pos.toArray().map((n) => +n.toFixed(1))])}`);
  return { seconds: +(now() - began).toFixed(1), most: seen, damage: Math.round(game.stats.damageTaken - hurt), low: Math.round(low), cells: used, calls, triangles, shadows };
}

attach();
if (part('straight')) {
// ---- From the dock to the report, without stopping.
const saved = JSON.stringify({ ...localStorage });
game.emit(HEART_CONFESSED); step(0.3);
check(game.objectiveText().includes('main'), game.objectiveText());
const left = now();
run(H.DOCK_TO_MAIN.slice(1));
results.toMain = +(now() - left).toFixed(1);
check(game.objectiveText() === 'Climb the main.', game.objectiveText());
results.climb = climbOut();
check(zone() === H.HEART && log.length === 0, `Something was said on the climb: ${log.map((l) => l.text)}`);
p.render(); await shot('ending-last-look');
intoTank();
run([around(3, 180, F)]); step(0.05);
check(zone() === R.TANK && game.checkpoint.pos.distanceTo(new V(...R.TANK_CHECKPOINT)) < 0.1, `No checkpoint in the tank: ${here()}`);
results.silence = +(now() - left).toFixed(1);
run([around(5.6, 180, R.dishHeight(5.6))]);
until('The pipes never burst', () => robots().some((e) => !e.hold), 10);
p.render(); await shot('ending-burst');
results.fight = fight();
check(!log.length, `Something was said in the fight: ${log.map((l) => l.text)}`);
// The first three lines are letterboxed. Then straight for the hatch.
const won = now();
until('The plan never took the view', held, 5, { keys: ['KeyW'] });
const heldAt = now();
await shot('ending-plan');
until('SPARK never sent the view up', () => log.length === 1 && now() - log[0].at > 6, 12);
p.render(); await shot('ending-plan-up');
until('The plan never let go', () => !held(), 25, { keys: ['KeyW'] });
results.held = +(now() - heldAt).toFixed(1);
check(log.map((l) => l.text).join('|') === PLAN.slice(0, 3).join('|'), `Held for the wrong lines: ${log.map((l) => l.text)}`);
const free = now();
const foot = R.HELIX_LINE[0], bearing = Math.atan2(player.pos.z - H.MAIN.z, player.pos.x - H.MAIN.x) * 180 / Math.PI;
if (player.pos.y < F + 1) {
  let d = ((158 - bearing + 540) % 360) - 180;
  const n = Math.max(1, Math.ceil(Math.abs(d) / 20));
  run(Array.from({ length: n }, (_, i) => around(6, bearing + d * (i + 1) / n, R.dishHeight(6))));
}
const began = now();
run([foot, ...R.WAY_UP.slice(1)]);
results.wayUp = +(now() - began).toFixed(1);
results.linesByHatch = log.length;
p.render(); await shot('ending-hatch');
const at = now();
for (let i = 0; i < 80 && !game.flags.has(R.TOP_HATCH_OPEN); i++) { turn(0.1); if (i === 14) { p.render(); await shot('ending-wheel'); } }
check(game.flags.has(R.TOP_HATCH_OPEN), `The hatch never opened: ${game.handGear.turned(R.TOP_HATCH_OPEN)}`);
results.turning = +(now() - at).toFixed(1);
check(results.turning < T.valve.seconds + 1, `The wheel took ${results.turning} s: something held it back`);
results.freeToHatch = +(now() - free).toFixed(1);
results.wonToHatch = +(now() - won).toFixed(1);
results.linesByOpen = log.length;
step(0.45); p.render(); await shot('ending-opening');
const through = new V(...R.onGangway(2.5, 0, TOP + 1)), inward = new V(...R.onGangway(0, 0, TOP + 1)).sub(through).normalize();
until('The doorway never cleared', () => !game.physics.ray(through, inward, 1.5, undefined), 3);
results.openToClear = +(now() - at - results.turning).toFixed(1);
until('The last word never came', () => said(DECIDE).length === 1, 12);
for (const text of [...PLAN, DECIDE]) check(said(text).length === 1, `"${text}" played ${said(text).length} times`);
check(log.slice(0, 6).map((l) => l.text).join('|') === [...PLAN, DECIDE].join('|'), `Out of order: ${log.map((l) => l.text)}`);
p.render(); await shot('ending-open');
run([R.onGangway(3.4, 0, TOP), around(0.2, R.GANGWAY.angle, TOP)]);
check(zone() === R.LAST_CLIMB, `Not in the pipe: ${here()}`);
const up = now();
for (let i = 0; i < 60 * 20 && !finished; i++) { player.yaw = R.facing(R.GANGWAY.angle + 180); player.pitch = 0.9; step(1 / 60, { keys: ['KeyW'] }); if (i === 55) { p.render(); await shot('ending-last-climb'); } }
check(finished === 1 && heard(CLIMB), `The level did not end: ${here()}`);
check(document.getElementById('nextBtn').textContent.includes('FOUNDRY'), `The report leads to "${document.getElementById('nextBtn').textContent}"`);
check(JSON.stringify({ ...localStorage }) === saved, 'A preview run touched the campaign save');
results.lastClimb = +(now() - up).toFixed(1);
results.leaving = +(now() - left).toFixed(1);
}

// ---- Deaths and restarts at every stage, and a player who takes their time.
function die(point, label) {
  player.god = false; game.playerDied(); step(3.6); player.god = true;
  check(!player.dead && player.pos.distanceTo(new V(...point)) < 0.6, `${label}: came back at ${here()}`);
}
function restart(point, label) { game.restartCheckpoint(); step(0.1); check(player.pos.distanceTo(new V(...point)) < 0.6, `${label}: restarted at ${here()}`); }
function kill(n) { for (const e of robots().slice(0, n)) game.killEnemy(e, { amount: 999, kind: 'blast', point: e.chest.clone(), dir: new V(0, 1, 0) }); }
const shutNow = () => game.physics.ray(new V(...around(3.2, 180, F + 1)), new V(1, 0, 0), 2, undefined) !== null;

if (part('deaths')) {
if (finished) await fresh();
game.emit(S.RISER_VISIT); step(0.3);
check(zone() === H.HEART, `The riser shortcut stands at ${here()}`);
run([around(0.3, 0, R.SIDE_HATCH.floor)]); die(R.RISER_CHECKPOINT, 'In the riser');
run([around(3.2, 10, R.SIDE_HATCH.floor)]); step(0.2);
check(zone() === H.HEART, `Could not step back out: ${here()}`);
die(H.MAIN_FOOT, 'Back out on the top deck');
check(!game.enemies.some((e) => !e.dead && e.pos.y > F - 1), 'The tank filled before the player got there');

game.emit(S.TANK_VISIT); step(0.2);
die(R.TANK_CHECKPOINT, 'Before the fight');
step(1.5); run([around(5.6, 180, R.dishHeight(5.6))]);
until('The pipes never burst', () => robots().length > 0, 12);
// The wheel gives nothing until the tank is clear.
player.teleport(new V(...R.onGangway(3, 0, TOP)), 0); turn(2);
check(!game.flags.has(R.TOP_HATCH_OPEN) && game.handGear.turned(R.TOP_HATCH_OPEN) === 0, 'The hatch could be worked during the fight');
const before = robots().length;
die(R.TANK_CHECKPOINT, 'In the fight');
check(shutNow(), 'The door opened again');
restart(R.TANK_CHECKPOINT, 'In the fight');
check(robots().every((e) => e.pos.distanceTo(player.pos) > 6), `A robot stood on the checkpoint: ${robots().map((e) => e.pos.distanceTo(player.pos).toFixed(1))}`);
check(robots().length >= before, 'Robots went missing');
for (let t = 0; t < 60 && !game.flags.has(R.TANK_FIGHT_CLEAR); t += 0.5) { kill(1); step(0.5); }
check(game.flags.has(R.TANK_FIGHT_CLEAR) && game.stats.deaths === 4, `The fight did not end after a death (${game.stats.deaths} deaths)`);
// Killed in the middle of the plan: SPARK starts it again. Then in no hurry at all.
until('The plan never started', () => log.length >= 2 && held(), 20);
die(R.TANK_CHECKPOINT, 'During the plan'); log.length = 0;
until('The plan never came back', () => log.length >= 1 && held(), 20);
restart(R.TANK_CHECKPOINT, 'During the plan'); log.length = 0;
until('The plan never finished', () => game.flags.has(R.PLAN_TOLD), 40);
check(planned() === PLAN.join('|'), `The plan broke: ${log.map((l) => l.text)}`);
step(15);
check(game.objectiveText().includes('amber lamp'), game.objectiveText());
player.teleport(new V(...R.onGangway(3, 0, TOP)), 0); step(0.2);
const slow = now();
for (let i = 0; i < 20 && !game.flags.has(R.TOP_HATCH_OPEN); i++) turn(0.5);
check(game.flags.has(R.TOP_HATCH_OPEN), 'A dawdler could not open the hatch');
results.dawdlerTurns = +(now() - slow).toFixed(1);
die(R.TANK_CHECKPOINT, 'With the hatch open');
player.teleport(new V(...R.onGangway(4.1, 0, TOP)), R.facing(R.GANGWAY.angle + 180)); step(0.1);
run([around(0.2, R.GANGWAY.angle, TOP)]);
die(R.LAST_CHECKPOINT, 'At the foot of the last climb');
for (let i = 0; i < 60 * 20 && !finished; i++) { player.yaw = R.facing(R.GANGWAY.angle + 180); player.pitch = 0.9; step(1 / 60, { keys: ['KeyW'] }); }
check(finished === 1, `The level did not end after the deaths: ${here()}`);
check(said(CLIMB).length === 1 && said(DECIDE).length === 1, 'A line repeated after a death');
}

// ---- Skipped, by a player who is already at the hatch: control comes straight back, and the last words still come in order.
if (part('skip')) {
if (finished) await fresh();
game.emit(S.TANK_WON); player.teleport(new V(...R.onGangway(3, 0, TOP)), 0);
until('The plan never took the view', held, 5);
until('The first line never started', () => log.length === 1, 5);
step(1.2, { keys: ['Space'] });
check(!held(), 'Holding Space did not skip the plan');
const skipped = now();
for (let i = 0; i < 80 && !game.flags.has(R.TOP_HATCH_OPEN); i++) turn(0.1);
check(game.flags.has(R.TOP_HATCH_OPEN), 'The hatch would not open after a skip');
results.skipToOpen = +(now() - skipped).toFixed(1);
step(1.5);
run([around(0.2, R.GANGWAY.angle, TOP)]);
for (let i = 0; i < 60 * 25 && !finished; i++) { player.yaw = R.facing(R.GANGWAY.angle + 180); player.pitch = 0.9; step(1 / 60, { keys: ['KeyW'] }); }
check(finished === 1, `The level did not end after a skip: ${here()}`);
check(log.map((l) => l.text).join('|') === [PLAN[0], PLAN[3], PLAN[4], DECIDE, CLIMB].join('|'), `Out of order after a skip: ${log.map((l) => l.text)}`);
}
detach();
return results;
