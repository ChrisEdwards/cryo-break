// The Last Bay's test racks and repair benches, at arm's length: every unit has its own job, and somebody was in the middle of one.
import { hash, Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { paper } from './lab-room';
import { hangingTool } from './tools';

type P3 = [number, number, number];
type Paint = Parameters<Part['add']>[0];
const { PI } = Math;
/** a disc or barrel facing +z, its back at z = 0 */
const face = (r: number, d: number, seg = 14) => rod(r, d, seg).rotateX(PI / 2);
const cup = (r: number, inner: number, d: number, seg = 16) => turn([[inner, 0], [r, 0], [r, d * 0.8], [r * 0.93, d], [inner, d], [inner, 0]], seg).rotateX(PI / 2);
const sag = (a: P3, c: P3, drop: number, out: number): P3[] =>
  Array.from({ length: 9 }, (_, k) => {
    const t = k / 8, j = Math.sin(t * PI);
    return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - drop * j, a[2] + (c[2] - a[2]) * t + out * j];
  });

function knob(p: Part, x: number, y: number, z: number, r: number, turnBy: number) {
  p.add('charcoal', turn([[r * 1.25, 0], [r * 1.2, r * 0.3], [r * 0.86, r * 0.42], [r * 0.78, r * 1.15], [r * 0.62, r * 1.25], [0, r * 1.25]], 14).rotateX(PI / 2).translate(x, y, z), { shade: 0.8 });
  p.add('cream', box(r * 0.16, r * 0.75, 0.002, 0).translate(0, r * 0.38, 0).rotateZ(turnBy).translate(x, y, z + r * 1.26));
}
const toggle = (p: Part, x: number, y: number, z: number, up: boolean) => {
  p.add('railSteel', cup(0.0105, 0.004, 0.008, 8).translate(x, y, z));
  p.add('stainless', rod(0.0036, 0.026, 7).rotateX(PI / 2 - (up ? 0.5 : -0.5)).translate(x, y, z + 0.004));
};
const strip = (p: Part, x: number, y: number, z: number, w: number) => p.add('cream', box(w, 0.013, 0.0015, 0).translate(x, y, z), { shade: 0.85 });

type Unit = (p: Part, h: number, seed: number) => void;
const W = 0.6;
/** Fronts, centred, the panel's own face at z = 0. */
const UNITS: Record<string, Unit> = {
  scope(p, h, s) {
    const sx = -0.115, sw = 0.3, sh = h * 0.76;
    p.add('charcoal', box(sw + 0.05, sh + 0.05, 0.03, 0.014).translate(sx, 0, 0.012));
    p.add('black', box(sw, sh, 0.012, 0.004).translate(sx, 0, 0.026));
    p.lens(box(sw - 0.03, sh - 0.03, 0.004, 0).translate(sx, 0, 0.032), 0x0b2f27, 0.45);
    for (let k = 1; k < 8; k++) p.lens(box(0.0014, sh - 0.034, 0.001, 0).translate(sx - sw / 2 + 0.015 + ((sw - 0.03) * k) / 8, 0, 0.0348), 0x2a7a63, 0.4);
    for (let k = 1; k < 6; k++) p.lens(box(sw - 0.034, 0.0014, 0.001, 0).translate(sx, -sh / 2 + 0.015 + ((sh - 0.03) * k) / 6, 0.0348), 0x2a7a63, 0.4);
    p.lens(tube(Array.from({ length: 34 }, (_, k): P3 => {
      const t = k / 33, w = s % 2 ? Math.sin(t * 25) * Math.exp(-t * 2.4) : Math.sin(t * 19) > 0.2 ? 0.7 : -0.6;
      return [sx + (t - 0.5) * (sw - 0.05), w * sh * 0.27, 0.036];
    }), 0.0022, 4), 0x8affcf, 1.5);
    for (let k = 0; k < 2; k++) knob(p, 0.13, h * (0.24 - k * 0.3), 0, 0.026, s + k * 2);
    for (let k = 0; k < 6; k++) knob(p, 0.2 + (k % 2) * 0.05, h * (0.3 - Math.floor(k / 2) * 0.17), 0, 0.011, k * 1.7 + s);
    for (let k = 0; k < 3; k++) { p.add('brass', cup(0.011, 0.005, 0.022, 10).translate(0.13 + k * 0.055, -h * 0.38, 0)); strip(p, 0.13 + k * 0.055, -h * 0.38 + 0.022, 0.001, 0.03); }
  },
  patch(p, h, s) {
    const n = 12, at = (k: number, row: number): P3 => [-0.25 + (k * 0.5) / (n - 1), h * 0.28 - row * h * 0.28, 0.008];
    for (let row = 0; row < 3; row++) {
      strip(p, 0, at(0, row)[1] + 0.024, 0.001, 0.53);
      for (let k = 0; k < n; k++) p.add(k % 4 === 3 ? 'red' : 'brass', cup(0.012, 0.006, 0.01, 8).translate(...at(k, row)));
    }
    const cords: Paint[] = ['tubeOrange', 'rubber', 'pvcBlue', 'tubeAmber', 'rubber', 'pvcGrey', 'tubeOrange'];
    cords.forEach((paint, k) => {
      const a = at(Math.floor(hash(s, k) * n), k % 3), c = at(Math.floor(hash(s, k, 7) * n), (k + 1 + Math.floor(hash(s, k, 3) * 2)) % 3);
      for (const e of [a, c]) p.add('charcoal', face(0.0085, 0.045, 9).translate(e[0], e[1], e[2]));
      const from: P3 = [a[0], a[1], a[2] + 0.044], to: P3 = [c[0], c[1], c[2] + 0.044];
      p.add(paint, tube([from, ...sag(from, to, 0.1 + 0.17 * hash(s, k, 5), 0.05 + 0.03 * hash(k, s)).slice(1, -1), to], 0.0046, 6));
    });
  },
  meters(p, h, s) {
    for (const [k, unit] of (['V', 'A', 'dB'] as const).entries()) {
      const x = -0.19 + k * 0.19;
      p.add('charcoal', cup(0.075, 0.062, 0.02, 24).translate(x, h * 0.1, 0));
      p.add('cream', face(0.062, 0.004, 24).translate(x, h * 0.1, 0.002));
      p.decal({ kind: 'dial', unit, w: 0.124, max: [50, 20, 10][k], at: [0.62, 0.34, 0.08][(k + s) % 3] }, x, h * 0.1, 0.008);
      toggle(p, x - 0.03, -h * 0.37, 0, hash(s, k) > 0.5); toggle(p, x + 0.03, -h * 0.37, 0, hash(k, s) > 0.4);
      strip(p, x, -h * 0.26, 0.001, 0.09);
    }
  },
  supply(p, h, s) {
    p.add('black', box(0.21, h * 0.42, 0.012, 0.004).translate(-0.16, h * 0.18, 0.004));
    for (let d = 0; d < 4; d++) {
      const lit = [0x7e, 0x5b, 0x3f, 0x66, 0x6d][Math.floor(hash(s, d) * 5)], x = -0.225 + d * 0.043;
      [[0, 1, 1], [1, 0.5, 0], [1, -0.5, 0], [0, -1, 1], [-1, -0.5, 0], [-1, 0.5, 0], [0, 0, 1]].forEach(([u, v, flat], k) => {
        if (lit & (1 << k)) p.lens(box(flat ? 0.017 : 0.0036, flat ? 0.0036 : h * 0.12, 0.001, 0).translate(x + u * 0.0105, h * 0.18 + v * h * 0.13, 0.0112), 0xff6a2a, 1.3);
      });
    }
    knob(p, 0.02, h * 0.12, 0, 0.027, 1 + s); knob(p, 0.11, h * 0.12, 0, 0.027, s * 2);
    for (const [k, c] of (['red', 'charcoal', 'red', 'charcoal'] as const).entries()) { p.add(c, face(0.011, 0.022, 8).translate(-0.24 + k * 0.05, -h * 0.28, 0)); p.add('brass', face(0.004, 0.03, 6).translate(-0.24 + k * 0.05, -h * 0.28, 0)); }
    p.add('charcoal', box(0.045, 0.06, 0.016, 0.004).translate(0.23, h * 0.1, 0.006)); p.lens(box(0.03, 0.02, 0.003, 0).translate(0.23, h * 0.1 + 0.012, 0.0155), 0xff8a2a, 1);
    p.add('tubeOrange', tube(sag([-0.24, -h * 0.28, 0.03], [-0.04, -h * 0.55, 0.02], 0.09, 0.07), 0.004, 6)); p.add('rubber', tube(sag([-0.19, -h * 0.28, 0.03], [0.02, -h * 0.55, 0.02], 0.12, 0.08), 0.004, 6));
  },
  vent(p, h) {
    p.add('black', box(0.52, h * 0.72, 0.006, 0).translate(0, 0, 0.001));
    const n = Math.round(h / 0.026);
    for (let k = 0; k < n; k++) p.add('aluminiumDark', box(0.52, 0.004, 0.022, 0).rotateX(0.7).translate(0, h * 0.33 - (k * h * 0.66) / (n - 1), 0.006));
    for (const x of [-0.13, 0.13]) p.add('aluminiumDark', box(0.012, h * 0.74, 0.016, 0.003).translate(x, 0, 0.012));
  },
  recorder(p, h, s) {
    p.add('charcoal', box(0.55, h * 0.93, 0.012, 0.004).translate(0, 0, 0.012));
    for (const e of [-1, 1]) {
      const x = e * 0.133, y = h * 0.14, full = e * (s % 2 ? 1 : -1) > 0 ? 0.105 : 0.064;
      p.add('leatherDark', face(full, 0.013, 26).translate(x, y, 0.016));
      p.add('aluminium', cup(0.122, 0.112, 0.004, 30).translate(x, y, 0.03)); p.add('aluminium', cup(0.042, 0.014, 0.008, 18).translate(x, y, 0.028));
      for (let k = 0; k < 3; k++) p.add('aluminium', box(0.03, 0.085, 0.003, 0).translate(0, 0.076, 0).rotateZ((k * PI * 2) / 3 + s + e).translate(x, y, 0.032));
      p.add('stainless', face(0.013, 0.032, 10).translate(x, y, 0.014));
      p.add('stainless', face(0.01, 0.034, 10).translate(e * 0.19, -h * 0.22, 0.006));
    }
    p.add('leatherDark', tube([[-0.24, h * 0.1, 0.022], [-0.19, -h * 0.247, 0.022], [0.19, -h * 0.247, 0.022], [0.24, h * 0.1, 0.022]], 0.002, 4));
    p.add('castGrey', box(0.13, 0.055, 0.035, 0.008).translate(0, -h * 0.2, 0.02)); p.add('stainless', box(0.05, 0.026, 0.012, 0.003).translate(0, -h * 0.215, 0.042));
    for (let k = 0; k < 5; k++) p.add(k === 4 ? 'red' : 'cream', box(0.036, 0.022, 0.015, 0.004).translate(-0.1 + k * 0.05, -h * 0.385, 0.012), { shade: 0.85 });
  },
  /** Pulled out on its slides with the lid off: cards in a row, one of them half drawn. */
  opened(p, h, s) {
    const out = 0.24;
    p.add('black', box(W - 0.02, h - 0.02, 0.01, 0).translate(0, 0, -0.002));
    for (const e of [-1, 1]) { p.add('railSteel', box(0.012, 0.035, out + 0.02, 0.002).translate(e * 0.283, -h * 0.2, out / 2)); p.add('aluminiumDark', box(0.006, h * 0.72, out, 0).translate(e * 0.265, -h * 0.08, out / 2)); }
    p.add('aluminiumDark', box(0.53, 0.006, out, 0).translate(0, -h * 0.43, out / 2));
    p.add('warmGrey', box(W, h - 0.012, 0.012, 0.004).translate(0, 0, out)); for (const e of [-1, 1]) p.add('railSteel', tube([[e * 0.26, h * 0.26, out], [e * 0.26, h * 0.26, out + 0.04], [e * 0.26, -h * 0.26, out + 0.04], [e * 0.26, -h * 0.26, out]], 0.006, 7));
    for (let k = 0; k < 9; k++) {
      const x = -0.22 + k * 0.055, up = k === 4 ? 0.09 : 0;
      p.add('vaultGreen', box(0.004, h * 0.68, out - 0.05, 0).translate(x, -h * 0.06 + up, out / 2)); p.add('brass', box(0.007, 0.01, out - 0.08, 0).translate(x, h * 0.28 + up, out / 2));
      for (let j = 0; j < 3; j++) p.add(['charcoal', 'copper', 'cream'][(j + k) % 3] as Paint, box(0.014, 0.03, 0.03, 0.002).translate(x + 0.008, h * (0.18 - j * 0.03) + up, 0.045 + j * 0.06));
    }
    p.decal({ kind: 'tag', title: 'HOLD', w: 0.075, red: true }, 0.17, -h * 0.05, out + 0.008);
    knob(p, -0.12, 0, out + 0.006, 0.024, s); UNITS.lamps(p, h, s);
  },
  lamps(p, h, s) { for (let k = 0; k < 5; k++) { p.add('railSteel', cup(0.009, 0.006, 0.008, 8).translate(-0.05 + k * 0.035, h * 0.02, 0.246)); if (hash(s, k) > 0.4) p.lens(face(0.006, 0.006, 8).translate(-0.05 + k * 0.035, h * 0.02, 0.246), k % 2 ? 0xffa030 : 0x5dff9a, 1); } },
  drawer(p, h) {
    p.add('aluminiumDark', box(0.2, 0.012, 0.03, 0.004).translate(0, h * 0.2, 0.014)); p.add('black', box(0.18, 0.03, 0.004, 0).translate(0, h * 0.2 - 0.02, 0.001));
    p.add('brass', box(0.1, 0.036, 0.004, 0.001).translate(-0.17, h * 0.2, 0.002)); p.add('cream', box(0.085, 0.022, 0.002, 0).translate(-0.17, h * 0.2, 0.0045));
    p.add('brass', face(0.011, 0.008, 10).translate(0.22, h * 0.2, 0));
  },
};
const BAYS: [string, number][][] = [
  [['vent', 0.12], ['recorder', 0.42], ['patch', 0.31], ['scope', 0.33], ['supply', 0.2], ['meters', 0.23], ['drawer', 0.29]],
  [['scope', 0.33], ['meters', 0.23], ['opened', 0.31], ['supply', 0.2], ['patch', 0.31], ['vent', 0.12], ['scope', 0.4]],
  [['meters', 0.23], ['patch', 0.31], ['supply', 0.2], ['recorder', 0.42], ['vent', 0.12], ['meters', 0.23], ['drawer', 0.39]],
];

/** Three 19-inch bays bolted together, 2.3 m wide, its back to the wall. */
export function testRack(n: number) {
  const p = new Part(), Z = 0.25;
  for (let c = 0; c < 3; c++) {
    const x = (c - 1) * 0.77, bay = BAYS[(c + n) % 3];
    p.add('black', box(0.7, 1.96, 0.02, 0).translate(x, 1.16, Z - 0.05));
    for (const e of [-1, 1]) {
      p.add('coldSageDeep', box(0.05, 2.08, 0.56, 0.008).translate(x + e * 0.36, 1.15, -0.03), { wear: 1 });
      p.add('railSteel', box(0.03, 1.98, 0.012, 0.001).translate(x + e * 0.318, 1.16, Z - 0.034), { shade: 0.7 });
      for (let k = 0; k < 24; k++) p.add('black', box(0.009, 0.009, 0.002, 0).translate(x + e * 0.324, 0.24 + k * 0.081, Z - 0.027));
    }
    let y = 2.145;
    bay.forEach(([kind, h], k) => {
      const seed = n * 10 + c * 4 + k, q = new Part(), mid = y - h / 2, tint = (['warmGrey', 'coldSageLight', 'whiteCool', 'charcoal', 'warmGreyDark'] as const)[Math.floor(hash(seed, 2) * 5)];
      if (kind !== 'opened') {
        // 6 mm back from the fittings: the pass that parts touching planes pushed whole fronts over their dials.
        q.add(tint, box(W + 0.03, h - 0.008, 0.014, 0.003).translate(0, 0, -0.013), { shade: 0.82 + 0.25 * hash(seed), wear: 1, slide: true });
        for (const e of [-1, 1]) for (const v of h > 0.15 ? [-1, 1] : [0]) p.add('stainless', face(0.0075, 0.021, 7).translate(x + e * 0.3, mid + v * (h / 2 - 0.028), Z - 0.022));
        if (h > 0.29 && kind !== 'patch' && kind !== 'recorder' && kind !== 'drawer') for (const e of [-1, 1]) q.add('railSteel', tube([[e * 0.276, h * 0.28, 0], [e * 0.276, h * 0.28, 0.035], [e * 0.276, -h * 0.28, 0.035], [e * 0.276, -h * 0.28, 0]], 0.0055, 7));
      }
      UNITS[kind](q, h, seed);
      p.merge(q, x, mid, Z);
      y -= h + 0.004;
    });
  }
  // Plinth on levelling feet, kicked for years; a vented top with the cables going up the wall.
  p.add('steelDark', box(2.32, 0.09, 0.5, 0.006).translate(0, 0.085, -0.04), { wear: 1 });
  for (const x of [-1.05, -0.4, 0.4, 1.05]) p.add('railSteel', rod(0.035, 0.04, 12).translate(x, 0, 0.15));
  p.decal({ kind: 'scuff', w: 1.5, h: 0.16, seed: 1, strength: 0.8 }, -0.2, 0.09, 0.212);
  p.add('coldSageDeep', box(2.34, 0.05, 0.6, 0.008).translate(0, 2.2, -0.03), { wear: 1 });
  p.decal({ kind: 'plate', title: 'TEST SET ' + n, lines: ['PROOF LOAD', 'TELEMETRY'], w: 0.26, h: 0.11 }, -0.77 * (n % 2 ? 1 : -1), 2.2 - 0.0, 0.275);
  for (let k = 0; k < 5; k++) p.add((['rubber', 'pvcGrey', 'rubber', 'tubeOrange', 'rubber'] as const)[k], tube([[0.5 + k * 0.05, 2.2, -0.12], [0.52 + k * 0.045, 2.5, -0.16 - k * 0.012], [0.6 + k * 0.035, 2.9, -0.36], [0.6 + k * 0.035, 3.9, -0.4]], 0.013 + (k % 2) * 0.004, 7));
  for (const y of [3.0, 3.45, 3.85]) p.add('aluminiumDark', box(0.24, 0.035, 0.05, 0.004).translate(0.67, y, -0.39));
  p.add('aluminiumDark', box(0.34, 0.26, 0.12, 0.012).translate(0.67, 4.0, -0.42)); 
  p.lens(box(1.9, 0.02, 0.05, 0.004).translate(0, 2.17, 0.29), 0xf3f6ff, 1.1);
  p.add('steelDark', box(2.0, 0.05, 0.09, 0.006).translate(0, 2.2, 0.29));
  // What gets left on top.
  p.add('leather', box(0.42, 0.24, 0.32, 0.006).rotateY(0.12).translate(-0.75, 2.345, -0.05), { shade: 1.2 }); p.add('cream', box(0.43, 0.002, 0.05, 0).rotateY(0.12).translate(-0.75, 2.467, -0.05));
  for (let k = 0; k < 6; k++) p.add((['red', 'charcoal', 'pvcBlue', 'cream', 'charcoal', 'olive'] as const)[k], box(0.045, 0.27, 0.23, 0.004).rotateZ(k === 5 ? 0.2 : 0).translate(-0.35 + k * 0.05 + (k === 5 ? 0.03 : 0), 2.36, 0.02), { shade: 0.85 });
  for (let k = 0; k < 4; k++) p.add('rubber', turn([[0.115, 0], [0.14, 0.012], [0.115, 0.024], [0.115, 0]], 22).translate(0.2 + k * 0.004, 2.226 + k * 0.022, 0));
  return p;
}

/** A 2.4 m repair bench with a job half done on it. `n` changes what is out. */
export function repairBench(n: number) {
  const p = new Part(), T = 0.93;
  // Welded frame, levelling feet, laminate top with a steel edge worn bright.
  for (const x of [-1.13, 1.13]) {
    for (const z of [-0.33, 0.33]) { p.add('coldSageDeep', box(0.05, T - 0.07, 0.05, 0.005).translate(x, (T + 0.03) / 2, z), { wear: 1 }); p.add('rubber', rod(0.034, 0.035, 12).translate(x, 0, z)); p.add('stainless', rod(0.012, 0.05, 8).translate(x, 0.03, z)); }
    p.add('coldSageDeep', box(0.04, 0.05, 0.62, 0.004).translate(x, 0.22, 0), { wear: 1 }); p.add('coldSageDeep', box(0.04, 0.06, 0.62, 0.004).translate(x, T - 0.07, 0), { wear: 1 });
  }
  for (const z of [-0.33, 0.33]) p.add('coldSageDeep', box(2.22, 0.06, 0.035, 0.004).translate(0, T - 0.07, z), { wear: 1 });
  p.add('warmGreyDark', box(2.4, 0.036, 0.76, 0.004).translate(0, T - 0.02, 0), { shade: 0.9 });
  p.add('cutSteel', box(2.41, 0.04, 0.008, 0.002).translate(0, T - 0.02, 0.383), { wear: 1, shade: 0.75 });
  p.add('perf', box(2.2, 0.016, 0.56).translate(0, 0.25, 0), { shade: 0.65 });
  p.add('pvcTeal', box(1.12, 0.006, 0.56, 0.002).translate(0.16, T + 0.002, 0.06), { shade: 0.75 });
  p.decal({ kind: 'scuff', w: 0.9, h: 0.4, seed: 2, strength: 0.7 }, 0.2, T + 0.006, 0.08, 0, -PI / 2);
  // Drawer unit under the left end; the second one was never pushed home.
  p.add('coldSage', box(0.54, 0.6, 0.6, 0.006).translate(-0.8, 0.57, 0), { shade: 0.8, wear: 1 });
  let y = 0.86;
  for (const [k, h] of [0.1, 0.13, 0.15, 0.19].entries()) {
    const out = k === 1 ? 0.17 : 0;
    if (out) {
      p.add('black', box(0.49, h - 0.01, 0.004, 0).translate(-0.8, y - h / 2, 0.301));
      for (const e of [-1, 1]) p.add('aluminiumDark', box(0.006, h - 0.05, out, 0).translate(-0.8 + e * 0.235, y - h / 2 - 0.01, 0.3 + out / 2));
      p.add('aluminiumDark', box(0.47, 0.005, out, 0).translate(-0.8, y - h + 0.02, 0.3 + out / 2));
      for (let j = 0; j < 5; j++) p.add((['railSteel', 'tubeOrange', 'brass', 'charcoal', 'railSteel'] as const)[j], rod(0.011, 0.14, 8).rotateX(PI / 2).rotateY(hash(j, n) - 0.5).translate(-0.98 + j * 0.09, y - h + 0.035, 0.31));
    }
    p.add('coldSageLight', box(0.505, h - 0.01, 0.018, 0.004).translate(-0.8, y - h / 2, 0.309 + out), { shade: 0.8 + 0.1 * (k % 2), wear: 1, slide: true });
    p.add('railSteel', tube([[-0.9, y - h * 0.4, 0.316 + out], [-0.9, y - h * 0.4, 0.344 + out], [-0.7, y - h * 0.4, 0.344 + out], [-0.7, y - h * 0.4, 0.316 + out]], 0.006, 7));
    p.add('brass', box(0.075, 0.032, 0.004, 0.001).translate(-0.63, y - h * 0.45, 0.319 + out)); p.add('cream', box(0.062, 0.02, 0.002, 0).translate(-0.63, y - h * 0.45, 0.3215 + out));
    y -= h;
  }
  // Perforated back panel with hand tools, a power rail, a shelf of open bins.
  for (const x of [-1.15, 0, 1.15]) p.add('coldSageDeep', box(0.045, 1.2, 0.04, 0.004).translate(x, T + 0.58, -0.36), { wear: 1 });
  p.add('perf', box(2.26, 0.52, 0.012, 0).translate(0, T + 0.42, -0.35), { shade: 0.75 });
  const tools: [string, number, number][] = [['driver', 0.2, 0.2], ['driver', 0.24, 0.8], ['driver', 0.28, 0.2], ['pliers', 0.2, 0], ['pliers', 0.25, 0], ['combination', 0.2, 0], ['combination', 0.25, 0], ['adjustable', 0.28, 0], ['hammer', 0.3, 0.1], ['caliper', 0.3, 0]];
  tools.forEach(([kind, l, v], k) => { if (k === 3 + (n % 4)) return; const x = -0.42 + k * 0.155; p.add('brass', face(0.004, 0.04, 6).translate(x, T + 0.62, -0.344)); p.merge(hangingTool(kind, l, v), x, T + 0.62, -0.315, 0, 0, (hash(n, k) - 0.5) * 0.09); });
  p.add('whiteCool', box(1.5, 0.05, 0.045, 0.006).translate(0.15, T + 0.12, -0.325));
  for (let k = 0; k < 8; k++) { const x = -0.5 + k * 0.18; p.add('charcoal', face(0.016, 0.004, 12).translate(x, T + 0.12, -0.302)); if (k % 3 !== 1) { p.add('rubber', box(0.03, 0.03, 0.03, 0.006).translate(x, T + 0.12, -0.285)); p.add('rubber', tube([[x, T + 0.12, -0.27], [x, T + 0.09, -0.235], [x + 0.03, T + 0.012, -0.22], [x + 0.1 * (k % 2 ? 1 : -1), T + 0.01, -0.16]], 0.0045, 6)); } }
  for (const y of [T + 0.76, T + 1.1]) { p.add('galv', box(2.36, 0.02, 0.3, 0.003).translate(0, y, -0.22), { shade: 0.75 }); p.add('galv', box(2.36, 0.045, 0.006, 0.001).translate(0, y + 0.005, -0.07), { shade: 0.8 }); }
  for (let k = 0; k < 11; k++) {
    const x = -1.06 + k * 0.212, b = new Part(), c = (['tubeOrange', 'pvcGrey', 'pvcBlue', 'tubeAmber'] as const)[Math.floor(hash(k, n) * 4)];
    if (hash(k, n, 8) < 0.1) continue;
    b.add(c, box(0.17, 0.006, 0.23, 0).translate(0, 0.003, 0)); b.add(c, box(0.17, 0.13, 0.006, 0).translate(0, 0.065, -0.112)); b.add(c, box(0.17, 0.055, 0.006, 0).rotateX(0.35).translate(0, 0.03, 0.118));
    for (const e of [-1, 1]) { b.add(c, box(0.006, 0.13, 0.13, 0).translate(e * 0.085, 0.065, -0.05)); b.add(c, box(0.006, 0.062, 0.1, 0).translate(e * 0.085, 0.031, 0.065)); }
    b.add('cream', box(0.07, 0.03, 0.002, 0).rotateX(0.35).translate(0, 0.03, 0.1225));
    for (let j = 0; j < 9; j++) b.add((['railSteel', 'brass', 'charcoal', 'copper'] as const)[(k + (j % 5 ? 0 : 1)) % 4], rod(0.012 + 0.006 * hash(k, j), 0.03, 7).rotateX(hash(j, k) * 3).rotateY(j).translate((hash(k, j, 1) - 0.5) * 0.12, 0.025 + 0.012 * (j % 3), (hash(k, j, 2) - 0.5) * 0.14));
    p.merge(b, x, T + 0.77, -0.2, (hash(k, n, 3) - 0.5) * 0.16);
  }
  if (n === 0) p.merge(paper('solder', 0.56), -0.77, 1.49, -0.045, 0, 0, -0.018);
  else p.merge(paper('order', 0.54), -0.74, 1.68, -0.028, 0, 0, 0.013);
  // Upper shelf: manuals, spools of wire, a tin.
  for (let k = 0; k < 9; k++) p.add((['charcoal', 'red', 'cream', 'pvcBlue', 'charcoal', 'olive', 'cream', 'charcoal', 'leather'] as const)[k], box(0.035 + 0.02 * hash(k, n), 0.2 + 0.05 * hash(n, k), 0.17, 0.003).rotateZ(k === 8 ? 0.24 : 0).translate(-1.05 + k * 0.058 + (k === 8 ? 0.03 : 0), T + 1.225, -0.22), { shade: 0.8 });
  for (let k = 0; k < 4; k++) { const x = 0.05 + k * 0.15, c = (['tubeOrange', 'copper', 'pvcBlue', 'red'] as const)[k]; p.add(c, rod(0.042, 0.07, 16).translate(x, T + 1.13, -0.2)); for (const y of [0, 0.075]) p.add('pvcGrey', rod(0.058, 0.008, 18).translate(x, T + 1.122 + y, -0.2)); }
  p.add('coldSage', box(0.34, 0.17, 0.2, 0.008).translate(0.88, T + 1.2, -0.21), { wear: 1 }); p.add('railSteel', tube([[0.8, T + 1.285, -0.21], [0.8, T + 1.32, -0.21], [0.96, T + 1.32, -0.21], [0.96, T + 1.285, -0.21]], 0.006, 6));
  // Instrument on the bench, with a lead to the job.
  const scope = new Part();
  scope.add('warmGrey', box(W * 0.78, 0.27, 0.36, 0.012).translate(0, 0, -0.185), { shade: 0.85, wear: 1 }); UNITS.scope(scope, 0.25, n + 1);
  scope.add('charcoal', box(0.3, 0.02, 0.03, 0.006).translate(0, 0.15, -0.1));
  p.merge(scope, -0.79, T + 0.15, 0.1, 0.16);
  // The job: a housing with its lid off, boards showing, lid and screws beside it.
  const job = new Part();
  job.add('aluminium', box(0.34, 0.006, 0.24, 0).translate(0, 0.01, 0)); for (const e of [-1, 1]) { job.add('aluminium', box(0.34, 0.09, 0.006, 0).translate(0, 0.05, e * 0.12)); job.add('aluminium', box(0.006, 0.09, 0.24, 0).translate(e * 0.17, 0.05, 0)); }
  job.add('vaultGreen', box(0.31, 0.004, 0.21, 0).translate(0, 0.035, 0));
  for (let k = 0; k < 16; k++) job.add((['charcoal', 'copper', 'charcoal', 'cream', 'railSteel'] as const)[k % 5], box(0.018 + 0.03 * hash(k, 1), 0.012 + 0.03 * hash(k, 2), 0.015 + 0.02 * hash(k, 3), 0.001).translate(-0.12 + (k % 5) * 0.06, 0.045, -0.07 + Math.floor(k / 5) * 0.047));
  for (let k = 0; k < 4; k++) job.add((['red', 'tubeAmber', 'pvcBlue', 'cream'] as const)[k], tube([[0.13, 0.045, -0.06 + k * 0.02], [0.18, 0.12, -0.05 + k * 0.025], [0.27, 0.05, -0.02 + k * 0.03], [0.32, 0.006, 0.01 + k * 0.012]], 0.0032, 5));
  job.add('gold', box(0.35, 0.012, 0.25, 0.004).rotateX(-1.15).translate(-0.02, 0.12, -0.2));
  for (let k = 0; k < 6; k++) job.add('stainless', rod(0.005, 0.006, 6).translate(0.2 + hash(k, 5) * 0.08, 0, 0.1 + hash(k, 6) * 0.07));
  p.merge(job, 0.12, T + 0.006, 0.08, -0.14);
  p.add('rubber', tube([[-0.64, T + 0.055, 0.12], [-0.58, T + 0.05, 0.24], [-0.4, T + 0.012, 0.29], [-0.16, T + 0.012, 0.2], [-0.02, T + 0.07, 0.12]], 0.004, 6)); p.add('red', rod(0.006, 0.09, 8).rotateZ(0.7).translate(0, T + 0.05, 0.12));
  // Soldering iron in its coil, sponge tin, a meter lying down, clipboard, mug, tape.
  p.add('charcoal', box(0.12, 0.09, 0.14, 0.008).translate(0.56, T + 0.05, -0.12)); knob(p, 0.56, T + 0.055, -0.05, 0.016, 1);
  p.add('railSteel', tube(Array.from({ length: 60 }, (_, k): P3 => [0.7 + 0.02 * Math.cos(k * 0.7), T + 0.03 + k * 0.0012 + 0.02 * Math.sin(k * 0.7), -0.1 + k * 0.0017]), 0.0022, 5)); p.add('tubeOrange', rod(0.011, 0.12, 9).rotateX(1.0).translate(0.7, T + 0.1, 0.0)); p.add('rubber', tube([[0.7, T + 0.16, 0.1], [0.74, T + 0.08, 0.18], [0.66, T + 0.012, 0.12], [0.58, T + 0.02, -0.04]], 0.0045, 6));
  p.add('tubeAmber', box(0.09, 0.032, 0.16, 0.01).rotateY(0.3).translate(0.5, T + 0.02, 0.17)); p.add('charcoal', box(0.06, 0.004, 0.04, 0).rotateY(0.3).translate(0.487, T + 0.038, 0.125));
  p.add('leather', box(0.23, 0.006, 0.31, 0.002).rotateY(-0.24).translate(0.88, T + 0.004, 0.14)); for (let k = 0; k < 3; k++) p.add('cream', box(0.205, 0.0015, 0.28, 0).rotateY(-0.24 + k * 0.035).translate(0.88, T + 0.009 + k * 0.002, 0.145)); p.add('stainless', box(0.08, 0.012, 0.025, 0.002).rotateY(-0.24).translate(0.915, T + 0.018, 0.005));
  p.add('enamelWare', turn([[0, 0.004], [0.036, 0.004], [0.041, 0.012], [0.041, 0.092], [0.038, 0.092], [0.037, 0.02], [0, 0.018]], 20).translate(1.08, T, -0.1)); p.add('enamelWare', tube([[1.118, T + 0.075, -0.1], [1.148, T + 0.066, -0.1], [1.146, T + 0.036, -0.1], [1.118, T + 0.025, -0.1]], 0.005, 7)); p.add('leatherDark', rod(0.036, 0.003, 18).translate(1.08, T + 0.066, -0.1));
  for (const [x, c] of [[0.3, 'tubeAmber'], [0.355, 'charcoal']] as const) p.add(c, turn([[0.03, 0], [0.048, 0], [0.048, 0.022], [0.03, 0.022], [0.03, 0]], 20).translate(x, T + 0.006, -0.16));
  p.add('linen', box(0.2, 0.014, 0.15, 0.006).rotateY(0.5).translate(-0.33, T + 0.008, 0.26), { shade: 0.7 });
  // Jointed lamp clamped to the back edge; the lens looks at the job.
  p.add('charcoal', box(0.05, 0.08, 0.06, 0.006).translate(-0.3, T + 0.02, -0.33)); p.add('charcoal', tube([[-0.3, T, -0.31], [-0.34, T + 0.4, -0.28]], 0.009, 8)); p.add('charcoal', tube([[-0.34, T + 0.4, -0.28], [0.08, T + 0.55, -0.04]], 0.009, 8)); p.add('railSteel', tube([[-0.32, T + 0.3, -0.27], [-0.26, T + 0.44, -0.22]], 0.004, 6));
  for (const c of [[-0.34, T + 0.4, -0.28], [0.08, T + 0.55, -0.04]] as P3[]) p.add('brass', face(0.016, 0.03, 10).translate(c[0], c[1], c[2] - 0.015));
  p.add('warmGrey', turn([[0.095, 0], [0.1, 0.004], [0.05, 0.085], [0.028, 0.11], [0, 0.112], [0, 0.1], [0.045, 0.078], [0.09, 0.003], [0.095, 0]], 24).translate(0.1, T + 0.44, 0), { shade: 0.8 }); p.lens(rod(0.036, 0.03, 14).translate(0.1, T + 0.465, 0), 0xffd9a0, 2.4);
  p.wash(0xffdcae, 0.55, 0.75, 0.5, 0.12, T + 0.012, 0.08, 0, -PI / 2);
  // Under it: a crate, a coil of cable, a bin.
  p.add('leather', box(0.42, 0.26, 0.4, 0.005).rotateY(0.08).translate(0.12, 0.39, -0.02), { shade: 1.15 }); p.add('cream', box(0.05, 0.002, 0.405, 0).rotateY(0.08).translate(0.12, 0.522, -0.02));
  for (let k = 0; k < 5; k++) p.add(k % 2 ? 'rubber' : 'tubeOrange', turn([[0.13, 0], [0.155, 0.012], [0.13, 0.024], [0.13, 0]], 22).translate(0.68 + 0.006 * (k % 2), 0.26 + k * 0.022, 0));
  p.lamp(0.1, T + 0.62, 0.5, 0xffe0b8, 5, 3.6);
  // Stool pushed back the way it was left.
  const st = new Part();
  st.add('leatherDark', turn([[0, 0.655], [0.15, 0.655], [0.18, 0.64], [0.185, 0.61], [0.17, 0.585], [0, 0.585]], 26)); st.add('railSteel', turn([[0.172, 0.575], [0.182, 0.575], [0.182, 0.592], [0.172, 0.592], [0.172, 0.575]], 26)); st.add('stainless', rod(0.022, 0.5, 14).translate(0, 0.09, 0)); st.add('charcoal', rod(0.034, 0.24, 14).translate(0, 0.08, 0));
  st.add('railSteel', turn([[0.19, 0.26], [0.2, 0.25], [0.21, 0.26], [0.2, 0.27], [0.19, 0.26]], 28));
  for (let k = 0; k < 5; k++) { const a = (k * PI * 2) / 5, c = Math.cos(a), s = Math.sin(a); st.add('charcoal', tube([[0, 0.11, 0], [c * 0.24, 0.075, s * 0.24]], 0.016, 8)); st.add('rubber', rod(0.026, 0.03, 12).translate(0, -0.015, 0).rotateZ(PI / 2).rotateY(a).translate(c * 0.24, 0.028, s * 0.24)); if (k % 2 === 0) st.add('railSteel', tube([[c * 0.03, 0.26, s * 0.03], [c * 0.2, 0.26, s * 0.2]], 0.006, 6)); }
  p.merge(st, 0.3 + (n % 2) * 0.12, 0, 0.72, 0.4);
  return p;
}
