// FM6. Each deck module starts at x = 0, centred across z, walking surface at y = 0.
import { hash, Part } from './paint';
import { box, tube, turn } from './shape';
import { hexBolt } from './panels';
import { AMBER, COLD } from './fixtures';

const Q = Math.PI / 2;
export function foundryPlate(length = 2, width = 2, seed = 0, worn = false, drain = false) {
  const p = new Part(), d = drain ? 0.22 : 0;
  p.add('hullBlack', box(length, 0.14, width, 0.012).translate(length/2,-0.11,0));
  p.add(worn ? 'wornPath' : 'foundryDeck', box(length-0.012,0.048,width-d-0.012,0.007).translate(length/2,-0.024,-d/2),
    { slide: [hash(seed)*3, hash(seed,1)*2], shade: 0.9 + 0.2*hash(seed,2) });
  for (const x of [0.09,length-0.09]) for (const z of [0.09-width/2,width/2-d-0.09])
    p.add('cutSteel', turn([[0.035,0],[0.03,0.003],[0.014,0.003],[0.012,0.001],[0,0.001]], 8).translate(x,0,z));
  if (drain) {
    p.add('rubber', box(length-0.02,0.018,0.2,0).translate(length/2,-0.04,width/2-0.11));
    for (const z of [0.018,0.202]) p.add('steel',box(length-0.01,0.04,0.026,0.004).translate(length/2,-0.02,width/2-z));
    const n = Math.round(length/0.054);
    for (let i=0;i<n;i++) p.add('steel',box(0.021,0.025,0.16,0.002).translate((i+0.5)*length/n,-0.014,width/2-0.11));
  }
  return p;
}

/** Local +x uphill, length measured along the slope. Rotate about z by the climb angle. */
export function foundryRamp(length: number, width: number, seed = 0) {
  const p = new Part(), n = Math.max(1, Math.round(length/2));
  for (let i=0;i<n;i++) p.merge(foundryPlate(length/n,width-0.14,seed+i,true), i*length/n);
  for (const s of [-1,1]) p.add('hullBlack',box(length,0.21,0.07,0.01).translate(length/2,-0.102,s*(width/2-0.035)));
  for (let x=0.15;x<length-0.1;x+=0.29) {
    p.add('hullBlack',box(0.093,0.019,width-0.18,0.006).translate(x,0.008,0));
    p.add('cutSteel',box(0.021,0.006,width-0.26,0.002).translate(x-0.02,0.019,0),{ shade: 0.64 });
  }
  return p;
}

export function foundryLip(length: number) {
  const p = new Part();
  p.add('hullBlack',box(length,0.38,0.13,0.014).translate(length/2,-0.2,0));
  p.add('foundryOrange',box(length,0.095,0.17,0.009).translate(length/2,-0.043,0),{ slide: true, wear: 0.55 });
  p.add('steel',box(length,0.044,0.16,0.005).translate(length/2,-0.38,0));
  for (let x=0.12;x<length;x+=1) {
    p.add('steel',box(0.085,0.27,0.048,0.006).translate(x,-0.224,0.072));
    for (const y of [-0.132,-0.32]) p.add('cutSteel',hexBolt(0.016).translate(x,y,0.096));
  }
  return p;
}

/** A run between two shoes, with intermediate posts on long spans. */
export function foundryRail(length: number) {
  const p = new Part(), n = Math.ceil(length/1.65);
  const bar = (x: number, end: number, y: number, r: number, grip = false) =>
    p.add(grip ? 'rubber' : 'galv',tube([[x,y,0],[end,y,0]],r,12),{ wear: 0 });
  for (const y of [0.49,1.04]) bar(0,length,y,0.03);
  for (let i=0;i<=n;i++) {
    const x = length*i/n;
    p.add('steel',box(0.19,0.04,0.19,0.008).translate(x,0.02,0));
    p.add('galv',turn([[0.065,0],[0.065,0.1],[0.036,0.12],[0.036,1.01],[0.05,1.02],[0.05,1.06],[0,1.06]],12).translate(x,0.04,0));
    for (const y of [0.49,1.04]) {
      bar(x-0.07,x+0.07,y,0.052);
      p.add('cutSteel',hexBolt(0.015).translate(x,y,0.05));
    }
    if (i<n && length/n > 0.36) bar(x+0.14,x+length/n-0.14,1.04,0.042,true);
  }
  p.add('foundryOrange',box(length,0.11,0.025,0.004).translate(length/2,0.092,0.064),{ wear: 0.4 });
  return p;
}

/** Lens faces +z. The yoke pivots through its centre, keeping its feet on the mount. */
export function foundryFlood(tilt = 0, lamp?: [number,number]) {
  const p = new Part(), head = new Part();
  p.add('railSteel',box(0.29,0.045,0.22,0.012).translate(0,-0.45,0));
  p.add('hullBlack',box(0.66,0.05,0.116,0.01).translate(0,-0.41,0));
  for (const s of [-1,1]) {
    p.add('railSteel',box(0.042,0.48,0.114,0.015).translate(s*0.326,-0.17,0));
    p.add('cutSteel',hexBolt(0.049).rotateY(s*Q).translate(s*0.347,0,0));
  }
  head.add('hullBlack',box(0.61,0.575,0.24,0.047));
  for (let i=-4;i<=4;i++) head.add('steel',box(0.018,0.41,0.084,0.006).translate(i*0.052,0,-0.15));
  head.add('steel',box(0.55,0.51,0.06,0.026).translate(0,0,0.13));
  head.lens(box(0.48,0.44,0.026,0.01).translate(0,0,0.164),COLD,2.45);
  for (let i=-1;i<=1;i++) {
    head.add('hullBlack',tube([[-0.26,i*0.145,0.15],[-0.23,i*0.145,0.205],[0.23,i*0.145,0.205],[0.26,i*0.145,0.15]],0.009,8));
    head.add('hullBlack',tube([[i*0.16,-0.24,0.15],[i*0.16,-0.21,0.222],[i*0.16,0.21,0.222],[i*0.16,0.24,0.15]],0.008,8));
  }
  if (lamp) head.lamp(0,0,1.55,COLD,...lamp);
  return p.merge(head,0,0,0,0,tilt);
}

export function foundryLamp(color = AMBER) {
  const p = new Part();
  p.add('hullBlack',box(0.25,0.36,0.072,0.026).translate(0,0,0.036));
  p.add('steel',box(0.214,0.32,0.06,0.024).translate(0,0,0.088));
  p.lens(box(0.168,0.264,0.066,0.029).translate(0,0,0.14), color === AMBER ? 0xff950e : color, color === AMBER ? 1.65 : 2.1);
  for (const y of [-0.085,0,0.085])
    p.add('hullBlack',tube([[-0.104,y,0.1],[-0.084,y,0.185],[0.084,y,0.185],[0.104,y,0.1]],0.007,8));
  for (const x of [-0.048,0.048])
    p.add('steel',tube([[x,-0.154,0.105],[x,-0.128,0.196],[x,0.128,0.196],[x,0.154,0.105]],0.006,8));
  return p;
}
