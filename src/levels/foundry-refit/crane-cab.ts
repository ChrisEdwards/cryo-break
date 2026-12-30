// The crane driver's cab: a glazed steel box on four hangers. West is the door and the freight window, east the raked
// windscreen that looks at the pour. Walls are drawn in frames of their own, +z into the cab, x along the wall, y up from the floor.
import { BoxGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { barX, box, join, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { fringe, rime } from '../kit/ice';
import { tiered } from '../../render/tiers';
import { cook } from '../../render/later';
import { coat } from './heat-coat';
import { bolt, buttonBox, cagedLamp, driverSeat, electrics, extinguisher, fan, flask, gaugeStand, glove, handset, signalsCard, tinMug } from './crane-cab-gear';
import { bent } from './soft-shapes';
import { cabSwitch } from './layout';

const { PI, sin, cos } = Math;
const W = -73.8, E = -70.2, N = -30.57, S = -27.57, FLOOR = 16, HEAD = 2.27;
const RAKE = -0.112;
const face = (r: number, d: number, n = 8) => rod(r, d, n).rotateX(PI / 2);
/** A box by its two corners. */
const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c = 0.008) =>
  box(x1 - x0, y1 - y0, z1 - z0, c).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const rivets = (p: Part, x0: number, x1: number, y0: number, y1: number, z: number, step = 0.13) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    p.add('craneOrange', turn([[0.0125, 0], [0.011, 0.005], [0, 0.0085]], 8, { soft: true }).rotateX(z < 0 ? -PI / 2 : PI / 2).translate(x, y, z), { shade: 1.05, wear: 0.77, shadow: false });
  }
};

/** Glass in a black seal, held by a steel frame that shows a real edge on both sides. */
function pane(p: Part, x0: number, x1: number, y0: number, y1: number, seed: number, bars: number[] = []) {
  const w = x1 - x0, h = y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2, r = 0.055;
  const ring = (grow: number, c: number): V2[] => {
    const a = w / 2 + grow, b = h / 2 + grow;
    return [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]];
  };
  const frame = plate(ring(0.072, 0.02), 0.13, { holes: [ring(0, r)], c: 0.007, back: true }).translate(x, y, 0.065);
  p.add('craneOrange', frame, { wear: 0.68, slide: true });
  p.add('rubber', plate(ring(0.014, r), 0.062, { holes: [ring(-0.024, r)], c: 0.008, back: true }).translate(x, y, 0.031));
  p.then((b, m) => b.geo('casting-window', new BoxGeometry(w, h, 0.014).translate(x, y, 0).applyMatrix4(m), { castShadow: false }));
  for (const at of bars) {
    p.add('steelDark', slab(at - 0.021, at + 0.021, y0, y1, -0.032, 0.036), { wear: 1.4 });
    p.add('rubber', slab(at - 0.032, at + 0.032, y0, y1, -0.013, 0.015, 0.004));
  }
  for (const t of [-1, 1])
    for (const [u, v] of [[t * (w / 2 + 0.044), h / 2 - 0.09], [t * (w / 2 + 0.044), 0.09 - h / 2]])
      p.add('railSteel', face(0.009, 0.007, 6).translate(x + u, y + v, 0.064));
  // Rime has crept in from the seal, thickest along the bottom.
  const edges = [x0, ...bars, x1];
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1], c = edges[i], reach = Math.min(0.2, h * 0.36), n = Math.max(1, Math.round((c - a) / 0.3));
    for (let k = 0; k < n; k++) {
      const long = Math.min(c - a, 0.72), u = a + long / 2 + (n > 1 ? ((c - a - long) * k) / (n - 1) : 0), tall = reach * (0.55 + 0.75 * hash(seed, i, k));
      p.decal({ kind: 'frost', w: long, h: tall, seed: seed + k, strength: 0.42 }, u, y0 + tall * 0.32, 0.011 + 0.0012 * k);
      if (h > 0.6 && k % 2 === 0) p.decal({ kind: 'frost', w: long, h: tall * 0.6, seed: seed + k + 1, strength: 0.3 }, u, y1 - tall * 0.16, 0.011 + 0.0012 * k, 0, 0, PI);
    }
  }
}

/** Enamelled lining panels, screwed at the corners, over a dark back. */
function lined(p: Part, x0: number, x1: number, y0: number, y1: number, cols: number, rows: number, z = 0.05) {
  p.add('steelDark', slab(x0, x1, y0, y1, z - 0.034, z - 0.012, 0));
  const w = (x1 - x0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = x0 + w * (i + 0.5), y = y0 + h * (j + 0.5), k = hash(i, j, x0);
      p.add('dispatchCream', box(w - 0.007, h - 0.007, 0.014, 0.0035, { border: 0.24 }).translate(x, y, z), { shade: 0.62 + 0.08 * k, slide: true, wear: 1.2 });
      for (const a of [-1, 1]) for (const c of [-1, 1]) p.add('steel', face(0.0065, 0.004).translate(x + a * (w / 2 - 0.028), y + c * (h / 2 - 0.028), z + 0.006), { shadow: false });
      if (k > 0.45) p.decal({ kind: 'drip', w: w * 0.6, h: h * 0.9, seed: (i + j) % 3, strength: 0.42 * k }, x + 0.06 * (k - 0.7), y, z + 0.007);
    }
}

/** The outside skin: plates lapped under straps, riveted round. */
function skin(p: Part, x0: number, x1: number, y0: number, y1: number, laps: number[] = []) {
  const edges = [x0, ...laps, x1];
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1], c = edges[i];
    p.add('craneOrange', slab(a + 0.002, c - 0.002, y0, y1, -0.075, -0.045, 0.006), { slide: true, shade: 0.96 + 0.09 * hash(i, x0), wear: 1.5 });
    for (const y of [y0 + 0.035, y1 - 0.035]) rivets(p, a + 0.05, c - 0.05, y, y, -0.076);
    for (const x of [a + 0.03, c - 0.03]) rivets(p, x, x, y0 + 0.13, y1 - 0.13, -0.076);
  }
  // Eleven years of drips off the eaves, and what the hangers' bolts bled.
  for (let x = x0 + 0.25, i = 0; x < x1; x += 0.5, i++) {
    const w = Math.min(0.5, x1 - x0), tall = (y1 - y0) * (0.55 + 0.4 * hash(i, x0, 3));
    p.decal({ kind: i % 2 ? 'rust' : 'drip', w, h: tall, seed: i + Math.round(x0 * 3), strength: 0.45 + 0.3 * hash(i, x1), color: i % 2 ? 0x3a1c0e : 0x17130f }, Math.min(x, x1 - w / 2), y1 - tall / 2, -0.0765, PI);
  }
  for (const x of laps) p.add('craneOrange', slab(x - 0.055, x + 0.055, y0, y1, -0.088, -0.072, 0.004), { shade: 0.88, wear: 1.5 });
}

function northWall(quiet: Part) {
  const p = new Part(), q = new Part();
  // Windows either side of the working wall. The ladle hangs beyond the east one.
  pane(p, 0.16, 1.02, 0.94, 2.14, 1);
  pane(p, 2.8, 3.5, 0.94, 2.14, 4);
  pane(p, 2.8, 3.5, 0.12, 0.72, 6);
  lined(p, 0.08, 1.09, 0.1, 0.86, 2, 1);
  for (const [x0, x1] of [[0.05, 1.12]] as const) p.add('dispatchSteel', slab(x0, x1, 0.855, 0.885, -0.02, 0.15), { wear: 1.7 });
  // Cabinet let through the wall: panels stop at its frame.
  lined(p, 1.6, 2.72, 0.1, HEAD, 2, 4);
  lined(p, 1.12, 1.6, 1.86, HEAD, 1, 1);
  skin(p, 0.02, 1.12, 0, 0.86, [0.58]);
  skin(p, 1.61, 2.7, 0, 2.27);
  skin(p, 1.12, 1.61, 1.86, 2.27);
  skin(p, 2.7, 3.58, 0, 0.05);
  p.add('craneOrange', slab(0.02, 3.58, 2.21, 2.33, -0.085, 0.05), { wear: 0.63 });
  p.add('craneOrange', slab(2.7, 3.58, 0.79, 0.87, -0.066, 0.065), { wear: 0.68 });
  p.decal({ kind: 'stencil', text: '07', size: 0.56, color: 0xe5dccb, worn: 0.22 }, 2.27, 1.3, -0.0765, PI);
  p.decal({ kind: 'rust', w: 0.5, h: 0.62, seed: 1, strength: 0.6 }, 0.62, 0.42, -0.0765, PI);
  p.decal({ kind: 'drip', w: 0.7, h: 1.5, seed: 2, strength: 0.7 }, 1.85, 1.45, -0.0765, PI);
  // The cabinet's back stands proud outside, under a drip cap.
  p.add('steelDark', slab(1.11, 1.62, 0.06, 1.88, -0.3, -0.236, 0.02), { wear: 1.2 });
  p.add('steel', slab(1.08, 1.65, 1.88, 1.91, -0.35, -0.07, 0.006), { frost: 0.3 });
  for (let i = 0; i < 7; i++) p.add('black', slab(1.22, 1.51, 0.4 + i * 0.045, 0.417 + i * 0.045, -0.3035, -0.299, 0));
  p.merge(electrics(), 1.365, 0.1, 0.05);
  q.merge(extinguisher(), 2.36, 0.14, 0.058, 0.2);
  // Coat on its peg.
  q.add('steelDark', box(0.085, 0.18, 0.012, 0.006).translate(2.36, 1.82, 0.063));
  q.add('railSteel', tube(bent([[2.36, 1.84, 0.065], [2.36, 1.84, 0.15], [2.36, 1.875, 0.17]], 0.03), 0.0075, 8));
  q.add('railSteel', tube(bent([[2.36, 1.77, 0.065], [2.36, 1.755, 0.105], [2.36, 1.79, 0.118]], 0.025), 0.0065, 8));
  q.merge(coat(2, true), 2.36, 1.86, 0.15, 0, 0, 0.02);
  // Conduit climbs from the cabinet, crosses the ceiling and drops behind the windscreen's head.
  for (let i = 0; i < 6; i++) {
    const x = 1.2 + i * 0.066, r = i === 2 ? 0.021 : 0.0145, z = 0.1, far = 0.34 + i * 0.066;
    q.add(i % 3 ? 'galvDark' : 'steel', tube(bent([[x, 1.85, z], [x, 2.2, z], [x, 2.2, far], [3.52, 2.2, far]], 0.075), r, 10), { wear: 1.4 });
    q.add('railSteel', rod(r * 1.55, 0.035, 8).translate(x, 1.84, z));
  }
  for (const y of [1.98, 2.1]) q.add('steelDark', slab(1.165, 1.565, y, y + 0.022, 0.06, 0.128, 0.004));
  for (const x of [1.85, 2.45, 3.05]) {
    q.add('steelDark', slab(x, x + 0.03, 2.162, 2.176, 0.3, 0.72, 0.004));
    for (const z of [0.3, 0.72]) q.add('steelDark', rod(0.007, 0.1, 6).translate(x + 0.015, 2.17, z));
  }
  quiet.merge(p, W, FLOOR, N, 0);
  quiet.merge(q, W, FLOOR, N, 0);
}

function southWall(quiet: Part) {
  // x runs back from the windscreen toward the door.
  const p = new Part(), q = new Part();
  pane(p, 0.1, 2.5, 0.94, 2.14, 9, [1.26]);
  lined(p, 2.6, 3.52, 0.02, HEAD, 2, 4);
  lined(p, 0.06, 0.95, 0.02, 0.86, 2, 1);
  skin(p, 0.02, 2.6, 0, 0.86, [0.88, 1.74]);
  skin(p, 2.6, 3.58, 0, 2.27);
  p.add('craneOrange', slab(0.02, 3.58, 2.21, 2.33, -0.085, 0.05), { wear: 0.63 });
  p.decal({ kind: 'stencil', text: '07', size: 0.5, color: 0xe5dccb, worn: 0.22 }, 3.09, 1.35, -0.0765, PI);
  // A steel-topped locker fills the space between the seat and the window.
  p.add('craneOrange', slab(0.98, 2.56, 0.07, 0.84, 0.04, 0.32, 0.01), { wear: 0.59, shade: 0.94 });
  p.add('hullBlack', slab(1, 2.54, 0, 0.07, 0.04, 0.27, 0.004));
  for (const [x0, x1] of [[1.0, 1.76], [1.78, 2.54]]) {
    p.add('craneOrange', slab(x0 + 0.008, x1 - 0.008, 0.095, 0.815, 0.322, 0.338, 0.006), { slide: true, wear: 0.81, shade: 1.04 });
    for (const x of [x0 + 0.04, x1 - 0.04]) for (const y of [0.13, 0.455, 0.78]) p.add('railSteel', face(0.008, 0.006, 8).translate(x, y, 0.338));
    p.add('steelDark', tube(bent([[x1 - 0.13, 0.62, 0.336], [x1 - 0.13, 0.62, 0.372], [x1 - 0.13, 0.5, 0.372], [x1 - 0.13, 0.5, 0.336]], 0.02), 0.007, 7));
    p.decal({ kind: 'scuff', w: 0.6, h: 0.2, seed: 2, strength: 0.7, color: 0x231712 }, (x0 + x1) / 2, 0.2, 0.3385);
  }
  p.add('dispatchSteel', slab(0.95, 2.6, 0.84, 0.876, 0.02, 0.375, 0.012), { wear: 1.9 });
  p.add('dispatchSteel', slab(0.95, 2.6, 0.815, 0.842, 0.352, 0.375, 0.006), { wear: 2 });
  p.decal({ kind: 'scuff', w: 0.9, h: 0.26, seed: 1, strength: 0.5, color: 0xb9b2a4 }, 1.85, 0.876, 0.2, 0, -PI / 2);
  q.merge(flask(), 2.06, 0.876, 0.17, 0.7);
  q.merge(tinMug(), 2.2, 0.876, 0.25, -0.5);
  q.merge(glove(3), 2.42, 0.878, 0.22, 0.35);
  q.merge(glove(5), 2.36, 0.905, 0.17, -0.5, 0.12);
  q.merge(signalsCard(), 3.03, 1.6, 0.06, 0, 0, 0.022);
  q.merge(handset(), 2.71, 1.34, 0.058);
  // The fan leans in over the seat from the window's last post.
  q.add('steelDark', box(0.13, 0.17, 0.022, 0.008).translate(2.56, 2.03, 0.075));
  for (const x of [2.515, 2.605]) for (const y of [1.97, 2.09]) q.add('railSteel', face(0.0085, 0.007, 6).translate(x, y, 0.086));
  q.add('steelDark', tube(bent([[2.56, 2.03, 0.08], [2.56, 2.03, 0.3], [2.5, 1.99, 0.37]], 0.06), 0.017, 10));
  q.add('hullBlack', turn([[0, -0.04], [0.032, -0.036], [0.036, 0], [0.032, 0.036], [0, 0.04]], 16).translate(2.5, 1.985, 0.38));
  q.merge(fan(), 2.42, 1.95, 0.5, -0.62, 0.16);
  quiet.merge(p, E, FLOOR, S, PI);
  quiet.merge(q, E, FLOOR, S, PI);
}

function westWall(quiet: Part) {
  // x runs north from the back corner: the button's wall, the freight window, then the doorway.
  const p = new Part();
  lined(p, 0.06, 0.73, 0.02, HEAD, 1, 4);
  skin(p, 0.02, 0.76, 0, 2.27);
  pane(p, 0.84, 1.4, 0.14, 2.14, 12);
  p.add('craneOrange', slab(0.02, 2.98, 2.21, 2.33, -0.085, 0.05), { wear: 0.63 });
  p.add('steel', slab(0.76, 1.47, 0.008, 0.075, -0.07, 0.06), { wear: 1.6 });
  // Door posts, a tread plate on the sill and a rain strip over it.
  for (const x of [1.5, 2.965]) {
    p.add('craneOrange', slab(x - 0.032, x + 0.032, 0, 2.27, -0.085, 0.07), { wear: 0.81 });
    rivets(p, x, x, 0.12, 2.12, -0.086, 0.22);
  }
  p.add('railSteel', slab(1.535, 2.93, -0.012, 0.006, -0.09, 0.09, 0.004), { wear: 2 });
  p.add('steel', slab(1.42, 3.04, 2.235, 2.255, -0.17, -0.08, 0.004), { frost: 0.3 });
  p.add('railSteel', tube(bent([[1.468, 0.72, 0.07], [1.468, 0.74, 0.125], [1.468, 1.42, 0.125], [1.468, 1.44, 0.07]], 0.04), 0.0125, 9), { wear: 2 });
  const [, , z] = cabSwitch;
  p.merge(buttonBox(1.17), S - z, 0, 0.058);
  quiet.merge(p, W, FLOOR, S, PI / 2);
  // Two leaves folded together and hooked back to the landing's rail.
  const door = new Part();
  for (const k of [0, 1]) {
    const leaf = new Part(), y = 0.055;
    leaf.add('dispatchSteel', slab(0, 0.71, y, 0.92, -0.018, 0.018, 0.006), { wear: 1.8, shade: 1.06 });
    for (const s of [-1, 1]) leaf.add('dispatchSteel', slab(0.07, 0.64, y + 0.08, 0.84, s * 0.018 - 0.006, s * 0.018 + 0.006, 0.005), { shade: 1.18, wear: 1.6 });
    leaf.add('dispatchSteel', slab(0, 0.1, 0.9, 2.17, -0.018, 0.018, 0.006), { wear: 1.8 });
    leaf.add('dispatchSteel', slab(0.61, 0.71, 0.9, 2.17, -0.018, 0.018, 0.006), { wear: 1.8 });
    leaf.add('dispatchSteel', slab(0.08, 0.63, 2.06, 2.17, -0.018, 0.018, 0.006), { wear: 1.6 });
    leaf.add('rubber', plate([[0.09, 0.91], [0.62, 0.91], [0.62, 2.07], [0.09, 2.07]], 0.05, { holes: [[[0.125, 0.945], [0.585, 0.945], [0.585, 2.035], [0.125, 2.035]]], back: true }).translate(0, 0, 0.025));
    leaf.then((lb, m) => lb.geo('casting-window', new BoxGeometry(0.47, 1.1, 0.01).translate(0.355, 1.49, 0).applyMatrix4(m), { castShadow: false }));
    for (const s of [-1, 1]) leaf.decal({ kind: 'frost', w: 0.46, h: 0.26, seed: k + 1, strength: 0.8 }, 0.355, 1.07, s * 0.006, s > 0 ? 0 : PI);
    for (const h of [0.24, 1.1, 1.98]) leaf.add('railSteel', rod(0.0125, 0.12, 10).translate(0, h - 0.06, 0.022));
    door.merge(leaf, 0, 0, k * 0.062);
  }
  door.add('railSteel', box(0.045, 0.21, 0.014, 0.005).translate(0.655, 1.03, 0.09));
  door.add('railSteel', tube(bent([[0.655, 1.06, 0.095], [0.655, 1.06, 0.14], [0.55, 1.06, 0.14]], 0.02), 0.0095, 8), { wear: 2 });
  quiet.merge(door, W - 0.09, FLOOR, -29.225, PI);
}

function windscreen(quiet: Part) {
  const p = new Part(), q = new Part();
  // Local x runs south. One sheet's width of mullion stands in the middle, off the driver's line.
  pane(p, 0.13, 2.87, 0.5, 2.12, 15, [1.16]);
  pane(p, 0.13, 2.87, 0.1, 0.38, 19, [1.16]);
  p.add('craneOrange', slab(0.02, 2.98, 0.405, 0.475, -0.085, 0.09), { wear: 0.77 });
  p.add('craneOrange', slab(0.02, 2.98, 2.18, 2.33, -0.07, 0.05), { wear: 0.63 });
  for (const x of [0.035, 2.965]) p.add('craneOrange', slab(x - 0.055, x + 0.055, -0.03, 2.3, -0.085, 0.07), { wear: 0.77 });
  for (const x of [0.035, 2.965]) rivets(p, x, x, 0.1, 2.15, 0.071, 0.24);
  // Two wipers, stopped where the power left them.
  for (const [x, a] of [[0.72, 0.36], [2.0, -0.62]]) {
    const wiper = new Part();
    wiper.add('hullBlack', turn([[0, 0], [0.032, 0], [0.032, 0.03], [0.018, 0.046], [0, 0.048]], 14).rotateX(-PI / 2));
    wiper.add('steelDark', box(0.017, 0.74, 0.01, 0.003).translate(0, -0.37, -0.05));
    wiper.add('rubber', box(0.012, 0.78, 0.028, 0.002).translate(0.025, -0.6, -0.034));
    wiper.add('steelDark', box(0.02, 0.5, 0.01, 0.003).translate(0.025, -0.6, -0.052));
    p.merge(wiper, x, 2.16, -0.055, 0, 0, a);
  }
  // Sun visor, folded half down on its rod.
  q.add('railSteel', tube([[0.62, 2.04, 0.13], [2.2, 2.04, 0.13]], 0.0105, 10, { caps: true }));
  q.add('hullBlack', box(1.5, 0.27, 0.016, 0.006).rotateX(0.3).translate(1.41, 1.91, 0.176), { wear: 1.5 });
  for (const x of [0.72, 1.41, 2.1]) {
    q.add('steelDark', box(0.045, 0.05, 0.05, 0.006).translate(x, 2.04, 0.132));
    q.add('steelDark', box(0.03, 0.02, 0.1, 0.004).translate(x, 2.045, 0.09));
  }
  const m = new Matrix4().makeRotationY(-PI / 2).multiply(new Matrix4().makeRotationX(RAKE)).setPosition(E, FLOOR, N);
  quiet.mergeAt(p, m).mergeAt(q, m);
}

function floorAndCeiling(b: LevelBuilder, p: Part, quiet: Part) {
  p.add('steelDark', slab(W, -71.12, 15.86, 15.976, N, S, 0));
  p.add('dispatchLino', slab(W + 0.05, -71.14, 15.97, FLOOR, N + 0.06, S - 0.05, 0.004), { shade: 0.9 });
  // A stud mat, curled at one corner, where the driver kicked the slag off.
  const mat = new Part(), mw = 1.62, md = 0.98;
  mat.add('rubber', box(mw, 0.012, md, 0.005).translate(0, 0.006, 0), { shade: 1.25 });
  mat.add('rubber', box(mw - 0.02, 0.006, 0.03, 0.002).translate(0, 0.014, md / 2 - 0.02), { shade: 1.4 });
  // The studs go together, so that they can all be let go as you step back.
  const studs = join(...Array.from({ length: 27 * 16 }, (_, k) =>
    turn([[0.0205, 0], [0.0185, 0.0055], [0, 0.0062]], 8).translate(-mw / 2 + 0.05 + (k % 27) * 0.0585, 0.0118, -md / 2 + 0.045 + Math.floor(k / 27) * 0.0585)));
  mat.add('rubber', tiered(cook(studs), 0.0027, () => box(mw - 0.08, 0.004, md - 0.07, 0).translate(0, 0.0125, 0)), { shade: 1.55, shadow: false });
  quiet.merge(mat, -72.42, FLOOR, -29.78, 0.015);
  for (const [x, z, w, h, s] of [[-72.9, -29.05, 0.9, 0.7, 1], [-71.6, -29.25, 0.8, 0.5, 2]] as const) quiet.decal({ kind: 'scuff', w, h, seed: s, strength: 0.6, color: 0x8d857a }, x, FLOOR, z, 0.4, -PI / 2);
  // The driver looks down between his boots at the ladle.
  const glass = new Part();
  glass.then((lb, m) => lb.geo('casting-window', new BoxGeometry(0.8, 0.02, 2.84).applyMatrix4(m), { castShadow: false }));
  glass.add('craneOrange', slab(-0.47, -0.39, -0.06, 0.018, -1.5, 1.5), { wear: 0.9 });
  glass.add('steel', slab(0.39, 0.46, -0.06, 0.02, -1.5, 1.5), { wear: 1.6 });
  for (const s of [-1, 1]) glass.add('steel', slab(-0.4, 0.4, -0.06, 0.02, s * 1.45 - 0.05, s * 1.45 + 0.05), { wear: 1.6 });
  for (const z of [-0.5, 0.48]) glass.add('steel', slab(-0.4, 0.4, -0.085, 0.012, z - 0.022, z + 0.022), { wear: 1.8 });
  for (let i = 0; i < 9; i++) bolt(glass, 0.009, -0.43, 0.018, -1.4 + i * 0.35);
  for (let i = 0; i < 6; i++) {
    glass.decal({ kind: 'frost', w: 0.5, h: 0.24, seed: i, strength: 0.7 }, 0.27, 0.011, -1.2 + i * 0.48, -PI / 2, -PI / 2);
    glass.decal({ kind: 'frost', w: 0.5, h: 0.16, seed: i + 1, strength: 0.55 }, -0.31, 0.011, -1.2 + i * 0.48, PI / 2, -PI / 2);
  }
  p.merge(glass, -70.66, 15.985, -29.07);
  // Ceiling panels on ribs.
  p.add('steelDark', slab(W, E + 0.2, 18.292, 18.31, N, S, 0));
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      p.add('dispatchCream', box(0.95, 0.014, 0.98, 0.004).translate(W + 0.52 + i * 0.965, 18.283, N + 0.52 + j * 0.985), { shade: 0.42 + 0.06 * hash(i, j, 4), slide: true });
  for (let i = 1; i < 4; i++) p.add('steelDark', slab(W + 0.02 + i * 0.965, W + 0.055 + i * 0.965, 18.262, 18.282, N + 0.05, S - 0.05, 0.004));
  quiet.decal({ kind: 'bloom', w: 1.2, h: 1.1, seed: 1, strength: 0.75, color: 0x1c120a }, -71.9, 18.276, -28.85, 0, PI / 2);
}

function roof(b: LevelBuilder, p: Part) {
  const long = 4.02, x0 = -73.96;
  // Seen along x: eaves turned down, then one shallow arch.
  const arch = (lift: number): V2[] => Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [1.67 * t, 18.44 + lift + 0.26 * (1 - Math.abs(t) ** 2.4)]; });
  const shell: V2[] = [[1.67, 18.33], ...arch(0).reverse(), [-1.67, 18.33]];
  p.add('craneOrange', barX(shell, long, { bevel: 0.012 }).translate(x0, 0, -29.07), { frost: 0.12, wear: 0.59 });
  for (const x of [0.02, 0.98, 1.96, 2.94, 3.94]) {
    const strap: V2[] = [...arch(0.012).reverse(), ...arch(-0.03)];
    p.add('craneOrange', barX(strap, 0.075, { bevel: 0.004 }).translate(x0 + x, 0, -29.07), { shade: 0.88, frost: 0.2, wear: 0.77 });
  }
  for (const s of [-1, 1]) {
    const z = -29.07 + s * 1.68;
    p.add('steel', slab(x0, x0 + long, 18.32, 18.36, z - 0.03, z + 0.03, 0.006), { frost: 0.25 });
    fringe(p, [x0 + 0.05, 18.32, z + s * 0.012], [x0 + long - 0.05, 18.32, z + s * 0.012], { max: 0.26, density: 11, seed: s + 5, cover: 0.62 });
    rime(p, [x0, 18.45, z], [x0 + long, 18.45, z], { r: 0.022, seed: s + 3, cover: 0.55 });
  }
  fringe(p, [x0 + long + 0.02, 18.32, N], [x0 + long + 0.02, 18.32, S], { max: 0.2, density: 11, seed: 9, cover: 0.55 });
  // Ventilator: a finned cowl that once turned.
  const vent = new Part();
  vent.add('galvDark', turn([[0.2, 0], [0.2, 0.02], [0.15, 0.03], [0.15, 0.12], [0.165, 0.13]], 28), { wear: 1.4 });
  for (let i = 0; i < 24; i++)
    vent.add('galv', box(0.008, 0.2, 0.052, 0.002).rotateY(0.72).translate(0.178, 0.235, 0).rotateY((i * PI) / 12), { shade: 0.86, wear: 1.5 });
  vent.add('black', turn([[0.15, 0.13], [0.15, 0.34]], 20));
  vent.add('galv', turn([[0.175, 0.33], [0.215, 0.332], [0.215, 0.35], [0.17, 0.4], [0.08, 0.432], [0, 0.44]], 28, { soft: true }), { frost: 0.24 });
  for (let i = 0; i < 6; i++) bolt(vent, 0.01, 0.182 * cos(i * 1.047), 0.02, 0.182 * sin(i * 1.047));
  p.merge(vent, -72.12, 18.69, -29.25);
  // Air horn, beam lamp and the pipes that feed them.
  const horn = new Part();
  horn.add('steel', turn([[0.026, 0], [0.028, 0.16], [0.036, 0.25], [0.058, 0.32], [0.098, 0.365], [0.103, 0.366], [0.097, 0.36], [0.052, 0.312], [0.03, 0.25], [0.02, 0.16], [0, 0.15]], 26, { soft: true }), { wear: 1.7 });
  horn.add('hullBlack', turn([[0, -0.075], [0.055, -0.07], [0.062, -0.04], [0.06, -0.01], [0.03, 0.006]], 20, { soft: true }));
  p.merge(horn, -72.62, 18.86, -30.0, 0, -PI / 2 + 0.05);
  p.add('steelDark', slab(-72.65, -72.59, 18.6, 18.86, -29.98, -29.94));
  p.add('hullBlack', box(0.34, 0.2, 0.2, 0.03).translate(-71.35, 18.72, -30.42), { wear: 1.5 });
  p.lens(box(0.27, 0.13, 0.02, 0.008).translate(-71.35, 18.72, -30.528), 0xffc67c, 2.2);
  for (let i = -2; i <= 2; i++) p.add('hullBlack', tube(bent([[-71.35 + i * 0.058, 18.63, -30.51], [-71.35 + i * 0.058, 18.63, -30.56], [-71.35 + i * 0.058, 18.81, -30.56], [-71.35 + i * 0.058, 18.81, -30.51]], 0.02, 3), 0.006, 6));
  p.add('steelDark', slab(-71.45, -71.25, 18.52, 18.63, -30.45, -30.35));
  for (const [i, z] of [-28.6, -28.52, -28.44].entries())
    p.add(i ? 'galvDark' : 'steel', tube(bent([[-73.72, 20.2, z - 0.1], [-73.72, 18.78 + i * 0.01, z], [-72.5 + i * 0.09, 18.77 + i * 0.01, z], [-72.3 + i * 0.06, 18.77, -29.0], [-72.3 + i * 0.06, 18.6, -29.0]], 0.13), i ? 0.021 : 0.034, 10), { frost: 0.16, wear: 1.4 });
  for (const x of [-73.4, -72.85]) p.add('steelDark', slab(x, x + 0.03, 18.63, 18.82, -28.68, -28.38));
  b.physics_box([-71.95, 18.42, -29.07], [2.01, 0.14, 1.67]);
  b.physics_box([-71.95, 18.62, -29.07], [2.01, 0.08, 0.95]);
}

/** Two cross-beams clamped under the crane's chords, four posts down to shoes on the cab's own frame. */
function hanger(p: Part) {
  const beam: V2[] = [[-0.085, -0.13], [0.085, -0.13], [0.085, -0.105], [0.013, -0.105], [0.013, 0.105], [0.085, 0.105], [0.085, 0.13], [-0.085, 0.13], [-0.085, 0.105], [-0.013, 0.105], [-0.013, -0.105], [-0.085, -0.105]];
  for (const [x, chord] of [[-73.55, 20.67], [-70.55, 20.5]]) {
    const y = chord - 0.3 - 0.13, from = -31.95, to = -27.3;
    const run = new Part();
    // The I-section lies along z.
    run.add('steelDark', barX(beam, to - from, { bevel: 0.004 }).rotateY(-PI / 2), { frost: 0.12, wear: 1.4 });
    p.merge(run, x, y, from);
    for (const z of [-31.62, -28.38]) {
      p.add('steelDark', slab(x - 0.2, x + 0.2, y + 0.13, y + 0.165, z - 0.19, z + 0.19));
      for (const u of [-0.14, 0.14]) for (const v of [-0.135, 0.135]) {
        p.add('railSteel', rod(0.017, 0.62, 8).translate(x + u, y + 0.08, z + v * 1.9));
        bolt(p, 0.026, x + u, y + 0.165, z + v * 1.9);
      }
    }
    for (const z of [-30.34, -27.86]) {
      const foot = 18.62, top = y - 0.13;
      p.add('craneOrange', slab(x - 0.075, x + 0.075, foot, top, z - 0.075, z + 0.075, 0.012), { wear: 0.72, slide: true });
      for (const [h, up] of [[foot, 1], [top, -1]] as const) {
        const y0 = up > 0 ? h - 0.035 : h - 0.03;
        p.add('craneOrange', slab(x - 0.19, x + 0.19, y0, y0 + 0.035, z - 0.19, z + 0.19), { wear: 0.81, shade: 0.9 });
        for (const s of [-1, 1]) {
          p.add('craneOrange', plate([[0.07, 0], [0.175, 0], [0.07, 0.2]], 0.018, { back: true }).rotateY(s > 0 ? 0 : PI).rotateX(up > 0 ? 0 : PI).translate(x, up > 0 ? h : h - 0.03, z + 0.009 * s * up));
          for (const v of [-0.145, 0.145]) bolt(p, 0.022, x + s * 0.145, up > 0 ? h : h - 0.066, z + v);
        }
      }
      p.add('steel', slab(x - 0.115, x + 0.115, 18.42, 18.6, z - 0.115, z + 0.115, 0.012), { frost: 0.2 });
    }
    // Flat braces, bolted where they cross.
    for (const s of [-1, 1]) {
      const a: V3 = [x + s * 0.09, 18.78, s > 0 ? -30.28 : -27.92], c: V3 = [x + s * 0.09, y - 0.22, s > 0 ? -27.92 : -30.28];
      const l = Math.hypot(c[1] - a[1], c[2] - a[2]);
      p.add('steelDark', box(0.016, 0.075, l, 0.004).rotateX(-Math.atan2(c[1] - a[1], c[2] - a[2])).translate(a[0], (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), { wear: 1.5 });
    }
    p.add('railSteel', rod(0.026, 0.22, 8).rotateZ(PI / 2).translate(x + 0.11, (18.78 + y - 0.22) / 2, -29.1));
  }
  for (const z of [-30.34, -27.86]) for (const s of [-1, 1]) {
    const a = [-73.45, s > 0 ? 18.8 : 19.98], c = [-70.65, s > 0 ? 19.86 : 18.8], y0 = z - 0.03 * s;
    p.add('steelDark', box(Math.hypot(c[0] - a[0], c[1] - a[1]), 0.07, 0.016, 0.004).rotateZ(Math.atan2(c[1] - a[1], c[0] - a[0])).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, y0), { wear: 1.5 });
  }
}

/** The frame the floor stands on, seen from the hall. */
function underframe(p: Part) {
  for (const x of [-73.72, -72.4, -71.12, -70.25]) p.add('steelDark', slab(x - 0.07, x + 0.07, 15.63, 15.86, N - 0.03, S + 0.03), { frost: 0.12 });
  for (const z of [N, S]) {
    p.add('craneOrange', slab(W - 0.05, E + 0.03, 15.66, 15.99, z - 0.075, z + 0.075, 0.012), { wear: 0.68 });
    fringe(p, [W, 15.66, z], [E, 15.66, z], { max: 0.24, density: 8, seed: z, cover: 0.5 });
  }
  for (const x of [W, E]) p.add('craneOrange', slab(x - 0.06, x + 0.06, 15.66, 15.98, N, S, 0.012), { wear: 0.68 });
}

export function craneCab(b: LevelBuilder) {
  const p = new Part(), quiet = new Part();
  northWall(quiet);
  southWall(quiet);
  westWall(quiet);
  windscreen(quiet);
  floorAndCeiling(b, p, quiet);
  roof(b, quiet);
  hanger(quiet);
  underframe(quiet);
  // What throws the shadows: the walls' plain sheets, inside their skins, and the two big things on the floor.
  for (const [x0, x1, y0, y1, z] of [[W, -72.85, 16, 16.85, N], [-72.19, -71.1, 16, 18.2, N], [-72.7, -72.19, 17.88, 18.2, N], [-71.1, E, 18.1, 18.3, N], [W, -72.8, 16, 18.2, S], [-72.8, E, 16, 16.85, S], [-72.8, E, 18.15, 18.3, S]])
    p.add('steelDark', slab(x0, x1, y0, y1, z - 0.02, z + 0.006, 0));
  p.add('steelDark', slab(W - 0.02, W + 0.006, 16, 18.2, -28.31, S, 0));
  p.add('steelDark', slab(-73.9, -69.95, 18.315, 18.33, -30.6, -27.5, 0));
  quiet.merge(driverSeat(), -71.97, FLOOR, -28.52, -0.06);
  // Its shadow comes from plain blocks hidden inside it.
  const bulk = new Part();
  bulk.add('hullBlack', box(0.045, 0.98, 0.5, 0).rotateZ(0.13).translate(-0.33, 1.0, 0)).add('hullBlack', box(0.5, 0.1, 0.5, 0).translate(0.02, 0.52, 0)).add('hullBlack', rod(0.17, 0.4, 10));
  for (const s of [-1, 1]) bulk.add('hullBlack', box(0.62, 0.1, 0.2, 0).translate(0.1, 0.665, s * 0.43));
  p.merge(bulk, -71.97, FLOOR, -28.52, -0.06);
  quiet.merge(gaugeStand(1.02), -70.78, FLOOR + 1.02, -29.0, -PI / 2 - 0.14, -0.16);
  quiet.merge(cagedLamp(), -71.78, 18.276, -29.02);
  quiet.add('steelDark', tube(bent([[-71.78, 18.245, -28.88], [-71.78, 18.245, -27.9], [-71.9, 18.245, -27.68]], 0.06), 0.012, 8));
  p.lamp(-72.05, 17.62, -29.2, 0xffbc7c, 8.5, 5.2);

  // The same walls as ever to walk and shoot against.
  for (const z of [N, S]) {
    b.physics_box([-72, 17.2, z], [1.8, 1.2, 0.05]);
    b.surface([W, FLOOR, z - 0.05], [E, 18.4, z + 0.05], 'steel');
  }
  b.physics_box([-72.46, 15.93, -29.07], [1.34, 0.07, 1.5]);
  b.surface([W, 15.86, N], [-71.12, FLOOR, S], 'steel');
  b.box([-71.12, 15.91, N], [E, FLOOR, S], 'casting-window');
  b.physics.addStaticBox(new Vector3(-70.07, 17.18, -29.07), new Vector3(0.017, 1.19, 1.5), new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), RAKE));
  b.physics_box([-73.81, 17.19, (S - 29.1) / 2], [0.03, 1.19, 0.765]);
  b.physics_box([-71.97, 16.62, -28.5], [0.46, 0.62, 0.54]);
  b.physics_box([-71.95, 16.43, S - 0.18], [0.8, 0.44, 0.19]);
  b.physics_box([cabSwitch[0] - 0.12, 16.6, cabSwitch[2]], [0.2, 0.6, 0.29]);
  p.place(b, [0, 0, 0]);
  quiet.place(b, [0, 0, 0], 0, { shadow: false });
}

/** Open grating pinned to a bracket off the crane: the last steps before the door. */
export function cabLanding(b: LevelBuilder) {
  const p = new Part(), x0 = -76.98, x1 = -73.82, z0 = -32.03, z1 = -29.29, y = FLOOR;
  const grid = new Part(), across = z1 - z0 - 0.16;
  for (let i = 1; i < 46; i++) grid.add('galv', box(0.007, 0.034, across, 0).translate(x0 + 0.06 + ((x1 - x0 - 0.12) * i) / 46, y - 0.019, (z0 + z1) / 2), { wear: 1.5, frost: 0.08 });
  for (let i = 1; i < 28; i++) grid.add('galv', box(x1 - x0 - 0.12, 0.012, 0.008, 0).translate((x0 + x1) / 2, y - 0.012, z0 + 0.08 + (across * i) / 28), { wear: 1.5, frost: 0.08 });
  grid.place(b, [0, 0, 0], 0, { shadow: false });
  const channel: V2[] = [[0, -0.2], [0.09, -0.2], [0.09, -0.182], [0.016, -0.182], [0.016, -0.018], [0.09, -0.018], [0.09, 0], [0, 0]];
  p.add('galvDark', barX(channel.map(([z, h]): V2 => [-z, h]), x1 - x0, { bevel: 0.004 }).translate(x0, y, z1 + 0.05), { frost: 0.14, wear: 1.5 });
  p.add('galvDark', barX(channel, x1 - x0, { bevel: 0.004 }).translate(x0, y, z0 - 0.05), { frost: 0.14, wear: 1.5 });
  for (const x of [x0 + 0.03, x1 - 0.03, -75.9, -74.86]) p.add('galvDark', slab(x - 0.03, x + 0.03, y - 0.2, y - 0.04, z0, z1, 0.006), { frost: 0.12 });
  fringe(p, [x0, y - 0.2, z0 - 0.04], [x1, y - 0.2, z0 - 0.04], { max: 0.3, density: 8, seed: 3, cover: 0.55 });
  const posts = (a: V3, c: V3) => {
    b.physics.addRail(new Vector3(...a), new Vector3(...c), 0.98);
    const A = new Vector3(...a), C = new Vector3(...c), n = Math.max(1, Math.round(A.distanceTo(C) / 1.05));
    const at = (t: number, h: number) => { const v = A.clone().lerp(C, t); return [v.x, v.y + h, v.z] as V3; };
    for (const [h, r] of [[0.96, 0.027], [0.5, 0.019]]) p.add('galv', tube([at(0, h), at(1, h)], r, 12, { caps: true }), { frost: 0.12, wear: 1.7 });
    const along = Math.atan2(C.x - A.x, C.z - A.z);
    p.add('galvDark', box(0.012, 0.13, A.distanceTo(C), 0.003).rotateY(along).translate(...at(0.5, 0.075)), { wear: 1.5 });
    for (let i = 0; i <= n; i++) {
      const [x, , z] = at(i / n, 0);
      p.add('galv', rod(0.024, 0.96, 12).translate(x, y, z), { wear: 1.6 });
      p.add('galvDark', slab(x - 0.055, x + 0.055, y, y + 0.014, z - 0.055, z + 0.055, 0.004));
      for (const u of [-1, 1]) bolt(p, 0.009, x + u * 0.038, y + 0.014, z + 0.036 * u);
      for (const h of [0.5, 0.96]) p.add('steelDark', turn([[0.034, -0.026], [0.037, -0.018], [0.037, 0.018], [0.034, 0.026]], 14).translate(x, y + h, z));
    }
  };
  posts([x0, y, z0], [x1, y, z0]);
  posts([x0, y, z1], [-75.02, y, z1]);
  posts([-74.6, y, z1], [x1 - 0.08, y, z1]);
  b.physics.addRail(new Vector3(-75.02, y, z1), new Vector3(-74.6, y, z1), 0.98);
  posts([x1, y, z0], [x1, y, N - 0.12]);
  posts([x0, y, z0], [x0, y, z1]);
  // Two struts carry the outer edge from the crane's chord. Fork, pin and turnbuckle at each foot.
  for (const [z, chord] of [[z0, -31.62], [z1, -28.38]]) {
    const foot = new Vector3(-76.6, y - 0.05, z + (z < -30 ? -0.12 : 0.12)), head = new Vector3(-76.6, 20.62, chord), way = head.clone().sub(foot).normalize();
    const on = (t: number) => foot.clone().addScaledVector(way, t).toArray();
    p.add('galv', tube([on(0.34), on(foot.distanceTo(head) - 0.1)], 0.052, 16), { frost: 0.1, wear: 1.4 });
    p.add('steelDark', tube([on(0.2), on(0.46)], 0.068, 14, { caps: true }), { wear: 1.5 });
    p.add('railSteel', tube([on(0.46), on(0.52)], 0.078, 6, { caps: true }));
    for (const s of [-1, 1]) p.add('steelDark', slab(-76.6 + s * 0.05 - 0.013, -76.6 + s * 0.05 + 0.013, y - 0.16, y + 0.25, foot.z - 0.075, foot.z + 0.075, 0.008), { wear: 1.7 });
    p.add('railSteel', rod(0.034, 0.2, 14).rotateZ(PI / 2).translate(-76.5, y - 0.02, foot.z));
    p.add('railSteel', rod(0.052, 0.022, 6).rotateZ(PI / 2).translate(-76.49, y - 0.02, foot.z));
    p.add('steelDark', slab(-76.76, -76.44, y - 0.24, y - 0.12, Math.min(z, foot.z) - 0.06, Math.max(z, foot.z) + 0.06, 0.008));
    p.add('steelDark', box(0.34, 0.03, 0.3, 0.006).translate(-76.6, 20.6, chord));
  }
  p.place(b, [0, 0, 0]);
  b.physics_box([(x0 + x1) / 2, 15.89, (z0 + z1) / 2], [(x1 - x0) / 2, 0.11, (z1 - z0) / 2]);
  b.surface([x0, 15.78, z0], [x1, y, z1], 'grate');
}
