// Upper Habitation, yellow line to tram, by a test player who walks the robots' own routes and shoots back.
//   npm run -s playtest -- habitation --intro --hud --fight --run scripts/playtests/habitation-high.js
// globalThis: trial (seed), from ('walls', 'fans', 'filters', 'laundry', 'terminal'… as in ?at=), to (a flag to stop at), god, film (a picture every n s, with --sheet),
// reversePins, restarts (true for death at every stage or 'manual' for checkpoint restart), clumsy (slow, wide aim). Prints when each thing happened, what it cost, and where it got stuck.
const nav = await import('/src/levels/habitation/navigation.ts'),
  L = await import('/src/levels/habitation/layout.ts');
const { groundNavigation } = await import('/src/levels/hydroponics/ground-navigation.ts');
const { at } = L,
  O = globalThis,
  pl = g.player,
  w = g.weapons,
  s = g.script;
// With --sheet and globalThis.entries=true, show the real crews and sample twelve frames per shot.
if (O.entries) {
  const spots = (await (await fetch('/src/levels/habitation/playtest-high.json')).json()).spots;
  const caseLines = [];
  for (const stage of ['walls', 'fans', 'filters', 'laundry', 'muster', 'terminal']) {
    s.skipTo(stage);
    p.step(0.15);
    const name = stage + '-entry',
      { from, at } = spots[name];
    p.pose(from, at);
    p.step(0.12);
    p.render();
    const frames = [];
    for (let i = 0; i < 12; i++) {
      p.step(1 / 60);
      p.render();
      const { calls, triangles, shadowCalls } = c.render();
      frames.push([calls, calls - shadowCalls, triangles]);
    }
    caseLines.push(name + ' (calls, without shadows, tris) ' + frames.sort((a, b) => a[0] - b[0])[6]);
    await shot(name);
  }
  return { caseLines };
}
const routes = [
  ...nav.GROUNDS.filter((x) => ['walls', 'filters', 'laundry', 'terminal'].includes(x.id)).flatMap((x) => x.routes),
  [at(8.2, 1.3, 37), at(8.2, 355, 37), at(1.5, 355, 37)],
];
const way = groundNavigation(g.physics, routes),
  nodes = routes.flat().map((q) => new V(...q));
let seed = O.trial ?? 1,
  error = new V(),
  t0 = g.time.now,
  deaths = 0;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
pl.god = !!O.god;
const log = [],
  said = [],
  hits = {},
  now = () => Math.round(g.time.now - t0),
  has = (f) => g.flags.has(f);
const add = g.flags.add.bind(g.flags),
  skipFlags = /^(ev:|zone:|did_|told_|heat)/;
let lost = 0,
  moved = t0; // when the last flag came: 130 s without one (the message takes 70) is a stall

g.flags.add = (f) => {
  if (!g.flags.has(f) && !skipFlags.test(f) && f !== 'exit' && now() > 0) {
    log.push(`${now()}s ${f} (-${Math.round(g.stats.damageTaken - lost)}, hp ${Math.round(pl.health)})`);
    lost = g.stats.damageTaken;
    moved = g.time.now;
  }
  return add(f);
};
g.dialogue.sink.start = (l) => {
  said.push(`${now()}s ${l.who}: ${l.text.slice(0, 46)}`);
  g.hud.subtitle(l);
  return false;
}; // read, not heard: stepped play outruns the audio
const wake = s.truce.wake.bind(s.truce);
s.truce.wake = (near, reach) => {
  if (reach < 100)
    log.push(
      `${now()}s truce broken: ${s.truce.calm.map(({ e }) => `${e.type} ${Math.round(e.hp)}/${e.maxHp} frost ${e.frost.toFixed(2)} frozen ${e.frozen}${e.dead ? ' dead' : ''} @${e.pos.toArray().map((n) => n.toFixed(1))}`).join('; ')}; you @${pl.pos.toArray().map((n) => n.toFixed(1))}`,
    );
  wake(near, reach);
};
const waiting = new Set(g.waves.flatMap((x) => x.stages.flat()));
const early = () => {
  for (const e of waiting)
    if (!e.stowed || e.alerted || e.dead) {
      waiting.delete(e);
      const x = g.waves.find((y) => y.stages.flat().includes(e));
      if (x && x.idx < 0)
        log.push(
          `${now()}s WOKE EARLY: ${x.def.id} ${e.type} ${Math.round(e.hp)}/${e.maxHp} frozen ${e.frozen.toFixed(1)} @${e.pos.toArray().map((n) => n.toFixed(1))}, you @${pl.pos.toArray().map((n) => n.toFixed(1))}`,
        );
    }
};
let acting;
const watch = (e) => {
  const think = e.think.bind(e);
  e.think = (dt) => {
    acting = e;
    try {
      think(dt);
    } finally {
      acting = undefined;
    }
  };
  return e;
};
g.enemies.forEach(watch);
const spawn = g.spawnEnemy.bind(g);
g.spawnEnemy = (...a) => watch(spawn(...a));
const hurt = pl.damage.bind(pl);
pl.damage = (n, from) => {
  const before = g.stats.damageTaken;
  hurt(n, from);
  const paid = g.stats.damageTaken - before;
  if (paid) {
    const k = acting?.type ?? 'shot';
    hits[k] = Math.round((hits[k] ?? 0) + paid);
  }
};
const turn = (a, k) => Math.max(-k, Math.min(k, Math.atan2(Math.sin(a), Math.cos(a))));
const aim = (to, k = O.clumsy ? 0.2 : 0.34) => {
  const d = to.clone().sub(pl.eye()).add(error);
  pl.yaw += turn(Math.atan2(-d.x, -d.z) - pl.yaw, k);
  pl.pitch += turn(Math.atan2(d.y, Math.hypot(d.x, d.z)) - pl.pitch, k);
  return pl.forward().dot(d.normalize());
};
const keysTo = (to, sharp) => {
  const d = to.clone().sub(pl.pos).setY(0);
  if (d.length() < 0.12) return [];
  if (sharp && d.length() > 0.3 && Math.abs(turn(Math.atan2(-d.x, -d.z) - pl.yaw, 9)) > 0.5) return [];
  d.normalize();
  const f = -Math.sin(pl.yaw) * d.x - Math.cos(pl.yaw) * d.z,
    r = Math.cos(pl.yaw) * d.x - Math.sin(pl.yaw) * d.z;
  return [...(Math.abs(f) > 0.4 ? [f > 0 ? 'KeyW' : 'KeyS'] : []), ...(Math.abs(r) > 0.4 ? [r > 0 ? 'KeyD' : 'KeyA'] : [])];
};
const nextPin = () => (O.reversePins && !has('pin1') ? 1 : s.high.filter.target);
const goal = () =>
  new V(
    ...(has('tram_open')
      ? at(1, 355, 37)
      : has('terminal_in')
        ? at(8.2, 350, 37)
        : !has('crossed')
          ? at(35, 48.65, 20)
          : !has('chamber')
            ? L.chamberAt(39, -8, 18)
            : !has('walls_b_clear') || !has('walls_a_clear')
              ? at(41, 120, 18)
              : nextPin() === 0
                ? at(43, 147, 18)
                : nextPin() === 1
                  ? at(35, 158, 24)
                  : !has('climbing')
                    ? at(43, 176, 24)
                    : at(20, 227, 28)),
  );
const died = new Set();
let roam,
  roamAt = 0,
  delay = 0,
  last,
  still = t0,
  was = pl.pos.clone(),
  film = 0;
const stop = () => g.finished || has(O.to ?? 'nothing') || g.time.now - moved > 130;
s.skipTo(O.from ?? 'walls');
const limit = O.limit ?? 900;
for (let i = 0; g.time.now - t0 < limit && !stop(); i++) {
  if (O.film && g.time.now - t0 >= film) {
    film += O.film;
    p.render();
    await shot(`${now()}s ${g.zone?.id} ${Math.round(pl.health)}hp`);
  }
  if (pl.dead) {
    deaths++;
    log.push(`${now()}s DIED at ${pl.pos.toArray().map(Math.round)}`);
    p.step(3);
    continue;
  }
  const stage = has('board_live')
    ? 'platform'
    : has('terminal_in')
      ? 'terminal'
      : has('pin0') && has('pin1') && !has('climbing')
        ? 'both pins'
        : has('pin0') !== has('pin1')
          ? 'one pin'
          : has('crossed') && !has('chamber')
            ? 'intake'
            : g.zone?.id;
  if (O.restarts && stage && !died.has(stage) && !g.guide.active && !s.high.leaving && !has('tram_open')) {
    died.add(stage);
    log.push('restart ' + stage);
    if (O.restarts === 'manual') g.restartCheckpoint();
    else pl.damage(9999, pl.pos);
    continue;
  }
  const live = g.waves
    .filter((x) => x.idx >= 0 && !x.done)
    .flatMap((x) => x.stages.flat())
    .concat(g.enemies.filter((e) => e.alerted))
    .filter((e, k, a) => !e.dead && !e.hold && !e.stowed && a.indexOf(e) === k)
    .sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos));
  const seen = live.filter((e) => g.physics.los(pl.eye(), e.chest)),
    foe = seen.find((e) => e.mode === 'latched' || e === last) ?? seen[0];
  const running = !has('chamber');
  let to = goal();
  if (live.length && !running && !has('tram_open')) {
    if (!roam || g.time.now > roamAt || roam.distanceTo(pl.pos) < 1) {
      const mark = foe ?? live[0],
        near = nodes.filter((n) => {
          const d = n.distanceTo(mark.pos);
          return d > (foe ? 6 : 0) && d < 13 && Math.abs(n.y - mark.pos.y) < 6;
        });
      roam = near[Math.floor(random() * near.length)] ?? mark.pos.clone();
      roamAt = g.time.now + (foe ? 1.6 : 4);
    }
    to = roam;
  }
  const point = way(pl.pos, to, true) ?? to;
  const shootingPin = !live.length && g.zone?.id === 'filters' && nextPin() >= 0 && to.distanceTo(pl.pos) < 2.5;
  if (!foe && !shootingPin) (error.set(0, 0, 0), point.distanceTo(pl.pos) > 0.5 && aim(point.clone().setY(point.y + 1.5), 0.6));
  const keys = keysTo(point, !foe);
  let fire = false;
  if (foe) {
    if (foe !== last) {
      last = foe;
      delay = g.time.now + (O.clumsy ? 0.8 : 0.35) + random() * 0.3;
    }
    const d = foe.pos.distanceTo(pl.pos);
    if (i % 4 === 0) error.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(Math.min(2.6, d * (O.clumsy ? 0.16 : 0.09)));
    const gun =
      w.lanceAmmo && foe.maxHp > 80 && !foe.frozen && d > 6
        ? 'lance'
        : w.coolant && w.owned.has('quench') && !foe.frozen && d > 3 && d < 15 && foe.maxHp > 80
          ? 'quench'
          : d < 9 && w.cells >= 4
            ? 'scatter'
            : 'pulse';
    if (w.current !== gun && w.owned.has(gun) && i % 3 === 0) w.switchTo?.(gun) ?? w.select?.(gun);
    fire = aim(foe.chest) > 0.985 && g.time.now > delay && !(w.heat > 0.86) && i % 7 < 5;
    if (foe.mode === 'tell' || foe.mode === 'windup' || i % 31 === 0) keys.push(i % 2 ? 'ShiftLeft' : 'Space');
  }
  if (shootingPin) {
    const pin = new V(...L.pins[nextPin()]);
    keys.length = 0;
    error.set(0, 0, 0);
    if (w.current !== 'pulse') w.select('pulse');
    fire = aim(pin) > 0.999 && i % 5 < 3;
  }
  if (g.guide.active || live.length || pl.pos.distanceTo(was) > 0.02) still = g.time.now;
  if (g.time.now - still > 45) {
    const feel = [];
    for (let a = 0; a < 360; a += 45) {
      const d = new V(Math.sin(a / 57.3), 0, Math.cos(a / 57.3));
      for (const h of [0.3, 1]) {
        const hit = g.physics.ray(pl.pos.clone().setY(pl.pos.y + h), d, 1.5, 0xffffffff, pl.collider);
        if (hit && hit.dist > 0.01) feel.push(`${a}deg ${h}m: ${hit.dist.toFixed(2)}`);
      }
    }
    p.render();
    await shot('stuck');
    log.push(`${now()}s keys ${keysTo(point, true)} yaw ${pl.yaw} restrained ${JSON.stringify([...(g.restraint.held ?? [])])} touching ${feel}`);
    log.push(
      `${now()}s STUCK at ${pl.pos.toArray().map((n) => n.toFixed(1))} for ${to.toArray().map((n) => n.toFixed(1))}, waypoint ${point.toArray().map((n) => n.toFixed(1))}`,
    );
    break;
  }
  was.copy(pl.pos);
  early();
  p.step(!foe && point.distanceTo(pl.pos) < 1.3 ? 0.03 : 0.1, { keys, fire }); // small steps near a waypoint: 0.1 s is a metre
}
if (!g.finished && !has(O.to ?? 'nothing'))
  log.push(
    `${now()}s NOT FINISHED: zone ${g.zone?.id}, at ${pl.pos.toArray().map((n) => n.toFixed(1))}, awake ${g.enemies.filter((e) => e.alerted && !e.dead && !e.hold).map((e) => `${e.type}@${e.pos.toArray().map((n) => n.toFixed(1))}`)}, guide ${!!g.guide.active}, left ${g.waves
      .filter((x) => x.idx >= 0 && !x.done)
      .flatMap((x) =>
        x.stages
          .flat()
          .filter((e) => !e.dead)
          .map((e) => `${x.def.id}:${e.type}@${e.pos.toArray().map((n) => n.toFixed(1))} ${e.mode ?? ''}${e.hold ? ' held' : ''}`),
      )
      .join('; ')}`,
  );
return {
  caseLines: [
    `${g.finished ? 'finished' : 'stopped'} in ${now()}s, ${deaths} deaths, ${Math.round(g.stats.damageTaken)} damage ${JSON.stringify(hits)}`,
    ...log,
    ...(O.lines ? said : [`${said.length} lines said`]),
  ],
};
