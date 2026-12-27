const pl=g.player, f=g.script;
pl.god=true;
for (const [id,pos,at] of [
 ['blue-locked',[-79,0,-30],[-89,2,-30]],
 ['training',[-69,0,-4],[-70,.5,-10]],
 ['east-floor',[-47,0,-11],[-24,4,-30]],
 ['hooks',[-101,0,-35],[-103,2,-54]],
 ['drop',[-103,-3,-49],[-106,2,-54]],
 ['amber-locked',[-84,-3,-98],[-74,-1,-110]],['amber-card',[-118.7,3,-83.4],[-114,4,-92]],
]){
  pl.teleport(new V(...pos),0);
  const d=new V(...at).sub(pl.eye());
  pl.yaw=Math.atan2(-d.x,-d.z);pl.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
  p.step(.25);
  await shot(id);
}
return g.waves.map(w=>[w.def.id,w.idx]);
