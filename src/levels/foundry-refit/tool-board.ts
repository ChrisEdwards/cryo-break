// The crib's stations. Each is a chest, a timber bench top and a punched steel board with fitted pockets, and each serves one trade.
// Origin on the floor, against the wall, +z to whoever stands at it. Everything is within arm's reach of one level spot.
import { Part, hash, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { bend, box, Faces, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { TOOLS, flat, ring, type ToolName } from './tools';

const { PI, cos, sin } = Math;
/** Bench height, depth of the chest, and the top of the board. */
export const BENCH = 0.9, DEEP = 0.5, TOP = 2.42;
const LOW = 1.0, HIGH = 2.3, FACE = 0.07, HANG = 0.118;

/** [tool, x, top y, length, variant, turn] on the board. */
type Hung = [ToolName, number, number, number, number?, number?];
/** A family in order of size, as somebody tidy hangs it. */
const row = (kind: ToolName, n: number, x0: number, x1: number, y: number, l0: number, l1: number, v0 = 0, v1 = v0): Hung[] =>
  Array.from({ length: n }, (_, i): Hung => { const t = n > 1 ? i / (n - 1) : 0; return [kind, x0 + (x1 - x0) * t, y, l0 + (l1 - l0) * t, v0 + (v1 - v0) * t]; });
/** `missing`: pegs whose tool is out on a job. The outline stays, with somebody's tag on the peg. */
interface Station { title: string; tools: (h: number) => Hung[]; missing?: number[]; base: 'drawers' | 'shelf' | 'doors' | 'racks'; bench: (p: Part, w: number) => void; pinned?: (p: Part, w: number, h: number) => void }

const SIDE = -PI / 2;
/** `h` is half the board's usable width. */
export const STATIONS = {
  spanners: { title: 'SPANNERS', base: 'drawers', missing: [3], bench: (p, w) => { tray(p, w * 0.22); lying(p, 'combination', -0.34, 0.4, 0.24, 1.2); },
    tools: (h) => [...row('combination', 5, -h + 0.05, h - 0.07, 2.25, 0.62, 0.38), ...row('ringSpanner', 4, -h + 0.04, -0.06, 1.58, 0.42, 0.26), ...row('hookSpanner', 3, 0.1, h - 0.05, 1.62, 0.38, 0.27), ['openEnd', 0.02, 1.1, 0.4, 0, SIDE]] },
  dies: { title: 'SHRINK-FIT DIES', base: 'drawers', missing: [5], bench: (p, w) => { dieJob(p, w * 0.2); tins(p, -w * 0.3, 2); },
    tools: (h) => [...[0, 1, 2, 3].flatMap((k): Hung[] => [['die', -h + 0.1, 2.25 - k * 0.31, 0.225 - k * 0.018, k % 2], ['die', -h + 0.36, 2.25 - k * 0.31, 0.225 - k * 0.018, k % 2]]), ...row('reamer', 4, 0.12, h - 0.02, 2.22, 0.5, 0.32, 1, 0), ['puller', h - 0.17, 1.6, 0.44]] },
  hammers: { title: 'HAMMERS', base: 'drawers', missing: [3], bench: (p, w) => { vice(p, w * 0.24); lying(p, 'chisel', -0.34, 0.34, 0.24, 1.35, 0.4); lying(p, 'chisel', -0.38, 0.27, 0.2, 1.62, 0.9); },
    tools: (h) => [['sledge', -h + 0.12, 2.26, 0.95, 0.9], ['sledge', -h + 0.38, 2.26, 0.82, 0.3], ...row('hammer', 4, -h + 0.63, h - 0.1, 2.26, 0.46, 0.3, 1, 0.1), ['mallet', -h + 0.68, 1.7, 0.38, 0.8], ['mallet', -h + 0.88, 1.7, 0.33, 0.1], ...row('chisel', 5, h - 0.48, h - 0.22, 1.74, 0.32, 0.22, 1, 0.1), ...row('punch', 4, h - 0.15, h, 1.74, 0.25, 0.17, 1, 0.1), ...row('file', 5, h - 0.48, h - 0.02, 1.36, 0.34, 0.24, 0, 1)] },
  tongs: { title: 'TONGS', base: 'racks', missing: [2], bench: (p, w) => { mould(p, w * 0.18); tins(p, -w * 0.32, 1); },
    tools: (h) => [...row('tongs', 5, -h + 0.1, h - 0.36, 2.27, 1.08, 0.78, 1, 0.2), ['callipers', h - 0.1, 2.24, 0.4, 0.1], ['callipers', h - 0.1, 1.74, 0.36, 0.9], ['callipers', h - 0.1, 1.3, 0.26, 0.1]] },
  pipework: { title: 'PIPEWORK', base: 'drawers', missing: [6], bench: (p, w) => { vice(p, -w * 0.26); valveJob(p, w * 0.18); },
    tools: (h) => [...row('pipeWrench', 4, -h + 0.08, -0.04, 2.26, 0.86, 0.5), ...row('adjustable', 4, 0.16, h - 0.05, 2.26, 0.54, 0.32), ['chainWrench', 0.2, 1.62, 0.52], ['chainWrench', 0.42, 1.62, 0.42], ...row('pliers', 2, h - 0.22, h - 0.05, 1.6, 0.4, 0.32), ['openEnd', -h + 0.7, 1.12, 0.36, 0, SIDE]] },
  gauging: { title: 'GAUGING', base: 'drawers', missing: [7], bench: (p, w) => { surfacePlate(p, w * 0.12); },
    pinned: (p, _, h) => dial(p, h - 0.15, 2.1),
    tools: (h) => [['caliper', -h + 0.02, 2.26, 0.78], ['caliper', -h + 0.29, 2.26, 0.56], ['square', -0.02, 2.26, 0.48], ['square', 0.0, 1.62, 0.3], ['micrometer', h - 0.34, 1.64, 0.3], ['micrometer', h - 0.33, 1.44, 0.25], ['micrometer', h - 0.32, 1.27, 0.2], ['micrometer', h - 0.31, 1.13, 0.16], ['callipers', -h + 0.12, 1.4, 0.32, 0.1], ['callipers', -h + 0.38, 1.4, 0.3, 0.9]] },
  issue: { title: 'Q-10  COLD ISSUE', base: 'racks', bench: (p, w) => { canisters(p, w); }, tools: () => [], pinned: (p) => gunOutline(p) },
  lifting: { title: 'LIFTING GEAR', base: 'shelf', missing: [2], bench: (p, w) => { chainHeap(p, w * 0.18); tins(p, -w * 0.3, 1); },
    tools: (h) => [['hook', -h + 0.12, 2.26, 0.52], ['hook', -h + 0.4, 2.26, 0.42], ['hook', -h + 0.62, 2.26, 0.34], ['chain', h - 0.4, 2.26, 0.85], ['chain', h - 0.13, 2.26, 0.72], ...row('shackle', 4, -h + 0.08, -h + 0.72, 1.62, 0.21, 0.13), ...row('shackle', 4, -h + 0.08, -h + 0.72, 1.3, 0.17, 0.1)] },
  ladles: { title: 'LADLES', base: 'shelf', missing: [3], bench: (p, w) => { mould(p, -w * 0.22); lying(p, 'mallet', 0.3, 0.36, 0.34, 1.9, 0.6); },
    tools: (h) => [...row('ladle', 6, -h + 0.11, h - 0.11, 2.28, 1.14, 0.86, 0, 0.5).map((t, i): Hung => (i % 2 ? [t[0], t[1], t[2], t[3] - 0.22, i > 2 ? 0.9 : 0.4] : t))] },
  fitting: { title: 'FITTING', base: 'drawers', missing: [9], bench: (p, w) => { vice(p, w * 0.28); tray(p, -w * 0.12); },
    tools: (h) => [...row('driver', 8, -h + 0.03, 0.05, 2.25, 0.42, 0.24, 1, 0), ...row('ratchet', 4, -h + 0.05, -0.12, 1.72, 0.44, 0.3), ['saw', h - 0.4, 2.26, 0.52], ['saw', h - 0.18, 2.26, 0.46], ...row('pliers', 4, 0.06, h - 0.06, 1.62, 0.36, 0.24), ...row('file', 4, -h + 0.05, -0.12, 1.24, 0.24, 0.2, 0, 1)] },
} satisfies Record<string, Station>;
export type StationName = keyof typeof STATIONS;

/** A drop of paint between two points: the fat outline first, then the pocket over it. */
export function blob(f: Faces, ax: number, ay: number, bx: number, by: number, r: number, z: number) {
  const a = Math.atan2(by - ay, bx - ax), n = 7, pts: V2[] = [];
  for (let i = 0; i <= n; i++) pts.push([bx + r * cos(a - PI / 2 + (i * PI) / n), by + r * sin(a - PI / 2 + (i * PI) / n)]);
  for (let i = 0; i <= n; i++) pts.push([ax + r * cos(a + PI / 2 + (i * PI) / n), ay + r * sin(a + PI / 2 + (i * PI) / n)]);
  const v = ([x, y]: V2) => ({ p: [x, y, z], n: [0, 0, 1], uv: [x, y] });
  for (let i = 1; i + 1 < pts.length; i++) f.tri(v(pts[0]), v(pts[i]), v(pts[i + 1]));
}

/** Prints and small steel that never throws a shadow worth having is `hung`; the furniture that does is `body`. */
export function station(name: StationName, w: number, n: number) {
  const s: Station = STATIONS[name], body = new Part(), hung = new Part(), half = w / 2 - 0.14;
  chest(body, hung, w, n, s.base);
  // Timber top, edged in steel, scarred where the work is done.
  body.add('patternTimber', box(w + 0.01, 0.046, DEEP + 0.02, 0.007).translate(0, BENCH - 0.024, DEEP / 2 + 0.02), { shade: 0.62 + 0.1 * hash(n, 2), slide: true });
  body.add('hullBlack', box(w + 0.014, 0.052, 0.014, 0.004).translate(0, BENCH - 0.026, DEEP + 0.034), { shade: 1.1, wear: 0.9 });
  for (let k = 0; k < 5; k++) hung.add('steel', flat(0.0085, 0.006, 8).translate(-w / 2 + 0.12 + (k * (w - 0.24)) / 4, BENCH - 0.026, DEEP + 0.043));
  // The board: punched sheet in a bolted angle frame.
  const f = new Faces(), x0 = -w / 2 + 0.04, x1 = w / 2 - 0.04, y0 = LOW - 0.05, y1 = HIGH + 0.05;
  f.flat([x0, y0, FACE], [x1, y0, FACE], [x1, y1, FACE], [x0, y1, FACE], [[x0 * 2, y0 * 2], [x1 * 2, y0 * 2], [x1 * 2, y1 * 2], [x0 * 2, y1 * 2]], [0.9, 0.9, 1.15, 1.15]);
  body.add('pegSteel', f.build(), { shadow: false });
  body.add('black', box(w - 0.02, TOP - BENCH, 0.03, 0).translate(0, (TOP + BENCH) / 2, 0.02));
  for (const e of [-1, 1]) {
    body.add('hullBlack', box(0.055, TOP - BENCH, 0.1, 0.006).translate(e * (w / 2 - 0.0275), (TOP + BENCH) / 2, 0.055), { wear: 0.55 });
    body.add('hullBlack', box(w - 0.11, 0.06, 0.1, 0.006).translate(0, e > 0 ? HIGH + 0.07 : LOW - 0.07, 0.055), { wear: 0.55 });
    for (let k = 0; k < 4; k++) hung.add('steel', hexBolt(0.012).translate(e * (w / 2 - 0.0275), LOW + 0.05 + (k * (HIGH - LOW - 0.1)) / 3, 0.106), { shade: 0.75 });
  }
  // Pockets: a white line round each tool's own shape, worn by the hands that reach for it.
  const line = new Faces(), pocket = new Faces();
  s.tools(half).forEach(([kind, x, y, l, v = 0, turned = 0], k) => {
    const c = cos(turned), d = sin(turned), tool = new Part();
    TOOLS[kind](tool, l, v, (ax, ay, bx, by, r) => {
      const [px, py, qx, qy] = [x + ax * c - ay * d, y + ax * d + ay * c, x + bx * c - by * d, y + bx * d + by * c];
      blob(line, px, py, qx, qy, r + 0.0165, FACE + 0.007); blob(pocket, px, py, qx, qy, r + 0.0115, FACE + 0.014);
    });
    if (s.missing?.includes(k)) { tag(hung, x, y - 0.02, n + k); return; }
    hung.merge(tool, x, y, HANG, 0, 0, turned + (turned ? 0 : (hash(n, k, 4) - 0.5) * 0.035));
    // Two pegs carry it: one at its head, and a spring clip lower down.
    hung.add('steel', rod(0.0055, 0.075, 6).rotateX(PI / 2).translate(x, y + 0.006, FACE), { shade: 0.7 });
    hung.add('steelDark', box(0.03, 0.012, 0.05, 0.003).rotateZ(turned).translate(x + sin(turned) * l * 0.6, y - cos(turned) * l * 0.6, FACE + 0.03), { shade: 0.9 });
  });
  if (!line.empty) { hung.add('white', line.build(), { shade: 0.62 }); hung.add('rubber', pocket.build(), { shade: 0.95 }); }
  s.pinned?.(hung, w, half);
  s.bench(body, w);
  hood(body, w, s.title, n);
  return { body, hung };
}

/** A folded steel hood, its strip light tucked under the lip, and the trade on its brow. */
function hood(p: Part, w: number, title: string, n: number) {
  p.add('hullBlack', box(w + 0.01, 0.035, 0.36, 0.006).translate(0, TOP + 0.012, 0.18), { wear: 0.6 });
  p.add('hullBlack', box(w + 0.01, 0.13, 0.022, 0.005).rotateX(-0.22).translate(0, TOP - 0.03, 0.36), { wear: 0.8 });
  for (const e of [-1, 1]) p.add('hullBlack', plate([[0, 0], [0.35, 0], [0.38, -0.1], [0.1, -0.26], [0, -0.26]], 0.016, { back: true, c: 0.003 }).rotateY(-PI / 2).translate(e * (w / 2 - 0.02) + 0.008, TOP, 0), { wear: 0.6 });
  p.add('aluminiumDark', box(w * 0.72, 0.034, 0.075, 0.008).translate(0, TOP - 0.024, 0.27), { shade: 0.7 });
  p.lens(box(w * 0.68, 0.014, 0.044, 0.005).translate(0, TOP - 0.045, 0.27), 0xffcf98, 2.1);
  p.wash(0xffc68a, 0.2, w * 0.95, 1.25, 0, HIGH - 0.35, FACE + 0.018);
  const size = Math.min(0.082, (w - 0.42) / (title.length * 0.47 + 0.3)), long = size * (title.length * 0.47 + 0.3);
  p.decal({ kind: 'stencil', text: title, size, color: 0xe2d6bb, worn: 0.35 }, -w / 2 + 0.07 + long / 2, TOP - 0.024, 0.374, 0, -0.22);
  p.decal({ kind: 'stencil', text: String(n + 1).padStart(2, '0'), size: 0.075, color: 0xd8d2c4, worn: 0.4 }, w / 2 - 0.14, TOP - 0.024, 0.374, 0, -0.22);
}

export function tag(p: Part, x: number, y: number, seed: number) {
  p.add('steel', rod(0.0055, 0.075, 6).rotateX(PI / 2).translate(x, y + 0.026, FACE), { shade: 0.7 });
  p.add('lanyard', tube([[x, y + 0.022, 0.13], [x - 0.012, y - 0.01, 0.132], [x, y - 0.032, 0.132]], 0.002, 5), { shadow: false });
  p.decal({ kind: 'tag', title: 'OUT', red: seed % 2 === 0 }, x, y - 0.1, 0.13, 0, 0, (hash(seed) - 0.5) * 0.24);
}

/** A cast label holder with its card, over a cup pull. */
function pull(p: Part, x: number, y: number, z: number, small: boolean, seed: number) {
  const top = small ? y : y + 0.042, W = 0.118;
  p.add('brass', plate([[-W / 2, -0.027], [W / 2, -0.027], [W / 2, 0.027], [-W / 2, 0.027]], 0.008, { c: 0.0025, holes: [[[-W / 2 + 0.012, -0.016], [W / 2 - 0.012, -0.016], [W / 2 - 0.012, 0.016], [-W / 2 + 0.012, 0.016]]] }).translate(x - (small ? 0.09 : 0), top, z + 0.009), { shade: 0.72 });
  p.add('cream', box(W - 0.018, 0.036, 0.002, 0).translate(x - (small ? 0.09 : 0), top, z + 0.0045), { shade: 0.5 + 0.2 * hash(seed) });
  for (const [dx, l] of [[-0.012, 0.05], [0.004, 0.066]] as const) p.add('black', box(l, 0.0035, 0.001, 0).translate(x - (small ? 0.09 : 0) + dx * 0.5, top - 0.006 + dx * 0.6, z + 0.0065), { shadow: false });
  const cx = small ? x + 0.075 : x, cy = small ? y : y - 0.026;
  // Half a dome, open underneath, on a flat flange.
  p.add('brass', turn([[0.034, 0], [0.031, 0.018], [0.02, 0.028], [0, 0.03]], 12, { soft: true, from: 0, arc: PI }).scale(1.65, 1, 0.8).rotateX(PI / 2).translate(cx, cy - 0.012, z), { shade: 0.8 });
  p.add('brass', box(0.128, 0.007, 0.01, 0.002).translate(cx, cy + 0.017, z + 0.004), { shade: 0.7 });
}

function chest(p: Part, small: Part, w: number, n: number, base: Station['base']) {
  const top = BENCH - 0.05, foot = 0.1, z = DEEP;
  p.add('black', box(w - 0.06, foot + 0.01, DEEP - 0.08, 0).translate(0, foot / 2, (DEEP - 0.08) / 2));
  p.add('railSteel', box(w - 0.05, 0.012, 0.012, 0.002).translate(0, foot - 0.012, DEEP - 0.034), { shade: 0.4 });
  const frame = (x: number) => p.add('hullBlack', box(0.045, top - foot, DEEP, 0.005).translate(x, (top + foot) / 2, DEEP / 2), { wear: 0.6 });
  frame(-w / 2 + 0.0225); frame(w / 2 - 0.0225);
  for (const y of [foot + 0.0175, top - 0.0175]) p.add('hullBlack', box(w - 0.09, 0.035, DEEP - 0.012, 0.004).translate(0, y, (DEEP - 0.012) / 2), { wear: 0.6 });
  const y0 = foot + 0.042, y1 = top - 0.042, inner = w - 0.09;
  if (base === 'drawers' || base === 'racks') {
    // Columns of drawers, no two chests cut up alike. One is never quite shut.
    const cols = base === 'racks' ? 1 : w > 1.6 ? 3 : 2, cw = (base === 'racks' ? inner * 0.44 : inner) / cols, open = Math.floor(hash(n, 8) * cols), left = -inner / 2;
    p.add('black', box(inner, y1 - y0, DEEP - 0.06, 0).translate(0, (y0 + y1) / 2, (DEEP - 0.06) / 2));
    for (let c = 0; c < cols; c++) {
      const x = left + (c + 0.5) * cw, cuts = [[1, 1.25, 1.7, 2.3], [1, 1, 1.9], [1.1, 1.1, 1.1, 1.1], [1, 1, 1, 1.4, 1.8], [1.2, 2.4]][Math.floor(hash(n, c, 5) * 5)], all = cuts.reduce((a, q) => a + q);
      if (c) p.add('hullBlack', box(0.024, y1 - y0, 0.05, 0.003).translate(x - cw / 2, (y0 + y1) / 2, DEEP - 0.03), { wear: 0.6 });
      let y = y1;
      cuts.forEach((q, k) => {
        const h = ((y1 - y0) * q) / all, out = c === open && k === Math.floor(hash(n, 6) * 2) ? 0.16 : hash(n, c, k) > 0.86 ? 0.022 : 0, front = z - 0.012 + out, dw = cw - 0.032;
        p.add('hullBlack', box(dw, h - 0.012, 0.024, 0.005).translate(x, y - h / 2, front - 0.012), { shade: 0.88 + 0.28 * hash(n, c, k, 2), slide: true, wear: 0.75 });
        pull(small, x, y - h / 2, front, h < 0.135, n * 31 + c * 7 + k);
        for (const e of [-1, 1]) for (const v of h > 0.12 ? [-1, 1] : [0]) small.add('brass', flat(0.0065, 0.005, 8).translate(x + e * (dw / 2 - 0.022), y - h / 2 + v * (h / 2 - 0.028), front + 0.001), { shade: 0.6 });
        if (out > 0.1) {
          for (const e of [-1, 1]) p.add('steel', box(0.012, h * 0.62, out + 0.1, 0.002).translate(x + e * (dw / 2 - 0.02), y - h * 0.55, front - out / 2 - 0.06), { shade: 0.6 });
          p.add('steelDark', box(dw - 0.04, 0.01, out + 0.1, 0).translate(x, y - h * 0.62, front - out / 2 - 0.06));
          for (let i = 0; i < 6; i++) small.add('cutSteel', rod(0.011 + i * 0.0022, 0.05, 12).translate(x - dw * 0.36 + i * dw * 0.145, y - h * 0.6, front - 0.06 - 0.03 * (i % 2)), { shade: 0.7 });
        }
        y -= h;
      });
    }
    if (base === 'racks') {
      // The other half stands open: rods, bar ends and long tapers upright in tubes.
      const x = inner * 0.22, rw = inner * 0.56;
      p.add('hullBlack', box(0.03, y1 - y0, DEEP - 0.05, 0.004).translate(x - rw / 2, (y0 + y1) / 2, (DEEP - 0.05) / 2 + 0.03), { wear: 0.6 });
      for (const y of [y0 + 0.12, y0 + 0.42]) p.add('hullBlack', box(rw - 0.03, 0.03, 0.02, 0.003).translate(x, y, DEEP - 0.03), { wear: 1 });
      for (let i = 0; i < 9; i++) { const r = 0.017 + 0.016 * hash(n, i, 3), q = x - rw / 2 + 0.07 + (i * (rw - 0.13)) / 8; p.add((['castSteel', 'brass', 'railSteel', 'copper', 'cutSteel'] as const)[Math.floor(hash(i, n) * 5)], rod(r, 0.36 + 0.2 * hash(i, n, 7), 12).rotateX(-0.06 * hash(n, i)).translate(q, y0 + 0.012, DEEP - 0.075 - 0.05 * (i % 2)), { shade: 0.55 + 0.2 * hash(i, 4), wear: 0.7 }); }
    }
  } else if (base === 'doors') {
    p.add('black', box(inner, y1 - y0, DEEP - 0.05, 0).translate(0, (y0 + y1) / 2, (DEEP - 0.05) / 2));
    for (const e of [-1, 1]) {
      const dw = inner / 2 - 0.012, x = (e * inner) / 4;
      p.add('hullBlack', box(dw, y1 - y0 - 0.01, 0.026, 0.007).translate(x, (y0 + y1) / 2, z - 0.013), { slide: true, shade: 1 + 0.12 * e, wear: 0.8 });
      for (let k = 0; k < 6; k++) p.add('hullBlack', box(dw * 0.62, 0.014, 0.022, 0.004).rotateX(0.5).translate(x, y0 + 0.13 + k * 0.034, z + 0.004), { shade: 1.25, wear: 0.8 });
      p.add('brass', box(0.03, 0.12, 0.012, 0.004).translate(-e * 0.045, (y0 + y1) / 2 + 0.1, z + 0.006), { shade: 0.7 }); p.add('steel', tube([[-e * 0.045, (y0 + y1) / 2 + 0.13, z + 0.01], [-e * 0.045, (y0 + y1) / 2 + 0.13, z + 0.045], [-e * 0.045, (y0 + y1) / 2 + 0.05, z + 0.045]], 0.008, 8));
      for (const y of [y0 + 0.07, y1 - 0.07]) { p.add('steel', rod(0.011, 0.07, 10).translate(e * (inner / 2 - 0.012), y - 0.035, z + 0.004), { shade: 0.7 }); p.add('steel', box(0.07, 0.05, 0.006, 0.002).translate(e * (inner / 2 - 0.05), y, z + 0.004), { shade: 0.6 }); }
    }
  } else {
    // An open shelf: the heavy, awkward things, and the boxes that go out on jobs.
    p.add('black', box(inner, y1 - y0, 0.03, 0).translate(0, (y0 + y1) / 2, 0.03));
    const mid = (y0 + y1) / 2 + 0.03; p.add('hullBlack', box(inner, 0.026, DEEP - 0.04, 0.004).translate(0, mid, DEEP / 2), { wear: 0.8 });
    toolbox(p, -inner * 0.27, y0, 0.27, 0.5, 'foundryOrange'); toolbox(p, inner * 0.26, y0, 0.3, 0.44, 'charcoal');
    for (let i = 0; i < 5; i++) { const x = -inner / 2 + 0.13 + i * 0.15, r = 0.05 + 0.014 * (i % 3); p.add(i % 2 ? 'castSteel' : 'brass', turn([[r * 0.45, 0], [r, 0], [r, 0.12], [r * 0.45, 0.12], [r * 0.45, 0]], 18).translate(x, mid + 0.013, 0.3 + 0.06 * (i % 2)), { shade: 0.55, wear: 0.8 }); }
    toolbox(p, inner * 0.3, mid + 0.013, 0.28, 0.36, 'foundryBlue', 0.17);
  }
}

export function toolbox(p: Part, x: number, y: number, z: number, w: number, paint: Paint, h = 0.2) {
  p.add(paint, box(w, h * 0.68, 0.22, 0.012).translate(x, y + h * 0.34, z), { shade: 0.85, wear: 1 });
  p.add(paint, box(w + 0.012, h * 0.3, 0.23, 0.02).translate(x, y + h * 0.84, z), { shade: 0.95, wear: 1 });
  for (const e of [-1, 1]) { p.add('steel', box(0.03, 0.07, 0.012, 0.003).translate(x + e * w * 0.3, y + h * 0.68, z + 0.117), { shade: 0.8 }); p.add('steelDark', box(0.02, 0.03, 0.02, 0.003).translate(x + e * 0.08, y + h, z)); }
  p.add('rubber', tube([[x - 0.08, y + h, z], [x - 0.07, y + h + 0.035, z], [x + 0.07, y + h + 0.035, z], [x + 0.08, y + h, z]], 0.009, 8), { shade: 1.3 });
}

// --- on the bench: one job each, left when the shift stopped ---------------------------------------------------------------------
const lying = (p: Part, kind: ToolName, x: number, z: number, l: number, turned: number, v = 0) => { const t = new Part(); TOOLS[kind](t, l, v, () => {}); p.merge(t, x, BENCH + 0.018, z, turned, -PI / 2); };
export function vice(p: Part, x: number) {
  const y = BENCH, z = 0.3, blue = { shade: 1.5, wear: 1 };
  p.add('foundryBlue', turn([[0, 0], [0.1, 0], [0.1, 0.02], [0.066, 0.036], [0.06, 0.07], [0, 0.07]], 20).translate(x, y, z - 0.02), blue);
  for (const e of [-1, 1]) p.add('steel', hexBolt(0.013).rotateX(-PI / 2).translate(x + e * 0.08, y + 0.021, z - 0.02));
  p.add('foundryBlue', plate([[-0.13, 0.07], [0.05, 0.07], [0.05, 0.2], [0.0, 0.205], [-0.03, 0.15], [-0.13, 0.14]], 0.12, { back: true, c: 0.01 }).rotateY(-PI / 2).translate(x - 0.06, y, z), blue);
  p.add('foundryBlue', plate([[0.085, 0.075], [0.16, 0.075], [0.16, 0.13], [0.125, 0.2], [0.085, 0.205]], 0.12, { back: true, c: 0.01 }).rotateY(-PI / 2).translate(x - 0.06, y, z), blue);
  for (const d of [0.052, 0.083]) p.add('cutSteel', box(0.15, 0.036, 0.012, 0.003).translate(x, y + 0.192, z + d), { shade: 0.7 });
  p.add('cutSteel', rod(0.013, 0.13, 12).rotateX(PI / 2).translate(x, y + 0.1, z + 0.12), { shade: 0.7 }); p.add('steel', flat(0.024, 0.035, 14).translate(x, y + 0.1, z + 0.25));
  p.add('cutSteel', tube([[x - 0.075, y + 0.03, z + 0.25], [x + 0.055, y + 0.18, z + 0.25]], 0.0065, 8)); for (const [dx, dy] of [[-0.075, 0.03], [0.055, 0.18]]) p.add('steel', turn([[0, -0.011], [0.011, 0], [0, 0.011]], 10, { soft: true }).translate(x + dx, y + dy, z + 0.25));
}
function tins(p: Part, x: number, n: number) {
  for (let k = 0; k < n; k++) { const r = 0.05 + 0.012 * k, h = 0.13 - 0.02 * k, X = x + k * 0.14; p.add(k ? 'olive' : 'red', turn([[0, 0], [r, 0], [r, 0.004], [r * 0.985, 0.008], [r * 0.985, h - 0.008], [r, h - 0.004], [r, h], [r * 0.86, h], [r * 0.86, h - 0.006], [0, h - 0.006]], 20).translate(X, BENCH, 0.2 + 0.05 * k), { shade: 0.75, wear: 1 }); }
  // An oiler with a long spout.
  const X = x + n * 0.14 + 0.01; p.add('brass', turn([[0, 0], [0.042, 0], [0.045, 0.006], [0.042, 0.03], [0.014, 0.072], [0.011, 0.09], [0, 0.09]], 18, { soft: true }).translate(X, BENCH, 0.32), { shade: 0.75 }); p.add('brass', tube([[X, BENCH + 0.085, 0.32], [X + 0.03, BENCH + 0.14, 0.33], [X + 0.1, BENCH + 0.18, 0.35]], (t) => 0.0065 - 0.0035 * t, 8), { shade: 0.8 });
}
function tray(p: Part, x: number) {
  const y = BENCH, z = 0.29, W = 0.42, D = 0.24;
  p.add('steel', box(W, 0.008, D, 0.002).translate(x, y + 0.006, z), { shade: 0.6 }); for (const e of [-1, 1]) { p.add('steel', box(W, 0.036, 0.007, 0.002).translate(x, y + 0.02, z + (e * D) / 2), { shade: 0.75 }); p.add('steel', box(0.007, 0.036, D, 0.002).translate(x + (e * W) / 2, y + 0.02, z), { shade: 0.75 }); }
  for (let i = 0; i < 16; i++) { const X = x + (hash(i, 1) - 0.5) * (W - 0.07), Z = z + (hash(i, 2) - 0.5) * (D - 0.07), r = 0.009 + 0.007 * hash(i, 3); if (i % 3) { p.add(i % 2 ? 'cutSteel' : 'brass', ring(r * 1.7, r * 0.8, r, 6).rotateX(PI / 2).translate(X, y + 0.012 + r / 2, Z), { shade: 0.7 }); } else { p.add('steel', rod(r * 0.7, 0.055, 8).rotateZ(PI / 2).rotateY(hash(i, 5) * 6).translate(X, y + 0.02, Z)); } }
}
function dieJob(p: Part, x: number) {
  const y = BENCH, z = 0.3; for (const [dx, dz, r] of [[0, 0, 0.105], [-0.24, 0.03, 0.08]] as const) { p.add('castSteel', turn([[r * 0.5, 0], [r - 0.004, 0], [r, 0.004], [r, 0.055], [r - 0.004, 0.06], [r * 0.5, 0.06], [r * 0.5, 0]], 28).translate(x + dx, y, z + dz), { shade: 0.68, wear: 1 }); for (let k = 0; k < 6; k++) p.add('black', rod(0.007, 0.002, 8).translate(x + dx + cos(k * PI / 3) * r * 0.76, y + 0.0595, z + dz + sin(k * PI / 3) * r * 0.76), { shadow: false }); }
  p.add('cutSteel', rod(0.05, 0.16, 20).translate(x, y + 0.012, z), { shade: 0.8 }); p.add('brass', rod(0.053, 0.022, 20).translate(x, y + 0.13, z), { shade: 0.8 });
}
function mould(p: Part, x: number) {
  // Half a sand mould's pattern and the casting it made, chilled where it lay.
  const y = BENCH, z = 0.28; p.add('patternTimber', box(0.44, 0.03, 0.27, 0.005).translate(x, y + 0.016, z), { shade: 0.95 });
  p.add('castDark', turn([[0, 0], [0.1, 0], [0.1, 0.022], [0.052, 0.034], [0.046, 0.1], [0.03, 0.106], [0, 0.106]], 22).translate(x - 0.08, y + 0.031, z), { shade: 0.9, wear: 1 }); p.add('patternTimber', turn([[0, 0], [0.076, 0], [0.076, 0.02], [0.04, 0.03], [0.036, 0.08], [0, 0.084]], 20).translate(x + 0.12, y + 0.031, z + 0.02), { shade: 1.05 });
}
function valveJob(p: Part, x: number) {
  const y = BENCH, z = 0.3; p.add('castGrey', turn([[0.05, 0], [0.1, 0], [0.1, 0.018], [0.062, 0.024], [0.07, 0.07], [0.062, 0.12], [0.1, 0.126], [0.1, 0.144], [0.05, 0.144], [0.05, 0]], 24).rotateZ(PI / 2).translate(x + 0.07, y + 0.1, z), { shade: 0.6, wear: 1 });
  for (const dx of [-0.066, 0.062]) for (let k = 0; k < 6; k++) p.add('steel', hexBolt(0.009).rotateY(PI / 2 * Math.sign(dx)).translate(x + dx, y + 0.1 + sin(k * PI / 3) * 0.082, z + cos(k * PI / 3) * 0.082));
  p.add('brass', rod(0.014, 0.13, 12).rotateZ(PI / 2).translate(x + 0.34, y + 0.015, z + 0.06), { shade: 0.85 }); p.add('red', ring(0.07, 0.056, 0.016, 24).rotateX(PI / 2).translate(x + 0.25, y + 0.01, z - 0.06), { shade: 0.8, wear: 1 }); for (const a of [0.3, 1.35]) p.add('red', box(0.12, 0.01, 0.014, 0.003).rotateY(a).translate(x + 0.25, y + 0.01, z - 0.06), { shade: 0.8 });
  p.decal({ kind: 'tag', title: 'RE-SEAT' }, x + 0.09, y + 0.05, z + 0.12, 0.1, -0.5);
}
function surfacePlate(p: Part, x: number) {
  const y = BENCH, z = 0.28; p.add('castDark', box(0.52, 0.075, 0.33, 0.008).translate(x, y + 0.05, z), { shade: 0.8 }); p.add('cutSteel', box(0.5, 0.008, 0.31, 0.002).translate(x, y + 0.09, z), { shade: 0.62, wear: 0.4 }); for (const e of [-1, 1]) p.add('steel', rod(0.02, 0.014, 10).translate(x + e * 0.2, y, z + 0.1));
  // A height gauge, and the part it was measuring.
  p.add('castSteel', turn([[0, 0], [0.045, 0], [0.045, 0.018], [0.02, 0.026], [0, 0.026]], 20).translate(x + 0.14, y + 0.094, z), { shade: 0.6 }); p.add('cutSteel', rod(0.007, 0.32, 10).translate(x + 0.14, y + 0.11, z)); p.add('brass', box(0.03, 0.03, 0.03, 0.004).translate(x + 0.14, y + 0.27, z)); p.add('cutSteel', tube([[x + 0.14, y + 0.27, z], [x + 0.02, y + 0.245, z + 0.02]], 0.004, 6));
  p.add('cutSteel', turn([[0.02, 0], [0.06, 0], [0.06, 0.03], [0.036, 0.04], [0.036, 0.14], [0.02, 0.14], [0.02, 0]], 24).translate(x - 0.06, y + 0.094, z + 0.02), { shade: 0.78 });
}
function regulator(p: Part, x: number) {
  const y = BENCH, z = 0.14; p.add('brass', rod(0.02, 0.34, 14).rotateZ(PI / 2).translate(x + 0.17, y + 0.16, z), { shade: 0.75 });
  for (const k of [0, 1]) { p.add('charcoal', turn([[0, 0], [0.038, 0], [0.038, 0.09], [0.026, 0.11], [0, 0.11]], 18).translate(x - 0.07 + k * 0.17, y + 0.03, z), { shade: 1.2 }); p.add('brass', flat(0.045, 0.026, 22).translate(x - 0.07 + k * 0.17, y + 0.215, z + 0.03), { shade: 0.7 }); p.decal({ kind: 'dial', unit: 'BAR', max: 16, at: 0, w: 0.076 }, x - 0.07 + k * 0.17, y + 0.215, z + 0.044); }
  p.add('red', rod(0.022, 0.03, 6).translate(x + 0.02, y + 0.18, z)); p.add('foundryBlue', tube([[x + 0.16, y + 0.16, z], [x + 0.24, y + 0.15, z + 0.02], [x + 0.28, y + 0.06, z + 0.08], [x + 0.3, y + 0.012, z + 0.16], [x + 0.42, y + 0.012, z + 0.22], [x + 0.55, y + 0.012, z + 0.14]], 0.0095, 8), { shade: 1.4, wear: 0 });
}
function chainHeap(p: Part, x: number) {
  const pts = Array.from({ length: 64 }, (_, i): V3 => { const a = i * 0.52, r = 0.045 + 0.1 * Math.abs(sin(i * 0.31)); return [x + cos(a) * r, BENCH + 0.012 + 0.026 * (i / 64) * (1.6 - r * 8), 0.3 + sin(a) * r * 0.85]; });
  pts.forEach((q, i) => { const a = pts[Math.min(63, i + 1)], b = pts[Math.max(0, i - 1)]; p.add('castSteel', tube(bend(0, 0, 1, 0, 2 * PI, 8).map(([u, v]): V3 => [u * 0.024, v * 0.015, 0]), 0.006, 5).rotateX(i % 2 ? PI / 2 : 0.5).rotateY(-Math.atan2(a[2] - b[2], a[0] - b[0])).translate(...q), { shade: 0.55, wear: 1 }); });
  const t = new Part(); TOOLS.hook(t, 0.3, 0, () => {}); p.merge(t, x - 0.26, BENCH + 0.028, 0.36, 0.7, -PI / 2);
}
function bearings(p: Part, x: number) {
  for (const [dx, dz, r, up] of [[0, 0, 0.1, 0], [0.21, 0.05, 0.07, 0], [-0.17, 0.07, 0.055, 0]] as const) {
    const q = new Part(); q.add('cutSteel', ring(r, r * 0.78, r * 0.42, 28), { shade: 0.85, wear: 0.4 }); q.add('cutSteel', ring(r * 0.56, r * 0.4, r * 0.42, 24), { shade: 0.85, wear: 0.4 }); q.add('brass', ring(r * 0.71, r * 0.63, r * 0.3, 24), { shade: 0.6 });
    for (let k = 0; k < 10; k++) q.add('cutSteel', turn([[0, -r * 0.1], [r * 0.07, -r * 0.07], [r * 0.1, 0], [r * 0.07, r * 0.07], [0, r * 0.1]], 8, { soft: true }).translate(cos(k * PI / 5) * r * 0.67, sin(k * PI / 5) * r * 0.67, 0), { shade: 1 });
    p.merge(q, x + dx, BENCH + r * 0.21 + up, 0.28 + dz, 0, -PI / 2);
  }
}
/** Six Q-10 canisters in a padded rack, one gone. */
function canisters(p: Part, w: number) {
  p.add('hullBlack', box(w - 0.3, 0.07, 0.2, 0.008).translate(0, BENCH + 0.036, 0.22), { wear: 0.8 }); p.add('foundryOrange', box(w - 0.29, 0.02, 0.012, 0.003).translate(0, BENCH + 0.055, 0.325), { shade: 0.9 });
  const n = Math.floor((w - 0.4) / 0.18);
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * 0.18; p.add('rubber', turn([[0.05, 0], [0.068, 0], [0.068, 0.02], [0.05, 0.02], [0.05, 0]], 20).translate(x, BENCH + 0.07, 0.22), { shade: 1.3 }); if (k === 3) continue;
    p.add('stainless', turn([[0, 0], [0.044, 0], [0.047, 0.01], [0.047, 0.17], [0.036, 0.205], [0.02, 0.215], [0, 0.215]], 20, { soft: true }).translate(x, BENCH + 0.075, 0.22), { shade: 0.75, frost: 0.22 });
    p.add('foundryBlue', rod(0.0482, 0.045, 20).translate(x, BENCH + 0.17, 0.22), { shade: 1.8, wear: 0.8 }); p.add('brass', turn([[0, 0], [0.017, 0], [0.017, 0.022], [0.024, 0.026], [0.024, 0.042], [0, 0.042]], 14).translate(x, BENCH + 0.288, 0.22), { shade: 0.85 });
  }
}
/** The one pocket with nothing in it: the gun itself hangs in the arch behind you. */
function gunOutline(p: Part) {
  const a = new Faces(), c = new Faces(), y = 1.92, parts: [number, number, number, number, number][] = [[-0.52, 0, -0.2, 0, 0.055], [-0.22, 0.012, 0.2, 0.012, 0.085], [-0.1, 0.1, 0.12, 0.1, 0.03], [0.2, 0, 0.48, -0.035, 0.05], [0.46, 0, 0.5, -0.12, 0.045], [0.12, -0.06, 0.18, -0.22, 0.034], [-0.16, -0.06, -0.16, -0.2, 0.05], [-0.42, -0.04, -0.42, -0.13, 0.022]];
  for (const [ax, ay, bx, by, r] of parts) { blob(a, ax, y + ay, bx, y + by, r + 0.021, FACE + 0.007); blob(c, ax, y + ay, bx, y + by, r + 0.013, FACE + 0.014); }
  p.add('white', a.build(), { shade: 0.85 }); p.add('rubber', c.build(), { shade: 0.95 });
  for (const x of [-0.36, 0.3]) { p.add('steel', box(0.045, 0.02, 0.1, 0.005).translate(x, y - 0.072, FACE + 0.05)); p.add('rubber', box(0.05, 0.05, 0.02, 0.006).translate(x, y - 0.052, FACE + 0.1), { shade: 1.4 }); }
  p.decal({ kind: 'plate', title: 'QUENCH GUN  Q-10', lines: ['ISSUED AT THE ARCH'], w: 0.42, h: 0.12 }, -0.2, 1.52, FACE + 0.006);
  p.decal({ kind: 'warning', title: 'LIQUID NITROGEN', text: 'GLOVES AND VISOR', w: 0.34, h: 0.19 }, 0.34, 1.49, FACE + 0.006);
}
function dial(p: Part, x: number, y: number) {
  p.add('castDark', flat(0.13, 0.05, 28).translate(x, y, FACE + 0.03), { shade: 1.1, wear: 1 }); p.add('brass', ring(0.128, 0.108, 0.02, 28).translate(x, y, FACE + 0.06), { shade: 0.75 }); p.decal({ kind: 'dial', unit: 'µm', max: 100, at: 0.42, w: 0.2 }, x, y, FACE + 0.056);
}
