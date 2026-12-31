// npm run playtest -- hydroponics --hud --run scripts/playtests/coil-vault.js
const {
  COIL_CLIMB, COIL_FIGHT_CLEAR, COIL_HIGH_CHECKPOINT, COIL_LOW_CHECKPOINT, COIL_PIT, COIL_TOP, COIL_VAULT,
  DRAIN_APPROACH, DRAIN_PATH, DRAIN_WHEEL, DROP_COOLANT, EAST_RECOVERY, JACKET_ENTRY, JACKET_SILL, PIT_HANGER, RACKS, VALVE_LANDING,
} = await import('/src/levels/hydroponics/coil-layout.ts');
const {
  BAY_CRAWLERS, COIL_ENTRY, COIL_GALLERY_CHECKPOINT, COIL_SILL, GALLERY_COUNT_SEEN, GALLERY_FIGHT_CLEAR,
} = await import('/src/levels/hydroponics/gallery-layout.ts');
const { BOTH_VALVES_HEARD, FIRST_VALVE_HEARD } = await import('/src/levels/hydroponics/ring-dialogue.ts');
const { DRAIN_OPEN, PUMP_FIGHT_CLEAR, SUPPLY_SHUT } = await import('/src/levels/hydroponics/ring-valves.ts');

const check = (ok, message) => { if (!ok) throw new Error(message); };
const lines = {
  entry: "There's the drain valve. Bottom of the pit.",
  supplyNext: 'One down. Pump hall next.',
  drainNext: 'One down. Coil vault next.',
  both: "That's both. Don't go back, go up. Top door's a shortcut to the tower hall.",
};
const results = [];
const marker = () => { const o = document.getElementById('objective'); return o.style.display === 'block' ? o.querySelector('.ol').textContent : null; };
for (const fromHigh of [false, true]) {
  if (fromHigh) check(await c.load('hydroponics'), 'Could not reload Hydroponics');
  const game = c.game, player = game.player;
  const log = [];
  const logLine = game.hud.logLine;
  game.hud.logLine = function (who, text) {
    if (Object.values(lines).includes(text)) log.push(text);
    logLine.call(this, who, text);
  };
  player.god = true;
  const roster = RACKS.map(({ hanger: [x, z] }) => game.enemies.find(({ home }) => home.x === x && home.z === z));
  const pitCrawler = roster[PIT_HANGER];
  const live = () => roster.filter((unit) => !unit.dead);
  let peakDraws = 0, peakTriangles = 0;
  function sampleRender() {
    p.render();
    // The budget is for the picture. Lamp shadows refresh in turn and are counted apart.
    const frame = c.render(), calls = frame.calls - frame.shadowCalls, triangles = frame.triangles - frame.shadowTriangles;
    peakDraws = Math.max(peakDraws, calls);
    peakTriangles = Math.max(peakTriangles, triangles);
    check(calls <= 300 && triangles <= 1_500_000, `Over the render budget: ${calls} calls, ${triangles} triangles`);
  }
  const positions = () => JSON.stringify(live().map((unit) => ({
    pos: unit.pos.toArray().map((n) => +n.toFixed(2)), to: unit.chasePoint(unit.pos)?.toArray().map((n) => +n.toFixed(2)),
  })));
  const checkpoint = new V(...(fromHigh ? COIL_HIGH_CHECKPOINT : COIL_LOW_CHECKPOINT));
  const laneDoor = game.doors.find(({ def }) => def.id === JACKET_SILL);
  const galleryDoor = game.doors.find(({ def }) => def.id === COIL_SILL);

  function aim([x, y, z]) {
    const eye = player.eye();
    player.yaw = Math.atan2(eye.x - x, eye.z - z);
    player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
  }
  function walk(points) {
    for (const [x, y, z] of points) {
      const arrived = () => Math.hypot(player.pos.x - x, player.pos.z - z) < 0.47 && Math.abs(player.pos.y - y) < 0.58;
      for (let i = 0; i < 450 && !arrived(); i++) {
        aim([x, player.eye().y, z]);
        p.step(1 / 60, { keys: ['KeyW'] });
      }
      check(arrived(), `Could not walk to ${[x, y, z]} from ${player.pos.toArray()}`);
    }
    p.step(0.12);
  }
  function shootVisible(seconds, targets = roster) {
    for (let i = 0; i < seconds * 60 && targets.some((unit) => !unit.dead); i++) {
      const eye = player.eye();
      const target = targets.filter((e) => !e.dead && !e.suspended && game.physics.los(eye, e.chest))
        .sort((a, b) => a.chest.distanceToSquared(eye) - b.chest.distanceToSquared(eye))[0];
      if (target) aim(target.chest.toArray());
      p.step(1 / 60, { fire: Boolean(target) });
    }
  }

  check(roster.every((unit) => unit?.suspended), 'Three crawlers must cling in the vault from the start');
  if (!fromHigh) {
    game.flags.add(SUPPLY_SHUT);
    game.flags.add(PUMP_FIGHT_CLEAR);
    for (const robot of game.enemies) {
      if (BAY_CRAWLERS.some((home) => robot.home.distanceTo(new V(...home)) < 0.14)) game.removeEnemy(robot);
    }
    game.emit(GALLERY_COUNT_SEEN);
    game.emit(GALLERY_FIGHT_CLEAR);
    p.step(4);
    p.pose(COIL_GALLERY_CHECKPOINT, COIL_ENTRY);
    check(galleryDoor.open > 0.99, 'The gallery-to-vault door stayed shut');
    walk([COIL_ENTRY, COIL_LOW_CHECKPOINT]);
  } else {
    // ring.js arrives through the real Jacket Lane. This starts on the sill.
    p.pose(COIL_HIGH_CHECKPOINT, DRAIN_WHEEL);
    check(laneDoor.open > 0.99, 'The upper bulkhead did not open onto the Jacket Lane');
    aim(DRAIN_WHEEL);
  }

  check(game.zone?.id === COIL_VAULT && game.checkpoint.pos.distanceTo(checkpoint) < 0.1, 'Wrong vault checkpoint');
  p.step(3.1);
  check(roster.every((unit) => unit.suspended && unit.root.position.y > VALVE_LANDING), 'The entry brief lost the hanging reveal');
  check(log.includes(lines.entry), 'No drain entry line');
  aim(fromHigh ? [68.5, 18.1, -19] : [68.5, 17.6, -17.5]);
  p.step();
  sampleRender();
  await shot(fromHigh ? 'coil-live-high-entry' : 'coil-live-low-entry');

  const dropView = [64, VALVE_LANDING, -20.9];
  const climb = fromHigh ? COIL_CLIMB.slice(10).reverse() : COIL_CLIMB.slice(0, 11);
  // Only the one by your door drops on the way in. The water wakes the others.
  const sentries = [roster[fromHigh ? 2 : 0]];
  for (const point of climb) {
    walk([point]);
    shootVisible(0.9, sentries);
  }
  walk([dropView]);
  check(pitCrawler.suspended, 'The pit crawler dropped before a player could reach it');
  const coolant = game.canisters.find(({ pos }) => pos.distanceTo(new V(...DROP_COOLANT).add(new V(0, 0.6, 0))) < 0.1);
  for (let i = 0; i < 66 && !coolant.dead; i++) {
    aim(coolant.pos.toArray());
    p.step(1 / 60, { fire: true });
  }
  check(coolant.dead && pitCrawler.frozen > 0 && !pitCrawler.suspended && !pitCrawler.dead,
    'Shooting the coolant did not freeze and drop the hanging crawler');
  p.step(0.72);
  aim(pitCrawler.chest.toArray());
  p.step();
  sampleRender();
  await shot(fromHigh ? 'coil-frozen-drop-high' : 'coil-frozen-drop-low');
  p.step(0.93);
  check(pitCrawler.pos.y < COIL_PIT + 0.2, `The frozen crawler did not reach the sump floor: ${pitCrawler.pos.toArray()}`);

  // Over the rail alongside the crawler.
  function dropIn() {
    walk([[59.4, VALVE_LANDING, -22.6]]);
    aim([59.4, player.eye().y, -10]);
    for (let i = 0; i < 180 && player.pos.y > COIL_PIT + 0.3; i++) p.step(1 / 60, { keys: player.pos.z > -21.6 && player.pos.y > VALVE_LANDING - 0.3 ? ['KeyW', 'Space'] : ['KeyW'] });
    walk([[59.4, COIL_PIT, -18.9]]);
  }
  if (!fromHigh) {
    // Then take the low recovery ramp out on foot.
    dropIn();
    walk([[59.4, COIL_PIT, -16.3], EAST_RECOVERY.low, EAST_RECOVERY.high,
      [75.4, COIL_LOW_CHECKPOINT[1], -16.3], COIL_LOW_CHECKPOINT]);
    check(player.pos.y > COIL_PIT + 3.8, 'The player could not walk out of the sump');
    // Make the thawed crawler come all the way back onto the entrance deck.
    for (let i = 0; i < 28 && pitCrawler.pos.y < COIL_LOW_CHECKPOINT[1] - 0.1; i++) p.step(1);
    check(pitCrawler.pos.y >= COIL_LOW_CHECKPOINT[1] - 0.1, `The thawed crawler stayed in the sump: ${positions()}`);
    walk(COIL_CLIMB.slice(1, 12));
  }
  check(roster[fromHigh ? 0 : 2].suspended, 'The far crawler must cling on until the water wakes it');
  if (fromHigh) {
    dropIn();
    walk([[59.4, COIL_PIT, -21]]);
  } else walk([...COIL_CLIMB.slice(0, 12)].reverse());
  walk(fromHigh ? DRAIN_PATH.slice(-2) : DRAIN_PATH.slice(1));
  aim([DRAIN_WHEEL[0], DRAIN_WHEEL[1] + 0.08, DRAIN_WHEEL[2] - 0.24]);
  p.step(1.8, { keys: ['KeyE'] });
  check(!game.flags.has(DRAIN_OPEN), 'The drain latched before a full hold');
  p.step(1.1, { keys: ['KeyE'] });
  check(game.flags.has(DRAIN_OPEN), 'A full hold did not latch the drain');
  p.step(1.35);
  check(!game.flags.has(COIL_FIGHT_CLEAR) && !log.includes(lines.both) && !log.includes(lines.supplyNext),
    'SPARK advanced the objective over the fight');
  const water = () => game.level.sounds.filter(({ kind, pos, water }) =>
    kind === 'pipe_water' && Math.abs(pos[0] - DRAIN_WHEEL[0]) < 0.01 && water.rush > 0);
  check(water().length === 1, 'The valve did not start a single positional runoff emitter');

  p.step(1 / 60, { keys: ['Digit2'] });
  // Up and out: fight at the valve, then up the ramp and along the catwalk.
  await shot(fromHigh ? 'coil-water-high' : 'coil-water-low');
  shootVisible(4);
  for (const point of DRAIN_PATH.slice(0, -1).reverse()) { walk([point]); shootVisible(1); }
  walk(COIL_CLIMB.slice(1, 12));
  for (const point of COIL_CLIMB.slice(2, 12).reverse()) {
    if (live().length === 0) break;
    walk([point]);
    shootVisible(2);
  }
  if (live().length) {
    walk(COIL_CLIMB.slice(0, 5));
    shootVisible(7);
  }
  check(live().length === 0, `Could not finish the vault fight: ${positions()}`);
  const expected = (fromHigh ? [lines.entry, lines.supplyNext] : [lines.drainNext, lines.entry, lines.both]);
  // Let SPARK finish the route hint: dying through it earns it again, dying after it must not. Her voice plays in real
  // time and these steps don't, so wait for the line to count as heard, not for a number of seconds.
  const heard = fromHigh ? FIRST_VALVE_HEARD : BOTH_VALVES_HEARD;
  for (let i = 0; i < 160 && !game.flags.has(heard); i++) p.step(0.25);
  check(game.flags.has(heard), 'SPARK never finished the route hint');
  check(JSON.stringify(log) === JSON.stringify(expected), `Valve lines had the wrong timing or order: ${JSON.stringify(log)}`);

  // The marker on the top door: from the pit it must say "up".
  check(Boolean(marker()?.startsWith('TOWER HALL')) === !fromHigh, `Wrong marker after the vault: ${marker()}`);
  if (!fromHigh) {
    const at = player.pos.toArray(), { yaw, pitch } = player;
    p.pose(DRAIN_APPROACH, DRAIN_WHEEL); await shot('coil-marker-at-valve');
    p.pose(EAST_RECOVERY.high, COIL_CLIMB[2]); await shot('coil-marker-on-low-walk');
    p.pose(COIL_CLIMB[10], COIL_CLIMB[13]); await shot('coil-marker-from-bridge');
    player.teleport(new V(...at), yaw); player.pitch = pitch; p.step(0.1);
  }

  game.playerDied();
  p.step(3.25);
  check(!player.dead && player.pos.distanceTo(checkpoint) < 0.2, 'Death did not restore the vault arrival checkpoint');
  game.restartCheckpoint();
  p.step(3.5);
  check(game.flags.has(DRAIN_OPEN) && game.flags.has(COIL_FIGHT_CLEAR) && water().length === 1 && live().length === 0
    && log.length === expected.length && laneDoor.open > 0.99 && galleryDoor.open > 0.99,
  `Restart Checkpoint lost vault progress, replayed a line or changed either bulkhead: ${JSON.stringify({
    fromHigh, drain: game.flags.has(DRAIN_OPEN), clear: game.flags.has(COIL_FIGHT_CLEAR), water: water().length, live: live().length, log, lane: laneDoor.open, gallery: galleryDoor.open,
  })}`);

  if (fromHigh) {
    walk([...COIL_CLIMB.slice(0, -1).reverse(), COIL_ENTRY, COIL_GALLERY_CHECKPOINT]);
    check(game.checkpoint.pos.distanceTo(new V(...COIL_GALLERY_CHECKPOINT)) < 0.1, 'The vault return did not set the Coil-side gallery checkpoint');
  } else {
    check(marker()?.startsWith('TOWER HALL'), 'A death or a restart lost the marker');
    walk(COIL_CLIMB.slice(1));
    check(COIL_TOP - player.pos.y < 0.2, 'Could not reach the upper sill from below');
    walk([JACKET_ENTRY, [67.2, COIL_TOP, -37]]);
    check(marker() === null, `The marker outlived the door: ${marker()} in ${game.zone?.id}`);
  }
  game.hud.logLine = logLine;
  results.push({ enteredFrom: fromHigh ? 'Jacket landing' : 'Brine Gallery', kills: roster.length, lines: log, peakDraws, peakTriangles });
}
return results;
