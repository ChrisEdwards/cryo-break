// habitation --intro --hud --fight. Get ahead of the dialogue, skip, dash under SPARK's
// moving shutter, then double back before the service door closes.
const { at, PADS } = await import('/src/levels/habitation/layout.ts');
const s = g.script, pl = g.player, log = [];
const check = (ok, label) => { if (!ok) throw Error(label + ' at ' + pl.pos.toArray()); log.push(label); };
const go = (r, b, y) => pl.teleport(new V(...at(r, b, y)), (b - 180) * Math.PI / 180);
const skip = () => { p.step(1.4, { keys: ['Space'] }); p.step(.8); };
pl.god = true;
g.dialogue.sink.start = () => false;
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
