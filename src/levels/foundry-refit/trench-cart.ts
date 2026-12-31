// The ingot cart in the trench: two four-wheel bogies under a riveted frame, two sawn ingots chained down in saddles.
// Origin on the trench floor, long side along x, 2.85 × 1.19 m on plan (its collider in ingot-gallery.ts).
import type { V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';

const { PI } = Math;
export const CART = { half: [1.425, 0.66, 0.595], ingot: 0.27, lane: 0.285, bed: 0.66 } as const;
const cross = (r: number, w: number, seg = 16) => rod(r, w, seg).translate(0, -w / 2, 0).rotateX(PI / 2);
const along = (r: number, w: number, seg = 16) => rod(r, w, seg).translate(0, -w / 2, 0).rotateZ(PI / 2);
export const GAUGE = 0.4;
const RAIL = 0.018,
  WHEEL = 0.15;

function wheel(s: number) {
  // Dished web, coned tread, and the flange on the inside where it belongs.
  return turn([[0, 0.02], [0.045, 0.02], [0.05, 0.035], [0.1, 0.03], [0.112, 0.055], [WHEEL - 0.004, 0.055], [WHEEL, 0], [WHEEL + 0.004, -0.03], [WHEEL + 0.032, -0.036], [WHEEL + 0.03, -0.056], [0, -0.056]], 26)
    .rotateX((s * PI) / 2);
}

function bogie() {
  const p = new Part(), y = RAIL + WHEEL;
  for (const x of [-0.25, 0.25]) {
    p.add('railSteel', cross(0.035, GAUGE * 2, 12).translate(x, y, 0));
    for (const s of [-1, 1]) {
      p.add('cutSteel', wheel(s).translate(x, y, s * GAUGE), { wear: 1, shade: 0.8 });
      // Axle box, its cap and the spring on top.
      p.add('castGrey', box(0.15, 0.15, 0.08, 0.02).translate(x, y, s * (GAUGE + 0.115)), { shade: 0.6 });
      p.add('steel', cross(0.045, 0.03, 12).translate(x, y, s * (GAUGE + 0.165)));
      for (let k = 0; k < 4; k++) p.add('railSteel', rod(0.042, 0.014, 12).translate(x, y + 0.078 + k * 0.023, s * (GAUGE + 0.115)), { shade: 0.8 });
    }
  }
  for (const s of [-1, 1]) {
    p.add('hullBlack', box(0.86, 0.07, 0.07, 0.012).translate(0, y + 0.185, s * (GAUGE + 0.115)), { wear: 1 });
    p.add('hullBlack', box(0.2, 0.13, 0.06, 0.012).translate(0, y + 0.06, s * (GAUGE + 0.115)), { wear: 1 });
    // Brake blocks hung between the wheels.
    for (const x of [-0.075, 0.075]) p.add('castGrey', box(0.035, 0.15, 0.06, 0.01).rotateZ(x > 0 ? -0.12 : 0.12).translate(x, y, s * GAUGE), { shade: 0.5 });
  }
  p.add('hullBlack', box(0.2, 0.12, GAUGE * 2, 0.02).translate(0, y + 0.15, 0));
  p.add('steel', rod(0.12, 0.15, 18).translate(0, y + 0.21, 0));
  return p;
}

function ingot(length: number, z: number, lot: string) {
  const p = new Part(), r = CART.ingot, y = CART.bed + 0.1 + r;
  // Mould skin: shallow rings where it froze, a rounded shoulder, saw-bright ends.
  const n = 12, skin: [number, number][] = [[r - 0.022, 0]];
  for (let k = 0; k <= n; k++) skin.push([r - (k % 2) * 0.0045, 0.02 + (k / n) * (length - 0.04)]);
  skin.push([r - 0.022, length]);
  p.add('castSteel', turn(skin, 34).rotateZ(-PI / 2).translate(-length / 2, y, z), { shade: 0.62 });
  for (const s of [-1, 1]) {
    p.add('cutSteel', turn([[r - 0.022, 0], [0.203, 0], [0.2, 0.003], [0.133, 0.005], [0.13, 0.002], [0.052, 0.001], [0.05, 0.004], [0, 0.004]], 34).rotateZ((-s * PI) / 2).translate((s * length) / 2, y, z), { shade: 0.85, wear: 1 });
    p.decal({ kind: 'stencil', text: lot, size: 0.1, color: 0x1c1f22, worn: 0.25 }, (s * (length + 0.026)) / 2, y + 0.07, z, (s * PI) / 2);
  }
  return p;
}

function halfLoad(p:Part) {
  const { bed, lane, ingot:r }=CART;
  const y=bed+.1+r;
  p.merge(ingot(2.28,-lane,'41-B'));
  // The two sling eyes have fallen together on top of the bar.
  for(const x of [-.61,.61]){
    const loop: V3[]=[];
    for(let i=0;i<=32;i++){
      const a=i*Math.PI/16;
      loop.push([x,y+(r+.011)*Math.cos(a),-lane+(r+.011)*Math.sin(a)]);
    }
    for(const dx of [-.016,0,.016])p.add('yellow',tube(loop,.011,6).translate(dx,0,0),{shade:.62});
    for(const s of [-1,1])p.add('leatherDark',tube([[x,y+r+.016,-lane],[x+s*.043,1.364,-lane+.011],[x+s*.165,1.348,-lane+.042],[x+s*.167,1.316,-lane+.034],[x+s*.033,1.314,-lane]],.015,8));
  }
  // Loose packing between the saddles, one binding dangling from its buckle.
  for(const x of [-.46,.36]) {
    p.add('leather',box(.126,.083,.43,.007).rotateY(x*.39).translate(x,bed+.053,lane),{shade:1.15,wear:.86});
    for(const dx of [-.032,.015,.044]) p.add('leatherDark',box(.006,.004,.36,.001).translate(dx,.043,0).rotateY(x*.39).translate(x,bed+.053,lane));
  }
  const loose:V3[]=[[-.19,.685,.06],[-.19,.68,.49],[-.19,.67,.596],[-.19,.612,.617],[-.19,.37,.62],[-.19,.17,.598],[-.19,.104,.632]];
  for(let i=1;i<loose.length;i++){
    const a=loose[i-1],b=loose[i],dy=b[1]-a[1],dz=b[2]-a[2];
    p.add('yellow',box(.071,.009,Math.hypot(dy,dz)+.005,.002).rotateX(-Math.atan2(dy,dz)).translate(a[0],a[1]+dy/2,a[2]+dz/2),{shade:.7});
  }
  p.add('steel',box(.113,.094,.04).translate(-.19,.591,.62),{wear:1});
  p.add('hullBlack',along(.021,.108).translate(-.19,.595,.642));
}

export function trenchCart(load:'full'|'half'|'empty'='full',curve=0) {
  const p = new Part(), { bed } = CART;
  const serial=load==='full'?'T-07':load==='half'?'T-12':'T-03';
  const enamel={wear:load==='empty'?1:.77,shade:load==='empty'?.64:load==='half'?1.12:1,slide:load==='full'?undefined:true as const};
  for (const s of [-1, 1]) {
    if(load!=='full') p.add('yellow',box(.17,.09,.09,.02).rotateZ(.35).translate(-1.23,RAIL+.05,s*GAUGE),{wear:.84});
    p.add('yellow', box(0.17, 0.09, 0.09, 0.02).rotateZ(-0.35).translate(1.23, RAIL + 0.05, s * GAUGE), { wear: 1 });
  }
  for (const x of [-0.82, 0.82]) {
    p.merge(bogie(), x, 0, 0, curve ? Math.asin(x / curve) : 0);
    p.add('castGrey', box(0.32, 0.13, 1.02).translate(x, bed - 0.1, 0));
  }
  // Frame: channel sills with gussets, cross-bearers, a plate deck set down between them.
  for (const s of [-1, 1]) {
    const z = s * 0.545;
    p.add('foundryOrange', box(2.7, 0.15, 0.022).translate(0, bed - 0.09, z - s * 0.03), enamel);
    for (const y of [bed - 0.17, bed - 0.012]) p.add('foundryOrange', box(2.7, 0.022, 0.09, 0.006).translate(0, y, z), enamel);
    for (let k = 0; k < 8; k++) p.add('foundryOrange', box(0.018, 0.14, 0.06).translate(-1.19 + k * 0.34, bed - 0.09, z), { shade: 0.85, wear: 1 });
    for (let k = 0; k < 15; k++) p.add('steel', cross(0.011, 0.012, 6).translate(-1.26 + k * 0.18, bed - 0.045, z - s * 0.012));
    p.decal({ kind: 'stencil', text: serial, size: 0.085, color: 0xe6ddbd, worn: 0.35 }, -s * 0.68, bed - 0.09, z - s * 0.017, s > 0 ? 0 : PI);
    p.decal({ kind: 'stencil', text: 'MAX 6 T', size: 0.06, color: 0xe6ddbd, worn: 0.35 }, s * 0.68, bed - 0.09, z - s * 0.017, s > 0 ? 0 : PI);
    // Stake pockets, stakes and the grab rail between the end pair.
    for (const x of [-1.15, 0, 1.15]) p.add('hullBlack', box(0.1, 0.17, 0.05, 0.01).translate(x, bed - 0.09, z + s * 0.022), { wear: 1 });
    for (const x of [-1.15, 1.15]) {
      p.add('steel', box(0.055, 0.42, 0.03, 0.008).translate(x, bed + 0.15, z + s * 0.02), { shade: 0.7, wear: 1 });
      p.add('steel', cross(0.03, 0.02, 12).translate(x, bed + 0.33, z + s * 0.02));
    }
  }
  for (const x of [-1.05, -0.35, 0.35, 1.05]) p.add('hullBlack', box(0.09, 0.12, 1.02).translate(x, bed - 0.1, 0));
  for (let k = 0; k < 4; k++) p.add('castDark', box(0.655, 0.022, 0.97, 0.005).translate(-0.99 + k * 0.66, bed, 0), { shade: 0.7 + (k % 3) * 0.05, wear: 1 });
  // Headstocks: striped beam, sprung buffers, drawhook with its link hanging, brake pipe.
  for (const s of [-1, 1]) {
    p.add('foundryOrange', box(0.07, 0.21, 1.13, 0.012).translate(s * 1.355, bed - 0.09, 0), enamel);
    p.decal({ kind: 'hazard', w: 1.08, h: 0.075 }, s * 1.392, bed - 0.04, 0, (s * PI) / 2);
    for (const z of [-0.36, 0.36]) {
      p.add('castGrey', along(0.05, 0.05, 14).translate(s * 1.405, bed - 0.135, z), { shade: 0.6 });
      p.add('steel', along(0.075, 0.014, 18).translate(s * 1.425, bed - 0.135, z), { wear: 1 });
    }
    p.add('steel', tube([[s * 1.38, bed - 0.14, 0], [s * 1.43, bed - 0.14, 0], [s * 1.445, bed - 0.11, 0], [s * 1.42, bed - 0.085, 0]], 0.016, 8), { wear: 1 });
    p.add('railSteel', tube([[s * 1.42, bed - 0.13, -0.022], [s * 1.425, bed - 0.27, -0.028], [s * 1.425, bed - 0.29, 0], [s * 1.425, bed - 0.27, 0.028], [s * 1.42, bed - 0.13, 0.022]], 0.01, 7));
    p.add('rubber', tube([[s * 1.38, bed - 0.16, 0.2], [s * 1.42, bed - 0.25, 0.19], [s * 1.415, bed - 0.33, 0.14], [s * 1.4, bed - 0.27, 0.1]], 0.017, 8));
    p.add('brass', rod(0.024, 0.035, 10).translate(s * 1.4, bed - 0.285, 0.1));
  }
  if (load==='empty') {
    // Scars where the packing slid and a mismatched repair across the old bed.
    for(const x of [-.91,.08,.91]) {
      p.add('rustChip',box(.127,.014,.92,.004).translate(x,bed+.019,0),{wear:1,shade:.52});
      for(const z of [-.37,.37])p.add('steel',rod(.023,.008,6).translate(x,bed+.026,z));
    }
    for(let i=0;i<7;i++) p.add('railSteel',box(.009,.004,.33+i*.024,.001).rotateY(.13).translate(.47+.031*i,bed+.014,.1),{shade:.55});
    return p;
  }
  // Load: two ingots in three hardwood-lined saddles, one sitting proud of the other.
  const y = bed + 0.1 + CART.ingot;
  for (const x of [-0.86, 0, 0.86]) {
    p.add('hullBlack', box(0.13, 0.09, 1.04, 0.012).translate(x, bed + 0.05, 0), { wear: 1 });
    for (const lane of [-1, 1]) for (const s of [-1, 1]) p.add('rubber', box(0.12, 0.05, 0.17, 0.012).rotateX(-s * 0.55).translate(x, bed + 0.125, lane * CART.lane + s * 0.165), { shade: 1.3 });
  }
  if(load==='half') {
    halfLoad(p);
    return p;
  }
  p.merge(ingot(2.36, -CART.lane, '41-C'), 0.1, 0, 0);
  p.merge(ingot(2.2, CART.lane, '41-D'), -0.06, 0, 0);
  // Two lashings: a strap pulled tight over both, down to a ratchet on the sill.
  for (const x of [-0.46, 0.5]) {
    const over: V3[] = [[x, bed - 0.02, -0.575]], r = CART.ingot + 0.007;
    for (const a of [170, 145, 120, 95]) over.push([x, y + Math.sin((a * PI) / 180) * r, -CART.lane + Math.cos((a * PI) / 180) * r]);
    for (const a of [85, 60, 35, 10]) over.push([x, y + Math.sin((a * PI) / 180) * r, CART.lane + Math.cos((a * PI) / 180) * r]);
    over.push([x, bed - 0.02, 0.575]);
    for (let i = 1; i < over.length; i++) {
      const [a, b] = [over[i - 1], over[i]], dy = b[1] - a[1], dz = b[2] - a[2], w = Math.hypot(dy, dz);
      p.add('yellow', box(0.055, 0.007, w + 0.006, 0).rotateX(-Math.atan2(dy, dz)).translate(x, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), { shade: 0.7 });
    }
    for (const s of [-1, 1]) {
      p.add('steel', box(0.075, 0.13, 0.035, 0.008).translate(x, bed + 0.08, s * 0.578), { wear: 1 });
      p.add('railSteel', along(0.02, 0.1, 10).translate(x, bed + 0.1, s * 0.585));
    }
  }
  return p;
}
