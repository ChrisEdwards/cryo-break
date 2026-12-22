// The hard wall. The brine mains run in a rack let into the outer hull, behind the face you walk beside: two white with
// frost, a teal return to the sump and a drain below them, and above them power, signal and the thin lines that work the
// valves. Every line threads the frames and carries on into the next room; what hangs on them changes bay by bay.
import { FRAMES, OUTER } from './gallery-lane';
import { GALLERY_FLOOR, GALLERY_ROOF } from './gallery-layout';
import { JADE, growStrip, panelLight } from './kit/fixtures';
import { fringe, icicle, rime } from './kit/ice';
import { controlBox } from './kit/machines';
import { hash, pick, Part, type Paint } from './kit/paint';
import { hexBolt, panel, screw, stud } from './kit/panels';
import { band, gauge, handwheel, pipe, sightGlass, valve, wrapLabel, type Pipe } from './kit/pipes';
import { box, rod, tube, turn, type V2, type V3 } from './kit/shape';
import { bentPanel, followed, onSurface, slice, sweep } from './kit/surface';

const F = OUTER.face, L = OUTER.length;
/** The rack's back panels, behind the face. */
const BACK = -0.3;
/** Heights above the floor of what runs the length of the lane. */
const FEED = 2.36, MAIN = 1.3, DRAIN = 0.87, RETURN = 0.66, TRAY = 3.3, LEDGE = 0.47;
/** Where the lane opens into the bay: the low lines go into the floor there and come back beyond it. */
export const TANKS_FROM = 14, TANKS_TO = 20;
const s0 = FRAMES[TANKS_FROM]!.outer, s1 = FRAMES[TANKS_TO]!.outer;

type Kind = 'valve' | 'boxes' | 'riser' | 'gauges' | 'plain';
const DEAL: Kind[] = ['valve', 'boxes', 'plain', 'riser', 'boxes', 'gauges', 'valve', 'plain', 'boxes', 'riser'];
const SET: Partial<Record<number, Kind>> = { 7: 'valve', 8: 'boxes' };
const kindOf = (i: number): Kind => SET[i] ?? (i === 0 || i === FRAMES.length - 2 ? 'plain' : DEAL[(i * 7 + 2) % DEAL.length]!);

function backing(p: Part, i: number, a: number, c: number, low: boolean) {
  const f = slice(F, a, c), W = c - a;
  p.add('black', sweep(f, [[BACK - 0.02, low ? 0.4 : 0], [BACK - 0.02, 4.2]], 0, W, { closed: false }), { shade: 0.7 });
  const rows = [0.5, 1.72, 2.72, 4.06], cols = W > 3.6 ? 3 : W > 2.2 ? 2 : 1;
  for (let j = 0; j < 3; j++) for (let k = 0; k < cols; k++) {
    const s = hash(i, j, k, 31), lot: Paint = s < 0.6 ? 'coldSage' : s < 0.75 ? 'coldSage' : s < 0.92 ? 'coldSageDeep' : 'tealGrey', w = W / cols, h = rows[j + 1]! - rows[j]!, q = new Part();
    q.add(lot, box(w - 0.03, h - 0.02, 0.03, 0.008, { open: ['-z'], border: 0.2 }).translate(0, 0, 0.015), { shade: pick(0.76, 1, i, j, k), slide: [pick(0, 7, i, k), pick(0, 7, j, i)], frost: pick(0.05, 0.3, i, j, k, 4) });
    for (const x of [-1, 1]) for (const y of [-1, 1]) q.add('stainless', stud(0.012).translate(x * (w / 2 - 0.17), y * (h / 2 - 0.08), 0.03), {});
    p.mergeAt(q, onSurface(f, w * (k + 0.5), (rows[j]! + rows[j + 1]!) / 2, BACK));
  }
  // Channel posts between the frames, and the girts the brackets bolt to.
  for (let k = 0; k <= cols; k++) if (k || W < 1.6) p.mergeAt(new Part().add('galv', box(0.055, low ? 3.6 : 1.55, 0.09, 0.006, { open: ['-z', '+y', '-y'] }), { slide: true, frost: 0.38, shade: 0.78 }), onSurface(f, Math.min(W - 0.04, W * k / cols), low ? 2.3 : 3.25, BACK + 0.075));
  for (const y of [1.72, 2.72]) p.add('galvDark', sweep(f, [[BACK, y - 0.045], [BACK + 0.07, y - 0.045], [BACK + 0.07, y - 0.03], [BACK + 0.02, y - 0.02], [BACK + 0.02, y + 0.02], [BACK + 0.07, y + 0.03], [BACK + 0.07, y + 0.045], [BACK, y + 0.045]], 0, W, { bevel: 0.003, caps: false }), { slide: true, frost: 0.2 });
}

/** The foot of the rack: a sage kick box with a frosted panel in every bay, about a third of them still on standby. */
function foot(p: Part, i: number, a: number, c: number) {
  const f = slice(F, a, c), W = c - a, wide = Math.min(1.05, W * 0.42), mid = W * pick(0.42, 0.58, i, 8);
  p.add('galvDark', sweep(f, [[-0.1, 0], [0.105, 0], [0.105, 0.05], [0.085, 0.07], [-0.1, 0.07]], 0, W, { caps: false }), { slide: true, frost: 0.5 });
  const cuts = [0.02, mid - wide / 2 - 0.09, mid + wide / 2 + 0.09, W - 0.02];
  for (const k of [0, 2]) if (cuts[k + 1]! - cuts[k]! > 0.12) {
    p.add(hash(i, k) < 0.5 ? 'coldSage' : 'coldSage', bentPanel(f, cuts[k]!, cuts[k + 1]!, 0.07, LEDGE - 0.05, { lift: 0.085 }), { shade: pick(0.86, 1.06, i, k), slide: [pick(0, 7, i, k), 0], frost: pick(0.15, 0.4, i, k, 5) });
    for (const y of [0.13, LEDGE - 0.11]) for (const x of [cuts[k]! + 0.07, cuts[k + 1]! - 0.07]) p.add('stainless', screw(0.011).applyMatrix4(onSurface(f, x, y, 0.085)), {});
  }
  const on = i % 3 !== 1;
  p.add('coldSageDeep', bentPanel(f, cuts[1]!, cuts[2]!, 0.07, LEDGE - 0.05, { lift: 0.04 }), { shade: 0.8, frost: 0.25 });
  p.mergeAt(panelLight(wide, 0.23, { color: 0x7fd6a2, strength: on ? 1.7 : 0.16, housing: 'aluminiumDark', frost: 0.35 }), onSurface(f, mid, 0.255, 0.045));
  if (on) {
    // What it throws on the floor in front of it.
    const n = f.normal(mid, 0), at = f.at(mid, 0.006, 0.72);
    p.wash(JADE, 0.5, 2.5, 1.9, at[0], at[1], at[2], Math.atan2(n[0], n[2]), -Math.PI / 2);
  }
  const ledge: V2[] = [[BACK, LEDGE - 0.045], [0.115, LEDGE - 0.045], [0.125, LEDGE - 0.03], [0.125, LEDGE], [BACK, LEDGE + 0.012]];
  p.add('aluminiumDark', sweep(f, ledge, 0, W, { caps: false }), { slide: true, frost: 0.72 });
  rime(p, f.at(0.05, LEDGE + 0.004, 0.09), f.at(W - 0.05, LEDGE + 0.004, 0.09), { r: 0.034, seed: i * 1.3, cover: 0.85, needles: 6, step: 0.12 });
}

/** Tray, conduit and the two mains, unbroken from door to door; the low pair stops for the bay. */
function lines(p: Part, cast: Part) {
  const run = (from: number, to: number, t: number, lift: number, step = 0.65) => followed(F, from, to, t, lift, step);
  const mids = FRAMES.slice(0, -1).map((f, i) => (f.outer + FRAMES[i + 1]!.outer) / 2), here = (s: number) => FRAMES.findIndex((f, i) => s >= f.outer && s < (FRAMES[i + 1]?.outer ?? Infinity));
  const ends = (s: number, t: number, lift: number, dir: 1 | -1): V3[] => [F.at(s, t, lift), F.at(s + dir * 0.55, t, lift), F.at(s + dir * 0.55, 0, lift)];
  const label = (line: Pipe, off: number, text: string, r: number, every: number, color?: number) => { for (let s = every * 0.4; s < line.length - 0.5; s += every) { const k = Math.min(L - 0.1, off + s); wrapLabel(p, line.station(s), r, { kind: 'flow', text, w: Math.max(0.34, r * 3.6), h: Math.max(0.045, r * 0.6), color }, F.normal(k, 1)); } };
  // The feed keeps going behind the tanks: everything in the bay is fed off it.
  const feed = pipe(cast, run(0.02, L - 0.02, FEED, -0.14), 0.13, { paint: 'pvcWhite', curved: true, at: FRAMES.slice(1, -1).filter((_, i) => i % 2).map((f, i) => f.outer + (i % 2 ? 0.34 : -0.34)), lite: true, joint: 'castGrey', frost: 0.8, seg: 18, seed: 1 });
  label(feed, 0.02, 'BRINE FEED −28', 0.13, 9.5);
  for (const [a, c] of [[0.02, s0], [s1, L - 0.02]] as const) {
    const joints = mids.filter((s) => s > a && s < c && kindOf(here(s)) !== 'valve').map((s) => s - a + pick(-0.4, 0.4, s));
    pipe(cast, run(a, c, MAIN, -0.148), 0.148, { paint: 'pvcWhite', curved: true, at: joints, lite: true, joint: 'castGrey', frost: 0.72, seg: 20, seed: a + 3 });
    const back = pipe(p, run(a, c, RETURN, -0.02), 0.082, { paint: 'pvcTeal', curved: true, at: joints.map((s) => s + 0.7), lite: true, joint: 'castTeal', frost: 0.24, seg: 14, seed: a + 5 });
    label(back, a, 'RETURN TO SUMP', 0.082, 5.6);
    pipe(p, run(a, c, DRAIN, -0.1), 0.036, { paint: 'galv', curved: true, frost: 0.42, seg: 8, seed: a + 7 });
    // Where they leave the lane: down through the ledge to the sump.
    const dir = a > 1 ? -1 : 1, end = a > 1 ? a : c;
    pipe(p, ends(end, MAIN, -0.148, dir), 0.148, { paint: 'pvcWhite', flange: 0, frost: 0.72, seg: 20 });
    pipe(p, ends(end, RETURN, -0.02, dir), 0.082, { paint: 'pvcTeal', flange: 0, joint: 'castTeal', frost: 0.24, seg: 14 });
    pipe(p, ends(end, DRAIN, -0.1, dir), 0.036, { paint: 'galv', flange: 0, frost: 0.42, seg: 8 });
  }
  for (const [t, lift, r, paint] of [[2.02, -0.245, 0.016, 'copper'], [1.965, -0.245, 0.016, 'copper'], [2.6, -0.2, 0.024, 'galv'], [2.93, -0.235, 0.02, 'pvcGrey'], [2.985, -0.235, 0.02, 'verdigris']] as const)
    pipe(p, run(0.02, L - 0.02, t, lift, 0.8), r, { paint, curved: true, frost: 0.2, seg: 6, seed: t });
  // Cable tray on cantilevers off the frames, its front rail white.
  for (const l of [-0.27, 0.03]) p.add('galv', sweep(F, [[l - 0.008, TRAY], [l + 0.008, TRAY], [l + 0.008, TRAY + 0.085], [l - 0.008, TRAY + 0.085]], 0.02, L - 0.02, { bevel: 0.002 }), { slide: true, frost: 0.45 });
  for (let s = 0.15; s < L - 0.1; s += 0.36) { const c = F.at(s, TRAY + 0.012, -0.12), n = F.normal(s, 1); p.add('galv', box(0.03, 0.014, 0.3, 0.003, { open: ['+z', '-z', '+y'] }).rotateY(Math.atan2(n[0], n[2])).translate(...c), { frost: 0.4 }); }
  (['rubber', 'tubeOrange', 'rubber', 'tubeAmber', 'rubberGrey', 'rubber', 'tubeOrange', 'tubeGreen'] as const).forEach((paint, k) => {
    const pts = run(0.02, L - 0.02, TRAY + 0.035, -0.235 + k * 0.033, 0.7).map(([x, y, z], i): V3 => [x, y + 0.012 * hash(k, i) + (k % 3 === 1 ? 0.016 : 0), z]);
    p.add(paint, tube(pts, 0.0105 + 0.003 * (k % 2), 5, { swap: true }), { slide: true, frost: k % 3 ? 0.05 : 0.2 });
  });
}

/** What a frame carries: cantilevers for the tray and saddles for the pipes. */
function brackets(p: Part, i: number) {
  const s = FRAMES[i]!.outer, low = i <= TANKS_FROM || i >= TANKS_TO, hang = (g: Part, t: number, lift: number, off = 0) => p.mergeAt(g, onSurface(F, Math.min(L - 0.05, Math.max(0.05, s + off)), t, lift));
  const arm = new Part(); arm.add('galv', box(0.05, 0.05, 0.36, 0.005).translate(0, 0, -0.12), { slide: true, frost: 0.35 }); hang(arm, TRAY - 0.03, 0);
  if (!low) return;
  for (const off of [0.42, -0.42]) {
    if (s + off < 0.1 || s + off > L - 0.1 || (i === TANKS_FROM && off > 0) || (i === TANKS_TO && off < 0)) continue;
    // A cast stand under the two low lines, bolted to the ledge, its arms open to the lane.
    const q = new Part(), w = 0.08;
    q.add('castGrey', box(w, 0.46, 0.05, 0.008).translate(0, 0.23, -0.2), { slide: true, frost: 0.4 });
    q.add('castGrey', box(w * 0.8, 0.045, 0.24, 0.008).translate(0, RETURN - LEDGE - 0.1, -0.08), { slide: true, frost: 0.4 });
    q.add('castGrey', box(0.15, 0.025, 0.28, 0.005, { open: ['-y'] }).translate(0, 0.0125, -0.09), { frost: 0.6 });
    for (const x of [-1, 1]) q.add('stainless', hexBolt(0.011).rotateX(-Math.PI / 2).translate(x * 0.055, 0.025, 0.02), { frost: 0.3 });
    q.add('stainless', tube([[0, 0.1, 0.074], [0, RETURN - LEDGE + 0.05, 0.074], [0, RETURN - LEDGE + 0.09, 0.02], [0, RETURN - LEDGE + 0.09, -0.06], [0, RETURN - LEDGE + 0.03, -0.112]], 0.007, 6), { frost: 0.2 });
    hang(q, LEDGE, 0, off);
  }
}

const SIGNS = ['CV-31', 'CV-32', 'PT-07', 'FT-12', 'TT-19', 'CV-35', 'LT-02', 'PT-11'];
function fittings(p: Part, i: number, a: number, c: number) {
  const kind = kindOf(i), W = c - a, mid = (a + c) / 2, hang = (g: Part, s: number, t: number, lift: number) => p.mergeAt(g, onSurface(F, s, t, lift)), sign = SIGNS[i % SIGNS.length]!;
  const box1 = (s: number, t: number, w: number, h: number, d: number, paint: Paint, lamp?: number) => {
    const n = d + 0.24, q = new Part();
    // On two rails off the girts, so its door stands level with the frames.
    for (const y of [-1, 1]) q.add('galv', box(w * 0.7, 0.03, n - d, 0.003).translate(0, y * h * 0.36, (n - d) / 2), { frost: 0.3 });
    q.merge(controlBox(w, h, d, { paint, frost: 0.34, lamp, glands: 3, lead: 0.16, text: sign }), 0, 0, n - d);
    q.add('stainless', box(0.022, 0.09, 0.02, 0.005).translate(w / 2 - 0.05, 0, n + 0.008), {});
    for (const y of [-0.3, 0.3]) q.add('stainless', rod(0.009, 0.07, 8).translate(-w / 2 - 0.004, y * h - 0.035, n - 0.02), {});
    hang(q, s, t, BACK + 0.02);
    rime(p, F.at(s - w * 0.45, t + h / 2 + 0.005, -0.02), F.at(s + w * 0.45, t + h / 2 + 0.005, -0.02), { r: 0.026, seed: s, cover: 0.9, needles: 10 });
    fringe(p, F.at(s - w * 0.45, t - h / 2, 0.02), F.at(s + w * 0.45, t - h / 2, 0.02), { max: 0.16, seed: s, density: 9 });
  };
  switch (kind) {
    case 'valve': {
      // The main's own stop valve, wheel to the lane, and its bypass over it.
      const at = F.at(mid, MAIN, -0.148), n = F.normal(mid, 1), q = new Part(), d = F.at(mid + 0.05, MAIN, -0.13), e = F.at(mid - 0.05, MAIN, -0.13), dir: V3 = [(d[0] - e[0]) * 10, 0, (d[2] - e[2]) * 10], l = Math.hypot(...dir);
      valve(p, { at, dir: [dir[0] / l, 0, dir[2] / l] }, 0.148, { paint: 'castWhite', wheel: 'castTeal', size: 0.17, frost: 0.62, tag: sign });
      void n;
      // Side spindle and its big wheel, for whoever had to turn it by hand.
      q.add('castWhite', turn([[0.1, 0], [0.1, 0.04], [0.06, 0.06], [0.05, 0.14], [0.03, 0.15], [0, 0.15]], 18).rotateX(Math.PI / 2), { frost: 0.55 });
      q.add('stainless', rod(0.018, 0.12, 10).rotateX(Math.PI / 2).translate(0, 0, 0.14), {});
      q.merge(handwheel(0.21, 'castTeal', 0.34), 0, 0, 0.26);
      hang(q, mid + 0.02, MAIN, -0.02);
      fringe(p, F.at(mid - 0.3, MAIN - 0.16, -0.06), F.at(mid + 0.3, MAIN - 0.16, -0.06), { max: 0.3, seed: i, density: 14, cover: 0.9 });
      // A riser each side joins the main to the feed.
      for (const x of W > 2.6 ? [-0.78] : []) pipe(p, [F.at(mid + x, MAIN + 0.13, -0.13), F.at(mid + x, FEED - 0.12, -0.13)], 0.045, { paint: 'pvcWhite', flange: 0.5, lite: true, frost: 0.55, seg: 12 });
      if (W > 2.5) box1(mid + W * 0.33, 1.88, 0.36, 0.42, 0.13, 'castSage');
      break;
    }
    case 'boxes': {
      const big = hash(i, 41) < 0.5;
      box1(mid - W * 0.14, 1.82, big ? 0.62 : 0.5, big ? 0.72 : 0.6, 0.16, hash(i, 42) < 0.6 ? 'castSage' : 'castGrey', 0x9fe8b8);
      if (W > 2.2) box1(mid + W * 0.26, 1.88, 0.32, 0.46, 0.12, 'castSage');
      for (const x of [-0.24, -0.08, 0.05]) p.add(x < 0 ? 'rubber' : 'tubeOrange', tube([F.at(mid + x * W, 2.2, -0.22), F.at(mid + x * W + 0.03, 2.7, -0.25), F.at(mid + x * W + 0.02, TRAY, -0.24)], 0.012, 6), {});
      break;
    }
    case 'riser': {
      // Three small lines drop off the feed through isolating cocks: the valves' own hydraulics.
      for (let k = 0; k < 3; k++) {
        const s = mid + (k - 1) * 0.24, line = pipe(p, [F.at(s, FEED - 0.11, -0.13), F.at(s, 1.62 + k * 0.05, -0.13), F.at(s, 1.62 + k * 0.05, -0.27)], 0.024, { paint: k === 1 ? 'copper' : 'pvcTeal', flange: 0, frost: 0.3, seg: 8 });
        const q = new Part(); q.add('castTeal', box(0.075, 0.09, 0.075, 0.01), { frost: 0.3 }).add('stainless', rod(0.008, 0.05, 6).rotateX(Math.PI / 2).translate(0, 0, 0.03), {}).add(k === 2 ? 'amber' : 'castTeal', box(0.02, 0.12, 0.012, 0.004).rotateZ(k ? 0 : 1.2).translate(0, 0.04, 0.086), { frost: 0.2 });
        hang(q, s, 1.98, -0.13); band(p, line.station(0.3), 0.026, 0.03, 'stainless');
      }
      gauge(p, F.at(mid + 0.62, 1.52, -0.12), F.normal(mid + 0.6, 1), { r: 0.075, unit: 'kPa', value: 0.06, frost: 0.2 });
      box1(mid - W * 0.32, 1.86, 0.3, 0.4, 0.12, 'castGrey', 0xffb45c);
      break;
    }
    case 'gauges': {
      const n = F.normal(mid, 1), q = new Part();
      q.add('coldSage', box(1.0, 0.5, 0.03, 0.01).translate(0, 0, 0), { slide: true, frost: 0.24 });
      for (const [k, unit] of ['kPa', '°C', 'L/s'].entries()) {
        q.add('stainless', turn([[0, 0], [0.098, 0], [0.104, 0.006], [0.104, 0.05], [0.096, 0.056], [0.088, 0.05], [0, 0.05]], 24).rotateX(Math.PI / 2).translate((k - 1) * 0.29, 0.04, 0.014), { frost: 0.1 });
        q.decal({ kind: 'dial', unit, max: 600, at: k * 0.02 + 0.02, w: 0.168 }, (k - 1) * 0.29, 0.04, 0.065);
        q.decal({ kind: 'stencil', text: ['MAIN', 'BRINE', 'RETURN'][k]!, size: 0.045, worn: 0.2 }, (k - 1) * 0.29, -0.14, 0.015);
        q.add('copper', tube([[(k - 1) * 0.29, -0.06, 0.03], [(k - 1) * 0.29, -0.3, 0.0], [(k - 1) * 0.25, -0.42, -0.1]], 0.006, 6), {});
      }
      hang(q, mid, 1.92, -0.05); void n;
      sightGlass(p, F.at(mid + W * 0.36, 1.62, -0.1), 0.52, { color: 0x9fe6c4, strength: 1.2, fill: 0.55, yaw: Math.atan2(n[0], n[2]) });
      rime(p, F.at(mid - 0.45, 2.175, -0.05), F.at(mid + 0.45, 2.175, -0.05), { r: 0.026, seed: i, cover: 0.9 });
      break;
    }
    case 'plain': {
      const q = new Part(); panel(q, 'hatch', -0.42, 0.42, -0.33, 0.33, 0, { paint: 'aluminiumDark', metal: 'stainless', seed: i, frost: 0.24 });
      hang(q, mid + W * 0.1, 2.0, BACK + 0.05);
      break;
    }
  }
}

/** Ice hangs off the feed and the tray where they pass through cold air; long over the valves, nothing over the walkway. */
function hanging(p: Part, i: number, a: number, c: number) {
  if (hash(i, 51) < 0.75) fringe(p, F.at(a + 0.2, FEED - 0.132, -0.1), F.at(c - 0.2, FEED - 0.132, -0.1), { max: 0.34, cover: 0.55, density: 11, seed: i * 1.9 });
  if (hash(i, 52) < 0.7) fringe(p, F.at(a + 0.1, TRAY, 0.035), F.at(c - 0.1, TRAY, 0.035), { max: 0.4, cover: 0.5, density: 9, seed: i * 2.7 });
  rime(p, F.at(a + 0.1, TRAY + 0.09, 0.03), F.at(c - 0.1, TRAY + 0.09, 0.03), { r: 0.026, cover: 0.65, seed: i, needles: 5, step: 0.14 });
  if (i >= TANKS_FROM && i < TANKS_TO) return;
  for (let k = 0; k < 5; k++) { const s = pick(a + 0.2, c - 0.2, i, k, 53), n = pick(0.05, 0.17, i, k, 54), [x, y, z] = F.at(s, RETURN - 0.08, -0.02); p.ice(icicle(n, 0.012, k).translate(x, y, z), 1); }
}

/** `cast` throws shadows on the wall behind it; `p` doesn't. */
export function galleryRack(p: Part, cast: Part) {
  for (let i = 0; i < FRAMES.length - 1; i++) {
    const a = FRAMES[i]!.outer, c = FRAMES[i + 1]!.outer, low = i < TANKS_FROM || i >= TANKS_TO;
    backing(p, i, a, c, low);
    if (low) { foot(p, i, a, c); fittings(p, i, a, c); }
    hanging(p, i, a, c); brackets(p, i);
    // Grow lamps on standby, brought down here to keep the valves' seals from cracking.
    if (low && i % 2 === 0 && i > 0) { const s = (a + c) / 2, q = new Part(); q.merge(growStrip(1.05, { color: 0xff7fae, strength: 1.9, frost: 0.12 }), 0, 0, 0.02, 0, 0.5); p.mergeAt(q, onSurface(F, s, 2.98, -0.06)); const n = F.normal(s, 1), at = F.at(s, 2.75, BACK + 0.075); p.wash(0xff8fb0, 0.42, 1.9, 1.1, at[0], at[1], at[2], Math.atan2(n[0], n[2])); }
  }
  lines(p, cast);
  // A return closes the recess at each door, and the lines go through it into the next room.
  for (const s of [0.03, L - 0.03]) for (const [paint, deep, proud] of [['coldSage', 0.05, 0.15], ['galv', 0.1, 0.17]] as const) {
    const q = new Part(), w = paint === 'galv' ? 0.05 : proud - BACK; q.add(paint, box(deep, GALLERY_ROOF - GALLERY_FLOOR + 0.1, w, 0.008, { open: ['+y', '-y'] }).translate(0, 0, proud - w / 2), { slide: true, frost: 0.34 });
    p.mergeAt(q, onSurface(F, s, 2.05, 0));
  }
}
