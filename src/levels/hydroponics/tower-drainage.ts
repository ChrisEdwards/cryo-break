import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, cyl, lathe, rod } from '../../render/models';
import { plantRandom } from '../../render/foliage-species';
import { hallGrowStrip, hallIceCluster } from './grow-tower';
import { BASIN, BASIN_FLOOR, CHANNEL_FLOOR, CHANNEL_X, HALL_FLOOR, GRATES } from './tower-layout';
import { AMBER, COLD, DARK, SAGE, SILVER, STEEL, beam, box } from './tower-structure';

export const GLAZE = 'farm-drainage-glaze';
const TIDE = 'farm-watermark';

function glazePatch(b: LevelBuilder, x: number, y: number, z: number, rx: number, rz: number, seed: number) {
  const random = plantRandom(seed), vertices = [x, y, z], colors = [0.88, 0.92, 0.93, 1];
  const triangles: number[] = [], sections = 20;
  for (let i = 0; i < sections; i++) {
    const a = i / sections * Math.PI * 2, v = 0.72 + random() * 0.28;
    const scale = 0.66 + random() * 0.34;
    vertices.push(x + Math.cos(a) * rx * v, y, z + Math.sin(a) * rz * v);
    colors.push(scale * 0.91, scale * 0.97, scale, 0);
    triangles.push(0, 1 + (i + 1) % sections, 1 + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  g.setIndex(triangles);
  b.geo(GLAZE, g, { batch: 'drainage glaze', castShadow: false });
}

function drain(b: LevelBuilder, x: number, y: number, z: number, width: number, length: number) {
  box(b, DARK, [width, 0.026, length], [x, y - 0.001, z], 0.018);
  const count = Math.ceil(length / 0.105);
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) / count - 0.5) * length;
    box(b, STEEL, [width - 0.038, 0.018, 0.031], [x, y + 0.022, z + along]);
  }
  for (const s of [-1, 1]) {
    box(b, SILVER, [0.045, 0.043, length + 0.056], [x + s * width / 2, y + 0.01, z]);
  }
}

export function finishChannel(b: LevelBuilder) {
  const y = CHANNEL_FLOOR;
  const serviceRuns = [[CHANNEL_X[1], 127.38, -123, 1], [130.64, CHANNEL_X[2], -123, 1],
    [CHANNEL_X[1], 89.4, -119, -1], [110.6, CHANNEL_X[2], -119, -1]];
  for (const [start, end, z, inward] of serviceRuns) {
    const bays = Math.ceil((end - start) / 1.99), width = (end - start) / bays;
    for (let i = 0; i < bays; i++) {
      const x = start + (i + 0.5) * width;
      // Lower access plates stand off the shell and seal to the floor on angled shoulders.
      const plate = cbox(width - 0.024, 0.82, 0.075, 0.02).rotateX(inward * -0.42).translate(x, y + 0.39, z + inward * 0.222);
      b.geo(SAGE, plate);
      box(b, SAGE, [width - 0.024, 1.85, 0.075], [x, y + 1.75, z + inward * 0.04], 0.017);
      if (i % 3 === 0) {
        box(b, DARK, [0.088, 2.98, 0.22], [x - width / 2 + 0.09, y + 1.49, z + inward * 0.12], 0.016);
        box(b, STEEL, [0.14, 0.18, 0.31], [x - width / 2 + 0.09, y + 0.55, z + inward * 0.15], 0.021);
      }
      if (i % 3 === 1) drain(b, x, y, z + inward * 0.56, 0.64, 0.34);
    }

    if (end - start < 1.6) continue;
    for (const [h, r, offset, mat] of [[0.94, 0.14, 0.205, SILVER], [1.32, 0.105, 0.235, STEEL], [2.48, 0.095, 0.18, SILVER]] as const) {
      const pz = z + inward * offset, x0 = start + 0.12, x1 = end - 0.12;
      b.geo(mat, rod([x0, y + h, pz], [x1, y + h, pz], r, 12));
      const run = x1 - x0;
      const supports = Math.max(2, Math.ceil(run / 3.8));
      for (let j = 0; j < supports; j++) {
        const x = x0 + (j + 0.32) * run / supports;
        b.geo(DARK, at(cyl(r + 0.041, 0.108, 12).rotateZ(Math.PI / 2), x, y + h, pz));
        b.geo(STEEL, at(cyl(r + 0.032, 0.052, 12).rotateZ(Math.PI / 2), x - 0.06, y + h, pz));
        if (j % 2 === (h > 2 ? 0 : 1)) hallIceCluster(b, [x - 0.19, y + h - r * 0.75, pz],
          [x + 0.41, y + h - r, pz], 590 + j * 11 + Math.floor(start + h * 20), h > 2 ? 0.39 : 0.23);
      }
    }
    beam(b, [start, y + 2.79, z + inward * 0.09], [end, y + 2.79, z + inward * 0.09], 0.20, 0.20, DARK);
  }

  for (const [start, end] of GRATES) {
    for (const x of [start + 0.12, end - 0.12]) {
      beam(b, [x, HALL_FLOOR - 0.23, -122.88], [x, HALL_FLOOR - 0.23, -119.12], 0.20, 0.27, STEEL);
    }
    hallIceCluster(b, [start + 0.25, HALL_FLOOR - 0.16, -122.8], [end - 0.25, HALL_FLOOR - 0.16, -122.8], start + 595, 0.45);
    const mid = (start + end) / 2;
    box(b, DARK, [1.86, 0.13, 0.24], [mid, HALL_FLOOR - 0.18, -122.72], 0.022);
    box(b, 'farmDiffuser', [1.68, 0.068, 0.16], [mid, HALL_FLOOR - 0.27, -122.71], 0.02);
    hallGrowStrip(b, at(cbox(1.56, 0.036, 0.095, 0.015), mid, HALL_FLOOR - 0.30, -122.70), mid, 0.62);
    if (mid > 110) b.lamp([mid, HALL_FLOOR - 0.41, -122.51], 0xbad5c6, 7.2, 7.5);
  }
  for (const [x, z] of [[81.2, -121.05], [91.8, -121.35], [104, -121.08], [113.5, -121.63], [119.2, -121.11], [124.2, -121.34], [130.4, -121.24]]) {
    glazePatch(b, x, y + 0.031, z, 3.5, 0.82, x * 19);
  }
  for (const [x, z] of [[74.8, -122.76], [132.15, -122.76]]) {
    box(b, DARK, [0.53, 0.29, 0.18], [x, y + 2.34, z], 0.047);
    box(b, 'farmDiffuser', [0.41, 0.17, 0.063], [x, y + 2.34, z + 0.12], 0.017);
    b.glow(at(cbox(0.29, 0.056, 0.05, 0.016), x, y + 2.35, z + 0.15), AMBER, 2.8);
    b.lamp([x, y + 2.22, z + 0.48], AMBER, 46, 12);
  }
}

function pipeMouth(b: LevelBuilder, pos: V3, radius: number, north: boolean) {
  const rx = north ? -Math.PI / 2 : Math.PI / 2, sign = north ? -1 : 1;
  b.geo(STEEL, at(lathe([
    [radius * 0.75, -0.09], [radius * 0.75, 0.18], [radius * 0.95, 0.18], [radius, 0.12],
    [radius * 1.16, 0.09], [radius * 1.16, -0.04], [radius, -0.11], [radius * 0.75, -0.09],
  ], 24), ...pos, rx));
  // The bore's rim is buried in the ring's wall rather than lying just inside it.
  b.geo(DARK, at(cyl(radius * 0.8, 0.09, 24), pos[0], pos[1], pos[2] - sign * 0.09, rx));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    b.geo(SILVER, at(cyl(radius * 0.084, 0.051, 6), pos[0] + Math.cos(a) * radius * 1.03,
      pos[1] + Math.sin(a) * radius * 1.03, pos[2] + sign * 0.11, rx));
  }
  hallIceCluster(b,
    [pos[0] - radius * 0.53, pos[1] - radius * 0.82, pos[2] + sign * 0.16],
    [pos[0] + radius * 0.54, pos[1] - radius * 0.85, pos[2] + sign * 0.16], pos[0] * 23, 0.57);
}

export function finishBasin(b: LevelBuilder) {
  b.derive(GLAZE, 'ice', (base) => {
    const m = base.clone();
    m.name = 'Thin frozen runoff';
    m.transparent = true; m.depthWrite = false; m.opacity = 0.47; m.vertexColors = true;
    m.color.setHex(0xbfc8c9); m.emissiveIntensity = 0.02; m.normalScale.setScalar(0.38);
    m.envMapIntensity = 0.43;
    m.roughnessMap = null; m.roughness = 0.25;
    return m;
  });
  b.derive(TIDE, 'steel', () => new THREE.MeshStandardMaterial({ color: 0x657071, roughness: 0.89, metalness: 0.16 }));

  for (let i = 0; i < BASIN.length; i++) {
    const [x, z] = BASIN[i], [ex, ez] = BASIN[(i + 1) % BASIN.length];
    if (i === 0) continue; // The channel opens into the pit on this edge.
    const length = Math.hypot(ex - x, ez - z);
    const nx = (z - ez) / length, nz = (ex - x) / length;
    const a = (t: number, h: number, n: number): V3 => [x + (ex - x) * t + nx * n,
      BASIN_FLOOR + h, z + (ez - z) * t + nz * n];
    for (const [h, width, mat] of [[0.13, 0.20, DARK], [2.68, 0.11, TIDE], [3.04, 0.15, TIDE], [3.30, 0.067, TIDE], [7.29, 0.25, STEEL]] as const) {
      const n = mat === TIDE ? 0.082 : 0.105;
      beam(b, a(0.012, h, n), a(0.988, h + 0.028, n), 0.05, width, mat);
    }
    const bays = Math.max(1, Math.round(length / 3.5)), random = plantRandom(i * 9701);
    for (let j = 0; j < bays; j++) {
      const f = (j + 0.32) / bays;
      const lo = (j + 0.013) / bays, hi = (j + 0.987) / bays;
      for (const h of [1.30, 4.96]) beam(b, a(lo, h, 0.087), a(hi, h, 0.087), 0.065, h < 2 ? 2.30 : 3.26, SAGE);
      beam(b, a(f, 0.19, 0.126), a(f + 0.018, 6.95, 0.126), 0.12, 0.08, STEEL);
      const end = Math.min(f + (0.16 + random() * 0.75) / bays, 0.98);
      hallIceCluster(b, a(f + 0.014, 6.85, 0.15), a(end, 6.87, 0.15), i * 991 + j, 0.93);
    }
  }
  for (const x of [92.6, 107.2]) pipeMouth(b, [x, BASIN_FLOOR + 2.14, -94.69], 0.63, true);
  for (const x of [95.6, 104.8]) pipeMouth(b, [x, BASIN_FLOOR + 2.75, -118.91], 0.63, false);
  for (const [x, z, w, l] of [[100, -98.05, 0.66, 1.62], [97.4, -105.4, 0.61, 0.95], [103.4, -114, 0.81, 1.38]]) {
    drain(b, x, BASIN_FLOOR, z, w, l);
  }
  for (const [i, x, z, rx, rz] of [[1, 95.5, -97.5, 3.8, 2.1], [2, 104.5, -97.3, 3.5, 2.1],
    [3, 96.5, -108, 2.4, 4.1], [4, 102.6, -104, 4.6, 1.9], [5, 103.3, -114.4, 3.8, 3.3],
    [6, 92.7, -114.8, 1.74, 3.65], [7, 99.8, -101.5, 2.72, 3.52]]) {
    glazePatch(b, x, BASIN_FLOOR + 0.027, z, rx, rz, 53 + i * 311);
  }
}
