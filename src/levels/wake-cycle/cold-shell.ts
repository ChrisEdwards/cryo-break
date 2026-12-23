// Cold Storage's walls and roof: pearl portal frames under a sawtooth roof, padded freezer panel between them, and on the
// north side no wall at all but a mesh guard, floor to eaves, with the rack canyon behind it (cold-canyon.ts).
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { backing } from '../kit/casting';
import { goldLine, coolantMain } from '../kit/coolant';
import { fringe, rime } from '../kit/ice';
import { hash, Part, pick } from '../kit/paint';
import { pulseLine } from '../kit/pulse';
import { runs, type Opening, type Run } from '../kit/run';
import { box, Faces, plate, tube, turn, type V2, type V3 } from '../kit/shape';
import { VAULT_WALL, vaultBay, vaultRib, type BayOptions, type Mount } from '../kit/vault';
import type { Outline } from '../shared/blockout';
import { GUARD, guardMaterial } from '../../render/materials/mesh-guard';
import { closeCase } from './cold-canyon';
import { NORTH } from './cold-light';

/** The sawtooth: each 6.5 m bay climbs 1.8 m going east, then drops. */
export const saw = (x: number) => { const u = (x - 21) / 6.5; return 10 + 1.8 * (u - Math.floor(u)); };
export const EAVES = 10, RIDGE = 11.8;
export const HALL: Outline = [[25, -68], [47, -68], [47, -94], [25, -94], [21, -90], [21, -72]];
const SOUTH = 0, EAST = 1, NORTHWEST = 3, WEST = 4, SOUTHWEST = 5;
/** Where the roof drops, a portal frame carries it. */
export const FRAMES = [27.5, 34, 40.5];
/** The two lines of roof steel the freight hangs from, and their pylons in the north and south walls. */
export const STEEL = [30.6, 37.4];
const BLUE = -81, S3 = 44;
const DOORS: Opening[] = [{ edge: WEST, along: 90 + BLUE, width: 3, bottom: 0, top: 3.5 }, { edge: SOUTH, along: S3 - 25, width: 2.2, bottom: 0, top: 2.6 }];
/** The storey line: the gantry's deck, and the line of light that runs on from it round the room. */
export const STOREY = 4.72;
/** Where the big heat-loss monitor hangs on the west wall. */
export const MONITOR_Z = -84.6;

const moved = (x: number, y: number, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);

export function buildColdShell(b: LevelBuilder) {
  walls(b);
  frames(b);
  roof(b);
  guard(b);
  coolers(b);
  backing(b, { outline: HALL, floor: -0.4, roof: 12.1, openings: [...DOORS, { edge: EAST, along: 13, width: 26, bottom: 0, top: STOREY }], skip: [2], back: 0.26 }); // its runs start 16 cm in
  // Plain slabs between the lamps on either side of each wall. The atrium's own, 16 cm away, isn't enough: it is hidden
  // with the atrium, and then the atrium's lamps shone through onto this floor.
  const p = new Part(), slab = { batch: 'shadow-shell', shadow: true } as const;
  for (const [x0, x1, y0] of [[25, S3 - 1.1, 0], [S3 + 1.1, 47.2, 0], [S3 - 1.1, S3 + 1.1, 2.6]] as const) p.add('black', box(x1 - x0, 12 - y0, 0.04, 0.002).translate((x0 + x1) / 2, (12 + y0) / 2, -67.86), slab);
  p.add('black', box(0.04, 12, 26.4, 0.002).translate(48.2, 6, -81), slab);
  for (const [z0, z1, y0] of [[-95, -82.5, 0], [-79.5, -67, 0], [-82.5, -79.5, 3.5]] as const) p.add('black', box(0.04, 12 - y0, z1 - z0, 0.002).translate(20.72, (12 + y0) / 2, (z0 + z1) / 2), slab);
  // The cages' two ends, where the wall behind them stops short of the corner.
  for (const z of [-94.1, -67.9]) p.add('black', box(1.3, STOREY + 0.4, 0.04, 0.002).translate(47.55, STOREY / 2, z), { batch: 'shadow-shell' });
  p.place(b, [0, 0, 0]);
}

// ---------------------------------------------------------------- walls

/** One storey of padded bays between the uprights at `lines` (metres along the run). */
function storey(b: LevelBuilder, run: Run, lines: number[], y0: number, y1: number, half: (i: number) => number, bay: (i: number, x0: number, x1: number) => (BayOptions & { screens?: Hung[] }) | null) {
  for (let i = 1; i < lines.length; i++) {
    const x0 = lines[i - 1]! + half(i - 1), x1 = lines[i]! - half(i), o = bay(i - 1, x0, x1); if (!o || x1 - x0 < 0.1) continue;
    const mid = (x0 + x1) / 2, mounts = o.screens?.map((s): Mount => ({ x: s.x - mid, y: s.y - y0, w: s.w, h: s.h, z: s.back }));
    vaultBay(x1 - x0, y1 - y0, { ...VAULT_WALL, pulse: false, cornice: 'plum', base: 'plum', seed: i * 3.7 + run.edge * 11, ...o, mounts }).place(b, run.matrix.clone().multiply(moved(mid, y0)));
  }
}
interface Hung { x: number; y: number; w: number; h: number; back: number }

function walls(b: LevelBuilder) {
  const all = runs(HALL, { face: 0, openings: DOORS });
  const run = (edge: number) => all.find((r) => r.edge === edge)!;
  const along = (r: Run, x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(r.matrix.clone().invert()).x;
  const sorted = (r: Run, pts: V2[]) => pts.map(([x, z]) => along(r, x, z)).sort((p, q) => p - q);
  const upright = (r: Run, x: number, y0: number, y1: number, width = 0.3) => vaultRib([[0, y0], [0, y1]], { width, depth: 0.15, socket: y0 < 0.1 ? 'block' : null, splices: y0 < 0.1 ? [1.7] : [2.2] }).place(b, r.matrix.clone().multiply(moved(x, 0)));

  // South: the ramp climbs past it. Frames and pylons already stand here, so the bays run between them.
  const south = run(SOUTH), S = sorted(south, [[25, -68], [27.25, -68], [30.6, -68], [33.75, -68], [37.4, -68], [40.25, -68], [47, -68]]);
  const wide = (i: number) => [0.1, 0.26, 0.38, 0.26, 0.38, 0.26, 0.1].at(south.at(S[0]!, 0, 0)[0] < 30 ? i : 6 - i)!;
  const door = south.gaps[0]!;
  storey(b, south, S, 0, STOREY, wide, (i, x0, x1) => x0 < door.to && x1 > door.from ? null : { fill: (['quilt', 'riser', 'quilt', 'hatch', 'quilt', 'quilt'] as const)[i]! });
  const last = sorted(south, [[40.25, -68], [S3 - 1.35, -68], [S3 + 1.35, -68], [47, -68]]);
  storey(b, south, last, 0, STOREY, () => 0.02, (i) => i === 1 ? null : { fill: 'quilt', seed: 40 + i });
  overDoor(b, south, (door.from + door.to) / 2, 2.7, 2.6, STOREY);
  storey(b, south, S, STOREY + 0.36, EAVES, wide, (i) => ({ fill: 'quilt', base0: 0.3, seed: 60 + i }));
  // West: the door you came in by, the big heat-loss screen, the -60 sign.
  const west = run(WEST), monitor = along(west, 21, -84.6), W = sorted(west, [[21, -90], [21, -86.5], [21, -82.9], [21, -79.1], [21, -75.5], [21, -72]]), low = W.map(() => 0.15);
  const gap = west.gaps[0]!, isDoor = (x0: number, x1: number) => x0 < gap.to && x1 > gap.from;
  storey(b, west, W, 0, STOREY, (i) => low[i]!, (_, x0, x1) => isDoor(x0, x1) ? null : { fill: 'panels', panels: ['pearlCool', 'pearl'], plain: 'pearlCool', inlay: null, base: 'plum' });
  overDoor(b, west, (gap.from + gap.to) / 2, 3.5, 3.55, STOREY);
  storey(b, west, W, STOREY + 0.36, EAVES, (i) => low[i]!, (i, x0, x1) => monitor > x0 && monitor < x1
    ? { fill: 'plain', plain: 'ink', base0: 0.05, screens: [{ x: monitor, y: 5.7, w: 2, h: 1.2, back: 0.05 }] } : { fill: 'quilt', base0: 0.3, seed: 80 + i });
  for (const x of W.slice(1, -1)) upright(west, x, 0, EAVES);
  // East: caged stores under the gantry; above its deck a tall wall with the console, the inventory and a heat monitor.
  const east = run(EAST), z = (v: number): V2 => [47, v], E = sorted(east, [z(-68), z(-70.9), z(-73.9), z(-77.1), z(-80.3), z(-84.4), z(-87.6), z(-90.8), z(-94)]);
  const heat = along(east, 47, -75.5), stock = along(east, 47, -86);
  storey(b, east, E, 0, STOREY, () => 0.15, () => ({ fill: 'bare', recess: CAGE, plain: 'ink', base0: 0.36 }));
  for (let i = 1; i < E.length; i++) cage(b, east, E[i - 1]! + 0.15, E[i]! - 0.15, i);
  storey(b, east, E, 5, RIDGE - 0.1, () => 0.15, (i, x0, x1) => {
    const s = [{ x: heat, y: 6.75, w: 1, h: 0.6, back: 0.05 }, { x: stock, y: 6.4, w: 1, h: 0.6, back: 0.05 }].filter((h) => h.x > x0 && h.x < x1);
    return { fill: s.length ? 'panels' : i % 3 === 1 ? 'riser' : 'quilt', panels: ['ink'], plain: 'ink', inlay: null, screens: s, seed: 30 + i };
  });
  for (const x of E.slice(1, -1)) { upright(east, x, 0, STOREY); upright(east, x, 5, RIDGE); }
  // The two cut corners: a riser stack in one, quilting in the other.
  for (const edge of [NORTHWEST, SOUTHWEST]) {
    const r = run(edge), L = [0.12, r.length / 2, r.length - 0.12];
    storey(b, r, L, 0, STOREY, () => 0.15, (i) => ({ fill: i === 0 && edge === NORTHWEST ? 'riser' : 'quilt', seed: 90 + edge + i }));
    storey(b, r, L, STOREY + 0.36, EAVES, () => 0.15, (i) => ({ fill: 'quilt', base0: 0.3, seed: 95 + edge + i }));
    for (const x of L) upright(r, x, 0, EAVES);
  }
  band(b, all);
  gables(b);
}
/** How deep the stores under the gantry go into the wall. */
const CAGE = 1.02;
/** Three shelves of cases behind a locked mesh, and a tube of cold light over them. */
function cage(b: LevelBuilder, run: Run, x0: number, x1: number, seed: number) {
  const p = new Part(), w = x1 - x0, y0 = 0.36, y1 = 4.1, n = Math.floor((w - 0.1) / 1.12), step = (w - 0.1) / n;
  p.add('plum', box(w, y0, 0.1, 0.014, { open: ['-z', '-y'] }).translate(w / 2, y0 / 2, 0.03), {}); p.add('plum', box(w, 0.03, CAGE, 0, { open: ['-z', '-y', '+x', '-x'] }).translate(w / 2, y0 - 0.015, -CAGE / 2), { shade: 0.6 });
  p.add('pearlCool', box(w, STOREY - y1, 0.12, 0.016, { open: ['-z', '+x', '-x'] }).translate(w / 2, (STOREY + y1) / 2, 0.02), { slide: true });
  for (let k = 0; k < 3; k++) {
    const y = y0 + 0.02 + k * 1.24;
    if (k) { p.add('steelDark', box(w, 0.05, CAGE - 0.1, 0.004, { open: ['-z', '+x', '-x'] }).translate(w / 2, y - 0.025, -CAGE / 2 - 0.04), { shade: 0.8 }); rime(p, [0.02, y + 0.005, -0.1], [w - 0.02, y + 0.005, -0.1], { r: 0.02, seed: seed * 3 + k, cover: 0.8, step: 0.12, needles: 5 }); }
    for (let i = 0; i < n; i++) if (hash(seed, i, k) > 0.12) p.merge(closeCase(hash(seed, i, k, 2), 0.4), 0.05 + (i + 0.5) * step, y, -0.62, pick(-0.03, 0.03, seed, i, k));
  }
  for (const x of [0.03, w / 2, w - 0.03]) p.add('pearlCool', box(0.05, y1 - y0, 0.05, 0.008).translate(x, (y0 + y1) / 2, 0.03), {});
  p.add('steelDark', box(0.12, 0.26, 0.07, 0.012).translate(w / 2, 1.5, 0.07), {}); p.lens(box(0.03, 0.03, 0.01, 0.002).translate(w / 2, 1.56, 0.108), 0xffb673, 2);
  p.add('pearl', box(w * 0.7, 0.05, 0.12, 0.01).translate(w / 2, y1 - 0.06, -0.12), {}); p.lens(box(w * 0.64, 0.02, 0.07, 0.003).translate(w / 2, y1 - 0.095, -0.12), 0xcfe2ff, 2.2);
  p.place(b, run.matrix.clone().multiply(moved(x0, 0)));
  mesh(b, [run.at(x0, 0, 0.03), run.at(x1, 0, 0.03)], y0, y1);
}
/** The wall over a doorway. */
function overDoor(b: LevelBuilder, run: Run, x: number, w: number, y0: number, y1: number) {
  const p = new Part(), h = y1 - y0;
  p.add('ink', plate([[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [w / 2 + 0.3, h], [-w / 2 - 0.3, h]], 0.03, { c: 0.008 }).translate(0, 0, 0.034), {});
  p.add('plum', box(w + 0.6, 0.09, 0.09, 0.012, { open: ['-z'] }).translate(0, h - 0.05, 0.045), {});
  p.place(b, run.matrix.clone().multiply(moved(x, y0)));
}

/** Between the storeys: a pearl band with the ship's one line of light in it, rimed along its top. Dark behind a screen. */
function band(b: LevelBuilder, all: Run[]) {
  for (const run of all) {
    if (run.edge === 2 || run.edge === EAST) continue;
    const p = new Part(), L = run.length, y = STOREY + 0.18, z = 0.17;
    const screen = run.edge === WEST ? new THREE.Vector3(21, 0, -84.6).applyMatrix4(run.matrix.clone().invert()).x : null;
    const spans: V2[] = screen === null ? [[0.1, L - 0.1]] : [[0.1, screen - 1.75], [screen + 1.75, L - 0.1]];
    for (const [a, c] of spans) p.add('pearl', box(c - a + 0.2, 0.36, z, 0.02, { open: ['-z'] }).translate((a + c) / 2, y, z / 2), { slide: true });
    if (screen !== null) p.add('ink', box(3.4, 0.36, 0.05, 0.004, { open: ['-z', '+x', '-x'] }).translate(screen, y, 0.025), {});
    for (const [a, c] of spans) if (c - a > 0.4) pulseLine(p, [[a, y - 0.03, z + 0.004], [c, y - 0.03, z + 0.004]], [0, 0, 1], { glow: [0.24, 0.12] });
    // Cold air pools on the ledge: this is where the hoar is deepest on a wall.
    for (const [a, c] of spans) for (let x = a; x < c - 0.3; x += 2.6) { const e = Math.min(c, x + 2.6); rime(p, [x, STOREY + 0.36, 0.1], [e, STOREY + 0.36, 0.1], { r: 0.055, seed: run.edge * 7 + x, cover: 0.8, step: 0.12, needles: 9 }); }
    p.place(b, run.matrix);
    // The eaves: one more, plain, where wall meets roof.
    const q = new Part();
    q.add('pearl', box(L, 0.26, 0.2, 0.02, { open: ['-z', '+x', '-x'] }).translate(L / 2, EAVES, 0.1), { slide: true });
    for (let x = 0; x < L; x += 3.2) { const e = Math.min(L, x + 3.2); fringe(q, [x, EAVES - 0.12, 0.16], [e, EAVES - 0.12, 0.16], { max: 0.42, seed: run.edge * 5 + x, cover: 0.62, far: true, density: 6 }); }
    q.place(b, run.matrix);
  }
}
/** The slope of each roof bay leaves a wedge over the south wall, and one over the guard. */
function gables(b: LevelBuilder) {
  const p = new Part();
  for (const [z, s] of [[-68, 1], [NORTH, -1]] as const) for (let x = 21; x < 46; x += 6.5) {
    const c = Math.min(47, x + 6.5), top = RIDGE + 0.02, pts: V2[] = [[x, EAVES], [c, EAVES], [c, top]];
    const g = plate(s < 0 ? pts : pts.map(([u, v]): V2 => [-u, v]).reverse(), 0.03, { c: 0 });
    p.add('ink', s < 0 ? g.translate(0, 0, z + 0.03) : g.rotateY(Math.PI).translate(0, 0, z - 0.03), {});
  }
  p.place(b, [0, 0, 0]);
}

// ---------------------------------------------------------------- frames and roof

const CHORD = 10.36, HAUNCH = 1.9, INSET = -0.35, SPAN = 26;
/** Half a frame's width and how far it stands in, for what grows on its edges. */
export const FRAME_EDGE = [0.28, 0.5] as const;
/** A frame's outline, metres from the south wall and up: up, round, across, round and down the guard line. `off` steps inside it. */
export function portal(off = 0): V2[] {
  const arc = (k: number, far: boolean): V2 => { const a = Math.PI / 2 * k, r = HAUNCH - off, z = INSET + HAUNCH - r * Math.cos(a), y = CHORD - HAUNCH + r * Math.sin(a); return [far ? SPAN - z : z, y]; };
  return [[INSET + off, 0], [INSET + off, 4.1], ...Array.from({ length: 10 }, (_, i) => arc(i / 9, false)), ...[5, 9, 13, 17, 21].map((z): V2 => [z, CHORD - off]), ...Array.from({ length: 10 }, (_, i) => arc(1 - i / 9, true)), [SPAN - INSET - off, 4.1], [SPAN - INSET - off, 0]];
}
function frames(b: LevelBuilder) {
  const span = SPAN, [half, deep] = FRAME_EDGE;
  for (const at of FRAMES) {
    const x = at - 0.25, p = new Part(), splices = [2.1, 6.4, 13.2, 18.4, 23.6, 30.4, 34.7];
    // A built-up beam, up the south wall, round, across, round and down the guard line. Its shape is the room's. Between
    // two pearl flanges the web is dark, so every side of it reads: a pale face, a shadow, a pale edge.
    p.merge(vaultRib(portal(-0.01), { width: half * 2 + 0.1, depth: 0.1, socket: null }));
    p.merge(vaultRib(portal(0.08), { width: 0.26, depth: 0.32, paint: 'ink', socket: null }));
    p.merge(vaultRib(portal(deep - 0.13), { width: half * 2, depth: 0.13, socket: null, splices }));
    // Stiffeners stand in the web, closer where the beam bends.
    const web = portal(0.09), length = web.slice(1).map(([z, y], i) => Math.hypot(z - web[i]![0], y - web[i]![1])); let run = 0, next = 0.9;
    for (let i = 0; i < length.length; i++) {
      const [z0, y0] = web[i]!, [z1, y1] = web[i + 1]!, L = length[i]!, n = Math.atan2(y1 - y0, z1 - z0) - Math.PI / 2;
      for (; next < run + L; next += 0.95) { const t = (next - run) / L; for (const s of [-1, 1]) p.add('pearlCool', box(0.13, 0.03, 0.29, 0.004).rotateX(-n).translate(s * 0.195, y0 + (y1 - y0) * t + Math.sin(n) * 0.145, z0 + (z1 - z0) * t + Math.cos(n) * 0.145), { shade: 0.85 }); }
      run += L;
    }
    for (const z of [0.0, span]) { const s = z ? -1 : 1; p.add('plum', box(0.7, 0.34, 0.2, 0.02).translate(0, 0.17, z + s * 0.07), {}); }
    // The truss above it, and a web of light bracing.
    p.add('pearl', box(0.2, 0.2, span - 0.1, 0.02).translate(0, 11.56, span / 2), { slide: true });
    const n = 12, w = (span - 1) / n;
    for (let i = 0; i <= n; i++) {
      const z = 0.5 + i * w;
      p.add('pearlCool', box(0.1, 1.36, 0.1, 0.012).translate(0, 10.82, z), {});
      if (i < n) p.add('pearlCool', tube(i % 2 ? [[0, 10.3, z], [0, 11.46, z + w]] : [[0, 11.46, z], [0, 10.3, z + w]], 0.045, 8, { swap: true }), {});
      for (const y of [10.24, 11.44]) p.add('pearlWarm', plate([[-0.17, -0.09], [0.17, -0.09], [0.1, 0.12], [-0.1, 0.12]], 0.02, { back: true, c: 0.004 }).rotateY(Math.PI / 2).translate(0.06, y, z), {});
    }
    // A thin gold transfer line keeps the lower chord company; rime on the ledge, icicles off the chord.
    goldLine(p, [[-0.37, 10.3, 1.4], [-0.37, 10.3, span - 1.4]], 0.028, { every: 4.3, far: true });
    for (let z = 1.9; z < span - 2; z += 2.75) {
      const e = Math.min(span - 1.9, z + 2.75);
      rime(p, [-0.2, CHORD + 0.02, z], [-0.2, CHORD + 0.02, e], { r: 0.07, seed: at + z, cover: 0.85, step: 0.16, needles: 5 });
      fringe(p, [0, CHORD - 0.51, z], [0, CHORD - 0.51, e], { max: 0.55, seed: at * 3 + z, cover: 0.55, far: true, density: 6 });
    }
    p.place(b, [x, 0, -68], Math.PI);
  }
  // Pylons: boxed pearl, half in the wall, a knee brace up to the freight steel.
  for (const x of STEEL) for (const [z, yaw] of [[-68, Math.PI], [NORTH, 0]] as const) {
    const p = new Part();
    p.merge(vaultRib([[0, 0], [0, 9.42]], { width: 0.68, depth: 0.35, splices: [2.6, 6.2] }));
    p.add('pearlCool', box(0.86, 0.16, 0.44, 0.02, { open: ['-z'] }).translate(0, 9.34, 0.22), {});
    p.add('pearl', tube([[0, 7.4, 0.32], [0, 9.42, 2.2]], 0.075, 12, { swap: true }), {});
    for (const [y, at] of [[7.4, 0.32], [9.4, 2.16]] as const) p.add('pearlWarm', box(0.26, 0.26, 0.2, 0.03).translate(0, y, at), {});
    p.place(b, [x, 0, z], yaw);
  }
}

/** Padding between purlins on each slope, and the dark riser where it drops. */
function roof(b: LevelBuilder) {
  const p = new Part(), z0 = NORTH, z1 = -68;
  for (let i = 0; i < 4; i++) {
    const x0 = 21 + i * 6.5, x1 = Math.min(47.02, x0 + 6.5), lean = Math.atan2(1.8, 6.5), f = new Faces(), n = 8;
    for (let k = 0; k < n; k++) {
      const a = z0 + (z1 - z0) * k / n, c = z0 + (z1 - z0) * (k + 1) / n, y0 = EAVES + 0.02, y1 = RIDGE + 0.02;
      f.flat([x0, y0, a], [x1, y1, a], [x1, y1, c], [x0, y0, c], [[0, a], [6.7, a], [6.7, c], [0, c]], [0.78, 0.95, 0.95, 0.78]);
    }
    p.add('inkPad', f.build(), { slide: [i * 1.37, i * 0.7] });
    for (let k = 0; k <= n; k++) p.add('plum', box(6.7, 0.15, 0.13, 0.015, { open: ['+y'] }).rotateZ(lean).translate(x0 + 3.25, EAVES + 0.86, z0 + (z1 - z0) * k / n), { slide: true });
    for (const u of [0.34, 0.68]) p.add('plum', box(0.09, 0.1, z1 - z0, 0.012, { open: ['+y'] }).translate(x0 + 6.5 * u, EAVES + 1.8 * u - 0.16, (z0 + z1) / 2), { slide: true });
    if (i < 3) p.add('ink', box(0.02, 1.86, z1 - z0, 0.002, { open: ['+y', '-y', '+x'] }).translate(x1 - 0.01, EAVES + 0.9, (z0 + z1) / 2), {});
  }
  // The freight steel: two lines of dark I-beam, white only on top, so nothing up here is as pale as the crane's ice. Each is broken where the crane's rail passes.
  for (const x of STEEL) for (const [from, to] of [[NORTH, -85.1], [-79, -68]] as const) {
    const L = to - from, m = (from + to) / 2;
    for (const y of [9.43, 9.77]) p.add('steelDark', box(0.4, 0.07, L, 0.012).translate(x, y, m), {});
    p.add('steelDark', box(0.1, 0.3, L, 0.004, { open: ['+y', '-y'] }).translate(x, 9.6, m), {});
    for (let z = from + 0.5; z < to; z += 1.1) for (const s of [-1, 1]) p.add('steelDark', plate([[0, 0], [0.14, 0], [0.14, 0.27], [0, 0.27]], 0.02, { back: true, c: 0.003 }).rotateY(s > 0 ? 0 : Math.PI).translate(x + s * 0.045, 9.465, z), {});
    // One lagged main in ink, collared in gold, on a trapeze under the steel and clear of the crane's aisle.
    p.add('inkPad', tube([[x, 8.62, from + 0.35], [x, 8.62, to - 0.35]], 0.12, 14, { swap: true, caps: true }), {});
    for (let z = from + 1.2; z < to - 0.6; z += 2.35) p.add('goldDull', turn([[0.12, -0.05], [0.14, -0.05], [0.14, 0.05], [0.12, 0.05]], 14).rotateX(Math.PI / 2).translate(x, 8.62, z + 0.6), {});
    for (let z = from + 1.2; z < to - 0.6; z += 4.7) {
      p.add('steelDark', box(0.44, 0.07, 0.12, 0.012).translate(x, 8.46, z), {});
      for (const s of [-1, 1]) p.add('steelDark', box(0.035, 0.98, 0.035, 0.006).translate(x + s * 0.18, 8.94, z), {});
    }
    for (let z = from + 0.2; z < to - 0.4; z += 2.4) { const e = Math.min(to - 0.1, z + 2.4); fringe(p, [x + 0.17, 9.4, z], [x + 0.17, 9.4, e], { max: 0.4, seed: x + z, cover: 0.5, far: true, density: 6 }); rime(p, [x - 0.17, 9.81, z], [x - 0.17, 9.81, e], { r: 0.05, seed: x * 2 + z, step: 0.16, needles: 5 }); }
  }
  p.place(b, [0, 0, 0]);
}

/** A unit cooler: finned coil behind two fan rings, a drip tray under it, hung on four rods. Air comes out on +z. */
function cooler(seed: number): Part {
  const p = new Part(), w = 2.7, h = 0.78, d = 0.86;
  p.add('pearl', box(w, 0.05, d, 0.01).translate(0, h, 0), {}); p.add('pearl', box(w + 0.1, 0.06, d + 0.12, 0.015).translate(0, -0.03, 0), {});
  for (const x of [-1, 1]) p.add('pearl', box(0.05, h, d, 0.01).translate(x * w / 2, h / 2, 0), {});
  p.add('pearlCool', plate([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.03, { c: 0.008, holes: [-0.66, 0.66].map((x) => Array.from({ length: 28 }, (_, i): V2 => { const a = -i / 28 * Math.PI * 2; return [x + Math.cos(a) * 0.32, h / 2 + Math.sin(a) * 0.32]; })) }).translate(0, 0, d / 2), {});
  for (const x of [-0.66, 0.66]) {
    p.add('pearl', turn([[0.32, 0], [0.38, 0], [0.38, 0.05], [0.35, 0.09], [0.32, 0.07], [0.32, 0]], 32).rotateX(Math.PI / 2).translate(x, h / 2, d / 2), {});
    for (const r of [0.11, 0.2, 0.29]) p.add('steelDark', tube(Array.from({ length: 25 }, (_, i): V3 => { const a = i / 24 * Math.PI * 2; return [x + Math.cos(a) * r, h / 2 + Math.sin(a) * r, d / 2 + 0.07]; }), 0.007, 5), {});
    for (let k = 0; k < 5; k++) p.add('steelDark', box(0.27, 0.11, 0.008, 0.002).rotateX(0.5).translate(0.17, 0, 0).rotateZ(k / 5 * Math.PI * 2 + hash(seed, x)).translate(x, h / 2, d / 2 - 0.12), {});
    p.add('steelDark', turn([[0, 0], [0.07, 0], [0.07, 0.14], [0.04, 0.17], [0, 0.17]], 16).rotateX(Math.PI / 2).translate(x, h / 2, d / 2 - 0.2), {});
  }
  // The coil's fins, clogged white: seen from behind and below.
  for (let i = 0; i < 34; i++) p.add('aluminium', box(0.012, h - 0.12, d * 0.5, 0.002).translate(-w / 2 + 0.1 + i * (w - 0.2) / 33, h / 2, -d * 0.22), { frost: 0.34 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.add('steelDark', box(0.03, 0.9, 0.03, 0.004).translate(x * (w / 2 - 0.12), h + 0.45, z * (d / 2 - 0.1)), {});
  fringe(p, [-w / 2, -0.06, d / 2 + 0.05], [w / 2, -0.06, d / 2 + 0.05], { max: 0.5, seed, cover: 0.75, far: true, density: 9 });
  rime(p, [-w / 2, -0.0, d / 2 + 0.05], [w / 2, 0.0, d / 2 + 0.05], { r: 0.045, seed, cover: 0.9, step: 0.12, needles: 6 });
  return p;
}
function coolers(b: LevelBuilder) {
  // Where a bay has height to spare and no crane, freight or flood hangs: they blow along the frames.
  for (const [x, z, yaw] of [[24.6, -76.2, -Math.PI / 2], [24.6, -87.2, -Math.PI / 2], [32.35, -72.6, Math.PI / 2], [32.35, -90.2, Math.PI / 2], [43.4, -73.2, -Math.PI / 2], [43.4, -90.6, -Math.PI / 2]] as const) {
    const y = saw(x) - 1.62;
    cooler(x + z).place(b, [x, y, z], yaw);
    const p = new Part(), end = z + (Math.abs(z + 81) > 5 && z > -81 ? 1 : -1) * 1.5;
    coolantMain(p, [[x, y + 0.4, end], [x, y + 0.4, z > -81 ? -68.4 : -93.6]], 0.06, { far: true });
    p.place(b, [0, 0, 0]);
  }
}

// ---------------------------------------------------------------- the guard

/** Woven mesh on pearl posts, floor to eaves. The old wall's collider still stands here, so it stops bodies and shots. */
function guard(b: LevelBuilder) {
  const p = new Part(), z = NORTH, top = 9.72, x0 = 25, x1 = 47, L = x1 - x0, m = (x0 + x1) / 2;
  p.add('plum', box(L, 0.42, 0.12, 0.015).translate(m, 0.21, z - 0.03), { slide: true });
  p.add('pearlCool', box(L, 0.05, 0.16, 0.012).translate(m, 0.44, z - 0.03), { slide: true });
  p.add('pearl', box(L, 0.3, 0.16, 0.02).translate(m, top + 0.13, z - 0.06), { slide: true });
  for (const y of [2.35, 4.72, 7.2]) p.add('pearlCool', box(L, 0.08, 0.06, 0.012).translate(m, y, z - 0.035), { slide: true });
  for (const x of [25.12, 28.9, 32.2, 35.6, 38.85, 42.9, 45, 46.9]) {
    p.add('pearl', box(0.12, top - 0.4, 0.1, 0.014).translate(x, top / 2 + 0.2, z - 0.05), { slide: true });
    for (const y of [2.35, 4.72, 7.2]) p.add('pearlWarm', box(0.2, 0.16, 0.13, 0.014).translate(x, y, z - 0.045), {});
  }
  for (const y of [0.47, 2.39, 4.76, 7.24]) for (let x = x0; x < x1; x += 2.75) rime(p, [x, y, z - 0.02], [x + 2.75, y, z - 0.02], { r: 0.035, seed: x * 3 + y, cover: 0.72, step: 0.12, needles: 7 });
  for (let x = x0; x < x1; x += 2.75) fringe(p, [x, top, z + 0.02], [x + 2.75, top, z + 0.02], { max: 0.4, seed: x * 2, cover: 0.6, far: true, density: 6 });
  p.place(b, [0, 0, 0]);
  mesh(b, [[x0, 0, z - 0.05], [x1, 0, z - 0.05]], 0.44, top);
}
/** A flat run of mesh from a to c, between two heights. */
function mesh(b: LevelBuilder, [a, c]: [V3, V3], y0: number, y1: number) {
  const L = Math.hypot(c[0] - a[0], c[2] - a[2]), g = new THREE.PlaneGeometry(L, y1 - y0), uv = g.getAttribute('uv') as THREE.BufferAttribute, at = g.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) + a[0] + a[2], at.getY(i) + (y0 + y1) / 2);
  b.derive(GUARD, 'steel', guardMaterial);
  b.geo(GUARD, g.rotateY(-Math.atan2(c[2] - a[2], c[0] - a[0])).translate((a[0] + c[0]) / 2, (y0 + y1) / 2, (a[2] + c[2]) / 2), { nativeUV: true, castShadow: false, batch: 'guard' });
}
