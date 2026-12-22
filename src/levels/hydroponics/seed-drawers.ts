// The Seed Archive's drawers: one gasketed steel drawer, drawn thousands of times, no two alike. Two instanced meshes
// share the wall: a plain drawer everywhere, and a detailed one (rounded gasket, screws, turned handle) in a pool that
// follows the player. Both come from the same dimensions and the same lots, so nothing changes shape as you walk up.
// Also what goes in them, and the accession tag that ties them to the tray at SPARK's dock.
import * as THREE from 'three';
import { paintIndex } from '../../render/materials/ring-paints';
import { ringLots } from '../../render/materials/ring';
import { cards, speciesIndex, type Card } from '../../render/materials/accession';
import type { LevelBuilder } from '../../game/level';
import { box, Faces, join, plate, rod, tube, type G, type V2, type V3, type Vert } from './kit/shape';
import { hash, pick, Part, type Paint } from './kit/paint';
import { screw } from './kit/panels';

/** Pitch of the grid, and the drawer that sits in it. */
export const DRAWER_W = 0.38, DRAWER_H = 0.25;
const W = DRAWER_W - 0.014, H = DRAWER_H - 0.012;
/** How far the drawer's front stands off the rack's face. */
const FRONT = 0.017;
export const CARD: [w: number, h: number, y: number] = [0.132, 0.05, 0.048];
/** Detailed drawers in the pool, and how far off they can start. */
const POOL = 320, REACH = 5;

const rounded = (w: number, h: number, r: number, n = 3): V2[] => {
  const out: V2[] = [];
  for (const [cx, cy, from] of [[w / 2 - r, -h / 2 + r, -0.5], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 0.5], [-w / 2 + r, -h / 2 + r, 1]] as const)
    for (let i = 0; i <= n; i++) { const a = (from + 0.5 * i / n) * Math.PI; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
};
/** A flat front with its edge folded back `fold` metres (0 for none). */
function face(w: number, h: number, z: number, fold: number): G {
  const f = new Faces(), v = (x: number, y: number, q: number, n: V3, wear = 0): Vert => ({ p: [x, y, q], n, uv: [x, y], shade: wear ? 0.85 : 1, wear }), a = w / 2 - fold, c = h / 2 - fold;
  f.quad(v(-a, -c, z, [0, 0, 1]), v(a, -c, z, [0, 0, 1]), v(a, c, z, [0, 0, 1]), v(-a, c, z, [0, 0, 1]));
  if (fold) for (const [nx, ny] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
    const at = (s: number, o: number): [number, number] => nx ? [nx * (a + o * fold), -s * nx * (c + o * fold)] : [s * ny * (a + o * fold), ny * (c + o * fold)], n: V3 = [nx * 0.8, ny * 0.8, 0.6];
    const q = [at(1, 0), at(-1, 0), at(-1, 1), at(1, 1)].map(([x, y], i) => v(x, y, i > 1 ? z - fold * 2 : z, n, 1)) as [Vert, Vert, Vert, Vert];
    f.quad(...q);
  }
  return f.build();
}
/** An open strip of section [z, y], centred across x: three faces and no ends. */
function bent(section: V2[], w: number): G {
  const f = new Faces();
  for (let i = 1; i < section.length; i++) {
    const [z0, y0] = section[i - 1]!, [z1, y1] = section[i]!, l = Math.hypot(z1 - z0, y1 - y0), n: V3 = [0, (z1 - z0) / l, -(y1 - y0) / l], v = (x: number, y: number, z: number): Vert => ({ p: [x, y, z], n, uv: [x, y], wear: 0.6 });
    f.quad(v(-w / 2, y1, z1), v(w / 2, y1, z1), v(w / 2, y0, z0), v(-w / 2, y0, z0));
  }
  return f.build();
}
/** A bent-bar pull on two feet, across the drawer. */
function pull(y: number): [Paint, G][] {
  const half = 0.074, out = 0.038, z = FRONT;
  const path: V3[] = [];
  for (const s of [-1, 1]) {
    const leg: V3[] = Array.from({ length: 5 }, (_, i): V3 => { const a = i / 4 * Math.PI / 2, r = 0.017; return [s * (half - r + Math.cos(a) * r), y - 0.004, z + out - r + Math.sin(a) * r]; });
    path.push(...(s < 0 ? [[-half, y, z] as V3, ...leg] : [...leg.reverse(), [half, y, z] as V3]));
  }
  const parts: [Paint, G][] = [['stainless', tube(path, 0.0092, 8)], ['aluminium', tube([[-0.024, y - 0.004, z + out], [0.024, y - 0.004, z + out]], 0.0112, 8, { caps: true })]];
  for (const s of [-1, 1]) {
    parts.push(['stainless', plate(rounded(0.03, 0.044, 0.007, 1), 0.005).translate(s * half, y + 0.002, z + 0.004)]);
    parts.push(['steelDark', screw(0.0046).translate(s * half, y + 0.0165, z + 0.004)]);
  }
  return parts;
}
/** A drawer's front, centred on its place in the grid, facing +z from the rack's face at z = 0. */
export function drawerFront(detail: boolean): [Paint, G][] {
  const [cw, ch, cy] = CARD, y = -0.042;
  if (!detail) return [
    // Past five metres: a bevelled face, a frame, and a bar with a top and an underside for the light to find.
    ['vaultGreen', face(W, H, FRONT, 0.007)], ['aluminiumDark', face(cw + 0.018, ch + 0.016, FRONT + 0.0015, 0)],
    ['aluminiumDark', bent([[0.026, 0.0065], [0.04, 0.004], [0.04, -0.008], [0.026, -0.0095]], 0.15).translate(0, y - 0.004, FRONT)],
  ];
  const parts: [Paint, G][] = [
    // The seal: a fat rubber lip the drawer is pulled down on to.
    ['rubber', plate(rounded(W + 0.006, H + 0.006, 0.02), 0.012, { holes: [rounded(W - 0.03, H - 0.03, 0.012, 1)], c: 0.005 }).translate(0, 0, FRONT - 0.009)],
    ['vaultGreen', plate(rounded(W - 0.01, H - 0.01, 0.017), 0.014, { c: 0.004 }).translate(0, 0, FRONT)],
    // Holder: a folded frame the card slides into from the side.
    ['aluminium', plate(rounded(cw + 0.018, ch + 0.016, 0.003, 1), 0.005, { holes: [rounded(cw - 0.003, ch - 0.004, 0.002, 1)], c: 0.0014 }).translate(0, cy, FRONT + 0.0052)],
    ...pull(y),
  ];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.push(['stainless', screw(0.0052).translate(sx * (W / 2 - 0.021), sy * (H / 2 - 0.021), FRONT)]);
  for (const s of [-1, 1]) parts.push(['steelDark', screw(0.0028).translate(s * (cw / 2 + 0.0045), cy, FRONT + 0.0052)]);
  return parts;
}
/** One geometry from several paints, as `put` would colour them. */
export function painted(parts: [Paint, G][]): G {
  return join(...parts.map(([paint, g]) => {
    const c = g.getAttribute('color').array as Uint8Array;
    for (let i = 0; i < c.length; i += 4) c[i] = paintIndex[paint];
    return g;
  }));
}

export interface Drawer {
  /** Its place on the rack's face: x along, y up, z out. */
  at: THREE.Matrix4;
  card: Card;
  /** Tone, rubbing, extra frost, production lot. */
  lot: [number, number, number, number];
}

/** Every drawer in a room. Give `mesh` to `b.live` with `update`. */
export class DrawerWall {
  readonly mesh = new THREE.Group();
  private near = { value: new THREE.Vector4(0, 0, 0, 0) };
  private pool: THREE.InstancedMesh; private poolLots: THREE.InstancedBufferAttribute;
  private spots: Float32Array; private last = new THREE.Vector3(Infinity, 0, 0);
  constructor(readonly drawers: Drawer[]) {
    const n = drawers.length, lots = new Float32Array(n * 4), plain = painted(drawerFront(false));
    const wall = new THREE.InstancedMesh(plain, ringLots(this.near), n);
    this.spots = new Float32Array(n * 3);
    drawers.forEach(({ at, lot }, i) => { wall.setMatrixAt(i, at); lots.set(lot, i * 4); this.spots.set([at.elements[12]!, at.elements[13]!, at.elements[14]!], i * 3); });
    plain.setAttribute('ringLot', new THREE.InstancedBufferAttribute(lots, 4));
    wall.name = 'seed drawers';
    const close = painted(drawerFront(true));
    this.pool = new THREE.InstancedMesh(close, ringLots(), Math.min(POOL, n));
    this.poolLots = new THREE.InstancedBufferAttribute(new Float32Array(this.pool.count * 4), 4);
    close.setAttribute('ringLot', this.poolLots);
    this.pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.poolLots.setUsage(THREE.DynamicDrawUsage);
    this.pool.name = 'seed drawers, close'; this.pool.count = 0; this.pool.frustumCulled = false;
    const m = new THREE.Matrix4(), [cw, ch, cy] = CARD;
    const labels = cards(drawers.map(({ at, card }) => ({ at: at.clone().multiply(m.makeScale(cw, ch, 1).setPosition(0, cy, FRONT + 0.0035)), card })), 'drawer cards');
    wall.computeBoundingSphere();
    this.mesh.add(wall, this.pool, labels);
    // The racks behind them cast the shadows: a drawer's own are finer than the lamps' maps.
    for (const o of [wall, this.pool]) { o.receiveShadow = true; o.castShadow = false; o.userData.shadowSet = true; }
  }
  /** Deal the detailed drawers to whoever is nearest. */
  update = (_: number, feet: THREE.Vector3) => {
    const x = feet.x, y = feet.y + 1.3, z = feet.z, { last, spots, pool, near } = this;
    if ((last.x - x) ** 2 + (last.y - y) ** 2 + (last.z - z) ** 2 < 0.1) return;
    last.set(x, y, z);
    const close: [number, number][] = [];
    for (let i = 0; i < this.drawers.length; i++) {
      const d = (spots[i * 3]! - x) ** 2 + (spots[i * 3 + 1]! - y) ** 2 + (spots[i * 3 + 2]! - z) ** 2;
      if (d < REACH * REACH) close.push([d, i]);
    }
    const cap = pool.instanceMatrix.count;
    let reach = REACH;
    if (close.length > cap) { close.sort((a, b) => a[0] - b[0]); reach = Math.sqrt((close[cap - 1]![0] + close[cap]![0]) / 2); close.length = cap; }
    close.forEach(([, i], k) => { pool.setMatrixAt(k, this.drawers[i]!.at); this.poolLots.set(this.drawers[i]!.lot, k * 4); });
    pool.count = close.length; pool.instanceMatrix.needsUpdate = this.poolLots.needsUpdate = true;
    near.value.set(x, y, z, reach);
  };
}

/** A heat-sealed foil packet standing in a drawer, its foot at the origin, leaning back a little. */
export function packet(seed: number, w = 0.066, h = 0.082): G {
  const t = pick(0.005, 0.011, seed, 1), body = box(w, h, t, t * 0.46, { wear: 0.4 }).translate(0, h / 2, 0), p = body.getAttribute('position');
  // Pinched flat at the seals, full in the middle, dented where someone held it.
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / h, k = 0.2 + 0.8 * Math.sin(Math.min(1, Math.max(0, y)) * Math.PI) ** 0.5;
    p.setZ(i, p.getZ(i) * k + (hash(seed, 7) - 0.5) * 0.008 * y);
  }
  return join(body, box(w + 0.002, 0.009, 0.002, 0.0006).translate(0, h - 0.0045, 0.0005));
}

export type Contents = 'packets' | 'vials' | 'envelopes';
export type Print = { at: THREE.Matrix4; card: Card };
/** An open drawer's insides, for a front that stands `out` from the rack: tray, runners, dividers and seed.
 * Origin as the front's; the front itself is an instance or `drawerFront`. */
export function drawerTray(out: number, contents: Contents, seed: number, o: { gap?: number; print?: (at: THREE.Matrix4, k: number) => void } = {}): Part {
  const p = new Part(), w = W - 0.05, h = H - 0.045, y0 = -H / 2 + 0.014, t = 0.0025, front = FRONT - 0.012, back = -out;
  const L = front - back, cz = (front + back) / 2, coat = { slide: true as const, shade: pick(0.85, 1, seed) };
  for (const s of [-1, 1]) {
    p.add('aluminiumDark', box(t, h, L, 0.0008, { open: ['+z', '-z'] }).translate(s * w / 2, y0 + h / 2, cz), coat);
    p.add('aluminiumDark', box(0.007, 0.004, L, 0.001, { open: ['+z', '-z'] }).translate(s * (w / 2 + 0.002), y0 + h, cz), coat);
    // Runner: a rolled channel with its slots and the ball cage showing.
    p.add('galv', box(0.008, 0.032, L, 0.002, { open: ['+z', '-z'] }).translate(s * (w / 2 + 0.006), y0 + 0.045, cz), { slide: true });
    p.add('stainless', box(0.004, 0.014, L, 0.001, { open: ['+z', '-z'] }).translate(s * (w / 2 + 0.0115), y0 + 0.045, cz), {});
    for (let z = back + 0.05; z < front - 0.02; z += 0.07) p.add('black', box(0.001, 0.007, 0.026, 0.0003).translate(s * (w / 2 + 0.0137), y0 + 0.045, z), {});
  }
  p.add('aluminiumDark', box(w, t, L, 0.0008, { open: ['+z', '-z'] }).translate(0, y0, cz), { ...coat, shade: 0.6 });
  p.add('aluminiumDark', box(t, h * 0.62, L, 0.0008, { open: ['+z', '-z'] }).translate(0, y0 + h * 0.31, cz), coat);
  const step = contents === 'vials' ? 0.034 : 0.036, rows = Math.floor((L - 0.03) / step);
  for (let r = 0; r < rows; r++) for (const s of [-1, 1]) {
    const k = r * 2 + (s > 0 ? 1 : 0), z = front - 0.032 - r * step;
    if (k === o.gap || hash(seed, k, 3) < 0.07) continue;
    if (contents === 'vials') {
      for (let i = 0; i < 4; i++) {
        const x = s * w / 4 + (i - 1.5) * 0.033, fill = pick(0.25, 0.6, seed, k, i);
        p.add(hash(seed, k, i) < 0.5 ? 'cream' : 'verdigris', rod(0.0085, 0.05 * fill, 7).translate(x, y0 + 0.004, z), { shade: pick(0.5, 1, seed, k, i, 2) });
        p.ice(rod(0.0112, 0.066, 9).translate(x, y0 + 0.003, z), 0.5);
        p.add('rubberGrey', rod(0.0105, 0.012, 8).translate(x, y0 + 0.069, z), {});
      }
      continue;
    }
    const foil = contents === 'packets', g = packet(seed * 31 + k, foil ? 0.124 : 0.112, foil ? 0.146 : 0.13);
    const at = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pick(-0.34, -0.12, seed, k, 4), pick(-0.05, 0.05, seed, k, 5), pick(-0.03, 0.03, seed, k, 6))).setPosition(s * w / 4, y0 + 0.003, z);
    p.add(foil ? 'quilt' : hash(seed, k, 8) < 0.7 ? 'cream' : 'jacket', g.applyMatrix4(at), { slide: true, shade: foil ? pick(0.95, 1.25, seed, k, 9) : pick(0.7, 1, seed, k, 9) });
    o.print?.(at.clone().multiply(new THREE.Matrix4().makeTranslation(0, foil ? 0.09 : 0.078, 0.0064)), k);
  }
  return p;
}

/** The bean HALCYON picked first. Its tag hangs in the archive's one emptied place, and on the living tray at SPARK's dock. */
export const FIRST_SEED: Card = { number: 417022, species: speciesIndex('Phaseolus coccineus'), note: 31, age: 0.35 };

/** An accession tag on its string: manila card, eyelet, two turns of twine to whatever holds it. Hangs from `at`,
 * facing +z. Puts its print in `print` for `cards`, or in the level by itself. */
export function accessionTag(b: LevelBuilder, at: THREE.Matrix4, card: Card, o: { width?: number; string?: number; tilt?: number; print?: Print[] } = {}) {
  const w = o.width ?? 0.052, h = w * 1.9, s = o.string ?? 0.05, p = new Part(), m = at.clone().multiply(new THREE.Matrix4().makeRotationZ(o.tilt ?? pick(-0.12, 0.12, card.number)));
  const cut = w * 0.2;
  p.add('cream', plate([[-w / 2, 0], [w / 2, 0], [w / 2, h - cut], [w / 2 - cut, h], [-w / 2 + cut, h], [-w / 2, h - cut]], 0.0012, { back: true, c: 0.0004 }).translate(0, -s - h, 0.0012), { shade: 0.85 });
  for (const k of [-1, 1]) p.add('jacket', tube([[k * 0.004, 0, 0], [k * 0.007, -s * 0.55, 0.003], [k * 0.0015, -s - h * 0.1, 0.002]], 0.0009, 4), { shade: 0.7 });
  p.place(b, m);
  const print: Print = { at: m.clone().multiply(new THREE.Matrix4().makeScale(w, h, 1).setPosition(0, -s - h / 2, 0.0021)), card };
  if (o.print) o.print.push(print);
  else { const e = print.at.elements; b.live(cards([print], 'accession tag'), [e[12]!, e[13]!, e[14]!]); }
}
