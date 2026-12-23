// Pieces the level's first rooms share (shaft, quarantine, nursery): doorways, hung lights, faced drops and the panelled
// gables that close a vault. All of it draws only; the rooms keep their own colliders.
import * as THREE from 'three';
import { eachTier } from '../../render/tiers';
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { AMBER, bulkhead, JADE, mount, panelLight } from './kit/fixtures';
import { fringe, rime } from './kit/ice';
import { collidersOnly, hash, Part, pick, type Paint } from './kit/paint';
import { hexBolt, panel, type PanelKind } from './kit/panels';
import { runs, type RunOptions } from './kit/run';
import { barX, box, plate, rod, tube, type V2 } from './kit/shape';

export interface PortalOptions {
  /** The access strips' colour and how bright they are. */
  color?: number; strength?: number;
  frame?: Paint; metal?: Paint; frost?: number;
  /** Stencilled over the door, on the side a leaf along +x is seen from +z (`front`) or from behind. */
  front?: string; back?: string;
  /** Hang an amber way-on lamp over one side or both. */
  lamp?: ('front' | 'back')[]; glow?: [number, number];
  ice?: number;
  /** How far the frame stands out on each side of the leaf. `b.doorFrame`'s jambs are 0.6. */
  depth?: number;
  /** false where the room builds its own header. */
  header?: boolean;
  /** An open leaf stands over the door and is as thick as the wall. This boxes it in: the height the box reaches on each side, and
   * how far its face stands off the leaf's centre line. */
  leaf?: { front?: number; back?: number; reach?: number; paint?: Paint };
  /** Where the wall beyond is thicker than this room's: a panelled surround that boxes its end in. Metres past the jamb and past the
   * wall on that side, and its height. */
  casing?: Partial<Record<'front' | 'back', { side: number; deep: number; top: number; paint?: Paint }>>;
  /** Panels over the jambs' inner faces, each between two depths through the wall (-: back). Keep clear of the leaf. */
  lining?: { from: number; to: number; paint: Paint; lower: Paint }[];
}
/** A deep pressure-door frame on `b.doorFrame`'s colliders: folded jambs with a bolted cap, a slim access strip let into
 * each side, tape at the foot and a header with room for a name. */
export function portal(b: LevelBuilder, pos: V3, axis: 'x' | 'z', w: number, h: number, o: PortalOptions = {}) {
  collidersOnly(b, () => b.doorFrame(pos, axis, w, h, 0xffffff));
  const p = new Part(), D = o.depth ?? 0.6, J = 0.25, hw = w / 2, frame = o.frame ?? 'aluminiumDark', metal = o.metal ?? 'stainless', frost = o.frost ?? 0.12, color = o.color ?? JADE, k = o.strength ?? 1.7;
  const coat = { slide: true as const, frost };
  // Jamb: a deep hat with chamfered noses, so the opening funnels in from either side.
  const jamb: V2[] = [[-0.04, -D + 0.12], [0.03, -D], [J, -D], [J, D], [0.03, D], [-0.04, D - 0.12]];
  for (const s of [-1, 1]) {
    p.add(frame, plate(jamb.map(([x, z]): V2 => [s * (hw + x), z]).map(([x, z]): V2 => [x, -z]), h + J, { back: true, c: 0.006 }).rotateX(-Math.PI / 2).translate(0, h + J, 0), coat);
    for (const f of [-1, 1]) {
      const q = new Part();
      q.add(metal, box(0.09, h * 0.8, 0.014, 0.004, { open: ['-z'] }).translate(0, h * 0.5, 0.007), coat);
      q.add('black', box(0.036, h * 0.74, 0.006, 0.002, { open: ['-z'] }).translate(0, h * 0.5, 0.017), {});
      q.lens(box(0.018, h * 0.72, 0.006, 0.002, { open: ['-z'] }).translate(0, h * 0.5, 0.021), color, k);
      for (let y = 0.14; y <= 0.9; y += 0.19) for (const e of [-1, 1]) q.add('stainless', hexBolt(0.011).translate(e * 0.034, h * y, 0.014), { frost });
      q.decal({ kind: 'hazard', w: 0.34, h: 0.1 }, 0, 0.22, 0.0, 0, 0, Math.PI / 2);
      p.merge(q, s * (hw + 0.15), 0, f * D, f > 0 ? 0 : Math.PI);
    }
  }
  for (const { from, to, paint, lower } of o.lining ?? []) for (const s of [-1, 1]) {
    const q = new Part(), W = to - from, split = 0.98;
    for (const [y0, y1, coatOf] of [[0.05, split - 0.01, lower], [split + 0.01, h - 0.07, paint]] as const) {
      q.add(coatOf, plate([[-W / 2, y0], [W / 2, y0], [W / 2, y1], [-W / 2, y1]], 0.014, { back: true, c: 0.005 }), { slide: true, frost: frost * 0.4 });
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) q.add('stainless', hexBolt(0.011).translate(e * (W / 2 - 0.035), y0 + 0.08 + i * (y1 - y0 - 0.16) / 3, 0.014), { frost });
    }
    p.merge(q, s * (hw - 0.054), 0, (from + to) / 2, -s * Math.PI / 2);
  }
  const head: V2[] = [[-D + 0.12, h - 0.04], [-D, h + 0.03], [-D, h + J], [D, h + J], [D, h + 0.03], [D - 0.12, h - 0.04]];
  p.add(frame, barX(head.map(([z, y]): V2 => [z, y]), w + 2 * J - 0.01, { bevel: 0.006 }).translate(-hw - J + 0.005, 0, 0), coat);
  for (const f of o.header === false ? [] : [-1, 1] as const) {
    const q = new Part(), name = f > 0 ? o.front : o.back, side = f > 0 ? 'front' as const : 'back' as const;
    // Header box over the frame, where the drive lives.
    q.add(frame, barX([[0, h + J], [0.14, h + J], [0.2, h + J + 0.06], [0.2, h + J + 0.42], [0.12, h + J + 0.5], [0, h + J + 0.5]], w + 2 * J, { bevel: 0.006 }).translate(-hw - J, 0, -0.3), coat);
    q.add(metal, box(w + 2 * J - 0.16, 0.34, 0.012, 0.005, { open: ['-z'] }).translate(0, h + J + 0.24, -0.096), coat);
    for (let x = -hw; x <= hw + 0.01; x += w / 5) q.add('stainless', hexBolt(0.012).translate(x * 0.98, h + J + 0.375, -0.09), { frost });
    // The hood the door's status lamp sits in.
    q.add('black', box(1.0, 0.18, 0.13, 0.01, { open: ['-z'] }).translate(0, h + 0.42, -0.035), {});
    const top = o.leaf?.[side];
    if (top) {
      const y0 = h + J + 0.44, W = w + 0.3, z = -D + (o.leaf!.reach ?? 0.24), n = 3, step = (W - 0.12) / n, tall = top - y0, rows = Math.max(1, Math.round(tall / 1.3));
      const deep = o.leaf!.reach ?? 0.24, out = f * (deep - 0.3) / 2, half = (deep + 0.3) / 2, [hx, hz] = axis === 'x' ? [W / 2, half] : [half, W / 2];
      b.physics_box([pos[0] + (axis === 'x' ? 0 : out), pos[1] + y0 + tall / 2, pos[2] + (axis === 'x' ? out : 0)], [hx, tall / 2, hz]);
      q.add(frame, box(W, tall, 0.2, 0.012, { open: ['-z'] }).translate(0, y0 + tall / 2, z - 0.1), coat);
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) panel(q, i === 1 ? 'ribbed' : 'plain', -W / 2 + 0.06 + i * step, -W / 2 + 0.06 + (i + 1) * step, y0 + 0.06 + j * (tall - 0.12) / rows, y0 + 0.06 + (j + 1) * (tall - 0.12) / rows, z - 0.012, { paint: o.leaf!.paint ?? 'galv', metal: 'stainless', frost: frost * 1.3, seed: hash(i, j, pos[0]) });
      for (const s of [-1, 1]) q.add(frame, box(0.12, tall, 0.07, 0.008, { open: ['-z'] }).translate(s * (W / 2 - 0.02), y0 + tall / 2, z + 0.03), coat);
    }
    const c = o.casing?.[side];
    if (c) for (const s of [-1, 1]) {
      const z = -D + c.deep, x = s * (hw + J + c.side / 2 - 0.01);
      q.add(frame, box(c.side + 0.02, c.top, c.deep + 0.3, 0.014, { open: ['-z', '-y'] }).translate(x, c.top / 2, z - (c.deep + 0.3) / 2), coat);
      panel(q, 'plain', x - c.side / 2 + 0.03, x + c.side / 2 - 0.03, 0.2, h * 0.52, z - 0.012, { paint: c.paint ?? 'galv', metal: 'stainless', frost: frost * 1.6, seed: hash(pos[0], s, f) });
      panel(q, 'ribbed', x - c.side / 2 + 0.03, x + c.side / 2 - 0.03, h * 0.52 + 0.02, c.top - 0.08, z - 0.012, { paint: c.paint ?? 'galv', metal: 'stainless', frost: frost * 1.2, seed: hash(pos[2], s, f) });
    }
    if (c) q.add(frame, box(w + 2 * J + 2 * c.side, 0.1, c.deep + 0.32, 0.014, { open: ['-z'] }).translate(0, c.top, -D + c.deep - (c.deep + 0.32) / 2 + 0.02), { ...coat, frost: frost * 2 });
    if (name) q.decal({ kind: 'stencil', text: name, size: Math.min(0.13, w / name.length * 1.5), worn: 0.12, color: 0x1f2726 }, 0, h + J + 0.335, -0.09);
    if (o.lamp?.includes(side)) q.merge(bulkhead({ color: AMBER, strength: 2.6, lamp: o.glow, frost, wash: [0.9, 0.3] }, 0.12), 0, h + J + 0.72, o.leaf?.[side] ? -D + (o.leaf.reach ?? 0.24) + 0.05 : -0.27);
    if (o.ice) { fringe(q, [-hw, h + J + 0.03, -0.1], [hw, h + J + 0.03, -0.1], { max: o.ice, seed: pos[0] + f }); rime(q, [-hw - J, h + J + 0.51, -0.21], [hw + J, h + J + 0.51, -0.21], { r: 0.035, seed: pos[2] + f }); }
    p.merge(q, 0, 0, 0 + f * D, f > 0 ? 0 : Math.PI);
  }
  // Sill: a grooved threshold flush with the floor.
  p.add(metal, box(w + 0.06, 0.012, 0.34, 0.004, { open: ['-y'] }).translate(0, 0.004, 0), coat);
  for (const z of [-0.09, 0, 0.09]) p.add('black', box(w, 0.002, 0.02, 0.0005, { open: ['-y'] }).translate(0, 0.0105, z), {});
  p.place(b, pos, axis === 'x' ? 0 : Math.PI / 2);
}

export interface HungOptions {
  color?: number; strength?: number; lamp?: [number, number];
  /** Which way it is long. */
  axis?: 'x' | 'z';
  width?: number; ice?: number; frost?: number; seed?: number; housing?: Paint;
}
/** A louvred trough hung on rods from `roof`: end caps, a cooling spine, its lead, and ice where its warmth used to be. */
export function hungLight(b: LevelBuilder, [x, y, z]: V3, length: number, roof: number, o: HungOptions = {}) {
  const p = new Part(), w = o.width ?? 0.34, L = length + 0.16, W = w + 0.14, frost = o.frost ?? 0.25, housing = o.housing ?? 'galv', seed = o.seed ?? x * 3 + z, up = roof - y;
  p.add(housing, barX([[-W / 2, 0], [-W / 2, 0.055], [-W * 0.3, 0.15], [-0.05, 0.17], [0.05, 0.17], [W * 0.3, 0.15], [W / 2, 0.055], [W / 2, 0]], L, { bevel: 0.004 }).translate(-L / 2, 0, 0), { slide: true, frost, shade: pick(0.9, 1.06, seed) });
  for (const s of [-1, 1]) p.add('aluminiumDark', plate([[-W / 2 - 0.012, -0.02], [W / 2 + 0.012, -0.02], [W / 2 + 0.012, 0.06], [W * 0.31, 0.165], [0.05, 0.19], [-0.05, 0.19], [-W * 0.31, 0.165], [-W / 2 - 0.012, 0.06]], 0.024, { back: true, c: 0.004 }).rotateY(Math.PI / 2).translate(s * L / 2 - (s > 0 ? 0 : 0.024), 0, 0), { slide: true, frost });
  for (let k = 0; k < Math.floor(L / 0.2); k++) p.add('aluminiumDark', box(0.01, 0.05, 0.16, 0.001).translate(-L / 2 + 0.09 + k * 0.2, 0.185, 0), { frost });
  p.mergeAt(panelLight(length, w, { color: o.color, strength: o.strength ?? 1.9, frost, housing: 'aluminium', lamp: o.lamp }), mount([0, 0.002, 0], [0, -1, 0], [1, 0, 0]));
  for (const s of [-1, 1]) {
    p.add('steel', rod(0.009, Math.max(0.05, up - 0.16), 6).translate(s * L * 0.36, 0.17, 0), { frost });
    p.add('galv', box(0.07, 0.03, 0.09, 0.005).translate(s * L * 0.36, 0.18, 0), { frost });
    p.add('stainless', hexBolt(0.016).rotateX(-Math.PI / 2).translate(s * L * 0.36, 0.195, 0), {});
  }
  p.add('rubber', tube([[L * 0.42, 0.13, 0.05], [L * 0.44, 0.3, 0.09], [L * 0.37, Math.max(0.36, up * 0.6), 0.05], [L * 0.365, up, 0.02]], 0.011, 6), {});
  const ice = o.ice ?? 0.3;
  if (ice) {
    for (const s of [-1, 1]) fringe(p, [-L / 2, 0, s * W * 0.5], [L / 2, 0, s * W * 0.5], { max: ice, seed: seed + s, cover: 0.55 });
    rime(p, [-L / 2, 0.165, 0.06], [L / 2, 0.165, 0.06], { r: 0.028, seed });
  }
  p.place(b, [x, y, z], o.axis === 'z' ? Math.PI / 2 : 0);
}

/** Faces a drop's wall in low panels under a bright nosing. Walk the points with the lower floor on your right. */
export function facedDrop(b: LevelBuilder, points: Outline, low: number, high: number, o: RunOptions & { paint?: Paint; kinds?: PanelKind[]; frost?: number; ice?: number; seed?: number } = {}) {
  const frost = o.frost ?? 0.2, kinds = o.kinds ?? ['ribbed', 'plain', 'ribbed', 'perf'];
  for (const run of runs(points, { open: true, face: 0, ...o })) {
    const p = new Part(), n = Math.max(1, Math.round(run.length / 1.6)), step = run.length / n, seed = (o.seed ?? 3) + run.edge * 7;
    p.add('black', box(run.length, high - low, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(run.length / 2, (low + high) / 2, 0), {});
    for (let i = 0; i < n; i++) {
      panel(p, kinds[Math.floor(hash(seed, i) * kinds.length)]!, i * step, (i + 1) * step, low + 0.14, high - 0.1, 0.006, { paint: o.paint ?? 'galv', metal: 'stainless', seed: hash(seed, i, 2), frost });
      p.add('aluminiumDark', box(0.09, high - low - 0.08, 0.05, 0.006, { open: ['-z', '-y', '+y'] }).translate(Math.max(0.05, i * step), (low + high) / 2 - 0.03, 0.045), { slide: true, frost });
    }
    p.add('rubber', barX([[0, 0], [0.075, 0], [0.066, 0.05], [0.055, 0.13], [0, 0.13]], run.length, { bevel: 0.003 }).translate(0, low, 0), { slide: true, frost });
    // A nosing that overhangs the panels, and what has dripped from it.
    p.add('stainless', barX([[-0.13, 0.004], [0.062, 0.004], [0.066, -0.004], [0.066, -0.085], [0.052, -0.085], [0.05, -0.012], [-0.13, 0]], run.length, { bevel: 0.002 }).translate(0, high, 0), { slide: true, frost });
    if (o.ice !== 0) { fringe(p, [0.05, high - 0.085, 0.06], [run.length - 0.05, high - 0.085, 0.06], { max: o.ice ?? 0.24, seed, cover: 0.45 }); }
    p.place(b, run.matrix);
  }
}

/** Closes the space between a wall's level top and a vaulted roof: panels cut to the curve between uprights, with the
 * arch's own rib following it. `glass` picks bays glazed with a frosted, back-lit pane, and says how bright. */
export function gable(b: LevelBuilder, outline: Outline, sill: number, roof: (x: number, z: number) => number, o: RunOptions & {
  pitch?: number; paint?: Paint; frame?: Paint; frost?: number; seed?: number;
  glass?: (edge: number, u: number) => number; color?: number;
} = {}) {
  const frost = o.frost ?? 0.18, frame = o.frame ?? 'aluminiumDark', lots: Paint[] = ['sage', 'sageGrey', 'sageDark', 'sage', 'sageLight'];
  for (const run of runs(outline, { face: 0, ...o })) {
    const at = (x: number) => { const [wx, , wz] = run.at(Math.max(0.01, Math.min(run.length - 0.01, x)), 0, 0.02); return roof(wx, wz); };
    let top = 0; for (let i = 0; i <= 12; i++) top = Math.max(top, at(run.length * i / 12) - sill);
    if (top < 0.12) continue;
    const n = Math.max(1, Math.round(run.length / (o.pitch ?? 1.9))), step = run.length / n, seed = (o.seed ?? 0) + run.edge * 13.1, p = new Part();
    for (let i = 0; i < n; i++) {
      const x0 = i * step, x1 = x0 + step, cut = (inset: number): V2[] => {
        const a = x0 + inset, c = x1 - inset, up: V2[] = Array.from({ length: 7 }, (_, k): V2 => { const x = c + (a - c) * k / 6; return [x, Math.max(inset + 0.01, at(x) - sill - inset)]; });
        return [[a, inset], [c, inset], ...up];
      };
      p.add('black', plate(cut(0), 0.01, { c: 0.001 }).translate(0, sill, 0.012), {});
      if (Math.max(at(x0), at(x1), at((x0 + x1) / 2)) - sill < 0.2) continue;
      const lit = o.glass?.(run.edge, (x0 + x1) / 2 / run.length) ?? 0;
      if (lit > 0) {
        // Diffuser at the back, then the glazing bars that divide it, then rime grown in from the edges.
        p.lens(plate(cut(0.05), 0.01, { c: 0.002 }).translate(0, sill, 0.03), o.color ?? JADE, lit);
        const mid = (x0 + x1) / 2, h = Math.min(at(x0), at(x1), at(mid)) - sill;
        p.add(frame, box(0.03, Math.max(0.1, at(mid) - sill), 0.03, 0.004).translate(mid, sill + (at(mid) - sill) / 2, 0.05), { frost });
        for (let y = 0.7; y < h - 0.1; y += 0.7) p.add(frame, box(step - 0.1, 0.03, 0.03, 0.004).translate(mid, sill + y, 0.05), { frost });
        rime(p, [x0 + 0.06, sill + 0.06, 0.06], [x1 - 0.06, sill + 0.06, 0.06], { r: 0.06, seed: seed + i });
        for (const [dx, s] of [[x0 + 0.32, 1], [x1 - 0.32, 2]] as const) p.decal({ kind: 'frost', w: 0.7, h: 0.7, seed: i * 2 + s, strength: 0.9 }, dx, sill + 0.34, 0.044);
      } else {
        p.add(lots[Math.floor(hash(seed, i) * lots.length)]!, plate(cut(0.012), 0.035, { c: 0.008 }).translate(0, sill, 0.052), { slide: [pick(0, 7, seed, i), pick(0, 7, seed, i, 2)], shade: pick(0.86, 1.08, seed, i, 3), frost });
        if (hash(seed, i, 6) < 0.6) p.add('frost', plate(cut(0.012).map(([x, y]): V2 => [x, y * 0.12]), 0.002, { c: 0.001 }).translate(0, sill + 0.012, 0.0545), { slide: true, frost: 0.5 });
      }
      p.add(frame, box(0.11, at(x0) - sill, 0.1, 0.01, { open: ['-z', '-y', '+y'] }).translate(Math.max(0.055, x0), sill + (at(x0) - sill) / 2, 0.05), { slide: true, frost });
    }
    p.add(frame, barX([[0, -0.09], [0.13, -0.09], [0.16, -0.05], [0.16, 0.05], [0.13, 0.09], [0, 0.09]], run.length, { bevel: 0.006 }).translate(0, sill, 0), { slide: true, frost });
    for (let x = 0.3; x < run.length - 0.1; x += 0.6) p.add('stainless', hexBolt(0.014).translate(x, sill, 0.16), { frost });
    // The arch rib against the end wall.
    const steps = Math.ceil(run.length / 0.5), arch = Array.from({ length: steps + 1 }, (_, i): V3 => { const x = run.length * i / steps; return [x, at(x) - 0.07, 0.09]; });
    p.add(frame, tube(arch, 0.085, 6, { swap: true }), { slide: true, frost });
    p.place(b, run.matrix);
  }
}
/** World matrix for something standing against run `i`'s wall. */
export const onRun = (m: THREE.Matrix4, x: number, y: number, z = 0) => m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));

/** Any height field roofed in flat sheets between beams along x and purlins along z. Draws only, just under `roof`. */
export function sheetRoof(b: LevelBuilder, [x0, z0, x1, z1]: readonly [number, number, number, number], roof: (x: number, z: number) => number, o: { px?: number; pz?: number; lots?: Paint[]; beam?: Paint; deep?: number; frost?: number; seed?: number } = {}) {
  const nx = Math.max(1, Math.round((x1 - x0) / (o.px ?? 1.5))), nz = Math.max(1, Math.round((z1 - z0) / (o.pz ?? 2))), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  const lots = o.lots ?? ['galv', 'aluminium', 'galv', 'aluminiumDark'], beam = o.beam ?? 'aluminiumDark', deep = o.deep ?? 0.2, frost = o.frost ?? 0.2, seed = o.seed ?? 0, p = new Part();
  /** Built flat with its underside at y = 0, then bent to the roof. */
  const hang = (g: THREE.BufferGeometry, drop: number) => {
    eachTier(g, (t) => {
      const v = t.getAttribute('position');
      for (let i = 0; i < v.count; i++) v.setY(i, v.getY(i) - drop + roof(Math.min(x1, Math.max(x0, v.getX(i))), Math.min(z1, Math.max(z0, v.getZ(i)))));
      t.computeVertexNormals();
    });
    return g;
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + (i + 0.5) * dx, z = z0 + (j + 0.5) * dz, h = hash(i, j, seed);
    p.add('black', hang(box(dx, 0.01, dz, 0.001, { open: ['+y', '+x', '-x', '+z', '-z'] }).translate(x, 0, z), -0.15), {}); // well clear: where the roof twists, the two bend differently
    p.add(lots[Math.floor(h * lots.length)]!, hang(plate([[-dx / 2 + 0.015, -dz / 2 + 0.015], [dx / 2 - 0.015, -dz / 2 + 0.015], [dx / 2 - 0.015, dz / 2 - 0.015], [-dx / 2 + 0.015, dz / 2 - 0.015]], 0.025, { c: 0.01 }).rotateX(Math.PI / 2).translate(x, 0, z), 0.04), { slide: [h * 7, h * 13], shade: pick(0.78, 1.06, i, j, seed), frost: frost * pick(0.3, 1.9, j, i, seed) });
  }
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) {
    const z = Math.min(z1 - 0.13, Math.max(z0 + 0.13, z0 + j * dz)), x = x0 + (i + 0.5) * dx;
    p.add(beam, hang(box(dx, deep, 0.09, 0.008, { open: ['+x', '-x', '+y'] }).translate(x, deep / 2, z), deep), { slide: true, frost });
    p.add(beam, hang(box(dx, 0.025, 0.24, 0.006, { open: ['+x', '-x'] }).translate(x, 0.0125, z), deep + 0.02), { slide: true, frost: frost * 1.4 });
  }
  for (let i = 1; i < nx; i++) for (let j = 0; j < nz; j++) p.add('galv', hang(box(0.06, 0.07, dz, 0.006, { open: ['+z', '-z', '+y'] }).translate(x0 + i * dx, 0.035, z0 + (j + 0.5) * dz), 0.085), { slide: true, frost });
  p.place(b, [0, 0, 0]);
}
