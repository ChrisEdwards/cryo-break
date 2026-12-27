// Proximity alone cannot summon the booth crew while the opening crew is still fighting.
const w=g.waves.find(x=>x.def.id==='gallery'), pl=g.player;
pl.god=true;
pl.teleport(new V(-20,2.1,16),Math.PI/2); p.step(.5);
const e=w.stages[1].find(x=>x.type==='torch');
if(!e.stowed)throw Error('booth crew left too soon');
const hit=(enemy,amount)=>enemy.damage({amount,point:enemy.chest,dir:new V(-1,0,0),kind:'bolt'});
pl.teleport(new V(-58,2.1,21),0);
p.step(.3);
if (w.stages[1].some(x => !x.stowed)) throw Error('booth crew woke on proximity');
hit(e,30);
p.step(.3);
if(w.stages[1].some(x=>x.stowed||!x.alerted))throw Error('crew stayed asleep');
for(const crew of [...w.stages].reverse()){
 for(const x of crew)if(!x.dead)hit(x,9999);
 p.step(2);
}
for(let i=0;i<10&&!w.done;i++){
  for(const x of w.stages.flat())if(!x.dead)hit(x,9999);
  p.step(1);
}
if(!w.done||!g.flags.has('gallery_clear'))throw Error('early wake stalled wave '+JSON.stringify([w.idx,w.alive.size,w.stages.flat().filter(e=>!e.dead).map(e=>e.type)]));
return [e.dead,w.done,g.flags.has('gallery_clear')];
