// Exercise the real scene triggers, speech queue, skips and report without fighting the crews.
const pl = g.player,
  out = [];
pl.god = true;
g.dialogue.sink.start = () => false;
const move = (x, y, z) => {
  pl.teleport(new V(x, y + 0.1, z), 0);
  p.step(0.35);
};
const check = (ok, id) => {
  if (!ok) throw Error(id + ' ' + JSON.stringify([out, g.zone?.id, g.guide.active?.id, [...g.flags]]));
};
const scene = async (id, limit) => {
  check(g.guide.active?.id === id, id);
  let t = 0;
  const active = g.guide.active;
  while (g.guide.active && t < limit) {
    if (!globalThis.skipFoundry && [1, 8, 10, 11, 12, 13, 19, 28, 31, 48].includes(t)) await shot(id + t);
    p.step(1, { keys: globalThis.skipFoundry ? ['Space'] : [] });
    t++;
  }
  out.push([id, t, active.reason]);
  check(active.reason === (globalThis.skipFoundry ? 'skipped' : 'done'), id + ' end');
  p.step(0.6);
};
move(-18, 2, -8);
await scene('loader', 40);
check(g.flags.has('loader_seen'), 'walk');
g.emit('clear_hooks0');
g.emit('clear_hooks1');
g.cards.add('amber');
g.emit('clear_cache');
move(-68, -3, -111);
check(!g.flags.has('bay_clear'), 'early dispatch');
await scene('satellite', 140);
check(g.flags.has('bay_clear'), 'amber locked');
g.restartCheckpoint();
p.step(0.5);
check(!g.guide.active, 'replayed satellite');
move(-75.4, -2.4, -63.7);
pl.yaw = -2.89;
pl.pitch = -0.16;
p.step(0.2);
await shot('tunnel');
p.step(1, { keys: ['KeyW'] });
check(g.script.titan, 'entry');
p.step(3);
g.script.titan.damage({ amount: 1e6, point: g.script.titan.chest, dir: new V(0, 0, 1), kind: 'lance' });
p.step(8);
move(-30.2, 0, -72.2);
check(!g.guide.active, 'the lift left without its button');
check(p.work('freight_go'), 'the lift button');
for (let i = 0; i < 40 && !g.guide.active; i++) p.step(0.2); // the lift leaves once SPARK has finished
await scene('freight', 40);
p.step(1.5);
check(g.finished, 'report');
return out;
