import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, collidersOnly, type Paint } from '../kit/paint';
import { box, tube } from '../kit/shape';
import { startButton } from '../shared/start-button';
import { strip } from './shell';
import { cabSwitch, crushed, feet, span, stairPoint as stair, stairYaw, wheel } from './layout';

// Mounted high in the stair enclosure and on the outside guard of each open run.
export const workLamps: V3[] = [
  ...[[-7,4.9,-2.6],[0,9,-2.7],[7.3,13,-2.1],[0,17,-1],[-7,21,-1]].map(([u,y,d])=>stair(u,y,d)),
  ...[54,36,18,5].map(a=>feet(wheel(a,31.5),19.43)),
  ...[-33,-43,-51,-65,-69].map((x):V3=>[x,24.13,-31.91]),
];

export function craneWalk(b: LevelBuilder) {
  const p = new Part();
  const solid = (centre:V3, size:V3, paint:Paint, yaw=0) => {
    const [w,h,d] = size;
    p.add(paint, box(w,h,d,0).rotateY(yaw).translate(...centre));
    b.physics.addStaticBox(new Vector3(...centre),new Vector3(w/2,h/2,d/2),new Quaternion().setFromAxisAngle(new Vector3(0,1,0),yaw));
  };
  const guard = (a:V3,c:V3) => {
    b.physics.addRail(new Vector3(...a),new Vector3(...c),0.98);
    for(const h of [0.48,0.98]) p.add('railSteel',tube([a,c].map(([x,y,z])=>[x,y+h,z]),0.042,6));
    const n = Math.ceil(Math.hypot(c[0]-a[0],c[2]-a[2])/2.4);
    for(const t of span(0,1,n).slice(0,-1)) p.add('steel',box(0.07,1,0.07,0).translate(a[0]+(c[0]-a[0])*t,a[1]+0.5,a[2]+(c[2]-a[2])*t));
  };
  const flight = (a:V3,c:V3,w:number,yaw:number) => {
    b.ramp(a,c,w,null,0.22,false,false);
    const count=Math.round((c[1]-a[1])/0.18), rise=(c[1]-a[1])/count, run=Math.hypot(c[0]-a[0],c[2]-a[2])/count;
    for(let i=0;i<count;i++){
      const t=(i+0.5)/count;
      p.add('foundryOrange',box(run+0.005,rise+0.08,w,0).rotateY(yaw).translate(a[0]+(c[0]-a[0])*t,a[1]+t*(c[1]-a[1])-0.04,a[2]+(c[2]-a[2])*t));
    }
  };
  // The lower flight runs west behind the upper. The east landing doubles as the doorway on both levels.
  const panel = (u:number,y:number,d:number,w:number,h:number,depth:number,paint:Paint='steelDark') =>
    solid(stair(u,y,d),[w,h,depth],paint,stairYaw);
  panel(0,11.5,-3.9,17.2,20,0.12);
  for(const s of [-1,1]) panel(8.51*s,11.5,-1.75,0.14,20,4.5);
  panel(1.2,11.7,0.14,14.8,19.4,0.16,'foundryOrange');
  panel(-7.35,11.9,0.14,2.3,13,0.16);
  panel(0,21.5,-1.8,17.2,0.18,4);
  panel(-7.65,1.87,-1.32,1.8,0.26,5.02);
  panel(7.67,10.07,-1.85,1.68,0.26,4);
  panel(-7.65,18.27,0.1,1.8,0.26,7.9);
  panel(0,10.2,-1.87,13.36,16.42,0.09);
  flight(stair(-6.85,2,-2.87),stair(6.85,10.2,-2.87),1.92,stairYaw);
  flight(stair(6.85,10.2,-0.85),stair(-6.85,18.4,-0.85),1.94,stairYaw);
  for(const u of [-8.45,-6.35]) guard(stair(u,18.4,0.18),stair(u,18.4,2.44));
  for(const at of workLamps) p.lens(box(0.54,0.08,0.16).translate(...at),0xffce87,1.6);

  const track=span(-4,65,46).map(t=>({left:wheel(t,29.7),right:wheel(t,31.5),y:18.4}));
  collidersOnly(b,()=>strip(b,track,18.2,'floor',true));
  for(let i=1;i<track.length;i++){
    const a=track[i-1], c=track[i];
    const t=-4+(i-0.5)*1.5;
    p.add('steel',box(1.8,0.19,0.84,0).rotateY(-t*Math.PI/180).translate(...feet(wheel(t,30.6),18.3)));
    if(t>4) guard(feet(a.left,18.4),feet(c.left,18.4));
    if(t<59) guard(feet(a.right,18.4),feet(c.right,18.4));
  }
  for(const end of [track[0],track.at(-1)!]) guard(feet(end.left,18.4),feet(end.right,18.4));
  solid([-23.13,18.29,-30],[3,0.22,2.64],'steel');
  flight([-23.5,18.4,-30],[-31.4,23.1,-30],2.66,0);

  // One continuous collision surface per panel. Open steel bars give real sightlines down.
  function grate(x0:number,x1:number,z0:number,z1:number) {
    const w=x1-x0, d=z1-z0, x=(x0+x1)/2,z=(z0+z1)/2;
    b.surface([x0,23,z0],[x1,23.1,z1],'grate');
    b.physics_box([x,23,z],[w/2,0.1,d/2]);
    for(let u=x0+0.04;u<x1;u+=0.145) p.add('steel',box(0.039,0.088,d,0).translate(u,23.05,z));
    for(let v=z0+0.05;v<z1;v+=0.36) p.add('railSteel',box(w,0.08,0.039,0).translate(x,23,v));
  }
  grate(-70,-31.4,-31.33,-28.67);
  grate(-84,-72.5,-31.33,-28.67);
  // Two turning landings flank the straight 10 × 1.6 m bay.
  for (const [a,c] of [[-65.4,-63],[-63,-53],[-53,-50.6]]) grate(a,c,-28.09,-26.49);
  guard([-84,23.1,-31.91],[-31.4,23.1,-31.91]);
  for(const [a,c] of [[-84,-65.4],[-50.6,-31.4]]) guard([a,23.1,-28.09],[c,23.1,-28.09]);
  guard([-65.4,23.1,-26.49],[-50.6,23.1,-26.49]);
  for(const x of [-65.4,-50.6]) guard([x,23.1,-28.09],[x,23.1,-26.49]);
  guard([-84,23.1,-31.91],[-84,23.1,-28.09]);
  b.ladder([-70.12,16,-30],[-70.12,23.1,-30],-Math.PI/2);

  // The floor glazing continues into the west screen. The north-west door leads onto the jumping step.
  b.box([-75,15.77,-32.5],[-72,16,-27.5],'casting-window');
  solid([-70.5,15.88,-30],[3,0.24,5],'steel');
  b.box([-75,16,-30.8],[-74.94,21,-27.5],'casting-window');
  b.box([-69.06,16,-32.5],[-69,21,-27.5],'casting-window');
  for(const z of [-32.5,-27.5]) {
    b.box([-75,16,z-0.03],[-69,21,z+0.03],'casting-window');
    for(const x of [-74.92,-69.08]) solid([x,18.5,z],[0.14,5,0.14],'foundryOrange');
  }
  for(const x of [-73.75,-69.5]) solid([x,20.9,-30],[x<-72?2.5:1,0.2,5],'steelDark');
  for(const z of [-31.92,-28.08]) solid([-71.25,20.9,z],[2.5,0.2,1.16],'steelDark');
  solid([-75.94,15.88,-31.65],[1.88,0.24,1.94],'steel');
  for(const z of [-32.62,-30.68]) guard([-76.88,16,z],[-75,16,z]);
  p.lens(box(1.2,0.08,0.26).translate(-73.5,20.74,-30),0xffbd64,2.5);
  p.lamp(-73.5,19.75,-30,0xffb35e,40,8);
  b.data.pickups.push({kind:'overcharge',pos:[-71.4,16.8,-30]});
  const [x,y,z]=cabSwitch;
  solid([x,y+0.58,z],[0.56,1.16,0.62],'steelDark');
  const def=startButton('freight_open',{x,y,z,yaw:Math.PI/2},{at:[0,1.17,0.11],tilt:Math.PI/2});
  b.handGear({...def,label:'OPEN FREIGHT DOOR'});
  const [u,h,v]=crushed;
  p.add('steel',box(1.65,0.12,0.86).rotateZ(0.08).translate(u-0.26,0.06,v));
  for(const [cx,cy,cz] of [[x,y+1.16,z],[u,h,v]]){
    p.add('steel',box(0.56,0.09,0.62).translate(cx,cy-0.04,cz));
    for(let i=0;i<3;i++) p.add('hullBlack',box(0.03,0.01,0.24,0).translate(cx-0.2+i*0.05,cy+0.013,cz));
  }
  p.add('foundryOrange',box(0.18,0.06,0.18).translate(u+0.11,h+0.03,v));
  p.add('steelDark',box(0.84,0.13,0.44).translate(u-0.16,0.125,v));
  b.lamp([u+0.18,h+0.26,v],0xffa347,4,2.2,{flicker:'faulty',seed:17});
  p.lens(box(0.3,0.06,0.16).translate(-69.6,23.22,-31.52),0xffab42,2);
  p.lamp(-69.6,23.65,-31.5,0xffbc68,18,5);
  p.place(b,[0,0,0]);
}
