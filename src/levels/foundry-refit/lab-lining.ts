// What the Last Bay's wall carries between its posts: gas, vacuum, power and air for a room that opened to space's cold on purpose.
// Everything here is in one wall panel's frame: x along it, y the world's height, z out into the room (the cladding's face is at 0.049).
import { Quaternion, Vector3, type Matrix4 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { hash, Part, type Paint } from '../kit/paint';
import { hexBolt, stud } from '../kit/panels';
import { box, plate, rod, tube, turn, type V3 } from '../kit/shape';

const { PI, cos, sin } = Math, Z = 0.049;
const block = (q: Part, m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, c = 0.005, wear = 0.8) => q.add(m, box(w, h, d, c).translate(x, y, z), { shade, wear });
const ringed = (q: Part, w: number, h: number, step: number, x: number, y: number, z: number, r = 0.011) => {
  for (let k = 0, n = Math.round(w / step); k <= n; k++) for (const s of [-1, 1]) q.add('steel', stud(r).translate(x - w / 2 + (w * k) / n, y + (s * h) / 2, z), { shade: 0.7 });
  for (let k = 1, n = Math.round(h / step); k < n; k++) for (const s of [-1, 1]) q.add('steel', stud(r).translate(x + (s * w) / 2, y - h / 2 + (h * k) / n, z), { shade: 0.7 });
};

/** The post over a joint: a rolled channel in dark blue, its lips to the room, on a shoe, with a bolted fishplate at each rail. */
export function labPost(q: Part, x: number, top = 6.9) {
  const h = top + 2.6, y = (top - 2.6) / 2 + 0.0;
  block(q, 'foundryBlue', x, y, 0.075, 0.17, h, 0.05, 0.6, 0.004); for (const s of [-1, 1]) block(q, 'foundryBlue', x + s * 0.071, y, 0.135, 0.022, h, 0.1, 0.9, 0.004);
  for (const v of [-1.94, 0.35, 2.48, 4.7, 6.55]) { block(q, 'steelDark', x, v, 0.19, 0.2, 0.2, 0.016, 0.8, 0.004); for (const e of [-1, 1]) for (const f of [-1, 1]) q.add('steel', hexBolt(0.014).translate(x + e * 0.066, v + f * 0.062, 0.198), { shade: 0.75 }); }
  block(q, 'castDark', x, -2.62, 0.13, 0.25, 0.34, 0.17, 0.8, 0.012);
}

const gaugeAt = (q: Part, x: number, y: number, z: number, w: number, at: number, unit = 'kPa', max = 400) => {
  q.add('steelDark', turn([[0, 0], [w * 0.56, 0], [w * 0.56, 0.03], [w * 0.5, 0.034], [w * 0.5, 0.022], [0, 0.022]], 24).rotateX(PI / 2).translate(x, y, z), { shade: 0.8, wear: 1 });
  q.decal({ kind: 'dial', unit, max, at, w }, x, y, z + 0.022);
};
const wheel = (q: Part, x: number, y: number, z: number, r: number, paint: Paint) => {
  q.add(paint, tube(Array.from({ length: 21 }, (_, k): V3 => [x + r * cos((k * PI) / 10), y + r * sin((k * PI) / 10), z]), r * 0.13, 7), { shade: 0.7, wear: 1.2 });
  for (const a of [0, PI / 3, -PI / 3]) q.add(paint, box(2 * r, r * 0.16, 0.012, 0.002).rotateZ(a).translate(x, y, z), { shade: 0.6 });
  q.add('steel', rod(r * 0.2, 0.09, 10).rotateX(PI / 2).translate(x, y, z - 0.08), { shade: 0.7 });
};

/** Four regulators off one main, each with its own gauge and cock, dropping to numbered taps. */
function manifold(q: Part, x: number, y: number) {
  block(q, 'pearl', x, y, Z + 0.012, 1.3, 1.02, 0.024, 0.72); ringed(q, 1.2, 0.92, 0.3, x, y, Z + 0.024);
  q.add('stainless', tube([[x - 0.56, y + 0.12, Z + 0.09], [x + 0.56, y + 0.12, Z + 0.09]], 0.026, 12), { shade: 0.7 });
  for (let k = 0; k < 4; k++) {
    const u = x - 0.42 + k * 0.28; gaugeAt(q, u, y + 0.33, Z + 0.06, 0.13, [0, 0.42, 0, 0.18][k]!); q.add('steelDark', rod(0.012, 0.13, 8).translate(u, y + 0.13, Z + 0.09), { shade: 0.8 });
    q.add('brass', tube([[u, y + 0.12, Z + 0.09], [u, y - 0.26, Z + 0.09], [u, y - 0.31, Z + 0.06], [u, y - 0.32, Z]], 0.014, 9), { shade: 0.75 }); wheel(q, u, y - 0.05, Z + 0.16, 0.046, k === 1 ? 'red' : 'steelDark');
    q.add('brass', turn([[0, 0], [0.022, 0], [0.022, 0.05], [0, 0.05]], 6).translate(u, y - 0.2, Z + 0.09), { shade: 0.8 });
    block(q, 'steelDark', u, y - 0.41, Z + 0.028, 0.16, 0.045, 0.008, 0.7, 0.001);
  }
}
/** A round-cornered hatch on two hinges, dogged by a lever, over the pipe chase. */
function hatch(q: Part, x: number, y: number) {
  const w = 0.92, h = 0.86, c = 0.14, pts = (g: number) => [[w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c], [-w / 2 + c, -h / 2]].map(([u, v]): [number, number] => [u! * g, v! * g]);
  q.add('steelDark', plate(pts(1.12), 0.03, { back: true, c: 0.006 }).translate(x, y, Z + 0.03), { shade: 0.8, wear: 1 }); q.add('pearl', plate(pts(1), 0.045, { back: true, c: 0.014 }).translate(x, y, Z + 0.075), { shade: 0.74, wear: 1 });
  for (const v of [-0.24, 0.24]) { block(q, 'steelDark', x - w / 2 - 0.03, y + v, Z + 0.07, 0.15, 0.09, 0.03, 0.8); q.add('steel', rod(0.016, 0.13, 10).translate(x - w / 2 - 0.05, y + v - 0.065, Z + 0.09), { shade: 0.7 }); }
  q.add('steelDark', turn([[0, 0], [0.055, 0], [0.05, 0.03], [0, 0.034]], 16).rotateX(PI / 2).translate(x + 0.33, y, Z + 0.075), { shade: 0.9 }); q.add('steel', box(0.03, 0.27, 0.026, 0.008).rotateZ(-0.35).translate(x + 0.31, y - 0.06, Z + 0.115), { shade: 0.75, wear: 1.2 });
}
/** Louvres in a frame: the bay breathes through here. */
function grille(q: Part, x: number, y: number) {
  const w = 0.74, h = 1.16; block(q, 'black', x, y, Z + 0.006, w, h, 0.012, 1, 0); for (const s of [-1, 1]) { block(q, 'aluminiumDark', x + (s * w) / 2, y, Z + 0.024, 0.06, h + 0.06, 0.048, 0.7); block(q, 'aluminiumDark', x, y + (s * h) / 2, Z + 0.024, w, 0.06, 0.048, 0.7); }
  for (let k = 0; k < 15; k++) q.add('aluminiumDark', box(w - 0.06, 0.066, 0.008, 0.002).rotateX(-0.75).translate(x, y - h / 2 + 0.08 + k * 0.071, Z + 0.026), { shade: 0.62, wear: 0.6 });
  ringed(q, w, h, 0.38, x, y, Z + 0.048);
}
/** Six rotary isolators over a bus duct, conduits going down to the benches. */
function isolators(q: Part, x: number, y: number) {
  block(q, 'warmGrey', x, y, Z + 0.05, 1.12, 0.8, 0.1, 0.62, 0.012, 1.1); ringed(q, 1.04, 0.72, 0.52, x, y, Z + 0.1);
  for (let k = 0; k < 6; k++) { const u = x - 0.34 + (k % 3) * 0.34, v = y + 0.19 - Math.floor(k / 3) * 0.36; q.add('black', turn([[0, 0], [0.095, 0], [0.09, 0.022], [0, 0.026]], 24).rotateX(PI / 2).translate(u, v, Z + 0.1), { shade: 1.8 }); q.add(k === 4 ? 'red' : 'steelDark', box(0.03, 0.15, 0.036, 0.008).rotateZ(k === 4 ? 1.57 : 0.1 * (hash(k) - 0.5)).translate(u, v, Z + 0.142), { shade: 0.7, wear: 1.2 }); }
  for (let k = 0; k < 5; k++) { const u = x - 0.36 + k * 0.18; q.add('galvDark', tube([[u, y - 0.4, Z + 0.05], [u, -2.45, Z + 0.05]], 0.02, 8), { shade: 0.9 }); }
  for (const v of [-0.6, -1.05]) block(q, 'steelDark', x, y + v, Z + 0.06, 0.92, 0.04, 0.05, 0.75);
}
/** A lit specimen case let into the wall: three shelves of samples behind glass that has frosted at the corners. */
function specimenCase(q: Part, x: number, y: number) {
  const w = 1.3, h = 0.98; block(q, 'black', x, y, Z + 0.004, w - 0.1, h - 0.1, 0.008, 1, 0); for (const s of [-1, 1]) { block(q, 'aluminiumDark', x + s * (w / 2 - 0.03), y, Z + 0.05, 0.08, h, 0.1, 0.72, 0.01); block(q, 'aluminiumDark', x, y + s * (h / 2 - 0.03), Z + 0.05, w - 0.12, 0.08, 0.1, 0.72, 0.01); }
  for (let j = 0; j < 2; j++) { const v = y - 0.16 + j * 0.34; block(q, 'stainless', x, v, Z + 0.045, w - 0.14, 0.012, 0.07, 0.6, 0.002); for (let k = 0; k < 8; k++) { const u = x - 0.5 + k * 0.142, t = 0.08 + 0.11 * hash(j, k); q.add((['copper', 'stainless', 'gold', 'castGrey', 'cream'] as Paint[])[Math.floor(hash(k, j, 2) * 5)]!, k % 3 ? rod(0.022 + 0.018 * hash(k), t, 12).translate(u, v + 0.006, Z + 0.045) : box(0.075, t, 0.05, 0.006).translate(u, v + 0.006 + t / 2, Z + 0.045), { shade: 0.6 }); } }
  q.lens(box(w - 0.24, 0.018, 0.02, 0.002).translate(x, y + h / 2 - 0.09, Z + 0.07), 0xfff1da, 1.1); ringed(q, w - 0.05, h - 0.05, 0.3, x, y, Z + 0.1, 0.009);
}
/** Cladding off: the frames, the lagged main and the looms behind it. What came off leans on the wall beside it. */
function gutted(q: Part, x: number) {
  const w = 1.0, y0 = -2.45, y1 = 2.4, h = y1 - y0, y = (y0 + y1) / 2; block(q, 'black', x, y, Z + 0.004, w, h, 0.008, 1, 0);
  for (const s of [-1, 1]) block(q, 'hullBlack', x + (s * w) / 2, y, Z + 0.03, 0.07, h, 0.06, 1.4); for (const v of [y0, -0.9, 0.7, y1]) { block(q, 'hullBlack', x, v, Z + 0.035, w, 0.07, 0.05, 1.3); for (const e of [-0.42, 0.42]) q.add('steel', hexBolt(0.014).translate(x + e, v, Z + 0.06), { shade: 0.7 }); }
  q.add('jacket', tube([[x - 0.27, y0, Z + 0.1], [x - 0.27, y1, Z + 0.1]], 0.075, 14), { shade: 0.6 }); for (const v of [-1.7, -0.3, 1.4]) q.add('steel', turn([[0.076, 0], [0.084, 0], [0.084, 0.03], [0.076, 0.03]], 16).translate(x - 0.27, v, Z + 0.1), { shade: 0.7 });
  for (const [u, r, m] of [[-0.08, 0.03, 'copper'], [0.02, 0.03, 'copper'], [0.14, 0.024, 'steelDark']] as const) q.add(m, tube([[x + u, y0, Z + 0.08], [x + u, y1, Z + 0.08]], r, 10), { shade: 0.6 });
  for (let k = 0; k < 6; k++) q.add((['rubber', 'tubeOrange', 'pvcBlue', 'rubber', 'red', 'rubber'] as const)[k]!, tube(Array.from({ length: 9 }, (_, i): V3 => [x + 0.27 + k * 0.026 + 0.018 * sin(i * 1.4 + k), y0 + (h * i) / 8, Z + 0.075 + 0.01 * cos(i * 2 + k)]), 0.011, 6), { shade: 0.75 });
  for (const v of [-1.3, 0.1, 1.6]) block(q, 'black', x + 0.335, v, Z + 0.09, 0.19, 0.03, 0.05, 2);
}
function leaning(b: LevelBuilder, q: Part, x: number, m: Matrix4) {
  const w = 0.98, h = 2.2, out = 0.52, tilt = Math.asin((out - 0.1) / h), s = new Part();
  s.add('pearlCool', box(w, h, 0.05, 0.008).translate(0, h / 2, 0), { shade: 0.95, wear: 1 }); for (const e of [-1, 1]) for (const v of [0.1, h - 0.1]) { s.add('black', rod(0.02, 0.004, 10).rotateX(PI / 2).translate(e * (w / 2 - 0.1), v, 0.025)); } s.add('aluminiumDark', box(w + 0.01, 0.04, 0.056, 0.004).translate(0, 0.02, 0), { shade: 0.8 }); s.decal({ kind: 'scuff', w: 0.8, h: 0.4, seed: 1, strength: 0.7 }, 0, 0.35, 0.026);
  q.merge(s, x, -3, out, 0, -tilt, 0);
  const at = new Vector3(x, -2, out / 2 + 0.05).applyMatrix4(m); b.physics.addStaticBox(at, new Vector3(w / 2, 1, out / 2 + 0.05), new Quaternion().setFromRotationMatrix(m));
}

/** What hangs on wall panel `edge`, `w` long. The chamber, racks and lockers stand before the panels left out. */
export function labFittings(b: LevelBuilder, q: Part, edge: number, w: number, m: Matrix4) {
  const x = w / 2 + 0.03;
  switch (edge) {
    case 1: case 8: case 21: return grille(q, x, -0.62);
    case 3: case 15: return hatch(q, x, -0.72);
    case 4: case 14: case 19: return manifold(q, x, -0.62);
    case 9: case 20: return isolators(q, x, -0.62);
    case 13: case 17: return specimenCase(q, x, -0.6);
    case 23: gutted(q, x - 0.45); return leaning(b, q, x + 0.58, m);
  }
}

/** The hood's iron: a bolted strap at each of its joints, and four hangers up to the roof's ribs. In the ring's frame, y from the world. */
export function hoodIron(p: Part, cx: number, cz: number) {
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 12, q = new Part(); block(q, 'aluminiumDark', 0, 3.28, 5.37, 0.09, 0.6, 0.02, 0.72, 0.003); for (const v of [3.06, 3.2, 3.36, 3.5]) q.add('steel', hexBolt(0.013).translate(0, v, 5.38), { shade: 0.75 });
    if (j % 6 === 2) {
      block(q, 'hullBlack', 0, 3.66, 5.3, 0.34, 0.34, 0.24, 1.2, 0.01); for (const e of [-0.11, 0.11]) for (const v of [3.58, 3.74]) q.add('steel', hexBolt(0.02).translate(e, v, 5.42), { shade: 0.75 });
      for (const e of [-0.09, 0.09]) q.add('hullBlack', tube([[e, 3.76, 5.3], [e, 6.86, 6.05]], 0.034, 8), { shade: 1.2, wear: 0.8 }); for (const t of [0.3, 0.62]) block(q, 'hullBlack', 0, 3.76 + 3.1 * t, 5.3 + 0.75 * t, 0.24, 0.07, 0.03, 1.3);
      q.add('hullBlack', box(0.09, 0.09, 5.2, 0.008).translate(0, 3.86, 2.7), { shade: 1.1 });
    }
    p.merge(q, cx, 0, cz, a + PI / 2);
  }
}
