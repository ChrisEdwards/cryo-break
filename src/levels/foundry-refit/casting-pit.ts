// Down in the pit round the mould table: the ring gear that turns it, and the plate wall across from it with its tide mark, rungs and drain.
import type { V3 } from '../../game/level';
import { hash, Part } from '../kit/paint';
import { foundryLamp } from '../kit/foundry-fittings';
import { hexBolt, stud } from '../kit/panels';
import { box, extrude, Faces, turn, tube, type V2 } from '../kit/shape';
import * as L from './layout';

const { PI, cos, sin, hypot, atan2, min, max } = Math, X = -52, Z = -30;

/** Cast teeth hanging under the table's orange race, three to the metre, greased black in the roots and bright on the faces. */
export function ringGear(p: Part) {
  const n = 150, from = -20, to = 200;
  const tooth: V2[] = [[-0.115, 0], [-0.1, -0.12], [-0.055, -0.27], [0.055, -0.27], [0.1, -0.12], [0.115, 0]];
  for (let i = 0; i < n; i++) {
    const a = ((from + ((to - from) * i) / n) * PI) / 180;
    p.add('steelDark', extrude([...tooth].reverse(), 0.2).translate(0, -0.29, 9.34).rotateY(PI / 2 - a).translate(X, 0, Z), { shade: Math.round(8 + 3 * hash(i)) / 10, wear: 0.8 });
  }
  p.add('hullBlack', turn([[9.33, -0.62], [9.4, -0.6], [9.4, -0.57], [9.33, -0.56]], 96).translate(X, 0, Z), { shade: 1.6, wear: 1.2 });
  // Bosses for the race's bolts.
  for (let i = 0; i < 48; i++) p.add('steelDark', hexBolt(0.03).translate(0, -0.2, 9.392).rotateY(PI / 2 - ((from + 4.6 * i) * PI) / 180).translate(X, 0, Z), { shade: 0.9, wear: 1.4 });
  // Sight-feed oilers, one to each pair of brass lines.
  for (const a of [28, 70, 112, 141]) { const q = new Part(); q.add('brass', turn([[0, 0], [0.03, 0], [0.03, 0.04], [0.06, 0.06], [0.066, 0.18], [0.058, 0.2], [0.05, 0.27], [0.02, 0.3], [0.02, 0.34], [0, 0.35]], 18).translate(0, -2.2, 0), { shade: 0.75, wear: 1.2 }); q.add('brass', tube([[0, -2.2, 0], [0, -2.36, 0]], 0.02, 8)); q.add('brass', tube([[0, -1.9, 0], [0, -1.2, 0.0], [0, -0.7, -0.04], [0, -0.6, -0.05]], 0.012, 6), { shade: 0.7 }); p.merge(q, ...L.feet(L.wheel(a, 9.47)), PI / 2 - (a * PI) / 180); }
}

/** The pit's outer wall: rolled plate, one to a rib space, stained to the height the water stood. */
export function pitWall(p: Part) {
  const R = 13.47, spots = L.pit.map(({ right: [x, z], y }) => { const k = R / 13.5; return { x: X + (x - X) * k, z: Z + (z - Z) * k, y }; });
  const TIDE = -1.45, face = new Faces();
  let run = 0;
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!, c = spots[i]!, w = hypot(c.x - a.x, c.z - a.z), at = (s: { x: number; z: number }, y: number): V3 => [s.x, y, s.z];
    const lot = 0.84 + 0.34 * hash(Math.floor(i / 3), 8);
    // Bands from the coping down: each corner is as dark as the wall is there, silted brown below the tide line.
    const cuts = [-0.02, -0.5, -1.0, TIDE + 0.12, TIDE, TIDE - 0.1, -2.1, -3.04], tone = (y: number) => lot * (y > TIDE ? 0.72 + 0.28 * min(1, -y / 1.2) : y > TIDE - 0.05 ? 1.7 : 0.5 + 0.3 * min(1, (y + 3.04) / 1.5));
    for (let k = 1; k < cuts.length; k++) {
      const hi = cuts[k - 1]!, lo = cuts[k]!, la = max(lo, a.y - 0.04), lc = max(lo, c.y - 0.04); if (la >= hi && lc >= hi) continue;
      const ya = min(hi, la), yc = min(hi, lc);
      if (hi - ya < 1e-3 && hi - yc < 1e-3) continue;
      if (hi - yc < 1e-3) { face.flat(at(a, ya), at(c, hi - 0.002), at(c, hi), at(a, hi), [[run, ya], [run + w, hi], [run + w, hi], [run, hi]], [tone(ya), tone(hi), tone(hi), tone(hi)]); continue; }
      face.flat(at(a, ya), at(c, yc), at(c, hi), at(a, hi), [[run, ya], [run + w, yc], [run + w, hi], [run, hi]], [tone(ya), tone(yc), tone(hi), tone(hi)]);
    }
    run += w;
    const yaw = -atan2(c.z - a.z, c.x - a.x), q = new Part(), low = max(a.y, c.y);
    // A lapped joint at every third rib, rivets down both sides, and a bar along the top and at knee height.
    if (i % 3 === 0 && a.y < -0.5) {
      q.add('hullBlack', box(0.16, -a.y - 0.1, 0.014, 0.003).translate(0, a.y / 2, 0.008), { shade: 1.5, wear: 1.5 });
      for (const s of [-1, 1]) for (let y = -0.22; y > a.y + 0.2; y -= 0.17) q.add('steel', stud(0.017).translate(s * 0.055, y, 0.015), { shade: 0.62, wear: 1.3 });
      if (i % 2) p.decal({ kind: i % 4 === 1 ? 'rust' : 'leak', w: 1.0, h: 1.7, seed: i, strength: 0.75 }, a.x + (c.x - a.x) * 0.5 + 0.012 * sin(yaw), -1.05, a.z + (c.z - a.z) * 0.5 + 0.012 * cos(yaw), yaw);
    }
    // Rungs let into the plate: a way out for whoever is under the table.
    if (i % 9 === 4 && low < -2.6) for (let k = 0; k < 7; k++) { const y = -0.42 - k * 0.38; q.add('railSteel', tube([[w / 2 - 0.2, y, 0], [w / 2 - 0.2, y, 0.13], [w / 2 - 0.17, y - 0.015, 0.15], [w / 2 + 0.17, y - 0.015, 0.15], [w / 2 + 0.2, y, 0.13], [w / 2 + 0.2, y, 0]], 0.016, 8), { shade: 0.6, wear: 1.7 }); for (const s of [-1, 1]) q.add('steelDark', box(0.08, 0.09, 0.012, 0.003).translate(w / 2 + s * 0.2, y, 0.007), { shade: 1 }); }
    // A coping angle with two armoured cables clipped under it, and a guarded lamp to every third plate where the pit is deep.
    if (low < -0.6) {
      const e = 0.004; q.add('steelDark', box(w + e, 0.1, 0.016, 0.003).translate(w / 2, -0.07, 0.018), { shade: 1.1, wear: 1.5 });
      for (const [y, r] of [[-0.19, 0.024], [-0.25, 0.018]]) q.add('rubber', tube([[-0.01, y!, 0.05], [w / 2, y! - 0.012, 0.052], [w + 0.01, y!, 0.05]], r!, 8), { shade: 1.5 });
      q.add('steel', box(0.045, 0.17, 0.02, 0.004).translate(0.06, -0.22, 0.078), { shade: 0.6, wear: 1.3 });
      if (i % 9 === 1) { q.add('castDark', box(0.3, 0.26, 0.13, 0.02).translate(w / 2, -0.24, 0.075), { shade: 1.2, wear: 1.4 }); for (const s of [-1, 1]) for (const t of [-1, 1]) q.add('steel', hexBolt(0.012).translate(w / 2 + s * 0.115, -0.24 + t * 0.095, 0.142), { shade: 0.8 }); }
      if (i % 9 === 7 && low < -2.2) {
        q.merge(foundryLamp(0xffe0b4), w / 2, -0.62, 0.01, 0, 0, PI / 2); q.add('steelDark', tube([[w / 2, -0.25, 0.05], [w / 2, -0.5, 0.05]], 0.014, 7));
        for (const [k, W, H] of [[0.09, 1.3, 1.3], [0.08, 2.8, 2.3], [0.07, 4.2, 3.2]] as const) q.wash(0xffdcae, k, W, H, w / 2, -0.75 - H * 0.22, 0.09); for (const [k, W, D] of [[0.06, 2.4, 1.9], [0.06, 4.4, 3]] as const) q.wash(0xffdcae, k, W, D, w / 2, (a.y + c.y) / 2 + 0.03, 1.2, 0, -PI / 2);
      }
    }
    p.merge(q, a.x, 0, a.z, yaw);
    // Slot drain along its foot.
    const inward = (s: { x: number; z: number }, d: number, y: number): V3 => { const l = hypot(s.x - X, s.z - Z); return [s.x + ((X - s.x) / l) * d, y, s.z + ((Z - s.z) / l) * d]; }, g = new Faces();
    g.flat(inward(a, 0.42, a.y + 0.012), inward(c, 0.42, c.y + 0.012), inward(c, 0.16, c.y + 0.012), inward(a, 0.16, a.y + 0.012), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    p.add('black', g.build(), { shade: 0.5 });
    for (const d of [0.16, 0.42]) p.add('railSteel', tube([inward(a, d, a.y + 0.014), inward(c, d, c.y + 0.014)], 0.013, 5), { shade: 0.5 });
    for (let k = 0, n = Math.round(w / 0.1); k < n; k++) { const f = (k + 0.5) / n, u = { x: a.x + (c.x - a.x) * f, z: a.z + (c.z - a.z) * f }, m = inward(u, 0.29, a.y + (c.y - a.y) * f + 0.018); p.add('steelDark', box(0.026, 0.012, 0.25, 0).rotateY(yaw).translate(...m), { shade: 0.75, wear: 0.8 }); }
  }
  p.add('castGrey', face.build(), { shade: 0.42, wear: 1.2 });
}
