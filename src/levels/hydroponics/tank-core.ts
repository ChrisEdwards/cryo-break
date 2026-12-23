// The main where it stands in the header tank: its foot, the shuttered door, the filter stack with light burning through
// it, the top hatch, and the gangway that brings the player back to it over the water.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { RING } from '../../render/materials/ring';
import { wedgeScreen } from '../../render/materials/wedge-screen';
import { AMBER } from '../kit/fixtures';
import { pick } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { handwheel } from '../kit/pipes';
import { box, Faces, plate as cutPlate, rod, turn, type V2, type V3 } from '../kit/shape';
import { MAIN } from './heart-layout';
import { joint, junction, mainInTank } from './main-pipe';
import { coaming } from './riser-decks';
import { boltCircle, clear, facing, lineOf, Part, pol, pool, print, rect, ringBar, slat, type Gap } from '../kit/round';
import { COLUMN_TOP, FACET, FILTERS, GANGWAY, HIGH_SHELF, SHELF, TANK_DOOR, TANK_FLOOR, TOP_HATCH } from './riser-layout';

export const TANK_WET = 'tank-wet', SCREEN = 'wedge-screen';
const HALF = FACET * 2, R = MAIN.r;
/** Half a shutter leaf, in degrees, and the way it turns. */
const LEAF = HALF + 2.6, SWING = 57.3;
const doorGap: Gap = { from: TANK_DOOR.angle - HALF, to: TANK_DOOR.angle + HALF, y0: TANK_FLOOR - 0.3, y1: TANK_DOOR.floor + TANK_DOOR.height };
const hatchGap: Gap = { from: TOP_HATCH.angle - HALF, to: TOP_HATCH.angle + HALF, y0: TOP_HATCH.floor, y1: TOP_HATCH.floor + TOP_HATCH.height };

export function tankColumn(b: LevelBuilder, p: Part) {
  const { from, to } = FILTERS;
  mainInTank(p, [TANK_FLOOR - 0.3, from], [to, COLUMN_TOP], [doorGap, hatchGap]);
  joint(p, R, 50.75, { paint: 'stainless' });
  // Its foot: a flange welded on and bolted to the floor, broken at the door.
  for (const [a, c] of clear(TANK_FLOOR + 0.01, [doorGap], 3.4)) {
    p.add('stainless', ringBar([[R - 0.02, TANK_FLOOR - 0.05], [2.18, TANK_FLOOR - 0.05], [2.18, TANK_FLOOR + 0.035], [R + 0.035, TANK_FLOOR + 0.05], [R - 0.02, TANK_FLOOR + 0.1]], a, c, { bevel: 0.006 }), { slide: true });
  }
  boltCircle(p, 2.11, TANK_FLOOR + 0.04, 44, 0.019, true, { gaps: [{ ...doorGap, from: doorGap.from - 3, to: doorGap.to + 3 }] });
  coaming(p, TANK_DOOR.angle, TANK_FLOOR, TANK_DOOR.height, 'castDark', { out: 2.012 });
  coaming(p, TOP_HATCH.angle, TOP_HATCH.floor, TOP_HATCH.height, 'amber', { out: 2.012 });
  tracks(p, TANK_DOOR); tracks(p, TOP_HATCH);
  filters(b, p);
  // Lettered where you can read it from the way up.
  print(p, { kind: 'stencil', text: 'MAIN 3', size: 0.42, worn: 0.2, color: 0xcfd6c8 }, R, 108, TANK_FLOOR + 1.75);
  print(p, { kind: 'flow', text: 'FOUNDRY QUENCH', w: 1.5, h: 0.17 }, R, 108, TANK_FLOOR + 1.35);
  print(p, { kind: 'stencil', text: 'MAIN 3', size: 0.42, worn: 0.2, color: 0xcfd6c8 }, R, 318, TANK_FLOOR + 1.75);
  print(p, { kind: 'stencil', text: 'IRRIGATION MAIN 3', size: 0.24, worn: 0.2, color: 0xcfd6c8 }, R, 140, HIGH_SHELF + 1.9);
  for (let i = 0; i < 16; i++) {
    const deg = i * 22.5 + pick(-8, 8, i, 7), high = i % 2 === 0, h = pick(0.4, 1.5, i, 8), top = high ? 50.6 : from - 0.18;
    if (Math.abs(((deg - (high ? 205 : 180) + 540) % 360) - 180) < 34) continue;
    print(p, { kind: i % 3 ? 'leak' : 'rust', w: pick(0.14, 0.34, i, 9), h, seed: i, strength: pick(0.4, 0.9, i, 3) }, R, deg, top - h / 2);
  }
  p.mergeAt(junction('SCREEN DP', { glands: 2, top: 1 }), facing(R, 72, TANK_FLOOR + 1.55));
  p.add('stainless', lineOf([pol(2.09, 72, TANK_FLOOR + 1.7), pol(2.09, 72, TANK_FLOOR + 2.1), pol(2.12, 72, from - 0.02)], 0.011), {});
}

/** Rails above and below that a curved leaf runs in, from shut to clear of the way. */
function tracks(p: Part, { angle, floor, height }: typeof TANK_DOOR) {
  const a = angle - LEAF - 1.5, c = angle + LEAF + SWING + 1.5, top = floor + height;
  p.add('castDark', ringBar([[2.0, top + 0.09], [2.17, top + 0.09], [2.17, top + 0.03], [2.185, top + 0.03], [2.185, top + 0.2], [2.0, top + 0.24]], a, c, { bevel: 0.006 }), { slide: true, shadow: false });
  p.add('stainless', ringBar(rect(2.135, 2.165, floor - 0.06, floor + 0.012), a, c, { bevel: 0.004 }), { slide: true, shadow: false });
  p.add('stainless', ringBar(rect(2.0, 2.024, floor - 0.06, floor + 0.012), a, c, { bevel: 0.004 }), { slide: true, shadow: false });
  for (let d = a + 3; d < c; d += 11) p.mergeAt(new Part().add('stainless', hexBolt(0.015), {}), facing(2.185, d, top + 0.135));
  for (const d of [a, c]) p.mergeAt(new Part().add('castDark', box(0.05, 0.26, 0.2, 0.008).translate(0, 0, 0.1), {}), facing(R, d, top + 0.12));
}

/** Eight bands of wedge-wire screen between steel hoops, strapped top to bottom. Water went through them, you don't. */
function filters(b: LevelBuilder, p: Part) {
  // The screen itself is a plain cylinder: it throws the shadow for everything clamped round it.
  const { from, to } = FILTERS, count = 8, pitch = (to - from - 0.16) / count;
  b.derive(SCREEN, 'steel', () => wedgeScreen({ x: MAIN.x, z: MAIN.z, r: 1.945, bright: from + 0.1, dark: to + 0.5, strength: 2.9 }));
  b.geo(SCREEN, turn([[1.945, from - 0.02], [1.945, to + 0.02]], 96).translate(MAIN.x, 0, MAIN.z), { nativeUV: true });
  const hoop = (y0: number, y1: number, r: number, k: number) => p.add('stainless', ringBar([[1.93, y0], [r - 0.012, y0], [r, y0 + 0.012], [r, y1 - 0.012], [r - 0.012, y1], [1.93, y1]], 0, 360, { bevel: 0.004, step: 4 }), { slide: true, shade: pick(0.92, 1.08, k), shadow: false });
  hoop(from - 0.1, from + 0.17, 2.1, 0); hoop(to - 0.17, to + 0.08, 2.1, 9);
  boltCircle(p, 2.06, from + 0.17, 42, 0.014, true); boltCircle(p, 2.06, from - 0.1, 42, 0.014, false);
  for (let i = 1; i < count; i++) {
    const y = from + 0.08 + pitch * i;
    hoop(y - 0.075, y + 0.075, 2.068, i);
    // Each hoop's lip turned in behind it, and its welded lugs.
    p.add('steelDark', ringBar(rect(1.93, 1.99, y + 0.06, y + 0.1), 0, 360, { bevel: 0.004, step: 4 }), { slide: true, shadow: false });
  }
  for (let i = 0; i < 7; i++) {
    const deg = (i + 0.5) * 360 / 7, q = new Part(), H = to - from + 0.12, y0 = from - 0.02;
    q.add('stainless', box(0.13, H, 0.03, 0.007).translate(0, H / 2, 0.1), { slide: true, shadow: false });
    q.add('stainless', box(0.02, H, 0.075, 0.004).translate(0, H / 2, 0.055), { slide: true, shadow: false });
    for (let k = 0; k <= count; k++) for (const x of [-0.036, 0.036]) q.add('stainless', hexBolt(0.0145).translate(x, k === 0 ? 0.08 : k === count ? H - 0.1 : 0.1 + pitch * k, 0.115), {});
    p.mergeAt(q, facing(2, deg, y0));
  }
}

const curved = (r0: number, r1: number, y0: number, y1: number, half: number, bevel = 0.008) => ringBar(rect(r0, r1, y0, y1), -half, half, { bevel, step: 2.5 });
/** The door the tank shuts behind you: oxide red, ribbed, dogged at four corners. Round the axis, shut at 0°. */
export function shutterLeaf(): Part {
  const p = new Part(), { height, floor } = TANK_DOOR, y0 = floor + 0.02, y1 = floor + height + 0.06, coat = { slide: true as const };
  p.add('red', curved(2.03, 2.05, y0, y1, LEAF), coat);
  for (const [a, c] of [[y0, y0 + 0.1], [(y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05], [y1 - 0.1, y1]] as const) p.add('red', curved(2.045, 2.105, a, c, LEAF - 0.4), coat);
  const n = 22;
  for (let i = 0; i < n; i++) {
    const deg = -LEAF + 1.6 + (i + 0.5) * (2 * LEAF - 3.2) / n;
    for (const [a, c] of [[y0 + 0.09, (y0 + y1) / 2 - 0.04], [(y0 + y1) / 2 + 0.04, y1 - 0.09]] as const) p.mergeAt(new Part().add('red', box(0.052, c - a, 0.034, 0.011, { open: ['-z', '+y', '-y'] }).translate(0, (a + c) / 2, 0.016), { ...coat, wear: 0.3, shade: pick(0.94, 1.06, i) }), facing(2.05, deg, 0));
  }
  for (const s of [-1, 1]) {
    p.mergeAt(new Part().add('red', box(0.05, y1 - y0, 0.075, 0.01).translate(0, (y0 + y1) / 2, 0.035), coat), facing(2.03, s * (LEAF - 0.75), 0));
    for (const y of [y0 + 0.14, y1 - 0.14]) {
      const dog = new Part();
      dog.add('stainless', box(0.2, 0.13, 0.02, 0.006).translate(-0.02 * s, 0, 0.045), coat).add('stainless', box(0.13, 0.05, 0.04, 0.008).translate(0.02 * s, 0, 0.068), {});
      dog.add('stainless', rod(0.02, 0.14, 10).translate(-0.055 * s, -0.07, 0.07), {});
      for (const x of [-0.085, 0.06]) for (const h of [-0.045, 0.045]) dog.add('stainless', hexBolt(0.0105).translate(x, h, 0.055), {});
      p.mergeAt(dog, facing(2.06, s * (LEAF - 3.2), y));
    }
  }
  const grab = new Part().add('stainless', lineOf([[0, -0.16, 0], [0, -0.15, 0.06], [0, 0, 0.07], [0, 0.15, 0.06], [0, 0.16, 0]], 0.011), {});
  for (const s of [-1, 1]) p.mergeAt(grab, facing(2.06, s * 14, floor + 1.12));
  return p;
}
/** The top hatch: pale leaf, amber rim, a dished ring and the wheel that dogs it. */
export function hatchLeaf(): Part {
  const p = new Part(), { height, floor } = TOP_HATCH, y0 = floor + 0.02, y1 = floor + height + 0.06, mid = (y0 + y1) / 2 + 0.05, coat = { slide: true as const };
  // The curved leaf, framed in amber: dark plate, so the round door on it stands out.
  p.add('steelDark', curved(2.03, 2.055, y0, y1, LEAF), coat);
  for (const [a, c] of [[y0, y0 + 0.07], [y1 - 0.07, y1]] as const) p.add('amber', curved(2.05, 2.085, a, c, LEAF), coat);
  for (const s of [-1, 1]) p.mergeAt(new Part().add('amber', box(0.07, y1 - y0, 0.035, 0.008).translate(0, (y0 + y1) / 2, 0.016), coat), facing(2.05, s * (LEAF - 1), 0));
  for (const s of [-1, 1]) for (let h = 0.2; h < height; h += 0.3) p.mergeAt(new Part().add('stainless', hexBolt(0.013), {}), facing(2.087, s * (LEAF - 1), y0 + h));
  // A tank door: a heavy ring, a dished lid clamped into it by ten dogs, and the wheel that throws them.
  const q = new Part(), ring = (r0: number, r1: number, z0: number, z1: number): V2[] => [[r1, z0], [r1, z1 - 0.012], [r1 - 0.012, z1], [r0 + 0.012, z1], [r0, z1 - 0.012], [r0, z0]];
  q.add('stainless', turn(ring(0.62, 0.78, -0.09, 0.05), 56).rotateX(Math.PI / 2), coat);
  q.add('castGrey', turn([[0.61, -0.02], [0.61, 0.05], [0.595, 0.064], [0.52, 0.064], [0.5, 0.05], [0.46, 0.05], [0.4, 0.066], [0.28, 0.092], [0.14, 0.104], [0, 0.106]], 56).rotateX(Math.PI / 2), { ...coat, shade: 0.82 });
  q.add('castDark', turn([[0.13, 0.09], [0.13, 0.15], [0.115, 0.165], [0.05, 0.165], [0.05, 0.21], [0, 0.21]], 28).rotateX(Math.PI / 2), {});
  for (let i = 0; i < 20; i++) { const a = (i + 0.5) * Math.PI / 10; q.add('stainless', hexBolt(0.015).translate(Math.cos(a) * 0.735, Math.sin(a) * 0.735, 0.05), {}); }
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, dog = new Part();
    dog.add('steelDark', cutPlate([[0.44, -0.028], [0.6, -0.04], [0.69, -0.04], [0.7, -0.03], [0.7, 0.03], [0.69, 0.04], [0.6, 0.04], [0.44, 0.028]], 0.034, { back: true, c: 0.006 }).translate(0, 0, 0.098), { slide: true, wear: 1 });
    dog.add('stainless', turn([[0.024, 0], [0.024, 0.05], [0.018, 0.056], [0, 0.056]], 14).rotateX(Math.PI / 2).translate(0.585, 0, 0.095), {});
    dog.add('stainless', lineOf([[0.12, 0, 0.13], [0.3, 0, 0.128], [0.47, 0, 0.112]], 0.013, 8), { wear: 1 });
    q.mergeAt(dog, new THREE.Matrix4().makeRotationZ(a));
  }
  q.mergeAt(handwheel(0.3, 'red', 0), new THREE.Matrix4().makeTranslation(0, 0, 0.24));
  // Its hinge, one side: two leaves on a pin.
  for (const y of [-0.3, 0.3]) q.add('castDark', box(0.2, 0.12, 0.06, 0.012).translate(0.83, y, 0.02), { slide: true });
  q.add('stainless', turn([[0, -0.42], [0.03, -0.42], [0.03, 0.42], [0, 0.42]], 16).translate(0.86, 0, 0.055), { wear: 1 });
  p.mergeAt(q, facing(2.055, 0, mid));
  p.mergeAt(new Part().decal({ kind: 'stencil', text: 'TOP HATCH', size: 0.12, worn: 0.25, color: 0xd9ddd2 }, 0, 0, 0.004), facing(2.057, 0, y0 + 0.17));
  return p;
}
/** The guard across the first ladder: a red cage panel that drops into the deck. Centred where the script moves it. */
export function guardLeaf(): Part {
  const p = new Part(), H = 3.3, W = 2.3, coat = { slide: true as const };
  for (const s of [-1, 1]) { p.add('red', box(0.1, H, 0.1, 0.01).translate(0, 0, s * (W / 2 - 0.05)), coat); p.add('red', box(0.1, 0.1, W - 0.2, 0.01).translate(0, s * (H / 2 - 0.05), 0), coat); }
  for (const y of [-0.62, 0.52]) p.add('red', box(0.08, 0.08, W - 0.2, 0.008).translate(0, y, 0), coat);
  for (let i = 1; i < 14; i++) p.add('red', rod(0.014, H - 0.16, 10).translate(0, -H / 2 + 0.08, -W / 2 + 0.05 + i * (W - 0.1) / 14), {});
  p.add('red', box(0.05, 0.42, 0.95, 0.012).translate(0.03, -0.05, 0), coat);
  p.add('cream', box(0.006, 0.34, 0.86, 0.002).translate(0.058, -0.05, 0), {}); p.add('cream', box(0.006, 0.34, 0.86, 0.002).translate(-0.002, -0.05, 0), {});
  for (const z of [-0.28, 0, 0.28]) p.add('red', box(0.008, 0.1, 0.1, 0.002).rotateX(Math.PI / 4).translate(0.0605, -0.05, z), {});
  return p;
}
/** For a script that moves one of these: its mesh, in the level's own material. */
export const movingMesh = (part: Part, mats: Record<string, THREE.Material>, wet = true) => { const m = new THREE.Mesh(part.bake(), mats[wet ? TANK_WET : RING]); m.castShadow = m.receiveShadow = true; return m; };

/** Bar grating between x0..x1 and z0..z1, its bearing bars across. `keep` leaves out what it returns false for. */
function flatGrating(p: Part, x0: number, x1: number, z0: number, z1: number, seed: number) {
  const f = new Faces(), n = Math.round((z1 - z0) / 0.048), rows = Math.round((x1 - x0) / 0.1), shade = pick(0.86, 1.1, seed);
  for (let i = 1; i < n; i++) { const z = z0 + (z1 - z0) * i / n; slat(f, [x0 + 0.02, -0.002, z], [x1 - 0.02, -0.002, z], 0.006, 0.034, shade); }
  for (let i = 1; i < rows; i++) { const x = x0 + (x1 - x0) * i / rows; slat(f, [x, -0.005, z0 + 0.01], [x, -0.005, z1 - 0.01], 0.008, 0.012, shade * 0.95); }
  p.add('galv', f.build(), { slide: true, shadow: false });
  const coat = { slide: true as const, shade: pick(0.9, 1.1, seed, 3) };
  for (const x of [x0 + 0.015, x1 - 0.015]) p.add('galv', box(0.03, 0.038, z1 - z0 - 0.008, 0.003).translate(x, -0.019, (z0 + z1) / 2), coat);
  for (const z of [z0 + 0.019, z1 - 0.019]) p.add('galv', box(x1 - x0 - 0.06, 0.038, 0.03, 0.003).translate((x0 + x1) / 2, -0.019, z), coat);
}
const straightRail = (p: Part, points: V3[]) => {
  const H = 0.985;
  for (const [h, r] of [[H, 0.028], [H * 0.63, 0.017], [H * 0.33, 0.017]] as const) p.add('railSteel', lineOf(points.map(([x, y, z]): V3 => [x, y + h, z]), r, r > 0.02 ? 12 : 8), { slide: true });
  for (let i = 1; i < points.length; i++) {
    const [a, c] = [points[i - 1]!, points[i]!], L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(1, Math.round(L / 1.3)), yaw = Math.atan2(c[0] - a[0], c[2] - a[2]);
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const q = new Part(), t = k / n;
      q.add('galv', box(0.014, H - 0.03, 0.055, 0.004, { open: ['-y'] }).translate(0.012, (H - 0.03) / 2, 0), { slide: true }).add('galv', box(0.05, H - 0.03, 0.014, 0.004, { open: ['-y'] }).translate(-0.012, (H - 0.03) / 2, 0), { slide: true });
      q.add('castGrey', box(0.12, 0.012, 0.12, 0.003, { open: ['-y'] }).translate(0, 0.006, 0), {});
      for (const x of [-1, 1]) for (const z of [-1, 1]) q.add('stainless', hexBolt(0.009).rotateX(-Math.PI / 2).translate(x * 0.042, 0.012, z * 0.042), {});
      p.merge(q, a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t, yaw);
    }
    p.merge(new Part().add('amber', box(0.012, 0.1, L - 0.1, 0.002).translate(0, 0.062, 0), { slide: true }), (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, yaw);
  }
};

/** From the top shelf back to the main. Local frame: z out from the axis, x to the right of someone walking in. */
export function gangway(p: Part) {
  const g = new Part(), { width, landing, landingWidth } = GANGWAY, w = width / 2, lw = landingWidth / 2, end = SHELF.inner - 0.006, coat = { slide: true as const };
  // The landing: solid plate cut round the pipe, then grating out to the shelf.
  const rim = 2.19, edge = 2.42, arc: V2[] = Array.from({ length: 25 }, (_, i) => { const a = -Math.asin(lw / rim) + (i / 24) * 2 * Math.asin(lw / rim); return [Math.sin(a) * rim, Math.cos(a) * rim]; });
  g.add('tankDark', cutPlate([...arc, [lw, edge], [-lw, edge]].map(([x, z]): V2 => [x!, -z!]), 0.03, { back: true, c: 0.004 }).rotateX(-Math.PI / 2), coat);
  const cut = [edge + 0.012, landing];
  for (const [x0, x1] of [[-lw + 0.09, 0], [0, lw - 0.09]] as const) flatGrating(g, x0, x1, cut[0]!, cut[1]!, x0 * 3 + 1);
  const n = 5; for (let i = 0; i < n; i++) for (const [x0, x1] of [[-w + 0.09, 0], [0, w - 0.09]] as const) flatGrating(g, x0, x1, landing + (end - landing) * i / n, landing + (end - landing) * (i + 1) / n, i * 2 + x0);
  // Channel stringers each side, joists between them, and a diagonal in every bay: this is the roof of the fight below.
  const channel = (x: number, z0: number, z1: number, h: number) => { const s = Math.sign(x), L = z1 - z0; g.add('steel', box(0.016, h, L, 0.004).translate(x - s * 0.008, -h / 2 + 0.002, z0 + L / 2), coat); for (const y of [-0.006, -h + 0.01]) g.add('steel', box(0.085, 0.016, L, 0.004).translate(x - s * 0.046, y, z0 + L / 2), coat); };
  for (const s of [-1, 1]) { channel(s * w, landing, end - 0.055, 0.24); channel(s * lw, 1.3, landing, 0.24); }
  for (const z of [landing - 0.01, edge]) g.add('steel', box(landingWidth - 0.04, 0.18, 0.05, 0.005).translate(0, -0.13, z), coat);
  for (let z = landing + 0.62; z < end; z += 0.62) g.add('steel', box(width - 0.04, 0.11, 0.045, 0.004).translate(0, -0.097, z), coat);
  for (let i = 0, z = landing + 0.1; z < end - 1.3; z += 1.24, i++) { const s = i % 2 ? 1 : -1; g.add('steel', lineOf([[-s * (w - 0.06), -0.19, z], [0, -0.19, z + 0.62], [s * (w - 0.06), -0.19, z + 1.24]], 0.02, 6), {}); }
  for (const s of [-1, 1]) for (let z = landing + 0.3; z < end; z += 1.24) for (const y of [-0.07, -0.17]) g.add('stainless', hexBolt(0.0125).rotateY(s * Math.PI / 2).translate(s * w, y, z), {});
  // A lit line overhead from the door below, ending at the hatch.
  for (const s of [-1, 1]) {
    const L = end - 0.35 - landing - 0.15, z = landing + 0.15 + L / 2;
    g.add('castDark', box(0.05, 0.055, L + 0.04, 0.008).translate(s * (w + 0.022), -0.125, z), coat);
    g.lens(box(0.014, 0.024, L, 0.004).translate(s * (w + 0.05), -0.125, z), AMBER, 2.7);
    straightRail(g, [[s * (lw - 0.05), 0, 1.5], [s * (lw - 0.05), 0, landing - 0.05], [s * (w - 0.05), 0, landing - 0.05], [s * (w - 0.05), 0, SHELF.inner + 0.02]]);
  }
  p.mergeAt(g, facing(0, GANGWAY.angle, HIGH_SHELF));
  // Two polished struts back to the straps of the filter stack.
  const at = (z: number, x: number, y: number): V3 => { const v = new THREE.Vector3(x, y, z).applyMatrix4(facing(0, GANGWAY.angle, HIGH_SHELF)); return [v.x, v.y, v.z]; };
  for (const s of [-1, 1]) {
    const deg = GANGWAY.angle - s * 25.71, foot = pol(2.24, deg, HIGH_SHELF - 2.36), head = at(5.4, s * 0.8, -0.2), mid = foot.map((v, i) => (v + head[i]!) / 2) as V3;
    p.add('stainless', lineOf([foot, mid, head], 0.085, 20), { slide: true, shade: 1.12, wear: 1 });
    const lug = new Part().add('stainless', box(0.24, 0.4, 0.03, 0.008).translate(0, 0, 0.13), coat);
    for (const x of [-1, 1]) { lug.add('stainless', cutPlate([[0, -0.15], [0.17, -0.06], [0.2, 0.04], [0.14, 0.12], [0, 0.16]], 0.016, { back: true, c: 0.003 }).rotateY(-Math.PI / 2).translate(x * 0.1 + 0.008, 0, 0.13), {}); for (const y of [-0.15, 0.15]) lug.add('stainless', hexBolt(0.015).translate(x * 0.075, y, 0.145), {}); }
    lug.add('stainless', rod(0.022, 0.26, 12).rotateZ(Math.PI / 2).translate(0.13, 0, 0.24), {});
    p.mergeAt(lug, facing(2, deg, HIGH_SHELF - 2.4));
    const top = new Part().add('steel', box(0.3, 0.02, 0.36, 0.005).translate(0, -0.008, 0), coat); for (const x of [-1, 1]) for (const z of [-1, 1]) top.add('stainless', hexBolt(0.013).rotateX(Math.PI / 2).translate(x * 0.11, -0.018, z * 0.14), {});
    p.mergeAt(top, facing(0, GANGWAY.angle, HIGH_SHELF - 0.24).multiply(new THREE.Matrix4().makeTranslation(s * 0.8, 0, 5.4)));
  }
}

/** The crank's gearbox on its pedestal, shaft and chain guard across to the hatch's top rail, and the lamp over both. */
export function hatchGear(p: Part) {
  const g = new Part(), coat = { slide: true as const }, x = 1.32, z = 2.66;
  g.add('tealGrey', box(0.5, 0.86, 0.15, 0.02, { open: ['-y'] }).translate(x, 0.43, z - 0.03), coat);
  g.add('tealGrey', box(0.62, 0.72, 0.22, 0.035).translate(x, 1.25, z - 0.01), coat);
  g.add('tealGrey', turn([[0.24, 0], [0.24, 0.05], [0.2, 0.075], [0, 0.075]], 32).rotateX(Math.PI / 2).translate(x, 1.28, z + 0.07), coat);
  g.add('castDark', box(0.66, 0.03, 0.3, 0.006).translate(x, 0.015, z - 0.02), coat);
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) g.add('stainless', hexBolt(0.016).rotateX(-Math.PI / 2).translate(x + sx * 0.28, 0.03, z - 0.02 + sz * 0.11), {}); for (const y of [0.98, 1.52]) g.add('stainless', hexBolt(0.0135).translate(x + sx * 0.26, y, z + 0.1), {}); }
  // Drive: up out of the box, over in a guard, and down to the leaf's rack.
  g.add('stainless', rod(0.032, 0.86, 14).translate(x, 1.6, z - 0.02), {});
  g.add('tealGrey', box(0.2, 0.18, 0.2, 0.02).translate(x, 2.5, z - 0.02), coat);
  g.add('stainless', lineOf([[x, 2.5, z - 0.1], [x - 0.03, 2.5, z - 0.6], [x - 0.06, 2.5, 1.78]], 0.026, 12), {});
  g.add('tealGrey', box(0.24, 0.2, 0.22, 0.02).translate(x - 0.06, 2.5, 1.84), coat);
  g.decal({ kind: 'plate', title: 'TOP HATCH', lines: ['14 TURNS TO OPEN', 'TANK MUST BE DRY'], w: 0.3, h: 0.14 }, x, 0.72, z + 0.048);
  p.mergeAt(g, facing(0, GANGWAY.angle, HIGH_SHELF));

  const y = TOP_HATCH.floor + TOP_HATCH.height + 0.62, q = new Part();
  q.add('castDark', box(0.98, 0.1, 0.06, 0.012).translate(0, 0.17, 0.03), coat);
  for (const s of [-1, 1]) q.add('castDark', cutPlate([[0, 0.12], [0, 0.22], [0.12, 0.22], [0.34, 0.12], [0.34, 0.06]], 0.02, { back: true, c: 0.004 }).rotateY(-Math.PI / 2).translate(s * 0.42 + 0.01, 0, 0), {});
  const lamp = new Part(); // tilted down at the walkway
  lamp.add('castDark', box(0.96, 0.27, 0.1, 0.03).translate(0, 0, -0.05), coat);
  for (let i = -4; i <= 4; i++) lamp.add('castDark', box(0.014, 0.24, 0.07, 0.003).translate(i * 0.1, 0, -0.12), {});
  lamp.lens(box(0.84, 0.17, 0.05, 0.016).translate(0, 0, 0.012), 0xffa23e, 3.4);
  for (let i = -3; i <= 3; i++) lamp.add('stainless', lineOf([[i * 0.13, -0.12, 0], [i * 0.13, -0.09, 0.07], [i * 0.13, 0.09, 0.07], [i * 0.13, 0.12, 0]], 0.0065, 6), {});
  for (const h of [-0.045, 0.045]) lamp.add('stainless', lineOf([[-0.47, h, 0.01], [-0.42, h, 0.073], [0.42, h, 0.073], [0.47, h, 0.01]], 0.0055, 6), {});
  q.merge(lamp, 0, 0.04, 0.3, 0, 0.62);
  q.add('rubber', lineOf([[0.38, 0.17, 0.05], [0.5, 0.3, 0.05], [0.52, 0.8, 0.03]], 0.013), {});
  pool(p, 0xff9a3c, 0.16, 2.8, 2.0, R, TOP_HATCH.angle, y + 0.25);
  p.mergeAt(q, facing(R, TOP_HATCH.angle, y - 0.02));
}
