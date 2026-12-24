import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, cyl, lathe } from '../../render/models';
import { plantRandom } from '../../render/foliage-species';
import { hallGrowStrip, hallIceCluster } from './grow-tower';
import { fringe, rime } from '../kit/ice';
import { Part, hash } from '../kit/paint';
import { BASIN, BASIN_FLOOR, CHANNEL_FLOOR, CHANNEL_RAMP, CHANNEL_X, CHANNEL_Z, HALL_FLOOR, GRATES } from './tower-layout';
import { AMBER, COLD, DARK, PALE, SAGE, SILVER, STEEL, beam, box, coupling, gland, lightFixture, service } from './tower-structure';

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
  const [west, flatWest, flatEast, east] = CHANNEL_X;
  const north = CHANNEL_Z - 2, south = CHANNEL_Z + 2;
  const [basinMouth] = CHANNEL_RAMP[1];
  const annexWest = 127.4, annexEast = 130.6, annexEnd = -128;
  const top = HALL_FLOOR - 0.395, bottom = y - 0.39;
  // Full-height liner behind the service pipes, including both ramp runs and the shoulders at the basin.
  // Its only breaks lead to the basin ramp and the secret alcove.
  const wallRuns = [[west, annexWest, north, 1], [annexEast, east, north, 1],
    [west, basinMouth - 2, south, -1], [basinMouth + 2, east, south, -1]];
  for (const [from, to, z, inward] of wallRuns) {
    const back = z - 0.12 * inward;
    b.box([from, bottom, Math.min(z, back)], [to, top, Math.max(z, back)], SAGE);
    const start = Math.max(from, flatWest) + 0.025, end = Math.min(to, flatEast) - 0.025;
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
    for (const [h, r, offset, mat] of [[0.94, 0.14, 0.205, PALE], [1.32, 0.105, 0.235, PALE], [2.48, 0.095, 0.18, PALE]] as const) {
      // At each end the pipe turns on an elbow and goes into the wall through a gland, the big one furthest out.
      const pz = z + inward * offset, first = start + 0.3 + r, last = end - 0.3 - r, turn = r * 1.35, x0 = first + turn, x1 = last - turn;
      service(b, mat, [[first, y + h, z - inward * 0.1], [first, y + h, pz], [last, y + h, pz], [last, y + h, z - inward * 0.1]], r, 14, 1.35);
      for (const [x, way] of [[first, 1], [last, -1]] as const) {
        gland(b, [x, y + h, z + inward * 0.078], [0, 0, inward], r, r + 0.075);
        coupling(b, [x + way * (turn + 0.2), y + h, pz], [1, 0, 0], r);
      }
      for (let x = x0; x < x1 - 1; x += 1.6) {
        const cold = new Part(), k = x * 3 + h * 7, to = Math.min(x1, x + 1.5);
        rime(cold, [x, y + h + r - 0.004, pz], [to, y + h + r - 0.004, pz], { r: 0.026, seed: k, cover: 0.8, step: 0.12, needles: 6 });
        if (hash(k, 1) < 0.62) fringe(cold, [x, y + h - r + 0.006, pz], [to, y + h - r + 0.006, pz], { max: h > 2 ? 0.42 : 0.22, seed: k, density: 7, cover: 0.6 });
        cold.place(b, [0, 0, 0]);
      }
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
  b.box([annexWest - 0.12, bottom, annexEnd], [annexWest, top, north - 0.012], SAGE);
  b.box([annexEast, bottom, annexEnd], [annexEast + 0.12, top, north - 0.012], SAGE);
  b.box([annexWest - 0.12, bottom, annexEnd - 0.12], [annexEast + 0.12, top, annexEnd], SAGE);

  for (const [start, end] of GRATES) {
    for (const x of [start + 0.12, end - 0.12]) {
      beam(b, [x, HALL_FLOOR - 0.23, -122.88], [x, HALL_FLOOR - 0.23, -119.12], 0.20, 0.27, DARK);
    }
    hallIceCluster(b, [start + 0.25, HALL_FLOOR - 0.16, -122.8], [end - 0.25, HALL_FLOOR - 0.16, -122.8], start + 595, 0.45);
    // A strip light under each grate, hung from the bearing bars clear of the icicles on the grate's edge.
    const mid = (start + end) / 2;
    lightFixture(b, { at: [mid, HALL_FLOOR - 0.09, -122.48], face: [0, -1, 0], along: [1, 0, 0], size: [1.62, 0.13],
      emit: (g) => hallGrowStrip(b, g, mid, 0.62), lamp: mid > 110 ? [0xa4dcc0, 3.4, 7.5] : undefined });
  }
  for (const [x, z] of [[81.2, -121.05], [91.8, -121.35], [104, -121.08], [113.5, -121.63], [119.2, -121.11], [124.2, -121.34], [130.4, -121.24]]) {
    glazePatch(b, x, y + 0.031, z, 3.5, 0.82, x * 19);
  }
  // Amber service lights on the bare wall at each end, clear of the access panels.
  for (const x of [74.5, 132.45]) {
    lightFixture(b, { at: [x, y + 2.34, -123], face: [0, 0, 1], along: [1, 0, 0], size: [0.41, 0.17],
      emit: (g) => b.glow(g, AMBER, 2.8), lamp: [AMBER, 26, 22] });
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

/** The face of the sill under the channel's mouth. */
const SILL_FACE = -118.98;

/** One run of the basin's wall: kick, two lifts of sage panel, tide lines, a steel cap, drop pipes and their ice. */
function basinWall(b: LevelBuilder, x: number, z: number, ex: number, ez: number, seed: number) {
  const length = Math.hypot(ex - x, ez - z);
  const nx = (z - ez) / length, nz = (ex - x) / length;
  const a = (t: number, h: number, n: number): V3 => [x + (ex - x) * t + nx * n,
    BASIN_FLOOR + h, z + (ez - z) * t + nz * n];
  for (const [h, width, mat] of [[0.13, 0.20, DARK], [2.68, 0.11, TIDE], [3.04, 0.15, TIDE], [3.30, 0.067, TIDE], [7.29, 0.25, STEEL]] as const) {
    const n = mat === TIDE ? 0.082 : 0.105;
    beam(b, a(0.012, h, n), a(0.988, h + 0.028, n), 0.05, width, mat);
  }
  const bays = Math.max(1, Math.round(length / 3.5)), random = plantRandom(seed * 9701);
  for (let j = 0; j < bays; j++) {
    const f = (j + 0.32) / bays;
    const lo = (j + 0.013) / bays, hi = (j + 0.987) / bays;
    for (const h of [1.30, 4.96]) beam(b, a(lo, h, 0.087), a(hi, h, 0.087), 0.065, h < 2 ? 2.30 : 3.26, SAGE);
    beam(b, a(f, 0.19, 0.126), a(f + 0.018, 6.95, 0.126), 0.12, 0.08, STEEL);
    const end = Math.min(f + (0.16 + random() * 0.75) / bays, 0.98);
    hallIceCluster(b, a(f + 0.014, 6.85, 0.15), a(end, 6.87, 0.15), seed * 991 + j, 0.93);
  }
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
    // The channel opens into the pit on edge 0: its two shoulders are walled like the rest, either side of the mouth.
    if (i === 0) for (const [from, to] of [[89.6, 97.75], [102.25, 110.4]] as const) basinWall(b, from, SILL_FACE, to, SILL_FACE, from);
    else basinWall(b, ...BASIN[i]!, ...BASIN[(i + 1) % BASIN.length]!, i);
  }
  // Under the ramp, the sill between the shoulders; a steel portal frames the mouth above it.
  beam(b, [97.8, BASIN_FLOOR + 1.3, SILL_FACE + 0.087], [102.2, BASIN_FLOOR + 1.3, SILL_FACE + 0.087], 0.065, 2.3, SAGE);
  beam(b, [97.8, BASIN_FLOOR + 3.1, SILL_FACE + 0.082], [102.2, BASIN_FLOOR + 3.1, SILL_FACE + 0.082], 0.05, 0.6, TIDE);
  for (const x of [97.86, 102.14]) {
    box(b, STEEL, [0.28, HALL_FLOOR - 0.42 - BASIN_FLOOR, 0.34], [x, (HALL_FLOOR - 0.42 + BASIN_FLOOR) / 2, SILL_FACE + 0.1], 0.02);
  }
  for (const x of [92.6, 107.2]) pipeMouth(b, [x, BASIN_FLOOR + 2.14, -94.69], 0.63, true);
  for (const x of [95.6, 104.8]) pipeMouth(b, [x, BASIN_FLOOR + 2.75, SILL_FACE + 0.19], 0.63, false);
  for (const [x, z, w, l] of [[100, -98.05, 0.66, 1.62], [97.4, -105.4, 0.61, 0.95], [103.4, -114, 0.81, 1.38]]) {
    drain(b, x, BASIN_FLOOR, z, w, l);
  }
  for (const [i, x, z, rx, rz] of [[1, 95.5, -97.5, 3.8, 2.1], [2, 104.5, -97.3, 3.5, 2.1],
    [3, 96.5, -108, 2.4, 4.1], [4, 102.6, -104, 4.6, 1.9], [5, 103.3, -114.4, 3.8, 3.3],
    [6, 92.7, -114.8, 1.74, 3.65], [7, 99.8, -101.5, 2.72, 3.52]]) {
    glazePatch(b, x, BASIN_FLOOR + 0.027, z, rx, rz, 53 + i * 311);
  }
}
