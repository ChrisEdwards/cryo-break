// The machinery under the Grand Atrium's walk. The octagon's four cut corners each hide a plant bay: her pumps in the south
// pair, her coolant's surge vessels and switchgear in the north. More switchgear is let into the side walls. All of it stands
// behind the hall's own colliders, with a rail along their line, so nothing you can stand on has changed. Draws only.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { boltRing, cabinet, controlBox, motor, skid, vessel } from '../kit/machines';
import { molding } from '../kit/molding';
import { Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { flange, gauge, valve } from '../kit/pipes';
import type { Run } from '../kit/run';
import { box, plate, tube, turn } from '../kit/shape';

/** The opening's half width and height, and how far back the bay goes. */
const HALF = 2.3, TOP = 4.5, DEEP = 1.65, IN = 1.95;
const BACK = { toward: [0, 0, -1] as V3, reach: 0.16 };

/** One bay for each diagonal wall. `run` is the wall it is cut in. */
export function plantBays(b: LevelBuilder, diagonals: readonly Run[]) {
  for (const run of diagonals) {
    const [x, , z] = run.at(run.length / 2, 0, 0), p = shell(run.length);
    p.merge(z > -81 ? pumps(x > 0 ? 1 : -1) : vessels(x > 0 ? 1 : -1));
    p.place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(run.length / 2, 0, 0)));
  }
}

/** Lining, frame, lamp and rail. The hall is on +z, the wall's face at z = 0. */
function shell(length: number): Part {
  const p = new Part(), side = length / 2, C = TOP + 0.12;
  p.add('charcoal', plate([[-HALF, 0], [HALF, 0], [IN, DEEP], [-IN, DEEP]], 0.03, { c: 0 }).rotateX(-Math.PI / 2), { slide: true });
  p.add('inkPad', plate([[-IN, 0], [IN, 0], [IN, C + 0.08], [-IN, C + 0.08]], 0.03, { c: 0 }).translate(0, 0, -DEEP), {});
  p.add('charcoal', plate([[-IN, -DEEP], [IN, -DEEP], [HALF, 0], [-HALF, 0]], 0.03, { c: 0 }).rotateX(Math.PI / 2).translate(0, C, 0), {});
  // Splayed cheeks, with a rib each.
  const L = Math.hypot(HALF - IN, DEEP), turnBy = Math.atan2(DEEP, HALF - IN);
  for (const s of [-1, 1]) {
    p.add('ink', plate([[-L / 2, 0], [L / 2, 0], [L / 2, C], [-L / 2, C]], 0.03, { c: 0 }).rotateY(-s * turnBy).translate(s * (HALF + IN) / 2, 0, -DEEP / 2), {});
    p.add('plum', box(0.12, C, 0.1, 0.02).translate(s * (IN + 0.02), C / 2, -DEEP + 0.08), {});
    // The wall either side of the opening.
    p.add('ink', plate([[-(side - HALF) / 2, 0], [(side - HALF) / 2, 0], [(side - HALF) / 2, 5.7], [-(side - HALF) / 2, 5.7]], 0.03, { c: 0 }).translate(s * (side + HALF) / 2, 0, 0.02), {});
    p.add('plum', box(side - HALF, 0.56, 0.06, 0.015, { open: ['-z', '-y'] }).translate(s * (side + HALF) / 2, 0.28, 0.05), {});
  }
  p.add('ink', box(2 * HALF, 5.7 - TOP, 0.03, 0.004).translate(0, (5.7 + TOP) / 2, 0.005), {});
  const mouth: V3[] = [[-HALF, 0, 0], [-HALF, TOP - 0.45, 0], [-HALF + 0.13, TOP - 0.13, 0], [-HALF + 0.45, TOP, 0], [HALF - 0.45, TOP, 0], [HALF - 0.13, TOP - 0.13, 0], [HALF, TOP - 0.45, 0], [HALF, 0, 0]];
  p.add('pearl', molding(mouth, [0, 0, 1], [[-0.06, -0.14], [-0.06, 0.06], [-0.03, 0.1], [0.1, 0.1], [0.14, 0.05], [0.14, -0.14]], { caps: false }), {});
  for (const s of [-1, 1]) for (const y of [0.7, 2.1, 3.5]) p.add('stainless', hexBolt(0.018).translate(s * (HALF + 0.04), y, 0.1), {});
  // Two tubes of working light under the lintel, shining back on the plant.
  for (const s of [-1, 1]) {
    p.add('pearlCool', box(1.3, 0.08, 0.2, 0.02).translate(s * 0.95, C - 0.07, -0.42), {});
    p.lens(box(1.2, 0.02, 0.13, 0.004).rotateX(0.35).translate(s * 0.95, C - 0.125, -0.44), 0xe8efff, 3.6);
  }
  p.wash(0xb9ccf5, 0.22, 3.6, 1.2, 0, 0.04, -0.75, 0, -Math.PI / 2);
  // A kerb and a rail where you stop.
  p.add('plum', box(2 * HALF - 0.06, 0.13, 0.12, 0.02, { open: ['-y'] }).translate(0, 0.065, -0.1), {});
  for (const x of [-HALF + 0.12, -0.76, 0.76, HALF - 0.12]) p.add('steelDark', box(0.05, 0.96, 0.05, 0.01).translate(x, 0.6, -0.1), {});
  p.add('gold', tube([[-HALF + 0.05, 1.07, -0.1], [HALF - 0.05, 1.07, -0.1]], 0.03, 12, { swap: true }), { fine: 0.03 });
  p.add('steelDark', tube([[-HALF + 0.05, 0.62, -0.1], [HALF - 0.05, 0.62, -0.1]], 0.018, 8, { swap: true }), { fine: 0.018 });
  return p;
}

/** A coolant pump and its motor on one frame, a gate valve over it, and mains as thick as your leg. */
function pumps(hand: number): Part {
  const p = new Part(), T = 0.24, Z = -0.72, at = (x: number) => x * hand, Y = T + 0.44;
  p.merge(skid(3.1, 0.92, T, { paint: 'steelDark', frost: 0 }), at(-0.35), 0.02, Z);
  // Motor, coupling guard, casing: one shaft.
  p.merge(motor(0.3, 1.12, { paint: 'pearlCool', frost: 0, box: hand > 0 ? Math.PI / 2 : -Math.PI / 2 }), at(-0.18), Y, Z, 0, 0, -hand * Math.PI / 2);
  for (const x of [0.12, 0.62]) p.add('steelDark', box(0.12, 0.2, 0.5, 0.02).translate(at(x), T + 0.1, Z), {});
  p.add('gold', turn([[0.13, -0.13], [0.15, -0.12], [0.15, 0.12], [0.13, 0.13]], 24).rotateZ(Math.PI / 2).translate(at(-0.32), Y, Z), {});
  p.add('pearl', turn([[0, -0.2], [0.27, -0.2], [0.36, -0.13], [0.39, 0], [0.36, 0.13], [0.27, 0.2], [0, 0.2]], 40, { soft: true }).rotateZ(Math.PI / 2).translate(at(-0.68), Y, Z), {});
  p.add('pearl', box(0.3, 0.3, 0.46, 0.03).translate(at(-0.68), T + 0.13, Z), {});
  const face = new Part(); boltRing(face, 0.31, 0, 12, 0.018); p.merge(face, at(-0.89), Y, Z, 0, 0, hand * Math.PI / 2);
  // Up through the valve, over the motor and away through the roof; and the suction beside it.
  const up = coolantMain(p, [[at(-0.68), Y + 0.34, Z], [at(-0.68), 3.05, Z], [at(1.5), 3.05, Z], [at(1.5), 4.62, Z]], 0.15, { bellows: [3.1], every: 1.1 });
  valve(p, up.station(0.55), 0.15, { up: [0, 0, 1], paint: 'pearlCool', wheel: 'steelDark', size: 0.21, frost: 0 }); flange(p, up.station(0.05), 0.15, { paint: 'pearlCool', frost: 0 });
  const suck = coolantMain(p, [[at(-0.85), Y, Z], [at(-1.62), Y, Z], [at(-1.62), 4.62, Z]], 0.17, { bellows: [2.6], every: 1.3 });
  flange(p, suck.station(0.12), 0.17, { paint: 'pearlCool', frost: 0 }); valve(p, suck.station(1.65), 0.17, { up: [0, 0, 1], paint: 'pearlCool', wheel: 'steelDark', size: 0.19, frost: 0 });
  // A bypass between them, with its own small valve.
  const by = coolantMain(p, [[at(-1.62), 2.55, Z], [at(-0.68), 2.55, Z]], 0.075); valve(p, by.station(0.47), 0.075, { up: [0, 0, 1], paint: 'pearlCool', wheel: 'steelDark', size: 0.11, frost: 0 });
  for (const [x, v] of [[-0.5, 0.3], [-1.45, 0.15]] as const) gauge(p, [at(x), 1.62, Z + 0.2], [0, 0, 1], { value: v, r: 0.075 });
  // Thin lines on the wall behind, and the switchgear that runs it all.
  for (const [k, r] of [[0, 0.032], [1, 0.026]] as const) goldLine(p, [[at(-1.15 + k * 0.14), 0.3, -DEEP + 0.16], [at(-1.15 + k * 0.14), 3.75 - k * 0.14, -DEEP + 0.16], [at(0.72 - k * 0.14), 3.75 - k * 0.14, -DEEP + 0.16], [at(0.72 - k * 0.14), 1.3, -DEEP + 0.16]], r, { wall: BACK });
  p.merge(cabinet(0.6, 1.8, 0.5, { paint: 'pearlCool', frost: 0, seed: 2 + hand, lamps: [0x9fe8c8, 0xffc070] }), at(1.24), 0.03, -1.15);
  p.merge(cabinet(0.6, 1.45, 0.5, { paint: 'pearl', frost: 0, seed: 5 + hand, lamps: [0x9fe8c8] }), at(1.86), 0.03, -1.1);
  p.merge(controlBox(0.4, 0.5, 0.16, { paint: 'plum', glands: 3, lead: 0.4, lamp: 0xffc070 }), at(0.4), 2.1, -DEEP + 0.04);
  return p;
}

/** Two surge vessels, a header that joins five risers, and the cases they come out of. */
function vessels(hand: number): Part {
  const p = new Part(), Z = -0.82, at = (x: number) => x * hand, H = 2.95;
  for (const [x, h] of [[-1.52, 2.35], [-0.62, 2.35]] as const) {
    p.merge(vessel(0.37, h, { paint: 'pearl', frost: 0, seed: x, manway: x < -1, base: 0.22 }), at(x), 0.03, Z);
    p.add('gold', turn([[0.374, -0.03], [0.384, -0.024], [0.384, 0.024], [0.374, 0.03]], 36).translate(at(x), 1.72, Z), {});
    coolantMain(p, [[at(x), h + 0.12, Z], [at(x), H, Z]], 0.075);
  }
  const head = coolantMain(p, [[at(-1.85), H, Z], [at(2.0), H, Z]], 0.14, { bellows: [1.75], every: 0.9 });
  for (const s of [0.02, head.length - 0.02]) flange(p, head.station(s), 0.14, { paint: 'pearlCool', frost: 0 });
  coolantMain(p, [[at(-1.07), H, Z], [at(-1.07), 4.62, Z]], 0.12, { every: 0.8 });
  // Cases, and what rises out of them into the header.
  for (const [i, x] of [0.22, 1.02].entries()) p.merge(cabinet(0.76, 1.05, 0.62, { paint: 'plum', frost: 0, doors: 1, seed: i + hand, lamps: [i ? 0xffc070 : 0x9fe8c8] }), at(x), 0.03, -1.2);
  p.merge(cabinet(0.56, 2.05, 0.55, { paint: 'pearlCool', frost: 0, seed: 7, lamps: [0x9fe8c8, 0x9fe8c8, 0xffc070] }), at(1.76), 0.03, -1.18);
  for (const x of [0.02, 0.42, 0.88]) {
    const r = coolantMain(p, [[at(x), 1.08, -0.9], [at(x), H - 0.1, -0.9]], 0.06, { every: 3 });
    valve(p, r.station(0.72), 0.06, { up: [0, 0, 1], paint: 'pearlCool', wheel: 'steelDark', size: 0.1, frost: 0 });
  }
  for (const [x, y] of [[0.22, 3.42], [1.16, 3.56], [1.3, 3.7]] as const) goldLine(p, [[at(x), 1.08, -0.72], [at(x), y, -0.72], [at(-1.7), y, -0.72], [at(-1.7), 4.62, -0.72]], 0.03, { clips: 1.6 });
  gauge(p, [at(-0.25), H + 0.12, Z + 0.1], [0, 0, 1], { value: 0.2, r: 0.075 });
  return p;
}

/** Three switch cabinets let into a side wall, their doors a hand's breadth proud of it, under a small manifold. `w`: its bay. */
export function switchBay(w: number, seed: number): Part {
  const p = new Part(), n = 3, k = (w - 0.12) / n, back = -0.42;
  p.add('charcoal', plate([[-w / 2, 0], [w / 2, 0], [w / 2, 5.7], [-w / 2, 5.7]], 0.02, { c: 0 }).translate(0, 0, back - 0.01), {});
  p.add('steelDark', box(w, 0.03, 0.5, 0.004, { open: ['-y'] }).translate(0, 0.002, back / 2 + 0.03), {});
  for (const s of [-1, 1]) p.add('ink', plate([[0, 0], [-back, 0], [-back, 5.7], [0, 5.7]], 0.02, { c: 0, back: true }).rotateY(Math.PI / 2).translate(s * w / 2, 0, 0), {});
  for (let i = 0; i < n; i++) {
    const x = (i - 1) * k, h = [1.95, 1.95, 1.5][(i + seed) % 3]!;
    p.merge(cabinet(k - 0.03, h, 0.5, { paint: i === 1 ? 'pearlCool' : 'plum', frost: 0, doors: 1, seed: seed + i, lamps: i === 1 ? [0x9fe8c8, 0xffc070] : [0x9fe8c8] }), x, 0.02, back);
    // Out of its lid, through a collar, into the header.
    const r = coolantMain(p, [[x - 0.12, h + 0.04, -0.18], [x - 0.12, 2.95, -0.18]], 0.055, { every: 3 });
    flange(p, r.station(0.03), 0.055, { paint: 'pearlCool', frost: 0 });
    goldLine(p, [[x + 0.13, h + 0.04, -0.2], [x + 0.13, 3.3 + i * 0.12, -0.2], [w / 2 - 0.2 - i * 0.12, 3.3 + i * 0.12, -0.2], [w / 2 - 0.2 - i * 0.12, 4.6, -0.2]], 0.026, { clips: 1.5 });
  }
  const head = coolantMain(p, [[-w / 2 + 0.12, 2.95, -0.18], [w / 2 - 0.12, 2.95, -0.18]], 0.1, { bellows: [w * 0.42], every: 0.7 });
  for (const s of [0.03, head.length - 0.03]) flange(p, head.station(s), 0.1, { paint: 'pearlCool', frost: 0 });
  coolantMain(p, [[-w / 2 + 0.36, 2.95, -0.18], [-w / 2 + 0.36, 4.82, -0.18]], 0.075, { every: 1.1 });
  gauge(p, [0.2, 3.02, -0.06], [0, 0, 1], { value: 0.35, r: 0.07 });
  p.add('pearlCool', box(w * 0.6, 0.06, 0.16, 0.015).translate(0, 4.5, -0.1), {}); p.lens(box(w * 0.54, 0.016, 0.1, 0.004).translate(0, 4.464, -0.1), 0xe8efff, 2.6);
  p.wash(0xb9ccf5, 0.4, w * 1.1, 2.6, 0, 3.6, back + 0.03);
  return p;
}
