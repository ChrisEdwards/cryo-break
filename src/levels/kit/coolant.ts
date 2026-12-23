// The cryo deck's coolant plumbing. White vacuum-jacketed mains, held off the wall on sprung brackets, with bellows to
// take up the shrinkage; and beside them thin gold transfer lines, joined by bayonets. The vacuum keeps the cold in, so
// the only places that ever frost are the joints and valve stems.
import * as THREE from 'three';
import { frames, turn, tube, box, rod, along as lay, type V2, type V3 } from './shape';
import { hash, type Part } from './paint';
import { Pipe, type Station } from './pipes';
import { hexBolt, screw } from './panels';

const push = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
/** A shape turned about y, centred on a station of the line and laid along it. */
const on = (g: THREE.BufferGeometry, s: Station, back = 0) => lay(g, push(s.at, s.dir, -back), push(s.at, s.dir, 1));

export interface GoldLineOptions {
  /** Where the bayonets go, in metres along. By default one every `every` metres of straight. */
  joints?: number[]; every?: number;
  /** Clips that hold it off a wall which lies this way, this far from its centre line. */
  wall?: { toward: V3; reach: number };
  clips?: number;
  /** 0..1: how hard its joints are frosted. */
  frost?: number;
  /** Never seen from nearer than six metres. */
  far?: boolean;
}
/** A thin satin-gold line. Keep it under 7 cm across: gold is plumbing here, never ornament. */
export function goldLine(p: Part, corners: V3[], r = 0.024, o: GoldLineOptions = {}): Pipe {
  const line = new Pipe(corners, r, 4), seg = o.far ? 6 : 12, frost = o.frost ?? 0.35, every = o.every ?? 2.6;
  p.add('gold', tube(line.points, r, seg, { swap: true, caps: true }), { slide: [hash(...corners[0]!) * 3, 0], fine: r });
  const joints = o.joints ?? line.straights(0.9).flatMap(([a, c]) => { const n = Math.max(1, Math.floor((c - a) / every)); return Array.from({ length: n }, (_, i) => a + (c - a) * (i + 0.5) / n); });
  for (const s of joints) bayonet(p, line.station(s), r, frost, o.far);
  for (const [a, c] of line.straights(0.4)) {
    const n = Math.max(1, Math.round((c - a) / (o.clips ?? 1.1)));
    for (let i = 0; i < n; i++) {
      const s = a + (c - a) * (i + 0.5) / n + (n % 2 && joints.length ? 0.24 : 0); if (s > c - 0.05 || joints.some((j) => Math.abs(j - s) < 0.16)) continue;
      const at = line.station(s);
      p.add('goldDull', on(turn([[r * 1.02, -0.018], [r * 1.28, -0.014], [r * 1.28, 0.014], [r * 1.02, 0.018]], o.far ? 8 : 16), at), {});
      if (o.wall && !o.far) {
        p.add('stainless', lay(rod(0.007, o.wall.reach, 8), push(at.at, o.wall.toward, r), push(at.at, o.wall.toward, 1)), {});
        p.add('stainless', lay(turn([[0.022, -0.006], [0.022, 0], [0, 0]], 12), push(at.at, o.wall.toward, o.wall.reach), at.at), {});
      }
    }
  }
  return line;
}
/** Two gold nuts on a short white sleeve: the one place a transfer line comes apart, and the one place it frosts. */
export function bayonet(p: Part, s: Station, r: number, frost = 0.35, far = false) {
  const seg = far ? 8 : 20, R = r * 1.75, L = Math.max(0.05, r * 2.6);
  p.add('pvcWhite', on(turn([[r, -L], [R * 0.96, -L], [R, -L + 0.006], [R, -L * 0.3], [R * 1.12, -L * 0.24], [R * 1.12, L * 0.24], [R, L * 0.3], [R, L - 0.006], [R * 0.96, L], [r, L]], seg), s), { frost: 0.35 + frost * 0.5, slide: true });
  for (const f of [-1, 1]) {
    const nut: V2[] = [[r, 0], [R * 1.08, 0], [R * 1.14, 0.005], [R * 1.14, r * 0.95], [R * 1.05, r * 1.05], [r * 1.25, r * 1.5], [r, r * 1.5]];
    const g = turn(nut, seg, far ? {} : { flute: (a, i) => i > 0 && i < 4 ? 1 - 0.028 * (Math.sin(a * 18) > 0 ? 1 : 0) : 1 });
    p.add('gold', on(f > 0 ? g.translate(0, L, 0) : g.rotateX(Math.PI).translate(0, -L, 0), s), { frost: frost * 0.12 });
  }
}

export interface MainOptions {
  /** Metres along where a bellows sits, and where brackets hold it. */
  bellows?: number[]; brackets?: number[];
  wall?: { toward: V3; reach: number };
  /** Metres between collars. */
  every?: number;
  far?: boolean;
}
/** A white coolant main: enamelled jacket in lengths, clamped collars, rubber-sleeved bellows. */
export function coolantMain(p: Part, corners: V3[], r = 0.09, o: MainOptions = {}): Pipe {
  const line = new Pipe(corners, r, 3), seg = o.far ? 10 : 24, bellows = o.bellows ?? [], every = o.every ?? 2.2, half = r * 1.5;
  let from = 0;
  for (const s of [...bellows, Infinity]) {
    const to = Math.min(line.length, s - half); if (to - from > 0.01) p.add('pearl', tube(line.slice(from, to), r, seg, { swap: true, caps: true }), { slide: [hash(from, r) * 4, hash(r, from) * 4] });
    from = s + half;
  }
  for (const s of bellows) {
    const n = 8, prof: V2[] = [];
    for (let i = 0; i <= n * 2; i++) prof.push([r * (i % 2 ? 1.2 : 0.98), -half + 2 * half * i / (n * 2)]);
    p.add('rubberGrey', on(turn(o.far ? [[r * 1.1, -half], [r * 1.1, half]] : prof, seg, { soft: true }), line.station(s)), {});
    for (const f of [-1, 1]) collar(p, line.station(s + f * (half + 0.02)), r, o.far, false);
  }
  const taken = (s: number) => bellows.some((c) => Math.abs(c - s) < half + 0.1) || (o.brackets ?? []).some((c) => Math.abs(c - s) < 0.15);
  for (const [a, c] of line.straights(0.6)) for (let i = 0; i < Math.max(1, Math.round((c - a) / every)); i++) { const s = a + (i + 0.5) * (c - a) / Math.max(1, Math.round((c - a) / every)); if (!taken(s)) collar(p, line.station(s), r, o.far); }
  for (const s of o.brackets ?? []) { collar(p, line.station(s), r, o.far, false); if (o.wall) sprung(p, line.station(s), r, o.wall, o.far); }
  return line;
}
function collar(p: Part, s: Station, r: number, far = false, boss = true) {
  p.add('pearlCool', on(turn([[r * 0.99, -0.034], [r + 0.012, -0.034], [r + 0.018, -0.028], [r + 0.018, 0.028], [r + 0.012, 0.034], [r * 0.99, 0.034]], far ? 12 : 28), s), {});
  if (far || !boss) return;
  const { n, b } = frames([s.at, push(s.at, s.dir, 1)])[0]!;
  for (const [d, f] of [[n, 1], [n, -1], [b, 1], [b, -1]] as const) p.add('stainless', lay(turn([[0.011, 0], [0.0095, 0.006], [0, 0.0075]], 10), push(s.at, d as V3, f * (r + 0.017)), push(s.at, d as V3, f * 2)), {});
}
/** Holds a main but lets it move as it cools: a clevis on a wall plate, and a coil spring. */
function sprung(p: Part, s: Station, r: number, { toward, reach }: { toward: V3; reach: number }, far = false) {
  const d = new THREE.Vector3(...toward).normalize(), up = new THREE.Vector3(...s.dir), side = d.clone().cross(up).normalize();
  // In its own frame: y along the main, z off the wall toward it.
  const m = new THREE.Matrix4().makeBasis(side, up, d.clone().negate()).setPosition(new THREE.Vector3(...s.at).addScaledVector(d, reach)), put = (paint: 'stainless' | 'aluminium' | 'steelDark', g: THREE.BufferGeometry) => p.add(paint, g.applyMatrix4(m), { slide: true });
  const L = reach - r;
  put('aluminium', box(0.07, 0.36, 0.014, 0.004).translate(0, 0.1, 0.007));
  for (const x of [-1, 1]) put('aluminium', box(0.01, 0.05, L, 0.003).translate(x * 0.024, 0, L / 2));
  if (far) return;
  for (const y of [-0.05, 0.25]) put('stainless', hexBolt(0.011).translate(0, y, 0.014));
  put('stainless', rod(0.008, 0.074, 10).rotateZ(Math.PI / 2).translate(0.037, 0, L * 0.55));
  put('steelDark', rod(0.007, 0.26, 8).translate(0, 0, L * 0.55));
  const turns = 9, coil = Array.from({ length: turns * 8 + 1 }, (_, i): V3 => { const a = i / 8 * Math.PI * 2; return [Math.cos(a) * 0.017, 0.03 + 0.19 * i / (turns * 8), L * 0.55 + Math.sin(a) * 0.017]; });
  put('stainless', tube(coil, 0.0035, 5));
  put('aluminium', box(0.05, 0.012, L * 0.75, 0.003).translate(0, 0.235, L * 0.4));
  put('stainless', screw(0.012).rotateX(-Math.PI / 2).translate(0, 0.241, L * 0.55));
}
