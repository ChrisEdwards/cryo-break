// The Header Stair (picture HS1): five metres of deck between two banks of plumbing close enough to touch, under ribs
// that arch over you. The walls stand back behind the pipes, so what you brush past are the mains themselves; the floor is
// as wide as the blockout's. It is built once along x and used for both legs of the corner.
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { ceiling } from './kit/ceiling';
import { AMBER, bulkhead, growStrip, JADE, mount, panelLight, ROSE } from './kit/fixtures';
import { conduit } from './kit/access';
import { deck, floorPlan } from './kit/floor';
import { fringe, glaze, rime, skirt } from './kit/ice';
import { controlBox, nameplate } from './kit/machines';
import { hash, Part, pick } from './kit/paint';
import { cableTray, flange, gauge, pipe, sightGlass, valve } from './kit/pipes';
import { bend, box, plate, turn, type V2 } from './kit/shape';
import { clad, onSurface, vaultWall } from './kit/surface';
import { SAGE_WALL, walls } from './kit/walls';
import { HEADER_WIDTH, HEADER_Z, PUMP_ENTRY } from './pump-layout';
import { TENDING_DECK } from './tower-layout';

export const HEADER_ROOF = TENDING_DECK + 4.25;
const Y = TENDING_DECK, H = HEADER_ROOF - Y;
/** The face you can touch, and the wall behind the pipes, from the centre line. */
const CLEAR = HEADER_WIDTH / 2 - 0.16, BACK = 3.24;
/** Half width of the flat crown, where the trays and the lights are. */
const CROWN = 1.24, BAY = 3.2;
const DECK_NAME = 'header-stair-deck';

/** Half of the arch, from the floor up over to the crown: [z, y] on the +z side. */
const arch = (s: 1 | -1): V2[] => {
  const r = BACK - CROWN, up = H - 0.1 - r;
  return ([[BACK, 0], [BACK, up], ...bend(CROWN, up, r, 0, Math.PI / 2, 10).slice(1)] as V2[]).map(([z, y]): V2 => [z * s, y]);
};

interface Bank { side: 1 | -1; x0: number; x1: number; seed: number; label: string; /** Leave the bank out here: something stands in it. */ gap?: [number, number] }
/** One side of the passage: the wall, its ribs, two mains on cast stands and everything that branches off them. */
function bank(p: Part, { side: s, x0, x1, seed, label, gap }: Bank) {
  const L = x1 - x0, wall = vaultWall(arch(s), L, [0, 1.6]), q = new Part(), out: V3 = [0, 0, -s];
  const height = wall.height, pitch = L / Math.max(1, Math.round(L / BAY));
  clad(q, wall, { pitch, rows: [1.45, 2.55, height - 1.35], seed, rib: [0.26, 0.17], frost: 0.2, paint: 'sage', frame: 'aluminiumDark', metal: 'aluminium', panel: (_, row) => row === 3 ? 'quilt' : undefined });
  for (let i = 0; i < Math.round(L / pitch); i++) {
    const at = (i + 0.5) * pitch;
    if (hash(seed, i, 2) < 0.62) { const g = new Part(); glaze(g, pick(0.8, 1.7, seed, i), pick(0.7, 1.5, seed, i, 1), 0, 0, 0, seed + i, { thick: 0.3 }); q.mergeAt(g, onSurface(wall, at + pick(-0.4, 0.4, seed, i, 4), pick(2.7, 3.3, seed, i, 5), 0.056)); }
    if (i % 2 === (s > 0 ? 0 : 1)) q.mergeAt(growStrip(0.9, { color: ROSE, strength: 3.4, frost: 0.2, wash: [0.8, 0.4] }), onSurface(wall, at, height - 1.75, 0.055));
  }
  p.merge(q, x0, 0, 0);

  // The mains. The big one is at elbow height, the teal one at your shin; both stop a hand short of the clear way.
  const R = 0.4, r = 0.29, zR = s * (CLEAR + R + 0.05), zr = s * (CLEAR + r + 0.1), yR = 1.16, yr = 0.42;
  const big = pipe(p, [[x0 + 0.02, yR, zR], [x1 - 0.02, yR, zR]], R, { paint: 'pvcWhite', joint: 'castGrey', flange: BAY, seg: 28, frost: 0.34, caps: true, ice: 0.55, seed, label: { text: label, every: BAY * 2, out } });
  const low = pipe(p, [[x0 + 0.02, yr, zr], [x1 - 0.02, yr, zr]], r, { paint: 'pvcTeal', joint: 'castTeal', flange: BAY, seg: 24, frost: 0.3, caps: true, ice: 0.4, seed: seed + 1, label: { text: 'FEED', every: BAY * 2, out } });
  rime(p, [x0 + 0.2, yR + R - 0.01, zR], [x1 - 0.2, yR + R - 0.01, zR], { r: 0.06, seed, cover: 0.6 });
  for (let i = 0; (i + 0.5) * BAY < L; i++) {
    const x = (i + 0.5) * BAY, at = x0 + x, off = gap && at > gap[0] - 0.3 && at < gap[1] + 0.3;
    // Cast stand shaped to both pipes.
    const stand: V2[] = [[-0.34, 0], [0.34, 0], [0.34, 0.07], [0.2, 0.1], [0.15, 0.6], [0.2, yR - R + 0.02], [-0.2, yR - R + 0.02], [-0.15, 0.6], [-0.2, 0.1], [-0.34, 0.07]];
    const st = new Part();
    st.add('castSteel', plate(stand, 0.34, { back: true, c: 0.014 }).translate(0, 0, 0.17), { slide: true, frost: 0.4 });
    st.add('castSteel', turn([[R + 0.004, -0.13], [R + 0.035, -0.125], [R + 0.035, 0.125], [R + 0.004, 0.13]], 28).rotateZ(Math.PI / 2).translate(0, yR, 0), { slide: true, frost: 0.4 });
    p.merge(st, at, 0, s * (CLEAR + 0.2));
    if (off) continue;
    const kind = Math.floor(hash(seed, i, 11) * 4), a = big.station(x + 0.95);
    // A riser on a saddle, up and back into the wall through a collar.
    const riser = pipe(p, [[a.at[0], yR + R * 0.7, zR], [a.at[0], 2.5, zR], [a.at[0], 2.5, s * (BACK + 0.1)]], 0.13, { paint: 'pvcWhite', joint: 'castGrey', flange: 0, sweep: 1.7, seg: 18, frost: 0.36, caps: false });
    p.add('castGrey', turn([[R * 0.7, 0], [0.24, 0.01], [0.19, 0.06], [0.145, 0.16], [0.135, 0.2]], 22).translate(a.at[0], yR + R * 0.86, zR), { slide: true, frost: 0.4 });
    flange(p, riser.station(0.55), 0.13, { paint: 'castGrey', frost: 0.35 });
    p.add('castGrey', turn([[0.131, 0], [0.24, 0], [0.24, 0.03], [0.16, 0.05], [0.133, 0.1]], 22).rotateX(-s * Math.PI / 2).translate(a.at[0], 2.5, s * (BACK - 0.05)), { frost: 0.4 });
    if (kind === 0) valve(p, big.station(x - 0.86), R, { up: [0, 1, 0], wheel: 'teal', size: 0.27, frost: 0.3, tag: `H-${10 + i + (s > 0 ? 20 : 0)}` });
    else if (kind === 1) valve(p, low.station(x - 0.9), r, { up: [0, 0, -s], wheel: 'teal', size: 0.001, frost: 0.3 });
    else gauge(p, [at - 0.8, yR + R + 0.02, zR - s * 0.05], out, { r: 0.085, unit: 'kPa', max: 900, value: 0, frost: 0.2 });
    if (kind !== 1) sightGlass(p, [at + 0.42, 0.72, s * (CLEAR + 0.045)], 0.7, { yaw: s > 0 ? Math.PI : 0, fill: pick(0.25, 0.7, seed, i), strength: 2.8, frost: 0.2 });
  }
  // Small lines on the wall over them: water sampling, trace heat, power.
  const zw = s * (BACK - 0.055);
  conduit(p, [[x0 + 0.1, 1.96, zw], [x1 - 0.1, 1.96, zw]], { n: 3, r: 0.026, out, paints: ['pvcTeal', 'galv', 'copper'], clip: BAY / 2, frost: 0.2 });
  // Gutter: a frosted kerb and what froze in it.
  p.add('stainless', box(L, 0.07, 0.05, 0.006).translate((x0 + x1) / 2, 0.035, s * (CLEAR + 0.035)), { slide: true, frost: 0.5 });
  const g = new Part(); skirt(g, 0, L, 0, 0, { height: 0.16, reach: 0.5, seed }); p.merge(g, s > 0 ? x1 : x0, 0.002, s * (CLEAR + 0.42), s > 0 ? Math.PI : 0);
}

/** The crown: panel lights down the middle, a tray of cables each side. */
function crown(p: Part, x0: number, x1: number, seed: number, lit: number) {
  const L = x1 - x0, n = Math.max(1, Math.round(L / BAY));
  // The lid: pressed panels between the arches, with a dark joint at each frame.
  p.add('charcoal', box(L, 0.04, CROWN * 2 + 0.3, 0.004, { open: ['+y'] }).translate(x0 + L / 2, H - 0.04, 0), { slide: true, shade: 0.5 });
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const x = x0 + (i + 0.5) * L / n;
    p.add(hash(seed, i, s) < 0.5 ? 'sageGrey' : 'cladSage', box(L / n - 0.34, 0.05, 0.62, 0.02, { open: ['+y'], border: 0.2 }).translate(x, H - 0.085, s * 0.86), { slide: [pick(0, 5, seed, i), s * 2], frost: 0.3, shade: pick(0.85, 1.05, seed, i, s) });
    p.add('aluminiumDark', box(0.26, 0.16, CROWN * 2 + 0.1, 0.02, { open: ['+y'] }).translate(x0 + i * L / n + 0.001, H - 0.13, 0), { slide: true, frost: 0.25 });
  }
  for (const s of [-1, 1]) {
    p.merge(cableTray(L, { width: 0.42, cables: 8, seed: seed + s, hang: 0.26, loops: 3, frost: 0.25 }), x0, H - 0.42, s * 1.02);
    p.merge(cableTray(L, { width: 0.26, cables: 5, seed: seed + s * 2, hang: 0.5, loops: 2, frost: 0.25 }), x0, H - 0.7, s * 1.12);
  }
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * L / n, lamp = i % 2 === lit % 2, dead = hash(seed, i, 9) < 0.2 && !lamp;
    p.mergeAt(panelLight(1.35, 0.9, { color: JADE, strength: dead ? 0.1 : 2.0, frost: 0.4, ...(lamp ? { lamp: [36, 11] as [number, number] } : {}) }), mount([x, H - 0.2, 0], [0, -1, 0], [1, 0, 0]));
    fringe(p, [x - 0.6, H - 0.26, 0.5], [x + 0.6, H - 0.26, 0.5], { max: 0.24, cover: 0.6, density: 9, seed: seed + i });
  }
}

export function headerStair(b: LevelBuilder) {
  const [ex, , ez] = PUMP_ENTRY, x0 = 144.2, corner = ex - HEADER_WIDTH / 2, east = ex + HEADER_WIDTH / 2, north = HEADER_Z - HEADER_WIDTH / 2, south = HEADER_Z + HEADER_WIDTH / 2;
  const plan: Outline = [[144, HEADER_Z - BACK], [east + 0.2, HEADER_Z - BACK], [east + BACK - 2.5, ez], [corner - BACK + 2.5, ez], [corner - BACK + 2.5, HEADER_Z + BACK], [144, HEADER_Z + BACK]];
  const slabs: Parameters<typeof floorPlan>[1]['zones'] = [];
  for (let x = 146; x < corner - 0.5; x += 3.2) slabs.push({ finish: 'tread', shape: { rect: [x, HEADER_Z - 1.05, x + 2.2, HEADER_Z + 1.05] }, why: 'Plate over the pull boxes' }, { finish: 'grating', shape: { rect: [x + 2.2, HEADER_Z - 1.05, x + 3.2, HEADER_Z + 1.05] }, why: 'Drain across the way' });
  floorPlan(b, {
    name: DECK_NAME, outline: plan, levels: [Y], base: 'plank', wet: { film: 0.75, rough: 0.2 },
    zones: [
      { finish: 'drain', shape: { rect: [144, north + 0.14, corner, north + 0.62] }, why: 'Gutter under the north mains' },
      { finish: 'drain', shape: { rect: [144, south - 0.62, corner, south - 0.14] }, why: 'Gutter under the south mains' },
      { finish: 'rubber', shape: { rect: [144, HEADER_Z - 1.6, 146, HEADER_Z + 1.6] }, why: 'Mat at the hall door' },
      ...slabs,
      { finish: 'tread', shape: { rect: [corner, HEADER_Z - 1.6, east - 0.8, ez] }, why: 'The turn, and out to the pumps' },
      { finish: 'grating', shape: { rect: [corner + 1.2, -104.9, east - 1.2, -103.6] }, why: 'Drain before the landing' },
    ],
    stencils: [{ text: 'PUMP HALL', at: [170, -106.2], size: [2.6, 0.42], up: [0, 1] }],
    traffic: [{ path: [[145, HEADER_Z], [168.5, HEADER_Z], [170, -107], [170, ez]], width: 1.5 }],
    stain: (x, z, n) => Math.max(0, 1 - Math.min(Math.abs(z - north), z > south + 0.5 ? 9 : Math.abs(z - south)) / (0.5 + n * 0.7)) * n,
  });
  deck(b, DECK_NAME, plan, Y, 0.33);

  const p = new Part();
  bank(p, { side: -1, x0: 0, x1: east - x0 + 0.1, seed: 3, label: 'BRINE SUPPLY', gap: [154.7 - x0, 156.7 - x0] });
  bank(p, { side: 1, x0: 0, x1: corner - x0 - 0.75, seed: 8, label: 'BRINE RETURN' });
  crown(p, 0, corner - x0 + 0.2, 5, 3);
  p.place(b, [x0, Y, HEADER_Z]);

  // The second leg, toward the pumps: local x runs along +z.
  const q = new Part(), leg = ez - south;
  bank(q, { side: 1, x0: 0.75, x1: leg - 0.24, seed: 14, label: 'BRINE RETURN' });
  bank(q, { side: -1, x0: -HEADER_WIDTH + 1.0, x1: leg - 0.24, seed: 19, label: 'BRINE SUPPLY' });
  crown(q, 0.6, leg - 0.1, 7, 1);
  q.place(b, [ex, Y, south], -Math.PI / 2);

  // The corner: a flat coffered roof between the two vaults, and a post on the inside for the mains to go into.
  ceiling(b, { outline: [[corner - 0.2, HEADER_Z - BACK], [east + BACK - 2.5, HEADER_Z - BACK], [east + BACK - 2.5, south + 0.7], [corner - 0.2, south + 0.7]], y: HEADER_ROOF, beams: 'x', seed: 6, style: { pitch: 2.1, bay: 1.7, frost: 0.3, coffers: ['panel', 'quilt', 'open', 'panel'] } });
  const c = new Part(), w = 0.86;
  c.add('sageDark', box(w, H, w, 0.03, { open: ['-y', '+y'] }).translate(0, H / 2, 0), { slide: true, frost: 0.3 });
  for (const yaw of [Math.PI, Math.PI / 2]) {
    const f = new Part();
    f.add('sage', box(0.6, 1.5, 0.04, 0.012, { open: ['-z'], border: 0.2 }).translate(0, 2.7, w / 2 + 0.018), { slide: true, frost: 0.2 });
    f.add('sageGrey', box(0.6, 1.5, 0.04, 0.012, { open: ['-z'], border: 0.2 }).translate(0, 1.05, w / 2 + 0.018), { slide: true, frost: 0.3 });
    f.decal({ kind: 'hazard', w: 0.6, h: 0.12 }, 0, 0.42, w / 2 + 0.04);
    if (yaw === Math.PI) f.merge(bulkhead({ color: AMBER, strength: 3, frost: 0.2, wash: [0.9, 0.6] }), 0, 2.72, w / 2 + 0.04);
    else f.merge(controlBox(0.34, 0.46, 0.16, { lamp: AMBER, text: 'HDR 2', frost: 0.2 }), 0, 1.4, w / 2 + 0.04);
    c.merge(f, 0, 0, 0, yaw);
  }
  c.place(b, [corner - 0.43, Y, south + 0.43]);
  // Amber over the way on: what you see glowing from the far end.
  const far = new Part();
  far.merge(bulkhead({ color: AMBER, strength: 3.6, frost: 0.2, wash: [2.0, 0.9], lamp: [52, 13] }, 0.2), 0, 3.05, 0.0);
  far.merge(nameplate('PUMP HALL', ['BASIN LEVEL', 'HANDRAILS MAY BE ICED'], 0.5, 0.2), 0, 2.62, 0);
  far.place(b, [east + 0.42, Y, -108.4], -Math.PI / 2);

  // End bulkheads: round the hall door, and where the vault meets the pump hall's wall.
  const wide = BACK * 2;
  walls(b, { outline: [[144, HEADER_Z + BACK], [144, HEADER_Z - BACK]], open: true, floor: Y, roof: HEADER_ROOF, seed: 12, style: { ...SAGE_WALL, band: null, pitch: 2.2, frost: 0.25 }, openings: [{ edge: 0, along: wide / 2, width: 3.5, bottom: Y, top: Y + 3.05 }] });
  const end = new Part();
  for (const s of [-1, 1]) end.add('sageDark', box(BACK - 2.5 + 0.12, H, 0.3, 0.02, { open: ['-y', '+y'] }).translate(s * (2.5 + (BACK - 2.5) / 2 + 0.06), H / 2, 0), { slide: true, frost: 0.3 });
  end.place(b, [ex, Y, ez - 0.3]);

  // The hull monitor's housing, on a bracket off the deck, its leads up into the tray.
  const m = new Part();
  m.add('charcoal', box(1.5, 1.39, 0.2, 0.03).translate(0, 0.695, -0.1), { slide: true, frost: 0.25 });
  m.add('aluminium', plate([[-0.75, 0], [0.75, 0], [0.75, 1.39], [-0.75, 1.39]], 0.02, { c: 0.008, holes: [[[-0.67, 0.1], [0.67, 0.1], [0.67, 1.3], [-0.67, 1.3]]] }).translate(0, 0, 0.004), { slide: true, frost: 0.2 });
  for (const s of [-1, 1]) m.add('castSteel', box(0.09, 0.84, 0.12, 0.012, { open: ['-y'] }).translate(s * 0.5, -0.4, -0.11), { slide: true, frost: 0.35 });
  m.add('castSteel', box(1.3, 0.04, 0.24, 0.008).translate(0, -0.81, -0.12), { frost: 0.4 });
  rime(m, [-0.72, 1.4, -0.08], [0.72, 1.4, -0.08], { r: 0.04, seed: 3 });
  m.place(b, [155.7, Y + 0.83, north + 0.352]);
}

/** What stops you beside the mains: their front face, then a slope back to the wall too steep to stand on. */
export function headerBanks(b: LevelBuilder) {
  const [ex, , ez] = PUMP_ENTRY, corner = ex - HEADER_WIDTH / 2, east = ex + HEADER_WIDTH / 2, south = HEADER_Z + HEADER_WIDTH / 2, lift = 1.52, steep = 2.7;
  /** a..c along the bank, `face` the plane you touch, `s` which way the wall is. */
  const run = (axis: 'x' | 'z', a: number, c: number, face: number, s: 1 | -1) => {
    const pt = (u: number, v: number, y: number): V3 => axis === 'x' ? [u, y, v] : [v, y, u];
    const hull = (section: V2[]) => b.physics.addStaticHull(new Float32Array([a, c].flatMap((u) => section.flatMap(([d, y]) => pt(u, face + s * d, Y + y)))));
    hull([[0, -0.02], [0, lift], [0.62, steep], [1.3, steep], [1.3, -0.02]]);
    hull([[0.62, steep], [1.0, H], [1.3, H], [1.3, steep]]);
  };
  run('x', 144, east, HEADER_Z - CLEAR, -1);
  run('x', 144, corner - 0.86, HEADER_Z + CLEAR, 1);
  run('z', HEADER_Z - HEADER_WIDTH / 2, ez, ex + CLEAR, 1);
  run('z', south + 0.86, ez, ex - CLEAR, -1);
  b.physics_box([corner - 0.43 + 0.08, Y + H / 2, south + 0.43 - 0.08], [0.51, H / 2, 0.51]);
}
