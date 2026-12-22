// Where the count is kept. Twice along the lane the silver stops and leaves a flat, cold wall with one screen on it.
// Nothing near it moves or shines: a shelf somebody could lean on, one warm lamp, and a bracket whose screen has gone.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { ALCOVES, DRUM } from './gallery-lane';
import { GALLERY_FLOOR as Y, GALLERY_ROOF, GALLERY_SCREENS } from './gallery-layout';
import { roundRect } from './kit/access';
import { AMBER, JADE, bulkhead, lowLamp } from './kit/fixtures';
import { fringe, rime } from './kit/ice';
import { controlBox, nameplate } from './kit/machines';
import { hash, pick, Part, type Paint } from './kit/paint';
import { hexBolt, panel, screw } from './kit/panels';
import { band, flange, pipe } from './kit/pipes';
import { barX, box, Faces, plate, tube, turn, type G, type Vert } from './kit/shape';
import { onSurface } from './kit/surface';

/** The glass stands this far off the drum's wall face, and this high. */
const GLASS = 0.072, MID = GALLERY_SCREENS[0]!.pos[1] - Y, W = 2.24, H = 1.42;

/** Ice ferns on glass, drawn as they grow: stems from a corner, barbs off them at sixty degrees, each a flat sliver. */
function ferns(sx: number, sy: number, reach: number): G {
  const out = new Faces(), z = GLASS + 0.0035, cx = sx * (W / 2 - 0.028), cy = MID + sy * (H / 2 - 0.028);
  const sliver = (x: number, y: number, a: number, l: number, w: number) => {
    const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): Vert => ({ p: [x + c * u - s * v, y + s * u + c * v, z], n: [0, 0, 1], uv: [u * 3, v * 3], shade: 1 });
    out.tri(at(0, -w / 2), at(l, 0), at(0, w / 2));
  };
  const barbs = (x: number, y: number, a: number, l: number, depth: number, k: number) => {
    sliver(x, y, a, l, depth ? 0.0032 : 0.006);
    if (depth > 1) return;
    for (let i = 1; i < (depth ? 7 : 15); i++) { const t = i / (depth ? 7 : 15); for (const s of [-1, 1]) if (hash(k, i, s, depth) > 0.14) barbs(x + Math.cos(a) * l * t, y + Math.sin(a) * l * t, a + s * Math.PI / 3, l * (1 - t * 0.8) * pick(0.2, 0.42, k, i, s) * (depth ? 0.8 : 1), depth + 1, k * 3 + i); }
  };
  const inward = Math.atan2(-sy, -sx);
  for (let k = 0; k < 6; k++) { const off = (k / 5 - 0.5) * 1.75, along = Math.abs(off) * 0.24; barbs(cx - sx * (off < 0 ? along : 0), cy - sy * (off > 0 ? along : 0), inward + off * 0.62 + pick(-0.12, 0.12, k, sx, sy), reach * pick(0.55, 1, k, sx, sy), 0, k + sx * 7 + sy * 31 + 60); }
  return out.build();
}

/** The instrument case: a stainless bezel round the glass, its rubber, a drip hood, and the plate that says what it counts. */
function instrument(p: Part) {
  const outer = roundRect(W + 0.24, H + 0.24, 0.09, 6), inner = roundRect(W - 0.015, H - 0.015, 0.045, 5);
  p.add('charcoal', box(W + 0.2, H + 0.2, 0.05, 0.004, { open: ['-z', '+z'] }).translate(0, MID, 0.045), {});
  p.add('stainless', plate(outer, 0.055, { holes: [inner], c: 0.012 }).translate(0, MID, GLASS + 0.052), { slide: true, frost: 0.16 });
  p.add('castDark', plate(roundRect(W + 0.4, H + 0.4, 0.13, 6), 0.05, { holes: [roundRect(W + 0.2, H + 0.2, 0.08, 6)], c: 0.012 }).translate(0, MID, 0.075), { slide: true, frost: 0.3 });
  p.add('rubber', plate(roundRect(W - 0.004, H - 0.004, 0.05, 5), 0.02, { holes: [roundRect(W - 0.05, H - 0.05, 0.04, 5)], c: 0.004 }).translate(0, MID, GLASS + 0.024), {});
  for (const x of [-1, -0.5, 0, 0.5, 1]) for (const y of [-1, 1]) p.add('stainless', hexBolt(0.0125).translate(x * (W / 2 + 0.03), MID + y * (H / 2 + 0.058), GLASS + 0.052), { shade: 0.8 });
  for (const y of [-0.34, 0.34]) for (const x of [-1, 1]) p.add('stainless', hexBolt(0.0125).translate(x * (W / 2 + 0.058), MID + y * H, GLASS + 0.052), { shade: 0.8 });
  // Frost has started in from the corners. It stops well short of the figures.
  for (const [x, y, n] of [[-1, -1, 0.3], [1, -1, 0.24], [-1, 1, 0.2], [1, 1, 0.34]] as const) p.add('frost', ferns(x, y, n), { frost: 1 });
  const top = MID + H / 2 + 0.12;
  p.add('aluminiumDark', barX([[0, top + 0.1], [0.2, top + 0.045], [0.2, top + 0.03], [0, top + 0.078]], W + 0.44, { bevel: 0.003 }).translate(-(W + 0.44) / 2, 0, 0), { slide: true, frost: 0.62 });
  rime(p, [-W / 2 - 0.16, top + 0.075, 0.12], [W / 2 + 0.16, top + 0.075, 0.12], { r: 0.03, seed: 5, cover: 0.92, needles: 12 });
  fringe(p, [-W / 2 - 0.1, MID - H / 2 - 0.12, 0.1], [W / 2 + 0.1, MID - H / 2 - 0.12, 0.1], { max: 0.15, cover: 0.5, density: 8, seed: 7 });
  p.merge(nameplate('RESIDENT COUNT', ['HALCYON STATION'], 0.34, 0.075), 0, MID - H / 2 - 0.205, 0.072);
}

/** A steel ledge at elbow height, and what someone left on it. */
function shelf(p: Part, mug: boolean) {
  const y = 0.6, w = 2.3, d = 0.3, z = 0.07;
  p.add('stainless', barX([[0, y - 0.03], [0.02, y - 0.012], [d - 0.014, y - 0.012], [d - 0.014, y - 0.034], [d, y - 0.034], [d, y], [0.02, y], [0.012, y + 0.05], [0, y + 0.05]], w, { bevel: 0.003 }).translate(-w / 2, 0, z), { slide: true, frost: 0.4 });
  for (const x of [-0.92, 0.92]) {
    p.add('aluminiumDark', plate([[0, 0], [0.035, 0], [d - 0.06, 0.22], [d - 0.06, 0.25], [0, 0.25]], 0.03, { back: true, c: 0.004 }).rotateY(-Math.PI / 2).translate(x + 0.015, y - 0.265, z), { slide: true, frost: 0.35 });
    p.add('castGrey', box(0.09, 0.44, 0.022, 0.006, { open: ['-z'] }).translate(x, y - 0.1, z + 0.005), { frost: 0.35 });
    for (const t of [-0.27, 0.07]) p.add('stainless', hexBolt(0.012).translate(x, y + t, z + 0.016), {});
  }
  rime(p, [-w / 2 + 0.03, y + 0.002, z + d - 0.02], [w / 2 - 0.03, y + 0.002, z + d - 0.02], { r: 0.022, seed: mug ? 9 : 14, cover: 0.75, needles: 8 });
  fringe(p, [-w / 2 + 0.05, y - 0.034, z + d - 0.007], [w / 2 - 0.05, y - 0.034, z + d - 0.007], { max: 0.17, cover: 0.5, density: 8, seed: 11 });
  if (!mug) return;
  // An enamel mug, full, and frozen that way.
  const q = new Part();
  q.add('white', turn([[0, 0], [0.036, 0], [0.041, 0.006], [0.043, 0.08], [0.0445, 0.083], [0.0415, 0.085], [0.04, 0.08], [0.039, 0.066], [0, 0.066]], 22), { frost: 0.12 });
  q.add('charcoal', turn([[0.0432, 0.079], [0.0452, 0.082], [0.0436, 0.0856], [0.0412, 0.084]], 22), {});
  q.ice(turn([[0.039, 0.067], [0.03, 0.07], [0, 0.0715]], 18, { soft: true }), 0.9);
  q.add('white', tube([[0.041, 0.066, 0], [0.066, 0.068, 0], [0.074, 0.05, 0], [0.068, 0.026, 0], [0.041, 0.02, 0]], 0.0052, 8), {});
  p.merge(q, 0.78, y, z + 0.16, 0.7);
}

function flatWall(p: Part, x0: number, x1: number, seed: number) {
  // Low plinth with its breathing grilles, then tall quiet panels; the one behind the screen is unbroken.
  p.add('rubber', barX([[0, 0], [0.105, 0], [0.095, 0.05], [0.08, 0.1], [0, 0.1]], x1 - x0, { caps: false }).translate(x0, 0, 0), { slide: true, frost: 0.4 });
  const low = [x0, x0 + 1.05, -0.95, 0.35, 1.45, x1].filter((x, i, all) => !i || x - all[i - 1]! > 0.3);
  for (let i = 0; i + 1 < low.length; i++) panel(p, i % 2 ? 'perf' : 'plain', low[i]!, low[i + 1]!, 0.1, 0.3, 0.02, { paint: i % 2 ? 'aluminiumDark' : 'sageGrey', metal: 'aluminiumDark', seed: seed + i, frost: pick(0.2, 0.4, seed, i) });
  p.add('aluminiumDark', barX([[0, 0.3], [0.085, 0.3], [0.092, 0.32], [0.085, 0.35], [0, 0.355]], x1 - x0, { caps: false }).translate(x0, 0, 0), { slide: true, frost: 0.55 });
  rime(p, [x0 + 0.05, 0.35, 0.07], [x1 - 0.05, 0.35, 0.07], { r: 0.022, seed, cover: 0.7, needles: 7 });
  const cols = [x0, -1.42, 1.42, x1];
  for (let i = 0; i < 3; i++) for (const [a, c] of [[0.37, 2.62], [2.62, 4.14]] as const) {
    const paint: Paint = i === 1 ? 'sageDark' : hash(seed, i, a) < 0.5 ? 'sageGrey' : 'sageDark';
    panel(p, 'plain', cols[i]!, cols[i + 1]!, a, c, 0.022, { paint, metal: 'stainless', seed: seed + i * 3 + a, frost: i === 1 ? 0.26 : 0.34 });
  }
}

/** The one riser that feeds the warm side of the drum, its sight glass, and the little box that watched it. */
function riser(p: Part, s: 1 | -1) {
  const x = -s * 1.93, z = 0.2, top = GALLERY_ROOF - Y - 0.72, far = s * 2.36;
  const line = pipe(p, [[x, 0.02, z], [x, top, z], [far, top, z]], 0.085, { paint: 'pvcTeal', joint: 'castGrey', at: [0.42, 2.35, 3.9, 5.6], lite: true, frost: 0.34, ice: 0.2, seed: s + 3 });
  for (const t of [0.95, 2.2]) band(p, line.station(t), 0.088, 0.05, 'stainless', 0.1);
  flange(p, { at: [x, 0.05, z], dir: [0, 1, 0] }, 0.085, { paint: 'castGrey', frost: 0.5, lite: true });
  // Level tube let into the riser's face.
  p.add('stainless', plate(roundRect(0.09, 0.78, 0.045, 6), 0.03, { holes: [roundRect(0.046, 0.72, 0.022, 5)], c: 0.006 }).translate(x, 1.6, z + 0.1), { frost: 0.2 });
  p.add('black', box(0.05, 0.73, 0.004, 0.001).translate(x, 1.6, z + 0.082), {});
  p.lens(plate(roundRect(0.04, 0.42, 0.019, 5), 0.005, { c: 0.001 }).translate(x, 1.45, z + 0.089), 0xb8ecd2, 0.9);
  for (let i = 0; i < 9; i++) p.add('white', box(i % 4 ? 0.014 : 0.024, 0.003, 0.002, 0.0005).translate(x + 0.034, 1.28 + i * 0.08, z + 0.1015), {});
  p.merge(controlBox(0.3, 0.42, 0.13, { paint: 'castSage', frost: 0.36, glands: 2, lead: 0.2 }), -s * 1.6, 1.74, 0.066);
  rime(p, [-s * 1.6 - 0.14, 1.955, 0.12], [-s * 1.6 + 0.14, 1.955, 0.12], { r: 0.022, seed: 3, cover: 0.95 });
  // Two copper lines from the box, over the screen, to the lamp.
  for (const k of [0, 1]) pipe(p, [[-s * (1.65 - k * 0.07), 1.95, 0.1], [-s * (1.65 - k * 0.07), 2.76 + k * 0.05, 0.1], [s * (1.56 + k * 0.05), 2.76 + k * 0.05, 0.1], [s * (1.56 + k * 0.05), 2.36, 0.1], [s * 1.72, 2.36, 0.1]], 0.012, { paint: 'copper', flange: 0, frost: 0.15, seg: 8 });
  for (const t of [-0.9, 0, 0.9]) p.add('galv', box(0.03, 0.13, 0.03, 0.004, { open: ['-z'] }).translate(t, 2.785, 0.1), { frost: 0.3 });
  p.merge(bulkhead({ color: AMBER, strength: 2.3, frost: 0.25, wash: [0.75, 0.3] }, 0.12), s * 1.82, 2.36, 0.066);
}

/** The twin of the case, gone: two rails and four holes. */
function empty(p: Part, s: 1 | -1) {
  for (const x of [1.5, 2.12]) {
    p.add('aluminiumDark', box(0.06, 0.62, 0.05, 0.006, { open: ['-z'] }).translate(s * x, 1.42, 0.088), { slide: true, frost: 0.36 });
    p.add('black', box(0.018, 0.5, 0.004, 0.001).translate(s * x, 1.42, 0.115), {});
    for (const y of [-0.27, 0.27]) p.add('stainless', screw(0.011).translate(s * x, 1.42 + y, 0.113), {});
  }
  p.add('galv', box(0.6, 0.04, 0.03, 0.005).translate(s * 1.81, 1.48, 0.12), { slide: true, frost: 0.4 });
}

export function galleryScreens(b: LevelBuilder) {
  GALLERY_SCREENS.forEach((screen, i) => {
    const s = DRUM.s(screen.pos[0], screen.pos[2]), m = onSurface(DRUM.face, s, 0, 0), [s0, s1] = ALCOVES[i]!;
    // Which way along the wall the part's x runs, and which side SPARK comes to.
    const x = new THREE.Vector3().setFromMatrixColumn(m, 0), at = DRUM.face.at(s + 0.5, 0, 0), run = Math.sign((at[0] - screen.pos[0]) * x.x + (at[2] - screen.pos[2]) * x.z) as 1 | -1;
    const spark = Math.sign((screen.spark[0] - screen.pos[0]) * x.x + (screen.spark[2] - screen.pos[2]) * x.z) as 1 | -1;
    const ends = [(s0 - s) * run, (s1 - s) * run].sort((a, c) => a - c) as [number, number], p = new Part();
    flatWall(p, ends[0], ends[1], 20 + i * 9);
    instrument(p); shelf(p, i === 0); riser(p, spark); empty(p, spark);
    p.merge(lowLamp(1.5, { color: JADE, strength: 1.6, frost: 0.3 }), 0, 0.53, 0.06); p.wash(JADE, 0.3, 2.3, 0.5, 0, 0.46, 0.075);
    p.lamp(0, 2.75, 2.1, 0xd9eee8, 15, 6.5);
    // Light that has nothing to do with the screen but lies where it would fall.
    p.wash(0xbfe6dc, 0.2, 3.1, 1.9, 0, 0.012, 0.95, 0, -Math.PI / 2);
    p.place(b, m);
  });
}
