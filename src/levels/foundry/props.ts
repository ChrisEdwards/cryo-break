// The foundry kit: the furniture of a heavy-metal casting shop, modelled to be looked at up close. Every prop is a Prop
// in a local frame (origin on the floor, front = -z) so it can be merged into the level (`.place`) or turned into a
// live object for a moving set piece (`.object`). Frosted copies come from `.tint('~c')` (frozen for good) or
// `.tint('~f')` (thaws when the furnace is lit).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Prop } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, cyl, lathe, rod, sphere, torus, taper, prof, front, fins, type P2 } from '../../render/models';

type G = THREE.BufferGeometry;
const UP = new THREE.Vector3(0, 1, 0);
const vec = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);

/** place a geometry built along local +z (centred) so it runs from a to b */
export function along(g: G, a: V3, b: V3, roll = 0): G {
  const A = vec(a), B = vec(b), d = B.clone().sub(A), L = d.length(); d.divideScalar(L);
  const x = Math.abs(d.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : UP.clone().cross(d).normalize();
  const y = d.clone().cross(x);
  const m = new THREE.Matrix4().makeBasis(x, y, d);
  if (roll) m.multiply(new THREE.Matrix4().makeRotationZ(roll));
  m.setPosition(A.add(B).multiplyScalar(0.5));
  g.applyMatrix4(m); return g;
}
/** a cylinder built along local +z, for along() (cyl() stands on y: passed to along() raw it stood every pipe on end) */
export const zcyl = (r: number, h: number, seg = 16, r2 = r): G => cyl(r, h, seg, r2).rotateX(Math.PI / 2);
/** rolled-steel I-beam from a to b (web vertical) */
export function ibeam(a: V3, b: V3, h = 0.4, w = 0.22, tf = 0.035, tw = 0.022): G {
  const H = h / 2, W = w / 2, T = tw / 2;
  const pts: P2[] = [[-W, -H], [W, -H], [W, -H + tf], [T, -H + tf], [T, H - tf], [W, H - tf], [W, H], [-W, H], [-W, H - tf], [-T, H - tf], [-T, -H + tf], [-W, -H + tf]];
  return along(front(pts, vec(a).distanceTo(vec(b)), 0.004), a, b);
}
/** chamfered bar of section w x h from a to b */
export function bar(a: V3, b: V3, w: number, h: number, c = 0.01): G { return along(cbox(w, h, vec(a).distanceTo(vec(b)), c), a, b); }
/** a hanging chain of forged links from a to b (alternating link planes) */
export function chain(p: Prop, a: V3, b: V3, link = 0.16, mat = 'chain') {
  const A = vec(a), B = vec(b), L = A.distanceTo(B), n = Math.max(2, Math.floor(L / (link * 0.78)));
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const g = torus(link * 0.5, link * 0.11, 5, 10); g.scale(0.6, 1, 1); // an oval link in the xy plane, long along y
    g.rotateX(Math.PI / 2); // long axis now z
    p.add(mat, along(g, A.clone().lerp(B, t0).toArray() as V3, A.clone().lerp(B, t1).toArray() as V3, i % 2 ? Math.PI / 2 : 0));
  }
}
/** a sagging cable (catenary-ish) between two points */
export function sag(a: V3, b: V3, dip: number, r = 0.02, seg = 16): G {
  const A = vec(a), B = vec(b), pts: THREE.Vector3[] = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg; pts.push(A.clone().lerp(B, t).add(new THREE.Vector3(0, -dip * 4 * t * (1 - t), 0))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg * 2, r, 6, false);
}

// ================================================================== LADLE
/**
 * A 60-tonne pour ladle: tapered steel shell with stiffening bands, a refractory lining, the pouring lip, two trunnions
 * with a tilt gear on one side, and the bail that a crane hook lifts it by. 3.1 m tall to the rim, bail to 5.9 m.
 * fill: what's inside: a cold skull of slag, nothing, or molten metal (a live ladle).
 */
export function ladle(o: { fill?: 'cold' | 'empty' | 'molten'; bail?: boolean } = {}): Prop {
  const p = new Prop(), fill = o.fill ?? 'cold';
  // shell: bottom dish, taper, top band
  p.add('heatSteel2', lathe([[0, 0.05], [0.9, 0.04], [1.18, 0.1], [1.26, 0.3], [1.3, 0.42], [1.52, 2.72], [1.6, 2.78], [1.62, 3.0], [1.56, 3.08]], 40));
  p.add('brick2', lathe([[1.5, 3.06], [1.43, 2.94], [1.16, 0.52], [0.9, 0.42], [0, 0.4]], 40)); // lining, seen from inside
  p.add('castIron', at(torus(1.58, 0.07, 6, 48), 0, 3.06, 0, Math.PI / 2));
  for (const [y, r] of [[0.75, 1.35], [1.55, 1.43], [2.35, 1.51]] as const) p.add('heatSteel', at(torus(r, 0.06, 5, 48), 0, y, 0, Math.PI / 2, 0, 0, [1, 1, 0.7]));
  // vertical stiffeners between the bands
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; if (Math.abs(Math.cos(a)) > 0.93) continue; p.add('heatSteel', at(cbox(0.06, 2.2, 0.12, 0.01), Math.cos(a) * 1.46, 1.6, Math.sin(a) * 1.46, 0, -a, Math.cos(a) * 0.06)); }
  // pouring lip on the front
  p.add('heatSteel2', at(prof([[-0.1, 2.75], [0.55, 2.92], [0.62, 3.06], [0.0, 3.1], [-0.2, 3.04]], 0.7, 0.02), 0, 0, -1.45));
  p.add('slag2', at(torus(1.42, 0.05, 5, 40), 0, 3.0, 0, Math.PI / 2)); // slag crust round the rim
  // trunnions: pin, cheek plate, and the tilt gear sector on the +x side
  for (const s of [-1, 1]) {
    p.add('heatSteel', at(cbox(0.14, 1.1, 0.9, 0.02), s * 1.55, 2.0, 0));
    p.add('castIron3', at(cyl(0.2, 0.5, 20), s * 1.85, 2.0, 0, 0, 0, Math.PI / 2), at(cyl(0.26, 0.08, 20), s * 2.1, 2.0, 0, 0, 0, Math.PI / 2));
  }
  p.add('castIron3', at(cyl(0.72, 0.1, 32), 2.2, 2.0, 0, 0, 0, Math.PI / 2));
  for (let k = 0; k < 18; k++) { const a = -0.9 + (k / 17) * 1.8; p.add('castIron3', at(cbox(0.1, 0.14, 0.08, 0.01), 2.2, 2.0 + Math.cos(a) * 0.78, Math.sin(a) * 0.78, -a)); }
  // skids under the dish
  for (const s of [-1, 1]) p.add('castIron', at(cbox(0.28, 0.24, 2.3, 0.03), s * 0.65, 0.12, 0));
  // bail: two forged arms up from the trunnions, the crosshead, the lifting eye
  if (o.bail !== false) {
    for (const s of [-1, 1]) {
      p.add('paintYellow2', at(cbox(0.2, 3.6, 0.5, 0.03), s * 2.35, 3.75, 0), at(cyl(0.3, 0.25, 20), s * 2.35, 2.0, 0, 0, 0, Math.PI / 2));
    }
    p.add('paintYellow2', at(cbox(4.9, 0.55, 0.55, 0.04), 0, 5.6, 0));
    p.add('castIron3', at(torus(0.28, 0.08, 8, 20), 0, 6.08, 0), at(cbox(0.5, 0.3, 0.3, 0.03), 0, 5.95, 0));
  }
  if (fill === 'cold') p.add('slag2', at(cyl(1.4, 0.12, 36), 0, 2.55, 0));
  if (fill === 'molten') p.add('emi_ff6a1a_6', at(cyl(1.42, 0.05, 36), 0, 2.7, 0));
  p.solid([0, 1.55, 0], [1.6, 1.55, 1.6]);
  return p;
}

// ================================================================== MOULDS
/** a cast-iron moulding flask full of rammed sand: walls with ribs and lifting pins. poured: risers and the pour cup show metal */
export function flask(w = 2.2, d = 1.6, h = 0.6, o: { poured?: boolean; top?: boolean } = {}): Prop {
  const p = new Prop(), t = 0.07;
  for (const s of [-1, 1]) {
    p.add('castIron2', at(cbox(w, h, t, 0.01), 0, h / 2, s * (d / 2 - t / 2)), at(cbox(t, h, d, 0.01), s * (w / 2 - t / 2), h / 2, 0));
    for (const y of [0.03, h - 0.03]) p.add('castIron', at(cbox(w + 0.12, 0.06, 0.1, 0.01), 0, y, s * (d / 2 + 0.02)), at(cbox(0.1, 0.06, d + 0.12, 0.01), s * (w / 2 + 0.02), y, 0));
    for (let k = -2; k <= 2; k++) p.add('castIron', at(cbox(0.05, h - 0.08, 0.06, 0.01), (k * w) / 5.5, h / 2, s * (d / 2 + 0.03)));
    p.add('castIron3', at(cyl(0.07, 0.24, 12), s * (w / 2 + 0.12), h / 2, 0, 0, 0, Math.PI / 2), at(cyl(0.11, 0.04, 12), s * (w / 2 + 0.24), h / 2, 0, 0, 0, Math.PI / 2));
  }
  if (o.top !== false) {
    p.add('sand', at(cbox(w - 2 * t, 0.05, d - 2 * t, 0.005), 0, h - 0.04, 0));
    // pour cup and risers
    p.add(o.poured ? 'castIron2' : 'sand', lathe([[0.2, 0], [0.24, 0.12], [0.18, 0.14], [0.05, 0.04], [0, 0.04]], 16).translate(-w * 0.28, h - 0.02, 0));
    for (const x of [w * 0.1, w * 0.32]) p.add(o.poured ? 'castIron3' : 'slag2', at(cyl(0.11, 0.1, 14), x, h + 0.03, d * 0.12));
    for (let k = 0; k < 7; k++) p.add('sand', at(cyl(0.012, 0.02, 5), -w * 0.4 + k * w * 0.13, h - 0.005, -d * 0.3)); // vent holes
  }
  p.solid([0, h / 2, 0], [w / 2 + 0.05, h / 2, d / 2 + 0.05]);
  return p;
}
/** a roller mould line: two yellow side channels on legs, rollers every 0.35 m, with flask pairs sitting on it */
export function mouldLine(b: LevelBuilder, x0: number, z0: number, len: number, yaw: number, f = '', seed = 1) {
  const p = new Prop(), W = 2.0, H = 0.7;
  let r = seed * 13.7; const rnd = () => (r = (r * 16807 + 7) % 2147483647) / 2147483647;
  for (const s of [-1, 1]) {
    p.add('paintYellow2', at(cbox(0.12, 0.22, len, 0.01), s * (W / 2 + 0.06), H - 0.11, 0));
    for (let z = -len / 2 + 0.4; z < len / 2; z += 2.2) p.add('hullDark', at(cbox(0.12, H - 0.22, 0.12, 0.01), s * (W / 2 + 0.06), (H - 0.22) / 2, z), at(cbox(0.3, 0.03, 0.3, 0.005), s * (W / 2 + 0.06), 0.015, z));
  }
  for (let z = -len / 2 + 0.2; z < len / 2; z += 0.35) p.add('castIron3', at(cyl(0.06, W, 12), 0, H - 0.08, z, 0, 0, Math.PI / 2));
  for (let z = -len / 2 + 0.4; z < len / 2; z += 4.4) p.add('hullDark', at(cbox(W + 0.2, 0.08, 0.1, 0.01), 0, 0.25, z));
  p.solid([0, H / 2, 0], [W / 2 + 0.12, H / 2, len / 2]);
  p.tint(f).place(b, x0, 0, z0, yaw);
  // flask pairs along it, a gap where one was lifted off
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let z = -len / 2 + 1.4; z < len / 2 - 1; z += 2.4) {
    if (rnd() < 0.2) continue;
    const poured = rnd() < 0.6, wx = x0 + z * s, wz = z0 + z * c;
    flask(1.9, 1.5, 0.55, { top: false }).tint(f).place(b, wx, H, wz, yaw + Math.PI / 2);
    flask(1.9, 1.5, 0.5, { poured }).tint(f).place(b, wx, H + 0.55, wz, yaw + Math.PI / 2);
  }
}

// ================================================================== INGOTS
/** ingot size: a fat trapezoid three widths long, so three side by side make a square layer (the interlocking stack) */
export const INGOT = { L: 0.6, W: 0.2, H: 0.12 };
/**
 * One cast iron ingot (see reference-images/ingot-stack.jpeg): a draft-tapered bar, wider at the foot, with the two
 * stacking notches cast across its top near each end and a stamped heat-number boss on one end. Built along local x.
 */
export function ingotGeo(): G {
  const { L, W, H } = INGOT, body = H * 0.8, land = H - body, tw = W * 0.8, tl = L * 0.9;
  const parts: G[] = [at(taper(L, body, W, tl, tw, 0.012), 0, body / 2, 0)];
  // the top: three raised lands with the two notches between them
  for (const [x, w] of [[-tl / 2 + 0.035, 0.07], [0, tl - 0.27], [tl / 2 - 0.035, 0.07]] as const) parts.push(at(taper(w, land, tw, w * 0.94, tw * 0.9, 0.006), x, body + land / 2, 0));
  parts.push(at(cbox(0.012, 0.05, 0.08, 0.004), L / 2 - 0.01, H * 0.4, 0)); // the stamp boss on the end
  return mergeParts(parts);
}
const mergeParts = (gs: G[]): G => { const m = mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)), false)!; return m; };
/**
 * An interlocking ingot stack on a steel skid: three ingots a layer, each layer turned 90 degrees to the one under it and
 * resting on it, banded with steel straps. Every layer shares the same square footprint, so nothing overhangs.
 */
export function bundle(layers = 6, mat = 'castIron3'): Prop {
  const p = new Prop(), { L, W, H } = INGOT, per = 3, S = per * W; // three widths = one length: the square layer
  // the skid: deck plate on three runners, fork pockets between them
  p.add('hullDark', at(cbox(S + 0.08, 0.025, S + 0.08, 0.006), 0, 0.1125, 0));
  for (const z of [-(S / 2 - 0.02), 0, S / 2 - 0.02]) p.add('castIron2', at(cbox(S + 0.08, 0.1, 0.06, 0.01), 0, 0.05, z));
  const y0 = 0.125;
  for (let k = 0; k < layers; k++) {
    const y = y0 + k * H;
    for (let i = 0; i < per; i++) {
      const o = -S / 2 + W / 2 + i * W, m = (k + i) % 3 === 1 && mat === 'castIron3' ? 'castIron2' : mat; // a rustier casting here and there (gunmetal and rust, as in the reference)
      p.add(m, k % 2 ? at(ingotGeo(), o, y, 0, 0, Math.PI / 2 + (i % 2) * Math.PI) : at(ingotGeo(), 0, y, o, 0, (i % 2) * Math.PI));
    }
  }
  const T = y0 + layers * H; void L;
  for (const s of [-0.16, 0.16]) p.add('steel', at(cbox(0.03, T - 0.1, S + 0.02, 0.004), s, (T + 0.1) / 2, 0), at(cbox(0.03, 0.008, S + 0.02, 0.002), s, T + 0.004, 0));
  p.solid([0, T / 2, 0], [S / 2 + 0.04, T / 2, S / 2 + 0.04]);
  return p;
}
/** heavy cantilever storage rack: columns with arms both sides at four levels, loaded with bundles. Runs along local z */
export function ingotRack(b: LevelBuilder, x: number, y: number, z: number, yaw: number, len: number, f = '', seed = 1) {
  const p = new Prop(), H = 5.2, levels = [0.35, 1.65, 2.95, 4.25], arm = 1.4;
  let r = seed * 7.7; const rnd = () => (r = (r * 16807 + 3) % 2147483647) / 2147483647;
  const cols: number[] = []; for (let t = -len / 2; t <= len / 2 + 0.01; t += len / Math.max(1, Math.round(len / 2.6))) cols.push(t);
  for (const t of cols) {
    p.add('paintYellow2', ibeam([0, 0, t], [0, H, t], 0.36, 0.3, 0.03, 0.02));
    p.add('hullDark', at(cbox(2 * arm + 0.4, 0.2, 0.36, 0.02), 0, 0.1, t)); // base legs
    for (const ly of levels) for (const s of [-1, 1]) {
      p.add('hullDark', at(taper(arm, 0.18, 0.16, arm, 0.12, 0.015), s * (arm / 2 + 0.15), ly, t, 0, 0, 0));
      p.add('steel', at(cbox(0.06, 0.12, 0.17, 0.01), s * (arm + 0.12), ly + 0.12, t)); // arm stop
    }
  }
  for (let i = 0; i + 1 < cols.length; i++) { const a = cols[i]!, c = cols[i + 1]!; p.add('steel', rod([0, 0.4, a], [0, H - 0.4, c], 0.025, 6), rod([0, H - 0.4, a], [0, 0.4, c], 0.025, 6)); }
  // decking: two box bearers along each arm level and a slotted plate over them, so loads span the arms
  const DECK = 0.09 + 0.08; // arm top + bearer
  for (const ly of levels) for (const s of [-1, 1]) {
    for (const off of [0.45, 1.25]) p.add('paintYellow2', at(cbox(0.1, 0.08, len + 0.3, 0.01), s * off, ly + 0.13, 0));
    p.add('grate', at(cbox(arm - 0.1, 0.025, len + 0.3, 0.005), s * (arm / 2 + 0.15), ly + DECK + 0.0125, 0));
    p.add('hazard', at(cbox(0.02, 0.06, len + 0.3, 0.004), s * (arm + 0.15), ly + DECK + 0.03, 0));
  }
  p.add('paintYellow2', at(cbox(0.3, 0.3, len + 0.4, 0.02), 0, H, 0));
  p.solid([0, H / 2, 0], [arm + 0.2, H / 2, len / 2 + 0.2]);
  p.tint(f).place(b, x, y, z, yaw);
  // bundles on the arms (a few missing, one slipped)
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // stacks on the decking: two per bay, a few bays short, heights varied; never taller than the level above allows
  for (const [li, ly] of levels.entries()) for (const sd of [-1, 1]) for (let i = 0; i + 1 < cols.length; i++) for (const q of [0.3, 0.7]) {
    if (rnd() < 0.25) continue;
    const t = cols[i]! + (cols[i + 1]! - cols[i]!) * q, lx = sd * (arm / 2 + 0.2);
    const wx = x + lx * c + t * s, wz = z - lx * s + t * c;
    const room = li + 1 < levels.length ? levels[li + 1]! - ly - 0.45 : 1.2, n = Math.max(2, Math.min(Math.floor(room / INGOT.H), 4 + Math.floor(rnd() * 5)));
    bundle(n, rnd() < 0.5 ? 'castIron3' : 'castIron').tint(f).place(b, wx, y + ly + 0.195, wz, yaw + (rnd() - 0.5) * 0.06);
  }
}

// ================================================================== CRANES
/**
 * An overhead bridge crane, local origin at the centre of the bridge on top of the runway rails (y = 0), bridge along x.
 * Twin box girders, end trucks with wheels, trolley with the hoist drum and motor, a walkway with rails, the festoon
 * cable looping along its messenger wire. The hook block is separate (hookBlock) so it can be lowered.
 */
export function bridgeCrane(span: number, o: { trolley?: number | number[]; cab?: boolean; mat?: string } = {}): Prop {
  const p = new Prop(), M = o.mat ?? 'paintYellow', tl = Array.isArray(o.trolley) ? o.trolley : [o.trolley ?? 0], tx = tl[0]!, G = 1.1, gH = 1.4;
  for (const s of [-1, 1]) {
    p.add(M, at(cbox(span - 0.8, gH, 0.55, 0.03), 0, gH / 2 + 0.2, s * G));
    for (let x = -span / 2 + 1.2; x < span / 2 - 0.8; x += 1.6) p.add('hullDark', at(cbox(0.04, gH - 0.2, 0.06, 0.005), x, gH / 2 + 0.2, s * (G + 0.29))); // diaphragm ribs
    p.add('heatSteel', at(cbox(span - 0.8, 0.06, 0.12, 0.01), 0, gH + 0.23, s * G)); // trolley rail
  }
  // end trucks + wheels on the runway rail
  for (const s of [-1, 1]) {
    p.add(M, at(cbox(0.9, 0.9, 4.2, 0.04), s * (span / 2 - 0.4), 0.55, 0));
    for (const z of [-1.6, 1.6]) { p.add('castIron3', at(cyl(0.36, 0.22, 20), s * (span / 2 - 0.4), 0.3, z, 0, 0, Math.PI / 2)); p.add('hullDark', at(cbox(0.95, 0.6, 0.9, 0.03), s * (span / 2 - 0.4), 0.55, z)); }
    p.add('rubber', at(cbox(0.4, 0.4, 0.3, 0.06), s * (span / 2 - 0.4), 0.5, -2.25), at(cbox(0.4, 0.4, 0.3, 0.06), s * (span / 2 - 0.4), 0.5, 2.25)); // buffers
    p.add('hullDark', at(cbox(0.7, 0.6, 0.6, 0.03), s * (span / 2 - 1.2), 0.65, 1.7)); // travel motor
  }
  // walkway along one girder
  p.add('grate', at(cbox(span - 1.6, 0.05, 0.8, 0.005), 0, 0.5, G + 0.75));
  for (let x = -span / 2 + 1; x <= span / 2 - 1; x += 2) p.add('steel', rod([x, 0.5, G + 1.12], [x, 1.55, G + 1.12], 0.02, 6));
  p.add('steel', rod([-span / 2 + 1, 1.55, G + 1.12], [span / 2 - 1, 1.55, G + 1.12], 0.022, 6), rod([-span / 2 + 1, 1.05, G + 1.12], [span / 2 - 1, 1.05, G + 1.12], 0.016, 6));
  // trolleys: frame, hoist drum with rope wraps, motor, gearbox
  for (const t of tl) {
    p.add(M, at(cbox(3.0, 0.6, 2.9, 0.04), t, gH + 0.6, 0));
    p.add('castIron3', at(cyl(0.5, 1.8, 24), t, gH + 1.25, 0, Math.PI / 2));
    for (let k = 0; k < 10; k++) p.add('chain', at(torus(0.52, 0.025, 4, 24), t, gH + 1.25, -0.8 + k * 0.17));
    p.add('hullDark', at(cyl(0.38, 0.9, 16), t - 1.0, gH + 1.25, 1.15, 0, 0, Math.PI / 2), at(cbox(0.8, 0.8, 0.6, 0.04), t + 1.05, gH + 1.25, 1.1));
    p.add('hullDark', at(fins(5, 0.5, 0.05, 0.02, 0.12), t - 1.0, gH + 1.25, 1.15, 0, 0, Math.PI / 2));
  }
  // festoon: messenger wire along the far girder, flat cable hanging in loops from little trolleys
  p.add('steel', rod([-span / 2 + 0.8, gH + 0.3, -G - 0.5], [span / 2 - 0.8, gH + 0.3, -G - 0.5], 0.012, 5));
  const fe = tx - 1.4, n = 7;
  for (let i = 0; i < n; i++) {
    const x0 = -span / 2 + 0.9 + (i * (fe + span / 2 - 0.9)) / n, x1 = -span / 2 + 0.9 + ((i + 1) * (fe + span / 2 - 0.9)) / n;
    p.add('steel', at(cbox(0.12, 0.1, 0.08, 0.01), x0, gH + 0.25, -G - 0.5));
    p.add('rubber', sag([x0, gH + 0.18, -G - 0.5], [x1, gH + 0.18, -G - 0.5], 0.9, 0.03, 10));
  }
  if (o.cab) {
    const cx = -span / 2 + 2.4;
    p.add('hullDark', at(cbox(2.0, 2.2, 1.9, 0.05), cx, -1.4, G + 0.2), at(cbox(2.1, 0.12, 2.0, 0.02), cx, -0.25, G + 0.2));
    p.add('glass', at(cbox(1.8, 1.0, 0.04, 0.01), cx, -1.15, G - 0.76), at(cbox(0.04, 1.0, 1.6, 0.01), cx - 1.0, -1.15, G + 0.2));
    p.add('steel', rod([cx - 0.8, -0.3, G + 0.2], [cx - 0.8, 0.2, G + 0.2], 0.05, 8), rod([cx + 0.8, -0.3, G + 0.2], [cx + 0.8, 0.2, G + 0.2], 0.05, 8));
  }
  return p;
}
/** the hook block: twin sheaves in cheek plates, a forged ramshorn hook with a safety latch. Origin at the top of the block */
export function hookBlock(): Prop {
  const p = new Prop();
  for (const s of [-1, 1]) p.add('paintYellow2', at(cbox(0.08, 0.9, 0.95, 0.02), s * 0.3, -0.45, 0));
  for (const s of [-0.12, 0.12]) p.add('castIron3', at(cyl(0.36, 0.1, 24), s, -0.35, 0, 0, 0, Math.PI / 2));
  p.add('heatSteel', at(cyl(0.07, 0.7, 12), 0, -0.35, 0, 0, 0, Math.PI / 2));
  p.add('castIron3', at(cbox(0.5, 0.25, 0.5, 0.04), 0, -0.95, 0), at(cyl(0.12, 0.4, 12), 0, -1.25, 0));
  const hook = torus(0.32, 0.11, 10, 24, Math.PI * 1.4); hook.rotateZ(-Math.PI * 0.2); hook.rotateY(Math.PI / 2);
  p.add('castIron3', at(hook, 0, -1.75, 0), at(cbox(0.03, 0.4, 0.12, 0.01), 0, -1.6, -0.3, 0.6));
  return p;
}

// ================================================================== WELDING ROBOTS (parts: assembled and animated by the level script)
/** the five links of an articulated welding robot, each modelled about its own pivot */
export function weldArmParts() {
  const W = 'robotWhite', D = 'robotDark';
  const base = new Prop();
  base.add('hullDark', at(cbox(1.1, 0.12, 1.1, 0.02), 0, 0.06, 0));
  base.add(W, lathe([[0.42, 0], [0.42, 0.12], [0.36, 0.2], [0.34, 0.55], [0.3, 0.6], [0, 0.6]], 24));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; base.add('steel', at(cyl(0.03, 0.05, 6), Math.cos(a) * 0.48, 0.14, Math.sin(a) * 0.48)); }
  base.add(D, at(cbox(0.24, 0.3, 0.12, 0.02), 0, 0.3, 0.36)); // cable junction box
  const turret = new Prop(); // pivots about y at the base top (0.6)
  turret.add(W, lathe([[0.32, 0], [0.33, 0.1], [0.28, 0.2], [0, 0.22]], 24));
  turret.add(W, at(cbox(0.52, 0.55, 0.56, 0.06), 0, 0.42, 0));
  for (const s of [-1, 1]) turret.add(D, at(cyl(0.2, 0.08, 20), s * 0.3, 0.55, 0, 0, 0, Math.PI / 2));
  turret.add('steel', at(cyl(0.16, 0.38, 16), -0.05, 0.35, 0.32, Math.PI / 2)); // the J1 servo motor
  const upper = new Prop(); // pivots about x at the shoulder; extends up +y 1.25 m
  upper.add(W, at(taper(0.34, 1.25, 0.28, 0.26, 0.22, 0.04), 0, 0.62, 0));
  upper.add(D, at(cbox(0.36, 0.08, 0.3, 0.02), 0, 0.42, 0));
  upper.add('steel', at(cyl(0.12, 0.4, 16), 0, 1.25, 0, 0, 0, Math.PI / 2));
  upper.add('rubber', sag([0.2, 0.1, 0.12], [0.2, 1.1, 0.12], -0.12, 0.03, 8)); // dress pack
  const fore = new Prop(); // pivots about x at the elbow; extends forward along -z 1.1 m
  fore.add(W, at(cbox(0.26, 0.28, 0.9, 0.05), 0, 0.05, -0.38));
  fore.add(D, at(cyl(0.15, 0.3, 16), 0, 0.05, 0.12, 0, 0, Math.PI / 2));
  fore.add('steel', at(cyl(0.1, 0.24, 14), 0, 0.05, -0.92, Math.PI / 2));
  const torch = new Prop(); // the wrist and the welding torch, pointing down/forward
  torch.add(D, at(sphere(0.09, 12, 8), 0, 0, 0));
  torch.add('copper', rod([0, 0, 0], [0, -0.2, -0.22], 0.035, 10), at(cyl(0.025, 0.12, 10, 0.04), 0, -0.24, -0.27, 0.8));
  torch.add('rubber', sag([0, 0.05, 0.05], [0.1, 0.3, 0.6], 0.1, 0.022, 6));
  return { base, turret, upper, fore, torch };
}

// ================================================================== ELECTRICAL
/** a furnace transformer in its bund: corrugated radiator banks, porcelain bushings, conservator, busbar take-offs. Faces -z */
export function transformer(o: { f?: string } = {}): Prop {
  const p = new Prop();
  p.add('hullDark', at(cbox(3.2, 3.0, 2.2, 0.06), 0, 1.7, 0));
  p.add('castIron', at(cbox(3.4, 0.2, 2.4, 0.03), 0, 0.1, 0), at(cbox(3.3, 0.12, 2.3, 0.02), 0, 3.24, 0));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.add('castIron2', at(fins(10, 0.85, 0.04, 0.035, 0.085), s * 1.72, 1.6, -0.7 + k * 0.7, 0, Math.PI / 2, Math.PI / 2, [1, 1, 1]));
  for (let k = 0; k < 4; k++) p.add('castIron2', at(fins(12, 0.9, 0.04, 0.035, 0.09), -1.2 + k * 0.8, 1.6, 1.25, Math.PI / 2, 0, 0));
  const bushing = (x: number, z: number, h: number) => {
    const pts: [number, number][] = [[0.12, 0]]; for (let k = 0; k < 8; k++) { const y = 0.08 + k * (h / 9); pts.push([0.1, y], [0.2, y + 0.03], [0.1, y + 0.08]); }
    pts.push([0.07, h], [0, h + 0.02]);
    p.add('tileWhite', lathe(pts, 14).translate(x, 3.3, z));
    p.add('copper', at(cyl(0.04, 0.3, 8), x, 3.3 + h + 0.12, z));
  };
  for (let k = -1; k <= 1; k++) { bushing(k * 0.9, -0.5, 1.1); bushing(k * 0.9 + 0.2, 0.5, 0.6); }
  p.add('hullDark', at(cyl(0.38, 2.4, 20), 0, 4.5, 0.85, 0, 0, Math.PI / 2));
  for (const s of [-0.8, 0.8]) p.add('steel', at(cbox(0.1, 1.2, 0.1, 0.01), s, 3.85, 0.85));
  p.add('steel', rod([0.9, 4.2, 0.85], [0.9, 3.3, 0.3], 0.04, 8)); // Buchholz pipe
  p.add('hullDark', at(cbox(0.6, 0.8, 0.3, 0.03), -1.2, 1.4, -1.25)); // tap changer cabinet
  p.solid([0, 1.7, 0], [1.75, 1.7, 1.35]);
  return p.tint(o.f ?? '');
}
/** a motor-control centre: a run of tall cabinets with doors, handles, indicator lamps and cable trays above */
export function mcc(n = 4, lit = true): Prop {
  const p = new Prop(), w = 0.8, H = 2.3;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w;
    p.add('hullDark', at(cbox(w - 0.02, H, 0.6, 0.02), x, H / 2, 0));
    p.add('hull', at(cbox(w - 0.12, H - 0.5, 0.02, 0.006), x, H / 2 + 0.05, -0.31));
    p.add('steel', at(cbox(0.04, 0.22, 0.05, 0.01), x + w / 2 - 0.14, 1.2, -0.34), at(cyl(0.05, 0.05, 10), x, 1.9, -0.33, Math.PI / 2));
    for (let k = 0; k < 3; k++) p.add(lit ? (['emi_30ff70_2', 'emi_ff2b1a_2', 'emi_ffb020_2'] as const)[(i + k) % 3] : 'robotDark', at(cyl(0.025, 0.03, 8), x - 0.2 + k * 0.12, 2.05, -0.33, Math.PI / 2));
    for (let k = 0; k < 6; k++) p.add('robotDark', at(cbox(w * 0.5, 0.012, 0.01, 0.002), x, 0.35 + k * 0.04, -0.32));
  }
  p.add('steel', at(cbox(n * w + 0.2, 0.08, 0.5, 0.01), 0, H + 0.25, 0.05));
  for (let i = 0; i < n; i++) p.add('rubber', at(cyl(0.05, 0.3, 8), (i - (n - 1) / 2) * w, H + 0.12, 0.1));
  p.solid([0, H / 2, 0], [(n * w) / 2, H / 2, 0.3]);
  return p;
}

// ================================================================== GAS, VALVES, PUMPS, HOSES
/** a gas cylinder: body, shoulder, collar, valve and cap. colour by contents */
export function cylinderGeo(h = 1.5, r = 0.115): G { return lathe([[0, 0], [r * 0.9, 0], [r, 0.04], [r, h - 0.22], [r * 0.7, h - 0.08], [r * 0.32, h - 0.02], [r * 0.32, h + 0.04], [0, h + 0.04]], 16); }
export function gasCage(n = 6, f = ''): Prop {
  const p = new Prop(), W = n * 0.3 + 0.2, D = 0.7, H = 2.0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('paintYellow2', at(cbox(0.06, H, 0.06, 0.01), sx * W / 2, H / 2, sz * D / 2));
  for (const y of [0.05, H]) p.add('paintYellow2', at(cbox(W, 0.05, 0.05, 0.01), 0, y, D / 2), at(cbox(0.05, 0.05, D, 0.01), -W / 2, y, 0), at(cbox(0.05, 0.05, D, 0.01), W / 2, y, 0));
  p.add('grate', at(cbox(W, H - 0.1, 0.02, 0.004), 0, H / 2, D / 2), at(cbox(0.02, H - 0.1, D, 0.004), -W / 2, H / 2, 0), at(cbox(0.02, H - 0.1, D, 0.004), W / 2, H / 2, 0), at(cbox(W, 0.03, D, 0.004), 0, H + 0.02, 0));
  p.add('grate', at(cbox(W * 0.45, H - 0.15, 0.02, 0.004), -W * 0.27, H / 2, -D / 2 - 0.15, 0, 0.6)); // the gate swung open
  const mats = ['castIron2', 'deckPaint', 'robotDark', 'paintYellow2'];
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + 0.25 + i * 0.3;
    if (i === n - 2) { p.add(mats[i % 4]!, at(cylinderGeo(), x + 0.1, 0.12, -0.05, Math.PI / 2 - 0.05, 0, 0.2)); continue; } // one knocked over
    p.add(mats[i % 4]!, cylinderGeo().translate(x, 0.02, 0.05));
    p.add('steel', at(cyl(0.05, 0.08, 8), x, 1.6, 0.05));
  }
  chain(p, [-W / 2, 1.1, -0.12], [W / 2, 1.1, -0.12], 0.08);
  p.solid([0, H / 2, 0], [W / 2, H / 2, D / 2]);
  return p.tint(f);
}
/** a gate valve on a pipe flange: body, bonnet, rising stem, a spoked handwheel. Faces -z (wheel toward the viewer) */
export function valve(r = 0.3, f = ''): Prop {
  const p = new Prop();
  p.add('castIron', lathe([[0, -0.25], [0.18, -0.25], [0.24, -0.1], [0.24, 0.1], [0.18, 0.25], [0, 0.25]], 16).rotateX(Math.PI / 2));
  for (const s of [-1, 1]) p.add('castIron3', at(cyl(0.28, 0.06, 18), s * 0.28, 0, 0, 0, 0, Math.PI / 2));
  p.add('castIron', at(cyl(0.12, 0.35, 12), 0, 0, -0.35, Math.PI / 2), at(cbox(0.3, 0.3, 0.06, 0.02), 0, 0, -0.55));
  p.add('heatSteel', at(cyl(0.025, 0.4, 8), 0, 0, -0.72, Math.PI / 2));
  p.add('paintYellow', at(torus(r, 0.03, 8, 28), 0, 0, -0.9));
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; p.add('paintYellow', rod([0, 0, -0.9], [Math.cos(a) * r, Math.sin(a) * r, -0.9], 0.016, 6)); }
  p.add('castIron3', at(cyl(0.05, 0.08, 10), 0, 0, -0.9, Math.PI / 2));
  return p.tint(f);
}
/** a horizontal centrifugal pump set on its baseplate: volute, coupling guard, finned motor, flanged suction and discharge. Along x */
export function pump(f = ''): Prop {
  const p = new Prop();
  p.add('castIron', at(cbox(2.6, 0.2, 0.9, 0.03), 0, 0.1, 0));
  p.add('paintTeal', at(lathe([[0, -0.2], [0.45, -0.2], [0.55, -0.1], [0.55, 0.1], [0.45, 0.2], [0, 0.2]], 24), -0.8, 0.75, 0, 0, 0, Math.PI / 2));
  p.add('paintTeal', at(cbox(0.5, 0.35, 0.5, 0.04), -0.8, 0.38, 0));
  p.add('castIron3', at(cyl(0.18, 0.6, 16), -0.8, 1.35, 0), at(cyl(0.26, 0.06, 16), -0.8, 1.66, 0)); // discharge up
  p.add('castIron3', at(cyl(0.2, 0.4, 16), -1.25, 0.75, 0, 0, 0, Math.PI / 2), at(cyl(0.28, 0.06, 16), -1.45, 0.75, 0, 0, 0, Math.PI / 2));
  p.add('paintYellow2', at(cbox(0.45, 0.4, 0.42, 0.04), -0.25, 0.75, 0)); // coupling guard
  p.add('hullDark', at(cyl(0.36, 1.1, 20), 0.55, 0.75, 0, 0, 0, Math.PI / 2), at(fins(9, 0.8, 0.05, 0.02, 0.1), 0.55, 0.75, 0, 0, 0, Math.PI / 2));
  p.add('hullDark', at(cbox(0.3, 0.25, 0.3, 0.03), 0.55, 1.2, 0), at(cbox(1.0, 0.12, 0.6, 0.02), 0.55, 0.36, 0));
  p.solid([0, 0.6, 0], [1.4, 0.6, 0.5]);
  return p.tint(f);
}
/** a wall hose reel: bracket, drum, coiled hose, the nozzle hanging. Wall at local z = 0, faces -z */
export function hoseReel(f = ''): Prop {
  const p = new Prop();
  p.add('paintYellow2', at(cbox(0.6, 0.7, 0.06, 0.01), 0, 1.4, -0.03));
  p.add('steel', at(cyl(0.05, 0.5, 10), 0, 1.4, -0.3, Math.PI / 2));
  for (const z of [-0.12, -0.5]) p.add('paintYellow2', at(cyl(0.34, 0.03, 24), 0, 1.4, z, Math.PI / 2));
  for (let k = 0; k < 4; k++) p.add('rubber', at(torus(0.2 + k * 0.03, 0.025, 6, 24), 0, 1.4, -0.18 - k * 0.08));
  p.add('rubber', sag([0.0, 1.06, -0.3], [0.35, 0.6, -0.4], -0.1, 0.025, 8));
  p.add('heatSteel', rod([0.35, 0.6, -0.4], [0.4, 0.3, -0.42], 0.03, 8));
  return p.tint(f);
}
/** a 200 litre drum: rolling hoops, bung, dents. lying = on its side */
export function drum(mat: string, lying = false): Prop {
  const p = new Prop();
  p.add(mat, lathe([[0, 0], [0.28, 0], [0.29, 0.02], [0.29, 0.86], [0.28, 0.88], [0, 0.88]], 20));
  for (const y of [0.3, 0.58]) p.add(mat, at(torus(0.295, 0.012, 4, 24), 0, y, 0, Math.PI / 2));
  p.add('steel', at(cyl(0.035, 0.02, 8), 0.15, 0.885, 0.05));
  if (lying) { p.turn(Math.PI / 2, 0, 0, 0, 0.29, -0.44); p.solid([0, 0.29, 0], [0.3, 0.29, 0.45]); } else p.solid([0, 0.44, 0], [0.3, 0.44, 0.3]);
  return p;
}

// ================================================================== TOOL CRIB
/** a lockable wire-mesh tool cage: posts, mesh walls, a door with a padlock, shelves of tools. Faces -z */
export function toolCage(w = 2.4, o: { open?: boolean; f?: string } = {}): Prop {
  const p = new Prop(), D = 0.9, H = 2.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('paintYellow2', at(cbox(0.06, H, 0.06, 0.01), sx * w / 2, H / 2, sz * D / 2));
  p.add('grate', at(cbox(w, H, 0.02, 0.004), 0, H / 2, D / 2), at(cbox(0.02, H, D, 0.004), -w / 2, H / 2, 0), at(cbox(0.02, H, D, 0.004), w / 2, H / 2, 0));
  if (o.open) p.add('grate', at(cbox(w * 0.5, H - 0.1, 0.02, 0.004), -w * 0.5, H / 2, -D / 2 - w * 0.22, 0, 1.2));
  else { p.add('grate', at(cbox(w - 0.1, H - 0.1, 0.02, 0.004), 0, H / 2, -D / 2)); p.add('steel', at(cbox(0.08, 0.1, 0.04, 0.01), 0.1, 1.1, -D / 2 - 0.03)); p.add('heatSteel', at(torus(0.035, 0.008, 4, 10, Math.PI), 0.1, 1.17, -D / 2 - 0.03)); }
  for (const y of [0.5, 1.2, 1.9]) {
    p.add('hullDark', at(cbox(w - 0.1, 0.03, D - 0.1, 0.005), 0, y, 0));
    for (let k = 0; k < 6; k++) {
      const x = -w / 2 + 0.3 + k * (w - 0.5) / 5;
      if ((k + y * 3) % 4 < 1) continue;
      if (k % 3 === 0) p.add('paintTeal', at(taper(0.32, 0.18, 0.2, 0.3, 0.16, 0.01), x, y + 0.1, 0.1)); // tool box
      else if (k % 3 === 1) p.add('hullDark', at(cyl(0.06, 0.28, 12), x, y + 0.05, -0.1, 0, 0, Math.PI / 2), at(cbox(0.1, 0.12, 0.1, 0.02), x + 0.15, y + 0.06, -0.1)); // grinder
      else p.add('heatSteel', at(cbox(0.42, 0.02, 0.05, 0.005), x, y + 0.03, -0.05, 0, 0.3), at(cbox(0.35, 0.02, 0.04, 0.005), x + 0.05, y + 0.05, 0.12, 0, -0.2)); // spanners
    }
  }
  // pegboard of hanging wrenches on the back wall
  for (let k = 0; k < 8; k++) p.add('heatSteel', at(cbox(0.03, 0.3 + k * 0.03, 0.01, 0.004), -w / 2 + 0.3 + k * 0.25, 2.1 - k * 0.01, D / 2 - 0.05));
  p.solid([0, H / 2, 0], [w / 2, H / 2, D / 2]);
  return p.tint(o.f ?? '');
}

// ================================================================== STRUCTURE: catwalks, stairs, rails, mains
/** a guard rail from a to b on a deck at height a[1]: posts, handrail, knee rail, toe board. collide: an invisible wall so you can't fall */
export function railing(b: LevelBuilder, a: V3, c: V3, o: { collide?: boolean; mat?: string } = {}) {
  const A = vec(a), C = vec(c), L = A.distanceTo(C), n = Math.max(1, Math.round(L / 1.6)), M = o.mat ?? 'paintYellow2';
  for (let i = 0; i <= n; i++) { const P = A.clone().lerp(C, i / n); b.geo(M, rod([P.x, P.y, P.z], [P.x, P.y + 1.05, P.z], 0.024, 6)); }
  b.geo(M, rod([A.x, A.y + 1.05, A.z], [C.x, C.y + 1.05, C.z], 0.028, 8));
  b.geo(M, rod([A.x, A.y + 0.55, A.z], [C.x, C.y + 0.55, C.z], 0.018, 6));
  b.geo('hullDark', bar([A.x, A.y + 0.06, A.z], [C.x, C.y + 0.06, C.z], 0.012, 0.12, 0.003));
  if (o.collide !== false) {
    // follows the rail's slope (a stair's rail climbs with it), so it guards the whole flight, top to bottom
    const mid = A.clone().add(C).multiplyScalar(0.5), dx = C.x - A.x, dz = C.z - A.z;
    const q = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-dz, dx))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan2(C.y - A.y, Math.hypot(dx, dz))));
    b.physics.addStaticBox(new THREE.Vector3(mid.x, mid.y + 0.6, mid.z), new THREE.Vector3(L / 2, 0.6, 0.04), q);
  }
}
/** a guard rail from a to c with openings: each gap is a point on the rail line and the clear width there */
export function railRun(b: LevelBuilder, a: V3, c: V3, gaps: { at: [number, number]; w: number }[] = []) {
  const A = vec(a), C = vec(c), L = Math.hypot(C.x - A.x, C.z - A.z), dx = (C.x - A.x) / L, dz = (C.z - A.z) / L;
  const P = (t: number): V3 => [A.x + dx * t, A.y + ((C.y - A.y) * t) / L, A.z + dz * t];
  const cuts = gaps.map((g) => {
    const t = (g.at[0] - A.x) * dx + (g.at[1] - A.z) * dz, off = Math.abs((g.at[0] - A.x) * -dz + (g.at[1] - A.z) * dx);
    return off < 0.5 && t > -g.w / 2 && t < L + g.w / 2 ? [t - g.w / 2, t + g.w / 2] as const : null;
  }).filter((x): x is readonly [number, number] => !!x).sort((p, q) => p[0] - q[0]);
  let t0 = 0;
  for (const [g0, g1] of cuts) { if (g0 - t0 > 0.3) railing(b, P(t0), P(Math.min(g0, L))); t0 = Math.max(t0, g1); }
  if (L - t0 > 0.3) railing(b, P(t0), P(L));
}
/**
 * A catwalk along a polyline at height y: checker-plate or grating deck on cross-members, a stringer either side, rails
 * on the sides named in `rails` ('l'/'r' looking along the path; per segment, or one value for all). `gaps` open the
 * rails where a stair landing or a balcony joins (points on the rail line); `ends` closes the two ends with a rail.
 */
export function catwalk(b: LevelBuilder, pts: [number, number][], y: number, w = 1.6, o: { rails?: string | string[]; deck?: string; supports?: number; mat?: string; gaps?: { at: [number, number]; w: number }[]; ends?: boolean } = {}) {
  const deck = o.deck ?? 'grate', M = o.mat ?? 'hullDark';
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i]!, [cx, cz] = pts[i + 1]!, L = Math.hypot(cx - ax, cz - az), dx = (cx - ax) / L, dz = (cz - az) / L, nx = -dz, nz = dx;
    const ext = 0.5 * w; // run past the joint so turns close up
    const a2: V3 = [ax - dx * (i ? ext : 0), y, az - dz * (i ? ext : 0)], c2: V3 = [cx + dx * (i < pts.length - 2 ? ext : 0), y, cz + dz * (i < pts.length - 2 ? ext : 0)];
    const g = bar([a2[0], y - 0.04, a2[2]], [c2[0], y - 0.04, c2[2]], w, 0.08, 0.005);
    b.solid(deck, g, 'hull');
    for (const s of [-1, 1]) b.geo(M, bar([a2[0] + nx * s * (w / 2 + 0.04), y - 0.14, a2[2] + nz * s * (w / 2 + 0.04)], [c2[0] + nx * s * (w / 2 + 0.04), y - 0.14, c2[2] + nz * s * (w / 2 + 0.04)], 0.08, 0.26, 0.008));
    for (let t = 0.6; t < L; t += 1.5) b.geo(M, at(cbox(w, 0.08, 0.08, 0.01), ax + dx * t, y - 0.2, az + dz * t, 0, Math.atan2(-dz, dx) + Math.PI / 2));
    const r = Array.isArray(o.rails) ? o.rails[i] ?? '' : o.rails ?? 'lr';
    for (const [ch, s] of [['l', 1], ['r', -1]] as const) if (r.includes(ch)) railRun(b, [ax + nx * s * (w / 2), y, az + nz * s * (w / 2)], [cx + nx * s * (w / 2), y, cz + nz * s * (w / 2)], o.gaps);
    if (o.ends) for (const [ex, ez, end] of [[ax, az, i === 0], [cx, cz, i === pts.length - 2]] as const) if (end) railing(b, [ex + nx * (w / 2), y, ez + nz * (w / 2)], [ex - nx * (w / 2), y, ez - nz * (w / 2)]);
    if (o.supports && y > 0.5) for (let t = 0; t <= L + 0.01; t += o.supports) { const px = ax + dx * Math.min(t, L), pz = az + dz * Math.min(t, L); b.column(px, pz, 0, y - 0.18, 0.22, 'hullDark', Math.atan2(-dz, dx)); }
  }
}
/**
 * A steel stair from a (bottom of the flight, on the lower floor) to c (top landing edge): open treads on stringers with
 * handrails. Walked as a smooth slope: a hidden ramp collider under the tread nosings, so you never snag on a step.
 */
export function stair(b: LevelBuilder, a: V3, c: V3, w = 1.6, o: { rails?: 'lr' | 'l' | 'r' | ''; mat?: string } = {}) {
  const A = vec(a), C = vec(c), d = C.clone().sub(A), H = d.y, run = Math.hypot(d.x, d.z), n = Math.max(2, Math.round(H / 0.2));
  const dx = d.x / run, dz = d.z / run, nx = -dz, nz = dx, yaw = Math.atan2(-dz, dx), M = o.mat ?? 'paintYellow2';
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = A.x + d.x * t, z = A.z + d.z * t, yy = A.y + (H * (i + 1)) / n;
    b.geo('checker', at(cbox(w - 0.1, 0.04, run / n + 0.04, 0.006), x, yy - 0.02, z, 0, yaw + Math.PI / 2));
    b.geo('paintYellow', at(cbox(w - 0.1, 0.02, 0.04, 0.004), x - dx * (run / n / 2 - 0.02), yy - 0.005, z - dz * (run / n / 2 - 0.02), 0, yaw + Math.PI / 2)); // yellow nosing
  }
  for (const s of [-1, 1]) b.geo(M, bar([A.x + nx * s * w / 2, A.y - 0.05, A.z + nz * s * w / 2], [C.x + nx * s * w / 2, C.y - 0.05, C.z + nz * s * w / 2], 0.06, 0.3, 0.008));
  // the walking surface
  const g = new THREE.BoxGeometry(w, 0.1, A.distanceTo(C) + 0.1); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), d, UP)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.PI));
  const up = UP.clone().applyQuaternion(q), mid = A.clone().add(C).multiplyScalar(0.5).addScaledVector(up, -0.05);
  b.physics.addStaticBox(mid, new THREE.Vector3(w / 2, 0.05, (A.distanceTo(C) + 0.1) / 2), q); void g;
  b.surface([Math.min(A.x, C.x) - w / 2, A.y, Math.min(A.z, C.z) - w / 2], [Math.max(A.x, C.x) + w / 2, C.y, Math.max(A.z, C.z) + w / 2], 'checker', A.y);
  const r = o.rails ?? 'lr';
  for (const [ch, s] of [['l', 1], ['r', -1]] as const) if (r.includes(ch)) railing(b, [A.x + nx * s * (w / 2 + 0.03), A.y, A.z + nz * s * (w / 2 + 0.03)], [C.x + nx * s * (w / 2 + 0.03), C.y, C.z + nz * s * (w / 2 + 0.03)]);
}
/** a big lagged coolant main through a run of points: cladding with bands, flanges every 4 m, frost on the cold sections */
export function main(b: LevelBuilder, pts: V3[], r = 0.45, o: { mat?: string; flangeMat?: string; brackets?: boolean } = {}) {
  const M = o.mat ?? 'cladding', FM = o.flangeMat ?? 'castIron3';
  for (let i = 0; i + 1 < pts.length; i++) {
    const A = vec(pts[i]!), C = vec(pts[i + 1]!), L = A.distanceTo(C), d = C.clone().sub(A).normalize();
    b.geo(M, along(zcyl(r, L + (i + 2 < pts.length ? r : 0), 24), A.toArray() as V3, C.clone().addScaledVector(d, i + 2 < pts.length ? r : 0).toArray() as V3));
    for (let t = 2; t < L - 0.5; t += 4) { const P = A.clone().addScaledVector(d, t); b.geo(FM, along(zcyl(r * 1.22, 0.12, 24), P.clone().addScaledVector(d, -0.06).toArray() as V3, P.clone().addScaledVector(d, 0.06).toArray() as V3)); }
    if (i > 0) b.geo(FM, at(sphere(r * 1.08, 20, 14), A.x, A.y, A.z)); // elbow
    if (o.brackets) for (let t = 1; t < L; t += 6) { const P = A.clone().addScaledVector(d, t); b.geo('hullDark', at(cbox(r * 2.6, 0.12, 0.3, 0.01), P.x, P.y - r - 0.06, P.z, 0, Math.atan2(-d.z, d.x))); }
  }
}
/** a section of rail track (two rails on sleepers) from a to b at floor height y */
export function rails(b: LevelBuilder, a: [number, number], c: [number, number], y = 0, gauge = 1.8) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, nx = -dz, nz = dx;
  for (const s of [-1, 1]) b.geo('heatSteel3', ibeam([a[0] + nx * s * gauge / 2, y + 0.06, a[1] + nz * s * gauge / 2], [c[0] + nx * s * gauge / 2, y + 0.06, c[1] + nz * s * gauge / 2], 0.14, 0.09, 0.025, 0.02));
  for (let t = 0.3; t < L; t += 0.9) b.geo('castIron', at(cbox(gauge + 0.5, 0.05, 0.22, 0.01), a[0] + dx * t, y + 0.0, a[1] + dz * t, 0, Math.atan2(-dz, dx) + Math.PI / 2));
}
/** a slag pot on its four-wheeled carriage: the conical pot sits in a ring cradle with trunnion arms */
export function slagPot(f = ''): Prop {
  const p = new Prop();
  p.add('castIron', at(cbox(2.2, 0.35, 3.0, 0.04), 0, 0.55, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('castIron3', at(cyl(0.34, 0.18, 18), sx * 0.9, 0.34, sz * 1.1, 0, 0, Math.PI / 2));
  p.add('castIron2', lathe([[0, 0.7], [0.6, 0.72], [0.9, 0.9], [1.35, 2.3], [1.42, 2.4], [1.3, 2.42], [0.85, 1.05], [0, 1.0]], 32));
  p.add('slag2', at(cyl(1.25, 0.06, 28), 0, 2.2, 0));
  p.add('castIron', at(torus(1.25, 0.1, 6, 32), 0, 1.75, 0, Math.PI / 2));
  for (const s of [-1, 1]) p.add('castIron3', at(cyl(0.16, 0.5, 14), s * 1.45, 1.75, 0, 0, 0, Math.PI / 2));
  p.solid([0, 1.2, 0], [1.4, 1.2, 1.5]);
  return p.tint(f);
}
/** a scrap skip: a tapered steel box half-full of returns (sprues, runners, broken castings) */
export function skip(f = '', seed = 1): Prop {
  const p = new Prop();
  let r = seed * 3.3; const rnd = () => (r = (r * 16807 + 5) % 2147483647) / 2147483647;
  p.add('paintYellow2', at(taper(2.0, 1.1, 1.4, 2.4, 1.6, 0.03), 0, 0.55, 0));
  p.add('hullDark', at(cbox(2.5, 0.08, 1.7, 0.02), 0, 1.12, 0));
  for (const s of [-1, 1]) p.add('heatSteel', at(torus(0.12, 0.03, 6, 12, Math.PI), s * 1.22, 0.95, 0, 0, Math.PI / 2));
  for (let k = 0; k < 28; k++) {
    const x = (rnd() - 0.5) * 2.0, z = (rnd() - 0.5) * 1.2, y = 0.95 + rnd() * 0.3;
    p.add(rnd() < 0.5 ? 'castIron2' : 'castIron', rnd() < 0.5 ? at(cbox(0.3 + rnd() * 0.4, 0.08, 0.1, 0.02), x, y, z, rnd() * 3, rnd() * 3, rnd()) : at(cyl(0.06, 0.3 + rnd() * 0.3, 8), x, y, z, rnd() * 3, 0, rnd() * 3));
  }
  p.solid([0, 0.6, 0], [1.2, 0.6, 0.8]);
  return p.tint(f);
}

// ================================================================== REPAIR LINE
/** a welding robot posed at joint angles [turret yaw, shoulder, elbow, wrist] (radians), assembled into one Prop */
export const WELD = { turretY: 0.6, shoulderY: 0.55, upper: 1.25, wrist: [0, 0.05, -1.04] as V3 };
export function weldArm(a: [number, number, number, number]): Prop {
  const P = weldArmParts(), out = new Prop();
  const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  const Ry = (r: number) => new THREE.Matrix4().makeRotationY(r), Rx = (r: number) => new THREE.Matrix4().makeRotationX(r);
  const mt = T(0, WELD.turretY, 0).multiply(Ry(a[0])), mu = mt.clone().multiply(T(0, WELD.shoulderY, 0)).multiply(Rx(a[1]));
  const mf = mu.clone().multiply(T(0, WELD.upper, 0)).multiply(Rx(a[2])), mw = mf.clone().multiply(T(...WELD.wrist)).multiply(Rx(a[3]));
  for (const [prop, m] of [[P.base, new THREE.Matrix4()], [P.turret, mt], [P.upper, mu], [P.fore, mf], [P.torch, mw]] as const) for (const part of prop.parts) out.add(part.mat, part.g.clone().applyMatrix4(m));
  out.solid([0, 0.5, 0], [0.45, 0.5, 0.45]);
  return out;
}
/**
 * A robot chassis on the repair line's conveyor hook: hook trolley at the origin (on the track), hanging below it.
 * v 0: a complete torso waiting for its arms; 1: front plates off, the frame and cabling showing; 2: a bare frame and head.
 */
export function chassis(v: number): Prop {
  const p = new Prop(), W = 'robotWhite', K = 'hullDark';
  p.add(K, at(cbox(0.36, 0.18, 0.5, 0.03), 0, 0.1, 0));
  for (const s of [-1, 1]) p.add('steel', at(cyl(0.08, 0.06, 12), s * 0.12, 0.22, 0, 0, 0, Math.PI / 2));
  p.add('steel', rod([0, 0, 0], [0, -0.75, 0], 0.03, 6), at(cbox(0.9, 0.08, 0.1, 0.01), 0, -0.78, 0));
  for (const s of [-1, 1]) p.add('chain', rod([s * 0.42, -0.8, 0], [s * 0.3, -1.25, 0], 0.016, 5));
  const Y = -2.35; // chassis hips
  // spine frame and the pelvis
  p.add(K, at(cbox(0.18, 1.1, 0.14, 0.02), 0, Y + 0.65, 0.12), at(cbox(0.55, 0.18, 0.36, 0.03), 0, Y, 0));
  if (v < 2) {
    p.add(W, prof([[-0.3, Y + 0.26], [0.2, Y + 0.26], [0.32, Y + 0.48], [0.3, Y + 0.78], [0.18, Y + 0.95], [-0.26, Y + 0.96], [-0.36, Y + 0.7], [-0.36, Y + 0.42]], v === 0 ? 1.0 : 0.6, 0.04).translate(0, 0, 0));
    if (v === 1) { for (let k = 0; k < 4; k++) p.add('rubber', sag([-0.2 + k * 0.12, Y + 0.9, -0.2], [-0.25 + k * 0.15, Y + 0.3, -0.25], -0.08, 0.015, 6)); p.add('steel', at(cbox(0.3, 0.3, 0.2, 0.02), 0, Y + 0.62, -0.05)); }
    p.add(K, at(cbox(0.3, 0.22, 0.3, 0.03), 0, Y + 1.1, -0.02));
  } else {
    for (const y of [0.35, 0.6, 0.85]) p.add(K, at(cbox(0.7, 0.05, 0.08, 0.01), 0, Y + y, 0.08));
    p.add(W, at(cbox(0.28, 0.26, 0.3, 0.05), 0, Y + 1.1, -0.02));
  }
  for (const s of [-1, 1]) {
    p.add('steel', at(sphere(0.1, 10, 8), s * 0.52, Y + 0.82, 0));
    if (v === 0) p.add(W, at(taper(0.18, 0.5, 0.2, 0.15, 0.18, 0.03), s * 0.56, Y + 0.5, 0.02));
    p.add(K, rod([s * 0.24, Y - 0.05, 0], [s * 0.26 + s * 0.04, Y - 0.62, 0.05], 0.07, 8)); // thigh stubs
    if (v !== 2) p.add(W, at(prof([[0.14, -0.08], [0.1, -0.44], [-0.08, -0.48], [-0.14, -0.1]], 0.05, 0.01), s * 0.35, Y, 0));
  }
  return p;
}
/** the empty fabrication cradle in the tool crib: a machined bed with clamp jaws, a lit pad, nothing in it */
export function fabCradle(): Prop {
  const p = new Prop();
  p.add('castIron3', at(cbox(1.6, 0.9, 1.1, 0.05), 0, 0.45, 0));
  p.add('hullDark', at(cbox(1.7, 0.08, 1.2, 0.02), 0, 0.94, 0));
  for (const s of [-1, 1]) { p.add('steel', at(cbox(0.12, 0.3, 0.7, 0.02), s * 0.55, 1.13, 0)); p.add('heatSteel3', rod([s * 0.75, 0.98, 0], [s * 0.62, 1.2, 0], 0.03, 8)); }
  p.add('emi_5fe3f0_1.1', at(cyl(0.32, 0.015, 32), 0, 0.985, 0));
  p.add('steel', at(cbox(0.08, 1.4, 0.08, 0.01), 0, 1.65, 0.55), at(cbox(0.7, 0.08, 0.08, 0.01), 0, 2.32, 0.55), at(cyl(0.08, 0.2, 12), 0, 2.2, 0.3, Math.PI / 2 - 0.5));
  p.solid([0, 0.5, 0], [0.85, 0.5, 0.6]);
  return p;
}

// ================================================================== SAND HEAPS
/**
 * A heap of moulding sand dumped and half dug out: an irregular, slumped outline, the crest pushed off-centre, a
 * shovel cut on one side, toe lobes where it slid, lumps and spilled clods. Its shading is baked into vertex colours
 * (the sand itself is near-black): a pale dried crust on the crest and ridges, damp dark toe and hollows, the cut face
 * fresh and banded with the layers it was dumped in, downhill slump streaks. So the form reads from across the hall.
 */
export function sandHeap(b: LevelBuilder, x: number, z: number, r: number, h: number, seed = 1) {
  const mat = b.derive('sandHeap', 'sand', (m) => { const c = m.clone(); c.vertexColors = true; c.name = 'sandHeap'; return c; });
  const R = 26, S = 48, rnd = ((a: number) => () => (a = (a * 16807) % 2147483647) / 2147483647)(Math.floor(seed * 7919) + 11);
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], cutA = rnd() * 6.28, crest: [number, number] = [(rnd() - 0.5) * r * 0.35, (rnd() - 0.5) * r * 0.35];
  const rim = (a: number) => r * (1 + 0.16 * Math.sin(2 * a + ph[0]!) + 0.09 * Math.sin(3 * a + ph[1]!) + 0.05 * Math.sin(7 * a + ph[2]!));
  const lump = (px: number, pz: number) => Math.sin(px * 3.1 + ph[3]!) * Math.sin(pz * 2.7 - ph[0]!) * 0.05 + Math.sin(px * 9.3 + pz * 7.1) * 0.018;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) {
    const a = (j / S) * Math.PI * 2, rho = (i / R) * 1.08, rr = rim(a) * rho;
    // pull the summit toward the off-centre crest (strongest at the middle)
    const px = x + Math.cos(a) * rr + crest[0] * (1 - Math.min(1, rho)), pz = z + Math.sin(a) * rr + crest[1] * (1 - Math.min(1, rho));
    const q = Math.min(1, rho);
    let y = h * Math.pow(Math.max(0, 1 - Math.pow(q, 1.7)), 0.85); // rounded crest, slopes at the angle of repose
    y += h * 0.1 * Math.exp(-((q - 0.82) ** 2) / 0.008) * Math.max(0, Math.sin(3 * a + ph[1]!)); // toe lobes where it slid
    y += lump(px, pz) * (0.4 + q) * Math.min(1, h);
    // the shovel cut: a steep scooped face on one side
    const da = Math.atan2(Math.sin(a - cutA), Math.cos(a - cutA)), inCut = Math.max(0, 1 - Math.abs(da) / 0.7) * Math.max(0, Math.min(1, (q - 0.25) / 0.3));
    const cutY = h * (0.15 + 0.9 * Math.max(0, 0.75 - q));
    let cut = 0; if (inCut > 0 && y > cutY) { cut = inCut; y = y * (1 - inCut) + cutY * inCut; }
    if (rho > 1) y = -0.06 * (rho - 1) / 0.08; // the skirt tucks under the floor: no seam
    pos.push(px, y, pz);
    // baked shading
    const crust = Math.max(0, 1 - q * 1.6) * 0.9 + Math.max(0, lump(px, pz)) * 6;
    const toe = Math.max(0, (q - 0.7) / 0.3);
    const streak = 0.92 + 0.08 * Math.sin(a * 37 + Math.sin(a * 5 + ph[2]!) * 3);
    const band = cut > 0.2 ? 0.8 + 0.25 * Math.sin(y * 38) : 1;
    let k = (1 + crust * 0.9) * (1 - toe * 0.35) * streak * band;
    if (cut > 0.2) k *= 0.78; // fresh, damp
    col.push(k * 1.04, k, k * 0.94);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
    const a = i * S + j, bq = i * S + ((j + 1) % S), c = (i + 1) * S + j, d = (i + 1) * S + ((j + 1) % S);
    idx.push(a, bq, c, bq, d, c); // counter-clockwise seen from above: faces up
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals(); // smooth, before the builder flattens the index
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  b.solid(mat, g, 'mesh');
  // spilled clods round the toe
  for (let k = 0; k < Math.round(r * 9); k++) {
    const a = rnd() * 6.28, d = rim(a) * (1.02 + rnd() * 0.3), s = 0.05 + rnd() * 0.09;
    b.geo('sand', at(sphere(s, 7, 5), x + Math.cos(a) * d, s * 0.35, z + Math.sin(a) * d, rnd(), rnd() * 6, 0, [1, 0.6, 1.1]));
  }
}
