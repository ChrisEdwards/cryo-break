// Fixed round the header tank's wall: the way up, two shelves and two ramps of open steel on knee braces; the slosh
// baffles that stand out across the floor; and the housings of the two pipes the Eels come from.
import * as THREE from 'three';
import { AMBER, bulkhead } from './kit/fixtures';
import { pick } from './kit/paint';
import { hexBolt } from './kit/panels';
import { box, Faces, plate as cutPlate, turn, type V2, type V3, type Vert } from './kit/shape';
import { radialRail } from './riser-decks';
import { facing, grating, lineOf, Part, pol, print, rect, ringBar, roundRail } from './round-kit';
import { dishHeight, FIN_TIP, FINS, GANGWAY, HELIX, HIGH_SHELF, SHELF, TANK_FLOOR, TANK_R, WALL_FOOT } from './riser-layout';

const { inner, outer } = SHELF, coat = { slide: true as const };
const height = (deg: number) => { const part = HELIX.find(({ from, to }) => deg <= from && deg >= to) ?? (deg > 150 ? HELIX[0] : HELIX[3]); return part.low + (part.high - part.low) * Math.max(0, Math.min(1, (part.from - deg) / (part.from - part.to))); };

export function tankWays(p: Part) {
  for (const { kind, from, to, low, high } of HELIX) {
    const rise = (deg: number) => (high - low) * Math.max(0, Math.min(1, (from - deg) / (from - to))), foot = low === WALL_FOOT;
    if (foot) firstRamp(p, from, to, rise);
    else {
      const split = 11.62;
      for (const [r0, r1] of [[inner + 0.09, split], [split, outer - 0.07]] as const) grating(p, r0, r1, to + 0.05, from - 0.05, low, { rise, pitch: 0.055, cross: 0.11, panel: kind === 'ramp' ? 9.5 : 9.6, seed: from + r0 });
      // Cleats on the slope, where the grating is always wet.
      if (kind === 'ramp') for (let d = from - 1.6; d > to; d -= 1.75) p.mergeAt(new Part().add('galv', box(0.022, 0.012, outer - inner - 0.3, 0.003).translate(0, 0.006, 0), coat), facing((inner + outer) / 2, d, low + rise(d)));
    }
    // Rolled channel along the inner edge, its lip painted amber; an angle on the wall; a joist ring between.
    const web = 0.27;
    p.add('steel', ringBar([[inner + 0.09, low - web], [inner, low - web], [inner, low + 0.004], [inner + 0.09, low + 0.004], [inner + 0.09, low - 0.014], [inner + 0.016, low - 0.014], [inner + 0.016, low - web + 0.018], [inner + 0.09, low - web + 0.018]], to, from, { rise, bevel: 0.004, step: 2.5 }), { ...coat, shade: 0.95 });
    p.add('amber', ringBar(rect(inner - 0.007, inner + 0.001, low - 0.1, low - 0.004), to + 0.02, from - 0.02, { rise, bevel: 0.002, step: 2.5 }), { ...coat, shade: 0.9 });
    if (foot) continue;
    p.add('steel', ringBar([[outer - 0.08, low - 0.02], [outer - 0.08, low + 0.004], [outer, low + 0.004], [outer, low - 0.15], [outer - 0.016, low - 0.15], [outer - 0.016, low - 0.02]], to, from, { rise, bevel: 0.003, step: 3 }), coat);
    p.add('steel', ringBar(rect(11.58, 11.66, low - 0.15, low - 0.04), to, from, { rise, bevel: 0.004, step: 3 }), coat);
    const n = Math.round((from - to) / 7.5);
    for (let i = 0; i <= n; i++) {
      const d = from - (from - to) * i / n, y = low + rise(d), brace = Math.abs(d / 15 - Math.round(d / 15)) < 0.27, L = outer - inner - 0.12;
      p.mergeAt(new Part().add('steel', box(0.06, 0.15, L, 0.005).translate(0, -0.125, 0), coat), facing((inner + outer) / 2, d, y));
      if (!brace && i % 2) continue;
      knee(p, d, y);
    }
  }
  // Seams across where the parts meet: a cover strip, bolted.
  for (const d of [100, -15, -72]) { const q = new Part().add('stainless', box(0.16, 0.009, outer - inner - 0.12, 0.003).translate(0, 0.004, 0), coat); for (let z = -1.1; z <= 1.11; z += 0.44) q.add('stainless', hexBolt(0.01).rotateX(-Math.PI / 2).translate(0, 0.008, z), {}); p.mergeAt(q, facing((inner + outer) / 2, d, height(d))); }

  const rail = inner + 0.07, mouth = GANGWAY.angle - 360, gap = 6.2, end = HELIX[3].to;
  const legs = [[136, 100], [100, -15], [-15, -72], [-72, mouth + gap], [mouth - gap, end + 0.4]] as const;
  for (const [a, c] of legs) roundRail(p, rail, c, a, 0, { rise: height, infill: true });
  radialRail(p, rail, outer - 0.05, end + 0.4, HIGH_SHELF, { infill: true, paint: 'stainless' });
  // Lamps in the rail posts, one to a bay on the slopes: they mark the way when everything else is dark.
  for (const d of [128, 112, -24, -44, -64]) p.mergeAt(bulkhead({ color: AMBER, strength: 1.9, housing: 'castDark', wash: [0.5, 0.18] }, 0.055), facing(outer - 0.02, d, height(d) + 0.34, 'in'));
  for (const [d, t] of [[88, 'SHELF 1'], [-84, 'SHELF 2']] as const) print(p, { kind: 'stencil', text: t, size: 0.22, worn: 0.25, color: 0xc9d2c6 }, TANK_R - 0.004, d, height(d) + 1.5, 'in');
}

/** A tube brace from the inner channel down to a pad on the wall. */
function knee(p: Part, d: number, y: number) {
  const low = Math.max(y - 1.35, dishHeight(12) + 0.35);
  p.add('steel', lineOf([pol(TANK_R - 0.12, d, low), pol(11.75, d, (low + y - 0.24) / 2), pol(inner + 0.55, d, y - 0.24)], 0.05, 12), coat);
  const pad = new Part().add('tankLining', box(0.3, 0.42, 0.03, 0.008, { open: ['-z'] }).translate(0, 0, 0.115), {});
  for (const x of [-1, 1]) { pad.add('steel', cutPlate([[0, -0.14], [0.1, -0.1], [0.14, 0.02], [0.1, 0.12], [0, 0.15]], 0.014, { back: true, c: 0.003 }).rotateY(-Math.PI / 2).translate(x * 0.062 + 0.007, 0, 0.125), {}); for (const h of [-0.15, 0.15]) pad.add('stainless', hexBolt(0.015).translate(x * 0.11, h, 0.13), {}); }
  p.mergeAt(pad, facing(TANK_R - 0.004, d, low, 'in'));
  p.mergeAt(new Part().add('steel', box(0.18, 0.014, 0.24, 0.003), {}), facing(inner + 0.55, d, y - 0.206));
}

/** Solid to the floor so nothing can run in under it: tread plate on top, a ribbed skirt down the side. */
function firstRamp(p: Part, from: number, to: number, rise: (deg: number) => number) {
  const n = 5, y = WALL_FOOT;
  for (let k = 0; k < n; k++) {
    const a = to + (from - to) * k / n + 0.04, c = to + (from - to) * (k + 1) / n - 0.04;
    p.add('tankDark', ringBar(rect(inner + 0.02, outer - 0.01, y - 0.03, y), a, c, { rise, step: 1.7, bevel: 0.004 }), { ...coat, shade: pick(0.9, 1.1, k), wear: 1 });
  }
  // Raised cleats, rubbed bright down the middle.
  for (let d = from - 1.1; d > to + 0.3; d -= 1.3) p.mergeAt(new Part().add('stainless', box(0.03, 0.013, outer - inner - 0.42, 0.004).translate(0.02, 0.006, 0), { ...coat, wear: 1 }), facing((inner + outer) / 2, d, y + rise(d)));
  const skirt = new Faces(), m = 26, at = (i: number, top: boolean, r: number): V3 => { const d = from - (from - to) * i / m; return pol(r, d, top ? y + rise(d) - 0.26 : y - 0.05); };
  for (let i = 0; i < m; i++) {
    const v = (j: number, top: boolean): Vert => { const q = at(j, top, inner + 0.03), [x, , z] = pol(1, from - (from - to) * j / m, 0); return { p: q, n: [-x, 0, -z], uv: [j * (from - to) / m * Math.PI / 180 * inner, q[1]], shade: top ? 0.7 : 0.85 }; };
    skirt.quad(v(i, false), v(i, true), v(i + 1, true), v(i + 1, false)); // seen from the middle of the tank
  }
  p.add('tankLining', skirt.build(), {});
  for (let d = from - 3; d > to; d -= 4.4) { const h = rise(d) - 0.26; if (h > 0.12) p.mergeAt(new Part().add('tankLining', box(0.05, h, 0.03, 0.006, { open: ['-z'] }).translate(0, h / 2, 0.012), coat), facing(inner + 0.03, d, y, 'in')); }
  // The end of it, square to the shelf above: closed with the same plate.
  const L = outer - inner; p.mergeAt(new Part().add('tankLining', cutPlate([[-L / 2, -0.05], [L / 2, -0.05], [L / 2, 2.6], [-L / 2, 2.6]], 0.03).rotateY(Math.PI / 2), {}), facing((inner + outer) / 2, to, y));
  for (const s of [0.25, 0.5, 0.75]) p.mergeAt(new Part().add('steel', box(0.03, 2.5, 0.06, 0.005).translate(0.01, 1.25, L * (s - 0.5)), coat), facing((inner + outer) / 2, to, y));
  print(p, { kind: 'hazard', w: 1.1, h: 0.12 }, inner + 0.028, from - 8, y + 0.12, 'in');
}

/** Slosh baffles: sheet with holes right through it, stiffened by a tee round its free edge, footed and bolted down. */
export function baffles(p: Part) {
  FINS.forEach(({ wall, tip, top }, k) => {
    const n = 20, line = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, r = TANK_R + (FIN_TIP - TANK_R) * t, d = wall + (tip - wall) * t ** 1.4, fall = Math.max(0, (t - 0.5) / 0.5);
      return { at: pol(r, d, 0), foot: dishHeight(r), top: TANK_FLOOR + top[0] + (top[1] - top[0]) * fall ** 0.7 };
    });
    const run = [0]; for (let i = 1; i <= n; i++) run.push(run[i - 1]! + Math.hypot(line[i]!.at[0] - line[i - 1]!.at[0], line[i]!.at[2] - line[i - 1]!.at[2]));
    const side = line.map((_, i): [number, number] => { const a = line[Math.max(0, i - 1)]!.at, c = line[Math.min(n, i + 1)]!.at, l = Math.hypot(c[0] - a[0], c[2] - a[2]); return [-(c[2] - a[2]) / l, (c[0] - a[0]) / l]; });
    const put = (i: number, off: number, y: number): V3 => [line[i]!.at[0] + side[i]![0] * off, y, line[i]!.at[2] + side[i]![1] * off];
    /** A strip along the fin between two heights, `off` from its middle, facing `s`. */
    const strip = (paint: 'holed' | 'stainless', off: number, s: number, lo: (i: number) => number, hi: (i: number) => number, from = 0, to = n) => {
      const f = new Faces(), v = (i: number, y: number, up: boolean): Vert => ({ p: put(i, off, y), n: [side[i]![0] * s, 0, side[i]![1] * s], uv: [run[i]!, y], shade: up ? 0.95 : 0.85 });
      for (let i = from; i < to; i++) { const q = [v(i, lo(i), false), v(i + 1, lo(i + 1), false), v(i + 1, hi(i + 1), true), v(i, hi(i), true)] as const; if (s > 0) f.quad(q[1], q[0], q[3], q[2]); else f.quad(q[0], q[1], q[2], q[3]); }
      p.add(paint, f.build(), {});
    };
    for (const s of [-1, 1]) strip('holed', s * 0.006, s, (i) => line[i]!.foot + 0.05, (i) => line[i]!.top - 0.01);
    /** A bar with a section [across, up] bent along a path of heights. */
    const sweep = (y: (i: number) => number, w: number, h: number, paint: 'stainless' | 'steel' = 'stainless', a = 0, c = n) => {
      const f = new Faces(), b = 0.006, sec: [number, number, number, number][] = [[-w, -h, -1, 0], [-w, h - b, -1, 0], [-w + b, h, 0, 1], [w - b, h, 0, 1], [w, h - b, 1, 0], [w, -h, 1, 0]];
      for (let i = a; i < c; i++) {
        const v = (j: number, m: number, kk: number): Vert => { const [o, u] = sec[m]!, nn = sec[kk]!; return { p: put(j, o, y(j) + u), n: [side[j]![0] * nn[2], nn[3], side[j]![1] * nn[2]], uv: [run[j]!, o + u], wear: m === 2 || m === 3 ? 1 : 0 }; };
        for (const [m, mm] of [[0, 1], [2, 3], [4, 5]] as const) f.quad(v(i + 1, m, m), v(i, m, m), v(i, mm, mm), v(i + 1, mm, mm));
        f.quad(v(i + 1, 1, 1), v(i, 1, 1), v(i, 2, 2), v(i + 1, 2, 2)); f.quad(v(i + 1, 3, 3), v(i, 3, 3), v(i, 4, 4), v(i + 1, 4, 4));
        const under = (j: number, m: number): Vert => ({ p: put(j, sec[m]![0], y(j) - h), n: [0, -1, 0], uv: [run[j]!, sec[m]![0]], shade: 0.6 }); f.quad(under(i, 0), under(i + 1, 0), under(i + 1, 5), under(i, 5));
      }
      p.add(paint, f.build(), {});
    };
    sweep((i) => line[i]!.top - 0.01, 0.105, 0.012); sweep((i) => line[i]!.foot + 0.03, 0.09, 0.014);
    // Splice bands across, uprights with their bolts, and feet.
    const tall = line[0]!.top - line[0]!.foot; for (const h of tall > 4 ? [1.25, 2.9] : [1.25]) { const last = line.findIndex((q) => q.top - 0.08 < q.foot + h), c = last < 0 ? n : last - 1; if (c > 2) sweep((i) => line[i]!.foot + h, 0.02, 0.05, 'stainless', 0, c); }
    const yaw = (i: number) => Math.atan2(side[i]![0], side[i]![1]);
    for (const i of [1, 5, 9, 13, 17]) {
      const { foot, top: head } = line[i]!, H = head - foot - 0.05, q = new Part();
      for (const s of [-1, 1]) {
        q.add('stainless', box(0.09, H, 0.02, 0.005).translate(0, H / 2 + 0.03, s * 0.017), coat);
        for (let y = 0.18; y < H; y += 0.36) q.add('stainless', hexBolt(0.0125).rotateY(s > 0 ? 0 : Math.PI).translate(0, y, s * 0.027), {});
        if (i % 4 === 1) { // a foot: plate, web and two studs
          q.add('stainless', box(0.2, 0.02, 0.17, 0.005).translate(0, 0.012, s * 0.115), coat);
          q.add('stainless', cutPlate([[0, 0], [0.13, 0], [0.13, 0.03], [0, 0.3]], 0.014, { back: true, c: 0.003 }).rotateY(-Math.PI / 2).rotateY(s > 0 ? 0 : Math.PI).translate(s * 0.007, 0.02, s * 0.025), {});
          for (const x of [-0.065, 0.065]) q.add('stainless', hexBolt(0.014).rotateX(-Math.PI / 2).translate(x, 0.022, s * 0.15), {});
        }
      }
      p.merge(q, line[i]!.at[0], foot, line[i]!.at[2], yaw(i));
    }
    // The free end: a round post, capped, so nobody runs on to an edge.
    const tipAt = line[n]!, H = tipAt.top - tipAt.foot; p.add('stainless', turn([[0.105, 0], [0.105, H + 0.02], [0.09, H + 0.035], [0, H + 0.035]], 20).translate(tipAt.at[0], tipAt.foot, tipAt.at[2]), coat);
    p.merge(new Part().add('stainless', box(0.24, tall, 0.1, 0.008).translate(0, tall / 2, 0), coat), ...pol(TANK_R - 0.05, wall, line[0]!.foot), yaw(0) + Math.PI / 2);
    const plateAt = line[3]!; p.merge(new Part().decal({ kind: 'plate', title: `BAFFLE ${k + 1}`, lines: ['KEEP CLEAR WHEN FILLING'], w: 0.34, h: 0.12 }, 0, 0, 0.03), plateAt.at[0], plateAt.foot + 1.25, plateAt.at[2], yaw(3));
  });
}

/** A pipe's housing where it comes through the wall. The port itself is pipe-port.ts. */
export function portHousing(p: Part, degrees: number) {
  const q = new Part(), axis = 0.88, w = 1.36, hole = (r: number): V2[] => Array.from({ length: 44 }, (_, i) => [Math.cos(i / 44 * Math.PI * 2) * r, axis + Math.sin(i / 44 * Math.PI * 2) * r]);
  // Local frame at the pipe's lip, z into the room; the wall is about 0.35 behind it.
  const floorCut = (list: V2[]) => list.map(([x, y]): V2 => [x, Math.max(-0.05, y)]);
  const outline: V2[] = [[-w, -0.05], [-w, 2.1], [-w + 0.32, 2.42], [w - 0.32, 2.42], [w, 2.1], [w, -0.05]];
  // The face plate, cut round the bore: two halves, joined over the top, so the hole can run out through the floor.
  const left: V2[] = [], rim = floorCut(hole(1.15).filter(([x]) => x <= 0.001)).sort((a, c) => a[1] - c[1]);
  left.push([-w, -0.05], ...rim.map(([x, y]): V2 => [x, y]), [0, 2.42], [-w + 0.32, 2.42], [-w, 2.1]);
  q.add('tankDark', cutPlate(left, 0.05, { c: 0.008 }), { ...coat, shade: 1.05 }); q.add('tankDark', cutPlate(left.map(([x, y]): V2 => [-x, y]), 0.05, { c: 0.008 }), { ...coat, shade: 1.05 });
  const back = 0.42;
  for (const s of [-1, 1]) {
    q.add('tankDark', box(0.05, 2.15, back, 0.008).translate(s * (w - 0.025), 1.025, -back / 2), { ...coat, shade: 0.9 });
    q.add('tankDark', box(0.05, 0.455, back, 0.008).rotateZ(s * 0.785).translate(s * (w - 0.17), 2.25, -back / 2), { ...coat, shade: 0.95 });
    for (const y of [0.25, 0.8, 1.35, 1.9]) q.add('stainless', hexBolt(0.0165).translate(s * (w - 0.09), y, 0), {});
    q.add('stainless', box(0.05, 1.1, 0.09, 0.01).translate(s * (w - 0.02), 0.7, 0.03), coat);
  }
  q.add('tankDark', box(2 * w - 0.6, 0.05, back, 0.008).translate(0, 2.395, -back / 2), coat);
  q.add('steelDark', turn([[1.16, 0.05], [1.16, -back]].map(([r, z]): V2 => [r!, z!]).reverse(), 40).rotateX(Math.PI / 2).translate(0, axis, 0), { shade: 0.5 });
  // The amber flange everyone was told to keep clear of.
  const ring = turn([[1.09, 0], [1.09, 0.06], [1.1, 0.07], [1.29, 0.07], [1.3, 0.06], [1.3, 0]], 56).rotateX(Math.PI / 2).translate(0, axis, 0);
  q.add('amber', ring, { ...coat, shade: 0.92 });
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) * Math.PI / 12, y = axis + Math.sin(a) * 1.2; if (y > 0.05) q.add('stainless', hexBolt(0.021).translate(Math.cos(a) * 1.2, y, 0.07), {}); }
  q.decal({ kind: 'plate', title: degrees === 190 ? 'CIRCULATION 2' : 'CIRCULATION 4', lines: ['TO COIL BASIN'], w: 0.42, h: 0.14 }, 0, 2.3, 0);
  q.decal({ kind: 'leak', w: 0.7, h: 1.1, seed: degrees, strength: 0.9 }, 0.9, 1.0, 0.001).decal({ kind: 'rust', w: 0.4, h: 0.9, seed: degrees + 1, strength: 0.7 }, -1.05, 1.1, 0.001);
  // The housing is square to its pipe: the lip's own frame.
  p.mergeAt(q, facing(12.66, degrees, WALL_FOOT, 'in'));
}
