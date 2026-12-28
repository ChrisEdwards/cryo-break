// foundry-refit --run scripts/playtests/foundry-doors.js
// The card doors: each says why it is shut, opens to its card as you walk up, and shuts behind you. The amber one leaves
// whoever is still on the line behind it. Also shoots a hit from each side, to see that the red is where it came from.
const pl = g.player, S = g.script, out = [], asked = [];
const say = g.hud.lockMsg.bind(g.hud);
g.hud.lockMsg = (text, card) => { asked.push(text); say(text, card); };
const at = (x, y, z, toX, toZ) => pl.teleport(new V(x, y, z), Math.atan2(x - toX, z - toZ));
const walk = (s) => { for (let t = 0; t < s; t += 0.05) p.step(0.05, { keys: ['KeyW'] }); };
const need = (ok, what) => { out.push([ok ? 'ok' : 'WRONG', what]); };
const blue = S.blue.middle, amber = S.amber.middle;
pl.god = true;
const front = (d) => at(blue.x + d, 0.08, blue.z, blue.x, blue.z);
front(5); walk(1.2);
need(asked.at(-1)?.startsWith('BLUE KEYCARD') && S.blue.shut, 'no card: ' + asked.at(-1));
g.cards.add('cyan'); front(9); p.step(3); front(4); walk(1.2);
need(asked.at(-1)?.includes('LEFT ON THE FLOOR') && S.blue.shut, 'robots left: ' + asked.at(-1));
for (const e of [...g.enemies]) if (!e.wave || e.wave.def.id === 'casting' ) g.removeEnemy(e);
g.emit('casting_live'); g.emit('casting_clear');
front(9); p.step(1);
need(S.blue.shut, 'clear, but nobody at it');
await shot('blue-shut'); front(7); walk(0.25); await shot('blue-opening'); walk(1.4);
need(pl.pos.x < blue.x - 0.5, 'walked through blue without a stop, now at x ' + pl.pos.x.toFixed(1));
for (let i = 0; i < 40; i++) p.step(0.05, { keys: ['KeyW'] });
p.step(1.5); need(S.blue.shut, 'blue shut behind');
// Straight to the amber door with the whole line still alive.
g.emit('drop0'); g.emit('drop1'); g.cards.add('amber');
const bay = new V(-65, -3, -115), way = bay.clone().sub(amber).setY(0).normalize(), from = amber.clone().addScaledVector(way, -8);
at(from.x, -2.92, from.z, bay.x, bay.z); p.step(1); await shot('amber-shut');
walk(0.6); await shot('amber-opening'); walk(0.9);
need(g.zone?.id === 'last', 'through amber with ' + g.enemies.filter((e) => !e.dead).length + ' still alive');
for (let i = 0; i < 160 && !g.guide.active; i++) p.step(0.05, { keys: i < 14 ? ['KeyW'] : [] });
need(g.guide.active?.id === 'satellite', 'the satellite scene starts'); p.step(1); need(S.amber.shut, 'amber shut behind');
g.guide.cancelAll();
// A blow from each side: ahead, right, behind, left. The shot is of the first frames after it.
for (const [name, x, z] of [['ahead', 0, -1], ['right', 1, 0], ['behind', 0, 1], ['left', -1, 0]]) {
  pl.god = false; pl.health = 100; pl.shield = 0; pl.hurtFlash = 0; p.step(1.2);
  const right = new V(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw)), ahead = pl.forward().setY(0).normalize();
  pl.damage(16, pl.pos.clone().addScaledVector(right, x * 3).addScaledVector(ahead, -z * 3));
  p.step(0.05); await shot('hit-' + name);
}
return out.concat([asked]);
