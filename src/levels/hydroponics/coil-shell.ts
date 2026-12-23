// The Coil Vault's shell: seventeen metres of pale cold-room wall in stages, a silver dome of quilted insulation on
// curved hull ribs, the lamp ring at its crown, and the ducts that bring the garden's wet air in. Draws only: the
// blockout's walls and roof still carry the collision (coil-vault.ts).
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { Tiered } from '../../render/tiers';
import { COIL_PIT, COIL_PLAN, COIL_ROOF, COIL_TOP } from './coil-layout';
import { GALLERY_FLOOR } from './gallery-layout';
import { fringe, glaze, skirt } from '../kit/ice';
import { gauge } from '../kit/pipes';
import { bulkhead, growStrip, panelLight, ROSE } from '../kit/fixtures';
import { ICE } from '../../render/materials/ring-extras';
import { SHEET } from '../../render/materials/sheet-ice';
import { RING } from '../../render/materials/ring';
import { hash, Part, pick, put, type Paint } from '../kit/paint';
import { hexBolt, panel, type PanelKind } from '../kit/panels';
import { runs, type Opening, type Run } from '../kit/run';
import { barX, box, Faces, plate, rib, rod, tube, turn, type V2, type V3, type Vert } from '../kit/shape';
import { doorSurround, ringFrame, PLANT_WALL } from '../kit/walls';

/** Everywhere you can stand: a rectangle, and the heights of its two ends (along x, or along z). */
const STAND: [x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, along?: 'z'][] = [
  [42, 82, -35, 8, COIL_PIT, COIL_PIT], [73.5, 82, -20, 2.5, 11.8, 11.8], [44.7, 55.5, -3, 5.2, 14.8, 14.8], [55.5, 73.5, 2.5, 5.2, 14.8, 7.8],
  [43.2, 72.7, -24.2, -20, 16.8, 16.8], [48, 54, -20, -3, 16.8, 14.8, 'z'], [63.8, 72.5, -35, -32.2, 19.8, 19.8],
];
/** Can you put your nose within `d` metres of here? Bolts and hatches are only worth building where you can. */
function near(x: number, y: number, z: number, d = 3.4) {
  return STAND.some(([x0, x1, z0, z1, y0, y1, along]) => {
    const t = along === 'z' ? (z - z0) / (z1 - z0) : (x - x0) / (x1 - x0), floor = y0 + (y1 - y0) * Math.max(0, Math.min(1, t)), eye = floor + 1.6;
    return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(eye - 1.5 - y, 0, y - eye - 0.8), Math.max(z0 - z, 0, z - z1)) < d;
  });
}

/** Where the wall ends and the dome begins, and the height of its crown. */
export const SPRING = 23.5, CROWN = 31.25;
export const DOME: [number, number] = [62.3, -14.2];
export const CROWN_R = 4.4;
export const COLD_WHITE = 0xe3f1ff, STANDBY = 0xa6ecc6, WORK = 0xffb566;
const RISE = CROWN - SPRING;

export const DOORWAYS: Opening[] = [
  { edge: 2, along: 3, width: 4.8, bottom: GALLERY_FLOOR, top: GALLERY_FLOOR + 2.8 },
  { edge: 11, along: 14.5, width: 4.8, bottom: COIL_TOP, top: COIL_TOP + 3 },
];
const STYLE = { ...PLANT_WALL, frame: 'aluminiumDark' as Paint, metal: 'aluminium' as Paint, frost: 0.34, haunch: 0, plainAbove: true };

/** How far the wall is from the dome's axis in the direction of (x, z). */
function reach(x: number, z: number) {
  const dx = x - DOME[0], dz = z - DOME[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  let best = 40;
  COIL_PLAN.forEach(([ax, az], i) => {
    const [bx, bz] = COIL_PLAN[(i + 1) % COIL_PLAN.length]!, ex = bx - ax, ez = bz - az, det = ux * -ez + uz * ex;
    if (Math.abs(det) < 1e-9) return;
    const px = ax - DOME[0], pz = az - DOME[1], t = (px * -ez + pz * ex) / det, s = (ux * pz - uz * px) / det;
    if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.min(best, t);
  });
  return best;
}
/** Height of the dome's inner face over a place on the plan. */
export function domeY(x: number, z: number) {
  const d = Math.hypot(x - DOME[0], z - DOME[1]) - CROWN_R;
  if (d <= 0) return CROWN;
  return SPRING + RISE * Math.sqrt(Math.max(0, 1 - (d / Math.max(0.1, reach(x, z) - CROWN_R)) ** 2));
}

/** A box beam between two points, its depth hanging along `down`. */
export function strut(p: Part, a: V3, c: V3, w: number, h: number, paint: Paint, o: { frost?: number; up?: V3; shade?: number } = {}) {
  const from = new THREE.Vector3(...a), x = new THREE.Vector3(...c).sub(from), L = x.length();
  if (L < 0.02) return;
  x.divideScalar(L);
  const y = new THREE.Vector3(...(o.up ?? [0, 1, 0])); y.addScaledVector(x, -y.dot(x));
  if (y.lengthSq() < 1e-4) y.set(1, 0, 0).addScaledVector(x, -x.x);
  y.normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(from);
  p.add(paint, box(L, h, w, Math.min(0.012, w * 0.15, h * 0.15)).translate(L / 2, 0, 0).applyMatrix4(m), { slide: true, frost: o.frost, shade: o.shade });
}

interface Bay { run: Run; x0: number; x1: number; index: number; seed: number; first: boolean; last: boolean }
function bays(): Bay[] {
  return runs(COIL_PLAN, { openings: DOORWAYS }).flatMap((run) => {
    const n = Math.max(1, Math.round(run.length / 2.75)), step = run.length / n;
    return Array.from({ length: n }, (_, i): Bay => ({
      run, index: i, x0: i * step, x1: (i + 1) * step, seed: hash(run.edge, i, 77), first: i === 0, last: i === n - 1,
    }));
  });
}

/** Paints that never cast: bolts, rime, cable, linings. They'd cost more in shadow than in the picture. */
const NO_SHADOW = new Set(['stainless', 'frost', 'rubber', 'rubberGrey', 'black', 'copper', 'verdigris', 'quilt', 'perf']);
/** Build with every merged piece filed by where it stands, so that half the room behind you isn't drawn. A lamp draws what
 * casts six times over: walls and dome lean on the plain shell in `buildShadowShell`, and only the walkways and machines
 * (`casts`) throw shadows of their own. */
export function bySector(b: LevelBuilder, casts: boolean, build: () => void) {
  const geo = b.geo, mid = new THREE.Vector3(), size = new THREE.Vector3();
  const sector = (x: number, y: number, z: number, ice: boolean) => {
    const level = y > SPRING - 0.6 ? 'dome' : y > 14.8 ? 'high' : 'low';
    return ice ? `coil-ice-${level}-${level === 'dome' || x > DOME[0]}-${level === 'dome' || z > DOME[1]}` : level === 'dome' ? `coil-dome-${x > DOME[0]}-${z > DOME[1]}` : `coil-${level}-${Math.floor((x - 41) / 14)}-${Math.floor((z + 36) / 15)}`;
  };
  b.geo = (mat, g, o) => {
    const ice = mat === ICE || mat === SHEET;
    if (mat !== RING && !ice) return geo.call(b, mat, g, o);
    const castShadow = casts && !ice && o?.castShadow !== false && !NO_SHADOW.has(String(g.userData.skin ?? '').split(':')[1]!);
    const send = (piece: THREE.BufferGeometry, batch: string) => geo.call(b, mat, piece, { ...o, batch: `${batch}${castShadow}`, castShadow });
    // A kit shape is culled by its own cells, and cutting it up would lose its coarse version (render/tiers.ts).
    if (g instanceof Tiered) return send(g, ice ? 'coil-ice' : 'coil');
    g.computeBoundingBox(); g.boundingBox!.getCenter(mid); g.boundingBox!.getSize(size);
    if (Math.max(size.x, size.y, size.z) < 7) return send(g, sector(mid.x, mid.y, mid.z, ice));
    // Something that goes round the room: deal out its triangles.
    const loose = g.index ? g.toNonIndexed() : g, p = loose.getAttribute('position'), bins = new Map<string, number[]>();
    for (let i = 0; i < p.count; i += 3) {
      const key = sector((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, ice);
      const bin = bins.get(key); if (bin) bin.push(i, i + 1, i + 2); else bins.set(key, [i, i + 1, i + 2]);
    }
    for (const [key, list] of bins) {
      const piece = new THREE.BufferGeometry().setIndex(list);
      for (const [name, a] of Object.entries(loose.attributes)) piece.setAttribute(name, a);
      const cut = piece.toNonIndexed(); cut.userData = g.userData;
      send(cut, key);
    }
  };
  try { build(); } finally { b.geo = geo; }
}

/** What of a rectangle on the wall is left round its doorways. */
function clear(run: Run, x0: number, x1: number, y0: number, y1: number, margin = 0.14) {
  let left = [[x0, x1, y0, y1] as [number, number, number, number]];
  for (const g of run.gaps) left = left.flatMap(([a, c, lo, hi]) => {
    const gx0 = g.from - margin, gx1 = g.to + margin, gy0 = g.bottom - margin, gy1 = g.top + margin;
    if (gx0 >= c || gx1 <= a || gy0 >= hi || gy1 <= lo) return [[a, c, lo, hi]];
    const out: [number, number, number, number][] = [];
    if (gx0 > a) out.push([a, gx0, lo, hi]);
    if (gx1 < c) out.push([gx1, c, lo, hi]);
    const m0 = Math.max(a, gx0), m1 = Math.min(c, gx1);
    if (gy0 > lo) out.push([m0, m1, lo, gy0]);
    if (gy1 < hi) out.push([m0, m1, gy1, hi]);
    return out;
  });
  return left.filter(([a, c, lo, hi]) => c - a > 0.06 && hi - lo > 0.06);
}

/** The wall's stages from the pit up: each has its own cladding, so seventeen metres never read as one sheet. */
interface Stage { y0: number; y1: number; rows: number; paints: Paint[]; kinds: PanelKind[]; frost: number }
const P = COIL_PIT;
const STAGES: Stage[] = [
  // Below the walkway: wash-down cladding, thick with rime where the cold air settles.
  { y0: P + 0.34, y1: P + 2.98, rows: 2, paints: ['clad', 'clad', 'aluminium'], kinds: ['plain', 'ribbed', 'plain', 'plain', 'hatch', 'ribbed'], frost: 0.5 },
  // The service level, worked on from the walkway: access panels.
  { y0: P + 4.02, y1: P + 6.55, rows: 2, paints: ['sageLight', 'sageLight', 'sage', 'white'], kinds: ['plain', 'pressed', 'hatch', 'plain', 'vent', 'split'], frost: 0.24 },
  { y0: P + 7.05, y1: P + 9.85, rows: 2, paints: ['white', 'white', 'whiteCool', 'aluminium'], kinds: ['pressed', 'plain', 'ribbed', 'plain', 'hatch', 'plain'], frost: 0.2 },
  { y0: P + 10.2, y1: P + 12.95, rows: 2, paints: ['clad', 'aluminium', 'white', 'aluminium'], kinds: ['ribbed', 'plain', 'pressed', 'perf', 'plain'], frost: 0.26 },
];
const QUILT: [number, number] = [P + 13.35, SPRING - 0.55];
/** Troughs that carry pipe round the room, and the ledges over them. */
const PIPE_BAND: [number, number] = [P + 3.05, P + 3.72], TRAY_BAND: [number, number] = [P + 6.6, P + 7.0];
const LEDGES = [P + 3.76, P + 9.92, P + 13.02];

/** One pillow of quilted foil in the wall's plane: puffed between its hems, dark where it is stitched down. */
function pillow(p: Part, x0: number, x1: number, y0: number, y1: number, z: number, seed: number, frost: number, paint: Paint = 'quilt') {
  const nx = Math.max(1, Math.round((x1 - x0) / 0.95)), ny = Math.max(1, Math.round((y1 - y0) / 0.95)), n = 3, f = new Faces();
  const w = (x1 - x0) / nx, h = (y1 - y0) / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const puff = pick(0.045, 0.085, seed, i, j);
    const at = (a: number, c: number): Vert => {
      const u = a / n, v = c / n, su = Math.sin(Math.PI * u), sv = Math.sin(Math.PI * v), k = Math.sqrt(Math.max(0, su * sv));
      const du = -puff * Math.cos(Math.PI * u) * Math.sqrt(sv) * 1.5 / w, dv = -puff * Math.cos(Math.PI * v) * Math.sqrt(su) * 1.5 / h, l = Math.hypot(du, dv, 1);
      return { p: [x0 + (i + u) * w, y0 + (j + v) * h, z + puff * k], n: [du / l, dv / l, 1 / l], uv: [(i + u) * w, (j + v) * h], shade: 0.62 + 0.42 * k };
    };
    for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) f.quad(at(a, c), at(a + 1, c), at(a + 1, c + 1), at(a, c + 1));
  }
  p.add(paint, f.build(), { slide: [pick(0, 4, seed, 1), pick(0, 4, seed, 2)], frost });
}

function wallBay(b: LevelBuilder, { run, x0, x1, seed, first, last, index }: Bay) {
  const p = new Part(), end = 0.085, a = x0 + (first && run.turn[0] > 0.1 ? end : 0), c = x1 - (last && run.turn[1] > 0.1 ? end : 0), w = c - a, mid = (a + c) / 2;
  const close = (y: number, d?: number) => { const [x, , z] = run.at(mid, 0, 0.1); return near(x, y, z, d); };
  const back = (lo: number, hi: number) => clear(run, a, c, lo, hi).forEach(([p0, p1, q0, q1]) =>
    p.add('aluminiumDark', box(p1 - p0, q1 - q0, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate((p0 + p1) / 2, (q0 + q1) / 2, 0.002), { shade: 0.5, frost: 0.1 })); // black seams would crawl from across the pit
  back(P, SPRING);
  STAGES.forEach(({ y0, y1, rows, paints, kinds, frost }, s) => {
    const step = (y1 - y0) / rows, bank = hash(run.edge, Math.floor(index / 2), s), paint = paints[Math.floor(bank * paints.length)]!;
    for (let r = 0; r < rows; r++) {
      const tall = rows === 2 && r === 0 && hash(seed, s, 3) < 0.3, hi = tall ? y1 : y0 + (r + 1) * step;
      if (r === 1 && hash(seed, s, 3) < 0.3) continue;
      const cols = w > 2 && hash(seed, s, r, 4) < 0.62 ? 2 : 1, cut = cols === 2 ? pick(0.36, 0.64, seed, s, 9) : 1;
      for (let k = 0; k < cols; k++) for (const [p0, p1, q0, q1] of clear(run, a + w * (k ? cut : 0), k ? c : a + w * cut, y0 + r * step, hi)) {
        const far = !close((q0 + q1) / 2, 2), deal = p1 - p0 < 0.6 || q1 - q0 < 0.45 ? 'plain' : kinds[Math.floor(hash(seed, s, r, k, 5) * kinds.length)]!, kind = far && (deal === 'hatch' || deal === 'vent') ? 'pressed' : deal;
        panel(p, kind, p0, p1, q0, q1, 0.033, { paint, metal: 'stainless', seed: hash(seed, s, r, k), frost: frost * pick(0.5, 1.25, seed, s, r, k, 6), far });
      }
    }
  });
  for (const [p0, p1, q0, q1] of clear(run, a, c, ...QUILT)) pillow(p, p0, p1, q0, q1, 0.05, seed, 0.12);
  for (const y of [QUILT[0], (QUILT[0] + QUILT[1]) / 2, QUILT[1]]) for (const [p0, p1] of clear(run, a, c, y - 0.03, y + 0.03)) p.add('stainless', box(p1 - p0, 0.055, 0.03, 0.006, { open: ['-z'] }).translate((p0 + p1) / 2, y, 0.075), { slide: true, frost: 0.2 });

  // Kick plate over the perimeter drain, buried in rime.
  p.add('stainless', barX([[0, 0], [0.13, 0], [0.13, 0.05], [0.105, 0.09], [0.105, 0.3], [0, 0.31]], w, { bevel: 0.005 }).translate(a, P, 0), { slide: true, frost: 0.55 });
  // Pipe trough: chilled feed in lagging, the liquid line, and the drip main going home.
  for (const [p0, p1, q0, q1] of clear(run, a, c, ...PIPE_BAND)) {
    if (q1 - q0 < 0.5) continue;
    const L = p1 - p0;
    p.add('galvDark', box(L, q1 - q0, 0.012, 0.002, { open: ['-z', '+x', '-x'], border: 0.35 }).translate((p0 + p1) / 2, (q0 + q1) / 2, 0.02), { slide: true, shade: 0.8, frost: 0.2 });
    const line = (paint: Paint, y: number, r: number, frost: number, z = 0.04 + r) => p.add(paint, tube([[p0, y, z], [p1, y, z]], r, r > 0.04 ? 12 : 6, { swap: true }), { slide: [seed * 9, y], frost });
    line('jacket', q0 + 0.16, 0.068, 0.35); line('pvcTeal', q0 + 0.33, 0.05, 0.4); line('copper', q0 + 0.475, 0.034, 0.08, 0.09); line('rubberGrey', q0 + 0.58, 0.026, 0, 0.09); // nothing thinner: it would crawl from across the pit
    for (let x = p0 + 0.35; x < p1 - 0.1; x += 0.9) {
      p.add('galv', box(0.035, q1 - q0 - 0.03, 0.022, 0.004, { open: ['-z'] }).translate(x, (q0 + q1) / 2, 0.178), { slide: true, frost: 0.4 });
    }
    if (L > 1 && hash(seed, 41) < 0.5) p.decal({ kind: 'flow', text: hash(seed, 42) < 0.5 ? 'BRINE FEED -30C' : 'CONDENSATE RETURN', w: 0.42, h: 0.05, color: hash(seed, 42) < 0.5 ? 0x5c6a70 : 0x1f6a64 }, p0 + L * 0.55, q0 + (hash(seed, 42) < 0.5 ? 0.16 : 0.33), hash(seed, 42) < 0.5 ? 0.178 : 0.142);
  }
  // Cable trough above head height on the walkway.
  for (const [p0, p1, q0, q1] of clear(run, a, c, ...TRAY_BAND)) {
    if (q1 - q0 < 0.35) continue;
    p.add('galvDark', box(p1 - p0, q1 - q0, 0.012, 0.002, { open: ['-z', '+x', '-x'] }).translate((p0 + p1) / 2, (q0 + q1) / 2, 0.02), { slide: true, shade: 0.8, frost: 0.2 });
    p.add('rubberGrey', tube(Array.from({ length: 5 }, (_, i): V3 => [p0 + (p1 - p0) * i / 4, q0 + 0.06 - Math.sin(i / 4 * Math.PI) * pick(0.004, 0.02, seed), 0.07]), 0.04, 7, { swap: true }), {});
    p.add('pvcGrey', tube([[p0, q0 + 0.16, 0.07], [p1, q0 + 0.16, 0.07]], 0.032, 7, { swap: true }), { slide: true, frost: 0.2 });
    p.add('copper', tube([[p0, q1 - 0.1, 0.08], [p1, q1 - 0.1, 0.08]], 0.036, 8, { swap: true }), { slide: true, frost: 0.08 });
    p.add('galv', barX([[0.02, -0.01], [0.15, -0.01], [0.15, 0.045], [0.138, 0.045], [0.138, 0.004], [0.02, 0.004]], p1 - p0, { bevel: 0.002 }).translate(p0, q0, 0), { slide: true, frost: 0.35 });
  }
  // Ledges: a folded sill with frost lying on it and a fringe of ice under its lip.
  LEDGES.forEach((y, k) => {
    for (const [p0, p1, q0, q1] of clear(run, a, c, y, y + 0.24)) {
      if (q1 - q0 < 0.2) continue;
      p.add('aluminium', barX([[0, 0], [0.15, 0], [0.185, 0.03], [0.185, 0.1], [0.14, 0.14], [0.05, 0.2], [0, 0.22]], p1 - p0, { bevel: 0.005 }).translate(p0, y, 0), { slide: true, frost: 0.5 });
      if (hash(seed, k, 51) < 0.62) fringe(p, [p0 + 0.1, y, 0.175], [p1 - 0.1, y, 0.175], { max: pick(0.25, 0.75, seed, k), cover: 0.55, density: 6, seed: seed * 90 + k, far: !close(y, 2.2) });
    }
  });
  // Where meltwater found a way over a ledge it froze on the wall below.
  LEDGES.forEach((y, k) => {
    if (hash(seed, k, 61) > 0.24 || run.gaps.some((g) => g.from < c + 0.4 && g.to > a - 0.4)) return;
    glaze(p, Math.min(w - 0.5, pick(1, 2.2, seed, k, 62)), pick(1.5, 2.6, seed, k, 63), mid + pick(-0.2, 0.2, seed, k), y, 0.1, Math.floor(seed * 1000) + k, { thick: 0.62, far: !close(y - 1, 2) });
  });
  if (hash(seed, 71) < 0.8) skirt(p, a + 0.05, c - 0.05, P, 0.12, { height: pick(0.1, 0.24, seed, 72), reach: pick(0.1, 0.2, seed, 73), seed: seed * 50 });
  p.place(b, run.matrix);
}

/** Every deck you can walk along a wall from. */
const FLOORS = [COIL_PIT, GALLERY_FLOOR, 14.8, 16.8, COIL_TOP];
/** What a cold store has at hand height, a piece or two to a bay: each is fed from the troughs or read by whoever passes. */
function bayKit(b: LevelBuilder, { run, x0, x1, seed, index }: Bay) {
  if (x1 - x0 < 1.6) return;
  const p = new Part(), z = 0.092, mid = (x0 + x1) / 2;
  FLOORS.forEach((f, level) => {
    const [wx, , wz] = run.at(mid, 0, 0.1), s = hash(seed, level, 301), x = mid + pick(-0.1, 0.45, seed, level, 302);
    if (!near(wx, f + 1.6, wz, 0.5) || (level && !STAND.some(([a, c, d, e, y0]) => Math.abs(y0 - f) < 0.1 && wx > a - 0.6 && wx < c + 0.6 && wz > d - 0.6 && wz < e + 0.6)) || run.gaps.some((g) => x + 0.6 > g.from - 0.5 && x - 0.6 < g.to + 0.5 && f + 2.2 > g.bottom && f < g.top + (run.edge === 2 ? 4 : 0))) return;
    const up = PIPE_BAND[0] - f > 1 && PIPE_BAND[0] - f < 4 ? PIPE_BAND[0] : f + 2.3 < SPRING ? f + 2.28 : f + 2;
    if (s < 0.24) {
      // Defrost controller: a cabinet, its lamp and its conduit.
      p.add('white', box(0.42, 0.58, 0.15, 0.015, { open: ['-z'], border: 0.2 }).translate(x, f + 1.38, z + 0.075), { slide: true, frost: 0.2 });
      p.add('white', box(0.36, 0.5, 0.012, 0.006, { open: ['-z'] }).translate(x, f + 1.38, z + 0.156), { shade: 1.05, frost: 0.12 });
      p.add('stainless', box(0.026, 0.1, 0.022, 0.005).translate(x + 0.14, f + 1.36, z + 0.17), {});
      p.lens(box(0.03, 0.03, 0.008, 0.002).translate(x - 0.11, f + 1.55, z + 0.164), 0x8ef0b0, 1.6); p.lens(box(0.03, 0.03, 0.008, 0.002).translate(x - 0.05, f + 1.55, z + 0.164), WORK, hash(seed, 9) < 0.4 ? 2.4 : 0.3);
      p.decal({ kind: 'plate', title: 'DEFROST', lines: ['AUTO'], w: 0.17, h: 0.07 }, x - 0.06, f + 1.45, z + 0.162);
      p.add('galv', tube([[x - 0.1, f + 1.67, z + 0.05], [x - 0.1, up, z + 0.05]], 0.015, 7), { frost: 0.3 }); p.add('galv', tube([[x + 0.06, f + 1.67, z + 0.05], [x + 0.06, f + 1.85, z + 0.05], [x + 0.14, f + 1.95, z + 0.05], [x + 0.14, up, z + 0.05]], 0.011, 6), { frost: 0.3 });
    } else if (s < 0.44) {
      // Two dials on a board: brine out and back.
      p.add('aluminium', box(0.56, 0.32, 0.02, 0.008, { open: ['-z'] }).translate(x, f + 1.48, z + 0.014), { slide: true, frost: 0.22 });
      for (const k of [-1, 1]) { gauge(p, [x + k * 0.14, f + 1.4, z + 0.03], [0, 0, 1], { r: 0.075, unit: k < 0 ? 'C' : 'bar', max: k < 0 ? 40 : 10, value: k < 0 ? 0.24 : hash(seed, k) < 0.5 ? 0.3 : 0.62, stem: 0.02 }); p.add('copper', tube([[x + k * 0.14, f + 1.36, z + 0.03], [x + k * 0.14, f + 1.24, z + 0.03], [x + k * 0.05, f + 1.14, z + 0.03], [x + k * 0.05, f + 0.4, z + 0.03]], 0.008, 6), { frost: 0.3 }); }
      p.add('stainless', box(0.18, 0.05, 0.05, 0.008).translate(x, f + 0.4, z + 0.025), { frost: 0.3 });
    } else if (s < 0.6) {
      // The pole they knock the ice down with, on two hooks.
      const g = rod(0.016, 1.9, 8).rotateZ(-Math.PI / 2).translate(x - 0.95, f + 1.3, z + 0.075); p.add('amber', g, { slide: true, frost: 0.2, wear: 0.7 });
      p.add('stainless', tube([[x + 0.95, f + 1.3, z + 0.075], [x + 1.06, f + 1.31, z + 0.075], [x + 1.1, f + 1.25, z + 0.075], [x + 1.06, f + 1.18, z + 0.075]], (t) => 0.014 * (1.1 - t * 0.8), 7), { frost: 0.2 });
      for (const k of [-0.6, 0.6]) p.add('galv', tube([[x + k, f + 1.36, z], [x + k, f + 1.28, z + 0.05], [x + k, f + 1.275, z + 0.09], [x + k, f + 1.33, z + 0.105]], 0.008, 6), { frost: 0.3 });
      fringe(p, [x - 0.8, f + 1.286, z + 0.075], [x + 0.8, f + 1.286, z + 0.075], { max: 0.14, cover: 0.4, density: 10, seed: seed * 30 });
    } else if (s < 0.8) p.decal(hash(seed, level, 303) < 0.5 ? { kind: 'warning', title: 'FALLING ICE', text: 'LOOK UP BEFORE CROSSING', w: 0.5, h: 0.24 } : { kind: 'warning', title: '-30 C', text: 'NO BARE SKIN ON METAL', w: 0.44, h: 0.24 }, x, f + 1.6, z + 0.012);
    p.decal({ kind: 'stencil', text: `COIL ${run.edge % 3 + 1}`, size: 0.13, color: 0x46565a, worn: 0.35 }, x0 + (x1 - x0) * 0.82, f + 2.02 - (level ? 0.1 : 0), z + 0.012);
  });
  p.place(b, run.matrix);
}

/** The housing a door's leaf slides up into. */
function shutterBox(p: Part, a: number, c: number, y0: number, y1: number, d: number) {
  const w = c - a, x = (a + c) / 2, h = y1 - y0;
  p.add('aluminiumDark', box(w, h, d - 0.03, 0.02, { open: ['-z'] }).translate(x, y0 + h / 2, (d - 0.03) / 2), { slide: true, frost: 0.3 });
  const n = 3, step = (w - 0.12) / n, rows = h > 1.6 ? 2 : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) panel(p, i === 1 ? 'ribbed' : 'pressed', a + 0.06 + i * step, a + 0.06 + (i + 1) * step, y0 + 0.08 + j * (h - 0.16) / rows, y0 + 0.08 + (j + 1) * (h - 0.16) / rows, d - 0.045, { paint: i === 1 ? 'aluminium' : 'white', metal: 'stainless', frost: 0.25, seed: hash(i, j, a) });
  p.add('stainless', box(w + 0.08, 0.06, d + 0.03, 0.01, { open: ['-z'] }).translate(x, y1, (d + 0.03) / 2), { slide: true, frost: 0.55 });
  fringe(p, [a + 0.1, y0, d - 0.04], [c - 0.1, y0, d - 0.04], { max: 0.3, density: 8, cover: 0.6, seed: 12 + y0 });
}

/** Pipes that climb the wall beside a frame, from the trough to the ring main under the dome. */
function riser(b: LevelBuilder, run: Run, x: number, seed: number) {
  const p = new Part(), lines: [Paint, number, number][] = [['jacket', 0.055, -0.13], ['copper', 0.017, -0.035], ['pvcGrey', 0.036, 0.045], ['rubber', 0.016, 0.115]];
  for (const [paint, r, at] of lines) p.add(paint, tube([[x + at, PIPE_BAND[1] - 0.05, 0.1 + r], [x + at, SPRING - 0.3, 0.1 + r]], r, r > 0.03 ? 10 : 6, { swap: true }), { slide: [seed * 7, at], frost: paint === 'rubber' ? 0 : 0.3 });
  for (let y = PIPE_BAND[1] + 0.6; y < SPRING - 0.4; y += 1.3) {
    p.add('galv', box(0.42, 0.045, 0.03, 0.005).translate(x, y, 0.205), { slide: true, frost: 0.3 });
  }
  p.place(b, run.matrix);
}

/** What the lamps see of the walls and roof: a dozen plain boxes and a lid, just outside what you see. */
export function buildShadowShell(b: LevelBuilder) {
  for (const run of runs(COIL_PLAN, { openings: DOORWAYS })) {
    const p = new Part();
    for (const [x0, x1, y0, y1] of clear(run, -0.1, run.length + 0.1, P - 0.1, COIL_ROOF, 0)) p.add('black', box(x1 - x0, y1 - y0, 0.04, 0.002).translate((x0 + x1) / 2, (y0 + y1) / 2, -0.06), {});
    p.place(b, run.matrix, 0, { batch: 'coil-shadow-shell' });
  }
  put(b, 'black', plate(COIL_PLAN.map(([x, z]): V2 => [x, -z]), 0.06, { back: true, c: 0.002 }).rotateX(-Math.PI / 2).translate(0, COIL_ROOF + 0.1, 0), { batch: 'coil-shadow-shell' });
}

export function buildWalls(b: LevelBuilder) {
  const all = bays();
  for (const bay of all) { wallBay(b, bay); bayKit(b, bay); }
  for (const { run, x0, index, seed, first } of all) {
    const gap = run.gaps.find((g) => x0 + 0.3 > g.from && x0 - 0.3 < g.to);
    if (first) { post(b, run); continue; }
    const pieces: [number, number][] = gap ? [[P, gap.bottom - 0.2], [gap.top + 0.2 + (run.edge === 2 ? 3.75 : 0), SPRING - 0.35]] : [[P, SPRING - 0.35]];
    for (const [lo, hi] of pieces) if (hi - lo > 1) ringFrame(b, run, x0, lo, hi, STYLE, seed, lo + 2.6);
    if (!gap && index % 3 === 1 && !run.gaps.some((g) => Math.abs(x0 + 0.42 - (g.from + g.to) / 2) < 3)) riser(b, run, x0 + 0.42, seed);
  }
  for (const run of runs(COIL_PLAN, { openings: DOORWAYS })) for (const g of run.gaps) {
    // The gallery lines the same opening: ours stands a finger outside it, so the two share no plane.
    doorSurround(b, run, run.edge === 2 ? { ...g, from: g.from - 0.012, to: g.to + 0.012, top: g.top + 0.012 } : g, P, { frame: 'castGrey', metal: 'stainless', frost: 0.3 });
    const p = new Part(), mid = (g.from + g.to) / 2;
    if (run.edge === 2) shutterBox(p, g.from - 0.16, g.to + 0.16, g.top + 0.36, g.top + 3.9, 0.27); else shutterBox(p, g.from - 0.16, g.to + 0.16, g.top + 0.24, SPRING - 0.36, 0.25);
    p.merge(panelLight(1.5, 0.16, { color: WORK, strength: 2.2, wash: [1.1, 0.2] }), mid, g.top + (run.edge === 2 ? 0.62 : 0.4), 0.262);
    if (run.edge === 2) p.decal({ kind: 'stencil', text: 'TO PUMP HALL', size: 0.26, color: 0x3c4a4c, worn: 0.3 }, mid, g.top + 1.3, 0.275);
    p.decal({ kind: 'plate', title: run.edge === 2 ? 'BRINE GALLERY' : 'JACKET LANE', lines: [run.edge === 2 ? 'DECK 2 - PUMP HALL' : 'DECK 3 - TOWER HALL'], w: 0.62, h: 0.2 }, g.to + 0.62, g.bottom + 1.75, 0.09);
    p.merge(bulkhead({ color: WORK, strength: 2.4, wash: [0.8, 0.22], frost: 0.2 }, 0.12), g.to + 0.62, g.bottom + 2.2, 0.085);
    p.merge(bulkhead({ color: WORK, strength: 2.4, wash: [0.8, 0.22], frost: 0.2 }, 0.12), g.from - 0.62, g.bottom + 2.2, 0.085);
    // The lane's floor stops at its own wall's face: a plate bridges the gap between the two.
    if (run.edge !== 2) p.add('stainless', box(g.to - g.from, 0.05, 0.36, 0.006, { open: ['-y'] }).translate(mid, g.bottom - 0.019, -0.14), { slide: true, frost: 0.35 });
    p.place(b, run.matrix);
  }
}

/** Corner posts: a tapered pressing that splits the angle, one piece from the pit to the dome's ring beam. */
function post(b: LevelBuilder, run: Run) {
  const p = new Part(), turnBy = run.turn[0], h = SPRING - 0.35 - P, d = 0.15, w = 0.34;
  p.add('aluminiumDark', box(w, h, d, 0.03, { open: ['-z', '+y', '-y'] }).translate(0, P + h / 2, d / 2), { slide: true, frost: 0.35 });
  p.add('stainless', box(w * 0.36, h - 0.6, 0.014, 0.005, { open: ['-z'] }).translate(0, P + h / 2, d + 0.007), { slide: true, frost: 0.3 });
  for (let y = P + 0.5; y < SPRING - 0.6; y += 1.2) p.add('castGrey', box(w + 0.05, 0.1, d + 0.025, 0.012, { open: ['-z'] }).translate(0, y, (d + 0.025) / 2), { frost: 0.45 });
  const at = new Part(), a = turnBy / 2;
  at.merge(p, Math.sin(a) * 0.055, 0, Math.cos(a) * 0.055, a);
  at.place(b, run.matrix);
}

/** Lights bolted to the wall: standby panels at each working level, and three rose tubes at the ducts, the germicidal
 * lamps that kept the wet air clean. */
export function buildWallLights(b: LevelBuilder) {
  const byEdge = new Map(runs(COIL_PLAN, { openings: DOORWAYS }).map((r) => [r.edge, r]));
  const put = (edge: number, x: number, y: number, w: number, strength = 1.5) => {
    const p = new Part(), run = byEdge.get(edge)!;
    p.merge(panelLight(w * 1.15, 0.3, { color: STANDBY, strength: strength * 1.5, wash: [3.3, 0.85], frost: 0.45, housing: 'aluminium' }), x, y, 0.118); // proud of every panel, or the wash fights with them
    p.place(b, run.matrix);
  };
  // Pit level, then the walkway's own headlights, then high up.
  put(10, 4.1, P + 2.2, 1.15); put(9, 6.6, P + 2.2, 1.15); put(8, 6.4, P + 2.2, 1.15); put(7, 6.2, P + 2.2, 1.15); put(6, 4.7, P + 2.2, 1.15); put(6, 10.4, P + 2.2, 1.15);
  put(5, 3.6, P + 2.2, 1.15); put(0, 6.9, P + 2.2, 1.15); put(11, 4.1, P + 2.2, 1.15); put(11, 17.1, P + 2.2, 1.15);
  put(4, 5.2, P + 6.1, 1.3, 2); put(3, 4.1, P + 6.1, 1.3, 2); put(5, 7.4, P + 6.1, 1.3); put(0, 4.2, P + 6.1, 1.3); put(11, 6.7, P + 6.1, 1.3); put(11, 14.4, P + 6.1, 1.3);
  put(7, 9, P + 9.3, 1.3, 2); put(8, 9, P + 9.3, 1.3); put(9, 3.9, P + 11.4, 1.3, 2); put(10, 5.7, P + 11.4, 1.3); put(6, 7.4, P + 11.4, 1.3); put(4, 7.8, P + 11.4, 1.3); put(1, 2, P + 11.4, 1.1);
  for (const [edge, x, y] of [[10, 4.2, P + 12.2], [0, 3.4, P + 12.2], [6, 4.6, P + 12.2]] as const) {
    const p = new Part(); p.merge(growStrip(1.7, { color: ROSE, strength: 2.6, wash: [2.0, 0.24], frost: 0.35 }), x, y, 0.115); p.place(b, byEdge.get(edge)!.matrix);
  }
}

export function buildDome(b: LevelBuilder) {
  // Ribs stand on the wall's bay lines; each lies in the vertical plane through the dome's axis.
  const feet: { p: V2; main: boolean }[] = [];
  bays().forEach(({ run, x0, first }, i) => { const [x, , z] = first ? run.at(0.02, 0, 0.05) : run.at(x0, 0, 0.05); feet.push({ p: [x, z], main: i % 2 === 0 }); });
  if (feet.length % 2) feet.at(-1)!.main = false;
  const N = feet.length, polar = ([x, z]: V2) => { const dx = x - DOME[0], dz = z - DOME[1], l = Math.hypot(dx, dz); return { ux: dx / l, uz: dz / l, D: l - CROWN_R }; };
  /** A point of the dome: which foot (fractions between), and the angle up from the wall. */
  const at = (k: number, t: number, inwards = 0): V3 => {
    const i = Math.floor(k), f = k - i, a = feet[(i + N) % N]!.p, c = feet[(i + 1 + N) % N]!.p, { ux, uz, D } = polar([a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]);
    const r = CROWN_R + D * Math.cos(t), nx = Math.cos(t) / D, ny = Math.sin(t) / RISE, l = Math.hypot(nx, ny);
    return [DOME[0] + ux * (r - inwards * nx / l), SPRING + RISE * Math.sin(t) - inwards * ny / l, DOME[1] + uz * (r - inwards * nx / l)];
  };
  const rings = [0, 0.2, 0.42, 0.64, 0.86, 1.1, 1.34, Math.PI / 2], p = new Part();
  for (let j = 0; j < rings.length - 1; j++) {
    const wide = j >= 4 ? 2 : 1, t0 = rings[j]!, t1 = rings[j + 1]!;
    for (let k = 0; k < N; k += wide) {
      const seed = hash(j, k, 5), span = Math.min(wide, N - k), f = new Faces(), smooth = seed > 0.93;
      const [a, c] = [at(k, t0), at(k + span, t0)], w = Math.hypot(c[0] - a[0], c[2] - a[2]), [d, e] = [at(k, t0), at(k, t1)], h = Math.hypot(e[0] - d[0], e[1] - d[1], e[2] - d[2]);
      const cx = Math.max(1, Math.round(w / 1.4)), cy = Math.max(1, Math.round(h / 1.4)), puff = smooth ? 0 : 0.11;
      // Lagging pillows: two or three to a bay, each puffed between its hems.
      const lift = (u: number, v: number) => puff * Math.sqrt(Math.max(0, Math.abs(Math.sin(Math.PI * u * cx) * Math.sin(Math.PI * v * cy))));
      const spot = (u: number, v: number) => at(k + 0.03 + (span - 0.06) * u, t0 + (t1 - t0) * v, lift(u, v));
      const nu = cx * 3, nv = cy * 3;
      const vert = (i: number, q: number): Vert => {
        const u = i / nu, v = q / nv, s = spot(u, v), s1 = spot(Math.min(1, u + 0.02), v), s0 = spot(Math.max(0, u - 0.02), v), q1 = spot(u, Math.min(1, v + 0.02)), q0 = spot(u, Math.max(0, v - 0.02));
        const nn = new THREE.Vector3(s1[0] - s0[0], s1[1] - s0[1], s1[2] - s0[2]).cross(new THREE.Vector3(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2])).normalize();
        if (nn.x * (DOME[0] - s[0]) + nn.z * (DOME[1] - s[2]) - nn.y * 6 < 0) nn.negate();
        return { p: s, n: [nn.x, nn.y, nn.z], uv: [u * w * 1.1, v * h * 1.1], shade: smooth ? 0.62 : 0.4 + 3.6 * lift(u, v) };
      };
      const grid = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, q) => vert(i, q)));
      const m = grid[1]![1]!, o = grid[0]![0]!, r = grid[1]![0]!, face = new THREE.Vector3(r.p[0]! - o.p[0]!, r.p[1]! - o.p[1]!, r.p[2]! - o.p[2]!).cross(new THREE.Vector3(m.p[0]! - o.p[0]!, m.p[1]! - o.p[1]!, m.p[2]! - o.p[2]!));
      const flip = face.x * m.n[0]! + face.y * m.n[1]! + face.z * m.n[2]! < 0;
      for (let i = 0; i < nu; i++) for (let q = 0; q < nv; q++) {
        const A = grid[i]![q]!, B = grid[i + 1]![q]!, C = grid[i + 1]![q + 1]!, E = grid[i]![q + 1]!;
        if (flip) f.quad(A, E, C, B); else f.quad(A, B, C, E);
      }
      p.add(smooth ? 'aluminium' : seed < 0.2 ? 'quiltDark' : 'quilt', f.build(), { slide: [pick(0, 4, seed, 1), pick(0, 4, seed, 2)], shade: pick(0.86, 1.1, seed, 3), frost: j < 2 ? 0.2 : 0.06 });
    }
  }
  // Purlins between the ribs.
  for (let j = 1; j < rings.length - 1; j++) for (let k = 0; k < N; k++) {
    const t = rings[j]!, a = at(k, t, 0.12), c = at(k + 1, t, 0.12), up = at(k + 0.5, t, 0), dn = at(k + 0.5, t, 1);
    strut(p, a, c, 0.11, 0.2, 'aluminium', { frost: 0.24, up: [dn[0] - up[0], dn[1] - up[1], dn[2] - up[2]] });
  }
  p.place(b, [0, 0, 0]);
  feet.forEach(({ p: foot, main }, k) => {
    const { ux, uz, D } = polar(foot), q = new Part(), last = main ? Math.PI / 2 : rings[4]!, n = main ? 14 : 8, W = main ? 0.17 : 0.09, d = main ? 0.46 : 0.24, web = main ? 0.03 : 0.022;
    const path: V2[] = Array.from({ length: n + 1 }, (_, i): V2 => { const t = last * i / n; return [D * Math.cos(t), SPRING + RISE * Math.sin(t)]; });
    // An I-section: wide flange to the hull, deep web, cap flange into the room.
    q.add('aluminium', rib(path, [[-W, 0], [W, 0], [W, 0.03], [web, 0.05], [web, d - 0.05], [W, d - 0.03], [W, d], [-W, d], [-W, d - 0.03], [-web, d - 0.05], [-web, 0.05], [-W, 0.03]]), { slide: [k * 1.3, 0], shade: pick(0.94, 1.08, k, 2), frost: 0.24 });
    q.place(b, new THREE.Matrix4().makeRotationY(Math.atan2(ux, uz)).setPosition(DOME[0] + ux * CROWN_R, 0, DOME[1] + uz * CROWN_R));
  });
  ringBeam(b);
  crown(b);
  ducts(b);
}

/** The compression ring the dome sits on: a deep box round the head of the wall, with a gusset under every other rib. */
function ringBeam(b: LevelBuilder) {
  for (const run of runs(COIL_PLAN)) {
    const p = new Part(), L = run.length;
    p.add('aluminiumDark', barX([[0, -0.36], [0.2, -0.36], [0.36, -0.22], [0.36, 0.16], [0.28, 0.24], [0, 0.24]], L, { bevel: 0.01 }).translate(0, SPRING, 0), { slide: true, frost: 0.34 });
    p.add('stainless', barX([[0.36, -0.12], [0.378, -0.12], [0.378, 0.06], [0.36, 0.06]], L, { bevel: 0.004 }).translate(0, SPRING, 0), { slide: true, frost: 0.3 });
    const n = Math.max(1, Math.round(L / 2.75));
    for (let i = 0; i < n * 2; i++) p.add('castGrey', box(0.05, 0.05, 0.02, 0.004, { open: ['-z'] }).translate((i + 0.5) * L / n / 2, SPRING - 0.03, 0.386), {});
    for (let i = 1; i < n; i++) if (run.edge !== 11 || Math.abs(i * L / n - 14.5) > 3) for (const s of [-1, 1]) p.add('castGrey', plate([[0.1, 0], [0.44, 0], [0.44, -0.08], [0.16, -0.62], [0.1, -0.62]], 0.02, { back: true }).rotateY(-Math.PI / 2).translate(i * L / n + s * 0.07 + 0.01, SPRING - 0.34, -0.08), { frost: 0.3 });
    fringe(p, [0.3, SPRING - 0.36, 0.22], [L - 0.3, SPRING - 0.36, 0.22], { max: 0.5, cover: 0.42, density: 5, seed: run.edge, far: true });
    p.place(b, run.matrix);
  }
}

/** The lamp ring: ribbed lenses on standby round the return-air plenum, and the hoods the hard light comes from. */
function crown(b: LevelBuilder) {
  const p = new Part(), y = CROWN, inner = 1.5, R = CROWN_R;
  const prof: V2[] = [[R - 0.34, 0.1], [R - 0.34, -0.42], [R - 0.28, -0.48], [R + 0.1, -0.48], [R + 0.16, -0.42], [R + 0.16, 0.1]];
  p.add('aluminiumDark', turn(prof, 48), { frost: 0.25 });
  // Everything here faces down: laid as discs, then turned over.
  const down = (g: THREE.BufferGeometry) => g.rotateX(Math.PI);
  p.add('steelDark', down(turn([[R - 0.3, 0], [0, 0]], 40)).translate(0, 0.16, 0), { shade: 0.8 });
  const sectors = 12;
  for (let i = 0; i < sectors; i++) {
    const from = i / sectors * Math.PI * 2 + 0.035, arc = Math.PI * 2 / sectors - 0.07;
    p.lens(down(turn([[R - 0.42, 0], [inner + 0.16, 0]], 6, { from, arc })).translate(0, 0.06, 0), 0xe4f5f2, i % 4 === 1 ? 0.2 : 0.42);
    for (const r of [1.95, 2.6, 3.25, 3.8]) p.lens(down(turn([[r + 0.07, 0], [r - 0.07, 0]], 6, { from: from + 0.05, arc: arc - 0.1 })).translate(0, 0.045, 0), 0xe4f5f2, i % 4 === 1 ? 0.4 : 1.5);
    const a = from - 0.035, c = Math.cos(a), s = -Math.sin(a);
    strut(p, [c * (inner - 0.1), -0.05, s * (inner - 0.1)], [c * (R - 0.3), -0.05, s * (R - 0.3)], 0.07, 0.24, 'aluminiumDark', { frost: 0.2 });
  }
  for (const r of [2.3, 3.5]) p.add('stainless', tube(Array.from({ length: 41 }, (_, i): V3 => [Math.cos(i / 20 * Math.PI) * r, -0.06, Math.sin(i / 20 * Math.PI) * r]), 0.022, 5), { frost: 0.2 });
  // The plenum: a louvred drum that draws the dried air back.
  p.add('galv', turn([[0, -0.95], [inner - 0.35, -0.95], [inner - 0.3, -0.9], [inner - 0.3, -0.8]], 32), { frost: 0.3 });
  for (let k = 0; k < 7; k++) p.add('aluminium', turn([[inner - 0.36, -0.78 + k * 0.11], [inner - 0.2, -0.83 + k * 0.11], [inner - 0.2, -0.815 + k * 0.11], [inner - 0.36, -0.765 + k * 0.11]], 32), { frost: 0.25 });
  p.add('black', turn([[inner - 0.4, -0.85], [inner - 0.4, 0.05]], 24), {});
  p.add('galv', turn([[inner, -0.06], [inner, 0.12]], 32), { frost: 0.2 });
  p.place(b, [DOME[0], y, DOME[1]]);
}

/** Duct from the wall into the dome: lagged silver, strapped, with bolted joints and a bell at its mouth. */
function ducts(b: LevelBuilder) {
  const byEdge = new Map(runs(COIL_PLAN).map((r) => [r.edge, r]));
  const one = (edge: number, x: number, y: number, r: number, length: number, drop: number, text: string) => {
    const p = new Part(), q = new Part(), n = Math.round(length / 1.5), step = length / n, seg = 40;
    // Built standing on +y, mouth at the top, then laid along the wall's normal.
    for (let i = 0; i < n; i++) {
      const a = i * step, bulge = pick(0.03, 0.06, edge, i);
      q.add(i % 2 ? 'quilt' : 'galv', turn([[r, a + 0.07], [r + bulge * (i % 2), a + 0.2], [r + bulge * (i % 2), a + step - 0.2], [r, a + step - 0.07]], seg, { soft: true }), { slide: [i * 1.7, i], frost: 0.3 });
      for (const at of [a + step * 0.33, a + step * 0.67]) q.add('stainless', turn([[r + 0.012, at - 0.025], [r + 0.075 * (i % 2) + 0.012, at - 0.02], [r + 0.075 * (i % 2) + 0.012, at + 0.02], [r + 0.012, at + 0.025]], seg), { frost: 0.25 });
    }
    for (let i = 0; i <= n; i++) {
      const at = Math.max(0.08, Math.min(length - 0.08, i * step));
      for (const s of [-1, 1]) q.add('galvDark', turn([[r - 0.01, at + s * 0.034 - 0.028], [r + 0.13, at + s * 0.034 - 0.028], [r + 0.13, at + s * 0.034 + 0.028], [r - 0.01, at + s * 0.034 + 0.028]], seg), { frost: 0.35 });
      for (let k = 0; k < 12; k++) q.add('stainless', box(0.044, 0.17, 0.05, 0.001, { open: ['+y', '-y', '-x'] }).translate(r + 0.085, at, 0).rotateY(k / 6 * Math.PI), {});
    }
    q.add('galv', turn([[r, length], [r + 0.05, length + 0.2], [r + 0.2, length + 0.45], [r + 0.24, length + 0.46], [r + 0.24, length + 0.43], [r + 0.02, length + 0.12], [r - 0.06, length]], seg, { soft: true }), { frost: 0.45 });
    // Dark throat and its guide vanes.
    q.add('black', turn([[r - 0.05, length - 0.6], [0, length - 0.6]], seg), {}); q.add('steelDark', turn([[r - 0.05, length + 0.05], [r - 0.05, length - 0.6]], seg), { shade: 0.7 });
    for (let k = -4; k <= 4; k++) { const h = k * r * 0.2, half = Math.sqrt(Math.max(0, (r - 0.06) ** 2 - h * h)); q.add('aluminiumDark', box(half * 2, 0.26, 0.02, 0.004).rotateX(0.35).translate(0, length - 0.1, h), { frost: 0.4 }); }
    p.mergeAt(q, new THREE.Matrix4().makeRotationX(Math.PI / 2 + drop).setPosition(x, y, -0.2));
    // The collar it comes through.
    const square = r + 0.5, hole: V2[] = Array.from({ length: 28 }, (_, i): V2 => [Math.cos(i / 28 * Math.PI * 2) * (r + 0.1), Math.sin(i / 28 * Math.PI * 2) * (r + 0.1)]), cut = square * 0.35;
    p.add('aluminium', plate([[-square + cut, -square], [square - cut, -square], [square, -square + cut], [square, square - cut], [square - cut, square], [-square + cut, square], [-square, square - cut], [-square, -square + cut]], 0.5, { holes: [hole], c: 0.02 }).translate(x, y, 0.5), { slide: true, frost: 0.35 });
    for (let k = 0; k < 16; k++) p.add('stainless', hexBolt(0.028).translate(x + Math.cos(k / 8 * Math.PI) * (r + 0.26), y + Math.sin(k / 8 * Math.PI) * (r + 0.26), 0.5), {});
    // Ice where the cold skin sweated.
    const c = Math.cos(drop), s = Math.sin(drop);
    for (let i = 0; i < n; i++) for (const side of [-0.32, 0, 0.32]) {
      const under = (d: number): V3 => [x + Math.sin(side) * r, y - s * d - Math.cos(side) * (r + 0.03), -0.2 + c * d];
      fringe(p, under(i * step + 0.75 / 2), under((i + 1) * step), { max: 0.85, cover: 0.6, density: 6, seed: edge * 9 + i + side, far: true });
    }
    for (const side of [-1, 1]) p.decal({ kind: 'stencil', text, size: 0.34, color: 0x3c4a4c, worn: 0.3 }, x + side * (r + 0.075), y - s * 2.6, 1.9, side * Math.PI / 2, 0, 0);
    p.place(b, byEdge.get(edge)!.matrix);
  };
  one(10, 4.25, 25.2, 1.45, 7.4, 0.2, 'GARDEN AIR 1');
  one(0, 9.6, 25.2, 1.45, 7.4, 0.2, 'GARDEN AIR 2');
  one(6, 7.4, 25.0, 1.05, 4.4, 0.12, 'DRY AIR OUT');
}
