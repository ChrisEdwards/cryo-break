// The way from the nursery to the Tower Hall: low, dim and quiet. Pipes, a cable tray and a cart track lead round two
// corners, and every metre is colder than the last. Nothing of the hall shows before the second corner but its light.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { drift } from '../kit/drift';
import { COLD, JADE, bulkhead, lantern, mount } from '../kit/fixtures';
import { fringe, rime } from '../kit/ice';
import { cableTray, gauge, pipe, valve } from '../kit/pipes';
import { ringRib } from '../kit/ceiling';
import { Part, hash, pick, type Paint } from '../kit/paint';
import { barX, box, plate, tube, turn, type V2 } from '../kit/shape';
import { hexBolt, screw } from '../kit/panels';
import { HALL_FLOOR } from './tower-layout';

const WEST = 55.5, EAST = 59.5, Y = HALL_FLOOR, TOP = 3.18;
const RAIL = 1.12, PADS: [number, number] = [0.24, 1.0];

interface Leg { from: [number, number]; to: [number, number]; cold: [number, number] }

export function buildPassage(b: LevelBuilder, x0: number, zMid: number, zMouth: number) {
  const near = zMid + 2, inner = zMid - 2, far = zMouth - 2, mouth = zMouth + 2, p = new Part();
  /** How cold it is here, 0 at the shutter to 1 at the hall. */
  const cold = (x: number, z: number) => THREE.MathUtils.clamp((x - x0) / 26 + (near - z) / 19, 0, 1);
  // Every wall runs so that the passage is on the side its panels face: `from` is on the left as you look at it.
  const legs: Leg[] = [
    { from: [WEST, inner], to: [WEST, far], cold: [0.3, 1] }, { from: [EAST, mouth], to: [EAST, near], cold: [0.9, 0.25] },
    { from: [EAST, near], to: [x0 + 0.62, near], cold: [0.25, 0] }, { from: [x0 + 0.62, inner], to: [WEST, inner], cold: [0, 0.25] },
    { from: [WEST, far], to: [60, far], cold: [1, 1] },
  ];
  legs.forEach((leg, n) => wall(p, leg, n));

  // Ring frames, their shoulders rounded into a low ceiling of ribbed plate.
  const ringsZ = [-89.95, -92.2, -94.35, -96.4], ringsX = [x0 + 0.95, 55.35];
  const frame = (part: Part, c: number) => { for (const s of [-1, 1]) fringe(part, [-0.13, TOP - 0.23, s * 0.9 - 0.5], [-0.13, TOP - 0.23, s * 0.9 + 0.5], { max: 0.05 + c * 0.24, density: 9, seed: c * 90 + s, cover: 0.2 + c * 0.5 }); };
  for (const z of ringsZ) { const c = cold(EAST, z), r = ringRib(-1.96, 1.96, 0, TOP - 0.03, 0.42, { frame: 'steelDark', metal: 'steelDark', frost: 0.05, depth: 0.17, width: 0.3 }); frame(r, c);
    if (c > 0.4) for (const s of [-1, 1]) for (const e of [-0.09, 0.09]) rime(r, [e, 0.1, s * 1.825], [e, 0.4 + c * 2.1, s * 1.825], { r: 0.006 + c * 0.008, seed: z + s * 3 + e, cover: 0.95 }); p.merge(r, (WEST + EAST) / 2, Y, z, Math.PI / 2); }
  for (const x of ringsX) { const r = ringRib(-1.96, 1.96, 0, TOP - 0.03, 0.42, { frame: 'steelDark', metal: 'steelDark', frost: 0.03, depth: 0.17, width: 0.3 }); p.merge(r, x, Y, zMid); }
  const plates = (x1: number, z1: number, x2: number, z2: number, alongZ: boolean) => {
    const long = alongZ ? z2 - z1 : x2 - x1, n = Math.max(1, Math.round(long / 1.2));
    for (let i = 0; i < n; i++) for (const s of [0, 1]) {
      const l = long / n - 0.012, w = (alongZ ? x2 - x1 : z2 - z1) / 2 - 0.012, u = (alongZ ? z1 : x1) + (i + 0.5) * long / n, v = (alongZ ? x1 : z1) + (s + 0.5) * (w + 0.012), c = alongZ ? cold(EAST, u) : 0.1;
      p.add(hash(i, s, z1) < 0.3 ? 'sageGrey' : 'sageDark', box(alongZ ? w : l, 0.03, alongZ ? l : w, 0.01).translate(alongZ ? v : u, Y + TOP - 0.02, alongZ ? u : v), { slide: true, shade: pick(0.85, 1.05, i, s, x1), frost: 0.06 + c * 0.4 });
    }
    for (const s of [0.25, 0.5, 0.75]) p.add('sageDark', alongZ ? box(0.07, 0.07, long, 0.012).translate(x1 + (x2 - x1) * s, Y + TOP - 0.06, (z1 + z2) / 2) : box(long, 0.07, 0.07, 0.012).translate((x1 + x2) / 2, Y + TOP - 0.06, z1 + (z2 - z1) * s), { slide: true, frost: 0.25 });
  };
  plates(x0 + 0.5, inner, EAST, near, false); plates(WEST, far, EAST, inner, true);

  // Two lagged mains, a copper line and the hall's teal return come through the bulkhead beside the shutter and run on.
  const line = (y: number, off: number): V3[] => [[x0 + 0.42, Y + y, near - off], [EAST - off, Y + y, near - off], [EAST - off, Y + y, mouth + 0.02]];
  const lagged = (y: number, off: number, seed: number) => {
    const run = pipe(p, line(y, off), 0.085, { paint: 'pvcWhite', jacket: 0.03, jacketPaint: 'jacketGrey', flange: 2.3, sweep: 2.4, frost: 0.34, ice: 0, seed });
    for (const [a, c] of run.straights(0.5)) for (let s = a; s < c - 0.3; s += 1.1) {
      const u = run.station(s).at, v = run.station(Math.min(c, s + 1)).at, k = cold(u[0], u[2]);
      if (hash(seed, s) < 0.25 + k * 0.75) fringe(p, [u[0], u[1] - 0.112, u[2]], [v[0], v[1] - 0.112, v[2]], { max: 0.07 + k * 0.38, seed: seed + s * 7, density: 9, cover: 0.35 + k * 0.4 });
    }
    return run;
  };
  lagged(2.72, 0.3, 3); lagged(2.44, 0.27, 4);
  const copper = pipe(p, line(2.21, 0.19), 0.028, { paint: 'copper', flange: 0, sweep: 5, frost: 0.2 });
  for (let s = 0.8; s < copper.length; s += 1.35) { const { at, dir } = copper.station(s), along = Math.abs(dir[2]) > 0.5; p.add('galvDark', box(along ? 0.2 : 0.035, 0.05, along ? 0.035 : 0.2, 0.006).translate(at[0] + (along ? 0.09 : 0), at[1], at[2] + (along ? 0 : 0.09)), { frost: 0.3 }); }
  const drop = pipe(p, [[WEST + 1.2, Y + 2.08, near + 0.1], [WEST + 1.2, Y + 2.08, near - 0.2], [EAST - 0.42, Y + 2.08, near - 0.2], [EAST - 0.42, Y + 1.5, near - 0.2], [EAST - 0.42, Y + 1.5, near + 0.1]], 0.055, { paint: 'teal', flange: 1.9, frost: 0.2, sweep: 2 });
  valve(p, drop.station(1.15), 0.055, { up: [0, 0, -1], wheel: 'red', frost: 0.25 });
  gauge(p, [EAST - 0.42, Y + 1.72, near - 0.265], [0, 0, -1], { r: 0.06, unit: 'BAR', max: 6, value: 0.02, frost: 0.4 });
  // It comes out of the wall and goes back into it through bolted glands.
  for (const [x, y] of [[WEST + 1.2, 2.08], [EAST - 0.42, 1.5]] as const) {
    p.add('castGrey', turn([[0.13, 0], [0.13, 0.016], [0.126, 0.02], [0.085, 0.022], [0.08, 0.05], [0.056, 0.056]], 24).rotateX(-Math.PI / 2).translate(x, Y + y, near - 0.045), { frost: 0.25 });
    for (let k = 0; k < 6; k++) p.add('stainless', hexBolt(0.009).rotateY(Math.PI).translate(x + Math.cos(k * Math.PI / 3) * 0.108, Y + y + Math.sin(k * Math.PI / 3) * 0.108, near - 0.066), { frost: 0.2 });
  }
  // Collars where they come in and where they leave.
  for (const [y, off, r] of [[2.72, 0.3, 0.19], [2.44, 0.27, 0.19], [2.21, 0.19, 0.075]] as const) {
    const ring = () => turn([[r * 0.62, 0.05], [r * 0.7, 0.06], [r * 0.86, 0.034], [r, 0.03], [r, 0]], 24);
    p.add('castGrey', ring().rotateZ(-Math.PI / 2).translate(x0 + 0.44, Y + y, near - off), { frost: 0.25 });
    p.add('castGrey', ring().rotateX(Math.PI / 2).translate(EAST - off, Y + y, mouth + 0.02), { frost: 0.6 });
  }
  // The cable tray keeps to the other side.
  const tray = (l: number, seed: number, frost: number) => cableTray(l, { width: 0.3, cables: 11, seed, hang: 0.26, frost, loops: 2 });
  p.merge(tray(WEST + 0.55 - x0 - 0.45, 5, 0.12), x0 + 0.45, Y + TOP - 0.32, inner + 0.3);
  p.merge(tray(inner + 0.42 - far - 0.1, 6, 0.4), WEST + 0.32, Y + TOP - 0.34, inner + 0.42, Math.PI / 2);

  // One caged lamp still burns at each end. The one between has been dead for years.
  p.merge(lantern({ color: 0xffe2b8, strength: 2, lamp: [3.5, 4], housing: 'galvDark' }, 0.26), 56.6, Y + TOP - 0.04, zMid, 0, Math.PI);
  p.mergeAt(bulkhead({ color: 0x20262a, strength: 0.02, housing: 'castGrey', frost: 0.7 }, 0.17), mount([57.5, Y + TOP - 0.1, -93.6], [0, -1, 0], [1, 0, 0]));
  p.mergeAt(bulkhead({ color: COLD, strength: 1.6, housing: 'castGrey', frost: 0.6, lamp: [5.5, 6.5] }, 0.17), mount([57.5, Y + TOP - 0.1, -98.4], [0, -1, 0], [1, 0, 0]));
  // The nursery's warmth stays on its own door: in here the light is cold from the sill on.
  p.lamp(x0 + 2.2, Y + 2.2, zMid - 0.4, COLD, 7, 6.5);
  p.lamp(60.5, Y + 1.5, zMouth - 0.7, 0xc4dcd8, 6, 9);
  p.lamp(57.5, Y + 1.5, -92.6, COLD, 6, 8); // what bounces back off the pale pads

  openBox(p, EAST - 0.05, Y + 1.5, zMid - 0.75);
  platformCart(b, p, 58.92, Y, near - 0.78);
  track(p, x0, zMid, zMouth, cold);
  portal(p, zMouth);
  // `shell` carries each wall half a metre past an outside corner, and robots and players meet it there: a pier each way.
  pier(p, [59, 59.5], [mouth, mouth + 0.5], 0.85, true);
  pier(p, [WEST - 0.5, WEST], [inner, inner + 0.5], 0.2); pier(p, [WEST, WEST + 0.5], [inner - 0.5, inner], 0.3);
  // Light from round the corner, on the end wall and the deck before it.
  p.wash(0x6fe8b0, 0.42, 3.8, 3.1, 58.1, Y + 1.56, far + 0.075); p.wash(0x6fe8b0, 0.2, 3.6, 3.2, 58.6, Y + 0.014, zMouth, 0, -Math.PI / 2);
  labels(p, near, inner, mouth);

  // Frost: none by the shutter, a bank along both walls by the end.
  for (const [x, z0, z1, d, seed] of [[EAST - 0.1, -90.5, mouth + 0.1, -1, 1], [WEST + 0.1, inner - 1.4, far + 0.1, 1, 2]] as const) {
    const n = Math.ceil(Math.abs(z1 - z0) / 0.25);
    drift(p, Array.from({ length: n + 1 }, (_, i): V3 => [x, Y + 0.002, z0 + (z1 - z0) * i / n]), () => [d, 0, 0], { reach: 0.46, height: 0.06, seed });
  }
  drift(p, Array.from({ length: 18 }, (_, i): V3 => [WEST + 0.1 + i * 0.25, Y + 0.002, far + 0.1]), () => [0, 0, 1], { reach: 0.85, height: 0.13, seed: 3 });
  p.place(b, [0, 0, 0]);
}

/** Sage liner panels over a rubber rail, over padded bumpers, over a kick. */
function wall(p: Part, leg: Leg, n: number) {
  const [ax, az] = leg.from, dx = leg.to[0] - ax, dz = leg.to[1] - az, L = Math.hypot(dx, dz), w = new Part(), bays = Math.max(1, Math.round(L / 0.86)), pw = L / bays;
  const at = (x: number) => THREE.MathUtils.lerp(leg.cold[0], leg.cold[1], x / L);
  w.add('black', box(L, TOP, 0.012, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(L / 2, TOP / 2, 0.012), { shadow: false });
  w.add('rubber', barX([[0, 0], [0.075, 0], [0.075, 0.03], [0.045, 0.06], [0.045, 0.19], [0.03, 0.205], [0, 0.205]], L), {});
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * pw, c = at(x), lot = hash(n, i);
    const paint: Paint = lot < 0.62 ? 'sage' : lot < 0.84 ? 'sageGrey' : 'sageDark';
    w.add('cream', box(pw - 0.018, PADS[1] - PADS[0], 0.075, 0.028, { open: ['-z'] }).translate(x, (PADS[0] + PADS[1]) / 2, 0.045), { slide: true, shade: pick(0.86, 1.02, n, i, 1), frost: 0.02 + c * 0.32 });
    w.add('cream', box(pw - 0.018, 0.07, 0.08, 0.022, { open: ['-z'] }).translate(x, PADS[1] + 0.03, 0.045), { slide: true, shade: pick(0.86, 1.02, n, i, 2), frost: 0.04 + c * 0.4 });
    w.add(paint, plate([[x - pw / 2 + 0.005, RAIL + 0.03], [x + pw / 2 - 0.005, RAIL + 0.03], [x + pw / 2 - 0.005, TOP - 0.02], [x - pw / 2 + 0.005, TOP - 0.02]] as V2[], 0.03, { c: 0.01 }).translate(0, 0, 0.045),
      { slide: true, shade: pick(0.88, 1.06, n, i, 3), frost: 0.02 + c * 0.38 });
    for (const s of [-0.3, 0, 0.3]) w.add('stainless', screw(0.012).translate(x + s * pw, RAIL + 0.16, 0.046), { frost: c * 0.5 });
    for (const s of [-0.38, 0.38]) for (const y of [PADS[0] + 0.09, PADS[1] - 0.09]) w.add('stainless', screw(0.012).translate(x + s * pw, y, 0.083), { frost: c * 0.5 });
    // Cold draws frost out of the seams first.
    if (i && c > 0.42 && hash(n, i, 6) < c) rime(w, [x - pw / 2, RAIL + 0.08, 0.05], [x - pw / 2, RAIL + 0.08 + (TOP - RAIL - 0.5) * pick(0.4, 1, n, i, 7) * c, 0.05], { r: 0.018 + c * 0.014, seed: n * 40 + i, cover: 0.8 });
  }
  // The rail stops short of both ends on a rounded cap.
  const y = RAIL - 0.02, z = 0.125, end = 0.12;
  w.add('rubber', tube([[end, y, z], [L - end, y, z]], 0.05, 14, { swap: true }), { frost: 0.05 + 0.3 * (leg.cold[0] + leg.cold[1]) / 2 });
  for (const [x, s] of [[end, -1], [L - end, 1]] as const) w.add('galvDark', turn([[0.056, 0], [0.056, 0.02], [0.04, 0.045], [0, 0.05]], 16).rotateZ(-s * Math.PI / 2).translate(x, y, z), { frost: 0.2 });
  for (let x = 0.5; x < L - 0.2; x += 1.25) w.add('galvDark', box(0.06, 0.05, 0.08, 0.008).translate(x, y, 0.075), {});
  for (let x = 0.2; x < L - 1.1; x += 1) { const c = at(x); if (hash(n, x, 8) < c * 1.1 - 0.15) { rime(w, [x, y + 0.045, z], [x + 0.95, y + 0.045, z], { r: 0.016 + c * 0.022, seed: n * 60 + x * 3, cover: 0.45 + c * 0.45 }); if (c > 0.55) fringe(w, [x, y - 0.045, z + 0.01], [x + 0.9, y - 0.045, z + 0.01], { max: 0.05 + c * 0.13, density: 8, seed: n * 70 + x, cover: 0.4 }); } }
  p.merge(w, ax, Y, az, -Math.atan2(dz, dx));
}

/** An electrician's box somebody left open: the last job in the passage. */
function openBox(p: Part, x: number, y: number, z: number) {
  const q = new Part(), w = 0.52, h = 0.56, d = 0.13;
  q.add('castGrey', box(w + 0.05, h + 0.05, 0.02, 0.008).translate(0, 0, 0.01), { frost: 0.2 });
  for (const s of [-1, 1]) q.add('castGrey', box(0.02, h, d, 0.005).translate(s * w / 2, 0, d / 2), { frost: 0.25 }).add('castGrey', box(w, 0.02, d, 0.005).translate(0, s * h / 2, d / 2), { frost: 0.25 });
  q.add('charcoal', box(w - 0.03, h - 0.03, 0.006, 0.001).translate(0, 0, 0.022), {});
  for (const yy of [0.12, -0.06]) {
    q.add('stainless', box(w - 0.1, 0.03, 0.012, 0.003).translate(0, yy, 0.032), {});
    for (let i = 0; i < 9; i++) q.add(i % 4 === 1 ? 'pvcGrey' : i % 5 === 3 ? 'amber' : 'white', box(0.036, 0.085, 0.045, 0.004).translate(-0.18 + i * 0.045, yy, 0.055), { shade: pick(0.8, 1, i, yy) }).add('black', box(0.012, 0.022, 0.014, 0.002).translate(-0.18 + i * 0.045, yy + 0.008, 0.083), {});
  }
  for (let i = 0; i < 8; i++) { const a = -0.17 + i * 0.047; q.add((['rubber', 'amber', 'red', 'tealGrey'] as const)[i % 4]!, tube([[a, 0.07, 0.05], [a + 0.01, 0.03, 0.09], [a - 0.02 + i * 0.006, -0.01, 0.07], [a, -0.02, 0.05]], 0.0045, 6), {}); q.add('rubber', tube([[a, -0.1, 0.05], [a, -0.17, 0.085], [a * 0.5, -0.26, 0.05]], 0.0055, 6), {}); }
  const door = new Part();
  door.add('castGrey', box(w, h, 0.02, 0.006).translate(w / 2, 0, 0), { slide: true, frost: 0.3 }).add('castDark', box(0.03, 0.09, 0.02, 0.005).translate(w - 0.05, 0, -0.018), {});
  door.decal({ kind: 'warning', title: 'DANGER', text: '400 V', w: 0.2, h: 0.13 }, w / 2, 0.04, 0.011);
  door.decal({ kind: 'warning', title: 'DANGER', text: 'ISOLATE FIRST', w: 0.2, h: 0.13 }, w / 2, 0.06, -0.011, Math.PI);
  q.merge(door, w / 2, 0, d, -0.5);
  q.decal({ kind: 'tag', title: 'DO NOT RESET', w: 0.09, red: true }, -0.14, -0.2, d + 0.004);
  fringe(q, [-w / 2, -h / 2 - 0.02, d - 0.02], [w / 2, -h / 2 - 0.02, d - 0.02], { max: 0.09, density: 10, seed: 5, cover: 0.5 });
  p.merge(q, x, y, z, -Math.PI / 2);
}

/** A flatbed with two crates, pushed out of the way into the outside corner. */
function platformCart(b: LevelBuilder, p: Part, x: number, y: number, z: number) {
  const q = new Part(), w = 0.62, l = 0.98, coat = { frost: 0.28 };
  q.add('steelDark', box(w, 0.035, l, 0.01).translate(0, 0.21, 0), { ...coat, slide: true }).add('aluminium', box(w + 0.03, 0.045, 0.02, 0.006).translate(0, 0.21, l / 2), coat).add('aluminium', box(w + 0.03, 0.045, 0.02, 0.006).translate(0, 0.21, -l / 2), coat);
  for (const s of [-1, 1]) q.add('aluminium', box(0.02, 0.045, l, 0.006).translate(s * (w / 2 + 0.005), 0.21, 0), coat);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    q.add('rubber', turn([[0, -0.02], [0.058, -0.02], [0.066, -0.013], [0.066, 0.013], [0.058, 0.02], [0, 0.02]], 18).rotateZ(Math.PI / 2).translate(sx * 0.24, 0.066, sz * 0.38), coat);
    for (const k of [-1, 1]) q.add('galv', box(0.006, 0.12, 0.05, 0.002).translate(sx * 0.24 + k * 0.028, 0.12, sz * 0.38), coat);
    q.add('galv', box(0.08, 0.012, 0.09, 0.003).translate(sx * 0.24, 0.182, sz * 0.38), {});
  }
  for (const s of [-1, 1]) q.add('stainless', tube([[-w / 2 + 0.04, 0.22, s * l / 2], [-w / 2 + 0.04, 0.94, s * l / 2], [-w / 2 + 0.12, 1.02, s * l / 2], [w / 2 - 0.12, 1.02, s * l / 2], [w / 2 - 0.04, 0.94, s * l / 2], [w / 2 - 0.04, 0.22, s * l / 2]], 0.017, 10), { frost: 0.35 });
  for (const [yy, turned] of [[0.232, 0.06], [0.49, -0.05]] as const) {
    const c = new Part(), cw = 0.42, cd = 0.62, h = 0.24;
    for (const s of [-1, 1]) {
      for (const [pw, ax] of [[cd, 0], [cw, 1]] as const) {
        const side = plate([[-pw / 2, 0], [pw / 2, 0], [pw / 2, h], [-pw / 2, h]], 0.012, { back: true, c: 0.003, holes: [[[-0.07, h - 0.075], [0.07, h - 0.075], [0.07, h - 0.04], [-0.07, h - 0.04]], ...Array.from({ length: 6 }, (_, i): V2[] => { const u = (i - 2.5) * pw / 7; return [[u - 0.014, 0.05], [u + 0.014, 0.05], [u + 0.014, 0.12], [u - 0.014, 0.12]]; })] });
        c.add('pvcGrey', ax ? side.translate(0, 0, s * cd / 2).rotateY(s < 0 ? 0 : 0) : side.rotateY(Math.PI / 2).translate(s * cw / 2, 0, 0), coat);
      }
    }
    c.add('pvcGrey', box(cw, 0.014, cd, 0.003).translate(0, 0.01, 0), {});
    for (const s of [-1, 1]) c.add('pvcGrey', box(cw + 0.04, 0.024, 0.024, 0.006).translate(0, h, s * cd / 2), { frost: 0.5 }).add('pvcGrey', box(0.024, 0.024, cd + 0.04, 0.006).translate(s * cw / 2, h, 0), { frost: 0.5 });
    c.add('charcoal', box(cw - 0.03, 0.01, cd - 0.03, 0.002).translate(0, h * 0.8, 0), { shade: 0.6, frost: 0.4 });
    q.merge(c, 0, yy, 0, turned);
  }
  p.merge(q, x, y, z, 0.07);
  b.physics.addStaticBox(new THREE.Vector3(x + 0.1, y + 0.52, z + 0.12), new THREE.Vector3(0.42, 0.52, 0.6));
}

/** The cart track: two rails let into the deck, a slot drain outside each, round both corners and out into the hall. */
function track(p: Part, x0: number, zMid: number, zMouth: number, cold: (x: number, z: number) => number) {
  const cx = 57.5, r = 1.15, line = (off: number): [number, number, number][] => {
    // Offset to the right of travel: +z on the way in, +x on the long leg, +z again on the way out.
    const out: [number, number, number][] = [[x0 + 1.02, zMid + off, 0], [cx - r, zMid + off, 0]];
    for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2, q = r + off; out.push([cx - r + Math.sin(a) * q, zMid - r + Math.cos(a) * q, a]); }
    out.push([cx + off, zMouth + r, Math.PI / 2]);
    for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2, q = r - off; out.push([cx + r - Math.cos(a) * q, zMouth + r - Math.sin(a) * q, Math.PI / 2 - a]); }
    out.push([76.2, zMouth + off, 0]);
    return out;
  };
  const strips = (off: number, w: number, y: number, paint: Paint, frost: number, h = 0.012) => {
    const pts = line(off);
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1]!, [cx2, cz] = pts[i]!, l = Math.hypot(cx2 - ax, cz - az), n = Math.ceil(l / 2.4);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = ax + (cx2 - ax) * t, z = az + (cz - az) * t;
        p.add(paint, box(l / n + (l < 1 ? 0.012 : 0), h, w, Math.min(0.004, h / 3), { open: ['-y'] }).rotateY(-Math.atan2(cz - az, cx2 - ax)).translate(x, Y + y, z), { slide: true, frost: x > 60 ? 0.3 : frost + cold(x, z) * 0.35 });
      }
    }
    return pts;
  };
  for (const s of [-1, 1]) {
    strips(s * 0.72, 0.05, 0.002, 'stainless', 0);
    strips(s * 0.785, 0.03, 0.0005, 'black', 0, 0.008);
    // The drain lies in the passage only: the hall has its own.
    const pts = line(s * 0.9).filter(([x]) => x < 59.6);
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1]!, [ex, ez] = pts[i]!, l = Math.hypot(ex - ax, ez - az), yaw = -Math.atan2(ez - az, ex - ax);
      p.add('black', box(l + 0.01, 0.004, 0.15, 0.001, { open: ['-y'] }).rotateY(yaw).translate((ax + ex) / 2, Y + 0.0015, (az + ez) / 2), {});
      for (let d = 0.03; d < l; d += 0.06) { const t = d / l, x = ax + (ex - ax) * t, z = az + (ez - az) * t; p.add('steelDark', box(0.022, 0.012, 0.15, 0.002, { open: ['-y'] }).rotateY(yaw).translate(x, Y + 0.004, z), { frost: 0.1 + cold(x, z) * 0.4 }); }
    }
  }
}

/** Hazard tape up a post, in the metre lengths everything else shares: a print this tall of its own would fill the label sheet. */
const tape = (p: Part, w: number, x: number, z: number, ry: number) => { for (let i = 0; i < 3; i++) p.decal({ kind: 'hazard', w: 0.75, h: w }, x, 0.75 + i * 0.75, z, ry, 0, Math.PI / 2); };

/** Boxes in one of those piers: folded steel with a flange and bolts down each face, rubber at the corners carts catch. */
function pier(p: Part, [xa, xb]: [number, number], [za, zb]: [number, number], cold: number, marked = false) {
  const w = xb - xa, d = zb - za, q = new Part();
  q.add('steelDark', box(w + 0.036, TOP - 0.05, d + 0.036, 0.02).translate(0, TOP / 2 - 0.02, 0), { slide: true, frost: 0.05 });
  for (let k = 0; k < 4; k++) {
    const side = new Part(), L = k % 2 ? d : w, out = (k % 2 ? w : d) / 2 + 0.018;
    for (const s of [-1, 1]) {
      side.add('aluminiumDark', box(0.02, TOP - 0.5, 0.026, 0.005).translate(s * (L / 2 - 0.1), TOP / 2 + 0.1, 0.012), { slide: true, frost: 0.05 + cold * 0.2 });
      if (cold > 0.5) rime(side, [s * (L / 2 - 0.1), 0.4, 0.026], [s * (L / 2 - 0.1), TOP - 0.2, 0.026], { r: 0.012, seed: xa * 7 + k * 5 + s, cover: 0.85 });
    }
    for (let y = 0.55; y < TOP - 0.2; y += 0.52) side.add('stainless', screw(0.02).translate(0, y, 0), { frost: cold * 0.5 });
    side.add('rubber', box(L + 0.05, 0.3, 0.02, 0.006).translate(0, 0.16, 0.008), { frost: cold * 0.2 });
    if (marked && k === 3) tape(side, 0.1, L / 2 - 0.045, 0.002, 0);
    q.merge(side, k === 1 ? out : k === 3 ? -out : 0, 0, k === 0 ? out : k === 2 ? -out : 0, k * Math.PI / 2);
  }
  p.merge(q, (xa + xb) / 2, Y, (za + zb) / 2);
}

/** The hall's mouth: a deep frame with a black seal, marked for carts, rimed on every edge the hall breathes on. */
function portal(p: Part, zMouth: number) {
  const x = 59.78, h = TOP, deep = 0.5;
  for (const s of [-1, 1]) {
    const z = zMouth + (s > 0 ? 1.53 : -1.93), wide = s > 0 ? 0.53 : 0.36, q = new Part(); // the near side has a pier in it
    q.add('steelDark', box(deep, h, 0.16, 0.014).translate(0, h / 2, s * 0.03), { slide: true, frost: 0.05 });
    for (const dx of [-0.17, 0.17]) q.add('rubber', barXat(h, 0.035).translate(dx, 0, -s * 0.062), { frost: 0.25 });
    for (let y = 0.35; y < h; y += 0.62) for (const dx of [-0.1, 0.1]) q.add('stainless', screw(0.02).rotateY(s > 0 ? Math.PI : 0).translate(dx, y, -s * 0.052), { frost: 0.4 });
    // Facing the passage: the marked edge, a gasket, then a bolted plate between two raised flanges.
    q.add('steelDark', box(0.05, h - 0.02, wide, 0.01).translate(-deep / 2 - 0.02, h / 2, s * (wide / 2 - 0.04)), { slide: true, frost: 0.05 });
    q.add('rubber', box(0.03, h - 0.04, 0.05, 0.012).translate(-deep / 2 - 0.05, h / 2, -s * 0.012), { frost: 0.3 });
    for (const zz of [0.135, 0.3]) q.add('galvDark', box(0.035, h - 0.03, 0.018, 0.005).translate(-deep / 2 - 0.055, h / 2, s * zz), { slide: true, frost: 0.4 });
    for (let y = 0.3; y < h - 0.2; y += 0.46) q.add('stainless', screw(0.019).rotateY(-Math.PI / 2).translate(-deep / 2 - 0.046, y, s * 0.218), { frost: 0.45 });
    tape(q, 0.1, -deep / 2 - 0.0475, s * 0.072, -Math.PI / 2);
    for (const zz of [-s * 0.03, s * 0.135, s * 0.3]) rime(q, [-deep / 2 - 0.066, 0.1, zz], [-deep / 2 - 0.066, h - 0.1, zz], { r: 0.017, seed: 80 + s + zz * 10, cover: 0.85 });
    rime(q, [deep / 2, 0.1, -s * 0.05], [deep / 2, h - 0.1, -s * 0.05], { r: 0.026, seed: 90 + s, cover: 0.9 });
    p.merge(q, x, Y, z);
  }
  p.add('steelDark', box(deep, 0.24, 4.1, 0.014).translate(x, Y + h - 0.12, zMouth), { slide: true, frost: 0.05 });
  p.add('steelDark', box(0.05, 0.42, 4.3, 0.01).translate(x - deep / 2 - 0.02, Y + h - 0.2, zMouth), { slide: true, frost: 0.05 });
  p.decal({ kind: 'plate', title: 'TOWER HALL', lines: ['DECK 3  ·  −20 °C', 'CARTS GIVE WAY'], w: 0.86, h: 0.24 }, x - deep / 2 - 0.047, Y + h - 0.19, zMouth, -Math.PI / 2);
  fringe(p, [x - deep / 2 - 0.02, Y + h - 0.41, zMouth - 1.75], [x - deep / 2 - 0.02, Y + h - 0.41, zMouth + 1.75], { max: 0.24, density: 9, seed: 12, cover: 0.7 });
  fringe(p, [x + deep / 2 - 0.03, Y + h - 0.24, zMouth - 1.8], [x + deep / 2 - 0.03, Y + h - 0.24, zMouth + 1.8], { max: 0.34, density: 9, seed: 13, cover: 0.75 });
}
const barXat = (h: number, r: number) => tube([[0, 0.01, 0], [0, h - 0.02, 0]], r, 10);

function labels(p: Part, near: number, inner: number, mouth: number) {
  p.decal({ kind: 'stencil', text: 'TOWER HALL  →', size: 0.17, color: 0xc6cfc6, worn: 0.35 }, WEST + 0.05, Y + 2.02, -96.2, Math.PI / 2);
  p.decal({ kind: 'plate', title: 'P3 · FARM SERVICE WAY', lines: ['NURSERY  ←', 'TOWER HALL  →'], w: 0.42, h: 0.2 }, EAST - 0.05, Y + 1.86, -90.7, -Math.PI / 2);
  p.decal({ kind: 'warning', title: 'COLD AIR', text: 'KEEP THIS WAY SHUT', w: 0.32, h: 0.2 }, WEST + 0.05, Y + 1.78, -98.4, Math.PI / 2);
  p.decal({ kind: 'stencil', text: 'P3', size: 0.34, color: 0xc6cfc6, worn: 0.45 }, 57.4, Y + 1.9, near - 0.05, Math.PI);
  for (const [z, s] of [[-91.6, 0.5], [-95.3, 0.8], [-97.9, 0.9]] as const) p.decal({ kind: 'drip', w: 0.5, h: 0.9, seed: z, strength: s * 0.6 }, EAST - 0.048, Y + 2.0, z, -Math.PI / 2);
  p.decal({ kind: 'scuff', w: 0.9, h: 0.2, seed: 4, strength: 0.7, color: 0x3a3a38 }, WEST + 0.088, Y + 0.62, -93.5, Math.PI / 2);
  p.decal({ kind: 'scuff', w: 0.8, h: 0.16, seed: 9, strength: 0.7, color: 0x3a3a38 }, EAST - 0.088, Y + 0.52, mouth + 1.6, -Math.PI / 2);
  void inner;
}
