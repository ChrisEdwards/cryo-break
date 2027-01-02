import { Group } from 'three';
import { steelDeck } from './deck-steel';
import type { Game } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { hash, Part } from '../kit/paint';
import { box, Faces, rod, tube, turn, type V2 } from '../kit/shape';
import { deck } from '../kit/floor';
import { liveGroup } from '../kit/live';
import { rime, fringe } from '../kit/ice';
import type { Opening } from '../kit/run';
import { lining } from './lining';
import { FREIGHT, lift } from './layout';
import { consolePrint, consoleStand } from './freight-console';
import { gateSwitchgear, guideArms, shaftGear } from './freight-gear';
import { freightWalls } from './freight-walls';
const { PI } = Math;

export function deckSkin() {
  const p = new Part();
  p.add('charcoal', rod(5.61, 0.51, 64).translate(0, -0.25, 0));
  p.add(
    'foundryOrange',
    turn(
      [
        [5.43, -0.18],
        [5.68, -0.18],
        [5.68, 0.28],
        [5.43, 0.28],
        [5.43, -0.18],
      ],
      64,
    ),
    { wear: 0.82 },
  );
  // Twelve sectors of chequer plate on flush straps. A band across the middle is burnished where the loads roll on and off.
  const plates = new Faces(), rows = 5, cols = 48, way = -1.05;
  const at = (r: number, a: number): V3 => [r * Math.cos(a), 0.288, r * Math.sin(a)];
  for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
    const [r0, r1, a0, a1] = [(5.38 * i) / rows, (5.38 * (i + 1)) / rows, (2 * PI * k) / cols, (2 * PI * (k + 1)) / cols], q = [at(r1, a1), at(r1, a0), at(r0, a0), at(r0, a1)] as const, lot = 1.15 + 0.35 * hash(Math.floor(k / 4), 3);
    const tone = q.map(([x, , z]) => lot * (0.8 + 0.85 * Math.exp(-(((x * Math.sin(way) - z * Math.cos(way)) / 1.5) ** 2)))) as [number, number, number, number], turned = Math.floor(k / 4) * 0.52, uv = q.map(([x, , z]): V2 => [x * Math.cos(turned) + z * Math.sin(turned), z * Math.cos(turned) - x * Math.sin(turned)]) as [V2, V2, V2, V2];
    plates.flat(...q, uv, tone);
  }
  p.add('rampPlate', plates.build(), { wear: 0 });
  for (let k = 0; k < 12; k++) {
    const a = (k * PI) / 6;
    p.add('hullBlack', box(k % 2 ? 3.9 : 5.0, 0.008, 0.09, 0.002).translate(k % 2 ? 3.42 : 2.87, 0.29, 0).rotateY(a), { shade: 1.7, wear: 0 });
  }
  // The kingpin's cover, where every strap meets.
  p.add('rampPlate', turn([[0, 0.303], [0.52, 0.303], [0.56, 0.296], [0.56, 0.285]].reverse().map(([r, y]): V2 => [r, y]), 40), { shade: 2.6, wear: 0.4 });
  for (let k = 0; k < 8; k++) p.add('steel', rod(0.026, 0.006, 6).translate(0.44, 0.303, 0).rotateY((k * PI) / 4 + 0.2), { shade: 0.8 });
  guideArms(p);
  for (let k = 0; k < 36; k++) {
    const a = (k * PI) / 18;
    p.add('steel', rod(0.057, 0.031, 6).translate(0, 0.278, 5.554).rotateY(a));
  }
  const arc = (i: number, h: number): V3 => [5.46 * Math.cos((i * PI) / 180), h, 5.46 * Math.sin((i * PI) / 180)];
  for (const h of [0.82, 1.34])
    p.add(
      'railSteel',
      tube(
        Array.from({ length: 51 }, (_, i) => arc(182 + 5 * i, h)),
        0.045,
        9,
      ),
      { frost: 0.13 },
    );
  for (let i = 182; i <= 432; i += 25) {
    p.add('steel', tube([arc(i, 0.29), arc(i, 1.34)], 0.049, 8));
    p.add('foundryOrange', rod(0.086, 0.19).translate(...arc(i, 0.28)));
  }
  // Lashing rings, sunk flush so that a trolley rolls over them.
  for (const [x, z] of [[-2.9, -2.85], [0, -2.85], [2.9, -2.85], [-3.6, 0], [3.6, 0], [-2.9, 2.85], [0, 2.85], [2.9, 2.85]]) {
    p.add('black', rod(0.105, 0.004, 20).translate(x, 0.2885, z));
    p.add('steel', turn([[0.128, 0], [0.128, 0.004], [0.105, 0.006], [0.103, 0]], 24).translate(x, 0.289, z), { wear: 1.6 });
    p.add('railSteel', tube(Array.from({ length: 13 }, (_, i): V3 => [x + 0.066 * Math.cos((i * PI) / 6), 0.2955, z + 0.066 * Math.sin((i * PI) / 6)]), 0.0095, 8), { wear: 1.6 });
  }
  p.merge(consoleStand(), FREIGHT.pedestal[0] + 31.5, 0, FREIGHT.pedestal[2] + 70.5, FREIGHT.yaw);
  return p;
}
function slabStack() {
  const p = new Part();
  for (let j = 0; j < 6; j++) {
    const y = j * 0.69;
    p.add('castGrey', box(7.08, 0.66, 2.86, 0.074).translate(0, y, 0), { frost: 0.11 + 0.032 * j, shade: 0.52 + 0.055 * (j % 3) });
    for (const x of [-3, -2.5, 2.5, 3]) {
      p.add(
        'hullBlack',
        rod(0.158, 0.06, 14)
          .rotateX(PI / 2)
          .translate(x, y, 1.419),
      );
      p.add(
        'railSteel',
        rod(0.088, 0.068, 6)
          .rotateX(PI / 2)
          .translate(x, y, 1.464),
      );
    }
    for (const x of [-1.26, 1.26]) p.add('steel', box(2.06, 0.3, 0.08, 0.036).translate(x, y, 1.427), { wear: 0.82 });
    rime(p, [-3.37, y + 0.306, 1.406], [3.37, y + 0.306, 1.406], { r: 0.07, seed: j, needles: 3 });
  }
  for (const x of [-2.04, 2.04]) p.add('foundryOrange', box(0.26, 4.44, 3.04, 0.04).translate(x, 1.78, 0), { wear: 0.91 });
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.75;
    p.add('steel', rod(0.125, 0.41, 10).translate(x, 3.74, 0));
  }
  return p;
}

// The drive moves these two groups, including the console on the deck.
export function freightParts(g: Game, fixedDeck = false) {
  const print = consolePrint();
  print.position.set(FREIGHT.pedestal[0] + 31.5, 0, FREIGHT.pedestal[2] + 70.5); print.rotation.y = FREIGHT.yaw;
  const deck = fixedDeck ? new Group() : liveGroup(deckSkin(), g.mats);
  deck.add(print);
  const ropes = new Part();
  for (let i = 0; i < 8; i++) ropes.add('railSteel', rod(0.055, 1, 8).translate((i - 3.5) * 0.75, 0, 0));
  const weight = liveGroup(slabStack(), g.mats), cables = liveGroup(ropes, g.mats);
  cables.position.y = 3.9;
  weight.add(cables);
  return { deck, weight, lower(height: number) {
    weight.position.y = FREIGHT.weight - height / 3;
    cables.scale.y = FREIGHT.roof - weight.position.y - cables.position.y;
  } };
}

export function freightShaft(b: LevelBuilder, openings: Opening[]) {
  lining(b, 'lift', lift, 0, FREIGHT.roof, openings, 'clean', 0.72);
  deck(b, steelDeck(b, { name: 'lift-apron', outline: lift, levels: [0] }), lift, 0);
  const p = new Part();
  for (const x of [-35.5, -27.5]) {
    p.add('hullBlack', box(0.31, FREIGHT.roof, 1.033).translate(x, FREIGHT.roof / 2, -78));
    p.add('cutSteel', box(0.142, FREIGHT.roof, 0.19).translate(x, FREIGHT.roof / 2, -77.42), { frost: 0.23 });
    for (let j = 0; 1 + j * 3 < FREIGHT.roof; j++) p.add('steel', box(0.54, 0.38, 1.36, 0.029).translate(x, 1 + j * 3, -78));
  }
  for (let i = 0; i < 13; i++) {
    const a = ((152 + 22 * i) * PI) / 180;
    const frame = new Part();
    frame.add('hullBlack', box(0.48, FREIGHT.roof, 0.31).translate(0, FREIGHT.roof / 2, 0));
    for (const s of [-1, 1]) frame.add('steel', box(0.074, FREIGHT.roof, 0.28).translate(0.217 * s, FREIGHT.roof / 2, 0.13));
    for (let h = 1; h < FREIGHT.roof; h += 4) frame.add('castGrey', box(0.53, 0.38, 0.36).translate(0, h, 0.054));
    p.merge(frame, -31.5 + 9.61 * Math.cos(a), 0, -70.5 + 9.61 * Math.sin(a), -PI / 2 - a);
  }
  for (let k = 0; k < 10; k++) {
    const a = ((168 + k * 29) * PI) / 180,
      y = 2.42 + 2.23 * k;
    const x = -31.5 + 9.21 * Math.cos(a),
      z = -70.5 + 9.21 * Math.sin(a);
    const q = new Part();
    q.add('steel', box(0.91, 0.56, 0.39, 0.045));
    q.lens(box(0.73, 0.33, 0.046).translate(0, 0, 0.216), 0xfff4e6, 2.34);
    for (let j = -2; j <= 2; j++) q.add('hullBlack', box(0.026, 0.42, 0.038).translate(j * 0.131, 0, 0.256));
    fringe(q, [-0.46, -0.262, 0.09], [0.46, -0.262, 0.09], { seed: k, max: 0.29, density: 11, cover: 0.64 });
    q.lamp(0, -0.65, 2.45, 0xfff6ee, k ? 46 : 70, k ? 11 : 17); // the first one reaches the console
    p.merge(q, x, y, z, -PI / 2 - a);
  }
  for (let i = -1; i <= 1; i++) p.add('steel', rod(0.084, FREIGHT.roof, 9).translate(-36 + i * 0.26, 0, -77.54), { frost: 0.17 });
  dockLanding(p);
  freightWalls(p);
  shaftGear(p);
  p.place(b, [0, 0, 0]);
  b.claim('cast', () => gateSwitchgear(b));
}

// Local +Z faces the car. The projecting sill and its gussets are seen from below.
function dockLanding(p: Part) {
  const q = new Part(), a = 115 * PI / 180;
  q.add('castGrey', box(12.4, 0.38, 5.92, 0.055).translate(0, -0.19, -0.06));
  q.add('hullBlack', box(8.6, 4.35, 3.1, 0.09).translate(0, 2.17, -1.39));
  for (const s of [-1, 1]) {
    q.add('steelDark', box(3.98, 3.98, 0.2, 0.06).translate(s * 2, 2, 0.23));
    for (const y of [0.65, 2, 3.35]) {
      q.add('castSteel', box(3.38, 1.12, 0.11, 0.08).translate(s * 2, y, 0.34));
      q.add('foundryOrange', box(0.16, 0.98, 0.18, 0.02).translate(s * 0.27, y, 0.38));
    }
    q.add('foundryOrange', box(0.36, 4.24, 0.56, 0.045).translate(s * 4.2, 2.12, 0.24));
    for (const x of [1.45, 3.85]) {
      q.add('steel', tube([[s*x, -2.1, -3.1], [s*x, -0.34, 2.65]], 0.14, 8));
      q.add('steelDark', box(0.32, 0.52, 3.05, 0.04).translate(s*x, -0.39, 1.36));
    }
  }
  q.add('hullBlack', box(5.8, 2.55, 0.19, 0.04).translate(0, 1.28, 2.76));
  for (let i = -5; i <= 5; i++) q.add('castGrey', box(0.37, 2.32, 0.08, 0.02).translate(i * 0.51, 1.27, 2.86));
  q.add('hullBlack', box(4.9, 1.18, 0.07, 0.02).translate(0, 1.32, 2.95));
  q.decal({ kind: 'stencil', text: 'DOCKS', size: 0.9, color: 0xffdf94 }, 0, 1.32, 3);
  q.lens(box(3.6, 0.09, 0.16).translate(0, -0.33, 3.03), 0xffdfab, 3.5);
  q.lamp(0, 1, 5, 0xffdfa6, 38, 8);
  q.add('foundryOrange', box(12.42, 0.34, 0.13, 0.02).translate(0, -0.18, 2.94));
  q.add('foundryOrange', box(5.84, 0.18, 0.24, 0.02).translate(0, 2.53, 2.79));
  q.add('hullBlack', box(8.8, 1.35, 0.63, 0.05).translate(0, 4.85, 0.25));
  q.decal({ kind: 'stencil', text: 'DOCKS', size: 0.95, color: 0xffdf94 }, 0, 4.84, 0.58);
  q.add('steelDark', box(4.9, 0.29, 0.86, 0.04).translate(0, 5.65, 0.61));
  q.lens(box(4.62, 0.13, 0.5).translate(0, 5.53, 0.84), 0xffdfab, 4);
  q.lamp(0, 4.6, 2.4, 0xffdfa6, 96, 14);
  p.merge(q, -31.5 + 9 * Math.cos(a), FREIGHT.dock, -70.5 + 9 * Math.sin(a), -PI / 2 - a);
}
