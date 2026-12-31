// The glazed front of the repair hall's loft: steel windows, one pane starred, one boarded; and, behind the first three, the store the
// loft was used as, with a lamp still on over the bench.
import { hash, Part, pick, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { ball, box, rod, tube, turn, type V3 } from '../kit/shape';
import { bar, bench, casting } from './casting-stations';
import { reflector } from './dispatch-shift';
import * as L from './layout';

const { PI, sin, cos, atan2, hypot } = Math;
const SILL = -1.93, HEAD = 1.29, TRANSOM = 0.42, FLOOR = -2.14;

/** Bars for pane `i`, `w` wide, x along it from the left as seen from the lane, z toward the lane. */
export function glazing(i: number, w: number) {
  const q = new Part(), bars = (x: number, y: number, a: number, h: number) => { q.add('steelDark', box(a, h, 0.05, 0.004).translate(x, y, 0), { shade: 1.25, wear: 1.4 }); q.add('steelDark', box(a > h ? a : 0.016, a > h ? 0.016 : h, 0.09, 0.002).translate(x, y, 0), { shade: 1 }); };
  bars(w / 2, TRANSOM, w - 0.16, 0.045); bars(w / 2, SILL + 0.02, w - 0.16, 0.04); bars(w / 2, HEAD - 0.02, w - 0.16, 0.04);
  for (const k of [1, 2]) bars((w * k) / 3, (TRANSOM + HEAD) / 2, 0.036, HEAD - TRANSOM);
  if (i % 3 === 0) bars(i % 2 ? w * 0.25 : w * 0.75, (SILL + TRANSOM) / 2, 0.036, TRANSOM - SILL);
  // A hopper light over every other bay: a stay, a catch, and it was left on the latch.
  if (i % 2 === 1) { q.add('brass', tube([[w / 2 - 0.02, TRANSOM + 0.05, 0.04], [w / 2 + 0.03, TRANSOM + 0.11, 0.09], [w / 2 + 0.02, TRANSOM + 0.2, 0.07]], 0.009, 6), { shade: 0.7 }); q.add('brass', box(0.07, 0.03, 0.03, 0.006).translate(w / 2, TRANSOM + 0.05, 0.035), { shade: 0.7 }); }
  if (i === 1 || i === 9) {
    const x = w * 0.5, y = (TRANSOM + HEAD) / 2 + 0.08; // Starred: a chip, a dozen rays, two broken rings.
    for (let k = 0; k < 13; k++) { const a = (k / 13) * 2 * PI + 0.3 * hash(k, i), l = 0.12 + 0.24 * hash(k, i, 2), at = (r: number, d: number): V3 => [x + r * cos(a + d), y + 0.86 * r * sin(a + d), 0.006]; q.add('cream', tube([at(0.012, 0), at(l * 0.4, 0.06 * (hash(k, 3) - 0.5)), at(l, 0.14 * (hash(k, 4) - 0.5))], (t) => 0.0035 * (1 - 0.75 * t), 4), { shade: 0.75 }); if (k % 3) q.add('cream', tube([at(0.09 + 0.05 * hash(k, 6), 0), at(0.09 + 0.05 * hash(k + 1, 6), 0.42)], 0.0018, 4), { shade: 0.6 }); }
    q.add('cream', ball(0.012, 6).translate(x, y, 0.006), { shade: 0.9 });
  }
  if (i === 2 || i === 11) {
    const x = (w * 5) / 6, y = (TRANSOM + HEAD) / 2; // Boarded: ply, battens, a run of tape.
    q.add('storeTimber', box(w / 3 - 0.05, HEAD - TRANSOM - 0.06, 0.018, 0.002).translate(x, y, 0.008), { shade: 0.42, wear: 1.2 }); for (const s of [-1, 1]) q.add('storeTimber', box(w / 3 - 0.09, 0.07, 0.022, 0.003).translate(x, y + s * 0.26, 0.026), { shade: 0.6, wear: 1.3 });
    for (const s of [-1, 1]) for (const t of [-1, 0, 1]) q.add('steel', hexBolt(0.009).translate(x + t * (w / 6 - 0.09), y + s * 0.26, 0.038), { shade: 0.8 });
  }
  return q;
}
/** Racking: posts, four decks, and what nobody has fetched since. */
function rack(w: number, seed: number) {
  const q = new Part(), D = 0.6, H = 2.9;
  for (const x of [-w / 2, 0, w / 2]) for (const z of [0.04, D]) bar(q, 'dispatchSteel', x, H / 2, z, 0.055, H, 0.055, 1.1);
  for (const [k, y] of [0.18, 0.86, 1.54, 2.2].entries()) {
    bar(q, 'steelDark', 0, y, D / 2, w, 0.03, D, 1.1); for (const z of [0.02, D + 0.01]) bar(q, 'dispatchSteel', 0, y - 0.02, z, w, 0.075, 0.025, 1.25);
    let x = -w / 2 + 0.1; while (x < w / 2 - 0.3) {
      const pickd = hash(seed, k, Math.round(x * 50)), a = 0.26 + 0.2 * hash(k, seed, Math.round(x * 30)); if (x + a > w / 2 - 0.05) break;
      if (pickd < 0.5) { const h = 0.18 + 0.24 * hash(seed, k, Math.round(x * 70)), m: Paint = pickd < 0.2 ? 'storeTimber' : pickd < 0.38 ? 'warmGreyDark' : 'coldSageDeep'; q.add(m, box(a, h, 0.4, 0.008).translate(x + a / 2, y + 0.016 + h / 2, 0.33), { shade: 0.8, wear: 1.2 }); q.add('cream', box(0.09, 0.05, 0.003, 0).translate(x + a / 2, y + h * 0.6, 0.532), { shade: 0.7 }); if (m !== 'storeTimber') q.add('steelDark', box(a + 0.015, 0.03, 0.415, 0.006).translate(x + a / 2, y + 0.016 + h, 0.33), { shade: 1.2 }); }
      else if (pickd < 0.68) { q.add('rubber', turn([[0.07, 0], [0.17, 0], [0.18, 0.04], [0.18, 0.12], [0.17, 0.16], [0.07, 0.16]], 18).rotateX(PI / 2).translate(x + 0.18, y + 0.2, 0.25), { shade: 1.4 }); x += 0.08; }
      else if (pickd < 0.86) q.merge(casting(Math.floor(pickd * 100) % 5), x + a / 2, y + 0.016, 0.32, hash(k, x) * 5, 0, 0);
      else { q.add('foundryOrange', turn([[0, 0], [0.1, 0], [0.105, 0.02], [0.105, 0.26], [0.09, 0.29], [0.03, 0.3], [0.03, 0.33], [0, 0.33]], 18).translate(x + a / 2, y + 0.016, 0.33), { shade: 0.6, wear: 1.4 }); }
      x += a + 0.05 + 0.12 * hash(k, seed, x);
    }
  }
  return q;
}
/** The storeman's bench under his lamp, against the glass. */
function counter() {
  const q = new Part(); bench(q, 0, 2.1, 0.72, 0.86, 'storeTimber', 0.42);
  for (let i = 0; i < 6; i++) q.add('cream', rod(0.004, 0.17, 6).rotateZ(0.5 * (hash(i, 3) - 0.5)).rotateX(0.4 * (hash(i, 5) - 0.5)).translate(-0.7, 0.9, 0.4), { shade: i % 2 ? 0.8 : 0.5 }); q.add('castDark', turn([[0, 0], [0.045, 0], [0.045, 0.1], [0.04, 0.1], [0.04, 0.01], [0, 0.01]], 16).translate(-0.7, 0.86, 0.4), { shade: 1 });
  q.add('cream', box(0.34, 0.03, 0.25, 0.003).rotateY(0.2).translate(-0.25, 0.876, 0.42), { shade: 0.7 }); q.add('leather', box(0.36, 0.008, 0.27, 0.002).rotateY(0.2).translate(-0.25, 0.862, 0.42));
  q.merge(casting(0), 0.32, 0.86, 0.36, 0.6); q.merge(casting(3), 0.76, 0.86, 0.4, 0);
  q.add('steelDark', tube([[0.02, 0.86, 0.1], [0.02, 1.35, 0.1], [0.02, 1.62, 0.2], [0.02, 1.68, 0.4]], 0.014, 8), { shade: 1 }); q.add('castDark', turn([[0, 0], [0.1, 0], [0.1, 0.02], [0.03, 0.04], [0, 0.04]], 18).translate(0.02, 0.86, 0.1), { shade: 1 }); q.merge(reflector(0.19, 0.17), 0.02, 1.48, 0.42);
  q.wash(0xffd3a0, 0.5, 1.9, 0.95, 0.02, 0.885, 0.4, 0, -PI / 2); q.wash(0xffd3a0, 0.16, 3.6, 2.6, 0.02, 0.02, 0.9, 0, -PI / 2);
  return q;
}
/** Everything behind the glass, stood on the store's floor; none of it can be reached, so none of it is solid. */
export function storeBehind(p: Part) {
  for (let i = 0; i < 3; i++) {
    const [ax, az] = L.slot[i]!, [cx, cz] = L.slot[i + 1]!, dx = cx - ax, dz = cz - az, w = hypot(dx, dz), nx = -dz / w, nz = dx / w; // n points into the store
    const inward = nx > 0 ? 1 : -1, at = (d: number): V3 => [(ax + cx) / 2 + inward * nx * d, FLOOR, (az + cz) / 2 + inward * nz * d], face = atan2(-inward * nx, -inward * nz);
    p.merge(rack(2.9, i * 5 + 2), ...at(3.6), face);
    p.wash(0xffd9b0, pick(0.05, 0.08, i), 3.8, 3.4, ...((): V3 => { const [x, , z] = at(2.92); return [x, -0.7, z]; })(), face);
    if (i === 1) p.merge(counter(), ...at(1.25), face + PI);
  }
}
