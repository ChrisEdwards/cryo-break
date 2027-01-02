// Habitation's checkerboard pieces: everything here bends round the centre line.
import { BoxGeometry, CylinderGeometry } from 'three';
import type { LevelBuilder, V3, Zone } from '../../game/level';
import { blockMesh, blockWalls, slabGeometry, type BlockoutSurface } from '../shared/blockout';
import { quads, railing, type Quad } from '../shared/blockout-round';
import { P, at, bearings, type Outline, type Point } from './layout';

const same = (a: Point, c: Point) => Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.001;
export const feet = ([x, z]: Point, y: number): V3 => [x, y, z];

export function zone(b: LevelBuilder, id: string, name: string, plan: Outline, low: number, high: number, checkpoint: V3, yaw: number, sees: string[], look: Partial<Zone>, make: () => void) {
  const xs = plan.map((p) => p[0]), zs = plan.map((p) => p[1]);
  b.data.zones.push({
    id, name, checkpoint, yaw, plan, sees, ownLight: true,
    min: [Math.min(...xs) - 0.2, low - 0.2, Math.min(...zs) - 0.2], max: [Math.max(...xs) + 0.2, high + 0.1, Math.max(...zs) + 0.2],
    reverb: high - low > 9 ? 'hall' : 'corridor', fog: 0x39434f, fogDensity: 0.006, exposure: 1.1, amb: 1.45, sky: 0xd4e0f2, ground: 0x93a0b0, cold: 0.4, ...look,
  });
  b.claim(id, make);
}
export const slab = (b: LevelBuilder, o: Outline, y: number, role: BlockoutSurface = 'floor', depth = 0.3, holes: Outline[] = []) => blockMesh(b, role, slabGeometry(o, y, depth, holes));
export const ceiling = (b: LevelBuilder, o: Outline, y: number, holes: Outline[] = []) => slab(b, o, y + 0.25, 'ceiling', 0.25, holes);

export type Opening = [[Point, Point], bottom: number, top: number];
/** Walls along an outline. An opening is one of its edges, in either direction. */
export function walls(b: LevelBuilder, o: Outline, lo: number, hi: number, openings: Opening[], surface: BlockoutSurface = 'wall') {
  blockWalls(b, o, lo, hi, openings.map(([[a, c], bottom, top]) => {
    const edge = o.findIndex((p, i) => { const q = o[(i + 1) % o.length]; return (same(p, a) && same(q, c)) || (same(p, c) && same(q, a)); });
    if (edge < 0) throw Error(`No wall from ${a} to ${c}`);
    const width = Math.hypot(a[0] - c[0], a[1] - c[1]);
    return { edge, along: width / 2, width, bottom, top };
  }), surface);
}
/** The short way through two walls: floor, sides and lintel between two openings. */
export function throat(b: LevelBuilder, [a, c]: readonly [Point, Point], [d, e]: readonly [Point, Point], y: number, top: number) {
  slab(b, [a, c, e, d], y); slab(b, [a, c, e, d], top + 0.25, 'ceiling', 0.25);
  const side = (p: Point, q: Point): Quad => [feet(p, y - 0.1), feet(q, y - 0.1), feet(q, top + 0.1), feet(p, top + 0.1)];
  const faces = [side(a, d), side(c, e)];
  blockMesh(b, 'wall', quads(faces.flatMap((f) => [f, [f[3], f[2], f[1], f[0]] as Quad])));
}

export interface Floor { r0: number; /** the outer edge may draw in or out along the way */ r1: number | ((a: number) => number); a: number; b: number; y0: number; y1?: number; /** the floor below it: filled in wherever a body couldn't stand underneath */ over?: number; thick?: number; role?: BlockoutSurface; step?: number }
/** A floor that follows the ring, level or climbing. */
export function floor(b: LevelBuilder, { r0, r1, a, b: end, y0, y1 = y0, over, thick = 0.35, role, step = 3 }: Floor) {
  const list = bearings(a, end, [], step), rim = typeof r1 === 'function' ? r1 : () => r1, y = (t: number) => y0 + (y1 - y0) * (t - a) / (end - a);
  const top: Quad[] = [], rest: Quad[] = [];
  // Under 3.2 m there is no room to jump, and a robot would jam: solid to the floor below.
  const foot = (t: number, u: number) => over !== undefined && Math.min(y(t), y(u)) - thick - over < 3.2 ? over : undefined;
  for (let i = 1; i < list.length; i++) {
    const [t, u] = [list[i - 1], list[i]], f = foot(t, u), [lo, hi] = [f ?? y(t) - thick, f ?? y(u) - thick];
    const A = at(r0, t, y(t)), B = at(rim(t), t, y(t)), D = at(rim(u), u, y(u)), E = at(r0, u, y(u));
    const under = (v: V3, h: number): V3 => [v[0], h, v[2]];
    top.push([A, B, D, E]);
    rest.push([B, under(B, lo), under(D, hi), D], [A, E, under(E, hi), under(A, lo)]);
    if (f === undefined) rest.push([under(A, lo), under(E, hi), under(D, hi), under(B, lo)]);
    const before = i > 1 ? foot(list[i - 2], t) : 'end', after = i < list.length - 1 ? foot(u, list[i + 1]) : 'end';
    if (before !== f) rest.push([A, under(A, lo), under(B, lo), B]);
    if (after !== f) rest.push([E, D, under(D, hi), under(E, hi)]);
  }
  blockMesh(b, role ?? (y0 === y1 ? 'floor' : 'ramp'), quads(top));
  blockMesh(b, 'wall', quads(rest));
}
/** A solid piece of a ring: a counter, a table, a bed, a planter. */
export const block = (b: LevelBuilder, role: BlockoutSurface, r0: number, r1: number, a: number, end: number, y0: number, y1: number, solid = true) =>
  blockMesh(b, role, slabGeometry([...bearings(a, end).map((t) => P(r0, t)), ...bearings(a, end).map((t) => P(r1, t)).reverse()], y1, y1 - y0), solid);
/** A low rail that shots and sight pass through. */
export const rail = (b: LevelBuilder, r: number, a: number, end: number, y0: number, y1 = y0) =>
  railing(b, bearings(a, end, [], 4).map((t) => at(r, t, y0 + (y1 - y0) * (t - a) / (end - a))), { parapet: 0 });
/** A box standing at a bearing, square to the centre line: `w` across, `d` outward. */
export const box = (b: LevelBuilder, role: BlockoutSurface, r: number, a: number, y: number, w: number, h: number, d: number, solid = true) => {
  const [x, z] = P(r, a);
  blockMesh(b, role, new BoxGeometry(w, h, d).rotateY(a * Math.PI / 180).translate(x, y + h / 2, z), solid);
};

export const WARM = 0xffd9a8, COOL = 0xcfe0ff, WORK = 0xfff0d8, RED = 0xff5a48;
export const radialRail = (b: LevelBuilder, r0: number, r1: number, a: number, y: number) => railing(b, [at(r0, a, y), at(r1, a, y)], { parapet: 0 });
/** A strip of light in a ceiling, with the lamp that it stands for. */
export function light(b: LevelBuilder, r: number, a: number, y: number, color = COOL, intensity = 26, dist = 15) {
  const [x, , z] = at(r, a, y);
  b.glow(new CylinderGeometry(0.5, 0.5, 0.06, 16).translate(x, y - 0.05, z), color, 2.4);
  b.lamp([x, y - 0.8, z], color, intensity, dist);
}

/** A wall along an open line of points. An opening is [edge, from, to, bottom, top], measured along that edge. */
export type Gap = [edge: number, from: number, to: number, bottom: number, top: number];
export function wallRun(b: LevelBuilder, points: Point[], lo: number, hi: number, gaps: Gap[] = [], surface: BlockoutSurface = 'wall', thick = 0.32) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, w] = points[i], length = Math.hypot(u - x, w - z), dx = (u - x) / length, dz = (w - z) / length;
    const piece = (from: number, to: number, bottom: number, top: number) => {
      if (to - from < 0.01 || top - bottom < 0.01) return;
      const t = (from + to) / 2;
      blockMesh(b, surface, new BoxGeometry(to - from, top - bottom, thick).rotateY(-Math.atan2(dz, dx)).translate(x + dx * t, (bottom + top) / 2, z + dz * t));
    };
    let end = -0.1;
    for (const [, from, to, bottom, top] of gaps.filter(([edge]) => edge === i - 1).sort((p, q) => p[1] - q[1])) {
      piece(end, from, lo, hi); piece(from, to, lo, bottom); piece(from, to, top, hi);
      end = to;
    }
    piece(end, length + 0.1, lo, hi);
  }
}
