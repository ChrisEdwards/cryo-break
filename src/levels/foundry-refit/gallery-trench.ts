// The loading trench's walls: rolled plate lapped between bolted channels, timber where the carts rub, and a job to each bay.
import type { LevelBuilder, V3 } from '../../game/level';
import { HOAR, feather, hoarMaterial } from '../../render/materials/hoar-feather';
import { fringe, glaze } from '../kit/ice';
import { hash, Part, pick } from '../kit/paint';
import { hexBolt, stud } from '../kit/panels';
import { box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { trench } from './layout';

const { PI, cos, sin, hypot, atan2, abs, max, min } = Math;
export type Side = 'left' | 'right';
/** The span each ladder stands in, centred between two channels. */
export const ladderSpan: Record<Side, number> = { left: 19, right: 12 };
/** Where the plate's face lies off the shell, and where the services above the channels begin. */
const FACE = 0.03, SERVICES = 0.72, LIP = 1.95;

type Job = 'number' | 'patch' | 'chain' | 'box' | 'locker' | 'drain' | 'scrape' | 'fresh' | 'chocks' | 'call' | 'hazard' | 'weld' | 'tide';
/** West to east, two spans to a bay. No job comes twice within sight of itself. The numbers are the bays' own, painted for the crane driver. */
const JOBS: Record<Side, Record<number, [Job, string?]>> = {
  right: { 2: ['patch'], 3: ['number', '1'], 4: ['locker'], 5: ['number', '2'], 7: ['chain'], 8: ['number', '3'], 9: ['patch'], 10: ['box'], 11: ['number', '4'], 12: ['scrape'], 13: ['fresh'], 14: ['drain'] },
  left: { 2: ['tide'], 3: ['patch'], 4: ['number', '8'], 5: ['chocks'], 6: ['drain'], 7: ['number', '7'], 8: ['chain'], 10: ['call'], 11: ['hazard'], 12: ['number', '6'], 13: ['weld'], 14: ['patch'] },
};

export function trenchWalls(b: LevelBuilder) {
  const p = new Part(), hoar: { path: V3[]; out: V3 }[] = [];
  for (const side of ['left', 'right'] as const) {
    // Seen from the trench, x runs to the right on the inner wall and to the left on the outer: +z always points in.
    const turnIn = side === 'left' ? 0 : PI, s = side === 'left' ? 1 : -1;
    for (let i = 0; i + 1 < trench.length; i++) {
      const a = trench[i], c = trench[i + 1], [x, z] = a[side], dx = c[side][0] - x, dz = c[side][1] - z, w = hypot(dx, dz), yaw = -atan2(dz, dx) + turnIn;
      const q = new Part(), y0 = s > 0 ? a.y : c.y, y1 = s > 0 ? c.y : a.y, ladder = i === ladderSpan[side];
      span(q, w, y0, y1, i, side, ladder);
      if (i % 2 === 0) channel(q, s * (-w / 2), s > 0 ? y0 : y1, i);
      p.merge(q, x + dx / 2, 0, z + dz / 2, yaw);
      if (i % 2) continue;
      const e = trench[min(i + 2, trench.length - 1)], job = JOBS[side][i / 2];
      const ex = e[side][0] - x, ez = e[side][1] - z, face: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
      if (!ladder && ladderSpan[side] !== i + 1) hoar.push({ path: Array.from({ length: 9 }, (_, k): V3 => [x + (ex * k) / 8 + face[0] * 0.02, 2.03, z + (ez * k) / 8 + face[2] * 0.02]), out: [face[0] * 0.8, 0.6, face[2] * 0.8] });
      if (!job || e === a) continue;
      const bay = new Part(); work(bay, job, (a.y + e.y) / 2, i / 2 + (s > 0 ? 40 : 0), s > 0 ? 0.013 : 0); // (the inner wall bulges a centimetre past its own chord)
      p.merge(bay, x + ex / 2, 0, z + ez / 2, -atan2(ez, ex) + turnIn);
    }
  }
  p.place(b, [0, 0, 0], 0);
  b.derive(HOAR, 'steel', hoarMaterial);
  hoar.forEach(({ path, out }, k) => b.geo(HOAR, feather(path, out, { h: 0.075 + 0.05 * hash(k, 5), seed: k + 3, splay: 0.7 }), { nativeUV: true, castShadow: false }));
}

/** A slab whose top and bottom follow the ramp from `y0` to `y1`. */
const sloped = (w: number, y0: number, y1: number, tall: number, deep: number, c = 0.006) => plate([[-w / 2, y0], [w / 2, y1], [w / 2, y1 + tall], [-w / 2, y0 + tall]], deep, { c, back: false });

/** One span of lapped plate with its sill and its rubbing strake. */
function span(q: Part, w: number, y0: number, y1: number, i: number, side: Side, ladder: boolean) {
  const lap = i % 2 ? 0.012 : 0, tone = 0.95 + 0.4 * hash(i, side.length), foot = min(y0, y1) - 0.12, top = LIP - (i % 2 ? 0.008 : 0);
  q.add('hullBlack', plate([[-w / 2 - 0.02, foot], [w / 2 + 0.02, foot], [w / 2 + 0.02, top], [-w / 2 - 0.02, top]], 0.05, { c: 0 }).translate(0, 0, FACE + lap), { shade: tone, wear: 0.9, slide: true });
  // The lapped edge is riveted. The services hide its top.
  if (i % 2) for (const e of [-1, 1]) if ((e < 0) === (side === 'left')) for (let y = max(y0, y1) + 0.34; y < SERVICES; y += 0.19) q.add('hullBlack', stud(0.016).translate(e * (w / 2 - 0.05), y, FACE + lap), { shade: tone * 1.15, wear: 1 });
  // Cap angle under the lip.
  q.add('railSteel', box(w + 0.02, 0.09, 0.1, 0.006).translate(0, LIP - 0.03, 0.04), { shade: 0.5, wear: 0.8 });
  if (abs(y0) > 1.6 && y0 > 0) return;
  q.add('hullBlack', sloped(w + 0.01, y0 - 0.06, y1 - 0.06, 0.21, 0.07).translate(0, 0, FACE + 0.055), { shade: 1.5, wear: 1 });
  if (ladder || LIP - max(y0, y1) < 1.6) return;
  // Pitch pine at the height a cart's sill meets it: split, crushed and black with grease.
  const h = 0.6, dark = 0.17 + 0.12 * hash(i, 9);
  for (const [lift, tall] of [[0, 0.125], [0.133, 0.115]]) q.add('storeTimber', sloped(w - (i % 2 ? 0.03 : 0.06), y0 + h + lift, y1 + h + lift, tall, 0.075, 0.014).translate(0, 0, FACE + 0.08), { shade: dark * (lift ? 1.15 : 0.9), slide: true, wear: 1 });
  for (const e of [-0.3, 0.3]) { const y = y0 + (y1 - y0) * (0.5 + e) + h + 0.12; q.add('railSteel', rod(0.036, 0.012, 14).rotateX(PI / 2).translate(e * w, y, FACE + 0.078), { shade: 0.6 }); q.add('steel', hexBolt(0.02).translate(e * w, y, FACE + 0.088), { shade: 0.75 }); }
}

/** A pressed channel, open side to the plate, on a cast foot. It stops under the services. */
function channel(q: Part, x: number, floor: number, i: number) {
  const tall = SERVICES - floor; if (tall < 0.5) { q.add('hullBlack', box(0.12, LIP - floor, 0.07, 0.006).translate(x, (LIP + floor) / 2, FACE + 0.03), { shade: 1.4, wear: 1 }); return; }
  const shade = 1.35 + 0.3 * hash(i, 4);
  q.add('hullBlack', box(0.2, tall, 0.026, 0.006).translate(x, floor + tall / 2, FACE + 0.108), { shade, wear: 1 });
  for (const e of [-1, 1]) { q.add('hullBlack', box(0.024, tall, 0.11, 0).translate(x + e * 0.088, floor + tall / 2, FACE + 0.055), { shade: shade * 0.7, wear: 0 }); q.add('hullBlack', box(0.09, tall, 0.024, 0).translate(x + e * 0.135, floor + tall / 2, FACE + 0.022), { shade: shade * 0.7, wear: 0 }); }
  q.add('hullBlack', box(0.24, 0.03, 0.14, 0.004).translate(x, SERVICES + 0.008, FACE + 0.062), { shade: 1.6, wear: 1 });
  for (let y = floor + 0.55; y < SERVICES - 0.08; y += 0.42) q.add('steel', hexBolt(0.021).translate(x, y, FACE + 0.12), { shade: 0.8 });
  // Above, a flat strap carries the pipes' brackets on to the lip.
  q.add('hullBlack', box(0.13, LIP - SERVICES, 0.03, 0.004).translate(x, (LIP + SERVICES) / 2, FACE + 0.02), { shade, wear: 1 });
  q.add('castGrey', box(0.29, 0.3, 0.165, 0.018).translate(x, floor + 0.11, FACE + 0.082), { shade: 0.45, wear: 1 });
  q.add('castGrey', plate([[-0.145, 0], [0.145, 0], [0.1, 0.13], [-0.1, 0.13]], 0.15, { c: 0.008 }).translate(x, floor + 0.255, FACE + 0.155), { shade: 0.45, wear: 1 });
  for (const e of [-0.09, 0.09]) q.add('steel', hexBolt(0.026).translate(x + e, floor + 0.17, FACE + 0.164), { shade: 0.7 });
}

const ring = (n: number, r: number, at: (a: number) => V3) => Array.from({ length: n + 1 }, (_, k): V3 => at((k / n) * 2 * PI + r * 0));
/** Chain hung through points on a wall: links stand turn and turn about. */
function chain(q: Part, path: V3[], size = 0.032) {
  const pitch = size * 2.9, at = (d: number): [V3, V3] => { let i = 0; for (; i < path.length - 2; i++) { const l = hypot(...sub(path[i + 1], path[i])); if (d < l) break; d -= l; } const a = path[i], e = sub(path[i + 1], a), l = hypot(...e); return [[a[0] + (e[0] * d) / l, a[1] + (e[1] * d) / l, a[2] + (e[2] * d) / l], [e[0] / l, e[1] / l, e[2] / l]]; };
  const total = path.slice(1).reduce((s, v, i) => s + hypot(...sub(v, path[i])), 0);
  for (let d = pitch / 2, n = 0; d < total; d += pitch, n++) {
    const [[x, y, z], [ux, uy]] = at(d), a = atan2(uy, ux), loop = ring(8, 0, (t) => [size * 1.55 * cos(t) + (cos(t) > 0.01 ? 1 : cos(t) < -0.01 ? -1 : 0) * size * 0.35, size * sin(t), 0]);
    q.add('railSteel', tube(loop, size * 0.34, 5).rotateX(n % 2 ? 1.25 : -0.32).rotateZ(a).translate(x, y, z), { shade: 0.38 + 0.12 * hash(n), wear: 0.7 });
  }
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Slack between two points, `drop` below them. */
const slack = (a: V3, c: V3, drop: number, n = 14): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - 4 * drop * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
const jagged = (n: number, w: number, h: number, seed: number): V2[] => Array.from({ length: n }, (_, k): V2 => { const a = (k / n) * 2 * PI; return [w * cos(a) * pick(0.8, 1.1, seed, k), h * sin(a) * pick(0.75, 1.12, seed, k, 2)]; });

// The whole level prints its words and dirt on one sheet, and it is nearly full: two scuffs, two runs of rust and two leaks do for every bay.
const two = (seed: number) => 1 + (Math.abs(Math.round(seed)) % 2);
const scuff = (seed: number) => ({ kind: 'scuff', w: 1.5, h: 0.6, seed: two(seed), strength: 0.9 }) as const;
const rust = (seed: number) => ({ kind: 'rust', w: 0.2, h: 0.6, seed: two(seed), strength: 0.7 }) as const;
const leak = (seed: number) => ({ kind: 'leak', w: 0.8, h: 1, seed: two(seed), strength: 0.8 }) as const;

/** What happened in this bay. Drawn on its chord, floor at `floor`, plate face at z = FACE. */
function work(q: Part, [job, text]: [Job, string?], floor: number, seed: number, proud: number) {
  const z = FACE + 0.013 + proud, mid = max(floor + 1.75, -0.55);
  const pipe = (x: number, y: number) => { q.add('steel', tube([[x, y, 0.09], [x, 1.02, 0.09], [x + 0.03, 1.16, 0.1]], 0.019, 9), { shade: 0.6 }); for (const h of [y + 0.18, 0.62]) if (h < 1) q.add('railSteel', box(0.085, 0.03, 0.055, 0.004).translate(x, h, 0.075), { shade: 0.7 }); };
  const bolted = (w: number, h: number, x: number, y: number, at: number, step = 0.14) => { for (const [n, one] of [[Math.round(w / step), (t: number, e: number): V2 => [x + t * (w / 2 - 0.045), y + e * (h / 2 - 0.045)]], [Math.round(h / step), (t: number, e: number): V2 => [x + e * (w / 2 - 0.045), y + t * (h / 2 - 0.045)]]] as const) for (const e of [-1, 1]) for (let k = 0; k <= n; k++) { const [u, v] = one((k / n) * 2 - 1, e); q.add('hullBlack', stud(0.0145).translate(u, v, at), { shade: 1.5, wear: 1 }); } };
  switch (job) {
    case 'number':
      q.decal({ kind: 'stencil', text: text!, size: 1.05, color: 0xb9b3a2, worn: 0.62 }, 0.08, mid + 0.18, z);
      q.decal(scuff(seed), -0.1, floor + 1.15, z);
      q.decal(rust(seed + 1), 0.62, mid - 0.2, z);
      break;
    case 'patch': {
      // An old gash, a plate riveted over it, a corner of the tear still showing.
      const w = 0.98, h = 0.74; q.add('black', plate(jagged(13, 0.3, 0.13, seed), 0.012, { c: 0 }).translate(-0.42, mid + 0.36, z + 0.002));
      q.add('railSteel', box(w, h, 0.02, 0.005).rotateZ(-0.035).translate(0.05, mid - 0.02, z + 0.006), { shade: 0.36, wear: 1, slide: true }); bolted(w, h, 0.05, mid - 0.02, z + 0.015);
      for (const x of [-0.3, 0.14, 0.42]) q.decal(rust(seed + x * 10), x, mid - 0.64, z);
      break;
    }
    case 'chain':
      for (const x of [-0.34, 0.3]) {
        q.add('castGrey', box(0.17, 0.2, 0.03, 0.01).translate(x, mid + 0.42, z + 0.012), { shade: 0.5, wear: 1 }); for (const y of [0.36, 0.48]) q.add('steel', hexBolt(0.016).translate(x + 0.05, mid + y, z + 0.028), { shade: 0.7 });
        q.add('cutSteel', tube([[x, mid + 0.45, z], [x, mid + 0.44, 0.13], [x, mid + 0.37, 0.165], [x, mid + 0.36, 0.2], [x, mid + 0.42, 0.215]], 0.017, 9), { shade: 0.5, wear: 1 });
      }
      chain(q, slack([-0.34, mid + 0.37, 0.17], [0.3, mid + 0.37, 0.17], 0.66), 0.034); chain(q, slack([-0.34, mid + 0.36, 0.145], [0.3, mid + 0.36, 0.145], 0.42), 0.028);
      chain(q, [[0.3, mid + 0.35, 0.18], [0.315, mid - 0.42, 0.13]], 0.034);
      q.add('foundryOrange', tube([[0.315, mid - 0.44, 0.13], [0.315, mid - 0.53, 0.13], [0.26, mid - 0.58, 0.13], [0.24, mid - 0.65, 0.13], [0.3, mid - 0.71, 0.13], [0.37, mid - 0.66, 0.13]], (t) => 0.022 - 0.01 * t * t, 9), { wear: 1 });
      q.decal({ kind: 'plate', title: 'SLINGS', lines: ['2 LEG   3.2 T'], w: 0.34, h: 0.12 }, -0.02, mid + 0.66, z); q.decal(scuff(seed), 0, mid - 0.1, z);
      break;
    case 'box': case 'call': {
      const x = job === 'box' ? 0.28 : -0.3, y = floor + 1.62;
      pipe(x, y + 0.26);
      q.add('castGrey', box(0.36, 0.46, 0.13, 0.024).translate(x, y, FACE + 0.066), { shade: 0.62, wear: 1 }); q.add('castGrey', box(0.31, 0.41, 0.02, 0.01).translate(x, y, FACE + 0.138), { shade: 0.72, wear: 1 });
      for (const e of [-1, 1]) for (const f of [-1, 1]) q.add('steel', hexBolt(0.013).translate(x + e * 0.13, y + f * 0.18, FACE + 0.148), { shade: 0.8 });
      q.add('railSteel', turn([[0, 0], [0.036, 0], [0.036, 0.06], [0.024, 0.075], [0, 0.075]], 12).translate(x, y + 0.22, 0.09), { shade: 0.7 });
      if (job === 'box') { q.decal({ kind: 'warning', title: '440 V', w: 0.17, h: 0.1 }, x, y + 0.06, FACE + 0.149); q.add('rubber', tube([[x - 0.09, y - 0.23, 0.09], [x - 0.1, y - 0.42, 0.09], [x - 0.3, y - 0.52, 0.09], [x - 0.58, y - 0.44, 0.09], [x - 0.6, y - 0.2, 0.08], [x - 0.6, y - 0.12, 0.02]], 0.022, 9), { shade: 1.4 }); q.decal({ kind: 'stencil', text: 'ISOLATE FIRST', size: 0.085, color: 0xb9b3a2, worn: 0.5 }, -0.45, y + 0.3, z); }
      else {
        q.add('red', rod(0.052, 0.024, 20).rotateX(PI / 2).translate(x, y - 0.07, FACE + 0.148), { wear: 1 }); q.add('vaultGreen', rod(0.034, 0.02, 18).rotateX(PI / 2).translate(x, y + 0.08, FACE + 0.148), { wear: 1 });
        q.add('foundryOrange', box(0.4, 0.02, 0.17, 0.006).translate(x, y + 0.25, 0.1), { wear: 1 }); q.decal({ kind: 'stencil', text: 'CALL HOIST', size: 0.13, color: 0xb9b3a2, worn: 0.45 }, x + 0.62, y + 0.02, z);
      }
      break;
    }
    case 'locker': {
      const y = floor + 1.6; q.add('black', box(0.8, 0.98, 0.02, 0).translate(0, y, z)); for (const e of [-1, 1]) { q.add('railSteel', box(0.045, 1.02, 0.04, 0.004).translate(e * 0.42, y, z + 0.012), { shade: 0.5, wear: 1 }); q.add('railSteel', box(0.885, 0.045, 0.04, 0.004).translate(0, y + e * 0.5, z + 0.012), { shade: 0.5, wear: 1 }); }
      // Sprung at the top corner, so a finger of dark shows.
      for (const e of [-1, 1]) q.add('sageGrey', box(0.375, 0.93, 0.018, 0.005).rotateY(e > 0 ? 0.07 : 0).translate(e * 0.195, y, z + (e > 0 ? 0.026 : 0.014)), { shade: e > 0 ? 0.44 : 0.38, wear: 1, slide: true });
      for (const e of [-1, 1]) for (const h of [-0.32, 0.32]) q.add('railSteel', rod(0.013, 0.1, 10).translate(e * 0.39, y + h - 0.05, z + 0.035), { shade: 0.7 });
      q.add('steel', tube([[0.05, y - 0.1, z + 0.02], [0.05, y - 0.1, 0.1], [0.05, y + 0.1, 0.1], [0.05, y + 0.1, z + 0.02]], 0.011, 8), { shade: 0.8 }); q.decal({ kind: 'stencil', text: 'WEDGES', size: 0.1, color: 0xb9b3a2, worn: 0.4 }, -0.19, y + 0.26, z + 0.024); q.decal(scuff(seed), 0, y - 0.28, z + 0.04);
      break;
    }
    case 'drain': {
      const y = floor + 1.28; q.add('black', box(0.66, 0.13, 0.02, 0).translate(0, y, z)); q.add('castGrey', box(0.8, 0.05, 0.09, 0.012).translate(0, y + 0.09, z + 0.035), { shade: 0.5, wear: 1 }); q.add('castGrey', box(0.8, 0.045, 0.07, 0.01).translate(0, y - 0.085, z + 0.028), { shade: 0.5, wear: 1 });
      for (const e of [-1, 1]) q.add('castGrey', box(0.07, 0.2, 0.07, 0.01).translate(e * 0.365, y, z + 0.028), { shade: 0.5, wear: 1 }); for (let k = -2; k <= 2; k++) q.add('steel', rod(0.009, 0.13, 8).translate(k * 0.11, y - 0.065, z + 0.03), { shade: 0.6 });
      glaze(q, 0.72, 1.05, -0.36, y - 0.09, z + 0.004, seed, { thick: 0.75 }); fringe(q, [-0.33, y - 0.1, z + 0.07], [0.33, y - 0.1, z + 0.07], { max: 0.42, density: 24, cover: 0.9, seed });
      q.decal(leak(seed), 0, y - 0.55, z); q.decal({ kind: 'stencil', text: 'KEEP CLEAR', size: 0.09, color: 0xb9b3a2, worn: 0.5 }, 0, y + 0.27, z);
      break;
    }
    case 'scrape': {
      // A car came off here: three gouges down to bright steel, rust along each.
      for (const [y, l, lean] of [[0.98, 1.5, 0.05], [1.09, 1.1, 0.045], [1.3, 0.72, 0.075]]) { q.add('cutSteel', box(l, 0.014, 0.006, 0.002).rotateZ(lean).translate(-0.15 + 0.2 * (1.5 - l), floor + y, z), { shade: 0.62 }); q.add('rustChip', box(l * 0.9, 0.034, 0.003, 0).rotateZ(lean).translate(-0.12 + 0.2 * (1.5 - l), floor + y - 0.012, z - 0.001)); }
      q.decal(scuff(seed), 0, floor + 1.15, z);
      break;
    }
    case 'fresh': q.add('dispatchSteel', box(1.9, min(1.2, 0.8 + mid - floor - 1), 0.016, 0.004).translate(0, mid, z + 0.004), { shade: 1.15, slide: true, wear: 0.6 }); bolted(1.9, min(1.2, 0.8 + mid - floor - 1), 0, mid, z + 0.012, 0.21); q.decal({ kind: 'stencil', text: 'RENEWED', size: 0.075, color: 0xc9c4b4, worn: 0.3 }, 0.4, mid - 0.3, z + 0.012); break;
    case 'chocks': {
      const y = floor + 1.95; q.add('hullBlack', box(1.5, 0.09, 0.035, 0.006).translate(0, y, z + 0.016), { shade: 1.6, wear: 1 });
      for (const [k, x] of [-0.55, -0.12, 0.31].entries()) {
        q.add('steel', rod(0.012, 0.11, 8).rotateX(PI / 2).translate(x, y, z + 0.03), { shade: 0.8 }); if (k === 1) { q.decal({ kind: 'tag', title: 'OUT', red: true }, x, y - 0.1, 0.12); continue; }
        q.add('foundryAmber', plate([[-0.14, 0], [0.14, 0], [0.13, 0.05], [-0.09, 0.21], [-0.14, 0.21]], 0.1, { c: 0.01, back: true }).rotateZ(k ? 0.05 : -0.04).translate(x + 0.01, y - 0.33, 0.14), { shade: 0.6, wear: 1 }); q.add('steel', tube([[x - 0.03, y - 0.12, 0.09], [x, y + 0.02, 0.09], [x + 0.03, y - 0.12, 0.09]], 0.007, 7), { shade: 0.8 });
      }
      chain(q, slack([0.56, y - 0.02, 0.12], [0.7, y - 0.02, 0.12], 0.62), 0.026); for (const x of [0.56, 0.7]) q.add('steel', rod(0.012, 0.11, 8).rotateX(PI / 2).translate(x, y, z + 0.03), { shade: 0.8 });
      q.decal({ kind: 'stencil', text: 'CHOCK BOTH WAYS', size: 0.09, color: 0xb9b3a2, worn: 0.45 }, -0.1, y + 0.15, z);
      break;
    }
    case 'hazard': q.decal({ kind: 'hazard', w: 1.8, h: 0.3 }, 0, floor + 1.35, z); q.decal(scuff(seed), 0, floor + 1.3, z + 0.002); q.decal({ kind: 'warning', title: 'CARS SWING OUT', text: 'STAND CLEAR ON THE BEND', w: 0.72, h: 0.34 }, 0.2, floor + 1.95, z); break;
    case 'weld': q.add('steel', tube(Array.from({ length: 30 }, (_, k): V3 => [0.15 + 0.012 * sin(k * 2.1), floor + 0.95 + (k * (SERVICES - floor - 1.05)) / 29, z]), 0.011, 6), { shade: 0.65 }); q.decal({ kind: 'bloom', w: 0.7, h: 1.4, seed, strength: 0.8, color: 0x3a3f55 }, 0.15, mid, z); q.decal({ kind: 'stencil', text: 'X-RAY OK', size: 0.07, color: 0xc9c4b4, worn: 0.4 }, 0.5, mid + 0.2, z); break;
    case 'tide': q.decal(leak(seed), 0, floor + 1.2, z); for (const x of [-0.7, -0.1, 0.5]) q.decal(rust(seed + x * 9), x, mid - 0.1, z); break;
  }
}
