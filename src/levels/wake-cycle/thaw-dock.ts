// The dock end: the hull's side of the joint. Ink padding between pearl ribs, a ring shutter with one hard bar of white over
// it, and past that the cradles that carry two Wasps, each beside its canister.
import * as THREE from 'three';
import type { DoorDef, FractDef, LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { doorLine } from '../kit/deck-door';
import { glint } from '../kit/glints';
import { loose } from '../kit/live';
import { evenly, molding, rounded } from '../kit/molding';
import { hash, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, plate, tube, type V2, type V3 } from '../kit/shape';
import type { BayOptions } from '../kit/vault';
import { AMBER, BAR, THAW_RING, WHITE } from './thaw-light';
import { CACHE, DOCK, dockRoof, FAR, HALF, SHUTTER } from './thaw-plan';
import { bay, cornice, face, hoop, lockers, post, spun, vaultSheet } from './thaw-walk';

const H = DOCK.cornice, OPEN = [4.2, 3.5] as const, JAMB = 0.45, END = -60;
export const POSTS = [-53.1, -55.05, -57.0, -58.9] as const;

export function buildDock(b: LevelBuilder) {
  walls(b); shutterFrame(b); roof(b); endWall(b); cache(b);
}

function walls(b: LevelBuilder) {
  // Before the shutter: hull steel, and the plate the refusal hangs on.
  bay(b, -1, -47.2, -48.86, H, { fill: 'panels', panels: ['pearlCool', 'pearl', 'pearlCool'], cornice: 'plum' }); post(b, -1, -48.94, H);
  bay(b, -1, -49.02, -49.95, H, { fill: 'plain', plain: 'ink', cornice: 'plum', mounts: [{ x: -0.015, y: 1.7, w: 0.88, h: 0.83, z: 0.04 }] });
  bay(b, 1, -47.2, -48.86, H, { fill: 'riser', cornice: 'plum', plain: 'ink' }); post(b, 1, -48.94, H); bay(b, 1, -49.02, -49.95, H, { fill: 'quilt', cornice: 'plum' });
  // A junction box over the refusal, burst, where its feed was torn out.
  const q = new Part(); q.add('pearlCool', box(0.26, 0.2, 0.12, 0.02).translate(0, 3.86, 0.06), {}).add('black', box(0.2, 0.14, 0.02, 0.004).translate(0, 3.86, 0.12), {}).add('pearl', box(0.24, 0.18, 0.012, 0.004).rotateZ(0.5).rotateX(0.35).translate(0.15, 3.77, 0.17), {}); q.place(b, face(-1, -48.7));
  // The dock. No two bays the same, and none faces its own kind.
  const cuts = [-50.92, ...POSTS, -59.94], g = (i: number, e: 0 | 1) => i === 0 && !e || i === 4 && e ? 0 : e ? 0.08 : -0.08;
  const west: BayOptions[] = [{ fill: 'panels' }, { fill: 'plain', plain: 'ink' }, { fill: 'quilt' }, { fill: 'riser' }, { fill: 'quilt' }], east: (BayOptions | null)[] = [null, { fill: 'panels' }, { fill: 'riser' }, { fill: 'plain', plain: 'pearlCool' }, { fill: 'quilt' }];
  for (let i = 0; i < 5; i++) {
    const z0 = cuts[i]! + g(i, 0), z1 = cuts[i + 1]! + g(i, 1);
    bay(b, -1, z0, z1, H, { cornice: 'plum', ...west[i] }); if (east[i]) bay(b, 1, z0, z1, H, { cornice: 'plum', ...east[i]! });
  }
  for (const z of POSTS) for (const s of [-1, 1] as const) post(b, s, z, H, 0.2, 0.13);
  lockers(2, 1.3, 'pearlCool').place(b, face(-1, -54.08));
  // Round the loose panel that hides the cache: the same enamel, cut to a square hole.
  const p = new Part(); p.add('pearl', plate([[-1.02, 2.32], [1.04, 2.32], [1.04, H], [-1.02, H]], 0.03, { c: 0.006 }).translate(0, 0, 0.034), { slide: true });
  p.add('plum', box(2.06, 0.07, 0.05, 0.01).translate(0.01, 2.34, 0.025), {}); p.place(b, face(1, CACHE));
  // A low main along the far wall, off its brackets' stand and into the deck at both ends.
  const m = new Part(); for (const z of [-53.45, -59.55]) m.add('steelDark', spun([[0.15, 0], [0.15, 0.03], [0.11, 0.05], [0.09, 0.05]], 22).translate(2.36, 0, z), {});
  coolantMain(m, [[2.36, 0.02, -53.45], [2.36, 0.3, -53.45], [2.36, 0.3, -59.55], [2.36, 0.02, -59.55]], 0.08, { brackets: [1.6, 4.9], bellows: [3.1], every: 1.4, wall: { toward: [1, 0, 0], reach: 0.1 } }); m.place(b, [0, 0, 0]);
  for (const s of [-1, 1] as const) { cornice(b, s, FAR - 0.3, -49.93, H); cornice(b, s, -50.88, END + 0.06, H); }
}

/** The ring the shutter runs in: a deep rolled casting, a plum seal, and the lit bar under its lintel. The heat monitor hangs over
 * it on a plain dark wall. */
function shutterFrame(b: LevelBuilder) {
  const p = new Part(), F: V3 = [0, 0, 1], line = doorLine(OPEN[0], OPEN[1]), D = JAMB, J = 0.3;
  p.add('pearl', molding(line, F, [[0, -D + 0.1], [-0.02, -D + 0.16], [-0.02, -0.19], [0.05, -0.18], [0.05, 0.18], [-0.02, 0.19], [-0.02, D - 0.16], [0, D - 0.1], [0.05, D], [0.12, D + 0.03], [0.22, D + 0.03], [J, D - 0.02], [J, -D + 0.02], [0.22, -D - 0.03], [0.12, -D - 0.03], [0.05, -D]], { caps: false }), {});
  for (const f of [1, -1] as const) {
    const q = new Part(), arch: V2[] = Array.from({ length: 21 }, (_, i): V2 => { const x = HALF * Math.cos(i / 20 * Math.PI); return [x, dockRoof(x) + 0.02]; });
    const bead = Array.from({ length: 8 }, (_, i): V2 => { const t = Math.PI * i / 7; return [0.03 - Math.cos(t) * 0.036, Math.sin(t) * 0.034]; });
    q.add('plum', molding(line.map(([x, y]): V3 => [x, y, D - 0.02]), F, bead, { caps: false }), {});
    q.add('ink', plate([[-HALF, 0], ...doorLine(OPEN[0], OPEN[1], 0.4, 0.1).map(([x, y]): V2 => [x, y]), [HALF, 0], ...arch], 0.02, { c: 0 }).translate(0, 0, D - 0.02), {});
    for (const s of [-1, 1]) for (let y = 0.5; y < 3.3; y += 0.62) q.add('stainless', hexBolt(0.018).translate(s * (OPEN[0] / 2 + 0.17), y, D + 0.03), {});
    for (const s of [-1, 1]) q.add('plum', box(J - 0.02, 0.2, 0.05, 0.012).translate(s * (OPEN[0] / 2 + 0.16), 0.1, D + 0.03), {});
    p.merge(q, 0, 0, 0, f > 0 ? 0 : Math.PI);
  }
  p.add('stainless', box(OPEN[0] + 0.1, 0.05, 2 * D + 0.1, 0.006, { open: ['-y'] }).translate(0, -0.021, 0), { slide: true });
  // The bar.
  const [, by, bz] = BAR, z = bz - SHUTTER;
  p.add('pearlCool', box(2.5, 0.13, 0.22, 0.03).translate(0, by + 0.045, z - 0.09), {}); p.lens(evenly(box(2.3, 0.012, 0.1, 0.004).translate(0, by - 0.022, z - 0.11)), WHITE, 1.5);
  p.wash(WHITE, 0.25, 5.2, 3.6, 0, 0.012, z + 0.5, 0, -Math.PI / 2);
  p.place(b, [0, 0, SHUTTER]);
  glint(new Part(), [-1.1, by, bz], [1.1, by, bz], WHITE, 16).place(b, [0, 0, 0]);
}
/** The shutter itself: pale, so that whatever hangs in front of it is a dark shape. Three great courses, and a round lock across
 * the middle one. */
export function shutterLeaf(): NonNullable<DoorDef['leaf']> {
  const p = new Part(), [w, h] = OPEN, W = w / 2, half = 0.15;
  p.add('pearlCool', box(w, h, 0.2, 0.004).translate(0, 0, 0), { shade: 0.8 });
  for (const f of [0, Math.PI]) {
    const q = new Part(), z = half, rows = [-h / 2 + 0.34, -0.42, 0.72, h / 2 - 0.02];
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const a = 0.008, c = W - 0.02, lo = rows[i]! + 0.012, hi = rows[i + 1]! - 0.012;
      q.add(i === 1 ? 'pearl' : hash(i, s) < 0.5 ? 'pearlWarm' : 'pearl', plate(rounded([[s < 0 ? -c : a, lo], [s < 0 ? -a : c, lo], [s < 0 ? -a : c, hi], [s < 0 ? -c : a, hi]], 0.06, 4), 0.05, { c: 0.016 }).translate(0, 0, z - 0.004), { slide: true });
      for (let k = 0; k < 3; k++) q.add('pearlCool', box(1.0, 0.07, 0.03, 0.014, { open: ['-z'] }).translate(s * 1.36, (lo + hi) / 2 + (k - 1) * 0.2, z + 0.008), {});
      for (const x of [0.12, 1.94]) for (const y of [lo + 0.1, hi - 0.1]) q.add('stainless', hexBolt(0.016).translate(s * x, y, z - 0.004), {});
    }
    q.add('plum', spun([[0.5, -0.03], [0.52, 0.02], [0.6, 0.03], [0.66, 0.0], [0.67, -0.03]], 48).rotateX(Math.PI / 2).translate(0, 0.15, z), {}).add('pearlWarm', spun([[0, 0.012], [0.14, 0.012], [0.16, 0.0], [0.46, 0.0], [0.5, -0.01], [0.5, -0.03]], 48).rotateX(Math.PI / 2).translate(0, 0.15, z), {});
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; q.add('stainless', hexBolt(0.018).translate(Math.cos(a) * 0.4, 0.15 + Math.sin(a) * 0.4, z), {}); }
    q.add('stainless', box(0.62, 0.1, 0.05, 0.02).rotateZ(0.5).translate(0, 0.15, z + 0.03), {});
    q.add('steelDark', box(w - 0.04, 0.3, 0.05, 0.008, { open: ['-z'] }).translate(0, -h / 2 + 0.17, z - 0.02), {});
    for (let k = 0; k < 13; k++) q.add('yellow', plate([[-0.1, -0.1], [0.03, -0.1], [0.13, 0.1], [0, 0.1]], 0.004, { c: 0 }).translate((k - 6) * 0.32, -h / 2 + 0.17, z + 0.008), {});
    p.merge(q, 0, 0, 0, f);
  }
  return { mat: THAW_RING, geometry: p.bake() };
}

function roof(b: LevelBuilder) {
  const p = new Part(), before = [FAR - 0.1, -48.94, -49.96], dock = [-50.84, ...POSTS, END + 0.02];
  for (const list of [before, dock]) for (let i = 1; i < list.length; i++) vaultSheet(p, 'inkPad', dockRoof, -HALF, HALF, list[i - 1]!, list[i]!, 0, 0.55);
  for (const s of [-1, 1]) for (const [a, c] of [[FAR - 0.05, -49.97], [-50.82, END + 0.03]] as const) {
    coolantMain(p, [[s * 2.06, 3.98, a], [s * 2.06, 3.98, c]], 0.135, { brackets: c > -50 ? [1.7] : [2.2, 6.2], bellows: c > -50 ? [] : [s > 0 ? 3.4 : 5.0], every: 1.9 });
    goldLine(p, [[s * 2.32, 3.84, a], [s * 2.32, 3.84, c]], 0.022, { every: 2.6 });
  }
  p.place(b, [0, 0, 0]);
  for (const z of [-48.94, ...POSTS]) hoop(b, z, dockRoof, H + 0.28, { width: 0.26, depth: 0.15, splices: [1.4, 4.7] });
}

/** A service cradle: a trolley on the ribs, a telescoping column, and two clamps folded like a dentist's arms over whatever
 * is docked. `at` is the middle of its head. */
export function cradle([x, y, z]: V3): Part {
  const p = new Part(), top = dockRoof(x) - y;
  p.add('pearlCool', box(0.5, 0.16, 0.62, 0.04).translate(0, top - 0.05, 0), {}).add('plum', box(0.3, 0.12, 0.3, 0.03).translate(0, top - 0.17, 0), {});
  p.add('pearl', spun([[0.075, 0.95], [0.075, 3]], 22), {}); // (runs up into the trolley)
  p.add('stainless', spun([[0.05, 0.14], [0.05, 1.0]], 18), {}).add('pearlCool', spun([[0.075, 0.95], [0.1, 0.96], [0.1, 1.08], [0.075, 1.1]], 22), {});
  p.add('pearl', box(0.6, 0.18, 0.66, 0.06).translate(0, 0.05, 0), {}).add('plum', box(0.62, 0.05, 0.5, 0.02).translate(0, 0.05, 0), {}).add('steelDark', box(0.4, 0.06, 0.5, 0.02).translate(0, -0.06, 0), {});
  for (const s of [-1, 1]) for (const dz of [-0.2, 0.2]) {
    p.add('stainless', spun([[0.05, -0.04], [0.05, 0.04]], 16).rotateX(Math.PI / 2).translate(s * 0.31, 0.02, dz), {});
    p.add('pearl', tube([[s * 0.31, 0.02, dz], [s * 0.43, -0.1, dz], [s * 0.42, -0.26, dz], [s * 0.34, -0.34, dz]], (t) => 0.032 - t * 0.012, 10, { caps: true }), {}).add('rubber', box(0.05, 0.1, 0.06, 0.014).rotateZ(s * 0.7).translate(s * 0.32, -0.35, dz), {});
  }
  // Its feed: a slack hose down the column, gold at both ends.
  p.add('hoseBraid', tube([[0.12, top - 0.2, 0.12], [0.26, top - 0.5, 0.2], [0.3, 0.7, 0.22], [0.22, 0.3, 0.2], [0.14, 0.12, 0.16]], 0.022, 10, { swap: true }), {}).add('gold', spun([[0.024, 0], [0.034, 0.01], [0.034, 0.07], [0.024, 0.08]], 16).translate(0.14, 0.12, 0.16), {});
  return p;
}

function endWall(b: LevelBuilder) {
  const p = new Part(), arch: V2[] = Array.from({ length: 21 }, (_, i): V2 => { const x = HALF * Math.cos(i / 20 * Math.PI); return [x, dockRoof(x) + 0.02]; });
  p.add('ink', plate([[-HALF, 0], ...doorLine(3, 3.5, 0.4, 0.2).map(([x, y]): V2 => [x, y]), [HALF, 0], ...arch], 0.02, { c: 0 }).translate(0, 0, 0.012), {});
  // A pearl plate over the door, from jamb to jamb, and the small amber lamp that says which way.
  const W = 1.86, over: V2[] = Array.from({ length: 11 }, (_, i): V2 => { const x = W * Math.cos(i / 10 * Math.PI); return [x, 4.0 + 0.62 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2))]; });
  p.add('pearlCool', plate([[-W, 3.72], [W, 3.72], ...over], 0.012, { c: 0.004 }).translate(0, 0, 0.026), { slide: true });
  p.add('pearlCool', box(0.3, 0.07, 0.16, 0.024).translate(0, 4.78, 0.09), {}); p.lens(box(0.22, 0.02, 0.1, 0.006).translate(0, 4.735, 0.1), AMBER, 5); p.wash(AMBER, 0.32, 1.5, 0.9, 0, 4.4, 0.05);
  p.place(b, [0, 0, END]);
}

/** The cache's loose panels, each on its own fasteners, one of them sprung. In the box's own frame, facing the dock. */
export function cachePanels(): FractDef['chunks'] {
  const w = 2, h = 2.3, W = w / 2, R = h / 3, all: NonNullable<FractDef['chunks']> = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
    const p = new Part(), sprung = i === 0 && j === 1, a = W / 2 - 0.01, c = R / 2 - 0.01;
    p.add('steelDark', box(W - 0.004, R - 0.004, 0.05, 0.004).translate(0, 0, -0.06), {});
    const q = new Part().add(j === 2 ? 'pearlWarm' : 'pearl', plate(rounded([[-a, -c], [a, -c], [a, c], [-a, c]], 0.05, 4), 0.03, { c: 0.01 }), { shade: 0.96 + 0.06 * hash(i, j) });
    for (const x of [-1, 1]) for (const y of [-1, 1]) if (!sprung || x > 0 || y > 0) q.add('stainless', hexBolt(0.017, 0.01).translate(x * (a - 0.06), y * (c - 0.06), 0), {});
    if (j === 0) for (let k = 0; k < 6; k++) q.add('steelDark', box(W * 0.6, 0.02, 0.01, 0.004).translate(0, -0.1 + k * 0.045, 0.002), {});
    p.mergeAt(q, sprung ? new THREE.Matrix4().makeTranslation(-0.004, 0.012, 0.014).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.05, 0.09, 0.02))) : new THREE.Matrix4());
    const g = loose(p); g.rotateY(-Math.PI / 2); g.translate(-0.1, -h / 2 + R * (j + 0.5), (i - 0.5) * W);
    all.push([{ mat: THAW_RING, g }]);
  }
  return all;
}
/** Behind it: a dry crawl where the hull's services turn, somebody's shelf, and a lamp that hasn't long. */
function cache(b: LevelBuilder) {
  const p = new Part(), X0 = 3.5, X1 = 6.5, Z0 = -54, Z1 = -50, h = 2.6;
  p.add('ink', box(1.02, 0.03, 2, 0.002).translate(3, 2.32, CACHE), {}); for (const s of [-1, 1]) p.add('ink', box(1.02, 2.32, 0.03, 0.002).translate(3, 1.16, CACHE + s * 1.012), {});
  p.add('ink', box(X1 - X0, 0.04, 4, 0.002).translate(5, h + 0.02, CACHE), {}).add('ink', box(0.04, h, 4, 0.002).translate(X1 + 0.02, h / 2, CACHE), {});
  for (const z of [Z0 - 0.02, Z1 + 0.02]) p.add('ink', box(3, h, 0.04, 0.002).translate(5, h / 2, z), {});
  for (const s of [-1, 1]) p.add('ink', box(0.04, h, 1, 0.002).translate(X0 - 0.02, h / 2, CACHE + s * 1.5), {}); p.add('ink', box(0.04, 0.3, 2, 0.002).translate(X0 - 0.02, 2.46, CACHE), {});
  p.add('deckPerf', box(4, 0.03, 4, 0.002, { open: ['-y'] }).translate(4.5, -0.012, CACHE), {});
  for (const x of [3.75, 5.0, 6.25]) { p.add('pearlCool', box(0.12, 0.12, 4, 0.03).translate(x, h - 0.06, CACHE), {}); for (const z of [Z0, Z1]) p.add('pearlCool', box(0.12, h, 0.12, 0.03).translate(x, h / 2, z), {}); }
  // Services down the back wall and along the roof.
  coolantMain(p, [[6.28, 0, -50.6], [6.28, 2.2, -50.6], [6.28, 2.2, -53.7], [6.28, 0, -53.7]], 0.11, { every: 1.2, bellows: [1.2], brackets: [3.6], wall: { toward: [1, 0, 0], reach: 0.18 } });
  coolantMain(p, [[6.3, 0, -51.05], [6.3, 1.9, -51.05], [6.3, 1.9, -53.2], [6.3, 0, -53.2]], 0.07, { every: 1.1 }); goldLine(p, [[4.2, h - 0.2, Z0], [4.2, h - 0.2, Z1]], 0.022, { every: 1.4 }); goldLine(p, [[4.32, h - 0.2, Z0], [4.32, h - 0.2, Z1]], 0.022, { every: 1.8 });
  // A shelf of spares against the end wall.
  for (const y of [0.5, 1.15, 1.8]) p.add('steelDark', box(1.7, 0.03, 0.4, 0.006).translate(5.2, y, Z0 + 0.24), {}); for (const x of [4.36, 6.04]) p.add('steelDark', box(0.04, 1.9, 0.4, 0.006).translate(x, 0.95, Z0 + 0.24), {});
  for (const [x, y, w, k] of [[4.65, 1.165, 0.4, 'plum'], [5.2, 1.165, 0.5, 'pearlCool'], [5.75, 0.515, 0.36, 'plum'], [4.8, 1.815, 0.5, 'chalk'], [5.6, 1.815, 0.42, 'plum']] as const) p.add(k, box(w, 0.26, 0.3, 0.03).translate(x, y + 0.13, Z0 + 0.25), {}).add('stainless', box(0.1, 0.03, 0.014, 0.004).translate(x, y + 0.17, Z0 + 0.405), {});
  p.add('steelDark', box(0.14, 0.06, 0.7, 0.02).translate(4.9, h - 0.05, CACHE), {}); p.lens(box(0.08, 0.02, 0.6, 0.006).translate(4.9, h - 0.085, CACHE), WHITE, 1.6);
  p.place(b, [0, 0, 0]);
  b.lamp([4.9, 2.2, CACHE], WHITE, 5, 4.4, { flicker: 'dying', seed: 4 });
}
