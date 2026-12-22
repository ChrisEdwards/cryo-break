// Years of ice on a hanging coil rack. The rack is a prism of finned coil rows; the ice is a skin round it, displaced
// outwards by what makes such ice look heavy: a fat bar of frost on every coil row with a dark slot under it, lobes that
// run down through the rows, and slow swells that close the slots in one place and leave the coil bare in the next.
// Icicles fringe every bar, and hang long from the foot. Underneath, the skin curls in as a rim round open coil: rows of
// frozen pipe with dark fin between them, each with its own icicles.
// Two builds of each rack share one shape, sampled finely for whoever stands under it and coarsely from across the room.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { icicleLoop, icicleRow, icicles, type Icicle } from './icicles';
import { roundLoop, type Loop } from './ice-sheet';
import { hoarfrost } from './materials/hoarfrost';
import { makeRng, smooth } from './materials/noise';

export interface CoilIceDef {
  plan: Loop; bottom: number; top: number; seed: number;
  /** Metres from one coil row to the next. */
  row?: number;
  /** Overall thickness, 1 as in the Coil Vault. */
  weight?: number;
  /** Nothing hangs below `bottom` within `r` of here: something clings to it. */
  clear?: { x: number; z: number; r: number };
  /** Edge of one cell of the skin, close to. */
  detail?: number;
  /** Beyond this many metres from its middle the coarse build takes over. */
  near?: number;
}
const TAU = Math.PI * 2;
/** How far up inside the rim the open coil sits. */
const UNDER = 0.3;

/** Smooth lattice noise, -1..1. `period` wraps the first axis. */
function lattice(seed: number, period: number) {
  const hash = (i: number, j: number) => { const v = Math.sin(((i % period + period) % period) * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  return (u: number, v: number) => {
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
    return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
  };
}

export function coilIce(def: CoilIceDef) {
  const lod = new THREE.LOD(), detail = def.detail ?? 0.11, n = def.plan.length;
  const x = def.plan.reduce((t, p) => t + p[0] / n, 0), y = (def.bottom + def.top) / 2, z = def.plan.reduce((t, p) => t + p[1] / n, 0);
  lod.name = 'Coil rack';
  lod.position.set(x, y, z);
  for (const [far, from] of [[false, 0], [true, def.near ?? 13.5]] as const) {
    const rack = buildRack({ ...def, detail: far ? 0.2 : detail }, far);
    rack.position.set(-x, -y, -z);
    lod.addLevel(rack, from, 0.08);
  }
  return lod;
}

function buildRack({ plan, bottom, top, seed, row = 0.92, weight = 1, clear, detail = 0.11 }: CoilIceDef, far: boolean) {
  const root = new THREE.Group(), random = makeRng(seed * 977 + 5);
  // Keep the rack's flat faces and round only its corners.
  const outline = roundLoop(plan.flatMap(([x, z], i): Loop => {
    const [u, w] = plan[(i + 1) % plan.length], d = Math.min(0.32, 0.45 / Math.hypot(u - x, w - z));
    return [d, 0.5, 1 - d].map((t) => [x + (u - x) * t, z + (w - z) * t]);
  }), 3);
  const curve = new THREE.CatmullRomCurve3(outline.map(([x, z]) => new THREE.Vector3(x, 0, z)), true), length = curve.getLength();
  const n = Math.round(length / detail), points = curve.getSpacedPoints(n).slice(0, n);
  const area = outline.reduce((s, [x, z], i) => { const [u, w] = outline[(i + 1) % outline.length]; return s + x * w - u * z; }, 0);
  const out = points.map((_, i) => { const t = points[(i + 1) % n].clone().sub(points[(i + n - 1) % n]).normalize(); return area > 0 ? new THREE.Vector3(t.z, 0, -t.x) : new THREE.Vector3(-t.z, 0, t.x); });
  const centre = points.reduce((s, p) => s.addScaledVector(p, 1 / n), new THREE.Vector3());

  // Lobes: columns of ice, uneven in width, that wander as they come down and now and then run together. Broad ones give
  // the rack its outline from across the room, narrow ones crowd between them.
  const columns = (width: number, salt: number) => {
    const count = Math.round(length / width), hang = lattice(seed + salt, count);
    const lane = Array.from({ length: count }, (_, i) => ({ s: (i + 0.5 + (random() - 0.5) * 0.62) / count, strength: 0.25 + 0.75 * random(), run: random() }));
    return (at: number, y: number) => {
      let lobe = 0;
      lane.forEach(({ s, strength, run: start }, i) => {
        let d = Math.abs(((at - s) % 1 + 1) % 1); d = Math.min(d, 1 - d) * count;
        if (d >= 0.95) return;
        // Each one swells as it comes down, ends in a heavy round foot, and another starts out of the wall under it.
        const run = ((y / (width * (3.2 + 4 * strength)) + start + 0.12 * hang(i, y / (width * 1.5))) % 1 + 1) % 1, foot = run < 0.09 ? (run / 0.09) ** 0.55 : 1 - 0.62 * smooth(0.12, 1, run);
        const wide = 0.40 + 0.5 * foot * (0.7 + 0.3 * strength);
        if (d < wide) lobe = Math.max(lobe, (1 - (d / wide) ** 2) ** 0.6 * (0.4 + 0.6 * strength) * foot);
      });
      return lobe;
    };
  };
  const broad = columns(1.15, 6), narrow = columns(0.42, 7);
  const swell = lattice(seed + 1, Math.round(length / 2.4)), wander = lattice(seed + 2, Math.round(length / 0.9)), rough = lattice(seed + 3, Math.round(length / 0.21)), pit = lattice(seed + 4, Math.round(length / 0.5));
  const [ks, kw, kr, kp] = [2.4, 0.9, 0.21, 0.5].map((size) => Math.round(length / size));
  const high = top - bottom;
  const skin = (s: number, y: number) => {
    const mass = 0.5 + 0.5 * swell(s * ks, y / 3.1) + 0.24 * swell(s * ks * 2 + 7, y / 1.4);
    const at = s + (0.018 * wander(s * kw, y / 1.3) + 0.012 * wander(s * kw + 5, y / 0.45)) * (18 / length);
    const big = broad(at, y), small = narrow(at, y), lobe = Math.min(1, big * 0.72 + small * 0.42);
    // One fat bar of frost to a coil row, with its lip lowest and roundest, and a dark slot between it and the next.
    // Rows drift out of line under the weight, and where the ice is heaviest the slots have closed.
    const r = ((y - bottom) / row + 0.05 * wander(s * kw + 2, 3) + 0.10 * wander(s * kw, y / 2.2) + 0.05 * rough(s * kr, 3) + 100) % 1;
    const bar = smooth(0.0, 0.15, r) * (1 - smooth(0.46, 0.74, r)), bury = smooth(0.66, 0.98, mass), skirt = Math.max(bar * (1 - 0.18 * r), bury * 0.72);
    const heavy = smooth(0.16, 0.78, mass);
    const fine = rough(s * kr, y / 0.19) * 0.6 + rough(s * kr * 2 + 3, y / 0.1) * 0.4;
    const push = -0.2 + weight * (skirt * (0.25 + 0.10 * heavy + small * 0.10 + big * (0.05 + 0.2 * heavy)) + bury * big * 0.2 + 0.05 * fine * (0.3 + skirt));
    const hollow = Math.min(1, Math.max(0, (1 - skirt) * 1.15 + (1 - small) * 0.18 - 0.14 + 0.1 * pit(s * kp, y / 0.4)));
    // Clear ridges where water still runs: the crests of the strongest lobes, and the drip lip of a skirt.
    const glass = smooth(0.35, 0.8, big) * bury * smooth(-0.25, 0.35, pit(s * kp + 9, y / 1.7)) * 0.9;
    return { push, hollow, glass: Math.min(1, glass) };
  };

  const uv: number[] = [], tiles = Math.max(1, Math.round(length / 2.2)) * 2.2;
  const at: number[] = [], color: number[] = [], index: number[] = [], rows = Math.round(high / (detail * 0.85)), rings = far ? 4 : 7, lump = lattice(seed + 9, 1e6);
  const clearAt = (x: number, z: number) => clear ? smooth(clear.r * 0.6, clear.r * 1.35, Math.hypot(x - clear.x, z - clear.z)) : 1;
  const edge: number[] = [];
  for (let j = 0; j <= rows + rings; j++) for (let column = 0; column <= n; column++) {
    const i = column % n, s = i / n, p = points[i], y = bottom + high * Math.min(1, (rows - Math.min(j, rows)) / rows), { push, hollow, glass } = skin(s, y);
    uv.push(column / n * tiles, y - Math.max(0, j - rows) * 0.1);
    if (j <= rows) {
      if (j === rows) edge[i] = push;
      at.push(p.x + out[i].x * push, y, p.z + out[i].z * push);
      // Frost gathers in the hollows and on the shoulders; the thin parts and the wet ridges go without.
      color.push(0.62 + 0.3 * hollow - glass * 0.7, hollow, glass);
    } else {
      // Curl under in a heavy rim, then up inside it to the open coil.
      const k = (j - rows) / rings, inwards = 0.3 * k, round = Math.sin(Math.min(1, k * 1.25) * Math.PI);
      const ex = p.x + out[i].x * edge[i] * (1 - k), ez = p.z + out[i].z * edge[i] * (1 - k), x = ex + (centre.x - ex) * inwards, z = ez + (centre.z - ez) * inwards;
      const bag = round * (0.12 + 0.14 * lump(x * 0.9, z * 0.9) + 0.1 * lump(x * 2.6 + 9, z * 2.6)) * clearAt(x, z);
      at.push(x, bottom - bag + UNDER * smooth(0.55, 1, k), z);
      color.push(0.75, 0.55 * k, 0.1);
    }
  }
  for (let j = 0; j < rows + rings; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
    index.push(...(area > 0 ? [a, b, d, a, d, c] : [a, d, b, a, c, d]));
  }
  const ice = new THREE.BufferGeometry();
  ice.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  ice.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  ice.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ice.setIndex(index);
  ice.computeVertexNormals();
  // The first and last columns are the same place: give them the same normal, so no seam shows.
  const normal = ice.getAttribute('normal'), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let j = 0; j <= rows + rings; j++) {
    const a = j * (n + 1), b = a + n;
    v.fromBufferAttribute(normal, a).add(w.fromBufferAttribute(normal, b)).normalize();
    normal.setXYZ(a, v.x, v.y, v.z); normal.setXYZ(b, v.x, v.y, v.z);
  }
  const add = (mesh: THREE.Mesh, casts: boolean) => { mesh.castShadow = casts; mesh.receiveShadow = true; mesh.userData.shadowSet = true; root.add(mesh); return mesh; };
  add(new THREE.Mesh(ice, coilIceMaterial()), false).name = 'Coil ice';

  // The rack inside: finned coil, copper return bends at the corners, stainless posts and a drip gutter.
  const inner = outline.map(([x, z]): [number, number] => { const r = Math.hypot(x - centre.x, z - centre.z), k = 1 - 0.09 / r; return [centre.x + (x - centre.x) * k, centre.z + (z - centre.z) * k]; });
  const shape = new THREE.Shape(inner.map(([x, z]) => new THREE.Vector2(x, -z)));
  add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: high - UNDER, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, bottom + UNDER, 0), finMaterial()), true).name = 'Coil fins';
  const tubes: THREE.BufferGeometry[] = [], ring = new THREE.CatmullRomCurve3(inner.map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
  for (let y = bottom + row * 1.5; y < top; y += row) tubes.push(new THREE.TubeGeometry(ring, far ? 24 : 40, 0.028, far ? 3 : 5, true).translate(0, y, 0));
  add(new THREE.Mesh(mergeGeometries(tubes)!, tubeMaterial()), false).name = 'Coil tubes';

  // Hot-gas headers: bare copper up two corners, with a return bend at every coil row. The only warm colour on the rack.
  // Each comes out of the lowest row, climbs past the rack's head and goes over the top to the drum in the middle.
  const copper: THREE.BufferGeometry[] = [], drum = new THREE.Vector3(plan.reduce((t, p) => t + p[0] / plan.length, 0), top + 0.78, plan.reduce((t, p) => t + p[1] / plan.length, 0));
  plan.forEach(([x, z], i) => {
    if (i % 2) return;
    const [u, w] = plan[(i + 1) % plan.length], span = Math.hypot(u - x, w - z), tx = (u - x) / span, tz = (w - z) / span, sx = area > 0 ? tz : -tz, sz = area > 0 ? -tx : tx;
    const at = (along: number, outBy: number, y: number) => new THREE.Vector3(x + tx * along + sx * outBy, y, z + tz * along + sz * outBy), first = bottom + row * 0.62;
    copper.push(...bentPipe([at(0.72, -0.1, first), at(0.3, 0.4, first), at(0.3, 0.4, drum.y), drum], 0.075, 0.24, far));
    for (let y = first; y < top - row; y += row) {
      if (y > first) copper.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(0.3, 0.4, y), at(0.52, 0.42, y), at(0.66, 0.36, y + 0.05), at(0.7, 0.05, y + 0.06)]), far ? 4 : 10, 0.042, far ? 4 : 7));
      if (!far) copper.push(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10).translate(...at(0.3, 0.4, y + (y > first ? 0 : 0.3)).toArray()));
    }
  });
  add(new THREE.Mesh(mergeGeometries(copper)!, headerMaterial()), false).name = 'Coil headers';

  // Posts at the corners, a rail at the foot and a pipe up each corner, all white with frost.
  const steel: THREE.BufferGeometry[] = [];
  plan.forEach(([x, z], i) => {
    const [u, w] = plan[(i + 1) % plan.length], span = Math.hypot(u - x, w - z), yaw = Math.atan2(-(w - z), u - x), k = 1 + 0.03 / Math.hypot(x - centre.x, z - centre.z);
    const [px, pz] = [centre.x + (x - centre.x) * k, centre.z + (z - centre.z) * k];
    steel.push(new THREE.BoxGeometry(0.16, high, 0.16).rotateY(yaw).translate(px, bottom + high / 2, pz));
    steel.push(new THREE.CylinderGeometry(0.055, 0.055, high - 0.5, 7).translate(px + (px - centre.x) * 0.045, bottom + high / 2 + 0.25, pz + (pz - centre.z) * 0.045));
    steel.push(new THREE.BoxGeometry(span, 0.17, 0.13).rotateY(yaw).translate((x + u) / 2, bottom + 0.05, (z + w) / 2));
  });
  add(new THREE.Mesh(mergeGeometries(steel)!, frameMaterial()), false).name = 'Coil frame';

  // Icicles: long ones round the foot, short fringes under the heavier skirts.
  const bare = (x: number, _y: number, z: number) => clearAt(x, z) < 0.95, list: Icicle[] = [];
  const foot = points.filter((_, i) => i % 3 === 0).map((p, i): [number, number] => [p.x + out[i * 3].x * edge[i * 3] * 0.8, p.z + out[i * 3].z * edge[i * 3] * 0.8]);
  list.push(...icicleLoop(foot, bottom + 0.05, random, { gap: far ? [0.06, 0.2] : [0.03, 0.13], length: [0.2, 0.8], big: 0.2, bigLength: [0.8, 2.2], skip: bare }));
  if (!far) list.push(...icicleLoop(foot.map(([x, z]): [number, number] => [x + (centre.x - x) * 0.12, z + (centre.z - z) * 0.12]), bottom - 0.04, random, { gap: [0.16, 0.5], length: [0.1, 0.5], big: 0.2, bigLength: [0.6, 1.6], skip: bare }));

  // Open coil underneath: pipes run across the rack's short way, each swollen with ice and hung with icicles.
  const pipes: THREE.BufferGeometry[] = [], xs = inner.map(([x]) => x), x0 = Math.min(...xs), x1 = Math.max(...xs), lanes = Math.max(3, Math.round((x1 - x0) / 0.62));
  for (let i = 0; i < lanes; i++) {
    const x = x0 + (x1 - x0) * (i + 0.5) / lanes, cuts = inner.flatMap(([ax, az], k) => { const [cx, cz] = inner[(k + 1) % inner.length]; return (ax > x) === (cx > x) ? [] : [az + (cz - az) * (x - ax) / (cx - ax)]; });
    if (cuts.length < 2) continue;
    const z0 = Math.min(...cuts), z1 = Math.max(...cuts), y = bottom + UNDER - 0.1;
    const fat = (z: number) => (0.13 + 0.075 * lump(x * 5 + 3, z * 0.8) + 0.05 * lump(x * 5, z * 2.6) + (far ? 0 : 0.022 * lump(x * 9, z * 7))) * (0.62 + 0.38 * clearAt(x, z));
    pipes.push(frozenPipe(x, y, z0, z1, detail * 1.5, far ? 5 : 9, fat, (z, a) => lump(z * 3 + i * 7, a * 1.1)));
    list.push(...icicleRow([x, y - 0.1, z0 + 0.3], [x, y - 0.1, z1 - 0.3], random, { gap: far ? [0.16, 0.5] : [0.06, 0.24], length: [0.12, 0.42], big: 0.22, bigLength: [0.5, 1.7], skip: bare }));
  }
  add(new THREE.Mesh(mergeGeometries(pipes)!, coilIceMaterial()), false).name = 'Coil underside';
  const step = 4;
  if (!far) for (let j = 1; j < high / row; j++) for (let i = 0; i < n; i += step) {
    const y = bottom + j * row + 0.10 * row, { push } = skin(i / n, y), next = skin(((i + step) % n) / n, y).push;
    if (Math.min(push, next) < 0 || random() > 0.8) continue;
    const p = points[i], q = points[(i + step) % n], reach = push - 0.05, reachTo = next - 0.05;
    list.push(...icicleRow([p.x + out[i].x * reach, y, p.z + out[i].z * reach], [q.x + out[i].x * reachTo, y, q.z + out[i].z * reachTo], random,
      { gap: [0.06, 0.18], length: [0.08, 0.3], big: 0.08, bigLength: [0.32, 0.6] }));
  }
  if (far) {
    // From across the room a row's fringe is a strip of card with icicles cut out of it: thousands of points for two
    // triangles a stride. Whoever is near enough to see round one has the real ones.
    const curtains: { at: number[]; uv: number[]; index: number[]; color: number[] } = { at: [], uv: [], index: [], color: [] };
    for (let j = 1; j < high / row; j++) for (let i = 0; i < n; i++) {
      const y = bottom + (j + 0.12) * row, k = (i + 1) % n, a = skin(i / n, y + 0.12 * row).push - 0.05, c = skin(k / n, y + 0.12 * row).push - 0.05;
      if (Math.min(a, c) < -0.05) continue;
      const p = points[i], q = points[k], h = 0.4 + 0.16 * lump(i * 0.23 + j * 9, j), base = curtains.at.length / 3, u0 = i / n * Math.round(length / 1.1) + j * 0.37, u1 = (i + 1) / n * Math.round(length / 1.1) + j * 0.37;
      curtains.at.push(p.x + out[i].x * a, y, p.z + out[i].z * a, q.x + out[k].x * c, y, q.z + out[k].z * c, q.x + out[k].x * c, y - h, q.z + out[k].z * c, p.x + out[i].x * a, y - h, p.z + out[i].z * a);
      curtains.uv.push(u0, 1, u1, 1, u1, 0, u0, 0); curtains.color.push(0.7, 0, 0.3, 0.7, 0, 0.3, 0, 0, 1, 0, 0, 1);
      curtains.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const strip = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(curtains.at, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(curtains.uv, 2)).setAttribute('color', new THREE.Float32BufferAttribute(curtains.color, 3));
    strip.setIndex(curtains.index); strip.computeVertexNormals();
    add(new THREE.Mesh(strip, curtainMaterial()), false).name = 'Coil fringe';
  }
  root.add(icicles(list, { seed, long: far ? Infinity : 0.6 }));
  root.userData.icicles = list;
  return root;
}

/** Straight pipe between the points, turning at each on an elbow of radius `bend`, with a collar where the elbows are brazed on. */
function bentPipe(points: THREE.Vector3[], r: number, bend: number, far: boolean) {
  const parts: THREE.BufferGeometry[] = [], sides = far ? 6 : 10, up = new THREE.Vector3(0, 1, 0);
  const between = (a: THREE.Vector3, c: THREE.Vector3, wide = r) => {
    const run = c.clone().sub(a), mid = a.clone().add(c).multiplyScalar(0.5);
    parts.push(new THREE.CylinderGeometry(wide, wide, run.length(), sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, run.normalize())).translate(mid.x, mid.y, mid.z));
  };
  let from = points[0];
  for (let i = 1; i < points.length; i++) {
    const at = points[i], back = points[i - 1].clone().sub(at).normalize(), next = points[i + 1];
    if (!next) { between(from, at); break; }
    const on = next.clone().sub(at).normalize(), into = at.clone().addScaledVector(back, bend), out = at.clone().addScaledVector(on, bend);
    between(from, into);
    parts.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(into, at, out), far ? 3 : 8, r, sides));
    if (!far) for (const [p, along] of [[into, back], [out, on]] as const) between(p.clone().addScaledVector(along, -0.02), p.clone().addScaledVector(along, 0.05), r * 1.22);
    from = out;
  }
  return parts;
}

/** A pipe along z under years of ice: thicker below than above, lumpy, closed at neither end. */
function frozenPipe(x: number, y: number, z0: number, z1: number, step: number, sides: number, fat: (z: number) => number, rough: (z: number, a: number) => number) {
  const n = Math.max(3, Math.round((z1 - z0) / step)), at: number[] = [], color: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) for (let k = 0; k <= sides; k++) {
    const z = z0 + (z1 - z0) * i / n, a = (k % sides) / sides * TAU, down = 0.5 - 0.5 * Math.sin(a), r = fat(z) * (1 + 0.45 * down * down) * (1 + 0.16 * rough(z, k % sides));
    at.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
    color.push(0.8 - 0.35 * down, 0.35 * (1 - down), 0.3 * down * down); uv.push(k / sides, z);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = a + 1, c = a + sides + 1, d = c + 1; index.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('color', new THREE.Float32BufferAttribute(color, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

let ice: THREE.MeshStandardMaterial | null = null, fins: THREE.MeshStandardMaterial | null = null, tubes: THREE.MeshStandardMaterial | null = null, frame: THREE.MeshStandardMaterial | null = null, header: THREE.MeshStandardMaterial | null = null, curtain: THREE.MeshStandardMaterial | null = null;
/** White and silver, bright at its edges. */
export const coilIceMaterial = () => ice ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0xb9d0d6, roughness: 0.3, metalness: 0 }),
  { cover: 0.42, up: 0.3, vertex: true, grown: true, scale: 1.45, relief: 1.5, through: 0.55, sparkle: 1 }), { name: 'coil-ice' });
const frameMaterial = () => frame ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0x9aa6a6, roughness: 0.5, metalness: 0.15 }), { cover: 0.56, up: 0.4, scale: 0.8 }), { name: 'coil-frame' });
const tubeMaterial = () => tubes ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0x8a5a41, roughness: 0.42, metalness: 0.85 }), { cover: 0.28, scale: 0.9 }), { name: 'coil-tube' });
const headerMaterial = () => header ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0xb87a52, roughness: 0.4, metalness: 0.7 }), { cover: 0.26, up: 0.3, scale: 0.7 }), { name: 'coil-header' });
/** Icicles cut from card. The map holds a distance to the nearest edge, not a mask, so it stays whole as it shrinks. */
function curtainMaterial() {
  if (curtain) return curtain;
  const W = 256, H = 64, data = new Uint8Array(W * H * 4), random = makeRng(41), teeth = Array.from({ length: 34 }, () => ({ x: random(), l: 0.25 + 0.75 * random() ** 1.7, w: 0.012 + 0.016 * random() }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, down = 1 - (y + 0.5) / H; let d = 0.05 - down;
    for (const t of teeth) { const across = Math.abs(((u - t.x + 0.5) % 1 + 1) % 1 - 0.5); d = Math.max(d, (t.w * (1 - down / t.l) ** 0.75 || 0) * (down < t.l ? 1 : 0) - across + (down < t.l ? 0 : (t.l - down) * 0.1)); }
    const k = (y * W + x) * 4; data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.max(0, Math.min(255, 128 + d * 128 / 0.03));
  }
  const map = new THREE.DataTexture(data, W, H); map.wrapS = THREE.RepeatWrapping; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.anisotropy = 4; map.needsUpdate = true;
  curtain = new THREE.MeshStandardMaterial({ color: 0xc6dbe0, roughness: 0.2, metalness: 0, alphaMap: null, map, alphaTest: 0.42, side: THREE.DoubleSide });
  return curtain = Object.assign(hoarfrost(curtain, { cover: 0, up: 0, vertex: true, scale: 0.8, through: 1, sparkle: 0.6 }), { name: 'coil-fringe' });
}
function finMaterial() {
  if (fins) return fins;
  fins = new THREE.MeshStandardMaterial({ color: 0x2a3438, roughness: 0.85, metalness: 0.1, name: 'coil-fins' });
  // Fins 11 mm apart, drawn by the shader and gone to their average before they can shimmer.
  fins.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFin; varying vec3 vFinN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFin = (modelMatrix * vec4(transformed, 1.0)).xyz; vFinN = normal;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFin; varying vec3 vFinN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float finU = dot(vFin.xz, normalize(vec2(vFinN.z, -vFinN.x) + 1e-5)) / 0.011, finPx = fwidth(finU);
        float fin = mix(smoothstep(0.12, 0.5, abs(fract(finU) - 0.5) * 2.0), 0.55, smoothstep(0.3, 0.9, finPx));
        diffuseColor.rgb *= 0.16 + 0.84 * fin;`);
  };
  return fins = hoarfrost(fins, { cover: 0.02, up: 0, scale: 1.2 });
}
