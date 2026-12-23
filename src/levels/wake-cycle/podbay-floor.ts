// What you walk on in Cryo-Bay 2: dark tiles down the nave, plate where the carts run beside the grating, the daises the
// pods stand on, and through the grating the five decks of sleepers below. Draws only: podbay.ts has the colliders.
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { floorPlan } from '../kit/floor';
import { glint } from '../kit/glints';
import { molding } from '../kit/molding';
import { hash, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, type V3 } from '../kit/shape';
import { slabGeometry, type Outline } from '../shared/blockout';
import { bounce, tiled } from './podbay-light';
import { DAIS, FLOODS, NAVE } from './podbay-shell';

const FLOOR = 'podbay-deck', WHITE = 0xdfe8ff;
/** The grating's slot, and the edge of the daises: in front of your pod, and along both sides. */
const SLOT = { x: 0.9, z0: -22, z1: -5 }, EDGE = 4.4, HEAD = -3, STEP = 0.4;
const rect = (x0: number, z0: number, x1: number, z1: number): Outline => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export function buildFloor(b: LevelBuilder) {
  // What lies in its sheen besides the lamps: every canopy, and the four floods.
  const lights = new Part();
  for (const s of [-1, 1]) for (const z of [-6, -11, -16]) glint(lights, [s * 5.3, 2.4, z - 0.35], [s * 5.3, 2.4, z + 0.35], 0xa9ccff, 11);
  for (const x of [-2.55, 2.55]) glint(lights, [x - 0.3, 2.2, -2], [x + 0.3, 2.2, -2], 0xa9ccff, 9);
  for (const { at: [x, y, z] } of FLOODS) glint(lights, [x, y, z - 0.1], [x, y, z + 0.1], 0xe2e9ff, 60);
  lights.place(b, [0, 0, 0]);
  floorPlan(b, {
    name: FLOOR, outline: NAVE, levels: [0, DAIS], base: 'slate', upper: 3, under: 'tread',
    colors: { slate: 0x22252d, epoxy: 0x22252d, tread: 0x32353e, rubber: 0x24262c },
    zones: [
      ...[-1, 1].map((s) => ({ finish: 'epoxy' as const, shape: { rect: (s < 0 ? [-8, -21, -EDGE, 1] : [EDGE, -21, 8, 1]) as [number, number, number, number] }, why: 'The daises: sealed resin, so that spilt coolant can be swept off it' })),
      { finish: 'epoxy', shape: { rect: [-8, HEAD, 8, 1] }, why: 'The head dais' },
      { finish: 'tread', shape: { rect: [-1.5, -22.6, 1.5, -4.4] }, why: 'Plate either side of the grating, where the pod sledge runs' },
      { finish: 'rubber', shape: { rect: [2.3, -14.6, 4.0, -11.4] }, why: 'Standing at the bench' },
      { finish: 'tread', shape: { rect: [-1.8, -24.6, 1.8, -22.6] }, why: 'The way out' },
    ],
    traffic: [{ path: [[2.4, -5], [2.4, -21], [0, -23.6]], width: 1.5 }, { path: [[-2.4, -5], [-2.4, -21], [0, -23.6]], width: 1.5 }, { path: [[0, -4.6], [2.4, -6.4]], width: 1.4 }, { path: [[0, -4.6], [-2.4, -6.4]], width: 1.4 }],
    wet: { film: 0.45, rough: 0.21, sky: 0x8d99c0 }, finish: (m) => { tiled(bounce().apply(m, '0.7')); },
  });
  const slab = (o: Outline, y: number, depth: number, holes: Outline[] = []) => b.geo(FLOOR, slabGeometry(o, y, depth, holes), { castShadow: false });
  slab([[-EDGE + STEP, HEAD - 0.5], [EDGE - STEP, HEAD - 0.5], [EDGE - STEP, -21], [8, -21], [5, -24.2], [-5, -24.2], [-8, -21], [-EDGE + STEP, -21]], 0, 0.3, [rect(-SLOT.x, SLOT.z0, SLOT.x, SLOT.z1)]);
  slab([[-8, -1], [-6, 1], [6, 1], [8, -1], [8, -21], [EDGE, -21], [EDGE, HEAD], [-EDGE, HEAD], [-EDGE, -21], [-8, -21]], DAIS, 0.4);
  // One step down, all round the inside of the horseshoe.
  slab([[-EDGE, -21], [-EDGE, HEAD], [EDGE, HEAD], [EDGE, -21], [EDGE - STEP, -21], [EDGE - STEP, HEAD - 0.5], [-EDGE + STEP, HEAD - 0.5], [-EDGE + STEP, -21]], DAIS / 2, 0.2);
  edges(b);
  slot(b);
  lowerDecks(b);
}

/** Bright nosings with worn hazard tape behind them, dark risers, and a small white lamp let into them every few metres. */
function edges(b: LevelBuilder) {
  const p = new Part(), nose: [number, number][] = [[-0.035, -0.012], [-0.035, 0.01], [-0.028, 0.016], [0.03, 0.006], [0.03, -0.012]];
  for (const [y, in0, z0] of [[DAIS, 0, HEAD], [DAIS / 2, STEP, HEAD - 0.5]] as const) {
    const x = EDGE - in0, line: V3[] = [[-x, y, -21], [-x, y, z0], [x, y, z0], [x, y, -21]];
    // (its face looks into the nave; "up" on the section is up)
    p.add('stainless', molding(line, [[1, 0, 0], [0.7, 0, -0.7], [-0.7, 0, -0.7], [-1, 0, 0]], nose), {});
    const tape = (a: V3, along: 'x' | 'z', n: number, side: number) => { for (let i = 0; i < n; i++) p.decal({ kind: 'hazard', w: 1, h: 0.1, color: 0xe0a81f }, a[0] + (along === 'x' ? i + 0.5 : 0), y + 0.004, a[2] - (along === 'z' ? i + 0.5 : 0), along === 'z' ? side * Math.PI / 2 : 0, -Math.PI / 2); };
    tape([-x + 0.2, y, z0 + 0.09], 'x', Math.floor(2 * x - 0.4), 0);
    for (const s of [-1, 1]) tape([s * (x + 0.09), y, z0 - 0.3], 'z', Math.floor(20.6 + z0), s);
  }
  for (const s of [-1, 1]) for (let z = -4.8; z > -20.8; z -= 2.5) {
    const x = s * (EDGE + 0.005);
    p.add('steelDark', box(0.02, 0.07, 0.34, 0.004).translate(x, DAIS * 0.72, z), {}); p.lens(box(0.012, 0.022, 0.24, 0.002).translate(x - s * 0.012, DAIS * 0.72, z), WHITE, 1.1);
    p.wash(WHITE, 0.1, 1.1, 0.5, x - s * 0.24, DAIS / 2 + 0.012, z, Math.PI / 2, -Math.PI / 2);
  }
  for (const s of [-1, 1]) p.add('plum', box(3.65, 0.2, 0.04, 0.008).translate(s * 6.2, 0.22, -21.02), {});
  p.place(b, [0, 0, 0]);
}

/** The slot down the nave: a lit pearl frame, bar grating, and the mains that lie on bearers below it. */
function slot(b: LevelBuilder) {
  const { x, z0, z1 } = SLOT, L = z1 - z0, m = (z0 + z1) / 2, p = new Part();
  p.add('steelDark', molding([[-x, 0, z0], [-x, 0, z1], [x, 0, z1], [x, 0, z0]], [0, 1, 0], [[-0.05, -0.1], [-0.05, -0.004], [-0.044, 0.004], [0.1, 0.004], [0.106, -0.004], [0.106, -0.02]], { closed: true }), {});
  for (const s of [-1, 1]) {
    p.add('ink', box(0.05, 0.7, L, 0.004, { open: ['+y', '-y', '+z', '-z', s > 0 ? '+x' : '-x'] }).translate(s * (x + 0.02), -0.4, m), {});
    p.lens(box(0.01, 0.02, L - 0.3, 0.002).translate(s * (x - 0.008), -0.2, m), 0xa9bcff, 0.7);
  }
  // Bearing bars run the way you walk, so that you see down between them; every metre a deeper one carries them.
  const pitch = 0.06, n = Math.floor((2 * x - 0.06) / pitch);
  for (const z of [z0 - 0.02, z1 + 0.02]) p.add('ink', box(2 * x + 0.1, 0.6, 0.05, 0.004).translate(0, -0.35, z), {});
  for (let i = 0; i <= n; i++) p.add('aluminiumDark', box(0.011, 0.035, L, 0, { open: ['-y', '+z', '-z'] }).translate(-x + 0.035 + i * pitch, -0.0175, m), { shadow: false });
  for (let z = z0 + 0.05; z < z1; z += 0.15) p.add('aluminiumDark', box(2 * x, 0.01, 0.012, 0, { open: ['-y', '+x', '-x'] }).translate(0, -0.006, z), { shadow: false });
  for (let z = z0 + 1; z < z1 - 0.5; z += 2) { p.add('steelDark', box(2 * x, 0.09, 0.05, 0.004).translate(0, -0.075, z), {}); for (const s of [-1, 1]) p.add('stainless', hexBolt(0.014).rotateX(-Math.PI / 2).translate(s * (x + 0.05), 0.003, z), {}); }
  coolantMain(p, [[-0.72, -0.5, z0 + 0.1], [-0.72, -0.5, z1 - 0.1]], 0.11, { bellows: [5, 12], brackets: [], every: 1.75 });
  coolantMain(p, [[0.74, -0.5, z0 + 0.1], [0.74, -0.5, z1 - 0.1]], 0.085, { bellows: [8.4], every: 1.75 });
  goldLine(p, [[0.52, -0.52, z0 + 0.1], [0.52, -0.52, z1 - 0.1]], 0.03, { every: 2.4 });
  for (let z = z0 + 1.5; z < z1; z += 3.5) p.add('steelDark', box(2 * x, 0.08, 0.1, 0.008).translate(0, -0.66, z), {});
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

/** Below the grating bay 2 goes on down: five decks of pods, looking up and in across a well. They stand in every other
 * place, no two decks alike, on open rails: closed ranks would let the first deck hide the four under it. */
export const DECKS = { y: [-3.1, -5.65, -8.2, -10.75, -13.3], x: [2.75, 2.35, 2.05, 1.8, 1.65], shift: [0, 2, 1, 3, 0.5], from: -5, to: -22 };
/** What they stand on: two rails to a file, brackets back to dark walls, and a line of light along each deck. */
function lowerDecks(b: LevelBuilder) {
  const p = new Part(), { y, x, from, to } = DECKS, L = from - to, zc = (from + to) / 2, wall = 5.6, deep = y.at(-1)! - 2.4;
  y.forEach((floor, k) => { for (const s of [-1, 1]) {
    for (const [at, w] of [[-0.85, 0.1], [1.75, 0.14]] as const) p.add('steelDark', box(w, 0.16, L, 0.015).translate(s * (x[k]! + at), floor - 0.085, zc));
    for (let z = from - 1.2; z > to; z -= 4) p.add('steelDark', box(wall - x[k]! + 0.85, 0.12, 0.12, 0, { open: ['+x', '-x'] }).translate(s * (wall + x[k]! - 0.85) / 2, floor - 0.23, z));
    p.lens(box(0.03, 0.05, L - 0.4, 0.005).translate(s * (wall - 0.13), floor + 0.5, zc), 0x9fc8ff, 1.5);
  } });
  for (const s of [-1, 1]) p.add('ink', box(0.2, -deep - 0.5, L, 0, { open: ['-z', '+z', '+y', '-y', s > 0 ? '+x' : '-x'] }).translate(s * wall, (deep - 0.5) / 2, zc));
  for (const at of [to, from]) p.add('ink', box(wall * 2, -deep - 0.5, 0.2, 0, { open: ['+y', '-y', '+x', '-x'] }) /* (the corridor's pit sees the back) */.translate(0, (deep - 0.5) / 2, at));
  p.add('black', box(wall * 2, 0.2, L, 0, { open: ['-y', '+x', '-x', '+z', '-z'] }).translate(0, deep - 0.1, zc));
  p.place(b, [0, 0, 0]);
}
