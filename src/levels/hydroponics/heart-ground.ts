// The Heart's floors: terraces, ramps and the walk across them, planter fronts, the pond's bank, and the rails.
import * as THREE from 'three';
import { insidePoly, type LevelBuilder, type V3 } from '../../game/level';
import { blockMesh, slabGeometry, type Outline } from '../shared/blockout';
import { quads } from '../shared/blockout-round';
import type { Way } from '../shared/garden-planter';
import { BANK, bar, beam, clip, deckPanel, dress, front, round, type FrontOptions } from './heart-kit';
import {
  arcBed, ARRIVAL, ARRIVAL_HANG, ARRIVAL_SOLID, BALCONY, BANKS, beside, CAUSEWAY, DECK_GRID, DECK_WEST, DOCK_DECK, dockAt, drumAt, GROUND, HEART_PLAN, inDrum, inset, ISLANDS, KERB, MAIN,
  MAIN_LANDING, NORTHWEST_RAMP, PATHS, POND, pondOutline, rampEnd, SHELVES, SOUTH_RAMP, SOUTHWEST_RAMP, strip, THROAT, TROUGHS, UNDERCROFT, WAKE_BEDS,
  WAKE_PLAN, WAKE_TERRACE, WALL, WALL_BEDS, WALL_STEPS, WEST_PLAN, WEST_TERRACE, type Incline,
} from './heart-layout';
import { collidersOnly, hash, Part, pick, type Paint } from '../kit/paint';
import { ball, box, plate, tube, type G } from '../kit/shape';

type Point = Outline[number];
const area = (o: Outline) => o.reduce((s, [x, z], i) => { const [a, c] = o[(i + 1) % o.length]!; return s + x * c - a * z; }, 0);
/** A level sheet with its top at y. */
export const sheet = (plan: Outline, y: number, holes: Outline[] = [], thick = 0.02): G =>
  plate(plan.map(([x, z]) => [x, -z] as const), thick, { holes: holes.map((h) => h.map(([x, z]) => [x, -z] as const)), c: 0.001 }).rotateX(-Math.PI / 2).translate(0, y, 0);
/** Fronts round an outline, wherever `shows` says there is something to see. */
export function sides(p: Part, plan: Outline, y0: number, y1: number, o: FrontOptions & { shows?: (x: number, z: number) => boolean } = {}) {
  const loop = area(plan) < 0 ? [...plan].reverse() : [...plan], n = loop.length;
  const seen = loop.map(([x, z], i) => { const [a, c] = loop[(i + 1) % n]!; return Math.hypot(a - x, c - z) > 0.02 && (o.shows?.((x + a) / 2, (z + c) / 2) ?? true); });
  const start = seen.findIndex((s, i) => s && !seen[(i + n - 1) % n]);
  if (start < 0) { if (seen[0]) front(p, [...loop, loop[0]!], y0, y1, o); return; }
  for (let i = 0; i < n; i++) {
    const at = (start + i) % n; if (!seen[at] || (i && seen[(at + n - 1) % n])) continue;
    const line = [loop[at]!]; let k = at; while (seen[k] && line.length <= n) { k = (k + 1) % n; line.push(loop[k]!); }
    front(p, line, y0, y1, o);
  }
}
const off = (r: number) => (x: number, z: number) => inDrum(x, z).r < r;

export function heartGround(b: LevelBuilder) {
  collidersOnly(b, () => colliders(b));
  dress(b, 'cast*', () => shade(b));
  dress(b, 'ground', () => ground(b));
  dress(b, 'north', () => arrival(b));
  dress(b, 'west', () => west(b));
  dress(b, 'south', () => south(b));
  dress(b, 'bank', () => bank(b), BANK);
  dress(b, 'rails*', () => rails(b));
}

// ---- What you stand on
const RAMPS = [NORTHWEST_RAMP, SOUTHWEST_RAMP, SOUTH_RAMP];
/** A ramp filled in down to the ground. */
function rampGeometry(ramp: Incline) {
  const [[ax, az], [bx, bz]] = rampEnd(ramp, 'high'), [[cx, cz], [dx, dz]] = rampEnd(ramp, 'low'), [hi, lo, foot] = [ramp.high[1], ramp.low[1], GROUND - 0.3];
  const top: V3[] = [[ax, hi, az], [bx, hi, bz], [dx, lo, dz], [cx, lo, cz]], under = top.map(([x, , z]): V3 => [x, foot, z]);
  return quads([[top[0]!, top[1]!, top[2]!, top[3]!], ...top.map((p, i): [V3, V3, V3, V3] => { const j = (i + 1) % 4; return [p, under[i]!, under[j]!, top[j]!]; })]);
}
function colliders(b: LevelBuilder) {
  const platform = (plan: Outline, top: number, foot = GROUND - 0.02) => { blockMesh(b, 'earth', slabGeometry(plan, top, 0.3)); if (top - 0.3 > foot) blockMesh(b, 'cover', slabGeometry(plan, top - 0.3, top - 0.3 - foot)); };
  blockMesh(b, 'earth', slabGeometry(HEART_PLAN, GROUND, 0.4, [pondOutline()]));
  platform(ARRIVAL_SOLID, ARRIVAL); platform(ARRIVAL_HANG, ARRIVAL, UNDERCROFT.roof); platform(WEST_PLAN, WEST_TERRACE); platform(WAKE_PLAN, WAKE_TERRACE);
  for (const ramp of RAMPS) blockMesh(b, 'path', rampGeometry(ramp));
  const y = GROUND - POND.depth;
  blockMesh(b, 'earth', bankGeometry()); blockMesh(b, 'earth', slabGeometry(pondOutline(POND.slope), y, 0.3));
  platform(MAIN_LANDING, GROUND + 0.05, y - 0.1); platform(CAUSEWAY, GROUND + 0.04, y - 0.1);
  const kerb = (plan: Outline, floor: number, top: number) => blockMesh(b, 'cover', slabGeometry(plan, top, top - floor + 0.02));
  for (const { plan, top } of [...BANKS, ...SHELVES]) kerb(plan, GROUND, top);
  for (const { r, from, to, floor } of WALL_BEDS) kerb(arcBed(r, WALL, from, to), floor, floor + KERB);
  for (const { r, out, from, to, foot, top } of WALL_STEPS) kerb(arcBed(r, out, from, to), foot, top);
  for (const { plan, floor } of ISLANDS) kerb(plan, floor, floor + KERB);
  for (const { line, far } of TROUGHS) kerb(strip(line, far, -0.12), ARRIVAL, ARRIVAL + 0.42);
}
const bankGeometry = () => {
  const rim = pondOutline(), bed = pondOutline(POND.slope), y = GROUND - POND.depth;
  return quads(rim.map(([x, z], i) => {
    const j = (i + 1) % rim.length;
    return [[x, GROUND, z], [bed[i]![0], y, bed[i]![1]], [bed[j]![0], y, bed[j]![1]], [rim[j]![0], GROUND, rim[j]![1]]];
  }));
};
/** Only its shadow matters: without it the lamps shine straight through the balcony. */
function shade(b: LevelBuilder) {
  const p = new Part(), slab = (plan: Outline, y: number, d: number) => p.add('castDark', plate(plan.map(([x, z]) => [x, -z] as const), d, { back: true, c: 0.002 }).rotateX(-Math.PI / 2).translate(0, y, 0));
  slab(inset(ARRIVAL_HANG, 0.06), ARRIVAL - 0.1, 0.3); slab(MAIN_LANDING, GROUND - 0.02, 0.2); slab(CAUSEWAY, GROUND - 0.03, 0.2);
  p.place(b, [0, 0, 0]);
}

// ---- The walk: pressed panels of perforated sheet between two lips, drawn in wherever the terrace is narrow. It is three panels wide
// from the balcony to the causeway, like the ramps, and turns to meet each ramp, the dock and the causeway square: every joint carries on.
export interface Walk { y: number; left: Point[]; right: Point[]; /** The way across at each station, toward the left. */ across: Point[] }
const COLUMNS = 3, SEAM_EASE = 4.5;
const obstacles = (y: number): Outline[] => [
  ...ISLANDS.filter((i) => i.floor === y).map((i) => i.plan), ...WALL_BEDS.filter((w) => w.floor === y).map((w) => arcBed(w.r, WALL, w.from, w.to)),
  ...(y === ARRIVAL ? TROUGHS.map(({ line, far }) => strip(line, far, -0.12)) : []), ...(y === WAKE_TERRACE ? WAKE_BEDS : []),
];
const platforms = (y: number): Outline[] => y === ARRIVAL ? [ARRIVAL_SOLID, ARRIVAL_HANG] : y === WEST_TERRACE ? [WEST_PLAN] : y === WAKE_TERRACE ? [WAKE_PLAN] : [HEART_PLAN];
/** Where there is floor to pave on a level: not over a drop, in a bed or in the pond. */
const pavable = (y: number) => {
  const floors = platforms(y), blocked = obstacles(y), pond = y === GROUND ? pondOutline() : null;
  return (x: number, z: number) => floors.some((f) => insidePoly(f, x, z)) && !blocked.some((o) => insidePoly(o, x, z)) && !(pond && insidePoly(pond, x, z));
};
/** The walk's two edges on every level, never over a drop or through a bed. */
export const WALKS: Walk[] = PATHS.map(({ line, y, width, from, to }) => {
  const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), length = curve.getLength(), n = Math.max(2, Math.round(length / 1.5));
  const open = pavable(y), heading = ([l, r]: [Point, Point]) => Math.atan2(l[1] - r[1], l[0] - r[0]), half = ([l, r]: [Point, Point]) => Math.hypot(l[0] - r[0], l[1] - r[1]) / 2;
  const stations = Array.from({ length: n + 1 }, (_, i) => {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), s = length * i / n;
    let turn = Math.atan2(-t.x, t.z), reachTo = width / 2, slack = 0.3;
    // Near a seam it swings round and widens to match, spread over a few panels so that no one of them is a wedge.
    for (const [seam, away] of [[from, s], [to, length - s]] as const) if (seam) {
      const k = Math.max(0, 1 - away / Math.min(SEAM_EASE, length / 2)), d = heading(seam) - turn;
      turn += Math.atan2(Math.sin(d), Math.cos(d)) * k; reachTo += (half(seam) - reachTo) * k; slack *= 1 - k;
    }
    const nx = Math.cos(turn), nz = Math.sin(turn);
    const reach = (side: number) => { let d = 0; while (d < reachTo && open(p.x + nx * side * (d + slack), p.z + nz * side * (d + slack))) d += 0.05; return Math.min(d, reachTo); };
    // On a seam it is as wide as the seam: measured there, on the very edge of its floor, it would come out as nothing and pinch its neighbours.
    const met = i === 0 ? from : i === n ? to : undefined;
    return { x: p.x, z: p.z, nx, nz, l: met ? half(met) : reach(1), r: met ? half(met) : reach(-1) };
  });
  // Ease each edge in to its narrowest neighbours, so that it bends instead of stepping.
  const ease = (k: 'l' | 'r') => stations.map((s, i) => Math.min(s[k], ((stations[i - 1] ?? s)[k] + s[k] + (stations[i + 1] ?? s)[k]) / 3));
  const L = ease('l'), R = ease('r');
  const left = stations.map((s, i): Point => [s.x + s.nx * L[i]!, s.z + s.nz * L[i]!]), right = stations.map((s, i): Point => [s.x - s.nx * R[i]!, s.z - s.nz * R[i]!]);
  for (const [seam, i] of [[from, 0], [to, n]] as const) if (seam) [left[i], right[i]] = [[...seam[0]], [...seam[1]]];
  return { y, left, right, across: stations.map((s): Point => [s.nx, s.nz]) };
});
const walkAt = (y: number): Outline[] => WALKS.filter((w) => w.y === y).map((w) => [...w.left, ...[...w.right].reverse()]);
export const GROUND_WALKS = walkAt(GROUND), WEST_WALKS = walkAt(WEST_TERRACE);
/** The whole way down that has to stay clear of leaves, and how high its floor is at a point: every paved walk, the ramps between
 * them at their full width, the turn at each ramp's end, and the dock's deck up to the bench. */
export const HEART_WAYS: Way[] = [
  ...WALKS.map((w) => ({ plan: [...w.left, ...[...w.right].reverse()], floor: () => w.y })),
  ...RAMPS.flatMap((ramp): Way[] => {
    const { high, low } = ramp, dx = low[0] - high[0], dz = low[2] - high[2], run = dx * dx + dz * dz;
    return [
      { plan: [...rampEnd(ramp, 'high'), ...[...rampEnd(ramp, 'low')].reverse()], floor: (x, z) => high[1] + (low[1] - high[1]) * ((x - high[0]) * dx + (z - high[2]) * dz) / run },
      ...[high, low].map(([x, y, z]): Way => ({ plan: Array.from({ length: 16 }, (_, i): Point => [x + Math.cos(i * Math.PI / 8) * 1.75, z + Math.sin(i * Math.PI / 8) * 1.75]), floor: () => y })),
    ];
  }),
  { plan: [dockAt(-3, -0.8), dockAt(3.3, -0.8), ...DOCK_DECK.slice(2)], floor: () => GROUND },
];
/** The end and the back of the planted steps that stand against the undercroft, which is walled in there. */
export const SHELF_END = 93.2, SHELF_BACK = -70.62;
/** Behind that wall, up to the soffit: the steps' plants must not come through it. */
export const UNDERCROFT_END: Way = { plan: [[UNDERCROFT.x0, SHELF_BACK], [SHELF_END, SHELF_BACK], [SHELF_END, UNDERCROFT.back], [UNDERCROFT.x0, UNDERCROFT.back]], floor: () => GROUND + 1.1, high: 3.4 };
/** Under the balcony, where nobody plants. */
export const UNDER_BALCONY: Outline = [[90.3, -76.1], [121.2, -76.1], [121.2, -70.9], [114, -69.2], [104, -69.4], [96, -70.9], [90.3, -71.2]];
/** The promenade: grating from the pond's coping out to the walk, the dock or a bed. Its nodes, by angle. */
const SHORE_NODES = (() => {
  const blocked = [...GROUND_WALKS, DOCK_DECK, UNDER_BALCONY, CAUSEWAY, ...ISLANDS.filter((i) => i.floor === GROUND).map((i) => i.plan), SHELVES[5]!.plan, BANKS[2]!.plan, [...rampEnd(SOUTH_RAMP, 'high'), ...[...rampEnd(SOUTH_RAMP, 'low')].reverse()]], rim = pondOutline(-0.013);
  return Array.from({ length: 49 }, (_, i) => {
    const degrees = -88 + i * 3.75, k = ((degrees / 7.5) % 48 + 48) % 48, a = rim[Math.floor(k)]!, c = rim[Math.ceil(k) % 48]!, t = k % 1, near: Point = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
    const out = Math.hypot(near[0] - MAIN.x, near[1] - MAIN.z), dir = [(near[0] - MAIN.x) / out, (near[1] - MAIN.z) / out], at = (d: number): Point => [near[0] + dir[0]! * d, near[1] + dir[1]! * d];
    let d = 0; while (d < 3.4 && !blocked.some((o) => insidePoly(o, ...at(d + 0.06)))) d += 0.05;
    return { near, d, at };
  });
})();
export const SHORE_DECK: Outline = [...SHORE_NODES.map((n) => n.near), ...[...SHORE_NODES].reverse().map((n) => n.at(n.d))];
function promenade(p: Part) {
  for (let i = 0; i + 1 < SHORE_NODES.length; i++) {
    const a = SHORE_NODES[i]!, c = SHORE_NODES[i + 1]!, rows = Math.max(1, Math.round(Math.min(a.d, c.d) / 1.5));
    if (Math.min(a.d, c.d) < 0.12 && Math.max(a.d, c.d) < 0.5) continue;
    for (let r = 0; r < rows; r++) deckPanel(p, [a.at(a.d * r / rows), c.at(c.d * r / rows), c.at(c.d * (r + 1) / rows), a.at(a.d * (r + 1) / rows)], GROUND + PROUD, { seed: hash(i, r), wet: 0.6 });
  }
  p.add('castDark', sheet(SHORE_DECK, GROUND + 0.004), {});
}
/** The pond's rim: a cast kerb you could sit on, open where the causeway and the dock meet it. */
function coping(p: Part, open: (x: number, z: number) => boolean) {
  const line = pondOutline(-0.0055), n = line.length;
  const ok = (t: number, [ax, az]: Point, [cx, cz]: Point) => open(ax + (cx - ax) * t, az + (cz - az) * t);
  for (let i = 0; i < n; i++) {
    const p0 = line[i]!, p1 = line[(i + 1) % n]!, l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), N = 16;
    // Cut short where the causeway or the dock comes through.
    let from = 0, to = N; while (from < N && !ok(from / N, p0, p1)) from++; while (to > from && !ok(to / N, p0, p1)) to--;
    if ((to - from) / N * l < 0.12) continue;
    const at = (t: number): V3 => [p0[0] + (p1[0] - p0[0]) * t, GROUND, p0[1] + (p1[1] - p0[1]) * t], j = 0.006 / l;
    p.add(hash(i, 4) < 0.25 ? 'warmGreyDark' : 'warmGrey', beam([at(from / N + j), at(to / N - j)], [[-0.2, -0.2], [0.2, -0.05], [0.2, 0.05], [0.185, 0.065], [-0.18, 0.065], [-0.2, 0.045]], [0, 1, 0]), { shade: pick(0.85, 1.08, i), slide: [pick(0, 3, i, 2), pick(0, 3, i, 3)] });
  }
}
/** How far the panels stand above the floor under them. */
const PROUD = 0.02;
const LIP = bar(0.075, -0.02, 0.05, 0.014);
/** Panels between two edges, station by station: as many across as asked, on joints that run the whole way. */
function ribbon(p: Part, left: Point[], right: Point[], y: number, o: { wet?: number; columns?: number } = {}) {
  const n = o.columns ?? COLUMNS, on = (a: Point, c: Point, k: number): Point => [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n];
  for (let i = 0; i + 1 < left.length; i++) for (let k = 0; k < n; k++) {
    const [a, c, d, e] = [left[i]!, left[i + 1]!, right[i + 1]!, right[i]!];
    deckPanel(p, [on(a, e, k), on(c, d, k), on(c, d, k + 1), on(a, e, k + 1)], y, { wet: o.wet });
  }
}
function lay(p: Part, { y, left, right }: Walk) {
  ribbon(p, left, right, y + PROUD, { wet: y === GROUND ? 0.6 : undefined });
  for (const edge of [left, right]) p.add('deckFrame', beam(edge.map(([x, z]): V3 => [x, y, z]), LIP, [0, 1, 0]), { slide: true });
}
/** A floor of square panels, cut to its outline. */
export function decked(p: Part, region: Outline, y: number, o: { /** Along the turn, and across it. */ cell?: [number, number]; turn?: number; /** Where two joints cross. */ origin?: Point; skip?: Outline[]; wet?: number } = {}) {
  const [cu, cv] = o.cell ?? [1.5, 1.5], a = o.turn ?? 0, c = Math.cos(a), s = Math.sin(a), [ox, oz] = o.origin ?? region[0]!;
  const into = ([x, z]: Point): Point => [(x - ox) * c + (z - oz) * s, -(x - ox) * s + (z - oz) * c], back = ([u, v]: Point): Point => [ox + u * c - v * s, oz + u * s + v * c];
  const local = region.map(into), us = local.map(([u]) => u), vs = local.map(([, v]) => v);
  for (let u = Math.floor(Math.min(...us) / cu); u * cu < Math.max(...us); u++) for (let v = Math.floor(Math.min(...vs) / cv); v * cv < Math.max(...vs); v++) {
    const cut = clip(local, [[u * cu, v * cv], [(u + 1) * cu, v * cv], [(u + 1) * cu, (v + 1) * cv], [u * cu, (v + 1) * cv]]).map(back);
    if (cut.length < 3) continue;
    if (o.skip?.some((h) => cut.every(([x, z]) => insidePoly(h, x, z)))) continue;
    deckPanel(p, cut, y, { seed: hash(u, v, y), wet: o.wet });
  }
}

/** Panels down a slope with raised cleats, a lip each side, and solid flanks. */
function rampDeck(p: Part, ramp: Incline) {
  const { high, low, width } = ramp, dx = low[0] - high[0], dz = low[2] - high[2], run = Math.hypot(dx, dz), drop = low[1] - high[1], long = Math.hypot(run, drop);
  const down = new THREE.Vector3(dx, drop, dz).normalize(), across = new THREE.Vector3(-dz, 0, dx).normalize(), up = across.clone().cross(down).normalize();
  if (up.y < 0) { up.negate(); across.negate(); }
  // Local: x across, y up off the slope, z down it.
  const m = new THREE.Matrix4().makeBasis(across, up, across.clone().cross(up)).setPosition(...high), w = width - 0.1, q = new Part(), rows = Math.round(long / 1.5), zs = m.elements[8]! * down.x + m.elements[9]! * down.y + m.elements[10]! * down.z > 0 ? 1 : -1;
  for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) {
    const [z0, z1] = [zs * long * i / rows, zs * long * (i + 1) / rows], [x0, x1] = [w * (j / 3 - 0.5), w * ((j + 1) / 3 - 0.5)];
    deckPanel(q, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], PROUD, { seed: hash(i, j, long) });
  }
  // What shows down the joints, and reaches under the floors at both ends.
  q.add('castDark', sheet([[-width / 2, -zs * 0.12], [width / 2, -zs * 0.12], [width / 2, zs * (long + 0.12)], [-width / 2, zs * (long + 0.12)]], -0.012), {});
  for (let z = 0.35; z < long - 0.2; z += 0.42) q.add('deckFrame', box(w - 0.3, 0.014, 0.035, 0.005, { open: ['-y'] }).translate(0, PROUD + 0.006, zs * z), { shade: 1.05 });
  for (const s of [-1, 1]) q.add('aluminium', beam([[s * (w / 2 + 0.01), 0, 0], [s * (w / 2 + 0.01), 0, zs * long]], bar(0.09, -0.12, 0.09, 0.016), [0, 1, 0]), { slide: true });
  p.mergeAt(q, m);
  const [[ax, az], [bx, bz]] = rampEnd(ramp, 'high'), [[cx, cz], [ex, ez]] = rampEnd(ramp, 'low');
  // Flanks: sheet, down to the lower floor.
  const flank = (hx: number, hz: number, lx: number, lz: number, side: number) => {
    const l = Math.hypot(lx - hx, lz - hz), n = Math.round(l / 1.6), yaw = -Math.atan2(lz - hz, lx - hx), g = new Part();
    for (let i = 0; i < n; i++) { const [s0, s1] = [l * i / n + 0.006, l * (i + 1) / n - 0.006], t = (s: number) => drop * s / l - 0.04, foot = drop - 0.4; g.add('warmGreyDark', plate([[s0, foot], [s1, foot], [s1, t(s1)], [s0, t(s0)]], 0.03, { back: true }), { shade: pick(0.88, 1.08, i, l), slide: true }); }
    p.merge(g, hx, high[1], hz, yaw); void side;
  };
  flank(ax, az, cx, cz, 1); flank(bx, bz, ex, ez, -1);
}

// ---- Level by level
const soil = (p: Part, plan: Outline, top: number) => {
  p.add('soil', sheet(inset(plan, 0.06), top + 0.008), { slide: true });
  // The drip line lies on the soil a hand in from the edge, with an emitter every half metre.
  const line = inset(plan, 0.32), loop: V3[] = [...line, line[0]!].map(([x, z], i) => [x, top + 0.03 + 0.006 * Math.sin(i * 2.3), z]);
  if (Math.abs(area(line)) > 1) p.add('rubber', beam(loop, round(0.011, 4), [0, 1, 0], { caps: false }), {});
};
const pave = (p: Part, plan: Outline, y: number, holes: Outline[] = []) => p.add('paver', sheet(plan, y - 0.006, holes), {});
/** Pavers a stride wide either side of the walk, as far as there is floor for them. */
const shoulder = (p: Part, w: Walk, by: number) => {
  const open = pavable(w.y), edge = (line: Point[], side: number) => line.map(([x, z], i): Point => {
    const [nx, nz] = w.across[i]!; let d = 0; while (d < by && open(x + nx * side * (d + 0.08), z + nz * side * (d + 0.08))) d += 0.05;
    return [x + nx * side * d, z + nz * side * d];
  });
  p.add('paver', sheet([...edge(w.left, 1), ...edge(w.right, -1).reverse()], w.y + 0.004, [], 0.03), {});
};

function arrival(b: LevelBuilder) {
  const p = new Part(), y = ARRIVAL, skip = [...obstacles(y), [[THROAT.x0 - 0.7, -77], [THROAT.x0 - 0.7, THROAT.z], [THROAT.x1 + 0.7, THROAT.z], [THROAT.x1 + 0.7, -80]] as Outline];
  // The balcony is decked from the bed at its back to the lip over the pond.
  const lip = beside(BALCONY, -0.07), region: Outline = [[121.4, -76.5], ...lip.map(([x, z]): Point => [Math.min(121.4, x), z]), [DECK_WEST[0][0], -70.6], [DECK_WEST[0][0], -75.75], [109, -75.75], [109, THROAT.z + 0.02], [114.3, THROAT.z + 0.02], [114.3, -78.5], [120, -78.3]];
  decked(p, region, y + PROUD, { skip, origin: [DECK_GRID.x, DECK_GRID.z], cell: [DECK_GRID.cell, DECK_GRID.cell] });
  p.add('deckFrame', beam(region.slice(1, 7).map(([x, z]): V3 => [x, y, z]), LIP, [0, 1, 0]), { slide: true });
  p.add('deckFrame', beam([DECK_WEST[1], [DECK_WEST[0][0], -75.75], [97.5, -75.75]].map(([x, z]): V3 => [x!, y, z!]), LIP, [0, 1, 0]), { slide: true });
  // The sill, under the mouth of the way in.
  p.add('castDark', sheet([[THROAT.x0 - 0.3, -75.2], [THROAT.x1 + 0.3, -75.2], [THROAT.x1 + 0.3, THROAT.z + 0.2], [THROAT.x0 - 0.3, THROAT.z + 0.2]], y - 0.002), {});
  pave(p, ARRIVAL_SOLID, y); pave(p, inset(ARRIVAL_HANG, 0.05), y);
  // The two slabs' pavers stop short of each other: the same bond, a hair lower, runs under the joint.
  p.add('paver', sheet([[89.6, -76.8], [97.8, -76.8], [97.8, -75.9], [90.6, -75.9], [90.6, -70.6], [89.6, -70.6]], y - 0.012), {});
  lay(p, WALKS[1]!);
  // The slab's edge: a deep channel over the drop.
  sides(p, ARRIVAL_HANG, UNDERCROFT.roof - 0.02, y, { shows: (x, z) => x > 90.05 && z > -76.2 && !(x > THROAT.x0 - 0.5 && x < THROAT.x1 + 0.5 && z < THROAT.z + 0.1), foot: false, cap: null, pitch: 2.2 });
  const under = inset(ARRIVAL_HANG, 0.03).map(([x, z]) => [x, z] as const);
  p.add('warmGreyDark', plate(under, 0.02).rotateX(Math.PI / 2).translate(0, UNDERCROFT.roof, 0), { slide: true, shade: 0.8 });
  for (const { plan, floor } of ISLANDS.filter((i) => i.floor === y)) { sides(p, plan, floor, floor + KERB, { lamps: 3, shows: (_, z) => z > -75.7 }); soil(p, plan, floor + KERB); }
  for (const { line, far } of TROUGHS) { const plan = strip(line, far, -0.12); sides(p, plan, y, y + 0.42, { lamps: 3 }); soil(p, plan, y + 0.42); }
  for (const { r, from, to, floor } of WALL_BEDS.filter((w) => w.floor === y)) { const plan = arcBed(r, WALL, from, to); sides(p, plan, floor, floor + KERB, { lamps: 3, shows: off(0.97) }); soil(p, plan, floor + KERB); }
  shelves(p, [0, 1]); rampDeck(p, NORTHWEST_RAMP);
  front(p, [[93.2, -70.45], [88, -70.2], rampEnd(NORTHWEST_RAMP, 'high')[0]].map(([x, z]): Point => [x!, z!]), SHELVES[0]!.top - 0.05, y, { foot: false, lamps: 2 });
  // The upper step's end wall goes down to the ground: there is nothing under it but the backs of the beds.
  front(p, [[SHELF_END, SHELF_BACK], [SHELF_END, -68.42]], GROUND, SHELVES[0]!.foot, { cap: null, lamps: 0 });
  p.place(b, [0, 0, 0]);
}
/** The steps a wall bed climbs in. */
const steps = (p: Part, low: number, high: number) => {
  for (const { r, out, from, to, foot, top } of WALL_STEPS) if (foot > low && foot < high) { const plan = arcBed(r, out, from, to); sides(p, plan, foot, top, { lamps: 0, foot: false, pitch: 2, shows: off(out - 0.004) }); soil(p, plan, top); }
};
/** The stepped planters between terrace and water. */
function shelves(p: Part, which: number[]) {
  for (const i of which) {
    const { plan, line, near, top, foot } = SHELVES[i]!, back = beside(line, near);
    const hidden = (x: number, z: number) => back.some((a, k) => { const c = back[k + 1]; return c && Math.hypot((a[0] + c[0]) / 2 - x, (a[1] + c[1]) / 2 - z) < 0.05; });
    sides(p, plan, foot, top, { lamps: 3, drains: true, shows: (x, z) => !hidden(x, z) });
    soil(p, plan, top);
  }
}
const bankFront = (p: Part, i: number, foot: number) => { const { plan, top } = BANKS[i]!; sides(p, plan, foot, top, { lamps: 0, shows: off(0.95) }); soil(p, plan, top); };
function west(b: LevelBuilder) {
  const p = new Part(), y = WEST_TERRACE, walk = WALKS[2]!;
  p.add('soil', sheet(WEST_PLAN, y - 0.01), {}); shoulder(p, walk, 0.55); lay(p, walk);
  shelves(p, [2, 3, 4]); rampDeck(p, SOUTHWEST_RAMP); bankFront(p, 0, y); bankFront(p, 1, WAKE_TERRACE);
  const edge: Outline = [rampEnd(NORTHWEST_RAMP, 'low')[0], [79.2, -61.5], [79.6, -57], [78, -53], rampEnd(SOUTHWEST_RAMP, 'high')[0]];
  front(p, edge, SHELVES[2]!.top - 0.05, y, { foot: false, lamps: 2 });
  for (const { r, from, to, floor } of WALL_BEDS.filter((w) => w.floor === y)) { const plan = arcBed(r, WALL, from, to); sides(p, plan, floor, floor + KERB, { lamps: 3, shows: off(0.97), drains: true }); soil(p, plan, floor + KERB); }
  steps(p, y, 99);
  for (const { plan, floor } of ISLANDS.filter((i) => i.floor === y)) { sides(p, plan, floor, floor + KERB, { lamps: 4 }); soil(p, plan, floor + KERB); }
  p.place(b, [0, 0, 0]);
}
function south(b: LevelBuilder) {
  const p = new Part(), y = WAKE_TERRACE;
  pave(p, WAKE_PLAN, y); lay(p, WALKS[3]!); shelves(p, [5]); rampDeck(p, SOUTH_RAMP); bankFront(p, 2, GROUND);
  front(p, [rampEnd(SOUTHWEST_RAMP, 'low')[0], [85, -42.3], [91, -41.6], rampEnd(SOUTH_RAMP, 'high')[0]], SHELVES[5]!.top - 0.05, y, { foot: false, lamps: 2 });
  p.place(b, [0, 0, 0]);
}
function ground(b: LevelBuilder) {
  const p = new Part(), y = GROUND;
  p.add('soil', sheet(HEART_PLAN, y - 0.012, [pondOutline()]), {});
  for (const w of WALKS.filter((k) => k.y === y)) { shoulder(p, w, 0.6); lay(p, w); }
  p.add('paver', sheet(inset(DOCK_DECK, -0.7), y + 0.002, [], 0.03), {});
  // Under the balcony, where nobody plants.
  pave(p, UNDER_BALCONY, y + 0.008); promenade(p);
  for (const { r, from, to, floor } of WALL_BEDS.filter((w) => w.floor === y)) { const plan = arcBed(r, WALL, from, to); sides(p, plan, floor, floor + KERB, { lamps: 3, shows: off(0.97), drains: true }); soil(p, plan, floor + KERB); }
  steps(p, y, WEST_TERRACE);
  for (const { plan, floor, mix } of ISLANDS.filter((i) => i.floor === y)) { sides(p, plan, floor, floor + KERB, { lamps: mix === 'shade' ? 3 : 4, shows: (_, z) => z > -76.1 }); soil(p, plan, floor + KERB); }
  // The landing round the main, and the causeway to it.
  const [ca, cb, cc, cd] = inset(CAUSEWAY, 0.05) as [Point, Point, Point, Point], along = (a: Point, c: Point) => Array.from({ length: 8 }, (_, i): Point => [a[0] + (c[0] - a[0]) * i / 7, a[1] + (c[1] - a[1]) * i / 7]);
  ribbon(p, along(ca, cd), along(cb, cc), GROUND + 0.04 + PROUD);
  decked(p, inset(MAIN_LANDING, 0.05), GROUND + 0.05 + PROUD);
  for (const [plan, top] of [[CAUSEWAY, GROUND + 0.04], [MAIN_LANDING, GROUND + 0.05]] as const) p.add('castDark', sheet(plan, top + 0.004), {});
  for (const [plan, top] of [[CAUSEWAY, GROUND + 0.04], [MAIN_LANDING, GROUND + 0.05]] as const) {
    sides(p, plan, GROUND - 0.42, top + 0.001, { foot: false, cap: null, paint: 'warmGreyDark', shows: (x, z) => !(plan === MAIN_LANDING ? insidePoly(inset(CAUSEWAY, -0.1), x, z) : insidePoly(inset(MAIN_LANDING, -0.2), x, z)) });
    const loop = [...plan, plan[0]!].map(([x, z]): V3 => [x, top, z]);
    for (let i = 0; i < plan.length; i++) {
      const [a, c] = [loop[i]!, loop[i + 1]!], mx = (a[0] + c[0]) / 2, mz = (a[2] + c[2]) / 2;
      // The landing's bar runs on across the causeway's end as the sill between the two decks.
      if (plan === CAUSEWAY && insidePoly(inset(MAIN_LANDING, -0.2), mx, mz)) continue;
      p.add('aluminium', beam([a, c], bar(0.1, -0.03, 0.052, 0.016), [0, 1, 0]), { slide: true });
    }
    // Piles, down into the green.
    for (const [x, z] of inset(plan, 0.35)) if (insidePoly(pondOutline(0.02), x, z)) p.add('castDark', tube([[x, GROUND - POND.depth, z], [x, GROUND - 0.1, z]], 0.13, 10), {});
  }
  p.place(b, [0, 0, 0]);
}

// ---- The pond's bank: wet lining, a gravel beach, and stones round its rim.
function bank(b: LevelBuilder) {
  const p = new Part(), rim = pondOutline(), bed = pondOutline(POND.slope), foot = GROUND - POND.depth, n = rim.length;
  const crossing = (x: number, z: number) => insidePoly(inset(CAUSEWAY, -0.1), x, z) || insidePoly(inset(DOCK_DECK, -0.1), x, z) || insidePoly(MAIN_LANDING, x, z);
  p.add('pondBed', sheet(bed, foot), {}); coping(p, (x, z) => !crossing(x, z));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, long = Math.hypot(rim[j]![0] - rim[i]![0], rim[j]![1] - rim[i]![1]), v3 = ([x, z]: Point, y: number): V3 => [x, y, z];
    // The bank: soil at the top, algae on the liner below the waterline.
    const mix = (a: Point, c: Point, t: number): Point => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], t = 0.3;
    p.add('soil', slab4(v3(rim[i]!, GROUND + 0.002), v3(rim[j]!, GROUND + 0.002), v3(mix(rim[j]!, bed[j]!, t), GROUND - POND.depth * t), v3(mix(rim[i]!, bed[i]!, t), GROUND - POND.depth * t)), { slide: [long * i, 0] });
    p.add('pondBed', slab4(v3(mix(rim[i]!, bed[i]!, t), GROUND - POND.depth * t), v3(mix(rim[j]!, bed[j]!, t), GROUND - POND.depth * t), v3(bed[j]!, foot), v3(bed[i]!, foot)), { slide: [long * i, 0] });
    // Stones: bigger on the rim, small ones scattered both ways.
    const mid = mix(rim[i]!, rim[j]!, 0.5), nx = (rim[j]![1] - rim[i]![1]) / long, nz = -(rim[j]![0] - rim[i]![0]) / long;
    if (Math.sin(i * 0.9) + Math.sin(i * 0.37 + 2) < 0.25) continue;
    for (let k = 0; k < 7; k++) {
      const s = pick(-0.5, 0.5, i, k, 1) * long, big = k < 3, out = pick(-0.75, -0.3, i, k, 2), r = big ? pick(0.12, 0.24, i, k, 3) : pick(0.045, 0.1, i, k, 3);
      const x = mid[0] + (rim[j]![0] - rim[i]![0]) / long * s + nx * out, z = mid[1] + (rim[j]![1] - rim[i]![1]) / long * s + nz * out; if (crossing(x, z)) continue;
      const y = GROUND - 0.1 + out * 0.32, paint: Paint = hash(i, k, 7) < 0.35 ? 'castGrey' : hash(i, k, 8) < 0.5 ? 'castPale' : 'warmStone';
      p.add(paint, ball(r, big ? 7 : 5, big ? 4 : 3).scale(pick(0.9, 1.35, i, k, 4), pick(0.45, 0.7, i, k, 5), 1).rotateY(pick(0, 6, i, k, 6)).translate(x, y + r * 0.1, z), { shade: pick(0.6, 1.05, i, k, 9) });
    }
  }
  p.place(b, [0, 0, 0]);
}
/** Four corners, going round, facing whichever way is up. */
function slab4(a: V3, c: V3, d: V3, e: V3): G {
  const g = new THREE.BufferGeometry(), u = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...e).sub(new THREE.Vector3(...a)), n = u.clone().cross(v).normalize(), turned = n.y < 0; if (turned) n.negate();
  const U = u.length(), V = v.length(), list: [V3, [number, number]][] = [[a, [0, 0]], [c, [U, 0]], [d, [U, V]], [e, [0, V]]], order = turned ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => list[i]![0]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(order.flatMap(() => n.toArray()), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => list[i]![1]), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(order.flatMap(() => [0, 170, 0, 128])), 4, true));
  return g;
}

// ---- Rails: grey posts, yellow where you put your hand. They follow the walk on its pond side and leave the balcony's view open.
const H = 0.98;
export const HANDRAILS: V3[][] = (() => {
  const flat = (line: Outline, y: number) => line.map(([x, z]): V3 => [x, y, z]), slope = (ramp: Incline, side: 0 | 1, by: number): V3[] => {
    const [hx, hz] = rampEnd(ramp, 'high')[side], [lx, lz] = rampEnd(ramp, 'low')[side], [ox, oz] = rampEnd(ramp, 'high')[1 - side as 0 | 1], l = Math.hypot(ox - hx, oz - hz), ix = (ox - hx) / l * by, iz = (oz - hz) / l * by;
    return [[hx + ix, ramp.high[1], hz + iz], [lx + ix, ramp.low[1], lz + iz]];
  };
  const inner = 0.12, w = beside([rampEnd(NORTHWEST_RAMP, 'low')[0], [79.2, -61.5], [79.6, -57], [78, -53], rampEnd(SOUTHWEST_RAMP, 'high')[0]], -inner), s = beside([rampEnd(SOUTHWEST_RAMP, 'low')[0], [85, -42.3], [91, -41.6], rampEnd(SOUTH_RAMP, 'high')[0]], -inner);
  return [
    [...flat(beside([[93.3, -70.5], [88.2, -70.2]], -inner), ARRIVAL), ...slope(NORTHWEST_RAMP, 0, inner), ...flat(w.slice(1, 2), WEST_TERRACE)],
    [...flat(w.slice(2, 4), WEST_TERRACE), ...slope(SOUTHWEST_RAMP, 0, inner), ...flat(s.slice(1, 2), WAKE_TERRACE)],
    [...flat(s.slice(2, 3), WAKE_TERRACE), ...slope(SOUTH_RAMP, 0, inner)],
  ];
})();
function rails(b: LevelBuilder) {
  const p = new Part();
  // Low hoops along the wall beds, to keep the crops off the walk. They draw the terraces' lines from across the pond.
  for (const { r, from, to, floor } of WALL_BEDS) {
    const n = Math.ceil((to - from) / 3), top = floor + KERB + 0.52, line = Array.from({ length: n + 1 }, (_, i): V3 => { const [x, z] = drumAt(r - 0.004, from + (to - from) * i / n); return [x, top, z]; });
    p.add('railYellow', beam(line, round(0.036, 8), [0, 1, 0], { wear: 0 }), { slide: true, shade: 0.8 });
    for (const [x, , z] of line) p.add('railYellow', tube([[x, floor + KERB, z], [x, top, z]], 0.02, 6), { shade: 0.75 });
  }
  for (const line of HANDRAILS) {
    const at = (y: number) => line.map(([x, py, z]): V3 => [x, py + y, z]);
    p.add('railYellow', beam(at(H), round(0.034, 10), [0, 1, 0], { wear: 0 }), { slide: true, shade: 0.8 });
    p.add('railYellow', beam(at(H * 0.52), round(0.024, 7), [0, 1, 0], { wear: 0 }), { slide: true, shade: 0.8 });
    for (let i = 1; i < line.length; i++) {
      const a = new THREE.Vector3(...line[i - 1]!), c = new THREE.Vector3(...line[i]!), run = a.distanceTo(c), n = Math.max(1, Math.round(run / 1.6)), yaw = -Math.atan2(c.z - a.z, c.x - a.x);
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const q = new Part(); q.add('galv', tube([[0, 0, 0], [0, H, 0]], 0.022, 8), { slide: true }).add('castGrey', box(0.13, 0.014, 0.1, 0.004, { open: ['-y'] }).translate(0, 0.012, 0), {});
        for (const s of [-1, 1]) q.add('stainless', ball(0.012, 5, 3).translate(s * 0.045, 0.022, 0), {});
        const at = a.clone().lerp(c, k / n); p.merge(q, at.x, at.y, at.z, yaw);
      }
      // Stops a body, which can vault it; shots pass between the bars.
      b.physics.addRail(a, c, H);
    }
  }
  p.place(b, [0, 0, 0]);
}
