// What people left in the Tower Hall when the power went: harvest carts still loaded, crates, a washdown hose on its reel.
// All of it stands against the drum or the hull, out of the lanes both fights run through.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { GardenPlanter } from '../shared/garden-planter';
import { kindOf, type LivingKind } from '../../render/foliage-living/species';
import { drumFrame, seamS } from './tower-drum';
import { drift } from '../kit/drift';
import { fringe } from '../kit/ice';
import { Part, hash, pick, type Coat } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { HALL, HALL_FLOOR } from './tower-layout';

const TAU = Math.PI * 2, FROST = 0.32;

/** A swivel castor whose stem ends at y 0.16. */
function castor(p: Part, x: number, z: number, turned: number) {
  const c = new Part();
  for (const s of [-1, 1]) c.add('galv', box(0.006, 0.1, 0.07, 0.002).translate(s * 0.024, 0.095, 0.012), { frost: FROST });
  c.add('galv', box(0.09, 0.008, 0.09, 0.003).translate(0, 0.148, 0), {}).add('stainless', rod(0.012, 0.02, 8).translate(0, 0.142, 0), {});
  c.add('rubber', turn([[0, -0.018], [0.05, -0.018], [0.056, -0.012], [0.056, 0.012], [0.05, 0.018], [0, 0.018]], 16).rotateZ(Math.PI / 2).translate(0, 0.057, 0.024), { frost: 0.2 });
  p.merge(c, x, 0, z, turned);
}
/** A bar between two points in the cart's own space. */
const bar = (a: V3, c: V3, r = 0.016) => tube([a, c], r, 8);

/** A harvest cart, handle toward +x: three trays on a tube frame. `load` plants what is on it. */
function harvestCart(seed: number, load: (x: number, y: number, z: number, k: number) => void): Part {
  const p = new Part(), w = 1.5, d = 0.62, coat: Coat = { frost: FROST, slide: true };
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) {
    p.add('aluminium', bar([x, 0.15, z], [x, 1.42, z], 0.019), coat);
    castor(p, x * 0.93, z * 0.9, pick(-1.2, 1.2, seed, x, z));
  }
  for (const x of [-w / 2, w / 2]) for (const y of [0.24, 1.4]) p.add('aluminium', bar([x, y, -d / 2], [x, y, d / 2]), coat);
  p.add('aluminium', tube([[w / 2, 1.0, -d / 2], [w / 2 + 0.16, 1.05, -d / 2], [w / 2 + 0.19, 1.05, 0], [w / 2 + 0.16, 1.05, d / 2], [w / 2, 1.0, d / 2]], 0.015, 8), coat);
  for (let k = 0; k < 3; k++) {
    const y = 0.3 + k * 0.45;
    p.add('white', box(w - 0.05, 0.02, d - 0.04, 0.006).translate(0, y, 0), { ...coat, shade: 0.95 });
    for (const s of [-1, 1]) {
      p.add('white', box(w - 0.05, 0.11, 0.016, 0.006).translate(0, y + 0.045, s * (d / 2 - 0.025)), { ...coat, frost: 0.45 });
      p.add('white', box(0.016, 0.11, d - 0.06, 0.006).translate(s * (w / 2 - 0.032), y + 0.045, 0), coat);
    }
    p.add('black', box(w - 0.09, 0.012, d - 0.09, 0.002).translate(0, y + 0.07, 0), {});
    fringe(p, [-w / 2 + 0.1, y - 0.01, d / 2 - 0.02], [w / 2 - 0.2, y - 0.01, d / 2 - 0.02], { max: 0.16, density: 8, seed: seed + k, cover: 0.55 });
    for (let i = 0; i < 9; i++) if (hash(seed, k, i) > (k === 2 ? 0.1 : 0.28)) load(-w / 2 + 0.17 + (i % 5) * 0.29 + (i > 4 ? 0.14 : 0), y + 0.075, i > 4 ? 0.14 : -0.14, k * 9 + i);
  }
  return p;
}

/** A nesting crate, ribbed, about 0.6 by 0.4. */
function crate(paint: 'sageDark' | 'tealGrey' | 'whiteCool', w = 0.62, h = 0.32, d = 0.42): Part {
  const p = new Part(), coat: Coat = { frost: FROST, slide: true };
  for (const s of [-1, 1]) {
    p.add(paint, box(w, h, 0.014, 0.005).translate(0, h / 2, s * d / 2), coat).add(paint, box(0.014, h, d, 0.005).translate(s * w / 2, h / 2, 0), coat);
    for (let i = 0; i < 4; i++) p.add(paint, box(0.02, h * 0.72, 0.012, 0.003).translate((i - 1.5) * w / 4.4, h * 0.42, s * (d / 2 + 0.011)), coat);
    p.add('black', box(0.004, 0.045, 0.13, 0.002).translate(s * (w / 2 + 0.0085), h * 0.76, 0), {});
    p.add(paint, box(w + 0.05, 0.03, 0.03, 0.007).translate(0, h - 0.012, s * (d / 2 + 0.006)), { ...coat, frost: 0.55 }).add(paint, box(0.03, 0.03, d + 0.05, 0.007).translate(s * (w / 2 + 0.006), h - 0.012, 0), { ...coat, frost: 0.55 });
  }
  p.add(paint, box(w, 0.014, d, 0.004).translate(0, 0.012, 0), {}).add('black', box(w - 0.03, 0.004, d - 0.03, 0.001).translate(0, 0.024, 0), {});
  return p;
}
/** A lidded bin on castors. */
function bin(seed: number): Part {
  const p = new Part(), w = 1.02, h = 0.62, d = 0.66, coat: Coat = { frost: FROST, slide: true, shade: pick(0.9, 1.06, seed) };
  p.add('aluminiumDark', box(w, h, d, 0.03).translate(0, 0.17 + h / 2, 0), coat);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.add('aluminiumDark', box(0.05, h * 0.78, 0.022, 0.008).translate((i - 1) * 0.32, 0.17 + h / 2, s * (d / 2 + 0.008)), coat);
  p.add('castPale', box(w + 0.06, 0.05, d + 0.06, 0.016).translate(0, 0.17 + h + 0.02, 0), { ...coat, frost: 0.6 });
  for (const s of [-0.3, 0.3]) p.add('stainless', box(0.09, 0.12, 0.018, 0.005).translate(s, 0.17 + h - 0.045, d / 2 + 0.03), coat);
  for (const x of [-1, 1]) for (const z of [-1, 1]) castor(p, x * 0.41, z * 0.25, pick(-1, 1, seed, x, z));
  fringe(p, [-w / 2, 0.17 + h, d / 2 + 0.03], [w / 2, 0.17 + h, d / 2 + 0.03], { max: 0.2, density: 9, seed, cover: 0.6 });
  return p;
}
/** The washdown hose, wound on a stand. */
function hoseReel(seed: number): Part {
  const p = new Part(), y = 0.62, coat: Coat = { frost: FROST, slide: true };
  for (const s of [-1, 1]) {
    p.add('aluminium', tube([[s * 0.34, 0.03, -0.32], [s * 0.34, y, 0], [s * 0.34, 0.03, 0.32]], 0.019, 8), coat);
    p.add('aluminium', bar([s * 0.34, 0.03, -0.34], [s * 0.34, 0.03, 0.34], 0.019), coat);
    p.add('stainless', tube(Array.from({ length: 29 }, (_, i): V3 => [s * 0.25, y + 0.42 * Math.sin(i / 28 * TAU), 0.42 * Math.cos(i / 28 * TAU)]), 0.012, 6), { frost: 0.45 });
    for (let k = 0; k < 4; k++) p.add('stainless', bar([s * 0.25, y, 0], [s * 0.25, y + 0.42 * Math.sin(k * TAU / 4 + 0.4), 0.42 * Math.cos(k * TAU / 4 + 0.4)], 0.009), coat);
  }
  for (const z of [-0.33, 0.33]) p.add('aluminium', bar([-0.34, 0.03, z], [0.34, 0.03, z], 0.019), coat);
  p.add('steelDark', rod(0.09, 0.72, 14).rotateZ(Math.PI / 2).translate(0.36, y, 0), coat);
  // Eight turns across and three deep: one continuous hose, its tail let down to the floor.
  const line: V3[] = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i <= 8 * 12; i++) { const a = i / 12 * TAU, q = i / 96, x = (k % 2 ? 0.5 - q : q - 0.5) * 0.44, r = 0.2 + k * 0.052; line.push([x, y + r * Math.sin(a), r * Math.cos(a)]); }
  line.push([0.2, 0.4, 0.36], [0.24, 0.12, 0.44], [0.2, 0.03, 0.62], [-0.05, 0.03, 0.78], [-0.3, 0.03, 0.72], [-0.36, 0.03, 0.55]);
  p.add('teal', tube(line, 0.025, 7), { frost: 0.22 });
  p.add('railYellow', turn([[0, 0], [0.03, 0], [0.034, 0.02], [0.02, 0.14], [0.026, 0.17], [0, 0.17]], 12).rotateX(-Math.PI / 2).translate(-0.36, 0.035, 0.52), { frost: 0.3 });
  return p;
}

export function dressTowerHall(b: LevelBuilder, garden: GardenPlanter) {
  const p = new Part();
  /** Against the drum: `k` is a hem, `off` metres from the foil; props face the room. */
  const atDrum = (part: Part, k: number, off: number, half: V3, turned = 0) => {
    const f = drumFrame(seamS(k)), n = f.n.clone().normalize(), yaw = Math.atan2(n.x, n.z) + turned, at = f.p.clone().addScaledVector(n, 0.36 + off).setY(HALL_FLOOR);
    p.merge(part, at.x, at.y, at.z, yaw);
    b.physics.addStaticBox(new THREE.Vector3(at.x, at.y + half[1], at.z), new THREE.Vector3(...half), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
    return new THREE.Matrix4().makeRotationY(yaw).setPosition(at.x, at.y, at.z);
  };
  const cart = (k: number, seed: number, turned: number, crops: LivingKind[]) => {
    const heads: [THREE.Vector3, number][] = [];
    const m = atDrum(harvestCart(seed, (x, y, z, i) => heads.push([new THREE.Vector3(x, y, z), i])), k, 0.62, [0.86, 0.72, 0.34], turned);
    for (const [at, i] of heads) {
      const kind = crops[Math.floor(i / 9) % crops.length]!, tall = pick(0.22, 0.31, seed, i, 5);
      at.applyMatrix4(m); garden.add(kind, at.toArray() as V3, { scale: tall / kindOf(kind).height, tilt: 0.12 });
    }
  };
  atDrum(bin(1), 13.4, 0.6, [0.54, 0.42, 0.36], 0.06);
  cart(11.6, 3, -0.05, ['lettuce', 'romaine', 'lettuce']);
  for (const [k, off, y, turned, paint] of [[10.15, 0.45, 0, 0.1, 'tealGrey'], [10.17, 0.45, 0.312, -0.05, 'tealGrey'], [10.14, 0.47, 0.624, 0.16, 'whiteCool'], [9.62, 0.5, 0, -0.14, 'sageDark'], [9.63, 0.5, 0.312, 0.04, 'tealGrey']] as const) {
    const f = drumFrame(seamS(k)), n = f.n.clone().normalize(), at = f.p.clone().addScaledVector(n, 0.36 + off);
    p.merge(crate(paint), at.x, HALL_FLOOR + y, at.z, Math.atan2(n.x, n.z) + turned);
    if (!y) b.physics.addStaticBox(new THREE.Vector3(at.x, HALL_FLOOR + 0.31, at.z), new THREE.Vector3(0.34, 0.31, 0.24), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(n.x, n.z) + turned));
  }
  atDrum(hoseReel(5), 8.5, 0.6, [0.4, 0.5, 0.4], 0.2);
  // West of the pipe the last crew parked one cart and walked away from another.
  cart(24.4, 8, 0.04, ['lettuce', 'lettuce', 'kale']);
  cart(26.1, 9, -0.22, ['romaine', 'lettuce', 'lettuce']);
  atDrum(bin(6), 28.2, 0.62, [0.54, 0.42, 0.36], -0.08);

  // Loose frost banks at the foot of the hull all round, and along the drum.
  const inside = (i: number) => { const [ax, az] = HALL[i]!, [cx, cz] = HALL[(i + 1) % HALL.length]!, l = Math.hypot(cx - ax, cz - az); return { ax, az, ux: (cx - ax) / l, uz: (cz - az) / l, l }; };
  const middle: [number, number] = [100, -112];
  for (let i = 0; i < HALL.length; i++) {
    const { ax, az, ux, uz, l } = inside(i); if (l < 0.5) continue;
    const side = -uz * (middle[0] - ax) + ux * (middle[1] - az) > 0 ? 1 : -1, n: V3 = [-uz * side, 0, ux * side], off = l < 4 ? 0.4 : 0.12, m = Math.max(2, Math.ceil(l / 0.5));
    drift(p, Array.from({ length: m + 1 }, (_, k): V3 => [ax + ux * l * k / m + n[0] * off, HALL_FLOOR + 0.002, az + uz * l * k / m + n[2] * off]), () => n, { reach: 0.95, height: 0.1, seed: 60 + i });
  }
  p.place(b, [0, 0, 0]);
}
