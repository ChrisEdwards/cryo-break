// Ways through and up, and the small wiring beside them: pressure hatches, ladders with cages, conduit runs.
import * as THREE from 'three';
import { box, plate, rod, tube, turn, type V2, type V3 } from './shape';
import { hash, Part, type Coat, type Paint } from './paint';
import { hexBolt, screw } from './panels';
import { Pipe, handwheel } from './pipes';
import { bulkhead } from './fixtures';

/** A rectangle with round corners, centred. */
export const roundRect = (w: number, h: number, r: number, n = 5): V2[] =>
  ([[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]] as const).flatMap(([sx, sy, from]) =>
    Array.from({ length: n + 1 }, (_, i): V2 => { const a = from + i / n * Math.PI / 2; return [sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]; }));
/** Points spaced round a closed line, for its bolts. */
export function around(loop: V2[], step: number): V2[] {
  const d = loop.map((a, i) => { const b = loop[(i + 1) % loop.length]!; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), total = d.reduce((a, b) => a + b, 0), count = Math.round(total / step), out: V2[] = [];
  let i = 0, run = 0;
  for (let k = 0; k < count; k++) {
    const s = total * k / count; while (run + d[i]! < s) run += d[i++]!;
    const t = (s - run) / (d[i]! || 1), a = loop[i]!, b = loop[(i + 1) % loop.length]!; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

export interface HatchOptions {
  paint?: Paint; frame?: Paint; frost?: number; title?: string; wheel?: Paint;
  /** The amber way-on lamp above it. */
  lamp?: boolean;
  /** Only the coaming: the blockout's own door moves in the hole. */
  open?: boolean;
}
/** Rounded pressure hatch in its coaming, facing +z with the wall at z = 0. The clear opening is w × h with its sill at
 * y = 0: dogs all round, a wheel that draws them, hinges, a pressed leaf. */
export function pressureHatch(w: number, h: number, o: HatchOptions = {}): Part {
  const p = new Part(), leaf = o.paint ?? 'sageLight', rim = o.frame ?? 'aluminiumDark', frost = o.frost ?? 0.12, coat: Coat = { slide: true, frost }, r = Math.min(0.32, w * 0.2), cy = h / 2, B = 0.17, hole = roundRect(w, h, r);
  p.add(rim, plate(roundRect(w + 2 * B, h + 2 * B, r + B), 0.06, { holes: [hole], c: 0.01 }).translate(0, cy, 0.06), coat);
  p.add(rim, plate(roundRect(w + 0.13, h + 0.13, r + 0.065), 0.09, { holes: [hole], c: 0.014 }).translate(0, cy, 0.15), coat);
  for (const [x, y] of around(roundRect(w + 0.24, h + 0.24, r + 0.12), 0.3)) p.add('stainless', hexBolt(0.015).translate(x, cy + y, 0.06), { frost });
  if (!o.open) {
    p.add('rubber', plate(roundRect(w + 0.01, h + 0.01, r), 0.02, { c: 0.002 }).translate(0, cy, 0.074), {});
    p.add(leaf, plate(roundRect(w - 0.035, h - 0.035, r - 0.017), 0.05, { c: 0.018 }).translate(0, cy, 0.12), coat);
    p.add(leaf, plate(roundRect(w - 0.2, h - 0.2, r - 0.06), 0.02, { c: 0.018, holes: [roundRect(w - 0.32, h - 0.32, r - 0.12)] }).translate(0, cy, 0.14), coat);
    // Dogs: a boss on the rim and an arm over the leaf.
    for (const s of [-1, 1]) for (const y of [0.18, 0.5, 0.82]) {
      const q = new Part();
      q.add('castGrey', turn([[0.036, 0], [0.036, 0.02], [0.026, 0.032], [0, 0.032]], 14).rotateX(Math.PI / 2), { frost });
      q.add('castGrey', box(0.15, 0.036, 0.02, 0.006).translate(-0.055, 0, 0.018), { frost });
      p.merge(q, s * (w / 2 + 0.03), h * y, 0.15, 0, 0, s < 0 ? Math.PI : 0);
      p.add('stainless', box(w / 2 - 0.12, 0.02, 0.014, 0.004).translate(s * (w / 4 + 0.0), h * y, 0.129), { frost });
    }
    for (const s of [-0.16, 0.16]) p.add('stainless', box(0.02, h * 0.32, 0.012, 0.004).translate(s, h * 0.34, 0.139), { frost });
    p.add('castGrey', turn([[0.11, 0], [0.11, 0.02], [0.08, 0.035], [0, 0.035]], 20).rotateX(Math.PI / 2).translate(0, cy, 0.128), { frost });
    p.merge(handwheel(Math.min(0.22, w * 0.15), o.wheel ?? 'castGrey', frost), 0, cy, 0.25);
    p.add('stainless', rod(0.018, 0.11, 10).rotateX(Math.PI / 2).translate(0, cy, 0.14), {});
    for (const y of [0.3, 0.7]) {
      p.add('castGrey', rod(0.028, 0.2, 12).translate(-w / 2 - 0.1, h * y - 0.1, 0.17), { frost });
      p.add('castGrey', box(0.3, 0.07, 0.022, 0.007).translate(-w / 2 + 0.04, h * y, 0.157), { frost });
    }
    if (o.title) p.decal({ kind: 'stencil', text: o.title, size: Math.min(0.09, w / o.title.length * 1.3), worn: 0.1, color: 0x232b29 }, 0, h * 0.69, 0.1205);
    p.decal({ kind: 'warning', title: 'PRESSURE DOOR', text: 'KEEP DOGS CLEAR', w: 0.24, h: 0.12 }, w * 0.27, h * 0.3, 0.1205);
  }
  if (o.lamp) p.merge(bulkhead({ wash: [0.8, 0.25], frost, housing: 'castGrey' }, 0.1), 0, h + B + 0.16, 0);
  return p;
}

/** Ladder standing on y = 0 against a wall at z = 0, climbed from +z. `cage` is the height its hoops begin. */
export function ladder(h: number, o: { width?: number; off?: number; cage?: number; frost?: number; paint?: Paint } = {}): Part {
  const p = new Part(), w = o.width ?? 0.46, z = o.off ?? 0.2, frost = o.frost ?? 0.15, paint = o.paint ?? 'aluminium', coat: Coat = { slide: true, frost };
  for (const s of [-1, 1]) {
    p.add(paint, box(0.022, h, 0.065, 0.006).translate(s * w / 2, h / 2, z), coat);
    for (let y = 0.35; y < h; y += 1.6) {
      p.add('galv', box(0.03, 0.05, z, 0.004).translate(s * (w / 2 + 0.027), y, z / 2), { frost });
      p.add('galv', box(0.09, 0.13, 0.012, 0.004, { open: ['-z'] }).translate(s * (w / 2 + 0.035), y, 0.006), { frost });
      p.add('stainless', hexBolt(0.01).rotateY(s * Math.PI / 2).translate(s * (w / 2 + 0.042), y, z - 0.01), {});
    }
  }
  for (let y = 0.26; y < h - 0.05; y += 0.28) {
    p.add('stainless', rod(0.015, w, 10).rotateZ(Math.PI / 2).translate(w / 2, y, z), { frost });
    // Rubber where hands and boots go; bare metal shines between.
    for (const s of [-1, 1]) p.add('rubber', rod(0.021, 0.12, 10).rotateZ(Math.PI / 2).translate(s * w * 0.29 + 0.06, y, z), {});
  }
  if (o.cage) {
    const R = 0.36, at = (a: number, y: number): V3 => [Math.cos(a) * R, y, z + 0.06 + (Math.sin(a) + 0.12) * R], from = -0.35, to = Math.PI + 0.35;
    for (let y = o.cage; y <= h; y += 0.8) p.add(paint, tube(Array.from({ length: 15 }, (_, i) => at(from + (to - from) * i / 14, y)), 0.012, 6), { frost });
    for (let i = 0; i < 5; i++) { const a = Math.PI * (0.08 + 0.21 * i), [x, , zz] = at(a, 0); p.add(paint, box(0.03, h - o.cage, 0.006, 0.002).rotateY(Math.PI / 2 - a).translate(x, (h + o.cage) / 2, zz), { frost }); }
  }
  return p;
}

/** Conduit along these corners on a wall that faces `out`: `n` tubes side by side, saddled about every metre. The
 * first lies on the line given; returns it. */
export function conduit(p: Part, corners: V3[], o: { r?: number; n?: number; out?: V3; frost?: number; paints?: Paint[]; clip?: number } = {}): Pipe {
  const r = o.r ?? 0.013, n = o.n ?? 1, out = new THREE.Vector3(...(o.out ?? [0, 0, 1])).normalize(), frost = o.frost ?? 0.1, paints = o.paints ?? ['galv'], pitch = r * 2 + 0.012, last = corners.length - 1;
  const side = (i: number) => { const a = corners[i]!, b = corners[i + 1]!; return new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().cross(out).normalize(); };
  /** Offsets at each corner, stretched so that the tubes stay parallel round it. */
  const sides = corners.map((_, i) => { const a = side(Math.max(0, i - 1)), b = side(Math.min(last - 1, i)), m = a.clone().add(b).normalize(); return m.multiplyScalar(1 / Math.max(0.4, m.dot(a))); });
  const lines = Array.from({ length: n }, (_, k) => new Pipe(corners.map((c, i): V3 => [c[0] + sides[i]!.x * pitch * k, c[1] + sides[i]!.y * pitch * k, c[2] + sides[i]!.z * pitch * k]), r, 5)), first = lines[0]!;
  lines.forEach((line, k) => p.add(paints[k % paints.length]!, tube(line.points, r, 8, { swap: true, caps: true }), { frost, slide: true }));
  for (const [a, b] of first.straights(0.2)) for (let i = 0, count = Math.max(1, Math.round((b - a) / (o.clip ?? 1))); i < count; i++) {
    const s = first.station(a + (b - a) * (i + 0.5) / count), across = new THREE.Vector3(...s.dir).cross(out).normalize(), w = pitch * n + 0.05, q = new Part();
    q.add('galv', box(w, 0.028, r * 2 + 0.005, 0.003, { open: ['-z'] }).translate(0, 0, 0.0025), { frost, shade: 0.85 + 0.3 * hash(...s.at) });
    for (const e of [-1, 1]) q.add('stainless', screw(0.006).translate(e * (w / 2 - 0.011), 0, r + 0.005), {});
    p.mergeAt(q, new THREE.Matrix4().makeBasis(across, out.clone().cross(across), out).setPosition(new THREE.Vector3(...s.at).addScaledVector(across, pitch * (n - 1) / 2)));
  }
  return first;
}
