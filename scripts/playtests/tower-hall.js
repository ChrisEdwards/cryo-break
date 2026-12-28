// npm run playtest -- hydroponics --run scripts/playtests/tower-hall.js
// Run on a freshly loaded level. The return starts from its dev event; tower-return.js reaches it by playing.
const { routes, spots } = await (await fetch('/src/levels/hydroponics/playtest.json')).json();
const { towerIceClimbs, towerGrips } = await import('/src/levels/hydroponics/tower-rails.ts');
const { BASIN_ICE, RETURN_CHECKPOINT, RETURN_POSTS } = await import('/src/levels/hydroponics/tower-layout.ts');
const { T } = await import('/src/tuning.ts');

const requireThat = (value, message) => { if (!value) throw new Error(message); };
// A swarm loses a few machines to each hit, however hard: keep hitting until it's down.
const hit = (enemy, amount) => { for (let i = 0; i < 40 && !enemy.dead; i++) enemy.damage({ kind: 'bolt', amount, point: enemy.chest, dir: new V(0, 0, 1) }); };
const hallRobots = () => g.enemies.filter((e) => !e.dead && e.home.x > 60 && e.home.x < 144 && e.home.z < -86);
const peaks = {};
let frames = 0, maxTriangles = 0;
function sample(name) {
  p.render();
  // The budget is for the picture. Lamp shadows refresh in turn and are counted apart.
  const frame = c.render(), calls = frame.calls - frame.shadowCalls, triangles = frame.triangles - frame.shadowTriangles;
  requireThat(calls <= 300 && triangles <= 1_500_000,
    name + ' exceeded the render budget at ' + g.player.pos.toArray() + ' (' + calls + ' calls, ' + triangles + ' tris)');
  peaks[name] = Math.max(calls, peaks[name] ?? 0);
  maxTriangles = Math.max(maxTriangles, triangles);
  frames++;
}
function until(test, limit) {
  for (let i = 0; i < limit; i++) {
    if (test()) return true;
    p.step();
  }
  return test();
}
function look(target) {
  const aim = target.clone().sub(g.player.eye());
  g.player.yaw = Math.atan2(-aim.x, -aim.z);
  g.player.pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z));
}

g.player.god = true;
const said = [], speak = g.dialogue.sink.start;
g.dialogue.sink.start = (line) => { if (line.text.startsWith('Harvester.')) said.push(line.text); return speak.call(g.dialogue.sink, line); };
p.pose(routes['nursery-tower-hall'][0]);
const shutter = g.doors.find((d) => d.def.id === 'tower-hall-shutter');
const gauge = g.scene.getObjectByName('Irrigation sight gauge liquid');
const runoff = g.scene.getObjectByName('Running return channel');
const { HALL_FROST: frost } = await import('/src/levels/hydroponics/hall-ring.ts');
const dryFrost = frost.value.x;
requireThat(gauge.scale.y === 1 && !runoff.visible && g.level.iceFloors.length === 0, 'First visit starts full and dry');
c.emit('tower-hall-return');
requireThat(!g.flags.has('tower-hall-return'), 'The return preview must wait until the player is on the deck');
requireThat(shutter.open < 0.02 && !g.flags.has('nursery-cleared'), 'The nursery shutter must start locked');
for (const enemy of g.enemies.filter((e) => e.home.x > 34 && e.home.x < 58 && e.home.z < -88)) hit(enemy, 500);
requireThat(until(() => g.flags.has('nursery-cleared') && shutter.open > 0.9, 360), 'Nursery clear should open the shutter');
requireThat(hallRobots().length === 3, 'Opening roster should be in the hall before entry');
const firstHarvester = hallRobots().find((e) => e.type === 'harvester');
requireThat(firstHarvester, 'Opening roster should have a Harvester');
for (const point of routes['nursery-tower-hall'].slice(1)) {
  const target = new V(...point);
  const distance = () => Math.hypot(g.player.pos.x - target.x, g.player.pos.z - target.z);
  for (let i = 0; i < 250 && distance() > 0.23; i++) {
    g.player.yaw = Math.atan2(g.player.pos.x - target.x, g.player.pos.z - target.z);
    p.step(1 / 60, { keys: ['KeyW'] });
  }
  requireThat(distance() < 0.24, 'Could not enter Tower Hall at ' + point);
}
requireThat(!firstHarvester.alerted && until(() => said.length > 0, 90), 'SPARK should name the Harvester while it is still swinging');
requireThat(until(() => firstHarvester.alerted, 240), 'First Harvester should notice the reveal');

const attackSpots = [
  [112, 14.83, -129], [122, 14.83, -127], [93, 14.83, -130], [84, 14.83, -130],
  [85, 14.83, -115], [83, 14.83, -105], [119, 14.83, -105], [119, 14.83, -115],
].map((pos) => new V(...pos));
attackSpots.sort((a, b) => a.distanceToSquared(firstHarvester.pos) - b.distanceToSquared(firstHarvester.pos));
g.player.teleport(attackSpots[0], 0);
const modes = new Set(), openingGrips = new Set();
let dodged = false;
for (let i = 0; i < 720; i++) {
  p.step();
  modes.add(firstHarvester.mode);
  if (firstHarvester.mode === 'fall' && !dodged) {
    dodged = true;
    g.player.yaw = 0;
    p.step(0.34, { keys: ['KeyD'] });
  }
  if (firstHarvester.here >= 0) openingGrips.add(firstHarvester.here);
  if (i % 12 === 0) { look(firstHarvester.chest); sample('first fight'); }
  if (modes.has('lunge') && firstHarvester.mode === 'ground') break;
}
requireThat(openingGrips.size > 1 && ['warning', 'fall', 'lunge'].every((mode) => modes.has(mode)),
  'First Harvester should travel, warn, drop and lunge. Saw ' + [...modes]);
for (let i = 0; i < 270 && !firstHarvester.dead; i++) {
  look(firstHarvester.chest);
  p.step(1 / 60, { fire: true });
}
requireThat(firstHarvester.dead, 'Pulse Repeater should defeat the first Harvester');
for (const enemy of hallRobots()) hit(enemy, 500);
requireThat(until(() => g.flags.has('hydroponics:tower-first-clear'), 100), 'First visit should clear');

// The walk round the ring takes minutes. Let the first fight's wreckage and drops go first.
p.step(32);
p.pose(spots['east-deck'].from, spots['east-deck'].at);
// The fog is a pass over the picture, on only while there is some to draw.
const fogged = () => g.post.composer.passes.some((pass) => pass.enabled && pass.effects?.some((effect) => effect.name === 'GroundMist'));
requireThat(!fogged(), 'The first visit should have no fog');
for (let i = 0; i < 220; i++) g.fx.decal(new V(83 + i % 44, 14.82, -114 + Math.floor(i / 44)), new V(0, 1, 0));
c.emit('tower-hall-return');
const returning = hallRobots(), harvesters = returning.filter((e) => e.type === 'harvester');
// One Harvester leads each of the first two groups.
const posted = RETURN_POSTS.map(({ swarms, crawlers }, i) => swarms.length + crawlers.length + (i < 2 ? 1 : 0));
requireThat(returning.length === posted.reduce((a, n) => a + n) && harvesters.length === 2 && g.sealed.size === 3 && g.level.iceFloors.length > 0,
  'Return should field every posted robot, seal all three exits and add the ice floor');
const ice = g.scene.getObjectByName('tower-hall frozen basin');
const iceY = ice.position.y;
requireThat(runoff.visible && gauge.scale.y > 0 && gauge.scale.y < 1, 'The return should show runoff and the part-drained gauge');
for (let i = 0; i < 214; i++) {
  p.step(1 / 60, { fire: true });
  sample('east return fight');
}
requireThat(fogged(), 'Fog should lie in the hall on the return');
// Nobody shot down: the second group joins the first, and every robot that can be out at once is out.
p.step(T.towerReturn.joins[0].after);
requireThat(returning.filter((e) => e.alerted).length === posted[0] + posted[1], 'The second group should have joined by now');
requireThat(frost.value.x > dryFrost && ice.position.y === iceY, 'Frost should climb while the ice floor stays fixed');

g.playerDied();
g.respawn();
requireThat(g.sealed.has(shutter.def.id) && g.player.pos.distanceTo(new V(...RETURN_CHECKPOINT)) < 0.12,
  'Respawn must stay in the locked hall');
const climber = harvesters[0];
const mount = new V(...towerGrips.grips[towerIceClimbs[7]]);
mount.y -= T.harvester.hang + T.harvester.center;
p.pose([100, 19.83, -112.5], [94, 17, -111]);
climber.warp(mount);
climber.alert();
const returnGrips = new Set();
requireThat(until(() => {
  if (climber.mode === 'rail') returnGrips.add(climber.here);
  return climber.pos.y >= 21.5 && climber.mode === 'rail';
}, 620) && returnGrips.size > 1, 'Harvester should climb from the ice to the harvest rail');
climber.applyFrost(T.combat.frostThreshold);
requireThat(climber.mode === 'fall', 'Freezing from the rail should release the Harvester');
const cryoBeforeFall = g.stats.cryo;
requireThat(until(() => climber.dead, 180) && g.stats.cryo === cryoBeforeFall + 1, 'Frozen landing should score a Cryo-Break');

g.weapons.give('scatter');
g.weapons.select('scatter');
g.weapons.cells = g.weapons.maxCells;
const stressViews = {
  'east overlap': [spots['east-deck'].from, [98, 20, -113]],
  'entry overlap': [spots.th1.from, [102, 22, -115]],
  'bridge overlap': [spots.th2.from, [115, 18, -114]],
  'ice overlap': [spots['return-ice'].from, [110, 18, -113]],
  'east landing overlap': [[140.5, 19.83, -112], [100, 20, -115]],
  'east floor overlap': [[132, 14.83, -117], [100, 23, -110]],
  'north deck overlap': [[100, 19.83, -134.7], [100, 31, -106]],
  'channel overlap': [[117, 11.83, -121], [94, 15, -121]],
  'west deck overlap': [[64, 19.83, -119], [100, 22, -111]],
};
const remaining = hallRobots(), half = Math.ceil(remaining.length / 2);
for (const [i, enemy] of remaining.entries()) enemy.warp(new V(130 - i * 3, enemy.type === 'wasp' ? 18.83 : 14.83, -111 - i));
const cryoBeforeStack = g.stats.cryo;
for (let stage = -1; stage <= 1; stage++) {
  // Stack several live freeze effects, kills, wrecks and pickups within two simulation frames.
  if (stage >= 0) for (const enemy of remaining.slice(stage * half, (stage + 1) * half)) if (!enemy.dead) {
    enemy.applyFrost(T.combat.frostThreshold);
    hit(enemy, 500);
  }
  for (const [name, [from, aim]] of Object.entries(stressViews)) {
    g.player.teleport(new V(...from), 0);
    look(new V(...aim));
    const centerYaw = g.player.yaw;
    for (const pitch of [-0.76, -0.37, 0, 0.41, 0.77]) {
      for (let i = 0; i < 24; i++) {
        g.player.yaw = centerYaw + i * Math.PI / 12;
        g.player.pitch = pitch;
        p.step(1 / 60, { fire: true });
        sample(name);
      }
    }
  }
}
requireThat(g.stats.cryo >= cryoBeforeStack + 2, 'Expected stacked Cryo-Breaks');
requireThat(g.weapons.cells < g.weapons.maxCells && g.weapons.current === 'scatter', 'Expected live Scatter-Blaster shots');
requireThat(until(() => !g.sealed.has(shutter.def.id), 120) && g.sealed.size === 0,
  'Return clear should reopen all three exits');
requireThat(!runoff.visible && !gauge.visible && ice.position.y === iceY
  && !g.level.sounds.some((sound) => sound.kind === 'trickle' && sound.pos[0] > 60 && sound.pos[2] < -83),
  'The final kill should stop the channel flow and empty the gauge while the basin stays frozen');

const iced = {
  'basin-west-ramp': [[88.75, BASIN_ICE, -98.8], [88.75, BASIN_ICE, -104.5], ...routes['basin-west-ramp'].slice(1)],
  'basin-east-ramp': [[111.25, BASIN_ICE, -114.9], [111.25, BASIN_ICE, -109.5], ...routes['basin-east-ramp'].slice(1)],
  'basin-channel-ramp': [[100, BASIN_ICE, -104.6], [100, BASIN_ICE, -114.2], ...routes['basin-channel-ramp'].slice(2)],
};
for (const [name, points] of Object.entries(iced)) {
  const bad = p.route(points).results.filter((r) => !r.ok);
  requireThat(bad.length === 0, 'Iced ' + name + ' ' + JSON.stringify(bad));
}
return { peaks, frames, maxTriangles, firstHarvester: [...modes], returnGrips: returnGrips.size, icedRoutes: Object.keys(iced).length };
