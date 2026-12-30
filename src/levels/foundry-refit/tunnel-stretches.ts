// The way out for a finished satellite, in four stretches: blown clean in the dust lock, weighed in the bay, pulled past
// the tugs' charging row and the pipe gallery, and winched up the ramp to the casting floor.
import { BoxGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { fringe, glaze, puddle, rime, skirt } from '../kit/ice';
import { collidersOnly, hash, Part, pick, type Paint } from '../kit/paint';
import { cableTray, gauge } from '../kit/pipes';
import { ball, box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { loading, tunnel, type Rib } from './layout';

const { PI, sin, cos, atan2, hypot } = Math;
export type Stretch = 'lock' | 'bay' | 'charge' | 'pipes' | 'climb';
/** What the stretch that ends at rib `i` is. */
export const stretchOf = (i: number): Stretch => i < loading.first ? 'lock' : i <= loading.last + 1 ? 'bay' : i <= 23 ? 'charge' : i <= 29 ? 'pipes' : 'climb';
/** Roof, left wall and right wall of each. */
export const LINING: Record<Stretch, [Paint, Paint, Paint]> = {
  lock: ['pearlCool', 'pearl', 'pearl'], bay: ['hullBlack', 'hallCeramic', 'steel'], charge: ['charcoal', 'coldSageDeep', 'hallCeramic'],
  pipes: ['hullBlack', 'hallScorched', 'steel'], climb: ['hullBlack', 'dispatchSteel', 'hallScorched'],
};
const point = (r: Rib, t: number, h: number): V3 => [r.left[0] + (r.right[0] - r.left[0]) * t, r.y + h, r.left[1] + (r.right[1] - r.left[1]) * t];
const mix = (a: V3, c: V3, t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const bar = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, c = 0.006, shade = 1) => q.add(m, box(w, h, d, c).translate(x, y, z), { wear: 1.4, shade });

/** A wall panel's middle between ribs i-1 and i: x along the wall, z into the tunnel, y from the floor there. */
function panel(i: number, side: 0 | 1) {
  const a = tunnel[i - 1]!, r = tunnel[i]!, u = point(a, side, 0), v = point(r, side, 0), o = mix(point(a, 1 - side, 0), point(r, 1 - side, 0), 0.5), at = mix(u, v, 0.5);
  let nx = v[2] - u[2], nz = -(v[0] - u[0]);
  if (nx * (o[0] - at[0]) + nz * (o[2] - at[2]) < 0) { nx = -nx; nz = -nz; }
  return { at, yaw: atan2(nx, nz), long: hypot(v[0] - u[0], v[2] - u[2]) };
}

export function tunnelStretches(b: LevelBuilder, p: Part) {
  const on = (i: number, side: 0 | 1, q: Part, solid?: [number, number, number]) => {
    const { at, yaw } = panel(i, side);
    p.merge(q, ...at, yaw);
    if (solid) collidersOnly(b, () => blockMesh(b, 'cover', new BoxGeometry(solid[0], solid[1], solid[2]).translate(0, solid[1] / 2, solid[2] / 2).rotateY(yaw).translate(...at)));
  };
  dustLock(b, p, on); charging(b, p, on); pipeGallery(b, p, on); climb(b, p, on);
}
type On = (i: number, side: 0 | 1, q: Part, solid?: [number, number, number]) => void;
const ribYaw = (r: Rib) => -atan2(r.right[1] - r.left[1], r.right[0] - r.left[0]);
const width = (r: Rib) => hypot(r.right[0] - r.left[0], r.right[1] - r.left[1]);

/** White hoops with nozzles all the way round: the last of the dust came off here. */
function dustLock(b: LevelBuilder, p: Part, on: On) {
  for (let i = 1; i <= 6; i++) {
    const r = tunnel[i]!, d = width(r) / 2, q = new Part();
    const hoop = (inset: number): V3[] => { const w = d - inset, h = 3.86 - inset, c = 0.7, out: V3[] = [[-w, 0, 0], [-w, h - c, 0]]; for (let k = 1; k <= 6; k++) { const a = (k / 6) * (PI / 2); out.push([-w + c - c * cos(a), h - c + c * sin(a), 0]); } for (let k = 0; k <= 6; k++) { const a = (k / 6) * (PI / 2); out.push([w - c + c * sin(a), h - c + c * cos(a), 0]); } out.push([w, 0, 0]); return out; };
    q.add('pearlWarm', tube(hoop(0.11), 0.115, 12), { shade: 0.9, wear: 0.8 });
    // Light in the back of every hoop: it falls on the next panel, not in your eyes.
    for (const s of [-1, 1]) q.lens(tube(hoop(0.045).slice(1, -1).map(([x, y]): V3 => [x, y, s * 0.1]), 0.018, 6), 0xdcebff, i % 2 ? 1.5 : 1.15);
    for (const s of [-1, 1]) {
      for (const y of [0.55, 1.15, 1.75, 2.35, 2.95]) { q.add('stainless', turn([[0.034, 0], [0.034, 0.03], [0.012, 0.075], [0.007, 0.075]], 12).rotateZ(s * PI / 2).rotateY(s * 0.3).translate(s * (d - 0.22), y, 0), { shade: 0.9 }); }
      q.add('rubberGrey', box(0.3, 0.12, 0.34, 0.03).translate(s * (d - 0.12), 0.06, 0));
    }
    for (const x of [-1, -0.33, 0.33, 1]) q.add('stainless', turn([[0.034, 0], [0.034, 0.03], [0.012, 0.075], [0.007, 0.075]], 12).rotateX(PI).translate(x, 3.64, 0), { shade: 0.9 });
    p.merge(q, ...point(r, 0.5, 0), ribYaw(r));
  }
  for (const [i, power] of [[2, 15], [5, 17]] as const) b.lamp(point(tunnel[i]!, 0.5, 2.9), 0xe6f0ff, power, 8);
  // Blue rubbing strips at the height of a trolley, both sides, and grilles that drew the dust away.
  for (let i = 2; i <= 6; i++) for (const s of [0, 1] as const) {
    const { long } = panel(i, s), q = new Part();
    bar(q, 'pvcBlue', 0, 0.86, 0.03, long - 0.26, 0.15, 0.05, 0.012, 0.85);
    // Panel joints, each under a pressed bead, with quarter-turn fasteners.
    for (const y of [1.98, 3.02]) { bar(q, 'steelDark', 0, y, 0.002, long - 0.2, 0.012, 0.008, 0); for (let k = 0; k < 4; k++) for (const e of [-0.07, 0.07]) q.add('stainless', rod(0.013, 0.008, 10).rotateX(PI / 2).translate((k - 1.5) * long * 0.23, y + e, 0.002)); }
    if (long > 1.7) bar(q, 'steelDark', long * 0.16 * (s ? 1 : -1), 2.0, 0.002, 0.012, 3.6, 0.008, 0);
    if (i % 2 === s) { bar(q, 'stainless', 0, 0.36, 0.02, long * 0.6, 0.42, 0.03, 0.006, 0.7); for (let k = 0; k < 6; k++) bar(q, 'black', 0, 0.21 + k * 0.06, 0.036, long * 0.55, 0.026, 0.006, 0); }
    if (i === 3 && s === 1) {
      // Film and foil on spindles, the end of the foil hanging where it was cut.
      bar(q, 'pearlCool', 0, 1.62, 0.04, 1.3, 0.9, 0.05, 0.01, 0.8);
      for (const [y, m, R] of [[1.85, 'goldDull', 0.13], [1.42, 'linen', 0.16]] as const) {
        q.add(m, rod(R, 1.02, 26).rotateZ(PI / 2).translate(0.51, y, 0.21), { shade: 0.9 }); q.add('stainless', rod(0.022, 1.24, 10).rotateZ(PI / 2).translate(0.62, y, 0.21));
        for (const e of [-1, 1]) bar(q, 'steel', e * 0.6, y, 0.13, 0.03, 0.06, 0.2);
        q.add(m, box(1.0, 0.36, 0.004, 0).rotateX(0.05).translate(0, y - 0.16, 0.21 + R), { shade: 0.95 });
      }
    }
    if (i === 5 && s === 0) {
      // Smocks on pegs and a bin of overshoes.
      bar(q, 'stainless', 0, 1.95, 0.04, 1.3, 0.07, 0.03);
      for (let k = 0; k < 4; k++) { const x = -0.48 + k * 0.32; q.add('stainless', rod(0.01, 0.1, 8).rotateX(PI / 2).translate(x, 1.95, 0.05));
        if (k === 2) continue;
        q.add('linen', plate([[-0.06, 0], [0.06, 0], [0.15, -0.1], [0.17, -0.75], [0.12, -0.98], [-0.13, -0.96], [-0.17, -0.7], [-0.15, -0.1]], 0.09, { back: true, c: 0.03 }).rotateZ(pick(-0.04, 0.04, k)).translate(x, 1.93, 0.17), { shade: pick(0.72, 0.9, k) }); }
      bar(q, 'pearlCool', 0.1, 0.62, 0.2, 0.7, 0.34, 0.3, 0.02, 0.75);
      for (let k = 0; k < 7; k++) q.add('pvcBlue', ball(0.06, 8, 5).scale(1.5, 0.5, 0.8).rotateY(k).translate(-0.12 + 0.07 * k, 0.8, 0.2 + 0.05 * sin(k * 4)), { shade: 0.7 });
    }
    on(i, s, q);
  }
  // Tacky mat where the wheels came in.
  const m = mix(point(tunnel[1]!, 0.5, 0), point(tunnel[2]!, 0.5, 0), 0.5), mat = new Part();
  mat.add('pvcBlue', box(2.5, 0.014, 1.15, 0.004).rotateX(Math.atan2(tunnel[2]!.y - tunnel[1]!.y, -1.63) + PI), { shade: 0.45, wear: 1.8 });
  p.merge(mat, m[0], m[1] + 0.022, m[2], ribYaw(tunnel[2]!));
}

/** Tugs on charge: a cabinet to each place, leads on hooks, and what a tug needs hung opposite. */
function charging(b: LevelBuilder, p: Part, on: On) {
  for (const i of [17, 19, 21, 23]) {
    const r = tunnel[i]!, d = width(r) / 2, q = new Part();
    for (const s of [-1, 1]) {
      bar(q, 'foundryBlue', s * (d - 0.13), 1.95, 0, 0.05, 3.9, 0.26, 0.004, 1.2);
      for (const z of [-0.13, 0.13]) bar(q, 'foundryBlue', s * (d - 0.13), 1.95, z, 0.24, 3.9, 0.024, 0.004, 1.35);
      q.add('foundryBlue', plate([[0, 0], [0.62, 0], [0, -0.62]].map(([x, y]): V2 => [x!, y!]).reverse(), 0.03, { back: true, c: 0 }).scale(s < 0 ? 1 : -1, 1, 1).rotateY(s < 0 ? 0 : 0).translate(s * (d - 0.24), 3.6, 0.015), { shade: 1.3, wear: 1.2 });
      bar(q, 'rubber', s * (d - 0.27), 0.55, 0, 0.07, 1.0, 0.3, 0.02);
    }
    bar(q, 'foundryBlue', 0, 3.76, 0, 2 * d - 0.1, 0.03, 0.26, 0.004, 1.35); bar(q, 'foundryBlue', 0, 3.6, 0, 2 * d - 0.1, 0.03, 0.26, 0.004, 1.35); bar(q, 'foundryBlue', 0, 3.68, 0, 2 * d - 0.1, 0.16, 0.024, 0, 1.1);
    p.merge(q, ...point(r, 0.5, 0), ribYaw(r));
  }
  for (let i = 18; i <= 22; i++) {
    const { long } = panel(i, 0), q = new Part(), n = i - 17, w = 1.22, h = 1.85;
    bar(q, 'castDark', 0, 0.06, 0.2, w + 0.06, 0.12, 0.4);
    bar(q, n === 3 ? 'dispatchCream' : 'lockerBlue', 0, 0.12 + h / 2, 0.2, w, h, 0.36, 0.018, n === 3 ? 0.62 : 0.55);
    bar(q, 'dispatchSteel', 0, 1.55, 0.392, w - 0.18, 0.5, 0.02, 0.006);
    q.decal({ kind: 'dial', unit: 'V', max: 60, at: n === 2 ? 0.34 : 0, w: 0.2 }, -0.36, 1.58, 0.405);
    q.decal({ kind: 'dial', unit: 'A', max: 200, at: 0, w: 0.2 }, -0.08, 1.58, 0.405);
    q.lens(rod(0.024, 0.016, 14).rotateX(PI / 2).translate(0.2, 1.64, 0.4), n === 2 ? 0x5fd07a : 0x2a1512, n === 2 ? 1.6 : 0.2);
    q.add('castDark', box(0.05, 0.12, 0.05, 0.01).rotateX(-0.5).translate(0.36, 1.58, 0.42)); q.decal({ kind: 'stencil', text: String(n), size: 0.2, color: 0xe0d6bd, worn: 0.25 }, 0.36, 1.1, 0.384);
    for (let k = 0; k < 7; k++) bar(q, 'black', -0.18, 0.4 + k * 0.05, 0.383, 0.6, 0.018, 0.006, 0);
    // The lead: looped on its hook, except where it was dropped.
    const loop = (turns: number, x: number, y: number, R: number): V3[] => Array.from({ length: turns * 14 }, (_, k) => { const a = (k / 14) * PI * 2 + PI / 2; return [x + R * cos(a) * (0.8 + 0.04 * sin(k)), y - R + R * 1.25 * sin(a), 0.44 + k * 0.0032]; });
    if (n !== 4) { q.add('steel', tube([[0.02, 1.2, 0.38], [0.02, 1.2, 0.53], [0.02, 1.26, 0.55]], 0.014, 6)); q.add('rubber', tube([[0.36, 0.86, 0.38], [0.34, 0.8, 0.46], ...loop(3, 0.02, 1.2, 0.2)], 0.021, 8)); q.add('foundryAmber', box(0.1, 0.18, 0.09, 0.014).rotateZ(0.2).translate(-0.2, 0.86, 0.5), { shade: 0.75, wear: 1.6 }); }
    else { q.add('rubber', tube([[0.36, 0.86, 0.38], [0.36, 0.7, 0.5], [0.32, 0.2, 0.56], [0.1, 0.025, 0.66], [-0.35, 0.025, 0.9], [-0.5, 0.025, 1.3], [-0.1, 0.025, 1.5], [0.2, 0.05, 1.42]], 0.021, 8)); q.add('foundryAmber', box(0.1, 0.09, 0.18, 0.014).rotateY(1.1).translate(0.28, 0.05, 1.4), { shade: 0.75, wear: 1.6 }); }
    q.add('galvDark', tube([[0.3, 1.97, 0.15], [0.3, 3.3, 0.15], [0.3, 3.46, 0.3]], 0.026, 8));
    on(i, 0, q, [w + 0.06, 2, 0.42]);
    // Opposite: bumpers all along, and what hangs over them.
    const o = new Part();
    for (const y of [0.42, 0.98]) { bar(o, 'storeTimber', 0, y, 0.05, long - 0.24, 0.17, 0.08, 0.01, 0.55); for (const e of [-1, 1]) o.add('steel', rod(0.02, 0.012, 6).rotateX(PI / 2).translate(e * (long / 2 - 0.3), y, 0.09)); }
    if (n === 1 || n === 4) for (let k = 0; k < 3; k++) { const x = -0.5 + k * 0.5, y = 2.0 - 0.02 * k; if (n === 4 && k === 1) continue; o.add('rubber', turn([[0.13, 0], [0.21, 0.005], [0.225, 0.03], [0.225, 0.11], [0.21, 0.135], [0.13, 0.14]], 28).rotateX(PI / 2).translate(x, y, 0.06)); o.add('foundryAmber', turn([[0.03, 0.02], [0.13, 0.02], [0.13, 0.12], [0.06, 0.1], [0.03, 0.1]], 20).rotateX(PI / 2).translate(x, y, 0.06), { shade: 0.7, wear: 1.5 }); o.add('steel', rod(0.016, 0.24, 8).rotateX(PI / 2).translate(x, y, 0)); }
    if (n === 2) for (let k = 0; k < 3; k++) { const y = 1.55 + k * 0.32; for (const e of [-0.5, 0.5]) o.add('steelDark', tube([[e, y, 0.02], [e, y, 0.16], [e, y + 0.07, 0.18]], 0.014, 6)); if (k === 1) continue; o.add('foundryAmber', rod(0.028, 1.3, 12).rotateZ(PI / 2).translate(0.65, y + 0.045, 0.11), { shade: 0.75, wear: 1.6 }); for (const e of [-0.69, 0.69]) o.add('castDark', turn([[0.03, 0], [0.06, 0], [0.06, 0.03], [0.03, 0.03], [0.03, 0]], 16).rotateX(PI / 2).translate(e, y + 0.045, 0.095)); }
    if (n === 3) { bar(o, 'dispatchSage', 0, 1.9, 0.12, 1.1, 0.9, 0.22, 0.012, 0.7); for (const e of [-1, 1]) { bar(o, 'dispatchSage', e * 0.275, 1.9, 0.238, 0.52, 0.84, 0.02, 0.006, 0.8); bar(o, 'castSteel', e * 0.06, 1.9, 0.262, 0.02, 0.14, 0.03, 0.005); } o.decal({ kind: 'plate', title: 'FUSES', w: 0.24, h: 0.07 }, -0.275, 2.16, 0.252); }
    if (n === 5) { o.add('red', turn([[0, 0], [0.085, 0.004], [0.09, 0.03], [0.09, 0.47], [0.07, 0.54], [0.028, 0.57], [0, 0.6]], 20).translate(-0.3, 1.35, 0.14), { shade: 0.7, wear: 1.4 }); o.add('rubber', tube([[-0.27, 1.95, 0.14], [-0.16, 1.88, 0.16], [-0.17, 1.5, 0.18]], 0.012, 7)); bar(o, 'castGrey', 0.35, 1.7, 0.09, 0.4, 0.5, 0.14, 0.02, 0.7); gauge(o, [0.35, 1.78, 0.18], [0, 0, 1], { r: 0.085, unit: 'kPa', max: 800, value: 0 }); o.add('hoseGreen', tube(loop(3, 0.35, 1.5, 0.2).map(([x, y, z]): V3 => [x, y, z - 0.24]), 0.014, 7)); }
    on(i, 1, o);
  }
  // Open tray and a duct in place of a ceiling, two pendant strips under them.
  for (let i = 17; i <= 23; i++) {
    const a = tunnel[i - 1]!, r = tunnel[i]!, u = point(a, 0.3, 3.5), v = point(r, 0.3, 3.5), l = hypot(v[0] - u[0], v[2] - u[2]);
    if (i > 17) p.merge(cableTray(l + 0.02, { width: 0.42, cables: 7, seed: i, hang: 0, loops: 0 }), ...u, -atan2(v[2] - u[2], v[0] - u[0]));
  }
  p.add('galv', tube([point(tunnel[17]!, 1.04, 3.3), ...tunnel.slice(17, 24).map((r) => point(r, 0.79, 3.3)), point(tunnel[23]!, 1.04, 3.3)], 0.23, 18), { shade: 0.75 });
  for (const i of [18, 20]) {
    const r = tunnel[i]!, q = new Part();
    bar(q, 'hullBlack', 0, 3.08, 0, 0.2, 0.1, 1.25, 0.02); q.lens(box(0.12, 0.03, 1.12).translate(0, 3.02, 0), 0xfff0d6, 2); for (const z of [-0.5, 0.5]) q.add('steel', tube([[0, 3.12, z], [0, 3.95, z]], 0.008, 5));
    p.merge(q, ...point(r, 0.5, 0), ribYaw(r)); b.lamp(point(r, 0.5, 2.4), 0xffecd0, 19, 8);
  }
}

/** A main split along its seam under the rack, and the drip built a wall of it. */
function pipeGallery(b: LevelBuilder, p: Part, on: On) {
  for (const [i, s] of [[26, 11], [27, 5]] as const) {
    const { long } = panel(i, 0), q = new Part();
    glaze(q, long * 0.95, 1.75, 0, 1.72, 0.05, s, { thick: 1 }); glaze(q, long * 0.55, 1.6, s === 5 ? 0.3 : -0.3, 1.66, 0.12, s + 3, { thick: 1 });
    fringe(q, [-long / 2, 1.52, 0.42], [long / 2, 1.52, 0.42], { max: 0.75, cover: 0.85, seed: s }); fringe(q, [-long / 2, 1.16, 0.3], [long / 2, 1.16, 0.3], { max: 0.6, cover: 0.7, seed: s + 1 });
    skirt(q, -long / 2, long / 2, 0, 0.05, { height: 0.42, reach: 0.5, seed: s });
    for (let k = 0; k < 4; k++) { const h = 0.14 + 0.4 * hash(s, k); q.ice(turn([[0.08 + h * 0.12, 0], [0.05 + h * 0.07, h * 0.5], [0.03, h * 0.88], [0, h]], 9, { soft: true }).translate(pick(-0.6, 0.6, s, k), 0, pick(0.2, 0.42, s, k, 2)), 0.95); }
    on(i, 0, q);
  }
  const m = mix(point(tunnel[25]!, 0.2, 0), point(tunnel[27]!, 0.2, 0), 0.5);
  puddle(p, 1.35, 0.85, m[0], m[1] + 0.012, m[2], 7);
  const q = new Part();
  // The seam opened outward like a mouth.
  for (const s of [-1, 1]) q.add('castSteel', plate([[-0.42, 0], [-0.2, s * 0.02], [0.05, s * 0.03], [0.3, s * 0.02], [0.42, 0], [0.26, s * 0.1], [0.02, s * 0.15], [-0.24, s * 0.09]].slice(0, 8).map(([x, y]): V2 => [x!, y!])[s < 0 ? 'reverse' : 'slice'](), 0.008, { back: true, c: 0.002 }).rotateX(s * 0.55).translate(0.1, 1.64, 0.5), { shade: 0.75, wear: 0.8 });
  bar(q, 'black', 0.1, 1.64, 0.462, 0.66, 0.05, 0.02, 0.004);
  on(27, 0, q);
  for (let i = 25; i <= 29; i++) for (const y of [2.77, 1.78]) rime(p, point(tunnel[i - 1]!, 0.069, y), point(tunnel[i]!, 0.069, y), { r: 0.055 - 0.012 * Math.abs(i - 27), seed: i, cover: 0.9 - 0.14 * Math.abs(i - 27), needles: 8 });
  b.lamp(mix(point(tunnel[26]!, 0.42, 1.5), point(tunnel[27]!, 0.42, 1.5), 0.5), 0x9fc8ff, 9, 6);
}

/** Orange portals up the ramp, the winch rope along one wall, treads only where people walk. */
function climb(b: LevelBuilder, p: Part, on: On) {
  const rope: V3[] = [];
  for (let i = 30; i <= 39; i++) {
    const a = tunnel[i - 1]!, r = tunnel[i]!, d = width(r) / 2;
    if (i % 2 === 0) {
      const q = new Part();
      for (const s of [-1, 1]) {
        bar(q, 'craneOrange', s * (d - 0.17), 1.85, 0, 0.3, 3.7, 0.36, 0.02, 0.85);
        bar(q, 'hullBlack', s * (d - 0.17), 0.14, 0, 0.38, 0.28, 0.46, 0.02);
        q.add('craneOrange', plate([[0, 0], [0.95, 0], [0.82, -0.16], [0.16, -0.82], [0, -0.95]].map(([x, y]): V2 => [s < 0 ? x! : -x!, y!])[s < 0 ? 'reverse' : 'slice'](), 0.2, { back: true, c: 0.012 }).translate(s * (d - 0.31), 3.5, 0.1), { shade: 0.75, wear: 1.5 });
        // Chevrons on the edge a load would catch.
        for (let k = 0; k < 6; k++) q.add(k % 2 ? 'black' : 'foundryAmber', plate([[-0.14, 0], [0.14, 0.12], [0.14, 0.27], [-0.14, 0.15]], 0.006, { c: 0 }).translate(s * (d - 0.17), 0.5 + k * 0.15, 0.183), { shade: 0.75, wear: 1.8 });
        for (const y of [0.9, 2.4]) for (const e of [-1, 1]) q.add('steel', rod(0.022, 0.02, 6).rotateX(PI / 2).translate(s * (d - 0.17) + e * 0.09, y + 0.7, 0.18));
      }
      bar(q, 'craneOrange', 0, 3.66, 0, 2 * d - 0.1, 0.34, 0.34, 0.02, 0.85);
      // Sheave for the rope, low on the right.
      q.add('castDark', turn([[0.03, 0], [0.16, 0], [0.16, 0.02], [0.12, 0.035], [0.12, 0.05], [0.16, 0.065], [0.16, 0.085], [0.03, 0.085]], 26).rotateZ(PI / 2).translate(d - 0.34, 0.98, 0)); bar(q, 'steelDark', d - 0.38, 0.98, 0, 0.12, 0.07, 0.07, 0.008);
      p.merge(q, ...point(r, 0.5, 0), ribYaw(r));
    }
    rope.push(point(r, 1 - 0.385 / (2 * d), 1.13));
    // Treads on the walking strip; the wheels' side stays smooth. A lit line either side, climbing.
    for (let k = 0; k < 4; k++) { const g = (k + 0.5) / 4, at = (t: number) => mix(point(a, t, 0.018), point(r, t, 0.018), g); p.add('railSteel', tube([at(0.62), at(0.75), at(0.88)], 0.022, 6), { shade: 0.6, wear: 1 }); }
    for (const t of [0.02, 0.98]) { const u = mix(point(a, t, 0.62), point(r, t, 0.62), 0.12), v = mix(point(a, t, 0.62), point(r, t, 0.62), 0.88); p.add('hullBlack', tube([u, v], 0.045, 6)); p.lens(tube([mix(u, v, 0.06), mix(u, v, 0.94)].map((c, k): V3 => { const o = point(k ? r : a, 0.5, 0), l = hypot(o[0] - c[0], o[2] - c[2]); return [c[0] + ((o[0] - c[0]) / l) * 0.032, c[1], c[2] + ((o[2] - c[2]) / l) * 0.032]; }), 0.02, 6), 0xffb35c, 1.15); }
    if (i % 2) {
      const { long } = panel(i, 0), q = new Part();
      // Plated walls with chock boxes, and a lineman's phone.
      for (const e of [-1, 1]) for (let k = 0; k < 5; k++) q.add('steel', rod(0.018, 0.014, 6).rotateX(PI / 2).translate(e * (long / 2 - 0.12), 0.9 + k * 0.6, 0.004));
      if (i === 33 || i === 37) { bar(q, 'foundryAmber', 0, 0.95, 0.12, 0.7, 0.34, 0.22, 0.01, 0.7); for (let k = 0; k < 3; k++) q.add('storeTimber', plate([[0, 0], [0.24, 0], [0.24, 0.14], [0, 0.015]], 0.14, { back: true, c: 0.004 }).rotateZ(1.2).translate(-0.2 + k * 0.2, 1.05, 0.2), { shade: 0.65 }); }
      if (i === 35) { bar(q, 'castTeal', 0, 1.62, 0.09, 0.26, 0.38, 0.14, 0.03, 0.75); q.add('rubber', tube([[-0.1, 1.76, 0.19], [-0.11, 1.62, 0.22], [-0.1, 1.48, 0.19]], 0.024, 8)); q.add('rubber', tube([[-0.1, 1.46, 0.18], [-0.06, 1.3, 0.16], [0.02, 1.34, 0.14], [0.06, 1.44, 0.1]], 0.007, 6)); }
      on(i, 0, q);
    }
  }
  p.add('railSteel', tube(rope, 0.014, 6), { shade: 0.6 });
  // The floor lines run off their own cells: when the lamps trip, these are what is left.
  for (const i of [32, 35, 38]) b.lamp(point(tunnel[i]!, 0.5, 1.15), 0xffb062, 13, 7);
  // The winch at the head of the ramp.
  const w = new Part();
  bar(w, 'castDark', 0, 0.12, 0.26, 1.15, 0.24, 0.44, 0.02); for (const s of [-1, 1]) bar(w, 'craneOrange', s * 0.42, 0.6, 0.26, 0.07, 0.8, 0.42, 0.016, 0.8);
  w.add('railSteel', turn([[0.04, 0], [0.27, 0], [0.27, 0.03], [0.17, 0.04], ...Array.from({ length: 23 }, (_, k): V2 => [0.17 + 0.012 * (k % 2), 0.05 + k * 0.03]), [0.17, 0.74], [0.27, 0.75], [0.27, 0.78], [0.04, 0.78]], 26).rotateZ(PI / 2).translate(0.39, 0.72, 0.26), { shade: 0.55 });
  bar(w, 'foundryBlue', 0.68, 0.7, 0.26, 0.4, 0.4, 0.36, 0.04, 1.4); w.add('steelDark', tube([[-0.42, 1.0, 0.36], [-0.5, 1.42, 0.42]], 0.018, 8)); w.add('red', ball(0.036, 10, 7).translate(-0.5, 1.44, 0.42), { shade: 0.7 });
  on(39, 1, w, [1.5, 1.1, 0.48]);
}
