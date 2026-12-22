// Underfoot. The lane has ribbed rubber mats between steel cross strips, one to a frame, so a run counts itself off;
// frost has taken the bare margins where nobody walks. The bay is tread plate, falling to a dry trench.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { DRUM, FRAMES, OUTER, type LaneWall } from './gallery-lane';
import { GALLERY_FLOOR as Y, GALLERY_PLAN, TRENCH, TRENCH_CENTER, TRENCH_FLOOR } from './gallery-layout';
import { TANKS_FROM, TANKS_TO } from './gallery-rack';
import { deck, floorPlan } from './kit/floor';
import { puddle } from './kit/ice';
import { Part, pick } from './kit/paint';
import { hexBolt, screw } from './kit/panels';
import { barX, box, Faces, plate, type G, type V3, type Vert } from './kit/shape';
import { ramp } from './kit/stairs';
import { rectangle } from '../shared/blockout';

const DECK = 'gallery-deck', PITCH = 0.085, MARGIN = 0.5;
/** Mats stop at the frames either side of the bay. */
const MATS_TO = 11, MATS_FROM = 21;

/** One mat between two cross strips: ribs along the lane, their tops 5 mm over the deck. */
function mat(a: [V3, V3], c: [V3, V3]): G {
  const out = new Faces(), width = (q: [V3, V3]) => Math.hypot(q[1][0] - q[0][0], q[1][2] - q[0][2]), W = (width(a) + width(c)) / 2, n = Math.max(4, Math.round(W / PITCH));
  const on = (q: [V3, V3], u: number, y: number): V3 => [q[0][0] + (q[1][0] - q[0][0]) * u, Y + y, q[0][2] + (q[1][2] - q[0][2]) * u];
  const L = Math.hypot(a[0][0] - c[0][0], a[0][2] - c[0][2]);
  const side = new THREE.Vector3(a[1][0] - a[0][0], 0, a[1][2] - a[0][2]).normalize();
  const strip = (u: number, v: number, y0: number, y1: number, tilt: number, shade: number, wear: number) => {
    const m = new THREE.Vector3(side.x * tilt, 1, side.z * tilt).normalize(), at = (q: [V3, V3], t: number, y: number, k: number): Vert => ({ p: on(q, t, y), n: [m.x, m.y, m.z], uv: [t * W, k * L], shade, wear });
    out.quad(at(a, u, y0, 0), at(a, v, y1, 0), at(c, v, y1, 1), at(c, u, y0, 1));
  };
  const flip = side.z * (c[0][0] - a[0][0]) - side.x * (c[0][2] - a[0][2]) < 0;
  for (let i = 0; i < n; i++) {
    const u = (k: number) => (i + k) / n;
    strip(u(0), u(0.36), -0.004, -0.004, 0, 0.5, 0);
    strip(u(0.36), u(0.46), -0.004, 0.005, -0.9, 0.85, 1);
    strip(u(0.46), u(0.9), 0.005, 0.005, 0, 1, 0.35);
    strip(u(0.9), u(1), 0.005, -0.004, 0.9, 0.85, 1);
  }
  const g = out.build();
  if (flip) turnOver(g);
  return g;
}
/** Swap the winding, for a strip that was laid the other way round. */
function turnOver(g: G) {
  for (const name of Object.keys(g.attributes)) {
    const at = g.getAttribute(name) as THREE.BufferAttribute, n = at.itemSize, a = at.array;
    for (let i = 0; i < at.count; i += 3) for (let k = 0; k < n; k++) { const x = a[(i + 1) * n + k]!; a[(i + 1) * n + k] = a[(i + 2) * n + k]!; a[(i + 2) * n + k] = x; }
  }
}

/** A strip of steel laid flat between two points, screwed down. */
function strap(p: Part, a: V3, c: V3, w: number, frost: number) {
  const L = Math.hypot(c[0] - a[0], c[2] - a[2]), yaw = -Math.atan2(c[2] - a[2], c[0] - a[0]);
  p.add('stainless', box(L, 0.016, w, 0.004, { open: ['-y'] }).rotateY(yaw).translate((a[0] + c[0]) / 2, Y + 0.0025, (a[2] + c[2]) / 2), { slide: true, frost });
  const n = Math.max(2, Math.round(L / 0.55));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; p.add('stainless', screw(0.012).rotateX(-Math.PI / 2).translate(a[0] + (c[0] - a[0]) * t, Y + 0.0105, a[2] + (c[2] - a[2]) * t), { shade: 0.6 }); }
}

function mats(p: Part) {
  const edges = FRAMES.map((f, i): [V3, V3] => { const off = i === 0 ? 0.36 : i === FRAMES.length - 1 ? -0.36 : 0, a = f.outer + off, d = f.drum + off; /* clear of the doors' own sills */ return [OUTER.face.at(a, 0, MARGIN - 0.06), DRUM.face.at(d, 0, MARGIN)]; });
  for (let i = 0; i < FRAMES.length - 1; i++) {
    if (i >= MATS_TO && i < MATS_FROM) continue;
    const a = edges[i]!, c = edges[i + 1]!, k = 0.035 / Math.max(0.5, Math.hypot(a[0][0] - c[0][0], a[0][2] - c[0][2])), mix = (p0: V3, p1: V3, t: number): V3 => [p0[0] + (p1[0] - p0[0]) * t, Y, p0[2] + (p1[2] - p0[2]) * t];
    p.add('rubber', mat([mix(a[0], c[0], k), mix(a[1], c[1], k)], [mix(a[0], c[0], 1 - k), mix(a[1], c[1], 1 - k)]), { shade: pick(1.05, 1.35, i), wet: 0.35, slide: [pick(0, 5, i), pick(0, 5, i, 2)] });
    strap(p, a[0], a[1], 0.085, 0.24); if (i === MATS_TO - 1 || i === FRAMES.length - 2) strap(p, c[0], c[1], 0.085, 0.24);
    strap(p, a[0], c[0], 0.05, 0.5); strap(p, a[1], c[1], 0.05, 0.5);
  }
}

/** Frost lies in the angle of floor and wall all the way round, deepest on the pipes' side. It follows the curve. */
function drift(wall: LaneWall, s0: number, s1: number, reach: number, foot: number, seed: number): G {
  const out = new Faces(), n = Math.ceil((s1 - s0) / 0.11), prof = [[0, 1], [0.16, 0.66], [0.45, 0.24], [1, 0]] as const;
  const size = (i: number) => { const s = i * 0.11; return Math.max(0.16, Math.min(1, i / 5, (n - i) / 5) * (0.66 + 0.3 * Math.sin(s * 0.9 + seed) + 0.2 * Math.sin(s * 2.3 + seed * 3) + 0.1 * Math.sin(s * 6.1) + pick(-0.05, 0.05, seed, i))); };
  const vert = (i: number, k: number): Vert => { const s = s0 + (s1 - s0) * i / n, z = size(i), [d, h] = prof[k]!, m = wall.face.normal(s, 0), l = k === 3 ? 0.15 : 0.55; return { p: wall.face.at(s, h * z * reach * 0.36 - 0.006, foot + d * z * reach), n: [m[0] * l, 0.85, m[2] * l], uv: [s, d * reach], shade: 1 }; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = [vert(i, k), vert(i + 1, k), vert(i + 1, k + 1), vert(i, k + 1)] as const; if (up(q[0].p, q[1].p, q[2].p)) out.quad(...q); else out.quad(q[0], q[3], q[2], q[1]); }
  return out.build();
}
const up = (a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>) => (b[2]! - a[2]!) * (c[0]! - a[0]!) - (b[0]! - a[0]!) * (c[2]! - a[2]!) > 0;
function drifts(p: Part) {
  const cold = { slide: true, frost: 0.9 } as const;
  p.add('frost', drift(OUTER, 0.1, FRAMES[TANKS_FROM]!.outer, 0.36, 0.1, 1), cold);
  p.add('frost', drift(OUTER, FRAMES[TANKS_TO]!.outer, OUTER.length - 0.1, 0.36, 0.1, 4), cold);
  p.add('frost', drift(DRUM, 0.1, DRUM.length - 0.1, 0.26, 0.11, 2), cold);
}

function trench(b: LevelBuilder, p: Part) {
  const { x0, westToe, eastToe, x1, z0, z1 } = TRENCH, w = z1 - z0, H = Y - TRENCH_FLOOR;
  deck(b, DECK, rectangle(westToe, z0, eastToe, z1), TRENCH_FLOOR, 0.25);
  ramp(b, [westToe, TRENCH_FLOOR, TRENCH_CENTER], [x0, Y, TRENCH_CENTER], w, { deck: DECK, frost: 0.42 });
  ramp(b, [eastToe, TRENCH_FLOOR, TRENCH_CENTER], [x1, Y, TRENCH_CENTER], w, { deck: DECK, frost: 0.42 });
  for (const s of [-1, 1]) {
    const z = s < 0 ? z0 : z1, yaw = s < 0 ? 0 : Math.PI, n = 8;
    // Lining panels, an old brine line on each, under a bolted coping.
    for (let i = 0; i < n; i++) {
      const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, q = new Part();
      q.add('lining', plate([[-(c - a) / 2 + 0.008, -H - 0.02], [(c - a) / 2 - 0.008, -H - 0.02], [(c - a) / 2 - 0.008, -0.05], [-(c - a) / 2 + 0.008, -0.05]], 0.02, { c: 0.006 }), { shade: pick(0.85, 1.1, i, s), slide: [pick(0, 5, i, s), pick(0, 5, s, i)], frost: 0.3 });
      for (const x of [-1, 1]) for (const y of [-H + 0.1, -0.13]) q.add('stainless', screw(0.013).translate(x * ((c - a) / 2 - 0.09), y, 0), {});
      q.decal({ kind: 'leak', w: 1.5, h: 0.42, seed: i + (s > 0 ? 20 : 0), strength: 0.5 }, 0, -H + 0.24, 0.001);
      p.merge(q, (a + c) / 2, Y, z - s * 0.012, yaw);
    }
    p.add('stainless', barX([[-0.13, -0.05], [0.02, -0.05], [0.02, 0.002], [-0.13, 0.002]].map(([a, y]) => [a! * -s, y!] as const), x1 - x0 + 0.24, { bevel: 0.004 }).translate(x0 - 0.12, Y, z), { slide: true, frost: 0.35 });
    for (let x = x0 + 0.25; x < x1; x += 0.7) p.add('stainless', hexBolt(0.011, 0.005).rotateX(-Math.PI / 2).translate(x, Y + 0.002, z + s * 0.07), { shade: 0.7 });
  }
  // The dry sump at the foot of the east ramp, and what froze round it.
  const c = new Part();
  for (let i = 0; i < 24; i++) c.add('galv', box(0.012, 0.03, 0.62, 0.002).translate(-0.46 + i * 0.04, -0.004, 0), { frost: 0.4 });
  for (const z of [-0.33, 0.33]) c.add('stainless', box(1.04, 0.03, 0.04, 0.004).translate(0, -0.003, z), { frost: 0.4 });
  c.add('black', box(1, 0.004, 0.64, 0.001, { open: ['-y'] }).translate(0, 0.001, 0), {});
  p.merge(c, 111.6, TRENCH_FLOOR + 0.014, TRENCH_CENTER + 1.5);
  for (const [x, z, rx, rz, k] of [[108.1, -16, 2.5, 1.15, 1], [105.2, -17.5, 1.1, 0.6, 2], [110.9, -14.8, 1.3, 0.75, 3], [104.6, -14.6, 0.9, 0.5, 4]] as const) puddle(p, rx, rz, x, TRENCH_FLOOR + 0.002, z, k);
}

export function galleryFloor(b: LevelBuilder, p: Part) {
  const { x0, x1, z0, z1 } = TRENCH;
  floorPlan(b, {
    name: DECK, outline: GALLERY_PLAN, levels: [Y, TRENCH_FLOOR], base: 'tread', film: 0.72,
    zones: [
      { finish: 'epoxy', shape: { poly: [[119.6, -30.5], [146, -50], [146, -40], [124.4, -19]] }, why: 'Washdown margins either side of the mats' },
      { finish: 'epoxy', shape: { poly: [[97, -29], [97, -9], [81, -11], [81, -24]] }, why: 'The same, at the coil end' },
      { finish: 'grating', shape: { rect: [x0 - 1.15, z0, x0, z1] }, alongZ: true, why: 'Slot drain: what runs off the lane is caught before the ramp' },
      { finish: 'grating', shape: { rect: [x1, z0, x1 + 1.15, z1] }, alongZ: true, why: 'Slot drain at the other end' },
      { finish: 'epoxy', shape: { rect: [103, z0, 113, z1] }, why: 'Trench bed, sealed against brine' },
      { finish: 'drain', shape: { rect: [103, TRENCH_CENTER - 0.2, 113, TRENCH_CENTER + 0.2] }, why: 'The trench falls to its middle' },
    ],
    lines: [[[x0 - 1.3, z0 - 0.35], [x1 + 1.3, z0 - 0.35]]],
    stencils: [
      { at: [120.3, -24.2], size: [3, 0.52], up: [-1, 0.1], text: 'DOSING BAY' },
      { at: [97.2, -21.6], size: [3, 0.52], up: [1, 0], text: 'DOSING BAY' },
    ],
    traffic: [{ path: [[142.5, -46], [134.6, -39.4], [128, -30.5], [121, -23.4], [108, -24.2], [96, -20.6], [82, -17]], width: 1.1 }, { path: [[121, -21], [117, TRENCH_CENTER], [99, TRENCH_CENTER], [95, -19]], width: 0.9 }],
    stain: (x, z, n) => x > 98 && x < 118 && z > z0 && z < z1 ? 0.55 * n : 0.1 * (n - 0.5),
  });
  deck(b, DECK, GALLERY_PLAN, Y - 0.008, 0.32, [rectangle(x0, z0, x1, z1)]);
  mats(p); drifts(p); trench(b, p);
  // Frost on the plate where the bay's cold air settles; thin enough to walk on.
  for (const [x, z, rx, rz, k] of [[114.6, -23.8, 1.6, 0.7, 6], [101.3, -22.6, 1.3, 0.6, 7], [96.4, -15.2, 1.1, 0.8, 8]] as const) puddle(p, rx, rz, x, Y - 0.006, z, k);
}
