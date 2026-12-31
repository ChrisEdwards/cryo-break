import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { gauge } from '../kit/pipes';
import { box, plate, rod, tube, turn } from '../kit/shape';
import { deck } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { quads } from '../shared/blockout-round';
import { issueArch } from './crib-arch';
import { rampSteel, terraceSteel } from './crib-terrace';
import { cribVault } from './crib-vault';
import { steelDeck } from './deck-steel';
import { TERRACE, crib, cribDeck, cribFloor, feet, issue, polar, terraces, type Point } from './layout';
import { lining } from './lining';
import type { strip } from './shell';
import { shopFlood } from './shop-flood';
import { BENCH, DEEP, TOP, station, tag, toolbox, type StationName } from './tool-board';
import { TOOLS } from './tools';

export { Cradle } from './crib-arch';
const { PI } = Math;
/** Clear of the lining's kick plate and its bolts. */
const BACK = 0.29;
export interface Stand { name: StationName; at: Point; out: Point; y: number; w: number; lamp?: boolean }

/** Where the stations stand, and on what level. Each has flat floor in front of it for 1.4 m. */
export function stands(): Stand[] {
  const [west, east] = terraces, list: Stand[] = [];
  const on = (t: typeof west, name: StationName, k: number, lamp = false) => { const { from, to, y } = t.platforms[k]; list.push({ name, at: t.at((from + to) / 2, 0), out: t.out, y, w: to - from - 0.06, lamp }); };
  /** On the rim's curve: a chord between two angles round its centre. */
  const rim = (name: StationName, a: number, c: number, lamp = false) => { const [p, q] = [polar(-69, -0.7, 10.6, a), polar(-69, -0.7, 10.6, c)], m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(m[0] + 69, m[1] + 0.7); list.push({ name, at: m, out: [(-69 - m[0]) / l, (-0.7 - m[1]) / l], y: 2, w: Math.hypot(p[0] - q[0], p[1] - q[1]) - 0.05, lamp }); };
  // The first flight and the ramp's top edge start past 120 degrees, so these two are narrow and keep to the arch.
  rim('spanners', 113.1, 106.6); rim('dies', 119.6, 113.1, true);
  on(west, 'hammers', 0); on(west, 'tongs', 1, true);
  // The long wall at the foot of the ramp, on the lower floor. The ramp's toe reaches across the first half of it, so chests start past that.
  const [a, c] = [crib[2], issue[1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], first = 4.07, w = 1.62;
  (['pipework', 'gauging'] as const).forEach((name, k) => { const s = first + (k + 0.5) * w; list.push({ name, at: [a[0] + u[0] * s, a[1] + u[1] * s], out: [-u[1], u[0]], y: 0, w: w - 0.03, lamp: k === 0 }); });
  rim('issue', 73.4, 65.4);
  list.push({ name: 'lifting', at: east.at(-0.02, 0), out: east.out, y: 2, w: 1.7, lamp: true });
  on(east, 'fitting', 0); on(east, 'ladles', 1, true);
  return list;
}

/** The hall's pressure door is worked by hand when the mains are off: a pump at the jamb's foot, its pipe, a gauge and a bleed cock. */
function doorPump(p: Part, g: { to: number; bottom: number; top: number }) {
  const x = g.to + 0.36, y = g.bottom, z = 0.5;
  p.add('castDark', box(0.34, 0.04, 0.34, 0.01).translate(x, y + 0.02, z), { shade: 0.6, wear: 1.3 }); for (const s of [-1, 1]) for (const t of [-1, 1]) p.add('steel', hexBolt(0.014).rotateX(-Math.PI / 2).translate(x + s * 0.13, y + 0.04, z + t * 0.13), { shade: 0.8 });
  p.add('hullBlack', turn([[0, 0.04], [0.088, 0.04], [0.088, 0.09], [0.072, 0.1], [0.072, 0.46], [0.09, 0.47], [0.09, 0.53], [0.05, 0.55], [0, 0.55]], 24).translate(x, y, z), { shade: 1.1, wear: 1.3 }); p.add('steel', rod(0.026, 0.14, 14).translate(x, y + 0.55, z), { shade: 0.9 });
  for (const s of [-1, 1]) p.add('castDark', box(0.02, 0.2, 0.07, 0.006).translate(x + s * 0.045, y + 0.66, z), { shade: 0.8 }); p.add('steel', rod(0.014, 0.13, 10).rotateZ(Math.PI / 2).translate(x + 0.065, y + 0.7, z));
  p.add('railSteel', tube([[x, y + 0.66, z + 0.04], [x, y + 0.72, z - 0.03], [x + 0.05, y + 1.18, z - 0.16]], 0.017, 10), { shade: 0.8, wear: 1.4 }); p.add('rubber', tube([[x + 0.032, y + 1.02, z - 0.115], [x + 0.054, y + 1.21, z - 0.168]], 0.024, 10));
  p.add('steel', tube([[x, y + 0.3, z - 0.07], [x, y + 0.3, z - 0.15], [x - 0.02, y + 0.4, z - 0.17], [x - 0.02, g.top - 0.5, z - 0.17], [x - 0.02, g.top - 0.3, z - 0.17], [x - 0.12, g.top - 0.1, z - 0.17], [x - 0.3, g.top + 0.06, z - 0.17]], 0.021, 10), { shade: 0.6, wear: 1.2 });
  for (const h of [0.95, 1.9, 2.8]) { p.add('steel', box(0.11, 0.045, 0.05, 0.004).translate(x - 0.02, y + h, z - 0.175), { shade: 0.7, wear: 1.2 }); for (const s of [-1, 1]) p.add('steel', hexBolt(0.01).translate(x - 0.02 + s * 0.042, y + h, z - 0.149), { shade: 0.8 }); }
  gauge(p, [x - 0.02, y + 1.5, z - 0.15], [0, 0, 1], { r: 0.06, unit: 'kPa', max: 800, value: 0 });
  p.add('brass', box(0.06, 0.05, 0.06, 0.01).translate(x - 0.02, y + 1.24, z - 0.165), { shade: 0.8 }); p.add('foundryOrange', box(0.13, 0.014, 0.024, 0.005).translate(x + 0.04, y + 1.24, z - 0.125), { shade: 0.9, wear: 1.2 });
  p.shade(0.34, 0.34, x, y, z, 0.7);
}
export function toolCrib(b: LevelBuilder, gaps: Opening[], surface: ReturnType<typeof strip>) {
  lining(b, 'crib', crib, 0, 6, gaps, 'scorched', 0.24);
  const floor = steelDeck(b, { name: 'tool-floor', outline: crib, levels: [0, 2] });
  deck(b, floor, cribDeck, 2, 2.3);
  deck(b, floor, cribFloor, 0, 0.3);
  b.geo(floor, quads([...surface.top, ...surface.ramps, ...surface.sides]), { floor: true });
  terraceSteel(b, floor);
  rampSteel(b);
  cribVault(b);
  stands().forEach(({ name, at, out, y, w, lamp }, n) => {
    const yaw = Math.atan2(out[0], out[1]), turned = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw), { body, hung } = station(name, w, n);
    const place = (d: number, h: number): V3 => [at[0] + out[0] * d, y + h, at[1] + out[1] * d];
    // The chest, and the board above it as far as its tools stand out: nobody ends up with a hammer in the visor.
    b.physics.addStaticBox(new Vector3(...place(BACK / 2 + (BACK + DEEP + 0.04) / 2 - 0.05, BENCH / 2)), new Vector3(w / 2, BENCH / 2, (BACK + DEEP + 0.04) / 2 - BACK / 2 + 0.05), turned);
    b.physics.addStaticBox(new Vector3(...place(BACK + 0.06, (BENCH + TOP) / 2)), new Vector3(w / 2, (TOP - BENCH) / 2, 0.16), turned);
    if (lamp) body.lamp(0, TOP - 0.25, 1.35, 0xffe4c6, 11, 5);
    body.place(b, place(BACK, 0), yaw); hung.place(b, place(BACK, 0), yaw, { shadow: false });
  });
  const door = runs(crib, { openings: gaps }).find((r) => r.gaps.some((g) => g.bottom < 1));
  if (door) { const p = new Part(); doorPump(p, door.gaps.find((g) => g.bottom < 1)!); p.place(b, door.matrix, 0, { shadow: false }); }
  niches(b);
  tally(b);
  corner(b);
  issueArch(b);
  shopFlood(b, [-77.0, 4.62, 2.2], [-70, 0.9, 4.4], 230, 0.44, 12, 5.05);
  shopFlood(b, [-66.75, 4.62, 2.0], [-73, 0.6, 3.6], 200, 0.42, 11, 5.05);
}

/** Beside each flight the wall is too steep to work at, so it carries what you only grab in passing. */
function niches(b: LevelBuilder) {
  terraces.forEach((t, side) => t.flights.forEach(({ from, to, high, low }, k) => {
    if (side === 0 && k === 0) return; // the rim's curve comes in here
    const yaw = Math.atan2(t.out[0], t.out[1]), w = TERRACE.flight + 0.02, p = new Part(), h = high + TOP - low, z = 0.13;
    p.add('black', box(w, h, 0.03, 0).translate(0, h / 2, 0.015));
    p.add('hullBlack', box(w - 0.07, h - 0.1, 0.03, 0.006).translate(0, h / 2, 0.075), { shade: 0.85 + 0.2 * hash(side, k), slide: true, wear: 0.5 });
    for (const e of [-1, 1]) p.add('steelDark', box(0.045, h, 0.12, 0.006).translate(e * (w / 2 - 0.022), h / 2, 0.08), { wear: 0.8 });
    for (const y of [0.03, h - 0.03]) p.add('steelDark', box(w - 0.09, 0.06, 0.11, 0.006).translate(0, y, 0.078), { wear: 0.8 });
    // A grab rail down the flight, on two standoffs.
    const rail = (y: number) => 0.92 + y;
    p.add('galv', tube([[-0.22, rail(high - low) - 0.0, 0.16], [-0.22, rail(high - low), 0.25], [0.22, rail(high - low), 0.25], [0.22, rail(high - low), 0.16]], 0.017, 10), { shade: 0.7 });
    const what = (side * 3 + k) % 6;
    if (what === 1 || what === 4) {
      // Extinguisher, on its bracket, with its sign over it.
      const y = 1.9; p.add('red', turn([[0, 0], [0.07, 0], [0.078, 0.012], [0.078, 0.4], [0.06, 0.45], [0.028, 0.47], [0.028, 0.5], [0, 0.5]], 22).translate(0, y, 0.2), { shade: 0.9, wear: 0.7 });
      p.add('brass', rod(0.018, 0.05, 10).translate(0, y + 0.5, 0.2)); p.add('steelDark', box(0.03, 0.022, 0.13, 0.004).rotateX(-0.2).translate(0, y + 0.56, 0.23), { wear: 1 }); p.add('rubber', tube([[0.02, y + 0.52, 0.2], [0.1, y + 0.5, 0.21], [0.115, y + 0.3, 0.21], [0.1, y + 0.1, 0.22]], 0.011, 8), { shade: 1.3 });
      for (const d of [0.1, 0.34]) p.add('steel', turn([[0.079, 0], [0.083, 0], [0.083, 0.024], [0.079, 0.024], [0.079, 0]], 22).translate(0, y + d, 0.2), { shade: 0.6 });
      p.decal({ kind: 'plate', title: 'CO₂', lines: ['ELECTRICAL ONLY'], w: 0.3, h: 0.12, color: 0x8c2a22 }, 0, y + 0.76, 0.092);
    } else {
      // Long bars, hooks and rakes standing in a tube rack, held by a chain.
      for (let i = 0; i < 4; i++) {
        const x = -0.17 + i * 0.113, l = 1.5 + 0.32 * hash(what, i), foot = 1.1;
        p.add('steelDark', rod(0.028, 0.16, 12).translate(x, foot - 0.02, z + 0.02), { wear: 1 });
        if (i === 1 && what % 2) { const q = new Part(); TOOLS.ladle(q, l + 0.1, 0.8, () => {}); p.merge(q, x, foot, z + 0.025, 0, 0, PI); }
        else {
          p.add('castSteel', rod(0.0125, l, 10).translate(x, foot, z + 0.02), { shade: 0.5 + 0.2 * hash(i, what), wear: 1 });
          p.add('castSteel', i % 2 ? box(0.05, 0.012, 0.03, 0.003).translate(x, foot + l, z + 0.03) : tube([[x, foot + l - 0.02, z + 0.02], [x, foot + l + 0.05, z + 0.03], [x + 0.03, foot + l + 0.09, z + 0.06], [x + 0.05, foot + l + 0.05, z + 0.09]], (t2) => 0.0125 - 0.006 * t2, 8), { shade: 0.6, wear: 1 });
        }
      }
      p.add('foundryOrange', box(w - 0.09, 0.05, 0.02, 0.004).translate(0, 1.72, z + 0.055), { shade: 0.9, wear: 1 }); for (const e of [-1, 1]) p.add('steel', hexBolt(0.012).translate(e * 0.21, 1.72, z + 0.065));
    }
    p.place(b, feet(t.at((from + to) / 2, 0.2), low), yaw, { shadow: false });
  }));
}

/** On the rim over the first flight: the tally. Every empty peg in the room has its tag's twin here, and nobody has come back to turn one over. */
function tally(b: LevelBuilder) {
  const p = new Part(), w = 1.7, y0 = 1.02, y1 = 2.3, at = polar(-69, -0.7, 10.6 * Math.cos((4.6 * PI) / 180), 125.2), l = Math.hypot(at[0] + 69, at[1] + 0.7), out: Point = [(-69 - at[0]) / l, (-0.7 - at[1]) / l];
  p.add('black', box(w, y1 - y0, 0.03, 0).translate(0, (y0 + y1) / 2, 0.015)); p.add('hullBlack', box(w - 0.08, y1 - y0 - 0.08, 0.024, 0.006).translate(0, (y0 + y1) / 2, 0.042), { shade: 0.7, slide: true, wear: 0.5 });
  for (const e of [-1, 1]) { p.add('hullBlack', box(0.055, y1 - y0, 0.085, 0.006).translate(e * (w / 2 - 0.0275), (y0 + y1) / 2, 0.0425), { wear: 0.7 }); p.add('hullBlack', box(w - 0.11, 0.055, 0.085, 0.006).translate(0, (y0 + y1) / 2 + e * ((y1 - y0) / 2 - 0.0275), 0.0425), { wear: 0.7 }); for (const y of [y0 + 0.06, 1.66, y1 - 0.06]) p.add('steel', hexBolt(0.013).translate(e * (w / 2 - 0.0275), y, 0.086), { shade: 0.75 }); }
  p.decal({ kind: 'stencil', text: 'SIGNED OUT', size: 0.13, color: 0xe2d6bb, worn: 0.35 }, 0, y1 - 0.17, 0.056);
  for (let r = 0; r < 3; r++) {
    const y = 1.93 - r * 0.29; p.add('steelDark', box(w - 0.16, 0.022, 0.03, 0.004).translate(0, y + 0.034, 0.068), { shade: 1.2, wear: 1 });
    for (let c = 0; c < 9; c++) {
      const x = (c - 4) * 0.168, k = r * 9 + c;
      if (hash(k, 77) < 0.4) tag(p, x, y, k); else p.add('brass', rod(0.0055, 0.05, 6).rotateX(PI / 2).translate(x, y + 0.026, 0.055), { shade: 0.7 });
    }
  }
  p.place(b, [at[0] + out[0] * 0.27, 2, at[1] + out[1] * 0.27], Math.atan2(out[0], out[1]), { shadow: false });
}

/** Where the last flight comes down there is room to turn but not to stand and work, so the shop's air main lives there: a receiver in
 * the corner, and a shallow panel of hoses to take as you pass. */
function corner(b: LevelBuilder) {
  const [a, c] = [crib[2], issue[1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], out: Point = [-u[1], u[0]], yaw = Math.atan2(out[0], out[1]);
  const p = new Part(), place = (s: number, d: number): V3 => [a[0] + u[0] * s + out[0] * d, 0, a[1] + u[1] * s + out[1] * d], tank = place(0.56, 0.46);
  const t = new Part();
  t.add('steelDark', rod(0.24, 0.05, 28)); t.add('foundryBlue', turn([[0, 0.05], [0.19, 0.05], [0.21, 0.1], [0.21, 1.32], [0.155, 1.46], [0.05, 1.5], [0, 1.5]], 28), { shade: 1.3, wear: 1 });
  for (const y of [0.34, 1.1]) t.add('steel', turn([[0.211, 0], [0.22, 0], [0.22, 0.045], [0.211, 0.045], [0.211, 0]], 28).translate(0, y, 0), { shade: 0.55 });
  t.add('steelDark', rod(0.045, 3.1, 14).translate(0, 1.48, 0), { shade: 1.2 }); for (const y of [1.56, 2.7, 3.9]) t.add('steelDark', turn([[0.045, 0], [0.085, 0], [0.085, 0.03], [0.045, 0.03]], 18).translate(0, y, 0), { wear: 1 });
  t.add('brass', rod(0.05, 0.13, 12).translate(0, 1.8, 0), { shade: 0.75 }); t.add('red', box(0.2, 0.02, 0.03, 0.006).translate(0.08, 1.88, 0.06), { wear: 1 });
  t.decal({ kind: 'plate', title: 'SHOP AIR', lines: ['8 BAR'], w: 0.2, h: 0.1 }, 0, 0.84, 0.212);
  t.place(b, tank, yaw);
  b.physics.addStaticBox(new Vector3(tank[0], 0.75, tank[2]), new Vector3(0.2, 0.75, 0.2), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw));
  const w = 1.42, z = 0.075;
  p.add('black', box(w, TOP, 0.03, 0).translate(0, TOP / 2, 0.015));
  for (const [y0, y1, shade] of [[0.12, 0.92, 0.95], [0.97, 2.3, 0.8]]) p.add('hullBlack', box(w - 0.1, y1 - y0, 0.03, 0.008).translate(0, (y0 + y1) / 2, 0.05), { shade, slide: true, wear: 0.6 });
  for (const e of [-1, 1]) p.add('steelDark', box(0.05, TOP, 0.09, 0.006).translate(e * (w / 2 - 0.025), TOP / 2, 0.045), { wear: 0.8 });
  for (const y of [0.06, 0.945, TOP - 0.05]) p.add('steelDark', box(w - 0.1, y > 2 ? 0.1 : 0.05, 0.09, 0.006).translate(0, y, 0.045), { wear: 0.8 });
  // Header, three drops with their cocks, and a hose coiled under each. The middle one is out.
  p.add('brass', rod(0.02, w - 0.06, 14).rotateZ(PI / 2).translate(w / 2 - 0.03, 2.2, z + 0.05), { shade: 0.7 });
  for (const [i, x] of [-0.46, 0, 0.46].entries()) {
    p.add('steel', box(0.07, 0.05, 0.07, 0.006).translate(x + 0.12, 2.2, z + 0.02), { shade: 0.7 }); p.add('brass', turn([[0, 0], [0.013, 0], [0.013, 0.09], [0.024, 0.1], [0.024, 0.16], [0.013, 0.17], [0.013, 0.22], [0, 0.22]], 12).translate(x, 1.98, z + 0.05), { shade: 0.8 });
    p.add('red', box(0.085, 0.014, 0.016, 0.004).rotateZ(i === 1 ? 0 : -1.4).translate(x + 0.02, 2.1, z + 0.08), { shade: 0.9 });
    p.add('steel', rod(0.012, 0.11, 8).rotateX(PI / 2).translate(x, 1.83, z)); if (i === 1) { p.decal({ kind: 'tag', title: 'OUT' }, x, 1.74, z + 0.075, 0, 0, 0.08); continue; }
    const q = new Part(); TOOLS.hose(q, 0.5, i ? 1 : 0, () => {}); p.merge(q, x, 1.84, z + 0.04, 0, 0, (hash(i, 9) - 0.5) * 0.1);
  }
  p.decal({ kind: 'stencil', text: 'AIR', size: 0.16, color: 0xd9cfb6, worn: 0.5 }, 0, 1.28, 0.066);
  p.decal({ kind: 'warning', title: 'BLEED LINE', text: 'BEFORE UNCOUPLING', w: 0.36, h: 0.18 }, 0, 0.56, 0.066);
  p.place(b, place(1.74, 0.27), yaw, { shadow: false });
  store(b, place(4.05, 0.27), yaw);
  stock(b, place(3.25, 0.27), yaw);
}

/** Beside the ramp's toe, where nobody could work on the level: bar stock on end, behind a chain. You take a length and go. */
function stock(b: LevelBuilder, at: V3, yaw: number) {
  const p = new Part(), w = 1.56, deep = 0.36, n = 17;
  p.add('black', box(w, 2.3, 0.03, 0).translate(0, 1.15, 0.015)); p.add('hullBlack', box(w - 0.1, 2.1, 0.03, 0.008).translate(0, 1.18, 0.045), { shade: 0.75, slide: true, wear: 0.6 });
  for (const e of [-1, 1]) { p.add('hullBlack', box(0.06, 2.42, 0.1, 0.006).translate(e * (w / 2 - 0.03), 1.21, 0.05), { wear: 0.7 }); p.add('hullBlack', box(0.045, 0.62, deep, 0.006).translate(e * (w / 2 - 0.0225), 0.31, deep / 2), { wear: 0.8 }); }
  p.add('steelDark', box(w - 0.09, 0.09, deep, 0.006).translate(0, 0.045, deep / 2), { wear: 1 });
  p.add('foundryOrange', box(w, 0.075, 0.022, 0.005).translate(0, 0.585, deep + 0.004), { slide: true, wear: 1 });
  p.add('steelDark', box(w - 0.09, 0.05, 0.05, 0.005).translate(0, 1.62, 0.1), { wear: 0.8 });
  for (let i = 0; i <= 5; i++) { const x = (i / 5 - 0.5) * (w - 0.16); p.add('steelDark', box(0.02, 0.05, 0.24, 0.004).translate(x, 1.62, 0.2), { wear: 1 }); p.add('steelDark', box(0.02, 0.44, deep - 0.03, 0.004).translate(x, 0.31, deep / 2), { shade: 0.9, wear: 0.8 }); }
  // Five pockets, a section to each: round, hex, copper, tube and square, all cut to different lengths.
  for (let i = 0; i < n * 2; i++) {
    const pocket = i % 5, x = ((pocket + 0.22 + 0.56 * hash(i, 1)) / 5 - 0.5) * (w - 0.16), z = 0.14 + 0.15 * hash(i, 2), l = 1.5 + 0.62 * hash(i, 3), r = [0.016, 0.02, 0.013, 0.023, 0.016][pocket], q = new Part();
    const paint = (['castSteel', 'steel', 'copper', 'galv', 'railSteel'] as const)[pocket], tone = { shade: 0.42 + 0.3 * hash(i, 4), wear: 0.6 };
    if (pocket === 4) q.add(paint, box(r * 2, l, r * 2, 0.003).translate(0, l / 2, 0), tone);
    else if (pocket === 3) q.add(paint, turn([[r, 0], [r, l], [r - 0.005, l], [r - 0.005, l - 0.09], [0, l - 0.09]], 14), tone);
    else q.add(paint, rod(r, l, pocket === 1 ? 6 : 12), tone);
    // Every stockroom paints the ends by grade, so a cut length can still be told apart.
    if (pocket !== 3) q.add((['red', 'foundryBlue', 'foundryAmber'] as const)[i % 3], rod(r * (pocket === 4 ? 1.44 : 1.03), 0.05, pocket === 4 ? 4 : 12).rotateY(pocket === 4 ? PI / 4 : 0).translate(0, l - 0.05, 0), { shade: 0.8, wear: 1 });
    p.merge(q, x, 0.092, z, 0, -0.03 - 0.02 * hash(i, 5), (hash(i, 6) - 0.5) * 0.035);
  }
  const q = new Part(); q.add('steel', tube([[-w / 2 + 0.05, 1.18, 0.1], [-w / 2 + 0.06, 1.17, deep], [-0.3, 1.1, deep + 0.02], [0.3, 1.1, deep + 0.02], [w / 2 - 0.06, 1.17, deep], [w / 2 - 0.05, 1.18, 0.1]], 0.009, 8), { shade: 0.7 }); p.merge(q, 0, 0, 0);
  p.add('hullBlack', box(w, 0.13, 0.03, 0.006).translate(0, 2.36, 0.11), { wear: 0.8 }); p.decal({ kind: 'stencil', text: 'BAR STOCK', size: 0.082, color: 0xe2d6bb, worn: 0.35 }, 0, 2.36, 0.128);
  for (const [i, text] of ['RD', 'HEX', 'CU', 'TUBE', 'SQ'].entries()) p.decal({ kind: 'stencil', text, size: 0.05, color: 0x1c1813, worn: 0.3 }, ((i + 0.5) / 5 - 0.5) * (w - 0.16), 0.585, deep + 0.0165);
  p.place(b, at, yaw);
  const turned = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw), off = (d: number, y: number) => new Vector3(at[0] + Math.sin(yaw) * d, y, at[2] + Math.cos(yaw) * d);
  b.physics.addStaticBox(off(0.08, 1.21), new Vector3(w / 2, 1.21, 0.32), turned);
}

/** Over the lower wall, where there is height to spare: what the crib keeps but seldom issues, on brackets off the posts. */
function store(b: LevelBuilder, at: V3, yaw: number) {
  const p = new Part(), long = 6.5, y = 3.14, deep = 0.46;
  for (let k = 0; k <= 4; k++) {
    const x = -long / 2 + (k * long) / 4;
    p.add('hullBlack', box(0.15, 4.62 - TOP + 0.08, 0.13, 0.008).translate(x, (4.62 + TOP) / 2, 0), { wear: 0.8 });
    p.add('steelDark', plate([[0, 0], [deep - 0.04, 0], [deep - 0.04, -0.045], [0.06, -0.36], [0, -0.36]], 0.03, { back: true, c: 0.004 }).rotateY(-PI / 2).translate(x + 0.015, y - 0.03, 0.06), { shade: 1.2, wear: 0.8 });
    for (const h of [2.62, 3.0, 4.3]) p.add('steel', hexBolt(0.017).translate(x, h, 0.066), { shade: 0.75 });
  }
  p.add('steelDark', box(long + 0.12, 0.035, deep, 0.005).translate(0, y - 0.015, 0.06 + deep / 2), { shade: 1.1, wear: 0.8 });
  p.add('foundryOrange', box(long + 0.13, 0.075, 0.016, 0.004).translate(0, y + 0.01, 0.06 + deep), { shade: 0.8, slide: true, wear: 1 });
  const crate = (x: number, w: number, h: number, seed: number, z = 0.29) => {
    const up = y + 0.005, n = Math.max(2, Math.round(h / 0.13)), tone = 0.26 + 0.16 * hash(seed);
    p.add('black', box(w - 0.05, h - 0.03, 0.3, 0).translate(x, up + h / 2, z));
    for (let i = 0; i < n; i++) p.add('patternTimber', box(w, h / n - 0.012, 0.018, 0.003).translate(x, up + ((i + 0.5) * h) / n, z + 0.158), { shade: tone + 0.12 * hash(seed, i), slide: true });
    for (const e of [-1, 1]) { p.add('patternTimber', box(0.05, h, 0.022, 0.003).translate(x + e * (w / 2 - 0.03), up + h / 2, z + 0.177), { shade: tone * 1.1, slide: true }); p.add('patternTimber', box(0.018, h, 0.33, 0.003).translate(x + e * (w / 2 - 0.009), up + h / 2, z), { shade: tone * 0.8, slide: true }); }
    p.add('patternTimber', box(w + 0.02, 0.02, 0.36, 0.003).translate(x, up + h + 0.01, z), { shade: tone, slide: true });
    p.decal({ kind: 'stencil', text: ['ROLLS', 'KEYS 40', 'DIE 12', 'BUSHES'][seed % 4], size: 0.075, color: 0x1c1813, worn: 0.35 }, x, up + h * 0.55, z + 0.169);
  };
  const spool = (x: number, r: number, paint: 'castSteel' | 'copper' | 'rubber') => {
    for (const z of [0.12, 0.42]) p.add('steelDark', turn([[0.03, 0], [r, 0], [r, 0.016], [0.03, 0.016]], 26).rotateX(PI / 2).translate(x, y + r + 0.005, z), { shade: 1.2, wear: 0.9 });
    for (let i = 0; i < 9; i++) p.add(paint, turn([[r * 0.72, -0.014], [r * 0.78, -0.009], [r * 0.78, 0.009], [r * 0.72, 0.014]], 24).rotateX(PI / 2).translate(x, y + r + 0.005, 0.155 + i * 0.031), { shade: 0.6 + 0.1 * (i % 2), wear: 0.4 });
  };
  crate(-2.82, 0.62, 0.42, 1); crate(-2.12, 0.5, 0.33, 2); toolbox(p, -2.14, y + 0.36, 0.3, 0.42, 'olive', 0.2);
  spool(-1.45, 0.23, 'castSteel'); spool(-0.95, 0.2, 'copper');
  toolbox(p, -0.32, y + 0.004, 0.3, 0.52, 'foundryBlue', 0.27); toolbox(p, 0.28, y + 0.004, 0.28, 0.44, 'charcoal', 0.24);
  crate(0.95, 0.56, 0.5, 4); spool(1.62, 0.25, 'rubber'); crate(2.26, 0.6, 0.36, 3); crate(2.88, 0.44, 0.52, 5);
  p.place(b, at, yaw, { shadow: false });
}
