// Ramps, stairs, drops and rails, dressed over the blockout's own collision. Every function here draws only: pass it
// the same numbers you gave `blockIncline` or `railing`, and leave their colliders in place.
import * as THREE from 'three';
import { barX, box, plate, tube, type V2, type V3 } from './shape';
import { Part, pick, type Paint } from './paint';
import { hexBolt } from './panels';
import { fringe, rime } from './ice';
import { lantern, type Glow } from './fixtures';
import { deckGeo } from './floor';
import type { LevelBuilder } from '../../../game/level';

/** Plan length, rise, and the turn that points x from low to high. */
const between = (low: V3, high: V3) => {
  const dx = high[0] - low[0], dz = high[2] - low[2];
  return { run: Math.hypot(dx, dz), rise: high[1] - low[1], yaw: -Math.atan2(dz, dx) };
};

/** A ramp between two folded kerbs, cleated so boots grip, taped at head and foot. Same faces as `blockIncline`. */
export function ramp(b: LevelBuilder, low: V3, high: V3, width: number, o: { deck: string; frost?: number; kerb?: Paint; hazard?: boolean }) {
  const { run, rise, yaw } = between(low, high), L = Math.hypot(run, rise), p = new Part(), frost = o.frost ?? 0.15;
  const m = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(rise, run))).setPosition(...low);
  deckGeo(b, o.deck, new THREE.BoxGeometry(L, 0.28, width - 0.12).translate(L / 2, -0.14, 0).applyMatrix4(m));
  for (const s of [-1, 1]) {
    // Kerbs stay inside the ramp's width and 3 mm proud, so nothing catches a foot.
    p.add(o.kerb ?? 'aluminiumDark', box(L, 0.3, 0.06, 0.008).translate(L / 2, -0.147, s * (width / 2 - 0.03)), { slide: true, frost });
    for (let x = 0.3; x < L; x += 0.9) p.add('stainless', hexBolt(0.012).rotateY(s > 0 ? 0 : Math.PI).translate(x, -0.11, s * width / 2), { frost });
  }
  // Cleats: 4 mm bars. They change the look underfoot, not the walk.
  for (let x = 0.35; x < L - 0.2; x += 0.42) p.add('stainless', box(0.022, 0.004, width - 0.3, 0.0015, { open: ['-y'] }).translate(x, 0.002, 0), { frost: frost * 0.6 });
  if (o.hazard !== false) for (const x of [0.12, L - 0.12]) for (let z = -width / 2 + 0.1; z < width / 2 - 0.15; z += 1) {
    const w = Math.min(1, width / 2 - 0.1 - z);
    p.decal({ kind: 'hazard', w, h: 0.1 }, x, 0.002, z + w / 2, Math.PI / 2, -Math.PI / 2);
  }
  p.place(b, m);
}

/** Open stair on two stringers: folded treads with rubber inserts and bright nosings. Treads as `blockIncline` counts them. */
export function stairs(b: LevelBuilder, low: V3, high: V3, width: number, o: { frost?: number; tread?: Paint; stringer?: Paint; icicles?: boolean } = {}) {
  const { run, rise, yaw } = between(low, high), n = Math.ceil(rise / 0.23), up = rise / n, going = run / n, p = new Part(), frost = o.frost ?? 0.2, w = width - 0.12;
  for (let i = 0; i < n; i++) {
    const x = i * going, y = (i + 1) * up;
    p.add(o.tread ?? 'galv', box(going + 0.03, 0.045, w, 0.006).translate(x + going / 2, y - 0.0275, 0), { slide: true, shade: pick(0.9, 1.08, i), frost });
    p.add('rubber', box(going - 0.1, 0.006, w - 0.16, 0.002, { open: ['-y'] }).translate(x + going / 2 + 0.035, y - 0.002, 0), { slide: true, frost: frost * 0.5 });
    // The nosing is what you see from below and what you aim your feet at.
    p.add('aluminium', box(0.05, 0.05, w, 0.008).translate(x + 0.02, y - 0.024, 0), { slide: true, frost });
    p.add('steelDark', box(0.012, up - 0.045, w, 0.002, { open: ['+y', '-y'] }).translate(x + 0.04, y - 0.05 - (up - 0.045) / 2, 0), { slide: true, shade: 0.75 });
    if (o.icicles && i % 2) fringe(p, [x + 0.03, y - 0.05, -w / 2 + 0.05], [x + 0.03, y - 0.05, w / 2 - 0.05], { max: 0.11, seed: i });
  }
  for (const s of [-1, 1]) {
    const cut: V2[] = [[-0.02, -0.02], [0.32, -0.02], [run + 0.02, rise - 0.3], [run + 0.02, rise + 0.02], [run - 0.05, rise + 0.03], [-0.02, up + 0.03]];
    p.add(o.stringer ?? 'aluminiumDark', plate(cut, 0.05, { back: true, c: 0.008 }).translate(0, 0, s * (width / 2 - 0.03) + 0.025), { slide: true, frost });
    for (let k = 1; k < n; k += 2) p.add('stainless', hexBolt(0.013).rotateY(s > 0 ? 0 : Math.PI).translate((k + 0.5) * going, (k + 0.5) * up - 0.04, s * (width / 2 - 0.005)), { frost });
  }
  p.place(b, low, yaw);
}

export interface RailOptions {
  frost?: number; post?: Paint; rail?: Paint; height?: number;
  /** Solid infill below the mid rail, where `railing` has its parapet. */
  infill?: Paint | 'mesh';
  /** A caged amber lantern on every nth post, to the right of the line's direction (-1 for the left). */
  lanterns?: { every: number; side?: 1 | -1; glow?: Glow };
  /** Rime along the top rail, and icicles under it this long. */
  ice?: number;
  /** A kick plate along the foot. */
  toe?: boolean;
}
/** Guard rail through these foot points: posts on base plates, a top rail you could lean on, two lower rails. */
export function rail(b: LevelBuilder, points: V3[], o: RailOptions = {}) {
  const H = o.height ?? 1.05, frost = o.frost ?? 0.15, post = o.post ?? 'sageDark', p = new Part();
  /** The points lifted by y, with their corners bent instead of mitred. */
  const line = (y: number) => {
    const pts = points.map(([x, py, z]): V3 => [x, py + y, z]);
    return pts.flatMap((q, i): V3[] => {
      if (i === 0 || i === pts.length - 1) return [q];
      const cut = (r: V3): V3 => { const l = Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]) || 1, k = Math.min(0.07, l / 3) / l; return [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k, q[2] + (r[2] - q[2]) * k]; };
      const a = cut(pts[i - 1]!), c = cut(pts[i + 1]!);
      return [a, [(a[0] + c[0]) / 4 + q[0] / 2, (a[1] + c[1]) / 4 + q[1] / 2, (a[2] + c[2]) / 4 + q[2] / 2], c];
    });
  };
  p.add(o.rail ?? 'aluminium', tube(line(H), 0.027, 12, { caps: true }), { slide: true, frost: frost * 1.5 });
  p.add(post, tube(line(H * 0.55), 0.016, 8, { caps: true }), { slide: true, frost });
  if (!o.infill) p.add(post, tube(line(H * 0.26), 0.016, 8, { caps: true }), { slide: true, frost });
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, c = points[i]!, { run, rise, yaw } = between(a, c);
    if (run < 0.05) continue;
    const n = Math.max(1, Math.round(run / 1.4)), at = (t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + rise * t, a[2] + (c[2] - a[2]) * t];
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const q = new Part();
      q.add(post, box(0.045, H - 0.02, 0.06, 0.008, { open: ['-y'] }).translate(0, (H - 0.02) / 2, 0), { slide: true, frost });
      q.add('castGrey', box(0.13, 0.014, 0.15, 0.004, { open: ['-y'] }).translate(0, 0.007, 0), { slide: true, frost: frost * 2 });
      for (const s of [-1, 1]) q.add('stainless', hexBolt(0.011).rotateX(-Math.PI / 2).translate(0, 0.014, s * 0.052), { frost });
      q.add('stainless', box(0.06, 0.035, 0.066, 0.006).translate(0, H - 0.045, 0), { frost });
      if (o.lanterns && k % o.lanterns.every === Math.floor(o.lanterns.every / 2)) {
        const s = o.lanterns.side ?? 1;
        q.add('castGrey', box(0.05, 0.02, 0.17, 0.004).translate(0, H * 0.46, s * 0.1), { frost });
        q.merge(lantern(o.lanterns.glow, 0.26), 0, H * 0.46 + 0.01, s * 0.15);
      }
      p.merge(q, ...at(k / n), yaw);
    }
    if (o.ice) {
      const up = (q: V3, y: number): V3 => [q[0], q[1] + H + y, q[2]], seed = a[0] * 3 + c[2];
      rime(p, up(a, 0.02), up(c, 0.02), { r: 0.02, seed }); fringe(p, up(a, -0.024), up(c, -0.024), { max: o.ice, seed, cover: 0.5 });
    }
    if (o.toe) p.merge(new Part().add(post, box(run, 0.1, 0.012, 0.003).rotateZ(Math.atan2(rise, run)).translate(run / 2, 0.07 + rise / 2, 0), { slide: true, frost }), ...a, yaw);
    if (o.infill) for (let k = 0; k < n; k++) {
      const q = new Part(), w = run / n, lean = rise / n / 2, top = H * 0.55 - 0.03;
      const sheet: V2[] = [[-w / 2 + 0.05, 0.08 - lean], [w / 2 - 0.05, 0.08 + lean], [w / 2 - 0.05, top + lean], [-w / 2 + 0.05, top - lean]];
      q.add(o.infill === 'mesh' ? 'perf' : o.infill, plate(sheet, 0.012, { back: true, c: 0.004 }).translate(0, 0, 0.006), { slide: true, frost, shade: pick(0.92, 1.08, i, k) });
      p.merge(q, ...at((k + 0.5) / n), yaw);
    }
  }
  p.place(b, [0, 0, 0]);
}

/** Trim for the lip of a drop: a nosing angle, a taped edge and a fascia below. Walk from a to c with the drop on
 * your left. */
export function edge(b: LevelBuilder, a: V3, c: V3, o: { fascia?: number; hazard?: boolean; frost?: number; icicles?: number; far?: boolean } = {}) {
  const { run, yaw } = between(a, c), p = new Part(), h = o.fascia ?? 0.3, frost = o.frost ?? 0.25;
  p.add('stainless', barX([[-0.012, 0.004], [0.11, 0.004], [0.11, 0], [0, 0], [0, -0.07], [-0.012, -0.07]], run, { bevel: 0.0015 }), { slide: true, frost });
  p.add('aluminiumDark', box(run, h - 0.07, 0.02, 0.004).translate(run / 2, -0.07 - (h - 0.07) / 2, 0), { slide: true, frost });
  if (o.hazard) for (let x = 0; x < run - 0.05; x += 1) { const w = Math.min(1, run - x); p.decal({ kind: 'hazard', w, h: 0.08 }, x + w / 2, 0.002, 0.17, 0, -Math.PI / 2); }
  if (o.icicles) fringe(p, [0, -h, 0], [run, -h, 0], { max: o.icicles, seed: a[0] + c[2], far: o.far });
  p.place(b, a, yaw);
}
