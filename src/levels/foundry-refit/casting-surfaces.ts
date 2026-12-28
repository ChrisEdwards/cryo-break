import type { LevelBuilder, V3 } from '../../game/level';
import { quads } from '../shared/blockout-round';
import { foundryRail } from '../kit/foundry-fittings';
import { Part } from '../kit/paint';
import { box, tube } from '../kit/shape';
import type { strip } from './shell';
import * as L from './layout';

// Render the very same four corners (and diagonal) that Rapier takes on each curved ramp.
export function castingSurfaces(b:LevelBuilder,surfaces:ReturnType<typeof strip>[],rails:V3[][]) {
  const p=new Part();
  for(const {top,ramps,sides} of surfaces) {
    b.geo('casting-deck',quads([...top,...ramps,...sides]));
    for(const [a,c,d,e] of ramps) {
      const across=Math.hypot(a[0]-e[0],a[2]-e[2]);
      if(across<1) continue;
      for(const t of [0.2,0.65]) {
        const at=(u:V3,v:V3):V3=>[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t+0.008,u[2]+(v[2]-u[2])*t];
        p.add('steel',tube([at(a,c),at(e,d)],0.017,6));
      }
    }
  }
  for(const path of rails) for(let i=1;i<path.length;i++) {
    const [x,y,z]=path[i-1],dx=path[i][0]-x,dz=path[i][2]-z,len=Math.hypot(dx,dz);
    const part=foundryRail(len-0.2);
    part.add('hullBlack',box(len,0.35,0.2).translate(len/2-0.1,-0.18,0));
    if(y===6) {
      part.add('steel',box(0.18,0.42,4.84).translate(0,-0.42,-2.38));
      part.add('hullBlack',tube([[0,-0.5,-2.4],[0,-2.8,-4.76]],0.13,8));
    }
    part.place(b,[x+0.1*dx/len,y,z+0.1*dz/len],-Math.atan2(dz,dx));
  }
  for(const side of ['left','right'] as const) {
    const line=L.pit.map(r=>L.feet(r[side],-0.055));
    p.add('foundryOrange',tube(line,0.067,8));
    const channel=L.pit.map(r=>L.feet(r[side],r.y+0.15));
    p.add('steel',tube(channel,0.085,8));
  }
  p.place(b,[0,0,0]);
}
