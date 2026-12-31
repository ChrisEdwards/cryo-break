// The observation gallery: a dark mezzanine behind glass, its desks and seats turned to the table, and the ramp and stair
// that climb to it. Draws only; its colliders are in meddeck.ts.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { molding } from '../kit/molding';
import { Part, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { pulseLine } from '../kit/pulse';
import { box, plate, tube, turn, type V2, type V3 } from '../kit/shape';
import { roundRect } from '../kit/access';
import { MED_FLOOR } from './med-floor';
import { DAY } from './med-light';
import { BACK, DECK_Y, EDGE, FIRST, LAST, RAMP, theatreRoof } from './med-plan';

const LOW = -91.75, HIGH = -71.3, INNER = RAMP.x + RAMP.width / 2, MID = (FIRST + LAST) / 2, SPAN = LAST - FIRST;
/** Its own round columns, by z. */
export const COLUMNS = [-85.24, -79.28, -75.65] as const;
const HALF = 1.4;
/** Wide enough to run up two abreast. `gate` is where the deck's guard stops for it. */
export const STAIR = { steps: 12, tread: 0.38, z: HIGH - HALF, half: HALF, rail: HALF + 0.04, gate: HIGH - 2 * HALF - 0.04 } as const;

export function buildGallery(b: LevelBuilder) {
  front(b); deckEdge(b); rails(b); ramp(b); stair(b);
}

/** The glazed front. Local x runs along it (toward -z for the theatre's side, toward +z for the observers'). */
function front(b: LevelBuilder) {
  const face = (side: 1 | -1, build: (p: Part, z: (v: number) => number) => void) => { const p = new Part(); build(p, (v) => -side * (v - MID)); p.place(b, [EDGE, 0, MID], side * Math.PI / 2); };
  const half = SPAN / 2, n = 8, step = SPAN / n;
  for (const side of [1, -1] as const) face(side, (p) => {
    // Parapet: riveted pearl panels on a dark sheet.
    p.add('plum', box(SPAN, 0.9, 0.02, 0.002, { open: ['-z'] }).translate(0, DECK_Y + 0.43, 0.066), { shade: 0.6 });
    for (let i = 0; i < n; i++) {
      const x = -half + (i + 0.5) * step;
      p.add(i % 3 === 1 ? 'pearlWarm' : 'pearl', plate(roundRect(step - 0.014, 0.76, 0.03, 3), 0.034, { c: 0.009 }).translate(x, DECK_Y + 0.46, 0.106), { slide: [i * 1.1, side] });
      for (const u of [-1, 1]) for (const y of [0.17, 0.75]) p.add('stainless', hexBolt(0.013).translate(x + u * (step / 2 - 0.07), DECK_Y + y, 0.106), {});
    }
    if (side < 0) p.add('plum', box(SPAN, 0.09, 0.04, 0.01, { open: ['-z', '-y'] }).translate(0, DECK_Y + 0.045, 0.115), {});
    // Sill, with the line of light under its nose on the observers' side.
    p.add('plum', molding([[-half, 3.25, 0], [half, 3.25, 0]], [0, 0, 1], [[0, 0], [0, 0.12], [0.02, 0.155], [0.07, 0.155], [0.09, 0.13], [0.09, 0]], {}), {});
    if (side < 0) pulseLine(p, [[-half + 0.1, 3.215, 0.118], [half - 0.1, 3.215, 0.118]], [0, 0, 1], { glow: [0.3, 0.2], channel: 'pearlCool' });
    // Mullions.
    for (let i = 0; i <= 4; i++) { const x = -half + SPAN * i / 4; p.add('plum', molding([[x, 3.33, 0], [x, 4.84, 0]], [0, 0, 1], [[0.066, 0], [0.066, 0.07], [0.04, 0.105], [-0.04, 0.105], [-0.066, 0.07], [-0.066, 0]], { shade: [0.7, 0.9, 1, 0.9, 0.7, 1] }), {}); }
    // Header.
    p.add('plum', box(SPAN + 0.13, 0.75, 0.13, 0.03, { open: ['-z'] }).translate(0, 5.18, 0.065), {});
    if (side > 0) pulseLine(p, [[-half + 0.12, 4.885, 0.133], [half - 0.12, 4.885, 0.133]], [0, 0, 1], { glow: [0.34, 0.2], channel: 'plum' });
    else for (let i = 0; i < 6; i++) {
      const w = SPAN / 6, x = -half + (i + 0.5) * w; p.add(i % 2 ? 'pearl' : 'pearlWarm', plate(roundRect(w - 0.014, 0.6, 0.03, 3), 0.03, { c: 0.008 }).translate(x, 5.19, 0.158), { slide: [i, 3] });
      for (const u of [-1, 1]) for (const y of [4.96, 5.42]) p.add('stainless', hexBolt(0.013).translate(x + u * (w / 2 - 0.08), y, 0.158), {});
    }
    // The dome comes down behind the header as an arch of padding.
    const roof = Array.from({ length: 29 }, (_, i): V2 => { const x = -half + SPAN * i / 28; return [x, theatreRoof(EDGE + side * 0.12, MID - side * x) - 0.02]; });
    p.add('inkPad', plate([[-half, 5.5], [half, 5.5], ...[...roof].reverse()], 0.03, { c: 0 }).translate(0, 0, 0.06), { shade: 0.9 });
    p.add('pearl', molding(roof.map(([x, y]): V3 => [x, y - 0.1, 0.05]), [0, 0, 1], [[-0.1, 0], [-0.1, 0.09], [-0.07, 0.12], [0.07, 0.12], [0.1, 0.09], [0.1, 0]], { shade: [0.6, 0.85, 1, 0.8, 0.6, 1] }), {});
    for (const x of [-half + 0.06, half - 0.06]) p.add('pearl', box(0.16, Math.max(0.2, roof[0]![1] - 5.5), 0.16, 0.03, { open: ['-z'] }).translate(x, (roof[0]![1] + 5.5) / 2, 0.08), {});
  });
}

/** The deck's edge, its underside with a few dim lamps let in, and the columns that hold it. */
function deckEdge(b: LevelBuilder) {
  const p = new Part(), L = HIGH - LOW;
  p.add('plum', molding([[EDGE, DECK_Y, LOW], [EDGE, DECK_Y, HIGH]], [1, 0, 0], [[0.02, -0.1], [0.02, 0.13], [0, 0.155], [-0.05, 0.16], [-0.06, 0.13], [-0.3, 0.13], [-0.31, 0.16], [-0.4, 0.16], [-0.42, 0.13], [-0.42, -0.1]], {}), {});
  for (let z = LOW + 0.6; z < HIGH; z += 1.2) p.add('stainless', hexBolt(0.014).rotateY(Math.PI / 2).translate(EDGE + 0.13, DECK_Y - 0.18, z), {});
  const w = EDGE - INNER - 0.1, x = (EDGE + INNER) / 2, bays = 8;
  p.add('plum', box(w, 0.02, L, 0.002, { open: ['+y', '+x', '-x', '+z', '-z'] }).translate(x, DECK_Y - 0.266, (LOW + HIGH) / 2), { shade: 0.6 });
  // Its underside is close overhead: small screwed panels between the joists, three to a bay, and two pipes through them.
  for (let i = 0; i < bays; i++) for (let k = 0; k < 3; k++) {
    const pw = w / 3 - 0.03, pd = L / bays - 0.15, z = LOW + L * (i + 0.5) / bays, px = x + (k - 1) * w / 3;
    p.add(['pearlCool', 'pearl', 'pearlWarm'][(i * 2 + k) % 3] as Paint, plate(roundRect(pw, pd, 0.05, 3), 0.02, { c: 0.006 }).rotateX(Math.PI / 2).translate(px, DECK_Y - 0.276, z), { shade: 0.62, slide: [i * 1.3, k] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('stainless', hexBolt(0.011).rotateX(Math.PI / 2).translate(px + sx * (pw / 2 - 0.05), DECK_Y - 0.296, z + sz * (pd / 2 - 0.05)), {});
  }
  coolantMain(p, [[INNER + 0.24, DECK_Y - 0.375, LOW + 0.1], [INNER + 0.24, DECK_Y - 0.375, HIGH - 0.1]], 0.035, { every: 2.55 }); goldLine(p, [[INNER + 0.36, DECK_Y - 0.36, LOW + 0.1], [INNER + 0.36, DECK_Y - 0.36, HIGH - 0.1]], 0.014, { clips: 2.55, far: true });
  for (let i = 0; i <= bays; i++) p.add('plum', box(w, 0.09, 0.11, 0.014, { open: ['+y'] }).translate(x, DECK_Y - 0.32, LOW + 0.06 + (L - 0.12) * i / bays), {});
  for (let i = 0; i < bays; i++) if (i % 2 === 1) {
    const z = LOW + L * (i + 0.5) / bays;
    for (const u of [-0.75, 0.75]) { p.add('pearl', box(0.2, 0.05, 0.8, 0.012, { open: ['+y'] }).translate(x + u, DECK_Y - 0.31, z), {}); p.lens(box(0.12, 0.012, 0.7, 0.003).translate(x + u, DECK_Y - 0.338, z), DAY, 1.1); }
  }
  for (const z of COLUMNS) {
    const q = new Part();
    q.add('plum', turn([[0.27, 0], [0.27, 0.1], [0.25, 0.12], [0.19, 0.13], [0.18, 0.17], [0.165, 0.3], [0.165, 1.78], [0.18, 1.9], [0.2, 1.92], [0.25, 1.95], [0.25, 2.1]], 32), {});
    q.add('stainless', turn([[0.168, -0.03], [0.178, -0.026], [0.178, 0.026], [0.168, 0.03]], 32).translate(0, 1.7, 0), {});
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; q.add('stainless', hexBolt(0.013).rotateX(-Math.PI / 2).translate(Math.cos(a) * 0.225, 0.125, Math.sin(a) * 0.225), {}); }
    p.merge(q, EDGE - 0.23, 0, z);
  }
  p.place(b, [0, 0, 0]);
}

/** Pearl posts with a collar at each rail, and dark rails you could run a hand along. */
export function railing(p: Part, a: V3, c: V3, o: { height?: number; rail?: Paint; ends?: [boolean, boolean]; every?: number; mids?: number[] } = {}) {
  const H = o.height ?? 1.04, L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(1, Math.round(L / (o.every ?? 1.35))), at = (k: number, y = 0): V3 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k + y, a[2] + (c[2] - a[2]) * k];
  const rail = (y: number, r: number, paint: Paint, seg: number) => p.add(paint, tube([at(0, y), at(1, y)], r, seg, { swap: true, caps: true }), {});
  rail(H, 0.036, o.rail ?? 'plum', 16);
  const mids = o.mids ?? [0.36, 0.7]; for (const y of mids) rail(y * H, 0.017, o.rail ?? 'plum', 10);
  for (let i = 0; i <= n; i++) {
    if ((i === 0 && o.ends?.[0] === false) || (i === n && o.ends?.[1] === false)) continue;
    const q = new Part();
    q.add('pearl', turn([[0.03, 0], [0.03, H - 0.05]], 18), {});
    q.add('pearlWarm', turn([[0, 0], [0.072, 0], [0.072, 0.014], [0.05, 0.026], [0.04, 0.06], [0.03, 0.065]], 22), {});
    for (const y of mids) q.add('pearlWarm', turn([[0.03, -0.036], [0.039, -0.032], [0.039, 0.032], [0.03, 0.036]], 18).translate(0, y * H, 0), {});
    q.add('pearlWarm', turn([[0.03, -0.075], [0.044, -0.065], [0.05, -0.02], [0.05, 0.0], [0.04, 0.01]], 18).translate(0, H, 0), {});
    p.merge(q, ...at(i / n));
  }
}
function rails(b: LevelBuilder) {
  const p = new Part(), y = DECK_Y;
  railing(p, [EDGE, y, LOW + 0.07], [EDGE, y, FIRST - 0.12]); railing(p, [EDGE, y, LAST + 0.12], [EDGE, y, STAIR.gate]);
  railing(p, [INNER, y, RAMP.head], [INNER, y, HIGH - 0.03], { height: 0.99, ends: [true, true] });
  railing(p, [BACK + 0.07, y, LOW + 0.03], [EDGE - 0.08, y, LOW + 0.03], { height: 1.02 }); railing(p, [INNER + 0.08, y, HIGH], [EDGE - 0.02, y, HIGH], { height: 1.02 });
  // A plum kick strip under every guard that stands over a drop.
  p.add('plum', box(0.05, 0.11, STAIR.gate - LAST - 0.1, 0.01).translate(EDGE, y + 0.055, (STAIR.gate + LAST + 0.1) / 2), {}); p.add('plum', box(0.05, 0.11, FIRST - 0.1 - LOW, 0.01).translate(EDGE, y + 0.055, (FIRST - 0.1 + LOW) / 2), {});
  p.add('plum', box(0.05, 0.11, HIGH - RAMP.head, 0.01).translate(INNER, y + 0.055, (HIGH + RAMP.head) / 2), {});
  p.place(b, [0, 0, 0]);
}

function ramp(b: LevelBuilder) {
  const run = RAMP.foot - RAMP.head, L = Math.hypot(run, DECK_Y), tilt = Math.atan2(DECK_Y, run), w = RAMP.width;
  // +x climbs.
  const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeRotationZ(tilt)).setPosition(RAMP.x, 0, RAMP.foot);
  b.geo(MED_FLOOR, new THREE.BoxGeometry(L, 0.2, w - 0.12).translate(L / 2, -0.1, 0).applyMatrix4(m));
  const p = new Part();
  for (const s of [-1, 1]) p.add('plum', box(L, 0.24, 0.07, 0.014).translate(L / 2, -0.115, s * (w / 2 - 0.035)), {});
  for (let x = 0.5; x < L - 0.2; x += 0.62) p.add('pearlCool', box(0.02, 0.004, w - 0.5, 0.0015, { open: ['-y'] }).translate(x, 0.003, 0), {});
  for (const x of [0.14, L - 0.14]) p.add('chalk', box(0.09, 0.004, w - 0.3, 0.0015, { open: ['-y'] }).translate(x, 0.003, 0), {});
  p.place(b, m);
  const q = new Part();
  for (const s of [-1, 1]) railing(q, [RAMP.x + s * (w / 2 - 0.034), 0.02, RAMP.foot - 0.12], [RAMP.x + s * (w / 2 - 0.034), DECK_Y + 0.0, RAMP.head + 0.02], { height: 0.95, ends: [true, s < 0] });
  // The wedge underneath, closed: plum, with pearl let into it.
  const wedge = (g: number): V2[] => [[0.9 + g * 6, 0], [run, 0], [run, DECK_Y - 0.26 - g], [0.9 + g * 6, (0.9 + g * 6) * DECK_Y / run - 0.12 - g]];
  q.merge(new Part().add('plum', plate(wedge(0), 0.05, { c: 0.006 }), {}).add('plum', plate([[4.2, 0.12], [9.2, 0.12], [9.2, 9.2 * DECK_Y / run - 0.4], [4.2, 4.2 * DECK_Y / run - 0.4]], 0.014, { c: 0.005 }).translate(0, 0, 0.014), {}).add('plum', plate([[9.3, 0.12], [run - 0.1, 0.12], [run - 0.1, DECK_Y - 0.42], [9.3, 9.3 * DECK_Y / run - 0.4]], 0.014, { c: 0.005 }).translate(0, 0, 0.014), {}), INNER + 0.02, 0, RAMP.foot, Math.PI / 2);
  // Small white foot lamps along the wall side.
  for (let i = 0; i < 6; i++) { const z = RAMP.foot - 1.2 - i * 2.5, y = (RAMP.foot - z) * DECK_Y / run; q.add('pearl', plate(roundRect(0.34, 0.12, 0.05), 0.04, { c: 0.012 }).rotateY(Math.PI / 2).translate(BACK + 0.14, y + 0.42, z), {}); q.lens(box(0.008, 0.03, 0.22, 0.002).translate(BACK + 0.145, y + 0.42, z), DAY, 1.6); }
  q.place(b, [0, 0, 0]);
}

function stair(b: LevelBuilder) {
  const p = new Part(), { steps, tread, z, half, rail } = STAIR, up = DECK_Y / steps, east = EDGE + steps * tread;
  for (let i = 0; i < steps; i++) {
    const x = east - (i + 1) * tread, y = (i + 1) * up;
    p.add('plum', box(tread, up + 0.02, half * 2 - 0.1, 0.006, { open: ['-y'] }).translate(x + tread / 2, y - up / 2 - 0.01, z), { shade: 0.8 });
    p.add('rubber', box(tread - 0.09, 0.008, half * 2 - 0.16, 0.002, { open: ['-y'] }).translate(x + tread / 2 - 0.04, y + 0.001, z), {});
    p.add('pearl', box(0.07, 0.034, half * 2 - 0.1, 0.01).translate(x + tread - 0.03, y - 0.014, z), {});
    if (i % 3 === 1) p.lens(box(0.006, 0.016, half * 1.5, 0.002).translate(x + tread + 0.004, y - 0.048, z), DAY, 1.3);
  }
  for (const s of [-1, 1]) {
    const side: V2[] = [[0, 0], [steps * tread + 0.02, 0], [steps * tread + 0.02, up + 0.04], [0, DECK_Y + 0.04]];
    const g = plate(s > 0 ? side : side.map(([x, y]): V2 => [-x, y]).reverse(), 0.06, { c: 0.01 });
    p.add('plum', s > 0 ? g.translate(EDGE, 0, z + half + 0.05) : g.rotateY(Math.PI).translate(EDGE, 0, z - half - 0.05), {});
    railing(p, [EDGE, DECK_Y, z + s * rail], [east - 0.1, 0.06, z + s * rail], { height: 1.0, every: 1.5 });
  }
  p.place(b, [0, 0, 0]);
}
