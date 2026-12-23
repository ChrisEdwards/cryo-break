// The cryo deck's architecture: pearl enamel ribs in bolted sockets, and between them arched bays of ink-blue padding
// (VAULT_WALL) or rounded pearl panels (CLINIC_WALL) over a plum base. Draws only: keep the blockout's colliders.
import * as THREE from 'three';
import { archLine, evenly, molding, rounded } from './molding';
import { hash, pick, Part, type Paint } from './paint';
import { hexBolt } from './panels';
import { coolantMain, goldLine } from './coolant';
import { pulseLine } from './pulse';
import { barX, box, Faces, plate, turn, unit, type V2, type V3, type Vert } from './shape';
import { runs, WALL_FACE, type Run, type RunOptions } from './run';
import type { Outline } from '../shared/blockout';
import type { LevelBuilder } from '../../game/level';

const shift = (x: number, y: number) => new THREE.Matrix4().makeTranslation(x, y, 0), spin = (a: number) => new THREE.Matrix4().makeRotationY(a);
/** A place with +z along `n` and +y near `up`. */
const basis = (at: V3, n: V3, up: V3) => { const z = new THREE.Vector3(...n).normalize(), x = new THREE.Vector3(...up).cross(z).normalize(); return new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(...at); };

// ---------------------------------------------------------------- ribs

export interface RibOptions {
  width?: number; depth?: number; paint?: Paint;
  /** Bolted sleeves over the joints between lengths, in metres along. */
  splices?: number[];
  /** What it stands in: a plum drum with a steel ring, a square block against a wall, or nothing. */
  socket?: 'drum' | 'block' | null;
  /** A great casting instead of a post: flange, rolled shoulders, and tones that keep its sides in shade under any lamp.
   * For ribs over about 60 cm deep. */
  cast?: boolean;
  /** A bolted cap where it ends in the air or meets a hub. */
  cap?: boolean;
}
/** Square-shouldered, its corners turned through 5 cm, with a shallow groove down the middle. */
const lobes = (w: number, d: number, grow = 0): V2[] => {
  const h = w / 2 + grow, D = d + grow, r = Math.min(0.05, w * 0.16, d * 0.4), half: V2[] = [[h, 0], ...Array.from({ length: 5 }, (_, i): V2 => { const a = Math.PI / 2 * i / 4; return [h - r + Math.cos(a) * r, D - r + Math.sin(a) * r]; }), [w * 0.1, D], [w * 0.075, D - 0.004], [w * 0.05, D - 0.016], [w * 0.018, D - 0.016]];
  return [...half, ...half.map(([x, y]): V2 => [-x, y]).reverse()];
};
/** The casting's section and the tone of each of its faces: a bolting flange, sides in shade, and one broad face that rolls
 * over at both shoulders, so that a single light draws a line down it. */
const casting = (w: number, d: number): { section: V2[]; shade: number[] } => {
  const h = w / 2, r = Math.min(0.2, w * 0.22), roll = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 2 * i / 5; return [h - r + Math.cos(a) * r, d - r + Math.sin(a) * r, i < 1 ? 0.5 : i < 2 ? 0.75 : 1] as const; });
  const half = [[h + 0.1, 0, 0.14], [h + 0.1, 0.05, 0.26], [h, 0.07, 0.3], [h, (d - r) * 0.6, 0.38], ...roll] as const, tone = half.map((q) => q[2]);
  return { section: [...half.map(([x, y]): V2 => [x, y]), ...half.map(([x, y]): V2 => [-x, y]).reverse()], shade: [...tone, ...tone.slice(0, -1).reverse(), 1] };
};
/** A pearl rib standing on a line [out from the wall, up], from its foot to its far end, with the room on the +z side.
 * In its own space x goes across it. Bend it with `bend` (shape.ts). */
export function vaultRib(line: V2[], o: RibOptions = {}): Part {
  const p = new Part(), w = o.width ?? 0.3, d = o.depth ?? 0.15, paint = o.paint ?? 'pearl', pts = line.map(([z, y]): V3 => [0, y, z]);
  // Which way is "into the room": to the right of the line as it climbs.
  const face = pts.map((_, i): V3 => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!; return unit([0, -(b[2] - a[2]), b[1] - a[1]]); });
  const foot = o.socket === undefined ? 'block' : o.socket;
  const cast = o.cast ? casting(w, d) : undefined;
  p.add(paint, cast ? molding(pts, face, cast.section, { shade: cast.shade }) : molding(pts, face, lobes(w, d)), { slide: [hash(w, pts.length) * 3, 0] });
  const dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1]! + Math.hypot(pts[i]![1] - pts[i - 1]![1], pts[i]![2] - pts[i - 1]![2]));
  const total = dist.at(-1)!;
  const at = (s: number) => { let i = 1; while (i < pts.length - 1 && dist[i]! < s) i++; const k = (s - dist[i - 1]!) / (dist[i]! - dist[i - 1]!), mix = (a: V3, b: V3): V3 => [0, 1, 2].map((e) => a[e]! + (b[e]! - a[e]!) * k) as V3; return { p: mix(pts[i - 1]!, pts[i]!), n: unit(mix(face[i - 1]!, face[i]!)) }; };
  const sleeve = (s0: number, s1: number, coat: Paint, grow: number, rows: number[]) => {
    const ss = [s0, ...dist.filter((s) => s > s0 + 0.02 && s < s1 - 0.02), s1], q = ss.map(at);
    // A plain faceted collar, so that it reads as a separate casting over the lobed rib.
    const h = w / 2 + grow, D = d + grow, c0 = Math.min(0.055, w * 0.18), sec: V2[] = [[h, 0], [h, D - c0], [h - c0, D], [c0 - h, D], [-h, D - c0], [-h, 0]];
    p.add(coat, molding(q.map((e) => e.p), q.map((e) => e.n), rounded(sec, 0.012, 2)), {});
    for (const s of rows) for (const x of [-1, 1]) {
      const e = at(s), X = x * (h - c0 - 0.03);
      p.mergeAt(new Part().add('stainless', button(0.017), {}), basis([e.p[0] + X, e.p[1] + e.n[1] * D, e.p[2] + e.n[2] * D], e.n, [0, e.n[2], -e.n[1]]));
    }
  };
  for (const s of o.splices ?? []) sleeve(s - 0.2, s + 0.2, 'pearlWarm', 0.016, [s - 0.13, s + 0.13]);
  if (foot === 'block') {
    const y = pts[0]![1], z = pts[0]![2];
    p.add('pearlCool', plate(rounded([[-w / 2 - 0.03, 0], [w / 2 + 0.03, 0], [w / 2 + 0.03, 0.34], [-w / 2 - 0.03, 0.34]], [0, 0, 0.03, 0.03], 3), d + 0.03, { c: 0.012 }).translate(0, y, z + d + 0.03), {});
    p.add('plum', box(w + 0.1, 0.1, d + 0.05, 0.012, { open: ['-z', '-y'] }).translate(0, y + 0.05, z + (d + 0.05) / 2), {});
    for (const x of [-1, 1]) p.add('stainless', button(0.015).translate(x * w * 0.36, y + 0.24, z + d + 0.03), {});
  } else if (foot === 'drum') {
    const R = Math.hypot(w / 2, d / 2) + 0.05, q = new Part();
    q.add('plum', turn([[R + 0.05, 0], [R + 0.06, 0.012], [R + 0.06, 0.13], [R + 0.045, 0.15], [R, 0.15]], 40), {});
    q.add('stainless', turn([[R + 0.022, 0.15], [R + 0.022, 0.18], [R + 0.012, 0.19], [R - 0.04, 0.19], [R - 0.05, 0.165]], 40), {});
    q.add('rubber', turn([[R - 0.045, 0.165], [0, 0.165]], 40), {});
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; q.add('stainless', hexBolt(0.011).rotateX(-Math.PI / 2).translate(Math.cos(a) * (R - 0.004), 0.19, Math.sin(a) * (R - 0.004)), {}); }
    p.merge(q, 0, pts[0]![1], pts[0]![2] + d / 2);
  }
  if (o.cap) sleeve(total - 0.16, total + 0.0, 'pearlCool', 0.02, [total - 0.08]);
  return p;
}
/** A low domed socket-head screw on a washer. */
const button = (r: number) => turn([[r * 1.35, 0], [r * 1.35, r * 0.16], [r, r * 0.18], [r * 0.9, r * 0.55], [r * 0.5, r * 0.75], [r * 0.42, r * 0.75], [r * 0.4, r * 0.4], [0, r * 0.4]], 14).rotateX(Math.PI / 2);

// ---------------------------------------------------------------- bays

export type BayFill = 'quilt' | 'panels' | 'plain' | 'riser' | 'hatch' | 'bare';
export interface BayStyle {
  fill: BayFill;
  /** The padding, the panels (dealt out in turn), and the wall's plain sheet. */
  pad: Paint; panels: Paint[]; plain: Paint;
  post: Paint; base: Paint; cornice: Paint;
  /** The breathing line in the cornice. */
  pulse: boolean;
  /** A chalk-blue inlay round the panels, and how bright. Leave it at 0, paint alone: a room's one line of light is HALCYON's. */
  inlay: number | null;
  /** Metres between ribs, before fitting. */
  pitch: number;
  /** Top of the base. */
  base0: number;
  /** How far the arch rises, as a part of the bay's width. */
  rise: number;
  post0: number; stand: number;
  /** A small lamp under the crown of each arch, washing the padding. */
  downlight: number;
}
/** Ink-blue padding between pearl ribs: the vault itself. */
export const VAULT_WALL: BayStyle = {
  fill: 'quilt', pad: 'inkPad', panels: ['pearl', 'pearl', 'pearlWarm', 'pearl', 'pearl', 'pearl', 'pearlWarm', 'pearl', 'pearlCool'], plain: 'ink', post: 'pearl', base: 'plum', cornice: 'plum',
  pulse: true, inlay: null, pitch: 2.5, base0: 0.56, rise: 0.11, post0: 0.3, stand: 0.15, downlight: 0,
};
/** Rounded pearl panels with a chalk line round them: where the doctors worked. */
export const CLINIC_WALL: BayStyle = { ...VAULT_WALL, fill: 'panels', plain: 'pearlCool', pulse: false, inlay: 0 };

export interface Mount { x: number; y: number; w: number; h: number; z: number; paint?: Paint }
export interface BayOptions extends Partial<BayStyle> {
  /** Metres the filling lies behind the wall's face: a deep arch you could stand in. Move the wall back yourself. */
  recess?: number;
  /** Plates for screens that already hang here. */
  mounts?: Mount[];
  seed?: number;
}
const CORNICE = 0.21, FILL = 0.034;
/** One bay, `w` clear between its ribs and `h` tall, standing on y = 0 with x = 0 in the middle and its back on z = 0. The
 * ribs are the caller's. */
export function vaultBay(w: number, h: number, options: BayOptions = {}): Part {
  const o: BayStyle = { ...VAULT_WALL, ...options }, p = new Part(), seed = options.seed ?? 0, deep = options.recess ?? 0, mounts = options.mounts ?? [];
  const k = Math.min(1.6, Math.max(0.75, h / 3.4)), base = Math.min(o.base0 * Math.sqrt(k), h * 0.3), band = CORNICE * Math.min(1.5, Math.sqrt(k)), crown = h - 0.02 - band;
  // A screen that hangs across the arch gets a flat-topped bay.
  const rise = o.fill === 'plain' || w < 0.9 ? 0 : Math.min(w * o.rise, (crown - base) * 0.4), spring = crown - rise, z = FILL - deep;
  p.add('black', box(w + 0.1, h, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(0, h / 2, 0.004 - deep), { shade: 0.8 });
  if (o.fill === 'bare') return p;
  plinth(p, w, base, o.base, seed);
  const arch = archLine(w, spring, rise, Math.max(8, Math.min(28, Math.round(w * 5))));
  cornice(p, arch, h, band, o);
  if (deep > 0.02) reveal(p, w, base, arch, deep, o);
  const fill = o.fill, top = (x: number) => { if (!rise) return spring; const r = (w * w / 4 + rise * rise) / (2 * rise); return spring + rise - r + Math.sqrt(Math.max(0, r * r - x * x)); };
  if (fill === 'panels') panels(p, w, base, top, z, o, seed, arch);
  else if (fill === 'plain') sheet(p, w, base, crown, z, o.plain);
  else p.add(o.pad, padding(w, base, top, z), { slide: [0, -base] });
  if (fill === 'riser') riser(p, w, base, top, z, seed);
  if (fill === 'hatch' && !mounts.length) hatch(p, 0, base + (spring - base) * 0.42, z, Math.min(0.95, w * 0.5), Math.min(1.15, (spring - base) * 0.55), o);
  for (const m of mounts) screenMount(p, m, z);
  if (o.downlight && rise) downlight(p, crown, z, o.downlight, Math.min(1.5, (crown - base) * 0.5));
  return p;
}

/** Plum base: a toe, a face with two pressed panels, a rounded cap. */
function plinth(p: Part, w: number, h: number, paint: Paint, seed: number) {
  const D = 0.085;
  p.add(paint, barAcross([[0, 0], [D + 0.022, 0], [D + 0.022, 0.05], [D, 0.066], [D, h - 0.05], [D + 0.02, h - 0.036], [D + 0.02, h - 0.012], [D + 0.008, h], [0, h]], w), { slide: [seed, 0] });
  const n = Math.max(1, Math.round(w / 1.15)), step = (w - 0.06) / n, y0 = 0.1, y1 = h - 0.085;
  if (y1 - y0 < 0.12 || w < 0.4) return;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.03 + (i + 0.5) * step, a = step / 2 - 0.035, loop = rounded([[-a, y0], [a, y0], [a, y1], [-a, y1]], 0.035, 3);
    p.add(paint, plate(rounded([[-a - 0.022, y0 - 0.022], [a + 0.022, y0 - 0.022], [a + 0.022, y1 + 0.022], [-a - 0.022, y1 + 0.022]], 0.05, 3), 0.012, { holes: [loop], c: 0.004 }).translate(x, 0, D + 0.011), { shade: 1.06 });
  }
}
const barAcross = (section: V2[], w: number) => barX(section, w).translate(-w / 2, 0, 0);

/** The plum arch over a bay: two lips, a channel with the light in it, and the corners filled above. */
function cornice(p: Part, arch: V2[], h: number, band: number, o: BayStyle) {
  const s = band / CORNICE, pts = arch.map(([x, y]): V3 => [x, y, 0]), F: V3 = [0, 0, 1], w = -arch[0]![0] * 2;
  const mid = 0.112 * s, slot = o.pulse ? 0.023 : 0.008, sec: V2[] = [[0, 0], [0, 0.072], [0.008, 0.082], [0.03 * s, 0.082], [0.038 * s, 0.07], [0.05 * s, 0.07], [0.06 * s, 0.092], [0.066 * s, 0.096], [mid - slot - 0.004, 0.096], [mid - slot, 0.092], [mid - slot, 0.074], [mid + slot, 0.074], [mid + slot, 0.092], [mid + slot + 0.004, 0.096], [0.156 * s, 0.096], [0.164 * s, 0.104], [0.17 * s, 0.122], [0.176 * s, 0.128], [band - 0.012, 0.128], [band, 0.118], [band, 0]];
  p.add(o.cornice, molding(pts, F, sec, { caps: false, shade: sec.map((_, i) => i === 10 ? 0.45 : i === 9 || i === 11 ? 0.6 : 1) }), {});
  if (o.pulse) {
    // Along the channel's middle, short of the ribs at both ends.
    const line = offset(arch, mid), cut = Math.min(0.2, w * 0.08), inner = trimmed(line, cut);
    pulseLine(p, inner.map(([x, y]): V3 => [x, y, 0.082]), F, { glow: [0.26, 0.12] });
  }
  // What is left above it is the wall behind.
  const outer = offset(arch, band - 0.02), left = outer.filter(([, y]) => y < h - 0.004);
  if (left.length > 2) p.add('ink', plate([[-w / 2, h], ...outer.map(([x, y]): V2 => [Math.max(-w / 2, Math.min(w / 2, x)), Math.min(h - 0.002, y)]), [w / 2, h]], 0.02, { c: 0 }).translate(0, 0, 0.07), {});
}
const offset = (line: V2[], d: number): V2[] => line.map((q, i) => { const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; });
/** The line without its first and last `cut` metres. */
function trimmed(line: V2[], cut: number): V2[] {
  const walk = (pts: V2[]) => { let left = cut; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > left) return [[a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l] as V2, ...pts.slice(i)]; left -= l; } return pts; };
  return walk(walk(line).reverse()).reverse();
}

/** Padding cut to the arch, puffed out from its edges, darker where it tucks under the trim. */
function padding(w: number, base: number, top: (x: number) => number, z: number) {
  const f = new Faces(), cuts = (n: number) => [0, 0.03, 0.1, ...Array.from({ length: n - 1 }, (_, i) => 0.1 + (0.8 * (i + 1)) / n), 0.9, 0.97, 1], X = cuts(Math.max(3, Math.round(w / 0.5))), Y = cuts(3);
  const V = X.map((u) => Y.map((v): Vert => {
    const x = (u - 0.5) * w, t = top(x), y = base - 0.02 + (t - base + 0.05) * v, edge = Math.min(u * w, (1 - u) * w, v * (t - base), (1 - v) * (t - base)), puff = 0.024 * (1 - Math.exp(-edge / 0.05));
    const n = unit([edge < 0.1 ? (u < 0.5 ? -1 : 1) * Math.exp(-Math.min(u, 1 - u) * w / 0.05) * 0.5 : 0, edge < 0.1 ? (v < 0.5 ? -1 : 1) * Math.exp(-Math.min(v, 1 - v) * (t - base) / 0.05) * 0.5 : 0, 1]);
    return { p: [x, y, z + puff - 0.012], n, uv: [x, y], shade: 1 - 0.55 * Math.exp(-edge / 0.07) - (v > 0.5 ? 0.12 * Math.exp(-(1 - v) * (t - base) / 0.3) : 0) };
  }));
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) f.quad(V[i]![j]!, V[i + 1]![j]!, V[i + 1]![j + 1]!, V[i]![j + 1]!);
  return f.build();
}

/** Rounded enamel panels in a grid, the top row cut to the arch, with a chalk inlay running round them. */
function panels(p: Part, w: number, base: number, top: (x: number) => number, z: number, o: BayStyle, seed: number, arch: V2[]) {
  const rim = o.inlay === null ? 0.02 : 0.1, W = w - 2 * rim, y0 = base + 0.015, inner = (x: number) => top(Math.max(-w / 2, Math.min(w / 2, x * w / Math.max(0.1, W)))) - rim;
  p.add('pearlCool', box(w, top(0) - base + 0.05, 0.01, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(0, (base + top(0) + 0.05) / 2, z - 0.026), { shade: 0.42 });
  const cols = Math.max(1, Math.round(W / 0.95)), rows = Math.max(1, Math.round((inner(0) - y0) / 0.92)), dx = W / cols, dy = (inner(0) - y0) / rows, g = 0.0035;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = -W / 2 + i * dx + g, b = a + dx - 2 * g, lo = y0 + j * dy + g, hi = lo + dy - 2 * g, pts: V2[] = [[a, lo], [b, lo]], cap = Array.from({ length: 9 }, (_, n): V2 => { const x = b + (a - b) * n / 8; return [x, Math.min(hi, inner(x) - g)]; });
    if (Math.min(...cap.map((c) => c[1])) - lo < 0.12) continue;
    const flat = cap.every((c) => c[1] > hi - 0.001); pts.push(...(flat ? [cap[0]!, cap[8]!] : cap));
    const paint = o.panels[Math.floor(hash(seed, i, j, 3) * o.panels.length)]!;
    p.add(paint, plate(rounded(pts, 0.065, 5), 0.03, { c: 0.011 }).translate(0, 0, z), { slide: [pick(0, 4, seed, i, j), pick(0, 4, seed, j, i)], shade: pick(0.98, 1.02, seed, i, j, 9) });
  }
  if (o.inlay === null) return;
  const d = 0.05, line: V3[] = [[-w / 2 + d, base, z - 0.004], ...trimmed(offset(arch, -d), d).map(([x, y]): V3 => [x, y, z - 0.004]), [w / 2 - d, base, z - 0.004]], s = 0.017;
  const lip: V2[] = [[-0.046, 0], [-0.046, 0.026], [-0.04, 0.032], [-s - 0.006, 0.032], [-s, 0.026], [-s, 0.012], [s, 0.012], [s, 0.026], [s + 0.006, 0.032], [0.04, 0.032], [0.046, 0.026], [0.046, 0]];
  p.add('chalk', molding(line, [0, 0, 1], lip, { caps: false }), {});
  if (o.inlay) p.lens(evenly(molding(line.map(([x, y, q]): V3 => [x, y, q + 0.02]), [0, 0, 1], [[-s, -0.004], [s, -0.004], [s, 0], [s * 0.5, 0.005], [-s * 0.5, 0.005], [-s, 0]], { coarse: 0.003 })), 0x9fc0e6, o.inlay);
}

/** Flat enamelled sheet: the quiet wall behind a screen. */
function sheet(p: Part, w: number, base: number, top: number, z: number, paint: Paint) {
  const n = Math.max(1, Math.round(w / 1.3)), step = w / n;
  for (let i = 0; i < n; i++) p.add(paint, plate(rounded([[-step / 2 + 0.004, base], [step / 2 - 0.004, base], [step / 2 - 0.004, top + 0.03], [-step / 2 + 0.004, top + 0.03]], 0.03, 3), 0.03, { c: 0.008 }).translate(-w / 2 + (i + 0.5) * step, 0, z), { slide: [i * 1.7, 0] });
}

/** A plain plate that brings the wall out to the back of a screen that already hangs there, so the glass needn't move. The
 * plate is dark, stands a hand wider than the screen, and carries nothing. `m.z` is the back of the screen. */
export function screenMount(p: Part, m: Mount, wall = FILL) {
  const a = m.w / 2 + 0.09, b = m.h / 2 + 0.09, d = Math.max(0.03, m.z - wall), loop = (e: number): V2[] => rounded([[-a - e, -b - e], [a + e, -b - e], [a + e, b + e], [-a - e, b + e]], 0.05 + e, 4), paint = m.paint ?? 'ink';
  // A stepped pan: the foot lies on the padding, the plate stands on it.
  p.add('plum', plate(loop(0.035), Math.min(d, 0.05), { c: 0.01 }).translate(m.x, m.y, wall + Math.min(d, 0.05) - 0.004), {});
  p.add(paint, plate(loop(0), d, { c: 0.012 }).translate(m.x, m.y, m.z), {});
  for (const x of [-1, 1]) for (const y of [-1, 1]) p.add('stainless', button(0.008).translate(m.x + x * (a - 0.035), m.y + y * (b - 0.035), m.z), {});
}

/** A pair of coolant pipes climbing the bay on sprung brackets, with a gold line between them. */
function riser(p: Part, w: number, base: number, top: (x: number) => number, z: number, seed: number) {
  const s = hash(seed, 4) < 0.5 ? -1 : 1, x0 = s * (w / 2 - 0.24), r = Math.min(0.062, w * 0.028), off = 0.1, H = (x: number) => top(x) + 0.03;
  const pipe = (x: number, k: number) => { const L = H(x) - base; coolantMain(p, [[x, base - 0.02, z + off], [x, H(x), z + off]], r, { bellows: [L * k], brackets: [L * 0.2, L * 0.82], wall: { toward: [0, 0, -1], reach: off }, every: 2 }); };
  pipe(x0, 0.36); pipe(x0 - s * 0.26, 0.6);
  const g = x0 - s * 0.13; goldLine(p, [[g, base - 0.02, z + 0.06], [g, H(g), z + 0.06]], 0.017, { joints: [(H(g) - base) * 0.48], wall: { toward: [0, 0, -1], reach: 0.06 } });
}

/** A round-cornered service hatch let into the padding, with two turn latches. */
export function hatch(p: Part, x: number, y: number, z: number, w: number, h: number, o: Pick<BayStyle, 'post' | 'base'>) {
  const loop = (e: number) => rounded([[-w / 2 - e, -h / 2 - e], [w / 2 + e, -h / 2 - e], [w / 2 + e, h / 2 + e], [-w / 2 - e, h / 2 + e]], 0.09 + e, 5);
  p.add(o.base, plate(loop(0.05), 0.03, { c: 0.008, holes: [loop(0.006)] }).translate(x, y, z + 0.04), {});
  p.add(o.post, plate(loop(0), 0.03, { c: 0.01 }).translate(x, y, z + 0.034), { slide: true });
  for (const e of [-1, 1]) {
    p.add('stainless', turn([[0.036, 0], [0.036, 0.005], [0.03, 0.009], [0, 0.009]], 20).rotateX(Math.PI / 2).translate(x + w * 0.36, y + e * h * 0.28, z + 0.034), {});
    p.add('stainless', box(0.05, 0.012, 0.014, 0.004).translate(x + w * 0.36, y + e * h * 0.28, z + 0.05), {});
    p.add('stainless', box(0.024, 0.12, 0.022, 0.006).translate(x - w / 2 - 0.006, y + e * h * 0.28, z + 0.045), {});
  }
}

/** The sides and the soffit of a deep arch. */
function reveal(p: Part, w: number, base: number, arch: V2[], deep: number, o: BayStyle) {
  const line = [[-w / 2, base] as V2, ...arch, [w / 2, base] as V2], f = new Faces(); let run = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V3 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0], v = (q: V2, z: number, s: number, shade: number): Vert => ({ p: [q[0], q[1], z], n, uv: [z, s], shade });
    f.quad(v(a, 0.07, run, 1), v(a, -deep, run, 0.55), v(b, -deep, run + l, 0.55), v(b, 0.07, run + l, 1)); run += l;
  }
  p.add(o.plain, f.build(), {});
  p.add(o.base, box(w, 0.02, deep, 0.002, { open: ['-y', '-z', '+x', '-x', '+z'] }).translate(0, base - 0.012, -deep / 2 + 0.05), {});
}

/** A hooded lamp the size of a hand under the crown, and the pool it throws down the padding. */
function downlight(p: Part, crown: number, z: number, strength: number, fall: number) {
  p.add('pearl', box(0.26, 0.05, 0.11, 0.014, { open: ['-z'] }).translate(0, crown - 0.02, z + 0.075), {});
  p.lens(box(0.2, 0.006, 0.05, 0.001).translate(0, crown - 0.047, z + 0.085), 0xdce9f2, 2.2 * strength);
  p.wash(0xb9cdf2, 0.2 * strength, 1.3, fall * 2, 0, crown - 0.03 - fall * 0.42, z + 0.03);
}

// ---------------------------------------------------------------- whole walls

/** A screen that already hangs in the room: the middle of its glass, its size, and how far its housing reaches behind it. */
export interface Hung { at: V3; w: number; h: number; back?: number }
export interface VaultWallOptions extends RunOptions {
  outline: Outline;
  floor: number;
  roof: number | ((x: number, z: number) => number);
  style?: Partial<BayStyle>;
  /** Screens that stay where they are. The wall behind each is quiet, no rib crosses it, and it gets a mount. */
  screens?: Hung[];
  /** What fills a bay. Return undefined for the style's own. */
  bay?: (info: { edge: number; index: number; of: number; x0: number; x1: number; run: Run }) => BayFill | BayOptions | undefined;
  /** Metres to leave each side of a doorway for its frame. */
  jamb?: number;
  splices?: boolean;
  seed?: number;
}
/** Skin a room's walls in ribs and bays. Draws only: keep the blockout's colliders. */
export function vaultWalls(b: LevelBuilder, o: VaultWallOptions) {
  const all = runs(o.outline, { ...o, face: o.face ?? WALL_FACE }), style: BayStyle = { ...VAULT_WALL, ...o.style };
  const roofAt = (run: Run, x: number) => { if (typeof o.roof === 'number') return o.roof; const [wx, , wz] = run.at(x, 0, 0); return o.roof(wx, wz); };
  for (const run of all) {
    const jamb = o.jamb ?? 0.32, seed = (o.seed ?? 0) + run.edge * 17.3, back = run.matrix.clone().invert(), half = style.post0 / 2;
    // Each screen in this run's own space, if it hangs on this run.
    const hung = (o.screens ?? []).flatMap((s) => { const e = back.elements, [x, y, z] = s.at, q = { x: e[0]! * x + e[8]! * z + e[12]!, z: e[2]! * x + e[10]! * z + e[14]! }; return q.x > 0 && q.x < run.length && q.z > -0.4 && q.z < 1.2 ? [{ x: q.x, y, w: s.w, h: s.h, z: q.z - (s.back ?? 0.05) }] : []; });
    let from = 0;
    const stretches: [number, number][] = [];
    for (const g of run.gaps) { stretches.push([from, g.from - jamb]); from = g.to + jamb; }
    stretches.push([from, run.length]);
    const post = (x: number) => { const h = roofAt(run, Math.max(0.02, Math.min(run.length - 0.02, x))) - o.floor; vaultRib([[0, 0], [0, h]], { width: style.post0, depth: style.stand, paint: style.post, splices: o.splices === false || h < 2.6 ? [] : [Math.min(h * 0.46, 1.62), ...(h > 5 ? [h * 0.72] : [])] }).place(b, run.matrix.clone().multiply(shift(x, o.floor))); };
    stretches.forEach(([a, c], k) => {
      if (c - a < 0.12) return;
      // The corner's own post stands across the turn, so bays stop at the run's ends.
      const bays = Math.max(1, Math.round((c - a) / style.pitch)), lines = Array.from({ length: bays + 1 }, (_, i) => a + (c - a) * i / bays);
      for (let i = 1; i < bays; i++) for (const s of hung) { const r = s.w / 2 + 0.16 + half; if (Math.abs(lines[i]! - s.x) < r) lines[i] = s.x + (lines[i]! < s.x ? -r : r); }
      const kept = lines.filter((x, i) => i === 0 || i === bays || (x > a + 0.5 && x < c - 0.5)).sort((x, y) => x - y);
      kept.forEach((x, i) => { if ((i > 0 && i < kept.length - 1) || (i === 0 && k > 0) || (i === kept.length - 1 && k < stretches.length - 1)) post(i === 0 ? x + half : i === kept.length - 1 ? x - half : x); });
      for (let i = 1; i < kept.length; i++) {
        const end = (n: number) => (n === 0 && k > 0) || (n === kept.length - 1 && k < stretches.length - 1) ? 2 * half : n === 0 || n === kept.length - 1 ? 0.06 : half;
        const x0 = kept[i - 1]! + end(i - 1), x1 = kept[i]! - end(i); if (x1 - x0 < 0.08) continue;
        const h = Math.min(roofAt(run, x0 + 0.01), roofAt(run, (x0 + x1) / 2), roofAt(run, x1 - 0.01)) - o.floor, said = o.bay?.({ edge: run.edge, index: i - 1, of: kept.length - 1, x0, x1, run });
        const own: BayOptions = { ...style, ...(typeof said === 'string' ? { fill: said } : said) }, mid = (x0 + x1) / 2;
        const mounts = hung.filter((s) => s.x > x0 && s.x < x1).map((s): Mount => ({ x: s.x - mid, y: s.y - o.floor, w: s.w, h: s.h, z: s.z }));
        // Where the screen would cross the arch, or there's no room for one, the bay is plain.
        const crown = h - 0.02 - CORNICE * 1.3, tall = mounts.some((m) => m.y + m.h / 2 + 0.1 > crown - (x1 - x0) * own.rise!);
        vaultBay(x1 - x0, h, { ...own, ...(tall || x1 - x0 < 0.7 ? { fill: 'plain' as const } : {}), mounts, seed: hash(seed, k, i) * 50 }).place(b, run.matrix.clone().multiply(shift(mid, o.floor)));
      }
    });
    // Over each doorway, and the corner this run starts at.
    for (const g of run.gaps) {
      const h = roofAt(run, (g.from + g.to) / 2) - g.top; if (h < 0.12) continue;
      lintel(g.to - g.from + 2 * jamb, h, style).place(b, run.matrix.clone().multiply(shift((g.from + g.to) / 2, g.top)));
    }
    if (Math.abs(run.turn[0]) > 0.01) {
      const h = roofAt(run, 0.02) - o.floor, a = run.turn[0] / 2, inside = a > 0;
      vaultRib([[0, 0], [0, h]], { width: style.post0 * (inside ? 1.1 : 1.35), depth: style.stand * (inside ? 1.25 : 1.1), paint: style.post, socket: 'block' }).place(b, run.matrix.clone().multiply(shift(0, o.floor)).multiply(spin(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0, inside ? 0.1 : -0.02)));
    }
  }
  return all;
}
function lintel(w: number, h: number, o: BayStyle): Part {
  const p = new Part(); p.add('black', box(w, h, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(0, h / 2, 0.004), {});
  if (h > 0.5) { cornice(p, [[-w / 2, h - 0.02 - CORNICE], [w / 2, h - 0.02 - CORNICE]], h, CORNICE, o); sheet(p, w, 0.01, h - 0.02 - CORNICE, FILL, o.plain); }
  else p.add(o.cornice, box(w, h, 0.1, 0.01, { open: ['-z'] }).translate(0, h / 2, 0.05), {});
  return p;
}
