// Years of ice on a hanging coil rack. The rack is a prism of finned coil rows; the ice is a skin round it, displaced
// outwards by what makes such ice look heavy: a skirt over every row, vertical lobes that run through the rows, and slow
// swells that bury one part and leave the next thin enough to see the coil. Its underside bulges and hangs with icicles.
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
  /** Edge of one cell of the skin. */
  detail?: number;
}
const TAU = Math.PI * 2;

/** Smooth lattice noise, -1..1. `period` wraps the first axis. */
function lattice(seed: number, period: number) {
  const hash = (i: number, j: number) => { const v = Math.sin(((i % period + period) % period) * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  return (u: number, v: number) => {
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
    return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
  };
}

export function coilIce({ plan, bottom, top, seed, row = 0.62, weight = 1, clear, detail = 0.085 }: CoilIceDef) {
  const root = new THREE.Group(), random = makeRng(seed * 977 + 5);
  root.name = 'Coil rack';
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
    // Skirts: water ran down over each row and froze at its lower lip. Rows drift out of line under heavy ice.
    const r = ((y - bottom) / row + 0.10 * wander(s * kw + 2, 3) + 0.24 * mass * wander(s * kw, y / 2.2) + 100) % 1;
    const skirt = r < 0.16 ? (r / 0.16) ** 0.6 : 1 - 0.86 * smooth(0.16, 1, r);
    const heavy = smooth(0.16, 0.78, mass);
    const fine = rough(s * kr, y / 0.19) * 0.6 + rough(s * kr * 2 + 3, y / 0.1) * 0.4;
    const push = -0.13 + weight * (heavy * 0.16 + skirt * (0.02 + 0.035 * heavy) * (1 - 0.6 * lobe) + big * (0.06 + 0.5 * heavy) + small * (0.03 + 0.13 * heavy) + 0.03 * fine);
    const hollow = Math.min(1, Math.max(0, (1 - big) * 0.9 + (1 - small) * 0.4 + (1 - skirt) * 0.2 - 0.34 + 0.1 * pit(s * kp, y / 0.4)));
    // Clear ridges where water still runs: the crests of the strongest lobes, and the drip lip of a skirt.
    const glass = smooth(0.5, 0.85, lobe) * smooth(-0.25, 0.35, pit(s * kp + 9, y / 1.7)) * 0.9 + smooth(0.86, 1, skirt) * smooth(0.1, 0.6, pit(s * kp, y / 0.8)) * 0.6;
    return { push, hollow, glass: Math.min(1, glass) };
  };

  const uv: number[] = [], tiles = Math.max(1, Math.round(length / 2.2)) * 2.2;
  const at: number[] = [], color: number[] = [], index: number[] = [], rows = Math.round(high / detail), rings = 12, lump = lattice(seed + 9, 1e6);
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
      // Curl under and close the bottom, sagging in bags between the icicles.
      const k = (j - rows) / rings, inwards = Math.min(1, k ** 1.25), ex = p.x + out[i].x * edge[i] * (1 - k), ez = p.z + out[i].z * edge[i] * (1 - k);
      const x = ex + (centre.x - ex) * inwards, z = ez + (centre.z - ez) * inwards;
      const bag = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.72) * (0.26 + 0.24 * lump(x * 0.9, z * 0.9) + 0.12 * lump(x * 2.6 + 9, z * 2.6)) * (1 - k * 0.35) * clearAt(x, z);
      at.push(x, bottom - bag, z);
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
  add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: high - 0.12, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, bottom + 0.12, 0), finMaterial()), true).name = 'Coil fins';
  const tubes: THREE.BufferGeometry[] = [], ring = new THREE.CatmullRomCurve3(inner.map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
  for (let y = bottom + row * 1.5; y < top; y += row) tubes.push(new THREE.TubeGeometry(ring, 40, 0.028, 5, true).translate(0, y, 0));
  add(new THREE.Mesh(mergeGeometries(tubes)!, tubeMaterial()), false).name = 'Coil tubes';

  // Icicles: long ones round the foot, short fringes under the heavier skirts.
  const bare = (x: number, _y: number, z: number) => clearAt(x, z) < 0.95, list: Icicle[] = [];
  const foot = points.filter((_, i) => i % 3 === 0).map((p, i): [number, number] => [p.x + out[i * 3].x * edge[i * 3] * 0.8, p.z + out[i * 3].z * edge[i * 3] * 0.8]);
  const pulled = (k: number) => foot.map(([x, z]): [number, number] => [x + (centre.x - x) * k, z + (centre.z - z) * k]);
  list.push(...icicleLoop(foot, bottom + 0.05, random, { gap: [0.05, 0.2], length: [0.12, 0.65], big: 0.2, bigLength: [0.9, 2.6], skip: bare }));
  for (const k of [0.16, 0.4]) list.push(...icicleLoop(pulled(k), bottom - 0.04, random, { gap: [0.16, 0.5], length: [0.1, 0.5], big: 0.24, bigLength: [0.6, 2.1], skip: bare }));
  for (let j = 1; j < high / row; j++) for (let i = 0; i < n; i += 5) {
    const y = bottom + j * row, { push, glass } = skin(i / n, y + 0.08), next = skin(((i + 4) % n) / n, y + 0.08).push;
    if (push < 0.12 || random() > 0.34) continue;
    const p = points[i], q = points[(i + 4) % n], reach = push - 0.05, far = next - 0.05;
    list.push(...icicleRow([p.x + out[i].x * reach, y + 0.07, p.z + out[i].z * reach], [q.x + out[i].x * far, y + 0.07, q.z + out[i].z * far], random,
      { gap: [0.05, 0.16], length: [0.06, 0.26], big: 0.1 + glass * 0.2, bigLength: [0.3, 0.62] }));
  }
  root.add(icicles(list, { sides: 6, seed }));
  root.userData.icicles = list;
  return root;
}

let ice: THREE.MeshStandardMaterial | null = null, fins: THREE.MeshStandardMaterial | null = null, tubes: THREE.MeshStandardMaterial | null = null;
/** White and silver, bright at its edges. */
export const coilIceMaterial = () => ice ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0xb9d0d6, roughness: 0.3, metalness: 0 }),
  { cover: 0.42, up: 0.3, vertex: true, grown: true, scale: 1.45, relief: 1.2, through: 0.8, sparkle: 1 }), { name: 'coil-ice' });
const tubeMaterial = () => tubes ??= Object.assign(hoarfrost(new THREE.MeshStandardMaterial({ color: 0x8a5a41, roughness: 0.42, metalness: 0.85 }), { cover: 0.28, scale: 0.9 }), { name: 'coil-tube' });
function finMaterial() {
  if (fins) return fins;
  fins = new THREE.MeshStandardMaterial({ color: 0x8f9a9b, roughness: 0.5, metalness: 0.6, name: 'coil-fins' });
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
  return fins = hoarfrost(fins, { cover: 0.3, scale: 1.2 });
}
