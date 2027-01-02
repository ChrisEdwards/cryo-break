// Habitation's polar coordinates: pure helpers every layout file shares, and nothing else.
// The station's centre line is x = 0, z = 0. `P(r, bearing)`: bearing 0 is +z, where the lift is, and turns towards +x.
// Heights are metres above the floor where the lift lands (113 m in docs/station.md).
import type { V3 } from '../../game/level';

export type Point = [number, number];
export type Outline = Point[];
export const rad = (deg: number) => deg * Math.PI / 180;
export const P = (r: number, a: number): Point => [r * Math.sin(rad(a)), r * Math.cos(rad(a))];
/** Feet on a floor: radius, bearing, height. */
export const at = (r: number, a: number, y: number): V3 => { const [x, z] = P(r, a); return [x, y, z]; };
export const bearing = (x: number, z: number) => (Math.atan2(x, z) * 180 / Math.PI + 360) % 360;
/** Bearings from a to b, no further apart than `step`. `keep` lists doorways as pairs of jambs: a corner each, and nothing between. */
export function bearings(a: number, b: number, keep: number[] = [], step = 5) {
  const stops = [a, ...keep.filter((k) => k > a + 0.01 && k < b - 0.01), b].sort((p, q) => p - q), out = [a];
  for (let i = 1; i < stops.length; i++) {
    const way = keep.some((k, j) => j % 2 === 0 && k === stops[i - 1] && keep[j + 1] === stops[i]);
    const n = way ? 1 : Math.max(1, Math.ceil((stops[i] - stops[i - 1]) / step - 1e-6));
    for (let k = 1; k <= n; k++) out.push(stops[i - 1] + (stops[i] - stops[i - 1]) * k / n);
  }
  return out;
}
export const arc = (r: number, a: number, b: number, keep: number[] = [], step?: number): Outline => bearings(a, b, keep, step).map((t) => P(r, t));
/** A piece of a ring. `inner` and `outer` are bearings that must be corners: a doorway's jambs. */
export const sector = (r0: number, r1: number, a: number, b: number, inner: number[] = [], outer: number[] = []): Outline =>
  [...arc(r0, a, b, inner), ...arc(r1, a, b, outer).reverse()];
export const circle = (r: number, keep: number[] = []): Outline => arc(r, 0, 360, keep).slice(0, -1);

export interface Door { a: number; b: number; y: number; h: number }
/** A doorway across an arc: its jambs' bearings, its sill and its height. */
export const door = (a: number, b: number, y: number, h: number): Door => ({ a, b, y, h });
/** The opening's two jambs on a wall of radius r. */
export const jambs = (r: number, d: Door): [Point, Point] => [P(r, d.a), P(r, d.b)];
export const doorMid = (r: number, d: Door, y = d.y): V3 => at(r, (d.a + d.b) / 2, y);
export const along = (r: number, a: number, b: number, y0: number, y1 = y0, step = 6) => {
  const list = bearings(Math.min(a, b), Math.max(a, b), [], step);
  if (b < a) list.reverse();
  return list.map((t) => at(r, t, y0 + (y1 - y0) * (t - a) / (b - a)));
};
/** The way you face looking from one place to another. */
export const facing = ([x, z]: readonly number[], [u, w]: readonly number[]) => Math.atan2(x - u, z - w);
/** Hanging from a service rail: an Attendant's feet are this far below it. */
export const hung = (p: V3): V3 => [p[0], p[1] - 1.92, p[2]];

/** Floors are laid in 5° pieces. A robot's node on a seam, or half-way between two, makes the ray under it miss: stand just off. */
export const on = (r: number, a: number, y: number): V3 => at(r, a + 1.3, y);
export const ring = (r: number, y: number): V3[] => Array.from({ length: 37 }, (_, i) => on(r, i * 10 % 360, y));
