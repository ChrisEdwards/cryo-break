// The hall's wall at working height, in the order a casting goes round it: sand rammed, cores baked, boxes stacked, the pour's slag
// broken out, runners weighed for the next melt, then ground, checked and stacked to go. Each job stopped where it stood.
// Local frame: x to the right as you face the wall, y from the floor, z out of the wall. Real lamps are spoken for in this hall, so each
// station's light is laid on the wall and floor under a fitting, and fed to the hall's bounce.
import { BoxGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { collidersOnly, hash, Part, pick, type Coat, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { gauge, handwheel } from '../kit/pipes';
import { ball, box, Faces, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { reflector } from './dispatch-shift';
import * as L from './layout';

const { PI, sin, cos, hypot, atan2 } = Math;
/** These bays are lit hard and close, and plain iron came out like plaster there: everything unpainted goes on darker. */
const DARKER: Partial<Record<Paint, number>> = { castDark: 0.34, steelDark: 0.42, castGrey: 0.6, steel: 0.66, hullBlack: 0.8 };
class Iron extends Part {
  private taking = false;
  add(paint: Paint, g: Parameters<Part['add']>[1], o: Coat = {}) { const k = this.taking ? undefined : DARKER[paint]; return super.add(paint, g, k ? { ...o, shade: (o.shade ?? 1) * k } : o); }
  // Pieces of another Iron were darkened when they were made.
  mergeAt(other: Part, m: Parameters<Part['mergeAt']>[1]) { this.taking = other instanceof Iron; super.mergeAt(other, m); this.taking = false; return this; }
}
type Solid = [x: number, width: number, depth: number, height: number];
type Station = { q: Part; solid: Solid[]; lamps: [x: number, y: number, z: number][] };
/** Out from the collision outline: past the tile and the bow of the wall across one bay. */
const PROUD = 0.33;
const BAYS: [number, () => Station, number?][] = [[106.2, skimmers, 0.75], [155.4, sand], [168.6, stove], [206.5, boxes], [220.9, slag], [244.5, returns], [337.5, fettling], [351.6, inspection], [5.7, stacked]];
/** Facing in, square to the oval. */
const yawAt = (a: number) => atan2(-cos((a * PI) / 180) / 37, -sin((a * PI) / 180) / 33);

/** Builds every station; returns where their lamps hang, for the bounce. */
export function castingStations(b: LevelBuilder): V3[] {
  const lights: V3[] = [];
  const yawBay = yawAt(132), mouth = L.feet(L.hall(132, 3.65));
  b.squadPort({ id: 'service', kind: 'gate', pos: mouth, yaw: yawBay, zones: ['cast'], paint: 'dewarOrange', label: '3-F' });
  const hood = new Iron();
  for (const s of [-1, 1]) {
    // A screened return on each pocket, with bolted access plates over the rams.
    const x = s * 2.23;
    bar(hood, 'hullBlack', x, 1.97, 0.48, 0.83, 0.65, 0.04);
    for (let i = 0; i < 7; i++)
      hood.add('railSteel', box(0.77, 0.022, 0.096, 0.004).rotateX(0.48).translate(x, 1.72 + i * 0.083, 0.53), { shade: 0.62, wear: 1.6 });
    for (const t of [-1, 1]) {
      bar(hood, 'castDark', x + t * 0.51, 1, 0.48, 0.07, 0.76, 0.05);
      for (const y of [0.68, 1.32, 1.65, 2.32]) hood.add('steel', hexBolt(0.026).translate(x + t * 0.51, y, 0.51));
    }
    hood.add('steelDark', box(0.1, 1.26, 0.1, 0.008).rotateZ(s * 0.8).translate(s * 1.78, 4.19, -0.1));
    lamp(hood, s * 2.22, 4.28, 1.13);
    feed(hood, s * 2.22, 4.64, s * 2.86);
    bar(hood, 'castDark', s * 2.22, 3.85, -1.33, 0.14, 1.46, 2.84);
  }
  bar(hood, 'steelDark', 0, 4.79, -1.42, 5.9, 0.16, 3.1);
  bar(hood, 'craneOrange', 0, 4.79, 0.16, 5.94, 0.19, 0.065, 0.76);
  hood.shade(5.96, 0.87, 0, 0.007, 0.23);
  hood.place(b, mouth, yawBay, { shadow: false });
  for (const [a, make, up = 0] of BAYS) {
    const { q, solid, lamps } = make(), at = L.feet(L.hall(a, PROUD), up), yaw = yawAt(a);
    for (const [x, y, z] of lamps) lights.push([at[0] + x * cos(yaw) + z * sin(yaw), y, at[2] - x * sin(yaw) + z * cos(yaw)]);
    if (!up) solid.forEach(([x, w, d, h], i) => { q.shade(w, d, x, 0.004 * i, d / 2); q.decal({ kind: 'shade', w: w + 0.9, h: h + 0.75, strength: 0.5 }, x, h / 2 + 0.05, 0.038 + 0.003 * i); });
    // Each lamp is fed from the post on its side of the bay.
    if (!up) lamps.forEach(([x, y]) => feed(q, x, y + 0.36, x < 0 ? -3.62 : 3.62));
    collidersOnly(b, () => { for (const [x, w, d, h] of solid) blockMesh(b, 'cover', new BoxGeometry(w, h, d + PROUD).translate(x, h / 2, (d - PROUD) / 2).rotateY(yaw).translate(...at)); });
    q.place(b, at, yaw, { shadow: false });
  }
  return lights;
}

/** Conduit from a lamp's bracket to a post: a box by the bracket, a set in the run, a clip to every metre. */
function feed(q: Part, x: number, y: number, to: number) {
  const s = Math.sign(to - x), h = y + 0.2, n = Math.max(2, Math.round(Math.abs(to - x) / 0.95));
  bar(q, 'castDark', x + s * 0.3, h, 0.075, 0.15, 0.13, 0.08, 1.3, 0.012); q.add('steelDark', tube([[x + s * 0.06, y, 0.07], [x + s * 0.16, y + 0.02, 0.07], [x + s * 0.24, h, 0.07]], 0.013, 7), { shade: 1.5 });
  // The wall bows in toward its posts, and the run goes with it.
  const out = (u: number) => 0.07 + (u * u) / 62, from = x + s * 0.36;
  q.add('steelDark', tube(Array.from({ length: 9 }, (_, i): V3 => { const u = from + ((to - from) * i) / 8; return [u, h, out(u)]; }), 0.02, 8), { shade: 1.6, wear: 1.2 });
  for (let i = 1; i <= n; i++) { const u = x + s * 0.36 + ((to - x - s * 0.36) * i) / (n + 0.4); bar(q, 'steel', u, h, out(u) - 0.01, 0.035, 0.075, 0.055, 0.9, 0.004); }
}
export const bar = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, c = 0.006, o: Coat = {}) => q.add(m, box(w, h, d, c).translate(x, y, z), { shade, wear: 1.3, ...o });
/** An enamel shade on a bent arm, and the light it lays on tile and floor. */
/** Every Foundry wall is dark plate this high from the floor, and pale tile above (`lining` in kit/foundry.ts). */
export const DARK_FOOT = 1.2;
export function lamp(q: Part, x: number, y: number, reach = 0.95, wide = 3.6, color = 0xffd3a0, wall = 0.045, floor = 0.055, face = 0.5) {
  bar(q, 'castDark', x, y + 0.34, 0.03, 0.16, 0.26, 0.05, 1, 0.012);
  q.add('steelDark', tube([[x, y + 0.36, 0.04], [x, y + 0.52, 0.12], [x, y + 0.56, 0.34], [x, y + 0.56, reach - 0.22], [x, y + 0.5, reach - 0.05], [x, y + 0.36, reach]], 0.021, 8));
  q.add('steelDark', tube([[x, y + 0.3, 0.05], [x, y + 0.42, reach * 0.62]], 0.012, 6));
  // Navy enamel over the white, an orange collar, a wire guard under the lip, on a cast bracket.
  const shell = turn([[0.302, 0.004], [0.3, 0.014], [0.274, 0.066], [0.199, 0.166], [0.115, 0.212], [0.05, 0.236], [0.05, 0.25], [0, 0.25]], 32); q.add('hullBlack', shell.translate(x, y + 0.004, reach), { shade: 0.85, wear: 1.2 });
  q.add('foundryOrange', turn([[0.05, 0.236], [0.062, 0.24], [0.062, 0.282], [0.048, 0.288], [0, 0.288]], 20).translate(x, y, reach), { shade: 0.75, wear: 1.3 }); q.add('castDark', turn([[0, 0.28], [0.044, 0.28], [0.04, 0.35], [0.024, 0.37], [0, 0.37]], 16).translate(x, y, reach), { shade: 1.1 });
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 4, c = cos(a), s = sin(a); q.add('steelDark', tube([-0.26, -0.21, -0.11, 0, 0.11, 0.21, 0.26].map((r): V3 => [x + r * c, y - 0.1 * (1 - (r / 0.26) ** 2) + 0.012, reach + r * s]), 0.005, 5), { shade: 1.1 }); }
  q.add('steelDark', tube(Array.from({ length: 21 }, (_, i): V3 => [x + 0.17 * cos((i * PI) / 10), y - 0.045, reach + 0.17 * sin((i * PI) / 10)]), 0.005, 5), { shade: 1.1 });
  q.add('castDark', plate([[-0.03, -0.12], [0.03, -0.12], [0.014, 0.1], [-0.014, 0.1]], 0.02, { back: true, c: 0.003 }).rotateY(PI / 2).translate(x, y + 0.36, 0.08), { shade: 1 }); for (const s of [-1, 1]) for (const t of [-1, 1]) q.add('steel', hexBolt(0.012).translate(x + s * 0.055, y + 0.34 + t * 0.095, 0.056), { shade: 0.8 });
  q.merge(reflector(0.3, 0.24), x, y, reach);
  q.washWall(color, face, wide, 3.8, x, y - 1.05, wall, DARK_FOOT); q.wash(color, floor, wide * 1.5, 4.6, x, 0.02, reach + 0.7, 0, -PI / 2); q.wash(color, floor * 0.7, wide * 0.8, 2.4, x, 0.026, reach + 0.4, 0, -PI / 2);
  return [x, y - 0.1, reach] as [number, number, number];
}
/** A bench on angle legs with a shelf. */
export function bench(q: Part, x: number, w: number, d: number, h: number, top: Paint, shade = 0.5) {
  const n = Math.round(d / 0.24); for (let i = 0; i < n; i++) bar(q, top, x, h - 0.04, 0.04 + (i + 0.5) * (d / n), w, 0.08, d / n - 0.008, shade * pick(0.86, 1.1, w * 10, i), 0.008);
  bar(q, 'steelDark', x, 0.26, d / 2 + 0.04, w - 0.14, 0.03, d - 0.12, 0.9); bar(q, 'hullBlack', x, h - 0.12, d - 0.02, w - 0.1, 0.09, 0.03, 1.2);
  for (const s of [-1, 1]) for (const z of [0.1, d - 0.03]) { bar(q, 'hullBlack', x + s * (w / 2 - 0.09), (h - 0.08) / 2, z, 0.075, h - 0.08, 0.075, 1.2); bar(q, 'castDark', x + s * (w / 2 - 0.09), 0.012, z, 0.14, 0.024, 0.14, 1); }
}
/** A bar of hooks bolted to the tile. */
function hooks(q: Part, x: number, y: number, w: number, n: number) {
  bar(q, 'hullBlack', x, y, 0.055, w, 0.1, 0.05, 1.2); for (const s of [-1, 1]) q.add('steel', hexBolt(0.018).translate(x + s * (w / 2 - 0.06), y, 0.08), { shade: 0.8 });
  return Array.from({ length: n }, (_, i) => { const u = x - w / 2 + ((i + 0.5) * w) / n; q.add('castDark', tube([[u, y + 0.01, 0.03], [u, y - 0.03, 0.1], [u, y - 0.03, 0.15], [u, y + 0.03, 0.17]], 0.011, 7)); return u; });
}
/** One half of an iron moulding box: ribbed sides, lugs with pins at the ends, sand struck off level. */
function flask(w: number, d: number, h: number, seed: number, full = true) {
  const q = new Iron(), m: Paint = seed % 3 ? 'castDark' : 'rustChip', t = 0.035;
  for (const s of [-1, 1]) { bar(q, m, 0, h / 2, s * (d / 2 - t / 2), w, h, t, 0.9 + 0.2 * hash(seed, s), 0.006); bar(q, m, s * (w / 2 - t / 2), h / 2, 0, t, h, d - 2 * t, 0.85, 0.006); }
  for (const s of [-1, 1]) { for (const y of [0.018, h - 0.018]) bar(q, m, 0, y, s * (d / 2 + 0.014), w + 0.04, 0.036, 0.05, 1.05, 0.006); for (let i = 0; i < 5; i++) bar(q, m, (i - 2) * w * 0.22, h / 2, s * (d / 2 + 0.012), 0.026, h - 0.06, 0.03, 0.95, 0.003); }
  for (const s of [-1, 1]) { q.add(m, plate([[-0.09, -0.12], [0.09, -0.12], [0.06, 0.03], [-0.06, 0.03]], 0.03, { back: true, c: 0.004 }).rotateX(-PI / 2).rotateY(s > 0 ? PI / 2 : -PI / 2).translate(s * (w / 2 + 0.03), h, 0), { shade: 1 }); q.add('railSteel', rod(0.014, 0.1, 8).translate(s * (w / 2 + 0.075), h - 0.04, 0), { shade: 0.8 }); q.add(m, tube([[s * w / 2, h * 0.5, -0.09], [s * (w / 2 + 0.07), h * 0.5, -0.07], [s * (w / 2 + 0.07), h * 0.5, 0.07], [s * w / 2, h * 0.5, 0.09]], 0.014, 7)); }
  if (full) bar(q, 'sootBlack', 0, h - 0.03, 0, w - 2 * t, 0.04, d - 2 * t, 1.6, 0.002);
  return q;
}
/** The things they cast here, rough from the sand. 0 a valve body, 1 an elbow, 2 an impeller, 3 a flanged ring, 4 a bearing block. */
export function casting(kind: number, m: Paint = 'castGrey', shade = 0.7) {
  shade *= 0.62; const q = new Iron(), o = { shade, wear: 1.1 };
  if (kind === 0) { q.add(m, turn([[0.0, 0], [0.17, 0], [0.17, 0.045], [0.1, 0.06], [0.16, 0.18], [0.17, 0.27], [0.13, 0.37], [0.1, 0.42], [0.15, 0.43], [0.15, 0.47], [0.05, 0.48], [0.05, 0.4]], 20), o); for (const s of [-1, 1]) q.add(m, turn([[0.09, 0], [0.09, 0.16], [0.155, 0.17], [0.155, 0.21], [0.07, 0.21], [0.07, 0.1]], 18).rotateZ(-s * PI / 2).translate(s * 0.08, 0.23, 0), o); }
  else if (kind === 1) { q.add(m, tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * (PI / 2); return [0.26 - 0.26 * cos(a), 0.05 + 0.3 * sin(a), 0]; }), 0.1, 16), o); q.add(m, turn([[0.07, 0], [0.165, 0], [0.165, 0.045], [0.07, 0.045]], 20), o); q.add(m, turn([[0.07, 0], [0.165, 0], [0.165, 0.045], [0.07, 0.045]], 20).rotateZ(-PI / 2).translate(0.26, 0.35, 0), o); }
  else if (kind === 2) { q.add(m, turn([[0.05, 0], [0.24, 0], [0.24, 0.03], [0.09, 0.06], [0.08, 0.16], [0.05, 0.17]], 24), o); for (let i = 0; i < 7; i++) q.add(m, plate([[0.06, 0], [0.235, 0], [0.225, 0.075], [0.08, 0.14]], 0.02, { back: true, c: 0.004 }).rotateY((i / 7) * PI * 2), o); }
  else if (kind === 3) { q.add(m, turn([[0.13, 0], [0.24, 0], [0.24, 0.05], [0.18, 0.065], [0.17, 0.19], [0.13, 0.19]], 24), o); for (let i = 0; i < 8; i++) q.add('black', rod(0.016, 0.004, 8).translate(0.212 * cos(i * 0.785), 0.049, 0.212 * sin(i * 0.785))); }
  else { bar(q, m, 0, 0.04, 0, 0.5, 0.08, 0.2, shade, 0.014); q.add(m, plate([[-0.18, 0], [0.18, 0], [0.15, 0.2], [0.09, 0.27], [-0.09, 0.27], [-0.15, 0.2]], 0.16, { back: true, c: 0.012, holes: [Array.from({ length: 14 }, (_, i): V2 => [0.075 * cos(i * 0.4488), 0.15 + 0.075 * sin(i * 0.4488)])] }).translate(0, 0.07, 0.08), o); }
  return q;
}
/** Runner and riser, sawn off and thrown in a heap within w by d, up to h. */
function heap(q: Part, x: number, y: number, z: number, w: number, d: number, h: number, n: number, seed: number) {
  q.add('castDark', ball(1, 12, 6).scale(w * 0.52, h * 0.7, d * 0.52).translate(x, y, z), { shade: 0.6, wear: 1 });
  for (let i = 0; i < n; i++) {
    const a = hash(seed, i) * PI * 2, r = Math.sqrt(hash(seed, i, 1)), u = x + 0.4 * w * r * cos(a), v = z + 0.38 * d * r * sin(a), up = y + h * 0.66 * Math.sqrt(1 - 0.8 * r * r), kind = i % 4, l = pick(0.14, 0.36, seed, i, 2), m: Paint = i % 5 === 0 ? 'castSteel' : i % 3 ? 'castGrey' : 'castDark';
    const g = kind === 0 ? turn([[0.045, 0], [0.075, l], [0.1, l + 0.03], [0, l + 0.04]], 10) : kind === 1 ? rod(0.032, l * 1.3, 8) : kind === 2 ? box(l, 0.05, 0.06, 0.012) : tube([[0, 0, 0], [l * 0.6, 0.02, 0], [l * 0.8, 0.12, 0.02]], 0.03, 7);
    q.add(m, g.rotateX(pick(-1.3, 1.3, seed, i, 3)).rotateY(a * 3).translate(u, up, v), { shade: pick(0.5, 0.95, seed, i, 4), wear: 1.2 });
  }
}
/** A steel skip with fork pockets. */
function skip(q: Part, x: number, w: number, d: number, h: number, m: Paint, z = 0.12) {
  const f = new Faces(), fl = 0.1, a = w / 2, uv: [V2, V2, V2, V2] = [[0, 0], [w, 0], [w, h], [0, h]], B = 0.14;
  const lo: V3[] = [[-a + fl, B, z + fl], [a - fl, B, z + fl], [a - fl, B, z + d - fl], [-a + fl, B, z + d - fl]], hi: V3[] = [[-a, h, z], [a, h, z], [a, h, z + d], [-a, h, z + d]];
  const at = (p: V3): V3 => [p[0] + x, p[1], p[2]];
  for (const [i, j] of [[3, 2], [2, 1], [0, 3], [1, 0]] as const) { f.flat(at(lo[i]!), at(lo[j]!), at(hi[j]!), at(hi[i]!), uv, 0.85); f.flat(at(lo[j]!), at(lo[i]!), at(hi[i]!), at(hi[j]!), uv, 0.35); }
  q.add(m, f.build(), { wear: 1.5 });
  q.add(m, tube([hi[0]!, hi[1]!, hi[2]!, hi[3]!, hi[0]!].map(at), 0.028, 8), { wear: 1.6 });
  for (let i = -2; i <= 2; i++) q.add(m, box(0.05, hypot(h - B, fl), 0.035, 0.006).rotateX(atan2(fl, h - B)).translate(x + i * w * 0.2, (h + B) / 2, z + d - fl / 2 + 0.015), { shade: 0.9, wear: 1.5 });
  for (const s of [-1, 1]) bar(q, m, x + s * w * 0.27, 0.07, z + d / 2, 0.22, 0.14, d - 0.2, 0.7);
}

/** Black sand from a hopper, a bench to ram it on, one box finished and one half full. */
function sand(): Station {
  const q = new Iron(), X = -2.1;
  // Hopper on four legs, its throat a slide gate worked by a lever.
  const f = new Faces(), ring = (w: number, d: number, y: number): V3[] => [[X - w / 2, y, 0.62 - d / 2], [X + w / 2, y, 0.62 - d / 2], [X + w / 2, y, 0.62 + d / 2], [X - w / 2, y, 0.62 + d / 2]], levels = [ring(0.34, 0.3, 1.2), ring(1.5, 1.05, 2.15), ring(1.5, 1.05, 3.3)];
  for (let k = 0; k < 2; k++) for (const [i, j] of [[3, 2], [2, 1], [0, 3], [1, 0]] as const) f.flat(levels[k]![i]!, levels[k]![j]!, levels[k + 1]![j]!, levels[k + 1]![i]!, [[0, 0], [1.5, 0], [1.5, 1.2], [0, 1.2]], k ? 0.8 : 0.62);
  q.add('hullBlack', f.build(), { shade: 1.55, wear: 1.5 }); for (const y of [2.22, 3.2]) for (let i = 0; i < 9; i++) q.add('steel', hexBolt(0.011).translate(X - 0.68 + i * 0.17, y, 1.148), { shade: 0.7 });
  for (const s of [-1, 1]) for (const e of [-1, 1]) q.add('steelDark', tube([[X + s * 0.72, e > 0 ? 0.35 : 1.75, 0.16], [X + s * 0.72, e > 0 ? 1.75 : 0.35, 1.08]], 0.018, 7), { shade: 1.4 }); for (const e of [-1, 1]) q.add('steelDark', tube([[X - e * 0.68, 1.35, 1.12], [X + e * 0.68, 2.02, 1.12]], 0.016, 7), { shade: 1.4 }); for (const y of [2.15, 3.28]) for (const z of [0.09, 1.15]) bar(q, 'steelDark', X, y, z, 1.6, 0.07, 0.05, 1.2); for (const y of [2.15, 3.28]) for (const s of [-1, 1]) bar(q, 'steelDark', X + s * 0.76, y, 0.62, 0.05, 0.07, 1.06, 1.2);
  bar(q, 'sootBlack', X, 3.2, 0.62, 1.44, 0.1, 1.0, 1.7);
  for (const s of [-1, 1]) for (const z of [0.12, 1.12]) { bar(q, 'steelDark', X + s * 0.72, 1.08, z, 0.08, 2.16, 0.08, 1.2); bar(q, 'castDark', X + s * 0.72, 0.015, z, 0.18, 0.03, 0.18, 1); }
  bar(q, 'castDark', X, 1.18, 0.62, 0.46, 0.06, 0.42, 1); q.add('railSteel', tube([[X + 0.2, 1.18, 0.8], [X + 0.5, 1.2, 0.95], [X + 0.52, 1.0, 1.05]], 0.015, 8)); q.add('red', ball(0.032, 10, 7).translate(X + 0.52, 0.98, 1.05));
  q.add('galv', tube([[X, 3.25, 0.5], [X, 4.6, 0.5], [X, 4.95, 0.36], [X, 5.05, -0.1]], 0.13, 16), { shade: 0.6 }); for (const y of [3.6, 4.4]) q.add('steelDark', turn([[0.13, -0.03], [0.155, -0.03], [0.155, 0.03], [0.13, 0.03]], 16).translate(X, y, 0.5));
  // What ran out before someone shut it.
  q.add('sootBlack', turn([[0.52, 0], [0.4, 0.09], [0.24, 0.22], [0.1, 0.34], [0, 0.38]], 22, { soft: true }).scale(1, 1, 0.85).translate(X, 0, 0.62), { shade: 1.7 });
  q.add('storeTimber', rod(0.017, 1.2, 8).rotateX(-0.42).translate(X + 0.38, 0.28, 1.1), { shade: 0.8 }); q.add('steelDark', plate([[-0.12, 0], [0.12, 0], [0.11, -0.22], [0, -0.29], [-0.11, -0.22]], 0.008, { back: true, c: 0.002 }).rotateX(-0.42).translate(X + 0.38, 0.32, 1.09), { shade: 1.2 });
  bench(q, 0.72, 3.0, 0.95, 0.84, 'storeTimber', 0.42);
  // Drag, struck off with half a pattern still in it; cope beside it, open, sand part rammed.
  q.merge(flask(1.02, 0.66, 0.24, 1), -0.05, 0.84, 0.52, 0.03); q.merge(casting(3, 'patternTimber', 0.8), -0.05, 1.03, 0.52);
  q.merge(flask(1.02, 0.66, 0.24, 2, false), 1.34, 0.84, 0.54, -0.06); bar(q, 'sootBlack', 1.34, 0.93, 0.54, 0.92, 0.14, 0.56, 1.7, 0.03);
  for (const [x, z, a] of [[1.12, 0.5, 0.1], [1.62, 0.62, -0.2]] as const) { q.add('storeTimber', rod(0.022, 0.8, 9).rotateZ(a).translate(x, 1.02, z), { shade: 0.9 }); q.add('castDark', turn([[0, 0], [0.05, 0], [0.06, 0.03], [0.06, 0.09], [0.03, 0.12], [0, 0.12]], 14).rotateZ(a).translate(x, 0.99, z)); }
  // On the wall: a riddle, trowels and slicks by size, a bellows.
  const u = hooks(q, 0.9, 2.05, 2.6, 7);
  q.add('storeTimber', turn([[0.27, 0], [0.285, 0], [0.285, 0.1], [0.27, 0.1], [0.27, 0]], 26).rotateX(PI / 2).translate(u[0]!, 1.75, 0.07), { shade: 0.7 }); for (let i = -5; i <= 5; i++) { const l = 2 * Math.sqrt(0.07 - (i * 0.045) ** 2); q.add('steel', box(l, 0.004, 0.004, 0).translate(u[0]!, 1.75 + i * 0.045, 0.09), { shade: 0.7 }); q.add('steel', box(0.004, l, 0.004, 0).translate(u[0]! + i * 0.045, 1.75, 0.094), { shade: 0.7 }); }
  for (let i = 2; i < 6; i++) { const l = 0.16 + 0.035 * i; q.add('leatherDark', rod(0.016, 0.12, 9).translate(u[i]!, 1.88, 0.13), { shade: 0.9 }); q.add('railSteel', plate([[-0.035, 0], [0.035, 0], [0.03, -l * 0.7], [0, -l], [-0.03, -l * 0.7]], 0.004, { back: true, c: 0.001 }).translate(u[i]!, 1.87, 0.132), { shade: 0.8 }); }
  q.add('leather', plate([[-0.03, 0.16], [0.03, 0.16], [0.12, 0], [0.1, -0.16], [-0.1, -0.16], [-0.12, 0]], 0.07, { back: true, c: 0.02 }).translate(u[6]!, 1.8, 0.16), { shade: 0.8 }); q.add('brass', rod(0.012, 0.16, 8).translate(u[6]!, 1.95, 0.125));
  return { q, solid: [[X, 1.62, 1.18, 3.3], [0.72, 3.0, 1.0, 1.1]], lamps: [lamp(q, 0.75, 3.05)] };
}

/** Where cores were baked: a squat firebrick stove with lifting doors, one stuck half way up. */
function stove(): Station {
  const q = new Iron(), W = 2.7, H = 2.45, D = 1.05, X = -0.7;
  bar(q, 'castDark', X, 0.09, D / 2 + 0.04, W + 0.16, 0.18, D + 0.08, 0.9, 0.012); bar(q, 'rustChip', X, H + 0.05, D / 2 + 0.02, W + 0.12, 0.12, D + 0.1, 0.8, 0.012);
  // Walls round two chambers, brick where the doors are up.
  for (const x of [-W / 2 + 0.1, 0, W / 2 - 0.1]) bar(q, 'hullBlack', X + x, 1.3, D / 2 + 0.03, 0.2, 2.26, D, 1.2); bar(q, 'hullBlack', X, 2.26, D / 2 + 0.03, W, 0.4, D, 1.1); bar(q, 'black', X, 1.3, 0.1, W, 2.2, 0.06, 1, 0);
  for (const s of [-1, 1]) { bar(q, 'foundryOrange', X + s * (W / 2 + 0.012), 1.3, D + 0.02, 0.035, 2.26, 0.12, 0.62, 0.005); bar(q, 'foundryOrange', X + s * (W / 2 - 0.045), 1.3, D + 0.045, 0.12, 2.26, 0.03, 0.66, 0.005); bar(q, 'foundryOrange', X + s * (W / 2 + 0.012), 2.42, D / 2, 0.035, 0.1, D, 0.6, 0.005); }
  bar(q, 'foundryOrange', X, 2.42, D + 0.045, W + 0.06, 0.1, 0.035, 0.66, 0.005); for (let i = 0; i < 15; i++) q.add('steel', hexBolt(0.013).translate(X - W / 2 + 0.12 + i * 0.176, 2.42, D + 0.064), { shade: 0.7 });
  for (const s of [-1, 1]) for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) if (s > 0) for (let i = 0; i < 7; i++) q.add('steelDark', hexBolt(0.022).translate(X + x, 0.4 + i * 0.32, D + 0.03), { shade: 0.9 });
  for (const s of [-1, 1]) {
    const x = X + s * 0.68, up = s > 0 ? 0.86 : 0;
    // Firebrick throat, and in the open one the racks with cores left in the dark.
    for (let r = 0; r < 12; r++) for (const e of [-1, 1]) bar(q, 'scorchedCeramic', x + e * 0.55, 0.3 + r * 0.15, D - 0.12, 0.06, 0.14, 0.24, 0.36 + 0.16 * hash(r, e, s), 0.004);
    if (s > 0) { for (let i = 0; i < 7; i++) bar(q, 'scorchedCeramic', x - 0.45 + i * 0.15, 1.96, D - 0.1, 0.14, 0.1, 0.22, 0.4 + 0.18 * hash(i, 9), 0.004); for (let r = 0; r < 9; r++) for (let i = 0; i < 4; i++) bar(q, 'scorchedCeramic', x - 0.41 + i * 0.275 + (r % 2 ? 0.06 : -0.06), 0.36 + r * 0.19, 0.15, 0.268, 0.182, 0.03, 0.2 + 0.12 * hash(r, i, 4), 0.003); bar(q, 'scorchedCeramic', x, 0.24, D / 2, 1.1, 0.08, D - 0.1, 0.3); for (const y of [0.5, 0.92]) { for (let i = 0; i < 7; i++) q.add('steelDark', rod(0.012, D - 0.2, 6).rotateX(PI / 2).translate(x - 0.45 + i * 0.15, y, 0.12), { shade: 1.2 }); for (let i = 0; i < 4; i++) q.add('creamPad', turn([[0, 0], [0.055, 0], [0.055, 0.2 + 0.06 * hash(i, y)], [0.035, 0.24 + 0.06 * hash(i, y)], [0, 0.24 + 0.06 * hash(i, y)]], 14).translate(x - 0.36 + i * 0.24, y + 0.012, 0.72 + 0.08 * hash(i, 3)), { shade: 0.62 }); } }
    // Door: riveted plate blued by the heat, in guides, its chain over a sheave to a weight.
    const d = new Iron(); bar(d, 'hullBlack', 0, 0.9, 0, 1.08, 1.76, 0.05, 1.3); for (const y of [0.1, 0.9, 1.7]) bar(d, 'castDark', 0, y, 0.035, 1.08, 0.09, 0.03, 1.1); for (const e of [-1, 1]) bar(d, 'castDark', e * 0.49, 0.9, 0.034, 0.08, 1.76, 0.028, 1.1);
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) d.add('steelDark', hexBolt(0.016).translate(e * 0.49, 0.16 + i * 0.3, 0.048), { shade: 0.8 }); d.add('steelDark', tube([[-0.18, 0.5, 0.05], [-0.18, 0.5, 0.12], [0.18, 0.5, 0.12], [0.18, 0.5, 0.05]], 0.017, 8), { shade: 1.4 });
    q.merge(d, x, 0.24 + up, D + 0.07);
    for (const e of [-1, 1]) bar(q, 'steelDark', x + e * 0.57, 1.75, D + 0.06, 0.07, 3.1, 0.09, 1.1); bar(q, 'steelDark', x, 3.3, D + 0.04, 1.22, 0.1, 0.12, 1.1);
    const wheel = (u: number) => q.add('castDark', turn([[0.03, -0.03], [0.13, -0.03], [0.105, -0.01], [0.105, 0.01], [0.13, 0.03], [0.03, 0.03]], 20).rotateX(PI / 2).translate(x + u, 3.4, D + 0.12), { shade: 1 }); wheel(0); wheel(0.42 * s);
    q.add('steel', tube([[x, 2.05 + up, D + 0.12], [x - 0.0, 3.38, D + 0.13], [x + 0.03 * s, 3.5, D + 0.13], [x + 0.2 * s, 3.53, D + 0.13], [x + 0.39 * s, 3.5, D + 0.13], [x + 0.53 * s, 3.36, D + 0.13], [x + 0.53 * s, 1.55 - up * 0.9 + 0.9, D + 0.13]], 0.011, 6), { shade: 0.7 });
    q.add('castDark', turn([[0, 0], [0.085, 0.01], [0.09, 0.04], [0.09, 0.42], [0.04, 0.46], [0, 0.46]], 16).translate(x + 0.53 * s, 1.55 - up * 0.9 + 0.44, D + 0.15), { shade: 0.9 });
  }
  // Gas in along the foot, a pilot to each chamber; the dial over the middle.
  q.add('foundryAmber', tube([[X - W / 2 - 0.5, 0.02, 0.4], [X - W / 2 - 0.5, 0.34, 0.4], [X - W / 2 - 0.42, 0.42, 0.5], [X - W / 2 - 0.3, 0.44, D + 0.18], [X - W / 2 - 0.1, 0.44, D + 0.24], [X + W / 2 - 0.1, 0.44, D + 0.24]], 0.032, 10), { shade: 0.8, wear: 1.4 });
  for (const s of [-1, 1]) { q.add('brass', tube([[X + s * 0.1 + s * 0.02, 0.44, D + 0.24], [X + s * 0.12, 0.44, D + 0.1]], 0.02, 8)); q.merge(handwheel(0.065, 'red', 0), X + s * 0.32, 0.5, D + 0.27); }
  for (let i = 0; i < 9; i++) { const u = X - W / 2 + 0.22 + i * 0.283; q.add('brass', turn([[0, 0], [0.02, 0], [0.02, 0.035], [0.013, 0.045], [0.013, 0.07], [0, 0.07]], 10).rotateX(-0.9).translate(u, 0.462, D + 0.225), { shade: 0.75, wear: 1.3 }); }
  gauge(q, [X, 2.27, D + 0.07], [0, 0, 1], { r: 0.13, unit: '°C', max: 400, value: 0 });
  // Flue with its damper, up and into the wall; soot where it leaks.
  q.add('galvDark', tube([[X - 0.7, H + 0.08, 0.5], [X - 0.7, 4.7, 0.5], [X - 0.7, 5.1, 0.3], [X - 0.7, 5.2, -0.1]], 0.17, 18), { shade: 0.6, wear: 1.2 }); for (const y of [2.62, 3.6, 4.5]) q.add('steelDark', turn([[0.17, -0.035], [0.2, -0.035], [0.2, 0.035], [0.17, 0.035]], 18).translate(X - 0.7, y, 0.5)); q.add('steelDark', tube([[X - 0.52, 3.1, 0.5], [X - 0.36, 3.1, 0.5], [X - 0.34, 2.9, 0.5]], 0.012, 6));
  // Cores waiting on a rack, a long rake on its hooks.
  const R = 2.12; for (const s of [-1, 1]) for (const z of [0.1, 0.62]) bar(q, 'steelDark', R + s * 0.62, 0.95, z, 0.05, 1.9, 0.05, 1.2); for (const [k, y] of [0.2, 0.78, 1.34, 1.86].entries()) { bar(q, 'steelDark', R, y, 0.36, 1.3, 0.03, 0.58, 1); if (k < 3) for (let i = 0; i < 5; i++) if (hash(k, i, 7) > 0.28) { const x = R - 0.5 + i * 0.25; q.add('creamPad', i % 2 ? turn([[0, 0], [0.07, 0], [0.07, 0.05], [0.05, 0.08], [0.05, 0.26], [0.03, 0.3], [0, 0.3]], 14).translate(x, y + 0.015, 0.4) : box(0.16, 0.13, 0.32, 0.03).translate(x, y + 0.08, 0.36), { shade: pick(0.5, 0.7, k, i) }); } }
  q.add('steelDark', tube([[-3.0, 2.72, 0.12], [2.4, 2.72, 0.12], [2.55, 2.66, 0.12]], 0.014, 7), { shade: 1.4 }); bar(q, 'steelDark', 2.56, 2.62, 0.12, 0.03, 0.18, 0.22, 1.2); for (const x of [1.0, 2.2]) q.add('castDark', tube([[x, 2.78, 0.02], [x, 2.68, 0.08], [x, 2.68, 0.15], [x, 2.76, 0.17]], 0.011, 6));
  return { q, solid: [[X, W + 0.2, D + 0.28, 2.6], [R, 1.34, 0.68, 1.9]], lamps: [lamp(q, 2.1, 3.15, 1.0, 3.2)] };
}

/** Iron boxes in stacks by size, the clamps that held them shut on the wall behind. */
function boxes(): Station {
  const q = new Iron();
  for (const [x, w, d, n, s0] of [[-2.35, 1.3, 0.92, 6, 1], [-0.72, 1.3, 0.92, 4, 11], [0.72, 1.05, 0.84, 3, 21], [2.35, 1.42, 0.96, 5, 31]] as const) {
    for (const e of [-1, 1]) bar(q, 'storeTimber', x + e * w * 0.32, 0.05, 0.6, 0.12, 0.1, d + 0.1, 0.5);
    for (let i = 0; i < n; i++) q.merge(flask(w, d, 0.27, s0 + i, i < n - 1), x + pick(-0.02, 0.02, s0, i), 0.1 + i * 0.282, 0.62, pick(-0.035, 0.035, s0, i, 2));
  }
  // The open one on top still has its gate cutter in it; wedges on another.
  q.add('brass', turn([[0.02, 0], [0.05, 0.3], [0.045, 0.3], [0.016, 0]], 14).rotateX(PI / 2 - 0.2).translate(0.6, 1.0, 0.5), { shade: 0.7 }); for (let i = 0; i < 3; i++) q.add('steelDark', plate([[0, 0], [0.2, 0], [0.2, 0.05], [0, 0.015]], 0.05, { back: true, c: 0.003 }).rotateY(i).translate(-0.9 + i * 0.16, 1.245, 0.6 + 0.05 * i), { shade: 1.3 });
  const u = hooks(q, 0.1, 2.5, 4.2, 12); for (let i = 0; i < 12; i++) if (i !== 4 && i !== 9) { const h = i % 2 ? 0.42 : 0.6; q.add(i % 5 === 1 ? 'rustChip' : 'castDark', tube([[u[i]! + 0.12, 2.46 - h, 0.13], [u[i]! - 0.0, 2.46 - h, 0.13], [u[i]!, 2.44, 0.13], [u[i]! + 0.12, 2.44, 0.13]], 0.02, 7), { shade: 1.1 }); q.add('railSteel', rod(0.013, 0.16, 7).translate(u[i]! + 0.11, 2.45 - h, 0.13), { shade: 0.7 }); }
  // Chain sling off its hook, one leg on the floor.
  q.add('steelDark', tube(Array.from({ length: 26 }, (_, i): V3 => { const t = i / 25; return [3.32 + 0.05 * sin(t * 9), 2.4 * (1 - t) ** 1.3 + 0.03, 0.12 + 0.55 * t ** 3 + 0.05 * sin(t * 14)]; }), 0.022, 6), { shade: 1.2 });
  return { q, solid: [[-2.35, 1.46, 1.12, 1.8], [-0.72, 1.46, 1.12, 1.24], [0.72, 1.2, 1.08, 0.95], [2.35, 1.56, 1.14, 1.52]], lamps: [lamp(q, -0.2, 3.4, 1.05, 4.4)] };
}

/** What is left of a pour: pots of slag, the skull out of a ladle, and the breaker that got it loose. */
function slag(): Station {
  const q = new Iron();
  for (const [x, tilt, seed] of [[-1.9, 0, 3], [0.15, 0.3, 8]] as const) {
    for (const s of [-1, 1]) { q.add('steelDark', plate([[-0.42, 0], [0.42, 0], [0.1, 0.86], [-0.1, 0.86]], 0.05, { back: true, c: 0.006, holes: [[[-0.2, 0.12], [0.2, 0.12], [0.07, 0.56], [-0.07, 0.56]]] }).rotateY(PI / 2).translate(x + s * 0.72 - 0.0, 0.04, 0.72), { shade: 1.2, wear: 1.3 }); bar(q, 'steelDark', x + s * 0.72, 0.03, 0.72, 0.16, 0.06, 0.98, 1.1); }
    for (const z of [0.3, 1.14]) bar(q, 'steelDark', x, 0.07, z, 1.4, 0.07, 0.07, 1.1);
    const p = new Iron(); p.add('castDark', turn([[0, -0.52], [0.18, -0.5], [0.4, -0.36], [0.54, -0.1], [0.6, 0.18], [0.66, 0.2], [0.66, 0.27], [0.56, 0.27], [0.5, -0.08]], 30), { shade: 0.85, wear: 1.5 }); p.add('black', turn([[0.555, 0.14], [0.42, 0.17], [0.24, 0.12], [0.1, 0.2], [0, 0.17]], 22), { shade: 2.4, wear: 0 }); for (let i = 0; i < 9; i++) p.add('sootBlack', ball(0.12, 7, 4).scale(1, 0.45, 0.8).rotateY(i * 2).translate(0.38 * hash(seed, i) * cos(i * 2.2), 0.18, 0.38 * hash(seed, i) * sin(i * 2.2)), { shade: 1.6 }); for (const s of [-1, 1]) p.add('steel', rod(0.05, 0.2, 14).rotateZ(PI / 2).translate(s > 0 ? 0.78 : -0.58, 0.02, 0), { shade: 0.8 });
    q.merge(p, x, 0.9, 0.72, 0, tilt);
  }
  // The skull: a dish of steel the shape of the ladle's floor, leaned on the wall and chained.
  q.add('frozenMetal', turn([[0, 0], [0.4, 0.03], [0.72, 0.14], [0.9, 0.34], [0.97, 0.36], [0.94, 0.28], [0.78, 0.06], [0.42, -0.07], [0, -0.09]], 34).scale(1, 1, 0.96).rotateX(PI / 2 - 0.2).translate(2.25, 0.94, 0.42), { shade: 0.6, wear: 0.8 });
  q.add('steelDark', tube([[1.7, 2.2, 0.03], [1.86, 1.78, 0.52], [2.25, 1.66, 0.62], [2.64, 1.78, 0.52], [2.8, 2.2, 0.03]], 0.02, 6), { shade: 1.2 });
  // What slopped over and froze where it fell.
  for (let i = 0; i < 13; i++) { const r = 0.05 + 0.13 * hash(i, 41), a = 6.283 * hash(i, 42), n = 11; q.add('frozenMetal', turn([[0, 0.012], [r * 0.7, 0.011], [r * 0.95, 0.006], [r, 0]].reverse().map(([a, c]): V2 => [a!, c!]), n).scale(1 + hash(i, 43), 1, 0.7).rotateY(a).translate(-0.9 + 2.9 * (hash(i, 44) - 0.5), 0.002, 1.55 + 0.75 * hash(i, 45)), { shade: 0.2 + 0.12 * hash(i, 46), wear: 0.4 }); }
  // Breaker, point down, its hose back to the wall.
  q.add('foundryAmber', turn([[0.03, 0], [0.05, 0.02], [0.062, 0.12], [0.062, 0.42], [0.045, 0.46], [0.045, 0.6]], 14).rotateX(-0.22).translate(1.12, 0.42, 0.42), { wear: 1.6, shade: 0.8 }); q.add('railSteel', rod(0.016, 0.42, 8).rotateX(-0.22).translate(1.12, 0.02, 0.51), { shade: 0.8 }); q.add('rubber', tube([[0.95, 1.0, 0.29], [1.29, 1.0, 0.29]], 0.022, 8)); q.add('rubber', tube([[1.12, 1.02, 0.28], [1.2, 1.25, 0.2], [1.3, 0.9, 0.3], [1.35, 0.1, 0.55], [1.2, 0.03, 0.9], [1.45, 0.03, 1.1], [1.62, 0.04, 0.7], [1.5, 0.8, 0.12], [1.42, 1.5, 0.06]], 0.018, 7)); bar(q, 'castDark', 1.42, 1.56, 0.05, 0.14, 0.14, 0.09, 1);
  const u = hooks(q, -0.9, 2.35, 2.4, 5); for (let i = 0; i < 5; i++) if (i !== 3) q.add('steelDark', tube([[u[i]!, 2.34, 0.13], [u[i]! + 0.02, 0.92 + 0.12 * (i % 2), 0.12]], 0.013, 6), { shade: 1.4 }).add('steelDark', i % 2 ? plate([[-0.07, 0], [0.07, 0], [0.05, -0.12], [-0.05, -0.12]], 0.012, { back: true }).translate(u[i]! + 0.02, 0.98, 0.126) : ball(0.05, 9, 6).scale(1, 1.4, 0.6).translate(u[i]! + 0.02, 0.9, 0.12), { shade: 1.2 });
  return { q, solid: [[-1.9, 1.66, 1.4, 1.2], [0.15, 1.66, 1.4, 1.2], [2.25, 1.94, 0.68, 1.85]], lamps: [lamp(q, -0.4, 3.2, 1.05, 4.2)] };
}

/** Runners and risers weighed back in for the next melt. */
function returns(): Station {
  const q = new Iron();
  skip(q, -1.75, 1.7, 1.1, 0.95, 'foundryOrange'); heap(q, -1.75, 0.8, 0.67, 1.5, 0.95, 0.42, 34, 5);
  skip(q, 1.95, 1.5, 1.05, 0.85, 'foundryBlue'); heap(q, 1.95, 0.62, 0.64, 1.3, 0.9, 0.3, 24, 9);
  // Platform scale between them, one riser on it.
  bar(q, 'castDark', 0.1, 0.06, 0.66, 1.25, 0.12, 0.95, 0.9, 0.014); bar(q, 'rampPlate', 0.1, 0.13, 0.7, 1.12, 0.03, 0.82, 0.8, 0.004); bar(q, 'dispatchSage', 0.1, 0.72, 0.14, 0.26, 1.2, 0.2, 0.8, 0.02);
  q.add('dispatchSage', turn([[0, 0], [0.33, 0], [0.35, 0.03], [0.35, 0.13], [0.32, 0.16], [0.3, 0.16], [0.3, 0.13], [0, 0.13]], 34).rotateX(PI / 2).translate(0.1, 1.62, 0.08), { shade: 0.85, wear: 1.2 }); q.add('chalk', turn([[0.298, 0], [0, 0.001]], 30).rotateX(PI / 2).translate(0.1, 1.62, 0.214), { shade: 0.62 });
  for (let i = 0; i <= 40; i++) { const a = -2.4 + (i * 4.8) / 40; q.add('ink', box(0.005, i % 5 ? 0.022 : 0.05, 0.002, 0).translate(0, 0.265 - (i % 5 ? 0.0 : 0.014), 0).rotateZ(-a).translate(0.1, 1.62, 0.217)); } q.add('red', box(0.012, 0.3, 0.003, 0).translate(0, 0.1, 0).rotateZ(2.4).translate(0.1, 1.62, 0.222)); q.add('brass', rod(0.02, 0.02, 10).rotateX(PI / 2).translate(0.1, 1.62, 0.215));
  q.add('castGrey', turn([[0.05, 0], [0.09, 0.2], [0.15, 0.42], [0.17, 0.5], [0, 0.53]], 18).rotateZ(1.42).translate(0.3, 0.3, 0.72), { shade: 0.55, wear: 1.2 });
  q.add('rampPlate', plate([[1.1, 0.12], [1.1, 0], [1.52, 0], [1.52, 0.012], [1.14, 0.125]], 1.2, { back: true, c: 0.002 }).rotateY(-PI / 2).translate(-0.5, 0, 0), { shade: 0.85, wear: 1.4 });
  // The magnet they lifted it with, hung by its shackle.
  // It swings on a jib from the post: a tapered arm on two hinge blocks, a small chain hoist on its lower flange.
  for (const y of [3.02, 3.5]) { bar(q, 'castDark', 0.1, y, 0.12, 0.2, 0.09, 0.2, 1.2, 0.01); q.add('steel', rod(0.05, 0.12, 14).translate(0.1, y - 0.06, 0.2), { shade: 0.8 }); } q.add('steelDark', rod(0.032, 0.62, 12).translate(0.1, 2.95, 0.2), { shade: 1.4 });
  const arm: V2[] = [[0.2, 3.1], [0.2, 3.52], [1.35, 3.5], [1.35, 3.34], [0.55, 3.32]]; q.add('hullBlack', plate(arm, 0.02, { back: true, c: 0.002 }).rotateY(-PI / 2).translate(0.09, 0, 0), { shade: 1.4, wear: 1.4 }); bar(q, 'hullBlack', 0.1, 3.51, 0.77, 0.11, 0.022, 1.16, 1.4); bar(q, 'hullBlack', 0.1, 3.33, 0.95, 0.11, 0.022, 0.8, 1.4); bar(q, 'hullBlack', 0.1, 3.42, 1.36, 0.12, 0.2, 0.03, 1.4);
  bar(q, 'yellow', 0.1, 3.18, 0.5 + 0.1, 0.2, 0.2, 0.26, 0.7, 0.03); bar(q, 'castDark', 0.1, 3.3, 0.6, 0.14, 0.08, 0.2, 1.2); q.add('rubber', turn([[0, 0], [0.07, 0.01], [0.08, 0.2], [0.075, 0.24]], 12).translate(0.2, 2.86, 0.66), { shade: 1.3 });
  for (let i = 0; i < 9; i++) q.add('steel', tube(Array.from({ length: 9 }, (_, k): V3 => { const a = (k * PI) / 4, u = 0.02 * cos(a), v = 0.036 * sin(a); return [0.1 + (i % 2 ? 0 : u), 3.05 - i * 0.055 + v, 0.5 + (i % 2 ? u : 0)]; }), 0.007, 5), { shade: 0.8 }); q.add('craneOrange', turn([[0, 0], [0.24, 0], [0.26, 0.02], [0.26, 0.12], [0.2, 0.16], [0.07, 0.18], [0.05, 0.26], [0, 0.27]], 26).translate(0.1, 2.38, 0.5), { shade: 0.7, wear: 1.6 }); q.add('rubber', tube([[0.24, 2.52, 0.5], [0.45, 2.45, 0.42], [0.55, 2.7, 0.2], [0.5, 2.95, 0.04]], 0.014, 7));
  return { q, solid: [[-1.75, 1.76, 1.24, 1.15], [0.1, 1.25, 1.15, 0.16], [0.1, 0.74, 0.26, 2], [1.95, 1.56, 1.2, 1.0]], lamps: [lamp(q, -1.75, 3.0, 1.05, 3.2), lamp(q, 1.95, 3.0, 1.05, 3.2)] };
}

/** Grinding off what the saw left: a wheel stand under a dust hood, a bench with a casting in the vice. */
function fettling(): Station {
  const q = new Iron(), G = -1.95;
  // Pedestal, motor across it, a guarded wheel at each end with its rest.
  q.add('coldSageDeep', plate([[-0.26, 0], [0.26, 0], [0.24, 0.08], [0.17, 0.14], [0.13, 0.86], [-0.13, 0.86], [-0.17, 0.14], [-0.24, 0.08]], 0.36, { back: true, c: 0.02 }).translate(G, 0, 0.78), { shade: 0.42, wear: 1.5 }); q.add('coldSageDeep', turn([[0, 0], [0.12, 0], [0.165, 0.03], [0.17, 0.1], [0.17, 0.5], [0.165, 0.57], [0.12, 0.6], [0, 0.6]], 22).rotateZ(PI / 2).translate(G + 0.3, 1.02, 0.6), { shade: 0.42, wear: 1.3 });
  for (const s of [-1, 1]) {
    const x = G + s * 0.46; q.add('steel', rod(0.026, 0.24, 10).rotateZ(PI / 2).translate(x + 0.12, 1.02, 0.6)); q.add('castPale', turn([[0.03, -0.035], [0.2, -0.035], [0.205, -0.03], [0.205, 0.03], [0.2, 0.035], [0.03, 0.035]], 28).rotateZ(PI / 2).translate(x, 1.02, 0.6), { shade: 0.5, wear: 0 });
    const guard: V2[] = [...Array.from({ length: 15 }, (_, i): V2 => { const a = -0.5 + (i / 14) * 4.2; return [0.245 * cos(a), 0.245 * sin(a)]; })]; for (const e of [-1, 1]) q.add('coldSageDeep', plate([...guard, [0, 0]], 0.008, { back: true, c: 0 }).rotateY(PI / 2).translate(x + e * 0.055, 1.02, 0.6), { shade: 0.4, wear: 1.5 }); q.add('coldSageDeep', tube(guard.map(([a, c]): V3 => [x, 1.02 + c, 0.6 - a]), 0.014, 6), { shade: 0.8 });
    bar(q, 'castDark', x, 0.95, 0.88, 0.15, 0.03, 0.1, 1.2); q.add('castDark', tube([[x - s * 0.1, 0.86, 0.7], [x - s * 0.02, 0.93, 0.86]], 0.016, 6)); q.add('visorSmoke', plate([[-0.09, 0], [0.09, 0], [0.09, 0.13], [-0.09, 0.13]], 0.005, { back: true, c: 0 }).rotateX(-0.6).translate(x, 1.24, 0.84), { shade: 1.2 });
    q.add('galv', tube([[x, 0.94, 0.36], [x, 1.5, 0.24], [x + (G - x) * 0.2, 2.3, 0.26], [G, 2.75, 0.28]], 0.075, 12), { shade: 0.36 });
  }
  q.add('galv', tube([[G, 2.7, 0.28], [G, 4.5, 0.28], [G, 4.85, 0.15], [G, 4.95, -0.15]], 0.15, 18), { shade: 0.4 }); for (const y of [2.95, 3.9]) q.add('steelDark', turn([[0.15, -0.03], [0.172, -0.03], [0.172, 0.03], [0.15, 0.03]], 18).translate(G, y, 0.28)); for (const y of [3.4]) bar(q, 'steelDark', G, y, 0.1, 0.36, 0.05, 0.2, 1.1);
  q.decal({ kind: 'scuff', w: 1.3, h: 0.6, seed: 7, strength: 0.7 }, G, 0.011, 1.1, 0, -PI / 2);
  // Bench: valve body in the vice, castings before and after, a hand grinder on its hose.
  bench(q, 0.95, 3.1, 0.92, 0.88, 'dispatchTop', 0.8);
  bar(q, 'castTeal', 0.3, 0.93, 0.75, 0.22, 0.1, 0.24, 0.8, 0.014); for (const s of [-1, 1]) bar(q, 'castTeal', 0.3 + s * 0.14, 1.03, 0.75, 0.07, 0.16, 0.2, 0.9, 0.01); q.add('railSteel', tube([[0.44, 1.0, 0.75], [0.62, 1.0, 0.75]], 0.02, 8)); q.add('railSteel', rod(0.009, 0.24, 7).translate(0.61, 0.88, 0.75)); q.merge(casting(1, 'castGrey', 0.85), 0.28, 1.02, 0.75, 0.3);
  for (const [x, z, k, s] of [[1.05, 0.4, 0, 0.6], [1.5, 0.45, 2, 0.6], [1.95, 0.4, 3, 0.95], [2.3, 0.6, 4, 0.95]] as const) q.merge(casting(k, 'castGrey', s), x, 0.88, z, x * 3);
  q.add('foundryAmber', tube([[0.75, 0.93, 0.6], [1.02, 0.94, 0.78]], 0.034, 10), { shade: 0.8, wear: 1.4 }); q.add('castPale', rod(0.06, 0.02, 14).rotateX(0.3).translate(1.06, 0.9, 0.82), { shade: 0.5 }); q.add('rubber', tube([[0.75, 0.93, 0.6], [0.6, 0.94, 0.42], [0.66, 1.1, 0.14], [0.6, 1.7, 0.07], [0.6, 2.3, 0.06]], 0.013, 7)); bar(q, 'castDark', 0.6, 2.34, 0.05, 0.12, 0.12, 0.08, 1);
  // Below: wheels, files and clamps in their boxes.
  for (const [x, w, h, m] of [[-0.1, 0.62, 0.26, 'dispatchSteel'], [0.62, 0.34, 0.2, 'steelDark'], [1.2, 0.56, 0.2, 'dispatchSteel'], [1.9, 0.44, 0.24, 'rustChip']] as [number, number, number, Paint][]) { bar(q, m, x, 0.28 + h / 2, 0.5, w, h, 0.4, 0.9, 0.012); bar(q, 'steelDark', x, 0.28 + h, 0.5, w + 0.02, 0.025, 0.42, 1.5); q.add('steel', tube([[x - 0.08, 0.3 + h * 0.6, 0.7], [x - 0.08, 0.3 + h * 0.6, 0.74], [x + 0.08, 0.3 + h * 0.6, 0.74], [x + 0.08, 0.3 + h * 0.6, 0.7]], 0.008, 6), { shade: 0.9 }); }
  for (let i = 0; i < 4; i++) q.add('castPale', rod(0.1, 0.022, 18).rotateZ(PI / 2 - 0.25).translate(1.02 + i * 0.09, 0.54, 0.5), { shade: 0.5 });
  // Face shields, gauntlets and files.
  const u = hooks(q, 1.65, 2.0, 1.9, 6); for (const i of [0, 1]) { q.add('visorSmoke', plate([[-0.1, 0], [0.1, 0], [0.115, -0.16], [0.07, -0.24], [-0.07, -0.24], [-0.115, -0.16]], 0.006, { back: true, c: 0 }).translate(u[i]!, 1.93, 0.17), { shade: 1.3 }); q.add('leatherDark', tube([[u[i]! - 0.1, 1.93, 0.17], [u[i]! - 0.07, 1.98, 0.08], [u[i]! + 0.07, 1.98, 0.08], [u[i]! + 0.1, 1.93, 0.17]], 0.01, 6)); } for (const i of [4, 5]) { q.add('storeTimber', rod(0.016, 0.12, 8).translate(u[i]!, 1.86, 0.13), { shade: 0.9 }); bar(q, 'steelDark', u[i]!, 1.7, 0.13, 0.03, 0.32, 0.008, 1.5); }
  for (const [k, i] of [[-1, 2], [1, 2], [-1, 3]] as const) {
    // A gauntlet hung by its cuff, fingers down, stiff with use.
    const g = new Part(), m: Paint = 'leatherDark', o = { shade: 1.5, wear: 1.3 }; g.add(m, turn([[0.052, -0.2], [0.05, -0.15], [0.075, 0], [0.069, 0], [0.044, -0.15]], 14).scale(1, 1, 0.42), o); g.add(m, box(0.1, 0.12, 0.04, 0.018).translate(0, -0.25, 0), o);
    for (let f = 0; f < 4; f++) g.add(m, tube([[-0.037 + f * 0.0245, -0.29, 0], [-0.039 + f * 0.026, -0.34, 0.012], [-0.038 + f * 0.0255, -0.385 + 0.012 * Math.abs(f - 1.5), 0.034]], 0.0125, 7), o); g.add(m, tube([[k * 0.045, -0.22, 0], [k * 0.08, -0.265, 0.012], [k * 0.078, -0.31, 0.026]], 0.0145, 7), o);
    q.merge(g, u[i]! + k * 0.07 + (i === 3 ? 0.07 : 0), 1.985, 0.13, k * 0.2, 0, k * 0.07);
  }
  return { q, solid: [[G, 1.2, 0.95, 1.4], [0.95, 3.1, 0.96, 1.1]], lamps: [lamp(q, G + 0.85, 3.0, 1.0, 3), lamp(q, 1.75, 3.0, 0.95, 3.4)] };
}

/** Checked against the drawing on a flat table; the ones that passed wear a tag. */
function inspection(): Station {
  const q = new Iron();
  bar(q, 'castDark', -0.5, 0.78, 0.62, 2.1, 0.22, 1.05, 0.9, 0.02); bar(q, 'cutSteel', -0.5, 0.9, 0.62, 2.04, 0.02, 1.0, 0.62, 0.004); for (const s of [-1, 1]) for (const z of [0.24, 1.0]) q.add('castDark', turn([[0.13, 0], [0.13, 0.03], [0.07, 0.08], [0.06, 0.5], [0.09, 0.66], [0.12, 0.68], [0, 0.68]], 16).translate(-0.5 + s * 0.84, 0, z), { shade: 0.9 });
  q.merge(casting(0, 'castGrey', 0.95), -0.95, 0.91, 0.62, 0.4); q.merge(casting(4, 'castGrey', 0.95), 0.12, 0.91, 0.5, -0.2);
  // Height gauge, square, a dial on its stand.
  bar(q, 'castDark', -0.45, 0.94, 0.72, 0.14, 0.05, 0.12, 1, 0.01); q.add('railSteel', box(0.03, 0.62, 0.012, 0.002).translate(-0.45, 1.27, 0.7), { shade: 0.85 }); bar(q, 'brass', -0.45, 1.24, 0.72, 0.06, 0.08, 0.04, 0.9); q.add('railSteel', plate([[0, 0], [-0.3, 0.0], [-0.3, 0.012], [0, 0.03]], 0.02, { back: true }).translate(-0.47, 1.22, 0.74));
  bar(q, 'castDark', 0.38, 0.93, 0.86, 0.12, 0.04, 0.1, 1, 0.008); q.add('railSteel', tube([[0.38, 0.95, 0.86], [0.38, 1.2, 0.86], [0.28, 1.24, 0.8]], 0.009, 7)); gauge(q, [0.25, 1.24, 0.79], [0, 0, 1], { r: 0.05, unit: 'mm', max: 10, value: 4 });
  // The drawing, clipped to a sloped board; stamps on a chain.
  bar(q, 'storeTimber', -0.6, 1.95, 0.05, 1.5, 0.95, 0.03, 0.55); bar(q, 'dispatchCream', -0.6, 1.94, 0.07, 1.36, 0.84, 0.003, 0.62, 0); for (const s of [-1, 1]) bar(q, 'steel', -0.6 + s * 0.5, 2.36, 0.078, 0.12, 0.05, 0.02, 0.8);
  { const at = (a: number, c: number): V3 => [-0.6 + a, 1.96 + c, 0.075], line = (m: V2[]) => q.add('ink', tube(m.map(([a, c]) => at(a, c)), 0.003, 4)); line([[-0.45, 0.12], [-0.3, 0.12], [-0.3, 0.05], [-0.18, 0.05], [-0.1, 0.17], [0.02, 0.17], [0.1, 0.05], [0.2, 0.05], [0.2, 0.12], [0.35, 0.12], [0.35, -0.16], [0.2, -0.16], [0.2, -0.09], [0.1, -0.09], [0.02, -0.2], [-0.1, -0.2], [-0.18, -0.09], [-0.3, -0.09], [-0.3, -0.16], [-0.45, -0.16], [-0.45, 0.12]]); line([[-0.55, -0.02], [0.45, -0.02]]); line([[-0.04, 0.26], [-0.04, -0.28]]); line([[-0.45, -0.3], [0.35, -0.3]]); for (let i = 0; i < 4; i++) line([[0.42, 0.3 - i * 0.05], [0.62, 0.3 - i * 0.05]]); }
  // Dye, developer and rags for finding cracks; a lamp that shows them; reject bin with a painted cross on what is in it.
  const S = 2.05; for (const y of [0.42, 1.0, 1.58]) { bar(q, 'steelDark', S, y, 0.3, 1.35, 0.028, 0.5, 1); } for (const s of [-1, 1]) for (const z of [0.08, 0.52]) bar(q, 'steelDark', S + s * 0.66, 0.95, z, 0.04, 1.9, 0.04, 1.2);
  for (let i = 0; i < 6; i++) q.add((['red', 'chalk', 'red', 'foundryBlue', 'chalk', 'red'] as const)[i]!, turn([[0, 0], [0.04, 0], [0.042, 0.01], [0.042, 0.19], [0.03, 0.21], [0.014, 0.215], [0.014, 0.24], [0, 0.24]], 14).translate(S - 0.52 + i * 0.12 + (i > 3 ? 0.1 : 0), 1.594, 0.34 + 0.04 * hash(i, 2)), { shade: 0.6, wear: 1 }); q.add('linen', box(0.3, 0.09, 0.24, 0.035).translate(S + 0.45, 1.645, 0.3), { shade: 0.5 });
  for (const [x, y, k] of [[S - 0.4, 1.014, 3], [S + 0.2, 1.014, 2], [S - 0.3, 0.434, 1], [S + 0.36, 0.434, 0]] as const) { q.merge(casting(k, 'castGrey', 0.9), x, y, 0.3, x * 2); q.add('creamPad', box(0.05, 0.08, 0.002, 0).rotateZ(0.1).translate(x + 0.05, y + 0.12, 0.555), { shade: 0.8 }); }
  skip(q, -2.45, 1.05, 0.85, 0.62, 'rustChip'); heap(q, -2.45, 0.46, 0.55, 0.85, 0.65, 0.22, 8, 21); q.merge(casting(0, 'castGrey', 0.7), -2.4, 0.5, 0.6, 1, 0.9, 0.4); for (const s of [-1, 1]) q.add('red', box(0.3, 0.035, 0.004, 0).rotateZ(s * 0.7).translate(-2.45, 0.42, 0.955), { shade: 0.9 });
  return { q, solid: [[-0.5, 2.1, 1.18, 1.1], [S, 1.4, 0.6, 1.9], [-2.45, 1.1, 1.0, 0.75]], lamps: [lamp(q, -0.5, 3.0, 1.0, 4.0)] };
}

/** Passed castings in cages, two high, banded for the Repair Line. */
function stacked(): Station {
  const q = new Iron();
  const cage = (x: number, y: number, seed: number, m: Paint) => {
    const w = 1.35, d = 0.98, h = 0.82, z0 = 0.12; for (const s of [-1, 1]) for (const z of [z0 + 0.04, z0 + d - 0.04]) { bar(q, m, x + s * (w / 2 - 0.03), y + h / 2 + 0.06, z, 0.055, h, 0.055, 0.9); bar(q, m, x + s * (w / 2 - 0.03), y + 0.03, z, 0.11, 0.06, 0.11, 0.9); }
    bar(q, 'deckPerf', x, y + 0.14, z0 + d / 2, w - 0.06, 0.025, d - 0.06, 0.9); for (const yy of [0.14, 0.44, 0.78]) { for (const z of [z0 + 0.03, z0 + d - 0.03]) bar(q, m, x, y + yy, z, w - 0.08, 0.04, 0.03, 0.9); for (const s of [-1, 1]) bar(q, m, x + s * (w / 2 - 0.03), y + yy, z0 + d / 2, 0.03, 0.04, d - 0.1, 0.9); } for (let i = 0; i < 9; i++) q.add(m, box(0.008, 0.62, 0.008, 0).translate(x - w / 2 + 0.13 + i * 0.137, y + 0.47, z0 + d - 0.03), { shade: 0.9 });
    const k = seed % 4; for (let i = 0; i < 6; i++) q.merge(casting(k, 'castGrey', pick(0.75, 1, seed, i)), x - 0.42 + (i % 3) * 0.42, y + 0.155, z0 + (i < 3 ? 0.28 : 0.7), i * 1.3 + seed);
    q.add('creamPad', box(0.16, 0.11, 0.003, 0).translate(x + 0.38, y + 0.6, z0 + d + 0.002), { shade: 0.75 });
  };
  cage(-2.3, 0, 4, 'foundryBlue'); cage(-2.3, 0.9, 5, 'foundryBlue'); cage(-0.8, 0, 6, 'foundryOrange'); cage(1.9, 0, 7, 'foundryBlue'); 
  // One big housing waiting on bolsters, strapped down, its lifting eyes in.
  for (const x of [0.25, 0.85]) bar(q, 'storeTimber', x, 0.07, 0.62, 0.14, 0.14, 1.0, 0.5, 0.01); q.add('castGrey', turn([[0.16, 0], [0.46, 0], [0.46, 0.07], [0.34, 0.1], [0.36, 0.34], [0.3, 0.52], [0.2, 0.6], [0.28, 0.61], [0.28, 0.68], [0.14, 0.68]], 32).translate(0.55, 0.14, 0.62), { shade: 0.6, wear: 1.1 }); for (let i = 0; i < 8; i++) q.add('castGrey', plate([[0.3, 0.09], [0.44, 0.07], [0.31, 0.44]], 0.03, { back: true, c: 0.004 }).rotateY(i * 0.785).translate(0.55, 0.14, 0.62), { shade: 0.58 }); for (const s of [-1, 1]) q.add('foundryAmber', tube([[0.55 + s * 0.02, 0.14, 0.12], [0.55, 0.86, 0.45], [0.55, 0.86, 0.8], [0.55 + s * 0.02, 0.14, 1.12]], 0.012, 6), { shade: 0.9 });
  // Banding on its reel against the wall, bolsters stood on end, a sack truck.
  q.add('steelDark', turn([[0.12, 0], [0.4, 0], [0.4, 0.012], [0.12, 0.012]], 28).rotateX(PI / 2).translate(0.62, 1.95, 0.08), { shade: 1.2 }); q.add('steel', turn([[0.14, 0], [0.31, 0], [0.31, 0.05], [0.14, 0.05]], 28).rotateX(PI / 2).translate(0.62, 1.95, 0.1), { shade: 0.6 }); q.add('steelDark', turn([[0.12, 0], [0.4, 0], [0.4, 0.012], [0.12, 0.012]], 28).rotateX(PI / 2).translate(0.62, 1.95, 0.15), { shade: 1.1 }); q.add('steelDark', rod(0.03, 0.2, 10).rotateX(PI / 2).translate(0.62, 1.95, 0.02)); q.add('steel', tube([[0.93, 1.95, 0.125], [0.95, 1.5, 0.13], [0.9, 1.2, 0.16], [0.96, 1.05, 0.14]], 0.006, 5));
  return { q, solid: [[-2.3, 1.42, 1.12, 1.85], [-0.8, 1.42, 1.12, 0.95], [0.55, 1.0, 1.15, 0.85], [1.9, 1.42, 1.12, 0.95]], lamps: [lamp(q, -1.4, 3.1, 1.0, 3.6), lamp(q, 1.4, 3.1, 1.0, 3.2)] };
}

/** Long tools for hot metal, racked flat to the steel by the Crib's door, and the coats that went with them. */
function skimmers(): Station {
  const q = new Iron(); 
  for (const x of [-1.55, 0, 1.55]) { bar(q, 'hullBlack', x, 1.75, 0.05, 0.1, 2.1, 0.07, 1.3); for (let i = 0; i < 7; i++) q.add('castDark', tube([[x, 0.86 + i * 0.29, 0.07], [x, 0.83 + i * 0.29, 0.14], [x, 0.84 + i * 0.29, 0.2], [x, 0.9 + i * 0.29, 0.22]], 0.012, 6)); }
  for (let i = 0; i < 7; i++) { if (i === 4) continue; const y = 0.875 + i * 0.29, s = i % 2 ? 1 : -1, l = pick(3.5, 3.9, i, 5) / 2; q.add('steelDark', tube([[-l, y, 0.17], [l, y, 0.17]], 0.016, 7), { shade: 1.5 });
    if (i % 3 === 0) q.add('steelDark', plate([[-0.05, -0.12], [0.2, -0.14], [0.24, 0], [0.2, 0.14], [-0.05, 0.12]], 0.014, { back: true, c: 0.003, holes: [[[0.03, -0.05], [0.08, -0.05], [0.08, 0], [0.03, 0]], [[0.12, 0.02], [0.17, 0.02], [0.17, 0.07], [0.12, 0.07]]] }).rotateZ(s < 0 ? PI : 0).translate(s * l, y, 0.18), { shade: 1.2 });
    else if (i % 3 === 1) q.add('castDark', turn([[0, 0], [0.06, 0.01], [0.09, 0.06], [0.1, 0.12], [0.09, 0.12], [0.07, 0.04]], 16).translate(s * (l + 0.08), y - 0.08, 0.17), { shade: 1.1 }); else q.add('railSteel', tube([[s * l, y, 0.17], [s * (l + 0.12), y - 0.02, 0.17], [s * (l + 0.16), y - 0.1, 0.17]], 0.016, 7), { shade: 0.7 });
    q.add('rubberGrey', tube([[-s * l, y, 0.17], [-s * (l - 0.4), y, 0.17]], 0.022, 8), { shade: 0.6 }); }
  return { q, solid: [], lamps: [lamp(q, 0, 3.5, 1.0, 3.8)] };
}
