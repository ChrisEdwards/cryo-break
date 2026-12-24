// The Header Stair (picture HS1): five metres of deck between two banks of plumbing close enough to touch, under ribs
// that arch over you. The walls stand back behind the pipes, so what you brush past are the mains themselves; the floor is
// as wide as the blockout's. It is built once along x and used for both legs of the corner.
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { ceiling } from '../kit/ceiling';
import { AMBER, bulkhead, growStrip, JADE, mount, panelLight, ROSE } from '../kit/fixtures';
import { backing, casting, shadowShell } from '../kit/casting';
import { conduit } from '../kit/access';
import { deck, floorPlan } from '../kit/floor';
import { fringe, glaze, rime, skirt } from '../kit/ice';
import { controlBox, nameplate } from '../kit/machines';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { cableTray, flange, gauge, handwheel, pipe, Pipe, sightGlass, type Station } from '../kit/pipes';
import { hexBolt } from '../kit/panels';
import { bend, box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { clad, onSurface, vaultWall } from '../kit/surface';
import { SAGE_WALL, walls } from '../kit/walls';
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

interface Bank { side: 1 | -1; x0: number; x1: number; seed: number; label: string; /** Leave the bank out here: something stands in it. */ gap?: [number, number]; /** The wall runs on past the pipes' ends. */ wall?: [number, number]; /** So do the small lines, */ lines?: [number, number]; /** and the gutter. */ gutter?: [number, number] }
/** One side of the passage: the wall, its ribs, two mains on cast stands and everything that branches off them. */
function bankWall(p: Part, { side: s, seed, ...k }: Bank) {
  const [x0, x1] = k.wall ?? [k.x0, k.x1], L = x1 - x0, wall = vaultWall(arch(s), L, [0, 1.6]), q = new Part();
  const height = wall.height, pitch = L / Math.max(1, Math.round(L / BAY));
  clad(q, wall, { pitch, rows: [1.45, 2.55, height - 1.35], seed, rib: [0.26, 0.17], frost: 0.24, paint: 'sage', frame: 'aluminiumDark', metal: 'aluminium', panel: (_, row) => row === 3 ? 'quilt' : undefined });
  for (let i = 0; i < Math.round(L / pitch); i++) {
    const at = (i + 0.5) * pitch;
    // Ice that ran from the seam between two panels, down as far as the lines under it.
    if (hash(seed, i, 2) < 0.7) { const g = new Part(); glaze(g, pick(0.35, 0.9, seed, i), pick(0.3, 0.56, seed, i, 1), 0, 0, 0, seed + i, { thick: 0.42 }); q.mergeAt(g, onSurface(wall, at + pick(-0.6, 0.6, seed, i, 4), 2.54, 0.056)); }
    if (i % 2 === (s > 0 ? 0 : 1)) q.mergeAt(growStrip(0.9, { color: ROSE, strength: 3.4, frost: 0.2, wash: [0.8, 0.4] }), onSurface(wall, at, height - 1.75, 0.055));
  }
  p.merge(q, x0, 0, 0);
}
/** The big main and the teal one: radius, height, and how far off the centre line. */
const BIG = { r: 0.4, y: 1.16, z: CLEAR + 0.45 }, LOW = { r: 0.29, y: 0.42, z: CLEAR + 0.39 };
/** The three small lines on the wall over them. */
const SMALL = { r: 0.026, y: 1.96, pitch: 0.064, z: BACK - 0.055, paints: ['pvcTeal', 'galv', 'copper'] as Paint[] };
/** Cast stand shaped to both pipes, its saddle round the big one. `along` turns it to run with them. */
function castStand(p: Part, x: number, z: number, s: 1 | -1, turned = 0, saddle = true) {
  const { r: R, y: yR } = BIG, foot: V2[] = [[-0.34, 0], [0.34, 0], [0.34, 0.07], [0.2, 0.1], [0.15, 0.6], [0.2, yR - R + 0.02], [-0.2, yR - R + 0.02], [-0.15, 0.6], [-0.2, 0.1], [-0.34, 0.07]], st = new Part();
  st.add('castSteel', plate(foot, 0.34, { back: true, c: 0.014 }).translate(0, 0, 0.17 - s * 0.25), { slide: true, frost: 0.4 });
  if (saddle) st.add('castSteel', turn([[R + 0.004, -0.13], [R + 0.035, -0.125], [R + 0.035, 0.125], [R + 0.004, 0.13]], 28).rotateZ(Math.PI / 2).translate(0, yR, 0), { slide: true, frost: 0.4 });
  p.merge(st, x, 0, z, turned);
}
/** Where both mains go through a wall: a bolted plate with a gland for each. `faces` is the way it looks along x. */
function wallPlate(p: Part, x: number, s: 1 | -1, faces: 1 | -1, deep = 0.12) {
  const z0 = CLEAR + 0.02, z1 = BACK - 0.03, w = z1 - z0, h = 1.78, q = new Part();
  q.add('castGrey', box(deep, h, w, 0.016).translate(-deep / 2, h / 2, 0), { slide: true, frost: 0.34 });
  for (const { r, y, z } of [BIG, LOW]) q.add('castSteel', turn([[r + 0.085, -0.01], [r + 0.08, 0.035], [r + 0.045, 0.05], [r + 0.03, 0.125], [r * 1.002, 0.13]], 28).rotateZ(-Math.PI / 2).translate(0, y, (z - (z0 + z1) / 2) * s * faces), { slide: true, frost: 0.4 });
  for (const u of [-1, 1]) for (const v of [0.09, 0.5, 0.92, 1.34, h - 0.08]) q.add('stainless', hexBolt(0.017).rotateY(Math.PI / 2).translate(0.002, v, u * (w / 2 - 0.045)), { frost: 0.3 });
  p.merge(q, x, 0, s * (z0 + z1) / 2, faces > 0 ? 0 : Math.PI);
}
function bankPipes(p: Part, { side: s, x0, x1, seed, label, gap, lines = [x0, x1], gutter: [g0, g1] = lines }: Bank) {
  const L = x1 - x0, out: V3 = [0, 0, -s];
  // The mains. The big one is at elbow height, the teal one at your shin; both stop a hand short of the clear way.
  const { r: R, y: yR } = BIG, { r, y: yr } = LOW, zR = s * BIG.z, zr = s * LOW.z;
  const joints = Array.from({ length: Math.floor((L - 0.3) / BAY) }, (_, k) => (k + 1) * BAY), gated = (k: number) => k % 3 === 1 && !(gap && x0 + (k + 1) * BAY > gap[0] - 0.8 && x0 + (k + 1) * BAY < gap[1] + 0.8);
  const big = pipe(p, [[x0 + 0.02, yR, zR], [x1 - 0.02, yR, zR]], R, { paint: 'pvcWhite', joint: 'castGrey', at: joints.filter((_, k) => !gated(k)), seg: 28, frost: 0.34, caps: true, seed, label: { text: label, every: BAY * 2, out } });
  const low = pipe(p, [[x0 + 0.02, yr, zr], [x1 - 0.02, yr, zr]], r, { paint: 'pvcTeal', joint: 'castTeal', flange: BAY, seg: 24, frost: 0.3, caps: true, seed: seed + 1, label: { text: 'FEED', every: BAY * 2, out } });
  joints.forEach((at, k) => { if (gated(k)) gate(p, big.station(at), R, seed + k); });
  // What dripped and froze: a fringe under each main, thickest below its joints.
  for (const [y, z, c] of [[yR - R * 0.9, zR - s * R * 0.43, 0.6], [yr - r * 0.9, zr - s * r * 0.43, 0.28]] as const) fringe(p, [x0 + 0.1, y + 0.01, z], [x1 - 0.1, y + 0.01, z], { max: c, cover: 0.7, density: 11, seed: seed + y });
  for (const at of joints) fringe(p, [x0 + at - 0.12, yR - R * 1.3, zR - s * R * 0.5], [x0 + at + 0.12, yR - R * 1.3, zR - s * R * 0.5], { max: 0.4, cover: 1, density: 30, seed: seed + at });
  rime(p, [x0 + 0.2, yR + R - 0.01, zR], [x1 - 0.2, yR + R - 0.01, zR], { r: 0.06, seed, cover: 0.6 });
  for (let i = 0; (i + 0.5) * BAY < L; i++) {
    const x = (i + 0.5) * BAY, at = x0 + x, off = gap && at > gap[0] - 0.3 && at < gap[1] + 0.3;
    // The last pipe length is held by what it runs into.
    if (x < L - 0.5) castStand(p, at, zR, s);
    if (off) continue;
    if (x + 0.75 > L - 0.35) continue;
    const a = big.station(x + 0.75);
    // A riser on a saddle, up and back into the wall through a collar, broken by two pairs of flanges.
    const riser = pipe(p, [[a.at[0], yR + R * 0.7, zR], [a.at[0], 2.5, zR], [a.at[0], 2.5, s * (BACK + 0.1)]], 0.13, { paint: 'pvcWhite', joint: 'castGrey', flange: 0, sweep: 1.7, seg: 18, frost: 0.36, caps: false });
    p.add('castGrey', turn([[R * 0.7, 0], [0.24, 0.01], [0.19, 0.06], [0.145, 0.16], [0.135, 0.2]], 22).translate(a.at[0], yR + R * 0.86, zR), { slide: true, frost: 0.4 });
    for (const at of [0.42, 0.74]) flange(p, riser.station(at), 0.13, { paint: 'castGrey', frost: 0.35 });
    p.add('castGrey', turn([[0.131, 0], [0.24, 0], [0.24, 0.03], [0.16, 0.05], [0.133, 0.1]], 22).rotateX(-s * Math.PI / 2).translate(a.at[0], 2.5, s * (BACK - 0.05)), { frost: 0.4 });
    if (i % 3 !== 2) gauge(p, [at - 0.8, yR + R + 0.02, zR - s * 0.05], out, { r: 0.085, unit: 'kPa', max: 900, value: 0, frost: 0.2 });
    if (i % 3 !== 0) levelGlass(p, at - 0.36, s, seed + i);
  }
  // Small lines on the wall over them: water sampling, trace heat, power.
  conduit(p, [[lines[0], SMALL.y, s * SMALL.z], [lines[1], SMALL.y, s * SMALL.z]], { n: 3, r: SMALL.r, out, paints: SMALL.paints, clip: BAY / 2, frost: 0.2 });
  // Gutter: a frosted kerb and what froze in it.
  p.add('stainless', box(g1 - g0, 0.07, 0.05, 0.006).translate((g0 + g1) / 2, 0.035, s * (CLEAR + 0.035)), { slide: true, frost: 0.5 });
  const g = new Part(); skirt(g, 0, g1 - g0, 0, 0, { height: 0.16, reach: 0.5, seed }); p.merge(g, s > 0 ? g1 : g0, 0.002, s * (CLEAR + 0.42), s > 0 ? Math.PI : 0);
}

/** The outside of the turn: both mains and the three small lines swing round it on long elbows. World axes, deck at 0. */
function cornerElbows(p: Part, x: number, z: number) {
  const at = (off: number, y: number): [V3, V3, V3] => [[x + off - REACH, y, z - off], [x + off, y, z - off], [x + off, y, z - off + REACH]];
  const coat = { frost: 0.34, seg: 28, caps: false, flange: 0, seed: 41 };
  // `at` is measured to each main's own corner, so the legs stop at the same two places.
  const round = (k: typeof BIG, joint: Paint, paint: Paint, sweep: number) => {
    const mid = at(k.z, k.y), start: V3 = [x + BIG.z - REACH, k.y, z - k.z], end: V3 = [x + k.z, k.y, z - BIG.z + REACH], line = pipe(p, [start, mid[1], end], k.r, { ...coat, paint, sweep });
    for (const s of [0, line.length]) flange(p, line.station(s), k.r, { paint: joint, frost: 0.4 });
    return line;
  };
  const big = round(BIG, 'castGrey', 'pvcWhite', 2.4), low = round(LOW, 'castTeal', 'pvcTeal', 3.2);
  for (const [line, r, c] of [[big, BIG.r, 0.5], [low, LOW.r, 0.26]] as const) for (let k = 0; k < 4; k++) {
    const a = line.station(line.length * (k + 0.1) / 4).at, e = line.station(line.length * (k + 0.9) / 4).at;
    fringe(p, [a[0], a[1] - r + 0.03, a[2]], [e[0], e[1] - r + 0.03, e[2]], { max: c, cover: 0.75, density: 11, seed: 60 + k + r });
  }
  for (let k = 0; k < 4; k++) { const a = big.station(big.length * (k + 0.05) / 4).at, e = big.station(big.length * (k + 0.95) / 4).at; rime(p, [a[0], a[1] + BIG.r - 0.01, a[2]], [e[0], e[1] + BIG.r - 0.01, e[2]], { r: 0.06, seed: 70 + k, cover: 0.6 }); }
  const mid = big.station(big.length / 2).at;
  castStand(p, mid[0], mid[2], -1, -Math.PI / 4, false);
  SMALL.paints.forEach((paint, k) => p.add(paint, tube(new Pipe(at(SMALL.z, SMALL.y - k * SMALL.pitch), SMALL.r, 4).points, SMALL.r, 8, { swap: true }), { frost: 0.2, slide: true }));
}
/** How far from its corner a main's elbow begins, flange to centre line. */
const REACH = 1.2;

/** A gate valve between two of the big main's flanges. Its wheel lies flat at eye height, clear of the wall. */
function gate(p: Part, at: Station, R: number, seed: number) {
  const q = new Part(), coat = { slide: true as const, frost: 0.3 }, half = 0.3;
  q.add('castTeal', turn([[R * 1.02, -half], [R * 1.08, -half * 0.75], [R * 1.13, -0.1], [R * 1.22, -0.07], [R * 1.22, 0.07], [R * 1.13, 0.1], [R * 1.08, half * 0.75], [R * 1.02, half]], 30).rotateZ(Math.PI / 2), coat);
  // Bonnet: a neck off the body, its own bolted joint, and the yoke that carries the stem.
  q.add('castTeal', turn([[R * 0.66, R * 0.8], [R * 0.56, R * 1.22], [R * 0.74, R * 1.27], [R * 0.74, R * 1.4]], 24), coat);
  q.add('rubber', turn([[R * 0.72, R * 1.4], [R * 0.72, R * 1.42]], 24), {});
  q.add('castTeal', turn([[R * 0.74, R * 1.42], [R * 0.74, R * 1.55], [R * 0.5, R * 1.6], [R * 0.36, R * 1.78], [R * 0.2, R * 1.84], [R * 0.2, R * 2.0], [0, R * 2.0]], 24), coat);
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; q.add('stainless', hexBolt(0.02).rotateX(-Math.PI / 2).translate(Math.cos(a) * R * 0.64, R * 1.55, Math.sin(a) * R * 0.64), { frost: 0.3 }); }
  const top = R * 2.22;
  q.add('stainless', rod(0.022, top + 0.1 - R * 1.9, 12).translate(0, R * 1.9, 0), { frost: 0.1 });
  q.merge(handwheel(0.29, 'castTeal', 0.55), 0, top, 0, hash(seed, 3) * 2, -Math.PI / 2);
  q.decal({ kind: 'tag', title: `H-${10 + seed}` }, 0.2, R * 1.3, R * 0.76, 0.3);
  fringe(q, [-half * 0.6, -R * 1.18, 0], [half * 0.6, -R * 1.18, 0], { max: 0.36, cover: 1, density: 26, seed });
  p.merge(q, ...at.at);
  for (const k of [-1, 1]) flange(p, { at: [at.at[0] + k * (half + 0.075), at.at[1], at.at[2]], dir: at.dir }, R, { paint: 'castTeal', frost: 0.4 });
}
/** The low main's level, read off a glass you pass at arm's length: up from the teal line and home into the top of the white. */
function levelGlass(p: Part, x: number, s: 1 | -1, seed: number) {
  const z = s * (CLEAR + 0.03), y0 = 1.34, h = 0.52, coat = { frost: 0.25 };
  p.add('pvcGrey', tube([[x, y0, z], [x, 0.66, z], [x, 0.58, z + s * 0.06], [x, 0.56, z + s * 0.2]], 0.021, 10), coat);
  for (const y of [y0 - 0.1, 0.98, 0.72]) p.add('castGrey', turn([[0.021, -0.045], [0.034, -0.04], [0.034, -0.012], [0.041, -0.01], [0.041, 0.01], [0.034, 0.012], [0.034, 0.04], [0.021, 0.045]], 10).translate(x, y, z), coat);
  sightGlass(p, [x, y0, z + s * 0.012], h, { yaw: s > 0 ? Math.PI : 0, fill: pick(0.3, 0.75, seed), strength: 2.6, frost: 0.2 });
  p.add('pvcGrey', tube([[x, y0 + h + 0.02, z + s * 0.012], [x, y0 + h + 0.09, z + s * 0.05], [x, y0 + h + 0.09, z + s * 0.3], [x, y0 + h, z + s * 0.4], [x, 1.5, z + s * 0.4]], 0.018, 10), coat);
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

  // Only what stands on the floor throws a shadow: ribs and trays this close to the lamps would stripe every panel.
  const lay = (banks: Bank[], at: V3, yaw: number, over: [number, number, number, number]) => {
    const shell = new Part(), pipes = new Part();
    for (const k of banks) { bankWall(shell, k); bankPipes(pipes, k); }
    crown(shell, ...over);
    casting(b, false, () => shell.place(b, at, yaw));
    casting(b, true, () => pipes.place(b, at, yaw));
  };
  const shell = { outline: <Outline>[[144, HEADER_Z - BACK], [ex + BACK, HEADER_Z - BACK], [ex + BACK, ez], [ex - BACK, ez], [ex - BACK, HEADER_Z + BACK], [144, HEADER_Z + BACK]], floor: Y - 0.2, roof: HEADER_ROOF, back: 0.24, openings: [{ edge: 5, along: BACK, width: 3.5, bottom: Y, top: Y + 3.05 }, { edge: 2, along: BACK, width: HEADER_WIDTH, bottom: Y, top: HEADER_ROOF }] };
  shadowShell(b, shell); backing(b, { ...shell, back: 0.27, roof: HEADER_ROOF + 0.3 });
  // Outside the turn the mains meet at an elbow. Inside it they go into the post, and at both doors into the wall.
  const turnAt = ex + BIG.z - REACH - x0, post = corner - 0.86 - x0, smallTurn = REACH - SMALL.z;
  lay([{ side: -1, x0: 0, x1: turnAt + 0.02, seed: 3, label: 'BRINE SUPPLY', gap: [154.7 - x0, 156.7 - x0], wall: [0, ex + BACK - x0], lines: [-0.1, ex - smallTurn - x0], gutter: [-0.1, ex + CLEAR + 0.06 - x0] },
    { side: 1, x0: 0, x1: post - 0.02, seed: 8, label: 'BRINE RETURN', wall: [0, post + 0.11], lines: [-0.1, post + 0.05] }],
    [x0, Y, HEADER_Z], 0, [0, corner - x0 + 0.2, 5, 3]);

  // The second leg, toward the pumps: local x runs along +z.
  const leg = ez - south, jamb = leg - 0.45, back = HEADER_Z - south;
  lay([{ side: 1, x0: 0.88, x1: jamb - 0.02, seed: 14, label: 'BRINE RETURN', wall: [0.75, leg - 0.24], lines: [0.8, jamb + 0.05] },
    { side: -1, x0: back - BIG.z + REACH - 0.02, x1: jamb - 0.02, wall: [-HEADER_WIDTH / 2 - BACK, leg - 0.24], seed: 19, label: 'BRINE SUPPLY', lines: [back + smallTurn, jamb + 0.05], gutter: [back - CLEAR - 0.01, jamb + 0.05] }],
    [ex, Y, south], -Math.PI / 2, [0.6, leg - 0.1, 7, 1]);
  casting(b, true, () => {
    const turned = new Part(); cornerElbows(turned, ex, HEADER_Z); turned.place(b, [0, Y, 0]);
    const plates = new Part(); for (const s of [-1, 1] as const) wallPlate(plates, 0.26, s, 1, 0.34);
    wallPlate(plates, post - 0.1, 1, -1); plates.place(b, [x0, Y, HEADER_Z]);
    const far = new Part(); for (const s of [-1, 1] as const) wallPlate(far, jamb - 0.1, s, -1);
    wallPlate(far, 0.96, 1, 1); far.place(b, [ex, Y, south], -Math.PI / 2);
  });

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
  far.merge(bulkhead({ color: AMBER, strength: 3.6, frost: 0.2, wash: [2.4, 1.1] }, 0.2), 0, 3.05, 0.0);
  far.merge(nameplate('PUMP HALL', ['BASIN LEVEL', 'HANDRAILS MAY BE ICED'], 0.5, 0.2), 0, 2.62, 0);
  far.place(b, [east + 0.42, Y, -108.4], -Math.PI / 2);
  b.lamp([east - 0.7, Y + 3.0, -109.4], AMBER, 52, 40);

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
