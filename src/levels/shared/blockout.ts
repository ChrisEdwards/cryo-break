import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';

export type Outline = [number, number][];
const palette = {
  floor: [0x3b4855, 0x4a5a68],
  wall: [0x61768a, 0x75889a],
  ceiling: [0x3b4851, 0x505f67],
  ramp: [0x627674, 0x7e928e],
  stair: [0x526769, 0x6e8586],
  cover: [0xa2a49b, 0xbdbfb2],
  interactive: [0xd16424, 0xff9442],
  ice: [0x146051, 0x1d7765],
  water: [0x214957, 0x275463],
  drum: [0x79878c, 0x8e9ca0],
  main: [0x3d6a73, 0x4b7c86],
  seal: [0x692f36, 0x803e47],
  // The inside of a drained tank: its lining, the stain below the old waterline, and the dish it drains to.
  tank: [0x74867f, 0x82948c],
  tide: [0x47605c, 0x526d68],
  dish: [0x35474a, 0x415558],
  // A room that is warm and lived in: its ground, the way through it, its walls and its vault.
  earth: [0x444f2c, 0x515c35],
  path: [0xa38d66, 0xb39c73],
  lining: [0x7b7c58, 0x888962],
  vault: [0x625f44, 0x716e50],
  // Stand-in planting (blockout-greenery.ts): sunlit, in the body of a plant, and in its shade. Soil is a bed still empty.
  leafLight: [0x9cc22c, 0xb5d43e],
  leaf: [0x5f9a1f, 0x74ad2a],
  leafDeep: [0x2f6a1e, 0x3b7a26],
  soil: [0x4b3627, 0x5a4332],
} as const;
export type BlockoutSurface = keyof typeof palette;
export const blockoutMaterial = (surface: BlockoutSurface) => `blockout-${surface}`;
export const ICE_WINDOW = 'blockout-ice-window';

function checker(colors: readonly [number, number]) {
  const bytes = new Uint8Array([colors[0], colors[1], colors[1], colors[0]].flatMap(
    (color) => [color >> 16, (color >> 8) & 255, color & 255, 255],
  ));
  const map = new THREE.DataTexture(bytes, 2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.NearestMipmapLinearFilter;
  map.magFilter = THREE.NearestFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export function registerBlockout(b: LevelBuilder) {
  for (const surface of Object.keys(palette) as BlockoutSurface[]) {
    b.derive(blockoutMaterial(surface), 'steel', () => new THREE.MeshStandardMaterial({
      map: checker(palette[surface]), roughness: 0.94,
    }));
  }
  b.derive(ICE_WINDOW, 'steel', () => new THREE.MeshStandardMaterial({
    map: checker(palette.ice), roughness: 0.9, transparent: true, opacity: 0.43, depthWrite: false,
  }));
}

/** A two-metre repeat in the plane of every face, including diagonal walls and sloped treads. */
export function checkerUV(geometry: THREE.BufferGeometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.getAttribute('position'), uv = g.getAttribute('uv');
  const a = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), at = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    ab.fromBufferAttribute(p, i + 1).sub(a);
    ac.fromBufferAttribute(p, i + 2).sub(a);
    n.crossVectors(ab, ac).normalize();
    if (Math.abs(n.y) > 0.9999) {
      u.set(1, 0, 0);
      v.set(0, 0, 1);
    } else {
      u.set(n.z, 0, -n.x).normalize();
      if (u.x < -0.0001 || (Math.abs(u.x) < 0.0001 && u.z < 0)) u.negate();
      v.crossVectors(n, u);
      if (v.y < 0) v.negate();
    }
    for (let j = i; j < i + 3; j++) {
      at.fromBufferAttribute(p, j);
      uv.setXY(j, at.dot(u) / 2, at.dot(v) / 2);
    }
  }
  return g;
}

export function blockMesh(b: LevelBuilder, surface: BlockoutSurface | typeof ICE_WINDOW, geometry: THREE.BufferGeometry, solid = true) {
  const g = checkerUV(geometry);
  b.geo(surface === ICE_WINDOW ? surface : blockoutMaterial(surface), g, { nativeUV: true, castShadow: false });
  if (solid) b.physics.addStaticTrimesh(g);
}

export function rectangle(x0: number, z0: number, x1: number, z1: number): Outline {
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
}

export function slabGeometry(points: Outline, y: number, depth: number, holes: Outline[] = []) {
  const outline = (path: THREE.Path, points: Outline) => {
    points.forEach(([x, z], i) => i ? path.lineTo(x, -z) : path.moveTo(x, -z));
    path.closePath();
    return path;
  };
  const shape = new THREE.Shape();
  outline(shape, points);
  shape.holes = holes.map((hole) => outline(new THREE.Path(), hole));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - depth, 0);
}

export function blockBox(b: LevelBuilder, surface: BlockoutSurface, min: V3, max: V3, solid = true) {
  const size: V3 = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const center: V3 = [min[0] + size[0] / 2, min[1] + size[1] / 2, min[2] + size[2] / 2];
  blockMesh(b, surface, new THREE.BoxGeometry(...size).translate(...center), false);
  if (solid) b.physics_box(center, [size[0] / 2, size[1] / 2, size[2] / 2]);
}

interface Portal { edge: number; along: number; width: number; bottom: number; top: number }

export function blockWalls(b: LevelBuilder, outline: Outline, floor: number, roof: number,
  portals: Portal[] = [], surface: BlockoutSurface | ((edge: number) => BlockoutSurface) = 'wall') {
  // Sections share end planes. The wall centre is on the outline so seams at chamfers stay closed.
  for (const [[x, z], i] of outline.map((p, i) => [p, i] as const)) {
    const material = typeof surface === 'function' ? surface(i) : surface;
    const [x1, z1] = outline[(i + 1) % outline.length];
    const length = Math.hypot(x1 - x, z1 - z), dx = (x1 - x) / length, dz = (z1 - z) / length;
    const section = (start: number, end: number, lo: number, hi: number) => {
      if (end <= start || hi <= lo) return;
      const at = (start + end) / 2;
      blockMesh(b, material, new THREE.BoxGeometry(end - start, hi - lo, 0.32)
        .rotateY(-Math.atan2(dz, dx)).translate(x + dx * at, (lo + hi) / 2, z + dz * at));
    };
    let end = -0.12;
    for (const portal of portals.filter((p) => p.edge === i).sort((a, b) => a.along - b.along)) {
      const left = portal.along - portal.width / 2, right = portal.along + portal.width / 2;
      section(end, left, floor, roof);
      section(left, right, floor, portal.bottom);
      section(left, right, portal.top, roof);
      end = right;
    }
    section(end, length + 0.12, floor, roof);
  }
}

/** A continuous collision ramp. Stair treads show the rise without interrupting lateral movement. */
export function blockIncline(b: LevelBuilder, low: V3, high: V3, width: number, stairs = false) {
  if (stairs) {
    b.ramp(low, high, width, null, 0.24, false, false);
    const along = new THREE.Vector3().fromArray(high).sub(new THREE.Vector3(...low));
    const run = Math.hypot(along.x, along.z);
    const count = Math.ceil(along.y / 0.23), rise = along.y / count, tread = run / count;
    for (let i = 0; i < count; i++) {
      const center = new THREE.Vector3(...low).addScaledVector(along, (i + 0.5) / count);
      center.y += rise / 2 - 0.155;
      blockMesh(b, 'stair', new THREE.BoxGeometry(width, 0.3, tread + 0.002)
        .rotateY(Math.atan2(along.x, along.z)).translate(center.x, center.y, center.z), false);
    }
    return;
  }
  const [a, c] = [new THREE.Vector3(...low), new THREE.Vector3(...high)];
  const delta = c.clone().sub(a);
  const frame = new THREE.Matrix4().lookAt(new THREE.Vector3(), delta, new THREE.Vector3(0, 1, 0));
  const center = a.addScaledVector(delta, 0.5).addScaledVector(new THREE.Vector3().setFromMatrixColumn(frame, 1), -0.14);
  blockMesh(b, 'ramp', new THREE.BoxGeometry(width, 0.28, delta.length()).applyMatrix4(frame).translate(center.x, center.y, center.z));
}
