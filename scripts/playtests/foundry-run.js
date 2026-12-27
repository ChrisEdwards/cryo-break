// foundry-refit -e 'globalThis.high=true' --run scripts/playtests/foundry-run.js
const { routes:r } = await (await fetch('/src/levels/foundry-refit/playtest.json')).json();
const pl=g.player,w=g.weapons, report=[], high=globalThis.high;
pl.god=false;
let elapsed=0, delay=0;
const check=(ok,why)=>{if(!ok)throw Error(why+' '+JSON.stringify([report,pl.pos.toArray(),pl.health,[...g.flags]]))};
function step(keys=[],fire=false,dt=.1){
  p.step(dt,{keys,fire}); elapsed+=dt;check(!pl.dead,'dead');
}
function aim(at){
  const d=at.clone().sub(pl.eye());
  const turn=a=>Math.max(-.31,Math.min(.31,Math.atan2(Math.sin(a),Math.cos(a))));
  pl.yaw+=turn(Math.atan2(-d.x,-d.z)-pl.yaw);
  pl.pitch+=turn(Math.atan2(d.y,Math.hypot(d.x,d.z))-pl.pitch);
  return pl.forward().dot(d.normalize());
}
function fight(id){
  const wave=g.waves.find(x=>x.def.id===id);
  let last;
  for(let i=0;i<300 && !wave.done;i++){
    const foes=wave.stages.flat().filter(e=>!e.dead&&!e.suspended).sort((a,b)=>a.pos.distanceTo(pl.pos)-b.pos.distanceTo(pl.pos));
    const e=foes.find(x=>x.mode==="latched")??foes.find(x=>x===last&&g.physics.los(pl.eye(),x.chest))??foes.find(x=>g.physics.los(pl.eye(),x.chest));
    if(!e){step();continue}
    if(last!==e){delay=elapsed+.55;last=e}
    const range=e.pos.distanceTo(pl.pos);
    const gun=range<10&&w.cells>=4?'scatter':'pulse';
    if(w.current!==gun)w.select(gun);
    const dot=e.mode==="latched"?1:aim(e.chest);
    step([],elapsed>delay&&dot>(range<4?.75:.97)&&(gun==='wrench'?i%6<2:i%15<10)&&w.heat<.9);
  }

  check(wave.done,id+JSON.stringify([wave.idx,wave.delay,wave.alive.size,elapsed])+' still alive '+wave.stages.flat().filter(e=>!e.dead).map(e=>e.pos.toArray()));
  report.push([id,Math.round(elapsed),pl.health,w.cells]);
}
function go(points){
  for(const [x,y,z] of points){
    for(let i=0;i<90;i++){
      const d=new V(x-pl.pos.x,0,z-pl.pos.z);
      if(d.length()<.75)break;
      check(i<89,'blocked '+[x,y,z]);
      pl.yaw=Math.atan2(-d.x,-d.z);pl.pitch=0;step(['KeyW'],false,.05);
    }
  }
}
go(r['channel-control'].slice(0,6));
const flange=new V(1.5,2.5,-42);
for(let i=0;i<15&&!g.flags.has('pipe_burst');i++)step([],aim(flange)>.999);
check(g.flags.has('pipe_burst'),'flange');
step([],false,.7);
report.push(['frozen',g.enemies.filter(e=>e.frozen>0).length]);
fight('channel');
go(r['channel-control'].slice(6));
go(r['control-stock']);
const path=high?r.racks:r.trench;
go(path.slice(0,6));
fight('gallery');
go(path.slice(6));
check(g.cards.has('cyan'),'blue card');
report.push(['blue',Math.round(elapsed),pl.health]);
return report;
