// The cryo deck's doors: a round-cornered pearl frame with a double plum seal, and a pearl leaf with a wide window. The
// leaf is square and runs up behind the frame's rounded corners, so a shut door shows nothing of the next room.
import type { BufferGeometry } from 'three';
import { evenly, molding, rounded } from './molding';
import { collidersOnly, Part, type Paint } from './paint';
import { box, plate, turn, type V2, type V3 } from './shape';
import { RING } from '../../render/materials/ring';
import type { DoorDef, LevelBuilder } from '../../game/level';

export interface DeckDoorOptions {
  /** The line of light round the frame: who may use it, or where it leads. */
  color?: number; strength?: number;
  window?: boolean;
  /** A dark leaf, in plum and charcoal: for a door that stands behind something you must read. */
  dark?: boolean;
  /** How far the frame stands out on each side of the leaf. `b.doorFrame`'s jambs are 0.6. */
  depth?: number;
}
const CORNER = 0.4, screwHead = (r: number) => turn([[r * 1.3, 0], [r * 1.3, r * 0.2], [r, r * 0.55], [r * 0.45, r * 0.7], [r * 0.4, r * 0.35], [0, r * 0.35]], 12).rotateX(Math.PI / 2);

/** Frame and leaf for a door on the floor at `pos`, over `b.doorFrame`'s colliders. Give what it returns to the door as
 * its `leaf`. */
export function deckDoor(b: LevelBuilder, pos: V3, axis: 'x' | 'z', w: number, h: number, o: DeckDoorOptions = {}): NonNullable<DoorDef['leaf']> {
  collidersOnly(b, () => b.doorFrame(pos, axis, w, h, 0xffffff));
  deckDoorFrame(w, h, o).place(b, pos, axis === 'x' ? 0 : Math.PI / 2);
  return deckDoorLeaf(w, h, 0.3, o.window ?? true, o.dark);
}

/** Up one side of a w × h doorway, over, and down the other. */
export const doorLine = (w: number, h: number, r = CORNER, grow = 0): V3[] => {
  const x = w / 2 + grow, y = h + grow;
  return rounded([[-x, 0], [-x, y], [x, y], [x, 0]], [0, Math.max(0.02, r + grow), Math.max(0.02, r + grow), 0], 9).map(([a, c]): V3 => [a, c, 0]);
};
export function deckDoorFrame(w: number, h: number, o: DeckDoorOptions = {}): Part {
  const p = new Part(), D = o.depth ?? 0.6, J = 0.27, line = doorLine(w, h), F: V3 = [0, 0, 1];
  // The lining: a throat that opens out toward either room, with a groove for the leaf in the middle.
  const throat: V2[] = [[0, -D + 0.14], [-0.03, -D + 0.24], [-0.03, -0.2], [0.05, -0.19], [0.05, 0.19], [-0.03, 0.2], [-0.03, D - 0.24], [0, D - 0.14], [0.06, D - 0.03], [0.075, D], [J - 0.03, D], [J, D - 0.03], [J, -D + 0.03], [J - 0.03, -D], [0.075, -D], [0.06, -D + 0.03]];
  p.add('pearl', molding(line, F, throat, { caps: false }), {});
  // The square corners behind the round ones.
  for (const s of [-1, 1]) p.add('pearlCool', box(CORNER * 0.7, CORNER * 0.7, 2 * D - 0.12, 0.01).translate(s * (w / 2 + J - CORNER * 0.35 - 0.02), h + J - CORNER * 0.35 - 0.02, 0), {});
  for (const f of [-1, 1]) {
    const q = new Part();
    // Two fat plum beads round the mouth, one on the lip and one inside it.
    for (const [a, r] of [[0.036, 0.042], [-0.012, 0.03]] as const) {
      const bead = Array.from({ length: 8 }, (_, i): V2 => { const t = Math.PI * i / 7; return [a - Math.cos(t) * r, Math.sin(t) * r]; });
      q.add('plum', molding(line.map(([x, y]): V3 => [x, y, a > 0 ? D - 0.03 : D - 0.15]), F, bead, { caps: false }), {});
    }
    // The line of light, standing in a raised pearl channel.
    const lit = doorLine(w, h, CORNER, 0.135).map(([x, y]): V3 => [x, y, D]);
    q.add('pearlCool', molding(lit, F, [[-0.048, -0.004], [-0.048, 0.014], [-0.04, 0.022], [-0.027, 0.022], [-0.024, 0.006], [0.024, 0.006], [0.027, 0.022], [0.04, 0.022], [0.048, 0.014], [0.048, -0.004]], { caps: false, coarse: 0.004, shade: [1, 1, 1, 0.6, 0.5, 0.6, 1, 1, 1, 1] }), {});
    q.lens(evenly(molding(lit.map(([x, y, z]): V3 => [x, y, z + 0.013]), F, [[-0.024, -0.004], [0.024, -0.004], [0.024, 0.004], [-0.024, 0.004]], { coarse: 0.003 })), o.color ?? 0xdce6f6, o.strength ?? 1.1);
    for (const s of [-1, 1]) for (let y = 0.3; y < h - 0.4; y += 0.72) q.add('stainless', screwHead(0.012).translate(s * (w / 2 + 0.215), y, D), {});
    for (let x = -w / 2 + 0.5; x <= w / 2 - 0.4; x += (w - 1) / 3) q.add('stainless', screwHead(0.012).translate(x, h + 0.215, D), {});
    // Feet.
    for (const s of [-1, 1]) q.add('plum', box(J - 0.06, 0.12, 0.03, 0.008, { open: ['-z', '-y'] }).translate(s * (w / 2 + 0.165), 0.06, D + 0.012), {});
    p.merge(q, 0, 0, 0, f > 0 ? 0 : Math.PI);
  }
  // The threshold: nothing may show under a shut leaf.
  p.add('stainless', box(w + 0.1, 0.06, 2 * D + 0.1, 0.006, { open: ['-y'] }).translate(0, -0.026, 0), { slide: true });
  for (const z of [-0.17, 0.17]) p.add('rubber', box(w - 0.04, 0.012, 0.03, 0.004, { open: ['-y'] }).translate(0, 0.006, z), {});
  return p;
}

/** The leaf, centred on the opening. */
export function deckDoorLeaf(w: number, h: number, t: number, window = true, dark = false): NonNullable<DoorDef['leaf']> {
  const [skinA, skinB, slabPaint] = dark ? ['plum', 'charcoal', 'charcoal'] as const : ['pearl', 'pearlWarm', 'pearlCool'] as const;
  const p = new Part(), W = w / 2, H = h / 2, g = 0.012, half = t / 2, eye = 0.2, ww = Math.min(0.94, W * 0.62), wh = 0.5;
  const pane = (e: number) => rounded([[-ww - e, eye - wh - e], [ww + e, eye - wh - e], [ww + e, eye + wh + e], [-ww - e, eye + wh + e]], 0.17 + e, 6), slab: V2[] = [[-W, -H], [W, -H], [W, H], [-W, H]];
  p.add(slabPaint, plate(slab, t - 0.07, { c: 0.004, holes: window ? [pane(0.02)] : [] }).translate(0, 0, half - 0.035), { shade: 0.9 });
  // (the back of the slab)
  p.add(slabPaint, plate(slab, 0.01, { c: 0, holes: window ? [pane(0.02)] : [] }).rotateY(Math.PI).translate(0, 0, -half + 0.035), { shade: 0.9 });
  for (const f of [0, Math.PI]) {
    const q = new Part(), z = half - 0.004, y0 = eye - wh - 0.17, y1 = eye + wh + 0.17;
    // Skins: one round the window, two below it, two above, a hand's breadth of joint in the enamel between.
    const skin = (x0: number, x1: number, a: number, c: number, r: number[], holes: V2[][] = [], paint: Paint = skinA) =>
      q.add(paint, plate(rounded([[x0 + g / 2, a + g / 2], [x1 - g / 2, a + g / 2], [x1 - g / 2, c - g / 2], [x0 + g / 2, c - g / 2]], r, 4), 0.032, { c: 0.009, holes }).translate(0, 0, z), { slide: [x0 * 2, a * 3] });
    skin(-W + 0.03, W - 0.03, y0, y1, [0.03, 0.03, 0.03, 0.03], window ? [pane(0.045)] : []);
    for (const s of [-1, 1]) {
      const [a, c] = s < 0 ? [-W + 0.03, 0] : [0, W - 0.03];
      skin(a, c, y1, H - 0.03, [0.03, 0.03, 0.03, 0.03], [], s < 0 ? skinA : skinB); skin(a, c, -H + 0.26, y0, [0.03, 0.03, 0.03, 0.03], [], s < 0 ? skinB : skinA);
      // A pressed field on each lower skin.
      const m = (a + c) / 2, hw = (c - a) / 2 - 0.16, lo = -H + 0.4, hi = y0 - 0.14, field = (e: number) => rounded([[m - hw - e, lo - e], [m + hw + e, lo - e], [m + hw + e, hi + e], [m - hw - e, hi + e]], 0.08 + e, 4);
      if (hi - lo > 0.2) q.add(skinA, plate(field(0.022), 0.014, { c: 0.006, holes: [field(0)] }).translate(0, 0, z + 0.012), {});
    }
    // Kick plate, polished where the carts push it.
    q.add('stainless', box(2 * W - 0.06, 0.24, 0.03, 0.006, { open: ['-z'] }).translate(0, -H + 0.135, z - 0.012), { slide: true });
    if (window) {
      const ring = pane(0.02).map(([x, y]): V3 => [x, y, z - 0.012]).reverse();
      q.add('plum', molding(ring, [0, 0, 1], [[-0.03, 0], [-0.03, 0.012], [-0.02, 0.026], [0, 0.032], [0.02, 0.026], [0.03, 0.012], [0.03, 0]], { closed: true }), {});
    } else for (const y of [-0.3, 0.1, 0.5]) q.add(slabPaint, box(ww * 2, 0.06, 0.02, 0.008, { open: ['-z'] }).translate(0, y + eye - 0.1, z + 0.008), {});
    // A flush pull on the right as you face it.
    const px = Math.min(W - 0.2, ww + (W - ww) * 0.55), cup = (e: number) => rounded([[px - 0.05 - e, -0.02 - e], [px + 0.05 + e, -0.02 - e], [px + 0.05 + e, 0.32 + e], [px - 0.05 - e, 0.32 + e]], 0.045 + e, 5);
    q.add('stainless', plate(cup(0.016), 0.012, { c: 0.004, holes: [cup(0)] }).translate(0, 0, z + 0.01), {});
    q.add('steelDark', plate(cup(0.004), 0.003, { c: 0 }).translate(0, 0, z + 0.0015), { shade: 0.6 });
    q.add('stainless', box(0.024, 0.24, 0.012, 0.005).translate(px, 0.15, z + 0.012), {});
    for (const sx of [-1, 1]) for (const y of [-H + 0.34, y0 - 0.07, y1 + 0.07, H - 0.2]) q.add('stainless', screwHead(0.01).translate(sx * (W - 0.09), y, z), {});
    p.merge(q, 0, 0, 0, f);
  }
  const glass = window ? plate(pane(0.03), 0.02, { c: 0, back: true }).translate(0, 0, 0.01) : undefined;
  return { mat: RING, geometry: p.bake() as BufferGeometry, glass };
}
