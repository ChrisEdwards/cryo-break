import { deck, floorPlan } from '../kit/floor';
import { glint } from '../kit/glints';
import { castingWheel } from './casting-wheel';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, plate, tube, turn, type V2 } from '../kit/shape';
import { foundryWall, hullFrame } from '../kit/foundry';
import { foundryFlood } from '../kit/foundry-fittings';
import { walls } from '../kit/walls';
import type { Opening } from '../kit/run';
import * as L from './layout';

const plan = (points: L.Point[]) => points.map(([x,z]): V2 => [x,-z]);

function vault(b: LevelBuilder) {
  const roof = new Part();
  roof.add('hullBlack',plate(plan(L.shell),0.24,{c:0,back:true}).rotateX(-Math.PI/2).translate(0,28.24,0));
  // Concentric purlins tie the returned frames together.
  for (let d=1.5;d<32;d+=4) {
    const path = L.angles(0,360).map(t=>L.feet(L.hall(t,d),27.6));
    roof.add('steel',tube(path,0.19,8),{shade:0.48});
  }
  // Space primary frames by arc length, independent of the collision polygon's facets.
  for (const [i,[start,end]] of L.apertures.entries()) {
    const next = L.apertures[i+1]?.[0] ?? 374;
    const span = (a:number,c:number) => L.span(a,c,Math.max(1,Math.round((c-a)*Math.PI*35/180/8.5)));
    const frames = span(end+1.25,next-1.25);
    if(i===0) frames.push(...span(start,end).slice(1,-1));
    for (const a of frames) {
      const [x,z]=L.hall(a,0.22), length=Math.hypot(x+52,z+30);
      const yaw=-Math.atan2(z+30,x+52);
      const base=a>start && a<end ? 5.35 : 0;
      hullFrame(28-base,3.5,3.5,1.84).place(b,[x,base,z],yaw-Math.PI/2,{shadow:false});
      for (const y of [27.13,27.94]) roof.add('steel',box(length-6.5,0.11,0.55,0)
        .translate((length-0.5)/2,y,0).rotateY(yaw).translate(-52,0,-30),{shade:0.5});
      roof.add('hullBlack',box(length-6.5,0.81,0.15,0).translate((length-0.5)/2,27.54,0).rotateY(yaw).translate(-52,0,-30));
    }
  }
  // Extraction bell above the wheel and paired lagged returns.
  roof.add('steel',turn([[1.95,28],[1.95,25.5],[3.45,24.4],[3.45,24.1],[3.7,24.1],[3.7,24.5],[2.2,25.6],[2.2,28]],48).translate(-52,0,-30),{shade:0.56});
  for(let i=-5;i<=5;i++) roof.add('hullBlack',box(0.14,0.3,2*Math.sqrt(12-i*i*0.36),0).translate(-52+i*0.6,24.6,-30));
  for(const s of [-1,1]) {
    roof.add('steel',tube([[-52+s*5,26,3],[-52+s*5,26,-23],[-52+s*4.6,26,-26],[-52+s*3,26,-29],[-52,26,-30]],0.84,20),{shade:0.56});
    for(let z=-22;z<3;z+=2.5) roof.add('hullBlack',turn([[0.83,0],[0.92,0],[0.92,0.19],[0.83,0.19]],20).rotateX(Math.PI/2).translate(-52+s*5,26,z));
  }
  roof.place(b,[0,0,0],0,{shadow:false});
}

export function castingHall(b: LevelBuilder, openings: Opening[]) {
  Object.assign(b.data.zones.find(z=>z.id==='cast')!,{amb:0.54,sky:0xdbe6ff,ground:0x79849b,fog:0x192230,fogDensity:0.005});
  walls(b,{outline:L.shell,openings,floor:0,roof:28,style:foundryWall('scorched',{frames:false,block:1.2})});
  vault(b);
  castingWheel(b);
  const floor = floorPlan(b,{
    name:'casting-deck',outline:L.shell,levels:[0,2,6,-3],base:'slate',colors:{slate:0x565554},
    traffic:[{path:L.angles(0,360).map(t=>L.wheel(t,18)),width:3.6,weight:1}],
    wet:{film:0.58,rough:0.25,sky:0x8a8a91,even:0.42},
    finish(m) {
      // Stretch the slate's 2 by 4/3 metre plates to three metres, including their derivatives.
      const prepare=m.onBeforeCompile, key=m.customProgramCacheKey();
      m.onBeforeCompile=function(shader, renderer) {
        prepare.call(this,shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace('vec3 cell = vec3(deckUV, layer);',`
          vec2 scalePlate = vec2(2.0/3.0,4.0/9.0);
          deckUV *= scalePlate; deckUVdx *= scalePlate; deckUVdy *= scalePlate;
          vec3 cell = vec3(deckUV, layer);`);
      };
      m.customProgramCacheKey=()=>key+' casting plates';
    }
  });
  deck(b,floor,L.shell,0,3.3,[L.plan(L.pit)]);
  const bank=new Part();
  bank.add('hullBlack',box(0.65,0.3,2.6).translate(-16.2,15.5,-31));
  for(const dz of [-0.7,0,0.7]) bank.merge(foundryFlood(0.25),-16.4,16.1,-31+dz,-1.72);
  glint(bank,[-16.6,16,-31.8],[-16.6,16,-30.2],0xfff7ed,95);
  bank.place(b,[0,0,0]);
  b.lamp([-17,16,-31],0xfff7ed,5600,90,{spot:{dir:[-0.954,-0.25,-0.16],angle:0.54,len:76,beam:0.09,motes:true}});
}
