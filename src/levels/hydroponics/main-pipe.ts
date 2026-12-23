// The irrigation main from outside: rolled teal plate with welded seams, bolted joints, and eleven years of labels,
// inspections and repairs. You climb it with the paint an arm's length away, so everything here is drawn for 40 cm.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import type { RingWetOptions } from '../../render/materials/ring-wet';
import { collidersOnly, pick } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { flange, gauge, pipe, sightGlass } from '../kit/pipes';
import { box, plate as cutPlate, rod, turn, type V2, type V3 } from '../kit/shape';
import { tube as facetTube } from '../shared/blockout-round';
import { blockMesh } from '../shared/blockout';
import { GROUND, HEART_TOP, MAIN, POND } from './heart-layout';
import { DECKS, FACET, FACETS, LADDERS, SIDE_HATCH, SKIN } from './riser-layout';
import { bead, boltCircle, clear, facing, lineOf, Part, pol, print, rect, ringBar, shell, soaked, type Gap } from '../kit/round';

export const AXIS: V3 = [MAIN.x, 0, MAIN.z];
const ROUND = { x: MAIN.x, z: MAIN.z, r: 0 };
/** The main in the garden: warm wet air on cold steel, so it sweats. */
const SWEATING: RingWetOptions = { round: ROUND, wet: 0.42, runs: 0.3, drops: 0.85, soak: 0.16, chips: 1 };
const R = SKIN.outer, HALF = FACET * 2;
/** The bolted joints the blockout set, and the runs of pipe between them. */
const JOINTS = [0.5, 5.7, 11.4, 17.1, 22].map((y) => GROUND + y);
const hatchGap = (pad = 0): Gap => ({ from: SIDE_HATCH.angle - HALF - pad, to: SIDE_HATCH.angle + HALF + pad, y0: SIDE_HATCH.floor - pad * 0.03, y1: SIDE_HATCH.floor + SIDE_HATCH.height + pad * 0.03 });
/** Where the instrument conduits run. The wet pattern's own seam is behind them. */
export const CONDUITS = 311;

/** Two flanges face to face with a gasket between, and a stud through both at every hole. */
export function joint(p: Part, r: number, y: number, o: { count?: number; out?: number; thick?: number; paint?: 'tealMain' | 'stainless' | 'castTeal' | 'galv'; gaps?: Gap[]; size?: number; /** Jacking screws round the rim, big enough to see from the ground. */ rim?: number } = {}) {
  const out = r + (o.out ?? 0.17), t = o.thick ?? 0.075, paint = o.paint ?? 'aluminium', size = o.size ?? 0.03, spans = clear(y, o.gaps);
  for (const [a, c] of spans) {
    for (const k of [-1, 1]) {
      const at = (h: number) => y + k * h, sec: V2[] = [[r - 0.02, at(0.008)], [out, at(0.008)], [out, at(t)], [r + 0.055, at(t)], [r + 0.02, at(t + 0.035)], [r - 0.02, at(t + 0.05)]];
      p.add(paint, ringBar(sec, a, c, { bevel: 0.007, step: 4 }), { slide: true, shade: pick(0.92, 1.06, y, k) });
    }
    p.add('rubber', ringBar(rect(r, out - 0.014, y - 0.0085, y + 0.0085), a, c, { bevel: 0.001, step: 4 }), {});
  }
  for (const k of [-1, 1]) boltCircle(p, r + (out - r) * 0.62, y + k * t, o.count ?? 28, size, k > 0, { gaps: o.gaps, stud: k > 0 ? 0 : undefined });
  if (o.rim) for (const k of [-1, 1]) for (let i = 0; i < o.rim; i++) {
    const deg = (i + (k > 0 ? 0.25 : 0.75)) / o.rim * 360; if (!spans.some(([a, c]) => [deg, deg - 360, deg + 360].some((d) => d > a && d < c))) continue;
    p.mergeAt(new Part().add('stainless', hexBolt(0.026, 0.02), {}), facing(out, deg, y + k * (t + 0.008) / 2));
  }
  // Studs show through on top, past the nuts.
  for (let i = 0, n = o.count ?? 28; i < n; i++) {
    const deg = (i + 0.5) / n * 360; if (o.gaps?.some((g) => y > g.y0 && y < g.y1 && Math.abs(((deg - (g.from + g.to) / 2 + 540) % 360) - 180) < (g.to - g.from) / 2)) continue;
    p.add('stainless', turn([[size * 0.55, 0], [size * 0.5, 0.018], [0, 0.018]], 6).translate(...pol(r + (out - r) * 0.62, deg, y + t + size * 0.9)), {});
  }
}

/** A clamp that holds `lines` (offsets round the wall, in metres) `off` metres from it. */
function clamp(p: Part, r: number, deg: number, y: number, width: number, off: number, side: 'out' | 'in' = 'out') {
  const q = new Part();
  q.add('stainless', box(width, 0.035, 0.012, 0.003).translate(0, 0, off + 0.026), { slide: true });
  q.add('galv', box(width + 0.05, 0.042, 0.014, 0.003, { open: ['-z'] }).translate(0, 0, 0.007), { slide: true });
  for (const x of [-1, 1]) { q.add('stainless', rod(0.006, off + 0.03, 6).rotateX(Math.PI / 2).translate(x * width * 0.44, 0, 0), {}); q.add('stainless', hexBolt(0.0095).translate(x * width * 0.44, 0, off + 0.032), {}); }
  p.mergeAt(q, facing(r, deg, y, side));
}
/** Conduits straight up a curved wall, clamped as they go. Each has its place across the bundle. */
export function risers(p: Part, r: number, deg: number, y0: number, y1: number, pipes: { r: number; paint: Parameters<Part['add']>[0] }[], o: { side?: 'out' | 'in'; every?: number; phase?: number } = {}) {
  const side = o.side ?? 'out', gap = 0.012, total = pipes.reduce((s, q) => s + q.r * 2 + gap, -gap), big = Math.max(...pipes.map((q) => q.r)), m = facing(r, deg, 0, side);
  let x = -total / 2;
  for (const q of pipes) { x += q.r; const g = lineOf([[x, y0, big + 0.016], [x, (y0 + y1) / 2, big + 0.016], [x, y1, big + 0.016]], q.r, 14); p.add(q.paint, g.applyMatrix4(m), { slide: true }); x += q.r + gap; }
  const every = o.every ?? 1.35;
  for (let y = y0 + (o.phase ?? 0.5); y < y1 - 0.1; y += every) clamp(p, r, deg, y, total + 0.05, big * 2 + 0.004, side);
}

/** A cast junction box with its glands, lid screws and plate. Conduits come in from `from`. */
export function junction(title: string, o: { paint?: 'castGrey' | 'castDark' | 'castTeal'; w?: number; h?: number; glands?: number; top?: number } = {}): Part {
  const p = new Part(), w = o.w ?? 0.24, h = o.h ?? 0.3, d = 0.11, paint = o.paint ?? 'castGrey';
  for (const s of [-1, 1]) p.add('galv', box(0.05, h + 0.12, 0.012, 0.003, { open: ['-z'] }).translate(s * w * 0.3, 0, 0.006), { slide: true });
  p.add(paint, box(w, h, d, 0.018).translate(0, 0, 0.012 + d / 2), { slide: true });
  p.add('rubber', box(w - 0.016, h - 0.016, 0.006, 0.002).translate(0, 0, 0.014 + d), {});
  p.add(paint, box(w - 0.006, h - 0.006, 0.024, 0.009, { border: 0.15 }).translate(0, 0, 0.029 + d), { slide: true, shade: 1.05 });
  for (const x of [-1, 1]) for (const y of [-1, 1]) p.add('stainless', hexBolt(0.0085).translate(x * (w / 2 - 0.03), y * (h / 2 - 0.03), 0.041 + d), {});
  const n = o.glands ?? 2;
  for (const [count, k] of [[n, -1], [o.top ?? 0, 1]] as const) for (let i = 0; i < count; i++) p.add('stainless', turn([[0.02, 0], [0.027, 0.002], [0.027, 0.018], [0.02, 0.02], [0.02, 0.036]], 6).rotateX(k < 0 ? Math.PI : 0).translate((i - (count - 1) / 2) * 0.062, k * h / 2, 0.012 + d / 2), {});
  p.decal({ kind: 'plate', title, w: w * 0.62, h: h * 0.24 }, 0, h * 0.16, 0.041 + d);
  return p;
}

/** Ultrasonic thickness readings: a grid scribed on the paint, a spot rubbed bare at each crossing, the figure beside it. */
function survey(p: Part, r: number, deg: number, y: number, seed: number) {
  const step = 0.13;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const d = deg + (i - 1) * step / r * 180 / Math.PI, h = y + (j - 1) * step;
    p.mergeAt(new Part().add('steel', turn([[0.017, 0], [0.016, 0.0012], [0, 0.0014]], 14).rotateX(Math.PI / 2), { wear: 1, shade: 1.3 }), facing(r, d, h));
    print(p, { kind: 'stencil', text: (11.2 - 0.1 * Math.floor(pick(0, 16, seed, i, j))).toFixed(1), size: 0.022, worn: 0.25, color: 0xe9e4d2 }, r, d - 0.045 / r * 180 / Math.PI, h - 0.03);
  }
  print(p, { kind: 'stencil', text: `UT ${seed}`, size: 0.032, worn: 0.3, color: 0xe9e4d2 }, r, deg, y + step * 1.65);
}
/** A plate welded over a place that had worn thin. */
function doubler(p: Part, r: number, deg: number, y: number, w: number, h: number) {
  const half = w / 2 / r * 180 / Math.PI, t = 0.012;
  p.add('tealMain', ringBar(rect(r - 0.01, r + t, y - h / 2, y + h / 2), deg - half, deg + half, { bevel: 0.004, step: 2.5 }), { slide: true, shade: 1.14 });
  const n = Math.ceil(w / 0.012), up = (d: number): V3 => { const [x, , z] = pol(1, d, 0); return [x, 0, z]; };
  for (const s of [-1, 1]) {
    bead(p, Array.from({ length: n + 1 }, (_, i) => pol(r + 0.004, deg + half * (2 * i / n - 1), y + s * (h / 2 + 0.004))), (i) => up(deg + half * (2 * i / n - 1)), { near: true, dense: true, w: 0.012 });
    bead(p, [pol(r + 0.004, deg + s * (half + 0.1), y - h / 2), pol(r + 0.004, deg + s * (half + 0.1), y + h / 2)], () => up(deg + s * half), { near: true, w: 0.012 });
  }
}
/** An air bleed: a boss, a cock and its bent copper tail. */
function bleed(): Part {
  const p = new Part();
  p.add('tealMain', turn([[0.05, 0], [0.05, 0.03], [0.036, 0.04], [0, 0.04]], 16).rotateX(Math.PI / 2), {});
  p.add('stainless', rod(0.012, 0.1, 10).rotateX(Math.PI / 2).translate(0, 0, 0.03), {});
  p.add('castGrey', box(0.036, 0.04, 0.045, 0.008).translate(0, 0, 0.105), {});
  p.add('red', box(0.012, 0.085, 0.012, 0.003).translate(0, 0.052, 0.105), {});
  p.add('copper', lineOf([[0, 0, 0.125], [0, -0.012, 0.15], [0, -0.05, 0.158], [0, -0.13, 0.15]], 0.008), {});
  p.decal({ kind: 'tag', title: 'BLEED' }, 0.07, -0.06, 0.03, 0.1);
  return p;
}

const FACE = { size: 0.075, worn: 0.18, color: 0xd9ddcf } as const;
/** From the pond to the garden's ceiling. */
export function mainInGarden(b: LevelBuilder) {
  const foot = GROUND - POND.depth, top = HEART_TOP + 0.4, { angle, floor, height } = SIDE_HATCH;
  collidersOnly(b, () => blockMesh(b, 'main', facetTube(MAIN, R, foot, top, FACETS, 'out', [{ angle, facets: 4, y0: floor, y1: floor + height }])));
  soaked(b, 'main-sweating', SWEATING, () => {
    const p = new Part(), close = LADDERS.map((l) => l.angle);
    const courses = [foot, ...JOINTS.flatMap((y, i) => i ? [(JOINTS[i - 1]! + y) / 2, y] : [y]), top];
    shell(p, R, { side: 'out', courses, plates: 3, start: 37, paint: 'tealMain', gaps: [hatchGap()], close, step: 2.5, seed: 4 });
    for (const y of JOINTS) joint(p, R, y, { count: 28, thick: 0.1, rim: 22 });
    fittings(p);
    // Where it leaves through the garden's ceiling.
    p.add('galv', ringBar([[R, HEART_TOP - 0.3], [R + 0.5, HEART_TOP - 0.3], [R + 0.5, HEART_TOP - 0.24], [R + 0.16, HEART_TOP - 0.2], [R + 0.06, HEART_TOP + 0.1], [R, HEART_TOP + 0.1]], 0, 360, { bevel: 0.008 }), { slide: true });
    boltCircle(p, R + 0.4, HEART_TOP - 0.3, 40, 0.02, false);
    p.place(b, AXIS);
    supply(b);
  });
}

/** The pipe that climbs the drum outside the garden's door runs on over the way in, and joins the main here. */
function supply(b: LevelBuilder) {
  const inlet: V3 = [108.48, 34.08, -82.1], joins: V3 = [MAIN.x + 0.55, 34.08, MAIN.z - 1.6], p = new Part();
  const line = pipe(p, [inlet, joins], 0.75, { paint: 'tealMain', joint: 'aluminium', flange: 6.4, seg: 36, caps: false, seed: 5, label: { text: 'SUPPLY 3', every: 7 } });
  flange(p, line.station(0.42), 0.75, { paint: 'aluminium' }); flange(p, line.station(line.length - 1.02), 0.75, { paint: 'aluminium' });
  // Where it is let in: a saddle plate rolled to the main and welded all round.
  const deg = Math.atan2(joins[2] - inlet[2], joins[0] - inlet[0]) * 180 / Math.PI + 180;
  const q = new Part(); q.mergeAt(new Part().add('tealMain', turn([[0.74, 0.16], [0.79, 0.05], [0.96, -0.02], [1.02, -0.07], [1.02, -0.2]], 40).rotateX(Math.PI / 2), { shade: 1.05, slide: true }), facing(R + 0.1, deg - 1.5, 34.08));
  q.place(b, AXIS);
  p.place(b, [0, 0, 0]);
}

function fittings(p: Part) {
  const [d0, d1, d2] = DECKS, top = d2 - 0.5;
  // Two stainless conduits and a signal cable, in lengths between the joints, stepping out over each flange.
  const pipes = [{ r: 0.03, paint: 'stainless' as const }, { r: 0.03, paint: 'stainless' as const }, { r: 0.012, paint: 'rubber' as const }];
  risers(p, R + 0.17, CONDUITS, GROUND + 0.1, top, pipes, { every: 1.42, phase: 0.42 });
  for (let y = GROUND + 0.52; y < top - 0.1; y += 1.42) p.mergeAt(new Part().add('galv', box(0.2, 0.05, 0.17, 0.004, { open: ['-z'] }).translate(0, 0, 0.085), { slide: true }), facing(R, CONDUITS, y));
  p.mergeAt(new Part().add('galv', box(0.3, 0.4, 0.17, 0.006, { open: ['-z'] }).translate(0, 0, 0.085), {}).merge(junction('MAIN 3 SENSORS', { glands: 3 }), 0, 0, 0.17), facing(R, CONDUITS - 10, GROUND + 3.4));
  p.add('stainless', lineOf(Array.from({ length: 9 }, (_, i): V3 => pol(R + 0.24, CONDUITS - i * 10 / 8 * 0.86, GROUND + 3.4 - 0.2 - 0.12 * Math.sin(i / 8 * Math.PI))), 0.016), {});
  p.mergeAt(junction('LEVEL TX', { paint: 'castTeal', w: 0.3, h: 0.36, glands: 3 }), facing(R + 0.06, CONDUITS, top + 0.16));
  p.mergeAt(new Part().add('galv', box(0.24, 0.3, 0.07, 0.004, { open: ['-z'] }).translate(0, 0, 0.035), {}), facing(R, CONDUITS, top + 0.16));

  // Beside each climb: metres above the garden, painted by whoever had to log them.
  for (const { angle, from, to } of LADDERS) {
    const near = angle - 14;
    for (let m = Math.ceil(from - GROUND + 0.4); m <= to - GROUND; m++) {
      print(p, { kind: 'stencil', text: `${m} M`, size: 0.09, worn: 0.16, color: 0xd9ddcf }, R, near, GROUND + m);
      p.add('white', ringBar(rect(R - 0.004, R + 0.0016, GROUND + m - 0.075, GROUND + m - 0.067), near - 2.6, near + 2.6, { bevel: 0.0005, step: 2.6 }), { wear: 0 });
    }
  }
  // What it is and where it goes: letters a hand high, up the pipe.
  for (const [deg, y] of [[228, GROUND + 3.1], [330, GROUND + 9], [140, GROUND + 14.6], [262, GROUND + 14.4]] as const) {
    print(p, { kind: 'stencil', text: 'IRRIGATION MAIN 3', size: 0.3, worn: 0.14, color: 0xcfd6c8 }, R, deg, y, 'out', true);
    print(p, { kind: 'flow', text: 'TO FOUNDRY QUENCH', w: 1.7, h: 0.2 }, R, deg + 11, y, 'out', true);
  }
  for (const [deg, y] of [[246, GROUND + 1.9], [203, GROUND + 7.9], [112, GROUND + 13.5]] as const) print(p, { kind: 'warning', title: 'CONFINED SPACE', text: 'DRAIN AND TAG OUT BEFORE ENTRY', w: 0.34, h: 0.2 }, R, deg, y);
  for (const [deg, y, t, l] of [[251, GROUND + 1.45, 'SECTION 3-A', ['PLATE 12 MM', 'ROLLED 2131']], [160, d0 + 1.6, 'SECTION 3-B', ['PLATE 12 MM', 'ROLLED 2131']], [70, d1 + 1.6, 'SECTION 3-C', ['PLATE 12 MM', 'RELINED 2144']], [38, d2 + 1.5, 'ACCESS 3-C', ['KEEP SHUT', 'WATER BEHIND']]] as const)
    p.mergeAt(new Part().decal({ kind: 'plate', title: t, lines: [...l], w: 0.26, h: 0.15 }, 0, 0, 0.004), facing(R, deg, y));
  survey(p, R, 254, GROUND + 3.9, 14); survey(p, R, 164, d0 + 3.2, 17); survey(p, R, 74, d1 + 3.4, 21);
  doubler(p, R, 248, GROUND + 5.05, 0.5, 0.34); doubler(p, R, 158, d0 + 4.6, 0.34, 0.6); doubler(p, R, 62, d1 + 2.3, 0.6, 0.3);
  for (const [deg, y] of [[238, GROUND + 2.6], [150, d0 + 2.4], [58, d1 + 4.4]] as const) p.mergeAt(bleed(), facing(R, deg, y));
  // Its own gauge and glass by the first rungs, both empty now.
  sightGlassOn(p, 283, GROUND + 1.0, 1.7);
  // Rust weeps out of the joints; hard water has dried under them.
  for (const y of JOINTS.slice(1)) for (let i = 0; i < 11; i++) {
    const deg = i * 33 + pick(-9, 9, y, i), kind = pick(0, 1, y, i, 3) < 0.45 ? 'rust' : 'leak', w = pick(0.12, 0.3, y, i, 1), h = pick(0.35, 1.3, y, i, 2);
    print(p, { kind, w, h, seed: i, strength: pick(0.35, 0.8, y, i, 4) }, R, deg, y - 0.11 - h / 2);
  }
}
function sightGlassOn(p: Part, deg: number, y: number, h: number) {
  const q = new Part();
  sightGlass(q, [0, 0, 0.1], h, { fill: 0.045, strength: 0.7, frost: 0 });
  q.add('white', cutPlate([[-0.09, -0.02], [-0.045, -0.02], [-0.045, h + 0.02], [-0.09, h + 0.02]], 0.006, { back: true, c: 0.002 }).translate(0, 0, 0.1), {});
  for (let i = 0; i <= 10; i++) q.add('black', box(i % 5 ? 0.016 : 0.03, 0.004, 0.0015, 0.0004).translate(-0.053 - (i % 5 ? 0 : 0.007), h * i / 10, 0.101), {});
  gauge(q, [0.17, h * 0.55, 0.12], [0, 0, 1], { value: 0.01, unit: 'KPA', max: 400, r: 0.07 });
  q.add('stainless', rod(0.012, 0.12, 8).rotateX(Math.PI / 2).translate(0.17, h * 0.55 - 0.04, 0), {});
  p.mergeAt(q, facing(R, deg, y));
}

/** The same pipe where it passes through the tank: a foot bolted to the tank's floor, plain plate, and the roof collar. */
export function mainInTank(p: Part, low: [number, number], high: [number, number], gaps: Gap[]) {
  shell(p, R, { side: 'out', courses: [low[0], low[0] + (low[1] - low[0]) * 0.52, low[1]], plates: 3, start: 118, paint: 'tealMain', gaps, step: 2.5, seed: 8, close: [180] });
  shell(p, R, { side: 'out', courses: [high[0], high[0] + 1.9, high[0] + 3.7, high[1]], plates: 3, start: 64, paint: 'tealMain', gaps, step: 2.5, seed: 9, close: [205] });
}
export { FACE };
