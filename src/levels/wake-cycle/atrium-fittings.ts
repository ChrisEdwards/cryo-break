// What stands in the Grand Atrium: two dry coolant skids, the four purge manifolds and the mains that feed them, transit
// cases, benches, the dais's service units. Draws only: atrium.ts keeps every collider where it was.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { boltRing, cabinet, controlBox, lyingTank, motor, skid } from '../kit/machines';
import { hash, Part, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { flange, gauge, valve } from '../kit/pipes';
import { box, plate, tube, turn, type V2, type V3 } from '../kit/shape';
import { AC } from './atrium-drum';

/** Where the purge manifolds stand along each side wall. */
export const PORTS = [-72.7, -89.3];

/** Where you wait for the Med-Deck: beside its door, clear of the 3 m you walk through. */
export const WEST_BENCH: V3 = [-19.3, 0, -77.4];

export function buildFittings(b: LevelBuilder) {
  for (const s of [-1, 1]) coolantSkid(s).place(b, [s * 10, 0, -62.1], Math.PI);
  for (const s of [-1, 1]) for (const z of PORTS) manifold().place(b, [s * 20, 0, z], -s * Math.PI / 2);
  mains(b);
  for (const s of [-1, 1]) serviceUnit(s).place(b, [s * 10.85, 1.2, -100.97]);
  bench().place(b, WEST_BENCH, Math.PI / 2); bench().place(b, [19.3, 0, -71], -Math.PI / 2);
  // A junction box by each side door, where the old key panels were.
  for (const s of [-1, 1]) for (const dz of [-4.6, 4.9]) controlBox(0.5, 0.72, 0.16, { paint: 'pearlCool', lamp: dz < 0 ? 0xffc070 : 0x9fd8ff, glands: 3, lead: 0.5 }).place(b, [s * 19.93, 1.75, AC + dz], -s * Math.PI / 2);
}

/** Seven metres of pumps, tank and controls on one frame: they move her coolant, and they are dry. Faces +z, wall behind. */
function coolantSkid(hand: number): Part {
  const p = new Part(), T = 0.2, wall = { toward: [0, 0, -1] as V3, reach: 0.18 };
  p.merge(skid(7.5, 0.86, T, { paint: 'steelDark', frost: 0 }));
  p.add('steelDark', box(7.4, 0.012, 0.8, 0.003).translate(0, T + 0.004, 0), {});
  // Tank, two pumps, the control desk. The other skid has them the other way round.
  const at = (x: number) => x * hand;
  p.merge(lyingTank(0.27, 1.9, { paint: 'pearl', frost: 0, bands: 2, clearance: 0.07 }), at(-2.65), T, 0.02);
  for (const x of [-0.75, 1.05]) {
    p.merge(motor(0.2, 0.86, { paint: 'charcoal', frost: 0, box: Math.PI * 0.5 }), at(x) + 0.05, T + 0.3, 0.04, 0, 0, -Math.PI / 2);
    p.add('steelDark', box(0.62, 0.1, 0.34, 0.01).translate(at(x) + 0.45, T + 0.06, 0.04), {});
    // The pump's casing, and its riser with a valve in it.
    const cx = at(x) - 0.12;
    p.add('pearlCool', turn([[0, -0.14], [0.2, -0.14], [0.25, -0.1], [0.27, 0], [0.25, 0.1], [0.2, 0.14], [0, 0.14]], 32, { soft: true }).rotateZ(Math.PI / 2).translate(cx, T + 0.3, 0.04), {});
    p.add('pearlCool', box(0.2, 0.16, 0.34, 0.02).translate(cx, T + 0.08, 0.04), {});
    const line = coolantMain(p, [[cx, T + 0.5, 0.04], [cx, 1.62, 0.04], [cx, 1.62, -0.68], [cx, 2.5, -0.68]], 0.12, { wall, every: 1.4 });
    valve(p, line.station(0.42), 0.12, { up: [0, 0, 1], paint: 'pearlCool', wheel: 'steelDark', size: 0.2, frost: 0 });
    flange(p, line.station(0.05), 0.12, { paint: 'pearlCool', frost: 0 });
    gauge(p, [cx, 1.73, -0.32], [0, 0, 1], { value: 0, r: 0.07 });
  }
  // The header they feed: as thick as a leg, down to the floor at the tank's end and away up the wall past the cabinets.
  const head = coolantMain(p, [[at(-3.38), 0.12, -0.7], [at(-3.38), 2.5, -0.7], [at(2.02), 2.5, -0.7], [at(2.02), 5.0, -0.7]], 0.15, { bellows: [3.55], brackets: [1.3, 9], wall, every: 1.5 });
  flange(p, head.station(0.16), 0.15, { paint: 'pearlCool', frost: 0 });
  valve(p, head.station(1.35), 0.15, { up: [0, 0, 1], paint: 'pearlCool', wheel: 'steelDark', size: 0.23, frost: 0 });
  // What runs it: three cabinets shoulder to shoulder, and light to work by.
  for (const [i, h] of [2.05, 2.05, 1.6].entries()) p.merge(cabinet(0.5, h, 0.46, { paint: i === 1 ? 'pearl' : 'pearlCool', frost: 0, doors: 1, seed: i + hand * 3, lamps: i === 1 ? [0x9fe8c8, 0xffc070] : [0x9fe8c8] }), at(2.5) + i * 0.52 * hand, 0.02, -0.84);
  for (const x of [-1.9, 0.6]) {
    p.add('pearlCool', box(1.5, 0.08, 0.22, 0.02, { open: ['-z'] }).translate(at(x), 3.02, -0.96), {});
    p.lens(box(1.4, 0.02, 0.14, 0.004).rotateX(0.3).translate(at(x), 2.965, -0.93), 0xe8efff, 2.6);
  }
  for (const [y, r] of [[2.72, 0.024], [2.64, 0.018]] as const) goldLine(p, [[at(-3.3), y, -1.04], [at(-3.3), y, -0.82], [at(-2.65), y, -0.82], [at(-2.65), 0.95, -0.82], [at(-2.65), 0.95, -0.1], [at(-2.65), 0.76, -0.1]], r, { wall: { toward: [0, 0, -1], reach: 0.1 } });
  // Between the pumps: a filter bank, its three bowls on one header, and the frame that carries them all.
  for (let i = 0; i < 3; i++) {
    const x = at(-0.02) + (i - 1) * 0.27;
    p.add('pearl', turn([[0, 0.02], [0.06, 0.02], [0.105, 0.08], [0.105, 0.46], [0.09, 0.5], [0, 0.5]], 20, { soft: true }).translate(x, T, -0.12), {});
    p.add('plum', turn([[0.122, 0.44], [0.122, 0.5], [0.1, 0.545], [0, 0.55]], 20).translate(x, T, -0.12), {});
    p.add('gold', turn([[0.109, 0.3], [0.109, 0.33], [0.104, 0.33]], 20).translate(x, T, -0.12), {});
  }
  p.add('pearlCool', tube([[at(-0.02) - 0.42, T + 0.13, 0.12], [at(-0.02) + 0.42, T + 0.13, 0.12]], 0.05, 14, { caps: true }), {});
  for (const x of [-3.62, -1.55, 1.95, 3.62]) for (const z of [-0.36, 0.36]) p.add('steelDark', box(0.07, 0.6, 0.07, 0.008).translate(at(x), T + 0.3, z), {});
  for (const z of [-0.36, 0.36]) p.add('plum', box(7.3, 0.08, 0.08, 0.012).translate(0, T + 0.6, z), {});
  for (const x of [-3.62, -1.55, 1.95, 3.62]) p.add('steelDark', box(0.06, 0.06, 0.66, 0.006).translate(at(x), T + 0.6, 0), {});
  // Controls: a sloped desk, dark now.
  const desk: V2[] = [[-0.3, 0], [0.32, 0], [0.32, 0.36], [0.1, 0.6], [-0.3, 0.6]];
  p.add('plum', plate(desk, 1.3, { back: true, c: 0.02 }).rotateY(-Math.PI / 2).translate(at(2.9) + 0.65, T, 0.04), {});
  for (let i = 0; i < 3; i++) { const x = at(2.9) - 0.42 + i * 0.42; p.add('pearlCool', plate([[-0.18, 0.05], [0.18, 0.05], [0.18, 0.32], [-0.18, 0.32]], 0.02, { c: 0.006 }).translate(x, T, 0.37), {}); p.add('stainless', box(0.1, 0.02, 0.03, 0.004).translate(x, T + 0.27, 0.38), {}); }
  for (let i = 0; i < 4; i++) p.add(i % 2 ? 'steelDark' : 'pearlCool', box(0.2, 0.014, 0.16, 0.004).rotateX(0.83).translate(at(2.9) - 0.42 + i * 0.28, T + 0.49, 0.215), {});
  return p;
}

/** One of the four valves that can empty the hall. Back on the wall at z = 0; the mouth is 60 cm up, facing +z. */
function manifold(): Part {
  const p = new Part(), Y = 0.66;
  const slab = (w: number, h: number, d: number, z: number, y: number, paint: Paint) => p.add(paint, box(w, h, d, 0.035, { open: ['-z'] }).translate(0, y, z + d / 2), {});
  slab(2.67, 1.15, 0.2, 0, Y, 'plum'); slab(2.3, 0.84, 0.16, 0.18, Y - 0.05, 'pearlCool');
  // The throat, and five blades across it.
  p.add('black', box(2.06, 0.52, 0.02, 0.004).translate(0, Y - 0.07, 0.345), {});
  for (let i = -2; i <= 2; i++) p.add('steelDark', box(2.04, 0.075, 0.03, 0.01).rotateX(-0.6).translate(0, Y - 0.07 + i * 0.1, 0.375), {});
  p.add('gold', tube([[-1.06, Y + 0.23, 0.36], [1.06, Y + 0.23, 0.36]], 0.018, 10, { swap: true }), {});
  for (const s of [-1, 1]) {
    p.add('pearl', turn([[0.15, -0.5], [0.19, -0.48], [0.19, -0.4], [0.155, -0.36], [0.155, 0.36], [0.19, 0.4], [0.19, 0.48], [0.15, 0.5]], 28).translate(s * 1.18, Y, 0.24), {});
    const ring = new Part(); boltRing(ring, 0.175, 0.48, 10, 0.012); p.merge(ring, s * 1.18, Y, 0.24);
    coolantMain(p, [[s * 1.18, Y + 0.48, 0.24], [s * 1.18, 2.1, 0.24], [s * 0.72, 2.1, 0.24], [s * 0.72, 5.2, 0.24]], 0.1, { bellows: [2.3], brackets: [0.7, 3.9], wall: { toward: [0, 0, -1], reach: 0.2 } });
    goldLine(p, [[s * 0.5, Y + 0.56, 0.12], [s * 0.5, 5.02, 0.12]], 0.022, { wall: { toward: [0, 0, -1], reach: 0.1 } });
    for (const y of [Y - 0.46, Y + 0.46]) p.add('stainless', hexBolt(0.02).translate(s * 0.9, y, 0.2), {});
  }
  gauge(p, [0, 1.3, 0.16], [0, 0, 1], { value: 0.6, r: 0.08 });
  p.add('stainless', box(1.4, 0.03, 0.1, 0.006).translate(0, 1.245, 0.1), {});
  return p;
}

/** Under the walk, along both side walls: the two mains and the gold lines that feed the manifolds. */
function mains(b: LevelBuilder) {
  const wall = { toward: [0, 0, -1] as V3, reach: 0.24 };
  for (const s of [-1, 1]) {
    const p = new Part(), L = 30;
    coolantMain(p, [[0, 5.2, -0.05], [0, 5.2, 0.24], [L, 5.2, 0.24], [L, 5.2, -0.05]], 0.12, { bellows: [5, 14.6, 25], brackets: [1, 3.6, 8.7, 12.2, 17.6, 21.2, 27, 29.4], wall, every: 2.4 });
    coolantMain(p, [[0.15, 4.9, -0.05], [0.15, 4.9, 0.2], [L - 0.15, 4.9, 0.2], [L - 0.15, 4.9, -0.05]], 0.07, { bellows: [9.6, 20.2], brackets: [2.2, 7.4, 13.1, 18.6, 23.6, 28], wall: { ...wall, reach: 0.2 }, every: 2.4 });
    for (const y of [4.73, 4.66]) goldLine(p, [[0, y, 0.12], [L, y, 0.12]], 0.02, { every: 5, wall: { toward: [0, 0, -1], reach: 0.1 } });
    p.place(b, [s * 20, 0, AC + s * 15 * (s > 0 ? -1 : 1)].map((v, i) => (i === 2 ? AC + (s > 0 ? -15 : 15) : v)) as V3, -s * Math.PI / 2);
  }
}

/** A transit case, w across and h high: plum shell, pearl lid, sprung latches, corners you can drop it on. */
export function transitCase(w: number, h: number, seed: number): Part {
  const p = new Part(), lid = h * 0.24, k = h - lid, half = w / 2;
  p.add('charcoal', box(w - 0.12, 0.08, w - 0.12, 0.01).translate(0, 0.04, 0), {});
  p.add('plum', box(w - 0.04, k - 0.09, w - 0.04, 0.05).translate(0, 0.06 + (k - 0.09) / 2, 0), { slide: [seed, 0] });
  p.add('rubber', box(w - 0.06, 0.03, w - 0.06, 0.006).translate(0, k - 0.02, 0), {});
  p.add('pearlCool', box(w - 0.02, lid - 0.02, w - 0.02, 0.06).translate(0, k + lid / 2, 0), { shade: 0.78, slide: [0, seed] });
  p.add('steelDark', box(w * 0.62, 0.02, w * 0.62, 0.008).translate(0, h, 0), {});
  for (let side = 0; side < 4; side++) {
    const q = new Part(), n = w > 1.5 ? 3 : 2, step = (w - 0.34) / n;
    for (let i = 0; i < n; i++) {
      const x = -half + 0.17 + (i + 0.5) * step;
      q.add('plum', plate([[x - step / 2 + 0.05, 0.16], [x + step / 2 - 0.05, 0.16], [x + step / 2 - 0.05, k - 0.14], [x - step / 2 + 0.05, k - 0.14]], 0.022, { c: 0.01 }).translate(0, 0, half - 0.004), { shade: 1.15 });
      if (side % 2 === 0) { q.add('stainless', box(0.09, 0.15, 0.03, 0.008).translate(x, k - 0.02, half + 0.006), {}); q.add('steelDark', box(0.06, 0.05, 0.03, 0.006).translate(x, k - 0.07, half + 0.018), {}); }
    }
    if (side % 2) q.add('steelDark', tube([[-0.16, k * 0.62, half + 0.005], [-0.14, k * 0.62, half + 0.045], [0.14, k * 0.62, half + 0.045], [0.16, k * 0.62, half + 0.005]], 0.014, 8, { caps: true }), {});
    // Corner castings.
    for (const y of [0.13, h - 0.1]) q.add('steelDark', box(0.16, 0.18, 0.16, 0.03).translate(-half + 0.065, y, half - 0.065), {});
    q.add('steelDark', box(0.05, h - 0.4, 0.05, 0.012).translate(-half + 0.03, h / 2, half - 0.03), {});
    p.merge(q, 0, 0, 0, side * Math.PI / 2);
  }
  if (hash(seed, 2) < 0.6) p.lens(box(0.05, 0.018, 0.008, 0.002).translate(half - 0.24, k + lid * 0.5, half - 0.004), 0x9fe8c8, 1.4);
  return p;
}

/** A padded bench on two cast feet, 1.8 long, facing +z. */
function bench(): Part {
  const p = new Part();
  p.add('pearlCool', box(1.84, 0.05, 0.42, 0.018).translate(0, 0.41, 0), {});
  for (const x of [-0.6, 0, 0.6]) p.add('plum', box(0.585, 0.075, 0.4, 0.03).translate(x, 0.465, 0), { slide: true });
  for (const s of [-1, 1]) { p.add('steelDark', plate([[-0.17, 0], [0.17, 0], [0.14, 0.03], [0.07, 0.1], [0.07, 0.3], [0.17, 0.39], [-0.17, 0.39], [-0.07, 0.3], [-0.07, 0.1], [-0.14, 0.03]], 0.07, { back: true, c: 0.01 }).rotateY(Math.PI / 2).translate(s * 0.62 - 0.035, 0, 0), {}); }
  return p;
}

/** The dais's air and power: a pearl case, a louvred half and three pull-out trays. Its back is on the wall. */
function serviceUnit(hand: number): Part {
  const p = new Part(), W = 2.1, H = 1.38, D = 0.66;
  p.add('charcoal', box(W - 0.1, 0.1, D - 0.08, 0.01).translate(0, 0.05, D / 2), {});
  p.add('pearl', box(W, H - 0.1, D, 0.05, { open: ['-z', '-y'] }).translate(0, 0.1 + (H - 0.1) / 2, D / 2), {});
  const cell = (x: number, y0: number, y1: number, w: number, paint: Paint) => p.add(paint, plate([[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]], 0.025, { c: 0.01 }).translate(0, 0, D + 0.02), {});
  cell(-hand * 0.5, 0.24, 1.22, 0.86, 'charcoal');
  for (let y = 0.34; y < 1.18; y += 0.1) p.add('pearlCool', box(0.76, 0.05, 0.03, 0.008).rotateX(0.5).translate(-hand * 0.5, y, D + 0.03), {});
  for (let i = 0; i < 3; i++) { const y = 0.24 + i * 0.335; cell(hand * 0.5, y, y + 0.31, 0.86, 'pearlCool'); p.add('steelDark', box(0.6, 0.1, 0.02, 0.01).translate(hand * 0.5, y + 0.155, D + 0.026), {}); p.add('stainless', box(0.44, 0.024, 0.03, 0.008).translate(hand * 0.5, y + 0.18, D + 0.045), {}); }
  p.lens(box(0.05, 0.02, 0.008, 0.002).translate(hand * 0.84, 1.3, D + 0.002), 0x9fe8c8, 1.5);
  return p;
}
