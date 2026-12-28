// npm run playtest -- hydroponics --run scripts/playtests/pump-hall.js
const { GALLERY_DOOR, GALLERY_OPEN, ICE_MIDDLE, LOWER_CHECKPOINT, PUMP_ICE, PUMP_FLOOR, SHELF_FLOOR, SUPPLY_APPROACH, VALVE } =
  await import('/src/levels/hydroponics/pump-layout.ts');
const { DRAIN_OPEN, SUPPLY_SHUT, PUMP_FIGHT_CLEAR } = await import('/src/levels/hydroponics/ring-valves.ts');
const { COIL_FIGHT_CLEAR } = await import('/src/levels/hydroponics/coil-layout.ts');

const player = g.player;
const requireThat = (value, message) => { if (!value) throw new Error(message); };
/** the hall's robots: rim crawlers, and an Eel out of each pipe */
const crawlers = () => g.enemies.filter((enemy) => !enemy.dead && enemy.home.x > 146);
const positions = () => crawlers().map((enemy) => [enemy.id, enemy.pos.toArray().map((v) => +v.toFixed(1))]);
function aim(x, y, z) {
  const eye = player.eye();
  player.yaw = Math.atan2(eye.x - x, eye.z - z);
  player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
}
function walkTo(...points) {
  for (const [x, y, z] of points) {
    const arrived = () => Math.hypot(player.pos.x - x, player.pos.z - z) < 0.5 && Math.abs(player.pos.y - y) < 0.75;
    for (let i = 0; i < 650 && !arrived(); i++) {
      aim(x, player.eye().y, z);
      p.step(1 / 60, { keys: ['KeyW'] });
    }
    requireThat(arrived(), `Could not walk to ${[x, y, z]} from ${player.pos.toArray()}`);
  }
  p.step(0.16);
}

const door = g.doors.find((d) => d.def.id === GALLERY_DOOR);
p.pose([143.5, SHELF_FLOOR - 0.008, -46], [150, SHELF_FLOOR + 1.5, -46]);
requireThat(g.flags.has(GALLERY_OPEN) && door.open > 0.99, 'The gallery bulkhead should open onto the connected passage');

g.flags.add(DRAIN_OPEN).add(COIL_FIGHT_CLEAR); // Arriving with the Coil Vault already complete.
walkTo(LOWER_CHECKPOINT, [155.5, SHELF_FLOOR, -47], [157.7, SHELF_FLOOR, -50]);
requireThat(g.checkpoint.pos.distanceTo(new V(...LOWER_CHECKPOINT)) < 0.1, 'Reverse arrival did not set the shelf checkpoint');
aim(165.7, PUMP_FLOOR - 0.07, -55.6);
await shot('gallery-under-ice');
walkTo([165, SHELF_FLOOR, -48], [166, SHELF_FLOOR, -45.5], [168, SHELF_FLOOR, -45.5],
  [178, PUMP_FLOOR, -45.5], [179.2, PUMP_FLOOR, -49], [174, PUMP_FLOOR, -55],
  [172.6, PUMP_FLOOR, -61.5], [170, PUMP_FLOOR, -66.5], [170.6, PUMP_FLOOR, -69.4], SUPPLY_APPROACH);
for (let i = 0; i < 480 && !g.flags.has(SUPPLY_SHUT); i++) {
  aim(VALVE[0], VALVE[1] + 0.08, VALVE[2] - 0.24); // the grip walks you in, so keep looking at it
  p.step(1 / 60, { keys: ['KeyE'] });
}
requireThat(g.flags.has(SUPPLY_SHUT), 'The supply valve did not latch with a held E');

g.restartCheckpoint();
player.yaw = Math.PI / 2;
p.step(4);
const ice = g.fracts.find((f) => f.def.id === PUMP_ICE);
requireThat(player.pos.distanceTo(g.checkpoint.pos) < 1.1 && g.flags.has(DRAIN_OPEN) && g.flags.has(SUPPLY_SHUT),
  'Restart during the buildup lost the checkpoint or valve state');
requireThat(!ice.broken, 'The ice broke with nobody there to see it');
// Back turned: the Eel waits at the edge. Come and look, and it sets off.
player.yaw = Math.PI / 2;
p.step(6);
requireThat(!ice.broken, 'The first Eel did not wait for the player');
const lake = [ICE_MIDDLE[0], PUMP_FLOOR, ICE_MIDDLE.at(-1)];
p.pose(SUPPLY_APPROACH, lake);
for (let i = 0; i < 60 * 12 && !ice.broken; i++) { aim(...lake); p.step(1 / 60); }
requireThat(ice.broken, 'The ice did not break under the first Eel after a restart');
await shot('ice-breaks-after-restart');
g.restartCheckpoint();
p.step(1);
requireThat(ice.broken, 'A restart mended the ice');
p.step(12);
requireThat(crawlers().filter((e) => e.type === 'eel').length === 3, 'A restart lost one of the three Eels: ' + JSON.stringify(positions()));

p.pose([165.8, SHELF_FLOOR, -54], [170, PUMP_FLOOR - 0.6, -56]);
p.step(11);
const shelf = crawlers().filter((e) => e.pos.y < SHELF_FLOOR + 1.05).length;
requireThat(shelf > 2, 'Crawlers could not reach the shelf: ' + JSON.stringify(positions()));
await shot('shelf-combat');
p.pose([170, PUMP_FLOOR + 5, -96.8], [170, PUMP_FLOOR + 1.2, -74]);
p.step(17);
const deck = crawlers().filter((e) => e.pos.y > PUMP_FLOOR + 4.4).length;
requireThat(deck > 2, 'Crawlers could not reach the upper landing: ' + JSON.stringify(positions()));

// Robots that took the shelf must leave it to answer a player on the island. Clear them with live weapon input.
p.pose([171, PUMP_FLOOR, -63.5], [170, PUMP_FLOOR + 0.2, -71]);
const before = g.stats.kills, facing = crawlers().length;
const cues = [];
const logLine = g.hud.logLine;
g.hud.logLine = function (who, text) {
  if (text === "That's both. Back to the tower hall.") cues.push(crawlers().length);
  logLine.call(this, who, text);
};
for (let i = 0; i < 1500 && crawlers().length; i++) {
  const eye = player.eye();
  const target = crawlers().filter((e) => g.physics.los(eye, e.chest))
    .sort((a, b) => a.chest.distanceToSquared(eye) - b.chest.distanceToSquared(eye))[0];
  if (target) aim(...target.chest.toArray());
  g.weapons.cells = g.weapons.maxCells; // standing still, nobody picks up more
  p.step(1 / 60, { fire: Boolean(target) });
}
p.step(4);
const weaponKills = g.stats.kills - before;
requireThat(weaponKills === facing && facing >= 4, 'The fight could not clear from the island: ' + JSON.stringify(positions()));
requireThat(g.flags.has(PUMP_FIGHT_CLEAR) && g.objectiveText() === 'Return to the Tower Hall.',
  'Drain-first completion did not set the return objective');
requireThat(cues.length === 1 && cues[0] === 0, 'The drain-first return line must play once after the last Pump Hall crawler');
return { shelf, deck, weaponKills };
