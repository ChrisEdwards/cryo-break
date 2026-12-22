// Machinery in parts that bolt together: motors, volutes, skids, vessels, cabinets. Each stands on y = 0 at its own
// centre unless it says otherwise, wears one casting colour, and has the flanges, plates and glands that say how it
// is mounted, fed and serviced.
import { Faces, barX, box, extrude, plate, rod, tube, turn, type G, type V2, type V3 } from './shape';
import { pick, Part, type Coat, type Paint } from './paint';
import { handle, hexBolt, screw } from './panels';
import { band, flange, gauge } from './pipes';
import { fringe } from './ice';

const TAU = Math.PI * 2;
/** Bolts standing on height y, in a circle about the y axis. */
export function boltRing(p: Part, r: number, y: number, n: number, size: number, frost = 0) {
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; p.add('stainless', hexBolt(size).rotateX(-Math.PI / 2).translate(Math.cos(a) * r, y, Math.sin(a) * r), { frost }); }
}
/** Icicles round a rim. */
export function circleIce(p: Part, r: number, y: number, max: number, seed: number, n = 10) {
  const at = (i: number): V3 => [Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r];
  for (let i = 0; i < n; i++) if (pick(0, 1, seed, i) < 0.7) fringe(p, at(i), at(i + 1), { max: max * pick(0.4, 1, seed, i, 2), seed: seed + i, cover: 0.75, density: 12 });
}
/** Engraved plate on four rivets, facing +z. Real words: what it is, who made it, which one. */
export function nameplate(title: string, lines: string[], w = 0.22, h = 0.13): Part {
  const p = new Part();
  p.add('stainless', box(w + 0.02, h + 0.02, 0.004, 0.0015, { open: ['-z'] }).translate(0, 0, 0.002), {});
  p.decal({ kind: 'plate', title, lines, w, h }, 0, 0, 0.004);
  for (const x of [-1, 1]) for (const y of [-1, 1]) p.add('stainless', screw(0.004).translate(x * w / 2, y * h / 2, 0.004), {});
  return p;
}
/** Cable gland pointing down from y = 0, with a stub of its cable. */
export function gland(r = 0.014, cable = 0.12): Part {
  const p = new Part();
  p.add('black', turn([[0, -r * 2.6], [r, -r * 2.6], [r * 1.25, -r * 2], [r * 1.25, -r * 0.9], [r * 1.5, -r * 0.8], [r * 1.5, 0], [0, 0]], 6), {});
  if (cable) p.add('rubber', rod(r * 0.62, cable, 8).translate(0, -r * 2.4 - cable, 0), {});
  return p;
}
/** Rubber bush between two plates, under every machine that turns. */
export function mountFoot(r = 0.06, h = 0.09, frost = 0.2): Part {
  const p = new Part();
  p.add('castGrey', box(r * 2.9, 0.012, r * 2.1, 0.003, { open: ['-y'] }).translate(0, 0.006, 0), { frost });
  p.add('rubber', turn([[r, 0.012], [r * 0.86, h * 0.35], [r * 0.8, h * 0.55], [r * 0.9, h - 0.012]], 16, { soft: true }), {});
  p.add('castGrey', turn([[0, h - 0.012], [r * 1.05, h - 0.012], [r * 1.05, h], [0, h]], 16), { frost });
  for (const x of [-1, 1]) p.add('stainless', hexBolt(0.01).rotateX(-Math.PI / 2).translate(x * r * 1.22, 0.012, 0), { frost });
  return p;
}
/** Fabricated base: two channels along x with cross members, on rubber feet. Its top is at y = h. */
export function skid(l: number, w: number, h = 0.2, o: { paint?: Paint; frost?: number } = {}): Part {
  const p = new Part(), foot = 0.07, d = h - foot, paint = o.paint ?? 'steelDark', frost = o.frost ?? 0.15, coat: Coat = { slide: true, frost };
  const channel: V2[] = [[0, 0], [0.07, 0], [0.07, 0.012], [0.012, 0.018], [0.012, d - 0.018], [0.07, d - 0.012], [0.07, d], [0, d]];
  for (const s of [-1, 1]) p.add(paint, barX(channel.map(([z, y]): V2 => [s * (w / 2 - z), y]), l, { bevel: 0.003 }).translate(-l / 2, foot, 0), coat);
  const n = Math.max(2, Math.round(l / 0.7) + 1);
  for (let i = 0; i < n; i++) p.add(paint, box(0.06, d - 0.03, w - 0.03, 0.004).translate(-l / 2 + 0.04 + (l - 0.08) * i / (n - 1), foot + d / 2, 0), coat);
  for (const x of l > 1.8 ? [-1, 0, 1] : [-1, 1]) for (const s of [-1, 1]) p.merge(mountFoot(0.045, foot, frost), x * (l / 2 - 0.2), 0, s * (w / 2 - 0.05));
  return p;
}

/** Small box with a gasketed lid facing +z, centred, its back at z = 0; glands beneath with cables that drop `lead`. */
export function controlBox(w: number, h: number, d: number, o: { paint?: Paint; frost?: number; glands?: number; lead?: number; lamp?: number; text?: string } = {}): Part {
  const p = new Part(), paint = o.paint ?? 'castGrey', frost = o.frost ?? 0.1, coat: Coat = { slide: true, frost }, n = o.glands ?? 2;
  p.add(paint, box(w, h, d * 0.78, 0.01, { open: ['-z', '+z'] }).translate(0, 0, d * 0.39), coat);
  p.add('rubber', box(w - 0.006, h - 0.006, 0.01, 0.001, { open: ['-z', '+z'] }).translate(0, 0, d * 0.79), {});
  p.add(paint, box(w + 0.008, h + 0.008, d * 0.2, 0.012, { open: ['-z'], border: 0.05 }).translate(0, 0, d * 0.9), coat);
  for (const x of [-1, 1]) for (const y of [-1, 1]) p.add('stainless', screw(Math.min(0.009, w * 0.04)).translate(x * (w / 2 - 0.018), y * (h / 2 - 0.018), d), {});
  for (let i = 0; i < n; i++) p.merge(gland(Math.min(0.016, w * 0.07), o.lead ?? 0.12), w * ((i + 0.5) / n - 0.5) * 0.8, -h / 2, d * 0.42);
  if (o.lamp !== undefined) p.lens(turn([[0.011, 0], [0.011, 0.006], [0.006, 0.011], [0, 0.012]], 10, { soft: true }).rotateX(Math.PI / 2).translate(w * 0.3, h * 0.3, d), o.lamp, 2.4);
  if (o.text) p.decal({ kind: 'stencil', text: o.text, size: Math.min(0.03, w / o.text.length * 1.4), worn: 0.15 }, 0, -h * 0.28, d);
  return p;
}

export interface MotorOptions {
  paint?: Paint; frost?: number; seed?: number; ice?: number;
  /** Engraved plate: title and lines. */
  plate?: [string, string[]];
  /** Where the terminal box sits, radians about y from +z. */
  box?: number;
}
/** Vertical electric motor, body radius r, h tall, on its bottom flange: finned barrel, end bells, fan gap, rain cowl,
 * terminal box, lifting eyes. Lay it down with `merge(…, rz = -π/2)`. */
export function motor(r: number, h: number, o: MotorOptions = {}): Part {
  const p = new Part(), paint = o.paint ?? 'castTeal', frost = o.frost ?? 0.15, coat: Coat = { slide: true, frost }, seg = 32, y0 = h * 0.17, y1 = h * 0.74, core = r * 0.84;
  p.add(paint, turn([[r * 0.5, 0], [r * 1.24, 0], [r * 1.26, 0.012], [r * 1.26, h * 0.035], [r * 1.22, h * 0.045], [r * 0.98, h * 0.055], [r * 0.93, h * 0.09], [r * 1.02, h * 0.13], [r * 1.04, h * 0.145], [r * 1.04, y0], [core, y0 + 0.004]], seg), coat);
  boltRing(p, r * 1.13, h * 0.044, 12, Math.max(0.01, r * 0.052), frost);
  // Cooling fins: one star-shaped extrusion.
  const n = Math.max(20, Math.round(r * 96)), star: V2[] = [];
  for (let i = 0; i < n; i++) for (const [d, rr] of [[-0.2, core], [-0.13, r], [0.13, r], [0.2, core]] as const) { const a = (i + d) / n * TAU; star.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  p.add(paint, extrude(star, y1 - y0, { bevel: 0.0001, caps: false, shade: star.map((_, i) => [0.72, 1.06, 0.72, 0.4][i % 4]!) }).rotateX(-Math.PI / 2).translate(0, y0, 0), coat);
  p.add(paint, turn([[core, y1 - 0.004], [r * 1.04, y1], [r * 1.05, y1 + 0.01], [r * 1.05, h * 0.79], [r, h * 0.805], [r * 0.8, h * 0.815]], seg), coat);
  p.add('black', turn([[r * 0.86, h * 0.8], [r * 0.86, h * 0.845]], 20), {});
  p.add(paint, turn([[r * 0.86, h * 0.835], [r * 1.1, h * 0.835], [r * 1.115, h * 0.842], [r * 1.115, h * 0.87], [r * 1.08, h * 0.915], [r * 0.93, h * 0.965], [r * 0.6, h * 0.995], [0, h]], seg, { soft: true }), { ...coat, frost: Math.min(1, frost * 2.2) });
  for (let i = 0; i < 8; i++) p.add(paint, box(0.02, h * 0.05, r * 0.2, 0.003).translate(0, h * 0.825, r * 0.96).rotateY(i / 8 * TAU), { frost });
  boltRing(p, r * 0.92, h * 0.806, 8, Math.max(0.008, r * 0.04), frost);
  for (const s of [-1, 1]) p.add('stainless', tube(Array.from({ length: 9 }, (_, i): V3 => { const a = i / 8 * Math.PI; return [s * (r * 1.05 + Math.sin(a) * 0.045), h * 0.765 + Math.cos(a) * 0.04, 0]; }), 0.011, 7), { frost });
  const at = o.box ?? 0, w = Math.max(0.16, r * 0.62), d = w * 0.52, t = new Part();
  t.add(paint, box(w * 0.7, w * 0.6, d, 0.006, { open: ['-z', '+z'] }), coat).merge(controlBox(w, w * 0.85, d, { paint, frost, lead: h * 0.24 }), 0, 0, d * 0.5);
  p.merge(t, Math.sin(at) * r, h * 0.46, Math.cos(at) * r, at);
  if (o.plate) p.merge(nameplate(...o.plate, Math.min(0.2, r * 0.6), Math.min(0.12, r * 0.36)), Math.sin(at + 0.95) * (r + 0.004), h * 0.52, Math.cos(at + 0.95) * (r + 0.004), at + 0.95);
  if (o.ice) circleIce(p, r * 1.1, h * 0.836, o.ice, o.seed ?? r * 9);
  return p;
}

/** Centrifugal pump casing lying flat: suction up through its foot, discharge along +x. `r` is the casing's radius,
 * `out` the discharge pipe's. The motor stands on it at `top`. */
export function volute(r: number, out: number, o: { paint?: Paint; frost?: number; reach?: number } = {}): { part: Part; top: number; discharge: V3 } {
  const p = new Part(), paint = o.paint ?? 'castTeal', frost = o.frost ?? 0.2, coat: Coat = { slide: true, frost }, y = out * 1.35 + 0.06, n = 40, reach = o.reach ?? r * 1.9;
  // The scroll: a tube that grows the whole way round, then leaves on a tangent.
  const grow = (t: number) => out * (0.42 + 0.58 * t), pts: V3[] = Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, a = -Math.PI / 2 + TAU * 0.96 * (t - 1), R = r * 0.86 + grow(t) * 0.5; return [Math.cos(a) * R, y, Math.sin(a) * R]; });
  const run = [0]; for (let i = 1; i <= n; i++) run.push(run[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![2] - pts[i - 1]![2]));
  const end = pts[n]!, exit: V3 = [reach, y, end[2]], total = run[n]! + reach - end[0];
  p.add(paint, tube([...pts, [(end[0] + reach) / 2, y, end[2]] as V3, exit], (t) => grow(Math.min(1, t * total / run[n]!)), 20, { swap: true, caps: true }), coat);
  p.add(paint, turn([[0, y - out * 0.72], [r * 0.7, y - out * 0.72], [r * 0.95, y - out * 0.5], [r * 0.95, y + out * 0.5], [r * 0.84, y + out * 0.72], [r * 0.62, y + out * 0.8], [r * 0.5, y + out], [r * 0.5, y + out * 1.5], [r * 0.78, y + out * 1.56], [r * 0.8, y + out * 1.6], [r * 0.8, y + out * 1.86], [r * 0.4, y + out * 1.88]], 32), coat);
  boltRing(p, r * 0.74, y + out * 0.76, 14, Math.max(0.011, r * 0.045), frost);
  for (let i = 0; i < 6; i++) p.add(paint, plate([[r * 0.48, 0], [r * 0.74, 0], [r * 0.6, out * 0.72], [r * 0.48, out * 0.72]], 0.022, { back: true }).translate(0, y + out * 0.8, 0.011).rotateY((i + 0.5) / 6 * TAU), coat);
  p.add(paint, turn([[r * 0.95, 0], [r * 0.98, 0.012], [r * 0.98, 0.045], [r * 0.6, 0.06], [r * 0.56, y - out * 0.7]], 28), coat);
  boltRing(p, r * 0.87, 0.045, 10, Math.max(0.012, r * 0.05), frost);
  flange(p, { at: exit, dir: [1, 0, 0] }, out, { paint, frost });
  return { part: p, top: y + out * 1.88, discharge: exit };
}
/** Volute and vertical motor in one stack, h tall: the Pump Hall's sets. Pipe on from `discharge`, along +x. */
export function pumpSet(r: number, h: number, o: MotorOptions & { out?: number; reach?: number } = {}): { part: Part; discharge: V3 } {
  const v = volute(r * 1.15, o.out ?? r * 0.42, o);
  v.part.merge(motor(r, h - v.top, o), 0, v.top, 0);
  return { part: v.part, discharge: v.discharge };
}

const dished = (r: number, dish: number, y: number, from: number, to: number) => Array.from({ length: 9 }, (_, i): V2 => { const a = from + (to - from) * i / 8; return [Math.max(0, Math.cos(a) * r), y + Math.sin(a) * dish]; });
export interface VesselOptions {
  paint?: Paint; frost?: number; seed?: number; ice?: number;
  /** Height of its skirt or legs. */
  base?: number;
  /** Stand it on this many legs; a bolted skirt otherwise. */
  legs?: number;
  /** A lit sight glass up the front (+z), this full (0..1). */
  sight?: number;
  /** A bolted manway on the front. */
  manway?: boolean;
  plate?: [string, string[]];
}
/** Upright pressure vessel, h to the top of its dome: dished ends, a bolted girth flange, strakes, lugs, top nozzle. */
export function vessel(r: number, h: number, o: VesselOptions = {}): Part {
  const p = new Part(), paint = o.paint ?? 'castWhite', frost = o.frost ?? 0.15, coat: Coat = { slide: true, frost }, base = o.base ?? 0.3, seg = r > 0.6 ? 40 : 28, dish = r * 0.5, lo = base + dish * 0.6, hi = h - dish, lip = Math.max(0.03, r * 0.05);
  p.add(paint, turn(dished(r, dish, lo, -Math.PI / 2, 0), seg, { soft: true }), coat);
  p.add(paint, turn([[r, lo], [r, hi]], seg), coat);
  p.add(paint, turn(dished(r, dish, hi, 0, Math.PI / 2), seg, { soft: true }), { ...coat, frost: Math.min(1, frost * 2) });
  p.add(paint, turn([[r * 0.99, hi - lip * 1.6], [r + lip * 1.5, hi - lip * 1.5], [r + lip * 1.6, hi - lip * 1.4], [r + lip * 1.6, hi - 0.004], [r + lip, hi - 0.003], [r + lip, hi + 0.003], [r + lip * 1.6, hi + 0.004], [r + lip * 1.6, hi + lip * 1.2], [r + lip * 1.5, hi + lip * 1.3], [r * 0.98, hi + lip * 1.4]], seg), coat);
  boltRing(p, r + lip * 0.95, hi + lip * 1.32, Math.round(r * 24) + 6, Math.max(0.011, r * 0.02), frost);
  const strakes = Math.max(1, Math.round((hi - lo) / 1.1));
  for (let i = 1; i < strakes; i++) p.add(paint, turn([[r - 0.002, -0.014], [r + 0.006, -0.006], [r + 0.006, 0.006], [r - 0.002, 0.014]], seg, { soft: true }).translate(0, lo + (hi - lo) * i / strakes, 0), coat);
  if (o.legs) for (let i = 0; i < o.legs; i++) {
    const q = new Part(), L = lo + 0.25, a = (i + 0.5) / o.legs * TAU;
    for (const s of [-1, 1]) q.add(paint, box(0.02, L, r * 0.22, 0.004).translate(s * r * 0.09, L / 2, 0), coat);
    q.add(paint, box(r * 0.18, L, 0.02, 0.004).translate(0, L / 2, -r * 0.06), coat).add('castGrey', box(r * 0.34, 0.025, r * 0.34, 0.005, { open: ['-y'] }).translate(0, 0.0125, 0), { frost: frost + 0.15 });
    for (const x of [-1, 1]) q.add('stainless', hexBolt(0.014).rotateX(-Math.PI / 2).translate(x * r * 0.13, 0.025, r * 0.1), { frost });
    p.merge(q, Math.sin(a) * r * 0.96, 0, Math.cos(a) * r * 0.96, a);
  } else {
    p.add(paint, turn([[r * 1.1, 0], [r * 1.12, 0.01], [r * 1.12, 0.05], [r * 0.95, 0.06], [r * 0.93, 0.08], [r * 0.93, lo - dish * 0.1]], seg), { ...coat, frost: frost + 0.1 });
    boltRing(p, r * 1.045, 0.05, Math.round(r * 14) + 4, Math.max(0.013, r * 0.024), frost);
  }
  p.add(paint, turn([[r * 0.2, h - dish * 0.12], [r * 0.2, h + 0.08]], 20), coat);
  flange(p, { at: [0, h + 0.09, 0], dir: [0, 1, 0] }, r * 0.2, { paint, frost });
  for (const s of [-1, 1]) p.add(paint, plate([[-0.06, 0], [0.06, 0], [0.045, 0.12], [-0.045, 0.12]], 0.02, { back: true, holes: [[[-0.018, 0.06], [0.018, 0.06], [0.018, 0.095], [-0.018, 0.095]]] }).translate(s * r * 0.62, h - dish * 0.24, 0.01), coat);
  if (o.sight !== undefined) {
    // A slot with round ends, y from -w to L - w.
    const L = Math.min(1.5, (hi - lo) * 0.62), w = Math.max(0.07, r * 0.13), y = (lo + hi) / 2 - L / 2 + w, oval = (k: number): V2[] => Array.from({ length: 24 }, (_, i): V2 => { const a = (i + 0.5) / 24 * TAU; return [Math.cos(a) * w * k, Math.sin(a) * w * k + (Math.sin(a) > 0 ? L - 2 * w : 0)]; }), level = -w + L * o.sight;
    p.add(paint, plate(oval(1.65), 0.09, { holes: [oval(1)], c: 0.008 }).translate(0, y, r + 0.05), coat);
    p.add('black', plate(oval(1.04), 0.004).translate(0, y, r + 0.008), {});
    p.lens(plate(oval(1.02).map(([x, yy]): V2 => [x, Math.min(yy, level)]), 0.006, { c: 0.001 }).translate(0, y, r + 0.016), 0xa9efc9, 1.5);
    for (const [x, yy] of oval(1.33).filter((_, i) => i % 2)) p.add('stainless', hexBolt(0.011).translate(x, y + yy, r + 0.05), { frost });
  }
  if (o.manway) p.merge(manway(Math.min(0.34, r * 0.42), paint, frost), 0, lo + (hi - lo) * 0.4, r - 0.03);
  if (o.plate) p.merge(nameplate(...o.plate, 0.24, 0.14), Math.sin(0.62) * (r + 0.002), Math.min(1.5, lo + (hi - lo) * 0.45), Math.cos(0.62) * (r + 0.002), 0.62);
  if (h < 3) gauge(p, [r * 0.32, h - dish * 0.1, r * 0.2], [0.3, 0, 1], { frost });
  if (o.ice) circleIce(p, r + lip * 1.4, hi - lip * 1.6, o.ice, o.seed ?? r * 7, 12);
  return p;
}
/** Round bolted access cover on its davit, facing +z. */
export function manway(r: number, paint: Paint = 'castWhite', frost = 0.1): Part {
  const p = new Part();
  p.add(paint, turn([[r * 0.9, -0.05], [r * 0.9, 0.06], [r * 1.15, 0.062], [r * 1.16, 0.07], [r * 1.16, 0.1], [r * 1.15, 0.104], [r * 1.15, 0.108], [r * 1.16, 0.112], [r * 1.16, 0.14], [r * 1.14, 0.148], [r * 0.8, 0.15], [r * 0.5, 0.17], [0, 0.18]], 28).rotateX(Math.PI / 2), { slide: true, frost });
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; p.add('stainless', hexBolt(0.015).translate(Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03, 0.148), { frost }); }
  p.add('stainless', tube([[r * 1.2, -r * 0.6, 0.02], [r * 1.24, -r * 0.6, 0.12], [r * 1.24, r * 0.5, 0.13], [r * 1.1, r * 0.95, 0.15], [r * 0.4, r * 1.24, 0.17], [0, r * 1.26, 0.17]], 0.018, 8, { caps: true }), { frost });
  handle(p, 0, -r * 0.35, 0.172, r * 0.5, frost);
  return p;
}
/** Tank lying along x on two saddles, with dished ends. */
export function lyingTank(r: number, l: number, o: { paint?: Paint; frost?: number; bands?: number; clearance?: number } = {}): Part {
  const p = new Part(), paint = o.paint ?? 'tank', frost = o.frost ?? 0.2, y = r + (o.clearance ?? 0.3), dish = r * 0.45, half = l / 2 - dish, bands = o.bands ?? 3;
  p.add(paint, turn([...dished(r, dish, -half, -Math.PI / 2, 0), ...dished(r, dish, half, 0, Math.PI / 2)], 36, { soft: true }).rotateZ(-Math.PI / 2).translate(0, y, 0), { slide: true, frost });
  for (let i = 0; i < bands; i++) band(p, { at: [half * (2 * (i + 0.5) / bands - 1), y, 0], dir: [1, 0, 0] }, r + 0.004, 0.06, 'aluminiumDark', frost);
  const cradle: V2[] = [...Array.from({ length: 11 }, (_, i): V2 => { const a = Math.PI * (1.18 + 0.064 * i); return [Math.cos(a) * (r + 0.012), Math.sin(a) * (r + 0.012)]; }), [r * 0.95, 0.03 - y], [-r * 0.95, 0.03 - y]];
  for (const s of [-1, 1]) {
    p.add('castGrey', plate(cradle, 0.14, { back: true }).rotateY(Math.PI / 2).translate(s * half * 0.68 + 0.07, y, 0), { slide: true, frost });
    p.add('castGrey', box(0.26, 0.03, r * 2.1, 0.006, { open: ['-y'] }).translate(s * half * 0.68, 0.015, 0), { frost: frost + 0.2 });
  }
  return p;
}

/** Floor-standing control cabinet, its doors toward +z and its back at z = 0. */
export function cabinet(w: number, h: number, d: number, o: { paint?: Paint; frost?: number; doors?: number; title?: string; seed?: number; lamps?: number[]; vents?: boolean } = {}): Part {
  const p = new Part(), paint = o.paint ?? 'sageLight', frost = o.frost ?? 0.12, coat: Coat = { slide: true, frost }, n = o.doors ?? (w > 1 ? 2 : 1), foot = 0.09, seed = o.seed ?? w, dw = (w - 0.04) / n, y0 = foot + 0.03, y1 = h - 0.03;
  p.add('charcoal', box(w - 0.05, foot, d - 0.05, 0.004, { open: ['-y', '+y'] }).translate(0, foot / 2, d / 2 - 0.02), { frost: frost + 0.2 });
  p.add(paint, box(w, h - foot, d - 0.03, 0.014, { open: ['-z', '-y'] }).translate(0, foot + (h - foot) / 2, (d - 0.03) / 2), coat);
  p.add(paint, box(w + 0.04, 0.03, d + 0.02, 0.01).translate(0, h + 0.015, d / 2), { ...coat, frost: Math.min(1, frost * 2.5) });
  p.add('black', box(w - 0.03, h - foot - 0.05, 0.004, 0.001, { open: ['-z'] }).translate(0, foot + (h - foot) / 2, d - 0.028), {});
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.02 + dw * (i + 0.5), hinge = i % 2 ? 1 : -1, shade = pick(0.94, 1.06, seed, i), grip = x - hinge * (dw / 2 - 0.045);
    p.add(paint, box(dw - 0.008, y1 - y0, 0.028, 0.008, { open: ['-z'], border: 0.16 }).translate(x, (y0 + y1) / 2, d - 0.012), { ...coat, shade });
    p.add(paint, box(dw - 0.18, y1 - y0 - 0.14, 0.008, 0.007, { open: ['-z'], border: 0.1 }).translate(x, (y0 + y1) / 2, d + 0.005), { ...coat, shade });
    for (const t of [0.12, 0.5, 0.88]) p.add('stainless', rod(0.008, 0.07, 8).translate(x + hinge * (dw / 2 - 0.004), y0 + (y1 - y0) * t - 0.035, d + 0.004), { frost });
    p.add('castDark', box(0.034, 0.16, 0.014, 0.005, { open: ['-z'] }).translate(grip, h * 0.52, d + 0.008), { frost });
    p.add('stainless', box(0.018, 0.12, 0.012, 0.004).translate(grip, h * 0.52 - 0.012, d + 0.022), { frost });
    if (o.vents !== false) for (let k = 0; k < 7; k++) p.add('black', box(dw * 0.42, 0.007, 0.002, 0.0008, { open: ['-z'] }).translate(x, y0 + 0.16 + k * 0.021, d + 0.0095), {});
    p.decal({ kind: 'warning', title: 'DANGER', text: '400 V INSIDE', w: 0.15, h: 0.1 }, x, y0 + (y1 - y0) * 0.72, d + 0.009);
  }
  (o.lamps ?? []).forEach((c, i) => p.lens(turn([[0.013, 0], [0.013, 0.008], [0.007, 0.014], [0, 0.015]], 12, { soft: true }).rotateX(Math.PI / 2).translate(-w / 2 + 0.14 + i * 0.06, h - 0.15, d + 0.009), c, 2.2));
  if (o.title) p.merge(nameplate(o.title, ['HALCYON STATION', 'HYDROPONICS'], 0.2, 0.09), w > 1 ? w / 4 : 0.06, h * 0.86, d + 0.009);
  return p;
}
/** Axial fan in a square casing behind a wire guard, facing +z: coolers, extract, cabinets that run hot. */
export function fanUnit(r: number, d: number, o: { paint?: Paint; frost?: number } = {}): Part {
  const p = new Part(), paint = o.paint ?? 'castWhite', frost = o.frost ?? 0.15, W = r * 1.18, c = r * 0.3, circle = (k: number, n: number): V2[] => Array.from({ length: n }, (_, i): V2 => [Math.cos(i / n * TAU) * r * k, Math.sin(i / n * TAU) * r * k]);
  p.add(paint, plate([[-W + c, -W], [W - c, -W], [W, -W + c], [W, W - c], [W - c, W], [-W + c, W], [-W, W - c], [-W, -W + c]], d, { holes: [circle(1, 28)], c: 0.012 }).translate(0, 0, d), { slide: true, frost });
  p.add('black', plate(circle(1.02, 20), 0.004).translate(0, 0, 0.012), {});
  for (let i = 0; i < 7; i++) p.add('aluminiumDark', blade(r).rotateZ(i / 7 * TAU).translate(0, 0, d * 0.45), { frost });
  p.add('castDark', turn([[r * 0.22, 0], [r * 0.22, d * 0.3], [r * 0.12, d * 0.4], [0, d * 0.42]], 16, { soft: true }).rotateX(Math.PI / 2).translate(0, 0, d * 0.3), { frost });
  for (const k of [0.32, 0.52, 0.72, 0.92]) { const ring = circle(k, 24); p.add('stainless', tube([...ring, ring[0]!].map(([x, y]): V3 => [x, y, d + 0.004]), 0.0045, 5), { frost }); }
  for (let i = 0; i < 4; i++) p.add('stainless', rod(0.006, r * 2, 6).translate(0, -r, 0).rotateZ(i / 4 * Math.PI).translate(0, 0, d + 0.004), { frost });
  return p;
}
function blade(r: number): G {
  const f = new Faces(), n = 5, at = (i: number, k: number): V3 => { const q = 0.2 + 0.76 * i / n, tw = 0.75 - 0.4 * i / n, half = r * 0.17 * (1 + i / n * 0.5); return [half * k * Math.cos(tw), r * q, half * k * Math.sin(tw)]; }, uv = [[0, 0], [0, 0.1], [0.1, 0.1], [0.1, 0]] as [number[], number[], number[], number[]];
  for (let i = 0; i < n; i++) { f.flat(at(i, 1), at(i + 1, 1), at(i + 1, -1), at(i, -1), uv); f.flat(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1), uv); }
  return f.build();
}
