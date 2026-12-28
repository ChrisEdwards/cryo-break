import { Mesh } from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { deck, floorPlan } from '../kit/floor';
import { liveGroup } from '../kit/live';
import { rime, fringe } from '../kit/ice';
import type { Opening } from '../kit/run';
import { lining } from './lining';
import { FREIGHT, lift } from './layout';
const { PI } = Math;

function deckSkin() {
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
  for (let i = -27; i <= 27; i++) {
    const z = i * 0.19,
      w = 2 * Math.sqrt(5.36 ** 2 - z * z);
    p.add(i % 5 ? 'railSteel' : 'steel', box(w, 0.029, 0.157, 0.009).translate(0, 0.276, z), { shade: 0.48 + 0.04 * (i % 3) });
  }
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
  const [x, , z] = FREIGHT.pedestal;
  p.add('foundryOrange', box(0.584, 1.09, 0.409, 0.044).translate(x + 31.5, 0.79, z + 70.5));
  p.add('railSteel', box(0.703, 0.14, 0.54, 0.031).translate(x + 31.5, 0.348, z + 70.5));
  for (let j = 0; j < 5; j++) p.add('hullBlack', box(0.37, 0.038, 0.02).translate(x + 31.5, 0.53 + j * 0.08, z + 70.71));
  return p;
}
function slabStack() {
  const p = new Part();
  for (let j = 0; j < 6; j++) {
    const y = j * 0.69;
    p.add('castGrey', box(7.08, 0.66, 1.56, 0.074).translate(0, y, 0), { frost: 0.11 + 0.032 * j, shade: 0.52 + 0.055 * (j % 3) });
    for (const x of [-3, -2.5, 2.5, 3]) {
      p.add(
        'hullBlack',
        rod(0.158, 0.06, 14)
          .rotateX(PI / 2)
          .translate(x, y, 0.769),
      );
      p.add(
        'railSteel',
        rod(0.088, 0.068, 6)
          .rotateX(PI / 2)
          .translate(x, y, 0.814),
      );
    }
    for (const x of [-1.26, 1.26]) p.add('steel', box(2.06, 0.3, 0.08, 0.036).translate(x, y, 0.777), { wear: 0.82 });
    rime(p, [-3.37, y + 0.306, 0.756], [3.37, y + 0.306, 0.756], { r: 0.07, seed: j, needles: 3 });
  }
  for (const x of [-2.04, 2.04]) p.add('foundryOrange', box(0.26, 4.44, 1.74, 0.04).translate(x, 1.78, 0), { wear: 0.91 });
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.75;
    p.add('railSteel', rod(0.055, 21, 8).translate(x, 3.72, 0));
    p.add('steel', rod(0.125, 0.41, 10).translate(x, 3.74, 0));
  }
  return p;
}

// The script owns both transforms. Fit over its original moving solids once, before the ride.
export function fitFreight(g: Game) {
  const [cx, cz] = FREIGHT.centre;
  const deck = g.scene.children.find((o) => o instanceof Mesh && o.position.x === cx && o.position.z === cz && o.position.y === -0.16);
  const weight = g.scene.children.find((o) => o.position.x === cx && o.position.z === -78 && o.children.length === 6);
  if (deck) deck.add(liveGroup(deckSkin(), g.mats));
  if (weight) weight.add(liveGroup(slabStack(), g.mats));
}

export function freightShaft(b: LevelBuilder, openings: Opening[]) {
  lining(b, 'lift', lift, 0, 26, openings, 'clean', 0.38);
  deck(b, floorPlan(b, { name: 'lift-apron', outline: lift, levels: [0], base: 'slate', colors: { slate: 0x373639 } }), lift, 0);
  const p = new Part();
  for (const x of [-35.5, -27.5]) {
    p.add('hullBlack', box(0.31, 26, 1.033).translate(x, 13, -78));
    p.add('cutSteel', box(0.142, 26, 0.19).translate(x, 13, -77.42), { frost: 0.23 });
    for (let j = 0; j < 9; j++) p.add('steel', box(0.54, 0.38, 1.36, 0.029).translate(x, 1 + j * 3, -78));
  }
  for (let i = 0; i < 13; i++) {
    const a = ((152 + 22 * i) * PI) / 180;
    const frame = new Part();
    frame.add('hullBlack', box(0.48, 26, 0.31).translate(0, 13, 0));
    for (const s of [-1, 1]) frame.add('steel', box(0.074, 26, 0.28).translate(0.217 * s, 13, 0.13));
    for (let h = 1; h < 26; h += 4) frame.add('castGrey', box(0.53, 0.38, 0.36).translate(0, h, 0.054));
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
    q.lamp(0, -0.65, 2.45, 0xfff6ee, 43, 11);
    p.merge(q, x, y, z, -PI / 2 - a);
  }
  for (let i = -1; i <= 1; i++) p.add('steel', rod(0.084, 26, 9).translate(-36 + i * 0.26, 0, -77.54), { frost: 0.17 });
  p.place(b, [0, 0, 0]);
}
