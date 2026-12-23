// A pressure door's frame in a deep wall. Draws round `b.doorFrame`'s colliders.
import type { LevelBuilder, V3 } from '../../game/level';
import { AMBER, bulkhead, JADE } from './fixtures';
import { fringe, rime } from './ice';
import { collidersOnly, hash, Part, type Paint } from './paint';
import { hexBolt, panel } from './panels';
import { barX, box, plate, type V2 } from './shape';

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
