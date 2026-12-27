import type { LevelBuilder } from '../game/level';
import { foundryVault, foundryWall } from '../levels/kit/foundry';
import { foundryPlate, foundryRamp, foundryLip, foundryRail, foundryFlood, foundryLamp } from '../levels/kit/foundry-fittings';
import { COLD } from '../levels/kit/fixtures';
import { foundryDoorFrame, foundryLeaves } from '../levels/kit/foundry-door';
import { walls } from '../levels/kit/walls';
import { blockMesh, slabGeometry } from '../levels/shared/blockout';
import { box } from '../levels/kit/shape';
import { Part, collidersOnly } from '../levels/kit/paint';

export function foundryLab(b: LevelBuilder) {
  b.data.zones.push({ id: 'forge', name: 'FOUNDRY KIT', min: [111,-2,-16], max: [180,17,16],
    checkpoint: [122,0,-6], yaw: 0, reverb: 'hall', fog: 0x171c24, fogDensity: 0.008,
    cold: 0.5, exposure: 1.2, sky: 0xe3e8ff, ground: 0x697184, amb: 0.8 });
  collidersOnly(b, () => blockMesh(b, 'floor', slabGeometry([[111,-16],[180,-16],[180,16],[111,16]], 0, 0.3)));
  walls(b, { outline: [[116,-12],[128,-12],[128,-8]], open: true, face: 0, floor: 0, roof: 4.8,
    style: foundryWall((edge,i) => edge || !i ? 'clean' : i === 1 ? 'scorched' : 'repair') });
  for (const x of [116,120,124]) foundryVault(4,3).place(b,[x,4.8,-10.42]);
  foundryVault(1.58,3).place(b,[126.42,4.8,-12], -Math.PI/2);
  for (let i=0;i<6;i++) foundryPlate(2,2,i,i===2,i===4).place(b,[116+i*2,0,-10.7]);
  foundryLip(4).place(b,[116,0,-9.66]);
  foundryRail(3.74).place(b,[116.13,0,-9.83]);
  const ramp = new Part().merge(foundryRamp(Math.hypot(4,1.3),2),0,0,0,0,0,Math.atan2(1.3,4));
  for (const z of [-0.92,0.92]) for (let i=1;i<=4;i++) {
    const x = i-0.08, h = x*0.325;
    ramp.add('steel',box(0.12,h,0.12,0.01).translate(x,h/2-0.18,z));
  }
  ramp.place(b,[130,0,-10]);
  new Part().add('steel',box(0.32,0.06,0.48,0.008).translate(0,-0.5,-0.135)).place(b,[120,3.61,-11.1]);
  foundryFlood(0.23).place(b,[120,3.61,-11.1]);
  foundryLamp().place(b,[124,1.6,-11.42]);
  foundryLamp(COLD).place(b,[120,1.6,-11.42]);
  for (const [i,paint] of (['sootBlack','frozenMetal','patternTimber'] as const).entries())
    new Part().add(paint,box(1.16,1.6,0.17,0.04)).place(b,[130+i*1.2,2.48,-11.8]);
  b.lamp([132,3,-8],0xfff6ed,42,12);
  for (const [x,w,h,kind] of [[140,5,5,'blue'],[147,5,7,'amber'],[156,8,12,'freight'],[165,4.4,4,'service'],[172,4,4,'open']] as const) {
    foundryDoorFrame(w,h,kind).place(b,[x,0,-11]);
    for (const l of foundryLeaves(w,h,kind)) l.part.place(b,[x+l.x,l.y,-11]);
    if (kind !== 'open') {
      const mid = {blue: 135, amber: 144, freight: 155, service: 166}[kind];
      foundryDoorFrame(w,h,kind).place(b,[mid,0,12],Math.PI);
      for (const l of foundryLeaves(w,h,kind,0.5)) l.part.place(b,[mid-l.x,l.y,12],Math.PI);
      b.lamp([mid+1.5,h*0.6,7],0xfff6ef,52,14);
    }
    b.lamp([x-1.5,3,-7],0xfff6ef,44,12);
    if (h>5) b.lamp([x+1.5,h-1,-6],0xe1efff,62,14);
  }
  b.lamp([118,2.8,-8], 0xfff6ed, 42, 12);
  b.lamp([126,3,-9], 0xf4f6ff, 26, 9);
}
