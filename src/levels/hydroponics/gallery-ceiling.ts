// Over the lane: a frame every couple of metres, down the outer wall on a deep haunch and across to the drum, with
// stringers and removable panels between. The dosing bay swaps the panels for dark foil, because brine drips there.
// Nothing hangs lower than a jump reaches.
import * as THREE from 'three';
import { DRUM, FRAMES, inBay, OUTER, type Frame } from './gallery-lane';
import { GALLERY_FLOOR, GALLERY_ROOF, JOINT } from './gallery-layout';
import { fringe, rime } from '../kit/ice';
import { hash, pick, type Paint, type Part } from '../kit/paint';
import { stud } from '../kit/panels';
import { band, pipe } from '../kit/pipes';
import { bend, box, Faces, plate, rib, type G, type V2, type V3, type Vert } from '../kit/shape';
import { followed, sweep } from '../kit/surface';

/** Panels lie in the thickness of the blockout's roof, so that the frames can be deep and still clear your head. */
const TOP = GALLERY_ROOF + 0.16, DEEP = 0.285;
export const BEAM_FOOT = TOP - DEEP;
/** How far behind the outer wall's face a frame's back stands. */
const SET_BACK = 0.255;

const I_BEAM: V2[] = [[-0.1, 0], [0.1, 0], [0.1, 0.02], [0.022, 0.034], [0.022, DEEP - 0.034], [0.1, DEEP - 0.02], [0.1, DEEP], [-0.1, DEEP], [-0.1, DEEP - 0.02], [-0.022, DEEP - 0.034], [-0.022, 0.034], [-0.1, 0.02]];

function frame(p: Part, small: Part, f: Frame, i: number) {
  const wide = inBay(f.across(0.5)[0]), r = wide ? 1.35 : 0.8, W = f.width, z = -SET_BACK;
  const path: V2[] = [[W + 0.1, TOP], [z + r, TOP], ...bend(z + r, TOP - r, r, Math.PI / 2, Math.PI, 8).slice(1), [z, GALLERY_FLOOR]];
  const put = (paint: Paint, g: G, frost: number, shade = 1) => (paint === 'stainless' ? small : p).add(paint, g.applyMatrix4(f.matrix), { slide: true, frost, shade });
  put('coldSage', rib(path, I_BEAM), 0.36, pick(0.8, 0.92, i));
  // Bolts down the inner flange, two by two at each splice.
  const inner = z + DEEP, foot = TOP - DEEP;
  for (let y = GALLERY_FLOOR + 0.72; y < TOP - r - 0.1; y += 0.7) for (const s of [-1, 1]) put('stainless', stud(0.0125).translate(s * 0.062, y, inner), 0.2);
  for (let d = z + r + 0.2, k = 0; d < W - 0.6; d += 1.05, k++) for (const s of k % 3 ? [k % 2 ? 1 : -1] : [-1, 1]) put('stainless', stud(0.0125).rotateX(Math.PI / 2).translate(s * 0.062, foot, d), 0.2);
  // Splice plate where the haunch joins the beam, and a cast shoe on the floor.
  put('galvDark', box(0.17, 0.012, 0.42, 0.003).translate(0, foot - 0.002, z + r + 0.32), 0.25);
  put('castGrey', box(0.3, 0.05, 0.34, 0.01, { open: ['-y'] }).translate(0, GALLERY_FLOOR + 0.52, z + DEEP - 0.14), 0.55);
}

/** A bar between two level points: stringers and hangers. */
function bar(a: V3, c: V3, w: number, h: number): G {
  const L = Math.hypot(c[0] - a[0], c[2] - a[2]);
  return box(L, h, w, 0.006, { open: ['+y', '+x', '-x'] }).rotateY(-Math.atan2(c[2] - a[2], c[0] - a[0])).translate((a[0] + c[0]) / 2, a[1], (a[2] + c[2]) / 2);
}

/** Foil laced over insulation, bellied between its battens. Corners in order round the panel. */
function pillow(q: V3[], drop: number, seed: number): G {
  const out = new Faces(), nu = 5, nv = 5, at = (u: number, v: number): V3 => {
    const k = Math.max(0, Math.sin(Math.PI * u) * Math.sin(Math.PI * v)), mix = (c: 0 | 2) => (q[0]![c] * (1 - u) + q[1]![c] * u) * (1 - v) + (q[3]![c] * (1 - u) + q[2]![c] * u) * v;
    return [mix(0), q[0]![1] - drop * k ** 0.6 * (0.8 + 0.4 * hash(seed, u * 9, v * 9)), mix(2)];
  };
  const vert = (i: number, j: number): Vert => {
    const u = i / nu, v = j / nv, e = 0.04, a = at(u - e, v), b = at(u + e, v), c = at(u, v - e), d = at(u, v + e);
    const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize(); if (n.y > 0) n.negate();
    const p = at(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
    return { p, n: [n.x, n.y, n.z], uv: [u + seed % 4, v + seed % 3], shade: 0.62 + 0.4 * (Math.sin(Math.PI * u) * Math.sin(Math.PI * v)) ** 0.4 };
  };
  const g0 = at(0, 0), g1 = at(1, 0), g2 = at(0, 1), up = (g1[0] - g0[0]) * (g2[2] - g0[2]) - (g1[2] - g0[2]) * (g2[0] - g0[0]) < 0;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1); if (up) out.quad(a, d, c, b); else out.quad(a, b, c, d); }
  return out.build();
}

function infill(p: Part, a: Frame, c: Frame, i: number) {
  const bay = inBay((a.across(0.5)[0] + c.across(0.5)[0]) / 2), W = (a.width + c.width) / 2, n = Math.max(3, Math.round(W / (bay ? 1.75 : 1.55)));
  const y = GALLERY_ROOF + (bay ? 0.12 : 0.07);
  for (let k = 0; k < n; k++) {
    // The first panel starts behind the haunch and the last runs in behind the foil.
    const u = [k / n, (k + 1) / n].map((t) => (t * (W + 0.62) - 0.34) / W), q = [a.across(u[0]!, y), c.across(u[0]!, y), c.across(u[1]!, y), a.across(u[1]!, y)], s = hash(i, k, 11);
    if (bay) p.add('quiltDark', pillow(q, 0.09, i * 7 + k), { frost: pick(0.05, 0.3, i, k), shade: pick(0.85, 1.05, i, k, 2) });
    else {
      const lot: Paint = s < 0.62 ? 'coldSageDeep' : s < 0.82 ? 'coldSage' : s < 0.92 ? 'perf' : 'aluminiumDark';
      const o = q[0]!, cut = q.map(([x, , z]): V2 => [x - o[0], z - o[2]]);
      p.add(lot, plate(cut, 0.03, { c: 0.012 }).rotateX(Math.PI / 2).translate(o[0], y, o[2]), { slide: true, frost: pick(0.05, 0.34, i, k, 4), shade: pick(0.86, 1.06, i, k, 5) });
      // A pressed field in the middle of each, so it reads as a pan and not a plank.
      const mid = [0, 1, 2, 3].map((e): V2 => { const [px, pz] = cut[e]!, mx = (cut[0]![0] + cut[2]![0]) / 2, mz = (cut[0]![1] + cut[2]![1]) / 2; return [mx + (px - mx) * 0.76, mz + (pz - mz) * 0.76]; });
      p.add(lot, plate(mid, 0.018, { c: 0.016 }).rotateX(Math.PI / 2).translate(o[0], y - 0.017, o[2]), { slide: true, frost: pick(0.1, 0.4, i, k, 6), shade: pick(0.96, 1.16, i, k, 5) });
      for (const [t, v] of [[0.1, 0.12], [0.9, 0.88]] as const) {
        const e = u[0]! + (u[1]! - u[0]!) * v, l = a.across(e, y), r = c.across(e, y);
        p.add('stainless', stud(0.011).rotateX(Math.PI / 2).translate(l[0] + (r[0] - l[0]) * t, y, l[2] + (r[2] - l[2]) * t), {});
      }
    }
    if (!k) continue;
    p.add('galvDark', bar(a.across(u[0]!, y - 0.03), c.across(u[0]!, y - 0.03), 0.06, bay ? 0.16 : 0.12), { slide: true, frost: 0.28 });
    p.add('coldSage', bar(a.across(u[0]!, y - (bay ? 0.115 : 0.095)), c.across(u[0]!, y - (bay ? 0.115 : 0.095)), 0.15, 0.018), { slide: true, frost: 0.42 });
  }
}

/** Two returns strapped under the frames on the drum's side of the middle, their copper sleeves showing at each strap. */
function overhead(p: Part) {
  const from = 0.4, to = DRUM.length - 0.4, rise = BEAM_FOOT - GALLERY_FLOOR;
  for (const [lift, r, paint] of [[2.95, 0.068, 'pvcGrey'], [3.16, 0.068, 'pvcGrey']] as const) {
    const pts = followed(DRUM.face, from, to, rise - r - 0.012, lift, 0.65), at = FRAMES.slice(1, -1).map((f) => f.drum - from).filter((_, k) => k % 3 === 1);
    const line = pipe(p, pts, r, { paint, curved: true, at: at.map((s) => s * (1 + lift * 0.004)), joint: 'castGrey', lite: true, frost: 0.34, seg: 12, seed: lift, ice: 0 });
    for (let s = 1.1; s < line.length - 0.5; s += 2.3) { band(p, line.station(s), r + 0.004, 0.2, 'copper', 0.1); band(p, line.station(s + 0.24), r + 0.006, 0.05, 'galv', 0.3); }
  }
}

/** A ladder tray under the bay's frames, between the feed and the lane, for the pumps' power. */
function bayTray(p: Part) {
  const [a, z] = [FRAMES.findIndex((f) => f.across(0.5)[0] < 119), FRAMES.findIndex((f) => f.across(0.5)[0] < 97)], s0 = FRAMES[a]!.drum, s1 = FRAMES[z]!.drum, y = BEAM_FOOT - GALLERY_FLOOR - 0.1;
  for (const l of [7.1, 7.5]) p.add('galv', sweep(DRUM.face, [[l - 0.008, y], [l + 0.008, y], [l + 0.008, y + 0.08], [l - 0.008, y + 0.08]], s0, s1, { bevel: 0.002 }), { slide: true, frost: 0.35 });
  for (let s = s0 + 0.2; s < s1; s += 0.34) { const c = DRUM.face.at(s, y + 0.012, 7.3), n = DRUM.face.normal(s, 1); p.add('galv', box(0.03, 0.014, 0.4, 0.003, { open: ['+z', '-z'] }).rotateY(Math.atan2(n[0], n[2])).translate(...c), { frost: 0.35 }); }
  (['rubber', 'tubeAmber', 'rubber', 'rubberGrey', 'tubeGreen', 'rubber'] as const).forEach((paint, k) => pipe(p, followed(DRUM.face, s0, s1, y + 0.036 + 0.004 * (k % 2), 7.16 + k * 0.055, 0.8), 0.012 + 0.003 * (k % 2), { paint, curved: true, seg: 5, seed: k }));
}

/** Black sheet behind everything. The walls curve, and the panels between two frames are straight: at the corners they part
 *  by a finger's width, and another room's lamps showed through. It folds in over the panels and under the floor. */
export function galleryBacking(p: Part) {
  const high = GALLERY_ROOF + 0.3 - GALLERY_FLOOR, lid = new Faces(), y = GALLERY_FLOOR + high, sheet = { shade: 0.3 };
  // Two runs a wall: an open section with a corner in it is taken for a solid, and drawn facing the other way.
  for (const [wall, back] of [[OUTER, -0.42], [DRUM, -0.1]] as const) for (const run of [[[0.7, -0.12], [back, -0.12]], [[back, -0.12], [back, high]]] as V2[][])
    p.add('black', sweep(wall.face, run, 0, wall.length, { closed: false }), sheet);
  FRAMES.slice(1).forEach((c, i) => {
    const a = FRAMES[i]!, corner = (f: Frame, by: number, k: number): Vert => ({ p: f.across(k + by / f.width, y), n: [0, -1, 0], uv: [k, 0] });
    lid.quad(corner(c, -1.3, 0), corner(c, 0.8, 1), corner(a, 0.8, 1), corner(a, -1.3, 0));
  });
  p.add('black', lid.build(), sheet);
}

/** `p` throws shadows; `small` is what nobody would miss one from. */
export function galleryCeiling(p: Part, small: Part) {
  FRAMES.forEach((f, i) => {
    if (i && i < FRAMES.length - 1) frame(p, small, f, i);
    if (i < FRAMES.length - 1) infill(small, f, FRAMES[i + 1]!, i);
  });
  overhead(small); bayTray(small);
  // Ice on the undersides of a few frames, where the damp off the brine lines settles first.
  FRAMES.forEach((f, i) => {
    if (i < 1 || i > FRAMES.length - 2 || i % 3 === 2) return;
    const long = f.width > 9, spans = long ? [[0.12, 0.3], [0.62, 0.78]] : [[0.12, 0.42]];
    for (const [u, v] of spans) {
      const a = f.across(u!, BEAM_FOOT), c = f.across(v!, BEAM_FOOT);
      if (Math.abs(a[0] - JOINT[0]) > 1) fringe(small, a, c, { max: 0.26, cover: 0.62, density: 10, seed: i * 3 + u! });
      rime(small, [a[0], a[1] + 0.01, a[2]], [c[0], c[1] + 0.01, c[2]], { r: 0.02, seed: i, cover: 0.6, needles: 5, step: 0.13 });
    }
  });
}
