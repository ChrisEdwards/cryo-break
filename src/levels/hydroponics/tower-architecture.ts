import * as THREE from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, cyl, Kit, rod } from '../../render/models';
import { QUILT_PITCH } from '../../render/materials/recipes-farm';
import { FIN, paintFin, spec } from '../../render/robots-skin';
import { ModelSkin, P } from '../../render/skin/model';
import type { SkinSpec } from '../../render/skin/paint';
import { hallGrowStrip, hallIceCluster } from './grow-tower';
import { DRUM, GARDEN_Z, HALL, HALL_FLOOR, TENDING_DECK, VAULT_PANELS } from './tower-layout';
import { AMBER, COLD, DARK, SAGE, SILVER, STEEL, beam, box } from './tower-structure';

type VaultHeight = (x: number, z: number) => number;
export const AIRLOCK = 'tower-airlock-skin';
const DIFFUSER = 'farmDiffuser', GLASS = 'tower-gauge-glass';

function quiltGrid(start: number, end: number) {
  const step = QUILT_PITCH / 6, points = [start];
  for (let i = Math.floor(start / step) + 1; i * step < end - 0.00001; i++) {
    if (i * step > start + 0.00001) points.push(i * step);
  }
  points.push(end);
  return points;
}

function drumNormal(i: number) {
  const [ax, az] = DRUM[Math.max(0, i - 1)], [bx, bz] = DRUM[Math.min(DRUM.length - 1, i + 1)];
  const length = Math.hypot(bx - ax, bz - az);
  return [-(bz - az) / length, (bx - ax) / length];
}

/** Welds sit on the hull curve. The foil rises between them, with the UVs registered
 * to each cell so the hem and the raised face share the same boundary. */
function quiltSpan(i: number, start: number, end: number, y0: number, height: number) {
  const [x, z] = DRUM[i - 1], [x2, z2] = DRUM[i];
  const [nx, nz] = drumNormal(i - 1), [nx2, nz2] = drumNormal(i);
  const columns = quiltGrid(start, end), rows = quiltGrid(0, height);
  const position: number[] = [], uv: number[] = [], indices: number[] = [];
  const bulge = (distance: number) => Math.abs(Math.sin(Math.PI * distance / QUILT_PITCH));
  for (const y of rows) for (const s of columns) {
    const t = (s - start) / (end - start);
    const lift = 0.131 + 0.176 * (bulge(s) * bulge(y)) ** 0.62;
    position.push(THREE.MathUtils.lerp(x, x2, t) + lift * THREE.MathUtils.lerp(nx, nx2, t), y0 + y,
      THREE.MathUtils.lerp(z, z2, t) + lift * THREE.MathUtils.lerp(nz, nz2, t));
    uv.push(s / 2, y / 2);
  }
  for (let row = 1; row < rows.length; row++) for (let col = 1; col < columns.length; col++) {
    const a = (row - 1) * columns.length + col - 1, b = a + columns.length;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function buildSilverWall(b: LevelBuilder) {
  let distance = 0;
  for (let i = 1; i < DRUM.length; i++) {
    const [x, z] = DRUM[i - 1], [x2, z2] = DRUM[i];
    const length = Math.hypot(x2 - x, z2 - z), next = distance + length;
    b.geo('farmQuilt', quiltSpan(i, distance, next, HALL_FLOOR + 0.35, 21.8), {
      batch: 'drum insulation', nativeUV: true, castShadow: false,
    });
    distance = next;
    for (const h of [0.26, 4.55, 10.1, 15.25, 21.91]) {
      const y = HALL_FLOOR + h;
      beam(b, [x, y, z - 0.31], [x2, y, z2 - 0.31], 0.13, h === 4.55 ? 0.23 : 0.10, STEEL);
    }
    if (i % 2 === 1) {
      box(b, STEEL, [0.112, 22.0, 0.23], [x, HALL_FLOOR + 11.15, z - 0.25], 0.019);
      for (const h of [0.55, 4.56, 10.1, 15.25, 21.89]) {
        box(b, SILVER, [0.28, 0.19, 0.055], [x, HALL_FLOOR + h, z - 0.385], 0.014);
      }
    }
  }
}

function roundRect(path: THREE.Path, w: number, h: number, r: number) {
  const x = w / 2, y = h / 2;
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y); path.quadraticCurveTo(x, -y, x, -y + r);
  path.lineTo(x, y - r); path.quadraticCurveTo(x, y, x - r, y);
  path.lineTo(-x + r, y); path.quadraticCurveTo(-x, y, -x, y - r);
  path.lineTo(-x, -y + r); path.quadraticCurveTo(-x, -y, -x + r, -y);
  path.closePath();
}

function pressurePlate(w: number, h: number, rad: number, depth: number, lip = 0) {
  const shape = new THREE.Shape();
  roundRect(shape, w, h, rad);
  if (lip) {
    const hole = new THREE.Path();
    roundRect(hole, w - 2 * lip, h - 2 * lip, rad - lip * 0.52);
    shape.holes.push(hole);
  }
  return new THREE.ExtrudeGeometry(shape, { bevelEnabled: false, depth, curveSegments: 6 }).translate(0, 0, -depth / 2);
}

const ENAMEL = paintFin('#b2b8aa', { wear: 0.56, rough: 0.53, dirt: 0.50 });
const TEAL = paintFin('#387b7d', { rough: 0.46, wear: 0.42, dirt: 0.62 });
const LABEL = '#303f39';
const leaf = spec(ENAMEL, (p) => {
  if (p.axis !== '-z') return;
  p.panel(0.11, 0.11, p.w - 0.22, p.h - 0.22, { r: 0.38, wd: 0.026, bolts: true });
  p.panel(p.w * 0.18, p.h * 0.15, p.w * 0.64, p.h * 0.69, { r: 0.18, wd: 0.025 });
  for (const u of [0.19, 0.81]) for (const v of [0.30, 0.70]) {
    p.seam(p.w * u, p.h * v, p.w * (u < 0.5 ? 0.32 : 0.68), p.h * (v < 0.5 ? 0.39 : 0.61), 0.020);
  }
  p.text('09  /  THE HEART', p.w / 2, 0.67, 0.22, LABEL, { align: 'center' });
  p.text('GARDEN AIRLOCK', p.w / 2, 0.93, 0.105, LABEL, { align: 'center', spacing: 0.012 });
  p.text('THERMAL BARRIER  •  KEEP SEALED', p.w / 2, p.h - 0.46, 0.11, LABEL, { align: 'center' });
  p.plate(p.w * 0.40, p.h * 0.63, 0.82, 0.40, ['THERMAL INTERLOCK', 'HATCH / 09-A'], 'AEGIS-9');
  p.scuff(p.w - 0.8, p.h / 2, 0.42, 0.62);
}, { hide: ['+z'], detail: 1.32 });
const rim = spec(FIN.zinc);
const gasket = spec(FIN.rubber);
const pipe = spec(TEAL, (p) => {
  if (p.axis !== 'wrap') return;
  p.band(p.h * 0.12, p.h * 0.135, '#7fb1a6');
  p.band(p.h * 0.78, p.h * 0.795, '#7fb1a6');
  p.text('IRRIGATION  /  SUPPLY', p.front, p.h * 0.22, 0.19, '#bed3c6', { align: 'center' });
  p.arrow(p.front, p.h * 0.32, 0.57, -Math.PI / 2, '#a5c5b6');
  p.soot(p.front + 0.43, p.h * 0.72, 0.42, 1.28, 0.18);
}, { map: 'wrap' });
const status = spec(FIN.steel, (p) => {
  if (p.axis === '-z') p.text('SUPPLY / LEVEL', p.w / 2, p.h / 2, 0.066, '#1b3330', { align: 'center' });
}, { hide: ['+z'] });
const access = spec(ENAMEL, (p) => {
  if (p.axis !== '-z') return;
  p.panel(0.11, 0.11, p.w - 0.22, p.h - 0.22, { r: 0.20, wd: 0.015 });
  p.text('SERVICE', p.w / 2, p.h * 0.55, 0.065, LABEL, { align: 'center' });
}, { hide: ['+z'] });

const DOOR_X = 100, DOOR_Z = GARDEN_Z - 0.56;
const PIPE_X = 108.4, PIPE_Z = -84.81, GAUGE_Z = PIPE_Z - 0.97;
const airlockSkin = new ModelSkin('Garden airlock and supply', 2048, (root, m) => {
  const kit = new Kit();
  const add = (geometry: THREE.BufferGeometry, art: SkinSpec, pos: V3, rx = 0) =>
    kit.add(m.armor, at(P(geometry, art), ...pos, rx));
  const y = TENDING_DECK + 2.07;
  add(pressurePlate(5.05, 4.27, 0.46, 0.20), rim, [DOOR_X, y + 0.05, DOOR_Z + 0.18]);
  add(pressurePlate(4.91, 4.13, 0.47, 0.31, 0.25), rim, [DOOR_X, y + 0.05, DOOR_Z - 0.09]);
  add(pressurePlate(4.48, 3.85, 0.37, 0.16, 0.125), gasket, [DOOR_X, y + 0.045, DOOR_Z - 0.26]);
  add(pressurePlate(4.25, 3.62, 0.30, 0.14), leaf, [DOOR_X, y + 0.04, DOOR_Z - 0.27]);
  add(cbox(4.86, 0.20, 0.54, 0.045), rim, [DOOR_X, TENDING_DECK + 0.10, DOOR_Z - 0.25]);
  for (const sign of [-1, 1]) {
    add(cbox(0.36, 0.94, 0.10, 0.048), gasket, [DOOR_X + sign * 1.48, y - 0.03, DOOR_Z - 0.36]);
    for (const h of [-0.38, 0.37]) add(cbox(0.15, 0.10, 0.18, 0.027), rim,
      [DOOR_X + sign * 1.48, y + h, DOOR_Z - 0.42]);
    add(cyl(0.045, 0.76, 10), rim, [DOOR_X + sign * 1.48, y, DOOR_Z - 0.48]);
    for (const h of [-1.53, 1.56]) add(cbox(0.45, 0.24, 0.34, 0.042), rim,
      [DOOR_X + sign * 2.29, y + h, DOOR_Z - 0.14]);
  }

  const service: V3 = [96.22, TENDING_DECK + 0.82, -83.12];
  add(cyl(0.48, 0.20, 32), rim, service, -Math.PI / 2);
  add(cyl(0.37, 0.23, 32), gasket, [service[0], service[1], service[2] - 0.043], -Math.PI / 2);
  // Map the port face upright with the other hatch details.
  add(pressurePlate(0.61, 0.59, 0.24, 0.11), access, [service[0], service[1], service[2] - 0.14]);
  add(cbox(1.95, 0.52, 0.39, 0.09), rim, [DOOR_X, y + 2.54, DOOR_Z - 0.10]);

  const pipeBottom = HALL_FLOOR + 0.12, pipeTop = TENDING_DECK + 13.15;
  add(cyl(0.75, pipeTop - pipeBottom, 32), pipe, [PIPE_X, (pipeTop + pipeBottom) / 2, PIPE_Z]);
  for (const h of [pipeBottom + 0.22, TENDING_DECK + 0.4, TENDING_DECK + 4.8, TENDING_DECK + 10.4, pipeTop - 0.12]) {
    add(cyl(0.88, 0.18, 32), rim, [PIPE_X, h, PIPE_Z]);
    add(cyl(0.82, 0.10, 28), gasket, [PIPE_X, h + 0.14, PIPE_Z]);
    if (h > TENDING_DECK) add(cbox(1.85, 0.31, 0.94, 0.08), rim, [PIPE_X, h, PIPE_Z + 0.54]);
  }
  const elbow = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.79, 0),
    new THREE.Vector3(0, 1.37, 0.64), new THREE.Vector3(0, 1.37, 1.45));
  add(new THREE.TubeGeometry(elbow, 12, 0.75, 24, false), spec(TEAL, undefined, { map: 'native', native: [4.7, 2.2] }), [PIPE_X, pipeTop, PIPE_Z]);

  const gaugeBottom = TENDING_DECK + 0.93, gaugeHeight = 4.5, gaugeMid = gaugeBottom + gaugeHeight / 2;
  add(cbox(0.54, gaugeHeight + 0.34, 0.16, 0.075), gasket, [PIPE_X, gaugeMid, GAUGE_Z + 0.095]);
  for (const h of [gaugeBottom, gaugeBottom + gaugeHeight]) {
    add(cbox(0.58, 0.22, 0.48, 0.046), rim, [PIPE_X, h, GAUGE_Z]);
  }
  for (const sign of [-1, 1]) {
    add(cyl(0.043, gaugeHeight, 9), rim, [PIPE_X + sign * 0.24, gaugeMid, GAUGE_Z - 0.15]);
  }
  for (let i = 1; i < 13; i++) {
    add(cbox(i % 3 ? 0.14 : 0.22, 0.025, 0.042, 0.006), i % 3 ? rim : spec(ENAMEL),
      [PIPE_X + 0.20, gaugeBottom + i * gaugeHeight / 13, GAUGE_Z - 0.16]);
  }
  add(cbox(0.80, 0.27, 0.105, 0.036), status, [PIPE_X, gaugeBottom + gaugeHeight + 0.28, GAUGE_Z - 0.10]);
  kit.into(root);
}, { edge: 0.63 });

export function buildGardenApproach(b: LevelBuilder) {
  b.derive(AIRLOCK, 'steel', () => airlockSkin.materials().paint);
  const root = new THREE.Group();
  const stub = new THREE.MeshStandardMaterial();
  airlockSkin.build(root, { armor: stub, dark: stub, steel: stub, rubber: stub, eye: stub });
  for (const piece of root.children) if (piece instanceof THREE.Mesh) b.geo(AIRLOCK, piece.geometry, { nativeUV: true });
  stub.dispose();

  // The closed preview hatch mounts in front of an opaque drum. The future garden is fully concealed.
  b.physics_box([DOOR_X, TENDING_DECK + 2.1, DOOR_Z], [2.49, 2.1, 0.45]);
  const y = TENDING_DECK + 4.61;
  box(b, DIFFUSER, [1.55, 0.24, 0.085], [DOOR_X, y, DOOR_Z - 0.32], 0.032);
  b.glow(at(cbox(1.38, 0.104, 0.069, 0.024), DOOR_X, y, DOOR_Z - 0.37), AMBER, 2.8);
  b.lamp([DOOR_X, TENDING_DECK + 4.32, GARDEN_Z - 1.55], AMBER, 175, 27);
  b.lamp([DOOR_X, TENDING_DECK + 1.9, GARDEN_Z - 2.05], 0xffce89, 62, 14);

  b.derive(GLASS, 'glass', () => new THREE.MeshPhysicalMaterial({
    color: 0x7fd6c6, roughness: 0.18, metalness: 0, transparent: true, opacity: 0.53,
    emissive: 0x245755, emissiveIntensity: 0.35, depthWrite: false, clearcoat: 1, forceSinglePass: true,
  }));
  const gaugeY = TENDING_DECK + 3.18;
  b.geo(GLASS, at(cyl(0.129, 4.43, 20), PIPE_X, gaugeY, GAUGE_Z));
  const flangeY = TENDING_DECK + 4.65;
  hallIceCluster(b, [PIPE_X - 0.55, flangeY, PIPE_Z - 0.62], [PIPE_X + 0.47, flangeY, PIPE_Z - 0.66], 18411, 0.62);
}

export function irrigationGauge(g: Game) {
  const height = 4.22;
  const column = new THREE.Mesh(cbox(0.060, height, 0.055, 0.021).translate(0, height / 2, 0),
    new THREE.MeshStandardMaterial({ color: 0x234e4e, emissive: 0xdff7eb, emissiveIntensity: 1.46, roughness: 0.27 }));
  column.name = 'Irrigation sight gauge liquid';
  column.position.set(PIPE_X - 0.038, TENDING_DECK + 3.205 - height / 2, GAUGE_Z - 0.1);
  g.scene.add(column);
  g.tagZone(column, column.position);
  return (fill: number) => {
    column.visible = fill > 0.001;
    column.scale.y = fill;
  };
}

export function finishVault(b: LevelBuilder, roof: VaultHeight) {
  const ribs = [65, 74, 84, 95, 106, 117, 128, 138];
  for (const x of ribs) {
    const cuts = HALL.flatMap(([ax, az], i) => {
      const [bx, bz] = HALL[(i + 1) % HALL.length];
      return (ax > x) !== (bx > x) ? [THREE.MathUtils.lerp(az, bz, (x - ax) / (bx - ax))] : [];
    });
    const north = Math.min(...cuts), south = Math.max(...cuts);
    const sections = Math.ceil((south - north) / 2.25);
    const points: V3[] = Array.from({ length: sections + 1 }, (_, i) => {
      const z = THREE.MathUtils.lerp(north, south, i / sections);
      return [x, roof(x, z) - 0.44, z];
    });
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], end = points[i];
      // The web runs between the flanges' inner faces, so none of its faces shares a plane with a flange.
      beam(b, [x, a[1] - 0.035, a[2]], [x, end[1] - 0.035, end[2]], 0.44, 0.79, DARK);
      for (const h of [-0.49, 0.42]) {
        beam(b, [x, a[1] + h, a[2]], [x, end[1] + h, end[2]], h < 0 ? 1.07 : 0.91, 0.16, STEEL);
      }
      if (i % 3 === 2) {
        box(b, SILVER, [1.15, 0.21, 0.31], [x, a[1] - 0.52, a[2]], 0.038);
        for (const s of [-1, 1]) box(b, DARK, [0.11, 0.075, 0.14], [x + s * 0.4, a[1] - 0.65, a[2]], 0.013);
      }
    }
    for (const z of [north + 0.40, south - 0.40]) {
      box(b, DARK, [1.46, 9.0, 0.76], [x, roof(x, z) - 4.78, z], 0.092);
      box(b, STEEL, [1.05, 8.27, 0.85], [x, roof(x, z) - 4.97, z], 0.075);
    }
  }

  // Longitudinal purlins and duct runs follow the usable vault span under the curved hull.
  for (const z of [-131.8, -125.8, -119.8, -113.8, -107.8, -101.8, -95.8, -90.8]) {
    const cuts = HALL.flatMap(([ax, az], i) => {
      const [bx, bz] = HALL[(i + 1) % HALL.length];
      return (az > z) !== (bz > z) ? [THREE.MathUtils.lerp(ax, bx, (z - az) / (bz - az))] : [];
    });
    const left = Math.min(...cuts) + 0.32, right = Math.max(...cuts) - 0.32, y = roof(left, z);
    beam(b, [left, y - 0.30, z], [right, y - 0.30, z], 0.24, 0.44, STEEL);
    if (z === -119.8 || z === -101.8) continue;
    const mainDuct = z === -131.8 || z === -90.8;
    const count = mainDuct ? 2 : 3;
    for (let j = 0; j < count; j++) {
      const offset = j * (mainDuct ? 0.58 : 0.14);
      b.geo(mainDuct ? SAGE : DARK, rod([left, y - 1.08, z + offset], [right, y - 1.08, z + offset],
        mainDuct ? 0.26 : 0.047, mainDuct ? 12 : 6));
    }
    for (const x of ribs.filter((x) => x > left && x < right)) {
      box(b, STEEL, [0.15, 0.86, mainDuct ? 1.25 : 0.54], [x, y - 0.81, z + (mainDuct ? 0.29 : 0.13)], 0.03);
      if (mainDuct) box(b, DARK, [0.28, 0.61, 1.21], [x + 2.1, y - 1.07, z + 0.29], 0.06);
    }
  }
  for (const [x, z] of VAULT_PANELS) {
    const y = roof(x, z) - 0.88;
    box(b, STEEL, [3.7, 0.25, 0.94], [x, y, z], 0.07);
    box(b, DIFFUSER, [3.37, 0.11, 0.76], [x, y - 0.16, z], 0.038);
    hallGrowStrip(b, at(cbox(2.96, 0.06, 0.47, 0.018), x, y - 0.23, z), x, 1.9);
    b.lamp([x, y - 0.8, z], COLD, 365, 36);
  }
  for (const [x, z] of [[98.2, -126], [101.8, -126], [64, -101.5], [139, -107], [73, -128.5], [125, -132]]) {
    box(b, DIFFUSER, [1.69, 0.07, 0.22], [x, TENDING_DECK - 0.70, z], 0.016);
  }
}
