import { extract } from './extract';
// The gallery's vault: arched hull frames that fan with the bend, ceramic between them, and the hoist beam they carry.
import { Matrix4 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { quads, type Quad } from '../shared/blockout-round';
import { collidersOnly, hash, Part } from '../kit/paint';
import { hexBolt, stud } from '../kit/panels';
import { box, Faces, plate, rib, rod, tube, turn, type V2 } from '../kit/shape';
import { angles, gallery, ingot, trench, type Point } from './layout';

const { PI, cos, sin, hypot, atan2, max, min, round, abs } = Math;
const SPRING = 9.45, DEEP = 0.56, POST = 0.6, CENTRE: Point = [-43, -50.6];
/** The hoist beam: the radius it follows, the middle of its web, and its height. */
export const BEAM = { r: 69, y: 10.7, tall: 0.62 } as const;

/** One arch, from the inner wall's post to the outer wall's. `at(t, drop)` runs over it, 0 to 1 by angle, `drop` in from the skin. */
interface Arch { from: Point; to: Point; w: number; rise: number; at: (t: number, drop?: number) => V3 }
function arch(inner: Point, outer: Point, inset = POST): Arch {
  const l = hypot(outer[0] - inner[0], outer[1] - inner[1]), ux = (outer[0] - inner[0]) / l, uz = (outer[1] - inner[1]) / l, w = l - 2 * inset, rise = min(4.1, 0.24 * w);
  const from: Point = [inner[0] + ux * inset, inner[1] + uz * inset];
  return { from, to: [outer[0] - ux * inset, outer[1] - uz * inset], w, rise, at: (t, drop = 0) => {
    const a = PI * (1 - t), s = w / 2 + (w / 2 - drop) * cos(a);
    return [from[0] + ux * s, SPRING + (rise - drop) * sin(a), from[1] + uz * s];
  } };
}
/** The outer wall has a post at every corner of the bend, the inner one every 4 m. Lines through the bend's centre meet both. */
const posts = angles(-27, 24).map((a) => ingot(a, 78.6));
const inner: Point[] = [[-74.6, 10.6], [-69, 10.6], [-64.1, 10.6], [-59.3, 9.3], ...[-56, -52, -48, -44, -40, -36, -32, -28, -24, -16].map((x): Point => [x, 8])];
export const arches: Arch[] = [...posts.map((outer, k) => arch(inner[k], outer)), arch([-7.6, 8], [-3.4, 16.26], 0.35)];
/** Where the beam passes under an arch: how far along it, and the skin's height there. */
function crossing({ at }: Arch) {
  let best = 0.5, near = 9;
  for (let t = 0.2; t < 0.85; t += 0.002) { const [x, , z] = at(t), d = abs(hypot(x - CENTRE[0], z - CENTRE[1]) - BEAM.r); if (d < near) { near = d; best = t; } }
  return { t: best, off: near };
}
const mix = (a: V3, c: V3, k: number): V3 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k];
/** A square bar between two points, its height kept upright. */
export function strut(a: V3, c: V3, tall: number, wide: number, bevel = 0) {
  const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], flat = hypot(dx, dz);
  return box(hypot(flat, dy), tall, wide, bevel).rotateZ(atan2(dy, flat)).rotateY(-atan2(dz, dx)).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
}

export function galleryRoof(b: LevelBuilder) {
  const N = 16, p = new Part(), skin = new Faces(), solid: Quad[] = [];
  // Ceramic between the frames, block by block. The rack lamps catch its shoulders; it goes dark over the crown.
  for (let k = 1; k < arches.length; k++) {
    const a = arches[k - 1], c = arches[k];
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N, rows = 4, tone = (t: number) => 0.9 - 0.5 * sin(PI * t);
      solid.push([c.at(t0), c.at(t1), a.at(t1), a.at(t0)]);
      for (let j = 0; j < rows; j++) {
        const [p0, p1, q1, q0] = [mix(a.at(t0), c.at(t0), j / rows), mix(a.at(t1), c.at(t1), j / rows), mix(a.at(t1), c.at(t1), (j + 1) / rows), mix(a.at(t0), c.at(t0), (j + 1) / rows)];
        const lot = 0.93 + 0.14 * hash(k, i, j), u = 1.2 * Math.floor(90 * hash(i, j, k)), v = 1.2 * Math.floor(90 * hash(j, k, i));
        skin.flat(q0, q1, p1, p0, [[u, v], [u + 1.2, v], [u + 1.2, v + 1.2], [u, v + 1.2]], [tone(t0) * lot, tone(t1) * lot, tone(t1) * lot, tone(t0) * lot]);
      }
    }
  }
  p.add('hallCeramic', skin.build());
  // Shots and thrown things stop at the vault, not at the flat roof that used to show.
  collidersOnly(b, () => blockMesh(b, 'ceiling', quads(solid)));
  arches.forEach((one, k) => p.merge(frame(one, k), 0, 0, 0));
  // Purlins tie frame to frame, and the wall plates carry every shoe between the posts.
  for (let k = 1; k < arches.length; k++) {
    const a = arches[k - 1], c = arches[k];
    for (const t of [0.21, 0.4, 0.6, 0.79]) p.add('hullBlack', strut(a.at(t, 0.16), c.at(t, 0.16), 0.28, 0.13), { shade: 1.25, wear: 0.5 });
    for (const t of [0, 1]) {
      const [u, v] = [a.at(t, t ? 0.02 : 0.02), c.at(t, 0.02)];
      p.add('hullBlack', strut([u[0], SPRING - 0.2, u[2]], [v[0], SPRING - 0.2, v[2]], 0.36, 0.2, 0.01), { shade: 1.15, wear: 0.8 });
      for (const y of [-0.02, -0.38]) p.add('railSteel', strut([u[0], SPRING + y, u[2]], [v[0], SPRING + y, v[2]], 0.045, 0.34, 0.006), { shade: 0.62, wear: 0.7 });
    }
  }
  ends(p);
  services(b, p);
  beam(p);
  const [hx, hy, hz, turned] = hang(-9.4), size = new Matrix4().makeScale(1.5, 1.5, 1.5).setPosition(0, 0.155, 0);
  p.mergeAt(hoist(), new Matrix4().makeRotationY(turned).setPosition(hx, hy, hz).multiply(size));
  // The parking lamp: a rigger hooks on here, so the hoist has a light of its own on the frame beside it.
  const [lx, lz] = ingot(-6.9, 71.3), shade = new Part();
  shade.add('hullBlack', turn([[0.27, 0], [0.285, 0], [0.12, 0.15], [0.08, 0.24], [0, 0.24]], 22), { shade: 1.6, wear: 1 });
  shade.add('hullBlack', rod(0.022, 1.45, 8).translate(0, 0.2, 0), { shade: 1.4 });
  shade.lens(turn([[0, -0.03], [0.1, 0], [0.12, 0.05], [0, 0.06]], 18), 0xffe9cc, 2.6);
  p.merge(shade, lx, 10.75, lz, 0);
  p.lamp(lx, 10.2, lz, 0xffe6c8, 70, 9);
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

/** Web with bored holes, two flanges, stiffeners, bolted splices, and a cast shoe at each foot. Drawn flat, then stood in its plane. */
function frame({ from, to, w, rise }: Arch, k: number) {
  const q = new Part(), yaw = -atan2(to[1] - from[1], to[0] - from[0]), on = (t: number, d: number): V2 => { const a = PI * (1 - t); return [w / 2 + (w / 2 - d) * cos(a), SPRING + (rise - d) * sin(a)]; };
  const curve = (d: number, n = 26) => Array.from({ length: n + 1 }, (_, i) => on(i / n, d)), n = max(6, round(w / 0.98)), holes: V2[][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; if (abs(t - 0.5) < 0.03 || t < 0.05 || t > 0.95) continue;
    const [x, y] = on(t, DEEP / 2 + 0.01); holes.push(Array.from({ length: 12 }, (_, j): V2 => [x + 0.16 * cos((j * PI) / 6), y + 0.16 * sin((j * PI) / 6)]));
  }
  q.add('hullBlack', plate([...curve(0.03), ...curve(DEEP).reverse()], 0.05, { holes, back: true, c: 0 }).translate(0, 0, 0.025), { shade: 2.6, wear: 0.4 });
  const flange = (d: number, wide: number, thick: number, shade: number, paint: 'hullBlack' | 'railSteel' = 'hullBlack') => q.add(paint, rib(curve(d), [[-wide, -thick], [wide, -thick], [wide, 0], [-wide, 0]]).rotateY(PI / 2), { shade, wear: 1 });
  flange(0.03, 0.13, 0.04, 1.2); flange(DEEP, 0.2, 0.055, 0.5, 'railSteel');
  // Gusset stiffeners between every third pair of holes, on both faces.
  for (let i = 3; i < n; i += 3) {
    const t = i / n, [x, y] = on(t, DEEP / 2 + 0.01), [u, v] = on(t + 0.01, DEEP / 2 + 0.01), a = atan2(v - y, u - x);
    q.add('hullBlack', box(0.03, DEEP - 0.09, 0.24, 0).rotateZ(a).translate(x, y, 0), { shade: 1.5 });
  }
  for (const t of [0.2, 0.5, 0.8]) {
    const [x, y] = on(t, DEEP / 2 + 0.01), [u, v] = on(t + 0.01, DEEP / 2 + 0.01), a = atan2(v - y, u - x), [fx, fy] = on(t, DEEP + 0.058);
    for (const s of [-1, 1]) {
      q.add('railSteel', box(0.52, DEEP - 0.1, 0.022, 0.004).rotateZ(a).translate(x, y, s * 0.037), { shade: 0.62, wear: 0.9 });
      for (const dx of [-0.2, -0.08, 0.08, 0.2]) for (const dy of [-0.11, 0.11]) q.add('steel', hexBolt(0.02).rotateY(s < 0 ? PI : 0).translate(dx, dy, s * 0.049).rotateZ(a).translate(x, y, 0), { shade: 0.85 });
    }
    q.add('railSteel', box(0.62, 0.022, 0.27, 0.004).rotateZ(a).translate(fx, fy, 0), { shade: 0.66, wear: 0.9 });
    for (const dx of [-0.23, -0.08, 0.08, 0.23]) for (const dz of [-0.09, 0.09]) q.add('steel', stud(0.021).rotateX(PI / 2).translate(dx, -0.011, dz).rotateZ(a).translate(fx, fy, 0), { shade: 0.9 });
  }
  for (const s of [0, 1]) {
    const x = s ? w : 0, d = s ? -1 : 1;
    q.add('castGrey', box(0.62, 0.14, 0.46, 0.03).translate(x + d * 0.2, SPRING + 0.07, 0), { shade: 0.55, wear: 1 });
    for (const z of [-0.12, 0.12]) q.add('castGrey', plate(s ? [[x, SPRING + 0.1], [x - 0.5, SPRING + 0.1], [x - 0.44, SPRING + 0.2], [x, SPRING + 0.62]] : [[0, SPRING + 0.62], [0.44, SPRING + 0.2], [0.5, SPRING + 0.1], [0, SPRING + 0.1]], 0.05, { back: true, c: 0.004 }).translate(0, 0, z + 0.025), { shade: 0.6, wear: 1 });
    for (const dx of [0.02, 0.42]) for (const z of [-0.18, 0.18]) q.add('cutSteel', turn([[0.034, 0], [0.034, 0.03], [0.02, 0.034], [0.02, 0.075], [0, 0.078]], 8).translate(x + d * dx, SPRING + 0.14, z), { shade: 0.8 });
    // The post goes on down the wall under it: a bracket carries the shoe over to the post's face.
    q.add('hullBlack', plate(s ? [[x + 0.02, SPRING - 0.4], [x - 0.46, SPRING - 0.4], [x + 0.02, SPRING - 1.15]] : [[-0.02, SPRING - 1.15], [0.46, SPRING - 0.4], [-0.02, SPRING - 0.4]], 0.06, { back: true, c: 0.004 }).translate(0, 0, 0.03), { shade: 1.3, wear: 0.8 });
  }
  const { t, off } = crossing({ from, to, w, rise, at: arches[k].at });
  if (off < 0.1 && abs(bearing(arches[k].at(t))) < 17.5) {
    // Two forged straps over the lower flange, a tie down each side, and the saddle bolted to the beam's top.
    const [x, y] = on(t, DEEP), top = BEAM.y + BEAM.tall / 2;
    for (const dx of [-0.17, 0.17]) {
      q.add('castGrey', box(0.1, 0.17, 0.42, 0.02).translate(x + dx, y - 0.02, 0), { shade: 0.6, wear: 1 });
      for (const z of [-0.13, 0.13]) { q.add('railSteel', rod(0.026, y - top + 0.03, 10).translate(x + dx, top - 0.02, z), { shade: 0.8 }); for (const h of [top + 0.05, y - 0.15]) q.add('steel', rod(0.05, 0.05, 6).translate(x + dx, h, z), { shade: 0.75 }); }
    }
    q.add('foundryOrange', box(0.56, 0.05, 0.4, 0.008).translate(x, top + 0.028, 0), { wear: 1, shade: 0.8 });
  }
  const out = new Part(); out.merge(q, from[0], 0, from[1], yaw); return out;
}
const bearing = ([x, , z]: V3) => (atan2(x - CENTRE[0], z - CENTRE[1]) * 180) / PI;

/** Past the last frames the vault is closed by a plate, and a flat soffit runs on to the end wall. */
function ends(p: Part) {
  for (const [k, corner] of [[0, [[-76, 10.6], [-79, 13], posts[0]]], [arches.length - 1, [[-3, 8], [-3, 16]]]] as [number, Point[]][]) {
    const one = arches[k], { from, to, w, rise } = one, yaw = -atan2(to[1] - from[1], to[0] - from[0]), q = new Part(), n = 22, rim = Array.from({ length: n + 1 }, (_, i): V2 => { const a = PI * (1 - i / n); return [w / 2 + (w / 2) * cos(a), SPRING + rise * sin(a)]; });
    const side = k ? -1 : 1;
    q.add('hullBlack', plate([[0, SPRING - 0.05], [w, SPRING - 0.05], ...rim.reverse()], 0.04, { back: true, c: 0 }).translate(0, 0, side * 0.24 + 0.02), { shade: 1.2, wear: 0.3 });
    // Louvres where the old extract came through.
    for (let i = 0; i < 7; i++) q.add('railSteel', box(1.9, 0.055, 0.14, 0.004).rotateX(-side * 0.6).translate(w / 2, SPRING + 0.32 + i * 0.13, side * 0.15), { shade: 0.45 });
    for (const y of [0.22, 1.25]) q.add('hullBlack', box(2.1, 0.09, 0.16, 0.006).translate(w / 2, SPRING + y, side * 0.15), { shade: 1.6, wear: 1 });
    for (const x of [-1.02, 1.02]) q.add('hullBlack', box(0.09, 1.12, 0.16, 0.006).translate(w / 2 + x, SPRING + 0.735, side * 0.15), { shade: 1.6, wear: 1 });
    p.merge(q, from[0], 0, from[1], yaw);
    const ground: V2[] = [inner[k] && !k ? [-74.6, 10.6] : [-7.6, 8], ...corner, k ? [-3.4, 16.26] : posts[0]].map(([x, z]): V2 => [x, z]);
    p.add('hullBlack', plate(ground, 0.05, { back: true, c: 0 }).rotateX(PI / 2).translate(0, SPRING + 0.02, 0), { shade: 1, wear: 0 });
  }
}

/** The extract main in jointed lengths on hangers over the racks, conduits over the inner aisle. */
function services(b: LevelBuilder, p: Part) {
  const run = (t: number, drop: number, from = 1, to = arches.length - 2) => arches.slice(from, to + 1).map((a) => a.at(t, drop));
  const duct = run(0.8, 0.95), r = 0.33;
  for (const [id, a, r] of [['racks', 10, 74.2], ['trench', -4, 70.5]] as const) {
    const [x, z] = ingot(a, r);
    const feed = duct.reduce((best, point) => abs(point[0] - x) < abs(best[0] - x) ? point : best);
    extract(b, 'gallery', id, [x, 9.7, z], feed);
  }
  p.add('galv', tube(duct, r, 18), { shade: 0.55, wear: 0.5 });
  for (let i = 0; i < duct.length; i++) {
    const a = duct[max(0, i - 1)], c = duct[min(duct.length - 1, i + 1)], yaw = -atan2(c[2] - a[2], c[0] - a[0]);
    const hoop = (at: V3, wide: number, lift: number, shade: number) => p.add('railSteel', turn([[r, -wide], [r + lift, -wide], [r + lift, wide], [r, wide], [r, -wide]], 20).rotateZ(PI / 2).rotateY(yaw).translate(...at), { shade, wear: 0.8 });
    hoop(duct[i], 0.035, 0.045, 0.6);
    for (const s of [-1, 1]) p.add('railSteel', box(0.05, 0.66, 0.012, 0).rotateY(yaw).translate(duct[i][0] - s * (r + 0.02) * sin(yaw), duct[i][1] + 0.33, duct[i][2] - s * (r + 0.02) * cos(yaw)), { shade: 0.6 });
    const next = duct[i + 1]; if (next) for (const k of [1 / 3, 2 / 3]) hoop(mix(duct[i], next, k), 0.02, 0.028, 0.8);
  }
  for (const [k, back] of [[0, 1], [duct.length - 1, -1]] as const) { const a = duct[k], c = duct[k + back], l = hypot(c[0] - a[0], c[2] - a[2]), out: V3 = [(a[0] - c[0]) / l, 0, (a[2] - c[2]) / l]; p.add('galv', tube([a, [a[0] + out[0] * 0.5, a[1] + 0.05, a[2] + out[2] * 0.5], [a[0] + out[0] * 0.9, a[1] + 0.5, a[2] + out[2] * 0.9], [a[0] + out[0], a[1] + 1.5, a[2] + out[2]]], r, 18), { shade: 0.5, wear: 0.5 }); }
  for (const [t, size, paint, shade] of [[0.15, 0.05, 'steelDark', 1.3], [0.168, 0.036, 'copper', 0.5], [0.183, 0.03, 'rustChip', 0.8], [0.196, 0.03, 'steelDark', 1]] as const) p.add(paint, tube(run(t, DEEP + 0.13, 0, arches.length - 1), size, 9), { shade, wear: 0 });
  for (const a of arches) { const [u, v] = [a.at(0.14, DEEP + 0.07), a.at(0.205, DEEP + 0.07)]; p.add('railSteel', strut(u, v, 0.03, 0.06, 0.003), { shade: 0.7 }); }
}

/** A riveted girder on the bend's own curve: web, angles, flanges, a stiffener at each joint and a buffer at both ends. */
function beam(p: Part) {
  const line = trench.map((_, i) => ingot(-17.3 + (34.6 * i) / (trench.length - 1), BEAM.r)), h = BEAM.tall / 2;
  // Swept lying on its side: the section's x is its height.
  const sweep = (paint: 'foundryOrange' | 'cutSteel', section: V2[], shade: number, wear = 1) => p.add(paint, rib(line.map(([x, z]): V2 => [z, -x]), section).rotateZ(PI / 2).translate(0, BEAM.y, 0), { shade, wear });
  const slab = (y0: number, y1: number, w: number): V2[] => [[y0, -w], [y1, -w], [y1, w], [y0, w]];
  sweep('foundryOrange', slab(-h + 0.02, h - 0.02, 0.014), 0.8, 0.5);
  sweep('foundryOrange', slab(h - 0.035, h, 0.15), 0.85); sweep('foundryOrange', slab(-h, -h + 0.035, 0.17), 0.95);
  for (const y of [-h + 0.035, h - 0.115]) sweep('foundryOrange', slab(y, y + 0.08, 0.034), 0.75);
  for (const s of [-1, 1]) sweep('cutSteel', [[-h + 0.036, s * 0.14 - 0.022], [-h + 0.04, s * 0.14 - 0.022], [-h + 0.04, s * 0.14 + 0.022], [-h + 0.036, s * 0.14 + 0.022]], 0.6, 0.3);
  line.forEach(([x, z], i) => {
    const yaw = -bearingYaw(i, line), q = new Part();
    if (i % 3 === 1) for (const s of [-1, 1]) q.add('foundryOrange', box(0.03, BEAM.tall - 0.08, 0.12, 0.003).translate(0, 0, s * 0.075), { shade: 0.8, wear: 1 });
    for (const s of [-1, 1]) for (const y of [-h + 0.076, h - 0.076]) for (const dx of [-0.42, -0.14, 0.14, 0.42]) q.add('foundryOrange', stud(0.017).rotateY(s < 0 ? PI : 0).translate(dx, y, s * 0.034), { shade: 0.95, wear: 1 });
    if (!i || i === line.length - 1) { const d = i ? 1 : -1; q.add('hullBlack', box(0.05, 0.86, 0.44, 0.01).translate(d * 0.05, -0.12, 0), { shade: 1.4, wear: 1 }); q.add('rubber', rod(0.09, 0.16, 16).rotateZ((d * PI) / 2).translate(0.02 * d, -h - 0.17, 0), { shade: 1.3 }); }
    p.merge(q, x, BEAM.y, z, yaw);
  });
}
const bearingYaw = (i: number, line: Point[]) => { const a = line[max(0, i - 1)], c = line[min(line.length - 1, i + 1)]; return atan2(c[1] - a[1], c[0] - a[0]); };
/** A place on the beam, by its angle round the bend, for `merge`. */
function hang(a: number): [number, number, number, number] { const [x, z] = ingot(a, BEAM.r); return [x, BEAM.y, z, (a * PI) / 180]; }

/** Eight-tonne chain hoist, parked. Origin at the middle of the beam's web, the beam along x. */
function hoist() {
  const p = new Part(), h = BEAM.tall / 2, low = -h - 0.52, fall = -2.9;
  for (const s of [-1, 1]) {
    // Side plate, its spreader bolts, and two flanged wheels riding the lower flange.
    p.add('foundryOrange', plate([[-0.52, -h - 0.3], [0.52, -h - 0.3], [0.52, -h + 0.13], [0.4, -h + 0.25], [-0.4, -h + 0.25], [-0.52, -h + 0.13]], 0.03, { back: true, c: 0.005 }).translate(0, 0, s * 0.25 + 0.015), { wear: 1 });
    for (const x of [-0.31, 0.31]) {
      p.add('cutSteel', turn([[0, 0], [0.11, 0], [0.115, 0.055], [0.142, 0.058], [0.142, 0.08], [0, 0.08]], 22).rotateX((s * PI) / 2).translate(x, -h + 0.15, s * 0.145), { shade: 0.6, wear: 1 });
      p.add('castGrey', rod(0.066, 0.045, 16).rotateX((s * PI) / 2).translate(x, -h + 0.15, s * 0.262), { shade: 0.6, wear: 1 });
      p.add('steel', hexBolt(0.032).rotateY(s < 0 ? PI : 0).translate(x, -h + 0.15, s * 0.306), { shade: 0.8 });
    }
    for (const x of [-0.42, 0, 0.42]) p.add('steel', hexBolt(0.026).rotateY(s < 0 ? PI : 0).translate(x, -h - 0.2, s * 0.267), { shade: 0.8 });
  }
  for (const x of [-0.42, 0, 0.42]) p.add('railSteel', rod(0.024, 0.52, 10).rotateX(PI / 2).translate(x, -h - 0.2, -0.26), { shade: 0.7 });
  // Drive to one side, balance to the other.
  p.add('foundryOrange', box(0.36, 0.34, 0.24, 0.05).translate(0.31, -h + 0.08, 0.42), { wear: 1, shade: 0.9 });
  // Body: chain wheel housing in the middle, finned motor one end, worm box the other.
  p.add('foundryOrange', box(0.62, 0.62, 0.52, 0.09).translate(0, low - 0.1, 0), { wear: 1 });
  p.add('castGrey', box(0.68, 0.06, 0.58, 0.02).translate(0, low - 0.1, 0), { shade: 0.6, wear: 1 });
  p.add('hullBlack', rod(0.2, 0.56, 24).rotateZ(-PI / 2).translate(0.3, low - 0.1, 0), { shade: 1.6, wear: 0.8 });
  for (let i = 0; i < 9; i++) p.add('foundryOrange', turn([[0.2, 0], [0.262, 0], [0.262, 0.016], [0.2, 0.016]], 24).rotateZ(-PI / 2).translate(0.35 + i * 0.05, low - 0.1, 0), { shade: 0.85, wear: 1 });
  p.add('foundryOrange', turn([[0, 0], [0.265, 0], [0.265, 0.13], [0.2, 0.2], [0, 0.2]], 24).rotateZ(-PI / 2).translate(0.83, low - 0.1, 0), { shade: 0.95, wear: 1 });
  p.add('foundryOrange', turn([[0, 0], [0.3, 0], [0.3, 0.2], [0.24, 0.27], [0, 0.29]], 26).rotateZ(PI / 2).translate(-0.3, low - 0.1, 0), { wear: 1 });
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + 0.2; p.add('steel', hexBolt(0.02).rotateY(-PI / 2).translate(-0.505, low - 0.1 + 0.262 * sin(a), 0.262 * cos(a)), { shade: 0.8 }); }
  p.add('castGrey', rod(0.1, 0.1, 18).rotateZ(PI / 2).translate(-0.57, low - 0.1, 0), { shade: 0.65, wear: 1 });
  p.add('hullBlack', box(0.3, 0.4, 0.2, 0.02).translate(-0.05, low + 0.02, 0.36), { shade: 1.5, wear: 0.9 });
  for (const s of [-1, 1]) { p.decal({ kind: 'stencil', text: '8 T', size: 0.26, color: 0x17130f, worn: 0.35 }, 0, low - 0.2, s * 0.262, s < 0 ? PI : 0); p.decal({ kind: 'plate', title: 'HX  HOIST', lines: ['SWL 8 T'], w: 0.24, h: 0.11 }, 0.0, low + 0.07, s < 0 ? -0.262 : 0.463, s < 0 ? PI : 0); }
  // Slack side of the chain goes into a canvas bag.
  p.add('rubber', turn([[0, 0], [0.13, 0.02], [0.19, 0.13], [0.2, 0.34], [0.165, 0.56], [0.15, 0.58], [0.14, 0.56], [0, 0.44]], 18).scale(1, 1, 0.8).translate(-0.3, low - 1.06, -0.13), { shade: 2.1 });
  p.add('steel', turn([[0.155, 0], [0.17, 0], [0.17, 0.03], [0.155, 0.03], [0.155, 0]], 18).scale(1, 1, 0.8).translate(-0.3, low - 0.5, -0.13), { shade: 0.7 });
  // Two falls of chain to the bottom block, then the hook and its sprung latch.
  const link = (x: number, y: number, on: boolean) => { const r = 0.034, l = 0.05, ring: V3[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 2 * PI; return [r * cos(a), l * sin(a) + (sin(a) > 0.01 ? 0.016 : sin(a) < -0.01 ? -0.016 : 0), 0]; }); p.add('cutSteel', tube(ring, 0.0125, 5).rotateY(on ? PI / 4 : -PI / 4).translate(x, y, 0), { shade: 0.55, wear: 0.6 }); };
  for (const x of [-0.12, 0.12]) for (let y = low - 0.42, i = 0; y > fall + 0.3; y -= 0.098, i++) link(x, y, i % 2 === 0);
  for (const s of [-1, 1]) p.add('foundryOrange', turn([[0, 0], [0.23, 0], [0.25, 0.02], [0.25, 0.05], [0.2, 0.09], [0, 0.1]], 26).rotateX((s * PI) / 2).translate(0, fall + 0.1, s * 0.05), { wear: 1 });
  p.add('hullBlack', rod(0.2, 0.1, 22).rotateX(PI / 2).translate(0, fall + 0.1, -0.05), { shade: 1.4 });
  for (const s of [-1, 1]) { p.add('steel', hexBolt(0.05).rotateY(s < 0 ? PI : 0).translate(0, fall + 0.1, s * 0.15), { shade: 0.8 }); p.decal({ kind: 'hazard', w: 0.3, h: 0.07 }, 0, fall + 0.24, s * 0.128, s < 0 ? PI : 0); }
  p.add('castGrey', turn([[0, 0], [0.075, 0], [0.09, 0.05], [0.09, 0.16], [0, 0.18]], 18).translate(0, fall - 0.28, 0), { shade: 0.6, wear: 1 });
  p.add('cutSteel', tube([[0, fall - 0.24, 0], [0, fall - 0.4, 0], [-0.12, fall - 0.5, 0], [-0.2, fall - 0.64, 0], [-0.17, fall - 0.8, 0], [-0.02, fall - 0.89, 0], [0.13, fall - 0.83, 0], [0.19, fall - 0.7, 0], [0.18, fall - 0.6, 0]], (t) => 0.05 + 0.026 * sin(PI * min(1, t * 1.15)) - 0.03 * max(0, t - 0.8) * 5, 14), { shade: 0.62, wear: 1 });
  p.add('railSteel', strut([-0.02, fall - 0.43, 0], [0.175, fall - 0.62, 0], 0.02, 0.05, 0.004), { shade: 0.9 });
  // The pendant is tied up out of the way, its cable in one slack loop.
  p.add('rubber', tube([[-0.05, low - 0.16, 0.44], [-0.1, low - 0.9, 0.5], [0.1, low - 1.5, 0.52], [0.42, low - 1.2, 0.5], [0.5, low - 0.55, 0.46]], 0.018, 8), { shade: 1.4 });
  p.add('foundryAmber', box(0.09, 0.3, 0.08, 0.02).translate(0.5, low - 0.5, 0.46), { shade: 0.8, wear: 1 });
  for (const [y, paint] of [[0.09, 'red'], [0, 'black'], [-0.08, 'black']] as const) p.add(paint, rod(0.018, 0.014, 12).rotateX(PI / 2).translate(0.5, low - 0.5 + y, 0.5));
  return p;
}
