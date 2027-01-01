// What a quench channel needs below its water: jets to keep it stirred, wells to take its temperature, sealed lamps to see the baskets by.
// One job to a bay, between two posts. Each is a Part standing on the wall's foot, facing out along +z, no deeper than the posts.
import { Part, pick, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { handwheel } from '../kit/pipes';
import { box, rod, tube, turn, type V3 } from '../kit/shape';
import { channel, type Rib } from './layout';

const { PI, atan2, hypot } = Math;
type Kind = 'lamp' | 'riser' | 'jets' | 'wells' | 'drain';
/** Which bay does what, by its number along the channel from the feed. Two alike never face or follow each other; some stay bare. */
const LEFT: (Kind | null)[] = [null, 'jets', 'lamp', 'riser', 'wells', 'lamp', 'jets', 'riser', 'lamp', 'wells', null, 'lamp', null, null], RIGHT: (Kind | null)[] = [null, 'riser', 'wells', 'lamp', 'jets', 'riser', 'lamp', 'wells', 'jets', 'lamp', 'riser', null, null, null];

/** A ring clip: a saddle over a pipe of radius `r` standing `z` off the wall. */
function clip(q: Part, x: number, y: number, z: number, r: number, across: boolean) {
  const s = new Part(); s.add('steel', box(r * 2 + 0.09, 0.05, z - r + 0.004, 0.004).translate(0, 0, (z - r) / 2), { shade: 0.6, wear: 1.3 });
  s.add('steel', tube([[-r - 0.008, 0, z - r], [-r - 0.008, 0, z], [-r * 0.7, 0, z + r * 0.76], [0, 0, z + r + 0.007], [r * 0.7, 0, z + r * 0.76], [r + 0.008, 0, z], [r + 0.008, 0, z - r]], 0.012, 6), { shade: 0.75, wear: 1.3 });
  for (const e of [-1, 1]) s.add('steel', hexBolt(0.011).translate(e * (r + 0.028), 0, z - r), { shade: 0.8 });
  q.merge(s, x, y, 0, 0, 0, across ? PI / 2 : 0);
}
const collar = (q: Part, m: Paint, x: number, y: number, z: number, r: number, across = false) => { const g = new Part(); for (const y of [-0.026, 0.004]) g.add(m, turn([[r, y], [r + 0.045, y], [r + 0.045, y + 0.022], [r, y + 0.022]], 20), { shade: 0.8, wear: 1.2 }); for (let i = 0; i < 6; i++) g.add('steel', hexBolt(0.01).rotateX(-PI / 2).translate((r + 0.028) * Math.cos(i * 1.047), 0.026, (r + 0.028) * Math.sin(i * 1.047)), { shade: 0.7 }); q.merge(g, x, y, z, 0, 0, across ? PI / 2 : 0); };

function kit(kind: Kind, w: number, top: number, seed: number, bend: (x: number) => number) {
  const q = new Part(), half = w / 2;
  if (kind === 'lamp') {
    const y = top - 0.72;
    for (const s of [-1, 1]) q.add('castDark', box(0.05, 0.3, 0.2, 0.01).translate(s * 0.46, y + 0.06, 0.1), { shade: 1, wear: 1.3 });
    q.add('hullBlack', box(1.24, 0.15, 0.17, 0.03).rotateX(0.5).translate(0, y, 0.17), { shade: 1.2, wear: 1.3 });
    q.lens(box(1.06, 0.06, 0.12, 0.02).rotateX(0.5).translate(0, y - 0.065, 0.205), 0xe6f1ff, 2);
    for (let i = 0; i < 5; i++) q.add('steelDark', tube([[-0.44 + i * 0.22, y + 0.03, 0.25], [-0.44 + i * 0.22, y - 0.09, 0.28], [-0.44 + i * 0.22, y - 0.13, 0.17]], 0.007, 6), { shade: 1 });
    q.add('steelDark', tube([[0.7, top + 0.3, 0.045], [0.7, y + 0.1, 0.045], [0.6, y + 0.02, 0.1]], 0.018, 8), { shade: 1.1 }); clip(q, 0.7, y + 0.42, 0.045, 0.018, false);
    for (const [k, a, h] of [[0.2, 1.7, 1.5], [0.13, 2.7, 2.4]] as const) q.wash(0xdcebff, k, a, h, 0, y - 0.15 - h * 0.3, 0.06, 0, 0, bend);
  } else if (kind === 'riser') {
    // Cold comes down, turns at the foot and leaves through the post for the next bay.
    const x = pick(-0.7, 0.4, seed), z = 0.15, r = 0.075; q.add('stainless', tube([[x, top + 0.5, z], [x, 1.0, z], [x, 0.78, z], [x + 0.06, 0.66, z], [x + 0.2, 0.62, z], [half, 0.62, z]], r, 14), { shade: 0.42, wear: 1.1, frost: 0.2 });
    collar(q, 'steel', x, top - 0.25, z, r); collar(q, 'steel', x, 1.12, z, r); collar(q, 'steel', half - 0.3, 0.62, z, r, true); clip(q, x, top - 0.02, z, r, false); clip(q, half - 0.55, 0.62, z, r, true);
    q.add('castDark', turn([[0, 0], [0.105, 0], [0.13, 0.06], [0.13, 0.2], [0.105, 0.26], [0, 0.26]], 20).translate(x, 1.36, z), { shade: 1.1, wear: 1.2 }); q.add('castDark', rod(0.055, 0.1, 14).rotateX(PI / 2).translate(x, 1.49, z + 0.1), { shade: 1 }); q.add('brass', rod(0.014, 0.1, 8).rotateX(PI / 2).translate(x, 1.49, z + 0.18));
    q.merge(handwheel(0.12, 'red'), x, 1.49, z + 0.27);
    q.add('steelDark', tube([[x + 0.35, top + 0.5, 0.05], [x + 0.35, 1.7, 0.05], [x + 0.35, 1.62, 0.08], [x + 0.2, 1.56, 0.12], [x + 0.1, 1.55, z]], 0.02, 8), { shade: 1.1 }); clip(q, x + 0.35, top - 0.3, 0.05, 0.02, false);
  } else if (kind === 'jets') {
    // A header with a row of jets set down and out, to keep the water moving past the castings.
    const y = 1.2, z = 0.14; q.add('stainless', rod(0.06, w, 14).rotateZ(PI / 2).translate(half, y, z), { shade: 0.38, wear: 1.2, frost: 0.12 });
    for (let i = 0; i < 7; i++) { const x = -half + ((i + 0.5) * w) / 7; q.add('brass', turn([[0, 0], [0.026, 0], [0.026, 0.05], [0.018, 0.06], [0.013, 0.11], [0, 0.11]], 12).rotateX(2.2).translate(x, y - 0.03, z + 0.045), { shade: 0.6, wear: 1.3 }); if (i % 3 === 0) q.decal({ kind: 'leak', w: 0.23, h: 0.7, seed: 2, strength: 0.73 }, x + 0.02, y - 0.5, 0.02); }
    for (const s of [-1, 1]) clip(q, s * half * 0.56, y, z, 0.06, true); collar(q, 'steel', -0.1, y, z, 0.06, true);
    q.add('steelDark', tube([[0.3, top + 0.5, 0.05], [0.3, y + 0.24, 0.05], [0.3, y + 0.12, 0.09], [0.3, y + 0.04, z]], 0.03, 10), { shade: 1.2 }); clip(q, 0.3, top - 0.35, 0.05, 0.03, false);
  } else if (kind === 'wells') {
    const x = pick(-0.4, 0.2, seed), y = 1.62; q.add('castGrey', box(0.44, 0.58, 0.17, 0.02).translate(x, y, 0.1), { shade: 0.5, wear: 1.3 }); q.add('castGrey', box(0.4, 0.54, 0.03, 0.012).translate(x, y, 0.195), { shade: 0.58, wear: 1.5 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) q.add('steel', hexBolt(0.014).translate(x + s * 0.17, y + t * 0.235, 0.21), { shade: 0.8 });
    for (const [i, u] of [-0.13, 0.02, 0.14].entries()) { q.add('brass', rod(0.028, 0.045, 6).translate(x + u, y + 0.29, 0.1), { shade: 0.7 }); q.add('steelDark', tube([[x + u, y + 0.3, 0.1], [x + u, y + 0.44, 0.06], [x + u, top + 0.5, 0.045]], 0.019, 8), { shade: 1.1 }); if (i < 2) clip(q, x + u, top - 0.1, 0.045, 0.019, false); }
    // Two armoured leads run to sheathed probes let down into the water that was.
    for (const [i, u] of [0.65, 1.0].entries()) { const lead: V3[] = [[x + 0.1 - 0.16 * i, y - 0.29, 0.1], [x + 0.12 - 0.16 * i, y - 0.42 - 0.08 * i, 0.1], [x + u - 0.2, y - 0.46 - 0.08 * i, 0.08], [x + u, y - 0.36, 0.09], [x + u, y - 0.2, 0.11]]; q.add('rubber', tube(lead, 0.013, 8), { shade: 1.5 }); q.add('brass', rod(0.026, 0.07, 6).translate(x + u, y - 0.22, 0.11), { shade: 0.8 }); q.add('steel', rod(0.012, 0.5, 10).translate(x + u, y - 0.75, 0.11), { shade: 0.8 }); q.add('steel', box(0.1, 0.05, 0.11, 0.005).translate(x + u, y - 0.3, 0.055), { shade: 0.6 }); q.add('steel', box(0.07, 0.04, 0.11, 0.005).translate(x + u, y - 0.6, 0.055), { shade: 0.6 }); }
    q.decal({ kind: 'leak', w: 0.3, h: 0.92, seed: 1, strength: 0.73 }, x, y - 0.72, 0.02);
  }
  return q;
}
export function quenchServices(shell: Part, posts: number[], waterline: number) {
  for (const side of ['left', 'right'] as const) {
    const s = side === 'left' ? 1 : -1, jobs = side === 'left' ? LEFT : RIGHT;
    const on = (z: number) => { const i = Math.max(1, channel.findIndex((r) => r.left[1] >= z)), a: Rib = channel[i - 1]!, r: Rib = channel[i]!, f = (z - a.left[1]) / (r.left[1] - a.left[1]); return { x: a[side][0] + (r[side][0] - a[side][0]) * f, y: a.y + (r.y - a.y) * f }; };
    for (let k = 1; k < posts.length; k++) {
      const kind = jobs[k]; if (!kind) continue;
      const z0 = posts[k - 1]! + 0.2, z1 = posts[k]! - 0.2, z = (z0 + z1) / 2, a = on(z0), c = on(z1), m = on(z);
      if (Math.abs(a.y - c.y) > 0.05) continue;
      // The chord's place, nudged out where the wall bows into the channel.
      const w = hypot(c.x - a.x, z1 - z0) - 0.1, bow = Math.max(0, s * (m.x - (a.x + c.x) / 2));
      const x = (a.x + c.x) / 2 + s * (bow + 0.012), yaw = atan2(s * (z1 - z0), -s * (c.x - a.x)), sin = Math.sin(yaw), cos = Math.cos(yaw);
      // The wall is flat from rib to rib, so its face wanders behind the chord by a few centimetres.
      const bend = (u: number) => { const v = z - u * sin; return (on(v).x - x) * sin + (v - z) * cos; };
      shell.merge(kit(kind, w, waterline - m.y, k * 7 + s, bend), x, m.y, z, yaw);
    }
  }
}
