// The Tool Crib's terraces: a level place to stand at every chest, with the ramp left clear down the middle.
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { blockMesh } from '../shared/blockout';
import { quads } from '../shared/blockout-round';
import { deck } from '../kit/floor';
import { Part, hash } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box } from '../kit/shape';
import { TERRACE, cribDeck, cribFloor, cribSlope, feet, terraces, type Terrace } from './layout';
import { slab } from './shell';

const { depth, tread } = TERRACE, BASE = -0.3;
/** A piece of terrace from `s0` to `s1`, wall to edge. */
const piece = (t: Terrace, s0: number, s1: number): Outline => [t.at(s0, t.wall(s0)), t.at(s1, t.wall(s1)), t.at(s1, depth), t.at(s0, depth)];
/** Local x down the wall, y up, z out from it. The west terrace runs the other way round, so its x is mirrored by hand. */
export const yawOf = (t: Terrace) => Math.atan2(t.out[0], t.out[1]);
export const alongOf = (t: Terrace) => Math.sign(t.down[0] * Math.cos(yawOf(t)) - t.down[1] * Math.sin(yawOf(t)));

/** What you walk on. Flights are inclines through their nosings, so a run never catches on a step. */
export function terraceColliders(b: LevelBuilder) {
  slab(b, cribDeck, 2, 'floor', 2 - BASE);
  slab(b, cribFloor, 0, 'floor', 0.3);
  for (const t of terraces) {
    for (const p of t.platforms) slab(b, piece(t, p.from, p.to), p.y, 'stair', p.y - BASE);
    for (const f of t.flights) {
      const s0 = f.from, s1 = f.to + tread, [a, c] = [feet(t.at(s0, t.wall(s0)), f.high), feet(t.at(s0, depth), f.high)];
      const [e, d] = [feet(t.at(s1, t.wall(s1)), f.low), feet(t.at(s1, depth), f.low)], foot = ([x, , z]: V3): V3 => [x, BASE, z];
      blockMesh(b, 'stair', quads([[a, c, d, e], [c, foot(c), foot(d), d], [e, foot(e), foot(a), a]].map((q) => (t === terraces[0] ? q.reverse() : q) as [V3, V3, V3, V3])));
    }
  }
}

/** Ramp height beside a terrace's edge, `s` down the wall. */
export function rampBeside(t: Terrace, s: number) {
  const [top, foot] = cribSlope.map((r) => (t === terraces[0] ? r.left : r.right)), z = t.at(s, depth)[1];
  return 2 * Math.min(1, Math.max(0, (z - foot[1]) / (top[1] - foot[1])));
}

/** Decks, treads, nosings and the steel that holds them. `floor` is the room's deck material. */
export function terraceSteel(b: LevelBuilder, floor: string) {
  for (const [n, t] of terraces.entries()) {
    const p = new Part(), way = alongOf(t), X = (s: number) => way * s;
    for (const { from, to, y } of t.platforms) {
      deck(b, floor, piece(t, from, to), y, 0.05);
      const mid = X((from + to) / 2), w = to - from;
      // A channel along the open side under a painted nosing, on brackets down to the sloping steel.
      p.add('hullBlack', box(w, y - BASE - 0.052, 0.05, 0.006).translate(mid, (y - 0.052 + BASE) / 2, depth - 0.027), { wear: 0.5 });
      p.add('foundryOrange', box(w, 0.07, 0.075, 0.008).translate(mid, y - 0.028, depth + 0.012), { slide: true, wear: 0.8 });
      p.add('cutSteel', box(w - 0.02, 0.008, 0.034, 0.002).translate(mid, y + 0.008, depth + 0.012), { shade: 0.6, wear: 0.4 });
      for (let k = 0; k < 3; k++) {
        const x = X(from + 0.2 + (k * (w - 0.4)) / 2);
        p.add('railSteel', box(0.09, 0.16, 0.022, 0.004).translate(x, y - 0.165, depth + 0.012), { shade: 0.6 });
        p.add('cutSteel', hexBolt(0.014).translate(x, y - 0.165, depth + 0.023), { shade: 0.7 });
      }
      // The mat somebody stands on all shift: ribbed rubber with a bevelled edge.
      p.add('rubber', box(1.36, 0.014, 0.92, 0.006).translate(mid, y + 0.007, 1.5), { shade: 1.25 });
      for (let k = 0; k < 11; k++) p.add('rubber', box(1.22, 0.008, 0.026, 0.003).translate(mid, y + 0.017, 1.12 + k * 0.076), { shade: 1.7 + 0.25 * hash(n, y, k) });
    }
    for (const { from, high, low } of t.flights) {
      const rise = (high - low) / 3;
      for (let k = 0; k < 3; k++) {
        const s = from + k * tread, y = high - rise * (k + 1), d0 = Math.max(t.wall(s), t.wall(s + tread)), wide = depth - d0, z = d0 + wide / 2;
        // Riser, then (below the last one is the platform itself) an open-hole tread with a bright, worn nosing.
        p.add('hullBlack', box(0.024, rise - 0.03, wide, 0.003).translate(X(s + 0.012), y + (rise - 0.03) / 2, z), { shade: 0.62, wear: 0.4 });
        p.add('foundryOrange', box(0.062, 0.044, wide + 0.02, 0.008).translate(X(s - 0.012), y + rise - 0.018, z), { slide: true, wear: 1 });
        p.add('cutSteel', box(0.04, 0.007, wide - 0.05, 0.002).translate(X(s - 0.018), y + rise + 0.006, z), { shade: 0.72, wear: 0.4 });
        if (k < 2) {
          p.add('hullBlack', box(tread, 0.05, wide, 0.004).translate(X(s + tread / 2), y - 0.03, z), { wear: 0.4 });
          p.add('deckPerf', box(tread - 0.06, 0.012, wide - 0.08, 0.002).translate(X(s + tread / 2 + 0.01), y + 0.001, z), { shade: 0.5 });
          p.add('hullBlack', box(tread, y - BASE, 0.05, 0.004).translate(X(s + tread / 2), (y + BASE) / 2 - 0.006, depth - 0.027), { wear: 0.5 });
        }
      }
      // A marker lamp in the first riser, low on the open side: the way down shows in the dark.
      const y = high - rise * 0.55, x = X(from + 0.03);
      p.add('railSteel', box(0.024, 0.075, 0.2, 0.008).translate(x, y, depth - 0.3), { shade: 0.55 });
      p.lens(box(0.02, 0.026, 0.14, 0.006).translate(X(from + 0.038), y, depth - 0.3), 0xffc27a, 1.5);
    }
    p.place(b, feet(t.at(0, 0)), yawOf(t), { shadow: false });
  }
}

/** The ramp's own steel: a kerb down each side and cleats across, rubbed bright where everybody walks. */
export function rampSteel(b: LevelBuilder) {
  const p = new Part(), [top, foot] = cribSlope, run = 45, at = (side: 'left' | 'right', k: number): V3 => {
    const t = k / run;
    return [top[side][0] + t * (foot[side][0] - top[side][0]), 2 - 2 * t, top[side][1] + t * (foot[side][1] - top[side][1])];
  };
  const bar = (a: V3, c: V3, wide: number, tall: number, lift: number) => {
    const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], flat = Math.hypot(dx, dz);
    return box(Math.hypot(flat, dy), tall, wide, Math.min(0.006, tall * 0.35)).rotateZ(Math.atan2(dy, flat)).rotateY(-Math.atan2(dz, dx)).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + lift, (a[2] + c[2]) / 2);
  };
  for (const side of ['left', 'right'] as const) {
    const s = side === 'left' ? 1 : -1, off = ([x, y, z]: V3, d: number): V3 => [x + s * d, y, z];
    p.add('hullBlack', bar(off(at(side, 0), 0.07), off(at(side, run), 0.07), 0.1, 0.09, 0.012), { wear: 0.7 });
    p.add('cutSteel', bar(off(at(side, 0), 0.07), off(at(side, run), 0.07), 0.036, 0.008, 0.06), { shade: 0.62 });
  }
  for (let k = 1; k < run; k++) {
    const a = at('left', k), c = at('right', k), l = c[0] - a[0], slope = (c[2] - a[2]) / l, on = (u: number): V3 => [a[0] + u, a[1], a[2] + slope * u];
    p.add('hullBlack', bar(on(0.03), on(l - 0.03), 0.058, 0.022, 0.009), { shade: 0.9 + 0.25 * hash(k, 1), slide: true, wear: 0.5 });
    // Boots have the middle down to metal; the paint is still on at the sides.
    const m = 0.5 + 0.03 * (hash(k, 2) - 0.5);
    // One strip the full width of the cleat's crown: anything finer breaks into dashes from the foot of the ramp.
    p.add('railSteel', bar(on(l * (m - 0.21 - 0.05 * hash(k, 3))), on(l * (m + 0.21 + 0.05 * hash(3, k))), 0.042, 0.005, 0.0225), { shade: 0.27 + 0.06 * hash(k, 4), wear: 0.3 });
  }
  p.place(b, [0, 0, 0], 0, { shadow: false });
}
