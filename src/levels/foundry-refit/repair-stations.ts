// The low lane, in the order a loader's arm went through it: parts in, strip, wash, weld, hydraulics, fit, paint, out.
// One job stopped half-way at each. Local frame: x to the right as you face the wall, y from the deck, z out of the wall.
import { BoxGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { collidersOnly, hash, Part, pick, type Coat, type Paint } from '../kit/paint';
import { gauge, handwheel, pipe, support } from '../kit/pipes';
import { box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { hoseReel, mainValve } from './lane-deck';
import { feet, repair, widthAt as widthIn } from './layout';

const { PI, sin, cos, hypot, atan2 } = Math, DECK = -3, WALL = 59 * cos(PI / 90) - 0.02;
type Solid = [number, number, number, number]; // x, width, depth, height
type Station = { q: Part; solid: Solid[] };

export function repairStations(b: LevelBuilder) {
  const p = new Part(), solids: { a: number; s: Solid }[] = [];
  const order: [number, () => Station][] = [[172, partsIn], [180, strip], [184, wash], [188, weld], [196, hydraulics], [200, fit], [204, paintShop], [212, out]];
  for (const [a, make] of order) {
    const { q, solid } = make();
    bayLines(q);
    lined(q, a);
    solid.forEach(([x, w, d], i) => q.shade(w, d, x, 0.004 * i, d / 2, 0.8));
    p.merge(q, ...feet(repair(a, WALL), DECK), yawAt(a));
    for (const s of solid) solids.push({ a, s });
  }
  // Two more packed the same way beside the satellite bay's door, on the outer wall.
  {
    const a = 238.9, { q, solid } = out(), r = 58 + widthIn(a) - 0.24;
    p.merge(q, ...feet(repair(a, r), DECK), yawAt(a));
    collidersOnly(b, () => { for (const [x, w, d, h] of solid) blockMesh(b, 'cover', new BoxGeometry(w, h, d).translate(x, h / 2, d / 2).rotateY(yawAt(a)).translate(...feet(repair(a, r), DECK))); });
  }
  duct(p);
  arrival(p);
  finished(p);
  collidersOnly(b, () => {
    for (const { a, s: [x, w, d, h] } of solids) blockMesh(b, 'cover', new BoxGeometry(w, h, d).translate(x, h / 2, d / 2).rotateY(yawAt(a)).translate(...feet(repair(a, WALL), DECK)));
  });
  p.place(b, [0, 0, 0]);
}
const yawAt = (a: number) => -PI / 2 - (a * PI) / 180;

const bar = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, c = 0.006, shade = 1, o: Coat = {}) => q.add(m, box(w, h, d, c).translate(x, y, z), { wear: 1.4, shade, ...o });
const across = (q: Part, m: Paint, r: number, l: number, x: number, y: number, z: number, seg = 16, o: Coat = {}) => q.add(m, rod(r, l, seg).rotateX(PI / 2).translate(x, y, z - l / 2), { wear: 1.3, ...o });
/** What each trade put on the wall behind it. Nothing dressed the bays with a reason to stay bare steel. */
function lined(q: Part, a: number) {
  const back: Record<number, [Paint, number, number]> = { 180: ['dispatchSage', 2.35, 0.8], 184: ['hallCeramic', 3.3, 0.62], 188: ['hullBlack', 3.3, 0.8], 196: ['coldSage', 2.6, 0.62], 200: ['dispatchCream', 3.2, 0.5], 212: ['dispatchSage', 1.3, 0.62] };
  const look = back[a]; if (!look) return;
  const [m, h, shade] = look, n = 3;
  for (let i = 0; i < n; i++) q.add(m, box(3.78 / n - 0.012, h, 0.024, 0.004).translate(-1.89 + (i + 0.5) * (3.78 / n), h / 2 + 0.06, 0.006), { shade: shade * pick(0.93, 1.05, a, i), wear: 1.3, slide: true });
  q.add('steelDark', box(3.8, 0.05, 0.04, 0.006).translate(0, h + 0.075, 0.012));
  for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) q.add('steel', rod(0.012, 0.01, 6).rotateX(PI / 2).translate(-1.85 + i * (3.7 / n), 0.2 + (k * (h - 0.25)) / 3, 0.018), { shade: 0.7 });
}
/** Painted working area on the deck: worn through where people stood. */
function bayLines(q: Part) {
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) if (hash(s, i, 77) > 0.2) bar(q, 'foundryAmber', s * 1.92, 0.008, 0.2 + i * 0.42, 0.07, 0.012, 0.36, 0.003, 0.8, { wear: 2 });
  for (let i = 0; i < 9; i++) if (i % 4 !== 2) bar(q, 'foundryAmber', -1.7 + i * 0.425, 0.008, 1.82, 0.38, 0.012, 0.07, 0.003, 0.8, { wear: 2 });
}
/** Hooded strip over a bench, and the pool it throws. */
function strip3(q: Part, x: number, y: number, z: number, w: number, power = 15) {
  bar(q, 'hullBlack', x, y, z, w, 0.09, 0.2, 0.02);
  for (const s of [-1, 1]) q.add('hullBlack', tube([[x + s * w * 0.4, y + 0.1, 0.02], [x + s * w * 0.4, y + 0.1, z - 0.02], [x + s * w * 0.4, y + 0.03, z]], 0.015, 6));
  q.lens(box(w - 0.12, 0.03, 0.09).translate(x, y - 0.05, z), 0xfff0d8, 2);
  q.lamp(x, y - 0.75, z + 1.15, 0xffecd2, power, 7);
  // Ten lamps can't light eight stations at once, so each pool is also laid on the wall and the deck and never goes out.
  q.wash(0xffc98a, 0.42, w * 1.9, 3.4, x, y - 1.05, 0.05); q.wash(0xffc98a, 0.5, w * 1.7, 2.9, x, 0.03, 1.35, 0, -PI / 2);
}
function bench(q: Part, x: number, w: number, d = 0.74, h = 0.9, top: Paint = 'dispatchTop') {
  bar(q, top, x, h - 0.03, d / 2 + 0.03, w, 0.06, d, 0.008);
  bar(q, 'steelDark', x, 0.24, d / 2 + 0.03, w - 0.16, 0.03, d - 0.14);
  for (const s of [-1, 1]) for (const z of [0.1, d - 0.05]) bar(q, 'coldSageDeep', x + s * (w / 2 - 0.08), (h - 0.06) / 2, z, 0.07, h - 0.06, 0.07);
}
const tag = (q: Part, x: number, y: number, z: number, title: string, red = false) => q.decal({ kind: 'tag', title, w: 0.1, red }, x, y, z);

/** One side plate of the upper arm, about 1.5 m, its boss at the origin. */
const CHEEK: V2[] = [[-0.21, -0.1], [-0.14, -0.21], [0.05, -0.23], [0.5, -0.17], [1.12, -0.13], [1.3, -0.15], [1.42, -0.05], [1.42, 0.08], [1.3, 0.17], [0.86, 0.19], [0.36, 0.27], [0.02, 0.24], [-0.16, 0.16]];
const HOLES: V2[][] = [[[0.32, -0.08], [0.6, -0.06], [0.58, 0.11], [0.36, 0.14]], [[0.74, -0.05], [1.0, -0.04], [0.98, 0.08], [0.76, 0.1]]];
interface ArmLook { paint?: Paint; shade?: number; pins?: boolean; ram?: boolean; web?: boolean; jaw?: boolean }
/** The loaders' forearm: two cheeks, webs, pins, ram, and the jaw at the far end. */
function arm({ paint = 'foundryOrange', shade = 0.85, pins = true, ram = true, web = true, jaw = true }: ArmLook = {}) {
  const q = new Part();
  for (const s of [-1, 1]) {
    q.add(paint, plate(CHEEK, 0.035, { back: true, holes: HOLES, c: 0.005 }).translate(0, 0, s * 0.15 + 0.0175), { shade, wear: 1.5, slide: true });
    for (const [x, r] of [[0, 0.145], [1.28, 0.1]] as const) q.add('castSteel', turn([[0.05, 0], [r, 0], [r, 0.02], [r * 0.82, 0.045], [0.05, 0.045]], 28).rotateX(s * PI / 2).translate(x, 0, s * 0.168), { shade: 0.7, wear: 1.5 });
    if (pins) for (const [x, r] of [[0, 0.062], [1.28, 0.045]] as const) across(q, 'railSteel', r, 0.05, x, 0, s * 0.232 + 0.0, 20, { shade: 0.85 });
    for (let i = 0; i < 7; i++) q.add('steel', rod(0.013, 0.012, 6).rotateX(s * PI / 2).translate(0.12 + i * 0.17, 0.2 - i * 0.014, s * 0.168), { shade: 0.8 });
  }
  if (web) { bar(q, paint, 0.66, 0.195, 0, 0.9, 0.022, 0.27, 0.004, shade * 0.9); bar(q, paint, 0.75, -0.135, 0, 0.8, 0.022, 0.27, 0.004, shade * 0.85); }
  if (pins) { across(q, 'railSteel', 0.05, 0.38, 0, 0, 0.19); across(q, 'railSteel', 0.036, 0.36, 1.28, 0, 0.18); }
  if (ram) q.merge(cylinder(0.052, 0.62, 0.3), 0.2, 0.02, 0);
  if (jaw) for (const s of [-1, 1]) {
    const claw: V2[] = [[0, -0.07], [0.12, -0.12], [0.3, -0.1], [0.46, 0.02], [0.5, 0.16], [0.44, 0.13], [0.3, 0.04], [0.14, 0.04], [0.02, 0.08], [-0.06, 0]];
    q.add('castSteel', plate(claw.map(([x, y]): V2 => [1.32 + x, s * (y - 0.08)]), 0.1, { back: true, c: 0.012 }).translate(0, 0, 0.05), { shade: 0.55, wear: 1.7, slide: true });
  }
  return q;
}
/** A ram lying along x: barrel, gland, chromed rod, both eyes, two ports. */
function cylinder(r: number, barrel: number, out: number) {
  const q = new Part(), along = (m: Paint, prof: V2[], o: Coat = {}) => q.add(m, turn(prof, 22).rotateZ(-PI / 2), { wear: 1.3, ...o });
  along('castDark', [[0, 0], [r, 0.004], [r, barrel - 0.05], [r * 1.18, barrel - 0.048], [r * 1.18, barrel], [r * 0.6, barrel + 0.01], [0, barrel + 0.01]]);
  along('railSteel', [[0, barrel], [r * 0.55, barrel], [r * 0.55, barrel + out], [0, barrel + out]], { shade: 1.1 });
  for (const x of [-r * 0.7, barrel + out + r * 0.5]) q.add('castSteel', turn([[r * 0.4, 0], [r * 0.9, 0], [r * 0.9, r * 0.9], [r * 0.4, r * 0.9], [r * 0.4, 0]], 18).rotateX(PI / 2).translate(x, 0, -r * 0.45), { shade: 0.7 });
  for (const x of [0.06, barrel - 0.1]) q.add('brass', rod(r * 0.24, r * 0.5, 6).translate(x, r * 0.95, 0));
  return q;
}
const wedge = (q: Part, x: number, y: number, z: number, yaw = 0) => q.add('storeTimber', plate([[0, 0], [0.2, 0], [0.2, 0.09], [0, 0.01]], 0.1, { back: true, c: 0.003 }).rotateY(yaw).translate(x, y, z), { shade: 0.7, slide: true });
const trestle = (q: Part, x: number, z: number, h: number) => {
  for (const s of [-1, 1]) for (const e of [-1, 1]) q.add('foundryAmber', tube([[x + e * 0.13, 0.02, z + s * 0.27], [x, h - 0.06, z + s * 0.18]], 0.022, 6), { shade: 0.7, wear: 1.5 });
  bar(q, 'foundryAmber', x, h - 0.05, z, 0.1, 0.08, 0.6, 0.006, 0.7);
  bar(q, 'storeTimber', x, h + 0.005, z, 0.11, 0.03, 0.56, 0.004, 0.6);
};
/** Oil that ran and set: a dull skin, thicker at the lip. */
const setOil = (q: Part, x: number, y: number, z: number, rx: number, rz: number, seed: number) =>
  q.add('black', plate(Array.from({ length: 22 }, (_, i): V2 => { const a = (i / 22) * PI * 2, k = 0.72 + 0.2 * sin(a * 2 + seed) + 0.14 * sin(a * 5 + seed * 3); return [rx * k * cos(a), rz * k * sin(a)]; }), 0.012, { back: true, c: 0.004 }).rotateX(-PI / 2).translate(x, y + 0.012, z), { shade: 0.5, wear: 0 });

/** 1. Two shelves of worn-out parts waiting their turn, every one tagged. */
function partsIn(): Station {
  const q = new Part(), W = 3.3, D = 0.92;
  for (const s of [-1, 0, 1]) for (const z of [0.1, D]) {
    bar(q, 'foundryBlue', s * (W / 2 - 0.05), 1.35, z, 0.09, 2.7, 0.07, 0.006, 1.2);
    bar(q, 'steelDark', s * (W / 2 - 0.05), 0.01, z, 0.18, 0.02, 0.16);
  }
  for (const y of [0.32, 1.28, 2.24]) {
    for (const z of [0.1, D]) bar(q, 'foundryOrange', 0, y, z, W, 0.12, 0.05, 0.006, 0.8);
    bar(q, 'steelDark', 0, y + 0.065, 0.51, W, 0.02, D - 0.1);
  }
  const top = (y: number) => y + 0.075;
  q.merge(arm({ shade: 0.55 }), -1.35, top(0.32) + 0.24, 0.5);
  tag(q, -0.7, 0.66, 0.72, 'ARM', true);
  const ring = turn([[0.17, 0], [0.4, 0], [0.4, 0.11], [0.17, 0.11], [0.17, 0]], 40);
  for (let k = 0; k < 3; k++) { q.add(k === 1 ? 'rustChip' : 'castSteel', ring.clone().translate(1.05 + 0.02 * k, top(0.32) + k * 0.12, 0.52 - 0.02 * k), { shade: 0.6, wear: 1.5 });
    for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2 + k; q.add(k === 1 ? 'rustChip' : 'castSteel', box(0.05, 0.1, 0.045, 0.006).rotateY(-a).translate(1.05 + 0.02 * k + 0.42 * cos(a), top(0.32) + 0.055 + k * 0.12, 0.52 - 0.02 * k + 0.42 * sin(a)), { shade: 0.55 }); } }
  for (let i = 0; i < 4; i++) q.merge(cylinder(0.075 - 0.01 * (i % 2), 0.72, 0.18 + 0.1 * i), -1.45 + (i % 2) * 0.12, top(1.28) + 0.085, 0.24 + i * 0.185, 0);
  for (const x of [-1.2, -0.75]) bar(q, 'storeTimber', x, top(1.28) + 0.006, 0.5, 0.07, 0.012, 0.8, 0.002, 0.6);
  tag(q, -0.55, 1.5, 0.86, 'RAM', true);
  for (let i = 0; i < 3; i++) for (const s of [0, 1]) q.add('castSteel', plate([[0, 0], [0.14, -0.05], [0.34, 0], [0.5, 0.16], [0.52, 0.34], [0.44, 0.28], [0.3, 0.13], [0.12, 0.13], [0, 0.18]], 0.09, { back: true, c: 0.01 }).rotateY(0.25 * s).translate(0.22 + i * 0.46, top(1.28) + 0.05, 0.42 + s * 0.38), { shade: pick(0.4, 0.62, i, s), wear: 1.7, slide: true });
  tag(q, 0.62, 1.52, 0.88, 'JAW');
  for (let i = 0; i < 4; i++) { const x = -1.3 + i * 0.86, c = (['coldSageDeep', 'fireOxide', 'coldSageDeep', 'charcoal'] as const)[i]!;
    q.add(c, plate([[-0.34, 0], [0.34, 0], [0.38, 0.3], [-0.38, 0.3]], 0.6, { back: true, c: 0.01 }).translate(x, top(2.24), 0.82), { shade: 0.8, wear: 1.6 });
    for (let k = 0; k < 6; k++) q.add(k % 2 ? 'castDark' : 'castSteel', rod(0.05 + 0.03 * hash(i, k), 0.1, 8).rotateX(pick(-1, 1, i, k)).translate(x + pick(-0.24, 0.24, i, k, 2), top(2.24) + 0.3, 0.5 + pick(-0.18, 0.2, i, k, 3)), { shade: 0.6 }); }
  for (const [i, t] of ['PINS', 'SEALS', 'BUSHES', 'PORTS'].entries()) q.decal({ kind: 'plate', title: t, w: 0.26, h: 0.08 }, -1.3 + i * 0.86, top(2.24) + 0.17, 0.826);
  strip3(q, 0, 3.25, 0.55, 2.2, 13);
  return { q, solid: [[0, W, D + 0.06, 2.6]] };
}

/** 2. An arm on trestles and a second sling, cheek off, hoses capped, its oil set in the tray. */
function strip(): Station {
  const q = new Part(), z = 0.66, h = 0.86;
  trestle(q, -0.55, z, h); trestle(q, 0.72, z, h);
  const a = arm({ shade: 0.7, pins: true, web: false, jaw: true });
  q.merge(a, -0.62, h + 0.27, z);
  // The cheek plate taken off leans on the wall; its bolts sit in a tray in the order they came out.
  q.add('foundryOrange', plate(CHEEK, 0.035, { back: true, holes: HOLES, c: 0.005 }).rotateZ(1.45).rotateX(-0.12).translate(1.55, 0.24, 0.24), { shade: 0.7, wear: 1.5 });
  bar(q, 'steelDark', -0.1, 0.03, z, 1.5, 0.06, 0.66, 0.02);
  setOil(q, -0.1, 0.05, z, 0.62, 0.26, 2);
  for (let i = 0; i < 5; i++) { const x = -0.5 + i * 0.21, l = 0.12 + 0.34 * hash(i, 12); q.add('sootBlack', tube([[x, h + 0.09, z + 0.12], [x + 0.01, h + 0.09 - l, z + 0.12]], (t) => 0.007 * (1 - 0.7 * t) + 0.004, 6), { shade: 0.5, wear: 0 }); }
  for (const [i, c] of (['red', 'pipeBlue', 'pipeYellow'] as const).entries()) {
    const x = -0.35 + i * 0.16;
    q.add('rubber', tube([[x, h + 0.42, z], [x - 0.05, h + 0.66, z + 0.06], [x + 0.14, h + 0.56, z + 0.24], [x + 0.2, h + 0.18 - i * 0.07, z + 0.3]], 0.019, 9));
    q.add(c, rod(0.026, 0.05, 12).translate(x + 0.2, h + 0.13 - i * 0.07, z + 0.3), { shade: 0.75 });
  }
  // Two chain falls from a beam on the wall: one at each end, so it hangs level.
  bar(q, 'foundryAmber', 0.1, 3.12, z, 2.7, 0.16, 0.1, 0.006, 0.75);
  for (const x of [-1.05, 1.25]) { bar(q, 'steelDark', x, 3.12, z / 2, 0.12, 0.14, z, 0.006); q.add('steelDark', tube([[x, 2.55, 0.03], [x, 3.05, z - 0.08]], 0.03, 6)); }
  for (const x of [-0.42, 0.62]) {
    bar(q, 'hullBlack', x, 3.0, z, 0.2, 0.13, 0.17, 0.02);
    q.add('castDark', rod(0.1, 0.16, 18).rotateX(PI / 2).translate(x, 2.82, z - 0.08));
    q.add('railSteel', tube([[x, 2.74, z], [x, h + 0.62, z]], 0.013, 6), { shade: 0.7 });
    for (const s of [-1, 1]) q.add('dispatchCream', tube([[x, h + 0.66, z], [x + 0.02, h + 0.42, z + s * 0.2], [x, h + 0.02, z + s * 0.2], [x, h - 0.02, z]], 0.02, 6), { shade: 0.6 });
    q.add('railSteel', tube([[x + 0.07, 2.8, z + 0.08], [x + 0.09, 1.7, z + 0.1], [x + 0.13, 1.66, z + 0.1], [x + 0.13, 2.8, z + 0.08]], 0.008, 5), { shade: 0.55 });
  }
  // Tool trolley.
  bar(q, 'red', -1.5, 0.48, 0.42, 0.62, 0.6, 0.46, 0.012, 0.62);
  for (let i = 0; i < 4; i++) { bar(q, 'steelDark', -1.5, 0.26 + i * 0.145, 0.655, 0.56, 0.012, 0.01, 0); bar(q, 'castSteel', -1.5, 0.32 + i * 0.145, 0.664, 0.3, 0.02, 0.02, 0.005); }
  bar(q, 'rubberGrey', -1.5, 0.79, 0.42, 0.6, 0.02, 0.44);
  for (const s of [-1, 1]) for (const e of [0.26, 0.58]) q.add('rubber', rod(0.06, 0.04, 16).rotateZ(PI / 2).translate(-1.5 + s * 0.27, 0.06, e));
  for (let i = 0; i < 6; i++) spanner(q, -1.72 + i * 0.085, 0.812, 0.42, 0.2 + i * 0.022, true);
  bar(q, 'steel', 1.02, 0.46, 0.3, 0.5, 0.03, 0.3, 0.01); for (const s of [-1, 1]) bar(q, 'steelDark', 1.02 + s * 0.2, 0.22, 0.3, 0.03, 0.44, 0.24);
  for (let i = 0; i < 10; i++) q.add('cutSteel', rod(0.016, 0.07, 6).translate(0.84 + (i % 5) * 0.09, 0.475, 0.23 + Math.floor(i / 5) * 0.13), { shade: 0.7 });
  strip3(q, 0.1, 3.42, 0.8, 2, 16);
  return { q, solid: [[0.1, 1.9, 1.05, 1.4], [-1.5, 0.65, 0.66, 0.85]] };
}
function spanner(q: Part, x: number, y: number, z: number, l: number, flat = false) {
  const r = l * 0.13, g: V2[] = [[-r * 0.42, r], [-r * 0.42, l - r], [r * 0.42, l - r], [r * 0.42, r]];
  const lay = <T extends ReturnType<typeof plate>>(s: T) => flat ? s.rotateX(-PI / 2).translate(x, y, z + l / 2) : s.rotateZ(PI).translate(x, y, z);
  q.add('railSteel', lay(plate([...g].reverse(), 0.012, { back: true, c: 0.003 })), { shade: 0.75, wear: 1.3 });
  for (const [cy, k] of [[0, 1], [l, 0.92]] as const) q.add('railSteel', lay(turn([[r * 0.55 * k, 0], [r * k, 0], [r * k, 0.015], [r * 0.55 * k, 0.015], [r * 0.55 * k, 0]], 14).rotateX(PI / 2).translate(0, cy, -0.013)), { shade: 0.75, wear: 1.3 });
}

/** 3. Solvent wash: lid up, a basket of jaws hanging half out, the hood over it, a plate wall to the weld bay. */
function wash(): Station {
  const q = new Part(), W = 2.2, D = 0.98, H = 0.98, x0 = -0.35, t = 0.05;
  for (const z of [0.1, 0.1 + D]) bar(q, 'castTeal', x0, H / 2 + 0.06, z, W, H - 0.12, t, 0.008, 0.7);
  for (const s of [-1, 1]) bar(q, 'castTeal', x0 + s * (W / 2 - t / 2), H / 2 + 0.06, 0.1 + D / 2, t, H - 0.12, D, 0.008, 0.66);
  q.add('castSteel', tube([[x0 - W / 2, H, 0.08], [x0 + W / 2, H, 0.08], [x0 + W / 2, H, 0.12 + D], [x0 - W / 2, H, 0.12 + D], [x0 - W / 2, H, 0.08]], 0.032, 8), { shade: 0.7 });
  bar(q, 'sootBlack', x0, H - 0.2, 0.1 + D / 2, W - 0.1, 0.03, D - 0.05, 0, 0.75, { wear: 0 });
  for (const x of [-1.1, -0.35, 0.4]) bar(q, 'castTeal', x, H / 2 + 0.05, 0.14 + D, 0.07, H - 0.16, 0.05, 0.006, 0.62);
  // The lid stands open against the wall on its hinges.
  q.add('dispatchSteel', box(W, 0.96, 0.03, 0.006).rotateX(-0.1).translate(x0, H + 0.5, 0.09), { wear: 1.5 });
  for (const x of [-1, 0.3]) across(q, 'steel', 0.03, 0.12, x, H + 0.02, 0.09);
  // Hood reaching over the tank, slotted for the chain, and its duct up the wall.
  q.add('galvDark', plate([[0.04, 3.0], [1.12, 2.62], [1.12, 2.5], [0.04, 2.5]], W + 0.1, { back: true, c: 0.004 }).rotateY(-PI / 2).translate(x0 - W / 2 - 0.05, 0, 0), { shade: 0.85, wear: 1.3 });
  bar(q, 'black', x0, 2.495, 0.58, W - 0.06, 0.012, 1.0, 0);
  bar(q, 'black', x0, 2.72, 0.66, 0.16, 0.34, 0.9, 0);
  q.add('galvDark', tube([[x0 - 0.7, 2.86, 0.3], [x0 - 0.7, 4.6, 0.3], [x0 - 0.7, 4.86, 0.1], [x0 - 0.7, 4.86, -0.1]], 0.17, 18), { shade: 0.9 });
  for (const y of [3.4, 4.2]) q.add('steelDark', turn([[0.172, 0], [0.19, 0.005], [0.19, 0.035], [0.172, 0.04]], 20).translate(x0 - 0.7, y, 0.3));
  // A jib with a trolley carries the basket: chain, spreader, mesh sides, jaws in it.
  bar(q, 'foundryAmber', x0, 3.32, 0.62, 0.12, 0.16, 1.24, 0.006, 0.75); q.add('steelDark', tube([[x0, 3.9, 0.02], [x0, 3.42, 1.1]], 0.02, 6));
  bar(q, 'hullBlack', x0, 3.18, 0.66, 0.2, 0.14, 0.2, 0.02);
  q.add('railSteel', tube([[x0, 3.12, 0.66], [x0, 1.86, 0.66]], 0.014, 6), { shade: 0.65 });
  const by = 1.06, bw = 0.62, bd = 0.42;
  for (const s of [-1, 1]) for (const e of [-1, 1]) q.add('steel', tube([[x0, 1.86, 0.66], [x0 + s * bw, by + 0.34, 0.6 + e * bd]], 0.01, 5));
  for (const y of [by, by + 0.17, by + 0.34]) q.add('steelDark', tube([[x0 - bw, y, 0.6 - bd], [x0 + bw, y, 0.6 - bd], [x0 + bw, y, 0.6 + bd], [x0 - bw, y, 0.6 + bd], [x0 - bw, y, 0.6 - bd]], 0.012, 6));
  for (let i = 0; i <= 14; i++) for (const e of [-1, 1]) bar(q, 'steelDark', x0 - bw + (i * bw) / 7, by + 0.17, 0.6 + e * bd, 0.008, 0.34, 0.008, 0);
  bar(q, 'steelDark', x0, by - 0.005, 0.6, bw * 2, 0.012, bd * 2, 0);
  for (let i = 0; i < 4; i++) q.add('castSteel', plate([[0, 0], [0.14, -0.05], [0.34, 0], [0.5, 0.16], [0.52, 0.34], [0.44, 0.28], [0.3, 0.13], [0.12, 0.13], [0, 0.18]], 0.08, { back: true, c: 0.01 }).translate(x0 - 0.56 + (i % 2) * 0.55, by + 0.07, 0.42 + Math.floor(i / 2) * 0.36), { shade: i % 2 ? 0.9 : 0.4, wear: 1.5, slide: true });
  setOil(q, x0 + 0.4, 0, 1.22, 0.5, 0.2, 5);
  // Pump, filter and the spray lance on its hook.
  bar(q, 'castDark', 1.15, 0.3, 0.4, 0.44, 0.5, 0.44, 0.03);
  q.add('castTeal', turn([[0, 0], [0.13, 0.005], [0.13, 0.5], [0.1, 0.57], [0, 0.6]], 22).translate(1.15, 0.56, 0.4), { shade: 0.75, wear: 1.4 });
  q.add('hoseGreen', tube([[1.15, 1.18, 0.4], [1.15, 1.5, 0.3], [0.95, 1.62, 0.14], [0.86, 1.2, 0.1], [0.98, 0.86, 0.12], [1.32, 0.95, 0.14], [1.42, 1.5, 0.12], [1.4, 1.95, 0.1]], 0.02, 9));
  q.add('brass', tube([[1.4, 1.95, 0.1], [1.4, 2.2, 0.1], [1.36, 2.3, 0.14]], 0.012, 8));
  gauge(q, [1.15, 0.92, 0.55], [0, 0, 1], { r: 0.075, unit: '\u00b0C', max: 80, value: 0 });
  // The solid wall that keeps sparks out of the solvent.
  bar(q, 'dispatchSage', 1.9, 1.3, 0.62, 0.05, 2.6, 1.2, 0.008, 0.75);
  for (const z of [0.05, 1.2]) bar(q, 'steelDark', 1.9, 1.32, z, 0.08, 2.64, 0.07);
  q.decal({ kind: 'warning', title: 'NO FLAME', w: 0.4, h: 0.2, red: true }, 1.87, 1.7, 0.66, -PI / 2);
  strip3(q, 1.1, 2.7, 0.5, 1.0, 9);
  return { q, solid: [[x0, W + 0.1, 1.2, 1.4], [1.15, 0.5, 0.65, 1.2], [1.9, 0.1, 1.24, 2.6]] };
}

/** 4. Weld bay: a cracked cheek clamped to the table, half its seam run, curtain drawn back. */
function weld(): Station {
  const q = new Part();
  bar(q, 'castSteel', -0.15, 0.84, 0.62, 1.9, 0.07, 0.9, 0.008, 0.5);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) q.add('black', rod(0.018, 0.003, 10).translate(-0.92 + i * 0.31, 0.876, 0.32 + j * 0.3));
  for (const s of [-1, 1]) for (const z of [0.28, 0.96]) bar(q, 'steelDark', -0.15 + s * 0.8, 0.4, z, 0.09, 0.8, 0.09);
  q.add('foundryOrange', plate(CHEEK, 0.035, { back: true, holes: HOLES, c: 0.005 }).rotateX(-PI / 2).translate(-0.75, 0.93, 0.62), { shade: 0.7, wear: 1.7 });
  // The bead: bright steps, blued either side, stopping half-way along a ground-out crack.
  for (let i = 0; i < 26; i++) q.add('cutSteel', rod(0.013, 0.007, 8).scale(1, 1, 1.3).translate(-0.42 + i * 0.0135, 0.927, 0.72 - i * 0.004), { shade: 0.8 });
  q.add('foundryBlue', box(0.4, 0.002, 0.07, 0).rotateY(0.28).translate(-0.24, 0.9315, 0.67), { shade: 0.8 }); bar(q, 'black', 0.03, 0.932, 0.603, 0.2, 0.003, 0.008, 0);
  for (const [x, z] of [[-0.86, 0.5], [0.5, 0.74]] as const) { bar(q, 'castDark', x, 0.93, z, 0.06, 0.12, 0.2, 0.01); q.add('railSteel', tube([[x, 0.9, z + 0.08], [x, 1.14, z + 0.08]], 0.012, 8)); q.add('steel', tube([[x - 0.06, 1.13, z + 0.08], [x + 0.06, 1.13, z + 0.08]], 0.008, 6)); }
  // Torch where it was put down, its lead back to the set.
  q.add('brass', tube([[0.36, 0.89, 0.98], [0.46, 0.93, 0.93], [0.53, 0.95, 0.86]], 0.012, 8));
  q.add('rubber', tube([[0.16, 0.89, 1.0], [0.36, 0.89, 0.98]], 0.02, 8));
  q.add('rubber', tube([[0.16, 0.89, 1.0], [0.05, 0.88, 1.09], [0.1, 0.5, 1.14], [0.4, 0.06, 1.12], [0.9, 0.03, 0.98], [1.1, 0.2, 0.76], [1.2, 0.42, 0.68]], 0.016, 8));
  // The set, with its own amperes, and two bottles chained behind it.
  bar(q, 'foundryBlue', 1.32, 0.42, 0.42, 0.52, 0.62, 0.6, 0.03, 1.5);
  for (const s of [-1, 1]) q.add('rubber', rod(0.09, 0.05, 18).rotateZ(PI / 2).translate(1.32 + s * 0.3, 0.09, 0.42));
  gauge(q, [1.2, 0.58, 0.72], [0, 0, 1], { r: 0.075, unit: 'A', max: 400, value: 0 });
  q.add('castDark', turn([[0.05, 0], [0.05, 0.03], [0.02, 0.035]], 14).rotateX(PI / 2).translate(1.44, 0.56, 0.72)); bar(q, 'dispatchCream', 1.44, 0.58, 0.758, 0.01, 0.05, 0.006, 0);
  for (const [i, m] of (['castDark', 'castTeal'] as const).entries()) {
    q.add(m, turn([[0, 0], [0.1, 0.004], [0.11, 0.02], [0.11, 1.2], [0.06, 1.38], [0.034, 1.42], [0, 1.42]], 22).translate(1.18 + i * 0.27, 0.01, 0.14 - 0.01), { shade: 0.75, wear: 1.5 });
    q.add('brass', rod(0.022, 0.12, 8).translate(1.18 + i * 0.27, 1.42, 0.13));
  }
  q.add('railSteel', tube([[1.0, 1.05, 0.03], [1.06, 1.05, 0.25], [1.32, 1.02, 0.26], [1.58, 1.05, 0.25], [1.62, 1.05, 0.03]], 0.01, 6), { shade: 0.6 });
  // Extraction arm.
  q.add('rubberGrey', tube([[-1.1, 4.1, 0.0], [-1.1, 4.1, 0.2], [-1.1, 3.2, 0.3], [-0.95, 2.5, 0.55], [-0.6, 2.12, 0.62], [-0.3, 1.95, 0.62]], 0.085, 16), { shade: 1.2 });
  q.add('galvDark', turn([[0.09, 0], [0.23, 0.16], [0.24, 0.2], [0.22, 0.2], [0.085, 0.02]], 26).rotateZ(PI + 0.5).translate(-0.27, 1.94, 0.62), { shade: 0.9 });
  // Curtain on its rail, bunched to one side.
  q.add('railSteel', tube([[-1.8, 2.5, 0.04], [-1.8, 2.5, 1.3], [1.75, 2.5, 1.3]], 0.018, 8), { shade: 0.7 });
  for (let i = 0; i < 11; i++) { const z = 0.14 + i * 0.105; q.add('fireOxide', box(0.012, 2.15, 0.15, 0.003).rotateY(0.42 * (i % 2 ? 1 : -1)).translate(-1.8, 1.4, z), { shade: 0.36 + 0.14 * hash(i, 8), wear: 0.8 }); q.add('steel', rod(0.026, 0.008, 10).rotateX(PI / 2).translate(-1.8, 2.49, z)); }
  // Mask on its hook, rods in a tin.
  q.add('castDark', turn([[0, 0], [0.1, 0.02], [0.13, 0.12], [0.12, 0.26], [0, 0.27]], 16).scale(1, 1, 0.7).rotateX(0.2).translate(0.62, 1.62, 0.13)); bar(q, 'visorSmoke', 0.62, 1.77, 0.225, 0.11, 0.05, 0.01, 0.002);
  bar(q, 'steel', 0.62, 1.92, 0.05, 0.02, 0.02, 0.1);
  q.add('dispatchCream', turn([[0, 0], [0.045, 0], [0.045, 0.16], [0.04, 0.16], [0.04, 0.02]], 16).translate(0.62, 0.876, 0.3), { shade: 0.6 }); for (let i = 0; i < 7; i++) q.add('steel', rod(0.0035, 0.32, 5).rotateZ(pick(-0.12, 0.12, i)).translate(0.62 + pick(-0.02, 0.02, i, 2), 0.88, 0.3));
  strip3(q, 0.1, 3.05, 0.5, 1.6, 14);
  return { q, solid: [[-0.15, 1.95, 1.1, 1.1], [1.34, 0.7, 0.75, 1.4]] };
}

/** 5. Hydraulics: a ram on the test bed between two pipes, each dial with its own work, hoses by length on the wall. */
function hydraulics(): Station {
  const q = new Part(), z = 0.5;
  bench(q, -0.1, 2.9, 0.82, 0.86);
  bar(q, 'steelDark', -0.1, 0.92, z, 2.5, 0.09, 0.2, 0.01);
  for (const x of [-0.95, 0.35]) { bar(q, 'castGrey', x, 1.02, z, 0.13, 0.16, 0.26, 0.012, 0.8); q.add('steel', rod(0.02, 0.18, 6).translate(x + 0.04, 1.05, z + 0.09)); }
  q.merge(cylinder(0.105, 1.15, 0.52), -1.08, 1.14, z);
  // Panel behind: pressure, flow, temperature and stroke. Lines run from each to what it measures.
  bar(q, 'dispatchSage', -0.1, 1.83, 0.09, 2.5, 0.62, 0.09, 0.012, 0.75);
  const dials = [[-0.98, 'MPa', 25, 0.31, 0.16], [-0.42, 'L/min', 60, 0, 0.12], [0.08, '\u00b0C', 120, 0, 0.095], [0.6, 'mm', 600, 0.86, 0.13]] as const;
  for (const [x, unit, max, at, r] of dials) {
    q.add('castSteel', turn([[r, 0], [r + 0.016, 0.004], [r + 0.016, 0.03], [r, 0.036]], 32).rotateX(PI / 2).translate(x, 1.86, 0.135), { shade: 0.7 });
    q.decal({ kind: 'dial', unit, max, at, w: r * 2 }, x, 1.86, 0.146);
  }
  for (const [i, t] of ['PRESSURE', 'FLOW', 'OIL TEMP', 'STROKE'].entries()) q.decal({ kind: 'plate', title: t, w: 0.24, h: 0.055 }, dials[i]![0], 1.585, 0.139);
  q.add('copper', tube([[-0.98, 1.52, 0.1], [-0.98, 1.4, 0.14], [-1.02, 1.32, 0.3], [-1.02, 1.25, z]], 0.011, 8));
  q.add('copper', tube([[-0.42, 1.52, 0.1], [-0.42, 1.42, 0.16], [-0.1, 1.36, 0.34], [-0.03, 1.24, z]], 0.011, 8));
  q.add('rubber', tube([[0.08, 1.52, 0.1], [0.1, 1.3, 0.13], [0.55, 1.1, 0.2], [0.98, 0.94, 0.3]], 0.008, 6));
  q.add('steel', tube([[0.6, 1.52, 0.1], [0.6, 1.36, 0.2], [0.58, 1.24, z]], 0.006, 6));
  // Two valve wheels, the oil can and the reservoir under the bench.
  for (const [i, x] of [-0.72, -0.2].entries()) { across(q, 'steelDark', 0.018, 0.1, x, 1.0, 0.94); q.add(i ? 'pipeYellow' : 'red', turn([[0.045, 0], [0.066, 0.004], [0.066, 0.016], [0.045, 0.02]], 20).rotateX(PI / 2).translate(x, 1.0, 0.93), { shade: 0.7 }); }
  bar(q, 'castTeal', 0.75, 0.46, 0.45, 0.8, 0.4, 0.5, 0.02, 0.7); bar(q, 'castTeal', -0.85, 0.42, 0.45, 0.6, 0.32, 0.46, 0.02, 0.6);
  q.add('rubber', tube([[1.1, 0.5, 0.45], [1.34, 0.52, 0.5], [1.42, 0.86, 0.5], [1.26, 1.2, z], [0.0, 1.32, z + 0.16], [-0.03, 1.24, z]], 0.02, 9));
  q.add('fireOxide', turn([[0, 0], [0.07, 0.004], [0.07, 0.11], [0.02, 0.16], [0.012, 0.2]], 18).translate(1.05, 0.86, 0.62), { wear: 1.5 }); q.add('steel', tube([[1.05, 1.05, 0.62], [1.16, 1.13, 0.62], [1.27, 1.08, 0.62]], 0.006, 6));
  // Hoses hung by length.
  bar(q, 'steelDark', -0.1, 3.02, 0.06, 2.9, 0.09, 0.06);
  for (let i = 0; i < 11; i++) {
    const x = -1.42 + i * 0.264, l = 0.34 + 0.045 * i;
    q.add('steel', tube([[x, 3.02, 0.08], [x, 3.0, 0.26], [x, 3.05, 0.28]], 0.012, 6));
    if (i === 4 || i === 8) continue;
    for (let k = 0; k < 2; k++) q.add(i % 3 === 1 ? 'rubberGrey' : 'rubber', tube(Array.from({ length: 13 }, (_, j): V3 => { const a = (j / 12) * PI * 2, w = 0.075; return [x + w * sin(a) * (0.6 + 0.4 * sin(a / 2)), 3.02 - l / 2 + (l / 2) * cos(a), 0.14 + k * 0.07 + 0.012 * sin(a)]; }), 0.014, 7));
    for (const s of [-1, 1]) q.add('brass', rod(0.018, 0.05, 6).translate(x + s * 0.03, 3.02 - l - 0.03, 0.16));
  }
  strip3(q, -0.1, 2.38, 0.46, 1.9, 14);
  return { q, solid: [[-0.1, 2.95, 0.9, 1.3]] };
}

/** 6. Fitting: a rebuilt arm held upright on a turning stand, one jaw still on the bench. */
function fit(): Station {
  const q = new Part(), x = -0.55, z = 0.62;
  bar(q, 'castDark', x, 0.06, z, 1.1, 0.12, 0.98, 0.02);
  bar(q, 'foundryBlue', x, 0.62, z - 0.16, 0.26, 1.1, 0.24, 0.016, 1.4);
  q.add('castSteel', turn([[0, 0], [0.24, 0], [0.24, 0.05], [0.1, 0.06], [0.1, 0.12], [0, 0.12]], 28).rotateX(PI / 2).translate(x, 1.18, z - 0.08), { shade: 0.75 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; across(q, 'steel', 0.016, 0.02, x + 0.19 * cos(a), 1.18 + 0.19 * sin(a), z - 0.01, 6); }
  q.add('foundryAmber', tube([[x - 0.12, 1.18, z - 0.3], [x - 0.42, 1.18, z - 0.3], [x - 0.42, 1.0, z - 0.3]], 0.016, 8), { shade: 0.8 });
  const upright = new Part(), a = arm({ shade: 1, jaw: false });
  upright.merge(a, 0, 0, 0);
  // One jaw is on, its mate isn't.
  upright.add('castSteel', plate([[1.32, -0.15], [1.44, -0.2], [1.62, -0.18], [1.78, -0.06], [1.82, 0.08], [1.76, 0.05], [1.62, -0.04], [1.46, -0.04], [1.34, 0], [1.26, -0.08]], 0.1, { back: true, c: 0.012 }).translate(0, 0, 0.05), { shade: 0.75, wear: 1.2 });
  const stood = new Part(); stood.merge(upright, 0, 0, 0, 0, 0, PI / 2); q.merge(stood, x, 1.18, z + 0.18);
  // Bench with a vice, the second jaw and shims.
  bench(q, 1.08, 1.4, 0.76);
  q.add('castSteel', plate([[0, 0], [0.14, -0.05], [0.34, 0], [0.5, 0.16], [0.52, 0.34], [0.44, 0.28], [0.3, 0.13], [0.12, 0.13], [0, 0.18]], 0.1, { back: true, c: 0.012 }).rotateX(-PI / 2).translate(0.6, 1.0, 0.66), { shade: 0.85, wear: 1.2 });
  bar(q, 'castDark', 1.52, 0.98, 0.62, 0.17, 0.17, 0.3, 0.02); bar(q, 'castSteel', 1.52, 1.07, 0.6, 0.18, 0.05, 0.04, 0.005); bar(q, 'castSteel', 1.52, 1.07, 0.72, 0.18, 0.05, 0.04, 0.005); q.add('railSteel', tube([[1.42, 0.98, 0.84], [1.62, 0.98, 0.84]], 0.009, 8));
  for (let i = 0; i < 5; i++) q.add('brass', turn([[0.03, 0], [0.055, 0], [0.055, 0.008], [0.03, 0.008], [0.03, 0]], 18).translate(1.2 + i * 0.03, 0.905 + i * 0.008, 0.36));
  // Spanners at hand height, by size, one gap; pins in a rack over them.
  bar(q, 'dispatchSage', 1.02, 1.72, 0.04, 1.5, 0.9, 0.03, 0.006, 0.7);
  for (let i = 0; i < 9; i++) { const xx = 0.38 + i * 0.16; q.add('steel', rod(0.008, 0.06, 6).rotateX(PI / 2).translate(xx, 2.07, 0.055)); if (i !== 6) spanner(q, xx, 2.06, 0.085, 0.62 - i * 0.045); }
  bar(q, 'storeTimber', 1.02, 2.42, 0.17, 1.5, 0.04, 0.26, 0.006, 0.7);
  for (let i = 0; i < 8; i++) q.add('railSteel', rod(0.03 + 0.005 * (i % 3), 0.26 + 0.05 * (i % 2), 14).translate(0.4 + i * 0.175, 2.44, 0.17), { shade: 0.8 });
  // A stool pushed back.
  q.add('steelDark', turn([[0.2, 0], [0.21, 0.02], [0.04, 0.06], [0.03, 0.56], [0.17, 0.58], [0.18, 0.63], [0, 0.64]], 20).translate(0.6, 0, 1.12), { wear: 1.4 });
  strip3(q, 0.3, 2.95, 0.6, 2.2, 16);
  return { q, solid: [[x, 1.15, 1.12, 2.2], [1.08, 1.45, 0.82, 1]] };
}

/** 7. Paint: three covers hung to dry, one still in primer, pots with set drips. */
function paintShop(): Station {
  const q = new Part(), z = 0.55, y = 2.5;
  // Filter wall behind, sprayed orange by eleven hundred misses.
  for (let i = 0; i < 4; i++) { const x = -1.2 + i * 0.8; bar(q, 'jacketGrey', x, 1.72, 0.05, 0.74, 1.9, 0.05, 0.004, 0.55 + 0.1 * hash(i, 3)); for (const s of [-1, 1]) bar(q, 'steelDark', x + s * 0.39, 1.72, 0.06, 0.05, 1.96, 0.09); }
  for (const yy of [0.74, 2.7]) bar(q, 'steelDark', 0, yy, 0.06, 3.3, 0.06, 0.1);
  for (let i = 0; i < 26; i++) { const r = 0.03 + 0.13 * hash(i, 61) ** 2; q.add('foundryOrange', plate(Array.from({ length: 9 }, (_, k): V2 => { const a = (k / 9) * PI * 2, e = r * (0.6 + 0.6 * hash(i, k, 5)); return [e * cos(a), e * sin(a)]; }), 0.003, { c: 0 }).translate(pick(-1.3, 0.9, i, 62), pick(1.0, 2.3, i, 63), 0.082), { shade: pick(0.4, 0.8, i, 64), wear: 0 }); }
  // Rail with hangers.
  for (const s of [-1, 1]) { q.add('steelDark', tube([[s * 1.62, 0.02, z - 0.4], [s * 1.62, y, z], [s * 1.62, 0.02, z + 0.4]], 0.03, 8)); }
  q.add('railSteel', tube([[-1.62, y, z], [1.62, y, z]], 0.028, 10), { shade: 0.7 });
  const covers: V2[][] = [[[-0.4, 0], [0.4, 0], [0.46, -0.3], [0.36, -1.0], [-0.36, -1.0], [-0.46, -0.3]], CHEEK.map(([a, c]): V2 => [c * 1.5, -a - 0.24]), [[-0.34, 0], [0.34, 0], [0.4, -0.22], [0.4, -0.78], [0.2, -0.92], [-0.2, -0.92], [-0.4, -0.78], [-0.4, -0.22]]];
  for (const [i, c] of covers.entries()) {
    const x = [-1.05, 0.0, 0.98][i]!, m = (['craneOrange', 'craneOrange', 'fireOxide'] as const)[i]!;
    for (const s of [-1, 1]) q.add('steel', tube([[x + s * 0.18, y + 0.03, z], [x + s * 0.2, y - 0.02, z + 0.04], [x + s * 0.2, y - 0.4, z]], 0.006, 5));
    const g = new Part(); g.add(m, plate(area(c) < 0 ? [...c].reverse() : c, 0.03, { back: true, c: 0.008, holes: i === 1 ? undefined : [[[-0.1, -0.3], [0.1, -0.3], [0.1, -0.42], [-0.1, -0.42]]] }), { wear: 0.35, shade: i === 2 ? 0.75 : 0.72 });
    if (i === 2) g.add('dispatchCream', box(0.5, 0.05, 0.004, 0).translate(0, -0.6, 0.004), { shade: 0.9, wear: 0 });
    q.merge(g, x, y - 0.4, z, [-0.16, 0.1, -0.05][i]!);
  }
  // Pots, one tipped, and the gun on its hose.
  bench(q, -1.05, 1.0, 0.5, 0.62);
  for (const [i, [px, pz, m]] of ([[-1.35, 0.32, 'foundryOrange'], [-1.1, 0.24, 'fireOxide'], [-0.84, 0.36, 'dispatchCream']] as const).entries()) {
    q.add('castGrey', turn([[0, 0], [0.09, 0], [0.092, 0.2], [0.086, 0.2], [0.086, 0.17]], 20).translate(px, 0.62, pz), { shade: 0.8 }); q.add(m, rod(0.084, 0.004, 18).translate(px, 0.79, pz), { wear: 0 });
    for (let k = 0; k < 3; k++) bar(q, m, px + 0.093 * cos(k + i), 0.77 - 0.03 * k, pz + 0.093 * sin(k + i), 0.02, 0.07 + 0.03 * k, 0.02, 0.006, 0.9, { wear: 0 });
  }
  q.add('red', turn([[0, 0], [0.18, 0.01], [0.2, 0.06], [0.2, 0.62], [0.16, 0.7], [0, 0.72]], 24).translate(1.36, 0.1, 0.34), { shade: 0.6, wear: 1.5 });
  gauge(q, [1.36, 0.88, 0.44], [0, 0, 1], { r: 0.06, unit: 'kPa', max: 800, value: 0 });
  q.add('hoseGreen', tube([[1.36, 0.82, 0.34], [1.5, 1.1, 0.3], [1.5, 1.5, 0.16], [1.34, 1.3, 0.12], [1.2, 1.46, 0.14]], 0.011, 7)); q.add('castSteel', tube([[1.2, 1.46, 0.14], [1.16, 1.56, 0.15], [1.05, 1.58, 0.16]], 0.017, 8));
  strip3(q, 0, 3.05, 0.5, 2.6, 15);
  return { q, solid: [[0, 3.4, 0.98, 2.4]] };
}
const area = (r: V2[]) => r.reduce((s, [x, y], i) => { const [a, c] = r[(i + 1) % r.length]!; return s + x * c - a * y; }, 0);

/** 8. Ready to go back: a finished arm strapped to its pallet, the next crate open. */
function out(): Station {
  const q = new Part();
  const pallet = (x: number, w: number) => { for (let i = 0; i < 6; i++) bar(q, 'storeTimber', x, 0.15, 0.16 + i * 0.158, w, 0.03, 0.13, 0.004, pick(0.6, 0.95, i, x)); for (const s of [-1, 0, 1]) bar(q, 'storeTimber', x + s * (w / 2 - 0.08), 0.07, 0.55, 0.1, 0.13, 0.92, 0.004, 0.55); };
  pallet(-0.75, 1.9); pallet(1.1, 1.3);
  for (const x of [-1.3, -0.2]) bar(q, 'storeTimber', x, 0.24, 0.55, 0.14, 0.15, 0.6, 0.006, 0.65);
  q.merge(arm({ shade: 1.05 }), -1.45, 0.56, 0.55);
  for (const x of [-1.3, -0.2]) q.add('foundryAmber', tube([[x, 0.12, 0.08], [x, 0.55, 0.3], [x, 0.83, 0.42], [x, 0.83, 0.68], [x, 0.55, 0.8], [x, 0.12, 1.02]], 0.012, 5), { shade: 0.7 });
  wedge(q, -1.72, 0.17, 0.5); wedge(q, 0.05, 0.17, 0.6, PI);
  tag(q, -0.7, 0.62, 0.78, 'LOAD TEST');
  // Crate: three sides up, wood wool, a ram bedded in it; its lid leans on the wall.
  for (let i = 0; i < 4; i++) { bar(q, 'storeTimber', 1.1, 0.25 + i * 0.15, 0.14, 1.16, 0.135, 0.022, 0.003, pick(0.7, 1, i, 1)); for (const s of [-1, 1]) bar(q, 'storeTimber', 1.1 + s * 0.57, 0.25 + i * 0.15, 0.55, 0.022, 0.135, 0.82, 0.003, pick(0.7, 1, i, s)); if (i < 2) bar(q, 'storeTimber', 1.1, 0.25 + i * 0.15, 0.97, 1.16, 0.135, 0.022, 0.003, 0.85); }
  for (let i = 0; i < 34; i++) { const x = pick(0.62, 1.58, i, 71), z = pick(0.24, 0.86, i, 72), y = 0.36 + 0.1 * hash(i, 73); q.add('jacket', tube([[x, y, z], [x + pick(-0.12, 0.12, i, 1), y + 0.06, z + pick(-0.1, 0.1, i, 2)], [x + pick(-0.2, 0.2, i, 3), y + 0.01, z + pick(-0.14, 0.14, i, 4)]], 0.012, 4), { shade: 0.75 }); }
  bar(q, 'jacket', 1.1, 0.33, 0.55, 1.1, 0.05, 0.78, 0.01, 0.5);
  q.merge(cylinder(0.08, 0.66, 0.16), 0.68, 0.5, 0.52, 0.08);
  for (let i = 0; i < 5; i++) q.add('storeTimber', box(0.2, 1.2, 0.022, 0.003).rotateX(-0.16).translate(0.62 + i * 0.215, 1.62, 0.12), { shade: pick(0.7, 1, i, 9), slide: true });
  // Bar on the wall with three load slips on clips.
  bar(q, 'dispatchSage', -0.75, 1.72, 0.03, 1.5, 0.62, 0.03, 0.006, 0.7);
  for (let i = 0; i < 4; i++) { bar(q, 'steel', -1.28 + i * 0.35, 1.94, 0.055, 0.1, 0.03, 0.02, 0.004); if (i !== 2) for (let k = 0; k < 3; k++) q.add('dispatchCream', box(0.22, 0.3, 0.0015, 0).rotateZ(pick(-0.05, 0.05, i, k)).translate(-1.28 + i * 0.35, 1.79, 0.05 + 0.003 * k), { shade: 0.8 - 0.1 * k, wear: 0.4 }); }
  strip3(q, 0, 2.7, 0.55, 2.2, 14);
  return { q, solid: [[-0.75, 1.95, 1.1, 0.95], [1.1, 1.35, 1.1, 0.9]] };
}

/** On the right as you come in: air, water and power for the line, with a shut-off you can reach, and spare lifting chain. */
function arrival(p: Part) {
  const at = (a: number, y: number, off: number): V3 => feet(repair(a, 58 - widthIn(a) + off), y);
  for (const [i, [y, r, paint]] of ([[2.75, 0.095, 'castTeal'], [3.12, 0.07, 'fireOxide'], [3.42, 0.05, 'foundryAmber']] as const).entries()) {
    const off = 0.42, span = Array.from({ length: 12 }, (_, k) => 152.6 + k * 1.1);
    pipe(p, [at(152.4, y, -0.1), ...span.map((a) => at(a, y, off)), at(164.9, y, -0.1)], r, { paint, flange: 0, seg: 14, at: [4.2, 8.4], joint: 'castDark', frost: 0.08 });
    for (const a of [154, 157.6, 161.2]) { const s = at(a, y, off), w = at(a, y, 0.2); support(p, { at: s, dir: [-sin((a * PI) / 180), 0, cos((a * PI) / 180)] }, r, { kind: 'wall', reach: off - 0.2, toward: [w[0] - s[0], 0, w[2] - s[2]], paint: 'steelDark', far: true }); }
    // A drop from each to its own valve.
    const a = 154.4 + i * 0.75, [x, , z] = at(a, y, off), q = new Part();
    p.add(paint, tube([[x, y, z], [x, 0.9, z], at(a, 0.72, 0.28), at(a, 0.72, 0.05)], r * 0.62, 12), { frost: 0.05 });
    q.add('castDark', rod(r * 1.15, 0.2, 14).translate(0, -0.1, 0)); q.merge(handwheel(0.12 - i * 0.012, i === 1 ? 'red' : 'castTeal', 0.05), 0, 0, 0.14); q.add('steel', rod(0.014, 0.14, 8).rotateX(PI / 2));
    p.merge(q, x, 1.25 + i * 0.05, z, PI / 2 - (a * PI) / 180);
  }
  // The line's own shut-offs, and washing-down water, where the ramp starts.
  for (const [y, r, paint, wheel, title, a] of [[2.75, 0.095, 'castTeal', 'castTeal', 'WATER', 163.3], [3.12, 0.07, 'fireOxide', 'red', 'AIR', 162.4], [3.42, 0.05, 'foundryAmber', 'foundryAmber', 'POWER GAS', 161.6]] as const) p.merge(mainValve(r, paint, wheel, title), ...at(a, y, 0.42), PI / 2 - (a * PI) / 180);
  p.merge(hoseReel(), ...at(162.4, 1.05, 0.24), PI / 2 - (162.4 * PI) / 180);
  // Slings and hooks on a rail, longest first.
  const q = new Part();
  bar(q, 'steelDark', 0, 2.12, 0.07, 2.7, 0.12, 0.09); bar(q, 'dispatchSage', 0, 1.35, 0.015, 2.8, 1.75, 0.02, 0.004, 0.62);
  for (let i = 0; i < 7; i++) {
    const x = -1.17 + i * 0.39, l = 1.42 - i * 0.12;
    q.add('steel', tube([[x, 2.1, 0.1], [x, 2.07, 0.24], [x, 2.13, 0.26]], 0.015, 6));
    if (i === 4) continue;
    if (i % 3 === 2) q.add('dispatchCream', tube([[x - 0.02, 2.1, 0.2], [x - 0.09, 2.1 - l * 0.6, 0.18], [x, 2.1 - l, 0.18], [x + 0.09, 2.1 - l * 0.6, 0.18], [x + 0.02, 2.1, 0.2]], 0.022, 7), { shade: 0.6 });
    else {
      for (let k = 0; k < Math.floor(l / 0.075) - 1; k++) q.add('railSteel', tube(Array.from({ length: 9 }, (_, j): V3 => { const t = (j / 8) * PI * 2; return [x + (k % 2 ? 0 : 0.026 * cos(t)), 2.05 - k * 0.075 + 0.048 * sin(t), 0.2 + (k % 2 ? 0.026 * cos(t) : 0)]; }), 0.0095, 5), { shade: 0.55 });
      const y = 2.09 - l + 0.1; q.add('castDark', tube([[x, y, 0.2], [x, y - 0.08, 0.2], [x + 0.06, y - 0.15, 0.2], [x + 0.045, y - 0.24, 0.2], [x - 0.035, y - 0.25, 0.2], [x - 0.07, y - 0.18, 0.2]], 0.021, 8));
    }
  }
  // Square to its own wall panel: the bend widens here, so the panel isn't square to the radius.
  const [ux, , uz] = at(157.33, 0, 0), [vx, , vz] = at(161, 0, 0), yaw = -atan2(vz - uz, vx - ux) + (cos((159 * PI) / 180) * (uz - vz) + sin((159 * PI) / 180) * (vx - ux) > 0 ? 0 : PI);
  p.merge(q, (ux + vx) / 2 + sin(yaw) * 0.22, 0, (uz + vz) / 2 + cos(yaw) * 0.22, yaw);
}

/** The last bend before the satellite's bay: rebuilt arms hung up in a row, ready to be called for, over the lane's end. */
function finished(p: Part) {
  const y = 0.95, off = 0.34, at = (a: number, h: number, o: number): V3 => feet(repair(a, 58 + widthIn(a) - 0.2 - o), h), run = Array.from({ length: 9 }, (_, i) => 224.5 + i * 1.75);
  for (const [h, r, m] of [[y, 0.045, 'railSteel'], [y + 0.42, 0.06, 'craneOrange']] as const) p.add(m, tube(run.map((a) => at(a, h, off)), r, 10), { shade: 0.7, wear: 1.4 });
  for (const a of [225.4, 228.9, 232.4, 235.9]) p.add('steelDark', tube([at(a, y - 0.5, 0), at(a, y, off), at(a, y + 0.42, off), at(a, y + 0.42, 0)], 0.032, 8));
  for (const [i, a] of [226.2, 227.9, 229.8, 231.5, 234.9, 236.6].entries()) {
    const q = new Part(), hung = arm({ shade: 0.62 + 0.3 * hash(i, 5), paint: i === 2 ? 'fireOxide' : 'foundryOrange', jaw: i !== 4 });
    q.merge(hung, 0, -0.3, 0, 0, 0, -PI / 2);
    q.add('castDark', tube([[0, 0.05, 0.02], [0.06, 0.0, 0.02], [0.05, -0.12, 0.02], [-0.05, -0.14, 0.02], [-0.07, -0.06, 0.02]], 0.02, 7));
    if (i !== 3) q.decal({ kind: 'tag', title: 'LOAD TEST', w: 0.11, red: i === 2 }, 0.02, -0.75, 0.24);
    p.merge(q, ...at(a, y, off + 0.03), yawAt(a));
  }
  // Work light on a wall arm, and the call board with its lamps out.
  const lampAt = at(230.6, 2.35, 0.9), q = new Part();
  bar(q, 'hullBlack', 0, 0, 0, 2.3, 0.12, 0.24, 0.02); q.lens(box(2.14, 0.035, 0.13).translate(0, -0.07, 0), 0xfff0da, 2); for (const s of [-1, 1]) q.add('hullBlack', tube([[s * 0.9, 0.05, 0], [s * 0.9, 0.35, -0.5], [s * 0.9, 0.35, -0.95]], 0.022, 6));
  q.lamp(0, -0.9, 0.9, 0xffecd2, 34, 10);
  p.merge(q, ...lampAt, yawAt(230.6));
  // Tray and two mains overhead carry on round to the door.
  for (const [h, r, m, o] of [[3.3, 0.13, 'castTeal', 0.36], [3.72, 0.09, 'fireOxide', 0.34], [4.1, 0.05, 'galvDark', 0.3]] as const) {
    const ends = [at(216, h, -0.3), ...Array.from({ length: 12 }, (_, i) => at(216 + i * 2, h, o)), at(238, h, -0.3)];
    p.add(m, tube(ends, r, 14), { shade: 0.75, wear: 1.2 });
    for (const a of [219, 225, 231, 237]) p.add('steelDark', tube([at(a, h - r - 0.02, 0), at(a, h - r - 0.02, o + 0.12)], 0.024, 6));
  }
}

/** Extraction main round the inside of the bend, over the observation slot, with a grille to each bay. */
function duct(p: Part) {
  const r = (a: number) => 58 - widthIn(a) + 0.62, y = 4.1, R = 0.4;
  const line = Array.from({ length: 23 }, (_, i): V3 => feet(repair(166 + i * 3, r(166 + i * 3)), y));
  const run = [feet(repair(166, r(166) - 0.9), y), feet(repair(166, r(166) - 0.5), y), feet(repair(166.12, r(166) - 0.18), y), feet(repair(166.5, r(166) - 0.03), y), ...line.slice(1, -1),
    feet(repair(231.5, r(231) - 0.03), y), feet(repair(231.88, r(232) - 0.18), y), feet(repair(232, r(232) - 0.5), y), feet(repair(232, r(232) - 0.9), y)];
  for (const a of [166, 232]) p.add('steelDark', turn([[R - 0.01, 0], [R + 0.13, 0], [R + 0.13, 0.03], [R - 0.01, 0.05]], 26).rotateX(PI / 2).rotateY(PI / 2 - (a * PI) / 180).translate(...feet(repair(a, 58 - widthIn(a) + 0.21), y)), { wear: 1.3 });
  p.add('galvDark', tube(run, R, 20), { shade: 0.95, wear: 1.2 });
  for (let i = 2; i < line.length; i++) {
    const [ax, , az] = line[i - 1]!, [cx, , cz] = line[i]!, l = hypot(cx - ax, cz - az), yaw = atan2(cx - ax, cz - az);
    p.add('steelDark', turn([[R - 0.005, -0.03], [R + 0.035, -0.03], [R + 0.035, 0.03], [R - 0.005, 0.03]], 22).rotateX(PI / 2).rotateY(yaw).translate(ax, y, az), { wear: 1.3 });
    if (i % 3 === 1) {
      const a = 166 + (i - 1) * 3, [wx, wz] = repair(a, 58 - widthIn(a) + 0.1);
      p.add('steelDark', tube([[wx, y - 0.62, wz], [ax, y - R - 0.05, az], [ax + (ax - wx) * 0.75, y - 0.1, az + (az - wz) * 0.75], [ax, y + R + 0.03, az], [wx, y + 0.62, wz]], 0.03, 6));
    }
    if (i % 4 === 2) {
      const g = new Part(); g.add('galvDark', box(0.9, 0.42, 0.12, 0.01), { shade: 0.8 }); g.add('black', box(0.78, 0.3, 0.02, 0).translate(0, 0, 0.056));
      for (let k = 0; k < 5; k++) g.add('galv', box(0.78, 0.012, 0.05, 0.002).rotateX(0.6).translate(0, -0.12 + k * 0.06, 0.07), { shade: 0.7 });
      p.merge(g, (ax + cx) / 2 + cos(yaw) * -0.36 * Math.sign(l), y - 0.12, (az + cz) / 2 + sin(yaw) * 0.36, yaw - PI / 2);
    }
  }
}
