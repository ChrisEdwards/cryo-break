// Continuous input from the +2 walk to the far side of the freight opening.
// `west`: left at the stair head and up the crane's west end, straight to the cab, instead of right and across the bridge.
/** The west side's stretches of floor, in order: each ends at a gap you jump to the next. */
export const westTrack = (r) => [1, 2, 3, 4].map((n) => r['crane-west-' + n]);
export function cross(g,p,V,r,west=false) {
  const pl=g.player, start=g.time.now;
  const check=(ok,where)=>{if(!ok) throw Error(where+' at '+pl.pos.toArray()+' ladder '+pl.climb.active);};
  const run=(keys=['KeyW'],t=1/60)=>p.step(t,{keys});
  function go(points){
    for(const [x,y,z] of points){
      for(let i=0; ;i++){
        const dx=x-pl.pos.x,dz=z-pl.pos.z;
        if(Math.hypot(dx,dz)<0.45 && Math.abs(y-pl.pos.y)<1.2) break;
        check(i<180,'to '+[x,y,z]);
        pl.yaw=Math.atan2(-dx,-dz);pl.pitch=0;run();
      }
    }
  }
  go(r['crane-stairs']);
  if (west) for (const [n, stretch] of westTrack(r).entries()) {
    if (n) {
      // Off the edge at a run, held forward until the feet are down again.
      const [x, , z] = stretch[0];
      pl.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z);
      run(['KeyW', 'Space']);
      for (let i = 0; i < 60 && !(pl.grounded && i > 5); i++) { pl.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z); if (Math.hypot(pl.pos.x - x, pl.pos.z - z) < 0.5) break; run(); }
      check(pl.pos.y > 18, 'gap ' + n);
    }
    go(stretch.slice(n ? 0 : 1));
  } else go(r['crane-track'].slice(1));
  go(r[west ? 'crane-beam-west' : 'crane-beam']);
  pl.yaw=west ? -Math.PI/2 : Math.PI/2;pl.pitch=-1.15;
  let grabbed=false;
  for(let i=0;i<240 && (pl.pos.y>16.1 || pl.climb.active);i++){run(); grabbed ||= pl.climb.active;}
  check(grabbed && pl.pos.y<16.1,'descend');
  run([],0.2);
  go(r['cab-approach']);
  const button=g.level.handGear.find(d=>d.signal==='freight_open');
  const d=new V(...button.pos).sub(pl.eye());
  pl.yaw=Math.atan2(-d.x,-d.z); pl.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
  run(['KeyE']);run([],0.85);
  check(g.flags.has('freight_open'),'tap');
  const time=g.time.now-start;
  // The view goes down to the door as it opens (freight-door.js looks at that).
  for(let i=0;i<900 && g.guide.busy;i++) run([]);
  check(!g.guide.busy,'the view never came back');
  go(r['cab-exit'].slice(1));
  pl.yaw=Math.PI/2;pl.pitch=0;
  run(['KeyW','Space']);run(['KeyW'],0.72);
  run([],1);
  check(pl.grounded && pl.pos.y<0.2 && !g.flags.has('freight_jammed'),'land');
  go(r.blue.slice(1));
  run([],0.4);
  check(g.flags.has('freight_jammed') && g.script.blue.shut,'jam');
  return +time.toFixed(2);
}
