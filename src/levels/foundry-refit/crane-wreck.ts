// The freight door's own button, after the Titan leant on it. The same orange box as the one in the crane's cab: stove in,
// burst along its seam, its button hanging out by the wires and its cover flung on the deck.
import { Part, hash, type Paint } from '../kit/paint';
import { box, Faces, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { Vector3 } from 'three';
import { armoured, bolt, doorPlate } from './crane-cab-gear';
import { bent } from './soft-shapes';

const { PI, sin, cos, exp } = Math;
/** Where the torn feed arcs against the box, from the middle of the wreck on the deck. */
export const ARC: V3 = [-0.1, 0.78, 0.37];

type Bend = (x: number, y: number, z: number) => V3;
/** Sheet steel folded as a box, open to +x if asked, then crushed by `bend`: every facet flat, as crumpled plate is. */
function crumpled(p: Part, paint: Paint, [w, h, d]: V3, bend: Bend, o: { open?: boolean; seed: number; n?: number; shade?: number; rough?: number }) {
  const out = new Faces(), inner = new Faces(), n = o.n ?? 7, rim: V3[][] = [];
  const at = (x: number, y: number, z: number): V3 => {
    const k = (v: number) => Math.round(v * 200) + 500, j = (s: number) => (hash(k(x) + s * 97, k(y), k(z) + o.seed) - 0.5) * (o.rough ?? 0.019);
    const [a, b, c] = bend(x, y, z);
    return [a + j(1), b + j(2), c + j(3)];
  };
  const side = (at2: (u: number, v: number) => V3) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const c = [at2(i / n, j / n), at2((i + 1) / n, j / n), at2((i + 1) / n, (j + 1) / n), at2(i / n, (j + 1) / n)] as [V3, V3, V3, V3];
      const uv = (a: number, b: number): V2 => [((i + a) / n) * 0.5, ((j + b) / n) * 0.5], tone = (o.shade ?? 1) * (0.5 + 0.55 * hash(i, j, o.seed)) * (0.55 + 0.45 * Math.min(1, j / n + 0.3));
      const tri = (f: Faces, a: V3, b: V3, e: V3, ua: V2, ub: V2, ue: V2, s: number) => {
        const nn = new Vector3(...b).sub(new Vector3(...a)).cross(new Vector3(...e).sub(new Vector3(...a))).normalize().toArray() as V3;
        const v = (q: V3, t: V2) => ({ p: q, n: nn, uv: t, shade: s, wear: s === 0.5 ? 0 : 0.12 * hash(i, j, 3) });
        f.tri(v(a, ua), v(b, ub), v(e, ue));
      };
      tri(out, c[0], c[1], c[2], uv(0, 0), uv(1, 0), uv(1, 1), tone);
      tri(out, c[0], c[2], c[3], uv(0, 0), uv(1, 1), uv(0, 1), tone * 0.9);
      tri(inner, c[0], c[2], c[1], uv(0, 0), uv(1, 1), uv(1, 0), 0.5);
      tri(inner, c[0], c[3], c[2], uv(0, 0), uv(0, 1), uv(1, 1), 0.5);
    }
  };
  const X = w / 2, Z = d / 2;
  side((u, v) => at(-X, h * v, -Z + d * u)); // back
  side((u, v) => at(-X + w * u, h * v, Z));
  side((u, v) => at(X - w * u, h * v, -Z));
  side((u, v) => at(-X + w * u, h, Z - d * v));
  side((u, v) => at(-X + w * u, 0, -Z + d * v));
  if (!o.open) side((u, v) => at(X, h * v, Z - d * u));
  else {
    const ring = (f: (t: number) => V3) => rim.push(Array.from({ length: n + 1 }, (_, i) => f(i / n)));
    ring((t) => at(X, h * t, Z)); ring((t) => at(X, h, Z - d * t)); ring((t) => at(X, h * (1 - t), -Z)); ring((t) => at(X, 0, -Z + d * t));
  }
  p.add(paint, out.build(), { wear: 1.5 });
  p.lens(inner.build(), 0x06070a, 1); // (unlit: every paint in the hall takes frost on what faces up)
  // Where the front tore away: teeth of plate curled outward, their edges bright.
  const middle = new Vector3(...bend(X, h / 2, 0));
  for (const [r, line] of rim.entries()) for (let i = 0; i < n; i++) {
    const a = new Vector3(...line[i]), c = new Vector3(...line[i + 1]), m = a.clone().lerp(c, 0.3 + 0.4 * hash(i, r, o.seed));
    p.add('cutSteel', tube([a.toArray(), c.toArray()] as V3[], 0.0035, 5), { shadow: false, shade: 0.7 });
    if (hash(i, r + 11, o.seed) < 0.52) continue;
    const long = 0.03 + 0.085 * hash(i, r + 5, o.seed), away = m.clone().sub(middle).normalize();
    const tip = m.clone().add(new Vector3(1, 0, 0).multiplyScalar(long)).addScaledVector(away, long * (0.35 + hash(i, r, 8)));
    const f = new Faces(), nn = c.clone().sub(a).cross(tip.clone().sub(a)).normalize();
    for (const s of [1, -1]) {
      const v = (q: Vector3, t: V2) => ({ p: q.toArray() as V3, n: nn.clone().multiplyScalar(s).toArray() as V3, uv: t, shade: s > 0 ? 0.85 : 0.6, wear: 1 });
      if (s > 0) f.tri(v(a, [0, 0]), v(c, [0.1, 0]), v(tip, [0.05, 0.1])); else f.tri(v(a, [0, 0]), v(tip, [0.05, 0.1]), v(c, [0.1, 0]));
    }
    p.add(paint, f.build(), { wear: 1.5 });
    p.add('cutSteel', tube([a.toArray(), tip.toArray(), c.toArray()] as V3[], 0.0028, 5), { shadow: false, shade: 0.7 });
  }
}

export function craneWreck() {
  const p = new Part();
  // The base, wrenched round on its bolts: a shoe and a step above it, neither level any more.
  p.add('dispatchSteel', box(1.02, 0.085, 0.94, 0.012).rotateY(0.1).rotateZ(-0.035).translate(-0.42, 0.036, 0), { wear: 1.8, shade: 1.25 });
  p.add('dispatchSteel', box(0.62, 0.1, 0.6, 0.016).rotateY(-0.16).rotateX(0.07).rotateZ(-0.11).translate(-0.46, 0.135, 0.02), { wear: 1.8, shade: 1.45 });
  for (const [x, z, up] of [[-0.82, 0.36, 0], [-0.84, -0.33, 0], [-0.03, 0.34, 0.045], [-0.05, -0.38, 0.02]]) {
    bolt(p, 0.026, x, 0.075 + up * 0.4, z);
    if (up) p.add('railSteel', rod(0.013, 0.1 + up, 8).rotateZ(-0.4).translate(x, 0.06, z), { wear: 1.6 });
  }
  // The post, folded over at the knee.
  crumpled(p, 'craneOrange', [0.24, 0.52, 0.26], (x, y, z) => {
    const t = y / 0.52, knee = exp(-(((t - 0.45) / 0.2) ** 2));
    return [x * (1 + 0.45 * knee) - 0.44 + 0.3 * t * t, 0.17 + y * (1 - 0.2 * t) - 0.1 * x * t, z * (1 + 0.6 * knee) + 0.05 * sin(t * 5)];
  }, { seed: 4, n: 6, shade: 0.72 });
  // The box: a dent the width of a foot in its roof, the sides squeezed out, the front burst.
  crumpled(p, 'craneOrange', [0.44, 0.5, 0.62], (x, y, z) => {
    const t = y / 0.5, foot = exp(-(((z + 0.06) / 0.2) ** 2) - ((x - 0.02) / 0.26) ** 2);
    const sag = 0.27 * foot * t * t + 0.05 * t, bulge = 1 + 0.24 * sin(PI * t);
    const X = x * (1 + 0.12 * sin(PI * t)), Y = y - sag, a = -0.3;
    return [-0.02 + X * cos(a) - Y * sin(a), 0.5 + X * sin(a) + Y * cos(a), z * bulge + 0.02];
  }, { open: true, seed: 11, n: 7, shade: 1.0 });

  // What was inside: contactors shaken off their rail, and the loom.
  const gut = new Part();
  gut.add('railSteel', box(0.02, 0.035, 0.5, 0.003).translate(-0.06, 0.1, 0), { wear: 1.4 });
  for (const [i, z] of [-0.17, -0.05, 0.08, 0.19].entries()) {
    const q = new Part();
    q.add(i === 1 ? 'dispatchCream' : 'black', box(0.11, 0.13, 0.085, 0.008), { shade: i === 1 ? 0.6 : 2.4 });
    q.add('black', box(0.03, 0.05, 0.06, 0.004).translate(0.066, 0.01, 0), { shade: 3 });
    for (const s of [-1, 0, 1]) for (const y of [-0.05, 0.05]) q.add('brass', rod(0.007, 0.012, 6).rotateZ(-PI / 2).translate(0.054, y, s * 0.026));
    gut.merge(q, 0.0, 0.1 - 0.02 * hash(i), z, 0.3 * (hash(i, 2) - 0.5), 0.5 * (hash(i, 3) - 0.5), -0.3 * hash(i, 4));
  }
  p.merge(gut, 0.1, 0.52, 0, 0, 0, -0.3);

  const head: V3 = [0.74, 0.12, 0.16];
  const wires: Paint[] = ['copper', 'copper', 'copper', 'rubber', 'copper', 'pipeRed', 'copper', 'rubber', 'copper', 'yellow', 'copper', 'copper', 'pipeBlue', 'copper'];
  for (const [i, paint] of wires.entries()) {
    const z = 0.22 * (i / 13 - 0.5) * 2, off = (hash(i, 6) - 0.5) * 0.05;
    p.add(paint, tube(bent([[0.16, 0.6 + 0.05 * hash(i), z], [0.3, 0.62 + 0.08 * hash(i, 2), z * 0.9 + off], [0.44, 0.47 + off, z * 0.6 + 0.06], [0.52, 0.32, 0.11 + off], [head[0] - 0.13, head[1] + 0.07, head[2] + off * 0.4]], 0.09), paint === 'copper' ? 0.0062 : 0.0088, 6), { shadow: false, shade: paint === 'copper' ? 1.1 : 1.3 });
  }
  // Ends that parted instead of holding.
  for (let i = 0; i < 16; i++) {
    const z = 0.27 * (hash(i, 1) * 2 - 1), l = 0.1 + 0.16 * hash(i, 2), up = hash(i, 3) - 0.35;
    p.add(i % 4 ? 'copper' : 'rubber', tube(bent([[0.14, 0.64 + 0.09 * hash(i, 4), z], [0.24 + l * 0.4, 0.66 + up * 0.1, z * 1.05], [0.25 + l, 0.64 + up * 0.26, z * 1.15 + 0.05 * (hash(i, 5) - 0.5)]], 0.07), 0.0048, 5), { shadow: false, shade: 1.25 });
  }
  // The button itself, dead, on its side on the deck.
  const b = new Part(), dome = (r: number) => 0.052 + 0.045 * Math.sqrt(Math.max(0, 1 - (r / 0.112) ** 2));
  b.add('black', turn([[0, -0.1], [0.05, -0.1], [0.05, -0.02], [0.128, -0.015], [0.136, 0], [0.136, 0.036], [0.122, 0.05], [0.112, 0.05]], 32), { shade: 2.2, wear: 1.4 });
  b.add('dispatchSteel', turn(Array.from({ length: 8 }, (_, i): V2 => { const r = 0.112 * cos((i / 7) * PI / 2); return [r, dome(r)]; }), 30, { soft: true }), { shade: 0.75 });
  b.add('craneOrange', turn([[0.124, 0.0375], [0.137, 0.0375], [0.137, 0.052], [0.124, 0.054]], 32), { wear: 1.2 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.4 * hash(i);
    b.add('cutSteel', tube(Array.from({ length: 6 }, (_, j): V3 => { const r = 0.108 * (j / 5), w = a + 0.32 * (hash(i, j) - 0.5); return [0.02 + (r - 0.012) * cos(w), dome(r) + 0.0005, r * sin(w)]; }), 0.0022, 4), { shadow: false, shade: 0.8 });
  }
  p.merge(b, ...head, 0.35, 0, -1.15);
  p.add('rubber', tube(bent([[0.54, 0.29, 0.13], [0.6, 0.22, 0.14], [head[0] - 0.07, head[1] + 0.04, head[2]]], 0.05), 0.027, 9), { shade: 1.8 });

  // The cover, flung a stride away: creased across, one corner up on the shoe of nothing.
  const cover = new Part().merge(doorPlate(), 0, 0, 0);
  for (const [z, r] of [[0.2, 0.011], [-0.19, 0.008]]) cover.add('cutSteel', tube(bent([[-0.27, 0.001, z], [-0.02, 0.006, z * 0.55], [0.13, 0.004, z * 0.8], [0.275, 0.001, z * 0.3]], 0.1), r * 0.55, 5), { shadow: false, shade: 0.85 });
  cover.decal({ kind: 'scuff', w: 0.54, h: 0.48, seed: 3, strength: 1, color: 0x15110e }, 0.02, 0.0036, 0, 0, -PI / 2);
  p.merge(cover, 0.98, 0.085, 0.72, 0.58, 0.05, 0.09);

  // The feed, torn off its saddles and swinging: armour first, then bare strands to where it arcs.
  p.add('dispatchSteel', tube([[-1.08, 5.2, -0.51], [-1.08, 3.3, -0.51]], 0.052, 14), { wear: 1.4, shade: 1.4 });
  for (const y of [3.42, 4.6]) p.add('dispatchSteel', box(0.14, 0.09, 0.26, 0.012).translate(-1.13, y, -0.51), { wear: 1.5, shade: 1.3 });
  const feed = bent([[-1.08, 3.32, -0.51], [-1.04, 2.7, -0.42], [-0.74, 2.1, -0.06], [-0.9, 1.5, 0.32], [-0.62, 1.06, 0.5], [-0.3, 0.88, 0.44]], 0.3);
  armoured(p, feed, 0.044, 'dispatchSteel');
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7, r = 0.02 + 0.05 * hash(i, 9);
    p.add('copper', tube(bent([[-0.33, 0.885, 0.44], [-0.24, 0.85 + 0.03 * sin(a), 0.42 + 0.03 * cos(a)], [-0.24 + 0.13 * hash(i, 4) + 0.02, 0.83 + r * sin(a), 0.41 + r * 1.4 * cos(a)]], 0.05), 0.0055, 5), { shadow: false, shade: 1.3 });
  }
  // A stub of the old conduit still stands in the base.
  p.add('dispatchSteel', tube(bent([[-0.72, 0.1, -0.2], [-0.74, 0.34, -0.24], [-0.88, 0.52, -0.36]], 0.12), 0.05, 12), { wear: 1.5, shade: 1.4 });

  // The deck split under the weight: slivers of dark, their edges sheared bright.
  const crack = (from: V2, turnBy: number, long: number, wide: number, seed: number) => {
    const line: V2[] = [from], n = Math.max(4, Math.round(long / 0.085));
    let a = turnBy;
    for (let i = 1; i < n; i++) {
      a += (hash(i, seed) - 0.5) * 1.5; a += (turnBy - a) * 0.45;
      const [x, z] = line[i - 1], l = (long / n) * (0.6 + 0.8 * hash(i, seed, 2));
      line.push([x + l * cos(a), z + l * sin(a)]);
    }
    const half = (i: number) => wide * (1 - i / (n - 1)) * (0.45 + 0.75 * hash(i, seed, 4)) + 0.0015;
    const edge = (s: number) => line.map(([x, z], i): V2 => [x - s * half(i) * sin(turnBy), z + s * half(i) * cos(turnBy)]);
    const [l, r] = [edge(1), edge(-1)];
    p.lens(plate([...l.map(([x, z]): V2 => [x, -z]), ...[...r].reverse().map(([x, z]): V2 => [x, -z])].reverse(), 0.004, { c: 0 }).rotateX(-PI / 2).translate(0, 0.0135, 0), 0x030303, 1);
    for (const [k, side] of [l, r].entries()) for (let i = 1; i < n; i++)
      p.add('dispatchSteel', tube([[side[i - 1][0], 0.009, side[i - 1][1]], [side[i][0], 0.009, side[i][1]]], 0.0055 * (1 - (0.6 * i) / n), 5), { shadow: false, shade: k ? 0.9 : 0.5, wear: 0.4 });
    return line;
  };
  const main = crack([0.12, -0.2], -0.42, 2.7, 0.034, 3);
  crack(main[9], -1.2, 0.8, 0.014, 8);
  crack(main[15], 0.35, 0.7, 0.012, 5);
  crack([0.2, 0.45], 0.75, 1.3, 0.02, 12);
  // Soot thrown over the deck, scrapes where the cover skated, splinters of the button.
  for (const [x, z, w, h, k] of [[0.1, 0.2, 2.6, 2.1, 2], [0.5, -0.2, 1.9, 1.7, 5], [-0.2, 0.5, 1.7, 1.5, 7]]) p.decal({ kind: 'scuff', w, h, seed: k, strength: 1, color: 0x070605 }, x, 0.024 + k * 0.0004, z, k * 0.8, -PI / 2);
  for (let i = 0; i < 26; i++) {
    const a = hash(i) * 6.28, r = 0.55 + 1.1 * hash(i, 2) ** 1.6, s = 0.012 + 0.022 * hash(i, 3);
    p.add((['craneOrange', 'cutSteel', 'black', 'dispatchSteel'] as const)[i % 4], box(s * 2, 0.007, s, 0.001).rotateX(0.5 * hash(i, 5)).rotateY(a * 3).translate(0.25 + r * cos(a), 0.012, r * sin(a) * 0.9), { shadow: false, wear: 1.5 });
  }
  return p;
}
