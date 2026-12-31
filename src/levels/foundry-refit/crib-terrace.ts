// The Tool Crib's terraces: a level place to stand at every chest, with the ramp left clear down the middle.
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { blockMesh } from '../shared/blockout';
import { quads } from '../shared/blockout-round';
import { deck } from '../kit/floor';
import { Part, hash } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, Faces, rod } from '../kit/shape';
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

/** The ramp's own steel: three lanes of chequered plate bolted down along flat straps, a solid cleat every 30 cm, a kerb down each side
 * and a bevelled toe. Boots have polished the middle of every cleat; a finer strip than a whole cleat breaks into dashes from below. */
export function rampSteel(b: LevelBuilder) {
  const p = new Part(), [top, foot] = cribSlope, long = Math.hypot(top.left[1] - foot.left[1], 2), run = Math.round(long / 0.3);
  /** `u` across from the left edge, 0 to 1; `t` down from the top. */
  const on = (u: number, t: number, lift = 0): V3 => {
    const e = (side: 'left' | 'right') => [top[side][0] + t * (foot[side][0] - top[side][0]), top[side][1] + t * (foot[side][1] - top[side][1])], [a, c] = [e('left'), e('right')];
    return [a[0] + u * (c[0] - a[0]), 2 - 2 * t + lift, a[1] + u * (c[1] - a[1])];
  };
  const bar = (a: V3, c: V3, wide: number, tall: number, lift: number, bevel = Math.min(0.006, tall * 0.35)) => {
    const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], flat = Math.hypot(dx, dz);
    return box(Math.hypot(flat, dy), tall, wide, bevel).rotateZ(Math.atan2(dy, flat)).rotateY(-Math.atan2(dz, dx)).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + lift, (a[2] + c[2]) / 2);
  };
  // How far boots and trolleys have rubbed it: most down the middle, wandering a little, least under the kerbs.
  const worn = (u: number, t: number) => Math.exp(-(((u - 0.5 - 0.05 * Math.sin(5 * t + 1)) / 0.24) ** 2));
  const skin = new Faces(), lanes = [0.012, 1 / 3, 2 / 3, 0.988], nu = 12, nt = 14;
  for (let i = 0; i < nu; i++) for (let k = 0; k < nt; k++) {
    const [u0, u1, t0, t1] = [i / nu, (i + 1) / nu, k / nt, (k + 1) / nt], lot = (t: number) => 0.8 + 0.2 * hash(Math.floor(i / 4), Math.floor((t * nt) / 5)), q = lot((k + 0.5) / nt);
    const [a, c, d, e] = [on(u0, t1, 0.012), on(u1, t1, 0.012), on(u1, t0, 0.012), on(u0, t0, 0.012)], rub = (u: number, t: number) => q * (0.62 + 0.75 * worn(u, t));
    const uv = ([x, , z]: V3): [number, number] => [x + 3 * Math.floor(i / 4), (z * long) / Math.abs(top.left[1] - foot.left[1])];
    skin.flat(e, d, c, a, [uv(e), uv(d), uv(c), uv(a)], [rub(u0, t0), rub(u1, t0), rub(u1, t1), rub(u0, t1)]);
  }
  p.add('rampPlate', skin.build(), { wear: 0 });
  for (const [i, u] of lanes.entries()) {
    const edge = i === 0 || i === 3, s = i ? -1 : 1;
    if (edge) {
      const off = ([x, y, z]: V3): V3 => [x + s * 0.05, y, z];
      p.add('hullBlack', bar(off(on(i ? 1 : 0, 0)), off(on(i ? 1 : 0, 1)), 0.1, 0.12, 0.03), { shade: 1.6, wear: 1 });
      p.add('cutSteel', bar(off(on(i ? 1 : 0, 0)), off(on(i ? 1 : 0, 1)), 0.05, 0.008, 0.093), { shade: 0.5, wear: 0.4 });
    } else p.add('hullBlack', bar(on(u, 0), on(u, 1), 0.085, 0.012, 0.02, 0.002), { shade: 1.5, wear: 0.9 });
  }
  for (let k = 1; k < run; k++) {
    const t = k / run, cuts = [0.016, 0.17, 1 / 3 - 0.008, 1 / 3 + 0.008, 0.42, 0.58, 2 / 3 - 0.008, 2 / 3 + 0.008, 0.83, 0.984];
    for (let i = 1; i < cuts.length; i++) {
      const [u0, u1] = [cuts[i - 1], cuts[i]]; if (u1 - u0 < 0.03) continue;
      p.add('railSteel', bar(on(u0, t), on(u1, t), 0.042, 0.03, 0.026, 0.009), { shade: 0.42 + 0.6 * worn((u0 + u1) / 2, t) + 0.05 * hash(k, i), wear: 0.5 });
    }
    // Pairs of countersunk screws through the straps, either side of the joint.
    for (const u of [1 / 3, 2 / 3]) for (const d of [-0.024, 0.024]) { const [x, y, z] = on(u, t + 0.5 / run, 0.0255); p.add('cutSteel', rod(0.012, 0.003, 8).translate(x + d, y, z), { shade: 0.7 }); }
  }
  // The toe: a plate feathered down to the lower floor, and the top edge's own nosing.
  const [a, c] = [on(0, 1), on(1, 1)], [e, d] = [on(0, 1 - 0.17 / long, 0.03), on(1, 1 - 0.17 / long, 0.03)], toe = new Faces();
  const out = (q: V3): V3 => [q[0], 0.004, q[2] + Math.sign(foot.left[1] - top.left[1]) * 0.14];
  toe.flat(e, d, out(c), out(a), [[0, 0], [7, 0], [7, 0.3], [0, 0.3]]);
  p.add('rampPlate', toe.build(), { shade: 2.4, wear: 0 });
  p.add('railSteel', bar(on(0.012, 0), on(0.988, 0), 0.09, 0.016, 0.008), { shade: 0.55, wear: 0.8 });
  p.place(b, [0, 0, 0], 0, { shadow: false });
}
