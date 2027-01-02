// habitation --intro --hud --fight. Get ahead of the dialogue, skip, dash under SPARK's
// moving shutter, then double back before the service door closes.
const { at, PADS } = await import('/src/levels/habitation/layout.ts');
const s = g.script, pl = g.player, log = [];
const check = (ok, label) => { if (!ok) throw Error(label + ' at ' + pl.pos.toArray()); log.push(label); };
const go = (r, b, y) => pl.teleport(new V(...at(r, b, y)), (b - 180) * Math.PI / 180);
const skip = () => { p.step(1.4, { keys: ['Space'] }); p.step(.8); };
pl.god = true;
g.dialogue.sink.start = () => false;
// -e 'globalThis.breakTruce = true' starts at the service door and hits each pair.
if (globalThis.breakTruce) {
  s.skipTo('walls'); p.step(.4);
  const hit = e => e.damage({ amount: 10, point: e.chest, dir: e.chest.clone().sub(pl.eye()).normalize(), kind: 'bolt' });
  check(s.truce.standing === 4, 'one pair on the street and one at the door');
  const [porter, attendant, bulwark, guard] = s.truce.calm.map(x => x.e);
  go(39, 300, 12); hit(attendant); p.step(.3);
  check(s.truce.standing === 3 && !attendant.stowed, 'only the street Attendant wakes');
  go(44.4, 316.75, 12); p.step(8);
  check(Math.hypot(attendant.pos.x, attendant.pos.z) < 41.5, 'Attendant stays outside home');
  go(24.6, 35, 20); p.step(2.4);
  const dir = bulwark.chest.clone().sub(pl.eye()).normalize();
  pl.yaw = Math.atan2(-dir.x, -dir.z); pl.pitch = Math.asin(dir.y);
  p.step(.45, { fire: true }); p.step(.45);
  check(bulwark.shieldState.frac < 1 && bulwark.hp === bulwark.maxHp, 'shot absorbed by shield');
  check(s.truce.standing === 1 && !guard.stowed && !bulwark.stowed && porter.stowed, 'both guards defend, distant Porter stays calm');
  go(34, 49, 20); p.step(.5);
  pl.god = false; pl.damage(9999, pl.pos);
  check(pl.dead, 'died just over the line');
  p.step(4);
  check(!pl.dead && g.zone.id === 'walls' && s.doors.service.shut, 'resumed behind the walls');
  return { caseLines: log };
}
s.skipTo('street');
go(9, 30, 20); p.step(4);
check(!g.guide.active && !g.flags.has('refused') && s.doors.service.shut, 'early visit stays quiet');
for (const [from, to] of PADS.slice(0, 2)) {
  pl.teleport(new V(...from), 0); p.step(1.6);
  check(pl.pos.distanceTo(new V(...to)) < .2, 'landed on track from ' + from);
}
go(50, 316.75, 12); p.step(12);
check(g.guide.frame.id === 'bunk', 'bunk started');
skip();
go(46.6, 318, 12); p.step(2);
check(g.guide.frame.id === 'briggs', 'message after bunk skip');
g.restartCheckpoint(); p.step(.9);
go(46.6, 318, 12); p.step(1);
check(g.guide.frame.id === 'briggs', 'message after restart');
skip();
go(9, 30, 20); p.step(40);
check(g.guide.frame.id === 'doors', 'refusal after message skip');
skip();
go(26.9, 48.65, 20);
for (let i = 0; i < 300 && s.doors.service.travel < .63; i++) p.step(.1);
check(s.truce.standing === 4, 'both pairs still calm');
p.step(.18, { keys: ['KeyW', 'ShiftLeft'] });
check(Math.hypot(pl.pos.x, pl.pos.z) > 32.6 && s.doors.service.travel < .9 && g.flags.has('crossed'), 'dash under opening shutter ends truce');
check(s.truce.standing === 0 && g.flags.has('tram_called'), 'guards turn and tram called');
pl.yaw += Math.PI / 2; p.step(1.5, { keys: ['KeyW', 'ShiftLeft'] });
go(39, 246, 12); p.step(.5);
check(g.zone.id === 'street' && !s.doors.service.shut, 'backtracked while still open');
g.restartCheckpoint(); p.step(.5);
check(g.zone.id === 'walls' && s.doors.service.shut, 'restart beyond the yellow line');
return { caseLines: log };
