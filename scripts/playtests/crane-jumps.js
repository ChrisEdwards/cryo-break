// Forty distinct launches with the real jump and a recovery attempt at every landing.
p.clearRobots();g.flags.add('casting_clear');
const pl=g.player,launches=[],landings=[];
for(let i=0;i<17;i++){
  const deg=6+i*3.5, a=deg*Math.PI/180;
  const radius=deg>=39 && deg<=46.5 ? 31.55 : 30.725;
  launches.push([[-52+radius*Math.cos(a),18.4,-30+radius*Math.sin(a)],Math.PI/2-a]);
}
for(const side of [-1,1]) for(const x of [-32,-35,-38,-41,-44,-47,-50,-66,-68])
  launches.push([[x,23.1,-30],side===1?Math.PI:0]);
for(const x of [-54,-57,-60,-62]) launches.push([[x,23.1,-27.4],Math.PI]);
launches.push([[-76,16,-31.65],Math.PI/2]);
const bad=[];
for(const [from,yaw] of launches){
  pl.teleport(new V(...from),yaw);p.step(0.24);
  const start=pl.pos.clone();
  p.step(1/60,{keys:['Space','KeyW']});
  p.step(0.23,{keys:['KeyW']});
  const rise=pl.pos.y-start.y;
  p.step(0.28,{keys:['KeyW']});p.step(2);
  const landed=pl.pos.clone();
  landings.push(landed.toArray().map(v=>+v.toFixed(1)));
  const ok=pl.grounded && rise>0.8 && landed.y < start.y-1 && landed.y>=-3.1;
  for(const key of ['KeyW','KeyA','KeyS','KeyD']){
    p.step(0.28,{keys:[key]});
    if(pl.pos.distanceTo(landed)>1) break;
  }
  if(!ok || pl.pos.distanceTo(landed)<=1) bad.push({from,rise,landed:landed.toArray()});
}
if(bad.length) throw Error(JSON.stringify(bad));
return {jumps:launches.length,landings};
