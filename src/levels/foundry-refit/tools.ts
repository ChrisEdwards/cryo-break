// Hand tools, each hanging from the origin with its length down -y and its face to +z. `mark` traces the pocket painted behind it.
import { Part } from '../kit/paint';
import { bend, box, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';

const { PI, cos, sin } = Math;
export type Mark = (ax: number, ay: number, bx: number, by: number, r: number) => void;
type Tool = (p: Part, l: number, v: number, mark: Mark) => void;

/** A disc lying in the board's plane, centred on z = 0. */
const flat = (r: number, d: number, seg = 14) => rod(r, d, seg).translate(0, -d / 2, 0).rotateX(PI / 2);
const ring = (r: number, inner: number, d: number, seg = 18) =>
  turn([[inner, -d / 2], [r - 0.003, -d / 2], [r, 0.003 - d / 2], [r, d / 2 - 0.003], [r - 0.003, d / 2], [inner, d / 2], [inner, -d / 2]], seg).rotateX(PI / 2);
/** Laid along x, centred. */
const bar = (r: number, l: number, seg = 10) => rod(r, l, seg).translate(0, -l / 2, 0).rotateZ(PI / 2);
const steel = { shade: 0.6, wear: 0.7 } as const, bright = { shade: 0.85, wear: 0.4 } as const, dark = { shade: 0.5, wear: 0.8 } as const;
const wood = { shade: 0.62 } as const;
const cut = (pts: V2[], d: number, holes?: V2[][]) => plate(pts, d, { back: true, c: 0.0025, holes }).translate(0, 0, d / 2);
/** An open jaw's outline: a round head with a slot `gap` wide, open to -y. */
const jaw = (r: number, gap: number): V2[] => {
  const a = Math.asin(gap / 2 / r);
  return [...bend(0, 0, r, a - PI / 2, 1.5 * PI - a, 16), [-gap / 2, -r * 0.05], [-gap * 0.3, r * 0.3], [gap * 0.3, r * 0.3], [gap / 2, -r * 0.05]];
};
/** A forged shank: flanged edges with a sunk panel between them. */
function shank(p: Part, y0: number, y1: number, a: number, b: number, d: number) {
  const l = y0 - y1, m = (t: number) => (a + (b - a) * t) * 0.52;
  p.add('cutSteel', cut([[-a, y0], [-b, y1], [b, y1], [a, y0]], d, [[[-m(0.12), y0 - l * 0.12], [m(0.12), y0 - l * 0.12], [m(0.88), y0 - l * 0.88], [-m(0.88), y0 - l * 0.88]]]), steel);
  p.add('steelDark', cut([[-a * 0.8, y0 - l * 0.08], [-b * 0.8, y1 + l * 0.08], [b * 0.8, y1 + l * 0.08], [a * 0.8, y0 - l * 0.08]], d * 0.5), { shade: 1.1, wear: 0.4 });
}
/** Twelve points inside a ring. */
const bore = (r: number): V2[] => Array.from({ length: 24 }, (_, i): V2 => { const a = (i * PI) / 12, q = r * (i % 2 ? 0.86 : 1); return [q * cos(a), q * sin(a)]; });
const circle = (r: number, n = 20): V2[] => bend(0, 0, r, 0, 2 * PI, n).slice(0, -1);

export const TOOLS = {
  combination(p, l, _, mark) {
    const h = l * 0.082 + 0.008;
    p.add('cutSteel', cut(circle(h, 22), 0.021, [bore(h * 0.62)]).translate(0, -h * 0.5, 0), steel);
    shank(p, -h * 1.4, -l + h * 1.9, h * 0.42, h * 0.56, 0.013);
    p.add('cutSteel', cut(jaw(h * 1.18, h * 1.12), 0.019).rotateZ(0.26).translate(0, -l + h, 0), steel);
    mark(0, -h * 0.5, 0, -h * 0.5, h); mark(0, 0, 0, -l + h, h * 0.55); mark(0, -l + h, 0, -l + h, h * 1.2);
  },
  openEnd(p, l, _, mark) {
    const h = l * 0.1;
    for (const [y, turned, r] of [[-h, PI + 0.26, h], [-l + h * 1.15, 0.26, h * 1.15]] as const) { p.add('cutSteel', cut(jaw(r, r * 0.98), 0.018).rotateZ(turned).translate(0, y, 0), steel); mark(0, y, 0, y, r); }
    shank(p, -h * 1.7, -l + h * 1.9, h * 0.46, h * 0.52, 0.012); mark(0, -h, 0, -l + h, h * 0.52);
  },
  ringSpanner(p, l, _, mark) {
    const h = l * 0.075 + 0.006;
    for (const [y, r] of [[-h * 0.6, h], [-l + h, h * 1.16]] as const) { p.add('cutSteel', cut(circle(r, 20), 0.024, [bore(r * 0.62)]).translate(0, y, 0.006), steel); mark(0, y, 0, y, r); }
    p.add('cutSteel', tube([[0, -h * 1.3, 0.004], [0, -h * 2.2, -0.012], [0, -l + h * 2.6, -0.012], [0, -l + h * 1.9, 0.004]], h * 0.34, 8), steel); mark(0, -h, 0, -l + h, h * 0.36);
  },
  adjustable(p, l, _, mark) {
    const h = l * 0.12;
    p.add('cutSteel', cut([[-h * 0.2, -0.01], [h * 0.2, -0.01], [h * 0.34, -l * 0.3], [h * 0.3, -l + h * 1.9], [-h * 0.3, -l + h * 1.9], [-h * 0.34, -l * 0.3]], 0.016), steel);
    p.add('steelDark', cut([[-h * 0.16, -l * 0.2], [h * 0.16, -l * 0.2], [h * 0.16, -l + h * 2.4], [-h * 0.16, -l + h * 2.4]], 0.02), { shade: 1.05, wear: 0.4 });
    // Head and fixed jaw in one forging, the sliding jaw and its knurl let into it.
    p.add('cutSteel', cut([[-h * 0.42, -l + h * 2.1], [h * 0.42, -l + h * 2.1], [h * 0.72, -l + h * 1.3], [h * 0.6, -l + h * 1.02], [-h * 0.1, -l + h * 0.98], [-h * 0.22, -l], [-h * 0.62, -l + h * 0.1], [-h * 0.76, -l + h * 1.2]], 0.026).rotateZ(0), steel);
    p.add('cutSteel', cut([[h * 0.3, -l + h * 1.02], [h * 0.76, -l + h * 1.02], [h * 0.7, -l + h * 0.2], [h * 0.42, -l], [h * 0.3, -l + h * 0.1]], 0.02), bright);
    p.add('brass', bar(h * 0.13, h * 0.44, 12).translate(h * 0.3, -l + h * 1.24, 0.006));
    mark(0, -0.02, 0, -l + h, h * 0.36); mark(-h * 0.1, -l + h * 0.9, h * 0.1, -l + h * 0.8, h * 0.8);
  },
  pipeWrench(p, l, _, mark) {
    const h = l * 0.1;
    p.add('red', cut([[-h * 0.24, 0], [h * 0.24, 0], [h * 0.34, -l * 0.55], [h * 0.62, -l * 0.7], [h * 0.62, -l * 0.8], [-h * 0.62, -l * 0.8], [-h * 0.62, -l * 0.68], [-h * 0.34, -l * 0.55]], 0.03, [[[-h * 0.13, -l * 0.08], [h * 0.13, -l * 0.08], [h * 0.17, -l * 0.52], [-h * 0.17, -l * 0.52]]]), { shade: 0.7, wear: 1 });
    p.add('red', cut([[-h * 0.2, -l * 0.05], [h * 0.2, -l * 0.05], [h * 0.24, -l * 0.55], [-h * 0.24, -l * 0.55]], 0.013), { shade: 0.5, wear: 0.5 });
    p.add('cutSteel', cut([[h * 0.1, -l * 0.8], [h * 0.62, -l * 0.8], [h * 0.58, -l * 0.86], [h * 0.1, -l * 0.86]], 0.032), steel);
    // The hook jaw: a long threaded back, a square elbow, teeth.
    p.add('cutSteel', cut([[-h * 0.52, -l * 0.6], [-h * 0.2, -l * 0.6], [-h * 0.2, -l * 0.92], [h * 0.6, -l * 0.91], [h * 0.66, -l], [-h * 0.36, -l], [-h * 0.52, -l * 0.96]], 0.022), steel);
    for (let k = 0; k < 6; k++) for (const y of [0.866, 0.904]) p.add('steelDark', box(h * 0.05, l * 0.012, 0.034, 0).translate(h * (0.16 + k * 0.08), -l * y, 0), { shade: 0.6 });
    p.add('cutSteel', turn(Array.from({ length: 9 }, (_, i): V2 => [h * (i % 2 ? 0.27 : 0.23), i * h * 0.07]), 14).translate(-h * 0.36, -l * 0.74, 0.004), dark);
    mark(0, 0, 0, -l * 0.7, h * 0.34); mark(0, -l * 0.75, 0, -l * 0.94, h * 0.68);
  },
  hammer(p, l, v, mark) {
    const s = 0.75 + v * 0.5, r = 0.036 * s, y = -r;
    p.add('patternTimber', turn([[0, 0], [0.011 * s, 0.002], [0.017 * s, l * 0.06], [0.016 * s, l * 0.3], [0.011 * s, l * 0.55], [0.012 * s, l - 0.03], [0, l - 0.03]], 12, { soft: true }).translate(0, -l, 0), wood);
    p.add('castSteel', turn([[0, 0], [r * 0.92, 0], [r, 0.004], [r, 0.022], [r * 0.7, 0.034], [r * 0.78, 0.075 * s], [r * 0.62, 0.1 * s], [r * 0.8, 0.112 * s], [r * 0.72, 0.132 * s], [r * 0.4, 0.147 * s], [0, 0.151 * s]], 16, { soft: true }).rotateZ(PI / 2).translate(0.066 * s, y, 0), dark);
    p.add('cutSteel', flat(r * 0.9, 0.004, 16).rotateY(PI / 2).translate(0.067 * s, y, 0), bright);
    mark(0.05 * s, y, -0.065 * s, y, r); mark(0, y, 0, -l, 0.018 * s);
  },
  sledge(p, l, v, mark) {
    const w = 0.15 + v * 0.05, t = 0.034 + v * 0.008, oct = Array.from({ length: 8 }, (_, i): V2 => { const a = (i + 0.5) * PI / 4; return [t * 1.08 * cos(a), t * 1.08 * sin(a)]; });
    p.add('castDark', plate(oct, w, { back: true, c: 0.009 }).translate(0, 0, w / 2).rotateY(PI / 2).translate(0, -t, 0), { shade: 0.95, wear: 1 });
    for (const s of [-1, 1]) p.add('cutSteel', flat(t * 0.86, 0.005, 16).rotateY(PI / 2).translate(s * (w / 2 + 0.001), -t, 0), steel);
    p.add('foundryOrange', box(0.03, t * 2.3, t * 2.3, 0.008).translate(0, -t, 0), { shade: 0.8 });
    p.add('patternTimber', turn([[0, 0], [0.018, 0.003], [0.021, 0.05], [0.015, l * 0.35], [0.018, l - t], [0, l - t]], 12, { soft: true }).translate(0, -l, 0), wood);
    mark(-w / 2, -t, w / 2, -t, t); mark(0, -t, 0, -l, 0.022);
  },
  mallet(p, l, v, mark) {
    const r = 0.036 + v * 0.008;
    p.add('copper', turn([[0, 0], [r, 0], [r * 1.06, 0.01], [r * 0.94, 0.03], [r * 0.94, 0.11], [r * 1.06, 0.13], [r, 0.14], [0, 0.14]], 16).rotateZ(PI / 2).translate(0.07, -r, 0), { shade: 0.85 });
    p.add('patternTimber', turn([[0, 0], [0.015, 0.003], [0.018, 0.04], [0.012, l * 0.5], [0.014, l - r], [0, l - r]], 12, { soft: true }).translate(0, -l, 0), wood);
    mark(-0.065, -r, 0.065, -r, r); mark(0, -r, 0, -l, 0.018);
  },
  chisel(p, l, v, mark) {
    p.add(v > 0.5 ? 'foundryOrange' : 'castDark', rod(0.0125, l * 0.62, 8).translate(0, -l * 0.62, 0), { shade: 0.85, wear: 1 });
    p.add('cutSteel', turn([[0, 0], [0.012, 0], [0.0165, 0.004], [0.015, 0.012], [0, 0.012]], 10).translate(0, -0.008, 0), steel);
    p.add('cutSteel', cut([[-0.012, 0], [0.012, 0], [0.012 + 0.012 * v, -l * 0.34], [0.012 + 0.012 * v, -l * 0.38], [-0.012 - 0.012 * v, -l * 0.38], [-0.012 - 0.012 * v, -l * 0.34]], 0.011).translate(0, -l * 0.62, 0), bright);
    mark(0, 0, 0, -l, 0.02);
  },
  punch(p, l, v, mark) {
    p.add('castSteel', turn([[0, 0], [0.004 + 0.005 * v, 0], [0.005 + 0.005 * v, l * 0.4], [0.012, l * 0.5], [0.013, l * 0.97], [0.01, l], [0, l]], 10).translate(0, -l, 0), dark);
    for (let k = 0; k < 5; k++) p.add('steelDark', rod(0.0138, 0.006, 10).translate(0, -l * 0.12 - k * 0.013, 0), { shade: 0.8 });
    mark(0, 0, 0, -l, 0.017);
  },
  file(p, l, v, mark) {
    p.add('patternTimber', turn([[0, 0], [0.01, 0.002], [0.016, 0.03], [0.014, 0.09], [0.011, 0.115], [0, 0.115]], 12, { soft: true }).translate(0, -0.115, 0), { shade: v > 0.5 ? 0.62 : 0.85 });
    p.add('brass', rod(0.0125, 0.016, 12).translate(0, -0.128, 0));
    p.add('castSteel', cut([[-0.006, -0.12], [0.006, -0.12], [0.014, -0.15], [0.013, -l * 0.8], [0.007, -l], [-0.007, -l], [-0.013, -l * 0.8], [-0.014, -0.15]], 0.007), { shade: 0.45, wear: 1 });
    mark(0, 0, 0, -l, 0.018);
  },
  pliers(p, l, _, mark) {
    for (const s of [-1, 1]) {
      p.add('cutSteel', cut([[s * 0.001, 0], [s * 0.012, -0.004], [s * 0.03, -l * 0.2], [s * 0.026, -l * 0.38], [-s * 0.014, -l * 0.42], [-s * 0.012, -l * 0.3], [s * 0.003, -l * 0.24]], 0.015).translate(0, 0, s * 0.002), steel);
      p.add(l > 0.42 ? 'red' : 'foundryBlue', tube([[-s * 0.004, -l * 0.38, 0], [-s * 0.04, -l * 0.52, 0], [-s * 0.052, -l * 0.7, 0], [-s * 0.036, -l, 0]], (t) => 0.0125 - t * 0.0015, 8, { caps: true }), { shade: 0.95, wear: 0.4 });
      mark(s * 0.004, -l * 0.38, s * 0.052, -l * 0.7, 0.013); mark(s * 0.052, -l * 0.7, s * 0.036, -l, 0.013);
    }
    p.add('steel', flat(0.021, 0.024, 16).translate(0, -l * 0.33, 0)); mark(0, -0.01, 0, -l * 0.33, 0.026);
  },
  tongs(p, l, v, mark) {
    const w = 0.055 + 0.035 * v, j = 0.17 + 0.07 * v;
    for (const s of [-1, 1]) {
      p.add('castSteel', tube([[s * w * 0.35, 0, 0], [s * w, -j * 0.3, 0], [s * w * 0.95, -j * 0.65, 0], [0, -j, s * 0.006], [-s * 0.035, -j - 0.12, 0], [-s * 0.05, -l * 0.7, 0], [-s * 0.028, -l, 0]], (t) => 0.0145 - 0.004 * t, 8, { caps: true }), { shade: 0.92, wear: 0.8 });
      p.add('castSteel', box(0.022, 0.05, 0.034, 0.005).rotateZ(s * 0.5).translate(s * w * 0.42, -0.012, 0), { shade: 0.55, wear: 1 });
      mark(s * w * 0.4, 0, s * w, -j * 0.35, 0.018); mark(s * w, -j * 0.35, 0, -j, 0.018); mark(s * 0.035, -j - 0.12, s * 0.045, -l * 0.7, 0.014); mark(s * 0.045, -l * 0.7, s * 0.028, -l, 0.014);
    }
    p.add('steel', flat(0.024, 0.036, 14).translate(0, -j, 0)); mark(0, -j, 0, -j - 0.12, 0.034);
  },
  driver(p, l, v, mark) {
    p.add(v > 0.5 ? 'foundryOrange' : v > 0.25 ? 'yellow' : 'foundryBlue', turn([[0, 0], [0.012, 0.001], [0.0165, 0.012], [0.0175, 0.05], [0.0125, 0.075], [0.0155, 0.1], [0.011, 0.112], [0, 0.112]], 12, { soft: true }).rotateX(PI), { shade: 0.8, wear: 0.5 });
    for (let k = 0; k < 6; k++) p.add('black', box(0.004, 0.052, 0.003, 0).translate(0, -0.04, 0.0168).rotateY((k * PI) / 3), { shadow: false });
    p.add('cutSteel', rod(0.0055, l - 0.13, 8).translate(0, -l + 0.02, 0), bright);
    p.add('cutSteel', cut([[-0.0055, 0], [0.0055, 0], [0.008, -0.014], [0.0065, -0.024], [-0.0065, -0.024], [-0.008, -0.014]], 0.004).translate(0, -l + 0.024, 0), bright);
    mark(0, 0, 0, -0.1, 0.02); mark(0, -0.1, 0, -l, 0.011);
  },
  ratchet(p, l, _, mark) {
    p.add('cutSteel', cut([...bend(0, -0.036, 0.036, -0.6, PI + 0.6, 16), [-0.014, -0.085], [0.014, -0.085]], 0.026), steel);
    p.add('steelDark', flat(0.024, 0.032, 18).translate(0, -0.036, 0), { shade: 1.1 }); p.add('cutSteel', box(0.019, 0.019, 0.028, 0.003).translate(0, -0.036, 0.028), bright);
    p.add('cutSteel', turn([[0, 0], [0.014, 0.004], [0.0165, 0.02], [0.0165, l * 0.34], [0.012, l * 0.37], [0.0095, l * 0.42], [0.011, l - 0.08], [0, l - 0.08]], 12).translate(0, -l, 0), steel);
    for (let k = 0; k < 8; k++) p.add('steelDark', rod(0.0172, 0.007, 12).translate(0, -l + 0.03 + (k * l * 0.29) / 8, 0), { shade: 0.9 });
    mark(0, -0.036, 0, -0.036, 0.04); mark(0, -0.05, 0, -l, 0.019);
  },
  torque(p, l, _, mark) {
    TOOLS.ratchet(p, l, 0, () => {}); mark(0, -0.036, 0, -0.036, 0.04); mark(0, -0.05, 0, -l, 0.021);
    p.add('yellow', rod(0.0188, 0.03, 14).translate(0, -l * 0.62, 0), { shade: 0.8 });
    p.add('cream', box(0.012, l * 0.12, 0.004, 0).translate(0, -l * 0.72, 0.0168), { shade: 0.8 });
  },
  hookSpanner(p, l, _, mark) {
    const r = l * 0.13;
    p.add('cutSteel', cut([...bend(0, 0, r * 1.25, PI * 0.02, PI * 0.98, 14), ...bend(0, 0, r * 0.88, PI * 0.98, PI * 0.02, 14)].map(([x, y]): V2 => [x, y - r * 1.25]), 0.014), steel);
    p.add('cutSteel', box(r * 0.42, r * 0.2, 0.016, 0.003).translate(r * 0.92, -r * 1.27, 0), steel);
    p.add('cutSteel', cut([[-r * 1.27, -r * 1.2], [-r * 0.86, -r * 1.2], [-r * 0.6, -r * 2], [-r * 0.72, -l], [-r * 1.05, -l], [-r * 1.1, -r * 2]], 0.012, [circle(r * 0.09, 10).map(([x, y]): V2 => [x - r * 0.88, y - l + r * 0.3])]), steel);
    for (let k = 0; k < 8; k++) { const a = PI * 0.03 + (k * PI * 0.94) / 7, b = a + (PI * 0.94) / 7; if (k < 7) mark(cos(a) * r * 1.07, sin(a) * r * 1.07 - r * 1.25, cos(b) * r * 1.07, sin(b) * r * 1.07 - r * 1.25, r * 0.2); }
    mark(-r, -r * 1.3, -r * 0.88, -l + r * 0.1, r * 0.2);
  },
  /** A big vernier, hung by its jaws. */
  caliper(p, l, _, mark) {
    const w = l * 0.034 + 0.006;
    p.add('cutSteel', cut([[-w, 0], [w, 0], [w, -l], [-w, -l]], 0.009), { shade: 0.44, wear: 0.4 });
    p.add('steelDark', box(w * 0.3, l * 0.86, 0.002, 0).translate(-w * 0.3, -l * 0.52, 0.0062), { shade: 1.1, shadow: false });
    for (let k = 0; k < 28; k++) p.add('black', box(k % 5 ? w * 0.4 : w * 0.75, 0.0022, 0.001, 0).translate(w * (k % 5 ? 0.78 : 0.6), -l * (0.12 + k * 0.03), 0.0066), { shadow: false });
    p.add('cutSteel', cut([[-w, 0], [w, 0], [w, -w * 2.1], [w * 5.6, -w * 2.3], [w * 5.8, -w * 1.2], [w, -w * 0.4]], 0.011), { shade: 0.46, wear: 0.4 });
    p.add('cutSteel', cut([[-w * 1.5, -l * 0.34], [w * 1.5, -l * 0.34], [w * 5.7, -l * 0.355], [w * 5.6, -l * 0.355 - w * 1.2], [w * 1.5, -l * 0.35 - w * 1.4], [w * 1.5, -l * 0.52], [-w * 1.5, -l * 0.52]], 0.017), { shade: 0.38, wear: 0.4 });
    p.add('brass', flat(0.011, 0.012, 12).translate(-w * 0.3, -l * 0.37, 0.011)); p.add('brass', flat(0.011, 0.012, 12).translate(-w * 0.3, -l * 0.49, 0.011));
    mark(0, 0, 0, -l, w * 1.1); mark(0, -w * 1.2, w * 5, -w * 1.7, w * 0.9); mark(0, -l * 0.36, w * 5, -l * 0.365, w); mark(0, -l * 0.36, 0, -l * 0.5, w * 1.5);
  },
  micrometer(p, l, _, mark) {
    const r = l * 0.3, arc = (a: number, b: number, q: number): V2[] => bend(0, 0, q, a, b, 14);
    p.add('charcoal', cut([...arc(-PI, 0, r), ...arc(0, -PI, r * 0.7)].map(([x, y]): V2 => [x, y - 0.012]), 0.013), { shade: 1.25, wear: 0.8 });
    for (const [x, w, q, c] of [[-r * 0.62, r * 0.36, 0.006, 'cutSteel'], [r * 0.5, r * 0.8, 0.005, 'cutSteel'], [r * 1.35, r * 0.75, 0.0095, 'cutSteel'], [r * 1.95, r * 0.75, 0.014, 'aluminium'], [r * 2.45, r * 0.22, 0.009, 'steelDark']] as const) p.add(c, bar(q, w, 12).translate(x, -0.012, 0), { shade: 0.8 });
    for (let k = 0; k < 6; k++) { const a = -PI + (k * PI) / 6, b = a + PI / 6; mark(cos(a) * r * 0.86, sin(a) * r * 0.86 - 0.012, cos(b) * r * 0.86, sin(b) * r * 0.86 - 0.012, r * 0.18); }
    mark(r * 0.8, -0.012, r * 2.5, -0.012, 0.016);
  },
  /** Bow callipers: outside when `v` is low, dividers when high. */
  callipers(p, l, v, mark) {
    for (const s of [-1, 1]) {
      const w = l * (v > 0.5 ? 0.16 : 0.24), leg: V3[] = v > 0.5 ? [[0, -0.014, 0], [s * w * 0.6, -l * 0.55, 0], [s * w, -l, 0]] : [[0, -0.014, 0], [s * w * 0.95, -l * 0.35, 0], [s * w, -l * 0.62, 0], [s * w * 0.55, -l * 0.88, 0], [s * w * 0.12, -l, 0]];
      p.add('cutSteel', tube(leg, (t) => 0.0085 - 0.005 * t, 8), steel); leg.slice(1).forEach((q, i) => mark(leg[i][0], leg[i][1], q[0], q[1], 0.011));
    }
    p.add('brass', flat(0.017, 0.022, 16).translate(0, -0.014, 0)); mark(0, -0.014, 0, -0.014, 0.02);
    p.add('cutSteel', bar(0.0035, l * 0.34, 8).translate(0, -l * 0.4, 0), bright); p.add('brass', bar(0.009, 0.014, 10).translate(l * 0.12, -l * 0.4, 0));
  },
  square(p, l, _, mark) {
    p.add('cutSteel', cut([[-0.024, 0], [0.024, 0], [0.024, -l], [-0.024, -l]], 0.005), { shade: 0.42, wear: 0.3 });
    p.add('patternTimber', cut([[-0.03, -l + 0.06], [l * 0.62, -l + 0.06], [l * 0.62, -l], [-0.03, -l]], 0.026), wood);
    for (const [x, y] of [[0, 0.018], [0, 0.044], [l * 0.3, 0.03], [l * 0.55, 0.03]]) p.add('brass', flat(0.006, 0.028, 10).translate(x, -l + y, 0));
    mark(0, 0, 0, -l + 0.03, 0.026); mark(0, -l + 0.03, l * 0.6, -l + 0.03, 0.032);
  },
  /** One of a matched pair of shrink-fitting dies, `l` across. */
  die(p, l, v, mark) {
    const r = l / 2, lobes: V2[] = Array.from({ length: 32 }, (_, i): V2 => { const a = (i * PI) / 16, q = r * (0.36 + 0.17 * cos(a * (v > 0.5 ? 4 : 3))); return [q * cos(a), q * sin(a)]; });
    p.add('castSteel', cut(circle(r, 28), l * 0.24, [lobes]).translate(0, -r, 0), { shade: 0.66, wear: 0.9 });
    p.add('steelDark', flat(r * 0.6, 0.01, 18).translate(0, -r, -l * 0.08), { shade: 0.6 });
    for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + 0.5; p.add('black', flat(0.0065, 0.004, 8).translate(cos(a) * r * 0.79, sin(a) * r * 0.79 - r, l * 0.121), { shadow: false }); }
    // The ledge it sits on.
    p.add('steelDark', box(l * 0.86, 0.018, l * 0.32, 0.003).translate(0, -l - 0.006, 0.004), { wear: 0.8 });
    for (const s of [-1, 1]) p.add('brass', flat(0.006, 0.008, 8).translate(s * l * 0.3, -l - 0.006, l * 0.165));
    mark(0, -r, 0, -r, r);
  },
  reamer(p, l, v, mark) {
    const r = 0.012 + v * 0.01, n = 7;
    p.add('cutSteel', turn([[0, 0], [r * 0.7, 0], [r * 0.72, l * 0.42], [r * 0.56, l * 0.44], [r * 0.56, l * 0.5], [r * 0.82, l * 0.52], [r * 0.8, l], [0, l]], 14).translate(0, -l, 0), steel);
    for (let k = 0; k < n; k++) p.add('cutSteel', tube(Array.from({ length: 7 }, (_, i): V3 => { const a = (k * 2 * PI) / n + i * 0.22; return [cos(a) * r * 0.86, -0.004 - (i * l * 0.46) / 6, sin(a) * r * 0.86]; }), r * 0.17, 5), bright);
    p.add('steelDark', box(0.05, 0.028, 0.05, 0.004).translate(0, -l + 0.03, -0.004), { wear: 0.8 }); p.add('brass', flat(0.006, 0.01, 8).translate(0, -l + 0.03, 0.024));
    mark(0, -0.004, 0, -l, r * 1.1);
  },
  saw(p, l, _, mark) {
    p.add('foundryOrange', tube([[-0.052, -0.012, 0], [0.036, -0.012, 0], [0.054, -0.03, 0], [0.054, -l * 0.7, 0], [0.03, -l * 0.76, 0], [-0.03, -l * 0.76, 0]], 0.0085, 8), { shade: 0.85 });
    p.add('cutSteel', box(0.013, l * 0.74, 0.0025, 0).translate(-0.05, -0.012 - l * 0.37, 0), bright);
    p.add('hullBlack', cut([[-0.055, -l * 0.74], [0.035, -l * 0.74], [0.045, -l * 0.8], [0.03, -l], [-0.05, -l], [-0.04, -l * 0.86]], 0.024, [[[-0.012, -l * 0.81], [0.022, -l * 0.81], [0.012, -l * 0.95], [-0.02, -l * 0.95]]]), { shade: 1.2, wear: 0.6 });
    for (const y of [-0.012, -l * 0.74]) p.add('brass', flat(0.007, 0.02, 8).translate(-0.05, y, 0));
    mark(-0.05, -0.015, 0.05, -0.015, 0.014); mark(0.052, -0.02, 0.052, -l * 0.7, 0.014); mark(-0.05, -0.015, -0.05, -l * 0.75, 0.012); mark(-0.01, -l * 0.8, -0.01, -l * 0.95, 0.045);
  },
  /** A three-legged bearing puller. */
  puller(p, l, _, mark) {
    const w = l * 0.3;
    p.add('cutSteel', rod(0.0125, l * 0.8, 12).translate(0, -l * 0.8, 0), steel); for (let k = 0; k < 14; k++) p.add('steelDark', rod(0.0135, 0.006, 12).translate(0, -0.05 - k * l * 0.045, 0), { shade: 0.9 });
    p.add('castDark', turn([[0.013, 0], [w * 0.42, 0], [w * 0.5, 0.012], [w * 0.42, 0.045], [0.022, 0.06], [0.013, 0.06]], 18).translate(0, -l * 0.4, 0), { wear: 1 });
    p.add('cutSteel', bar(0.008, w * 1.1, 10).translate(0, -0.014, 0), steel);
    for (const a of [0.1, 2.2, 4.3]) {
      const leg = new Part(); leg.add('castSteel', cut([[-0.014, 0.03], [0.014, 0.03], [0.018, -l * 0.5], [-0.05, -l * 0.58], [-0.05, -l * 0.545], [-0.014, -l * 0.48]], 0.017).translate(w, -l * 0.4, 0), dark);
      leg.add('steel', bar(0.009, 0.036, 8).rotateY(PI / 2).translate(w, -l * 0.39, 0)); leg.add('castDark', box(w * 0.8, 0.03, 0.026, 0.005).translate(w * 0.62, -l * 0.375, 0)); p.merge(leg, 0, 0, 0, a);
    }
    mark(0, 0, 0, -l * 0.4, 0.025); mark(-w * 0.55, -0.014, w * 0.55, -0.014, 0.014); mark(-w, -l * 0.4, w, -l * 0.4, 0.04); mark(-w, -l * 0.4, -w * 0.7, -l * 0.96, 0.03); mark(w, -l * 0.4, w * 0.8, -l * 0.96, 0.03);
  },
  /** A hand ladle, bowl down; a flat pierced skimmer when `v` is high. */
  ladle(p, l, v, mark) {
    const r = 0.085 + 0.02 * (1 - v);
    p.add('castSteel', tube([[0.024, -0.03, 0], [0.012, -0.004, 0], [-0.016, -0.006, 0], [-0.022, -0.035, 0], [0, -0.062, 0], [0, -l * 0.5, 0], [0, -l + r * 1.9, 0], [0, -l + r * 1.6, -0.014]], 0.009, 8), { shade: 0.55, wear: 1 });
    p.add('rubber', rod(0.0135, 0.2, 10).translate(0, -0.34, 0), { shade: 1.2 });
    if (v > 0.6) { p.add('castSteel', cut(circle(r, 26), 0.008, [[0, 0], [0.036, 0], [-0.036, 0], [0.018, 0.032], [-0.018, 0.032], [0.018, -0.032], [-0.018, -0.032]].map(([x, y]) => circle(0.009, 8).map(([a, b]): V2 => [a + x, b + y]))).translate(0, -l + r, 0), { shade: 0.6, wear: 1 }); }
    else p.add('castSteel', turn([[0, -r * 0.6], [r * 0.6, -r * 0.5], [r * 0.93, -r * 0.1], [r, 0.02], [r * 0.93, 0.024], [r * 0.84, -r * 0.06], [r * 0.5, -r * 0.4], [0, -r * 0.48]], 24, { soft: true }).rotateX(PI / 2 - 0.35).translate(0, -l + r, 0.03), { shade: 0.6, wear: 1 });
    mark(0, -0.02, 0, -l + r, 0.014); mark(0, -l + r, 0, -l + r, r);
  },
  /** A coil of lifting chain on one peg. */
  chain(p, l, _, mark) {
    const link = (x: number, y: number, a: number, side: boolean) => p.add('castSteel', tube(bend(0, 0, 1, 0, 2 * PI, 10).map(([u, w]): V3 => [u * 0.013, w * 0.021, 0]), 0.0052, 6).rotateY(side ? PI / 2 : 0).rotateZ(a).translate(x, y, side ? 0.004 : 0), { shade: 0.55, wear: 1 });
    for (const [w, d] of [[l * 0.17, l * 0.86], [l * 0.1, l * 0.62]]) {
      const pts = Array.from({ length: 41 }, (_, i): V2 => { const t = (i / 40) * 2 - 1; return [w * Math.sign(t) * Math.min(1, Math.abs(t) * 2.4) ** 0.5 * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.abs(t) * 2) ** 2)), -d * (1 - Math.abs(t) ** 1.0)]; }), step = 0.031; let run = 0, n = 0;
      for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], q = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2; while (run < q) { const t = run / q; link(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, dir, n++ % 2 > 0); run += step; } run -= q; }
    }
    mark(0, -0.02, 0, -l * 0.8, l * 0.19);
  },
  /** A crane hook with its block and safety latch. */
  hook(p, l, _, mark) {
    const r = l * 0.2;
    p.add('foundryOrange', cut([[-r * 0.8, 0], [r * 0.8, 0], [r, -l * 0.1], [r, -l * 0.3], [r * 0.5, -l * 0.4], [-r * 0.5, -l * 0.4], [-r, -l * 0.3], [-r, -l * 0.1]], 0.05), { shade: 0.9, wear: 1 });
    p.add('steel', flat(r * 0.5, 0.062, 18).translate(0, -l * 0.18, 0)); p.add('cutSteel', rod(0.017, l * 0.12, 12).translate(0, -l * 0.5, 0), steel);
    p.add('castSteel', tube([[0, -l * 0.47, 0], [r * 0.25, -l * 0.55, 0], [r * 0.95, -l * 0.68, 0], [r * 0.9, -l * 0.86, 0], [r * 0.2, -l * 0.97, 0], [-r * 0.6, -l * 0.9, 0], [-r * 0.95, -l * 0.74, 0]], (t) => 0.018 + 0.016 * sin(PI * Math.min(1, t * 1.15)), 12, { caps: true }), { shade: 0.6, wear: 1 });
    p.add('cutSteel', box(0.014, l * 0.24, 0.02, 0.004).rotateZ(1.0).translate(-r * 0.28, -l * 0.64, 0), steel);
    mark(0, -l * 0.02, 0, -l * 0.34, r); mark(r * 0.1, -l * 0.78, -r * 0.1, -l * 0.78, r * 1.15);
  },
  shackle(p, l, _, mark) {
    const r = l * 0.3;
    p.add('castSteel', tube([[-r * 0.7, -l * 0.78, 0], [-r * 0.85, -l * 0.5, 0], [-r, -l * 0.3, 0], [-r * 0.6, -l * 0.08, 0], [0, -0.004, 0], [r * 0.6, -l * 0.08, 0], [r, -l * 0.3, 0], [r * 0.85, -l * 0.5, 0], [r * 0.7, -l * 0.78, 0]], l * 0.066, 10, { caps: true }), { shade: 0.62, wear: 1 });
    p.add('foundryOrange', bar(l * 0.06, r * 2.3, 10).translate(0, -l * 0.82, 0), { shade: 0.9 }); p.add('steel', bar(l * 0.1, l * 0.1, 6).translate(r * 1.2, -l * 0.82, 0));
    for (const s of [-1, 1]) p.add('castSteel', ring(l * 0.12, l * 0.055, l * 0.13, 14).rotateY(PI / 2).translate(s * r * 0.7, -l * 0.82, 0), { shade: 0.62 });
    mark(0, -l * 0.34, 0, -l * 0.4, r * 1.25); mark(-r * 0.9, -l * 0.8, r * 1.2, -l * 0.8, l * 0.13);
  },
  /** An air-driven impact wrench, hung nose up. */
  impact(p, l, _, mark) {
    const r = l * 0.13;
    p.add('foundryBlue', turn([[0, 0], [r * 0.7, 0], [r * 0.98, r * 0.2], [r, l * 0.4], [r * 0.86, l * 0.48], [r * 0.5, l * 0.62], [r * 0.42, l * 0.66], [0, l * 0.66]], 18).translate(-r * 0.4, -l * 0.74, 0), { shade: 1.5, wear: 1 });
    p.add('cutSteel', turn([[0, 0], [r * 0.4, 0], [r * 0.4, l * 0.03], [r * 0.24, l * 0.035], [r * 0.24, l * 0.09], [0, l * 0.09]], 14).translate(-r * 0.4, -l * 0.09, 0), bright);
    for (const y of [0.34, 0.42, 0.5]) p.add('steelDark', rod(r * 1.02, 0.008, 18).translate(-r * 0.4, -l * y, 0), { shade: 0.8 });
    p.add('rubber', tube([[0, -l * 0.62, 0], [r * 1.6, -l * 0.7, 0], [r * 3.1, -l * 0.74, 0]], r * 0.5, 10, { caps: true }), { shade: 1.3 });
    p.add('red', box(0.03, 0.02, 0.018, 0.005).translate(r * 1.5, -l * 0.6, 0)); p.add('brass', bar(r * 0.26, 0.05, 10).translate(r * 3.4, -l * 0.75, 0));
    mark(-r * 0.4, -l * 0.06, -r * 0.4, -l * 0.6, r * 1.05); mark(0, -l * 0.64, r * 3.4, -l * 0.74, r * 0.6);
  },
  grinder(p, l, _, mark) {
    const r = l * 0.2;
    p.add('foundryOrange', turn([[0, 0], [0.018, 0.004], [0.025, l * 0.1], [0.026, l * 0.5], [0.034, l * 0.6], [0.034, l * 0.74], [0, l * 0.74]], 14, { soft: true }).translate(0, -l, 0), { shade: 0.85, wear: 1 });
    p.add('castDark', flat(0.042, 0.06, 18).translate(0, -r, 0), { wear: 1 }); p.add('steelDark', ring(r * 1.05, r * 0.4, 0.014, 26).translate(0, -r, 0.034), { shade: 1.1, wear: 1 }); p.add('sootBlack', flat(r * 0.94, 0.006, 26).translate(0, -r, 0.046), { shade: 0.8 }); p.add('cutSteel', flat(0.02, 0.016, 6).translate(0, -r, 0.05), steel);
    p.add('rubber', bar(0.015, 0.12, 10).translate(0.09, -r - 0.02, 0), { shade: 1.3 }); mark(0, -r, 0, -r, r * 1.05); mark(0, -r, 0, -l, 0.032); mark(0.05, -r - 0.02, 0.145, -r - 0.02, 0.018);
  },
  /** A coil of air line, tied, its coupling hanging. */
  hose(p, l, v, mark) {
    const r = l * 0.42;
    for (let k = 0; k < 4; k++) p.add(v > 0.5 ? 'foundryAmber' : 'foundryBlue', tube(bend(0, 0, r - k * 0.007, 0, 2 * PI, 26).map(([x, y]): V3 => [x * (0.82 + 0.03 * k), y - r + 0.01 * k, (k % 2) * 0.017 - 0.006 + 0.007 * k]), 0.0095, 7), { shade: v > 0.5 ? 0.7 : 1.35, wear: 0 });
    for (const a of [0.9, 2.3]) p.add('black', box(0.05, 0.02, 0.066, 0.006).rotateZ(a - PI / 2).translate(cos(a) * r * 0.84, sin(a) * r - r, 0.008));
    p.add(v > 0.5 ? 'foundryAmber' : 'foundryBlue', tube([[r * 0.8, -r, 0.02], [r * 0.7, -r * 1.7, 0.026], [r * 0.2, -r * 2.2, 0.026], [r * 0.16, -r * 2.36, 0.026]], 0.0095, 7), { shade: v > 0.5 ? 0.7 : 1.35, wear: 0 }); p.add('brass', rod(0.0135, 0.045, 10).translate(r * 0.16, -r * 2.36 - 0.045, 0.026));
    for (let k = 0; k < 12; k++) { const a = (k * PI) / 6, b = a + PI / 6; mark(cos(a) * r * 0.86, sin(a) * r - r, cos(b) * r * 0.86, sin(b) * r - r, 0.03); }
  },
  /** Two handles and a chain to grip any pipe. */
  chainWrench(p, l, _, mark) {
    p.add('red', cut([[-0.014, 0], [0.014, 0], [0.024, -l * 0.7], [0.04, -l * 0.76], [0.04, -l * 0.84], [-0.04, -l * 0.84], [-0.04, -l * 0.76], [-0.024, -l * 0.7]], 0.024), { shade: 0.7, wear: 1 });
    p.add('cutSteel', cut([[-0.044, -l * 0.78], [0.044, -l * 0.78], [0.05, -l * 0.88], [0.02, -l * 0.86], [0, -l * 0.89], [-0.02, -l * 0.86], [-0.05, -l * 0.88]], 0.03), steel);
    for (let k = 0; k < 11; k++) { const a = -0.3 - (k * 2.6) / 10, x = 0.075 + cos(a) * 0.075, y = -l * 0.84 + sin(a) * 0.09; p.add('castSteel', box(0.03, 0.017, k % 2 ? 0.012 : 0.022, 0.004).rotateZ(a + PI / 2).translate(x - 0.03, y, 0), { shade: 0.6, wear: 1 }); }
    mark(0, 0, 0, -l * 0.8, 0.026); mark(0, -l * 0.8, 0.05, -l * 0.88, 0.06);
  },
} satisfies Record<string, Tool>;
export type ToolName = keyof typeof TOOLS;

/** One tool by itself, hanging from its origin, for another room's board. */
export function hangingTool(kind: string, length: number, v = 0) {
  const t = new Part();
  (TOOLS as Record<string, Tool>)[kind](t, length, v, () => {});
  return t;
}
export { flat, ring };
