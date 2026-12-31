// foundry-refit -e 'globalThis.high=true;globalThis.full=true' --run scripts/playtests/foundry-run.js
// Add style ('hot', 'mixed', 'cold') for a one-line balance report. noSquads disables only dispatches.
// high picks the racks, store overrides the second split. full uses recorded durations and
// fights on to the report without a refill, and lists each change of music as [time, track, robots after you]. traceHits stops after casting and lists each
// hit as [time, attack, health lost, player x, player z, active enemies].
const { routes: r } = await (await fetch('/src/levels/foundry-refit/playtest.json')).json();
const pl = g.player,
  w = g.weapons,
  report = [],
  high = globalThis.high;
pl.god = false;
const style = globalThis.style ?? 'mixed', hot = style === 'hot', cold = style === 'cold';
if (!['mixed', 'hot', 'cold'].includes(style)) throw Error('unknown style ' + style);
const director = g.director, heat = g.stationHeat, rooms = [], causes = [];
if (globalThis.noSquads) director.core.def = { ...director.core.def, budget: 0 };
let highTime = 0, squadDamage = 0;
const updateDirector = director.update.bind(director);
director.update = dt => {
  const before = director.core.stats.promised, last = director.lastDispatch;
  updateDirector(dt);
  if (heat.reinforcementBandReached) highTime += dt;
  if (director.core.stats.promised > before) rooms.push(g.zone.id);
  if (director.lastDispatch !== last) causes.push(director.lastDispatch.blame[0]?.source ?? 'residual');
};
function summary() {
  return [style, high ? 'high' : 'low', rooms.length + ' promised', rooms.join('/') || '-',
    director.core.stats.refunded + ' refunded', causes.join('/') || '-', 'peak ' + heat.stats.peak.toFixed(3),
    Math.round(highTime) + 's HIGH', g.stats.damageTaken.toFixed(1) + ' lost',
    squadDamage.toFixed(1) + ' squad', g.stats.deaths + ' deaths', Math.round(g.time.now - startTime) + 's'].join(' ');
}
const startTime = g.time.now;
const spoken = [];
if (globalThis.full) {
  const { lines } = await import('/src/levels/foundry-refit/lines.ts');
  const wanted = Object.values(lines)
    .flat()
    .map((l) => l.text);
  const clips = Object.values((await (await fetch('/voice/manifest.json')).json()).lines);
  const audio = new OfflineAudioContext(1, 1, 44100),
    durations = new Map();
  await Promise.all(
    clips
      .filter((l) => wanted.includes(l.text))
      .map(async (l) => {
        const bytes = await (await fetch('/voice/' + l.file)).arrayBuffer();
        durations.set(l.text, (await audio.decodeAudioData(bytes)).duration);
      }),
  );
  if (durations.size !== wanted.length) throw Error('incomplete voice bank');
  let until = 0;
  g.dialogue.sink.start = (line) => {
    const duration = durations.get(line.text);
    if (!duration) return false;
    spoken.push(line.text);
    if (line.text.includes('absolutely')) report.push(['slip', Math.round(elapsed), g.zone?.id, g.enemies.filter((e) => e.alerted && !e.dead).length]);
    until = g.time.now + duration;
    return true;
  };
  g.dialogue.sink.voiceBusy = () => g.time.now < until;
}

// Attribute damage actually paid after the shield. Projectiles carry the two distinct
// orb values. Direct contacts retain the robot and its state during the call.
const { audio } = await import('/src/audio/index.ts');
const cues = [], cue = audio.setMusicCue.bind(audio);
audio.setMusicCue = (id) => {
  if (cues.at(-1)?.[1] !== id) cues.push([Math.round(elapsed), id, g.enemies.filter((e) => e.alerted && !e.dead).length]);
  cue(id);
};
let acting,
  damage = {},
  hits = [];
function watch(e) {
  for (const method of ['think', 'damage']) {
    const original = e[method].bind(e);
    e[method] = (...args) => {
      const previous = acting;
      acting = e;
      try { return original(...args); } finally { acting = previous; }
    };
  }
  return e;
}
g.enemies.forEach(watch);
const spawn = g.spawnEnemy.bind(g);
g.spawnEnemy = (...args) => watch(spawn(...args));
// Remember the shooter on every checkout of a pooled orb, even if it dies before impact.
const shots = g.projectiles, checkout = shots.get.bind(shots), shooters = new WeakMap();
shots.get = shape => {
  const shot = checkout(shape);
  if (shape === 'orb') shooters.set(shot, director.owns(acting));
  return shot;
};
const hurt = pl.damage.bind(pl);
pl.damage = (amount, from) => {
  const before = g.stats.damageTaken;
  hurt(amount, from);
  const paid = g.stats.damageTaken - before;
  if (!paid) return;
  if (director.owns(acting) || (!acting && from && shots.list.some(q =>
    q.active && q.enemy && shooters.get(q) && q.pos.clone().sub(q.vel).equals(from)))) squadDamage += paid;
  const id = g.script.titan
    ? 'titan.' + ({ 8: 'stomp', 9: 'grab', 11: 'ram', 15: 'charge' }[amount] ?? g.script.titan.mode)
    : amount === 9
      ? 'wasp.orb'
      : amount === 4
        ? 'crawler.burst'
        : amount === 3.2
          ? 'crawler.rivet'
          : amount === 6
            ? 'crawler.latch'
            : amount === 8
              ? 'crawler.magazine'
              : amount === 22
                ? 'strider.beam'
                : amount === 26
                  ? 'torch.sweep'
                  : amount === 16
                    ? 'torch.shove'
                    : amount === 25
                      ? 'bulwark.charge'
                      : amount === 18 && acting?.type === 'torch'
                        ? 'torch.tank'
                        : amount === 18
                          ? 'bulwark.slam'
                          : 'other.' + amount;
  if (globalThis.traceHits)
    hits.push([
      Math.round(g.time.now),
      id,
      Math.round(paid),
      Math.round(pl.pos.x),
      Math.round(pl.pos.z),
      g.enemies.filter((e) => e.alerted && !e.stowed && !e.dead && !e.suspended).length,
    ]);
  damage[id] = Math.round(((damage[id] ?? 0) + paid) * 100) / 100;
};
let elapsed = 0,
  delay = 0,
  seed = globalThis.trial ?? 1;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
let error = new V();
const storeRack = g.pickups.find((item) => item.pos.x < -110 && item.pos.y > 3 && item.kind === 'coolant');
const check = (ok, why) => {
  if (!ok) throw Error(summary() + ' ' + why + ' ' + JSON.stringify([pl.pos.toArray(), pl.health, damage, report, [...g.flags]]));
};
function step(keys = [], fire = false, dt = 0.1) {
  p.step(dt, { keys, fire });
  elapsed += dt;
  check(!pl.dead, 'dead ' + [elapsed, w.current, w.cells, g.stats.kills]);
}
function aim(at) {
  const d = at.clone().sub(pl.eye()).add(error);
  const turn = (a) => Math.max(-0.31, Math.min(0.31, Math.atan2(Math.sin(a), Math.cos(a))));
  pl.yaw += turn(Math.atan2(-d.x, -d.z) - pl.yaw);
  pl.pitch += turn(Math.atan2(d.y, Math.hypot(d.x, d.z)) - pl.pitch);
  return pl.forward().dot(d.normalize());
}
function moveToward(at) {
  const d = new V(...at).sub(pl.pos).setY(0);
  if (d.length() < 0.8) return [];
  d.normalize();
  const f = -Math.sin(pl.yaw) * d.x - Math.cos(pl.yaw) * d.z,
    r = Math.cos(pl.yaw) * d.x - Math.sin(pl.yaw) * d.z;
  return [
    ...(Math.abs(f) > 0.42 ? [f > 0 ? 'KeyW' : 'KeyS'] : []),
    ...(Math.abs(r) > 0.42 ? [r > 0 ? 'KeyD' : 'KeyA'] : []),
  ];
}
function fight(id, path, wave = g.waves.find((x) => x.def.id === id)) {
  const start = elapsed;
  let last,
    target = 0,
    dir = 1;
  for (let i = 0; i < 1600 && !wave.done; i++) {
    if (id === 'gallery' && path === r.racks && pl.pos.y < 1) {
      path = r.trench;
      target = path.findIndex(([x]) => x < pl.pos.x);
      target = Math.max(0, target);
      dir = 1;
    }
    if (id === 'channel' && i === 300) {
      path = r['channel-control'].slice(6, 14);
      target = nearest(path);
      dir = 1;
    }
    if (id === 'lesson' && i === 150) {
      path = r.ring.slice(0, 3);
      target = 0;
      dir = 1;
    }
    if (id === 'lesson' && i > 150 && path !== r.pour && wave.stages.flat().some((e) => !e.dead && e.pos.y < -1)) {
      path = r.pour;
      target = nearest(path);
      dir = target < path.length / 2 ? 1 : -1;
    }
    const [x, , z] = path[target];
    if (Math.hypot(x - pl.pos.x, z - pl.pos.z) < 1.35) {
      if (target === path.length - 1 || target === 0) dir = target === 0 ? 1 : -1;
      target += dir;
    }
    const keys = i % 12 < 8 ? moveToward(path[target]) : [];
    const foes = wave.stages.flat().concat(director.live())
      .filter((e) => !e.dead && !e.suspended && !e.stowed)
      .sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos));
    const e =
      foes.find((x) => x.mode === 'latched') ??
      foes.find((x) => x === last && g.physics.los(pl.eye(), x.chest)) ??
      foes.find((x) => g.physics.los(pl.eye(), x.chest));
    if (!e) {
      if (i % 18 === 0) keys.push('Space');
      step(keys);
      continue;
    }
    if (last !== e) {
      if (!last || last.dead) delay = elapsed + 0.6 + random() * 0.45;
      last = e;
    }
    const range = e.pos.distanceTo(pl.pos);
    if (i % 5 === 0)
      error.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(Math.min(2.5, range * 0.12));
    if (i % 22 === 16 && !id.startsWith('hooks')) keys.push('Space');
    const gun = hot && e.mode === 'latched' && w.cells ? 'pulse' :
      !hot && w.coolant && w.reload.ready && !e.frozen && range < 16 && range > 3 && e.mode !== 'latched'
        ? 'quench'
        : cold
          ? range < 3 && e.mode !== 'latched' ? 'wrench' : 'pulse'
        : w.lanceAmmo && ['bulwark', 'strider', 'torch'].includes(e.type) && !e.frozen
          ? 'lance'
          : range < 10 && w.cells >= 4
            ? 'scatter'
            : 'pulse';
    if (w.current !== gun) w.select(gun);
    const dot = e.mode === 'latched' ? 1 : aim(e.chest);

    step(
      keys,
      (e.mode === 'latched' && e.mt > 0.35) ||
        (elapsed > delay &&
          dot > (range < 4 ? 0.75 : 0.97) &&
          (gun === 'quench' ? i % 12 < 8 : i % 22 < 7) &&
          w.heat < 0.9),
    );
  }

  check(
    wave.done,
    id +
      JSON.stringify([wave.idx, wave.delay, wave.alive?.size, elapsed]) +
      ' still alive ' +
      wave.stages
        .flat()
        .filter((e) => !e.dead)
        .map((e) => e.pos.toArray()),
  );
  report.push([
    id,
    Math.round(elapsed),
    Math.round(elapsed - start),
    Math.round(pl.health),
    Math.round(g.stats.damageTaken),
    damage,
  ]);
  damage = {};
}
function go(points) {
  for (const [x, y, z] of points) {
    for (let i = 0; i < 90; i++) {
      if (g.guide.active?.id === 'freight' || g.finished) return;
      for (let wait = 0; wait < 160 && g.guide.active; wait++) step(globalThis.skipFoundry ? ['Space'] : [], false, 1);
      const d = new V(x - pl.pos.x, 0, z - pl.pos.z);
      // A live crawler can occupy the waypoint as the next bank releases.
      if (d.length() < 0.75 || (g.zone?.id === 'repair' && d.length() < 1.2 && g.flags.has('drop1'))) break;
      check(i < 89, 'blocked ' + [x, y, z]);
      pl.yaw = Math.atan2(-d.x, -d.z);
      pl.pitch = 0;
      // Thrown onto a deck, the way back is over its rail.
      step(i > 25 && i % 8 < 2 ? ['KeyW', 'Space'] : ['KeyW'], false, 0.05);
    }
  }
}
if (globalThis.floor) {
  pl.teleport(new V(-68.5, 2.06, 14), 0);
  for (const e of g.waves.filter((w) => ['gallery', 'channel'].includes(w.def.id)).flatMap((w) => w.stages.flat()))
    g.removeEnemy(e);
} else {
  go(r['channel-control'].slice(0, 3));
  if (globalThis.film) {
    pl.yaw = 2.97;
    pl.pitch = 0.8;
    for (let i = 0; i < 4; i++) {
      await shot('feet-' + i);
      step(['KeyW'], false, 0.15);
    }
  }
  const flange = new V(3.1, 2.5, -52);
  for (let i = 0; i < 15 && !g.flags.has('pipe_burst'); i++) step([], aim(flange) > 0.999);
  check(g.flags.has('pipe_burst'), 'flange');
  step([], false, 0.7);
  report.push(['frozen', g.enemies.filter((e) => e.frozen > 0).length]);
  fight('channel', r['channel-control'].slice(2, 11));
  go(r['channel-control'].slice(10));
  go(r['control-stock']);
  const path = high ? r.racks : r.trench;
  fight('gallery', path);
  // A killing shot mid-jump says nothing about which lane we will land in.
  for (let i = 0; i < 15 && !pl.grounded; i++) step();
  const exit = pl.pos.y < 1.8 ? r.trench : path;
  go(exit.filter(([x]) => x < pl.pos.x - 1));
  go([[-68.5, 2, 14]]);
  check(!g.cards.size, 'unexpected card before the repair line');
  report.push(['booth', Math.round(elapsed), pl.health]);
}
if (globalThis.entry) return report;
error.setScalar(0);
go(r.crib.slice(1, 4));
const crew = g.script.crawlers;
check(crew.length > 0, 'crawler lesson');
if (!hot) {
  w.select('quench');
  for (let i = 0; i < 25 && !crew[0].frozen; i++) step([], aim(crew[0].chest) > 0.96);
  check(crew[0].frozen, 'first freeze');
}
fight('lesson', [r.crib[3], r.crib[4]], {
  stages: [crew],
  get done() {
    return crew.length === 3 && crew.every((e) => e.dead);
  },
});
fight('casting', r.ring);
if (globalThis.traceHits) return { report, hits };
function nearest(path) {
  return path.reduce((j, a, i) => (new V(...a).distanceTo(pl.pos) < new V(...path[j]).distanceTo(pl.pos) ? i : j), 0);
}
// Follow the sloping pour trench out if a hit knocked us off the ring.
if (pl.pos.y < -0.4) {
  const exit = r.pour.slice(0, nearest(r.pour) + 1).reverse();
  go(exit);
  go([[-76, 0, -35]]);
}
const ring = r.ring.slice(0, -1),
  n = nearest(ring);
const direct = globalThis.direct ?? !high;
if (!direct) {
  go([...ring.slice(n, n <= 6 ? 7 : undefined), ...r['blue-link'], [-86,0,-32]]);
  check(g.flags.has('button_crushed'), 'saw the crushed button');
  go([[-77,0,-30],[-77,0,-17]]);
}
const south = [...ring.slice(direct ? n : 7),ring[0]];
go([...south, ...r['walk-0'].slice(2).reverse()]);
const { cross } = await import('/scripts/playtests/crane-route.js');
const beforeCrane = g.time.now;
const seconds = cross(g,p,V,r);
elapsed += g.time.now - beforeCrane;
check(g.flags.has('button_crushed') !== direct, 'post was optional');
report.push(['freight_jammed',seconds,Math.round(pl.health)]);
if (globalThis.toJam) return report;

let line = (globalThis.store ?? high) ? r.store.slice(2) : r.low.slice(1);
go(line.slice(0, 2));
fight('hooks0', line.slice(0, 4));
if ((globalThis.store ?? high) && (pl.pos.y < 1 || pl.pos.x > -110)) {
  // If a shove put us down in the low lane, regain the store via its ramp.
  if (pl.pos.z < -40)
    go([
      [-102, -1, -43],
      [-102, 0, -36],
    ]);
  go(r.store.slice(1, 5));
}
go(line.slice(nearest(line), 5));
fight('hooks1', line.slice(4, 10));
// The amber card is in the loft off the high lane: from the low lane that means going back up from the end.
// Stop short of the amber door: it is shut until the card and the last crew are done.
if (pl.pos.y < 0) go(r.low.slice(nearest(r.low), -2));
{
  const up = [...r.store.slice(9)].reverse();
  if (pl.pos.y < 1) go(up.slice(nearest(up)));
  go(r.loft.slice(Math.min(1, nearest(r.loft)), 7));
  check(g.cards.has('amber'), 'amber');
  go(r.loft.slice(7));
}
fight('cache', [r.loft[1], r.loft[0], ...r.store.slice(9, 12)]);
line = pl.pos.y < 0 ? r.low : r.store;
go(line.slice(nearest(line)));
go(r.bay.slice(0, 2));
for (let i = 0; i < 150 && !g.flags.has('bay_clear'); i++) step(globalThis.skipFoundry ? ['Space'] : [], false, 1);
check(g.flags.has('bay_clear'), 'satellite');
go(r.tunnel.slice(0, 2));
report.push(['bay', Math.round(elapsed), pl.health, storeRack?.taken]);
go(r.tunnel.slice(2, 4));
go([[-47.5, -6, -90]]);
fight('ambush', [[-47.5, -6, -91], [-44.2, -6, -87.5], [-47.5, -6, -84], [-50.8, -6, -87.5]]);
// A shove can carry us around the bend. Don't cut back through its inner wall.
go(r.tunnel.slice(Math.max(6, nearest(r.tunnel))));
check(g.script.titan, 'boss');
if (globalThis.full) {
  globalThis.human = true;
  globalThis.cold = !hot;
  const { fightTitan } = await import('/scripts/playtests/titan-player.js');
  const fight = await fightTitan({ g, p, V, shot });
  check(fight.win, 'boss ' + JSON.stringify([fight.time, fight.left, fight.health, fight.trace]));
  report.push(['Titan', fight.time, fight.health, fight.remaining, Math.round(fight.damage), fight.peak, damage]);
  // Regain the ring and follow it to the north gate.
  if (pl.pos.y < -0.5) {
    const i = nearest(r.pour);
    go(i < r.pour.length / 2 ? r.pour.slice(0, i + 1).reverse() : r.pour.slice(i));
  }
  const start = nearest(ring);
  go(start < 4 ? ring.slice(start, 5) : ring.slice(4, start + 1).reverse());
  go(r.lift.slice(2));
  // The route ends at the desk against the back rail.
  check(p.work('freight_go'), 'the lift button');
  for (let i = 0; i < 50 && !g.finished; i++) step([], false, 1);
  check(g.finished, 'report');
  report.push(['report', Math.round(elapsed + fight.time), spoken.length, storeRack?.taken, spoken.at(-1)], ['music', ...cues]);
}
return globalThis.style && globalThis.full ? { caseLines: [summary()] } : report;
