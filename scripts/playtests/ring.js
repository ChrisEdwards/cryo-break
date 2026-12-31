// The whole ring, run through its real doors, fights and valves, once each way, ending in the return fight. Then the archive,
// deaths and restarts.
// npm run playtest -- hydroponics --hud --timeout 900 --run scripts/playtests/ring.js
const L = '/src/levels/hydroponics/';
const J = await import(L + 'jacket-layout.ts'), A = await import(L + 'archive-layout.ts');
const C = await import(L + 'coil-layout.ts'), G = await import(L + 'gallery-layout.ts'), P = await import(L + 'pump-layout.ts');
const W = await import(L + 'tower-layout.ts'), R = await import(L + 'ring-valves.ts');
const { audio } = await import('/src/audio/index.ts');

const check = (ok, message) => { if (!ok) throw new Error(message); };
const deck = (x, z) => [x, W.TENDING_DECK, z], rim = (x, z) => [x, P.PUMP_FLOOR, z], shelf = (x, z) => [x, P.SHELF_FLOOR, z];
const lines = {
  pipe: 'See that pipe? It goes straight up to the Foundry.', card: "But the doors need a keycard. There's one down there.",
  opens: 'That card opens both doors. Either way gets you to the valves.',
  drain: "There's the drain valve. Bottom of the pit.", supply: "There's the supply valve. Middle of the ice.",
  eels: "That's not water. Something's in the pipes.", pumpNext: 'One down. Pump hall next.', coilNext: 'One down. Coil vault next.',
  count: 'Fourteen seventy-two.', both: "That's both. Back to the tower hall.",
  up: "That's both. Don't go back, go up. Top door's a shortcut to the tower hall.",
  locked: 'There is no rest for you up there, Engineer.', won: "Pipe's empty. Door's open. Inside, quick, before the heat gets out.",
};
const westToEast = [deck(65.3, -95.2), deck(64, -98), deck(64, -121), deck(72.5, -129), deck(94, -135), deck(121, -135), deck(134, -126),
  deck(140, -114), deck(140.9, -110)];
const header = [deck(146, -110), deck(166.8, -110), deck(170, -109), deck(170, -97)];
const coilToPump = [G.COIL_GALLERY_CHECKPOINT, [90, 11.8, -20.5], ...G.GALLERY_ROUTES[0].slice().reverse(), [127.4, 11.8, -30.1], [133.1, 11.8, -36.1],
  [136, 11.8, -43.2], G.PUMP_GALLERY_CHECKPOINT, P.LOWER_CHECKPOINT];
const lowerToValve = [shelf(165, -48), shelf(166, -45.5), shelf(168, -45.5), rim(178, -45.5), rim(179.2, -49), rim(174, -55), rim(172.6, -61.5), rim(170, -66.5), rim(170.6, -69.4), rim(173.1, -68.9)];
const valveToHeader = [rim(168.5, -66.3), rim(169.5, -75), rim(169.5, -80), deck(169.5, -93.5), deck(170, -97)];

let game, player, log, water, detach = () => {};
function attach() {
  detach();
  game = c.game; player = game.player; log = []; water = [];
  const logLine = game.hud.logLine;
  game.hud.logLine = function (who, text) { if (Object.values(lines).includes(text)) log.push(text); logLine.call(this, who, text); };
  detach = () => { game.hud.logLine = logLine; }; // the HUD outlives a level reload
  player.god = true;
  // Steps outrun the real clock, so a playing clip would hold each line far too long. Time lines by their length.
  const start = game.dialogue.sink.start;
  game.dialogue.sink.start = (line) => { start(line); return false; };
}
const play = audio.play;
audio.play = function (name, opts) {
  if (name === 'pipe_gurgle' && game.zone?.id === J.JACKET_LANE) water.push(opts.pos.clone());
  return play.call(this, name, opts);
};
const here = () => player.pos.toArray().map((n) => +n.toFixed(1));
const near = (point, r = 0.3) => game.checkpoint.pos.distanceTo(new V(...point)) < r;
function aim([x, y, z]) {
  const eye = player.eye();
  player.yaw = Math.atan2(eye.x - x, eye.z - z);
  player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
}
/** Wait for a line, as a player who stops to listen would. */
const hear = (key, seconds = 12) => { for (let i = 0; i < seconds * 4 && !log.includes(lines[key]); i++) p.step(0.25); check(log.includes(lines[key]), `Never heard "${lines[key]}"`); };
/** Shoot what can be seen. Returns whether anything could. */
function shoot(range = 40) {
  const eye = player.eye();
  const target = game.enemies.filter((e) => !e.dead && !e.suspended && e.alerted && e.chest.distanceTo(eye) < range && game.physics.los(eye, e.chest))
    .sort((a, b) => a.chest.distanceToSquared(eye) - b.chest.distanceToSquared(eye))[0];
  if (!target) return false;
  game.weapons.cells = 200;
  aim(target.chest.toArray());
  p.step(1 / 60, { fire: true });
  return true;
}
/** Run through the points, fighting whatever turns up on the way. */
function run(points, { fight = true, stop = () => false } = {}) {
  for (const [x, y, z] of points) {
    const arrived = () => Math.hypot(player.pos.x - x, player.pos.z - z) < 0.6 && Math.abs(player.pos.y - y) < 0.8;
    let still = 0, tries = 0, best = Infinity;
    for (let i = 0, walked = 0; walked < 500 && !arrived(); i++) {
      if (stop()) return;
      if (game.guide.frame.owns) { p.step(0.1); check(i < 3000, 'A guided moment never ended'); continue; }
      if (fight && i % 3 === 0 && shoot(14)) continue;
      aim([x, player.eye().y, z]);
      p.step(1 / 60, { keys: ['KeyW'] });
      walked++;
      // A fight can end anywhere, the far side of a machine included: step round it, right and left by turns, further each time.
      const left = Math.hypot(player.pos.x - x, player.pos.z - z);
      if (left < best - 0.05) { best = left; still = 0; } else still++;
      if (still > 20) { p.step(0.15 * ++tries, { keys: [tries % 2 ? 'KeyD' : 'KeyA'] }); still = 0; best = Infinity; }
    }
    check(arrived(), `Could not run to ${[x, y, z]} from ${here()} in ${game.zone?.id}`);
  }
}
function clear(flag, perches) {
  for (let round = 0; round < 6 && !game.flags.has(flag); round++) {
    for (const perch of perches) {
      run([perch]);
      for (let idle = 0; idle < 150 && !game.flags.has(flag);) idle = shoot() ? 0 : (p.step(), idle + 1);
      if (game.flags.has(flag)) return;
    }
  }
  check(game.flags.has(flag), `Could not finish the fight: ${JSON.stringify(game.enemies.filter((e) => !e.dead && e.alerted).map((e) => [e.type, e.pos.toArray().map(Math.round)]))}`);
}
function turn(wheel, flag) {
  aim(wheel);
  for (let i = 0; i < 4 && !game.flags.has(flag); i++) { p.step(1.5, { keys: ['KeyE'] }); aim(wheel); }
  check(game.flags.has(flag), `The valve did not turn from ${here()}`);
}
function tower() {
  const door = game.doors.find(({ def }) => def.id === J.JACKET_HALL_DOOR);
  p.pose(J.DECK_WEST_CHECKPOINT, J.LANE_HALL_ENTRY);
  aim(deck(67, -88)); p.step(1.2, { keys: ['KeyW'] });
  check(door.open === 0 && player.pos.z < -90.9, 'The south-west door must hold until the hall is clear');
  const sweep = () => { for (const e of [...game.enemies]) if (!e.dead && e.home.z < -86 && e.home.x > 60 && e.home.x < 144) game.killEnemy(e, { amount: 999, kind: 'blast', point: e.chest.clone(), dir: new V(0, 1, 0) }); };
  sweep();
  // tower-keycard.js plays this part properly: the pipe, the card, its ambush.
  hear('card', 40);
  for (let i = 0; i < 60 && game.guide.frame.owns; i++) p.step(0.1);
  player.teleport(new V(...W.HALL_CARD_POS), 0);
  p.step(2.5); sweep();
  player.teleport(new V(...deck(64, -110)), 0);
  hear('opens'); p.step(4);
  check(game.flags.has(W.TOWER_EXITS_OPEN) && game.doorAllowed(door), 'The card did not unlock the south-west door');
}
function die(point, label) {
  player.god = false;
  game.playerDied(); p.step(3.4);
  check(!player.dead && player.pos.distanceTo(new V(...point)) < 0.4, `${label}: died and came back at ${here()}`);
  player.god = true;
  game.restartCheckpoint(); p.step(0.4);
  check(player.pos.distanceTo(new V(...point)) < 0.4, `${label}: Restart Checkpoint put the player at ${here()}`);
}

const valveCoil = () => {
  run(C.DRAIN_PATH.slice(1));
  turn(C.DRAIN_WHEEL, R.DRAIN_OPEN);
  // Down the climb and back, so the perches are always joined by a ramp.
  clear(C.COIL_FIGHT_CLEAR, [C.DRAIN_APPROACH, ...C.DRAIN_PATH.slice(1, -1).reverse(), ...C.COIL_CLIMB.slice(0, 12)]);
  p.step(4);
  // Leaves the player at the low door, whichever perch the fight ended on.
  if (player.pos.y < C.COIL_LOW_CHECKPOINT[1] - 1) run([...C.DRAIN_PATH].reverse());
  else run(C.COIL_CLIMB.slice(0, 1 + C.COIL_CLIMB.reduce((best, q, i) => (player.pos.distanceTo(new V(...q)) < player.pos.distanceTo(new V(...C.COIL_CLIMB[best])) ? i : best), 0)).reverse());
};
const valvePump = () => {
  turn(P.VALVE, R.SUPPLY_SHUT);
  clear(R.PUMP_FIGHT_CLEAR, [rim(173.1, -68.9), rim(170.5, -75.5), rim(170.6, -69.4), rim(170, -66.5), rim(172.6, -61.5), rim(174, -55)]);
  p.step(4);
};
/** The return fight, from just inside either deck door. It ends with the hall open and the garden hatch up. */
const north = [deck(94, -135), deck(100, -134)];
function returnFight(way) {
  run(way, { stop: () => game.sealed.size === 3 });
  check(game.sealed.size === 3, 'The hall did not lock');
  player.teleport(new V(...deck(100, -134)), 0); // the knocks of a live fight can put a blind runner off the deck
  clear(W.TOWER_RETURN_CLEAR, [deck(100, -134), deck(100, -122), deck(100, -110), deck(100, -98), deck(100, -122)]);
  hear('won');
  p.step(5);
  check(game.sealed.size === 0 && game.doors.find(({ def }) => def.id === W.GARDEN_DOOR).open > 0.99, 'Winning did not open the hall and the garden');
  check(flowing() === 0, 'The drain line still runs with the main empty');
  p.step(6);
}
const flowing = () => game.level.sounds.filter(({ kind }) => kind === 'pipe_run').length;
const marker = () => { const o = document.getElementById('objective'); return o.style.display === 'block' ? o.querySelector('.ol').textContent : null; };
const results = [];

// ---- Coil Vault first: out of the south-west door and round the ring from the end nobody could enter before.
attach(); tower();
run([J.DECK_WEST_CHECKPOINT, ...J.LANE_ROUTE.slice(0, 5)]);
check(near(J.LANE_HALL_CHECKPOINT), `The lane did not take a checkpoint at its hall end: ${game.checkpoint.pos.toArray()}`);
check(game.objectiveText() === 'Follow the lane to the drain valve in the Coil Vault.', game.objectiveText());
run(J.LANE_ROUTE.slice(5, 13));
check(water.length === 0, 'Water ran in the lane before a valve was turned');
run([...J.LANE_ROUTE.slice(13), C.COIL_HIGH_CHECKPOINT]);
check(near(C.COIL_HIGH_CHECKPOINT), 'The vault did not take its upper checkpoint from the real lane');
p.step(0.2);
await shot('ring-coil-from-lane');
hear('drain', 8);
run(C.COIL_CLIMB.slice(0, 14).reverse());
check(flowing() === 0, 'The drain line ran before the drain was opened');
valveCoil();
// Back up for a listen: with the supply still open the line runs full and steady, and nothing gurgles.
run([...C.COIL_CLIMB, C.JACKET_ENTRY, ...J.LANE_ROUTE.slice(9, 14).reverse()]);
p.step(5);
check(flowing() > 6 && water.length === 0, 'The fed drain line is not running steadily');
run([...J.LANE_ROUTE.slice(9, 14), C.JACKET_ENTRY, ...C.COIL_CLIMB.slice(11).reverse()]);
run([...C.COIL_CLIMB.slice(0, 11).reverse(), G.COIL_ENTRY, ...coilToPump.slice(0, 3)]);
check(near(G.COIL_GALLERY_CHECKPOINT), 'The gallery took the wrong checkpoint');
clear(G.GALLERY_FIGHT_CLEAR, [coilToPump[2], coilToPump[3], coilToPump[4]]);
run(coilToPump.slice(3));
check(near(P.LOWER_CHECKPOINT) && log.includes(lines.count), 'The gallery count or the lower Pump Hall checkpoint was lost');
run(lowerToValve);
valvePump();
hear('both');
check(log.at(-1) === lines.both, `The second valve was not announced: ${JSON.stringify(log)}`);
check(marker()?.startsWith('TOWER HALL'), `No marker on the Pump Hall's upper door: ${marker()}`);
aim(deck(170, -100)); p.step(0.1); await shot('ring-pump-marker');
run(valveToHeader);
run([deck(170, -104)]);
check(marker() === null, `The marker outlived the header stair's door: ${marker()}`);
check(near(deck(169, -108.4)), 'The header stair took its far checkpoint on the way back');
run([...header.slice(0, 3).reverse(), ...westToEast.slice(7).reverse()]);
check(near(J.DECK_EAST_CHECKPOINT), `The hall did not take its east deck checkpoint: ${game.checkpoint.pos.toArray()}`);
die(J.DECK_EAST_CHECKPOINT, 'East deck');
check(game.objectiveText() === 'Both valves are turned. Cross the bridge to the garden door.', game.objectiveText());
returnFight([deck(140, -114), deck(134, -126)]);
results.push({ order: 'coils first', lines: log.length });

// Round the deck to the lane again: dry now, and the archive still open.
run([...north].reverse());
run(westToEast.slice(0, 5).reverse());
water.length = 0;
run(J.LANE_ROUTE.slice(0, 10));
check(water.length === 0, 'Water ran in the lane after the main emptied');
run([A.ARCHIVE_LOOP[0], ...A.ARCHIVE_LOOP.slice(1, 4)]);
check(game.zone.id === A.ARCHIVE && near(A.ARCHIVE_CHECKPOINT), 'The archive did not take a checkpoint');
/** Jump toward a point, steering all the way. */
function jump(point) {
  const [x, y, z] = point;
  for (let i = 0; i < 150 && !(Math.hypot(player.pos.x - x, player.pos.z - z) < 0.5 && Math.abs(player.pos.y - y) < 0.2 && player.grounded); i++) {
    aim([x, player.eye().y, z]);
    p.step(1 / 60, { keys: i < 4 || (i > 30 && i % 30 < 3) ? ['KeyW', 'Space'] : ['KeyW'] });
  }
  check(Math.abs(player.pos.y - y) < 0.2, `Could not climb to ${point} from ${here()}`);
}
const K = A.ARCHIVE_CLIMB, secret = A.ARCHIVE_SECRET.slice(7);
run([K.foot]); check(!game.stats.secrets.has(secret), 'The secret counted from the floor');
jump(K.drawers); jump(K.south); jump(K.west);
run([K.edge]); aim(K.landing); p.step(); await shot('ring-archive-gap');
jump(K.landing); run([K.turn]);
check(!game.stats.secrets.has(secret), 'The secret counted before the nook');
run([[K.nest[0], K.nest[1] - 0.3, K.nest[2]]]);
check(game.stats.secrets.has(secret) && game.stats.secrets.size === 1 && player.shield > 0, 'The nook did not pay out once');
// What the level placed. A robot's drop goes by itself after 30 s.
const placed = () => game.pickups.filter(({ drop }) => !drop).length, left = placed();
die(A.ARCHIVE_CHECKPOINT, 'Archive');
check(game.stats.secrets.size === 1 && placed() === left, 'A restart lost the secret or restocked the archive');
run([...A.ARCHIVE_LOOP.slice(-3)]);
run(J.LANE_ROUTE.slice(0, 9).reverse());
run([J.DECK_WEST_CHECKPOINT]);
check(near(J.DECK_WEST_CHECKPOINT), 'The hall did not take its west deck checkpoint');
die(J.DECK_WEST_CHECKPOINT, 'West deck');
const said = (order) => check(JSON.stringify(log) === JSON.stringify(order.map((k) => lines[k])), `Wrong lines or order: ${log.map((t) => Object.keys(lines).find((k) => lines[k] === t)).join(' ')}`);
said(['pipe', 'card', 'opens', 'drain', 'pumpNext', 'count', 'supply', 'eels', 'both', 'locked', 'won']);

// ---- Pump Hall first, coming home through the lane.
check(await c.load('hydroponics'), 'Could not reload Hydroponics');
attach(); tower();
run([...westToEast, ...header]);
hear('supply');
run([deck(169.5, -93.5), rim(169.5, -80), rim(169.5, -75), rim(170.8, -71), rim(173.1, -68.9)]);
valvePump();
hear('coilNext');
check(log.at(-1) === lines.coilNext, `Wrong line after the first valve: ${JSON.stringify(log)}`);
run([rim(170.6, -69.4), rim(170, -66.5), rim(172.6, -61.5), rim(174, -55), rim(179.2, -49), rim(178, -45.5), shelf(168, -45.5), shelf(166, -45.5), shelf(165, -48), ...coilToPump.slice(6).reverse()]);
clear(G.GALLERY_FIGHT_CLEAR, G.GALLERY_ROUTES[0].slice(0, 3));
run([...coilToPump.slice(0, 6).reverse(), G.COIL_ENTRY, C.COIL_LOW_CHECKPOINT]);
valveCoil();
hear('up');
check(marker()?.startsWith('TOWER HALL'), `No marker on the vault's top door: ${marker()}`);
check(log.at(-1) === lines.up && game.objectiveText().startsWith('Climb to the Jacket Lane'), `Wrong ending in the vault: ${JSON.stringify(log)}`);
run([...C.COIL_CLIMB, C.JACKET_ENTRY, ...J.LANE_ROUTE.slice(9, 14).reverse()]);
check(near(J.LANE_COIL_CHECKPOINT), 'The lane did not take a checkpoint at its vault end');
const loops = flowing();
die(J.LANE_COIL_CHECKPOINT, 'Lane');
check(loops > 6 && flowing() === loops, 'A restart doubled the water');
water.length = 0;
run([...J.LANE_ROUTE.slice(0, 13).reverse(), J.DECK_WEST_CHECKPOINT]);
const toward = water.slice(1).filter((w, i) => w.distanceTo(water[i]) < 7);
check(toward.length > 4 && toward.every((w, i) => i === 0 || w.z < toward[i - 1].z + 6), 'The water did not run toward the hall');
check(water.length > 6 && game.zone.id === W.TOWER_HALL && near(J.DECK_WEST_CHECKPOINT), 'The run home did not end in the hall');
returnFight([deck(64, -98), deck(64, -121)]);
results.push({ order: 'pumps first', waterCues: water.length, lines: log.length });
said(['pipe', 'card', 'opens', 'supply', 'eels', 'coilNext', 'count', 'drain', 'up', 'locked', 'won']);
audio.play = play;
detach();
return { results, loops };
