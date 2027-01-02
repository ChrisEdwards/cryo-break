// Habitation's quiet stretch, done wrong: shoot a robot in the truce, skip every scene, go to the sealed doors first, die in a scene.
//   npm run -s playtest -- habitation --intro --hud --fight --run scripts/playtests/habitation-quiet.js
// One line per case: a FAIL means the story can't go on, or the truce broke by itself.
const { at } = await import('/src/levels/habitation/layout.ts');
const s = g.script, pl = g.player, has = (f) => g.flags.has(f), out = [];
g.dialogue.sink.start = () => false;
const go = (p, look) => { pl.teleport(new V(...p), look ? Math.atan2(p[0] - look[0], p[2] - look[2]) : pl.yaw); };
const until = (test, limit = 60, keys = []) => { let t = 0; while (!test() && t < limit) { p.step(0.1, { keys }); t += 0.1; } return t < limit ? +t.toFixed(1) : null; };
const must = (name, ok, more = '') => { out.push(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); };
const skip = () => { p.step(0.3); p.step(1.6, { keys: ['Space'] }); p.step(0.2); };
const near = () => s.truce.calm.map(({ e }) => e);

s.skipTo('street'); p.step(0.5);
// They step out of your way, and go back when you have passed.
const porter = near().find((e) => e.type === 'porter'), stood = porter.pos.clone();
go(at(39, 268, 12), at(39, 272, 12)); p.step(2);
must('the Porter steps aside', porter.pos.distanceTo(stood) > 0.8, `${porter.pos.distanceTo(stood).toFixed(2)} m`);
go(at(39, 300, 12)); p.step(4);
must('and back again', porter.pos.distanceTo(stood) < 0.2);
must('nobody has woken', near().length === 2 && near().every((e) => !e.alerted));
// The sealed doors first: shut, and nobody speaks.
go(at(9, 31, 20)); p.step(4);
must('the doors wait for the message', !has('refused') && !g.guide.active);
// Home, every scene skipped.
go(at(49.5, 316.8, 12)); must('the bunk scene starts', until(() => g.guide.active?.id === 'bunk', 30) !== null);
pl.damage(9999, pl.pos); p.step(4);
must('dying in it brings it back', !pl.dead && !has('bunk_done'));
go(at(49.5, 316.8, 12)); until(() => g.guide.active?.id === 'bunk', 30); skip();
must('bunk skipped', has('bunk_done'));
go(at(46.6, 318.2, 12)); until(() => g.guide.active?.id === 'briggs', 10);
until(() => s.g.level.zones.find((z) => z.id === 'home').exposure < 0.1, 60); skip();
must('message skipped in the dark, and the lights come back', has('briggs_done') && g.level.zones.find((z) => z.id === 'home').exposure > 0.5);
go(at(9, 31, 20)); const wait = until(() => g.guide.active?.id === 'doors', 60);
must('straight to the doors: she still answers', wait !== null, `after ${wait} s of talk`);
skip(); must('doors skipped', has('refused'));
p.step(2); must('he waits for you to follow', !has('service_open'));
go(at(24.6, 42, 20), at(28, 48.6, 20)); const open = until(() => has('service_open'), 60); must('the service door opens', open !== null, `${open} s later`);
// Shoot one of the pair: both fight, the rest of the way still works.
const pair = near().filter((e) => e.pos.y > 19); pair[0].hp -= 1; p.step(0.3);
must('shoot one of the pair and both defend themselves', pair.length === 2 && pair.every((e) => e.alerted && !e.stowed), `${near().length} still calm`);
pl.god = true; go(at(34, 49, 20), at(37, 60, 20)); p.step(0.3);
must('over the line', has('crossed') && near().length === 0);
pl.god = false; pl.damage(9999, pl.pos); p.step(4);
must('a restart is behind the line', !pl.dead && Math.hypot(pl.pos.x, pl.pos.z) > 31 && pl.pos.y > 19);
return { caseLines: [...out, `${out.filter((l) => l.startsWith('FAIL')).length} of ${out.length} failed`] };
