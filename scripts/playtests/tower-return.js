// The return fight: staged out of sight, entered from each deck door, fought on every level, died in, won.
// npm run playtest -- hydroponics --hud --timeout 900 --run scripts/playtests/tower-return.js
const L = '/src/levels/hydroponics/';
const W = await import(L + 'tower-layout.ts'), J = await import(L + 'jacket-layout.ts'), P = await import(L + 'pump-layout.ts');
const C = await import(L + 'coil-layout.ts'), R = await import(L + 'ring-valves.ts');
const { towerNavigation } = await import(L + 'tower-navigation.ts');
const { HALL_EXITS } = await import(L + 'tower-return.ts'), { NURSERY_CLEAR } = await import(L + 'nursery.ts');

const check = (ok, message) => { if (!ok) throw new Error(message); };
const deck = (x, z) => [x, W.TENDING_DECK, z], floor = (x, z) => [x, W.HALL_FLOOR, z], ice = (x, z) => [x, W.BASIN_ICE, z];
const lines = {
  halcyon: 'There is no rest for you up there, Engineer.',
  spark: "Pipe's empty. Door's open. Inside, quick, before the heat gets out.",
  both: "That's both. Back to the tower hall.",
};
let game, player, log, hurt, navigate, detach = () => {};
const peak = { calls: 0, triangles: 0 };
function attach() {
  detach();
  game = c.game; player = game.player; log = []; hurt = 0;
  const { logLine } = game.hud, { damage } = player;
  game.hud.logLine = function (who, text) { if (Object.values(lines).includes(text)) log.push(text); logLine.call(this, who, text); };
  detach = () => { game.hud.logLine = logLine; };
  player.god = true;
  player.damage = function (amount, from) { hurt += amount; damage.call(this, amount, from); };
  const { start } = game.dialogue.sink;
  game.dialogue.sink.start = (line) => { start(line); return false; };
}
const here = () => player.pos.toArray().map((n) => +n.toFixed(1));
const door = (id) => game.doors.find(({ def }) => def.id === id);
const exits = () => HALL_EXITS.map(door);
const inHall = (e) => e.home.x > 60 && e.home.x < 144 && e.home.z < -86;
const foes = () => game.enemies.filter((e) => !e.dead && inHall(e));
const kill = (e) => game.killEnemy(e, { amount: 999, kind: 'blast', point: e.chest.clone(), dir: new V(0, 1, 0) });
function aim([x, y, z]) {
  const eye = player.eye();
  player.yaw = Math.atan2(eye.x - x, eye.z - z);
  player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
}
function sample() {
  p.render();
  // The budget is for the picture. Lamp shadows refresh in turn and are counted apart.
  const frame = c.render(), calls = frame.calls - frame.shadowCalls, triangles = frame.triangles - frame.shadowTriangles;
  peak.calls = Math.max(peak.calls, calls);
  peak.triangles = Math.max(peak.triangles, triangles);
  check(calls <= 300 && triangles <= 1_500_000, `Over the render budget at ${here()}: ${calls} calls, ${triangles} triangles`);
}
function target(range) {
  const eye = player.eye();
  return foes().filter((e) => e.alerted && e.chest.distanceTo(eye) < range && game.physics.los(eye, e.chest))
    .sort((a, b) => a.chest.distanceToSquared(eye) - b.chest.distanceToSquared(eye))[0];
}
const near = () => foes().filter((e) => e.pos.distanceTo(player.pos) < 5)
  .map((e) => `${e.type} ${e.mode ?? ''} ${e.alerted ? 'alerted' : 'waiting'} hp ${Math.round(e.hp)} at ${e.pos.toArray().map((n) => +n.toFixed(1))}`).join('; ') || 'nothing near';
/** Run through the points at full speed. `shooting` fires on the move at whatever is close, as a player circling would. */
let tick = 0;
function run(points, { shooting = false, stop = () => false, look = false } = {}) {
  for (const [x, y, z] of points) {
    const arrived = () => Math.hypot(player.pos.x - x, player.pos.z - z) < 0.6 && Math.abs(player.pos.y - y) < 0.8;
    let heading = [x, z];
    for (let i = 0; i < (shooting ? 3000 : 400) && !arrived(); i++) {
      if (stop()) return;
      const enemy = shooting ? target(26) : null;
      tick++;
      if (look && tick % 12 === 0) sample();
      // Bursts of fire between runs, and nothing but fire at a robot in the way.
      if (enemy && game.weapons.heat < 0.9 && (tick % 110 < 55 || enemy.pos.distanceTo(player.pos) < 2.5)) {
        game.weapons.cells = 200;
        aim(enemy.chest.addScaledVector(enemy.vel, enemy.chest.distanceTo(player.eye()) / 90).toArray());
        p.step(1 / 60, { fire: true });
        continue;
      }
      // In a fight a knock can put the player on another level. The robots' own routes lead back.
      const way = shooting && i % 6 < 2 ? navigate(player.pos, new V(x, y, z)) : null;
      if (way) heading = [way.x, way.z];
      const [hx, hz] = shooting ? heading : [x, z];
      aim([hx, player.eye().y, hz]);
      p.step(1 / 60, { keys: ['KeyW'] });
    }
    check(arrived(), `Could not run to ${[x, y, z]} from ${here()}: ${near()}`);
  }
}
/** Over the bridge rail and down to the rink. */
function leap(x, z) {
  aim([x, player.eye().y, z]);
  for (let i = 0; i < 160 && player.pos.y > W.BASIN_ICE + 0.4; i++) p.step(1 / 60, { keys: i < 6 ? ['KeyW', 'Space'] : ['KeyW'] });
  check(player.pos.y < W.BASIN_ICE + 0.5, `The bridge rail stopped the drop at ${here()}`);
}
function prepare() {
  attach();
  for (const e of game.enemies.filter(inHall)) kill(e);
  game.emit(NURSERY_CLEAR); // its shutter is the third way out
  player.teleport(new V(...deck(100, -130)), 0);
  p.step(0.2);
  game.flags.add(W.PIPE_BRIEFED); // tower-keycard.js plays the scene
  player.teleport(new V(...W.HALL_CARD_POS), 0); p.step(2.5);
  for (const e of foes()) kill(e);
  player.teleport(new V(...deck(100, -130)), 0); p.step(1.6);
  check(game.flags.has(W.TOWER_EXITS_OPEN), 'The card did not open the hall');
  check(game.flags.has(P.TOWER_FIRST_CLEAR) && door(W.GARDEN_DOOR).open === 0, 'The first visit did not clear, or left the garden door open');
  check(game.level.iceFloors.length === 0, 'The return was staged before the valves');
}
/** Both valves turned, from the far side of whichever was last. */
function valves(room, point) {
  player.teleport(new V(...point), 0); p.step(0.3);
  check(game.zone.id === room, `Expected ${room}, got ${game.zone.id}`);
  game.flags.add(R.SUPPLY_SHUT); p.step(0.2);
  check(game.level.iceFloors.length === 0, 'One valve must not stage the return');
  game.flags.add(R.DRAIN_OPEN); p.step(0.2);
  check(game.level.iceFloors.length === 1 && game.scene.getObjectByName('tower-hall frozen basin').visible, 'The basin was not frozen before the player came back');
  check(game.scene.getObjectByName('Running return channel').visible, 'The water was not running before the player came back');
  check(foes().length === 12 && foes().every((e) => !e.alerted), `Expected twelve waiting robots: ${foes().length}`);
}
const unseen = (from) => foes().every((e) => !game.physics.los(from, e.chest));
function respawn(point, label) {
  player.god = false;
  game.playerDied(); p.step(3.4);
  check(!player.dead && player.pos.distanceTo(new V(...point)) < 0.5, `${label}: died and came back at ${here()}`);
  player.god = true;
  game.restartCheckpoint(); p.step(0.05);
  check(player.pos.distanceTo(new V(...point)) < 0.4, `${label}: Restart Checkpoint put the player at ${here()}`);
}
function locked(label) {
  check(exits().every((d) => game.sealed.has(d.def.id)), `${label}: an exit was left open`);
  p.step(0.6);
  check(exits().every((d) => d.open === 0), `${label}: the exits did not shut together`);
}
const loop = [
  [deck(100, -112)], 'leap', [ice(91.4, -103.5), ice(88.75, -103), [88.75, W.HALL_FLOOR, -117], floor(80, -117), floor(76, -113.5), deck(66, -106), deck(64, -109), deck(64, -121), deck(72.5, -129), deck(94, -135), deck(100, -134)],
  [deck(100, -100)], 'leapEast', [ice(108.6, -110), ice(111.25, -110), [111.25, W.HALL_FLOOR, -97], floor(111.25, -92.2), floor(120, -103), floor(120, -114), floor(128.45, -116.2), floor(131, -113.5), deck(138, -106), deck(139.4, -105), deck(140, -114), deck(134, -126), deck(121, -135), deck(100, -134)],
];
/** Circle bridge, rink, floor, stairs and deck, shooting on the move, until the hall is clear. */
function fight(way) {
  navigate = towerNavigation(game, true);
  run(way, { shooting: true, look: true });
  for (let round = 0; round < 8 && !game.flags.has(W.TOWER_RETURN_CLEAR); round++) {
    for (const leg of loop) {
      if (game.flags.has(W.TOWER_RETURN_CLEAR)) break;
      if (leg === 'leap') leap(95.4, player.pos.z + 5);
      else if (leg === 'leapEast') leap(104.6, player.pos.z - 5);
      else run(leg, { shooting: true, look: true, stop: () => game.flags.has(W.TOWER_RETURN_CLEAR) });
    }
  }
  check(game.flags.has(W.TOWER_RETURN_CLEAR), `The fight did not end: ${JSON.stringify(foes().map((e) => [e.type, e.pos.toArray().map(Math.round), e.alerted, e.hold, Math.round(e.hp)]))}`);
}
function won() {
  for (let i = 0; i < 60 && !(door(W.GARDEN_DOOR).open > 0.99); i++) p.step(0.25);
  check(log.filter((t) => t === lines.spark).length === 1, `SPARK's line played ${log.filter((t) => t === lines.spark).length} times`);
  check(door(W.GARDEN_DOOR).open > 0.99, 'SPARK did not open the garden door');
  // The shutter stands open. The deck doors answer to the card.
  check(exits().every((d) => game.doorAllowed(d) && (d.def.card || d.open > 0.99)), 'The hall did not open again');
  check(!game.scene.getObjectByName('Irrigation sight gauge liquid').visible && !game.scene.getObjectByName('Running return channel').visible, 'The main still shows water');
  check(!game.level.sounds.some(({ kind, pos }) => kind === 'trickle' && pos[2] < -83), 'Water still runs in the hall');
}
const results = [];

// ---- In by the header stair.
prepare();
valves(P.PUMP_HALL, [173.1, W.HALL_FLOOR, -68.6]);
for (const x of [150, 147, 144.6]) check(unseen(new V(x, W.TENDING_DECK + 1.62, -110)), `A waiting robot can be shot from the header at x ${x}`);
player.teleport(new V(...deck(150, -110)), Math.PI / 2); p.step(1);
p.render(); await shot('tower-return-header');
run([deck(140.9, -110)]);
check(!game.sealed.size && foes().every((e) => !e.alerted), 'The fight started before the player was well inside');
p.render(); await shot('tower-return-reveal');
respawn(J.DECK_EAST_CHECKPOINT, 'On the deck before the fight');
check(!game.sealed.size && foes().length === 12, 'Dying on the doorstep changed the fight');
run([deck(140, -114), deck(134, -126)], { stop: () => game.sealed.size > 0 });
locked('From the east');
check(game.objectiveText() === 'Clear the Tower Hall.', game.objectiveText());
p.step(1);
check(log.includes(lines.halcyon), 'HALCYON did not speak as the doors shut');
p.render(); await shot('tower-return-lock');
// A dash that beats the bulkhead still ends inside.
player.teleport(new V(...deck(146, -110)), 0); p.step(0.1);
check(player.pos.x < 143 && game.zone.id === W.TOWER_HALL, 'The player was shut out of the fight');
kill(foes()[0]);
respawn(W.RETURN_CHECKPOINT, 'During the fight');
check(exits().every((d) => d.open === 0 && game.sealed.has(d.def.id)), 'The doors opened on a restart');
check(foes().length === 11 && foes().every((e) => !e.alerted || e.pos.distanceTo(player.pos) > 6), 'A restart put back a dead robot, or left one on the checkpoint');
hurt = 0;
const t0 = game.time.now;
fight([deck(100, -134)]);
results.push({ entry: 'east', seconds: Math.round(game.time.now - t0), hurt: Math.round(hurt) });
won();
run([deck(100, -134), deck(100, -100), deck(100, -87)], { shooting: true });
p.render(); await shot('tower-return-hatch');
run([[100, W.GARDEN_PORTAL.sill, -83.6], deck(100, -80.6)]);
check(game.zone.id === W.GARDEN_AIRLOCK.zone, 'The garden airlock has no zone of its own');
check(game.objectiveText() === 'Go through into the garden.', game.objectiveText());
run([deck(100, -87)]);
respawn(W.GARDEN_STEP, 'After the fight');
check(!game.sealed.size && door(W.GARDEN_DOOR).open > 0.99 && foes().length === 0, 'A restart undid the win');
check(!log.includes(lines.both), 'SPARK sent the player back to a hall they were already in');

// ---- In by the Jacket Lane, shooting first.
check(await c.load('hydroponics'), 'Could not reload Hydroponics');
prepare();
valves(C.COIL_VAULT, C.DRAIN_APPROACH);
const gantry = J.LANE_ROUTE.slice(0, 4);
for (const [x, y, z] of gantry) check(unseen(new V(x, y + 1.62, z)), `A waiting robot can be shot from the gantry at ${[x, z]}`);
player.teleport(new V(...gantry[3]), 0); p.step(0.6);
run([...gantry.slice(0, 3).reverse(), deck(66.6, -93.2)]);
check(!game.sealed.size, 'The west door shut on the player');
p.render(); await shot('tower-return-west');
// They are 40 to 60 m off and zigzag: take the nearest, lead it, and allow for misses.
for (let i = 0; i < 3000 && !game.sealed.size; i++) {
  const eye = player.eye(), away = (e) => e.chest.distanceTo(eye), seen = foes().filter((e) => game.physics.los(eye, e.chest)).sort((a, b) => away(a) - away(b))[0];
  if (seen) aim(seen.chest.addScaledVector(seen.vel, seen.chest.distanceTo(eye) / 90).toArray());
  game.weapons.cells = 200;
  p.step(1 / 60, { fire: Boolean(seen) });
}
check(player.pos.z > -94, 'The player moved');
check(game.sealed.size, 'No shot from the doorstep landed in 50 s');
locked('A shot from the doorstep');
hurt = 0;
const t1 = game.time.now;
fight([deck(64, -98), deck(64, -121), deck(72.5, -129), deck(94, -135), deck(100, -134)]);
results.push({ entry: 'west', seconds: Math.round(game.time.now - t1), hurt: Math.round(hurt) });
won();
run([deck(64, -121), deck(64, -98), deck(66.6, -92.4)], { shooting: true });
run(J.LANE_ROUTE.slice(0, 6));
check(game.zone.id === J.JACKET_LANE && game.objectiveText() === 'The garden door is open. Cross the bridge in the Tower Hall.', game.objectiveText());
detach();
return { results, peak };
