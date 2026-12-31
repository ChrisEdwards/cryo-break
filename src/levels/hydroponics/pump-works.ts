// Everything in the Pump Hall that is walked on, held on to, or carries something: decks and kerbs, the two ways down
// from the header, the ring main overhead, the surge vessel, the priming set, the crane and the lanterns.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import type { FoliagePlanting } from '../../render/foliage';
import { AMBER, bulkhead, growStrip, JADE, lantern, mount, ROSE } from '../kit/fixtures';
import { deck, floorPlan } from '../kit/floor';
import { fringe, rime, skirt } from '../kit/ice';
import { boltRing, cabinet, controlBox, fanUnit, lyingTank, nameplate, pumpSet, skid, vessel } from '../kit/machines';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { glint } from '../kit/glints';
import { hexBolt } from '../kit/panels';
import { cableTray, flange, pipe, support, valve, wallGland } from '../kit/pipes';
import { runs, WALL_FACE } from '../kit/run';
import { barX, box, Faces, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { edge, rail, ramp, stairs, type RailOptions } from '../kit/stairs';
import { LAKE } from './pump-ice';
import {
  EAST_PUMP_RAMP, RAMP_SIDE, RAMP_WIDTH, EAST_SHELF_RAMP, NORTH_STAIR, PUMP_FLOOR, PUMP_ISLAND, PUMP_PLAN, SHELF_FLOOR, VALVE, WEST_SHELF_RAMP,
} from './pump-layout';
import { inward, mitre } from './pump-architecture';
import { TENDING_DECK } from './tower-layout';
import { RING } from '../../render/materials/ring';

export const PUMP_DECK = 'pump-hall-deck';
const Y = PUMP_FLOOR, TAU = Math.PI * 2;

/** What stops you at a rail: bodies can jump it, shots pass between the bars. */
export function guard(b: LevelBuilder, a: V3, c: V3, height = 1.05) {
  b.physics.addRail(new THREE.Vector3(...a), new THREE.Vector3(...c), height);
}
/** A kit rail and its collider. */
export function guarded(b: LevelBuilder, points: V3[], o: RailOptions = {}) {
  rail(b, points, o);
  for (let i = 1; i < points.length; i++) guard(b, points[i - 1]!, points[i]!, o.height ?? 1.05);
}

/** Bolted plate laid flat round a loop: `width` metres outside it, standing `up` proud. */
function curb(p: Part, loop: Outline, width: number, y: number, o: { up?: number; paint?: Paint; bolts?: number; frost?: number; inward?: boolean } = {}) {
  const f = new Faces(), n = loop.length, up = o.up ?? 0.006, area = loop.reduce((s, [x, z], i) => { const [a, c] = loop[(i + 1) % n]!; return s + x * c - a * z; }, 0), side = (area > 0 ? 1 : -1) * (o.inward ? -1 : 1);
  const normal = (i: number): V2 => { const a = loop[(i + n - 1) % n]!, c = loop[(i + 1) % n]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l * side, -(c[0] - a[0]) / l * side]; };
  let run = 0;
  for (let i = 0; i < n; i++) {
    const a = loop[i]!, c = loop[(i + 1) % n]!, na = normal(i), nc = normal((i + 1) % n), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const at = (q: readonly [number, number], m: V2, d: number, h: number): V3 => [q[0] + m[0] * d, y + h, q[1] + m[1] * d];
    const v = (q: readonly [number, number], m: V2, d: number, h: number, u: number, nn: V3, wear = 0) => ({ p: at(q, m, d, h), n: nn, uv: [run + u, d] as V2, wear });
    const flat: V3 = [0, 1, 0], quad = (d0: number, h0: number, d1: number, h1: number, tilt: number, wear: number) => {
      const ma: V3 = tilt ? [na[0] * tilt, 1, na[1] * tilt] : flat, mc: V3 = tilt ? [nc[0] * tilt, 1, nc[1] * tilt] : flat;
      const A = v(a, na, d0, h0, 0, ma, wear), B = v(c, nc, d0, h0, L, mc, wear), C = v(c, nc, d1, h1, L, mc, wear), D = v(a, na, d1, h1, 0, ma, wear);
      const e1 = [B.p[0] - A.p[0], B.p[2] - A.p[2]], e2 = [D.p[0] - A.p[0], D.p[2] - A.p[2]];
      if (e1[1]! * e2[0]! - e1[0]! * e2[1]! > 0) f.quad(A, B, C, D); else f.quad(A, D, C, B);
    };
    quad(0, -0.05, 0.012, up, -1, 1); quad(0.012, up, width - 0.012, up, 0, 0); quad(width - 0.012, up, width, -0.004, 1, 1);
    if (o.bolts) for (let s = o.bolts * 0.5; s < L; s += o.bolts) { const k = s / L, x = a[0] + (c[0] - a[0]) * k + (na[0] + (nc[0] - na[0]) * k) * width * 0.5, z = a[1] + (c[1] - a[1]) * k + (na[1] + (nc[1] - na[1]) * k) * width * 0.5; p.add('stainless', hexBolt(0.02, 0.012).rotateX(-Math.PI / 2).translate(x, y + up, z), { frost: 0.2, shadow: false }); }
    run += L;
  }
  p.add(o.paint ?? 'stainless', f.build(), { frost: o.frost ?? 0.3, shadow: false });
}

const HOLES: Outline[] = [[[153.9, -61], [158.1, -61], [158.1, -52], [153.9, -52]], [[168, -47.6], [178, -47.6], [178, -43.4], [168, -43.4]]];
// Continue the grating out to the full width of the ramp. The slab, fascia and guards share this seam.
function rampHead(offset: number): Outline[number] {
  const [x, , z] = EAST_PUMP_RAMP[1];
  return [x + RAMP_SIDE[0] * offset, z + RAMP_SIDE[1] * offset];
}
const east = rampHead(RAMP_WIDTH / 2), west = rampHead(-RAMP_WIDTH / 2);
const cabinetEnd: Outline[number] = [177.7, east[1]];
export const DECK: Outline = [[162.5, -100], [181, -100], [186.3, -93.5], east, west, cabinetEnd, [162.5, -93.5]];

export function pumpFloors(b: LevelBuilder, shelf: Outline) {
  const dist = (x: number, z: number, line: Outline) => { let d = 1e9; line.forEach((a, i) => { const c = line[(i + 1) % line.length]!, dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); }); return d; };
  floorPlan(b, {
    name: PUMP_DECK, outline: PUMP_PLAN, levels: [Y, TENDING_DECK, SHELF_FLOOR], base: 'grating', upper: SHELF_FLOOR - 1,
    wet: { film: 0.8, rough: 0.2, split: Y - 0.4 },
    zones: [
      { finish: 'tread', shape: { path: [[155.5, -84], [155.6, -66], [150.6, -53], [156.6, -49.2], [163.6, -48.4], [166.4, -41.4]], width: 2.2 }, why: 'The round: plate down the west side for the trolley' },
      { finish: 'tread', shape: { path: [[190, -73], [191.8, -57], [185, -46]], width: 1.6 }, why: 'Behind the pumps, between the ports' },
      { finish: 'epoxy', shape: { band: [0, 0.75] }, why: 'Coated gutter along the walls' },
      { finish: 'tread', shape: { rect: [167.1, -81.4, 171.9, -79.6] }, why: 'Foot of the stair' },
      { finish: 'rubber', shape: { rect: [167.6, -99.8, 172.4, -97.9] }, why: 'Mat inside the header door' },
      { finish: 'rubber', shape: { disc: [VALVE[0], VALVE[2] - 1.3, 1.25] }, why: 'Where you stand to turn the wheel' },
    ],
    stencils: [
      { text: 'P-3', at: [182.6, -50.4], size: [1.6, 0.8], up: [0, -1] }, { text: 'SUPPLY', at: [VALVE[0], -70.6], size: [1.6, 0.3], up: [0, 1] },
    ],
    traffic: [{ path: [[169.7, -99], [169.7, -94]], width: 1.4 }, { path: [[155.5, -84], [155.6, -66], [150.6, -53]], width: 1.0 }],
    // Ice crept out over the grating from the basin, and lies white in the bars.
    stain: (x, z, n) => Math.max(0, 1 - dist(x, z, LAKE) / (0.6 + n * 1.5)) * 0.9 * n,
  });
  deck(b, PUMP_DECK, PUMP_PLAN, Y, 0.37, [LAKE, ...HOLES]);
  deck(b, PUMP_DECK, PUMP_ISLAND, Y, 0.42);
  deck(b, PUMP_DECK, DECK, TENDING_DECK, 0.12);
  deck(b, PUMP_DECK, shelf, SHELF_FLOOR, 0.4);
  const p = new Part();
  curb(p, LAKE, 0.34, Y, { bolts: 0.85, frost: 0.35 });
  curb(p, PUMP_ISLAND, 0.3, Y, { bolts: 0.55, frost: 0.4, inward: true, paint: 'galv' });
  p.place(b, [0, 0, 0]);

  // The landing's own steel: joists under open grating, a fascia hung with ice.
  const q = new Part(), yd = TENDING_DECK;
  for (let x = 163.6; x < 185; x += 2.1) q.add('steel', box(0.12, 0.3, 6.3, 0.008).translate(x, yd - 0.28, -96.8), { slide: true, frost: 0.25 });
  q.mergeAt(bulkhead({ color: AMBER, strength: 3, frost: 0.2 }, 0.16), mount([172.4, yd - 0.55, -96.8], [0, -1, 0], [1, 0, 0]));
  for (const z of [-94, -96.8, -99.6]) q.add('steel', box(z < -99 ? 18.4 : z < -96 ? 20.5 : 23, 0.12, 0.16, 0.008).translate(z < -99 ? 171.8 : z < -96 ? 172.8 : 174, yd - 0.49, z), { slide: true, frost: 0.25 });
  q.place(b, [0, 0, 0]);
  const lip = ([x, z]: V2): V3 => [x, yd, z];
  const trim = { fascia: 0.52, icicles: 0.55, frost: 0.4 };
  edge(b, [186.2, yd, -93.5], lip(east), trim);
  edge(b, lip(east), lip(west), { fascia: 0.52, frost: 0.4 });
  edge(b, lip(west), lip(cabinetEnd), trim);
  edge(b, lip(cabinetEnd), [162.5, yd, -93.5], trim);
  edge(b, [162.5, yd, -93.5], [162.5, yd, -99.8], { fascia: 0.52, icicles: 0.4, frost: 0.4 });
}

/** Two ways down from the header, and their hands. */
export function pumpStairs(b: LevelBuilder) {
  const ice = { frost: 0.62 }, lit = { lanterns: { every: 3, glow: { strength: 2.8, wash: [0.9, 0.5] as [number, number] } } };
  stairs(b, ...NORTH_STAIR, 4.8, { icicles: true, frost: 0.4, tread: 'galv' });
  ramp(b, ...EAST_PUMP_RAMP, RAMP_WIDTH, { deck: PUMP_DECK, frost: 0.3 });
  const [[sx, sy, sz], [, hy, hz]] = NORTH_STAIR, half = 2.4;
  for (const s of [-1, 1] as const) {
    const x = sx + s * (half - 0.05);
    guarded(b, [[x, sy + 0.12, sz - 0.35], [x, hy + 0.04, hz + 0.05]], { ...ice, ...lit, lanterns: { ...lit.lanterns, side: -s as 1 | -1 } });
    // Closed in with sheet below, where the headroom runs out.
    const p = new Part(), run = sz - hz, cut: V2[] = [[0.2, 0], [run * 0.42, 0], [run * 0.42, (hy - sy) * 0.42 - 0.3], [0.2, 0.02]];
    p.add('sageDark', plate(cut, 0.03, { back: true, c: 0.006 }).translate(0, 0, 0.015), { slide: true, frost: 0.3 });
    for (let k = 1; k < 4; k++) { const at = 0.2 + (run * 0.42 - 0.2) * k / 4, h = at / run * (hy - sy) - 0.32; if (h > 0.1) p.add('aluminiumDark', box(0.06, h, 0.05, 0.006, { open: ['-y'] }).translate(at, h / 2, 0), { frost: 0.3 }); }
    skirt(p, 0.3, run * 0.42, 0, 0.02 * s, { height: 0.12, reach: 0.25 * s, seed: 3 + s });
    p.place(b, [sx + s * (half - 0.12), sy, sz], Math.PI / 2);
  }
  // Far end wall of the void under the stair.
  b.geo; const back = new Part(), at = 0.42, h = (hy - sy) * at - 0.3;
  back.add('sageDark', box(4.5, h, 0.04, 0.01, { border: 0.2 }).translate(0, h / 2, 0), { slide: true, frost: 0.3 });
  back.merge(controlBox(0.4, 0.5, 0.18, { lamp: JADE, text: 'STAIR LTG' }), 1.2, 1.1, -0.02, Math.PI);
  back.place(b, [sx, sy, sz + (hz - sz) * at]);

  const [[ex, ey, ez], [fx, fy, fz]] = EAST_PUMP_RAMP;
  for (const s of [-1, 1] as const) {
    const offset = s * (RAMP_WIDTH / 2 - 0.08);
    const [x, z] = rampHead(offset);
    const foot: V3 = [x + (ex - fx) * 0.97, ey + (fy - ey) * 0.03, z + (ez - fz) * 0.97];
    // Keep the outside post's base plate on the grating as the rail turns.
    const corner: V3 = s > 0 ? [x, fy, east[1] - 0.08] : [x, fy, z];
    const end: V3 = s > 0 ? [185.9, fy, corner[2]] : [cabinetEnd[0] + 0.08, fy, cabinetEnd[1]];
    guarded(b, [foot, corner, end], { ...ice, ...lit, lanterns: { ...lit.lanterns, side: s } });
  }
  // The landing's open edges. The lockers guard the stretch between the stair and the ramp.
  const d = TENDING_DECK;
  guarded(b, [[162.56, d, -99.6], [162.56, d, -93.7]], { ...ice, ice: 0.18, toe: true, lanterns: { every: 3, side: -1, glow: { strength: 2.8 } } });
  const row = new Part();
  for (let i = 0; i < 4; i++) row.merge(cabinet(1.38, 0.92, 0.46, { title: ['VALVE DRIVE', 'PUMP P-1', 'PUMP P-2', 'PUMP P-3'][i], doors: 2, seed: i + 2, frost: 0.35, lamps: i % 2 ? [0x9fe8b8] : [0xffc070, 0x9fe8b8], paint: i === 0 ? 'white' : 'sageLight' }), -2.1 + i * 1.4, 0, 0);
  rime(row, [-2.8, 0.95, 0.2], [2.8, 0.95, 0.2], { r: 0.05, seed: 6 });
  row.place(b, [174.9, d, -93.52], Math.PI);

  // Down to the shelf: a ramp in each hole, its three open sides railed.
  for (const [a, c] of [WEST_SHELF_RAMP, EAST_SHELF_RAMP]) ramp(b, a, c, 4.2, { deck: PUMP_DECK, frost: 0.3 });
  const y = PUMP_FLOOR, glow = { every: 3, glow: { strength: 2.8 } };
  guarded(b, [[153.86, y, -60.9], [153.86, y, -51.96], [158.14, y, -51.96], [158.14, y, -60.9]], { ...ice, toe: true, lanterns: { ...glow, side: -1 } });
  guarded(b, [[176.6, y, -47.64], [167.96, y, -47.64], [167.96, y, -43.36], [177.9, y, -43.36]], { ...ice, toe: true, lanterns: { ...glow, side: 1 } });
}

/** The ring main: a white 1.1 m pipe on brackets under the coves, taking each pump's delivery, and what runs with it. */
export function pumpMains(b: LevelBuilder) {
  const p = new Part(), y = Y + 12.6;
  // Out of the wall over the landing and back into it in the south, each square to its wall and between two ring frames.
  const wall = (edge: number, s: number, off: number): V3 => { const a = PUMP_PLAN[edge]!, c = PUMP_PLAN[edge + 1]!, n = inward(edge), L = Math.hypot(c[0] - a[0], c[1] - a[1]); return [a[0] + (c[0] - a[0]) * s / L + n[0] * off, y, a[1] + (c[1] - a[1]) * s / L + n[1] * off]; };
  const DROP = 1.3, END = 1.9, reach = 2.2, tee = wall(5, 11.5, DROP - 0.14);
  for (const [edge, s] of [[5, 2.3], [9, END]] as const) { const n = inward(edge); wallGland(p, wall(edge, s, 0.075), [n[0], 0, n[1]], 0.55, { frost: 0.35, plate: 0.92 }); }
  const line = pipe(p, [wall(5, 2.3, -0.1), wall(5, 2.3, DROP), wall(5, 16.6, DROP), [192, y, -79], [193.3, y, -62], [188.06, y, -49.5], [185.6, y, -46.2], wall(9, END, reach), wall(9, END, -0.1)], 0.55, { paint: 'pvcWhite', joint: 'castTeal', flange: 6.2, sweep: 2.2, seg: 28, band: 'teal', frost: 0.3, caps: false, label: { text: 'RING MAIN', every: 9, out: [-1, 0, 0] } });
  for (const [a, c] of line.straights(1.5)) for (let s = a + 0.8; s < c - 0.4; s += 4.1) support(p, line.station(s), 0.55, { kind: 'hang', reach: 4.4, frost: 0.3 });
  for (const [a, c] of line.straights(2)) { const u = line.station(a + 0.2), v = line.station(c - 0.2); fringe(p, [u.at[0], u.at[1] - 0.55, u.at[2]], [v.at[0], v.at[1] - 0.55, v.at[2]], { max: 0.8, cover: 0.34, density: 4, seed: a }); rime(p, [u.at[0], u.at[1] + 0.54, u.at[2]], [v.at[0], v.at[1] + 0.54, v.at[2]], { r: 0.09, seed: a }); }
  // Pump 1 is too far out to stand under it: its delivery crosses over the landing.
  const over = pipe(p, [[177.86, Y + 10.7, -87.1], [177.86, y, -87.1], tee], 0.34, { paint: 'pvcTeal', joint: 'castGrey', sweep: 1.5, flange: 3.4, seg: 24, frost: 0.25, ice: 0.4 });
  valve(p, over.station(6.2), 0.34, { up: [0, 1, 0], frost: 0.3, tag: 'V-11' });
  // It goes into the side of the main through a welded saddle, a few centimetres past the middle.
  const joint = over.station(over.length - 0.02), back = (d: number): V3 => joint.at.map((v, i) => v - joint.dir[i]! * d) as V3;
  p.add('castTeal', tube([back(1.02), back(0.86), back(0.72), back(0.5)], (t) => 0.36 + 0.17 * t * t, 28, { swap: true }), { slide: true, frost: 0.4 });
  flange(p, { at: back(1.06), dir: joint.dir }, 0.34, { paint: 'castGrey', frost: 0.35 });
  // Tees where the others join.
  for (const [x, z] of [[192, -79.9], [188.06, -51]] as const) p.add('castTeal', turn([[0.36, -1.0], [0.5, -0.98], [0.5, -0.9], [0.38, -0.86], [0.4, -0.5], [0.52, -0.2]], 28).translate(x, y, z), { slide: true, frost: 0.4 });

  p.place(b, [0, 0, 0]);

  // Pipes at the top of the first storey, round every wall but the one with the landing against it. They follow the corners,
  // and at the landing go through the wall together.
  const h = Y + 4.05, set: [number, number, number, Paint][] = [[h, 0.36, 0.15, 'pvcTeal'], [h + 0.42, 0.34, 0.1, 'pvcWhite'], [h - 0.34, 0.3, 0.045, 'copper'], [h - 0.46, 0.3, 0.035, 'pvcGrey']];
  const SHORT = 0.3, THROUGH = 0.95, n = PUMP_PLAN.length, landing = 4;
  for (const run of runs(PUMP_PLAN)) {
    if (run.edge === landing) continue;
    const q = new Part(), L = run.length, seed = run.edge * 5;
    // Which end of this run meets the landing's wall: x runs along the wall either way round.
    const near = (x: number) => Math.min(...[PUMP_PLAN[landing]!, PUMP_PLAN[landing + 1]!].map(([cx, cz]) => { const [wx, , wz] = run.at(x, 0, 0); return Math.hypot(wx - cx, wz - cz); })) < 0.5;
    const ends = [near(0), near(L)] as const, x0 = ends[0] ? THROUGH : SHORT, x1 = L - (ends[1] ? THROUGH : SHORT);
    for (const [yy, z, r, paint] of set) if (L > 3) {
      const l = pipe(q, [...(ends[0] ? [[x0, yy, -0.05] as V3] : []), [x0, yy, z], [x1, yy, z], ...(ends[1] ? [[x1, yy, -0.05] as V3] : [])], r, { paint, sweep: 1.8, caps: false, flange: r > 0.12 ? 9 : 0, seg: r > 0.08 ? 14 : 7, frost: 0.3, seed: seed + r, label: r > 0.12 ? { text: 'SUPPLY', every: 9 } : undefined });
      if (r > 0.12) for (let k = 0; k < L / 7; k++) { const u = l.station(L * pick(0.1, 0.85, seed, k, 7)); fringe(q, [u.at[0], u.at[1] - r, u.at[2]], [u.at[0] + 1.1, u.at[1] - r, u.at[2]], { max: 0.4, cover: 0.9, density: 9, seed: seed + k }); }
    }
    // One bolted plate takes all four through the wall.
    ends.forEach((through, k) => {
      if (!through) return;
      const x = k ? x1 : x0, face = 0.062, lo = h - 0.62, hi = h + 0.64;
      q.add('galv', box(0.56, hi - lo, 0.02, 0.006, { open: ['-z'] }).translate(x, (lo + hi) / 2, face), { slide: true, frost: 0.3 });
      for (const sx of [-1, 1]) for (let t = lo + 0.07; t < hi; t += 0.28) q.add('stainless', hexBolt(0.014).translate(x + sx * 0.235, t, face + 0.01), { frost: 0.3, shadow: false });
      for (const [yy, , r] of set) wallGland(q, [x, yy, face + 0.008], [0, 0, 1], r, { frost: 0.3, plate: r * 1.2 + (r > 0.08 ? 0.05 : 0.014) });
    });
    for (let x = 1.123; x < L - 0.6; x += 2.05) { if (x < x0 + 0.35 || x > x1 - 0.35) continue; q.add('galv', box(0.05, 1.15, 0.05, 0.006).translate(x, h - 0.05, 0.2), { frost: 0.3 }); for (const [yy, z, r] of set) q.add('galv', box(0.06, 0.035, z + r - 0.1, 0.004).translate(x, yy - r - 0.02, (z + r + 0.1) / 2), { frost: 0.35, shadow: false }); }
    // One riser a wall drops to a valve at chest height.
    if (L > 9) { const x = L * pick(0.3, 0.7, seed, 2); const l = pipe(q, [[x, h, 0.36], [x, Y + 0.12, 0.36]], 0.09, { paint: 'pvcTeal', flange: 1.9, seg: 14, frost: 0.35 }); valve(q, l.station(2.7), 0.09, { up: [0, 0, 1], frost: 0.3, tag: run.edge % 4 ? undefined : `V-${20 + run.edge}` }); q.merge(new Part().add('castGrey', box(0.32, 0.12, 0.3, 0.012, { open: ['-y'] }).translate(0, 0.06, 0), { frost: 0.5 }), x, Y, 0.36); }
    q.place(b, run.matrix);
  }
  // The elbows: a fitted piece in every corner, from the end of one wall's pipes to the start of the next.
  for (let i = 0; i < n; i++) {
    if (i === landing || i === landing + 1) continue;
    const q = new Part(), corner = PUMP_PLAN[i]!, before = PUMP_PLAN[(i + n - 1) % n]!, after = PUMP_PLAN[(i + 1) % n]!, m = mitre(i);
    const end = (to: Outline[number], edge: number, d: number, yy: number): V3 => { const l = Math.hypot(to[0] - corner[0], to[1] - corner[1]), k = inward(edge); return [corner[0] + (to[0] - corner[0]) / l * SHORT + k[0] * d, yy, corner[1] + (to[1] - corner[1]) / l * SHORT + k[1] * d]; };
    for (const [yy, z, r, paint] of set) {
      const d = z + WALL_FACE, a = end(before, (i + n - 1) % n, d, yy), c = end(after, i, d, yy);
      const l = pipe(q, [a, [corner[0] + m[0] * d, yy, corner[1] + m[1] * d], c], r, { paint, sweep: 4, flange: 0, seg: r > 0.08 ? 14 : 7, frost: 0.3, caps: false });
      if (r > 0.12) for (const s of [0.004, l.length - 0.004]) flange(q, l.station(s), r, { paint: 'castTeal', frost: 0.4, lite: true });
    }
    q.place(b, [0, 0, 0]);
  }
}

/** Fourteen tonnes of surge: the one pale thing on the east side that isn't a pump. */
export function surgeVessel(b: LevelBuilder, x: number, z: number, h: number) {
  const p = new Part(), r = 2.12;
  p.merge(vessel(r, h - 0.2, { paint: 'cream', base: 0.7, sight: 0.62, manway: false, ice: 0.6, frost: 0.24, seed: 3, plate: ['SURGE VESSEL 1', ['14 000 l   900 kPa', 'HALCYON 2041']] }));
  // Two gauge glasses taller than you, still lit from inside: guarded columns on bolted blocks.
  for (const [a, y0, L, fill] of [[-0.55, 2.0, 3.6, 0.5], [0.62, 6.4, 3.6, 0.82]] as const) {
    const q = new Part();
    for (const y of [0, L]) { q.add('castTeal', box(0.52, 0.42, 0.34, 0.03).translate(0, y, 0.17), { slide: true, frost: 0.35 }); for (const sx of [-1, 1]) for (const sy of [-1, 1]) q.add('stainless', hexBolt(0.026).translate(sx * 0.19, y + sy * 0.14, 0.34), { frost: 0.3 }); }
    q.lens(turn([[0.105, 0.2], [0.105, L * fill], [0, L * fill + 0.01]], 20), 0xa9f2cb, 2.6);
    q.ice(turn([[0.125, 0.2], [0.125, L - 0.2]], 20, { soft: true }), 0.5);
    for (const x of [-0.19, 0.19]) q.add('stainless', box(0.05, L - 0.3, 0.09, 0.008).translate(x, L / 2, 0.2), { slide: true, frost: 0.3 });
    for (let k = 1; k < 5; k++) q.add('stainless', box(0.42, 0.03, 0.04, 0.006).translate(0, L * k / 5, 0.335), { frost: 0.3 });
    q.wash(0x9ff0c4, 0.5, 2.2, L * 1.35, 0, L * 0.45, 0.012);
    glint(q, [0, 0.2, 0.2], [0, L * fill, 0.2], 0xa9f2cb, 6);
    p.merge(q, Math.sin(a) * (r - 0.08), y0, Math.cos(a) * (r - 0.08), a);
  }
  // Girth flange below the dome, and ribs that carry it.
  p.add('cream', turn([[r, 0], [r + 0.2, 0.02], [r + 0.2, 0.1], [r + 0.02, 0.1], [r + 0.02, 0.12], [r + 0.2, 0.12], [r + 0.2, 0.2], [r, 0.24]], 48).translate(0, h - 2.6, 0), { slide: true, frost: 0.5 });
  boltRing(p, r + 0.13, h - 2.39, 36, 0.034, 0.4);
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU, q = new Part(); q.add('cream', plate([[0, 0], [0.18, 0], [0, -0.42]], 0.04, { back: true }).rotateY(-Math.PI / 2).translate(0.02, 0, 0), { frost: 0.3 }); p.merge(q, Math.sin(a) * r, h - 2.6, Math.cos(a) * r, a); }
  // Its line comes off the top, over, and down to the main behind it.
  pipe(p, [[0, h - 0.5, 0], [0, h + 0.9, 0], [0, h + 0.9, -2.0], [0, 12.7, -2.0]], 0.34, { paint: 'pvcTeal', joint: 'castGrey', sweep: 1.7, flange: 0, frost: 0.4, seg: 24 });
  pipe(p, [[-1.0, 0.9, r * 0.8], [-1.0, 0.9, r + 0.36], [-1.0, 0.1, r + 0.36]], 0.16, { paint: 'pvcTeal', sweep: 1.4, seg: 16, frost: 0.4 });
  for (let i = 0; i < 3; i++) p.add('castWhite', turn([[r + 0.004, 0], [r + 0.05, 0.02], [r + 0.05, 0.1], [r + 0.004, 0.12]], 40).translate(0, 2.6 + i * 3.1, 0), { slide: true, frost: 0.3 });
  p.decal({ kind: 'stencil', text: 'SV-1', size: 0.7, color: 0x33443f, worn: 0.3 }, 0, 5.1, r + 0.01);
  p.place(b, [x, Y, z], -Math.PI / 2 + 0.35);
}

/** The priming set by the north-west port: a chiller block, a lying tank and a small pump on one skid. */
export function primingSet(b: LevelBuilder, x: number, z: number) {
  const p = skid(3.1, 3.1, 0.26);
  p.merge(coolerBlock(2.7, 1.9, 1.0, 0.26), 0, 0.26, 0.92);
  p.merge(lyingTank(0.5, 2.5, { frost: 0.4, clearance: 0.12 }), 0, 0.26, -0.85);
  const { part, discharge } = pumpSet(0.26, 1.5, { ice: 0.16, plate: ['PRIMING 2', ['7 kW  1480 RPM', 'HEAVY WORKS']], box: 0.5 });
  pipe(part, [discharge, [discharge[0] + 0.4, discharge[1], discharge[2]], [discharge[0] + 0.4, 1.9, discharge[2]], [discharge[0] + 0.4, 1.9, 1.77], [discharge[0] + 0.4, 0.8, 1.77]], 0.11, { paint: 'pvcTeal', frost: 0.3, ice: 0.2 });
  wallGland(part, [discharge[0] + 0.4, 0.852, 1.77], [0, 1, 0], 0.11, { frost: 0.5 });
  p.merge(part, -0.85, 1.36, -0.85);
  p.merge(cabinet(0.7, 1.5, 0.4, { title: 'PRIMING', doors: 1, lamps: [0xff5a3c, 0x9fe8b8], frost: 0.3 }), 1.0, 0.26, -1.45, Math.PI);
  p.place(b, [x, Y, z], Math.PI / 2);
}
/** Finned cooler in a frame, its face grown over with frost, a fan on each half (PH3's block by the wall). Its two lines
 * go down through the floor, `lift` metres below its feet. */
export function coolerBlock(w: number, h: number, d: number, lift = 0): Part {
  const p = new Part(), z = d / 2, foot = -lift - 0.03;
  wallGland(p, [w / 2 + 0.22, -lift + 0.004, 0], [0, 1, 0], 0.05, { frost: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('stainless', box(0.08, h, 0.08, 0.008, { open: ['-y'] }).translate(sx * (w / 2 - 0.04), h / 2, sz * (z - 0.04)), { slide: true, frost: 0.4 });
  for (const y of [0.12, h - 0.04]) for (const sz of [-1, 1]) p.add('stainless', box(w, 0.08, 0.08, 0.008).translate(0, y, sz * (z - 0.041)), { slide: true, frost: 0.5 });
  p.add('sageDark', box(w - 0.1, 0.05, d + 0.06, 0.012).translate(0, h + 0.02, 0), { slide: true, frost: 0.95 });
  p.add('galvDark', box(w - 0.18, h - 0.28, d - 0.24, 0.006).translate(0, h / 2 + 0.04, 0), { slide: true, frost: 0.55 });
  for (const s of [-1, 1]) for (let x = -w / 2 + 0.13; x < w / 2 - 0.1; x += 0.045) p.add('aluminium', box(0.006, h - 0.3, 0.05, 0.001).translate(x, h / 2 + 0.04, s * (z - 0.1)), { frost: 0.5, shadow: false });
  for (const x of w > 1.6 ? [-0.25, 0.25] : [0]) p.merge(fanUnit(Math.min(0.36, h * 0.24), 0.16, { frost: 0.4 }), x * w, h * 0.55, z - 0.08);
  for (const [y, r] of [[h * 0.3, 0.05], [h * 0.75, 0.05]] as const) pipe(p, [[w / 2 - 0.2, y, 0], [w / 2 + 0.22, y, 0], [w / 2 + 0.22, foot, 0]], r, { paint: 'pvcWhite', flange: 0, frost: 0.7, ice: 0.12 });
  fringe(p, [-w / 2, h - 0.02, z + 0.03], [w / 2, h - 0.02, z + 0.03], { max: 0.35, cover: 0.85, density: 13, seed: w });
  rime(p, [-w / 2, h + 0.05, z], [w / 2, h + 0.05, z], { r: 0.07, seed: h });
  p.merge(nameplate('BRINE COOLER', ['110 kW', 'HALCYON 2041'], 0.24, 0.12), 0, 0.27, z + 0.002);
  return p;
}

/** The casing round an Eel's pipe: a ribbed cast box on the deck, iced over the top. z = 0 is the lip, facing +z; it runs
 * back `length` metres. The bore is `pipe-port.ts`'s. */
export function portHousing(length: number, tag: string): Part {
  const p = new Part(), w = 1.28, h = 2.5, c = 0.42, body: Paint = 'castGreen', frost = 0.3;
  const shell: V2[] = [[-w, 0], [-w, h - c], [-w + c, h], [w - c, h], [w, h - c], [w, 0]];
  const hole = Array.from({ length: 28 }, (_, i): V2 => { const a = i / 28 * TAU; return [Math.cos(a) * 1.08, Math.max(0.012, 0.88 + Math.sin(a) * 1.08)]; }).filter(([x, y], i, all) => { const [m, n] = all[(i + 1) % all.length]!; return Math.hypot(x - m, y - n) > 0.02; });
  p.add(body, plate([...shell].reverse(), 0.1, { c: 0.03, holes: [hole] }).translate(0, 0, -0.01), { slide: true, frost });
  // Barrel, ribbed: seen from outside only.
  const skin = (o: number, from: number, len: number, paint: Paint) => p.add(paint, barX([[w + o, 0], [w + o, h - c + o * 0.4], [w - c + o * 0.4, h + o], [-w + c - o * 0.4, h + o], [-w - o, h - c + o * 0.4], [-w - o, 0]], len, { closed: false, bevel: 0.03 }).rotateY(-Math.PI / 2).translate(0, 0, from), { slide: true, frost });
  skin(-0.03, -length + 0.05, length - 0.1, body);
  for (let z = -0.22; z > -length + 0.2; z -= 1.12) skin(0.03, z - 0.16, 0.16, body);
  for (const s of [-1, 1]) for (let y = 0.3; y < h - c; y += 0.42) p.add('stainless', hexBolt(0.03).translate(s * (w - 0.1), y, -0.01), { frost });
  for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) p.add('stainless', hexBolt(0.03).translate(x, h - 0.11, -0.01), { frost });
  for (const s of [-1, 1]) p.decal({ kind: 'hazard', w: 0.62, h: 0.13 }, s * (w - 0.24), 0.17, -0.008, 0, 0, 0);
  // What feeds it: a junction box, a steel conduit and a big lifting lug each side.
  p.merge(controlBox(0.34, 0.44, 0.16, { lamp: AMBER, text: tag }), w - 0.03, 1.45, -1.0, Math.PI / 2);
  p.merge(nameplate('PIPE ACCESS', ['BLANK UNDER PRESSURE', 'STAND CLEAR'], 0.3, 0.13), -w + 0.03, 1.5, -1.0, -Math.PI / 2);
  for (const z of [-0.8, -length + 1]) { p.add('castSteel', plate([[-0.16, 0], [0.16, 0], [0.07, 0.24], [-0.07, 0.24]], 0.05, { back: true, holes: [Array.from({ length: 10 }, (_, i): V2 => [Math.cos(i / 10 * TAU) * 0.045, 0.15 + Math.sin(i / 10 * TAU) * 0.045])] }).translate(0, h - 0.03, z), { frost: 0.5 }); }
  for (const s of [-1, 1]) { rime(p, [s * (w - c), h - 0.01, -0.05], [s * (w - c), h - 0.01, -length + 0.2], { r: 0.1, seed: s + 2 }); fringe(p, [s * (w + 0.03), h - c - 0.02, -0.1], [s * (w + 0.03), h - c - 0.02, -length + 0.3], { max: 0.5, cover: 0.5, density: 8, seed: 5 + s }); }
  rime(p, [-w + c, h, 0], [w - c, h, 0], { r: 0.09, seed: 8 });
  fringe(p, [-w + c, h - 0.02, 0.02], [w - c, h - 0.02, 0.02], { max: 0.3, cover: 0.6, density: 10, seed: 9 });
  for (const s of [-1, 1]) { const q = new Part(); skirt(q, 0.1, length - 0.2, 0, 0, { height: 0.16, reach: 0.34, seed: 11 + s }); p.merge(q, s * w, 0, s > 0 ? 0 : -length, s * Math.PI / 2); }
  return p;
}

/** Overhead travelling crane, parked with an impeller in its slings over the island. */
export function pumpCrane(b: LevelBuilder) {
  const p = new Part(), y = Y + 15.1, x0 = 160.6, x1 = 189.6, z = -69;
  for (const x of [x0, x1]) {
    p.add('steelDark', barX([[-0.16, 0], [0.16, 0], [0.16, 0.04], [0.03, 0.06], [0.03, 0.4], [0.16, 0.42], [0.16, 0.46], [-0.16, 0.46], [-0.16, 0.42], [-0.03, 0.4], [-0.03, 0.06], [-0.16, 0.04]], 36, { bevel: 0.006 }).rotateY(-Math.PI / 2).translate(x, y, -88), { slide: true, frost: 0.2 });
    for (let k = -87.4; k < -52; k += 4.6) { p.add('steelDark', box(0.1, 1.6, 0.1, 0.01).translate(x, y + 1.24, k), { frost: 0.15 }); p.add('steelDark', box(0.44, 0.05, 0.3, 0.008).translate(x, y + 0.48, k), { frost: 0.15 }); }
  }
  const L = x1 - x0;
  for (const s of [-0.75, 0.75]) p.add('sageLight', box(L + 0.5, 0.62, 0.36, 0.02).translate((x0 + x1) / 2, y - 0.2, z + s), { slide: true, frost: 0.16 });
  for (const x of [x0, x1]) { p.add('charcoal', box(0.5, 0.4, 2.7, 0.03).translate(x, y - 0.19, z), { slide: true, frost: 0.2 }); for (const s of [-1.36, 1.36]) p.decal({ kind: 'hazard', w: 0.48, h: 0.3 }, x, y - 0.19, z + s, s > 0 ? 0 : Math.PI); }
  for (const s of [-1, 1]) p.decal({ kind: 'stencil', text: 'SWL 12 t', size: 0.4, color: 0x26322d, worn: 0.25 }, 167, y - 0.2, z + s * 0.931, s > 0 ? 0 : Math.PI);
  const tx = 168.8;
  p.add('charcoal', box(1.7, 0.36, 2.2, 0.03).translate(tx, y + 0.32, z), { slide: true, frost: 0.2 });
  p.add('castGreen', rod(0.34, 1.3, 24).rotateZ(Math.PI / 2).translate(tx + 0.65, y + 0.78, z), { slide: true, frost: 0.3 });
  p.add('castPale', rod(0.24, 0.6, 20).rotateZ(Math.PI / 2).translate(tx + 1.3, y + 0.78, z), { slide: true, frost: 0.3 });
  p.merge(controlBox(0.5, 0.4, 0.2, { lamp: 0x9fe8b8 }), tx - 0.4, y - 0.05, z + 1.12);
  p.merge(cableTray(12, { width: 0.2, cables: 4, seed: 4, loops: 3 }), tx + 1, y + 0.16, z - 1.1);
  p.place(b, [0, 0, 0]);

  // The load hangs from a pivot and never quite stops moving.
  const drop = 6.2, load = new Part();
  for (const s of [-1, 1]) for (const k of [-1, 1]) load.add('steelDark', rod(0.014, drop, 6).translate(s * 0.16, -drop, k * 0.1), { frost: 0.3 });
  load.add('yellow', box(0.62, 0.7, 0.36, 0.04).translate(0, -drop - 0.3, 0), { slide: true, frost: 0.25 });
  load.add('castSteel', rod(0.2, 0.44, 20).rotateX(Math.PI / 2).translate(0, -drop - 0.2, 0.22 - 0.44), { frost: 0.25 });
  load.add('castSteel', tube(Array.from({ length: 15 }, (_, i): V3 => { const a = 0.6 + i / 14 * 4.4; return [Math.sin(a) * 0.17, -drop - 1.02 + Math.cos(a) * 0.17, 0]; }), (t) => 0.055 * (1 - 0.45 * t), 10, { caps: true }), { frost: 0.4 });
  const low = -drop - 3.1;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; load.add('steel', tube([[0, -drop - 1.16, 0], [Math.cos(a) * 0.5, low + 0.75, Math.sin(a) * 0.5]], 0.016, 6), { frost: 0.3 }); }
  // A spare impeller: hub, shroud and seven curved vanes.
  load.add('castSteel', turn([[0.16, low + 0.02], [0.24, low], [0.24, low + 0.52], [0.18, low + 0.76], [0.1, low + 0.78]], 24), { slide: true, frost: 0.3 });
  load.add('castSteel', turn([[0.24, low], [0.92, low], [0.94, low + 0.03], [0.92, low + 0.06], [0.24, low + 0.08]], 40), { slide: true, frost: 0.4 });
  load.add('castSteel', turn([[0.92, low + 0.36], [0.94, low + 0.38], [0.92, low + 0.42], [0.6, low + 0.5], [0.48, low + 0.66], [0.44, low + 0.66], [0.55, low + 0.46], [0.92, low + 0.36]], 40), { slide: true, frost: 0.4 });
  for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { const r0 = 0.24 + k * 0.17, r1 = r0 + 0.18, a0 = i / 7 * TAU + k * 0.24, a1 = a0 + 0.24, A = [Math.cos(a0) * r0, Math.sin(a0) * r0], C = [Math.cos(a1) * r1, Math.sin(a1) * r1]; load.add('castSteel', box(Math.hypot(C[0]! - A[0]!, C[1]! - A[1]!) + 0.02, 0.4, 0.03, 0.004).rotateY(-Math.atan2(C[1]! - A[1]!, C[0]! - A[0]!)).translate((A[0]! + C[0]!) / 2, low + 0.24, (A[1]! + C[1]!) / 2), { frost: 0.35 }); }
  const swing = new THREE.Group(); swing.position.set(tx, y, z);
  const mesh = new THREE.Mesh(load.bake()); mesh.userData.mat = RING; mesh.castShadow = mesh.receiveShadow = true; swing.add(mesh);
  let t = 0;
  b.live(swing, [tx, Y + 5, z], (dt) => { t += dt; swing.rotation.set(0.011 * Math.sin(t * 0.83), 0.12 * Math.sin(t * 0.11), 0.014 * Math.sin(t * 0.71 + 1)); });
}

/** Lanterns set down along the basin's edge and on the island, and the swan-neck lamp over the wheel. */
export function pumpLanterns(b: LevelBuilder) {
  const stand = (x: number, z: number, lamp?: [number, number]) => lantern({ strength: 3.2, frost: 0.2, wash: [1.5, 0.6], lamp }, 0.4).place(b, [x, Y + 0.006, z]);
  for (const [x, z] of [[158.4, -66.2], [158.6, -74.6], [161.6, -84.4], [180.9, -86.6], [187.4, -72.6], [186.0, -64.6], [180.2, -53.2], [165.4, -49.4]] as const) stand(x, z);
  stand(169.6, -69.5); stand(171.0, -66.0);
  // Swan neck: PH1's little street lamp in the middle of the ice.
  const p = new Part(), h = 2.75;
  p.add('castDark', turn([[0.17, 0], [0.17, 0.03], [0.09, 0.07], [0.06, 0.16], [0.045, 0.2]], 18), { slide: true, frost: 0.4 });
  p.add('castDark', tube([[0, 0.1, 0], [0, h - 0.5, 0], ...Array.from({ length: 13 }, (_, i): V3 => { const a = Math.PI - i / 12 * Math.PI * 1.02; return [0, h - 0.4 + Math.sin(a) * 0.4, 0.4 + Math.cos(a) * 0.4]; })], 0.035, 12), { slide: true, frost: 0.35 });
  p.merge(lantern({ strength: 3.6, frost: 0.2, lamp: [17, 9] }, 0.36), 0, h - 0.38, 0.8, 0, Math.PI);
  p.wash(AMBER, 0.22, 4.4, 4.4, 0, 0.012, 1.1, 0, -Math.PI / 2);
  p.place(b, [174.7, Y, -67.6], -0.9);
  b.physics_box([174.7, Y + 1.2, -67.6], [0.06, 1.2, 0.06]);
}

/** Tubes on the walls: jade working light low, rose above, some of them long dead. */
export function pumpStrips(b: LevelBuilder) {
  const heads: FoliagePlanting[] = [];
  for (const run of runs(PUMP_PLAN)) {
    const L = run.length, bays = Math.max(1, Math.round(L / 4.1)), step = L / bays;
    if (run.edge === 4) continue;
    for (let i = 0; i < bays; i++) {
      const s = hash(run.edge, i, 77), x = (i + 0.5) * step, rack = step > 3.4 && (i + run.edge) % 3 !== 1;
      const p = new Part(), strip = (y: number, color: number, on: boolean) => p.merge(growStrip(2.6, { color, strength: on ? (color === ROSE ? 3.4 : 2.8) : 0.06, frost: 0.3, wash: on ? [1.7, color === ROSE ? 0.24 : 0.24] : undefined }), x, Y + y, -0.07);
      if (rack) {
        cropRack(p, x, Y + 5.55, run.edge * 9 + i, run.matrix, heads);
        strip(9.15, s < 0.55 ? ROSE : WALL_JADE, s < 0.9);
      } else if (s < 0.85) strip(s < 0.3 ? 7.6 : 6.1, s < 0.3 ? ROSE : WALL_JADE, s < 0.75);
      if ((i + run.edge) % 2 === 0) { p.add('castGrey', box(0.42, 0.42, 0.06, 0.012, { open: ['-z'] }).translate(x + step / 2 - 0.6, Y + 2.45, 0.125), { slide: true, frost: 0.3 }); p.merge(bulkhead({ color: AMBER, strength: 3, frost: 0.2, wash: [1.5, 0.3] }, 0.15), x + step / 2 - 0.6, Y + 2.45, 0.156); }
      p.place(b, run.matrix);
    }
  }
  b.foliage({ pos: [172, Y + 7, -70], plantings: heads, frozen: true, compact: true });
}
/** Greener than the panels: what eleven years of standby does to a grow tube. */
const WALL_JADE = 0xb4f0cf;
/** Two shelves of crops bolted between the ring frames, each under its own tube, all frozen where they grew. */
function cropRack(p: Part, x: number, y: number, seed: number, wall: THREE.Matrix4, heads: FoliagePlanting[]) {
  const W = 2.9, D = 0.56, gap = 1.5;
  for (const s of [-1, 1]) {
    p.add('aluminiumDark', box(0.07, gap * 2 + 0.35, 0.07, 0.006).translate(x + s * (W / 2 + 0.05), y + gap + 0.1, 0.04), { slide: true, frost: 0.3 });
    for (let k = 0; k < 2; k++) p.add('aluminiumDark', plate([[0, 0], [D, 0], [D, 0.05], [0.05, 0.3], [0, 0.3]].map(([a, c]): V2 => [a!, c! - 0.3]), 0.03, { back: true }).rotateY(-Math.PI / 2).translate(x + s * (W / 2 + 0.05) + 0.015, y + k * gap - 0.02, 0.03), { frost: 0.3 });
  }
  for (let k = 0; k < 2; k++) {
    const yy = y + k * gap;
    p.add('stainless', box(W, 0.16, 0.02, 0.005).translate(x, yy + 0.06, D), { slide: true, frost: 0.4 });
    p.add('stainless', box(W - 0.05, 0.02, D, 0.004).translate(x, yy - 0.004, D / 2), { slide: true, frost: 0.4 });
    for (const s of [-1, 1]) p.add('stainless', box(0.02, 0.15, D, 0.004).translate(x + s * W / 2, yy + 0.06, D / 2), { frost: 0.4 });
    p.add('frost', box(W - 0.05, 0.02, D - 0.05, 0.004).translate(x, yy + 0.1, D / 2), { slide: true, shadow: false });
    fringe(p, [x - W / 2, yy - 0.02, D], [x + W / 2, yy - 0.02, D], { max: 0.32, cover: 0.55, density: 6, seed: seed + k });
    rime(p, [x - W / 2, yy + 0.14, D], [x + W / 2, yy + 0.14, D], { r: 0.02, seed: seed + k, cover: 0.6 });
    const on = hash(seed, k, 5) < 0.86, rose = hash(seed, k, 6) < 0.18;
    p.merge(growStrip(W - 0.3, { color: rose ? ROSE : WALL_JADE, strength: on ? 3.4 : 0.06, frost: 0.2, wash: on ? [1.0, rose ? 0.22 : 0.34] : undefined }), x, yy + 1.12, 0.02);
    for (let i = 0; i < 6; i++) {
      if (hash(seed, k, i, 9) < 0.07) continue;
      const at = new THREE.Vector3(x + (i - 2.5) * 0.46 + pick(-0.05, 0.05, seed, k, i), yy + 0.13, D * 0.62 + pick(-0.05, 0.05, seed, i, k)).applyMatrix4(wall);
      heads.push({ species: 'lettuce', pos: [at.x, at.y, at.z], yaw: hash(seed, i, k) * 6.28, height: pick(0.46, 0.62, seed, k, i, 2), spread: 1.1, seed: seed * 31 + k * 7 + i });
    }
  }
}

/** The hall's lamps. Two floods on the crane's girders make the ice shine; the rest is what the fixtures would do: amber
 * where you walk in and out, jade off the grow strips, a little rose behind the pumps, green up through the hole. */
export function pumpLight(b: LevelBuilder) {
  const flood = (at: V3, to: V3, color: number, energy: number, angle: number, beam = 0.05) => {
    const d = new THREE.Vector3(to[0] - at[0], to[1] - at[1], to[2] - at[2]), len = d.length();
    b.lamp(at, color, energy, len * 1.7, { spot: { dir: d.normalize().toArray(), angle, len, beam, motes: beam > 0 } });
  };
  flood([165, Y + 15.4, -80], [160.5, Y, -68], 0xd8f4e6, 760, 0.62, 0);
  flood([182, Y + 15.4, -60], [187.5, Y + 4, -80], 0xe6f2ee, 760, 0.6, 0);
  flood([167, Y + 14.6, -97.5], [181, Y + 6, -84.5], 0xe2f4ee, 1100, 0.5, 0); // the motor heads, over your shoulder as you come in
  for (const [at, color, energy, reach] of [
    [[166.2, TENDING_DECK + 2.6, -98.6], AMBER, 26, 9], [[163.4, Y + 1.6, -84.8], AMBER, 22, 9], [[159.6, Y + 1.5, -70.5], AMBER, 20, 9], [[183.6, Y + 1.5, -58.5], AMBER, 22, 9],
    [[156.4, Y + 6.2, -66], WALL_JADE, 110, 20], [[163.5, Y + 6.4, -46], WALL_JADE, 120, 20], [[188.6, Y + 9.4, -69], WALL_JADE, 150, 21], [[187.4, Y + 8, -88.6], ROSE, 30, 10], [[189.6, Y + 9, -46.5], ROSE, 54, 13],
    [[157, Y + 9, -86], WALL_JADE, 120, 19], [[172.4, Y + 2.5, -96.4], AMBER, 26, 10],
    [[152, SHELF_FLOOR + 2.1, -46], AMBER, 22, 9], [[165.4, SHELF_FLOOR + 2.1, -57.6], 0x9fe8c6, 52, 13], [[160, SHELF_FLOOR + 1.6, -43.6], ROSE, 9, 6], [[174, SHELF_FLOOR + 2, -54], 0x8fe0bc, 24, 10],
  ] as [V3, number, number, number][]) b.lamp(at, color, energy, reach);
}
