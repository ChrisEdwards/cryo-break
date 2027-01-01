// The low lane, in the order a loader's arm went through it: parts in, strip, wash, weld, hydraulics, fit, paint, out.
// The bays themselves are in repair-bays.ts; here they are set against the wall, with what runs between and past them.
import { BoxGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { collidersOnly, hash, Part, pick, type Coat, type Paint } from '../kit/paint';
import { gauge, handwheel, pipe, support } from '../kit/pipes';
import { box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { loaderArm } from './loader-arm';
import { fitting, goodsOut, hydraulicBench, packing, painting, partsIn, stripping, washing, welding, type Solid, type Station } from './repair-bays';
import { hoseReel, mainValve } from './lane-deck';
import { feet, repair, widthAt as widthIn } from './layout';

const { PI, sin, cos, hypot, atan2 } = Math, DECK = -3, WALL = 59 * cos(PI / 90) - 0.02;

export function repairStations(b: LevelBuilder) {
  const p = new Part(), solids: { a: number; s: Solid }[] = [];
  const order: [number, () => Station][] = [[172, partsIn], [180, stripping], [184, washing], [188, welding], [196, hydraulicBench], [200, fitting], [204, painting], [212, goodsOut], [216, packing]];
  for (const [a, make] of order) {
    const { q, solid } = make();
    bayLines(q);
    lined(q, a);
    solid.forEach(([x, w, d], i) => q.shade(w, d, x, 0.004 * i, d / 2, 0.8));
    p.merge(q, ...feet(repair(a, WALL), DECK), yawAt(a));
    for (const s of solid) solids.push({ a, s });
  }
  // Two more packed the same way beside the satellite bay's door, on the outer wall.
  {
    const a = 238.9, { q, solid } = goodsOut(), r = 58 + widthIn(a) - 0.24;
    p.merge(q, ...feet(repair(a, r), DECK), yawAt(a));
    collidersOnly(b, () => { for (const [x, w, d, h] of solid) blockMesh(b, 'cover', new BoxGeometry(w, h, d).translate(x, h / 2, d / 2).rotateY(yawAt(a)).translate(...feet(repair(a, r), DECK))); });
  }
  duct(p);
  arrival(p);
  finished(p);
  collidersOnly(b, () => {
    for (const { a, s: [x, w, d, h] } of solids) blockMesh(b, 'cover', new BoxGeometry(w, h, d).translate(x, h / 2, d / 2).rotateY(yawAt(a)).translate(...feet(repair(a, WALL), DECK)));
  });
  p.place(b, [0, 0, 0]);
}
const yawAt = (a: number) => -PI / 2 - (a * PI) / 180;

/** What each trade put on the wall behind it. Nothing dressed the bays with a reason to stay bare steel. */
function lined(q: Part, a: number) {
  const back: Record<number, [Paint, number, number]> = { 180: ['dispatchSage', 2.35, 0.8], 184: ['hallCeramic', 3.3, 0.62], 188: ['hullBlack', 3.3, 0.8], 196: ['coldSage', 2.6, 0.62], 200: ['dispatchCream', 3.2, 0.5], 212: ['dispatchSage', 1.3, 0.62] };
  const look = back[a]; if (!look) return;
  const [m, h, shade] = look, n = 3;
  for (let i = 0; i < n; i++) q.add(m, box(3.78 / n - 0.012, h, 0.024, 0.004).translate(-1.89 + (i + 0.5) * (3.78 / n), h / 2 + 0.06, 0.006), { shade: shade * pick(0.93, 1.05, a, i), wear: 1.3, slide: true });
  q.add('steelDark', box(3.8, 0.05, 0.04, 0.006).translate(0, h + 0.075, 0.012));
  for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) q.add('steel', rod(0.012, 0.01, 6).rotateX(PI / 2).translate(-1.85 + i * (3.7 / n), 0.2 + (k * (h - 0.25)) / 3, 0.018), { shade: 0.7 });
}
/** Painted working area on the deck: worn through where people stood. */
function bayLines(q: Part) {
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) if (hash(s, i, 77) > 0.2) bar(q, 'foundryAmber', s * 1.92, 0.008, 0.2 + i * 0.42, 0.07, 0.012, 0.36, 0.003, 0.8, { wear: 2 });
  for (let i = 0; i < 9; i++) if (i % 4 !== 2) bar(q, 'foundryAmber', -1.7 + i * 0.425, 0.008, 1.82, 0.38, 0.012, 0.07, 0.003, 0.8, { wear: 2 });
}
const bar = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, c = 0.006, shade = 1, o: Coat = {}) => q.add(m, box(w, h, d, c).translate(x, y, z), { wear: 1.4, shade, ...o });

/** On the right as you come in: air, water and power for the line, with a shut-off you can reach, and spare lifting chain. */
function arrival(p: Part) {
  const at = (a: number, y: number, off: number): V3 => feet(repair(a, 58 - widthIn(a) + off), y);
  for (const [i, [y, r, paint]] of ([[2.75, 0.095, 'castTeal'], [3.12, 0.07, 'fireOxide'], [3.42, 0.05, 'foundryAmber']] as const).entries()) {
    const off = 0.42, span = Array.from({ length: 12 }, (_, k) => 152.6 + k * 1.1);
    pipe(p, [at(152.4, y, -0.1), ...span.map((a) => at(a, y, off)), at(164.9, y, -0.1)], r, { paint, flange: 0, seg: 14, at: [4.2, 8.4], joint: 'castDark', frost: 0.08 });
    for (const a of [154, 157.6, 161.2]) { const s = at(a, y, off), w = at(a, y, 0.2); support(p, { at: s, dir: [-sin((a * PI) / 180), 0, cos((a * PI) / 180)] }, r, { kind: 'wall', reach: off - 0.2, toward: [w[0] - s[0], 0, w[2] - s[2]], paint: 'steelDark', far: true }); }
    // A drop from each to its own valve.
    const a = 154.4 + i * 0.75, [x, , z] = at(a, y, off), q = new Part();
    p.add(paint, tube([[x, y, z], [x, 0.9, z], at(a, 0.72, 0.28), at(a, 0.72, 0.05)], r * 0.62, 12), { frost: 0.05 });
    q.add('castDark', rod(r * 1.15, 0.2, 14).translate(0, -0.1, 0)); q.merge(handwheel(0.12 - i * 0.012, i === 1 ? 'red' : 'castTeal', 0.05), 0, 0, 0.14); q.add('steel', rod(0.014, 0.14, 8).rotateX(PI / 2));
    p.merge(q, x, 1.25 + i * 0.05, z, PI / 2 - (a * PI) / 180);
  }
  // The line's own shut-offs, and washing-down water, where the ramp starts.
  for (const [y, r, paint, wheel, title, a] of [[2.75, 0.095, 'castTeal', 'castTeal', 'WATER', 163.3], [3.12, 0.07, 'fireOxide', 'red', 'AIR', 162.4], [3.42, 0.05, 'foundryAmber', 'foundryAmber', 'POWER GAS', 161.6]] as const) p.merge(mainValve(r, paint, wheel, title), ...at(a, y, 0.42), PI / 2 - (a * PI) / 180);
  p.merge(hoseReel(), ...at(162.4, 1.05, 0.24), PI / 2 - (162.4 * PI) / 180);
  // Slings and hooks on a rail, longest first.
  const q = new Part();
  bar(q, 'steelDark', 0, 2.12, 0.07, 2.7, 0.12, 0.09); bar(q, 'dispatchSage', 0, 1.35, 0.015, 2.8, 1.75, 0.02, 0.004, 0.62);
  for (let i = 0; i < 7; i++) {
    const x = -1.17 + i * 0.39, l = 1.42 - i * 0.12;
    q.add('steel', tube([[x, 2.1, 0.1], [x, 2.07, 0.24], [x, 2.13, 0.26]], 0.015, 6));
    if (i === 4) continue;
    if (i % 3 === 2) q.add('dispatchCream', tube([[x - 0.02, 2.1, 0.2], [x - 0.09, 2.1 - l * 0.6, 0.18], [x, 2.1 - l, 0.18], [x + 0.09, 2.1 - l * 0.6, 0.18], [x + 0.02, 2.1, 0.2]], 0.022, 7), { shade: 0.6 });
    else {
      for (let k = 0; k < Math.floor(l / 0.075) - 1; k++) q.add('railSteel', tube(Array.from({ length: 9 }, (_, j): V3 => { const t = (j / 8) * PI * 2; return [x + (k % 2 ? 0 : 0.026 * cos(t)), 2.05 - k * 0.075 + 0.048 * sin(t), 0.2 + (k % 2 ? 0.026 * cos(t) : 0)]; }), 0.0095, 5), { shade: 0.55 });
      const y = 2.09 - l + 0.1; q.add('castDark', tube([[x, y, 0.2], [x, y - 0.08, 0.2], [x + 0.06, y - 0.15, 0.2], [x + 0.045, y - 0.24, 0.2], [x - 0.035, y - 0.25, 0.2], [x - 0.07, y - 0.18, 0.2]], 0.021, 8));
    }
  }
  // Square to its own wall panel: the bend widens here, so the panel isn't square to the radius.
  const [ux, , uz] = at(157.33, 0, 0), [vx, , vz] = at(161, 0, 0), yaw = -atan2(vz - uz, vx - ux) + (cos((159 * PI) / 180) * (uz - vz) + sin((159 * PI) / 180) * (vx - ux) > 0 ? 0 : PI);
  p.merge(q, (ux + vx) / 2 + sin(yaw) * 0.22, 0, (uz + vz) / 2 + cos(yaw) * 0.22, yaw);
}

/** The last bend before the satellite's bay: rebuilt arms hung up in a row, ready to be called for, over the lane's end. */
function finished(p: Part) {
  const y = 0.95, off = 0.34, at = (a: number, h: number, o: number): V3 => feet(repair(a, 58 + widthIn(a) - 0.2 - o), h), run = Array.from({ length: 9 }, (_, i) => 224.5 + i * 1.75);
  for (const [h, r, m] of [[y, 0.045, 'railSteel'], [y + 0.42, 0.06, 'craneOrange']] as const) p.add(m, tube(run.map((a) => at(a, h, off)), r, 10), { shade: 0.7, wear: 1.4 });
  for (const a of [225.4, 228.9, 232.4, 235.9]) p.add('steelDark', tube([at(a, y - 0.5, 0), at(a, y, off), at(a, y + 0.42, off), at(a, y + 0.42, 0)], 0.032, 8));
  for (const [i, a] of [226.2, 227.9, 229.8, 231.5, 234.9, 236.6].entries()) {
    const q = new Part(), hung = loaderArm({ shade: 0.62 + 0.3 * hash(i, 5), paint: i === 2 ? 'fireOxide' : 'foundryOrange', jaws: i !== 4 && 0.1 });
    q.merge(hung, 0, -0.3, 0, 0, 0, -PI / 2);
    q.add('castDark', tube([[0, 0.05, 0.02], [0.06, 0.0, 0.02], [0.05, -0.12, 0.02], [-0.05, -0.14, 0.02], [-0.07, -0.06, 0.02]], 0.02, 7));
    if (i !== 3) q.decal({ kind: 'tag', title: 'LOAD TEST', w: 0.11, red: i === 2 }, 0.02, -0.75, 0.24);
    p.merge(q, ...at(a, y, off + 0.03), yawAt(a));
  }
  // Work light on a wall arm, and the call board with its lamps out.
  const lampAt = at(230.6, 2.35, 0.9), q = new Part();
  bar(q, 'hullBlack', 0, 0, 0, 2.3, 0.12, 0.24, 0.02); q.lens(box(2.14, 0.035, 0.13).translate(0, -0.07, 0), 0xfff0da, 2); for (const s of [-1, 1]) q.add('hullBlack', tube([[s * 0.9, 0.05, 0], [s * 0.9, 0.35, -0.5], [s * 0.9, 0.35, -0.95]], 0.022, 6));
  q.lamp(0, -0.9, 0.9, 0xffecd2, 34, 10);
  p.merge(q, ...lampAt, yawAt(230.6));
  // Tray and two mains overhead carry on round to the door.
  for (const [h, r, m, o] of [[3.3, 0.13, 'castTeal', 0.36], [3.72, 0.09, 'fireOxide', 0.34], [4.1, 0.05, 'galvDark', 0.3]] as const) {
    const ends = [at(216, h, -0.3), ...Array.from({ length: 12 }, (_, i) => at(216 + i * 2, h, o)), at(238, h, -0.3)];
    p.add(m, tube(ends, r, 14), { shade: 0.75, wear: 1.2 });
    for (const a of [219, 225, 231, 237]) p.add('steelDark', tube([at(a, h - r - 0.02, 0), at(a, h - r - 0.02, o + 0.12)], 0.024, 6));
  }
}

/** Extraction main round the inside of the bend, over the observation slot, with a grille to each bay. */
function duct(p: Part) {
  const r = (a: number) => 58 - widthIn(a) + 0.62, y = 4.1, R = 0.4;
  const line = Array.from({ length: 23 }, (_, i): V3 => feet(repair(166 + i * 3, r(166 + i * 3)), y));
  const run = [feet(repair(166, r(166) - 0.9), y), feet(repair(166, r(166) - 0.5), y), feet(repair(166.12, r(166) - 0.18), y), feet(repair(166.5, r(166) - 0.03), y), ...line.slice(1, -1),
    feet(repair(231.5, r(231) - 0.03), y), feet(repair(231.88, r(232) - 0.18), y), feet(repair(232, r(232) - 0.5), y), feet(repair(232, r(232) - 0.9), y)];
  for (const a of [166, 232]) p.add('steelDark', turn([[R - 0.01, 0], [R + 0.13, 0], [R + 0.13, 0.03], [R - 0.01, 0.05]], 26).rotateX(PI / 2).rotateY(PI / 2 - (a * PI) / 180).translate(...feet(repair(a, 58 - widthIn(a) + 0.21), y)), { wear: 1.3 });
  p.add('galvDark', tube(run, R, 20), { shade: 0.95, wear: 1.2 });
  for (let i = 2; i < line.length; i++) {
    const [ax, , az] = line[i - 1]!, [cx, , cz] = line[i]!, l = hypot(cx - ax, cz - az), yaw = atan2(cx - ax, cz - az);
    p.add('steelDark', turn([[R - 0.005, -0.03], [R + 0.035, -0.03], [R + 0.035, 0.03], [R - 0.005, 0.03]], 22).rotateX(PI / 2).rotateY(yaw).translate(ax, y, az), { wear: 1.3 });
    if (i % 3 === 1) {
      const a = 166 + (i - 1) * 3, [wx, wz] = repair(a, 58 - widthIn(a) + 0.1);
      p.add('steelDark', tube([[wx, y - 0.62, wz], [ax, y - R - 0.05, az], [ax + (ax - wx) * 0.75, y - 0.1, az + (az - wz) * 0.75], [ax, y + R + 0.03, az], [wx, y + 0.62, wz]], 0.03, 6));
    }
    if (i % 4 === 2) {
      const g = new Part(); g.add('galvDark', box(0.9, 0.42, 0.12, 0.01), { shade: 0.8 }); g.add('black', box(0.78, 0.3, 0.02, 0).translate(0, 0, 0.056));
      for (let k = 0; k < 5; k++) g.add('galv', box(0.78, 0.012, 0.05, 0.002).rotateX(0.6).translate(0, -0.12 + k * 0.06, 0.07), { shade: 0.7 });
      p.merge(g, (ax + cx) / 2 + cos(yaw) * -0.36 * Math.sign(l), y - 0.12, (az + cz) / 2 + sin(yaw) * 0.36, yaw - PI / 2);
    }
  }
}
