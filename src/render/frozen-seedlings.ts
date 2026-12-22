// Thousands of seedlings that froze where they stood, by the plug tray. Each instance is a square of some two dozen
// plants: whole folded leaves near you, plain cards further off. The taller, breakable plants among them are foliage.ts.
import * as THREE from 'three';

/** Side of one tile, metres. */
export const TILE = 0.36;
export interface SeedlingTile { pos: [number, number, number]; yaw: number; scale: number; height: number; light: number; /** 0 jade .. 1 rose */ rose: number; shape: number }
const SHAPES = 3, NEAR = 7.5;

function random(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** One tile: 5 × 5 plugs, some of which never came up. */
function tile(seed: number, near: boolean) {
  const r = random(seed), pos: number[] = [], nor: number[] = [], col: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const tri = (p: THREE.Vector3[], c: THREE.Color[]) => {
    n.crossVectors(a.subVectors(p[1]!, p[0]!), b.subVectors(p[2]!, p[0]!)).normalize();
    if (n.y < 0) n.negate();
    // Leaves are thin and lie every way: lean their normals upward so a tray lights as one soft surface.
    n.y += 0.7; n.normalize();
    p.forEach((q, i) => { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); col.push(c[i]!.r, c[i]!.g, c[i]!.b); });
  };
  const frost = new THREE.Color(0.86, 0.95, 0.9);
  for (let i = 0; i < 25; i++) {
    if (r() < 0.06) { r(); continue; }
    const x = ((i % 5) - 2) * TILE / 5 + (r() - 0.5) * 0.02, z = (Math.floor(i / 5) - 2) * TILE / 5 + (r() - 0.5) * 0.02;
    const h = 0.045 + r() * 0.045, turn = r() * 7, lean = new THREE.Vector3((r() - 0.5) * 0.02, h, (r() - 0.5) * 0.02), top = new THREE.Vector3(x, 0, z).add(lean);
    const lot = 0.75 + r() * 0.5, green = new THREE.Color(0.12 * lot, 0.34 * lot, 0.09 * lot), pale = green.clone().lerp(new THREE.Color(0.3, 0.5, 0.18), 0.5), rimed = 0.35 + r() * 0.6;
    if (near) { const w = 0.0022, s = Math.cos(turn) * w, t = Math.sin(turn) * w; tri([new THREE.Vector3(x - s, 0, z - t), new THREE.Vector3(x + s, 0, z + t), top], [pale, pale, pale]); }
    const leaves = near ? 5 : 3;
    for (let k = 0; k < leaves; k++) {
      const seedLeaf = k < 2, q = turn + (near ? k * Math.PI / 2 + (k > 3 ? 0.7 : 0) : k * 2.1), long = (near ? seedLeaf ? 0.034 : 0.05 : 0.055) * (0.8 + r() * 0.45), wide = long * (seedLeaf ? 0.42 : 0.36) * (near ? 1 : 1.35), rise = k === 4 ? 0.9 : 0.25 + r() * 0.4;
      const dir = new THREE.Vector3(Math.cos(q), 0, Math.sin(q)), side = new THREE.Vector3(-dir.z, 0, dir.x), at = top.clone(); at.y -= k > 1 ? 0 : 0.008;
      const mid = at.clone().addScaledVector(dir, long * 0.5); mid.y += long * rise * 0.55;
      const tip = at.clone().addScaledVector(dir, long); tip.y += long * rise * 0.6 - long * 0.12;
      const l = mid.clone().addScaledVector(side, wide), m = mid.clone().addScaledVector(side, -wide); l.y += wide * 0.35; m.y += wide * 0.35;
      const edge = pale.clone().lerp(frost, rimed), end = pale.clone().lerp(frost, Math.min(1, rimed + 0.25));
      if (near) { tri([at, l, mid], [green, edge, pale]); tri([at, mid, m], [green, pale, edge]); tri([l, tip, mid], [edge, end, pale]); tri([mid, tip, m], [pale, end, edge]); }
      else { tri([at, l, tip], [green, edge, end]); tri([at, tip, m], [green, end, edge]); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

let shared: { near: THREE.BufferGeometry[]; far: THREE.BufferGeometry[]; material: THREE.MeshStandardMaterial } | null = null;
function kit() {
  if (shared) return shared;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  material.customProgramCacheKey = () => 'frozen-seedlings';
  material.onBeforeCompile = (shader) => {
    // The strip above each bench lights its own tray. It would take a lamp per bench; the instance carries it instead.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.62;')
      // Leaves are lit from either side.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n #ifdef DOUBLE_SIDED\n normal *= faceDirection; nonPerturbedNormal = normal;\n #endif');
  };
  return (shared = { near: Array.from({ length: SHAPES }, (_, i) => tile(91 + i * 37, true)), far: Array.from({ length: SHAPES }, (_, i) => tile(91 + i * 37, false)), material });
}

/** The tiles as one group: at most three draws near you and three beyond. */
export function frozenSeedlings(tiles: SeedlingTile[]) {
  const { near, far, material } = kit(), group = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color();
  const jade = new THREE.Color(1, 1.04, 1), rose = new THREE.Color(1.75, 0.8, 1.25);
  const sets = near.map((g, i) => {
    const mine = tiles.filter((t) => t.shape % SHAPES === i);
    const meshes = [g, far[i]!].map((geo) => { const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, mine.length)); mesh.receiveShadow = true; mesh.castShadow = false; mesh.setColorAt(0, c.set(1, 1, 1)); return mesh; });
    return { mine, meshes };
  });
  const box = new THREE.Box3(); for (const t of tiles) box.expandByPoint(v.set(...t.pos));
  const sphere = box.getBoundingSphere(new THREE.Sphere()); sphere.radius += 0.5;
  for (const { meshes } of sets) for (const mesh of meshes) { mesh.boundingSphere = sphere; group.add(mesh); }
  const last = new THREE.Vector3(1e9, 0, 0);
  const update = (_dt: number, feet: THREE.Vector3) => {
    if (last.distanceToSquared(feet) < 0.6) return;
    last.copy(feet);
    for (const { mine, meshes } of sets) {
      const counts = [0, 0];
      for (const t of mine) {
        const k = v.set(...t.pos).distanceToSquared(feet) < NEAR * NEAR ? 0 : 1, mesh = meshes[k]!, i = counts[k]!++;
        mesh.setMatrixAt(i, m.compose(v, q.setFromAxisAngle(up, t.yaw), s.set(t.scale, t.height, t.scale)));
        mesh.setColorAt(i, c.copy(jade).lerp(rose, t.rose).multiplyScalar(t.light));
      }
      meshes.forEach((mesh, k) => { mesh.count = counts[k]!; mesh.visible = counts[k]! > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; });
    }
  };
  update(0, new THREE.Vector3(1e8, 0, 0));
  return { group, update };
}
