// What you walk on in the Grand Atrium, drawn over the colliders in atrium.ts: the dark glossy deck, HALCYON's well and
// pedestal, the bridges and pylons, the walk round the hall with the deck's lavender line along its edge, the ramps, the
// command dais. Nothing here stops anybody.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { lathe } from '../../render/models';
import { deckGeo, floorPlan } from '../kit/floor';
import { glint } from '../kit/glints';
import { molding } from '../kit/molding';
import { Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { pulseLine } from '../kit/pulse';
import { box, plate, tube, turn, type V2 } from '../kit/shape';
import { slabGeometry, type Outline } from '../shared/blockout';
import { AC, stayAt, WALK } from './atrium-drum';
import { BOARD_POOL, BOARD_RED, boardGlow, hall } from './atrium-light';

/** Her column's light is her own: it doesn't dim with the hall. */
const HERS = { value: 1 };
const DECK_MAT = 'hall-deck';
const WHITE = 0xe4ecff, WARM = 0xffe6c4, AMBER = 0xffb45c, CYAN = 0x7fdcf0;
/** The octagon, and the hole the walk runs round. */
export const OCT: [number, number][] = [[-16, -61], [16, -61], [20, -65], [20, -97], [16, -101], [-16, -101], [-20, -97], [-20, -65]];
const IN = { x: 17, z0: -98, z1: -64 };
const WELL = 11, STEPS = 12, DAIS = 1.2;
const DAIS_PLAN: Outline = [[-14, -101], [14, -101], [14, -97], [9, -95], [-9, -95], [-14, -97]];

export function buildDeck(b: LevelBuilder) {
  // What shines down on it, for the reflections: her column first, then the lamps.
  const lights = new Part();
  glint(lights, [0, 2, AC], [0, 13, AC], 0x8fb0ff, 60, HERS);
  // The board, when it burns red: a pane of light four metres tall, taken as three lines.
  for (const y of [8.6, 10.2, 11.8]) glint(lights, [-5.4, y, -100.3], [5.4, y, -100.3], BOARD_RED, 420, boardGlow);
  for (const i of [1, 4, 6, 9]) { const [x, , z] = stayAt(i, 14.3); glint(lights, [x - 0.2, 11.4, z], [x + 0.2, 11.4, z], 0xdfe8ff, 70); }
  lights.place(b, [0, 0, 0]);
  floor(b);
  well(b);
  for (const s of [1, -1]) bridge(b, s);
  for (const x of [-3.6, 3.6]) for (const z of [-69.2, -92.8]) pylon().place(b, [x, 0, z]);
  walk(b);
  for (const s of [-1, 1]) ramp(b, s * 15.25);
  dais(b);
}

function floor(b: LevelBuilder) {
  floorPlan(b, {
    name: DECK_MAT, outline: OCT, levels: [0, DAIS], base: 'epoxy', upper: 3, under: 'epoxy',
    colors: { epoxy: 0x252b3d, rubber: 0x1d2130, slate: 0x232940, tread: 0x282d3d, grating: 0x363c4d },
    zones: [
      { finish: 'slate', shape: { rect: [-1.12, -70.05, 1.12, -60] }, why: 'The way in, to the bridge' },
      { finish: 'slate', shape: { rect: [-21, AC - 1.12, -11.05, AC + 1.12] }, why: 'The way to the Med-Deck' },
      { finish: 'slate', shape: { rect: [11.05, AC - 1.12, 21, AC + 1.12] }, why: 'The way to Cold Storage' },
      { finish: 'grating', alongZ: true, shape: { rect: [-1.5, -92, 1.5, -70.05] }, why: 'The bridges: light from the well comes through' },
      { finish: 'epoxy', shape: { disc: [0, AC, 3.3] }, why: 'The top of her pedestal' },
      { finish: 'slate', shape: { poly: DAIS_PLAN }, why: 'The command dais' },
      { finish: 'rubber', shape: { disc: [0, AC, WELL + 0.7] }, why: 'Grip round the rim of the well' },
      ...[-1, 1].flatMap((s) => [
        { finish: 'tread' as const, shape: { rect: s < 0 ? [-19.4, -96.5, -15.6, -84] : [15.6, -96.5, 19.4, -84] } as { rect: [number, number, number, number] }, why: 'Service bay: carts and the coolant manifolds' },
        { finish: 'tread' as const, shape: { rect: s < 0 ? [-14, -64, -5.9, -61] : [5.9, -64, 14, -61] } as { rect: [number, number, number, number] }, why: 'Under the coolant skids' },
      ]),
    ],
    traffic: [
      { path: [[0, -61], [0, -70]], width: 1.6 }, { path: [[-20, AC], [-11.5, AC], [-8.5, -89.5], [0, -93]], width: 1.4 }, { path: [[20, AC], [11.5, AC], [8.5, -89.5], [0, -93]], width: 1.4 },
      { path: [[0, -68], [-9, -72.5], [-12.5, AC]], width: 1.8, weight: 0.6 }, { path: [[0, -68], [9, -72.5], [12.5, AC]], width: 1.8, weight: 0.6 },
    ],
    wet: { film: 0.9, rough: 0.2, sky: 0x7f92c8, level: hall.level },
  });
  const hole = Array.from({ length: 144 }, (_, i): [number, number] => { const a = i / 144 * Math.PI * 2; return [Math.cos(a) * WELL, AC + Math.sin(a) * WELL]; });
  b.geo(DECK_MAT, slabGeometry(OCT, 0, 0.3, [hole]), { castShadow: false });
  const lines = new Part(), line = (x0: number, z0: number, x1: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0, m: V3 = [(x0 + x1) / 2, 0, (z0 + z1) / 2];
    lines.add('stainless', box(w + 0.05, 0.014, d + 0.05, 0.003, { open: ['-y'] }).translate(m[0], 0.005, m[2]), {});
    lines.lens(box(w, 0.012, d, 0.002, { open: ['-y'] }).translate(m[0], 0.012, m[2]), WHITE, 0.85);
  };
  for (const s of [-1, 1]) {
    for (const z of [AC - 1.28, AC + 1.28]) line(s < 0 ? -19.6 : 11.15, z - 0.05, s < 0 ? -11.15 : 19.6, z + 0.05);
    line(s * 1.28 - 0.05, -70, s * 1.28 + 0.05, -61.7);
  }
  lines.place(b, [0, 0, 0]);
}

/** Twelve treads down to her. Smooth resin, a bright nosing each, and lamps let into every other riser where people cross. */
function well(b: LevelBuilder) {
  const seg = 144, p = new Part();
  for (let k = 0; k < STEPS; k++) {
    const r = WELL - k * 0.5, top = -0.2 * k, tread = top - 0.2;
    deckGeo(b, DECK_MAT, lathe([[r, top - 0.045], [r, tread]], seg).translate(0, 0, AC));
    deckGeo(b, DECK_MAT, lathe([[r, tread], [r - 0.5, tread]], seg).translate(0, 0, AC));
    // The nosing overhangs a finger's breadth, so each step draws its own dark line below it.
    for (let q = 0; q < 8; q++) {
      const from = q * Math.PI / 4, n = Math.max(8, Math.round(r * 1.7));
      const arc = Array.from({ length: n + 1 }, (_, i): V3 => { const a = from + i / n * Math.PI / 4; return [Math.cos(a) * r, top, AC + Math.sin(a) * r]; });
      p.add(k % 4 === 0 ? 'pearlCool' : 'steelDark', molding(arc, [0, 1, 0], [[-0.012, -0.05], [-0.018, -0.006], [-0.012, 0.004], [0.05, 0.004], [0.055, 0]], { caps: false, coarse: 0.02 }), { shade: k % 4 === 0 ? 0.8 : 1 });
    }
    if (k % 4 === 0) for (let i = 0; i < 24; i++) {
      const a = (i + 0.5) / 24 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      if (Math.abs(x * r) > 2) p.add('amber', box(0.12, 0.004, 0.22, 0.001, { open: ['-y'] }).rotateY(-a).translate(x * (r - 0.26), tread + 0.003, AC + z * (r - 0.26)), {});
    }
    if (k % 2) continue;
    for (let side = 0; side < 4; side++) {
      const mid = side * Math.PI / 2 + Math.PI / 4;
      for (const o of [-0.62, 0.62]) {
        const n = 10, w = 0.17, at = (t: number): V3 => { const a = mid + o + t * w; return [Math.cos(a) * (r - 0.004), top - 0.1, AC + Math.sin(a) * (r - 0.004)]; }, face = (t: number): V3 => { const a = mid + o + t * w; return [-Math.cos(a), 0, -Math.sin(a)]; };
        const ts = Array.from({ length: n + 1 }, (_, i) => i / n * 2 - 1);
        p.lens(molding(ts.map(at), ts.map(face), [[-0.014, -0.004], [-0.014, 0.006], [0.014, 0.006], [0.014, -0.004]], { coarse: 0.003 }), 0xffc88a, 1.5);
      }
    }
  }
  deckGeo(b, DECK_MAT, lathe([[5, -2.4], [0, -2.4]], seg).translate(0, 0, AC));
  // The pedestal: a dark drum in panels, its bus bars standing round it, and the collar her bridges land on.
  const foot: V2[] = [[3.12, -2.4], [3.12, -2.22], [3.02, -2.16], [3.0, -1.1], [3.1, -1.0], [3.35, -0.9], [3.35, -0.62], [3.33, -0.6], [3.33, -0.37], [3.35, -0.35], [3.35, -0.12], [3.2, -0.005]];
  p.add('plum', turn(foot, 72).translate(0, 0, AC), {});
  deckGeo(b, DECK_MAT, lathe([[3.2, -0.004], [0, -0.004]], 72).translate(0, 0, AC));
  for (let k = 0; k < 20; k++) {
    const a = (k + 0.5) / 20 * Math.PI * 2, q = new Part();
    q.add('ink', plate([[-0.38, -2.1], [0.38, -2.1], [0.38, -1.16], [-0.38, -1.16]], 0.04, { c: 0.012 }).translate(0, 0, 0.045), { slide: true });
    for (const s of [-1, 1]) for (const y of [-2.02, -1.24]) q.add('stainless', hexBolt(0.014).translate(s * 0.31, y, 0.045), {});
    p.merge(q, Math.sin(a) * 3.0, 0, AC + Math.cos(a) * 3.0, a);
    const c = k / 20 * Math.PI * 2, bar = new Part();
    bar.add('steelDark', box(0.17, 1.2, 0.2, 0.02).translate(0, -1.68, 0.08), {});
    bar.add('stainless', box(0.05, 0.9, 0.05, 0.01).translate(0, -1.62, 0.2), {});
    bar.add('gold', box(0.19, 0.06, 0.22, 0.01).translate(0, -1.2, 0.08), {});
    p.merge(bar, Math.sin(c) * 3.02, 0, AC + Math.cos(c) * 3.02, c);
  }
  p.place(b, [0, 0, 0]);
}

/** Entry to core, or core to dais: grating between two lit edges, on dark girders. `s` is the side of the core it is on. */
function bridge(b: LevelBuilder, s: number) {
  const near = 3.05, far = 10.95, L = far - near, p = new Part(), DIAPHRAGM = 5.15;
  b.geo(DECK_MAT, slabGeometry(s > 0 ? [[-1.5, AC + near], [1.5, AC + near], [1.5, AC + far], [-1.5, AC + far]] : [[-1.5, AC - far], [1.5, AC - far], [1.5, AC - near], [-1.5, AC - near]], 0, 0.05));
  // Built along z from the core outward.
  const m = near + L / 2;
  p.add('pearlCool', box(2.8, 0.03, L, 0.004, { open: ['+y'] }).translate(0, -0.1, m), { shade: 0.6 });
  for (const e of [-1, 1]) {
    p.add('plum', box(0.12, 0.62, L, 0.015).translate(e * 1.55, -0.34, m), {});
    p.add('steelDark', box(0.16, 0.05, L, 0.01).translate(e * 1.56, -0.66, m), {});
    p.add('stainless', box(0.1, 0.03, L, 0.006).translate(e * 1.56, -0.012, m), {});
    p.lens(box(0.02, 0.075, L - 0.04, 0.003).translate(e * 1.622, -0.09, m), WARM, 1.5);
    for (let z = near + 0.4; z < far; z += 0.42) p.add('steelDark', box(0.03, 0.34, 0.06, 0.006, { open: [e > 0 ? '-x' : '+x'] }).translate(e * 1.62, -0.42, z), {});
    p.add('pearlCool', box(0.3, 1.6, 0.3, 0.03).translate(e * 1.05, -1.16, 6.7), { shade: 0.7 }); p.add('plum', box(0.42, 0.1, 0.42, 0.02).translate(e * 1.05, -1.75, 6.7), {});
  }
  // The plate that closes the wedge where the steps climb to meet the deck.
  const y0 = -(WELL - DIAPHRAGM - 0.04) * 0.4 - 0.02, h = -0.12 - y0;
  p.add('ink', plate([[-1.48, y0], [1.48, y0], [1.48, y0 + h], [-1.48, y0 + h]], 0.05, { c: 0.01 }).rotateY(Math.PI).translate(0, 0, DIAPHRAGM - 0.01), {});
  for (const x of [-1.05, -0.35, 0.35, 1.05]) p.add('plum', box(0.08, h - 0.16, 0.05, 0.01).translate(x, y0 + h / 2, DIAPHRAGM - 0.04), {});
  p.lens(box(2.5, 0.035, 0.012, 0.003).translate(0, -0.5, DIAPHRAGM - 0.07), WARM, 0.8);
  p.place(b, [0, 0, AC], s > 0 ? 0 : Math.PI);
}

/** The four dark pylons at the bridge ends, each with a warm white cap. */
function pylon(): Part {
  const p = new Part();
  p.add('plum', turn([[0.5, 0], [0.5, 0.2], [0.47, 0.25], [0.47, 0.33], [0.42, 0.38], [0.4, 0.42]], 40), {});
  p.add('ink', turn([[0.38, 0.4], [0.38, 1.62], [0.37, 1.64], [0.38, 1.66], [0.38, 2.86], [0.37, 2.88], [0.38, 2.9], [0.38, 3.5], [0.41, 3.54], [0.42, 3.6]], 40), {});
  p.lens(turn([[0.425, 3.62], [0.43, 3.65], [0.43, 3.85], [0.425, 3.88]], 40), WARM, 2.1);
  p.add('plum', turn([[0.42, 3.86], [0.45, 3.89], [0.45, 3.95], [0.41, 3.99], [0.3, 4.02], [0, 4.03]], 40), {});
  p.add('stainless', turn([[0.42, 3.575], [0.445, 3.59], [0.445, 3.61], [0.42, 3.625]], 40), {});
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.add('stainless', hexBolt(0.018).rotateX(-Math.PI / 2).translate(Math.cos(a) * 0.485, 0.2, Math.sin(a) * 0.485), {}); }
  glint(p, [0, 3.62, 0], [0, 3.88, 0], WARM, 9);
  return p;
}

/** The walk at +6: grating above, pale ribs below, and along its edge the deck's lavender line under a solid parapet. */
function walk(b: LevelBuilder) {
  const { x, z0, z1 } = IN, hole: Outline = [[-x, z1], [x, z1], [x, z0], [-x, z0]], p = new Part(), y = WALK;
  const flip = (o: Outline) => o.map(([a, c]): V2 => [a, c]).reverse();
  // Punched plate in the room's own paint: the deck's floor would mirror lamps that hang on the parapet's far side.
  p.add('deckPerf', plate(OCT.map(([a, c]): V2 => [a, -c]), 0.03, { c: 0, holes: [hole.map(([a, c]): V2 => [a, -c])] }).rotateX(-Math.PI / 2).translate(0, y, 0), {});
  for (const s of [-1, 1]) for (let z = -97; z < -65; z += 2.5) p.add('steelDark', box(2.9, 0.006, 0.05, 0.002, { open: ['-y'] }).translate(s * 18.5, y + 0.002, z), {});
  for (const z of [-62.5, -99.5]) for (let c = -13.75; c < 15; c += 2.5) p.add('steelDark', box(0.05, 0.006, 2.9, 0.002, { open: ['-y'] }).translate(c, y + 0.002, z), {});
  p.add('pearlCool', plate(flip(OCT), 0.02, { c: 0, holes: [flip(hole)] }).rotateX(Math.PI / 2).translate(0, y - 0.3, 0), { shade: 0.72 });
  const under = (cx: number, cz: number, w: number, d: number) => {
    p.add('pearlCool', box(w, 0.13, d, 0.02, { open: ['+y'] }).translate(cx, y - 0.365, cz), {});
  };
  for (const s of [-1, 1]) for (let z = -96; z <= -66; z += 2.5) under(s * 18.5, z, 2.9, 0.16);
  for (const z of [-62.5, -99.5]) for (let c = -15; c <= 15; c += 2.5) under(c, z, 0.16, 2.9);
  // A row of small lamps down the middle of the soffit; they light the wall under the walk and lie in the floor.
  const soffit = (cx: number, cz: number, turn: number) => {
    p.add('pearl', box(0.9, 0.05, 0.22, 0.015).translate(0, 0, 0).rotateY(turn).translate(cx, y - 0.33, cz), {});
    p.lens(box(0.8, 0.012, 0.13, 0.003).rotateY(turn).translate(cx, y - 0.36, cz), WHITE, 2.4);
    p.wash(0xaec2f0, 0.3, 3, 3, cx, y - 0.306, cz, 0, Math.PI / 2);
    glint(p, [cx - 0.4 * Math.cos(turn), y - 0.36, cz], [cx + 0.4 * Math.cos(turn), y - 0.36, cz + 0.4 * Math.sin(turn)], WHITE, 7);
  };
  for (const s of [-1, 1]) { for (const z of [-92.25, -87.25, -74.75, -69.75]) soffit(s * 18.6, z, Math.PI / 2); for (const c of [-11.25, -3.75, 3.75, 11.25]) if (s > 0 || Math.abs(c) > 8) soffit(c, s > 0 ? -62.4 : -99.6, 0); }
  // Each side of the parapet, seen from the hall: [from, to] with the hall on the +z side of its frame.
  const sides: [V2, V2][] = [[[-x, z0], [x, z0]], [[x, z0], [x, z1]], [[14, z1], [-14, z1]], [[-x, z1], [-x, z0]]];
  for (const [a, c] of sides) {
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), q = new Part(), yaw = -Math.atan2(dz, dx), north = a[1] === z0 && c[1] === z0;
    parapet(q, L);
    for (let s = 2.4, i = 0; s < L - 1; s += (L - 4.8) / Math.round((L - 4.8) / 4.9), i++) {
      const wx = a[0] + dx * s / L, wz = a[1] + dz * s / L;
      // None where it would stand in front of the board or a vault map.
      if ((north && Math.abs(wx) < 9.6) || (Math.abs(wx) > 16 && Math.abs(wz - AC) < 2.6)) continue;
      lantern(q, s);
    }
    q.place(b, [a[0], y, a[1]], yaw);
  }
  // The fascia's south side runs on past the ramps' heads.
  for (const s of [-1, 1]) { const q = new Part(); fascia(q, 3); q.place(b, [s > 0 ? x : -14, y, z1], Math.PI); }
  for (const s of [-1, 1]) { for (let z = -95; z < -60; z += 10) post(p, s * 18.5, z); }
  for (let c = -15; c <= 15; c += 10) { post(p, c, -62.5); post(p, c, -99.5); }
  p.place(b, [0, 0, 0]);
}
function fascia(q: Part, L: number) {
  const at = (h: number, out: number): V3[] => [[0, h, out], [L, h, out]];
  q.add('plum', molding(at(-0.13, 0.05), [0, 0, 1], [[-0.27, 0], [-0.27, 0.07], [-0.22, 0.12], [0.22, 0.12], [0.27, 0.07], [0.27, 0]]), {});
  pulseLine(q, at(-0.13, 0.185), [0, 0, 1], { width: 0.07, strength: 2, channel: 'pearlCool', glow: [0.4, 0.2] });
}
function parapet(q: Part, L: number) {
  const n = Math.round(L / 2.1), w = L / n, H = 1.05;
  fascia(q, L);
  q.add('black', box(L, H - 0.05, 0.05, 0.002).translate(L / 2, H / 2 - 0.02, 0), {});
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5) * w, half = w / 2 - 0.03;
    q.add('ink', plate([[-half, 0.2], [half, 0.2], [half, H - 0.12], [-half, H - 0.12]], 0.03, { c: 0.008 }).translate(m, 0, 0.055), { slide: true });
    q.add('pearl', plate([[-half - 0.022, 0.03], [half + 0.022, 0.03], [half + 0.022, H - 0.1], [-half - 0.022, H - 0.1]], 0.03, { c: 0.008 }).rotateY(Math.PI).translate(m, 0, -0.05), { slide: true });
    for (const s of [-1, 1]) for (const h of [0.14, H - 0.2]) q.add('stainless', hexBolt(0.016).rotateY(Math.PI).translate(m + s * (half - 0.07), h, -0.05), {});
    q.add('steelDark', box(0.05, H - 0.2, 0.05, 0.008).translate(i * w + 0.025, H / 2 + 0.05, 0.085), {});
  }
  for (const h of [0.42, 0.68]) q.add('steelDark', tube([[0, h, 0.1], [L, h, 0.1]], 0.014, 8, { swap: true }), {});
  // A rail to lean on.
  q.add('pearlCool', box(L, 0.05, 0.17, 0.015).translate(L / 2, H - 0.045, 0), {});
  q.add('gold', tube([[0, H - 0.005, 0.03], [L, H - 0.005, 0.03]], 0.036, 12, { swap: true }), {});
}
function lantern(q: Part, x: number) {
  q.add('steelDark', box(0.18, 0.05, 0.12, 0.01).translate(x, 0.97, 0.13), {}); q.add('steelDark', box(0.18, 0.03, 0.12, 0.008).translate(x, 0.74, 0.13), {});
  q.lens(box(0.14, 0.18, 0.1, 0.012).translate(x, 0.85, 0.13), 0xffa040, 3.4);
  q.wash(AMBER, 0.3, 0.8, 0.8, x, 0.8, 0.09);
  glint(q, [x - 0.06, 0.85, 0.15], [x + 0.06, 0.85, 0.15], AMBER, 5);
}
/** A pearl post from the deck to the walk. */
function post(p: Part, x: number, z: number) {
  const h = WALK - 0.3;
  p.add('pearlCool', box(0.4, h - 0.3, 0.4, 0.035).translate(x, h / 2, z), { slide: true });
  for (let i = 0; i < 4; i++) { const q = new Part(); q.add('ink', plate([[-0.07, 0.55], [0.07, 0.55], [0.07, h - 0.6], [-0.07, h - 0.6]], 0.012, { c: 0.004 }).translate(0, 0, 0.207), {}); for (const y of [0.42, h - 0.46]) for (const s of [-1, 1]) q.add('stainless', hexBolt(0.016).translate(s * 0.12, y, 0.2), {}); p.merge(q, x, 0, z, i * Math.PI / 2); }
  p.add('plum', box(0.54, 0.26, 0.54, 0.05).translate(x, 0.13, z), {}); p.add('pearl', box(0.56, 0.16, 0.56, 0.05).translate(x, h - 0.08, z), {});
}

function ramp(b: LevelBuilder, x: number) {
  const run = 13, rise = 6, L = Math.hypot(run, rise), tan = rise / run, a = Math.atan(tan), p = new Part(), W = 1.25;
  // x climbs. The frame leans for what lies on the slab, and stands upright for the rest.
  const lean = new THREE.Matrix4().makeRotationZ(a), up = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, 0, -77);
  deckGeo(b, DECK_MAT, new THREE.BoxGeometry(L, 0.1, 2 * W - 0.1).translate(L / 2, -0.05, 0).applyMatrix4(lean).applyMatrix4(up));
  const q = new Part();
  q.add('pearlCool', box(L, 0.02, 2 * W - 0.1, 0.002, { open: ['+y'] }).translate(L / 2, -0.28, 0), { shade: 0.65 });
  for (let s = 6.4; s < L - 0.3; s += 1.6) q.add('pearlCool', box(0.12, 0.1, 2 * W - 0.1, 0.02, { open: ['+y'] }).translate(s, -0.33, 0), {});
  for (let s = 0.5; s < L - 0.3; s += 0.5) q.add('steelDark', box(0.03, 0.005, 2 * W - 0.24, 0.0015, { open: ['-y'] }).translate(s, 0.002, 0), {});
  for (const e of [-1, 1]) {
    q.add('plum', box(L, 0.34, 0.07, 0.012).translate(L / 2, -0.14, e * (W + 0.02)), {});
    q.lens(box(L - 0.5, 0.022, 0.008, 0.002).translate(L / 2, 0.012, e * (W - 0.045)), WHITE, 0.8);
  }
  p.mergeAt(q, lean);
  const H = 0.97, n = 9, step = run / n;
  for (const e of [-1, 1]) {
    const z = e * (W + 0.05), rail = (h: number, r: number, paint: 'gold' | 'steelDark') => p.add(paint, tube([[0, h, z], [run, rise + h, z]], r, 12, { swap: true, caps: true }), {});
    rail(H, 0.034, 'gold'); rail(0.72, 0.014, 'steelDark'); rail(0.5, 0.014, 'steelDark');
    for (let i = 0; i <= n; i++) p.add('steelDark', box(0.05, H - 0.02, 0.05, 0.008).translate(Math.min(run - 0.03, Math.max(0.03, i * step)), i * step * tan + H / 2, z), {});
    for (let i = 0; i < n; i++) { const c = (i + 0.5) * step, w = step / 2 - 0.05, y = c * tan; p.add('ink', plate([[-w, 0.1 - w * tan], [w, 0.1 + w * tan], [w, 0.9 + w * tan], [-w, 0.9 - w * tan]], 0.03, { back: true, c: 0.006 }).translate(c, y, z + 0.015), { slide: true }); }
    // The closed cheek under its foot.
    const s0 = 0.75, S = 5.4, cheek: V2[] = [[s0, 0], [S, 0], [S, S * tan - 0.3], [s0, s0 * tan - 0.3]];
    p.add('ink', plate(e > 0 ? cheek : cheek.map(([u, v]): V2 => [-u, v]).reverse(), 0.03, { c: 0.008 }).rotateY(e > 0 ? 0 : Math.PI).translate(0, 0, e * (W - 0.02)), {});
  }
  p.add('plum', box(0.06, 5.4 * tan - 0.3, 2 * W - 0.06, 0.01).translate(5.4, (5.4 * tan - 0.3) / 2, 0), {});
  p.place(b, [x, 0, -77], -Math.PI / 2);
}

/** The command dais: panelled face, the amber line along its lip, and the three flights. */
function dais(b: LevelBuilder) {
  deckGeo(b, DECK_MAT, slabGeometry(DAIS_PLAN, DAIS, 0.08));
  const face = (a: V2, c: V2) => {
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 1.25)), w = L / n, p = new Part();
    p.add('black', box(L, 1.1, 0.02, 0.001, { open: ['-z'] }).translate(L / 2, 0.55, -0.02), {});
    for (let i = 0; i < n; i++) {
      p.add('ink', plate([[-w / 2 + 0.012, 0.16], [w / 2 - 0.012, 0.16], [w / 2 - 0.012, 0.86], [-w / 2 + 0.012, 0.86]], 0.04, { c: 0.012 }).translate((i + 0.5) * w, 0, 0.02), { slide: true });
      p.add('stainless', hexBolt(0.014).translate((i + 0.06) * w + 0.03, 0.8, 0.02), {});
    }
    p.add('plum', box(L, 0.16, 0.08, 0.015).translate(L / 2, 0.08, 0.02), {});
    p.add('plum', molding([[0, 1.03, 0], [L, 1.03, 0]], [0, 0, 1], [[-0.15, 0], [-0.15, 0.05], [-0.12, 0.08], [0.13, 0.08], [0.165, 0.05], [0.165, 0]]), {});
    p.add('stainless', box(L, 0.012, 0.08, 0.003).translate(L / 2, DAIS + 0.001, 0.01), {});
    p.lens(box(L - 0.04, 0.05, 0.012, 0.003).translate(L / 2, 1.02, 0.085), AMBER, 1.5);
    glint(p, [0.2, 1.02, 0.1], [L - 0.2, 1.02, 0.1], AMBER, 1.2);
    p.wash(AMBER, 0.09, L + 0.4, 0.9, L / 2, 0.84, 0.045);
    p.place(b, [a[0], 0, a[1]], -Math.atan2(dz, dx));
  };
  face([-14, -101], [-14, -99]); face([-14, -97], [-9, -95]); face([-9, -95], [-3, -95]); face([3, -95], [9, -95]); face([9, -95], [14, -97]); face([14, -99], [14, -101]);
  // The board's red, as the room gives it back: streaks in the floor below the lip, pools on the wall each side of the door.
  const red = new Part();
  for (const s of [-1, 1]) {
    for (const x of [4.1, 6, 7.9]) glint(red, [s * (x - 0.12), 1.02, -94.9], [s * (x + 0.12), 1.02, -94.9], BOARD_POOL, 6, boardGlow);
    glint(red, [s * 11.4, 1.02, -95.8], [s * 11.6, 1.02, -95.9], BOARD_POOL, 6, boardGlow);
    red.wash(BOARD_POOL, 0.19, 11, 7, s * 9.6, 4, -100.42);
  }
  red.place(b, [0, 0, 0]);
  // Beyond the dais's ends the hall's wall goes on down to the deck.
  const low = new Part();
  for (const s of [-1, 1]) {
    low.add('ink', box(2.1, 1.24, 0.04, 0.004, { open: ['-z'] }).translate(s * 15.05, 0.6, -100.99), {});
    low.add('plum', box(2.0, 0.34, 0.1, 0.02, { open: ['-z', '-y'] }).translate(s * 15.0, 0.17, -100.93), {});
  }
  low.place(b, [0, 0, 0]);
  for (const [w, x, z, yaw] of [[6, 0, -93.2, 0], [2, -15.8, -98, -Math.PI / 2], [2, 15.8, -98, Math.PI / 2]] as const) {
    stair(w).place(b, [x, 0, z], yaw);
    // The last riser is the dais's own edge, which has no face there. (Its own part: joined to the flight, a plane it shares
    // with anything moves every tread with it.)
    const top = new Part();
    top.add('ink', box(w - 0.13, 0.22, 0.03, 0.004, { open: ['-y', '-z'] }).translate(0, DAIS - 0.121, -1.807), {});
    top.add('pearlCool', box(w - 0.13, 0.034, 0.045, 0.008).translate(0, DAIS - 0.004, -1.809), { shade: 0.85 });
    top.place(b, [x, 0, z], yaw);
  }
  table().place(b, [0, DAIS, -97.6]);
}
/** Six steps up to the dais, climbing toward -z. */
function stair(width: number): Part {
  const p = new Part(), run = 1.8, n = 6, going = run / n, up = DAIS / n;
  for (let i = 0; i < n; i++) {
    const top = i * up + 0.012, z = -(i + 0.5) * going;
    p.add('ink', box(width - 0.1, top + 0.03, going, 0.004, { open: ['-y'] }).translate(0, (top - 0.03) / 2, z), {});
    p.add('rubber', box(width - 0.3, 0.008, going - 0.09, 0.002, { open: ['-y'] }).translate(0, top + 0.003, z - 0.03), {});
    p.add('pearlCool', box(width - 0.1, 0.035, 0.045, 0.008).translate(0, top - 0.012, z + going / 2 - 0.018), { shade: 0.85 });
    if (i % 2) for (const s of [-1, 1]) p.lens(box(0.3, 0.03, 0.01, 0.003).translate(s * (width / 2 - 0.34), top - 0.09, z + going / 2 + 0.006), 0xffc88a, 1.6);
  }
  for (const s of [-1, 1]) {
    const cheek: V2[] = [[0, 0], [run, 0], [run, DAIS], [run - 0.02, DAIS + 0.03], [0, 0.08]];
    p.add('plum', plate(cheek, 0.06, { back: true, c: 0.01 }).rotateY(Math.PI / 2).translate(s * (width / 2 - 0.02) - 0.03, 0, 0), {});
  }
  return p;
}
/** The planning table: a projector's glass in a padded pearl top, on a dark waisted body. */
function table(): Part {
  const p = new Part();
  p.add('plum', box(2.4, 0.12, 1.4, 0.04).translate(0, 0.06, 0), {});
  p.add('ink', box(2.2, 0.56, 1.2, 0.05).translate(0, 0.4, 0), {});
  for (const s of [-1, 1]) {
    for (const x of [-0.72, 0, 0.72]) { const q = new Part(); q.add('plum', plate([[-0.32, 0.18], [0.32, 0.18], [0.32, 0.6], [-0.32, 0.6]], 0.03, { c: 0.012 }), {}); q.add('steelDark', box(0.2, 0.03, 0.03, 0.006).translate(0, 0.54, 0.02), {}); p.merge(q, s * x, 0, s * 0.62, s > 0 ? 0 : Math.PI); }
    p.lens(box(0.02, 0.05, 1.5, 0.004).translate(s * 1.352, 0.8, 0), 0xa9c7ff, 1.4);
  }
  p.add('plum', box(2.7, 0.1, 1.7, 0.045).translate(0, 0.79, 0), {});
  p.add('steelDark', box(2.42, 0.012, 1.42, 0.004, { open: ['-y'] }).translate(0, 0.845, 0), {});
  // Dark glass, faintly lit: what stands on it is drawn in pale blue lines.
  p.add('ink', box(2.3, 0.006, 1.3, 0.002, { open: ['-y'] }).translate(0, 0.853, 0), {});
  p.wash(0x5f8fe0, 0.3, 3.4, 2.4, 0, 0.862, 0, 0, -Math.PI / 2);
  return p;
}

/** A grav lift's plate: pearl collar, eight wound magnets, and cyan rings that point the way you will fly. */
export function liftPlate(from: V3, to: V3): Part {
  const p = new Part(), k = 1.5;
  p.add('charcoal', turn([[1.3, 0], [1.3, 0.03], [1.22, 0.085], [1.08, 0.095], [1.02, 0.05]], 48), {});
  p.add('pearlCool', turn([[1.235, 0.076], [1.235, 0.088], [1.2, 0.093], [1.2, 0.084]], 48), { shade: 0.8 });
  p.add('steelDark', turn([[1.03, 0.05], [0, 0.04]], 40), {});
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; p.add('amber', box(0.1, 0.004, 0.16, 0.001, { open: ['-y'] }).rotateY(-a).translate(Math.cos(a) * 1.15, 0.0925, Math.sin(a) * 1.15), {}); }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + Math.PI / 8, q = new Part();
    q.add('copper', box(0.3, 0.07, 0.15, 0.02).translate(0, 0.075, 0), {}); q.add('steelDark', box(0.34, 0.025, 0.2, 0.008).translate(0, 0.12, 0), {});
    p.merge(q, Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86, -a + Math.PI / 2);
  }
  for (const [r0, r1, s] of [[0.62, 0.7, 1], [0.4, 0.44, 0.7], [0.12, 0.18, 1.2]] as const) p.lens(turn([[r1, 0.045], [r1, 0.057], [r0, 0.057], [r0, 0.045]], 40), CYAN, k * s);
  const dx = to[0] - from[0], dz = to[2] - from[2];
  if (Math.hypot(dx, dz) > 0.5) for (const off of [-0.1, 0.12]) for (const s of [-1, 1]) p.lens(box(0.05, 0.012, 0.24, 0.004).rotateY(-s * 0.7).translate(s * 0.08, 0.06, off + 0.02).rotateY(Math.atan2(dx, dz)), CYAN, k * 1.2);
  return p;
}
