// Add --size 1600x900 -e 'globalThis.PICTURES = true' for entry pairs. Add --sheet for the contact sheet.
const { director: d, player, script } = g, core = d.core, log = [], errors = [], said = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };
const coords = v => v.toArray().map(x => +x.toFixed(2)).join();
let until = 0;
g.dialogue.sink.start = l => { said.push(l); until = g.time.now + 1; return true; };
g.dialogue.sink.voiceBusy = () => g.time.now < until;
const reset = () => {
  c.heat(0);
  p.step(0.6); // let the band fall before leaving a protected scene
  p.camera();
  g.guide.cancelAll();
  d.standDown();
  p.clearRobots();
  p.step(0.6);
  for (let i = 0; i < 30 && d.ports.some(port => port.busy); i++) p.step(0.1);
  // Independent first visits. A recently used port otherwise loses up to 12 points.
  for (const port of d.ports) port.lastUsed = -1e9;
  core.spent = core.cooldown = 0;
};
const places = {
  racks: [-39, 2, 24], trench: [-39, -3, 18],
  east: [-32, 0, -45], west: [-74, 0, -25],
  line: [-103, -3, -55], store: [-110, 3, -72],
  service: [-68, 0, -16],
};
// Carry HIGH through the Crib. Leave the last pupil alive past the full warning.
p.pose(places.service, places.west);
c.heat(0.9);
p.step(4.2);
const lesson = script.crawlers;
check(lesson.length === 3 && lesson.every(e => !e.stowed && !e.dead), 'lesson did not unfold');
for (const e of lesson.slice(0, 2)) g.removeEnemy(e);
p.step(1);
check(script.squadsHeld() && !g.flags.has('casting_live') && !core.stats.promised, 'interrupted lesson');
g.removeEnemy(lesson[2]);
p.step(0.6);
check(g.flags.has('casting_live') && d.inbound && core.stats.promised === 1, 'no promise after lesson');
log.push('hot arrival waited for casting_live');

const peak = { calls: 0, triangles: 0 };
function cost(id) {
  p.render();
  const f = c.render(), calls = f.calls - f.shadowCalls, triangles = f.triangles - f.shadowTriangles;
  if (calls > peak.calls) Object.assign(peak, { calls, drawsAt: id });
  if (triangles > peak.triangles) Object.assign(peak, { triangles, trisAt: id });
}
// Exercise all three gate loads without changing the level's port scores or composition table.
for (const [id, from, roll] of [...Object.entries(places), ['service', places.service, 0.72], ['service', places.service, 0.95]]) {
  core.rng = () => roll ?? 0;
  reset();
  const port = d.ports.find(x => x.def.id === id), gate = id === 'service', at = port.mouth.clone();
  p.pose(from, at.toArray());
  p.step(0.5);
  g.dialogue.clear();
  const eye = player.eye().clone();
  if (globalThis.PICTURES && !roll) {
    if (gate) p.camera([-66, 2.4, -14], [-77, 2.3, -11]);
    else p.camera(at.clone().lerp(eye, 0.34).toArray(), at.clone().setY(at.y - 0.55).toArray());
    await shot(id + '-rest');
  }
  c.heat(0.7);
  for (let i = 0; i < 60 && !d.inbound; i++) p.step(1/60);
  const start = g.time.now;
  const promise = d.inbound;
  if (promise?.port !== port) throw Error(id+' '+roll+' '+port.state+' got '+promise?.port.def.id+' '+g.zone.id+' '+coords(player.pos)+' '+JSON.stringify([d.view(0).held,d.view(0).enabled,d.view(0).hot,d.view(0).active,core.left,core.out])+' '+JSON.stringify(errors));
  const s = promise.squad;
  check(s.units[0] === (!roll ? 'crawler' : roll < 0.8 ? 'bulwark' : 'strider'), id+' load '+s.units);
  while (s.phase === 'inbound' && g.time.now - start < 6) p.step(1/60);
  const elapsed = g.time.now - start;
  check(s.phase === 'open' && Math.abs(elapsed - 4.6) < 0.025, id+' warning '+elapsed);
  c.heat(0);
  const landed = new Map(), reached = new Set();
  for (let i = 1; i <= 120; i++) {
    p.step(0.05);
    if (globalThis.PICTURES && !roll && i === (gate ? 29 : 14)) {
      await shot(id + '-open');
      p.camera();
    }
    for (const e of d.live()) {
      if (!Number.isFinite(e.pos.length()) || e.pos.y < -4) throw Error(id+' lost '+coords(e.pos));
      if (e.air || e.suspended || e.egress) continue;
      if (!landed.has(e)) {
        const floor = id === 'trench' || id === 'line' ? -3 : from[1];
        const feet = e.pos.y + e.centerY - e.radius - e.halfH;
        check(Math.abs(feet - floor) < 0.35, id+' off floor '+coords(e.pos));
        landed.set(e, [i/20,coords(e.pos)]);
      }
      if (e.canSee() && (e.pos.distanceTo(player.pos) < 6 || e.type !== 'crawler' || e.mode === 'burst')) reached.add(e);
    }
    if ([12,35,65,100].includes(i)) cost(id);
  }
  const expected = roll ? 3 : 2;
  check(landed.size === expected && reached.size === expected && d.live().length === expected,
    id+' landed '+JSON.stringify([...landed.values()])+' end '+d.live().map(e=>[e.type,e.mode,coords(e.pos),reached.has(e)]));
  log.push(id+' '+s.units[0]+' '+elapsed.toFixed(2)+'s, down '+Math.max(...[...landed.values()].map(v=>v[0]))+'s');
}
check(said.filter(l => l.text.includes('brings friends')).length === 1, 'reply '+said.map(l=>l.text));

const first = said.findIndex(l => l.opts.key?.startsWith('squad_'));
check(first >= 0 && said[first+1]?.text.includes('brings friends'), 'broadcast order');
const promiseAtGate = () => {
  core.rng = () => 0.95; // full three-unit gate release for the jam and restart
  reset();
  player.teleport(new V(...places.service), 2.46);
  p.step(0.6);
  g.dialogue.clear();
  c.heat(0.7);
  for (let i = 0; i < 120 && !d.inbound; i++) p.step(1/60);
  if (d.inbound?.port.def.id !== "service") throw Error('no warning after '+log.at(-1)+' '+JSON.stringify([g.zone.id,coords(player.pos),d.view(0).held,d.view(0).hot,core.cooldown,core.out,script.squadsHeld(),g.guide.active?.id,errors]));
};
const held = (name, enter) => {
  promiseAtGate();
  const { promised, refunded } = core.stats;
  enter();
  p.step(0.6);
  check(!d.inbound && core.stats.promised === promised && core.stats.refunded === refunded + 1 && core.left === 5, name+' warning '+JSON.stringify([d.inbound?.squad.id,promised,core.stats.promised,refunded,core.stats.refunded,core.left,script.squadsHeld()]));
  log.push(name+' stood down');
};
for (const id of ['channel','control','crib','last','tunnel','loader','lift']) {
  held(id, () => player.teleport(new V(...g.level.zones.find(z => z.id === id).checkpoint), 0));
  check(g.zone.id === id, id+' went to '+g.zone.id);
}
for (const [name, at] of Object.entries({
  stairs: [-43,6,4.93], track: [-37.58,18.4,-2.87], cab: [-72.95,16,-28.67],
})) held(name, () => player.teleport(new V(...at), 0));
held('satellite', () => g.guided([-60,1,-20], [], { id: 'satellite', hold: 2 }));
held('freight-door', () => { g.flags.add('casting_clear'); g.emit('freight_open'); });
promiseAtGate();
p.step(6.2);
check(d.live().length > 0 && d.live().length < 3, 'jam should interrupt release');
player.teleport(new V(-97,0,-32), 0);
p.step(2);
check(g.flags.has('freight_jammed') && core.out === 0 && !g.enemies.some(e => d.owns(e)), 'freight jam');
log.push('jam recalled gate');
promiseAtGate();
c.heat(0);
p.step(8.5);
check(d.live().length === 3, 'no squad at death');
g.checkpoint.pos.copy(player.pos);
g.playerDied();
p.step(3);
check(!player.dead && !d.inbound && core.cooldown > 12 && d.live().every(e => e.pos.distanceTo(player.pos) >= 8), 'restart');
log.push('death and restart');
held('inbound', () => { script.inbound = true; });
script.inbound = false;
held('after Titan', () => g.flags.add('titan_dead'));
check(peak.calls < 300 && peak.triangles < 1500000, 'view budget');
if (errors.length) return { error: errors.join(' | '), log, peak };
return { caseLines: [...log, 'Peak '+peak.calls+' draws at '+peak.drawsAt+', '+peak.triangles+' triangles at '+peak.trisAt] };
