// FM6. The outside of the web follows the wall and rolls into the crown. Local +z faces the room.
import { Part, hash } from './paint';
import { bend, box, Faces, plate, rib, turn, type V2 } from './shape';
import { hexBolt, stud } from './panels';
import { spans } from './run';
import type { WallStyle } from './walls';
import { cableTray } from './pipes';

const PI = Math.PI;

/** Floor to crown. The end of the return is at z = reach. */
export function hullFrame(h: number, radius = 1.5, reach = radius, section = 1) {
  h /= section; radius /= section; reach /= section;
  const p = new Part(), r = Math.min(radius, h * 0.43), spring = h - r;
  const add = (paint: Parameters<Part['add']>[0], g: Parameters<Part['add']>[1]) =>
    p.add(paint, section === 1 ? g : g.scale(section,section,section));
  const arc = (d: number): V2[] => r ? bend(r, spring, r - d, PI, PI / 2, 10) : [];
  const path = (d: number): V2[] => [[d, 0], ...arc(d), ...(!r || reach > r ? [[r ? reach : d, h - (r ? d : 0)] as V2] : [])];
  const holes: V2[][] = [];
  const punch = (z: number, y: number) => holes.push(bend(z, y, 0.115, 0, 2 * PI, y * section < 4 ? 14 : 10).slice(0, -1));
  const count = Math.floor((spring - 0.62) / (h > 8 ? 0.73 : 0.52));
  for (let i = 0; i < count; i++) punch(0.25, 0.35 + (i + 0.5) * (spring - 0.62) / count);
  const n = Math.floor((r - 0.25) * PI / 1.16);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * PI / (2 * n);
    punch(r - (r - 0.25) * Math.cos(a), spring + (r - 0.25) * Math.sin(a));
  }
  for (let z = r + 0.33; r && z < reach - 0.22; z += 0.55) punch(z, h - 0.25);
  add('hullBlack', plate([...path(0.02), ...path(0.48).reverse()], 0.08, { holes, back: true, c: h > 8 ? 0 : 0.005 }).rotateY(-PI / 2).translate(-0.04, 0, 0));
  for (const d of [0, 0.45]) add('hullBlack', rib(path(0).reverse(), [
    [-0.15, d], [0.15, d], [0.15, d + 0.04], [0.14, d + 0.05], [-0.14, d + 0.05], [-0.15, d + 0.04],
  ]));
  add('railSteel', box(0.44, 0.09, 0.59, 0.014).translate(0, 0.045, 0.25));
  for (const y of [0.21, spring - 0.12]) {
    const bolt = y*section > 10 ? stud : hexBolt;
    add('railSteel', box(0.33, 0.23, 0.04, 0.008).translate(0, y, 0.516));
    for (const s of [-1, 1]) {
      add('railSteel', box(0.04, 0.26, 0.398, 0.008).translate(s * 0.058, y, 0.25));
      for (const dy of [-0.068, 0.068]) {
        add('cutSteel', bolt(0.027).translate(s * 0.095, y + dy, 0.535));
        for (const z of [0.13, 0.37]) add('cutSteel', bolt(0.024).rotateY(s * PI / 2).translate(s * 0.078, y + dy, z));
      }
    }
  }
  return p;
}

/** The hall's block, as the `blocks` paint draws it. */
const BLOCK = 1.2;
export type Heat = 'clean' | 'scorched' | 'repair';
/** One field of blocks, cropped to the opening. Joint shadows share vertices' shade with the smoke. */
function lining(p: Part, left: number, right: number, bottom: number, top: number, floor: number, heat: Heat, seed: number, block: number) {
  const width = right - left, mid = (left + right) / 2, kick = Math.min(top, floor + 1.2);
  p.add(block>1?'black':'steel', box(width, top - bottom, 0.036, 0).translate(mid, (bottom + top) / 2, 0.018));
  if (bottom < kick) {
    const h = kick - bottom;
    p.add('hullBlack', box(width - 0.01, h, 0.064, 0.009).translate(mid, bottom + h / 2, 0.066), { slide: [left, seed] });
    p.add('steel', box(width, 0.046, 0.092, 0.006).translate(mid, kick - 0.023, 0.072));
    for (let x = left + 0.24; x < right - 0.1; x += 0.6)
      for (const y of [bottom + 0.1, kick - 0.12]) if (h > 0.3) p.add('cutSteel', hexBolt(0.017).translate(x, y, 0.098));
  }
  const lo = Math.max(bottom, kick);
  if (top <= lo + 0.02) return;
  const cols = Math.max(1, Math.round(width / block)), rows = Math.max(1, Math.round((top - lo) / block));
  const w = width / cols, h = (top - lo) / rows;
  const smoke = (x: number, y: number) => {
    const u = x + seed, v = y - floor - 1.2;
    const edge = (block>1?3.05:1.68) + 0.55 * Math.sin(u * 1.5 + v) + 0.27 * Math.sin(3.7 * u - 2 * v);
    return heat === 'clean' ? 0 : Math.min(1, Math.max(0, (edge - v) * 0.64));
  };
  if (block > 1) {
    // A hall's blocks are one flush skin. Its joints are in the paint, and each block takes a different part of the ceramic.
    const skins = { hallCeramic: new Faces(), hallScorched: new Faces() };
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x0 = left + i * w, y0 = lo + j * h, x = x0 + w / 2, y = y0 + h / 2;
      const fresh = heat === 'repair' && i === Math.floor(cols / 2) && j === Math.min(1, rows - 1);
      const lot = 0.69 * (fresh ? 1.27 : 0.98 + 0.1 * (hash(seed, x, y) - 0.5));
      const shade = (px: number, py: number) => lot * (fresh ? 1 : 1 - 0.38 * smoke(px, py));
      const u = BLOCK * Math.floor(97 * hash(seed + 3, x, y)), v = BLOCK * Math.floor(89 * hash(seed + 7, y, x));
      skins[!fresh && smoke(x, y) > 0.32 ? 'hallScorched' : 'hallCeramic'].flat(
        [x0, y0, 0.08], [x0 + w, y0, 0.08], [x0 + w, y0 + h, 0.08], [x0, y0 + h, 0.08],
        [[u, v], [u + BLOCK, v], [u + BLOCK, v + BLOCK], [u, v + BLOCK]],
        [shade(x0, y0), shade(x0 + w, y0), shade(x0 + w, y0 + h), shade(x0, y0 + h)]);
      if (y - floor < 4) p.add('aluminiumDark', turn([[0.026,0],[0.02,0.006],[0.013,0.014],[0,0.014]], 8).rotateX(PI/2).translate(x,y,0.079));
    }
    for (const [name, skin] of Object.entries(skins)) if (!skin.empty) p.add(name as keyof typeof skins, skin.build());
    return;
  }
  const highStuds = new Faces();
  for (let i = 0; i < cols; i++) {
    const x = left + (i + 0.5) * w;
    if (i) p.add('steel', box(0.016, top - lo, 0.05, 0.002).translate(x - w / 2, (lo + top) / 2, 0.061));
    for (let j = 0; j < rows; j++) {
      const y = lo + (j + 0.5) * h, a = w / 2 - 0.01, b = h / 2 - 0.009;
      const fresh = heat === 'repair' && i === Math.floor(cols / 2) && j === Math.min(1, rows - 1);
      const lot = fresh ? 1.27 : 0.98 + 0.2 * (hash(seed,x,y)-0.5);
      const shade = (dx: number, dy: number) => lot * (fresh ? 1 : 1 - 0.82 * smoke(x + dx, y + dy));
      const f = new Faces();
      // Recess the perimeter into the retaining channel.
      const corners: V2[] = [[-a,-b],[a,-b],[a,b],[-a,b]];
      if (y - floor < 4.2) corners.forEach(([dx,dy], k) => {
        const [ex,ey] = corners[(k+1)%4]!;
        const rim = (u: number, v: number) => [x+u+Math.sign(u)*0.007, y+v+Math.sign(v)*0.007, 0.066];
        f.flat(rim(dx,dy),rim(ex,ey),[x+ex,y+ey,0.08],[x+dx,y+dy,0.08],
          [[0,0],[w,0],[w,0.02],[0,0.02]], [0.22,0.22,shade(ex,ey),shade(dx,dy)]);
      });
      f.flat([x-a,y-b,0.08], [x+a,y-b,0.08], [x+a,y+b,0.08], [x-a,y+b,0.08],
        [[0,0],[w,0],[w,h],[0,h]], [shade(-a,-b),shade(a,-b),shade(a,b),shade(-a,b)]);
      p.add(!fresh && smoke(x, y) > 0.32 ? 'scorchedCeramic' : 'boneCeramic', f.build(), { slide: [x * 1.17, y + seed] });
      if (Math.min(w,h) <= 0.16) continue;
      if (y - floor < 3) {
        p.add('aluminiumDark', turn([[0.026,0],[0.02,0.006],[0.013,0.014],[0,0.014]], 8).rotateX(PI/2).translate(x,y,0.079));
      } else {
        // A six-sided cap high up, with the shade of the washer along its lower edge.
        const v = (k: number) => {
          const u = Math.cos(k*PI/3), t = Math.sin(k*PI/3);
          return { p: [x+u*0.026,y+t*0.026,0.086], n: [0,0,1], uv: [u*0.04,t*0.04], shade: 0.76+t*0.52 };
        };
        for (let k=1;k<5;k++) highStuds.tri(v(0),v(k),v(k+1));
      }
    }
  }
  if (!highStuds.empty) p.add('aluminiumDark', highStuds.build(), { shadow: false });
}

export function foundryWall(heat: Heat | ((edge: number, bay: number) => Heat), options: { frames?: boolean; block?: number } = {}): Partial<WallStyle> {
  return { pitch: 4, haunch: 1.5, buildRun(b, run, style, o) {
    const n = Math.max(1, Math.round(run.length / style.pitch)), step = run.length / n;
    const height = (x: number) => {
      const [a,,c] = run.at(x, 0, 0);
      return typeof o.roof === 'number' ? o.roof : o.roof(a,c);
    };
    for (let i = 0; i <= n; i++) {
      const x = i * step, p = new Part();
      if (i < n && o.bay?.({ edge: run.edge, index: i, x0: x, x1: x + step, run }) !== null) {
        const gaps = run.gaps.filter(g => g.to > x && g.from < x + step).map(g => ({ ...g, from: g.from - x, to: g.to - x }));
        const roof = Math.min(height(x),height(x + step),height(x + step / 2));
        for (const s of spans(step, o.floor, roof, gaps)) lining(p, x + s.x0, x + s.x1, s.y0, s.y1, o.floor,
          typeof heat === 'function' ? heat(run.edge, i) : heat, (o.seed ?? 0) + run.edge * 11, options.block ?? 0.6);
      }
      if (options.frames !== false && (i < n || !run.turn[1]) && !run.gaps.some(g => g.from < x + 0.23 && g.to > x - 0.23))
        p.merge(hullFrame(height(x) - o.floor, style.haunch), x, o.floor, 0.08);
      p.place(b, run.matrix);
    }
  } };
}
export const FOUNDRY_WALL = foundryWall('clean');

/** Starts at the end of the curved returns, extends along +z. Services run across the bay. */
export function foundryVault(width: number, depth: number) {
  const p = new Part();
  p.add('hullBlack', box(width, 0.1, depth, 0.01).translate(width/2, 0.05, depth/2));
  for (const x of [0, width/2, width]) p.add('steel', box(0.14, 0.25, depth, 0.014).translate(x,-0.12,depth/2));
  const z = depth * 0.65;
  p.add('hullBlack', turn([[0.31,0],[0.31,width]],24).rotateZ(-PI/2).translate(0,-0.61,z));
  const joints = Math.max(1, Math.round(width/1.8));
  for (let i=0;i<joints;i++) {
    const x = (i+0.5)*width/joints;
    p.add('railSteel',turn([[0.308,-0.075],[0.34,-0.055],[0.34,0.055],[0.308,0.075]],24)
      .rotateZ(-PI/2).translate(x,-0.61,z),{shade:0.54});
    p.add('steel',box(0.085,0.32,0.11,0).translate(x,-0.16,z));
  }
  p.merge(cableTray(width, { hang: 0.52, cables: 5 }), 0,-0.52,depth * 0.25);
  p.add('cutSteel', turn([[0.075,0],[0.075,width]], 12).rotateZ(-PI/2).translate(0,-0.37,depth * 0.25));
  return p;
}
