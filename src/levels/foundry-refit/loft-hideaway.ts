// The night shift's own room: on the store loft, behind the crates, where nobody on the floor can see it. They climbed rungs they had
// welded to the far side of the last stock rack, walked a board along it, and jumped.
import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { makeLadder } from '../../game/climb';
import { T } from '../../tuning';
import { hash, Part, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { ball, box, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { coat } from './heat-coat';
import { ingot } from './layout';

const { PI, sin, cos } = Math;
const block = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, c = 0.005, wear = 1) => q.add(m, box(w, h, d, c).translate(x, y, z), { shade, wear });

/** The last rack of the run, its own frame: x along the run, z from the aisle (-) to the wall. Its collider is 1.6 by 7 by 2.4. */
const BAY = -19, TURN = (BAY * PI) / 180, [rx, rz] = ingot(BAY, 77), DECK = 2;
/** The way up stands on the rack's far side, where you only see it looking back from the lockers: rungs across it, then a board along
 * the rack toward the loft. Under the extract duct and the vault's rib, with room for a jump (a rack's own top has neither). */
const RUNGS = { x: -1.34, z: -0.2 } as const, BOARD = { top: 7.2, x: -1.34, w: 0.94, z0: -2.25, z1: -0.24 } as const;
const world = (x: number, y: number, z: number): V3 => [rx + x * cos(TURN) + z * sin(TURN), y, rz - x * sin(TURN) + z * cos(TURN)];

function wayUp(b: LevelBuilder, p: Part) {
  const q = new Part(), { rungStart, rungSpacing } = T.climb, half = 0.52, tall = BOARD.top - DECK;
  // Flat bar, cut and welded by hand between the rack's side and a length of angle. Bright where boots and gloves went.
  for (let y = rungStart, i = 0; y < tall - 0.1; y += rungSpacing, i++) {
    const r = new Part();
    r.add('steelDark', box(2 * half, 0.022, 0.046, 0.004), { wear: 1.6, shade: 0.9 });
    r.add('cutSteel', box(0.5 + 0.16 * hash(i, 5), 0.024, 0.048, 0.006).translate(0.05 * (hash(i, 7) - 0.5), 0.0006, 0), { wear: 1.5, shade: 0.9 });
    // A lumpy bead where each end was welded.
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) r.add('castGrey', ball(0.011 + 0.004 * hash(i, s, k), 7, 5).translate(s * (half - 0.006), 0.013 * (k < 2 ? 1 : -1), 0.022 * (k % 2 ? 1 : -1)), { shade: 0.7 });
    q.merge(r, RUNGS.x, y, RUNGS.z, 0, 0, 0.02 * (hash(i, 3) - 0.5));
  }
  const inner = RUNGS.x + half, outer = RUNGS.x - half;
  for (const x of [inner + 0.008, outer - 0.008]) q.add('steelDark', box(0.016, tall - 0.05, 0.075, 0.003).translate(x, (tall - 0.05) / 2, RUNGS.z), { wear: 1.5 });
  q.add('steelDark', box(0.07, tall - 0.05, 0.014, 0.003).translate(outer - 0.05, (tall - 0.05) / 2, RUNGS.z - 0.03), { wear: 1.5 }); block(q, 'steelDark', outer - 0.03, 0.012, RUNGS.z, 0.16, 0.022, 0.18); for (const z of [-0.06, 0.06]) q.add('steel', hexBolt(0.011).rotateX(-PI / 2).translate(outer - 0.06, 0.023, RUNGS.z + z));
  // Clips to the rack's shelf ends, and a stay from the outer angle back to its front upright.
  for (const y of [0.9, 2.4, 3.9, 5.0]) { block(q, 'steelDark', inner + 0.03, y, RUNGS.z, 0.07, 0.06, 0.14, 0.9); for (const z of [-0.04, 0.04]) q.add('steel', hexBolt(0.01).rotateY(-PI / 2).translate(inner - 0.0, y, RUNGS.z + z)); }
  for (const y of [1.6, 4.3]) q.add('steelDark', tube([[outer, y, RUNGS.z - 0.02], [-0.8, y, -1.14]], 0.014, 8), { wear: 1.4 });
  // A length of grating for a board, on two flat brackets off the rack. It points at the loft.
  const long = BOARD.z1 - BOARD.z0, mid = (BOARD.z0 + BOARD.z1) / 2, y = tall, left = BOARD.x - BOARD.w / 2;
  for (const s of [-1, 1]) block(q, 'galvDark', BOARD.x + s * (BOARD.w / 2 - 0.006), y - 0.02, mid, 0.012, 0.04, long, 0.9);
  for (let k = 0, n = Math.round(long / 0.06); k <= n; k++) block(q, 'galvDark', BOARD.x, y - 0.018, BOARD.z0 + (long * k) / n, BOARD.w, 0.034, k % n ? 0.006 : 0.012, 0.8 + 0.25 * hash(k), 0);
  for (let k = 1; k < 9; k++) block(q, 'galv', left + (BOARD.w * k) / 9, y - 0.008, mid, 0.007, 0.012, long, 0.8, 0);
  for (const z of [-0.45, -1.15]) { block(q, 'steelDark', BOARD.x + 0.03, y - 0.065, z, BOARD.w + 0.1, 0.05, 0.05, 0.9); q.add('steelDark', tube([[left + 0.12, y - 0.09, z], [-0.8, y - 0.78, z]], 0.017, 8), { wear: 1.4 }); block(q, 'steelDark', -0.806, y - 0.42, z, 0.014, 0.9, 0.09, 0.9); }
  p.merge(q, rx, DECK, rz, TURN);
  const from = world(RUNGS.x, DECK, RUNGS.z), turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), TURN);
  b.data.ladders.push(makeLadder(from, [from[0], BOARD.top, from[2]], TURN));
  b.physics.addStaticBox(new Vector3(...world(BOARD.x, BOARD.top - 0.02, mid)), new Vector3(BOARD.w / 2, 0.02, long / 2), turn);
  // Nobody walks through the rungs from the front.
  b.physics.addStaticBox(new Vector3(...world(RUNGS.x - 0.03, DECK + 2.5, RUNGS.z - 0.07)), new Vector3(0.56, 2.5, 0.03), turn);
}

/** A mug, and the tea left in it. */
function mug(q: Part, x: number, z: number, turned: number, paint: Paint) {
  const m = new Part();
  m.add(paint, turn([[0.0, 0.004], [0.034, 0.004], [0.038, 0.01], [0.04, 0.084], [0.043, 0.088], [0.038, 0.088], [0.035, 0.06]], 20), { wear: 1.6, shade: 0.8 });
  m.ice(turn([[0.0355, 0.062], [0.02, 0.066], [0, 0.064]], 16), 0.7);
  m.add(paint, tube([[0.038, 0.07, 0], [0.066, 0.068, 0], [0.07, 0.04, 0], [0.056, 0.022, 0], [0.038, 0.024, 0]], 0.0055, 7), { wear: 1.6, shade: 0.8 });
  q.merge(m, x, 0, z, turned);
}
/** A playing card flat on the table. */
function card(q: Part, x: number, z: number, a: number, n: number, face: boolean) {
  const c = new Part(), y = 0.0012 + n * 0.0007;
  c.add(face ? 'chalk' : 'red', box(0.062, 0.0008, 0.088, 0), { shade: face ? 0.85 : 0.6 });
  if (face) { const ink: Paint = n % 2 ? 'red' : 'ink'; for (const [u, v] of [[-0.022, -0.033], [0.022, 0.033], [0, 0]] as const) c.add(ink, box(u ? 0.007 : 0.016, 0.0005, u ? 0.011 : 0.02, 0).translate(u, 0.0006, v)); } else c.add('chalk', box(0.05, 0.0005, 0.076, 0).translate(0, 0.0005, 0), { shade: 0.35 });
  q.merge(c, x, y, z, a);
}

/** `floor` is the loft's deck; the wall behind stands at `wall`, looking along +z. */
function hideaway(b: LevelBuilder, p: Part, floor: number, wall: number) {
  const q = new Part();
  // Boards over the slit above the way through to the Crib, so no light got out.
  for (let i = 0; i < 2; i++) { block(q, 'storeTimber', -69, 0.125 + i * 0.235, 0.0, 4.24, 0.225, 0.035, 0.42 + 0.1 * i, 0.006, 1.2); for (const x of [-70.9, -69.6, -68.2, -67.1]) q.add('steel', hexBolt(0.012).translate(x, 0.125 + i * 0.235, 0.019), { shade: 0.7 }); }
  // Two pallets end to end, a mattress of packing felt, a blanket thrown back, a pillow.
  const bed = new Part();
  for (const e of [-0.5, 0.5]) { for (const z of [-0.33, 0, 0.33]) block(bed, 'storeTimber', e, 0.05, z, 0.98, 0.08, 0.09, 0.5); for (let k = 0; k < 7; k++) block(bed, 'storeTimber', e - 0.43 + k * 0.143, 0.1, 0, 0.1, 0.02, 0.84, 0.5 + 0.2 * hash(k, e)); }
  bed.add('linen', box(1.9, 0.11, 0.74, 0.045).translate(0, 0.165, 0), { shade: 0.42 }); for (const x of [-0.6, -0.2, 0.2, 0.6]) bed.add('leatherDark', box(0.012, 0.114, 0.744, 0.045).translate(x, 0.165, 0), { shade: 0.9 });
  bed.add('olive', box(1.16, 0.05, 0.84, 0.02).translate(0.34, 0.235, 0.02), { shade: 0.62 }); bed.add('olive', box(1.16, 0.15, 0.02, 0.008).translate(0.34, 0.17, 0.435), { shade: 0.55 });
  bed.add('olive', tube([[-0.26, 0.262, -0.38], [-0.24, 0.27, 0], [-0.29, 0.26, 0.42]], 0.05, 10, { caps: true }), { shade: 0.7 });
  bed.add('linen', ball(1, 18, 10).scale(0.2, 0.075, 0.3).translate(-0.72, 0.265, 0.01), { shade: 0.62 });
  q.merge(bed, -68.8, 0, 0.62, 0.03); q.shade(1.95, 0.8, -68.8, 0, 0.62, 0.9);

  // A crate for a table and the hand they were playing.
  const table = new Part(), H = 0.52;
  block(table, 'storeTimber', 0, H / 2, 0, 0.96, H, 0.66, 0.55, 0.006, 1.1);
  for (const f of [-1, 1]) { for (const y of [0.05, H - 0.05]) { block(table, 'storeTimber', 0, y, f * 0.342, 1.0, 0.1, 0.024, 0.75); block(table, 'storeTimber', f * 0.492, y, 0, 0.024, 0.1, 0.66, 0.7); } for (const e of [-1, 1]) block(table, 'storeTimber', e * 0.44, H / 2, f * 0.344, 0.09, H - 0.2, 0.022, 0.65); }
  const top = new Part();
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.2; card(top, -0.2 + 0.1 * sin(a), 0.25 - 0.08 * cos(a), -a, k, true); card(top, 0.13 + 0.1 * sin(a), -0.25 + 0.08 * cos(a), PI - a, k, k > 1); }
  for (let k = 0; k < 4; k++) card(top, -0.05 + 0.02 * k, -0.01 + 0.012 * sin(k * 3), 0.5 * k + 0.2, k, true);
  for (let k = 0; k < 9; k++) card(top, 0.15 + 0.002 * hash(k), 0.03, 0.06 * hash(k, 2), k, false);
  mug(top, -0.38, 0.04, 2.2, 'enamelWare'); mug(top, 0.36, -0.1, 0.4, 'pvcBlue');
  // Bolts for stakes, in two heaps of different luck.
  for (let k = 0; k < 11; k++) top.add(k % 3 ? 'brass' : 'cutSteel', rod(0.011, 0.01, 6).translate((k < 3 ? 0.3 : -0.33) + 0.04 * (hash(k) - 0.5), k > 7 ? 0.011 : 0.001, (k < 3 ? -0.2 : 0.17) + 0.05 * (hash(k, 2) - 0.5)));
  table.merge(top, 0, H + 0.001, 0);
  q.merge(table, -65.75, 0, 0.72, 0.05); q.shade(1, 0.7, -65.75, 0, 0.72, 0.9);
  // Seats: a drum cut down, a folded coat on a box.
  q.add('foundryBlue', turn([[0, 0], [0.24, 0], [0.25, 0.02], [0.24, 0.04], [0.24, 0.3], [0.252, 0.32], [0.24, 0.34], [0, 0.34]], 26).translate(-65.5, 0, 1.52), { shade: 0.7, wear: 1.4 }); q.add('leatherDark', turn([[0.23, 0.34], [0.225, 0.37], [0, 0.385]].reverse().map(([r, y]): V2 => [r!, y!]).reverse(), 22).translate(-65.5, 0, 1.52));
  q.shade(0.5, 0.5, -65.5, 0, 1.52, 0.8);

  // The kettle on its ring, on an upturned stock box against the wall.
  const k = new Part(); block(k, 'castTeal', 0, 0.2, 0, 0.46, 0.4, 0.42, 0.55, 0.012, 1.5); block(k, 'black', 0, 0.2, 0.212, 0.34, 0.03, 0.004, 1, 0);
  k.add('castDark', turn([[0, 0.4], [0.13, 0.4], [0.14, 0.415], [0.135, 0.455], [0.115, 0.462], [0.11, 0.456], [0, 0.456]], 26)); k.add('steelDark', tube(Array.from({ length: 64 }, (_, i): V3 => { const a = i * 0.32, r = 0.022 + i * 0.00125; return [r * cos(a), 0.462, r * sin(a)]; }), 0.005, 6), { shade: 1.2 });
  block(k, 'castDark', 0.09, 0.428, 0.115, 0.06, 0.035, 0.05); k.add('chalk', rod(0.013, 0.012, 12).rotateX(PI / 2).translate(0.09, 0.428, 0.14), { shade: 0.7 });
  k.add('enamelWare', turn([[0, 0.47], [0.098, 0.47], [0.112, 0.482], [0.116, 0.52], [0.1, 0.585], [0.062, 0.625], [0.056, 0.632], [0.05, 0.64], [0.018, 0.652], [0, 0.654]], 28, { soft: true }), { wear: 1.5, shade: 0.85 });
  k.add('enamelWare', tube([[-0.095, 0.515, 0], [-0.15, 0.545, 0], [-0.172, 0.6, 0], [-0.196, 0.622, 0]], (t) => 0.021 - 0.01 * t, 10), { wear: 1.5, shade: 0.85 }); k.add('black', ball(0.014, 10, 7).translate(0, 0.664, 0));
  k.add('steelDark', tube([[-0.07, 0.61, 0], [-0.072, 0.69, 0], [-0.03, 0.735, 0], [0.03, 0.735, 0], [0.072, 0.69, 0], [0.07, 0.61, 0]], 0.0055, 7)); k.add('storeTimber', rod(0.013, 0.07, 10).rotateZ(PI / 2).translate(0.035, 0.737, 0), { shade: 0.6 });
  q.merge(k, -64.75, 0, 0.3, 0.12); q.shade(0.46, 0.42, -64.75, 0, 0.3, 0.9);

  // On the wall: a caged lamp and a coat on nails, the nights they spent here, and where the current came from.
  const jar = new Part();
  jar.lens(turn([[0, -0.09], [0.034, -0.086], [0.046, -0.06], [0.046, 0.05], [0.036, 0.066], [0, 0.068]], 18, { soft: true }), 0xffa546, 2.3);
  jar.add('rubber', turn([[0, 0.24], [0.016, 0.236], [0.022, 0.2], [0.021, 0.12], [0.03, 0.1], [0.044, 0.085], [0.044, 0.06], [0, 0.06]].reverse().map(([r, y]): V2 => [r!, y!]), 18));
  for (let i = 0; i < 7; i++) jar.add('steel', tube([[0.046, 0.07, 0], [0.059, 0.05, 0], [0.059, -0.07, 0], [0.03, -0.112, 0], [0, -0.118, 0]], 0.0028, 5).rotateY((i * 2 * PI) / 7)); for (const y of [0.02, -0.04]) jar.add('steel', turn([[0.057, y - 0.003], [0.062, y], [0.057, y + 0.003]], 18));
  jar.add('steel', tube([[0, 0.24, 0], [0, 0.275, 0.012], [0, 0.285, -0.02], [0, 0.262, -0.045]], 0.005, 6));
  q.merge(jar, -65.35, 1.62, 0.095); q.add('steel', rod(0.006, 0.1, 6).rotateX(PI / 2).translate(-65.35, 1.885, 0));
  q.merge(coat(2), -66.35, 1.72, 0.07, 0.05); q.add('steel', rod(0.006, 0.08, 6).rotateX(PI / 2).translate(-66.35, 1.75, 0));
  for (let n = 0; n < 27; n++) { const five = n % 5 === 4, group = Math.floor(n / 5), x = -64.5 + (group % 3) * 0.17 + (five ? 0.045 : (n % 5) * 0.03), y = 1.5 - Math.floor(group / 3) * 0.16; q.add('black', box(0.008, five ? 0.145 : 0.1 + 0.014 * hash(n), 0.0012, 0).rotateZ(five ? 1.02 : 0.1 * (hash(n, 4) - 0.5)).translate(x, y, 0.0025), { shade: 0.7, wear: 0 }); }
  const J: V3 = [-63.75, 0.86, 0.045]; block(q, 'castGrey', ...J, 0.16, 0.2, 0.09, 0.8, 0.012, 1.4); for (const u of [-0.055, 0.055]) for (const v of [-0.075, 0.075]) q.add('steel', hexBolt(0.007).translate(J[0] + u, J[1] + v, 0.09));
  q.add('galv', tube([[J[0], J[1] + 0.1, 0.035], [J[0], 3.74, 0.035]], 0.014, 8), { shade: 0.8 }); for (const y of [1.3, 2.1, 2.9]) block(q, 'steel', J[0], y, 0.03, 0.07, 0.022, 0.05);
  q.add('rubber', tube([[J[0] - 0.08, 0.84, 0.05], [-64.0, 0.68, 0.06], [-64.25, 0.6, 0.06], [-64.45, 0.5, 0.1], [-64.62, 0.43, 0.2]], 0.009, 7)); // the ring's
  q.add('rubber', tube([[J[0] - 0.08, 0.89, 0.05], [-64.1, 0.98, 0.03], [-64.6, 1.05, 0.03], [-65.05, 1.16, 0.035], [-65.3, 1.45, 0.05], [-65.36, 1.72, 0.06], [-65.35, 1.855, 0.095]], 0.008, 7)); // the lamp's
  for (const [x, y] of [[-64.3, 1.005], [-64.85, 1.1]] as const) q.add('steel', rod(0.006, 0.05, 6).rotateX(PI / 2).translate(x, y, 0));
  p.merge(q, 0, floor, wall);
  p.lamp(-65.3, floor + 1.55, wall + 0.55, 0xffa04a, 13, 4.6);
  p.wash(0xffa24c, 0.62, 2.1, 1.7, -65.35, floor + 1.55, wall + 0.006); p.wash(0xff9a40, 0.3, 4.6, 3.3, -65.2, floor + 0.012, wall + 1.1, 0, -PI / 2);
  // What a sharp eye sees from the floor: warm light low between the crates, and on the girder's top edge.
  for (const z of [13.35, 15.0]) p.lens(box(0.02, 0.012, 0.66, 0).translate(-63.96, floor + 0.01, z), 0xff8f35, 0.9);
  p.wash(0xff9a40, 0.5, 1.5, 3.9, -63.75, floor + 0.013, 13.9, 0, -PI / 2);

  // The far end: a locker stood open, a heavy tool case in it.
  const l = new Part(), W = 0.74, D = 0.5, T0 = 1.86;
  for (const s of [-1, 1]) block(l, 'coldSageDeep', s * (W / 2), T0 / 2, D / 2, 0.016, T0, D, 0.7, 0.002, 1.4); block(l, 'coldSageDeep', 0, T0 / 2, 0.01, W, T0, 0.016, 0.45, 0.002); block(l, 'coldSageDeep', 0, T0, D / 2, W + 0.03, 0.03, D + 0.02, 0.8); block(l, 'coldSageDeep', 0, 0.05, D / 2, W, 0.1, D, 0.6);
  block(l, 'coldSageDeep', 0, 1.42, D / 2, W - 0.02, 0.016, D - 0.03, 0.8, 0.002); for (const [x, m, h] of [[-0.24, 'red', 0.13], [-0.1, 'brass', 0.1], [0.07, 'creamPad', 0.15], [0.23, 'foundryAmber', 0.11]] as const) l.add(m, turn([[0, 0], [0.05, 0], [0.052, 0.004], [0.05, 0.01], [0.05, h], [0.046, h + 0.006], [0, h + 0.006]], 18).translate(x, 1.428, 0.24), { shade: 0.6, wear: 1.5 });
  const d = new Part(); block(d, 'coldSageDeep', W / 2 - 0.01, 0, 0, W - 0.03, T0 - 0.14, 0.02, 0.85, 0.005, 1.6); for (let j = 0; j < 5; j++) block(d, 'black', W / 2, 0.62 + j * 0.035, 0.011, 0.3, 0.012, 0.004, 1, 0); block(d, 'railSteel', W - 0.08, 0, 0.022, 0.03, 0.14, 0.024, 0.8);
  l.merge(d, -W / 2, T0 / 2 + 0.05, D + 0.012, -2.05);
  const c = new Part(); block(c, 'hullBlack', 0, 0.13, 0, 0.58, 0.24, 0.3, 1.3, 0.016, 1.6); block(c, 'hullBlack', 0, 0.28, 0, 0.58, 0.055, 0.3, 1.5, 0.016, 1.6); block(c, 'railSteel', 0, 0.247, 0, 0.586, 0.008, 0.306, 0.8, 0.001); for (const s of [-1, 1]) { block(c, 'brass', s * 0.18, 0.245, 0.155, 0.05, 0.07, 0.014, 0.8, 0.003); for (const u of [-1, 1]) block(c, 'steel', s * 0.265, 0.13 + u * 0.09, 0.148, 0.05, 0.05, 0.012, 0.8, 0.003); }
  c.add('rubber', tube([[-0.09, 0.305, 0], [-0.085, 0.345, 0], [0.085, 0.345, 0], [0.09, 0.305, 0]], 0.012, 8));
  l.merge(c, 0.0, 0.1, 0.27, 0.06);
  p.merge(l, -74.78, floor, 12.9, PI / 2); p.shade(0.5, 0.74, -74.5, floor, 12.9, 0.9);
  b.data.pickups.push({ kind: 'overcharge', pos: [-74.05, floor + 0.62, 12.9] }, { kind: 'cells', pos: [-72.6, floor + 0.5, 11.7], amount: 40 });
  b.data.triggers.push({ id: 'secret_night-shift', min: [-75, floor - 0.1, 10.8], max: [-63.2, floor + 2.2, 16.6], once: true });
}

/** `solids` are the loft's crates: [x, z, w, h, d, yaw]. `rails` run from one point to the next along the deck's edge. */
export function nightShift(b: LevelBuilder, p: Part, o: { floor: number; wall: number; solids: readonly (readonly [number, number, number, number, number, number])[]; rails: readonly [V3, V3][] }) {
  wayUp(b, p); hideaway(b, p, o.floor, o.wall);
  const solid = (x: number, z: number, w: number, h: number, d: number, yaw: number) => b.physics.addStaticBox(new Vector3(x, o.floor + h / 2, z), new Vector3(w / 2, h / 2, d / 2), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw));
  for (const s of o.solids) solid(...s);
  solid(-65.75, o.wall + 0.72, 1, 0.52, 0.7, 0.05); solid(-74.53, 12.9, 0.5, 1.86, 0.76, 0); solid(-68.8, o.wall + 0.62, 2, 0.24, 0.84, 0.03);
  for (const [x, z] of [[-65.9, 13.6], [-65.5, 13]] as const) solid(x, z, 0.5, 0.88, 0.5, 0.4);
  for (const [a, c] of o.rails) b.physics.addRail(new Vector3(...a), new Vector3(...c), 1.06);
}
