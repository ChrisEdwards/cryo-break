import { freightFrame, freightLeaf } from './freight-door';
// FM7. The mounting point is the middle of the sill. Leaves keep the shutter's 24 cm envelope.
import { doorLine } from './deck-door';
import { foundryLamp } from './foundry-fittings';
import { AMBER } from './fixtures';
import { molding } from './molding';
import { Part, type Paint } from './paint';
import { hexBolt } from './panels';
import { bend, box, Faces, tube, type V2, type V3 } from './shape';

export type FoundryDoor = 'blue' | 'amber' | 'freight' | 'service' | 'open';
const BLUE = 0x186bff;

function reader(color: number) {
  const p = new Part();
  p.add('rubber',box(0.29,0.45,0.054,0.02).translate(0,0,0.027));
  p.add('steel',box(0.26,0.42,0.08,0.028).translate(0,0,0.085));
  p.add('hullBlack',box(0.21,0.35,0.025,0.011).translate(0,0,0.13));
  for (const s of [-1,1]) {
    for (const y of [-0.18,0.18]) p.add('cutSteel',hexBolt(0.012).translate(s*0.1,y,0.125));
    for (const r of [0.036,0.058,0.08]) {
      const a = s*Math.PI/2-Math.PI/2;
      p.add('cutSteel',tube(bend(0,0.061,r,a-0.72,a+0.72).map(([x,y]): V3 => [x,y,0.144]),0.004,6));
    }
  }
  p.add('black',box(0.16,0.041,0.014,0.004).translate(0,-0.056,0.147));
  p.add('cutSteel',box(0.174,0.011,0.04,0.003).translate(0,-0.084,0.158));
  p.lens(box(0.102,0.014,0.009,0.003).translate(0,-0.123,0.145),color,1.6);
  return p;
}

export function foundryDoorFrame(w: number, h: number, kind: FoundryDoor) {
  if (kind === 'freight') return freightFrame(w,h);
  const p = new Part(), W = w/2, color = kind === 'blue' ? BLUE : AMBER;
  const line = doorLine(w,h,0.34), out: V3 = [0,0,1];
  for (const yaw of [0,Math.PI]) {
    const q = new Part();
    // Two independent jambs leave a continuous slide pocket through both sides and the head.
    q.add('aluminium',molding(line,out,[[0.01,0.16],[-0.02,0.32],[0.035,0.44],[0.085,0.48],[0.43,0.48],[0.47,0.44],[0.47,0.16]],{caps:false}));
    q.add('rubber',molding(line,out,[[0,0.17],[-0.065,0.19],[-0.082,0.24],[-0.082,0.34],[-0.055,0.39],[0.035,0.41],[0.04,0.34]],{caps:false}));
    q.add('steel',molding(line,out,[[0.08,0.474],[0.09,0.496],[0.117,0.496],[0.12,0.474]],{caps:false}));
    for (const s of [-1,1]) {
      const x = s*(W+0.269);
      for (let y=0.26;y<h-0.21;y+=0.78) {
        q.add('steel',box(0.295,0.014,0.012,0.002).translate(x,y,0.48));
        for (const dx of [-0.1,0.1]) q.add('steel',hexBolt(0.023).translate(x+dx,y+0.063,0.478));
      }
      q.add('hullBlack',box(0.39,0.18,0.12,0.015).translate(x,0.09,0.48));
      if (kind === 'blue' || kind === 'amber') q.merge(foundryLamp(color),s*(W-0.38),h+0.27,0.48,0,0,Math.PI/2);
    }
    if (kind === 'blue' || kind === 'amber') q.merge(reader(color),W+0.27,1.39,0.48);
    if (kind === 'open') q.merge(foundryLamp(),0,h+0.27,0.48,0,0,Math.PI/2);
    for (let x=-W+0.14;x<W;x+=0.62) q.add('steel',hexBolt(0.022).translate(x,h+0.36,0.48));
    p.merge(q,0,0,0,yaw);
  }
  p.add('steel',box(w+0.1,0.07,1.06,0.006).translate(0,-0.031,0));
  for (const z of [-0.14,0.14]) p.add('rubber',box(w,0.034,0.028,0.003).translate(0,-0.001,z));
  return p;
}

/** Each leaf is centred at its own origin. Move x for double doors or y for the lifting hatch. */
export function foundryLeaves(w: number, h: number, kind: FoundryDoor, open = 0) {
  if (kind === 'open') return [];
  if (kind === 'freight') return [-1,1].map(side => ({part:freightLeaf(w/2,h,side),x:side*w/4*(1+2*open),y:h/2}));
  const amber = kind === 'amber', lift = kind === 'service', span = lift ? w : w/2;
  const paint: Paint = lift ? 'foundryOrange' : kind === 'blue' ? 'foundryBlue' : 'foundryAmber';
  return (lift ? [0] : [-1,1]).map(side => {
    const part = new Part(), W = span/2, H = h/2;
    part.add('hullBlack',box(span,h,0.13,0));
    for (const yaw of [0,Math.PI]) {
      const q = new Part();
      q.add(paint,box(span-0.018,h-0.028,0.026,0.008).translate(0,0,0.076), amber ? { shade: 0.24, wear: 1 } : { slide: true });
      for (const s of [-1,1]) {
        q.add(amber ? 'hullBlack' : paint,box(span-0.03,0.21,0.032,0.009).translate(0,s*(H-0.14),0.102),{shade:0.73});
        q.add(amber ? 'hullBlack' : paint,box(0.086,h-0.51,0.031,0.007).translate(s*(W-0.065),0,0.102),{shade:0.7});
        for (let x=-W+0.16;x<W;x+=0.36) q.add('steel',hexBolt(0.018,0.006).translate(x,s*(H-0.14),0.114));
      }
      if (lift) {
        // A roller curtain: interlocked slats, each a shallow curve, with its hook shadowed under the one above.
        const wide = span-0.24, low = -H+0.31, tall = h-0.62, n = Math.round(tall/0.27), s = tall/n, arc = 5, f = new Faces();
        const at = (i: number, k: number, x: number, lot: number) => { const t = k/arc, a = (t-0.5)*2.2, z = 0.088+0.032*(Math.cos(a)-Math.cos(1.1))/(1-Math.cos(1.1)); return { p: [x, low+(i+t)*s, z] as V3, n: [0, Math.sin(a)*0.8, Math.cos(a)] as V3, uv: [x*0.6+lot*3, (i+t)*s] as V2, shade: (0.72+0.12*lot)*(k === 0 ? 0.6 : k === arc ? 0.86 : 1) }; };
        for (let i=0;i<n;i++) { const lot = ((i*7919)%13)/13, cols = Math.max(1,Math.round(wide/2.4)); for (let c=0;c<cols;c++) { const x0=-wide/2+wide*c/cols, x1=-wide/2+wide*(c+1)/cols; for (let k=0;k<arc;k++) f.quad(at(i,k,x0,lot),at(i,k,x1,lot),at(i,k+1,x1,lot),at(i,k+1,x0,lot)); } }
        q.add(paint,f.build(),{wear:1.1});
      } else {
        const rows = amber ? 3 : Math.max(2,Math.round(h/1.8)), step = (h-0.64)/rows;
        for (let i=0;i<rows;i++) {
          const y = -H+0.32+(i+0.5)*step;
          q.add(paint,box(span-0.26,step-(amber ? 0.068 : 0.026),0.019,0.008).translate(0,y,0.088),amber ? { shade: 0.46+i*0.025, wear: 0.96 } : {slide:true});
          for (const dx of [-1,1]) for (const dy of [-1,1])
            q.add('railSteel',hexBolt(0.022,0.01).translate(dx*(W-0.19),y+dy*(step/2-0.075),0.097));
        }
      }
      // The bottom binding catches carts. Darker than the surrounding enamel.
      for (const y of [-H+0.29,H-0.29])
        q.add('steel',box(span-0.24,0.029,0.024,0.005).translate(0,y,0.098),{shade:0.48});
      if (!lift) {
        const x = -side*(yaw ? -1 : 1)*(W-0.23);
        if (amber) {
          const grip = Math.sign(x)*(W-0.34);
          q.add('hullBlack',box(0.38,0.85,0.008,0.003).translate(grip,1.49-H,0.1));
          for (const s of [-1,1]) {
            q.add('steel',box(0.34,0.115,0.008,0.003).translate(grip,1.49-H+s*0.32,0.107));
            for (const dx of [-0.12,0.12]) q.add('cutSteel',hexBolt(0.026,0.007).translate(grip+dx,1.49-H+s*0.32,0.111));
          }
          // Folding handles sit flush when the leaves slide into their pockets.
          q.add('railSteel',box(0.072,0.68,0.014,0.006).translate(grip,1.49-H,0.113));
        } else {
          q.add('hullBlack',box(0.18,0.47,0.012,0.005).translate(x,1.38-H,0.101));
          q.add('steel',box(0.043,0.32,0.014,0.005).translate(x,1.38-H,0.113));
        }
      }
      part.merge(q,0,0,0,yaw);
    }
    return { part, x: side*W*(1+2*open), y: H+(lift ? open*h : 0) };
  });
}
