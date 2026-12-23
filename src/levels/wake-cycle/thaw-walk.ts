// The thaw walk: a dark lobby with a low roof, the decontamination ring, and a clinic passage of pearl panels, a warm rail and
// a bench let into the wall. Its petal lamps hang shut, on standby; one still opens.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { glint } from '../kit/glints';
import { evenly, molding, rounded } from '../kit/molding';
import { hash, Part, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { pulseLine } from '../kit/pulse';
import { barX, box, plate, tube, turn, type V2, type V3 } from '../kit/shape';
import { bentSheet } from '../kit/surface';
import { CLINIC_WALL, vaultBay, vaultRib, type BayOptions } from '../kit/vault';
import { AMBER, PILOT, WARM } from './thaw-light';
import { ALCOVE, ARCH, CORNICE, HALF, LOBBY, NEAR, walkRoof } from './thaw-plan';

/** A turned shape whose outline may be given from the top down. */
export const spun: typeof turn = (profile, seg, o) => turn(profile[0]![1] > profile.at(-1)![1] ? [...profile].reverse() : profile, seg, o);
export type Side = 1 | -1;
/** A wall of the passage, seen from inside: x along it with 0 at z, y up, and z out from its face. */
export const face = (side: Side, z: number, x = HALF) => new THREE.Matrix4().makeRotationY(-side * Math.PI / 2).setPosition(side * x, 0, z);
/** Something flat across the corridor whose front looks back at the pod bay (1) or on to the atrium (-1). */
export const across = (z: number, way: Side = 1) => new THREE.Matrix4().makeRotationY(way > 0 ? 0 : Math.PI).setPosition(0, 0, z);
export const bay = (b: LevelBuilder, side: Side, z0: number, z1: number, h: number, o: BayOptions = {}) =>
  vaultBay(Math.abs(z1 - z0), h, { ...CLINIC_WALL, cornice: 'pearlCool', rise: 0, inlay: null, seed: z0 * 7 + side, ...o }).place(b, face(side, (z0 + z1) / 2));
export const post = (b: LevelBuilder, side: Side, z: number, h: number, width = 0.16, depth = 0.1) => vaultRib([[0, 0], [0, h]], { width, depth, splices: [] }).place(b, face(side, z));
/** An arch over the corridor along a roof line. */
export function hoop(b: LevelBuilder, z: number, roof: (x: number) => number, y0: number, o: { width: number; depth: number; splices?: number[] }) {
  const n = 40, top = Array.from({ length: n + 1 }, (_, i): V2 => { const x = -Math.cos(i / n * Math.PI) * HALF; return [x + HALF, Math.max(y0, roof(x) + 0.012)]; });
  vaultRib(top, { socket: null, ...o }).place(b, [-HALF, 0, z], Math.PI / 2);
}
/** A sheet that follows a roof line between two z: `from`..`to` in x. */
export function vaultSheet(p: Part, paint: Paint, roof: (x: number) => number, from: number, to: number, z0: number, z1: number, lift: number, edge = 0.5) {
  const n = 16, xs = Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n), zs = [z0, z0 - 0.02, z0 - 0.08, (z0 + z1) / 2, z1 + 0.08, z1 + 0.02, z1];
  p.add(paint, bentSheet(zs.map((z) => xs.map((x): V3 => [x, roof(x) - lift, z])), [0, 0, (z0 + z1) / 2], (i) => i < 1 || i > 5 ? edge : i < 2 || i > 4 ? 0.85 : 1), { slide: [z0 * 1.7, from] });
}
/** The shelf at the top of a wall, with the ship's line of light in it. `side` 1 is the east wall; z0 is nearer the pod bay. */
export function cornice(b: LevelBuilder, side: Side, z0: number, z1: number, y0 = CORNICE) {
  const p = new Part(), D = 0.2, h = 0.3, ends = side > 0 ? [z0, z1] : [z1, z0];
  const sec: V2[] = [[0, 0], [0.1, 0], [0.13, 0.012], [D - 0.012, 0.06], [D, 0.08], [D, 0.108], [D - 0.012, 0.118], [D - 0.012, 0.172], [D, 0.182], [D, 0.2], [D - 0.03, 0.24], [0.06, h], [0, h]];
  p.add('pearl', molding(ends.map((z): V3 => [side * HALF, y0, z!]), [0, 1, 0], sec, { shade: sec.map((_, i) => i < 3 ? 0.8 : i === 6 ? 0.6 : 1) }), {});
  pulseLine(p, ends.map((z, i): V3 => [side * (HALF - D + 0.004), y0 + 0.145, z! + (i === (side > 0 ? 0 : 1) ? -0.03 : 0.03)]), [-side, 0, 0], { glow: [0.3, 0.14] });
  p.place(b, [0, 0, 0]);
}

/** A line with its corners cut twice over. */
const eased = (pts: V3[]): V3[] => { let q = pts; for (let k = 0; k < 2; k++) q = q.flatMap((a, i): V3[] => { const c = q[i + 1]; if (!c) return [a]; const m = (t: number): V3 => [0, 1, 2].map((e) => a[e]! + (c[e]! - a[e]!) * t) as V3; return i ? [m(0.25), m(0.75)] : [a, m(0.75)]; }); return q; };
export function buildWalk(b: LevelBuilder) {
  lobby(b); ring(b); walls(b); roof(b); alcove(b); lamps(b);
  for (const s of [-1, 1] as const) { cornice(b, s, -25.02, ARCH + 0.3); cornice(b, s, ARCH - 0.3, NEAR + 0.12); }
  crate(1.0, 1.0).place(b, [-1.95, 0, -32.2]); crate(0.9, 0.8).place(b, [1.95, 0, -31.8]);
  // The strap that held the two together, where it let go.
  const strap = new Part(), line: V3[] = eased([[-1.44, 0.72, -32.25], [-1.36, 0.5, -32.3], [-1.33, 0.12, -32.34], [-1.2, 0.02, -32.4], [-0.8, 0.012, -32.62], [-0.35, 0.012, -32.55], [-0.1, 0.012, -32.8]]);
  strap.add('chalk', molding(line, line.map(([, y]): V3 => y > 0.03 ? [1, 0.1, 0] : [0, 1, 0]), [[-0.025, 0], [0.025, 0], [0.025, 0.004], [-0.025, 0.004]]), {}).add('stainless', box(0.05, 0.022, 0.09, 0.006).rotateY(0.9).translate(-0.08, 0.016, -32.82), {});
  strap.place(b, [0, 0, 0]);
}

/** Dark, low and padded: you come out of the bay's nave into a room you could touch the roof of. */
function lobby(b: LevelBuilder) {
  for (const s of [-1, 1] as const) bay(b, s, -25.02, -27.12, CORNICE, { fill: 'quilt', plain: 'ink', cornice: 'plum' });
  const p = new Part();
  // Two pressed trays in the roof, a joint between them, and the shoulders over the cornice.
  for (const z of [-25.64, -26.7]) {
    p.add('plum', plate(rounded([[-1.72, -0.48], [1.72, -0.48], [1.72, 0.48], [-1.72, 0.48]], 0.2, 6), 0.05, { c: 0.02 }).rotateX(Math.PI / 2).translate(0, LOBBY - 0.05, z), { slide: true });
    for (const x of [-0.86, 0, 0.86]) p.add('steelDark', box(0.62, 0.012, 0.5, 0.004).translate(x, LOBBY - 0.056, z), { shade: 0.7 });
  }
  p.add('ink', plate([[-2.52, -1.3], [2.52, -1.3], [2.52, 1.3], [-2.52, 1.3]], 0.02, { c: 0 }).rotateX(Math.PI / 2).translate(0, LOBBY, -26.2), {});
  for (const s of [-1, 1]) p.add('pearlCool', box(0.34, 0.34, 2.3, 0.08).translate(s * 2.36, LOBBY - 0.14, -26.17), {});
  p.add('pearlCool', box(4.9, 0.1, 0.16, 0.03).translate(0, LOBBY - 0.04, -26.17), {});
  // What closes the wall round the door's frame.
  for (const s of [-1, 1]) p.add('ink', box(0.8, LOBBY, 0.05, 0.004).translate(s * 2.14, LOBBY / 2, -25.03), {});
  p.add('ink', box(5, 0.2, 0.05, 0.004).translate(0, LOBBY - 0.05, -25.03), {});
  p.place(b, [0, 0, 0]);
}

/** The decontamination arch: a deep pearl ring with nozzles in its throat, over a drain. It still mists on its cycle. */
function ring(b: LevelBuilder) {
  const p = new Part(), F: V3 = [0, 0, 1], X = 2.13, Y = 3.34, R = 0.78, D = 0.3;
  const loop = (g: number): V3[] => rounded([[-X - g, 0], [-X - g, Y + g], [X + g, Y + g], [X + g, 0]], [0, R + g, R + g, 0], 10).map(([x, y]): V3 => [x, y, 0]);
  p.add('plum', molding(loop(0), F, [[0.05, -D + 0.05], [0, -D + 0.09], [0, D - 0.09], [0.05, D - 0.05]], { caps: false }), {});
  for (const f of [1, -1]) {
    const q = new Part(), sec: V2[] = [[0.0, D - 0.1], [0, D - 0.05], [0.05, D], [0.2, D], [0.25, D - 0.05], [0.25, D - 0.14]];
    q.add('pearl', molding(loop(0), F, sec, { caps: false }), {});
    // The wall it is let into: up to the lobby's roof on one side, to the vault on the other.
    const top: V2[] = f > 0 ? [[HALF, LOBBY], [-HALF, LOBBY]] : Array.from({ length: 21 }, (_, i): V2 => { const x = HALF * Math.cos(i / 20 * Math.PI); return [x, walkRoof(x) + 0.02]; });
    q.add('pearlCool', plate([[-HALF, 0], ...loop(0.1).map(([x, y]): V2 => [x, y]), [HALF, 0], ...top], 0.02, { c: 0 }).translate(0, 0, D - 0.12), {});
    for (const s of [-1, 1]) { for (const y of [0.5, 1.2, 1.9, 2.6]) q.add('stainless', hexBolt(0.014).translate(s * (X + 0.125), y, D), {}); q.add('plum', box(0.26, 0.16, 0.03, 0.01).translate(s * (X + 0.13), 0.08, D + 0.01), {}); }
    p.merge(q, 0, 0, 0, f > 0 ? 0 : Math.PI);
  }
  // Nozzles, on two gold feeds that run round the throat.
  for (const z of [-0.12, 0.12]) goldLine(p, loop(-0.022).filter(([, y]) => y > 0.35).map(([x, y]): V3 => [x, y, z]).filter((_, i, a) => i === 0 || i === a.length - 1 || i % 2 === 1), 0.012, { joints: [] });
  const nozzle = (x: number, y: number, rz: number) => { for (const z of [-0.12, 0.12]) p.add('stainless', spun([[0.026, 0], [0.026, 0.03], [0.016, 0.042], [0.016, 0.06], [0, 0.06]], 12).rotateZ(rz).translate(x, y, z), {}); };
  for (const s of [-1, 1]) for (const y of [0.9, 1.45, 2.0]) nozzle(s * (X - 0.02), y, s * Math.PI / 2);
  for (const x of [-1.1, -0.55, 0.55, 1.1]) nozzle(x, Y - 0.02, Math.PI);
  // Its ready light is out: a dead white lens with a glimmer in it.
  p.add('steelDark', box(1.2, 0.03, 0.08, 0.008).translate(0, Y - 0.01, 0), {}); p.lens(evenly(box(1.1, 0.012, 0.045, 0.003).translate(0, Y - 0.03, 0)), 0xcfd6ff, 0.5);
  // The drain it stands over.
  p.add('deckPerf', box(3.9, 0.014, 1.1, 0.004, { open: ['-y'] }).translate(0, 0.006, 0), {}).add('stainless', molding([[-1.98, 0.004, -0.58], [-1.98, 0.004, 0.58], [1.98, 0.004, 0.58], [1.98, 0.004, -0.58]], [0, 1, 0], [[-0.03, 0], [-0.03, 0.01], [0.03, 0.01], [0.03, 0]], { closed: true }), {});
  p.place(b, [0, 0, ARCH]);
}

function walls(b: LevelBuilder) {
  // West: the bench in its niche, the muster locker behind a roller, panels.
  bay(b, -1, -27.72, -29.62, CORNICE, { fill: 'quilt', pad: 'inkPad', recess: 0.4, base0: 0.42 }); bench(1.9).place(b, face(-1, -28.67));
  post(b, -1, -29.7, CORNICE); roller(1.26).place(b, face(-1, -30.41)); post(b, -1, -31.12, CORNICE);
  bay(b, -1, -31.2, NEAR + 0.28, CORNICE); rail(1.36).place(b, face(-1, -32.06));
  // East: panels and the rail, the security locker's arch, three closed lockers.
  bay(b, 1, -27.72, -28.92, CORNICE); rail(0.96).place(b, face(1, -28.32)); post(b, 1, -31.08, CORNICE); post(b, 1, -28.94, CORNICE, 0.1);
  bay(b, 1, -31.16, NEAR + 0.28, CORNICE, { fill: 'plain', plain: 'ink' }); lockers(3, 1.62).place(b, face(1, -32.0));
}
/** A seat you'd wait on with a blanket round you: cream vinyl on a plum chest, all of it behind the wall's face. */
function bench(w: number): Part {
  const p = new Part(), W = w - 0.1, n = 2, step = W / n, D = 0.36, z = -0.2;
  p.add('plum', box(W, 0.4, D, 0.02, { open: ['-z', '-y'] }).translate(0, 0.2, z), {}).add('pearlCool', box(W + 0.02, 0.035, D + 0.02, 0.01).translate(0, 0.415, z), {});
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + (i + 0.5) * step;
    p.add('creamPad', box(step - 0.012, 0.11, D, 0.045).translate(x, 0.487, z), { slide: true });
    p.add('creamPad', box(step - 0.012, 0.36, 0.085, 0.04).rotateX(-0.06).translate(x, 0.79, -0.345), { slide: true });
    p.add('plum', plate(rounded([[-step / 2 + 0.04, 0.06], [step / 2 - 0.04, 0.06], [step / 2 - 0.04, 0.35], [-step / 2 + 0.04, 0.35]], 0.03, 3), 0.012, { c: 0.005 }).translate(x, 0, z + D / 2 + 0.012), { shade: 1.12 });
    p.add('stainless', box(0.09, 0.016, 0.012, 0.004).translate(x, 0.31, z + D / 2 + 0.016), {});
  }
  // A slot of standby light at the niche's head.
  p.add('steelDark', box(W - 0.3, 0.04, 0.08, 0.01).translate(0, CORNICE - 0.35, -0.3), {}); p.lens(box(W - 0.4, 0.012, 0.045, 0.003).translate(0, CORNICE - 0.372, -0.3), WARM, 1.6); p.wash(WARM, 0.045, W, 2.2, 0, 1.95, -0.3);
  // A folded blanket nobody came back for.
  p.add('linen', box(0.36, 0.05, 0.26, 0.022).translate(-W / 2 + 0.3, 0.566, z), {}).add('curtain', box(0.37, 0.04, 0.27, 0.018).translate(-W / 2 + 0.3, 0.61, z), {}).add('linen', box(0.35, 0.03, 0.25, 0.014).translate(-W / 2 + 0.3, 0.643, z), {});
  return p;
}
/** The rail along the walk: padded where a hand goes, on cast brackets. It stands no more than 14 cm off the wall. */
function rail(w: number): Part {
  const p = new Part(), y = 0.98, z = 0.1, r = 0.036, a = -w / 2, c = w / 2;
  p.add('creamPad', tube([[a + 0.09, y, z], [c - 0.09, y, z]], r, 18, { swap: true, caps: true }), {});
  for (const [e, s] of [[a, 1], [c, -1]] as const) p.add('stainless', tube([[e, y, 0.03], [e + s * 0.012, y, 0.07], [e + s * 0.04, y, z - 0.004], [e + s * 0.1, y, z]], r * 0.8, 14, { swap: true }), {}).add('pearlCool', spun([[0.05, 0], [0.05, 0.012], [0.03, 0.02], [0, 0.02]], 18).rotateX(Math.PI / 2).translate(e, y, 0.03), {});
  const n = Math.max(1, Math.round(w / 0.7));
  for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * w / n; p.add('pearlCool', tube([[x, y - 0.16, 0.03], [x, y - 0.12, 0.07], [x, y - 0.03, z]], 0.014, 10), {}).add('pearlCool', box(0.05, 0.12, 0.02, 0.008).translate(x, y - 0.17, 0.036), {}).add('plum', spun([[r + 0.006, -0.018], [r + 0.006, 0.018]], 16).rotateZ(Math.PI / 2).translate(x, y, z), {}); }
  return p;
}
/** A closed roller in a rounded frame: rippled slats, a lifting bar, and the plate its sign has always hung on. */
function roller(w: number): Part {
  const p = new Part(), y0 = 0.1, y1 = 2.98, a = w / 2 - 0.11, n = 38, h = (y1 - y0) / n, ripple: V2[] = [[y0, -0.06]];
  for (let i = 0; i < n; i++) { const y = y0 + i * h; ripple.push([y + h * 0.04, -0.03], [y + h * 0.3, -0.008], [y + h * 0.62, -0.006], [y + h * 0.95, -0.026]); }
  ripple.push([y1, -0.06]);
  // (barX wants [z, y])
  p.add('pearlCool', barX(ripple.map(([y, z]): V2 => [z, y]).reverse(), 2 * a).translate(-a, 0, 0), {});
  p.add('black', box(w, y1, 0.02, 0.001).translate(0, y1 / 2, -0.08), {});
  const loop = rounded([[-a, 0.0], [-a, y1], [a, y1], [a, 0.0]], [0, 0.16, 0.16, 0], 7).map(([x, y]): V3 => [x, y, 0]);
  p.add('pearl', molding(loop, [0, 0, 1], [[-0.012, -0.08], [-0.012, 0.03], [0.01, 0.05], [0.09, 0.05], [0.11, 0.03], [0.11, -0.02]], { caps: false }), {});
  for (const s of [-1, 1]) p.add('pearl', plate([[0, 0], [0.24, 0], [0.24, 0.24], [0, 0.24]], 0.02, { c: 0 }).translate(s > 0 ? a - 0.1 : -a - 0.14, y1 - 0.1, 0.0), {});
  p.add('pearl', box(w, CORNICE - y1 - 0.08, 0.04, 0.004).translate(0, (CORNICE + y1 + 0.1) / 2, 0.01), {});
  p.add('plum', box(2 * a, 0.12, 0.03, 0.008).translate(0, 0.07, -0.002), {}).add('stainless', tube([[-0.2, 0.2, -0.01], [-0.2, 0.2, 0.05], [0.2, 0.2, 0.05], [0.2, 0.2, -0.01]], 0.011, 10, { swap: true }), {});
  // Behind the sign: a plum plate on four studs, flush with the back of its frame.
  p.add('plum', plate(rounded([[-0.56, -0.31], [0.56, -0.31], [0.56, 0.31], [-0.56, 0.31]], 0.05, 4), 0.02, { c: 0.006 }).translate(-0.01, 2.4, 0.017), {});
  return p;
}
/** Tall doors with cup handles, louvred at the foot. */
export function lockers(n: number, w: number, paint: Paint = 'pearl', H = 2.72): Part {
  const p = new Part(), step = w / n;
  p.add('plum', plate(rounded([[-w / 2 - 0.05, 0.22], [w / 2 + 0.05, 0.22], [w / 2 + 0.05, H + 0.05], [-w / 2 - 0.05, H + 0.05]], 0.12, 5), 0.03, { c: 0.01 }).translate(0, 0, 0.066), {});
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * step, a = step / 2 - 0.007, s = i % 2 ? -1 : 1, px = x + s * (a - 0.09);
    p.add(hash(i, w) < 0.3 && paint === 'pearl' ? 'pearlWarm' : paint, plate(rounded([[x - a, 0.27], [x + a, 0.27], [x + a, H], [x - a, H]], 0.055, 5), 0.028, { c: 0.01 }).translate(0, 0, 0.096), { slide: true });
    p.add('stainless', plate(rounded([[-0.03, -0.09], [0.03, -0.09], [0.03, 0.09], [-0.03, 0.09]], 0.028, 5), 0.01, { c: 0.004 }).translate(px, 1.35, 0.104), {}).add('steelDark', plate(rounded([[-0.018, -0.074], [0.018, -0.074], [0.018, 0.06], [-0.018, 0.06]], 0.016, 4), 0.004, { c: 0 }).translate(px, 1.35, 0.1055), { shade: 0.5 });
    for (let k = 0; k < 5; k++) p.add('steelDark', box(a * 1.1, 0.012, 0.006, 0.002).translate(x, 0.42 + k * 0.036, 0.097), { shade: 0.6 });
    for (let k = 0; k < 3; k++) p.add('steelDark', box(a * 0.8, 0.012, 0.006, 0.002).translate(x, H - 0.22 + k * 0.036, 0.097), { shade: 0.6 });
  }
  return p;
}
/** An equipment case: plum sheet in aluminium edging, two latches, a drop handle, corners that have hit things. */
function crate(w: number, h: number): Part {
  const p = new Part(), a = w / 2;
  p.add('plum', box(w - 0.05, h - 0.05, w - 0.05, 0.02).translate(0, h / 2, 0), { slide: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('aluminium', box(0.055, h - 0.02, 0.055, 0.014).translate(sx * (a - 0.022), h / 2, sz * (a - 0.022)), {});
  for (const y of [0.035, h * 0.72, h - 0.028]) for (const s of [-1, 1]) p.add('aluminium', box(w - 0.02, 0.05, 0.045, 0.012).translate(0, y, s * (a - 0.018)), {}).add('aluminium', box(0.045, 0.05, w - 0.02, 0.012).translate(s * (a - 0.018), y, 0), {});
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.05, h - 0.045]) p.add('steelDark', box(0.1, 0.1, 0.1, 0.03).translate(sx * (a - 0.035), y, sz * (a - 0.035)), {});
  for (const s of [-1, 1]) {
    for (const x of [-w * 0.27, w * 0.27]) p.add('stainless', box(0.08, 0.15, 0.024, 0.008).translate(x, h * 0.72, s * (a + 0.012)), {}).add('steelDark', box(0.05, 0.05, 0.02, 0.006).translate(x, h * 0.72 + 0.02, s * (a + 0.028)), {});
    p.add('rubber', tube([[-0.13, h * 0.5, s * a], [-0.12, h * 0.47, s * (a + 0.03)], [0.12, h * 0.47, s * (a + 0.03)], [0.13, h * 0.5, s * a]], 0.012, 8), {});
    for (const x of [-0.14, 0.14]) p.add('stainless', box(0.04, 0.06, 0.02, 0.005).translate(x, h * 0.5, s * (a - 0.012)), {});
  }
  for (const x of [-w * 0.24, w * 0.24]) p.add('plum', box(w * 0.4, 0.014, w * 0.8, 0.006).translate(x, h - 0.018, 0), { shade: 1.12 });
  return p;
}

/** Pearl trays between arches, with the mains lying along both shoulders over a dark gap. */
function roof(b: LevelBuilder) {
  const p = new Part(), z0 = ARCH - 0.18, z1 = NEAR + 0.2, ribs = [-29.1, -30.62, -32.0];
  vaultSheet(p, 'ink', walkRoof, -HALF, HALF, z0, z1, 0, 1);
  const cuts = [z0, ...ribs, z1];
  for (let i = 1; i < cuts.length; i++) for (const [a, c] of [[-2.02, -0.56], [-0.55, 0.55], [0.56, 2.02]] as const) vaultSheet(p, hash(i, a) < 0.3 ? 'pearlWarm' : 'pearl', walkRoof, a, c, cuts[i - 1]! - 0.09, cuts[i]! + 0.09, 0.045);
  // A stringer either side of the middle, screwed through.
  for (const s of [-1, 1]) { p.add('pearlCool', box(0.05, 0.03, z0 - z1, 0.008).rotateZ(-s * 0.04).translate(s * 0.555, walkRoof(0.555) - 0.055, (z0 + z1) / 2), {}); for (let z = z0 - 0.3; z > z1; z -= 0.42) p.add('stainless', hexBolt(0.009).rotateX(Math.PI / 2).translate(s * 0.555, walkRoof(0.555) - 0.07, z), {}); }
  for (const s of [-1, 1]) {
    coolantMain(p, [[s * 2.06, 3.77, z0], [s * 2.06, 3.77, z1 - 0.3]], 0.135, { brackets: [0.9, 3.6], bellows: [s > 0 ? 2.5 : 4.4], every: 1.6 });
    goldLine(p, [[s * 2.3, 3.62, z0], [s * 2.3, 3.62, z1 - 0.3]], 0.02, { every: 2.7 });
  }
  p.place(b, [0, 0, 0]);
  for (const z of ribs) hoop(b, z, walkRoof, CORNICE + 0.28, { width: 0.22, depth: 0.13, splices: [1.3, 4.5] });
}

/** A lamp like a tulip hung upside down. `open` 0..1. */
function petals(p: Part, open: number, at: V3) {
  const q = new Part(), n = 7, L = 0.5;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, wide = Math.PI / n * 1.12, rows: V3[][] = [], R = (t: number) => 0.036 + (0.1 + open * 0.07) * Math.sin(Math.PI * Math.min(1, t * (0.93 - open * 0.42))) ** 0.8 + (i % 2) * 0.006;
    for (let j = 0; j <= 10; j++) { const t = j / 10, w = wide * Math.sin(Math.PI * (0.16 + 0.84 * t)) ** 0.62 + 0.02; rows.push([-1, -0.6, 0, 0.6, 1].map((k): V3 => { const r = R(t) * (1 + 0.05 * (1 - k * k)); return [Math.cos(a + k * w) * r, -t * L, Math.sin(a + k * w) * r]; })); }
    const tone = (j: number, k: number) => (k === 0 || k === 4 ? 0.62 : 1) * (0.86 + 0.14 * j / 10);
    q.add('pearlWarm', bentSheet(rows, [Math.cos(a) * 3, -L / 2, Math.sin(a) * 3], tone), {});
    if (open) q.add('pearlWarm', bentSheet(rows.map((r) => r.map(([x, y, z]): V3 => [x * 0.97, y, z * 0.97])), [0, -L / 2, 0], () => 1.2), {});
  }
  q.add('gold', spun([[0, 0.05], [0.02, 0.05], [0.045, 0.02], [0.05, -0.015], [0.04, -0.03]], 20), {}).add('pearlCool', tube([[0, 0.03, 0], [0, (walkRoof(0) - at[1]) / 1.3 - 0.05, 0]], 0.014, 10, { swap: true }), {}).add('plum', spun([[0.075, 0], [0.075, -0.02], [0.05, -0.045], [0.014, -0.05]], 22).translate(0, (walkRoof(0) - at[1]) / 1.3 - 0.045, 0), {});
  if (open) { q.lens(spun([[0, -0.36], [0.035, -0.35], [0.058, -0.3], [0.055, -0.2], [0.03, -0.12], [0, -0.1]], 16), WARM, 4); glint(q, [-0.05, -0.3, 0], [0.05, -0.3, 0], WARM, 9); }
  else q.lens(spun([[0, -L - 0.012], [0.012, -L], [0, -L + 0.02]], 8), WARM, 0.9);
  p.mergeAt(q, new THREE.Matrix4().makeScale(1.3, 1.3, 1.3).setPosition(...at));
}
function lamps(b: LevelBuilder) {
  const p = new Part();
  petals(p, 0, [0, 4.16, -28.4]); petals(p, 0, [0, 4.1, -29.86]); petals(p, 1, [PILOT[0], 4.1, PILOT[2]]); petals(p, 0, [0, 4.1, -32.6]);
  p.place(b, [0, 0, 0]);
}

/** The open security locker: a plum-lined arch, cream doors, and one amber bar over the Pulse Repeater. */
function alcove(b: LevelBuilder) {
  const p = new Part(), W = 0.8, H = 2.4, F: V3 = [0, 0, 1], loop = (g: number): V3[] => rounded([[-W - g, 0], [-W - g, H + g], [W + g, H + g], [W + g, 0]], [0, 0.26 + g, 0.26 + g, 0], 8).map(([x, y]): V3 => [x, y, 0]);
  p.add('plum', molding(loop(0), F, [[0, -1.02], [0, 0.02], [0.03, 0.05], [0.03, -1.02]], { caps: false }), {});
  p.add('pearl', molding(loop(0.03), F, [[0, -0.05], [0, 0.05], [0.03, 0.08], [0.14, 0.08], [0.17, 0.05], [0.17, 0]], { caps: false }), {});
  // The wall round it: a sheet to the cornice, cut to the arch.
  p.add('pearl', plate([[-0.94, 0], ...loop(0.12).map(([x, y]): V2 => [x, y]), [1.0, 0], [1.0, CORNICE], [-0.94, CORNICE]], 0.03, { c: 0.004 }).translate(0, 0, 0.034), { slide: true });
  for (const s of [-1, 1]) for (const y of [0.4, 1.1, 1.8]) p.add('stainless', hexBolt(0.012).translate(s * (W + 0.115), y, 0.08), {});
  p.add('stainless', box(1.6, 0.02, 1.0, 0.004, { open: ['-y'] }).translate(0, -0.004, -0.52), { slide: true });
  // Cream doors down the reveal, so that the arch shows what it is from the far end of the walk.
  for (const s of [-1, 1]) for (const z of [-0.29, -0.76]) p.add('creamPad', plate(rounded([[-0.215, 0.12], [0.215, 0.12], [0.215, 1.98], [-0.215, 1.98]], 0.045, 4), 0.02, { c: 0.008 }).rotateY(-s * Math.PI / 2).translate(s * (W - 0.022), 0, z), { slide: true }).add('steelDark', box(0.008, 0.13, 0.03, 0.003).translate(s * (W - 0.024), 1.16, z + 0.14), {});
  // Inside. (Deeper into the wall is -z; the room is 2 m by 1.2.)
  const q = new Part(), back = -2.2;
  q.add('plum', box(2, 2.6, 0.04, 0.002).translate(0, 1.3, back - 0.02), {}).add('plum', box(2, 0.04, 1.2, 0.002).translate(0, 2.62, back + 0.6), {});
  for (const s of [-1, 1]) q.add('plum', box(0.04, 2.6, 1.2, 0.002).translate(s * 1.02, 1.3, back + 0.6), {}).add('plum', box(0.24, 2.6, 0.04, 0.002).translate(s * 0.92, 1.3, -1.02), {});
  q.add('plum', box(1.7, 0.24, 0.04, 0.002).translate(0, 2.5, -1.02), {});
  q.add('rubberGrey', box(2, 0.02, 1.2, 0.002, { open: ['-y'] }).translate(0, -0.006, back + 0.6), {});
  // Its cabinet, where the shelf has always stood, and the lockers over it.
  q.add('pearlCool', box(1.6, 0.82, 0.78, 0.02).translate(0, 0.41, back + 0.39), {}).add('stainless', box(1.62, 0.05, 0.82, 0.012).translate(0, 0.875, back + 0.4), { slide: true });
  for (let i = 0; i < 4; i++) q.add('creamPad', plate(rounded([[-0.185, 0.1], [0.185, 0.1], [0.185, 0.8], [-0.185, 0.8]], 0.035, 4), 0.02, { c: 0.008 }).translate(-0.6 + i * 0.4, 0, back + 0.795), { slide: true }).add('stainless', box(0.07, 0.016, 0.014, 0.004).translate(-0.6 + i * 0.4, 0.68, back + 0.803), {});
  // A padded back with a cut-out the gun was lifted from, and two charging posts.
  q.add('inkPad', plate(rounded([[-0.86, 1.02], [0.86, 1.02], [0.86, 2.12], [-0.86, 2.12]], 0.1, 5), 0.05, { c: 0.02 }).translate(0, 0, back + 0.05), {});
  for (const s of [-1, 1]) { q.add('steelDark', box(0.07, 0.34, 0.12, 0.012).translate(s * 0.34, 1.07, back + 0.3), {}).add('rubber', box(0.09, 0.05, 0.14, 0.016).translate(s * 0.34, 1.25, back + 0.3), {}); q.add('creamPad', plate(rounded([[-0.3, 0.12], [0.3, 0.12], [0.3, 2.3], [-0.3, 2.3]], 0.05, 4), 0.026, { c: 0.01 }).rotateY(-s * Math.PI / 2).translate(s * 0.99, 0, back + 0.86), { slide: true }).add('stainless', box(0.014, 0.12, 0.02, 0.004).translate(s * 0.965, 1.25, back + 1.06), {}); }
  q.add('steelDark', box(1.2, 0.06, 0.12, 0.016).translate(0, 2.3, back + 0.1), {}); q.lens(evenly(box(1.1, 0.014, 0.07, 0.003).translate(0, 2.264, back + 0.11)), AMBER, 4.2);
  q.wash(AMBER, 0.42, 1.7, 1.5, 0, 1.6, back + 0.075); glint(q, [-0.5, 2.26, back + 0.11], [0.5, 2.26, back + 0.11], AMBER, 14);
  p.merge(q); p.place(b, face(1, ALCOVE));
  b.lamp([4.35, 2.1, ALCOVE], AMBER, 7, 2.6);
}
