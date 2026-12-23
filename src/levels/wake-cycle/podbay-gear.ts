// The things people worked with in Cryo-Bay 2: the chief engineer's bench with the Arc-Wrench on it, a tool cart, the night
// watch's desk, lockers, cables. Each stands where it always stood, on the same colliders; its screens are the old ones.
import * as THREE from 'three';
import { monitor, Prop } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { rounded } from '../kit/molding';
import { hash, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, plate, rod, tube, turn, type V2 } from '../kit/shape';

/** Drawn in kit paint, stopped by the same boxes as before. */
function set(b: LevelBuilder, p: Part, at: V3, yaw: number, solids: [centre: V3, half: V3][], prop = new Prop()) {
  p.place(b, at, yaw);
  for (const [c, h] of solids) prop.solid(c, h);
  prop.place(b, at[0], at[1], at[2], yaw);
}
const round = (w: number, h: number, r: number): V2[] => rounded([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, 4);
const caster = (p: Part, x: number, z: number, r = 0.045) => p.add('rubber', turn([[0, -0.015], [r * 0.8, -0.015], [r, -0.008], [r, 0.008], [r * 0.8, 0.015], [0, 0.015]], 18).rotateZ(Math.PI / 2).translate(x, r, z), {}).add('stainless', box(0.045, 0.05, 0.05, 0.006).translate(x, r * 1.9, z), {});

/** Hand tools lying flat, face up along +z, handle down -y. */
const spanner = (L: number, w: number) => { // open at one end, a ring at the other
  const p = new Part(), a = w * 1.5, y = L / 2;
  p.add('stainless', plate([[-w / 2, -y + a * 0.6], [w / 2, -y + a * 0.6], [w / 2, y - a * 0.7], [a, y - a * 0.2], [a * 0.95, y + a * 0.5], [a * 0.45, y + a * 0.62], [a * 0.42, y], [-a * 0.42, y], [-a * 0.45, y + a * 0.62], [-a * 0.95, y + a * 0.5], [-a, y - a * 0.2], [-w / 2, y - a * 0.7]], 0.012, { c: 0.003 }), { slide: true });
  p.add('stainless', turn([[a * 0.55, 0], [a, 0], [a, 0.014], [a * 0.55, 0.014], [a * 0.55, 0]], 18).rotateX(Math.PI / 2).translate(0, -y, -0.001), {});
  return p;
};
const driver = (L: number, paint: 'gold' | 'plum' | 'hoseBraid') => new Part().add('stainless', rod(0.005, L * 0.55, 10).translate(0, -L * 0.5, 0.012), {}).add(paint === 'hoseBraid' ? 'chalk' : paint === 'gold' ? 'yellow' : 'plum', turn([[0.006, 0.02], [0.015, 0.03], [0.017, 0.06], [0.013, L * 0.3], [0.017, L * 0.42], [0.012, L * 0.46], [0, L * 0.46]], 14).translate(0, 0, 0.012), {});
const hammer = () => new Part().add('steelDark', rod(0.011, 0.24, 12).translate(0, -0.2, 0.02), {}).add('rubberGrey', turn([[0.014, -0.2], [0.017, -0.19], [0.017, -0.08], [0.013, -0.07]], 14).translate(0, 0, 0.02), {}).add('stainless', turn([[0, -0.055], [0.019, -0.055], [0.021, -0.05], [0.021, -0.02], [0.014, -0.01], [0.014, 0.02], [0.008, 0.06], [0, 0.06]], 16).rotateZ(-Math.PI / 2).translate(0, 0.045, 0.02), {});
const pliers = () => { const p = new Part(); for (const s of [-1, 1]) p.add('plum', tube([[s * 0.006, 0, 0.012], [s * 0.028, -0.05, 0.012], [s * 0.026, -0.14, 0.012]], 0.009, 10, { swap: true, caps: true }), {}).add('stainless', plate((s > 0 ? [[0, -0.005], [0.02, 0], [0.014, 0.05], [0.002, 0.075], [0, 0.075]] : [[0, 0.075], [-0.002, 0.075], [-0.014, 0.05], [-0.02, 0], [0, -0.005]]) as V2[], 0.012, { c: 0.002 }).translate(0, 0, 0.018), {}); return p; };

/** Front -z, 2 m wide. The chief engineer's log hangs on the board at x -0.4, y 1.85: nothing stands in front of it. */
function bench(): Part {
  const p = new Part();
  // A steel top with a rolled edge, a rubber mat, legs on levelling feet, and a drawer pedestal.
  p.add('aluminiumDark', box(2, 0.05, 0.9, 0.012).translate(0, 0.925, 0), { slide: true }).add('stainless', box(2.02, 0.035, 0.02, 0.006).translate(0, 0.925, -0.455), {});
  p.add('rubber', plate(round(1.2, 0.58, 0.04), 0.008).rotateX(-Math.PI / 2).translate(-0.28, 0.957, -0.06), {});
  for (const x of [-0.94, 0.94]) for (const z of [-0.38, 0.38]) if (x < 0) p.add('pearl', box(0.07, 0.84, 0.07, 0.012).translate(x, 0.48, z), {}).add('stainless', turn([[0.045, 0], [0.045, 0.012], [0.014, 0.03], [0.014, 0.07]], 16).translate(x, 0, z), {});
  p.add('pearl', box(0.05, 0.05, 0.7, 0.01).translate(-0.94, 0.2, 0), {}).add('aluminiumDark', box(1.3, 0.025, 0.74, 0.006).translate(-0.3, 0.215, 0), { slide: true }).add('pearl', box(1.32, 0.05, 0.03, 0.008).translate(-0.3, 0.215, -0.38), {});
  p.add('pearl', box(0.6, 0.84, 0.82, 0.02).translate(0.68, 0.47, 0.01), {}).add('plum', box(0.56, 0.06, 0.78, 0.01).translate(0.68, 0.03, 0.01), {});
  for (let i = 0; i < 4; i++) {
    const y = 0.17 + i * 0.2; p.add(i === 2 ? 'pearlWarm' : 'pearl', plate(round(0.54, 0.176, 0.02), 0.022).rotateY(Math.PI).translate(0.68, y, -0.402), {});
    p.add('stainless', tube([[0.56, y + 0.03, -0.42], [0.56, y + 0.03, -0.45], [0.8, y + 0.03, -0.45], [0.8, y + 0.03, -0.42]], 0.007, 10, { swap: true }), {}).add('chalk', box(0.09, 0.028, 0.004, 0.001).translate(0.48, y + 0.035, -0.425), {});
  }
  // The back board: a pearl frame round punched steel, a shelf over it with a lamp under its lip.
  p.add('pearl', plate(round(2.02, 1.42, 0.04), 0.03, { holes: [round(1.92, 1.32, 0.03)] }).rotateY(Math.PI).translate(0, 1.66, 0.4), {}).add('plum', box(2, 1.4, 0.03, 0.006).translate(0, 1.66, 0.455), {});
  p.add('deckPerf', plate(round(1.94, 1.34, 0.02), 0.012, { c: 0.002 }).rotateY(Math.PI).translate(0, 1.66, 0.42), {});
  for (const x of [-0.86, 0.86]) p.add('pearlCool', box(0.05, 0.05, 0.24, 0.01).translate(x, 2.3, 0.32), {});
  p.add('aluminiumDark', box(2.02, 0.025, 0.27, 0.006).translate(0, 2.335, 0.3), { slide: true }).add('pearl', box(2.02, 0.06, 0.02, 0.006).translate(0, 2.35, 0.165), {});
  // Tools on the right of the log, each on its peg.
  const hang = (q: Part, x: number, y: number, rz = 0) => { p.merge(q, x, y, 0.405, Math.PI, 0, rz); p.add('stainless', rod(0.005, 0.03, 8).rotateX(-Math.PI / 2).translate(x, y + 0.02, 0.41), {}); };
  [0.3, 0.26, 0.225, 0.19, 0.16].forEach((L, i) => hang(spanner(L, 0.02 - i * 0.0016), 0.1 + i * 0.075, 2.02 - (0.3 - L) * 0.1, 0.02 * (i % 2)));
  hang(driver(0.27, 'plum'), 0.55, 2.0); hang(driver(0.24, 'gold'), 0.61, 2.0); hang(driver(0.21, 'hoseBraid'), 0.67, 2.0); hang(hammer(), 0.8, 2.08, 0.04);
  hang(pliers(), 0.12, 1.62); hang(pliers(), 0.24, 1.61, -0.06);
  p.add('hoseBraid', turn([[0.075, -0.026], [0.1, -0.028], [0.112, 0], [0.1, 0.028], [0.075, 0.026], [0.066, 0], [0.075, -0.026]], 28, { soft: true }).rotateX(Math.PI / 2).translate(0.46, 1.52, 0.375), {});
  p.add('stainless', rod(0.01, 0.09, 10).rotateX(-Math.PI / 2).translate(0.46, 1.585, 0.41), {});
  // Small parts in bins along the foot of the board, one of them empty.
  for (let i = 0; i < 9; i++) {
    const x = -0.82 + i * 0.205, y = 1.07; if (i === 6) continue;
    p.add(i % 4 === 1 ? 'chalk' : 'pearlCool', box(0.17, 0.02, 0.17, 0.004).translate(x, y - 0.05, 0.31), {}); for (const s of [-1, 1]) p.add(i % 4 === 1 ? 'chalk' : 'pearlCool', box(0.008, 0.1, 0.17, 0.002).translate(x + s * 0.083, y, 0.31), {}); p.add(i % 4 === 1 ? 'chalk' : 'pearlCool', box(0.17, 0.055, 0.008, 0.002).translate(x, y - 0.02, 0.226), {});
    for (let k = 0; k < 7; k++) p.add(k % 3 ? 'stainless' : 'goldDull', hexBolt(0.012 + 0.006 * hash(i, k), 0.02).rotateX(hash(k, i) * 6).translate(x + (hash(i, k, 1) - 0.5) * 0.12, y - 0.03, 0.28 + hash(i, k, 2) * 0.08), {});
  }
  // The vise on its corner, a tray, a mug gone cold eleven years ago, a test meter with its leads.
  p.add('steelDark', box(0.17, 0.05, 0.22, 0.012).translate(-0.82, 0.975, -0.28), {}).add('chalk', box(0.13, 0.09, 0.12, 0.02).translate(-0.82, 1.04, -0.25), {}).add('chalk', box(0.13, 0.07, 0.05, 0.014).translate(-0.82, 1.05, -0.39), {});
  for (const z of [-0.315, -0.36]) p.add('stainless', box(0.14, 0.045, 0.012, 0.003).translate(-0.82, 1.075, z), {});
  p.add('stainless', rod(0.013, 0.24, 14).rotateX(-Math.PI / 2).translate(-0.82, 1.02, -0.32), {}).add('stainless', rod(0.005, 0.2, 8).rotateZ(Math.PI / 2).translate(-0.72, 1.02, -0.55), {});
  p.add('pearlCool', plate(round(0.32, 0.22, 0.03), 0.01).rotateX(-Math.PI / 2).translate(0.3, 0.962, 0.05), {}).add('pearlCool', plate(round(0.32, 0.22, 0.03), 0.03, { holes: [round(0.3, 0.2, 0.024)] }).rotateX(-Math.PI / 2).translate(0.3, 0.985, 0.05), {});
  p.merge(spanner(0.17, 0.016), 0.27, 0.964, 0.05, 0.5, -Math.PI / 2); p.merge(driver(0.18, 'gold'), 0.36, 0.964, 0.08, -0.3, -Math.PI / 2);
  p.add('pearlWarm', turn([[0.036, 0], [0.042, 0.004], [0.043, 0.094], [0.04, 0.097], [0.038, 0.094], [0.037, 0.012], [0, 0.01]], 26).translate(0.74, 0.952, 0.12), {}).add('pearlWarm', tube([[0.78, 0.975, 0.12], [0.812, 0.985, 0.12], [0.812, 1.025, 0.12], [0.78, 1.035, 0.12]], 0.006, 8, { swap: true }), {});
  p.add('yellow', box(0.1, 0.04, 0.17, 0.012).translate(0.55, 0.972, -0.18), {}).add('steelDark', box(0.076, 0.006, 0.06, 0.002).translate(0.55, 0.994, -0.14), {}).add('stainless', turn([[0.018, 0], [0.018, 0.008], [0, 0.009]], 16).translate(0.55, 0.992, -0.215), {});
  p.add('rubber', tube([[0.55, 0.98, -0.26], [0.53, 0.965, -0.32], [0.42, 0.962, -0.33], [0.36, 0.962, -0.24]], 0.004, 6, { swap: true }), {});
  // Below: a coil of hose and a case on the shelf.
  p.add('hoseBraid', turn([[0.13, -0.035], [0.17, -0.04], [0.185, 0], [0.17, 0.04], [0.13, 0.035], [0.12, 0], [0.13, -0.035]], 30, { soft: true }).translate(-0.62, 0.268, 0.05), {});
  p.add('plum', box(0.42, 0.2, 0.3, 0.03).translate(-0.1, 0.33, 0.06), {}).add('stainless', box(0.05, 0.05, 0.012, 0.003).translate(-0.22, 0.36, -0.095), {}).add('stainless', box(0.05, 0.05, 0.012, 0.003).translate(0.02, 0.36, -0.095), {});
  // The task lamp: a jointed arm off the shelf, its white head over the mat.
  p.add('pearlCool', turn([[0.05, 0], [0.05, 0.02], [0.03, 0.04], [0, 0.045]], 20).translate(-0.05, 2.35, 0.26), {});
  p.add('stainless', tube([[-0.05, 2.38, 0.26], [-0.05, 2.62, 0.1], [0.02, 2.5, -0.18]], 0.011, 10, { swap: true }), {});
  for (const q of [[-0.05, 2.62, 0.1], [0.02, 2.5, -0.18]] as const) p.add('plum', turn([[0.025, -0.02], [0.03, 0], [0.025, 0.02], [0, 0.02]], 14).rotateZ(Math.PI / 2).translate(q[0] + 0.01, q[1], q[2]), {});
  p.add('pearl', turn([[0.11, -0.03], [0.115, -0.01], [0.09, 0.05], [0.04, 0.08], [0, 0.085]], 28).translate(0.02, 2.42, -0.18), {});
  p.lens(turn([[0, -0.022], [0.1, -0.022]], 24).translate(0.02, 2.42, -0.18), 0xeef2ff, 3.2);
  return p;
}
export const benchLamp: V3 = [3.55 - 0.18, 2.32, -13.02];

/** Two trays on casters, a handle, a toolbox. */
function cart(): Part {
  const p = new Part();
  for (const y of [0.25, 0.8]) { p.add('yellow', plate(round(0.92, 0.52, 0.05), 0.045, { holes: [round(0.88, 0.48, 0.04)] }).rotateX(-Math.PI / 2).translate(0, y + 0.02, 0), {}).add('aluminiumDark', box(0.88, 0.012, 0.48, 0.002).translate(0, y - 0.01, 0), { slide: true }); }
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) { p.add('stainless', rod(0.013, 0.72, 12).translate(x, 0.1, z), {}); caster(p, x, z); }
  p.add('stainless', tube([[-0.42, 0.82, -0.2], [-0.5, 0.95, -0.2], [-0.5, 0.95, 0.2], [-0.42, 0.82, 0.2]], 0.012, 12, { swap: true }), {}).add('rubber', tube([[-0.5, 0.95, -0.13], [-0.5, 0.95, 0.13]], 0.018, 12, { swap: true, caps: true }), {});
  p.add('plum', box(0.5, 0.16, 0.25, 0.02).translate(0.1, 0.89, 0), {}).add('pearlCool', box(0.51, 0.05, 0.26, 0.018).translate(0.1, 0.985, 0), {}).add('stainless', tube([[0, 1.005, 0], [0, 1.055, 0], [0.2, 1.055, 0], [0.2, 1.005, 0]], 0.008, 10, { swap: true }), {});
  for (const x of [-0.04, 0.24]) p.add('stainless', box(0.04, 0.05, 0.01, 0.003).translate(x, 0.965, -0.132), {});
  p.merge(spanner(0.24, 0.02), -0.26, 0.803, 0.06, 0.5, -Math.PI / 2); p.merge(driver(0.22, 'gold'), -0.3, 0.803, -0.06, 1.2, -Math.PI / 2);
  p.add('pearlCool', turn([[0.05, 0], [0.055, 0.01], [0.055, 0.13], [0.03, 0.16], [0.03, 0.18], [0, 0.18]], 20).translate(0.3, 0.25, 0.08), {}).add('hoseBraid', turn([[0.08, -0.02], [0.115, 0], [0.08, 0.02], [0.065, 0], [0.08, -0.02]], 24, { soft: true }).translate(-0.12, 0.27, 0), {});
  return p;
}

/** Three tall lockers, the middle one left open with a jacket in it. */
function lockers(): Part {
  const p = new Part(), w = 0.42, H = 1.9, W = 3 * w;
  p.add('plum', box(W + 0.02, 0.1, 0.46, 0.01).translate(0, 0.05, 0.02), {}).add('pearlCool', box(W + 0.04, 0.05, 0.5, 0.015).translate(0, H, 0), {}).add('pearlCool', box(W, H - 0.1, 0.02, 0.004).translate(0, H / 2 + 0.02, 0.23), { shade: 0.8 });
  for (let i = 0; i < 4; i++) p.add('pearlCool', box(0.018, H - 0.12, 0.46, 0.004).translate(-W / 2 + i * w, H / 2 + 0.03, 0), {});
  const leaf = () => {
    const q = new Part(); q.add('pearl', plate(round(w - 0.025, H - 0.17, 0.02), 0.022, { c: 0.006 }).rotateY(Math.PI), {});
    for (let k = 0; k < 5; k++) for (const y of [0.62, -0.7]) q.add('steelDark', box(0.2, 0.012, 0.004, 0.001).translate(0, y - k * 0.03, -0.0235), {});
    q.add('stainless', box(0.045, 0.14, 0.01, 0.004).translate(0.13, 0.02, -0.026), {}).add('stainless', box(0.012, 0.09, 0.024, 0.004).translate(0.13, 0.02, -0.042), {}).add('chalk', box(0.12, 0.04, 0.003, 0.001).translate(-0.05, 0.42, -0.0235), {});
    return q;
  };
  const y = H / 2 + 0.03;
  for (const i of [-1, 1]) p.merge(leaf(), i * w, y, -0.215);
  const ajar = new Part().merge(leaf(), w / 2, 0, 0); p.merge(ajar, -w / 2, y, -0.225, 1.9);
  p.add('aluminiumDark', box(w - 0.04, 0.015, 0.42, 0.003).translate(0, 1.56, 0), { slide: true }).add('stainless', rod(0.009, w - 0.03, 10).rotateZ(Math.PI / 2).translate((w - 0.03) / 2, 1.5, 0.05), {});
  // The jacket: shoulders on a hanger, sleeves falling in front.
  p.add('ink', turn([[0.02, 0], [0.1, -0.02], [0.155, -0.09], [0.16, -0.3], [0.17, -0.62], [0.15, -0.64], [0, -0.62]], 18, { soft: true }).scale(1, 1, 0.55).translate(0, 1.46, 0.06), {});
  for (const s of [-1, 1]) p.add('ink', tube([[s * 0.13, 1.4, 0.05], [s * 0.165, 1.2, 0.0], [s * 0.15, 0.92, -0.03]], 0.048, 12, { swap: true, caps: true }), {});
  p.add('yellow', box(0.2, 0.025, 0.012, 0.004).translate(0, 1.14, -0.035), {});
  p.add('rubber', box(0.13, 0.1, 0.26, 0.03).translate(-0.08, 0.17, 0), {}).add('rubber', box(0.13, 0.1, 0.26, 0.03).translate(0.08, 0.17, 0.02), {});
  return p;
}

/** The night watch's desk: a pearl counter on two legs, and the two monitors that have always stood on it. */
function desk(b: LevelBuilder, at: V3, yaw: number) {
  const p = new Part(), m = new Prop();
  p.add('charcoal', box(1.6, 0.045, 0.75, 0.014).translate(0, 0.767, 0), {}).add('pearlCool', box(1.62, 0.03, 0.77, 0.01).translate(0, 0.735, 0), {});
  p.add('pearl', plate([[-0.3, 0], [0.32, 0], [0.32, 0.06], [0.06, 0.12], [0.06, 0.6], [0.32, 0.68], [0.32, 0.73], [-0.3, 0.73], [-0.3, 0.68], [-0.06, 0.6], [-0.06, 0.12], [-0.3, 0.06]], 0.06, { c: 0.01 }).rotateY(-Math.PI / 2).translate(-0.7, 0, 0), {});
  p.add('pearl', box(0.44, 0.66, 0.6, 0.02).translate(0.52, 0.39, 0.03), {}).add('plum', box(0.4, 0.06, 0.56, 0.01).translate(0.52, 0.03, 0.03), {});
  for (const y of [0.2, 0.41, 0.61]) p.add('pearlWarm', plate(round(0.4, 0.18, 0.02), 0.018).rotateY(Math.PI).translate(0.52, y, -0.272), {}).add('stainless', box(0.14, 0.012, 0.02, 0.004).translate(0.52, y + 0.05, -0.298), {});
  p.add('pearlCool', box(0.9, 0.36, 0.02, 0.006).translate(-0.2, 0.5, 0.33), {});
  // Keyboard, trackball, a lamp that has been off for years, a stack of forms.
  p.add('steelDark', box(0.46, 0.018, 0.16, 0.006).translate(0, 0.799, -0.18), {});
  for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) p.add(k === 0 && r === 0 ? 'chalk' : 'rubberGrey', box(0.026, 0.01, 0.026, 0.003, { open: ['-y'] }).translate(-0.204 + k * 0.034, 0.812, -0.238 + r * 0.035), {});
  p.add('rubber', plate(round(0.2, 0.18, 0.02), 0.004).rotateX(-Math.PI / 2).translate(0.38, 0.794, -0.16), {}).add('steelDark', box(0.06, 0.028, 0.1, 0.012).translate(0.38, 0.806, -0.16), {});
  for (let i = 0; i < 4; i++) p.add('pearlWarm', box(0.2, 0.004, 0.28, 0.001).rotateY(0.1 * hash(i) - 0.05).translate(-0.62, 0.793 + i * 0.0045, -0.12), {});
  monitor(m, -0.36, 0.79, 0.12, 'status', 0.62, 0.1, 0.18); monitor(m, 0.36, 0.79, 0.12, 'roster', 0.62, 0.1, -0.18);
  set(b, p, at, yaw, [[[0, 0.45, 0.02], [0.8, 0.45, 0.38]]], m);
  b.data.sounds.push({ kind: 'terminal', pos: [at[0], at[1] + 0.9, at[2]] });
}
/** Pushed back from the desk, as if somebody had just got up. */
function chair(): Part {
  const p = new Part();
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, x = Math.cos(a), z = Math.sin(a); p.add('aluminium', tube([[0, 0.1, 0], [x * 0.16, 0.1, z * 0.16], [x * 0.3, 0.07, z * 0.3]], 0.018, 8, { swap: true, caps: true }), {}).add('rubber', turn([[0, -0.022], [0.03, -0.018], [0.034, 0], [0.03, 0.018], [0, 0.022]], 12).rotateZ(Math.PI / 2).rotateY(-a).translate(x * 0.3, 0.034, z * 0.3), {}); }
  p.add('stainless', rod(0.022, 0.32, 14).translate(0, 0.12, 0), {}).add('steelDark', rod(0.034, 0.18, 14).translate(0, 0.12, 0), {}).add('steelDark', box(0.2, 0.035, 0.24, 0.01).translate(0, 0.43, 0), {});
  const cushion = (w: number, h: number, t: number) => { const q = new Part(); q.add('plum', plate(round(w, h, 0.09), t, { c: 0.028 }), {}); q.add('steelDark', plate(round(w - 0.03, h - 0.03, 0.08), 0.012, { c: 0.003 }).rotateY(Math.PI).translate(0, 0, -t), {}); return q; };
  p.merge(cushion(0.48, 0.46, 0.075), 0, 0.52, 0, 0, -Math.PI / 2); p.merge(cushion(0.44, 0.52, 0.07), 0, 0.9, 0.2, Math.PI, 0.12);
  p.add('steelDark', tube([[0, 0.43, 0.08], [0, 0.44, 0.3], [0, 0.62, 0.335], [0, 0.86, 0.31]], 0.017, 10, { swap: true }), {});
  for (const s of [-1, 1]) p.add('steelDark', tube([[s * 0.2, 0.44, 0.06], [s * 0.27, 0.46, 0.06], [s * 0.27, 0.65, 0.04]], 0.012, 8, { swap: true }), {}).add('rubber', box(0.05, 0.03, 0.26, 0.012).translate(s * 0.27, 0.665, 0.0), {});
  return p;
}

/** A cable lying across the floor through these points. */
const cable = (p: Part, pts: V3[], r = 0.03) => { const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))); p.add('rubber', tube(Array.from({ length: pts.length * 7 + 1 }, (_, i): V3 => c.getPoint(i / (pts.length * 7)).toArray()), r, 10, { swap: true, caps: true }), {}); };

export function buildGear(b: LevelBuilder, dais: number) {
  set(b, bench(), [3.55, 0, -13], Math.PI / 2, [[[0, 0.48, 0], [1.0, 0.48, 0.45]]]);
  set(b, cart(), [2.2, 0, -15.6], 0.3, [[[0, 0.5, 0], [0.48, 0.5, 0.27]]]);
  set(b, lockers(), [4.6, dais, 0.65], 0, [[[0, 0.95, 0], [0.63, 0.95, 0.25]]]);
  desk(b, [-3.8, 0, -22.6], Math.PI);
  const c = new THREE.Vector3(0.4, 0, -1.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  set(b, chair(), [-3.8 + c.x, 0, -22.6 + c.z], Math.PI + 0.7, [[[0, 0.5, 0.05], [0.26, 0.5, 0.26]]]);
  const p = new Part();
  cable(p, [[0.9, dais + 0.03, -0.4], [1.6, dais + 0.02, -2.6], [1.5, 0.19, -3.25], [1.2, 0.03, -4.6], [0.95, 0.03, -5.2]]);
  cable(p, [[-3.2, 0.03, -22.2], [-2.6, 0.03, -19], [-2.4, 0.03, -12], [-3.9, 0.2, -11.6], [-4.5, dais + 0.03, -11.2]], 0.025);
  p.place(b, [0, 0, 0]);
}
