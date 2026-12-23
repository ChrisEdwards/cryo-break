// The Spire Lift: Level 2's own shaft, working and dry, and what Deck 2 adds to it. A pearl throat between the dais door and
// the car, the lavender line that climbs out of it and gives up, eight metres of nothing, then the next deck's jade.
import type { LevelBuilder } from '../../game/level';
import { goldLine } from '../kit/coolant';
import { doorLine } from '../kit/deck-door';
import { JADE } from '../kit/fixtures';
import { molding } from '../kit/molding';
import { collidersOnly, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { pulseLine } from '../kit/pulse';
import { box, plate, rod, tube, unit, type V2, type V3 } from '../kit/shape';
import { dressShaft } from '../shared/shaft-dress';
import { buildSpireShaft, SPIRE } from '../shared/spire-shaft';

const { y0: SILL, landing: LANDING, south: SOUTH } = SPIRE, W = 3, H = 3.5;
/** Where the dais door's frame ends, and how much further the throat reaches: the car's gate runs 4 cm beyond. */
const FRAME = SOUTH - 0.1, REACH = 0.3;
/** The line stops eight metres above the deck. */
const LINE_END = SILL + 8;
const COLLARS = [0.42, 1.34, 2.26];

export function buildLiftShaft(b: LevelBuilder) {
  collidersOnly(b, () => buildSpireShaft(b));
  dressShaft(b);
  throat().place(b, [0, SILL, FRAME], Math.PI);
  southWall().place(b, [0, 0, SOUTH], Math.PI);
}

/** Bolted collars on the dais door's own lining, in line with the throat's: white ribs from the deck to the car. Drawn with
 * the atrium, like the frame they're bolted to. */
export function dressLiftDoor(b: LevelBuilder) {
  const p = new Part(), F: V3 = [0, 0, 1], strap: V2[] = [[0.01, 0.206], [-0.044, 0.206], [-0.05, 0.212], [-0.05, 0.352], [-0.02, 0.45], [0.03, 0.45]];
  for (const f of [0, Math.PI]) {
    const q = new Part(), collar = (a: V3, c: V3) => q.add('pearlCool', molding([a, c], F, strap), {});
    for (const s of [-1, 1]) for (const y of COLLARS) {
      collar([s * W / 2, y + s * 0.13, 0], [s * W / 2, y - s * 0.13, 0]);
      for (const e of [-0.08, 0.08]) q.add('stainless', hexBolt(0.015).rotateY(-s * Math.PI / 2).translate(s * (W / 2 - 0.05), y + e, 0.28), {});
    }
    for (const x of [-0.86, 0.86]) {
      collar([x - 0.13, H, 0], [x + 0.13, H, 0]);
      for (const e of [-0.08, 0.08]) q.add('stainless', hexBolt(0.015).rotateX(Math.PI / 2).translate(x + e, H - 0.05, 0.28), {});
    }
    p.merge(q, 0, 0, 0, f);
  }
  p.place(b, [0, SILL, SOUTH + 0.5]);
}

/** White ends here. Faces +z, into the shaft; its foot is the deck. */
function throat(): Part {
  const p = new Part(), F: V3 = [0, 0, 1], line = doorLine(W, H), D = REACH;
  const body: V2[] = [[0.02, -0.02], [0.02, 0.07], [0.05, 0.075], [0.05, 0.165], [0.02, 0.17], [0.02, D - 0.05], [0.06, D], [0.4, D], [0.47, D - 0.07], [0.47, -0.02]];
  p.add('pearl', molding(line, F, body, { caps: false }), {});
  // A fat plum bead on the lip, as on every frame of this deck, and a black seal where the car's gate comes down.
  const bead = Array.from({ length: 8 }, (_, i): V2 => { const t = Math.PI * i / 7; return [0.1 - Math.cos(t) * 0.036, Math.sin(t) * 0.034]; });
  p.add('plum', molding(line.map(([x, y]): V3 => [x, y, D - 0.004]), F, bead, { caps: false }), {});
  p.add('black', molding(line.map(([x, y]): V3 => [x, y, D - 0.002]), F, [[0.4, 0], [0.4, 0.02], [0.47, 0.02], [0.47, -0.05]], { caps: false }), {});
  // Bolted collars, like the atrium's ribs.
  const collar = (a: V3, c: V3) => p.add('pearlCool', molding([a, c], F, body.map(([x, z]): V2 => [x < 0.03 ? x - 0.008 : x > 0.3 ? x + 0.012 : x, z > D - 0.06 ? z + 0.02 : z])), {});
  for (const s of [-1, 1]) for (const y of COLLARS) {
    collar([s * W / 2, y + s * 0.13, 0], [s * W / 2, y - s * 0.13, 0]);
    for (const x of [0.17, 0.36]) for (const e of [-0.08, 0.08]) p.add('stainless', hexBolt(0.015).translate(s * (W / 2 + x), y + e, D + 0.02), {});
    for (const e of [-0.08, 0.08]) p.add('stainless', hexBolt(0.013).rotateY(-s * Math.PI / 2).translate(s * (W / 2 + 0.012), y + e, 0.21), {});
  }
  for (const x of [-0.86, 0.86]) {
    collar([x - 0.13, H, 0], [x + 0.13, H, 0]);
    for (const y of [0.17, 0.36]) for (const e of [-0.08, 0.08]) p.add('stainless', hexBolt(0.015).translate(x + e, H + y, D + 0.02), {});
  }
  // The deck's line lies in the groove, all the way round, shining across the way you walk.
  const lit = doorLine(W, H, undefined, 0.038), facing = lit.map((_, i): V3 => {
    const [ax, ay] = lit[Math.max(0, i - 1)]!, [cx, cy] = lit[Math.min(lit.length - 1, i + 1)]!;
    return unit([cy - ay, ax - cx, 0]);
  });
  pulseLine(p, lit.map(([x, y]): V3 => [x, y, 0.12]), facing, { glow: [0.13, 0.2] });
  // A lens in the crown keeps the white white, and stops at the car.
  p.add('plum', box(1.1, 0.03, 0.075, 0.008).translate(0, H + 0.014, 0.215), {}); p.lens(box(1.02, 0.02, 0.04, 0.006, { open: ['+y'] }).translate(0, H - 0.004, 0.215), 0xe9e4ff, 2.2);
  p.lamp(0, H - 0.8, -0.12, 0xe9e4ff, 2.6, 2.4);
  // The sill: the last of the deck, then tape, then the car's black steel.
  p.add('steelDark', box(W + 0.3, 0.09, D + 0.06, 0.006, { open: ['-y'] }).translate(0, -0.043, D / 2 - 0.01), { slide: true });
  p.decal({ kind: 'hazard', w: 2.9, h: 0.17 }, 0, 0.0025, 0.17, 0, -Math.PI / 2);
  return p;
}

/** The wall that slides past the gate: the one thing you look at for seven seconds. Faces +z from the shaft's south plates, so
 * its x runs the other way. Everything stands clear of the ring beams and 20 cm short of the car. */
function southWall(): Part {
  const p = new Part(), Z = 0.19, from = SILL + H + 0.42, to = LANDING - 1.12, long = to - from, mid = (from + to) / 2;
  // Rungs of a cable ladder, its bundle strapped in: three gold cores of the coolant line and the lift's own black feeds.
  const T = -0.92, half = 0.27;
  for (const s of [-1, 1]) p.add('galv', box(0.03, long, 0.07, 0.004, { open: ['+y', '-y'] }).translate(T + s * half, mid, Z), { slide: true });
  for (let y = from + 0.22; y < to; y += 0.44) p.add('galvDark', box(2 * half, 0.05, 0.016, 0.003).translate(T, y, Z - 0.02), { slide: true });
  for (const [x, r] of [[-0.2, 0.026], [-0.14, 0.02], [0.02, 0.018], [0.2, 0.028]] as const)
    p.add('rubber', tube(Array.from({ length: 18 }, (_, i): V3 => [T + x + 0.006 * Math.sin(i * 1.9 + x * 30), from - 0.2 + (long + 0.3) * i / 17, Z + 0.008 + r]), r, 7), {});
  for (const [i, x] of [-0.075, 0.075, 0.13].entries()) goldLine(p, [[T + x, from - 0.2, Z + 0.032], [T + x, to + 0.1, Z + 0.032]], 0.02, { clips: 0.88, joints: [1.6 + i * 0.22, 4.7 + i * 0.22, 7.3 + i * 0.22] });
  for (let y = from + 0.66; y < to; y += 0.88) {
    p.add('stainless', plate([[-half - 0.05, -0.028], [half + 0.05, -0.028], [half + 0.05, 0.028], [-half - 0.05, 0.028]], 0.012, { back: true, c: 0.004 }).translate(T, y, Z + 0.085), { slide: true });
    for (const s of [-1, 1]) {
      p.add('stainless', box(0.06, 0.12, Z + 0.06, 0.008).translate(T + s * (half + 0.055), y, (Z + 0.06) / 2 + 0.03), { slide: true });
      p.add('stainless', hexBolt(0.014).translate(T + s * (half + 0.055), y, Z + 0.093), {});
    }
  }
  // Governor ropes, clamped, and the planed track the landing doors are coupled by.
  for (const x of [0.44, 0.5, 0.56]) p.add('steel', rod(0.011, long, 8).translate(x, from, Z + 0.03), {});
  for (let y = from + 0.9; y < to; y += 1.76) {
    p.add('stainless', box(0.24, 0.07, 0.05, 0.008).translate(0.5, y, Z + 0.03), { slide: true }); p.add('castDark', box(0.05, 0.05, Z, 0.006).translate(0.5, y, Z / 2 + 0.02), {});
    for (const e of [-0.09, 0.09]) p.add('stainless', hexBolt(0.013).translate(0.5 + e, y, Z + 0.055), {});
  }
  p.add('steel', box(0.17, long, 0.03, 0.004, { open: ['+y', '-y'] }).translate(1.04, mid, Z), { slide: true });
  p.add('stainless', box(0.09, long, 0.06, 0.008, { open: ['+y', '-y'] }).translate(1.04, mid, Z + 0.04), { slide: true, shade: 1.15 });
  for (let y = from + 0.4; y < to; y += 1.32) for (const s of [-1, 1]) {
    p.add('castDark', box(0.13, 0.26, 0.05, 0.01).translate(1.04 + s * 0.15, y, Z), {}); p.add('castDark', box(0.05, 0.12, Z, 0.008).translate(1.04 + s * 0.17, y, Z / 2 + 0.02), {});
    for (const e of [-0.08, 0.08]) p.add('stainless', hexBolt(0.017).translate(1.04 + s * 0.17, y + e, Z + 0.025), {});
  }
  // The lavender line, climbing out of the arch in the deck's own white channel, to a blank cap.
  const X = -0.08, foot = SILL + H + 0.36;
  pulseLine(p, [[X, foot, Z + 0.03], [X, LINE_END, Z + 0.03]], [0, 0, 1], { channel: 'pearl', glow: [0.5, 0.34] });
  p.add('pearl', box(0.15, 0.2, 0.09, 0.02).translate(X, LINE_END + 0.09, Z + 0.02), {}); p.add('pearl', box(0.15, 0.14, 0.09, 0.02).translate(X, foot, Z + 0.02), {});
  for (const e of [-0.045, 0.045]) p.add('stainless', hexBolt(0.01).translate(X + e, LINE_END + 0.15, Z + 0.065), {});
  for (let y = foot + 0.6; y < LINE_END; y += 0.88) p.add('pearlCool', box(0.16, 0.05, 0.06, 0.012).translate(X, y, Z - 0.02), {});
  for (let y = foot + 0.6; y < LINE_END; y += 0.88) p.add('castDark', box(0.05, 0.05, Z, 0.006).translate(X, y, Z / 2), {});
  // Metres above Deck 2, sprayed beside it: they are what tells your eye you're climbing.
  for (let m = 5; m < LANDING - SILL - 1.4; m++) if (![7, 10.5].some((beam) => Math.abs(m + 0.3 - beam) < 0.24)) p.decal({ kind: 'stencil', text: `${m} M`, size: 0.15, worn: 0.3 }, 0.22, SILL + m + 0.3, 0.036);
  // The landing's approach lamps come down to meet the car, brighter the nearer it gets.
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const y = to - 0.12 - k * (0.34 + k * 0.05), h = 0.2 - k * 0.022;
    p.add('castDark', box(0.1, h + 0.08, 0.07, 0.01).translate(s * 1.42, y, 0.07), {});
    p.lens(box(0.036, h, 0.012, 0.004, { open: ['-z'] }).translate(s * 1.42, y, 0.11), JADE, 2.6 * 0.68 ** k);
  }
  p.wash(JADE, 0.3, 2.2, 1.9, 0, to - 0.2, 0.045);
  return p;
}
