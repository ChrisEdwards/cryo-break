// The climb out of the garden: open grating decks hung from the main, their rails and brackets, the ladders' stand-offs,
// and the hatch in the main's side, folded back.
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { railing, sweep } from '../shared/blockout-round';
import { AMBER, bulkhead } from '../kit/fixtures';
import { collidersOnly } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { handwheel } from '../kit/pipes';
import { box, plate as cutPlate, rod, turn, type V2 } from '../kit/shape';
import { deckPanel } from './heart-kit';
import { MAIN } from './heart-layout';
import { around, DECK_ARCS, DECK_EDGE, DECKS, FACET, LADDERS, RUNGS_AT, SIDE_HATCH, SKIN } from './riser-layout';
import { AXIS } from './main-pipe';
import { facing, lineOf, Part, pol, pool, rect, ringBar, roundRail } from '../kit/round';

const HALF = FACET * 2;
const EDGE = DECK_EDGE - 0.1;

/** A short straight guard rail across a deck, from `r0` out to `r1`. */
export function radialRail(p: Part, r0: number, r1: number, deg: number, y: number, o: { infill?: boolean; paint?: 'railSteel' | 'stainless' } = {}) {
  const L = r1 - r0, q = new Part(), H = 0.965, metal = o.paint ?? 'railSteel';
  // Local x runs out from the axis.
  q.add(metal, box(L + 0.09, 0.05, 0.09, 0.014).translate(L / 2, H, 0), { slide: true });
  for (const h of o.infill ? [0.62] : [0.34, 0.64]) q.add('railSteel', lineOf([[0, h, 0], [L / 2, h, 0], [L, h, 0]], 0.016), {});
  const n = Math.max(1, Math.round(L / 1.1));
  for (let i = 0; i <= n; i++) {
    q.add(metal, box(0.055, H - 0.02, 0.055, 0.007, { open: ['-y'] }).translate(L * i / n, (H - 0.02) / 2, 0), { slide: true });
    q.add(metal, box(0.13, 0.014, 0.13, 0.004, { open: ['-y'] }).translate(L * i / n, 0.007, 0), {});
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.add('stainless', hexBolt(0.0095).rotateX(-Math.PI / 2).translate(L * i / n + x * 0.045, 0.014, z * 0.045), {});
  }
  q.add(metal, box(L, 0.1, 0.01, 0.002).translate(L / 2, 0.065, 0), { slide: true });
  if (o.infill) q.add('perf', box(L - 0.12, 0.44, 0.012, 0.003).translate(L / 2, 0.36, 0), { slide: true });
  const m = facing(r0, deg, y).clone(), turnX = facing(0, deg, 0).clone().makeRotationY(-deg * Math.PI / 180).setPosition(m.elements[12]!, y, m.elements[14]!);
  p.mergeAt(q, turnX);
}
/** The flat-topped rail of the picture: a folded cap wide enough to lean on, square posts, gussets where they meet. */
export function capRail(p: Part, r: number, from: number, to: number, y: number) {
  const lo = Math.min(from, to), hi = Math.max(from, to), n = Math.max(1, Math.round((hi - lo) * Math.PI / 180 * r / 1.25));
  p.add('railSteel', ringBar(rect(r - 0.047, r + 0.047, y + 0.925, y + 0.99), lo, hi, { bevel: 0.014, step: 2.5 }), { slide: true });
  for (const h of [0.33, 0.62]) p.add('railSteel', ringBar(Array.from({ length: 8 }, (_, i): V2 => [r + Math.cos(i * Math.PI / 4) * 0.016, y + h + Math.sin(i * Math.PI / 4) * 0.016]), lo, hi, { bevel: 0, step: 2.5 }), { slide: true });
  p.add('aluminiumDark', ringBar(rect(r - 0.006, r + 0.006, y + 0.012, y + 0.115), lo, hi, { bevel: 0.002, step: 2.5 }), { slide: true });
  for (let i = 0; i <= n; i++) {
    const q = new Part();
    q.add('railSteel', box(0.055, 0.93, 0.055, 0.007, { open: ['-y', '+y'] }).translate(0, 0.465, 0), { slide: true });
    q.add('railSteel', box(0.15, 0.014, 0.15, 0.004, { open: ['-y'] }).translate(0, 0.007, 0), {});
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.add('stainless', hexBolt(0.0105).rotateX(-Math.PI / 2).translate(x * 0.054, 0.014, z * 0.054), {});
    // Gusset under the cap, bolted through the post.
    for (const s of [-1, 1]) q.add('railSteel', cutPlate([[-0.1, 0], [0.1, 0], [0.1, -0.025], [0.032, -0.12], [-0.032, -0.12], [-0.1, -0.025]], 0.008, { back: true, c: 0.002 }).rotateY(s > 0 ? 0 : Math.PI).translate(0, 0.924, s * 0.036), { slide: true });
    for (const x of [-0.065, 0.065]) q.add('stainless', hexBolt(0.0085).translate(x, 0.905, 0.036), {});
    p.mergeAt(q, facing(r, lo + (hi - lo) * i / n, y));
  }
}

function deck(b: LevelBuilder, i: number) {
  const { from, to } = DECK_ARCS[i]!, y = DECKS[i]!, n = Math.ceil((from - to) / 9);
  collidersOnly(b, () => {
    blockMesh(b, 'path', sweep(MAIN, { inner: SKIN.outer - 0.04, outer: DECK_EDGE, from, to, y0: y, y1: y, thick: 0.16 }));
    railing(b, Array.from({ length: n + 1 }, (_, k) => around(EDGE, from + (to - from) * k / n, y)), { surface: 'drum', parapet: 0 });
    railing(b, [around(3.8, from, y), around(EDGE, from, y)], { surface: 'drum', parapet: 0 });
    railing(b, [around(2.1, to + 0.6, y), around(EDGE, to + 0.6, y)], { surface: 'drum', parapet: 0 });
  });
  const p = new Part(), split = 3.2, rim = 4.33, sole = 2.2;
  // Inner apron on the pipe, a joist ring under the middle, a channel round the edge.
  p.add('aluminiumDark', ringBar(rect(2.004, sole, y - 0.012, y), to, from, { bevel: 0.003, step: 2.5 }), { slide: true });
  p.add('aluminiumDark', ringBar([[2.004, y - 0.11], [2.1, y - 0.012], [2.004, y - 0.012]], to, from, { bevel: 0.002, step: 2.5 }), { slide: true });
  p.add('aluminiumDark', ringBar(rect(split - 0.03, split + 0.03, y - 0.15, y - 0.036), to, from, { bevel: 0.006 }), { slide: true });
  p.add('aluminium', ringBar([[rim, y - 0.165], [DECK_EDGE, y - 0.165], [DECK_EDGE, y + 0.002], [rim, y + 0.002], [rim, y - 0.02], [DECK_EDGE - 0.02, y - 0.02], [DECK_EDGE - 0.02, y - 0.145], [rim, y - 0.145]], to, from, { bevel: 0.005, step: 2.5 }), { slide: true });
  // Perforated plate in framed sectors, and its underside: the garden climbs away beneath you, not through your boots.
  const cells = Math.round((from - to) / 17), polar = (r: number, d: number): [number, number] => { const [x, , z] = pol(r, d, 0); return [x, z]; };
  for (let k = 0; k < cells; k++) {
    const a = to + 0.4 + (from - to - 0.8) * k / cells, c = to + 0.4 + (from - to - 0.8) * (k + 1) / cells;
    for (const [r0, r1] of [[sole, split], [split, rim]] as const) {
      const arc = [0, 0.5, 1].map((t) => a + (c - a) * t), plan = [...arc.map((d) => polar(r0, d)), ...[...arc].reverse().map((d) => polar(r1, d))];
      deckPanel(p, plan, y, { seed: k * 3 + r0 + i, sheet: 'deckPale' });
      p.add('castDark', cutPlate([...plan].reverse().map(([x, z]): V2 => [x, -z]).reverse(), 0.004, { c: 0.001 }).rotateX(-Math.PI / 2).translate(0, y - 0.03, 0), {});
      p.add('perf', cutPlate([...plan].reverse(), 0.004, { c: 0.001 }).rotateX(Math.PI / 2).translate(0, y - 0.034, 0), { slide: true, shade: 0.8 });
    }
  }
  // Radial joists, each carried by a brace back to a pad on the pipe.
  const braces = Array.from({ length: 12 }, (_, k) => from - 14 - 30 * k).filter((d) => d > to + 2);
  for (const deg of [from - 0.8, ...braces, to + 0.8]) {
    p.mergeAt(new Part().add('aluminiumDark', box(0.05, 0.12, rim - 2.02, 0.005).translate(0, -0.095, (rim - 2.02) / 2), { slide: true }), facing(2.02, deg, y));
  }
  for (const deg of braces) {
    p.add('aluminium', lineOf([pol(2.1, deg, y - 1.12), pol(3.1, deg, y - 0.67), pol(DECK_EDGE - 0.36, deg, y - 0.17)], 0.036, 12), { slide: true });
    const pad = new Part().add('tealMain', box(0.26, 0.36, 0.03, 0.008, { open: ['-z'] }).translate(0, 0, 0.012), { shade: 1.08 });
    for (const s of [-1, 1]) {
      pad.add('tealMain', cutPlate([[-0.02, -0.1], [0.07, -0.07], [0.12, 0.02], [0.12, 0.09], [-0.02, 0.12]], 0.014, { back: true, c: 0.003 }).rotateY(-Math.PI / 2).translate(s * 0.045 + 0.007, 0, 0.03), {});
      for (const h of [-0.13, 0.13]) pad.add('stainless', hexBolt(0.014).translate(s * 0.095, h, 0.027), {});
    }
    pad.add('stainless', rod(0.013, 0.13, 8).rotateZ(Math.PI / 2).translate(0.065, 0.02, 0.1), {});
    p.mergeAt(pad, facing(2, deg, y - 1.14));
    p.mergeAt(new Part().add('aluminium', box(0.14, 0.012, 0.16, 0.003).translate(0, 0, 0), {}), facing(DECK_EDGE - 0.36, deg, y - 0.163));
  }
  capRail(p, EDGE, from - 0.3, to + 0.9, y);
  radialRail(p, 3.8, EDGE, from, y); radialRail(p, i === 2 ? 2.34 : 2.12, EDGE, to + 0.6, y);
  // Amber: the way on, beside the next thing to take hold of.
  const next = i < 2 ? LADDERS[i + 1]!.angle + 25 : SIDE_HATCH.angle + HALF + 7;
  p.mergeAt(bulkhead({ color: AMBER, strength: 2.6, housing: 'castDark' }, 0.12), facing(2, next, y + 1.9));
  pool(p, AMBER, 0.2, 1.4, 1.2, 2, next, y + 1.9);
  p.add('stainless', lineOf([pol(2.03, next, y + 1.78), pol(2.03, next, y + 1), pol(2.03, next, y + 0.02)], 0.011), {});
  p.place(b, AXIS);
  b.lamp(around(2.95, next, y + 1.95), 0xffc186, 9, 7);
}

/** Arms from each ladder's near stile back to the main, clear of the lane. */
function standoffs(p: Part) {
  for (const { angle, from, to } of LADDERS) for (let y = from + 1.05; y < to - 0.4; y += 1.72) {
    // The ladder stands edge-on: its near stile is 0.52 in from the rungs' middle.
    const r = RUNGS_AT - 0.56, q = new Part(), L = r - 2;
    q.add('aluminiumDark', box(0.06, 0.07, L, 0.006).translate(0, 0, L / 2), { slide: true });
    q.add('aluminiumDark', lineOf([[0, -0.3, 0.03], [0, -0.16, L * 0.45], [0, -0.03, L * 0.92]], 0.015), {});
    q.add('tealMain', box(0.17, 0.46, 0.018, 0.006, { open: ['-z'] }).translate(0, -0.13, 0.008), { shade: 1.06 });
    for (const x of [-1, 1]) for (const h of [0.06, -0.32]) q.add('stainless', hexBolt(0.0115).translate(x * 0.06, h, 0.017), {});
    q.add('stainless', box(0.1, 0.12, 0.05, 0.006).translate(0, 0, L), {});
    p.mergeAt(q, facing(2, angle, y));
  }
}

/** The way in: a coaming round the opening, and its door swung right back against the pipe. */
function sideHatch(p: Part) {
  const { angle, floor, height } = SIDE_HATCH;
  coaming(p, angle, floor, height, 'amber');
  // The leaf: as curved as the hole it shuts, hinged on the north jamb and folded round out of the way.
  const lo = angle - HALF - 7 - HALF * 2 - 2, hi = lo + HALF * 2 + 2, y0 = floor + 0.02, y1 = floor + height + 0.05, mid = (lo + hi) / 2;
  p.add('tealMain', ringBar(rect(2.13, 2.19, y0, y1), lo, hi, { bevel: 0.012, step: 2.5 }), { slide: true, shade: 1.05 });
  for (const h of [y0 + 0.05, y0 + 0.72, y0 + 1.44, y1 - 0.05]) p.add('tealMain', ringBar(rect(2.19, 2.245, h - 0.025, h + 0.025), lo + 1, hi - 1, { bevel: 0.006, step: 2.5 }), { slide: true });
  for (const d of [lo + 1.2, mid, hi - 1.2]) p.mergeAt(new Part().add('tealMain', box(0.05, y1 - y0 - 0.06, 0.055, 0.006).translate(0, 0, 0.027), { slide: true }), facing(2.19, d, (y0 + y1) / 2));
  p.add('rubber', ringBar(rect(2.108, 2.132, y0 + 0.05, y0 + 0.08), lo + 1.5, hi - 1.5, { bevel: 0.004, step: 3 }), {});
  p.mergeAt(handwheel(0.2, 'red', 0), facing(2.33, lo + HALF, floor + 1.18));
  for (const h of [0.42, 1.9]) for (const d of [lo + 3, hi - 4]) p.mergeAt(new Part().add('stainless', box(0.05, 0.2, 0.03, 0.006).rotateZ(0.5), {}).add('stainless', turn([[0, 0], [0.03, 0], [0.03, 0.05], [0, 0.05]], 10).rotateX(Math.PI / 2), {}), facing(2.25, d, floor + h));
  // Hinges: a knuckle on the jamb and an arm that bends round to the leaf.
  for (const h of [0.42, 1.18, 1.9]) {
    p.add('castDark', ringBar(rect(2.13, 2.205, floor + h - 0.05, floor + h + 0.05), hi - 6, hi + 4.5, { bevel: 0.008, step: 2.5 }), { slide: true });
    p.add('stainless', turn([[0, -0.09], [0.042, -0.09], [0.042, 0.09], [0, 0.09]], 14).translate(...pol(2.15, hi + 4.5, floor + h)), {});
  }
  p.mergeAt(new Part().decal({ kind: 'warning', title: 'SHUT BEFORE FILLING', text: 'MAIN 3 RISER ACCESS', w: 0.42, h: 0.2 }, 0, 0, 0.012), facing(2.19, mid + 6, floor + 1.72));
}
/** Frame round an opening four facets wide: posts, a lintel and a worn sill, all following the curve. */
export function coaming(p: Part, angle: number, floor: number, height: number, paint: 'amber' | 'stainless' | 'tealMain' | 'castDark', o: { sill?: boolean; out?: number } = {}) {
  const a = angle - HALF, c = angle + HALF, top = floor + height, out = o.out ?? 2.05;
  for (const [u, v] of [[a - 3.2, a + 0.6], [c - 0.6, c + 3.2]] as const) {
    p.add(paint, ringBar(rect(1.74, out, floor - 0.02, top + 0.04), u, v, { bevel: 0.012, step: 4 }), { slide: true });
    for (let y = floor + 0.16; y < top; y += 0.32) p.mergeAt(new Part().add('stainless', hexBolt(0.0125), {}), facing(out, (u + v) / 2, y));
    p.add('rubber', ringBar(rect(1.9, 1.94, floor, top), u === a - 3.2 ? v : u - 0.5, u === a - 3.2 ? v + 0.5 : u, { bevel: 0.006, step: 4 }), {});
  }
  p.add(paint, ringBar(rect(1.72, out + 0.01, top - 0.02, top + 0.17), a - 3.2, c + 3.2, { bevel: 0.014, step: 2.5 }), { slide: true, shade: 1.04 });
  for (let i = 0; i < 9; i++) p.mergeAt(new Part().add('stainless', hexBolt(0.0125), {}), facing(out + 0.01, a + (c - a) * i / 8, top + 0.08));
  if (o.sill !== false) p.add('stainless', ringBar(rect(1.746, out - 0.006, floor - 0.028, floor + 0.004), a, c, { bevel: 0.003, step: 3 }), { slide: true, wear: 1 });
}

export function climbDecks(b: LevelBuilder) {
  for (const i of [0, 1, 2]) deck(b, i);
  const p = new Part();
  standoffs(p); sideHatch(p);
  p.place(b, AXIS);
}
