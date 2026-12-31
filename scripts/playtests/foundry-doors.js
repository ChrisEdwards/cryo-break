// foundry-refit --run scripts/playtests/foundry-doors.js
// The stair interlock, freight checkpoint and jam. The amber door leaves
// whoever is still on the line behind it. Also shoots a hit from each side, to see that the red is where it came from.
const pl = g.player, S = g.script, out = [], asked = [];
const say = g.hud.lockMsg.bind(g.hud);
g.hud.lockMsg = (text, card) => { asked.push(text); say(text, card); };
const at = (x, y, z, toX, toZ) => pl.teleport(new V(x, y, z), Math.atan2(x - toX, z - toZ));
const walk = (s) => { for (let t = 0; t < s; t += 0.05) p.step(0.05, { keys: ['KeyW'] }); };
const need = (ok, what) => { if (!ok) throw Error(what+' '+pl.pos.toArray()); out.push(what); };
const blue = S.blue.middle, amber = S.amber.middle;
pl.god = true;
const front = (d) => at(blue.x + d, 0.08, blue.z, blue.x, blue.z);
const reset = (stage) => {
  for(const death of [false,true]){
    if(death){g.playerDied();p.step(2.6);} else g.restartCheckpoint();
    p.step(0.15);
    need(!pl.dead && pl.pos.distanceTo(g.checkpoint.pos)<0.4,stage+(death?' death':' restart'));
  }
};
g.emit('casting_live');
front(5);walk(1.2);
need(asked.at(-1)?.includes('LEFT ON THE FLOOR') && S.blue.shut, 'robots left: ' + asked.at(-1));
at(-37.25,2.05,-1.812,-36.17,3.55); walk(0.85);
need(S.steps.shut && pl.pos.z<0.3,'stair shutter during first fight');
at(-72.95,16.04,-28.67,-73.46,-27.93);p.step(0.2);
need(!p.work('freight_open',1.2) && S.blue.shut,'early tap refused');
reset('fight');
for (const e of [...g.enemies]) if (!e.wave || e.wave.def.id === 'casting') g.removeEnemy(e);
g.emit('casting_clear');
front(4);walk(0.6);p.step(0.8);
need(g.flags.has('button_crushed') && S.blue.shut && !S.steps.shut,'crushed post');
reset('post');
for(const [stage,x,y,z] of [['stairs',-43.42,6.2,5.01],['track',-21.4,18.4,-30],['beam',-46,23.1,-30],['bay',-58,23.1,-27.29],['cab',-72,16,-30]]){
  at(x,y+0.05,z,-89,-30);p.step(0.12);reset(stage);
  need(!g.flags.has('freight_open') && S.blue.shut,stage+' stays shut');
}
for(const offset of [-0.48,0,0.48]){
  at(-21.25,18.44,-30+offset,-24,-30+offset);
  walk(1.41);
  need(pl.pos.y>23 && !pl.climb.active,'east ladder up '+offset);
  pl.yaw=-Math.PI/2;pl.pitch=-1;walk(1.47);
  need(pl.pos.y<18.5 && pl.pos.y>18.3 && !pl.climb.active,'east ladder down '+offset);
  at(-82.75,18.44,-30+offset,-80,-30+offset);
  walk(1.41);
  need(pl.pos.y>23 && !pl.climb.active,'west ladder up '+offset);
  pl.yaw=Math.PI/2;pl.pitch=-1;walk(1.47);
  need(pl.pos.y<18.5 && pl.pos.y>18.3 && !pl.climb.active,'west ladder down '+offset);
  at(-76.4,16.05,-30+offset,-74,-30+offset);
  walk(1.95);
  need(pl.pos.y>23 && !pl.climb.active,'ladder up '+offset);
  pl.yaw=Math.PI/2;pl.pitch=-1;walk(2.6);
  need(pl.pos.y<16.1 && !pl.climb.active,'ladder down '+offset);
}
at(-72.95,16.05,-28.67,-73.46,-27.93);p.step(0.2);
need(p.work('freight_open',1.2),'button opens');
reset('opening');
need(pl.pos.y>15.9 && !S.blue.shut,'cab checkpoint');
front(4);walk(0.52);p.step(0.65);
need(pl.pos.x < blue.x && !g.flags.has('freight_jammed'),'threshold safe');
reset('threshold');
front(4);walk(1.05);
need(g.flags.has('freight_jammed'),'drop well inside');
pl.yaw=-Math.PI/2;walk(1.4);
need(S.blue.shut && pl.pos.x < blue.x-0.4,'cannot go back');
reset('jam');
need(pl.pos.x < -95 && S.blue.shut,'repair checkpoint');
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
