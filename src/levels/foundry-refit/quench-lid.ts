import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import type { LevelBuilder } from '../../game/level';
import { iceSheet, lineDistance, mergeIce, type Loop } from '../../render/ice-sheet';
import { lakeIce } from '../../render/materials/lake-ice';
import { refracts } from '../../render/scene-snapshot';
import { hash, Part } from '../kit/paint';
import { fringe, rime } from '../kit/ice';
import { Faces } from '../kit/shape';
import { bank } from './quench-banks';
import { channel, feet, WATERLINE as y, type Point } from './layout';

// The two faces of a plate stay parallel. The fresh fracture between them is rough
// and white at the upper arris, glassy at the foot, with the same cracks as the top.
function plate(loop: Loop, h: number, thick: number, shelf = false) {
  const sheet = iceSheet({ outline: loop, y: h, thickness: thick, depthAt: () => thick * 1.5,
    detail: Math.max(0.13, thick * 1.6), frost: [{ line: loop, reach: shelf ? 0.32 : 0.18, amount: shelf ? 1.18 : 0.94 }],
    stressAt: (x, z) => 0.08 + 0.32 * Math.max(0, 1 - lineDistance(loop, x, z) / 0.17) });
  const pos: number[] = [], ice: number[] = [];
  const clockwise = loop.reduce((a, [x, z], i) => {
    const [u, v] = loop[(i + 1) % loop.length];
    return a + x * v - z * u;
  }, 0) < 0;
  const rim = clockwise ? loop.slice().reverse() : loop;
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    for (const k of [0, 1, 2, 2, 1, 3]) {
      const [x, z] = k < 2 ? a : b, top = k % 2;
      pos.push(x, h - (1 - top) * thick, z);
      ice.push(top ? 1 : 0.16, thick, top ? 0.53 : 0.12, top ? 0.92 : 0.26);
    }
  });
  const face = new BufferGeometry();
  face.setAttribute('position', new Float32BufferAttribute(pos, 3));
  face.setAttribute('aRest', new Float32BufferAttribute(pos, 3));
  face.setAttribute('aIce', new Float32BufferAttribute(ice, 4));
  face.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  face.computeVertexNormals();
  return mergeIce([sheet.top, sheet.under, face]);
}

// Distances along z where the lid is still welded to each wall. The longest
// tear, facing the player below the first carrier, shed the largest pair.
const shelves = {
  right: [[-73.8,-70],[-68.6,-64.2],[-63.3,-60.9],[-54.1,-50],[-48.2,-45.96],[-42.66,-39.1],[-32.8,-29.2],[-27.9,-23],[-22.3,-19.4],[-19,-16.2]],
  left: [[-73,-67.5],[-64.26,-61.3],[-59,-55.7],[-52.8,-49.4],[-48.5,-46.1],[-42.4,-39.2],[-32.74,-30],[-25.8,-21.4],[-21,-17.1]],
};

export function fallenLid(b: LevelBuilder) {
  const pieces: BufferGeometry[] = [], overhead: BufferGeometry[] = [], frost = new Part();
  // Across the bend one raft stayed level. The next was driven up over
  // the rim. Its top is the unchanged 2.08 m crawler footing.
  function span(lo: number, hi: number, start: number, end: number, top: number, depth: number) {
    const tear = (z: number, sign: number): Loop => Array.from({ length: 29 }, (_, i) => {
      const x = lo + (hi - lo) * i / 28;
      return [x, z + sign * (0.17 + 0.57 * hash(z, i) ** 2 + 0.14 * Math.sin(2.4 * x))];
    });
    const front = tear(start, -1), back = tear(end, 1);
    // Both crawlers run to z = -33 before dropping off the broken edge.
    if (top > y) for (const point of back)
      if (point[0] > 2.2 && point[0] < 5.1) point[1] = -33 + 0.12 * hash(point[0]);
    const [x, z] = front[13];
    b.waterFlow({ kind: 'drip', from: [x, top - depth, z], to: [x, -1.984, z], period: 4.3 + hash(start), phase: 1.8, width: 0.027 });
    overhead.push(plate([...front, ...back.slice().reverse()], top, depth, true));
    for (const edge of [front, back]) for (let i = 1; i < edge.length; i++) {
      if (hash(edge[i][0], start) < 0.56) continue;
      fringe(frost, feet(edge[i - 1], top - depth), feet(edge[i], top - depth),
        { max: 0.19 + 0.53 * hash(i, end), seed: i + start, density: 19, cover: 0.81 });
    }
  }
  span(-4.9, 7, -44.9, -43.8, y, 0.31);
  span(-2.6, 9.7, -38, -33.9, 2.08, 0.61);

  // Intersect the last incline at the exact level where the lid froze.
  const index = channel.findIndex(r => r.y > y);
  const low = channel[index - 1], high = channel[index];
  const t = (y - low.y) / (high.y - low.y);
  const crossing = low.left[1] + t * (high.left[1] - low.left[1]);
  const midX = (low.left[0] + low.right[0]) * (1 - t) / 2 + (high.left[0] + high.right[0]) * t / 2;
  // A low, boot-worn remnant across the breach.
  const step: Loop = Array.from({length:21},(_,i)=>[midX-1.55+i*.155,crossing-.035-.16*hash(i)]);
  overhead.push(plate([...step,[midX+1.55,crossing+.16],[midX-1.55,crossing+.16]],y+.026,.135));
  for (const side of ['left', 'right'] as const) {
    const sign = side === 'left' ? 1 : -1;
    const wall = (z: number) => {
      const i = Math.max(1, channel.findIndex(r => r[side][1] >= z));
      const [x0, z0] = channel[i - 1][side], [x1, z1] = channel[i][side];
      return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
    };
    const lip = (d: number, z: number): Point =>
      [midX - sign * (d + 0.22 * hash(d, sign)), crossing + z * (sign > 0 ? 1 : 0.74)];
    const rim: Loop = [[wall(crossing) - sign * 0.08, crossing + 0.22], lip(1.04, 0.18), lip(1.13, -0.34),
      lip(1.48, -0.61), lip(1.31, -0.9), lip(2.27, -1.44), lip(2.45, -2.18),
      [wall(crossing - 2.7) - sign * 0.08, crossing - 2.7]];
    const broken: Loop = [];
    for (let i=0;i<rim.length;i++) {
      const [x,z] = rim[i];
      broken.push([x,z]);
      if (i===0 || i===rim.length-1) continue;
      const [u,v] = rim[i+1];
      for (let k=1;k<5;k++)
        broken.push([x+(u-x)*k/5+sign*.105*hash(i,k,sign),z+(v-z)*k/5-.13*hash(k,i,sign)]);
    }
    overhead.push(plate(broken, y + 0.19, 0.39, true));
    // A second broken course is stranded on the uphill shoulder.
    overhead.push(plate([lip(1.31,.45),lip(1.22,.09),lip(1.62,-.21),lip(1.74,-.15),
      lip(2.02,-.37),lip(2.24,-.31),lip(2.6,-.65),lip(3.38,-.48),lip(3.4,.48)],y+.32,.17,true));
    for (let i = 1; i < 7; i++)
      rime(frost, feet(rim[i], y + 0.18), feet(rim[i + 1], y + 0.18), { r: 0.069, seed: i * sign });
    for (const [i, [start, end]] of shelves[side].entries()) {
      const seed = sign * (i + 9), n = Math.ceil((end - start) / 0.52);
      const thick = 0.14 + 0.13 * hash(seed, 18);
      const edge: Loop = [], back: Loop = [];
      for (let j = 0; j <= n; j++) {
        const z = start + (end - start) * (j + (j && j < n ? hash(seed, j) * 0.56 - 0.28 : 0)) / n;
        const reach = j === 0 || j === n ? 0.23 :
          (start > -23 ? 1.14 : 1.72 + 1.57 * hash(seed, 11)) *
          (0.46 + 0.41 * Math.sin(Math.PI * j / n) + 0.36 * hash(seed, j, 2));
        edge.push([wall(z) + sign * reach, z]);
        back.push([wall(z) - sign * 0.055, z]);
        if (j && hash(seed, j, 4) > 0.51)
          rime(frost, feet(edge[j - 1], y - 0.018), feet(edge[j], y - 0.018),
            { r: 0.044 + 0.032 * hash(j, seed), seed: seed - j, cover: 0.82, step: 0.13, needles: 2 });
        if (j && reach > 0.41 && hash(seed, j, 3) > 0.48)
          fringe(frost, feet(edge[j - 1], y - thick), feet(edge[j], y - thick), { max: 0.48, seed: seed + j, density: 19, cover: 0.87 });
      }
      if ((side === 'right' && start === -68.6) || (side === 'left' && start === -52.8)) {
        const [x, z] = edge[Math.floor(n / 2)];
        b.waterFlow({ kind: 'drip', from: [x, y - thick, z], to: [x, start < -63 ? -2.98 : -1.98, z],
          period: start < -63 ? 3.6 : 4.1, width: 0.028, phase: hash(seed) });
      }
      const root = [...back];
      const slab = plate([...edge, ...back.reverse()], y, thick, true);
      const p = slab.getAttribute('position');
      for (let k=0;k<p.count;k++) {
        const weld = Math.max(0,1-lineDistance(root,p.getX(k),p.getZ(k),false)/1.12);
        p.setY(k,p.getY(k)+(p.getY(k)<y-.01?-.24:.06)*weld);
      }
      slab.computeVertexNormals();
      overhead.push(slab);
    }

    pieces.push(bank(sign, wall));
    // A continuous frozen fillet follows the tile, including behind the gaps.
    // White frost lies on top of it. Its face and its underside are the same clear ice as the shelves: frost paint in its own shade is stone.
    const crust = new Faces(), pos: number[] = [], clear: number[] = [];
    const glass = (a: number[], b: number[], c: number[], d: number[], j: number) => {
      for (const [q, top] of [[a, 1], [b, 1], [c, 0], [a, 1], [c, 0], [d, 0]] as const) {
        pos.push(...q);
        clear.push(!j || (j === 1 && top) ? 1 : j === 1 ? 0.3 : 0.12, 0.42, j === 1 && top ? 0.5 : 0.16, j === 3 ? 0.35 : 0.85);
      }
    };
    const section = (i:number) => {
      const z = -73.92+(crossing+73.92)*i/390;
      const r = (j:number)=>.36*hash(i,sign,j)+.64*hash(Math.floor(i/4),sign,j);
      const mass = .5+.32*Math.sin(z*2.3)+.18*Math.sin(z*4.7);
      const point = (d:number,h:number): [number,number,number] => [wall(z)+sign*d,y+h,z];
      return [point(-.06,.08+.13*r(1)),point(.15+.21*mass,.04+.07*r(2)),
        point(.22+.32*mass+.17*r(3),-.08-.07*r(4)),point(.16+.19*mass,-.19-.19*r(5)),
        point(-.05,-.19-.27*mass-.17*r(6))];
    };
    let prev = section(0);
    for(let i=1;i<=390;i++) {
      const next = section(i), [a,c] = sign>0 ? [prev,next] : [next,prev];
      for(let j=0;j<4;j++) {
        if (j) { glass(a[j],c[j],c[j+1],a[j+1],j); continue; }
        const u = i*.16, v = u+sign*.16, h = j*.14;
        crust.flat(a[j],c[j],c[j+1],a[j+1],[[u,h],[v,h],[v,h+.14],[u,h+.14]], [1,.94,.68,.78][j]);
      }
      // In clusters, where the melt ran: bare stretches between them.
      if(hash(i,sign)>(Math.sin(i*.21+sign)+Math.sin(i*.083)>.35?.35:.9)) fringe(frost,prev[3],next[3],{max:.5,density:16,seed:i,cover:.84,far:true});
      prev=next;
    }
    frost.add('frost',crust.build(),{frost:.5});
    let last = -80;
    for(const rib of channel) {
      const z = rib.left[1];
      if(z-last<=3.65 || z>=crossing) continue;
      last=z;
      const post = (dz:number): [number,number,number] =>
        [wall(z)+sign*(.095+.5*Math.cos(dz*2.3)),y-.12+.05*Math.sin(z+dz*6),z+dz];
      // Where the lid froze round a post it left a collar: a lump of the same ice, white on its back.
      const ring = (q:number) => {
        const t = q/9*2-1, [x,h,v] = post(t*.72), r = .25*Math.sqrt(1-t*t*.94);
        return Array.from({length:9},(_,n): [number,number,number] => {
          const a = n/9*2*Math.PI, lump = r*(.8+.42*hash(z,q,n));
          return [x+lump*Math.cos(a)*sign,h+lump*.86*Math.sin(a),v+.05*(hash(n,q,z)-.5)];
        });
      };
      for (let q=0;q<9;q++) {
        const [a,c] = sign>0 ? [ring(q),ring(q+1)] : [ring(q+1),ring(q)];
        for (let n=0;n<9;n++) { const m = (n+1)%9; glass(a[m],c[m],c[n],a[n], n>0&&n<4 ? 0 : n<5 ? 1 : 2); }
      }
      fringe(frost,post(-.34),post(.34),{max:.64,density:14,seed:z,cover:.94});
    }
    const face = new BufferGeometry();
    for (const name of ['position', 'aRest']) face.setAttribute(name, new Float32BufferAttribute(pos, 3));
    face.setAttribute('aIce', new Float32BufferAttribute(clear, 4));
    face.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    face.computeVertexNormals();
    overhead.push(face);
  }
  frost.place(b, [0, 0, 0], 0, { shadow: false });
  const ice = lakeIce({ absorb: { x: 1.65, y: 1.3, z: 0.95 }, deep: 0x09141e, pale: 0x738491, milk: 0.21, glow: 0.66, below: 0x476785 });
  const prepare = ice.onBeforeCompile, key = ice.customProgramCacheKey();
  ice.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('float strain = vIce.z', `
      bool fallen = vIce.z > 1.;
      if (fallen) {
        float hit = vIce.z - 1.;
        iceWhite = clamp(iceWhite*.68 + hit*(photo0+photo1+pow(iceB.r,9.))*1.25 + strings*.95,0.,1.);
        iceMilk = max(iceMilk,.29 + .33*iceC.b);
        frost = (1.-iceRim)*(.09+.72*smoothstep(.46,1.04,vIce.x+.72*(rimeH-.5)));
      }
      float strain = (fallen ? vIce.z-1. : vIce.z)`).replace('vec2 heave =', `
      // Let real feet and their shadows read even without a scene copy on low.
      if (iceUnder > .5 && vIceW.y > 1.4 && vIceW.z > -40. && vIceW.z < -33.)
        diffuseColor.a = .38 + .46 * max(iceWhite, frost);
      roughnessFactor = max(roughnessFactor, .235);
      if (fallen) {
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.046,.235,.246)*(fibre+.47),iceRim*(1.-frost)*(1.-iceWhite));
        diffuseColor.rgb *= .68 + .27*iceWhite;
        roughnessFactor = max(roughnessFactor,.26);
      }
      vec2 heave =`).replace('totalEmissiveRadiance += iceSeen * iceClear;',`
      if (fallen) {
        totalEmissiveRadiance *= .32;
        iceClear *= .54;
      }
      totalEmissiveRadiance += iceSeen * iceClear;`);
  };
  ice.customProgramCacheKey = () => key + '-quench-lid';
  const shelf = refracts(new Mesh(mergeIce(overhead), ice));
  shelf.name = 'Quench ice canopy';
  b.live(shelf, [3, y, -46]);
  const lid = refracts(new Mesh(mergeIce(pieces), ice));
  lid.name = 'Broken quench ice';
  lid.receiveShadow = true;
  b.live(lid, [3, y, -46]);
}
