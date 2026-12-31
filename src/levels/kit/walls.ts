// The ring's wall: a dark backing on the blockout's wall face, a rubber plinth, a service band you could work on, rows
// of removable panels between ring frames, and a cornice where it meets the roof. It follows any outline, steps round
// doorways, and never comes more than FRAME_DEPTH into the room.
import { barX, bend, box, plate, rib, tube, type V2 } from './shape';
import { hash, pick, Part, type Paint } from './paint';
import { hexBolt, panel, type PanelKind } from './panels';
import { runs, spans, type Opening, type Run, type RunOptions } from './run';
import type { Outline } from '../shared/blockout';
import type { LevelBuilder } from '../../game/level';

export const FRAME_DEPTH = 0.2;
/** Where the panels' faces lie, and the service band's recess. */
export const PANEL_FACE = 0.085;
const BACK = 0.045;

export interface WallStyle {
  /** Replace the construction along a run while retaining outline and opening handling. */
  buildRun?: typeof wallRun;
  panel: Paint; lower: Paint; frame: Paint; metal: Paint; plinth: Paint;
  /** Kinds to deal out, repeated for weight. */
  kinds: PanelKind[]; lowerKinds: PanelKind[];
  /** Metres between ring frames, before fitting to each edge. */
  pitch: number;
  /** Bottom and top of the service band above the floor, or null for none. */
  band: [number, number] | null;
  /** Radius the frames turn through into a bare vault; 0 ends them under the ceiling's edge on a knee brace. */
  haunch: number;
  /** Tallest panel. */
  row: number;
  /** Rime, thickest at the floor. */
  frost: number;
}
export const SAGE_WALL: WallStyle = {
  panel: 'sage', lower: 'sageDark', frame: 'aluminiumDark', metal: 'aluminium', plinth: 'rubber',
  kinds: ['plain', 'plain', 'pressed', 'pressed', 'split', 'hatch', 'plain', 'vent'], lowerKinds: ['plain', 'plain', 'hatch', 'perf', 'plain', 'ribbed'],
  pitch: 2.4, band: [1.12, 1.46], haunch: 0, row: 1.7, frost: 0.12,
};
/** Pale metal for plant rooms: machinery decks, coil rooms. */
export const PLANT_WALL: WallStyle = {
  ...SAGE_WALL, panel: 'aluminium', lower: 'aluminiumDark', frame: 'steelDark', metal: 'stainless',
  kinds: ['plain', 'pressed', 'ribbed', 'plain', 'perf', 'split', 'hatch'], lowerKinds: ['ribbed', 'plain', 'hatch', 'ribbed'],
};

/** White enamel on steel: laboratories, stores, clean rooms. */
export const WHITE_WALL: WallStyle = {
  ...SAGE_WALL, panel: 'white', lower: 'sageGrey', frame: 'galvDark', metal: 'aluminium',
  kinds: ['plain', 'pressed', 'plain', 'hatch', 'split', 'plain'], lowerKinds: ['plain', 'pressed', 'plain', 'hatch'], frost: 0.08,
};
/** Bare stainless and ribbed sheet, no colour at all: tanks, cold stores, anything washed down. */
export const STEEL_WALL: WallStyle = {
  ...SAGE_WALL, panel: 'tank', lower: 'tankDark', frame: 'steelDark', metal: 'stainless',
  kinds: ['plain', 'ribbed', 'pressed', 'plain', 'split', 'plain'], lowerKinds: ['ribbed', 'plain', 'perf'],
};
/** Teal plant enamel over a dark dado: where the water is. */
export const TEAL_WALL: WallStyle = {
  ...SAGE_WALL, panel: 'tealGrey', lower: 'charcoal', frame: 'galvDark', metal: 'stainless',
  kinds: ['pressed', 'plain', 'plain', 'split', 'hatch', 'plain'], lowerKinds: ['ribbed', 'plain', 'plain', 'perf'],
};
/** Panels of one colour came in several lots. Dealt out bay by bay, so that neighbours differ. */
export const LOTS: Partial<Record<Paint, Paint[]>> = {
  sage: ['sageLight', 'sage', 'sage', 'sage', 'sageGrey'], white: ['white', 'white', 'whiteCool', 'cream', 'white'], tealGrey: ['tealGrey', 'tealGrey', 'tealPale', 'tealGrey', 'sageGrey'],
  aluminium: ['aluminium', 'aluminium', 'galv', 'aluminiumDark', 'aluminium'], tank: ['tank', 'tank', 'stainless', 'tankDark', 'tank'], tankDark: ['tankDark', 'tankDark', 'steel'],
  castTeal: ['castTeal'], charcoal: ['charcoal', 'charcoal', 'steelDark'],
};

export interface WallOptions extends RunOptions {
  outline: Outline;
  floor: number;
  /** Ceiling height, or height at a place (for sloped or stepped roofs). */
  roof: number | ((x: number, z: number) => number);
  style?: Partial<WallStyle>;
  /** Choose a bay's panels yourself. Return undefined for the default deal; null leaves the bay bare for your own work. */
  bay?: (info: { edge: number; index: number; x0: number; x1: number; run: Run }) => PanelKind | null | undefined;
  /** What fills the service band. */
  services?: 'pipes' | 'cables' | 'mixed' | 'none';
  seed?: number;
}

/** Skin a room's walls. Draws only: keep the blockout's colliders. */
export function walls(b: LevelBuilder, o: WallOptions) {
  const style: WallStyle = { ...SAGE_WALL, ...o.style };
  const all = runs(o.outline, o);
  for (const run of all) (style.buildRun ?? wallRun)(b, run, style, o);
  return all;
}

export function wallRun(b: LevelBuilder, run: Run, style: WallStyle, o: Pick<WallOptions, 'floor' | 'roof' | 'bay' | 'services' | 'seed'>) {
  const seed = (o.seed ?? 0) + run.edge * 17.3, floor = o.floor;
  const roofAt = (x: number) => typeof o.roof === 'number' ? o.roof : (([wx, , wz]) => (o.roof as (x: number, z: number) => number)(wx, wz))(run.at(x, 0, 0));
  const top = (x0: number, x1: number) => Math.min(roofAt(x0 + 0.01), roofAt(x1 - 0.01), roofAt((x0 + x1) / 2));
  const L = run.length;
  // Panels stop short of an inside corner by the depth of the wall beside them.
  const end0 = run.turn[0] > 0.2 ? PANEL_FACE : 0, end1 = run.turn[1] > 0.2 ? PANEL_FACE : 0;
  const bays = Math.max(1, Math.round(L / style.pitch)), pitch = L / bays, lines = Array.from({ length: bays + 1 }, (_, i) => i * pitch);
  const blocked = (x: number, half: number) => run.gaps.some((g) => x + half > g.from - 0.02 && x - half < g.to + 0.02);

  for (let i = 0; i < bays; i++) {
    const x0 = Math.max(lines[i]!, end0), x1 = Math.min(lines[i + 1]!, L - end1), roof = top(x0, x1), p = new Part();
    const gaps = run.gaps.map((g) => ({ ...g, from: g.from - x0, to: g.to - x0 })).filter((g) => g.to > 0 && g.from < x1 - x0);
    // The dark behind everything: what you see down the joints.
    for (const s of spans(x1 - x0, floor, roof, gaps)) p.add('black', box(s.x1 - s.x0, s.y1 - s.y0, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(x0 + (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, 0.002), { shade: 0.8 });
    const kind = o.bay?.({ edge: run.edge, index: i, x0, x1, run });
    if (kind === null) { p.place(b, run.matrix); continue; }
    const deal = (list: PanelKind[], k: number) => list[Math.floor(hash(seed, i, k) * list.length)]!;
    const row = (lo: number, hi: number, list: PanelKind[], paint: Paint, k: number, first?: PanelKind) => {
      const n = Math.max(1, Math.ceil((hi - lo) / style.row - 0.15)), step = (hi - lo) / n;
      for (let j = 0; j < n; j++) for (const s of spans(x1 - x0, lo + j * step, lo + (j + 1) * step, gaps, 0.13)) {
        const w = s.x1 - s.x0; if (w < 0.12) continue;
        const cols = w > 1.7 && hash(seed, i, j, k) < 0.45 ? 2 : 1, y0 = s.y0, y1 = s.y1;
        for (let c = 0; c < cols; c++) {
          const a = x0 + s.x0 + w * c / cols, z = x0 + s.x0 + w * (c + 1) / cols, small = w / cols < 0.6 || y1 - y0 < 0.45;
          const lot = hash(seed, i, k), family = LOTS[paint] ?? [paint], sibling = family[Math.floor(lot * family.length)]!;
          panel(p, small ? 'plain' : first && j === 0 && c === 0 ? first : deal(list, k + j * 3 + c), a, z, y0, y1, BACK - 0.012, {
            paint: sibling, metal: style.metal, seed: hash(seed, i, j, c, k), far: y0 > floor + 3.6, frost: style.frost * pick(0.3, 1.2, seed, i, j, c) * (y0 < floor + 1 ? 1.5 : 0.8),
          });
        }
      }
    };
    const kick = floor + 0.26, band = style.band && roof - floor > style.band[1] + 0.5 ? style.band : null, cap = roof - 0.2;
    if (band) {
      row(kick + 0.02, floor + band[0] - 0.02, style.lowerKinds, style.lower, 1);
      row(floor + band[1] + 0.02, cap - 0.015, style.kinds, style.panel, 2, kind);
      serviceBand(p, x0, x1, floor + band[0], floor + band[1], gaps, style, o.services ?? 'mixed', hash(seed, i, 7));
    } else row(kick + 0.02, cap - 0.015, style.kinds, style.panel, 2, kind);
    // Rubber cove plinth with a steel bead, scuffed where trolleys catch it.
    for (const s of spans(x1 - x0, floor, kick, gaps, 0.13)) {
      const w = s.x1 - s.x0; if (w < 0.05) continue;
      p.add(style.plinth, barX([[0, 0], [0.125, 0], [0.118, 0.045], [0.1, 0.09], [0.1, 0.22], [0, 0.22]], w, { bevel: 0.004 }).translate(x0 + s.x0, floor, 0), { slide: [pick(0, 5, seed, i), 0], frost: style.frost });
      p.add(style.metal, barX([[0, 0.222], [0.106, 0.222], [0.106, 0.25], [0, 0.262]], w, { bevel: 0.004 }).translate(x0 + s.x0, floor, 0), { frost: style.frost });
      if (w > 1.2 && hash(seed, i, 11) < 0.5) p.decal({ kind: 'scuff', w: pick(0.5, 1, seed, i), h: 0.17, seed: i, strength: 0.6, color: 0xb8bab4 }, x0 + s.x0 + w * pick(0.35, 0.65, seed, i, 4), floor + 0.155, 0.1);
    }
    // Cornice: a shadow gap, then a folded cap up to the roof.
    for (const s of spans(x1 - x0, cap, roof, gaps, 0.13)) p.add(style.frame, barX([[0, 0], [0.1, 0], [0.13, 0.03], [0.13, 0.13], [0.1, 0.2], [0, 0.2]], s.x1 - s.x0, { bevel: 0.006 }).translate(x0 + s.x0, cap, 0), { slide: [i * 1.7, 0], shade: 0.9 });
    // Damp has run from the cornice and out of a joint or two.
    if (hash(seed, i, 21) < 0.42) p.decal({ kind: 'drip', w: pick(0.5, 1.3, seed, i, 22), h: pick(0.7, 1.5, seed, i, 23), seed: i, strength: 0.26 }, (x0 + x1) / 2 + pick(-0.4, 0.4, seed, i, 24), cap - 0.55, PANEL_FACE + 0.004);
    p.place(b, run.matrix);
  }
  // Ring frames on the pitch, a corner post where the wall turns.
  lines.forEach((x, i) => {
    const edge = i === 0 || i === bays;
    if (blocked(x, 0.14)) return;
    if (edge) { if (i === 0 && Math.abs(run.turn[0]) > 0.01) corner(b, run, x, floor, roofAt(0.02), run.turn[0], style); return; }
    ringFrame(b, run, x, floor, roofAt(x), style, hash(seed, i, 31));
  });
  for (const g of run.gaps) if (!g.bare) doorSurround(b, run, g, floor, style);
}

/** One ring frame: a hat section up the wall with a slotted cap, turning in under the roof. */
export function ringFrame(b: LevelBuilder, run: Run, x: number, floor: number, roof: number, style: Pick<WallStyle, 'frame' | 'metal' | 'haunch' | 'frost'> & { plainAbove?: boolean }, seed = 0.5, slotsTo = Infinity) {
  const p = new Part(), h = roof - floor, r = Math.min(style.haunch, h * 0.3), web = 0.105, foot = 0.17, D = FRAME_DEPTH - 0.02;
  // Path up the wall at z = 0 and round into the roof; the section reaches to its left, so walk it top to bottom.
  const path: V2[] = r > 0.05 ? [[r * 1.5, roof], ...bend(r, roof - r, r, Math.PI / 2, Math.PI, 7), [0, floor]] : [[0, roof], [0, floor]];
  const hat: V2[] = [[-foot, 0], [foot, 0], [foot, 0.022], [web + 0.012, 0.022], [web, 0.034], [web, D - 0.012], [web - 0.012, D], [-web + 0.012, D], [-web, D - 0.012], [-web, 0.034], [-web - 0.012, 0.022], [-foot, 0.022]];
  const coat = { slide: [seed * 5, seed * 3] as [number, number], shade: pick(0.92, 1.08, seed), frost: style.frost };
  p.add(style.frame, rib(path, hat).translate(x, 0, PANEL_FACE - 0.045 - 0.022 + 0.02), coat);
  const face = PANEL_FACE - 0.047 + D;
  // Cap plate with lightening slots: dark behind, so it reads as hollow.
  const lo = floor + 0.34, hi = roof - Math.max(r, 0.1) - 0.12, n = Math.max(1, Math.round((hi - lo) / 0.62)), step = (hi - lo) / n, slots: V2[][] = [];
  const slot = (cy: number, half: number, wide: number): V2[] => [[-wide, cy - half + wide * 0.6], [-wide * 0.5, cy - half], [wide * 0.5, cy - half], [wide, cy - half + wide * 0.6], [wide, cy + half - wide * 0.6], [wide * 0.5, cy + half], [-wide * 0.5, cy + half], [-wide, cy + half - wide * 0.6]];
  // Holes are dear: above `slotsTo` metres they are only drawn on, or left out
  // (`plainAbove`) where a tall wall of them would read as dashed lines.
  const cutTo = Math.max(1, Math.min(n, Math.ceil((slotsTo - lo) / step))) * step;
  for (let i = 0; i < n; i++) {
    if ((i + 0.5) * step < cutTo) slots.push(slot((i + 0.5) * step, step * 0.3, 0.032));
    else if (!style.plainAbove) p.add('black', box(0.06, step * 0.56, 0.004, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(x, lo + (i + 0.5) * step, face + 0.018), {});
  }
  p.add('black', box(0.14, hi - lo, 0.004, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(x, (lo + hi) / 2, face + 0.005), {});
  if (cutTo < hi - lo - 0.01) p.add(style.metal, box(0.244, hi - lo - cutTo, 0.016, 0.004, { open: ['-z'] }).translate(x, (lo + cutTo + hi) / 2, face + 0.01), { ...coat, shade: 1 });
  p.add(style.metal, plate([[-0.122, 0], [0.122, 0], [0.122, cutTo], [-0.122, cutTo]], 0.016, { holes: slots, c: 0.004 }).translate(x, lo, face + 0.018), { ...coat, shade: 1 });
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) if (lo + i * step < floor + 3.8) p.add('stainless', hexBolt(0.0125).translate(x + s * 0.088, Math.min(hi - 0.035, Math.max(lo + 0.035, lo + i * step)), face + 0.018), { frost: style.frost });
  // Knee brace up to the ceiling's beams.
  if (r <= 0.05) for (const s of [-1, 1]) p.add(style.frame, plate([[0.02, 0], [0.06, 0], [0.42, 0.4], [0.42, 0.5], [0.02, 0.5]], 0.018, { back: true, holes: [[[0.1, 0.2], [0.14, 0.18], [0.28, 0.36], [0.26, 0.42], [0.1, 0.42]]] }).rotateY(-Math.PI / 2).translate(x + s * 0.06 + 0.009, roof - 0.5, FRAME_DEPTH - 0.02), coat);
  // Shoe: where the frame lands on the deck.
  p.add('castGrey', box(0.4, 0.05, 0.25, 0.01, { open: ['-y', '-z'] }).translate(x, floor + 0.025, 0.125), { ...coat, frost: style.frost * 2 });
  for (const s of [-1, 1]) p.add('castGrey', plate([[0, 0], [0.2, 0], [0.12, 0.12], [0.03, 0.24], [0, 0.24]], 0.016, { back: true }).rotateY(-Math.PI / 2).translate(x + s * 0.126 + (s > 0 ? 0 : 0.016), floor + 0.05, 0.02), { ...coat, frost: style.frost * 2 });
  for (const s of [-1, 1]) p.add('stainless', hexBolt(0.017).rotateX(-Math.PI / 2).translate(x + s * 0.16, floor + 0.05, 0.21), { frost: style.frost * 2 });
  p.place(b, run.matrix);
}

/** The post a corner folds round, whichever way it turns. */
function corner(b: LevelBuilder, run: Run, x: number, floor: number, roof: number, turn: number, style: WallStyle) {
  const p = new Part(), inside = turn > 0, h = roof - floor;
  // A post turned to split the angle: it covers the end of both walls' panels.
  const w = inside ? 0.2 + 0.16 * Math.min(1, Math.abs(turn)) : 0.26, d = inside ? 0.13 : 0.16;
  p.add(style.frame, box(w, h, d, 0.02, { open: ['-z', '+y', '-y'] }).translate(0, floor + h / 2, d / 2), { slide: true, frost: style.frost });
  p.add(style.metal, box(w * 0.42, h - 0.5, 0.012, 0.005, { open: ['-z'] }).translate(0, floor + h / 2, d + 0.006), { slide: true, frost: style.frost });
  for (let y = floor + 0.5; y < Math.min(roof - 0.3, floor + 3.6); y += 0.62) p.add('stainless', hexBolt(0.012).translate(0, y, d + 0.012), { frost: style.frost });
  p.add('castGrey', box(w + 0.05, 0.16, d + 0.03, 0.015, { open: ['-z', '-y'] }).translate(0, floor + 0.08, (d + 0.03) / 2), { frost: style.frost * 2 });
  // This run starts at the corner; the bisector is half the turn round.
  const reach = inside ? PANEL_FACE / Math.cos(Math.min(1.3, turn) / 2) + 0.075 - d : -0.01, a = turn / 2;
  const holder = new Part(); holder.merge(p, x + Math.sin(a) * reach, 0, Math.cos(a) * reach, a);
  holder.place(b, run.matrix);
}

/** Deep frame round a doorway, with hazard-striped jambs at hip height. The blockout's door sits inside it. */
export function doorSurround(b: LevelBuilder, run: Run, g: Run['gaps'][number], floor: number, style: Pick<WallStyle, 'frame' | 'metal' | 'frost'>) {
  const p = new Part(), d = 0.17, w = 0.13, h = g.top - g.bottom;
  const coat = { slide: true as const, frost: style.frost };
  for (const s of [-1, 1]) {
    const x = (s < 0 ? g.from : g.to) + s * w / 2;
    p.add(style.frame, box(w, h + w, d, 0.018, { open: ['-z', '-y'] }).translate(x, g.bottom + (h + w) / 2, d / 2), coat);
    p.add(style.metal, box(0.05, h * 0.72, 0.012, 0.004, { open: ['-z'] }).translate(x, g.bottom + h * 0.52, d + 0.006), coat);
    p.decal({ kind: 'hazard', w: 0.6, h: 0.1 }, x, g.bottom + 0.42, d, 0, 0, Math.PI / 2);
  }
  // Reveals line the wall's thickness; the blockout's opening stays as wide as it was to walk through.
  for (const s of [-1, 1]) p.add(style.frame, box(0.014, h, 0.36, 0.003).translate((s < 0 ? g.from : g.to), g.bottom + h / 2, -0.15), coat);
  p.add(style.frame, box(g.to - g.from, 0.014, 0.36, 0.003).translate((g.from + g.to) / 2, g.top, -0.15), coat);
  p.add(style.frame, box(g.to - g.from, w, d, 0.018, { open: ['-z', '+x', '-x'] }).translate((g.from + g.to) / 2, g.top + w / 2, d / 2), coat);
  if (g.bottom > floor + 0.05) p.add(style.metal, box(g.to - g.from + 2 * w, 0.06, d + 0.02, 0.01, { open: ['-z'] }).translate((g.from + g.to) / 2, g.bottom - 0.03, (d + 0.02) / 2), coat);
  p.place(b, run.matrix);
}

/** What runs round the ring at waist height: two pipes and a cable tray in a shallow trough, clipped at each frame. */
function serviceBand(p: Part, x0: number, x1: number, lo: number, hi: number, gaps: Run['gaps'], style: WallStyle, kind: NonNullable<WallOptions['services']>, seed: number) {
  for (const s of spans(x1 - x0, lo, hi, gaps, 0.13)) {
    if (s.y1 - s.y0 < hi - lo - 0.01) continue;
    const a = x0 + s.x0, z = x0 + s.x1, w = z - a, mid = (lo + hi) / 2;
    if (w < 0.08) continue;
    p.add('steelDark', box(w, hi - lo, 0.012, 0.002, { open: ['-z', '+x', '-x'], border: 0.4 }).translate((a + z) / 2, mid, 0.02), { shade: 0.7, slide: true });
    for (const [y, k] of [[lo, 1], [hi, -1]] as const) p.add(style.metal, barX(k > 0 ? [[0.01, -0.012], [0.1, -0.012], [0.1, 0.022], [0.086, 0.022], [0.086, 0], [0.01, 0]] : [[0.01, 0.012], [0.01, 0], [0.086, 0], [0.086, -0.022], [0.1, -0.022], [0.1, 0.012]], w, { bevel: 0.003 }).translate(a, y, 0), { slide: true, frost: style.frost });
    if (kind === 'none') continue;
    const pipes = kind === 'cables' ? 0 : 2, cables = kind === 'pipes' ? 0 : 1;
    const line = (paint: Paint, y: number, r: number) => p.add(paint, tube([[a, y, 0.056], [z, y, 0.056]], r, 10, { swap: true }), { slide: [seed * 9, 0], frost: style.frost * 0.8 });
    if (pipes) { line('copper', lo + 0.075, 0.017); line('pvcTeal', lo + 0.13, 0.024); }
    if (cables) for (let k = 0; k < 4; k++) {
      const y = hi - 0.05 - k * 0.03, sag = pick(0.002, 0.012, seed, k);
      p.add(k === 1 ? 'rubberGrey' : 'rubber', tube(Array.from({ length: 6 }, (_, i): [number, number, number] => [a + w * i / 5, y - Math.sin(i / 5 * Math.PI) * sag, 0.045 + (k % 2) * 0.012]), 0.0105, 6, { swap: true }), {});
    }
    for (let x = a + 0.25; x < z - 0.1; x += 0.72) p.add(style.metal, box(0.03, hi - lo - 0.05, 0.02, 0.004, { open: ['-z'] }).translate(x, mid, 0.09), { slide: true, frost: style.frost });
    // Now and then a cover plate, a junction box, or a label for whoever has to trace it.
    if (w > 1.2 && seed < 0.45) panel(p, 'hatch', a + w * 0.36, a + w * 0.36 + 0.62, lo + 0.005, hi - 0.005, 0.062, { paint: style.metal, metal: 'stainless', seed, frost: style.frost, text: undefined });
    else if (w > 0.8 && pipes) p.decal({ kind: 'flow', text: seed > 0.7 ? 'NUTRIENT RETURN' : 'CHILLED FEED', w: 0.34, h: 0.034, color: seed > 0.7 ? 0x1f6a64 : 0x7b4a30, back: seed > 0.85 }, a + w * 0.62, seed > 0.7 ? lo + 0.13 : lo + 0.075, seed > 0.7 ? 0.0805 : 0.0735);
  }
}
