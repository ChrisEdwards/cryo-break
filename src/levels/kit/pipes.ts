// Pipework that could hold water. A run follows a polyline with real elbows; joints, saddles, bands, jackets and ice
// go on by distance along it. Radii are the outside of the bare pipe.
import * as THREE from 'three';
import { along as lay, box, plate, rod, tube, turn, unit, type V2, type V3 } from './shape';
import { hash, pick, Part, type Paint } from './paint';
import { hexBolt } from './panels';
import { fringe } from './ice';
import type { Decal } from './labels';
import type { LevelBuilder } from '../../game/level';

const sub = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], len = (a: V3) => Math.hypot(...a);
const mix = (a: V3, c: V3, t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const push = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

/** A place on a run and the way it goes there. */
export interface Station { at: V3; dir: V3 }
/** A pipe's centre line, its corners turned into arcs of `sweep` pipe radii. */
export class Pipe {
  readonly points: V3[]; readonly elbows: [number, number][]; readonly length: number;
  private dist: number[] = [0];
  constructor(corners: V3[], readonly r: number, sweep = 3, curved = false) {
    const out: V3[] = [corners[0]!], marks: [number, number][] = [], steps = 7;
    for (let i = 1; i < corners.length - 1; i++) {
      const p = corners[i]!, u = unit(sub(corners[i - 1]!, p)), v = unit(sub(corners[i + 1]!, p)), cos = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      if (curved || cos < -0.9995) { out.push(p); continue; }
      const half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2;
      // A leg between two elbows is shared; one that ends the run is all this elbow's.
      const room = Math.min(len(sub(corners[i - 1]!, p)) * (i === 1 ? 0.98 : 0.49), len(sub(corners[i + 1]!, p)) * (i === corners.length - 2 ? 0.98 : 0.49));
      const cut = Math.min(r * sweep / Math.tan(half), room), R = cut * Math.tan(half), c = push(p, unit([u[0] + v[0], u[1] + v[1], u[2] + v[2]]), R / Math.sin(half));
      const a = push(p, u, cut), e = push(p, v, cut), start = out.length;
      for (let k = 0; k <= steps; k++) out.push(push(c, unit(sub(mix(a, e, k / steps), c)), R));
      marks.push([start, out.length - 1]);
    }
    out.push(corners[corners.length - 1]!);
    this.points = out;
    for (let i = 1; i < out.length; i++) this.dist.push(this.dist[i - 1]! + len(sub(out[i]!, out[i - 1]!)));
    this.length = this.dist[out.length - 1]!;
    this.elbows = marks.map(([a, e]) => [this.dist[a]!, this.dist[e]!]);
  }
  station(s: number): Station {
    let i = 1; while (i < this.points.length - 1 && this.dist[i]! < s) i++;
    const a = this.points[i - 1]!, c = this.points[i]!, l = this.dist[i]! - this.dist[i - 1]!;
    return { at: mix(a, c, l ? (s - this.dist[i - 1]!) / l : 0), dir: unit(sub(c, a)) };
  }
  /** The points between two distances. */
  slice(a: number, c: number): V3[] { return [this.station(a).at, ...this.points.filter((_, i) => this.dist[i]! > a + 0.002 && this.dist[i]! < c - 0.002), this.station(c).at]; }
  /** As `slice`, with rings close together at both ends and every quarter metre, for lagging that tapers and sags. */
  sample(a: number, c: number): V3[] {
    const at = [a, a + 0.01, a + 0.026, c - 0.026, c - 0.01, c, ...this.dist.filter((d) => d > a + 0.03 && d < c - 0.03)];
    for (let s = a + 0.2; s < c - 0.1; s += 0.25) if (!at.some((d) => Math.abs(d - s) < 0.02)) at.push(s);
    return at.sort((x, y) => x - y).map((s) => this.station(s).at);
  }
  /** Straight stretches at least `min` long. */
  straights(min = 0.3): [number, number][] {
    const out: [number, number][] = []; let from = 0;
    for (const [a, c] of [...this.elbows, [this.length, this.length] as [number, number]]) { if (a - from >= min) out.push([from, a]); from = c; }
    return out;
  }
}

/** Every run a level has laid, end to end, for `tests/pipe-ends.test.ts`: an end has to be joined to something. */
export interface Run { a: THREE.Vector3; c: THREE.Vector3; /** Which way each end faces, out of the pipe. */ outA: THREE.Vector3; outC: THREE.Vector3; r: number }
const laid = new WeakMap<LevelBuilder, Run[]>();
export const runsOf = (b: LevelBuilder): readonly Run[] => laid.get(b) ?? [];
/** Note a run of your own that `pipe` didn't draw. `points` are in the world, or in `m`'s space. */
export function noteRun(b: LevelBuilder, points: readonly V3[], r: number, m = new THREE.Matrix4()) {
  const at = (i: number) => new THREE.Vector3(...points.at(i)!).applyMatrix4(m), a = at(0), c = at(-1);
  if (!laid.has(b)) laid.set(b, []);
  laid.get(b)!.push({ a, c, outA: a.clone().sub(at(1)).normalize(), outC: c.clone().sub(at(-2)).normalize(), r });
}

export interface PipeOptions {
  paint?: Paint;
  /** Bend radius to the centre line, in pipe radii. */
  sweep?: number;
  /** The points already lie close along a bend (`followed` in surface.ts): no elbows, and joints only at `at`. */
  curved?: boolean;
  /** Exactly where the joints go, in metres along, instead of `flange`. */
  at?: number[];
  /** Simpler joints, for lines with a great many. */
  lite?: boolean;
  /** Flanged joints: every so many metres, and at each end of every elbow. 0 for a welded line. */
  flange?: number;
  joint?: Paint;
  /** Lagging between joints, this thick. */
  jacket?: number;
  jacketPaint?: Paint;
  /** Contents banners. */
  label?: { text: string; color?: number; every?: number; back?: boolean; out?: V3 };
  /** Colour bands beside joints. */
  band?: Paint;
  frost?: number; wet?: number;
  /** Icicles beneath, longest in metres. */
  ice?: number;
  seg?: number; seed?: number;
  /** Close the ends (default). */
  caps?: boolean;
  /** Never seen from nearer than about six metres: no bolts, plain collars, fewer straps. A tenth of the triangles. */
  far?: boolean;
}
/** Draw a pipe into a Part, and return its line for hanging things on. */
export function pipe(p: Part, corners: V3[], r: number, o: PipeOptions = {}): Pipe {
  const line = new Pipe(corners, r, o.sweep, o.curved), seg = o.seg ?? (r > 0.12 ? 24 : r > 0.05 ? 16 : r > 0.02 ? 10 : 6), seed = o.seed ?? hash(...corners[0]!);
  const coat = { frost: o.frost, wet: o.wet }, joints: number[] = [], every = o.at || (o.curved && !o.flange) ? 0 : o.flange ?? 2.4;
  if (o.at) joints.push(...o.at.filter((s) => s > 0.05 && s < line.length - 0.05).sort((x, y) => x - y));
  if (every) {
    for (const [a, c] of line.straights(0.05)) for (let k = 1; k * every < c - a - 0.3; k++) joints.push(a + k * every);
    for (const [a, c] of line.elbows) { if (a > 0.1) joints.push(a - 0.02); if (c < line.length - 0.1) joints.push(c + 0.02); }
    joints.sort((x, y) => x - y);
  }
  // One tone per length between joints: pipe comes in lengths.
  p.then((b, m) => noteRun(b, line.points, r + (o.jacket ?? 0), m));
  const cuts = [0, ...joints, line.length], last = cuts.length - 1, outer = r + (o.jacket ?? 0);
  for (let i = 1; i <= last; i++) {
    const a = cuts[i - 1]!, c = cuts[i]!;
    if (c - a < 0.01) continue;
    p.add(o.paint ?? 'pvcWhite', tube(line.slice(a, c), r, seg, { swap: true, caps: o.caps !== false && (i === 1 || i === last) }),
      { ...coat, shade: pick(0.92, 1.07, seed, i), slide: [pick(0, 5, seed, i), pick(0, 5, seed, i, 2)] });
    if (!o.jacket) continue;
    const from = a + (i > 1 ? r * 0.5 + 0.06 : 0.02), to = c - (i < last ? r * 0.5 + 0.06 : 0.02), long = to - from;
    if (long < 0.15) continue;
    p.add(o.jacketPaint ?? 'jacket', tube(o.far ? line.slice(from, to) : line.sample(from, to), (t) => o.far ? outer : outer * (1 - 0.35 * Math.max(0, 1 - Math.min(t, 1 - t) * long / 0.025)) + 0.0025 * Math.sin(t * long * 13 + seed * 9), seg, { swap: true }),
      { ...coat, shade: pick(0.9, 1.08, seed, i, 5), slide: [pick(0, 5, seed, i, 6), 0] });
    for (let s = from + 0.12; s < to - 0.05; s += o.far ? 2.4 : 0.45) band(p, line.station(s), outer + 0.002, 0.018, 'stainless', o.frost);
  }
  for (const s of joints) {
    flange(p, line.station(s), r, { paint: o.joint, frost: (o.frost ?? 0) + 0.1, far: o.far, lite: o.lite });
    if (o.band && s + r * 0.5 + 0.26 < line.length) band(p, line.station(s + r * 0.5 + 0.16), outer + 0.0015, 0.07, o.band, o.frost);
  }
  if (o.label) for (const [a, c] of line.straights(1)) for (let s = a + 0.7; s < c - 0.5; s += o.label.every ?? 3.2) {
    wrapLabel(p, line.station(s), outer, { kind: 'flow', text: o.label.text, w: Math.max(0.3, Math.min(0.7, outer * 3.4)), h: Math.max(0.03, Math.min(0.11, outer * 0.62)), color: o.label.color, back: o.label.back }, o.label.out);
  }
  if (o.ice) for (const [a, c] of line.straights(0.4)) {
    const u = line.station(a + 0.1), v = line.station(c - 0.1), under = ({ at: [x, y, z] }: Station): V3 => [x, y - outer * 0.97, z];
    if (Math.abs(u.dir[1]) < 0.4) fringe(p, under(u), under(v), { max: o.ice, cover: 0.45, seed: seed * 50 + a, far: o.far });
  }
  return line;
}

const orient = (g: THREE.BufferGeometry, { at, dir }: Station, back = 0) => lay(g, push(at, dir, -back), push(at, dir, 1));
/** A pair of bolted flanges with a gasket between, and the weld necks behind them. */
export function flange(p: Part, s: Station, r: number, o: { paint?: Paint; frost?: number; far?: boolean; lite?: boolean } = {}) {
  if (o.far) {
    const R = r * 1.42 + 0.018, t = Math.max(0.012, r * 0.16) + 0.006;
    p.add(o.paint ?? 'castGrey', orient(turn([[r * 1.004, -t * 2.6], [R, -t], [R, t], [r * 1.004, t * 2.6]], r > 0.1 ? 20 : 10), s), { frost: o.frost, slide: true });
    return;
  }
  const paint = o.paint ?? 'castGrey', R = r * 1.42 + 0.018, t = Math.max(0.012, r * 0.16), n = o.lite ? 8 : r > 0.14 ? 12 : r > 0.06 ? 8 : 6, seg = r > 0.1 && !o.lite ? 28 : 16;
  // The faces and the gasket meet inside: only their rims show.
  const prof: V2[] = o.lite ? [[R, 0.004], [R, 0.004 + t], [r * 1.16, 0.006 + t], [r * 1.004, 0.006 + t * 3]] : [[R - 0.012, 0.004], [R - 0.003, 0.004], [R, 0.007], [R, 0.002 + t], [R - 0.004, 0.006 + t], [r * 1.18, 0.006 + t], [r * 1.06, 0.006 + t * 2.4], [r * 1.004, 0.006 + t * 3]];
  for (const f of [0, Math.PI]) p.add(paint, orient(turn(prof, seg).rotateX(f), s), { frost: o.frost, slide: true });
  p.add('rubber', orient(turn([[R - 0.008, -0.005], [R - 0.008, 0.005]], seg), s), {});
  if (r < 0.025) return;
  const bolt = Math.min(0.014, r * 0.16), c = (r * 1.2 + R) / 2, L = 0.012 + 2 * t + bolt * 2.2;
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) / n * Math.PI * 2;
    // A big line's studs show their necks; on anything smaller the flanges hide them.
    p.add('stainless', orient(turn(r > 0.2 ? [[0, 0], [bolt, 0], [bolt, bolt * 0.8], [bolt * 0.55, bolt * 0.82], [bolt * 0.55, L - bolt * 0.8], [bolt, L - bolt * 0.78], [bolt, L], [0, L]] : [[0, 0], [bolt, 0], [bolt, L], [0, L]], 6)
      .translate(Math.cos(a) * c, 0, Math.sin(a) * c), s, L / 2), { frost: o.frost });
  }
}
/** Where a pipe goes into a wall: a bolted plate on the wall's face and a packed collar round the pipe. `out` points along
 * the pipe into the room and `at` is on the face. Carry the pipe itself a few centimetres past it. */
export function wallGland(p: Part, at: V3, out: V3, r: number, o: { paint?: Paint; frost?: number; plate?: number } = {}) {
  const s: Station = { at, dir: unit(out) }, c = r * 1.16 + 0.016, R = o.plate ?? c + Math.max(0.035, r * 0.42), seg = r > 0.25 ? 32 : 22, n = r > 0.25 ? 12 : 8, bolt = Math.max(0.009, Math.min(0.022, r * 0.1)), t = r > 0.25 ? 0.03 : 0.016, deep = 0.05 + r * 0.22;
  p.add(o.paint ?? 'galv', orient(turn([[R, -0.03], [R, t - 0.004], [R - 0.004, t], [c * 0.98, t]], seg), s), { slide: true, frost: o.frost });
  p.add('castGrey', orient(turn([[c, t - 0.004], [c, deep - 0.006], [c - 0.006, deep], [r * 0.99, deep]], seg), s), { slide: true, frost: o.frost });
  for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, m = (c + R) / 2; p.add('stainless', orient(turn([[bolt, 0], [bolt, bolt * 1.1], [0, bolt * 1.1]], 6).translate(Math.cos(a) * m, 0, Math.sin(a) * m), s, -t), { frost: o.frost, shadow: false }); }
}
/** A strap or a painted band. */
export function band(p: Part, s: Station, r: number, width: number, paint: Paint, frost = 0) {
  p.add(paint, orient(turn([[r * 0.98, 0], [r + 0.002, 0.001], [r + 0.002, width - 0.001], [r * 0.98, width]], r > 0.1 ? 24 : 14), s, width / 2), { frost });
}
/** A print bent round a pipe on the side that faces `out`. */
export function wrapLabel(p: Part, s: Station, r: number, d: Decal, out: V3 = [0, 0, 1]) {
  const dir = new THREE.Vector3(...s.dir), side = new THREE.Vector3(...out);
  side.addScaledVector(dir, -side.dot(dir));
  if (side.lengthSq() < 0.01) side.set(1, 0, 0).addScaledVector(dir, -dir.x);
  side.normalize();
  // Read upright: y of the print must not point down.
  if (side.clone().cross(dir).y < -0.01) dir.negate();
  p.wrap(d, r + 0.003, new THREE.Matrix4().makeBasis(dir, side.clone().cross(dir), side).setPosition(...s.at));
}

/** A saddle with a U-bolt: on a cast stand (`reach` = centre line to floor), a wall bracket (centre line to wall, which
 * lies `toward`), or a hanger rod (centre line to what it hangs from). */
export function support(p: Part, s: Station, r: number, o: { kind: 'stand' | 'wall' | 'hang'; reach: number; paint?: Paint; frost?: number; toward?: V3; far?: boolean }) {
  const paint = o.paint ?? 'galv', frost = o.frost ?? 0.1, yaw = -Math.atan2(s.dir[2], s.dir[0]), q = new Part(), w = Math.max(0.05, Math.min(0.14, r * 0.7)), W = r * 1.15 + 0.03, foot = -r - 0.05;
  const bends = o.far ? 6 : 12, hoop = (up: 1 | -1) => Array.from({ length: bends + 1 }, (_, i): V3 => { const a = Math.PI * i / bends; return [0, up * Math.sin(a) * (r + 0.008), Math.cos(a) * (r + 0.008)]; });
  if (o.kind === 'hang') {
    q.add(paint, tube([[0, r + 0.05, 0.02], ...hoop(-1), [0, r + 0.05, -0.02]], 0.007, 6), { frost });
    q.add('stainless', rod(0.007, Math.max(0.02, o.reach - r - 0.02), 6).translate(0, r + 0.02, 0), { frost });
    q.add('stainless', hexBolt(0.014).rotateX(-Math.PI / 2).translate(0, r + 0.045, 0), {});
    q.add(paint, box(0.09, 0.012, 0.09, 0.003).translate(0, o.reach - 0.006, 0), { frost });
    p.merge(q, ...s.at, yaw);
    return;
  }
  const cradle: V2[] = Array.from({ length: 9 }, (_, i): V2 => { const a = Math.PI * (1.12 + 0.76 * i / 8); return [Math.cos(a) * r, Math.sin(a) * r]; });
  cradle.push([W, -r * 0.42], [W, foot], [-W, foot], [-W, -r * 0.42]);
  const across = (g: THREE.BufferGeometry, thick: number) => g.rotateY(Math.PI / 2).translate(thick / 2, 0, 0);
  q.add(paint, across(plate(cradle, w, { back: true, c: 0.004 }), w), { slide: true, frost });
  q.add('stainless', tube([[0, foot + 0.02, r + 0.008], ...hoop(1), [0, foot + 0.02, -r - 0.008]], Math.max(0.005, r * 0.05), 6), { frost });
  if (o.kind === 'stand') {
    const h = o.reach + foot, half = Math.max(0.07, r * 0.55);
    if (h > 0.03) {
      q.add('castGrey', across(plate([[-W, 0], [W, 0], [half, -h * 0.3], [half, -h * 0.72], [W * 1.15, -h + 0.03], [-W * 1.15, -h + 0.03], [-half, -h * 0.72], [-half, -h * 0.3]], w * 0.5, { back: true, c: 0.008 }), w * 0.5).translate(0, foot, 0), { slide: true, frost });
      q.add('castGrey', box(w * 1.5, 0.02, W * 2, 0.004).translate(0, foot - 0.01, 0), { frost });
      q.add('castGrey', box(w * 2, 0.035, W * 2.6, 0.006, { open: ['-y'] }).translate(0, foot - h + 0.0175, 0), { slide: true, frost: frost + 0.2 });
      for (const a of [-1, 1]) for (const c of [-1, 1]) q.add('stainless', hexBolt(0.013).rotateX(-Math.PI / 2).translate(a * w * 0.72, foot - h + 0.035, c * W * 1.12), { frost });
    }
  } else {
    const local = new THREE.Vector3(...(o.toward ?? [0, 0, -1])).applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw), k = local.z < 0 ? -1 : 1, R = o.reach;
    q.add(paint, box(0.05, 0.045, R + W, 0.005).translate(0, foot - 0.022, k * (R - W) / 2), { slide: true, frost });
    q.add(paint, box(0.09, 0.26, 0.014, 0.004).translate(0, foot - 0.09, k * (R - 0.007)), { slide: true, frost });
    q.add(paint, tube([[0, foot - 0.045, -k * W * 0.4], [0, foot - 0.2, k * (R - 0.012)]], 0.012, 6), { frost });
    if (!o.far) for (const y of [0.01, -0.19]) q.add('stainless', hexBolt(0.012).rotateY(k < 0 ? 0 : Math.PI).translate(0, foot + y, k * (R - 0.014)), { frost });
  }
  p.merge(q, ...s.at, yaw);
}

/** Spoked handwheel facing +z. */
export function handwheel(R: number, paint: Paint = 'red', frost = 0.1): Part {
  const p = new Part(), n = R > 0.2 ? 6 : 5, coat = { frost }, on = (a: number, r: number, z: number): V3 => [Math.cos(a) * r, Math.sin(a) * r, z];
  p.add(paint, tube(Array.from({ length: 33 }, (_, i) => on(i / 32 * Math.PI * 2, R, 0)), (t) => Math.max(0.009, R * 0.075) * (1 + 0.05 * Math.sin(t * Math.PI * 48)), 10), coat);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.3; p.add(paint, tube([on(a, R * 0.14, -R * 0.12), on(a, R * 0.55, -R * 0.05), on(a, R, 0)], (t) => R * (0.062 - 0.02 * t), 8), coat); }
  p.add(paint, turn([[0, -R * 0.26], [R * 0.19, -R * 0.26], [R * 0.2, -R * 0.22], [R * 0.2, -R * 0.02], [R * 0.16, R * 0.02], [0, R * 0.02]], 18).rotateX(Math.PI / 2), coat);
  p.add('stainless', hexBolt(R * 0.085).translate(0, 0, R * 0.02), {});
  return p;
}

/** Gate valve on a line: body, bonnet, yoke, stem and wheel, standing along `up`. A red wheel is one the player turns. */
export function valve(p: Part, s: Station, r: number, o: { up?: V3; paint?: Paint; wheel?: Paint; size?: number; frost?: number; tag?: string } = {}) {
  const paint = o.paint ?? 'castTeal', frost = o.frost ?? 0.15, R = o.size ?? Math.max(0.09, r * 1.5), q = new Part(), L = r * 1.5 + 0.03, coat = { slide: true as const, frost };
  // Local: pipe along x, stem along y.
  q.add(paint, turn([[r * 1.02, -L], [r * 1.25, -L * 0.6], [r * 1.42, 0], [r * 1.25, L * 0.6], [r * 1.02, L]], 24, { soft: true }).rotateZ(Math.PI / 2), coat);
  q.add(paint, turn([[r * 0.95, 0], [r * 0.88, r * 1.55], [r * 1.12, r * 1.62], [r * 1.12, r * 1.98], [r * 0.8, r * 2.05], [r * 0.55, r * 2.5], [r * 0.3, r * 2.7], [r * 0.3, r * 2.9], [0, r * 2.9]], 20), coat);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; q.add('stainless', hexBolt(Math.max(0.007, r * 0.1)).rotateX(-Math.PI / 2).translate(Math.cos(a) * r, r * 1.98, Math.sin(a) * r), { frost }); }
  const top = r * 2.9 + R * 0.5;
  for (const k of [-1, 1]) q.add(paint, tube([[k * r * 0.55, r * 2.3, 0], [k * r * 0.6, r * 2.9, 0], [k * r * 0.3, top - R * 0.12, 0]], r * 0.11, 8), { frost });
  q.add('stainless', rod(Math.max(0.006, r * 0.12), top + R * 0.35 - r * 2.7, 10).translate(0, r * 2.7, 0), {});
  q.merge(handwheel(R, o.wheel ?? 'castTeal', frost), 0, top, 0, 0, -Math.PI / 2);
  if (o.tag) q.decal({ kind: 'tag', title: o.tag }, R * 0.7, top - 0.1, r * 0.4 + 0.01, 0.3);
  const dir = new THREE.Vector3(...s.dir), z = dir.clone().cross(new THREE.Vector3(...(o.up ?? [0, 1, 0]))).normalize();
  p.mergeAt(q, new THREE.Matrix4().makeBasis(dir, z.clone().cross(dir), z).setPosition(...s.at));
  for (const k of [-1, 1]) flange(p, { at: push(s.at, s.dir, L * k), dir: s.dir }, r, { paint, frost: frost + 0.05 });
}

/** Pressure gauge on a cock standing at `at`, its face toward `out`. */
export function gauge(p: Part, at: V3, out: V3, o: { r?: number; unit?: string; max?: number; value?: number; stem?: number; frost?: number } = {}) {
  const r = o.r ?? 0.06, q = new Part(), stem = o.stem ?? 0.08, frost = o.frost ?? 0.05;
  q.add('stainless', rod(0.009, stem + r * 0.4, 8).translate(0, -stem - r * 0.9, 0), {});
  q.add('copper', turn([[0, 0], [0.016, 0], [0.016, 0.02], [0, 0.02]], 6).translate(0, -stem * 0.5 - r, 0), { frost });
  q.add('stainless', turn([[0, -0.022], [r * 0.94, -0.022], [r, -0.016], [r, 0.014], [r * 0.95, 0.02], [r * 0.89, 0.02], [r * 0.87, 0.002], [0, 0.002]], 24).rotateX(Math.PI / 2), { frost });
  q.decal({ kind: 'dial', unit: o.unit ?? 'kPa', max: o.max ?? 600, at: o.value ?? 0.04, w: r * 1.7 }, 0, 0, 0.002);
  p.merge(q, at[0], at[1] + stem + r * 0.9, at[2], Math.atan2(out[0], out[2]));
}
/** Sight glass: a lit tube between two cocks, part full. Its back is toward -z. */
export function sightGlass(p: Part, at: V3, h: number, o: { color?: number; strength?: number; fill?: number; frost?: number; yaw?: number } = {}) {
  const q = new Part(), r = 0.022, frost = o.frost ?? 0.1;
  for (const y of [0, h]) {
    q.add('copper', turn([[0, -0.03], [0.026, -0.03], [0.034, -0.02], [0.034, 0.02], [0.026, 0.03], [0, 0.03]], 8).translate(0, y, 0), { frost });
    q.add('castGrey', rod(0.014, 0.1, 8).rotateX(-Math.PI / 2).translate(0, y, 0), { frost });
  }
  q.lens(turn([[r * 0.8, 0.02], [r * 0.8, 0.02 + (h - 0.04) * (o.fill ?? 0.6)]], 12), o.color ?? 0xa8f0cc, o.strength ?? 1.4);
  q.ice(turn([[r, 0.02], [r, h - 0.02]], 14, { soft: true }), 0.35);
  for (const [x, z] of [[-1, 0.6], [1, 0.6], [0, 1.3]] as const) q.add('stainless', rod(0.004, h, 6).translate(x * 0.034, 0, z * 0.028), {});
  p.merge(q, at[0], at[1], at[2], o.yaw ?? 0);
}

/** Hose hanging between two ends, with crimped ferrules; `ribbed` for corrugated. */
export function hose(p: Part, a: V3, c: V3, r: number, o: { sag?: number; paint?: Paint; ribbed?: boolean; out?: V3; frost?: number } = {}) {
  const n = 22, sag = o.sag ?? 0.2, out = o.out ?? [0, 0, 0], paint = o.paint ?? 'rubber';
  const pts = Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, k = 4 * t * (1 - t), q = mix(a, c, t); return [q[0] + out[0] * k, q[1] - sag * k + out[1] * k, q[2] + out[2] * k]; });
  p.add(paint, tube(pts, r, 9, { swap: true }), { slide: true, frost: o.frost });
  if (o.ribbed) { const line = new Pipe(pts, r, 0.01); for (let s = 0.03; s < line.length; s += Math.max(0.022, r * 0.9)) band(p, line.station(s), r + 0.001, r * 0.35, paint, o.frost); }
  for (const [end, next] of [[a, pts[1]!], [c, pts[n - 1]!]] as const)
    p.add('stainless', lay(turn([[r * 1.02, 0], [r * 1.5, 0], [r * 1.5, r * 1.2], [r * 1.25, r * 1.5], [r * 1.25, r * 3], [r * 1.02, r * 3.1]], 6), end, next), { frost: o.frost });
}

/** Ladder tray along x with cables lying in it, and a loop or two that has come out. The origin is the tray's bed. */
export function cableTray(length: number, o: { width?: number; cables?: number; seed?: number; hang?: number; frost?: number; loops?: number } = {}): Part {
  const p = new Part(), w = o.width ?? 0.3, seed = o.seed ?? 1, frost = o.frost ?? 0.12, n = o.cables ?? 9, steps = Math.max(4, Math.ceil(length / 0.35));
  for (const s of [-1, 1]) p.add('galv', box(length, 0.06, 0.014, 0.003).translate(length / 2, 0.02, s * w / 2), { slide: true, frost });
  for (let x = 0.12; x < length; x += 0.28) p.add('galv', box(0.032, 0.014, w, 0.003).translate(x, -0.002, 0), { slide: true, frost });
  if (o.hang) for (let x = Math.min(0.4, length / 2); x < length; x += 1.8) {
    for (const s of [-1, 1]) p.add('steel', rod(0.006, o.hang, 6).translate(x, -0.03, s * (w / 2 + 0.02)), { frost });
    p.add('galv', box(0.04, 0.03, w + 0.09, 0.004).translate(x, -0.025, 0), { frost });
  }
  for (let k = 0; k < n; k++) {
    const r = pick(0.007, 0.017, seed, k), lane = (k / n - 0.5) * (w - 0.06) + 0.015, over = k % 3 === 2 ? 0.018 : 0;
    const paint: Paint = hash(seed, k, 4) < 0.18 ? 'jacketGrey' : hash(seed, k, 5) < 0.12 ? 'amber' : k % 4 ? 'rubber' : 'rubberGrey';
    p.add(paint, tube(Array.from({ length: steps + 1 }, (_, i): V3 => [length * i / steps, 0.007 + r + over + 0.004 * Math.sin(i * 1.9 + k), lane + 0.014 * Math.sin(i * 0.8 + k * 2.1)]), r, 6, { swap: true }), {});
  }
  for (let k = 0; k < (o.loops ?? Math.round(length / 2.5)); k++) {
    const x = length * pick(0.08, 0.7, seed, k, 8), L = Math.min(length - x, pick(0.5, 1.2, seed, k, 9)), drop = pick(0.1, 0.32, seed, k, 10), side = hash(seed, k) < 0.5 ? -1 : 1;
    p.add('rubber', tube(Array.from({ length: 11 }, (_, i): V3 => { const t = i / 10, q = 4 * t * (1 - t); return [x + L * t, 0.05 - (drop + 0.05) * q, side * (w / 2 + 0.02 * q + 0.014)]; }), 0.0095, 6), {});
  }
  return p;
}
