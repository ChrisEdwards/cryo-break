// Behind the glass: where a mended arm proves it can still lift before it goes back to work. It holds seven weights clear of the bed
// beside a height scale; the return hose let go, and nobody finished the test (pictures RL11 and FM48).
import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { fringe, rime } from '../kit/ice';
import { hash, Part, pick, type Coat, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { ball, box, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { bearing, chain, cylinder, loaderArm, slotted } from './loader-arm';
import { feet, repair, widthAt } from './layout';

const { PI, cos, sin, hypot, atan2 } = Math, Q = PI / 2;
const FLOOR = -2.17, BED = 0.46;
const bar = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, c = 0.008, o: Coat = {}) => q.add(m, box(w, h, d, c).translate(x, y, z), { shade, wear: 1.3, ...o });
/** A square strut from a to c. */
const strut = (q: Part, m: Paint, a: V3, c: V3, w: number, shade = 1) => { const l = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), yaw = atan2(c[0] - a[0], c[2] - a[2]), lean = -Math.asin((c[1] - a[1]) / l); q.add(m, box(w, w, l, 0.006).rotateX(lean).rotateY(yaw).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), { shade, wear: 1.3 }); };

/** A slotted iron weight standing on y 0. */
function weight(r: number, amber = false) {
  const q = new Part(), h = 0.118, m: Paint = amber ? 'foundryAmber' : 'castSteel';
  q.add(m, turn([[0.05, 0], [r - 0.02, 0], [r, 0.014], [r, h - 0.03], [r - 0.018, h - 0.012], [0.05, h - 0.012], [0.05, 0]], 34), { shade: amber ? 0.9 : 0.95, wear: 1.7 });
  for (const a of [0.35, 0.35 + PI]) q.add('hullBlack', box(0.2, 0.036, 0.03, 0.004).translate(0, h / 2 - 0.004, r - 0.012).rotateY(a), { shade: 0.35 });
  return q;
}
/** The bed: planed bars with slots between them on a ribbed foundation. */
function bed(q: Part) {
  const W = 4.5, D = 1.7, n = 11, step = W / n;
  bar(q, 'hullBlack', 0, 0.2, 0, W - 0.12, 0.34, D - 0.12, 0.8, 0.01); bar(q, 'steelDark', 0, 0.04, 0, W + 0.08, 0.08, D + 0.08, 1.05);
  for (let i = 0; i < n; i++) bar(q, 'castSteel', -W / 2 + (i + 0.5) * step, BED - 0.045, 0, step - 0.07, 0.09, D, pick(0.5, 0.62, i), 0.008, { wear: 1.6 });
  for (const s of [-1, 1]) {
    bar(q, 'hullBlack', 0, 0.35, s * (D / 2 - 0.03), W, 0.07, 0.07, 1.1);
    for (let i = 0; i <= 6; i++) bar(q, 'hullBlack', -W / 2 + 0.05 + (i / 6) * (W - 0.1), 0.21, s * (D / 2 - 0.04), 0.09, 0.3, 0.09, 1.2);
    for (let i = 0; i < 6; i++) q.add('steel', hexBolt(0.026).rotateY(s > 0 ? 0 : PI).translate(-W / 2 + (i + 0.5) * (W / 6), 0.1, s * (D / 2 + 0.0)), { shade: 0.8 });
  }
  // Clamp blocks left in the slots.
  for (const [x, z] of [[0.35, 0.62], [1.05, -0.6], [-1.95, 0.66]] as const) { bar(q, 'castDark', x, BED + 0.045, z, 0.16, 0.09, 0.13, 1); q.add('steel', rod(0.022, 0.1, 10).translate(x, BED + 0.09, z), { shade: 0.9 }); q.add('steel', hexBolt(0.036).rotateX(-Q).translate(x, BED + 0.1, z), { shade: 0.9 }); }
}
const SHOULDER: V2 = [-1.0, 1.2], ELBOW: V2 = [-0.62, 2.58], DROOP = -0.085;
/** Foot, turning ring, the lower link and its ram, and the forearm every station on the line has worked on. */
function lifting(q: Part) {
  const [sx, sy] = SHOULDER, [ex, ey] = ELBOW, l = hypot(ex - sx, ey - sy), lean = atan2(ey - sy, ex - sx);
  bar(q, 'castDark', sx, BED + 0.05, 0, 1.06, 0.1, 1.06, 0.9, 0.014);
  for (const a of [-1, 1]) for (const c of [-1, 1]) q.add('steel', hexBolt(0.04).rotateX(-Q).translate(sx + a * 0.45, BED + 0.1, c * 0.45), { shade: 0.9 });
  q.add('castDark', turn([[0.44, 0], [0.44, 0.06], [0.38, 0.08], [0.36, 0.26], [0.42, 0.28], [0.42, 0.34], [0, 0.34]], 36).translate(sx, BED + 0.1, 0), { shade: 0.85, wear: 1.5 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; q.add('steel', hexBolt(0.018).rotateX(-Q).translate(sx + 0.41 * cos(a), BED + 0.16, 0.41 * sin(a)), { shade: 0.9 }); }
  q.add('foundryOrange', turn([[0.4, 0], [0.4, 0.05], [0.33, 0.1], [0, 0.1]], 36).translate(sx, BED + 0.44, 0), { shade: 0.9, wear: 1.5 });
  for (const s of [-1, 1]) {
    // Shoulder lugs, and the lower link's two plates outside them.
    q.add('foundryOrange', plate([[-0.3, -0.3], [0.3, -0.3], [0.24, 0.06], [0.12, 0.2], [-0.12, 0.2], [-0.24, 0.06]], 0.06, { back: true, c: 0.008 }).translate(sx, sy, s * 0.17 + 0.03), { shade: 0.85, wear: 1.5 });
    const link: V2[] = [...Array.from({ length: 11 }, (_, i): V2 => { const a = PI / 2 + (i / 10) * PI; return [0.25 * cos(a), 0.25 * sin(a)]; }), ...Array.from({ length: 11 }, (_, i): V2 => { const a = -PI / 2 + (i / 10) * PI; return [l + 0.2 * cos(a), 0.2 * sin(a)]; })];
    q.add('foundryOrange', plate(link, 0.045, { back: true, c: 0.007, holes: [slotted(l * 0.5, 0, 0.5, 0.17)] }).translate(0, 0, s * 0.235 + 0.0225).rotateZ(lean).translate(sx, sy, 0), { shade: 0.9, wear: 1.5, slide: true });
    for (const [x, y, r] of [[sx, sy, 0.2], [ex, ey, 0.165]] as const) q.merge(bearing(r), x, y, s * 0.258, s > 0 ? 0 : PI);
    for (const t of [0.24, 0.78]) for (const e of [-1, 1]) { const u = l * t, v = e * 0.15; q.add('steel', hexBolt(0.02).rotateY(s > 0 ? 0 : PI).translate(sx + u * cos(lean) - v * sin(lean), sy + u * sin(lean) + v * cos(lean), s * 0.258), { shade: 0.9 }); }
  }
  for (const t of [0.26, 0.76]) q.add('foundryOrange', box(0.06, 0.3, 0.44, 0.006).rotateZ(lean).translate(sx + l * t * cos(lean), sy + l * t * sin(lean), 0), { shade: 0.7 });
  q.add('railSteel', rod(0.07, 0.5, 18).rotateX(Q).translate(sx, sy, -0.25)); q.add('railSteel', rod(0.06, 0.5, 18).rotateX(Q).translate(ex, ey, -0.25));
  // The ram that lifts it: from the foot's toe to half-way up the forearm, shut off holding.
  const a: V2 = [sx + 0.36, BED + 0.62], c: V2 = [ex + 0.42, ey - 0.3], run = hypot(c[0] - a[0], c[1] - a[1]);
  q.merge(cylinder(0.078, run * 0.58, run * 0.36), a[0], a[1], 0, 0, 0, atan2(c[1] - a[1], c[0] - a[0]));
  q.add('castDark', box(0.14, 0.2, 0.2, 0.01).translate(a[0] - 0.02, a[1] - 0.1, 0), { shade: 0.8 }); q.add('castDark', box(0.12, 0.16, 0.16, 0.01).translate(c[0] + 0.01, c[1] + 0.09, 0), { shade: 0.8 });
  q.merge(loaderArm({ shade: 0.95, jaws: -0.16 }), ex, ey, 0, 0, 0, DROOP);
}
/** What it holds: shackle, chain, seven weights on a rod, and a slack tell-tale that would go tight if it sank. */
function load(q: Part) {
  const x = ELBOW[0] + 1.77 * cos(DROOP), y = ELBOW[1] + 1.77 * sin(DROOP), top = 1.96, n = 7, R = 0.33;
  q.add('railSteel', tube(Array.from({ length: 17 }, (_, i): V3 => { const t = (i / 16) * 2 * PI; return [x + 0.0 * t, y - 0.07 + 0.13 * sin(t), 0.1 * cos(t)]; }), 0.026, 9), { shade: 0.9 });
  chain(q, [x, y - 0.19, 0], [x, top + 0.1, 0], 0.021, 0, 'railSteel', 0.95);
  q.add('railSteel', tube(Array.from({ length: 13 }, (_, i): V3 => { const t = (i / 12) * 2 * PI; return [x + 0.06 * cos(t), top + 0.055 + 0.075 * sin(t), 0]; }), 0.02, 8), { shade: 0.9 });
  const foot = top - n * 0.118;
  for (let i = 0; i < n; i++) q.merge(weight(R, i === 3), x + pick(-0.006, 0.006, i, 1), foot + i * 0.118, pick(-0.006, 0.006, i, 2), pick(-0.5, 0.5, i, 3));
  q.add('steelDark', turn([[0, -0.05], [0.12, -0.05], [0.14, -0.035], [0.14, -0.002], [0, -0.002]], 22).translate(x, foot, 0), { shade: 0.8 }); q.add('railSteel', rod(0.032, 0.9, 12).translate(x, foot, 0), { shade: 0.8 });
  chain(q, [x - 0.1, foot - 0.045, 0.05], [x + 0.12, foot - 0.045, 0.05], 0.009, 0.2, 'steel', 0.9); chain(q, [x, foot - 0.25, 0.05], [x + 0.03, BED, 0.1], 0.009, 0, 'steel', 0.8);
  // Hazard ring painted on the bed: nobody puts a hand under it.
  q.decal({ kind: 'hazard', w: 1.1, h: 0.09 }, x, BED + 0.003, 0.5, 0, -Q); q.decal({ kind: 'hazard', w: 1.1, h: 0.09 }, x, BED + 0.003, -0.5, 0, -Q);
  return { x, y };
}
/** Tall scale with a pointer clamped at the height the arm reached. */
function scale(q: Part, x: number, at: number) {
  bar(q, 'castDark', x, BED + 0.05, -0.1, 0.42, 0.1, 0.5, 0.9, 0.012); for (const s of [-1, 1]) for (const e of [-1, 1]) q.add('steel', hexBolt(0.028).rotateX(-Q).translate(x + s * 0.15, BED + 0.1, -0.1 + e * 0.19), { shade: 0.9 });
  for (const s of [-1, 1]) bar(q, 'hullBlack', x + s * 0.095, 1.9, -0.1, 0.07, 2.72, 0.16, 1.15); bar(q, 'hullBlack', x, 1.9, -0.15, 0.16, 2.7, 0.05, 0.8);
  bar(q, 'dispatchCream', x, 1.9, -0.11, 0.115, 2.62, 0.02, 0.62, 0.002);
  for (let i = 0; i <= 50; i++) { const l = i % 10 === 0 ? 0.1 : i % 5 === 0 ? 0.07 : 0.045; bar(q, 'black', x - 0.055 + l / 2, 0.65 + i * 0.05, -0.096, l, i % 10 ? 0.011 : 0.018, 0.006, 0.6, 0); }
  bar(q, 'castSteel', x, at, -0.02, 0.3, 0.16, 0.1, 0.8, 0.012); q.add('brass', rod(0.032, 0.09, 8).rotateZ(-Q).translate(x + 0.15, at, -0.02), { shade: 0.9 });
  q.add('railSteel', plate([[0, 0.03], [-0.34, 0.006], [-0.34, -0.006], [0, -0.03]], 0.018, { back: true, c: 0.002 }).translate(x - 0.14, at, 0.02), { shade: 1 });
  q.decal({ kind: 'plate', title: 'LIFT', lines: ['MM'], w: 0.16, h: 0.1 }, x, 3.18, -0.018);
}
/** Pressure cabinet, its three gauges each on a feed of its own, and the return hose that let go. */
function pressure(q: Part, x: number) {
  const z = 0.28;
  bar(q, 'hullBlack', x, 1.33, z - 0.16, 0.58, 2.66, 0.3, 1, 0.014); bar(q, 'steelDark', x, 0.03, z - 0.14, 0.72, 0.06, 0.44, 1);
  bar(q, 'coldSageDeep', x, 1.84, z + 0.005, 0.5, 1.5, 0.03, 0.8, 0.006, { wear: 1.5 });
  for (const s of [-1, 1]) for (const y of [1.14, 2.54]) q.add('steel', hexBolt(0.015).translate(x + s * 0.21, y, z + 0.02), { shade: 0.9 });
  for (let i = 0; i < 3; i++) {
    const y = 2.34 - i * 0.44;
    q.add('castSteel', turn([[0.155, 0], [0.19, 0], [0.19, 0.045], [0.175, 0.06], [0.155, 0.06], [0.155, 0]], 30).rotateX(Q).translate(x, y, z + 0.02), { shade: 0.75, wear: 1.5 });
    q.decal({ kind: 'dial', unit: ['kN', 'MPa', 'mm'][i], w: 0.32, max: [60, 25, 600][i], at: [0.6, 0.04, 0.72][i] }, x, y, z + 0.032);
    const px = x - 0.16 + i * 0.16; q.add('brass', rod(0.024, 0.07, 6).translate(px, 0.98, z + 0.03), { shade: 0.9 });
    q.add('railSteel', tube([[px, 0.99, z + 0.03], [px, 0.62 - i * 0.05, z + 0.03], [px + 0.04, 0.57 - i * 0.05, z + 0.05], [x + 0.42, 0.57 - i * 0.05, z + 0.05], [x + 0.5, 0.55 - i * 0.02, z]], 0.012, 7), { shade: 0.8 });
  }
  // Two that held go to the arm, clipped up the lower link.
  for (const e of [0, 1]) q.add('rubber', tube([[x + 0.2, 2.7 - e * 0.05, 0.12 - e * 0.09], [x + 0.34, 2.9 - e * 0.05, 0.1 - e * 0.09], [x + 0.72, 2.97 - e * 0.05, 0.05 - e * 0.05], [-1.12, 2.86 - e * 0.03, 0.035 - e * 0.07], [-0.86, 2.83, 0.035 - e * 0.07], [-0.72, 2.81, 0.035 - e * 0.07]], 0.032, 10));
  q.add('steelDark', tube([[x + 0.72, 3.02, -0.06], [x + 0.72, 3.62, -0.06]], 0.014, 6)); bar(q, 'steelDark', x + 0.72, 2.95, 0.02, 0.05, 0.14, 0.2, 1);
  // The third: a splayed braid, and the oil mist frozen where it blew across the bed.
  const e: V3 = [x + 0.72, 1.36, 0.52];
  q.add('hoseBraid', tube([[-1.14, 1.42, 0.3], [-1.24, 1.62, 0.42], [-1.42, 1.6, 0.52], e], 0.046, 12), { shade: 0.9 }); q.add('brass', rod(0.058, 0.08, 6).rotateX(Q).translate(-1.14, 1.42, 0.24), { shade: 0.9 });
  for (let i = 0; i < 13; i++) { const a = (i / 13) * 2 * PI, l = 0.1 + 0.09 * hash(i, 5); q.add('railSteel', tube([e, [e[0] - l * 0.6, e[1] - 0.05 + 0.05 * sin(a), e[2] + 0.05 * cos(a)], [e[0] - l, e[1] - 0.08 + 0.11 * sin(a), e[2] + 0.11 * cos(a)]], 0.004, 4), { shade: 1 }); }
  for (let i = 0; i < 15; i++) { const tip: V3 = [e[0] - 0.22 - i * 0.026, e[1] - 0.3 - i * 0.028 + 0.1 * cos(i * 4), e[2] + 0.17 * sin(i * 2.3)]; rime(q, e, tip, { r: 0.034, cover: 1, seed: i, needles: 2 }); if (i % 2) fringe(q, tip, [tip[0] + 0.08, tip[1], tip[2]], { max: 0.2, cover: 1, seed: i }); }
  q.decal({ kind: 'leak', w: 1.1, h: 0.8, seed: 4, strength: 0.8 }, -1.75, BED + 0.004, 0.5, 0, -Q);
}
/** Posts, a beam, braces and a guard of flat bar behind the load. */
function guard(q: Part) {
  const z = -0.98, xs = [-1.9, 0.1, 2.16];
  for (const x of xs) { bar(q, 'hullBlack', x, 1.62, z, 0.13, 3.24, 0.13, 1.15); bar(q, 'steelDark', x, 0.02, z, 0.3, 0.04, 0.3, 1); }
  bar(q, 'hullBlack', 0.13, 3.2, z, 4.3, 0.14, 0.14, 1.1);
  for (const s of [-1, 1]) strut(q, 'hullBlack', [0.1 + s * 0.08, 1.9, z], [0.1 + s * 1.1, 3.14, z], 0.08, 1);
  for (let x = -1.74; x < 2.1; x += 0.19) if (Math.abs(x - 0.1) > 0.1) bar(q, 'steelDark', x, 1.68, z - 0.02, 0.022, 2.86, 0.008, 0.7, 0, { shadow: false });
  for (let y = 0.4; y < 3.1; y += 0.36) bar(q, 'steelDark', 0.13, y, z - 0.008, 3.95, 0.024, 0.008, 0.8, 0, { shadow: false });
}
/** More of the same, for the next size of arm. */
function trolley(q: Part, x: number, z: number, yaw: number) {
  const t = new Part();
  for (const y of [0.24, 0.84]) { bar(t, 'steelDark', 0, y, 0, 1.02, 0.05, 0.62, 1.1); for (const s of [-1, 1]) bar(t, 'foundryBlue', 0, y + 0.02, s * 0.31, 1.06, 0.08, 0.03, 0.9); }
  for (const s of [-1, 1]) for (const e of [-1, 1]) { bar(t, 'foundryBlue', s * 0.49, 0.56, e * 0.28, 0.05, 0.72, 0.05, 0.9); t.add('rubber', rod(0.085, 0.05, 20).rotateX(Q).translate(s * 0.4, 0.085, e * 0.24 - 0.025)); bar(t, 'castSteel', s * 0.4, 0.17, e * 0.24, 0.08, 0.09, 0.08, 0.8); }
  t.add('railSteel', tube([[0.5, 0.86, -0.25], [0.5, 1.18, -0.25], [0.56, 1.25, -0.22], [0.56, 1.25, 0.22], [0.5, 1.18, 0.25], [0.5, 0.86, 0.25]], 0.02, 8), { shade: 0.8 });
  for (const [px, y, n, r] of [[-0.24, 0.27, 3, 0.24], [0.26, 0.27, 2, 0.24], [-0.22, 0.87, 2, 0.2], [0.24, 0.87, 1, 0.24]] as const) for (let i = 0; i < n; i++) t.merge(weight(r, i === 1 && y > 0.5), px, y + i * 0.118, 0.01 * i, i + px * 9);
  q.merge(t, x, 0, z, yaw);
}
/** A lamp in a cage on a drop rod. */
function caged(q: Part, x: number, y: number, z: number) {
  q.add('steelDark', rod(0.014, 3.8 - y, 8).translate(x, y, z)); q.add('castDark', turn([[0.03, 0.12], [0.05, 0.12], [0.18, 0], [0.2, 0], [0.19, 0.03], [0.07, 0.15], [0.03, 0.16]], 24).translate(x, y - 0.14, z), { shade: 1 });
  q.lens(ball(0.07, 14, 8).translate(x, y - 0.12, z), 0xffe4bd, 2.6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; q.add('steel', tube([[x + 0.17 * cos(a), y - 0.14, z + 0.17 * sin(a)], [x + 0.14 * cos(a), y - 0.26, z + 0.14 * sin(a)], [x, y - 0.32, z]], 0.006, 5), { shade: 0.9 }); }
}
/** Control desk on our side of the glass: two levers, a stop, four dials, and the sheet that says what was being proved. */
function desk(b: LevelBuilder) {
  const p = new Part(), angle = 195, turnBy = Q - (angle * PI) / 180, origin = feet(repair(angle, 58 - widthAt(angle) + 0.16), -3);
  bar(p, 'hullBlack', 0, 0.47, 0.36, 1.36, 0.86, 0.5, 1.1, 0.014); bar(p, 'steelDark', 0, 0.03, 0.36, 1.46, 0.06, 0.6, 1);
  for (const s of [-1, 1]) { bar(p, 'coldSageDeep', s * 0.34, 0.46, 0.613, 0.62, 0.7, 0.016, 0.85, 0.005, { wear: 1.5 }); bar(p, 'castSteel', s * 0.09, 0.5, 0.63, 0.02, 0.14, 0.03, 0.9); for (const u of [-0.27, 0.27]) for (const y of [0.16, 0.76]) p.add('steel', hexBolt(0.01).translate(s * 0.34 + u, y, 0.62), { shade: 0.9 }); }
  const side: V2[] = [[0.1, 0.9], [0.66, 0.9], [0.66, 0.95], [0.3, 1.13], [0.3, 1.5], [0.2, 1.56], [0.1, 1.56]];
  p.add('hullBlack', plate(side.map(([z, y]): V2 => [-z, y]), 1.44, { back: true, c: 0.01 }).rotateY(Q).translate(0.72, 0, 0), { shade: 1.15, wear: 1.4 });
  const tilt = atan2(0.18, 0.36), on = (x: number, t: number, up = 0): V3 => [x, 1.13 - 0.18 * t + up * cos(tilt), 0.3 + 0.36 * t + up * sin(tilt)];
  for (const [x, lean] of [[-0.44, -0.35], [-0.24, 0.1]] as const) {
    p.add('steelDark', box(0.12, 0.012, 0.3, 0.004).rotateX(tilt).translate(...on(x, 0.5, 0.005)), { shade: 1.2 }); p.add('black', box(0.03, 0.014, 0.22, 0).rotateX(tilt).translate(...on(x, 0.5, 0.008)));
    const a = on(x, 0.5), c: V3 = [x, a[1] + 0.21, a[2] + 0.1 + 0.2 * lean]; p.add('railSteel', tube([a, c], 0.011, 9)); p.add('black', ball(0.034, 14, 8).translate(...c), { shade: 1.6 });
  }
  p.add('castSteel', turn([[0, 0], [0.07, 0], [0.07, 0.012], [0, 0.012]], 24).rotateX(tilt).translate(...on(0.02, 0.5)), { shade: 0.8 }); p.add('steelDark', rod(0.03, 0.045, 14).rotateX(tilt).translate(...on(0.02, 0.5, 0.01))); p.add('red', turn([[0, 0], [0.045, 0], [0.056, 0.012], [0.056, 0.026], [0.04, 0.04], [0, 0.044]], 24).rotateX(tilt).translate(...on(0.02, 0.5, 0.05)), { shade: 0.9 });
  p.add('leather', box(0.25, 0.012, 0.33, 0.004).rotateX(tilt).rotateY(0).translate(...on(0.42, 0.52, 0.007)), { shade: 1 }); p.add('steel', box(0.1, 0.02, 0.035, 0.004).rotateX(tilt).translate(...on(0.42, 0.12, 0.02)));
  p.decal({ kind: 'plate', title: 'PROOF TEST', lines: ['ARM 7', '7 x 500 KG', 'HOLD 10 MIN', 'HOSE FAILED'], w: 0.22, h: 0.28 }, ...on(0.42, 0.54, 0.014), 0, tilt - Q);
  p.add('foundryAmber', rod(0.007, 0.15, 6).rotateZ(Q).rotateY(0.5).translate(...on(0.61, 0.6, 0.014)));
  for (const [x, title, unit, max, at, w] of [[-0.48, 'LOAD', 'kN', 60, 0.6, 0.24], [-0.14, 'PRESSURE', 'MPa', 25, 0.04, 0.2], [0.16, 'FLOW', 'L/min', 60, 0, 0.17], [0.44, 'OIL TEMP', '\u00b0C', 120, 0, 0.17]] as const) {
    p.add('castSteel', turn([[w / 2 - 0.004, 0], [w / 2 + 0.018, 0], [w / 2 + 0.018, 0.016], [w / 2 - 0.004, 0.024], [w / 2 - 0.004, 0]], 30).rotateX(Q).translate(x, 1.36, 0.3), { shade: 0.7, wear: 1.5 });
    p.decal({ kind: 'dial', unit, w, max, at }, x, 1.36, 0.304); p.decal({ kind: 'plate', title, w: 0.18, h: 0.04 }, x, 1.2, 0.303);
  }
  // Conduit to the cell, through the plinth under the sill.
  for (const x of [0.5, 0.58]) p.add('galvDark', tube([[x, 0.35, 0.14], [x, 0.3, 0.02], [x, 0.28, -0.14]], 0.018, 8), { shade: 0.9 });
  p.add('castDark', turn([[0, 0], [0.24, 0], [0.25, 0.02], [0.06, 0.05], [0.035, 0.08], [0.035, 0.56], [0, 0.56]], 26).translate(0, 0, 1.3), { shade: 0.9, wear: 1.5 });
  p.add('steelDark', tube(Array.from({ length: 17 }, (_, i): V3 => [0.17 * cos((i / 8) * PI), 0.22, 1.3 + 0.17 * sin((i / 8) * PI)]), 0.012, 7), { shade: 1 });
  p.add('leather', turn([[0, 0.56], [0.17, 0.56], [0.19, 0.58], [0.19, 0.615], [0.16, 0.635], [0, 0.625]], 28).translate(0, 0, 1.3), { shade: 0.9 });
  p.shade(1.4, 0.56, 0, 0.002, 0.36, 0.8); p.shade(0.4, 0.4, 0, 0.004, 1.3, 0.7);
  const fwd = (d: number, y: number) => new Vector3(...origin).add(new Vector3(sin(turnBy) * d, y, cos(turnBy) * d));
  b.physics.addStaticBox(fwd(0.38, 0.75), new Vector3(0.72, 0.78, 0.33), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turnBy));
  b.physics.addStaticBox(fwd(1.3, 0.32), new Vector3(0.19, 0.32, 0.19));
  p.place(b, origin, turnBy);
}

export function loadTest(b: LevelBuilder) {
  const at = (a: number, r: number) => feet(repair(a, r), FLOOR), yaw = (a: number) => Q - (a * PI) / 180;
  const p = new Part(); // +z looks out through the glass, x runs to the right as the player sees it
  bed(p); lifting(p); const { y } = load(p); scale(p, 1.86, y); pressure(p, -2.56); guard(p); trolley(p, 2.95, 0.5, -0.35);
  p.decal({ kind: 'plate', title: 'PROOF LOAD 3500 KG', w: 1.0, h: 0.16 }, 0.3, 0.23, 0.87);
  caged(p, 1.1, 3.25, 0.5); p.lamp(0.3, 2.9, 1.55, 0xfff0d6, 62, 8);
  bar(p, 'steel', -0.5, 3.56, 1.2, 2.2, 0.1, 0.3, 0.8); p.lens(box(2.0, 0.03, 0.2).translate(-0.5, 3.5, 1.2), 0xe4efff, 1.6);
  for (const s of [-1, 1]) p.add('steelDark', rod(0.014, 0.25, 6).translate(-0.5 + s * 0.8, 3.6, 1.2));
  p.wash(0xffe3ba, 0.26, 4.6, 3.0, 0.5, 1.9, -1.03);
  p.wash(0xffe3ba, 0.2, 2.6, 1.6, 1.0, BED + 0.006, 0, 0, -Q);
  p.place(b, at(192, 43.55), yaw(192), { shadow: false });

  // Three that wait their turn on the wall, each with its tag; the lowest has no side plate yet.
  const rack = new Part();
  for (const s of [-1, 1]) { bar(rack, 'hullBlack', s * 1.05, 1.75, 0, 0.14, 3.5, 0.14, 1.15); bar(rack, 'steelDark', s * 1.05, 0.02, 0.05, 0.3, 0.04, 0.4); }
  for (let i = 0; i < 3; i++) {
    const h = 2.78 - i * 0.92;
    for (const s of [-1, 1]) { bar(rack, 'foundryBlue', s * 0.72, h - 0.28, 0.3, 0.07, 0.07, 0.55, 1); bar(rack, 'storeTimber', s * 0.72, h - 0.235, 0.33, 0.1, 0.03, 0.34, 0.6); }
    bar(rack, 'hullBlack', 0, h - 0.28, 0.03, 2.0, 0.09, 0.06, 1);
    rack.merge(loaderArm({ shade: pick(0.6, 0.85, i), paint: i === 1 ? 'fireOxide' : 'foundryOrange', near: i !== 2, hoses: i === 0 }), -0.86, h, 0.32, 0, 0, 0.02);
    rack.decal({ kind: 'tag', title: 'LOAD TEST', w: 0.13, red: i === 2 }, 0.1, h - 0.3, 0.5);
  }
  rack.place(b, at(200.4, 43.2), yaw(200.4), { shadow: false });
  desk(b);
}
