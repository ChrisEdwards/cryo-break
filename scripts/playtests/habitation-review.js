// habitation --intro --hud --fight. Reverse dash as the shutters drop, then restart in flight.
const { at, bearing } = await import('/src/levels/habitation/layout.ts');
const s = g.script, pl = g.player, log = [];
const radius = () => Math.hypot(pl.pos.x, pl.pos.z);
const check = (ok, label) => { if (!ok) throw Error(label + ' at ' + pl.pos.toArray()); log.push(label); };
const face = (from, to) => { pl.teleport(new V(...from), Math.atan2(from[0] - to[0], from[2] - to[2])); p.step(.05); };
pl.god = true;
for (const [stage, door, from, to, inside] of [
  ['dining', 'dining', at(41, 49.8, 0), at(41, 42, 0), () => bearing(pl.pos.x, pl.pos.z) > 43],
  ['commons', 'mess', at(25.4, 118, 4), at(35, 118, 4), () => radius() < 30],
  ['terminal', 'terminal', at(21.6, 165.5, 28), at(32, 165.5, 28), () => radius() < 24],
]) {
  s.skipTo(stage); p.step(1.3);
  face(from, to);
  p.step(.25, { keys: ['KeyW', 'ShiftLeft'] }); p.step(.6);
  check((s.doors[door] ?? s.high.doors[door]).shut && inside(), door + ' held against a dash');
  const before = pl.pos.clone();
  p.step(.5, { keys: ['KeyS'] });
  check(inside() && pl.pos.distanceTo(before) > 2, door + ' released the player');
  g.restartCheckpoint(); p.step(.5);
  check(g.zone.id === stage && inside(), stage + ' restart inside');
  if (stage === 'commons') {
    g.emit('commons_clear'); p.step(.5);
    g.restartCheckpoint(); p.step(1.2);
    check(g.guide.active?.id === 'arch', 'arch shot after restart');
    p.step(1.2, { keys: ['Space'] }); p.step(1);
    check(!g.guide.busy && g.flags.has('arch_shown'), 'one skip ends the arch shot');
  }
}
s.skipTo('tram'); p.step(2);
face(at(5.8, 355, 37), at(0, 355, 37));
p.step(.4, { keys: ['KeyW'] }); p.step(2);
g.restartCheckpoint(); p.step(1);
check(s.high.tram.risen > 2 && radius() < 3.6 && Math.abs(pl.pos.y - s.high.tram.height) < .1, 'restart aboard moving tram');
p.step(6);
check(g.finished, 'finished');
return { caseLines: log };
