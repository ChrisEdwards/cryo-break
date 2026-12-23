// The Jacket Lane's shell. On one side the drum: bare quilted silver, leaning over you a little, with nothing on it but
// light. On the other the ring's hull, its frames carried up and over as whole arches, foil behind them, sage below.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { JACKET_ENTRY } from './coil-layout';
import {
  ARCHIVE_PORTAL, GANTRY, GANTRY_ROOF, GANTRY_WALLS, HALL_PORTAL_ALONG, HULL_OPENING, LANE_EDGES, LANE_FLOOR, LANE_PLAN, LANE_ROOF, LANE_ROUTE, RING_FRAMES,
} from './jacket-layout';
import { GLASS_AT } from './jacket-pipe';
import { AMBER, bulkhead, JADE, mount, panelLight, ROSE } from '../kit/fixtures';
import { backing } from '../kit/casting';
import { ceiling } from '../kit/ceiling';
import { inCells } from '../kit/cells';
import { cabinet } from '../kit/machines';
import { deck, floorPlan } from '../kit/floor';
import { fringe, rime } from '../kit/ice';
import { hash, pick, Part, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { runs, WALL_FACE } from '../kit/run';
import { box, plate, rib, rod, tube, type V2 } from '../kit/shape';
import { bentPanel, crop, drumWall, onSurface, patch, quilt, strip, surface, upright, type Surface } from '../kit/surface';
import { SAGE_WALL, wallRun, walls } from '../kit/walls';

type Point = Outline[number];
const FLOOR = LANE_FLOOR, HIGH = LANE_ROOF - LANE_FLOOR - 0.03, { archive, hall, drum, coil } = LANE_EDGES;
/** The drum's foot, from the hall to the Coil Vault, and the hull facing it. */
const DRUM = LANE_PLAN.slice(drum, coil + 1), HULL = LANE_PLAN.slice(0, hall + 1);
/** How far the drum leans over the lane at a height. */
const lean = (up: number) => 0.34 * Math.max(0, up / HIGH) ** 2.2;

/** Where a ray from `from` along `to` meets a polyline. */
function hit(from: Point, to: readonly [number, number], line: Outline): Point {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, ex = line[i]![0] - ax, ez = line[i]![1] - az, det = to[0] * -ez + to[1] * ex; if (Math.abs(det) < 1e-9) continue;
    const t = ((ax - from[0]) * -ez + (az - from[1]) * ex) / det, k = (to[0] * (az - from[1]) - to[1] * (ax - from[0])) / det;
    if (t > 0.001 && k > -1e-6 && k < 1 + 1e-6) best = Math.min(best, t);
  }
  return [from[0] + to[0] * best, from[1] + to[1] * best];
}
const lerp = (a: Point, c: Point, t: number): Point => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const round = (a: number, b: number, degrees: number): Point => { const t = degrees * Math.PI / 180; return [100 + a * Math.cos(t), -56 + b * Math.sin(t)]; };

/** Lines across the lane, drum to hull. Everything that arches over is hung on these. */
const ACROSS: { d: Point; h: Point; s: number }[] = (() => {
  const pairs: [Point, Point][] = [[DRUM[0]!, HULL[HULL.length - 1]!], [DRUM[1]!, lerp(HULL[HULL.length - 2]!, HULL[HULL.length - 1]!, 0.35)]];
  for (let a = 217; a >= 150; a -= 1.6) {
    const d = hit([100, -56], [round(37, 28, a)[0] - 100, round(37, 28, a)[1] + 56], DRUM), o = round(43, 34, a);
    pairs.push([d, hit(d, [o[0] - d[0], o[1] - d[1]], HULL)]);
  }
  const n = DRUM.length;
  pairs.push([DRUM[n - 3]!, lerp(HULL[1]!, HULL[0]!, 0.3)], [DRUM[n - 2]!, lerp(HULL[1]!, HULL[0]!, 0.6)], [DRUM[n - 1]!, HULL[0]!]);
  let s = 0;
  return pairs.map(([d, h], i) => { if (i) { const [a, c] = [lerp(pairs[i - 1]![0], pairs[i - 1]![1], 0.5), lerp(d, h, 0.5)]; s += Math.hypot(c[0] - a[0], c[1] - a[1]); } return { d, h, s }; });
})();
export const LANE_LENGTH = ACROSS[ACROSS.length - 1]!.s;
function acrossAt(s: number) {
  let i = 1; while (i < ACROSS.length - 1 && ACROSS[i]!.s < s) i++;
  const a = ACROSS[i - 1]!, c = ACROSS[i]!, k = (s - a.s) / (c.s - a.s), d = lerp(a.d, c.d, k), h = lerp(a.h, c.h, k), w = Math.hypot(d[0] - h[0], d[1] - h[1]);
  return { d, h, w, u: [(d[0] - h[0]) / w, (d[1] - h[1]) / w] as const };
}
const sWhere = (f: (x: ReturnType<typeof acrossAt>) => number) => { let best = 0, low = Infinity; for (let s = 0; s <= LANE_LENGTH; s += 0.02) { const v = Math.abs(f(acrossAt(s))); if (v < low) { low = v; best = s; } } return best; };

// The section, from the hull's foot: straight up, a quarter turn over, then flat to the drum.
const SPRING = 2.7, TURN = 1.4, RISE = HIGH - SPRING, BEND = Math.PI / 2 * Math.sqrt((TURN ** 2 + RISE ** 2) / 2), FLAT = 3.6;
const FOIL = SPRING + BEND - 0.06, TOP = SPRING + BEND + FLAT;
/** Between the two middle purlins. */
const LAMP_T = FOIL + (TOP - FOIL) * 0.51;
/** Hull wall and roof in one: s metres from the hall, t round the section. */
export const SHELL: Surface = surface(LANE_LENGTH, TOP, (s, t) => {
  const { h, u, w } = acrossAt(s); let z = WALL_FACE, y = t;
  if (t > SPRING) { const a = Math.min(1, (t - SPRING) / BEND) * Math.PI / 2; z += TURN * (1 - Math.cos(a)); y = SPRING + RISE * Math.sin(a); }
  if (t > SPRING + BEND) z += (t - SPRING - BEND) / FLAT * (w - 2 * WALL_FACE - TURN - lean(HIGH) + 0.05);
  return [h[0] + u[0] * z, FLOOR + y, h[1] + u[1] * z];
}, (s, t) => { const { u } = acrossAt(s); return t < SPRING ? [u[0], 0, u[1]] : [u[0] * 0.4, -1, u[1] * 0.4]; });

const OPEN: [number, number] = [sWhere(({ h }) => h[1] - (ARCHIVE_PORTAL.z - ARCHIVE_PORTAL.w / 2 - 0.3)), sWhere(({ h }) => h[1] - (ARCHIVE_PORTAL.z + ARCHIVE_PORTAL.w / 2 + 0.3))];
const DEEP = RING_FRAMES.map((a) => { const [x, z] = round(40, 31, a); return sWhere(({ d, u }) => (x - d[0]) * u[1] - (z - d[1]) * u[0]); }).sort((a, c) => a - c);
/** Rib lines: the deep frames and the archive's mouth fall on them, the rest share out what is between. */
const RIBS = (() => {
  const fixed = [0.1, ...DEEP, ...OPEN, LANE_LENGTH - 0.1].sort((a, c) => a - c), out: number[] = [];
  fixed.forEach((s, i) => { if (!i) return void out.push(s); const a = fixed[i - 1]!, n = a === OPEN[0] ? 1 : Math.max(1, Math.round((s - a) / 2.45)); for (let k = 1; k <= n; k++) out.push(a + (s - a) * k / n); });
  return out;
})();

/** Behind the foil, plain black sheet: it closes every gap, and it is what the lamps see of the walls.
 * It stands well back, or on the bend its flats would cut in front of the foil. */
const SHADE = { batch: 'lane-shade' };
function hullSide(b: LevelBuilder) {
  const p = new Part(), frost = 0.14;
  for (let i = 1; i < RIBS.length; i++) {
    const s0 = RIBS[i - 1]!, s1 = RIBS[i]!, door = s0 === OPEN[0], lot = (k: number) => ({ shade: pick(0.88, 1.08, i, k), slide: [pick(0, 7, i, k, 1), pick(0, 7, i, k, 2)] as [number, number], frost: frost * pick(0.6, 1.5, i, k, 3) });
    p.add('black', patch(SHELL, s0, s1, door ? 3.4 : 0, TOP, 4, 16, () => -0.12, (u, v) => ({ uv: [s0 + u, v * TOP], shade: 0.5 })), SHADE);
    if (!door) {
      // The dado: heavy pressed sage, one sheet a bay, on a rubber kick.
      p.add('rubber', strip(SHELL, s0, s1, 0.07, 0.07, 0.04), { slide: true, frost: 0.2 });
      p.add(hash(i, 9) < 0.5 ? 'sageGrey' : 'sageDark', bentPanel(SHELL, s0, s1, 0.15, 1.2, { lift: 0.06 }), lot(1));
      quilt(p, crop(SHELL, s0, s1, 1.62, 3.42), { cell: (s1 - s0) / 2, puff: 0.11, paint: 'quiltDark', seed: i, frost: 0.12, strap: 2, rib: 0, frame: 'railSteel' });
    }
    quilt(p, crop(SHELL, s0, s1, 3.42, FOIL), { cell: Math.min(1.25, (s1 - s0) / 2), puff: 0.1, paint: 'quiltDark', seed: i + 40, frost: 0.14, strap: 2, rib: 0, frame: 'railSteel' });
    const mid = (FOIL + TOP) / 2;
    // The roof is foil too, on purlins; a bay with a lamp in it has sheet to bolt the lamp to.
    if (i % 3 !== 2) quilt(p, crop(SHELL, s0, s1, FOIL + 0.02, TOP - 0.02), { cell: 1.25, puff: 0.09, paint: 'quiltDark', seed: i + 80, frost: 0.1, strap: 0, rib: 0 });
    else for (const [t0, t1, k] of [[FOIL + 0.02, mid, 4], [mid, TOP - 0.02, 5]] as const) p.add(hash(i, k) < 0.3 ? 'perf' : 'galvDark', bentPanel(SHELL, s0, s1, t0, t1, { lift: 0.03 }), lot(k));
    for (const k of [0.06, 0.36, 0.66, 0.96]) { const t = FOIL + (TOP - FOIL) * k; p.add('galvDark', strip(SHELL, s0, s1, t, 0.022, 0.17), { slide: true, frost: 0.2 }).add('galv', strip(SHELL, s0, s1, t, 0.055, 0.012 + 0.17), { slide: true, frost: 0.2 }); }
  }
  // Service rail and its two pipes, hip high. They stop at the archive and go home through the hull.
  for (const [a, c] of [[0.15, OPEN[0] - 0.35], [OPEN[1] + 0.35, LANE_LENGTH - 0.15]] as const) {
    for (const t of [1.24, 1.58]) p.add('railSteel', strip(SHELL, a, c, t, 0.03, 0.09), { slide: true, frost: 0.24 });
    p.add('steelDark', strip(SHELL, a, c, 1.41, 0.15, 0.02), { slide: true, shade: 0.7 });
    along(p, 'jacketGrey', a, c, 1.46, 0.1, 0.05, 12); along(p, 'copper', a, c, 1.33, 0.07, 0.019, 8);
  }
  // Two junction boxes, fed from the tray: somebody has to be able to turn this off.
  for (const [bay, w, h] of [[4, 0.62, 0.78], [RIBS.length - 6, 0.5, 0.66]] as const) {
    const s = (RIBS[bay - 1]! + RIBS[bay]!) / 2, m = onSurface(SHELL, s, 1.68, 0.1), q = new Part().merge(cabinet(w, h, 0.2, { paint: 'sageLight', frost: 0.22, seed: bay }), 0, -0.02, 0);
    q.add('galv', box(w + 0.16, 0.04, 0.1, 0.004).translate(0, 0.02, 0.0), {}).add('galv', box(w + 0.16, 0.04, 0.1, 0.004).translate(0, h - 0.1, 0.0), {});
    for (const x of [-0.16, 0, 0.13]) q.add('galv', tube([[x, h - 0.04, 0.09], [x, 3.62 - 1.68, 0.09], [x, 3.7 - 1.68, 0.16]], 0.013, 8), { frost: 0.15 });
    rime(q, [-w / 2, h - 0.02, 0.1], [w / 2, h - 0.02, 0.1], { r: 0.03, seed: bay, cover: 0.9 });
    p.mergeAt(q, m);
  }
  // Ribs over everything: a flanged beam bent to the section, foot to drum.
  for (const s of RIBS) {
    if (DEEP.some((d) => Math.abs(d - s) < 0.01)) continue;
    const S = Math.min(LANE_LENGTH - 0.16, Math.max(0.16, s)), coat = { slide: true as const, frost: 0.16, shade: pick(0.94, 1.08, s) };
    p.add('railSteel', upright(SHELL, S, 0, TOP - 0.02, 0.13, 0.068), coat).add('railSteel', upright(SHELL, S, 0, TOP - 0.02, 0.07, 0.2), coat).add('railSteel', upright(SHELL, S, 0, TOP - 0.02, 0.105, 0.012 + 0.2), coat);
    for (let t = 0.32; t < TOP; t += 0.52) for (const k of [-1, 1]) p.add('stainless', hexBolt(0.0135).applyMatrix4(onSurface(SHELL, S + k * 0.072, t, 0.212)), { frost: 0.2 });
  }
  // One tray of cables rides the frames where they start to turn, and three lines run overhead: long curves to follow.
  tray(p, 3.86);
  along(p, 'pvcWhite', 0.2, LANE_LENGTH - 0.2, 6.35, 0.32, 0.075, 14, 0.2); along(p, 'pvcTeal', 0.2, LANE_LENGTH - 0.2, 6.56, 0.29, 0.034, 10, 0.16); along(p, 'copper', 0.2, LANE_LENGTH - 0.2, 6.68, 0.28, 0.018, 7, 0.12);
  for (const s of RIBS) if (s > 0.5 && s < LANE_LENGTH - 0.5 && !DEEP.includes(s)) p.mergeAt(new Part().add('galv', box(0.05, 0.5, 0.012, 0.003).translate(0, 0, 0.222), { slide: true, frost: 0.2 })
    .add('galv', tube([[0, -0.255, 0.225], [0, -0.255, 0.36], [0, -0.17, 0.405], [0, -0.085, 0.36], [0, -0.085, 0.225]], 0.008, 6), { frost: 0.2 }), onSurface(SHELL, s, 6.52));
  p.place(b, [0, 0, 0]);
}
/** A line along the shell at height t, `lift` off it. */
function along(p: Part, paint: Paint, a: number, c: number, t: number, lift: number, r: number, seg: number, frost = 0.14) {
  const n = Math.ceil((c - a) / 0.8), pts = Array.from({ length: n + 1 }, (_, i): V3 => SHELL.at(a + (c - a) * i / n, t, lift));
  p.add(paint, tube([SHELL.at(a, t, 0.01), ...pts, SHELL.at(c, t, 0.01)], r, seg, { swap: true }), { slide: true, frost });
  if (r > 0.045) for (let s = a + 1.1; s < c - 0.4; s += 2.45) { const u = SHELL.at(s - 0.03, t, lift), v = SHELL.at(s + 0.03, t, lift); p.add('stainless', tube([u, v], r + 0.006, seg, { caps: true }), { frost }); }
}
function tray(p: Part, t: number) {
  const n = Math.ceil(LANE_LENGTH / 0.7), line = (dt: number, lift: number, sag = 0, seed = 0) => Array.from({ length: n + 1 }, (_, i): V3 => { const s = 0.15 + (LANE_LENGTH - 0.3) * i / n; return SHELL.at(s, t + dt + sag * Math.sin(s * 1.3 + seed * 5) * 0.5, lift + sag * hash(i, seed)); });
  for (const [dt, lift] of [[-0.15, 0.28], [0.15, 0.28], [-0.15, 0.33], [0.15, 0.33]] as const) p.add('galv', tube(line(dt, lift), 0.0065, 5, { swap: true }), { slide: true, frost: 0.22 });
  for (let s = 0.4; s < LANE_LENGTH - 0.2; s += 0.42) p.mergeAt(new Part().add('galv', box(0.02, 0.3, 0.008, 0.002).translate(0, 0, 0.274), { frost: 0.2 }), onSurface(SHELL, s, t));
  const cables: [Paint, number][] = [['rubber', 0.017], ['rubber', 0.012], ['rubberGrey', 0.015], ['pvcTeal', 0.009], ['rubber', 0.02], ['copper', 0.008]];
  cables.forEach(([paint, r], k) => p.add(paint, tube(line(-0.11 + k * 0.043, 0.292 + r, 0.014, k + 1), r, 6, { swap: true }), { slide: true, frost: 0.05 }));
  for (const [a, c, seed] of [[5.5, 8.4, 2], [18, 21, 4], [36, 40, 7]] as const) fringe(p, SHELL.at(a, t - 0.15, 0.3), SHELL.at(c, t - 0.15, 0.3), { max: 0.3, seed, cover: 0.6 });
}

/** The drum: one unbroken quilted curve. Everything else in the lane is quiet so that this can be looked at. */
function drumSide(b: LevelBuilder) {
  const base = 0.27, height = HIGH - base + 0.02;
  const make = (flip: boolean) => drumWall(DRUM, FLOOR + base, height, { flip, lean: (up) => WALL_FACE + lean(up + base) });
  let wall = make(false); const n = wall.normal(20, 1), at = wall.at(20, 1), toHull = acrossAt(20).h;
  if (n[0] * (toHull[0] - at[0]) + n[2] * (toHull[1] - at[2]) < 0) wall = make(true);
  const p = new Part();
  // Pulled flat behind the glass length of the drain, or it would belly into the barrel.
  const tight = (s0: number, s1: number, t0: number) => { const [x, , z] = wall.at((s0 + s1) / 2, 0.4); return t0 < 0.1 && Math.hypot(x - GLASS_AT[0], z - GLASS_AT[2]) < 1.5; };
  quilt(p, wall, { cell: 1.16, puff: 0.17, paint: 'quiltDark', seed: 21, frost: 0.05, strap: 0, rib: 0, skip: tight });
  const n1 = Math.round(wall.length / 1.16), cell = wall.length / n1, row = height / Math.round(height / 1.16);
  for (let i = 0; i < n1; i++) if (tight(i * cell, (i + 1) * cell, 0)) quilt(p, crop(wall, i * cell, (i + 1) * cell, 0, row), { cell: 1.16, puff: 0.03, paint: 'quiltDark', seed: 21 + i, frost: 0.05, strap: 0, rib: 0 });
  p.add('black', patch(wall, 0, wall.length, 0, height, 72, 5, () => -0.1, (u, v) => ({ uv: [u, v], shade: 0.5 })), SHADE);
  // Held at head and foot by one rolled angle, and along two hems by a strap as thin as it can be.
  p.add('aluminium', strip(wall, 0, wall.length, height - 0.05, 0.05, 0.09), { slide: true, frost: 0.3 });
  for (const t of [height / 4 * 1, height / 4 * 3]) { p.add('railSteel', strip(wall, 0, wall.length, t, 0.016, 0.04), { slide: true }); for (let s = 1.16; s < wall.length; s += wall.length / Math.round(wall.length / 1.16)) p.add('stainless', rod(0.034, 0.012, 12).rotateX(Math.PI / 2).applyMatrix4(onSurface(wall, s, t, 0.036)), { frost: 0.1 }); }
  p.place(b, [0, 0, 0]);
}

/** The four deep frames, each a whole portal cut from plate: foot on the hull side, over, and down behind the pipe. */
function deepFrames(b: LevelBuilder) {
  RING_FRAMES.forEach((angle, k) => {
    const t = angle * Math.PI / 180, l = Math.hypot(Math.cos(t) * 31, Math.sin(t) * 40), u: [number, number] = [Math.cos(t) * 31 / l, Math.sin(t) * 40 / l], c = round(40, 31, angle);
    const far = (to: readonly [number, number], line: Outline) => { const q = hit(c, to, line); return Math.hypot(q[0] - c[0], q[1] - c[1]) - WALL_FACE; };
    // x runs from the drum (negative) to the hull.
    const x1 = far(u, HULL) + 0.02, x0 = -far([-u[0], -u[1]], DRUM), foot = 0.28, head = 3.62, a = x1 - 0.42, e = x0 + 0.2 , R = 1.15, r = 0.75;
    const arch: V2[] = [[a, 0], ...arc(a - R, head - R, R, 0, Math.PI / 2, 9), ...arc(e + r, head - r, r, Math.PI / 2, Math.PI, 7), [e, foot]];
    const p = new Part(), coat = { slide: true as const, frost: 0.2, shade: 1.02 }, D = 0.3;
    const holes = Array.from({ length: 5 }, (_, i) => { const x = e + 1.05 + i * (a - e - 2.1) / 4; return arc(x, head + 0.62, i % 2 ? 0.15 : 0.21, 0, Math.PI * 2 * 15 / 16, 15); });
    const web = plate([...arch, [x0, foot], [x0 - 0.0, HIGH + 0.02], [x1, HIGH + 0.02], [x1, 0]], 0.03, { holes, c: 0.004, back: true });
    for (const s of [-1, 1]) p.add('galvDark', web.clone().translate(0, 0, s * 0.11 + 0.015), { ...coat });
    // Flanges: a broad cap round the inside of the arch, a lip round every hole.
    const cap = (path: V2[], w: number, d: number, paint: Paint) => p.add(paint, rib(path.map(([x, y]): V2 => [x, y]), [[-w, -d], [w, -d], [w, d], [-w, d]]).rotateY(Math.PI / 2), coat);
    cap(arch, 0.2, 0.016, 'aluminiumDark');
    for (const h of holes) cap([...h, h[0]!].map(([x, y]): V2 => [x, y]), 0.125, 0.007, 'aluminium');
    arch.forEach(([x, y], i) => { if (!i || y > head - 0.02) return; const [px, py] = arch[i - 1]!; if (Math.hypot(x - px, y - py) < 0.2) return; for (let q = 0.3; q < Math.hypot(x - px, y - py) - 0.1; q += 0.5) for (const s of [-1, 1]) { const f = q / Math.hypot(x - px, y - py); p.add('stainless', hexBolt(0.017).rotateY(Math.PI / 2 * (i < arch.length - 1 ? -1 : 1)).translate(px + (x - px) * f + (i < arch.length - 1 ? -0.016 : 0.016), py + (y - py) * f, s * 0.15), { frost: 0.2 }); } });
    for (let x = e + r; x < a - R + 0.1; x += 0.5) for (const s of [-1, 1]) p.add('stainless', hexBolt(0.017).rotateX(Math.PI / 2).translate(x, head - 0.016, s * 0.15), { frost: 0.2 });
    p.add('castSage', box(0.62, 0.05, 0.62, 0.012, { open: ['-y'] }).translate(x1 - 0.31, 0.025, 0), coat);
    for (const s of [-1, 1]) for (const z of [-1, 1]) p.add('stainless', hexBolt(0.024).rotateX(-Math.PI / 2).translate(x1 - 0.31 + s * 0.25, 0.05, z * 0.25), {});
    fringe(p, [e + r + 0.1, head - 0.012, (k % 2 ? 1 : -1) * 0.2], [a - R, head - 0.012, (k % 2 ? 1 : -1) * 0.2], { max: 0.34, seed: 11 + k, cover: 0.5 });
    for (const s of [-1, 1]) rime(p, [e + 0.5, head + 0.02, s * 0.2], [a - 0.75, head + 0.02, s * 0.2], { r: 0.024, seed: k * 2 + s, cover: 0.6, needles: 8 });
    p.place(b, new THREE.Matrix4().makeBasis(new THREE.Vector3(u[0], 0, u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-u[1], 0, u[0])).setPosition(c[0], FLOOR, c[1]));
  });
}
const arc = (cx: number, cy: number, r: number, from: number, to: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const a = from + (to - from) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

function lights(b: LevelBuilder) {
  const p = new Part(), bays = RIBS.slice(1).map((s, i): [number, number] => [RIBS[i]!, s]);
  // Jade in the roof, nearer the drum than the hull, so each one slides a long way down the foil.
  bays.forEach(([s0, s1], i) => {
    if (i % 3 !== 1) return;
    const at = onSurface(SHELL, (s0 + s1) / 2, LAMP_T, 0.06), q = panelLight(1.35, 0.6, { strength: 1.5, color: 0xc2f2da, frost: 0.25 });
    for (const e of [-1, 1]) fringe(q, [e * 0.72, -0.33, 0.05], [e * 0.72, 0.33, 0.05], { max: 0.01, cover: 0.1 });
    p.mergeAt(q, at);
    const c = SHELL.at((s0 + s1) / 2, LAMP_T, 0.07); fringe(p, SHELL.at((s0 + s1) / 2 - 0.7, LAMP_T + 0.34, 0.08), SHELL.at((s0 + s1) / 2 + 0.7, LAMP_T + 0.34, 0.08), { max: 0.22, seed: i, cover: 0.7 });
    b.lamp([c[0], c[1] - 1.0, c[2]], 0xcdeadd, 21, 11);
  });
  // One rose tube over a deep frame, deep in the bend: the far end always has a colour of its own.
  for (const s of [DEEP[1]! - 0.5]) {
    p.mergeAt(panelLight(1.5, 0.07, { strength: 1.8, color: ROSE, frost: 0.2 }), onSurface(SHELL, s, FOIL + 0.5, 0.1).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
    const c = SHELL.at(s, FOIL + 0.5, 0.5); b.lamp(c, ROSE, 7, 6);
  }
  // Amber at the knee, on the hull: the way round.
  [DEEP[0]! + 1.3, DEEP[1]! + 1.25, OPEN[1] + 2.0, DEEP[2]! + 1.3, DEEP[3]! + 1.25].forEach((s, i) => {
    p.mergeAt(bulkhead({ strength: 6, wash: [0.6, 0.35] }, 0.1), onSurface(SHELL, s, 0.74, 0.062));
    // Well off the wall, or it burns a white disc over its own lens.
    if (i % 2 === 0) b.lamp(SHELL.at(s, 0.95, 1.3), AMBER, 7.5, 7);
  });
  p.place(b, [0, 0, 0]);
}

/** The archive's mouth: a deep frosted frame, and a plate that says what is kept there. */
function mouth(b: LevelBuilder) {
  const run = runs(LANE_PLAN).find((r) => r.edge === archive)!, x = Math.abs(run.at(0, 0, 0)[2] - ARCHIVE_PORTAL.z), { w, h } = ARCHIVE_PORTAL, y = FLOOR, p = new Part(), coat = { slide: true as const, frost: 0.22 };
  for (const s of [-1, 1]) {
    p.add('castSage', box(0.3, h + 0.34, 0.3, 0.02, { open: ['-z', '-y'] }).translate(x + s * (w / 2 + 0.15), y + (h + 0.34) / 2, 0.13), coat);
    p.add('aluminium', box(0.02, h, 0.44, 0.004).translate(x + s * (w / 2 + 0.004), y + h / 2, 0.02), coat);
    for (let q = 0.3; q < h; q += 0.45) p.add('stainless', hexBolt(0.017).translate(x + s * (w / 2 + 0.22), y + q, 0.28), {});
    p.decal({ kind: 'hazard', w: 0.6, h: 0.12 }, x + s * (w / 2 + 0.12), y + 0.5, 0.281, 0, 0, Math.PI / 2);
  }
  p.add('castSage', box(w + 0.02, 0.34, 0.3, 0.02, { open: ['-z', '+x', '-x'] }).translate(x, y + h + 0.17, 0.13), coat);
  p.add('aluminiumDark', box(w, 0.02, 0.44, 0.004).translate(x, y + h + 0.012, 0.02), coat);
  p.add('vaultGreen', box(1.9, 0.24, 0.02, 0.006, { open: ['-z'] }).translate(x, y + h + 0.18, 0.288), {});
  p.decal({ kind: 'stencil', text: 'SEED ARCHIVE', size: 0.15, color: 0xd6d2bc, worn: 0.12 }, x, y + h + 0.18, 0.299);
  rime(p, [x - w / 2 - 0.25, y + h + 0.345, 0.24], [x + w / 2 + 0.25, y + h + 0.345, 0.24], { r: 0.045, seed: 3, cover: 0.9 });
  fringe(p, [x - w / 2 + 0.1, y + h + 0.004, 0.27], [x + w / 2 - 0.1, y + h + 0.004, 0.27], { max: 0.2, seed: 8, cover: 0.5 });
  p.place(b, run.matrix);
}

function ends(b: LevelBuilder) {
  // The hall's bulkhead closes one end.
  walls(b, { outline: LANE_PLAN, floor: FLOOR, roof: LANE_ROOF, skip: LANE_PLAN.map((_, i) => i).filter((i) => i !== hall), seed: 61, services: 'none',
    openings: [{ edge: hall, along: HALL_PORTAL_ALONG, width: HULL_OPENING.w, bottom: FLOOR, top: FLOOR + HULL_OPENING.h }], style: { ...SAGE_WALL, panel: 'sageGrey', lower: 'sageDark', band: null, frost: 0.2 } });
  // The Coil Vault's shutter closes the other. Its housing and lining are the vault's; the wall just outside them is ours.
  walls(b, { outline: LANE_PLAN, floor: FLOOR, roof: LANE_ROOF, skip: LANE_PLAN.map((_, i) => i).filter((i) => i !== coil), seed: 67, services: 'none',
    openings: [{ edge: coil, along: LANE_PLAN[coil]![0] - JACKET_ENTRY[0], width: 4.96, bottom: FLOOR, top: FLOOR + 3.08 }], style: { ...SAGE_WALL, panel: 'sageGrey', lower: 'sageDark', band: null, frost: 0.3 } });
  backing(b, { outline: LANE_PLAN, floor: FLOOR - 0.1, roof: LANE_ROOF + 0.3, openings: [
    { edge: hall, along: HALL_PORTAL_ALONG, width: HULL_OPENING.w, bottom: FLOOR, top: FLOOR + HULL_OPENING.h },
    { edge: coil, along: LANE_PLAN[coil]![0] - JACKET_ENTRY[0], width: 4.96, bottom: FLOOR, top: FLOOR + 3.08 },
    { edge: archive, along: ARCHIVE_PORTAL.along, width: ARCHIVE_PORTAL.w, bottom: FLOOR, top: FLOOR + ARCHIVE_PORTAL.h },
  ] });
  backing(b, { outline: GANTRY, floor: FLOOR - 0.1, roof: GANTRY_ROOF + 0.3, skip: [4, 8] }); // open to the lane and the hall
  // The gantry: a plain steel box between two rooms, ribbed and cold.
  for (const run of runs(GANTRY)) if (GANTRY_WALLS.includes(run.edge)) wallRun(b, run, { ...SAGE_WALL, panel: 'sageGrey', lower: 'sageDark', kinds: ['pressed', 'plain'], lowerKinds: ['plain'], pitch: 1.9, frost: 0.2, band: [1.12, 1.4] }, { floor: FLOOR, roof: GANTRY_ROOF, seed: 70, services: 'pipes' });
  ceiling(b, { outline: GANTRY, y: GANTRY_ROOF, beams: 'x', seed: 12, style: { beam: 'aluminiumDark', panel: 'sageGrey', frost: 0.2, coffers: ['panel', 'ribbed', 'panel', 'quilt'], pitch: 1.5, bay: 1.6 } });
  panelLight(1.1, 0.5, { strength: 1.4, color: 0xb4f0d2 }).place(b, mount([69.9, GANTRY_ROOF - 0.34, -87], [0, -1, 0], [0.5, 0, 1]));
  b.lamp([69.7, GANTRY_ROOF - 1.0, -87.6], JADE, 24, 10);
}

function floors(b: LevelBuilder) {
  const name = 'jacket-lane-floor', middle = LANE_ROUTE.slice(3).map(([x, , z]): Point => [x, z]);
  floorPlan(b, {
    name, outline: LANE_PLAN, levels: [FLOOR], base: 'slate',
    zones: [
      { finish: 'grating', shape: { path: middle, width: 4.1 }, alongZ: true, why: 'The lane walks on open grating: what melts has somewhere to go' },
      { finish: 'plank', shape: { poly: GANTRY }, alongZ: true, why: 'The gantry hangs in air' },
      { finish: 'tread', shape: { rect: [54, ARCHIVE_PORTAL.z - 2.2, 57.2, ARCHIVE_PORTAL.z + 2.2] }, why: 'Where the carts turn in' },
    ],
    traffic: [{ path: middle, width: 0.8, weight: 0.9 }],
    // The drum sweats, and it freezes where it lands.
    stain: (x, z, n) => { let d = Infinity; for (let i = 1; i < DRUM.length; i++) { const [ax, az] = DRUM[i - 1]!, [cx, cz] = DRUM[i]!, ex = cx - ax, ez = cz - az, k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); d = Math.min(d, Math.hypot(ax + ex * k - x, az + ez * k - z)); } return Math.max(0, 1 - Math.abs(d - 1.3) / 0.6) * (0.25 + n * 0.75); },
  });
  deck(b, name, LANE_PLAN, FLOOR, 0.33); deck(b, name, GANTRY, FLOOR, 0.25);
}

/** Quarters of the bend, and the gantry by itself. */
const quarter = (_x: number, _y: number, z: number, ice: boolean) => z < -81.5 ? 'lane gantry' : ice ? `lane ice ${z > -60}` : `lane ${Math.min(3, Math.floor((z + 81.5) / 10.9))}`;
export function dressLane(b: LevelBuilder, more: () => void) {
  floors(b);
  inCells(b, quarter, ['railSteel', 'aluminiumDark', 'galvDark', 'galv', 'castSage', 'sageLight', 'castTeal', 'castDark', 'pvcWhite'], () => { drumSide(b); hullSide(b); deepFrames(b); lights(b); mouth(b); ends(b); more(); });
}

