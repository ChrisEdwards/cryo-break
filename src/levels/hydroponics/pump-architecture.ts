// The Pump Hall's shell (pictures PH1, PH2): sage walls at a person's scale, tall cladding above them that curves over
// into the roof on corbelled ring frames, a compression ring, cross girders, and the silver belly of the Jacket Lane
// leaning in along the west side. Draws only: the blockout's walls and roof still stop you.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { ceiling, duct } from '../kit/ceiling';
import { COLD, JADE } from '../kit/fixtures';
import { fringe } from '../kit/ice';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { barX, box, Faces, plate, tube, type V2 } from '../kit/shape';
import { bentPanel, drumWall, onSurface, quilt, strip, upright, type Surface } from '../kit/surface';
import { SAGE_WALL, walls, type WallStyle } from '../kit/walls';
import { runs, type Opening } from '../kit/run';
import { PUMP_FLOOR, PUMP_PLAN } from './pump-layout';
import { TENDING_DECK } from './tower-layout';

export const ROOF = PUMP_FLOOR + 18;
/** The Jacket Lane's belly: 7.5 m of it hangs into the hall. */
export const SOFFIT: Outline = [[145.95, -49], [150.95, -62], [151.95, -78], [157, -77], [159, -60], [156, -43], [153, -36.2], [145.95, -43]];
export const SOFFIT_UNDER = ROOF - 7.5;
/** Where the walls start to curve, how tightly, and how far round. */
const COVE = 5.6, SPRING = ROOF - COVE - 0.1, ROUND = 1.2;
/** The first storey is walked beside; the second carries the mains. */
const STOREY = PUMP_FLOOR + 5;
const HALL_WALL: WallStyle = {
  ...SAGE_WALL, pitch: 4.1, row: 1.62, frost: 0.24, band: null,
  kinds: ['pressed', 'plain', 'plain', 'split', 'plain', 'hatch', 'plain'], lowerKinds: ['ribbed', 'plain', 'hatch', 'ribbed'],
};

/** Height, how far into the room, and the lean at t metres up a wall that rises straight and then curls in overhead. */
const cove = (from: number, to?: number) => {
  const straight = SPRING - from;
  return (t: number): [number, number, number] => { if (to !== undefined || t <= straight) return [from + t, 0, 0]; const a = (t - straight) / COVE; return [SPRING + Math.sin(a) * COVE, (1 - Math.cos(a)) * COVE, a]; };
};
/** Which way is into the room from plan edge i, and where a corner moves to for each metre inward: a true mitre. */
const N = PUMP_PLAN.length, corner = (i: number) => PUMP_PLAN[(i + N) % N]!;
export const inward = (i: number): V2 => { const a = corner(i), c = corner(i + 1), l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; };
export const mitre = (i: number): V2 => { const p = inward(i - 1), q = inward(i), k = 1 + p[0] * q[0] + p[1] * q[1]; return [(p[0] + q[0]) / k, (p[1] + q[1]) / k]; };

/** Plan edge i as a surface. s runs along the wall; every level of it is cut off square at the mitres. */
function coved(i: number, from: number, to?: number): Surface {
  const a = corner(i), c = corner(i + 1), n = inward(i), ma = mitre(i), mc = mitre(i + 1), L = Math.hypot(c[0] - a[0], c[1] - a[1]), shape = cove(from, to);
  return {
    length: L, height: to !== undefined ? to - from : SPRING - from + COVE * ROUND,
    normal: (_, t) => { const r = shape(t)[2]; return [n[0] * Math.cos(r), -Math.sin(r), n[1] * Math.cos(r)]; },
    at: (s, t, lift = 0) => {
      const [y, into, r] = shape(t), u = s / L, d = lift * Math.cos(r);
      return [(a[0] + ma[0] * into) * (1 - u) + (c[0] + mc[0] * into) * u + n[0] * d, y - Math.sin(r) * lift, (a[1] + ma[1] * into) * (1 - u) + (c[1] + mc[1] * into) * u + n[1] * d];
    },
  };
}
/** The seam where edge i starts, for the frame that stands in the corner: s runs square to the mitre. */
function seam(i: number, from: number, to?: number): Surface {
  const v = corner(i), m = mitre(i), k = Math.hypot(m[0], m[1]), d: V2 = [m[0] / k, m[1] / k], shape = cove(from, to);
  const lean = (r: number): V2 => { const h = Math.cos(r), y = k * Math.sin(r), l = Math.hypot(h, y); return [h / l, y / l]; };
  return {
    length: 1, height: to !== undefined ? to - from : SPRING - from + COVE * ROUND,
    normal: (_, t) => { const [h, y] = lean(shape(t)[2]); return [d[0] * h, -y, d[1] * h]; },
    at: (s, t, lift = 0) => { const [y, into, r] = shape(t), [h, drop] = lean(r); return [v[0] + m[0] * into + d[0] * h * lift + d[1] * s, y - drop * lift, v[1] + m[1] * into + d[1] * h * lift - d[0] * s]; },
  };
}

/** The bracket a big frame lands on, clear over everyone's head. Its back is on z = 0. */
function corbel(): Part {
  const p = new Part();
  p.add('castGrey', plate([[-0.26, -0.72], [0.26, -0.72], [0.3, 0.1], [-0.3, 0.1]], 0.05, { c: 0.01 }).translate(0, 0, 0.09), { slide: true, frost: 0.3 });
  for (const x of [-0.17, 0, 0.17]) p.add('castGrey', plate([[0, -0.62], [0.12, -0.62], [0.5, -0.02], [0.5, 0.1], [0, 0.1]], 0.05, { back: true }).rotateY(-Math.PI / 2).translate(x + 0.025, 0, 0.05), { frost: 0.3 });
  p.add('castGrey', box(0.6, 0.09, 0.56, 0.014).translate(0, 0.13, 0.28), { slide: true, frost: 0.45 });
  for (const x of [-0.21, 0.21]) for (const y of [-0.6, -0.3, 0]) p.add('stainless', hexBolt(0.026).translate(x, y, 0.09), { frost: 0.3 });
  fringe(p, [-0.28, 0.08, 0.54], [0.28, 0.08, 0.54], { max: 0.34, cover: 0.7, density: 9, seed: 4 });
  return p;
}

const RIB = 0.46;
/** One wall's upper storey: tall panels in lots between box frames, the frames' slots, and the light strips. */
function upperWall(b: LevelBuilder, edge: number, from: number, to?: number) {
  const f = coved(edge, from, to), joint = seam(edge, from, to), L = f.length, bays = Math.max(1, Math.round(L / 4.1)), step = L / bays, p = new Part(), S = (s: number) => s, seed = edge * 7 + 1;
  const back = Math.max(1, Math.ceil(f.height / 2.35)), rows = Array.from({ length: back + 1 }, (_, j) => f.height * j / back);
  for (let i = 0; i < bays; i++) for (let j = 0; j < back; j++) {
    const s0 = S(i * step), s1 = S((i + 1) * step), t0 = rows[j]!, t1 = rows[j + 1]!, curved = to === undefined && t1 > SPRING - from + 0.3;
    const step2: [number, number] = curved ? [2, 0.5] : [99, 99];
    p.add('black', upright(f, (s0 + s1) / 2, t0, t1, (s1 - s0) / 2, 0.004, step2[1]), { shade: 0.6, shadow: false });
    const lot = hash(seed, i, j), paint: Paint = curved ? (lot < 0.5 ? 'sageDark' : lot < 0.85 ? 'sageGrey' : 'cladSage') : lot < 0.28 ? 'sageLight' : lot < 0.62 ? 'sage' : lot < 0.8 ? 'cladSage' : 'sageGrey';
    const cuts = hash(seed, i, j, 3) < 0.42 ? [s0, s0 + step * (lot < 0.5 ? 0.36 : 0.64), s1] : [s0, s1];
    for (let k = 1; k < cuts.length; k++) {
      p.add(paint, bentPanel(f, cuts[k - 1]!, cuts[k]!, t0, t1, { lift: 0.07 + pick(-0.004, 0.004, seed, i, j, k), gap: 0.014, step: step2 }), { shade: pick(0.86, 1.1, seed, i, j, k), slide: [pick(0, 7, seed, i, j), pick(0, 7, seed, k, j)], frost: pick(0.02, 0.24, seed, i, j, k + 5) });
      // Pressed stiffeners across the bigger sheets.
      if (!curved && cuts[k]! - cuts[k - 1]! > 1.6 && hash(seed, i, j, 8) < 0.6) for (const e of [0.33, 0.67]) p.add(paint, strip(f, cuts[k - 1]! + 0.3, cuts[k]! - 0.3, t0 + (t1 - t0) * e, 0.05, 0.095, 99), { slide: true, shadow: false });
    }
    if (!curved && lot > 0.55 && j < 3) p.mergeAt(new Part().decal({ kind: 'drip', w: pick(0.8, 2, seed, i, j), h: pick(1, 2, seed, j, i), seed: i + j, strength: 0.3 }, 0, 0, 0), onSurface(f, s0 + step * pick(0.3, 0.7, seed, i, j, 9), t1 - 1, 0.078));
  }
  for (const t of rows.slice(1, -1)) p.add('aluminiumDark', strip(f, S(0), S(L), t, 0.05, 0.12, 4), { slide: true, frost: 0.2, shadow: false });
  // Big ring frames, with holes cut in their webs, on corbels over head height.
  for (let i = 0; i < bays; i++) { // the next wall's first frame stands in the far corner
    const end = i === 0, s = end ? 0 : i * step, on = end ? joint : f;
    const coat = { slide: true as const, frost: 0.16, shade: pick(0.92, 1.06, seed, i, 3) }, t0 = 0.0, t1 = f.height;
    const bend0 = to === undefined ? Math.max(0, SPRING - from) : t1;
    for (const [lo, hi, step3] of [[t0, bend0, 99], [bend0, t1, 0.6]] as const) if (hi - lo > 0.05) {
      p.add('galvDark', upright(on, s, lo, hi, end ? 0.232 : 0.21, 0.13, step3), coat);
      p.add('aluminiumDark', upright(on, s, lo, hi, end ? 0.17 : 0.135, RIB, step3), coat);
      p.add('aluminium', upright(on, s, lo, hi, end ? 0.21 : 0.175, RIB + 0.03, step3), coat);
    }
    // Lightening holes, as dark lozenges on the webs.
    const holes = new Faces();
    for (let t = 0.5; t < t1 - 0.5; t += 0.95) for (const side of [-1, 1]) {
      const m = onSurface(on, s, t, 0).multiply(new THREE.Matrix4().makeRotationY(side * Math.PI / 2).setPosition(side * ((end ? 0.17 : 0.135) + 0.006), 0, RIB * 0.6));
      const q = ([[-0.09, -0.2], [0.09, -0.2], [0.13, -0.12], [0.13, 0.12], [0.09, 0.2], [-0.09, 0.2], [-0.13, 0.12], [-0.13, -0.12]] as V2[]).map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(m).toArray()), nn = new THREE.Vector3(0, 0, 1).transformDirection(m).toArray();
      for (let k = 1; k < 7; k++) holes.tri({ p: q[0]!, n: nn, uv: [0, 0] }, { p: q[k]!, n: nn, uv: [1, 0] }, { p: q[k + 1]!, n: nn, uv: [1, 1] });
    }
    p.add('black', holes.build(), { shadow: false });
    for (let t = 0.3; t < Math.min(6, t1); t += 0.95) for (const k of [-1, 1]) p.add('stainless', hexBolt(0.022).applyMatrix4(onSurface(on, s + k * 0.12, t, RIB + 0.03)), { frost: 0.2, shadow: false });
    if (from < STOREY + 1) p.mergeAt(corbel(), onSurface(on, s, 0.02, 0));
  }
  p.place(b, [0, 0, 0]);
  return f;
}

/** Inset of the plan where the coves end: the compression ring. */
function crown(): { ring: Outline; roof: Outline } {
  const inset = (1 - Math.cos(ROUND)) * COVE;
  const ring = PUMP_PLAN.map((v, i): [number, number] => { const m = mitre(i); return [v[0] + m[0] * inset, v[1] + m[1] * inset]; });
  // West of the belly's face there is no ceiling to see.
  const roof: Outline = [[156.9, -77], [158.9, -60], [155.9, -43], [154.2, -39.2], ring[9]!, ring[8]!, ring[7]!, ring[6]!, ring[5]!, ring[4]!, ring[3]!, ring[2]!].reverse() as Outline;
  return { ring, roof };
}

/** Cross girder hung under the roof: a deep box with round holes and stiffeners. x from 0 to `L`, its top at y = 0. */
function girder(L: number, seed: number): Part {
  const p = new Part(), D = 0.95, n = Math.round(L / 1.5), pitch = L / n;
  const web = plate([[0, -D + 0.05], [L, -D + 0.05], [L, 0], [0, 0]], 0.05, { back: true, c: 0.003, holes: Array.from({ length: n }, (_, i) => Array.from({ length: 12 }, (_, k): V2 => { const a = k / 12 * Math.PI * 2; return [(i + 0.5) * pitch + Math.cos(a) * 0.3, -D * 0.5 + Math.sin(a) * 0.3]; })) });
  p.add('sageDark', web.translate(0, 0, 0.025), { slide: true, frost: 0.12 });
  for (const y of [-D, -0.06]) p.add('sageDark', box(L, 0.05, 0.44, 0.008, { open: ['+x', '-x'] }).translate(L / 2, y + 0.025, 0), { slide: true, frost: 0.18, shade: pick(0.9, 1.05, seed, y) });
  for (let i = 0; i <= n; i += 2) p.add('sageDark', box(0.03, D - 0.1, 0.36, 0.004).translate(Math.min(L - 0.02, Math.max(0.02, i * pitch)), -D / 2, 0), { frost: 0.12 });
  for (let i = 1; i < n; i += 2) for (const s of [-1, 1]) p.add('stainless', hexBolt(0.022).rotateX(Math.PI / 2).translate(i * pitch, -D, s * 0.14), { shadow: false });
  return p;
}

/** The Jacket Lane from below and beside: quilted silver rolling under into a sage soffit. */
function belly(b: LevelBuilder) {
  const p = new Part(), line: Outline = [[152.0, -77.98], [157, -77], [159, -60], [156, -43], [153, -36.3]], R = 1.1, H = ROOF - SOFFIT_UNDER;
  // The face leans out over the rim a little as it falls, then rounds under.
  const base = drumWall(line, 0, 100), last = H - R + R * 1.45;
  const shape = (t: number): [number, number, number] => { if (t <= H - R) return [ROOF - t, 0.55 * Math.sin(t / (H - R) * Math.PI / 2), 0]; const a = (t - (H - R)) / R; return [SOFFIT_UNDER + R - Math.sin(a) * R, 0.55 - (1 - Math.cos(a)) * R, a]; };
  const f: Surface = {
    length: base.length, height: last,
    normal: (s, t) => { const n = base.normal(s, 1), a = shape(t)[2]; return [n[0] * Math.cos(a), -Math.sin(a), n[2] * Math.cos(a)]; },
    at: (s, t, lift = 0) => { const [y, into, a] = shape(t), n = base.normal(s, 1), q = base.at(s, 0, 0), d = into + lift * Math.cos(a) - 0.5; return [q[0] + n[0] * d, y - Math.sin(a) * lift, q[2] + n[2] * d]; },
  };
  quilt(p, f, { cell: 1.7, puff: 0.24, grid: 6, strap: 2, rib: 3, seed: 21, frost: 0.14, frame: 'sageDark', metal: 'aluminium' });
  // Copper trace heating along the turn, and the sage border the silver tucks into.
  for (const [t, r, paint] of [[H - R - 0.28, 0.035, 'copper'], [H - R - 0.4, 0.022, 'copper'], [H - R - 0.54, 0.05, 'pvcGrey']] as const) {
    const pts = Array.from({ length: Math.ceil(f.length / 0.5) + 1 }, (_, i) => f.at(Math.min(f.length, i * 0.5), t, 0.34));
    p.add(paint, tube(pts, r, 8, { swap: true }), { slide: true, frost: 0.2 });
  }
  p.add('sageDark', strip(f, 0, f.length, last - 0.14, 0.15, 0.3), { slide: true, frost: 0.2 });
  p.place(b, [0, 0, 0]);
  // Its underside: a plated floor, on joists, with service hatches.
  ceiling(b, { outline: SOFFIT.map(([x, z]): [number, number] => [x > 152.5 ? x - 0.9 : x, z]), y: SOFFIT_UNDER + 0.02, beams: 'x', seed: 5, style: { panel: 'sage', beam: 'aluminiumDark', pitch: 3.2, bay: 2.4, frost: 0.22, coffers: ['panel', 'panel', 'panel', 'quilt', 'panel', 'perf'], far: true } });
}

export function pumpHallShell(b: LevelBuilder, door: Opening) {
  walls(b, { outline: PUMP_PLAN, floor: PUMP_FLOOR, roof: STOREY, style: HALL_WALL, seed: 40, services: 'mixed' });
  // The belt between the storeys: a channel, and the cable tray that rides on it.
  for (const run of runs(PUMP_PLAN)) {
    const p = new Part();
    const L = run.length, x0 = 0.05, w = L - 0.1, over = run.edge === door.edge ? door.along - door.width / 2 - 0.4 : w;
    for (const [a, len] of run.edge === door.edge ? [[x0, over], [door.along + door.width / 2 + 0.4, L - door.along - door.width / 2 - 0.45]] : [[x0, w]]) {
      if (len! < 0.4) continue;
      p.add('aluminiumDark', barX([[0, 0], [0.3, 0], [0.3, 0.05], [0.24, 0.07], [0.24, 0.27], [0.3, 0.29], [0.3, 0.34], [0, 0.34]], len!, { bevel: 0.008 }).translate(a!, STOREY - 0.02, 0), { slide: true, frost: 0.3 });
      for (let x = 0.5; x < len!; x += 1.4) p.add('stainless', hexBolt(0.022).translate(a! + x, STOREY + 0.15, 0.24), { frost: 0.2 });
      if (hash(run.edge, 5) < 0.75) fringe(p, [a!, STOREY - 0.02, 0.29], [a! + len!, STOREY - 0.02, 0.29], { max: 0.3, cover: 0.3, density: 4, seed: run.edge });
    }
    p.place(b, run.matrix);
  }
  const deckTop = TENDING_DECK + 4.75;
  // The storey you arrive on has the door in it, and walls of its own.
  const north = PUMP_PLAN[4]!, east = PUMP_PLAN[5]!;
  walls(b, { outline: [north, east], open: true, floor: TENDING_DECK + 0.006, roof: deckTop, style: HALL_WALL, seed: 77, services: 'cables', openings: [{ ...door, edge: 0 }] });
  for (let e = 0; e < PUMP_PLAN.length; e++) {
    const west = e === 0 || e === 1 || e === 10 || e === 11;
    upperWall(b, e, e === 4 ? deckTop : STOREY + 0.3, west ? SOFFIT_UNDER : undefined);
  }

  const { ring, roof } = crown(), y = SPRING + Math.sin(ROUND) * COVE;
  // The compression ring all the frames push against.
  const p = new Part(), round = [ring[9]!, ring[8]!, ring[7]!, ring[6]!, ring[5]!, ring[4]!, ring[3]!, ring[2]!];
  for (let i = 1; i < round.length; i++) {
    const a = round[i - 1]!, c = round[i]!, L = Math.hypot(c[0] - a[0], c[1] - a[1]), q = new Part();
    q.add('aluminiumDark', barX([[-0.4, -0.18], [0.24, -0.18], [0.3, -0.12], [0.3, 0.3], [-0.4, 0.3]], L + 0.24, { bevel: 0.012 }).translate(-0.12, 0, 0), { slide: true, frost: 0.2 });
    for (let x = 0.6; x < L; x += 1.2) q.add('stainless', hexBolt(0.024).translate(x, 0.02, 0.3), { shadow: false });
    p.merge(q, c[0], y, c[1], -Math.atan2(c[1] - a[1], c[0] - a[0]) + Math.PI);
  }
  // The deck over it all, so nothing shows past the coffers where the plan runs off at an angle.
  p.add('sageDark', plate(PUMP_PLAN.map(([x, z]): V2 => [x, z]).reverse(), 0.02, { back: true }).rotateX(Math.PI / 2).translate(0, ROOF + 0.09, 0), { slide: true, shade: 0.55, shadow: false });
  p.place(b, [0, 0, 0]);
  // Two aisles of standby panels, most of them still burning; the coffers between are panels, vents and bare joists.
  const aisle = (x: number) => Math.abs(x - 168) < 1.6 || Math.abs(x - 181) < 1.6;
  ceiling(b, {
    outline: roof, y: ROOF, beams: 'x', seed: 9,
    style: { panel: 'sageDark', beam: 'aluminiumDark', pitch: 3.6, bay: 3, frost: 0.2, coffers: ['panel', 'panel', 'panel', 'quilt', 'panel', 'panel', 'perf'], far: true },
    coffer: (x, z) => aisle(x) && Math.floor(z / 3.6) % 2 === 0 ? 'light' : undefined,
    light: (x, z) => hash(Math.round(x), Math.round(z), 3) < 0.22 ? { color: COLD, strength: 0.12 } : { color: hash(Math.round(z), 8) < 0.3 ? COLD : JADE, strength: 2.6 },
  });
  // Cross girders from ring to ring.
  for (const [i, z] of [-90, -80.5, -71, -61.5, -52, -43].entries()) {
    const hits: number[] = []; roof.forEach((v, k) => { const w = roof[(k + 1) % roof.length]!; if ((v[1] > z) !== (w[1] > z)) hits.push(v[0] + (z - v[1]) / (w[1] - v[1]) * (w[0] - v[0])); });
    hits.sort((m, n) => m - n); if (hits.length < 2) continue;
    girder(hits[hits.length - 1]! - hits[0]!, i).place(b, [hits[0]!, ROOF - 0.3, z]);
  }
  // Extract ducts down the length of the roof, between the light aisles.
  duct(44, 1.1, 0.75, { frost: 0.2 }).place(b, [174.6, ROOF - 1.3, -45], Math.PI / 2);
  belly(b);
}
