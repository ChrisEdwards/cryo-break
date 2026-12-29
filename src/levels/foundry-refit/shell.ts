import { Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, slabGeometry, blockWalls, type BlockoutSurface, type Outline } from '../shared/blockout';
import { quads, type Quad } from '../shared/blockout-round';
import { feet, slot, windowEdge, type Rib, type Point } from './layout';

export function zone(
  b: LevelBuilder,
  id: string,
  name: string,
  outline: Outline,
  low: number,
  high: number,
  checkpoint: V3,
  yaw: number,
  sees: string[],
  make: () => void,
) {
  const xs = outline.map((p) => p[0]),
    zs = outline.map((p) => p[1]);
  b.data.zones.push({
    id,
    name,
    min: [Math.min(...xs) - 0.2, low - 0.2, Math.min(...zs) - 0.2],
    max: [Math.max(...xs) + 0.2, high + 0.1, Math.max(...zs) + 0.2],
    checkpoint,
    yaw,
    plan: outline,
    sees,
    ownLight: true,
    reverb: high - low > 10 ? 'hall' : 'corridor',
    fog: 0x344455,
    fogDensity: 0.006,
    exposure: 1.12,
    amb: 1.55,
    sky: 0xd4e8ff,
    ground: 0x99aabd,
    cold: 0.3,
  });
  b.claim(id, make);
}

export function slab(b: LevelBuilder, o: Outline, y: number, role: BlockoutSurface = 'floor', depth = 0.28, holes: Outline[] = []) {
  blockMesh(b, role, slabGeometry(o, y, depth, holes));
}
export function ceiling(b: LevelBuilder, o: Outline, y: number) {
  slab(b, o, y + 0.25, 'ceiling', 0.25);
}
const same = (a: Point, c: Point) => Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.001;
export type Opening = [Outline, number, number];
export function walls(b: LevelBuilder, o: Outline, lo: number, hi: number, doors: Opening[], window?: 'control' | 'hall' | 'line') {
  const gaps = doors.map(([[a, c], bottom, top]) => {
    const edge = o.findIndex((p, i) => {
      const q = o[(i + 1) % o.length];
      return (same(p, a) && same(q, c)) || (same(p, c) && same(q, a));
    });
    if (edge < 0) throw Error('Missing opening ' + a + ' to ' + c);
    const along = Math.hypot(a[0] - c[0], a[1] - c[1]) / 2;
    return { edge, along, width: 2 * along + 0.26, bottom, top };
  });
  if (window) {
    const run = window === 'line' ? slot : windowEdge;
    const [bottom, top] = window === 'line' ? [-2.2, 1.6] : [2.7, 5.35];
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1],
        c = run[i];
      const edge = o.findIndex((p, k) => same(p, a) && same(o[(k + 1) % o.length], c));
      if (edge < 0) throw Error('Window off plan at ' + a);
      const along = Math.hypot(c[0] - a[0], c[1] - a[1]) / 2;
      // The hall owns the shared sill, lintel and collision.
      if (window === 'control') gaps.push({ edge, along, width: 2 * along + 0.26, bottom: lo, top: hi });
      else {
        gaps.push({ edge, along, width: 2 * along + 0.26, bottom, top });
        b.physics.addRail(new Vector3(...feet(a, bottom)), new Vector3(...feet(c, bottom)), top - bottom, 0.085);
      }
    }
  }
  blockWalls(b, o, lo, hi, gaps);
  return gaps;
}

// A ruled surface with a closed foot. Keeping the same corner samples on both
// sides of a bend removes the gaps left by rotating rectangular treads.
export function strip(b: LevelBuilder, r: Rib[], base: number, role: BlockoutSurface = 'floor', hanging = false) {
  const top: Quad[] = [],
    ramps: Quad[] = [],
    sides: Quad[] = [];
  for (let i = 1; i < r.length; i++) {
    const p = r[i - 1],
      q = r[i];
    const a = feet(p.left, p.y),
      c = feet(q.left, q.y),
      d = feet(q.right, q.y),
      e = feet(p.right, p.y);
    const bottom = (v: V3): V3 => [v[0], base, v[2]];
    const flip = (c[2] - a[2]) * (e[0] - a[0]) - (c[0] - a[0]) * (e[2] - a[2]) < 0;
    const face = (v: Quad): Quad => (flip ? [v[3], v[2], v[1], v[0]] : v);
    (p.y === q.y ? top : ramps).push(face([a, c, d, e]));
    sides.push(face([c, a, bottom(a), bottom(c)]), face([e, d, bottom(d), bottom(e)]));
    if (hanging) sides.push(face([bottom(e), bottom(d), bottom(c), bottom(a)]));
    if (i === 1) sides.push(face([a, e, bottom(e), bottom(a)]));
    if (i === r.length - 1) sides.push(face([d, c, bottom(c), bottom(d)]));
    if (p.y !== q.y) {
      const mid = (s: Rib): V3 => [(s.left[0] + s.right[0]) / 2, s.y, (s.left[1] + s.right[1]) / 2];
      const [low, high] = p.y < q.y ? [mid(p), mid(q)] : [mid(q), mid(p)];
      // Curved sides are already closed. Keep the hull inside the narrowest section.
      if (high[1] - low[1] > 0.2) b.physics.fillUnderRamp(low, high, Math.min(1.5, Math.hypot(a[0] - e[0], a[2] - e[2]) * 0.5));
    }
  }
  if (top.length) blockMesh(b, role, quads(top));
  if (ramps.length) blockMesh(b, 'ramp', quads(ramps));
  blockMesh(b, 'wall', quads(sides));
  return { top, ramps, sides };
}

/** `height`: how high it stands over a section. `closeStart`: it ends blind there, and the first `cut` spans of floor are left for you to lay. */
export function passage(b: LevelBuilder, r: Rib[], height: (at: Rib) => number, base: number, closeStart = false, cut = 0) {
  strip(b, r.slice(cut), base);
  const roof: Quad[] = [],
    wall: Quad[] = [];
  for (let i = 1; i < r.length; i++) {
    const p = r[i - 1],
      q = r[i],
      u = height(p),
      v = height(q);
    const a = feet(p.left, u),
      c = feet(q.left, v),
      d = feet(q.right, v),
      e = feet(p.right, u);
    roof.push([e, d, c, a]);
    wall.push(
      [a, c, feet(q.left, q.y - 0.04), feet(p.left, p.y - 0.04)],
      [d, e, feet(p.right, p.y - 0.04), feet(q.right, q.y - 0.04)],
    );
    if (i === 1 && closeStart) wall.push([e, a, feet(p.left, p.y), feet(p.right, p.y)]);
  }
  blockMesh(b, 'ceiling', quads(roof));
  blockMesh(b, 'wall', quads(wall));
}
