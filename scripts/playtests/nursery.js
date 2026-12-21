// The nursery's lesson with real shots: a canister for the first crawler, one for the pair, a death between them.
// npm run playtest -- hydroponics --hud --run scripts/playtests/nursery.js
const L = '/src/levels/hydroponics/';
const Y = await import(L + 'layout.ts'), N = await import(L + 'nursery.ts'), NL = await import(L + 'nursery-layout.ts');
const { TOWER_SHUTTER } = await import(L + 'tower-layout.ts');
const { player, weapons: w } = g, lines = [];
const check = (ok, message) => { if (!ok) throw new Error(`${message} ${JSON.stringify({ at: player.pos.toArray(), lines })}`); };
const until = (test, seconds, opts) => { for (let t = 0; t < seconds && !test(); t += 1 / 60) p.step(1 / 60, opts); return test(); };
// No voices: every line lasts its reading time.
const { sink } = g.dialogue, { start, end } = sink;
sink.start = (line) => { start(line); lines.push({ text: line.text, cut: null }); return false; };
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
check(lines.some((l) => l.text.startsWith('Break the blue')), 'The lesson should start as the shutter opens.');

// One canister from the landing.
p.pose(NL.nurseryPoint(1.45, NL.GALLERY, 0), cans[0].pos.toArray());
check(robots.every((e) => e.stowed), 'A crawler woke before the player left the landing.');
check(shoot(() => cans[0].pos, () => cans[0].dead), 'The first canister cannot be shot from the landing.');
check(until(() => robots[0].frozen > 0, 1), 'The first canister did not freeze its crawler.');
check(shoot(() => robots[0].chest, () => robots[0].dead) && g.stats.cryo === 1, 'The frozen crawler did not shatter.');
p.step(8);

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
// The last crawler wakes the seed trays, and the room stays shut until the swarm is down.
const swarm = g.enemies.find((e) => e.type === 'pollinator' && !e.dead && e.home.distanceTo(new V(...NL.NURSERY_ROOST[4])) < 2);
check(swarm?.roosting && !g.flags.has(N.NURSERY_CLEAR), 'The pollinators should still be asleep.');
check(until(() => !swarm.roosting, 4), 'The pollinators never woke.');
p.step(1.5);
check(g.objectiveText() === 'Destroy the pollinators.', g.objectiveText());
check(shoot(() => swarm.chest, () => swarm.dead, 25), 'The pollinators cannot be shot down.');
p.step(0.1);
check(g.flags.has(N.NURSERY_CLEAR), 'The nursery should be clear.');
const shutter = g.doors.find((d) => d.def.id === TOWER_SHUTTER);
check(until(() => shutter.open > 0.9, 5), 'The tower bay shutter stayed shut.');
p.step(6);

const taught = lines.filter((l) => /canister|Don't burn/.test(l.text));
check(!lines.some((l) => /shatters/.test(l.text)), 'Cryo-Breaks are explained in Level 1.');
check(taught.some((l) => l.text.startsWith('Freeze them')), 'The second line never played.');
check(taught.every((l) => l.cut === false), 'A lesson line was cut off.');
return { cryo: g.stats.cryo, lines };
