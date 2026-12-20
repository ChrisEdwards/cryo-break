// The Tower Hall's first visit, from the last robot to both doors: the pipe scene, the card, its ambush, the exits.
// Then the card taken early, and the scene died in, skipped and ignored.
// npm run playtest -- hydroponics --hud --timeout 600 --run scripts/playtests/tower-keycard.js
const L = '/src/levels/hydroponics/';
const W = await import(L + 'tower-layout.ts'), J = await import(L + 'jacket-layout.ts'), P = await import(L + 'pump-layout.ts');
const { T } = await import('/src/tuning.ts');
const check = (ok, message) => { if (!ok) throw new Error(message); };
const deck = (x, z) => [x, W.TENDING_DECK, z], pit = (x, z) => [x, W.BASIN_FLOOR, z];
const scene = ['See that pipe? It goes straight up to the Foundry.', 'And the freight lift.', "The one HALCYON can't switch off. So we climb the pipe.",
  "It's full of water.", 'Yes, we need to drain it. There are two valves to turn.'];
const needCard = "But the doors need a keycard. There's one down there.", opens = 'That card opens both doors. Either way gets you to the valves.';
const doorTalk = ['What about this door?', "The hatch is through there. It's warm inside, so I'm only opening it once.", "What's in there?", "…You'll see."];
const known = new Set([...scene, needCard, opens, ...doorTalk]);

let game, player, log, detach = () => {};
const peak = { calls: 0, triangles: 0, shadows: 0 }, results = {};
function attach() {
  detach();
  game = c.game; player = game.player; log = [];
  const { logLine } = game.hud;
  game.hud.logLine = function (who, text) { if (known.has(text)) log.push(text); logLine.call(this, who, text); };
  detach = () => { game.hud.logLine = logLine; };
  player.god = true;
  const { start } = game.dialogue.sink;
  game.dialogue.sink.start = (line) => { start(line); return false; };
}
async function fresh() { check(await c.load('hydroponics'), 'Could not reload Hydroponics'); attach(); }
const here = () => player.pos.toArray().map((n) => +n.toFixed(1));
const inHall = (e) => e.home.x > 60 && e.home.x < 144 && e.home.z < -86;
const foes = () => game.enemies.filter((e) => !e.dead && inHall(e));
const kill = (e) => game.killEnemy(e, { amount: 999, kind: 'blast', point: e.chest.clone(), dir: new V(0, 1, 0) });
const door = (id) => game.doors.find(({ def }) => def.id === id);
const said = (lines, label) => check(JSON.stringify(log) === JSON.stringify(lines), `${label}: ${JSON.stringify(log)}`);
const put = (point, yaw = 0) => { player.teleport(new V(...point), yaw); p.step(0.05); };
function until(label, test, seconds, opts) { for (let i = 0; i < seconds * 60 && !test(); i++) p.step(1 / 60, opts); check(test(), `${label} (${here()}, "${game.objectiveText()}")`); }
function aim([x, y, z]) {
  const eye = player.eye();
  player.yaw = Math.atan2(eye.x - x, eye.z - z);
  player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
}
function run(points) {
  for (const [x, y, z] of points) {
    const there = () => Math.hypot(player.pos.x - x, player.pos.z - z) < 0.6 && Math.abs(player.pos.y - y) < 0.9;
    for (let i = 0; i < 400 && !there(); i++) { aim([x, player.eye().y, z]); p.step(1 / 60, { keys: ['KeyW'] }); }
    check(there(), `Could not run to ${[x, y, z]} from ${here()}`);
  }
}
function shootAll(label, seconds = 60) {
  for (let i = 0; i < seconds * 60 && foes().length; i++) {
    const eye = player.eye(), target = foes().filter((e) => game.physics.los(eye, e.chest)).sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos))[0];
    game.weapons.cells = 200;
    if (target) aim(target.chest.toArray());
    p.step(1 / 60, { fire: Boolean(target) && i % 110 < 60 });
  }
  check(!foes().length, `${label}: ${foes().map((e) => [e.type, ...e.pos.toArray().map(Math.round)])}`);
}
/** Plays the scene through, checking every frame that the picture holds nothing of the player and the view comes back. */
function watch(label) {
  const pos = player.pos.clone(), { yaw } = player;
  let cut = 0, last, slowest = Infinity, fastest = 0;
  until(`${label}: the scene never began`, () => game.guide.frame.owns, 6);
  for (let i = 0; i < 60 * 45 && game.guide.frame.owns; i++) {
    p.step();
    const { shot } = game.guide.frame;
    if (!shot) { last = undefined; continue; }
    cut++;
    check(!game.vmScene.visible, `${label}: the gun is in the shot`);
    const { x, y, z } = game.camera.position, now = new V(x, y, z);
    check(game.physics.los(now, new V(shot.at.x, shot.at.y, shot.at.z).lerp(now, 0.12)), `${label}: something blocks the shot at ${now.toArray().map((n) => +n.toFixed(1))}`);
    if (last) { const speed = now.distanceTo(last) * 60; if (speed < 30) { fastest = Math.max(fastest, speed); if (cut > 90) slowest = Math.min(slowest, speed); } }
    last = now;
    if (i % 20 === 0) {
      p.render();
      // Lamp shadows are counted apart: a cut redraws them all at once, behind the blink of black.
      const frame = c.render(), drawn = frame.calls - frame.shadowCalls, triangles = frame.triangles - frame.shadowTriangles;
      peak.calls = Math.max(peak.calls, drawn); peak.triangles = Math.max(peak.triangles, triangles); peak.shadows = Math.max(peak.shadows, frame.shadowCalls);
      check(drawn <= 300 && triangles <= 1_500_000, `${label}: over the render budget: ${drawn} calls, ${triangles} triangles`);
    }
  }
  check(cut > 600, `${label}: the camera never cut away`);
  check(player.pos.distanceTo(pos) < 0.2 && Math.abs(player.yaw - yaw) < 1e-6, `${label}: the player came back somewhere else`);
  p.step(0.6);
  check(game.vmScene.visible && !game.guide.frame.shot && game.guide.frame.dip === 0, `${label}: the picture did not come back`);
  return { slowest: +slowest.toFixed(3), fastest: +fastest.toFixed(2) };
}
const locked = (label) => {
  for (const [id, at, face] of [[J.JACKET_HALL_DOOR, J.DECK_WEST_CHECKPOINT, J.LANE_HALL_ENTRY], [P.HEADER_DOOR, deck(141, -110), deck(146, -110)]]) {
    put(at); aim(face); p.step(0.8, { keys: ['KeyW'] });
    check(door(id).open === 0 && game.zone.id === W.TOWER_HALL, `${label}: ${id} opened`);
  }
};
/** Down into the pit for the card, on foot from its floor. */
function takeCard(label) {
  put(pit(100, -104.6));
  run([pit(91.6, -105.5), pit(89.6, -108.8)]);
  until(`${label}: the card was not picked up`, () => game.cards.has(W.HALL_CARD), 2);
}

// ---- As most players will meet it.
attach();
put([82, W.HALL_FLOOR, -104], 1.3);
p.step(0.5);
for (const e of foes()) kill(e);
p.step(0.2);
check(game.flags.has(P.TOWER_FIRST_CLEAR) && game.objectiveText() === 'Find a way up to the Foundry.', game.objectiveText());
results.camera = watch('First');
said([...scene, needCard], 'The pipe scene');
check(game.objectiveText().startsWith('Get the keycard'), game.objectiveText());
check(game.spark.position.distanceTo(new V(95.5, W.TENDING_DECK - 3, -106)) < 1, 'SPARK did not hold his light over the card');
locked('Before the card');
p.render(); await shot('keycard-door');
put(pit(94, -104)); aim(W.HALL_CARD_POS); p.step(0.3); p.render(); await shot('keycard-pit');
takeCard('First');
const eye = player.eye();
until('No ambush', () => foes().length > 0, 3);
check(foes().length === T.towerKeycard.ambushers && foes().every((e) => !game.physics.los(eye, e.chest)), 'The ambush appeared in plain sight');
check(game.objectiveText() === 'Clear the crawlers in the Tower Hall.', game.objectiveText());
locked('During the ambush');
put(pit(94, -104));
until('The crawlers never reached the pit', () => foes().some((e) => e.pos.y < W.BASIN_FLOOR + 2), 14);
p.render(); await shot('keycard-ambush');
player.god = false; game.playerDied(); p.step(3.4); player.god = true;
check(!player.dead && foes().length === T.towerKeycard.ambushers && game.cards.has(W.HALL_CARD), 'Dying lost the card or the ambush');
put(pit(100, -104.6));
shootAll('The ambush');
until('The exits never opened', () => game.flags.has(W.TOWER_EXITS_OPEN), 2);
until('SPARK never said the doors are open', () => log.at(-1) === opens, 5);
said([...scene, needCard, opens], 'After the ambush');
check(game.objectiveText().startsWith('Turn both valves'), game.objectiveText());
p.step(5);
put(deck(64, -101)); run([J.DECK_WEST_CHECKPOINT, ...J.LANE_ROUTE.slice(0, 4)]);
check(game.zone.id === J.JACKET_LANE, 'The card did not open the south-west door');
put(deck(140, -114)); run([deck(140.9, -110), deck(147, -110)]);
check(game.zone.id === P.HEADER, 'The card did not open the east door');
put(deck(100, -100)); run([deck(100, -88.6)]);
until('The garden door talk never played', () => log.at(-1) === doorTalk[3], 25);
said([...scene, needCard, opens, ...doorTalk], 'At the garden door');
p.step(6); put(deck(100, -100)); run([deck(100, -88.6)]); p.step(3);
check(log.length === 11, 'The garden door talk played twice');

// ---- The card first, with the fight still on.
await fresh();
takeCard('Early');
until('No early ambush', () => foes().length === 3 + T.towerKeycard.ambushers, 3);
locked('Early card');
put(deck(64, -121));
for (const e of foes()) kill(e);
watch('Early');
until('Early: SPARK never said the doors are open', () => log.at(-1) === opens, 6);
said([...scene, opens], 'Early card');
check(game.flags.has(W.TOWER_EXITS_OPEN), 'Early: the exits stayed shut');

// ---- Killed in the scene, then skipped, then the card ignored.
await fresh();
put([120, W.HALL_FLOOR, -114]);
for (const e of foes()) kill(e);
until('No scene to die in', () => game.guide.frame.shot, 6);
player.god = false; game.playerDied(); p.step(3.4); player.god = true;
check(!game.flags.has(W.PIPE_BRIEFED) && game.vmScene.visible, 'Dying used the scene up');
until('The scene did not come back', () => game.guide.frame.shot, 6);
until('The scene could not be skipped', () => !game.guide.frame.owns, 3, { keys: ['Space'] });
p.step(0.5);
check(game.flags.has(W.PIPE_BRIEFED) && game.objectiveText().startsWith('Get the keycard'), 'A skip lost the goal');
check(game.spark.position.distanceTo(new V(95.5, W.TENDING_DECK - 3, -106)) < 1, 'A skip lost SPARK\'s light on the card');
const marker = () => document.getElementById('objective').style.display === 'block';
check(!marker(), 'The card was marked at once');
p.step(T.towerKeycard.markerAfter + 1);
check(marker(), 'The card never got its marker');
takeCard('Late');
check(!marker(), 'The marker outlived the card');
detach();
return { results, peak };
