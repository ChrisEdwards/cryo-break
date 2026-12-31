// What the stores crew kept against the gallery's long wall, one job to each gap between the racks, and the water main
// over it that froze and split. Local frame: x to the right as you face the wall, y from the deck, z out of the wall.
import { BoxGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { collidersOnly } from '../kit/paint';
import { fringe, glaze, puddle, rime, skirt } from '../kit/ice';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { flange, handwheel, pipe, support } from '../kit/pipes';
import { ball, box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { gallery, ingot } from './layout';

const { PI, sin, cos, hypot, atan2 } = Math;
const WALL = 78.6 * cos(PI / 360) - 0.2, DECK = 2;
type Stand = { q: Part; /** Solid: x, width, depth, height. */ solid?: [number, number, number, number][] };

export function galleryStores(b: LevelBuilder, p: Part) {
  const gaps: [number, () => Stand][] = [[-17, dunnage], [-13, steps], [-9, burst], [-5, switchgear], [-1, bars], [3, firePoint], [7, board], [11, bottles], [21.6, skip]];
  const solids: [number, number, number, BoxGeometry][] = [];
  const put = ({ q, solid = [] }: Stand, x: number, z: number, yaw: number) => {
    p.merge(q, x, DECK, z, yaw);
    for (const [i, [sx, w, d]] of solid.entries()) p.shade(w, d, x + sx * cos(yaw) + (d / 2) * sin(yaw), DECK + 0.004 * i, z - sx * sin(yaw) + (d / 2) * cos(yaw), 0.8, yaw);
    for (const [sx, w, d, h] of solid) solids.push([x, z, yaw, new BoxGeometry(w, h, d).translate(sx, h / 2, d / 2) as BoxGeometry]);
  };
  for (const [a, make] of gaps) { const [x, z] = ingot(a, WALL); put(make(), x, z, (a * PI) / 180 + PI); }
  // The angled end of the inner wall, by the winch: three bays between the frames.
  const i = gallery.findIndex(([x, z]) => x === -56 && z === 8), [ax, az] = gallery[i]!, [cx, cz] = gallery[i + 1]!;
  const L = hypot(cx - ax, cz - az), ux = (cx - ax) / L, uz = (cz - az) / L, yaw = atan2(-uz, ux) + PI;
  const inner = (t: number): [number, number] => [ax + ux * t + sin(yaw) * 0.2, az + uz * t + cos(yaw) * 0.2];
  put(trackSpares(), ...inner(1.77), yaw);
  put(patched(), ...inner(5.3), yaw);
  collidersOnly(b, () => { for (const [x, z, a, g] of solids) blockMesh(b, 'cover', g.rotateY(a).translate(x, DECK, z)); });
  main(p);
}

/** The main, over the racks and under the lamps, from wall to wall. */
function main(p: Part) {
  const at = (a: number, y: number, off = 0.42): V3 => { const [x, z] = ingot(a, WALL - off); return [x, DECK + y, z]; };
  const arc = Array.from({ length: 46 }, (_, i) => at(-22.5 + i, 8.1));
  const line = pipe(p, [at(-22.5, 8.1, -0.2), ...arc, at(22.5, 8.1, -0.2)], 0.15, { paint: 'fireOxide', flange: 0, seg: 14, at: [5.4, 13.5, 21.6, 29.7, 37.8, 45.9, 54], joint: 'castDark', frost: 0.12 });
  for (let a = -21; a <= 21; a += 4) {
    const [x, z] = ingot(a, WALL - 0.42), [wx, wz] = ingot(a, WALL);
    support(p, { at: [x, DECK + 8.1, z], dir: [cos((a * PI) / 180), 0, -sin((a * PI) / 180)] }, 0.15, { kind: 'wall', reach: 0.42, toward: [wx - x, 0, wz - z], paint: 'steelDark', far: true });
  }
  // It froze on either side of the branch that split.
  for (const [u, v] of [[-13.5, -9.6], [-8.4, -5.5]] as const) for (let a = u; a < v; a += 1) fringe(p, at(a, 7.95), at(Math.min(v, a + 1), 7.95), { max: 0.5, cover: 0.6, seed: a, far: true });
  return line;
}

const bar = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, c = 0.006, shade = 1) => q.add(m, box(w, h, d, c).translate(x, y, z), { wear: 1.4, shade });

/** A branch down to the wash-down point. The joint at head height went, and eleven years of drip stands under it. */
function burst(): Stand {
  const q = new Part(), z = 0.34, r = 0.075;
  q.add('fireOxide', tube([[0, 8.0, 0.42], [0, 7.6, 0.4], [0, 7.2, z]], r, 14), { frost: 0.25 });
  pipe(q, [[0, 7.2, z], [0, 4.16, z]], r, { paint: 'fireOxide', flange: 1.5, joint: 'castDark', frost: 0.3 });
  // The two halves no longer meet: the lower one dropped and leans out.
  flange(q, { at: [0, 4.12, z], dir: [0, 1, 0] }, r, { paint: 'castDark', frost: 0.4 });
  pipe(q, [[0.11, 3.86, z + 0.09], [0.04, 1.5, z + 0.01], [0.04, 0.95, z + 0.01], [0.04, 0.95, z + 0.36]], r, { paint: 'fireOxide', flange: 0, frost: 0.3 });
  q.add('castDark', turn([[r * 0.98, 0], [r * 1.5 + 0.02, 0.004], [r * 1.5 + 0.02, 0.022], [r * 1.05, 0.034]], 20).rotateZ(0.05).rotateX(0.12).translate(0.11, 3.86, z + 0.09), { frost: 0.4 });
  // Torn lips round the split.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2, h = 0.05 + 0.13 * hash(i, 71);
    q.add('castSteel', plate([[-0.026, 0], [0.026, 0], [0.012, h * 0.7], [-0.004, h]], 0.004, { back: true, c: 0 }).rotateX(0.5 + 0.6 * hash(i, 5)).translate(0, 0, r).rotateY(a).translate(0.11, 3.885, z + 0.09), { shade: 0.7 });
  }
  for (const y of [6.3, 2.7]) support(q, { at: [y < 3 ? 0.075 : 0, y, y < 3 ? z + 0.05 : z], dir: [0, 1, 0] }, r, { kind: 'wall', reach: z, toward: [0, 0, -1], paint: 'steelDark' });
  q.merge(handwheel(0.15, 'red', 0.3), 0.04, 1.28, z + 0.12);
  q.add('castDark', ball(0.13, 14, 9).translate(0.04, 1.28, z + 0.01), { frost: 0.3 });
  q.add('brass', turn([[0.05, 0], [0.062, 0.02], [0.062, 0.06], [0.045, 0.07]], 14).rotateX(PI / 2).translate(0.04, 0.95, z + 0.36));
  // Ice: a cascade on the tile, a second skin beside it, a column down the pipe, and the pool.
  for (const [w, h, x, y, seed, thick] of [[0.95, 4.2, 0.12, 4.2, 3, 1], [0.8, 4.4, -0.42, 3.95, 8, 0.9], [0.74, 4.1, 0.62, 3.9, 12, 0.9], [0.62, 3.1, -0.92, 3.55, 21, 0.7], [0.55, 2.7, 1.08, 3.4, 17, 0.62]] as const)
    glaze(q, w, h, x, y, 0.012 + 0.02 * thick, seed, { thick });
  q.ice(tube([[0.1, 3.84, z + 0.13], [0.13, 3.2, z + 0.12], [0.06, 2.4, z + 0.1], [0.1, 1.7, z + 0.09], [0.05, 0.9, z + 0.1], [0.09, 0.05, z + 0.12]], (t) => 0.05 + 0.055 * sin(t * PI) + 0.024 * sin(t * 23) + 0.1 * t ** 5, 12), 0.9);
  for (let i = 0; i < 7; i++) {
    const x = pick(-0.85, 0.95, 5, i), h = 0.1 + 0.42 * hash(5, i, 2);
    q.ice(turn([[0.09 + h * 0.13, 0], [0.06 + h * 0.07, h * 0.45], [0.035, h * 0.85], [0, h]], 9, { soft: true }).translate(x, 0, pick(0.16, 0.62, 5, i, 3)), 0.95);
  }
  puddle(q, 1.55, 1.0, 0.1, 0.006, 0.95, 4);
  skirt(q, -1.35, 1.45, 0, 0.02, { height: 0.24, reach: 0.42, seed: 6 });
  rime(q, [-0.05, 4.16, z + 0.05], [0.07, 4.16, z + 0.05], { r: 0.05, seed: 2 });
  q.decal({ kind: 'rust', w: 1.1, h: 2.1, seed: 4, strength: 0.7 }, 0.2, 5.0, 0.012);
  q.lamp(-0.7, 2.6, 1.9, 0xffe2c0, 20, 7);
  return { q, solid: [[0.05, 0.5, 0.6, 2]] };
}

/** Rolling steps for the upper shelves. */
function steps(): Stand {
  const q = new Part(), n = 11, run = 0.225, rise = 0.29, x0 = -1.42, z0 = 0.2, w = 0.66, zc = z0 + w / 2, top = n * rise, xt = x0 + n * run;
  for (const s of [-1, 1]) {
    const z = zc + (s * w) / 2;
    q.add('foundryAmber', tube([[x0, 0.16, z], [xt, top, z]], 0.032, 8), { wear: 1.3, shade: 0.8 });
    q.add('foundryAmber', tube([[xt, 0.16, z], [xt, top + 1.05, z], [xt + 0.68, top + 1.05, z], [xt + 0.68, 0.16, z]], 0.028, 8), { wear: 1.3, shade: 0.8 });
    q.add('foundryAmber', tube([[x0, 0.16, z], [xt + 0.68, 0.16, z]], 0.03, 8), { wear: 1.3, shade: 0.8 });
    q.add('foundryAmber', tube([[x0 + 0.12, 0.34, z], [x0 + 0.12, 1.2, z], [xt, top + 1.05, z]], 0.02, 8), { wear: 1.5, shade: 0.8 });
    for (const [y0, y1] of [[0.16, 1.7], [1.7, top]] as const) q.add('foundryAmber', tube([[xt, y0, z], [xt + 0.68, y1, z]], 0.017, 6), { wear: 1.2, shade: 0.75 });
    for (const x of [x0 + 0.08, xt + 0.6]) {
      q.add('rubber', rod(0.075, 0.045, 18).rotateX(PI / 2).translate(x, 0.075, z - 0.022));
      q.add('steelDark', box(0.1, 0.09, 0.07, 0.008).translate(x, 0.128, z));
    }
  }
  for (let i = 1; i <= n; i++) {
    const wide = i === n ? 0.7 : 0.24;
    q.add('deckPerf', box(wide, 0.03, w - 0.05, 0.005).translate(i === n ? xt + 0.34 : x0 + i * run, i * rise, zc), { shade: 0.9 });
    q.add('railSteel', box(0.012, 0.034, w - 0.05, 0.003).translate((i === n ? xt : x0 + i * run - 0.12) - 0.004, i * rise, zc), { shade: 0.8, wear: 1.6 });
  }
  q.add('foundryAmber', tube([[xt + 0.68, top + 0.55, zc - w / 2], [xt + 0.68, top + 0.55, zc + w / 2]], 0.02, 8), { shade: 0.8 });
  // A shelf tag and a pair of gloves left on the top tread.
  for (const s of [0, 1]) q.add('leather', box(0.12, 0.035, 0.22, 0.014).rotateY(0.5 - s * 0.9).translate(xt + 0.28 + s * 0.13, top + 0.036 + s * 0.012, zc + 0.05), { shade: 0.8 });
  return { q, solid: [[(x0 + xt + 0.68) / 2 + 0.4, 2.4, 0.95, 3.2]] };
}

/** Long bar stood on end in a fingered rack, a chain across it. */
function bars(): Stand {
  const q = new Part(), W = 2.5;
  bar(q, 'castDark', 0, 0.09, 0.42, W + 0.2, 0.18, 0.66);
  bar(q, 'storeTimber', 0, 0.2, 0.42, W, 0.05, 0.54, 0.008, 0.5);
  for (const s of [-1, 1]) {
    bar(q, 'foundryOrange', (s * W) / 2, 2.4, 0.09, 0.13, 4.8, 0.14);
    bar(q, 'foundryOrange', (s * W) / 2, 0.55, 0.4, 0.09, 0.75, 0.56);
  }
  for (const y of [1.35, 3.1, 4.6]) {
    bar(q, 'steelDark', 0, y, 0.12, W, 0.13, 0.09);
    for (let i = 0; i <= 5; i++) {
      const x = -W / 2 + (i * W) / 5;
      q.add('railSteel', tube([[x, y, 0.12], [x, y, y < 2 ? 0.55 : 0.42], [x, y + 0.08, y < 2 ? 0.58 : 0.45]], 0.019, 8), { shade: 0.65, wear: 1.5 });
    }
  }
  const kinds: { r: number; seg: number; paint: Paint; n: number; h: number }[] = [
    { r: 0.045, seg: 14, paint: 'railSteel', n: 7, h: 5.6 }, { r: 0.075, seg: 6, paint: 'castSteel', n: 3, h: 4.9 }, { r: 0.03, seg: 10, paint: 'rustChip', n: 9, h: 6.1 }, { r: 0.06, seg: 14, paint: 'steelDark', n: 2, h: 4.2 }, { r: 0.05, seg: 4, paint: 'castGrey', n: 5, h: 5.2 },
  ];
  kinds.forEach(({ r, seg, paint, n, h }, k) => {
    for (let i = 0; i < n; i++) {
      const slot = W / 5, x = -W / 2 + k * slot + r + 0.03 + ((i % Math.max(1, Math.floor((slot - 0.06) / (2.1 * r)))) * 2.1 * r), row = Math.floor(i / Math.max(1, Math.floor((slot - 0.06) / (2.1 * r)))), l = h - 1.4 * hash(k, i) ** 2;
      const lean = 0.024 + 0.012 * hash(k, i, 3);
      q.add(paint, rod(r, l, seg).rotateY(hash(i, k)).rotateX(-lean).rotateZ(pick(-0.012, 0.012, i, k)).translate(x, 0.226, 0.29 + row * 2.1 * r + lean * 1.6), { shade: pick(0.62, 0.95, k, i), wear: 1.2, slide: true });
      // Cut ends dipped in paint, so nobody mixes the grades.
      q.add((['pipeBlue', 'pipeYellow', 'red', 'white', 'hoseGreen'] as const)[k]!, rod(r + 0.002, 0.16, seg).rotateY(hash(i, k)).rotateX(-lean).translate(x, 0.23, 0.29 + row * 2.1 * r + lean * 1.6), { shade: 0.6, wear: 1.8 });
    }
  });
  const chain = Array.from({ length: 23 }, (_, i): V3 => [-W / 2 + (i * W) / 22, 1.62 - 0.4 * (1 - ((i - 11) / 11) ** 2), 0.66]);
  q.add('railSteel', tube(chain, 0.016, 6), { shade: 0.55 });
  return { q, solid: [[0, W + 0.2, 0.8, 5]] };
}

/** What stands in which rack: a painted board with tally discs. */
function board(): Stand {
  const q = new Part(), W = 2.9, H = 1.72, y = 1.98;
  bar(q, 'steelDark', 0, y, 0.05, W + 0.12, H + 0.12, 0.08);
  bar(q, 'vaultGreen', 0, y, 0.1, W, H, 0.03, 0.004, 0.8);
  for (const s of [-1, 1]) bar(q, 'steelDark', s * 1.2, 0.56, 0.07, 0.07, 1.16, 0.07);
  for (let i = 0; i < 10; i++) {
    const x = -W / 2 + 0.2 + i * 0.278, bay = 37 - i * 4;
    q.decal({ kind: 'stencil', text: String(bay).padStart(2, '0'), size: 0.115, color: 0xded5bd, worn: 0.25 }, x, y + 0.7, 0.118);
    if (i) bar(q, 'dispatchCream', x - 0.139, y - 0.02, 0.117, 0.006, H - 0.12, 0.004, 0, 0.8);
    const shape: V2[] | 0 = i % 3 === 1 ? Array.from({ length: 6 }, (_, k): V2 => [0.044 * cos((k * PI) / 3), 0.044 * sin((k * PI) / 3)]) : i % 3 === 2 ? [[-0.06, -0.018], [0.06, -0.018], [0.06, 0.018], [-0.06, 0.018]] : 0;
    q.add('dispatchCream', shape ? plate(shape, 0.004, { c: 0 }).translate(x, y + 0.53, 0.119) : rod(0.042, 0.004, 18).rotateX(PI / 2).translate(x, y + 0.53, 0.117), { shade: 0.85, wear: 0.5 });
    const n = [6, 4, 0, 2, 4, 1, 0, 5, 3, 6][i]!;
    for (let k = 0; k < 6; k++) {
      const h = y + 0.31 - k * 0.2;
      q.add('steel', rod(0.007, 0.05, 6).rotateX(PI / 2).translate(x, h + 0.05, 0.115));
      if (k >= n) continue;
      q.add(k % 4 === 3 ? 'foundryAmber' : 'dispatchCream', rod(0.062, 0.006, 20).rotateX(PI / 2).rotateZ(pick(-0.2, 0.2, i, k)).translate(x + pick(-0.006, 0.006, k, i), h, 0.136), { shade: pick(0.6, 0.95, i, k), wear: 1.2 });
    }
  }
  bar(q, 'steelDark', 0, y - H / 2 - 0.1, 0.17, W, 0.02, 0.2);
  for (let i = 0; i < 3; i++) q.add('white', rod(0.011, 0.09, 8).rotateZ(PI / 2).rotateY(0.4 * i).translate(0.6 + i * 0.17, y - H / 2 - 0.078, 0.18 + 0.02 * i), { shade: 0.85 });
  q.add('jacketGrey', box(0.2, 0.045, 0.12, 0.02).rotateY(0.3).translate(-0.7, y - H / 2 - 0.067, 0.18), { shade: 0.6 });
  // Discs that fell, and a hooded strip over it.
  for (let i = 0; i < 4; i++) q.add('dispatchCream', rod(0.062, 0.006, 20).translate(pick(-1.2, 1.1, 4, i), 0.004, pick(0.2, 0.7, 6, i)), { shade: 0.6 });
  bar(q, 'hullBlack', 0, y + H / 2 + 0.24, 0.32, 1.7, 0.09, 0.2, 0.02);
  for (const s of [-1, 1]) q.add('hullBlack', tube([[s * 0.7, y + H / 2 + 0.08, 0.04], [s * 0.7, y + H / 2 + 0.27, 0.06], [s * 0.7, y + H / 2 + 0.27, 0.3]], 0.016, 6));
  q.lens(box(1.56, 0.03, 0.09).translate(0, y + H / 2 + 0.19, 0.33), 0xffe9cc, 2.1);
  q.wash(0xffe2bd, 0.16, W, H, 0, y, 0.122);
  q.lamp(0, y + 0.55, 1.75, 0xffe6c8, 17, 6);
  return { q, solid: [[0, W, 0.3, 2.9]] };
}

/** Switchgear for the winch, the saw and the hoist. */
function switchgear(): Stand {
  const q = new Part(), tops: number[] = [];
  bar(q, 'castDark', 0, 0.06, 0.32, 2.7, 0.12, 0.62);
  for (const [k, w, h] of [[0, 0.9, 2.15], [1, 0.9, 2.15], [2, 0.72, 1.72]] as const) {
    const x = [-0.87, 0.04, 0.87][k]!; tops.push(x);
    bar(q, 'lockerBlue', x, 0.12 + h / 2, 0.29, w, h, 0.52, 0.016, 0.55);
    // One door is off its catch and shows the busbars.
    const open = k === 1, door = new Part();
    door.add('lockerBlue', box(w - 0.07, h - 0.12, 0.028, 0.008).translate(w / 2 - 0.035, 0, 0), { wear: 1.5, shade: 0.62 });
    for (let i = 0; i < 6; i++) door.add('hullBlack', box(w * 0.5, 0.014, 0.01, 0.003).translate(w / 2 - 0.035, -h / 2 + 0.24 + i * 0.045, 0.017));
    door.add('castSteel', box(0.03, 0.15, 0.04, 0.008).translate(w - 0.13, 0.05, 0.03), { shade: 0.8 });
    if (k !== 1) for (let i = 0; i < 2; i++) {
      door.add('hullBlack', turn([[0.075, 0], [0.078, 0.02], [0.066, 0.026]], 24).rotateX(PI / 2).translate(0.24 + i * 0.24, h / 2 - 0.36, 0.014));
      door.decal({ kind: 'dial', unit: i ? 'V' : 'A', max: i ? 600 : 400, at: 0, w: 0.13 }, 0.24 + i * 0.24, h / 2 - 0.36, 0.031);
    }
    door.decal({ kind: 'warning', title: 'DANGER', text: ['600 V', '600 V', '110 V'][k]!, w: 0.28, h: 0.17 }, w * 0.46, h / 2 - (k === 1 ? 0.32 : 0.66), 0.017);
    q.merge(door, x - w / 2 + 0.035, 0.12 + h / 2, 0.565, open ? -0.62 : 0);
    if (open) {
      bar(q, 'black', x, 0.12 + h / 2, 0.552, w - 0.1, h - 0.16, 0.004, 0);
      for (let i = 0; i < 3; i++) {
        bar(q, 'copper', x - 0.2 + i * 0.2, 1.3, 0.565, 0.05, 1.4, 0.012, 0.003, 0.8);
        for (const y of [0.85, 1.45]) bar(q, 'terracotta', x - 0.2 + i * 0.2, y, 0.585, 0.11, 0.2, 0.05, 0.014, 0.7);
      }
    }
    for (let i = 0; i < 3; i++) {
      const cx = x - 0.18 + i * 0.18, up = 5.3 + 0.3 * k;
      q.add('galvDark', tube([[cx, 0.1 + h, 0.24], [cx, up, 0.24], [cx, up + 0.1, 0.16], [cx, up + 0.1, -0.05]], 0.026, 8), { shade: 0.85 });
    }
  }
  for (const y of [2.9, 4.4]) bar(q, 'steelDark', 0, y, 0.19, 2.5, 0.05, 0.05);
  bar(q, 'rubber', 0, 0.008, 1.02, 2.5, 0.016, 0.78, 0.006, 1.2);
  return { q, solid: [[0, 2.7, 0.62, 2.3]] };
}

/** Hose reel, two extinguishers and the sand box. */
function firePoint(): Stand {
  const q = new Part(), y = 1.75, zc = 0.32;
  bar(q, 'fireOxide', 0, 1.75, 0.035, 2.5, 2.1, 0.03, 0.006, 0.8);
  for (const s of [-1, 1]) {
    q.add('red', turn([[0.04, 0], [0.5, 0], [0.52, 0.012], [0.5, 0.024], [0.04, 0.024]], 36).rotateX(PI / 2).translate(-0.35, y, zc + s * 0.15), { wear: 1.4, shade: 0.7 });
    q.add('steelDark', box(0.09, 0.5, 0.02, 0.005).translate(-0.35, y - 0.6, zc + s * 0.2));
  }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) {
    if (i === 3 && k > 2) continue;
    q.add('rubberGrey', turn([[0.27 + i * 0.05, 0], [0.295 + i * 0.05, 0.025], [0.27 + i * 0.05, 0.05], [0.245 + i * 0.05, 0.025]], 32).rotateX(PI / 2).translate(-0.35, y, zc - 0.13 + k * 0.052), { shade: 1 + 0.15 * hash(i, k) });
  }
  q.add('steelDark', rod(0.045, 0.46, 12).rotateX(PI / 2).translate(-0.35, y, 0.06));
  // The end hangs down, its nozzle on the floor.
  q.add('rubberGrey', tube([[0.09, y, zc + 0.02], [0.13, 1.2, zc + 0.05], [0.1, 0.5, zc + 0.08], [0.2, 0.06, zc + 0.24], [0.55, 0.03, zc + 0.36], [0.72, 0.03, zc + 0.16], [0.98, 0.035, zc + 0.24]], 0.024, 10), { shade: 1.2 });
  q.add('brass', turn([[0.024, 0], [0.03, 0.03], [0.018, 0.2], [0.024, 0.22]], 12).rotateZ(-PI / 2).translate(0.98, 0.035, zc + 0.24));
  for (const [i, x] of [0.52, 0.92].entries()) {
    q.add(i ? 'castDark' : 'red', turn([[0, 0], [0.085, 0.004], [0.09, 0.03], [0.09, 0.47], [0.07, 0.54], [0.028, 0.57], [0.028, 0.61], [0, 0.61]], 22).translate(x, 1.05, 0.16), { wear: 1.4, shade: 0.75 });
    q.add('steel', box(0.03, 0.05, 0.16, 0.006).translate(x, 1.69, 0.2));
    q.add('rubber', tube([[x + 0.03, 1.66, 0.16], [x + 0.13, 1.6, 0.18], [x + 0.13, 1.3, 0.2], [x + 0.11, 1.18, 0.2]], 0.012, 8));
    bar(q, 'dispatchCream', x, 1.36, 0.252, 0.1, 0.16, 0.004, 0, 0.8);
    for (const h of [1.16, 1.48]) q.add('steelDark', turn([[0.092, 0], [0.096, 0.01], [0.092, 0.02]], 20).translate(x, h, 0.16));
  }
  bar(q, 'red', -0.55, 0.27, 0.3, 0.86, 0.52, 0.5, 0.012, 0.62);
  q.add('red', box(0.9, 0.026, 0.56, 0.008).rotateX(0.22).translate(-0.55, 0.59, 0.31), { wear: 1.5, shade: 0.68 });
  q.add('castSteel', box(0.13, 0.03, 0.04, 0.008).translate(-0.55, 0.5, 0.57));
  return { q, solid: [[-0.35, 1.3, 0.6, 2.3]] };
}

/** Gas bottles for the cutting torch: four chained up, two out on the trolley. */
function bottles(): Stand {
  const q = new Part();
  const bottle = (x: number, z: number, paint: Paint, h: number, capped: boolean) => {
    q.add(paint, turn([[0, 0], [0.105, 0.004], [0.115, 0.02], [0.115, h - 0.19], [0.1, h - 0.1], [0.06, h - 0.03], [0.036, h], [0.036, h + 0.03], [0, h + 0.03]], 24).rotateY(hash(x, z) * 6).translate(x, 0.05, z), { wear: 1.5, shade: 0.72, slide: true });
    if (capped) q.add('castGrey', turn([[0.05, 0], [0.052, 0.12], [0.036, 0.16], [0, 0.165]], 16).translate(x, h + 0.05, z), { wear: 1.5 });
    else {
      q.add('brass', rod(0.02, 0.11, 10).translate(x, h + 0.06, z));
      q.add('brass', rod(0.026, 0.09, 10).rotateX(PI / 2).translate(x, h + 0.13, z));
      for (const s of [-1, 1]) q.add('dispatchCream', turn([[0, 0], [0.038, 0], [0.038, 0.02], [0, 0.024]], 18).rotateX(PI / 2).translate(x + s * 0.045, h + 0.21, z + 0.05));
    }
  };
  bar(q, 'steelDark', 0.55, 0.025, 0.24, 1.5, 0.05, 0.4);
  for (const y of [0.62, 1.2]) bar(q, 'foundryOrange', 0.55, y, 0.05, 1.5, 0.1, 0.07);
  for (const [i, m] of (['castTeal', 'castTeal', 'fireOxide', 'castDark'] as const).entries()) bottle(-0.02 + i * 0.37, 0.24, m, 1.5 - (i === 3 ? 0.18 : 0), true);
  q.add('railSteel', tube(Array.from({ length: 19 }, (_, i): V3 => [-0.2 + (i * 1.5) / 18, 1.2 - 0.03 * sin((i * PI) / 4.5), 0.375 - 0.03 * Math.abs(sin((i * PI) / 4.5))]), 0.011, 6), { shade: 0.6 });
  // The trolley, leaned back on its wheels.
  bottle(-1.12, 0.52, 'castTeal', 1.46, false); bottle(-0.84, 0.52, 'fireOxide', 1.3, false);
  bar(q, 'foundryAmber', -0.98, 0.03, 0.53, 0.62, 0.03, 0.34, 0.006, 0.8);
  for (const s of [-1, 1]) {
    q.add('foundryAmber', tube([[-0.98 + s * 0.29, 0.04, 0.39], [-0.98 + s * 0.29, 1.15, 0.37], [-0.98 + s * 0.29, 1.32, 0.27], [-0.98 + s * 0.29, 1.34, 0.16]], 0.019, 8), { wear: 1.4, shade: 0.8 });
    q.add('rubber', rod(0.17, 0.06, 24).rotateZ(PI / 2).translate(-0.98 + s * 0.37 + 0.03, 0.17, 0.34));
    q.add('steel', rod(0.05, 0.07, 12).rotateZ(PI / 2).translate(-0.98 + s * 0.37 + 0.035, 0.17, 0.34));
  }
  for (const y of [0.55, 1.08]) q.add('foundryAmber', tube([[-1.27, y, 0.4], [-1.27, y, 0.65], [-0.69, y, 0.65], [-0.69, y, 0.4]], 0.012, 6), { wear: 1.3, shade: 0.8 });
  const coil = (x: number, off: number): V3[] => Array.from({ length: 58 }, (_, i) => { const a = i * 0.55; return [x + (0.2 + off) * cos(a), 0.88 + 0.23 * sin(a), 0.69 + i * 0.0012 + off]; });
  q.add('red', tube([[-0.84, 1.45, 0.58], [-0.7, 1.3, 0.72], ...coil(-0.98, 0)], 0.009, 6), { shade: 0.6 });
  q.add('hoseGreen', tube([[-1.12, 1.61, 0.58], [-1.3, 1.3, 0.74], ...coil(-0.96, 0.02)], 0.009, 6));
  q.add('brass', tube([[-0.74, 0.88, 0.74], [-0.66, 0.6, 0.73], [-0.62, 0.52, 0.76]], 0.013, 8));
  return { q, solid: [[0.55, 1.5, 0.45, 1.8], [-0.98, 0.8, 0.75, 1.6]] };
}

/** A tipping skip of saw ends. */
function skip(): Stand {
  const q = new Part(), D = 0.86, prof: V2[] = [[-1.05, 0.86], [-0.62, 0.2], [0.72, 0.2], [0.98, 1.02]];
  for (const z of [0.16, 0.16 + D]) q.add('foundryOrange', plate([...prof].reverse(), 0.026, { back: true, c: 0.004 }).translate(0, 0, z), { wear: 1.7, shade: 0.72, slide: true });
  for (let i = 1; i < prof.length; i++) {
    const [ax, ay] = prof[i - 1]!, [cx, cy] = prof[i]!, l = hypot(cx - ax, cy - ay);
    q.add('foundryOrange', box(l, 0.026, D, 0.004).rotateZ(atan2(cy - ay, cx - ax)).translate((ax + cx) / 2, (ay + cy) / 2, 0.16 + D / 2), { wear: 1.8, shade: 0.62 });
  }
  q.add('steelDark', tube([[-1.07, 0.88, 0.13], [0.99, 1.04, 0.13], [0.99, 1.04, 0.19 + D], [-1.07, 0.88, 0.19 + D], [-1.07, 0.88, 0.13]], 0.026, 8), { wear: 1.6 });
  for (const z of [0.3, 0.86]) bar(q, 'hullBlack', 0.05, 0.1, z, 1.36, 0.15, 0.2);
  for (const x of [-0.45, 0, 0.45]) bar(q, 'foundryOrange', x, 0.52, 0.18 + D + 0.014, 0.05, 0.56, 0.04, 0.006, 0.66);
  for (let i = 0; i < 30; i++) {
    const x = pick(-0.72, 0.78, 9, i), z = pick(0.3, 0.88, 9, i, 2), r = pick(0.05, 0.13, 9, i, 3), h = 0.74 + 0.2 * hash(9, i, 4) + 0.08 * x;
    const g = i % 3 === 0 ? box(r * 2.4, r * 0.4, r * 1.7, 0.005) : rod(r, r * pick(0.6, 2, i, 9), i % 3 === 1 ? 18 : 6);
    q.add((['castSteel', 'rustChip', 'steelDark', 'cutSteel'] as const)[i % 4]!, g.rotateX(pick(-1.2, 1.2, i, 8)).rotateZ(pick(-1.1, 1.1, i, 7)).translate(x, h, z), { shade: pick(0.5, 0.85, i, 6), wear: 1.3, slide: true });
  }
  bar(q, 'steelDark', 0, 0.66, 0.16 + D / 2, 1.5, 0.03, D - 0.05, 0);
  // A push broom and shovel against the tile.
  q.add('storeTimber', tube([[1.25, 0.1, 0.3], [1.4, 1.62, 0.05]], 0.015, 8), { shade: 0.7 });
  bar(q, 'storeTimber', 1.25, 0.09, 0.32, 0.46, 0.05, 0.07, 0.008, 0.5);
  bar(q, 'rubber', 1.25, 0.04, 0.32, 0.44, 0.07, 0.055, 0.004);
  return { q, solid: [[0, 2.1, 1.05, 1.05]] };
}

/** Bearers and wedges, stacked the way they come back from the racks. */
function dunnage(): Stand {
  const q = new Part();
  for (const s of [-1, 1]) {
    for (const z of [0.12, 0.92]) bar(q, 'steelDark', s * 1.06, 0.85, z, 0.07, 1.7, 0.07);
    for (const y of [0.1, 0.9, 1.64]) bar(q, 'steelDark', s * 1.06, y, 0.52, 0.05, 0.05, 0.8);
  }
  for (const y of [0.1, 1.64]) bar(q, 'steelDark', 0, y, 0.12, 2.12, 0.05, 0.05);
  for (let j = 0; j < 9; j++) {
    const along = j % 2 === 0, n = along ? 5 : 8;
    for (let i = 0; i < n; i++) {
      if (j > 6 && hash(j, i, 31) < 0.45) continue;
      const g = box(along ? pick(1.72, 1.96, i, j) : 0.13, 0.11, along ? 0.13 : pick(0.7, 0.8, i, j), 0.008).rotateY(pick(-0.03, 0.03, i, j, 2) * (j > 6 ? 3 : 1));
      q.add('storeTimber', g.translate(along ? pick(-0.03, 0.03, i, j, 4) : -0.86 + i * 0.245, 0.19 + j * 0.112, along ? 0.19 + i * 0.165 : 0.52), { shade: pick(0.34, 0.6, i, j, 5), slide: true });
    }
  }
  for (let i = 0; i < 9; i++) q.add('storeTimber', plate([[0, 0], [0.3, 0], [0.3, 0.11], [0, 0.012]], 0.12, { back: true, c: 0.004 }).rotateY(pick(-1.5, 1.5, i, 41)).translate(pick(1.3, 1.6, i, 42), 0.02 + 0.1 * Math.floor(i / 4), pick(0.15, 0.6, i, 43)), { shade: pick(0.4, 0.62, i, 44), slide: true });
  return { q, solid: [[0, 2.2, 0.98, 1.7]] };
}

/** Track spares by the winch: rail lengths on brackets, fishplates, and a wheelset on chocks. */
function trackSpares(): Stand {
  const q = new Part(), sect: V2[] = [[-0.06, 0], [0.06, 0], [0.06, 0.012], [0.012, 0.026], [0.012, 0.09], [0.034, 0.1], [0.034, 0.13], [-0.034, 0.13], [-0.034, 0.1], [-0.012, 0.09], [-0.012, 0.026], [-0.06, 0.012]];
  for (const x of [-1.05, 0, 1.05]) {
    bar(q, 'foundryOrange', x, 2.05, 0.05, 0.1, 2.5, 0.08, 0.008, 0.8);
    for (const y of [1.35, 2.05, 2.75]) {
      bar(q, 'foundryOrange', x, y, 0.32, 0.08, 0.07, 0.5, 0.008, 0.8);
      q.add('foundryOrange', tube([[x, y - 0.32, 0.08], [x, y - 0.03, 0.44]], 0.02, 6), { shade: 0.75 });
      bar(q, 'foundryOrange', x, y + 0.07, 0.56, 0.08, 0.1, 0.03, 0.006, 0.8);
    }
  }
  for (const [y, n] of [[1.35, 3], [2.05, 2], [2.75, 3]] as const) for (let i = 0; i < n; i++) {
    const l = pick(2.5, 2.95, y, i);
    q.add(i % 2 ? 'railSteel' : 'rustChip', plate([...sect], l, { back: true, c: 0 }).rotateY(PI / 2).translate(l / 2 + pick(-0.12, 0.12, i, y), y + 0.037, 0.15 + i * 0.14), { shade: pick(0.55, 0.9, i, y, 3), wear: 1.3, slide: true });
  }
  // Wheelset.
  const wheel = turn([[0.05, -0.05], [0.12, -0.05], [0.13, -0.018], [0.2, -0.015], [0.21, -0.05], [0.25, -0.05], [0.25, 0.028], [0.285, 0.032], [0.285, 0.055], [0.21, 0.055], [0.2, 0.02], [0.13, 0.022], [0.12, 0.06], [0.05, 0.06]], 32);
  for (const s of [-1, 1]) q.add('castSteel', (s < 0 ? wheel.clone().rotateZ(PI / 2) : wheel.clone().rotateZ(-PI / 2)).translate(-0.15 + s * 0.62, 0.29, 0.62), { shade: 0.62, wear: 1.8 });
  q.add('steelDark', rod(0.055, 1.62, 18).rotateZ(PI / 2).translate(0.66, 0.29, 0.62));
  for (const s of [-1, 1]) q.add('storeTimber', plate([[0, 0], [0.24, 0], [0.24, 0.12], [0, 0.01]], 0.13, { back: true, c: 0.004 }).rotateY(PI / 2).translate(-0.085 + s * 0.62, 0, 1.06), { shade: 0.5 });
  // A crate of fishplates and spikes.
  bar(q, 'storeTimber', 1.2, 0.17, 0.38, 0.56, 0.34, 0.42, 0.006, 0.42);
  for (let i = 0; i < 9; i++) q.add(i % 2 ? 'rustChip' : 'castDark', box(0.36, 0.024, 0.075, 0.004).rotateY(pick(-0.5, 0.5, i, 3)).translate(1.2 + pick(-0.05, 0.05, i, 4), 0.35 + (i % 3) * 0.025, 0.25 + 0.03 * i), { shade: pick(0.6, 1, i, 5), wear: 1.4 });
  return { q, solid: [[0, 3, 0.62, 3], [-0.15, 1.7, 0.95, 0.6]] };
}

/** Two bolted plates where the tile was cut for the winch feed, and the feed itself. */
function patched(): Stand {
  const q = new Part();
  for (const [x, y, w, h, m, t] of [[-0.62, 2.2, 1.3, 1.9, 'dispatchSteel', 0.02], [0.42, 1.55, 1.0, 1.25, 'rustChip', 0.034], [0.35, 3.1, 0.8, 1.5, 'dispatchSage', 0.028]] as const) {
    bar(q, m, x, y, t, w, h, 0.03, 0.006, 0.95);
    const nx = Math.max(2, Math.round(w / 0.32)), ny = Math.max(2, Math.round(h / 0.32));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      if (i && j && i < nx && j < ny) continue;
      q.add('steel', rod(0.017, 0.014, 6).rotateX(PI / 2).translate(x - w / 2 + 0.05 + (i * (w - 0.1)) / nx, y - h / 2 + 0.05 + (j * (h - 0.1)) / ny, t + 0.016), { shade: 0.8 });
    }
  }
  q.decal({ kind: 'rust', w: 0.9, h: 1.0, seed: 7, strength: 0.6 }, 0.42, 0.62, 0.012);
  // The rusted one is the way in to the winch's brake: an angle round it, hinges on the left, two dogs, a pressed cross.
  for (const s of [-1, 1]) { bar(q, 'steelDark', 0.42 + s * 0.53, 1.55, 0.045, 0.06, 1.37, 0.07, 0.004, 1.2); bar(q, 'steelDark', 0.42, 1.55 + s * 0.655, 0.045, 1.12, 0.06, 0.07, 0.004, 1.2); }
  for (const s of [-1, 1]) q.add('rustChip', box(1.02, 0.05, 0.02, 0.008).rotateZ(s * 0.86).translate(0.42, 1.55, 0.052), { shade: 1.15 });
  for (const y of [1.15, 1.95]) { q.add('castDark', rod(0.022, 0.14, 10).translate(-0.05, y - 0.07, 0.085)); bar(q, 'castDark', 0.06, y, 0.062, 0.2, 0.06, 0.016); q.add('castDark', rod(0.03, 0.05, 12).rotateX(PI / 2).translate(0.85, y, 0.05)); q.add('railSteel', box(0.17, 0.028, 0.02, 0.006).rotateZ(y > 1.5 ? 0.12 : -0.5).translate(0.82, y, 0.105), { shade: 0.8 }); }
  bar(q, 'brass', 0.42, 2.04, 0.052, 0.26, 0.07, 0.006, 0.001, 0.8);
  // The sage one breathes for the cable duct behind the wall.
  for (const s of [-1, 1]) { bar(q, 'dispatchSage', 0.35 + s * 0.37, 3.1, 0.05, 0.05, 1.46, 0.05, 0.004, 0.8); bar(q, 'dispatchSage', 0.35, 3.1 + s * 0.72, 0.05, 0.78, 0.05, 0.05, 0.004, 0.8); }
  bar(q, 'black', 0.35, 3.1, 0.045, 0.66, 1.36, 0.006, 0);
  for (let i = 0; i < 13; i++) q.add('dispatchSage', box(0.68, 0.085, 0.008, 0.002).rotateX(-0.75).translate(0.35, 2.5 + i * 0.1, 0.066), { shade: 0.75 + 0.1 * hash(i, 4), wear: 1 });
  // Isolator with its handle down, conduit from the roof, cable away to the winch.
  bar(q, 'castDark', -0.62, 1.55, 0.14, 0.52, 0.78, 0.2, 0.02);
  bar(q, 'coldSageDeep', -0.62, 1.55, 0.25, 0.44, 0.7, 0.03, 0.01);
  q.add('red', tube([[-0.34, 1.7, 0.18], [-0.27, 1.7, 0.18], [-0.27, 1.46, 0.27]], 0.017, 8), { shade: 0.7 });
  q.decal({ kind: 'warning', title: 'DANGER', text: '600 V', w: 0.24, h: 0.15 }, -0.62, 1.7, 0.267);
  for (const dx of [-0.1, 0.1]) q.add('galvDark', tube([[-0.62 + dx, 1.93, 0.13], [-0.62 + dx, 7.4, 0.13], [-0.62 + dx, 7.5, 0.06], [-0.62 + dx, 7.5, -0.06]], 0.03, 10), { shade: 0.9 });
  for (const y of [2.6, 4.2, 5.8]) bar(q, 'steelDark', -0.62, y, 0.1, 0.34, 0.05, 0.12);
  q.add('rubber', tube([[-0.62, 1.17, 0.14], [-0.62, 0.5, 0.15], [-0.7, 0.1, 0.24], [-0.95, 0.035, 0.36], [-1.4, 0.035, 0.34]], 0.032, 10));
  return { q, solid: [[-0.62, 0.55, 0.3, 2]] };
}
