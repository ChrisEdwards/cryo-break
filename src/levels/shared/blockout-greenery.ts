// Stand-in planting for a checkerboard room: faceted masses for beds and canopy, and hanging curtains of vine. Enough to
// judge what it frames, hides and reveals. Only the beds' kerbs are solid.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { insidePoly, type LevelBuilder, type V3 } from '../../game/level';
import { blockMesh, blockoutMaterial, checkerUV, slabGeometry, type BlockoutSurface, type Outline } from './blockout';

export type Leaf = 'leafLight' | 'leaf' | 'leafDeep';
/** The same numbers every build. */
export function dice(seed: number) {
  let a = seed * 2654435761 >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ball = new THREE.IcosahedronGeometry(1, 1), leaflet = new THREE.OctahedronGeometry(1);
/** Collects planting, then adds it to the level as one piece per colour and cell. */
export class Greenery {
  private parts = new Map<string, { leaf: Leaf; parts: THREE.BufferGeometry[] }>();
  constructor(private b: LevelBuilder, private random: () => number) {}

  private add(leaf: Leaf, g: THREE.BufferGeometry, x: number, z: number) {
    // A single sphere around the garden intersects all six faces of every nearby lamp.
    const cell = this.b.cell;
    const batch = cell > 0 ? `${leaf} ${Math.floor(x / cell)},${Math.floor(z / cell)}` : leaf;
    const group = this.parts.get(batch);
    if (group) group.parts.push(g);
    else this.parts.set(batch, { leaf, parts: [g] });
  }
  between(lo: number, hi: number) { return lo + (hi - lo) * this.random(); }

  /** One faceted mass. */
  clump(leaf: Leaf, [x, y, z]: V3, rx: number, ry = rx, rz = rx) {
    const g = ball.clone(), p = g.getAttribute('position'), seed = this.random() * 60;
    for (let i = 0; i < p.count; i++) {
      const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 1 + 0.2 * Math.sin(px * 5.1 + seed) * Math.cos(pz * 4.3 + seed * 1.7) + 0.13 * Math.sin(py * 7.7 + seed * 2.3);
      p.setXYZ(i, px * k * rx, py * k * ry, pz * k * rz);
    }
    g.computeVertexNormals();
    this.add(leaf, g.rotateY(seed).translate(x, y, z), x, z);
  }

  /** A solid planter with growth over it. `height` is how far the growth stands above the kerb. */
  bed(plan: Outline, floor: number, top: number, height: number, leaves: Leaf[] = ['leaf', 'leafLight'], size = 0.75, kerb: BlockoutSurface = 'cover') {
    blockMesh(this.b, kerb, slabGeometry(plan, top, top - floor));
    this.growth(plan, top, height, leaves, size);
  }
  growth(plan: Outline, top: number, height: number, leaves: Leaf[], size = 0.75) {
    const xs = plan.map(([x]) => x), zs = plan.map(([, z]) => z);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const step = size * 1.25;
    for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) {
      const px = x + this.between(-0.35, 0.35) * step, pz = z + this.between(-0.35, 0.35) * step;
      if (!insidePoly(plan, px, pz)) continue;
      const r = size * this.between(0.72, 1.12), ry = Math.max(0.16, Math.min(r, height * this.between(0.55, 1) / 1.7));
      this.clump(leaves[Math.floor(this.random() * leaves.length)], [px, top + ry * 0.7, pz], r, ry, r);
    }
  }

  /** Vines hanging from a line of points, each strand its own length. `drop` gives the shortest and longest. */
  curtain(line: V3[], drop: [number, number], { every = 0.34, leaves = ['leaf', 'leaf', 'leafLight'] as Leaf[], size = 0.17, depth = 0.5 } = {}) {
    const random = this.random, wave = random() * 6;
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [new THREE.Vector3(...line[i - 1]), new THREE.Vector3(...line[i])], run = a.distanceTo(c), across = c.clone().sub(a).normalize();
      for (let s = every / 2; s < run; s += every * this.between(0.7, 1.3)) {
        const at = a.clone().lerp(c, s / run);
        at.x -= across.z * this.between(-depth, depth) / 2;
        at.z += across.x * this.between(-depth, depth) / 2;
        // Long and short gather into swags, so the hem rises and falls.
        const swag = 0.5 + 0.5 * Math.sin((s + i * 3.7) * 0.8 + wave);
        const length = drop[0] + (drop[1] - drop[0]) * Math.min(1, swag * 0.72 + random() * 0.34);
        const leaf = leaves[Math.floor(random() * leaves.length)], turn = random() * 6, pitch = size * 1.5;
        const pieces: THREE.BufferGeometry[] = [];
        for (let y = 0; y < length; y += pitch) {
          const taper = 1 - 0.55 * (y / length), w = size * taper * this.between(0.75, 1.25);
          pieces.push(leaflet.clone().scale(w, pitch * 0.78, w * 0.62).rotateY(turn + y * 2.4)
            .translate(at.x + Math.sin(y * 1.9 + turn) * 0.07, at.y - y - pitch / 2, at.z + Math.cos(y * 1.6 + turn) * 0.07));
        }
        this.add(leaf, mergeGeometries(pieces), at.x, at.z);
      }
    }
  }

  /** Growth climbing a wall: `line` is its foot, seen from the open side, and `height` gives its lowest and highest reach. */
  climb(line: Outline, floor: number, height: [number, number], leaves: Leaf[] = ['leafDeep', 'leafDeep', 'leaf'], size = 0.85) {
    const wave = this.random() * 6;
    let along = 0;
    for (let i = 1; i < line.length; i++) {
      const [[ax, az], [cx, cz]] = [line[i - 1], line[i]], run = Math.hypot(cx - ax, cz - az);
      for (let s = size * 0.6; s < run + size * 0.3; s += size * 1.25, along += size * 1.25) {
        const reach = 0.5 + 0.3 * Math.sin(along * 0.42 + wave) + 0.2 * Math.sin(along * 1.13 + wave * 2);
        const top = height[0] + (height[1] - height[0]) * Math.max(0, Math.min(1, reach + this.between(-0.1, 0.1)));
        for (let y = this.between(0, 0.5); y < top; y += size * 1.2) {
          const thin = 1 - 0.45 * y / top, r = size * thin * this.between(0.75, 1.15), t = (s + this.between(-0.3, 0.3)) / run;
          this.clump(leaves[Math.floor(this.random() * leaves.length)], [ax + (cx - ax) * t, floor + y, az + (cz - az) * t], r, r * 0.85, r);
        }
      }
    }
  }

  /** A trunk with a canopy of clumps round its head. */
  tree([x, y, z]: V3, height: number, spread: number, leaves: Leaf[] = ['leaf', 'leafLight', 'leafLight', 'leafDeep']) {
    blockMesh(this.b, 'soil', new THREE.CylinderGeometry(0.14, 0.24, height, 7).translate(x, y + height / 2, z));
    const count = Math.round(6 + spread * 2.6);
    for (let i = 0; i < count; i++) {
      const turn = i * 2.4, out = spread * Math.sqrt((i + 0.4) / count) * 0.8, r = spread * this.between(0.3, 0.46);
      const lift = (1 - (out / spread) ** 2) * spread * 0.5;
      this.clump(leaves[i % leaves.length], [x + Math.cos(turn) * out, y + height + lift + this.between(-0.3, 0.3), z + Math.sin(turn) * out], r, r * 0.7, r);
    }
  }

  build() {
    for (const [batch, { leaf, parts }] of this.parts) {
      const g = checkerUV(mergeGeometries(parts.map((part) => part.index ? part.toNonIndexed() : part)));
      this.b.geo(blockoutMaterial(leaf), g, { batch, nativeUV: true, castShadow: true });
    }
    this.parts.clear();
  }
}
