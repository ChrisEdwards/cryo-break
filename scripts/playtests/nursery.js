// The nursery's lesson with real shots: a canister for the first crawler, one for the pair, a death between them. Then
// again from the start, once per way the first crawler can go down, for SPARK's answer to it and what the meter does.
// npm run playtest -- hydroponics --hud --run scripts/playtests/nursery.js
const L = '/src/levels/hydroponics/';
const Y = await import(L + 'layout.ts'), N = await import(L + 'nursery.ts'), NL = await import(L + 'nursery-layout.ts');
const { TOWER_SHUTTER } = await import(L + 'tower-layout.ts');
const { player, weapons: w } = g, lines = [];
const check = (ok, message) => { if (!ok) throw new Error(`${message} ${JSON.stringify({ at: player.pos.toArray(), lines })}`); };
const until = (test, seconds, opts) => { for (let t = 0; t < seconds && !test(); t += 1 / 60) p.step(1 / 60, opts); return test(); };
// No voices: every line lasts its reading time.
const { sink } = g.dialogue, { start, end } = sink;
sink.start = (line) => { start(line); lines.push({ text: line.text, cut: null, seen: line.text.startsWith('Pollinators.') ? onScreen() : undefined }); return false; };
const onScreen = () => g.enemies.some((e) => e.type === 'pollinator' && !e.dead && e.sightPoints().some((at) => { const s = at.clone().project(g.camera); return s.z < 1 && Math.abs(s.x) < 1 && Math.abs(s.y) < 1; }));
sink.end = (line, cut) => { end(line, cut); const heard = lines.findLast((l) => l.text === line.text); if (heard) heard.cut = cut; };
const face = (at) => { const e = player.eye(); player.yaw = Math.atan2(e.x - at.x, e.z - at.z); player.pitch = Math.atan2(at.y - e.y, Math.hypot(e.x - at.x, e.z - at.z)); };
const shoot = (at, done, seconds = 4) => { for (let t = 0; t < seconds && !done(); t += 1 / 60) { face(at()); p.step(1 / 60, { fire: true }); } return done(); };

const robots = NL.NURSERY_CRAWLERS.map((b) => g.enemies.find((e) => e.home.distanceTo(new V(...b)) < 0.5));
const cans = NL.NURSERY_COOLANT.map((b) => g.canisters.find((k) => k.mesh.position.distanceTo(new V(...b)) < 0.2));
check(robots.every(Boolean) && cans.every(Boolean), 'The nursery is missing a robot or a canister.');
w.select('pulse');
p.pose([31.1, Y.NURSERY_SILL, Y.NURSERY_Z], [40, Y.NURSERY_SILL + 1, Y.NURSERY_Z]);
g.dialogue.clear(); // the level's opening talk
c.emit(Y.BYPASS);
const gate = g.doors.find((d) => d.def.id === Y.NURSERY_HATCH);
check(until(() => gate.open > 0.9, 5), 'The isolation shutter stayed shut.');
check(lines.some((l) => l.text.startsWith('Shoot the blue')), 'The lesson should start as the shutter opens.');

// One canister from the landing.
const entered = +g.stationHeat.level.toFixed(3);
p.pose(NL.nurseryPoint(1.45, NL.GALLERY, 0), cans[0].pos.toArray());
check(robots.every((e) => e.stowed), 'A crawler woke before the player left the landing.');
check(shoot(() => cans[0].pos, () => cans[0].dead), 'The first canister cannot be shot from the landing.');
check(until(() => robots[0].frozen > 0, 1), 'The first canister did not freeze its crawler.');
check(shoot(() => robots[0].chest, () => robots[0].dead) && g.stats.cryo === 1, 'The frozen crawler did not shatter.');
check(until(() => lines.at(-1).text.startsWith('Frozen') && lines.at(-1).cut !== null, 15), 'SPARK never finished his answer.');

// Dying keeps the kill and leaves the pair in its berths.
player.shield = 0; g.playerDied();
check(until(() => !player.dead, 6), 'Never came back.');
check(player.pos.distanceTo(new V(...NL.nurseryPoint(1.4, NL.GALLERY, 0))) < 1.2 && robots[0].dead, 'Came back to the wrong place, or lost the kill.');
p.step(1);
check(robots[1].stowed && robots[2].stowed, 'The pair woke while the player was away.');

// The other, from the mouth of the pair's bay.
p.pose(NL.nurseryPoint(17.5, 0, -14.5), cans[1].pos.toArray());
check(robots[1].stowed && robots[2].stowed, 'The pair woke before its canister could be shot.');
check(shoot(() => cans[1].pos, () => cans[1].dead), 'The second canister cannot be shot from the mouth of the bay.');
check(until(() => robots[1].frozen > 0 && robots[2].frozen > 0, 0.5), 'One canister should freeze both of the pair.');
p.pose(NL.nurseryPoint(20.6, 0, -18), robots[2].chest.toArray());
for (const e of [robots[2], robots[1]]) check(shoot(() => e.chest, () => e.dead), 'A frozen crawler did not shatter.');
check(g.stats.cryo === 3, 'Expected three Cryo-Breaks.');
const cleared = +g.stationHeat.level.toFixed(3);
check(cleared < entered - 0.15, `Three cold kills should bring the meter well down: ${entered} to ${cleared}.`);
// The last crawler wakes the seed trays, and the room stays shut until the swarm is down.
const swarm = g.enemies.find((e) => e.type === 'pollinator' && !e.dead && e.home.distanceTo(new V(...NL.NURSERY_ROOST[4])) < 2);
check(swarm?.roosting && !g.flags.has(N.NURSERY_CLEAR), 'The pollinators should still be asleep.');
face(swarm.chest); p.step(0.9);
check(swarm.roosting && !lines.some((l) => l.text.startsWith('Pollinators.')), 'SPARK named the pollinators before they stirred.');
check(until(() => !swarm.roosting, 2), 'The pollinators never woke.');
const named = () => lines.filter((l) => l.text.startsWith('Pollinators.'));
check(!named().length || named()[0].seen, 'SPARK named the pollinators before the player had seen them.');
check(until(() => { face(swarm.chest); return named().length; }, 8), 'SPARK never named the pollinators, with the player looking at them.');
check(named()[0].seen, 'SPARK named the pollinators out of view.');
p.step(1.5);
check(g.objectiveText() === 'Destroy the pollinators.', g.objectiveText());
check(shoot(() => swarm.chest, () => swarm.dead, 25), 'The pollinators cannot be shot down.');
p.step(0.1);
check(g.flags.has(N.NURSERY_CLEAR), 'The nursery should be clear.');
const shutter = g.doors.find((d) => d.def.id === TOWER_SHUTTER);
check(until(() => shutter.open > 0.9, 5), 'The tower bay shutter stayed shut.');
p.step(6);

const COLD = 'Frozen, then shattered.', HOT = 'That one ran us hot.';
const taught = lines.filter((l) => /canister|shatter|Pollinators/.test(l.text));
check(taught.some((l) => l.text.startsWith(COLD)) && !taught.some((l) => l.text.startsWith(HOT)), 'The wrong answer to a Cryo-Break.');
check(taught.every((l) => l.cut === false), 'A lesson line was cut off.');

/** The first crawler, from a fresh level: `act` puts it down. */
async function first(name, act) {
  check(await c.load('hydroponics'), 'Could not load Hydroponics');
  const game = c.game, said = [], heat = () => +game.stationHeat.level.toFixed(3);
  game.dialogue.sink.start = (line) => { said.push(line.text); return false; };
  const steps = (test, seconds, opts) => { for (let t = 0; t < seconds && !test(); t += 1 / 60) p.step(1 / 60, opts); return test(); };
  const near = (list, at, where) => list.find((o) => where(o).distanceTo(new V(...at)) < 0.5);
  const crawler = near(game.enemies, NL.NURSERY_CRAWLERS[0], (e) => e.home), can = near(game.canisters, NL.NURSERY_COOLANT[0], (k) => k.mesh.position);
  p.pose([31.1, Y.NURSERY_SILL, Y.NURSERY_Z], [40, Y.NURSERY_SILL + 1, Y.NURSERY_Z]);
  game.dialogue.clear();
  c.give();
  c.emit(Y.BYPASS);
  p.step(6);
  const before = heat();
  act({ game, crawler, can, steps });
  check(crawler.dead, `${name}: the crawler is still up.`);
  const after = heat();
  check(steps(() => said.some((t) => t.startsWith(COLD) || t.startsWith(HOT)), 14), `${name}: SPARK never answered.`);
  return { name, cryo: game.stats.cryo, before, after, band: game.stationHeat.band, answer: said.find((t) => t.startsWith(COLD) || t.startsWith(HOT)) };
}
// One blast at the canister, from the ramp, catches the crawler behind it: a Cryo-Break, whichever a pellet reaches first.
const scatterCold = await first('One scatter blast at the canister', ({ game, crawler, can, steps }) => {
  game.weapons.select('scatter'); p.step(0.5);
  p.pose(NL.nurseryPoint(7.8, -0.35, 0), can.pos.toArray());
  const cells = game.weapons.cells;
  p.step(1 / 60, { fire: true });
  steps(() => crawler.dead, 0.6);
  check(cells - game.weapons.cells === 4, 'That was meant to be a single shot.');
});
const scatterHot = await first('The scatter blaster, no coolant', ({ game, crawler, can, steps }) => {
  can.dead = true; // out of the way: this is the player who ignores it
  game.weapons.select('scatter'); p.step(0.5);
  p.pose(NL.nurseryPoint(9.2, -0.95, 0), crawler.chest.toArray());
  steps(() => crawler.dead, 3, { fire: true });
});
check(scatterCold.cryo === 1 && scatterCold.answer.startsWith(COLD) && scatterCold.after < scatterCold.before, 'One blast that catches both should be a cold kill, and cool the hull. ' + JSON.stringify(scatterCold));
check(scatterHot.cryo === 0 && scatterHot.answer.startsWith(HOT) && scatterHot.after > scatterHot.before, 'A scatter kill should be hot, and warm the hull. ' + JSON.stringify(scatterHot));
return { cryo: 3, heat: { entered, cleared }, scatterCold, scatterHot, lines };
