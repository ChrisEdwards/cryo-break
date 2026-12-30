// Death and a manual checkpoint restart with live encounters and unfinished scenes.
const pl = g.player,
  f = g.script,
  out = [];
const snap = (label) => [label, g.zone?.id, ...pl.pos.toArray().map(Math.round)];
const check = (ok, why) => {
  if (!ok) throw Error(JSON.stringify([why, out, snap('now'), [...g.flags]]));
};
const tp = ([x, y, z]) => {
  pl.teleport(new V(x, y + 0.1, z), 0);
  p.step(0.45);
};
const hurt = (e) => {
  if (!e.dead) e.damage({ amount: 9999, point: e.chest.clone(), dir: new V(1, 0, 0), kind: 'bolt' });
};
const kill = (id) => {
  const w = g.waves.find((x) => x.def.id === id);
  for (let i = 0; i < 8 && !w.done; i++) {
    for (const e of [...w.alive]) hurt(e);
    p.step(2);
  }
  check(w.done, id + ' stalled');
};
function restart(label) {
  const flags = [...g.flags],
    cards = [...g.cards];
  for (const death of [true, false]) {
    const checkpoint = g.checkpoint.pos.clone();
    if (death) {
      pl.god = false;
      pl.damage(9999);
      p.step(3);
    } else g.restartCheckpoint();
    pl.god = true;
    p.step(0.25);
    check(
      !pl.dead && pl.pos.distanceTo(checkpoint) < 2,
      label + ' restart ' + death + ' expected ' + checkpoint.toArray(),
    );
    check(
      flags.filter((x) => x.endsWith('_clear') || x === 'loader_seen').every((x) => g.flags.has(x)) &&
        cards.every((c) => g.cards.has(c)),
      label + ' state',
    );
  }
  out.push(snap(label));
}
function skip(id) {
  check(g.guide.active?.id === id, id);
  p.step(1.3, { keys: ['Space'] });
  p.step(0.6);
  check(!g.guide.active, 'failed skip ' + id);
}
pl.god = true;
const { routes: r } = await (await fetch('/src/levels/foundry-refit/playtest.json')).json();
tp(r['channel-control'][5]);
restart('channel');
tp(r['channel-control'][5]); // a restart puts you back at the pipe, short of the fight
kill('channel');
tp([-18, 2, -8]);
restart('window');
tp([-18, 2, -8]);
skip('loader');
tp(r.trench[3]);
restart('gallery');
kill('gallery');
tp([-68.5, 2, 14]);
tp(r.crib[2]);
restart('crib');
tp(r.crib[3]);
p.step(5);
f.crawlers.forEach(hurt);
p.step(2);
tp(r.ring[0]);
restart('casting');
kill('casting');
tp(r.low[2]);
restart('line');
kill('hooks0');
tp(r.store[6]);
restart('second');
kill('hooks1');
tp(r.loft[6]);
check(g.cards.has('amber'), 'amber');
kill('cache');
tp(r.bay[1]);
restart('satellite');
check(!g.flags.has('bay_clear'), 'early dispatch');
tp(r.bay[1]);
skip('satellite');
restart('released');
tp(r.tunnel[4]);
restart('dispatch');
tp(r.tunnel.at(-3));
restart('bend');
pl.yaw = -2.89;
p.step(1, { keys: ['KeyW'] });
check(f.titan, 'boss');
restart('boss');
check(!f.titan, 'old boss');
pl.yaw = -2.89;
p.step(1, { keys: ['KeyW'] });
check(f.titan, 'new boss');
p.step(2);
f.titan.damage({ amount: 1e6, point: f.titan.chest, dir: new V(0, 0, 1), kind: 'lance' });
p.step(0.2);
check(g.flags.has('titan_dead'), 'kill');
restart('victory');
p.step(6);
tp(r.lift.at(-1));
check(!g.guide.active, 'left without the button');
check(p.work('freight_go'), 'the lift button');
for (let i = 0; i < 40 && !g.guide.active; i++) p.step(0.2); // the lift leaves once SPARK has finished
restart('ride');
tp(r.lift.at(-1));
check(!g.guide.active, 'left without the button');
check(p.work('freight_go'), 'the lift button');
for (let i = 0; i < 40 && !g.guide.active; i++) p.step(0.2); // the lift leaves once SPARK has finished
skip('freight');
p.step(2);
check(g.finished, 'no report');
return out;
