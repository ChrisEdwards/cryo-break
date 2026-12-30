// Local x along the line, z across it. All three runs use the bogie's half gauge.
import type { LevelBuilder, V3 } from '../../game/level';
import { quads, type Quad } from '../shared/blockout-round';
import { Part, toRing } from '../kit/paint';
import { box, rod, tube } from '../kit/shape';
import { ingot, trench } from './layout';
import { GAUGE } from './trench-cart';

const rad = Math.PI / 180,
  crest = 17.3 * rad,
  approach = 67.55,
  main = 74.75,
  siding = 72.9;
type Line = (t: number) => V3;
const sample = (line: Line, start: number, end: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => line(start + ((end - start) * i) / n));
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
function point(a: number, r: number, y = 2): V3 {
  const [x, z] = ingot(a / rad, r);
  return [x, y, z];
}
function yaw(line: Line, t: number) {
  const a = line(t - 0.0001),
    b = line(t + 0.0001);
  return Math.atan2(a[2] - b[2], b[0] - a[0]);
}
function shift([x, y, z]: V3, angle: number, d: number, h = 0): V3 {
  return [x + Math.sin(angle) * d, y + h, z + Math.cos(angle) * d];
}
const parallel =
  (line: Line, d: number): Line =>
  (t) =>
    shift(line(t), yaw(line, t), d);

// Sweep a dark flangeway and a polished, bevelled running face. No cylinders above the deck.
function rail(b: LevelBuilder, p: Part, path: V3[], taper = false) {
  const bed: Quad[] = [],
    top: Quad[] = [],
    edge: Quad[] = [];
  let last: V3[] = [];
  path.forEach(([x, y, z], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(i + 1, path.length - 1)];
    const angle = Math.atan2(a[2] - b[2], b[0] - a[0]);
    const w = taper ? 0.12 + 0.88 * smooth(i / 9) : 1;
    const row = [
      [-0.079, 0.007],
      [-0.029 * w, 0.009],
      [-0.022 * w, 0.018],
      [0.022 * w, 0.018],
      [0.029 * w, 0.009],
      [0.079, 0.007],
    ].map(([d, h]) => shift([x, y, z], angle, d, h));
    if (i) {
      const band = (j: number, k: number): Quad => [last[j], last[k], row[k], row[j]];
      bed.push(band(0, 5));
      edge.push(band(1, 2), band(3, 4));
      top.push(band(2, 3));
    }
    last = row;
  });
  b.geo('gallery-flangeway', toRing(quads(bed)), { castShadow: false, batch: 'gallery-grooves' });
  p.add('railSteel', toRing(quads(edge)), { shade: 0.54, shadow: false });
  b.geo('gallery-running-face', toRing(quads(top)), { castShadow: false, batch: 'gallery-heads' });
}

// Interpolate on the same diagonal as strip's two triangles. At the bottom the
// track straightens under the parked cart, without moving its cover collider.
const last = trench.length - 1;
function incline(t: number, d = 0, radial = false): V3 {
  const i = Math.max(0, Math.min(last - 1, Math.floor(t))),
    f = t - i,
    a = trench[i],
    b = trench[i + 1];
  const theta = crest * ((2 * t) / last - 1);
  const r = approach + (71.2 / Math.cos(theta) - approach) * (1 - smooth((Math.abs(t - last / 2) - 1.5) / 12));
  // A radial section cuts a slewing track obliquely. Widen that section
  // by secant of the slew angle to preserve gauge normal to the track.
  const delta = (Math.abs(t - last / 2) - 1.5) / 12;
  const dr =
    ((71.2 * Math.tan(theta)) / Math.cos(theta)) * (1 - smooth(delta)) -
    (delta > 0 && delta < 1
      ? (Math.sign(theta) * (71.2 / Math.cos(theta) - approach) * 6 * delta * (1 - delta) * last) / (24 * crest)
      : 0);
  const u = (r + d * (radial ? 1 : Math.hypot(1, dr / r)) - 66) / 6;
  const mix = (k: number) =>
    a.left[k] * (1 - u) * (1 - f) + a.right[k] * u * (1 - f) + b.left[k] * (1 - u) * f + b.right[k] * u * f;
  const g = f * (72 - 6 * u) <= 66 * (1 - u) ? (f * (72 - 6 * u)) / 66 : 1 - ((1 - f) * (72 - 6 * u)) / 72;
  return [mix(0), a.y + (b.y - a.y) * g, mix(1)];
}

function stop() {
  const p = new Part();
  for (const s of [-1, 1]) {
    const z = s * GAUGE;
    p.add('hullBlack', box(0.82, 0.072, 0.18).translate(0.16, 0.046, z));
    p.add('rustChip', box(0.12, 0.54, 0.13, 0.016).translate(0, 0.31, z), { wear: 1 });
    p.add('steel', box(0.64, 0.09, 0.09).rotateZ(-0.76).translate(0.26, 0.28, z));
    for (const x of [-0.18, 0.48]) p.add('steel', rod(0.032, 0.023, 6).translate(x, 0.082, z));
    p.add(
      'rubber',
      rod(0.104, 0.105, 16)
        .rotateZ(Math.PI / 2)
        .translate(-0.085, 0.525, s * 0.36),
    );
  }
  p.add('foundryOrange', box(0.17, 0.23, 1.19, 0.022).translate(0, 0.525, 0), { wear: 1 });
  p.decal({ kind: 'hazard', w: 1.08, h: 0.08 }, -0.086, 0.59, 0, -Math.PI / 2);
  return p;
}

const toe = 14 * rad,
  run = 8.4;
// Distance west from the points. The diverging stock rail follows the outside
// of the branch. Its blade and the straight blade cross just once.
const through: Line = (t) => point(toe - t / main, main);
const branch: Line = (t) => point(toe - t / main, main - (main - siding) * smooth(t / run));
function turnout(b: LevelBuilder, p: Part) {
  const end = (toe + 21.5 * rad) * main,
    park = (toe + 15.5 * rad) * main;
  const straight = parallel(through, GAUGE),
    curved = parallel(branch, -GAUGE);
  rail(b, p, sample(parallel(through, -GAUGE), 0, end, 116));
  rail(b, p, sample(parallel(branch, GAUGE), 0, park, 106));
  // The closed point kisses its stock rail. The other stands a flange clear.
  // The normal offset on the curved line also moves its head back along
  // the straight. The two chainages below coincide to within 1 mm.
  const frog = 3.634,
    branchFrog = 3.76,
    halfAngle = 0.1595;
  for (const s of [-1, 1]) {
    const inner = s === 1 ? straight : curved,
      route = s === 1 ? through : branch;
    const crossing = s === 1 ? frog : branchFrog;
    const blade: Line = (t) => {
      const separation = (main - siding) * smooth(t / run);
      const clearance = s === 1 ? 0.034 + 0.029 * smooth(t / 0.7) : 0.115;
      return shift(inner(t), yaw(route, t), -s * Math.max(0, clearance - separation));
    };
    // Each wing bends away at the throat to leave an uninterrupted
    // flange path alongside the nose. Only the downstream pair meet.
    const wing: Line = (u) => {
      const a = yaw(through, frog) - halfAngle;
      const [x, y, z] = shift(
        straight(frog),
        a,
        s * (0.05 + (u + 0.31) * Math.tan(halfAngle) + 0.048 * smooth((u - 0.29) / 0.13)),
      );
      return [x + u * Math.cos(a), y, z - u * Math.sin(a)];
    };
    rail(b, p, [...sample(blade, 0, crossing - 0.35, 34), ...sample(wing, -0.31, 0.42, 12)], true);
    rail(
      b,
      p,
      [...sample(inner, crossing + 0.015, crossing + 0.32, 10), ...sample(inner, crossing + 0.41, s === 1 ? end : park, 96)],
      true,
    );
    const check: Line = (t) =>
      shift(route(t), yaw(route, t), -s * (GAUGE - 0.093 - 0.065 * smooth((Math.abs(t - crossing) - 0.68) / 0.19)));
    rail(b, p, sample(check, crossing - 0.87, crossing + 0.87, 20));
  }
  const nose = new Part();
  nose.add('castDark', box(1.46, 0.016, 0.54, 0.006).translate(0, 0, 0));
  for (const s of [-1, 1]) {
    for (const x of [-0.58, -0.36, 0.36, 0.58]) nose.add('steel', rod(0.024, 0.014, 6).translate(x, 0.008, s * 0.212));
  }
  p.merge(nose, ...straight(frog), yaw(through, frog) - halfAngle);
  p.merge(lever(), ...through(0.48), yaw(through, 0.48) + Math.PI);
  p.merge(stop(), ...through(end), yaw(through, end));
  p.merge(stop(), ...branch(park), yaw(branch, park));
}

function lever() {
  const p = new Part();
  p.add('hullBlack', box(0.34, 0.014, 2.08).translate(0, 0.002, -0.5));
  p.add('railSteel', box(0.083, 0.016, 1.82).translate(0, 0.004, -0.54), { wear: 1 });
  for (const z of [-0.32, 0.28, -1.34]) {
    p.add('castGrey', box(0.12, 0.018, 0.068).translate(0, 0.018, z));
    p.add('brass', rod(0.023, 0.01, 8).translate(0, 0.027, z), { shade: 0.52 });
  }
  p.add('castDark', box(0.58, 0.054, 0.43, 0.018).translate(0, 0.032, -1.34));
  for (const z of [-1.48, -1.2]) {
    p.add('rustChip', box(0.26, 0.19, 0.048, 0.022).translate(0, 0.123, z));
    p.add(
      'steel',
      rod(0.054, 0.058, 16)
        .rotateX(Math.PI / 2)
        .translate(0, 0.196, z - 0.029),
    );
    for (const x of [-0.224, 0.224]) p.add('steel', rod(0.032, 0.025, 6).translate(x, 0.058, z));
  }
  p.add(
    'foundryOrange',
    rod(0.143, 0.218, 24)
      .rotateX(Math.PI / 2)
      .translate(0, 0.196, -1.449),
    { wear: 1 },
  );
  p.add('railSteel', rod(0.036, 0.84).rotateZ(-1.49).translate(0, 0.196, -1.34), { wear: 1 });
  p.add('rubber', rod(0.057, 0.32, 16).rotateZ(-1.49).translate(0.72, 0.254, -1.34));
  for (const x of [0.73, 1.02])
    p.add(
      'yellow',
      rod(0.061, 0.024)
        .rotateZ(-1.49)
        .translate(x, 0.196 + 0.081 * x, -1.34),
      { wear: 0.6 },
    );
  return p;
}

// Right-angle fairlead at deck level. The drum is parallel to the track,
// leaving the entire loading gauge clear through the return.
function haulage(b: LevelBuilder, p: Part, side: number) {
  const end = side > 0 ? last : 0,
    angle = side > 0 ? crest : Math.PI - crest;
  const q = new Part(),
    z = -1.58 * side;
  q.add('castDark', box(1.24, 0.105, 0.84, 0.02).translate(0.58, 0.064, z));
  for (const x of [0.25, 0.85]) {
    q.add('foundryOrange', box(0.096, 0.52, 0.51, 0.046).translate(x, 0.312, z), { wear: 1 });
    q.add(
      'castGrey',
      rod(0.155, 0.13, 20)
        .rotateZ(-Math.PI / 2)
        .translate(x - 0.065, 0.47, z),
    );
    for (const dz of [-0.34, 0.34]) q.add('steel', rod(0.041, 0.036, 6).translate(x, 0.109, z + dz));
  }
  const drum = (x: number, r: number, w: number) =>
    rod(r, w, 24)
      .rotateZ(-Math.PI / 2)
      .translate(x, 0.47, z);
  q.add('castDark', drum(0.26, 0.245, 0.58));
  for (const x of [0.3, 0.754]) q.add('rustChip', drum(x, 0.329, 0.046), { wear: 1 });
  for (let i = 0; i < 13; i++) q.add('railSteel', drum(0.35 + i * 0.031, 0.26, 0.029), { shade: 0.44 });
  q.add('foundryOrange', drum(0.92, 0.22, 0.31), { wear: 1 });
  for (let i = 0; i < 5; i++) q.add('hullBlack', drum(0.96 + i * 0.046, 0.235, 0.019));
  q.add('steel', drum(1.226, 0.14, 0.035));
  q.add('castDark', box(0.46, 0.014, 1.46).translate(0.38, 0.001, -0.67 * side));
  q.add('railSteel', rod(0.21, 0.012, 24).translate(0.32, 0.007, -0.21 * side), { shade: 0.46 });
  q.add('brass', rod(0.064, 0.014, 12).translate(0.32, 0.019, -0.21 * side), { shade: 0.48 });
  const lead: V3[] = [[0, 0.014, 0]];
  for (let i = 0; i <= 8; i++)
    lead.push([0.32 + 0.21 * Math.sin((i * Math.PI) / 16), 0.014, -side * 0.21 * (1 - Math.cos((i * Math.PI) / 16))]);
  lead.push(
    [0.53, -0.026, -side * 0.31],
    [0.53, -0.026, -side * 0.5],
    [0.53, 0.014, -side * 0.61],
    [0.53, 0.014, -side * 1.04],
    [0.53, 0.21, z],
  );
  // The transverse return passes underneath the running face.
  q.add('steel', tube(lead, 0.014, 8), { shade: 0.58 });
  p.merge(q, ...incline(end), angle);
  const start = last / 2 + side * 1.82;
  const rope = sample((t) => incline(t), start, end, 64);
  b.geo('gallery-flangeway', tube(rope, 0.075, 8).translate(0, -0.066, 0), { castShadow: false, batch: 'gallery-grooves' });
  const hook = rope[0];
  p.add(
    'railSteel',
    tube([[-43 + side * 1.43, hook[1] + 0.37, 20.6], ...rope.map(([x, y, z]): V3 => [x, y + 0.011, z])], 0.014, 8),
    { shade: 0.74 },
  );
  for (let k = 1; k <= 9; k++) {
    const t = end - side * k * 1.5,
      a = yaw(incline, t),
      at = incline(t);
    const roller = new Part();
    roller.add('castDark', box(0.23, 0.016, 0.275).translate(0, 0.001, 0));
    roller.add(
      'railSteel',
      rod(0.03, 0.18)
        .rotateX(Math.PI / 2)
        .translate(0, -0.011, -0.09),
    );
    for (const dz of [-0.107, 0.107]) roller.add('rustChip', box(0.142, 0.04, 0.044).translate(0, 0.009, dz));
    p.merge(roller, ...at, a);
  }
}

export function galleryTrack(b: LevelBuilder, p: Part) {
  b.derive('gallery-running-face', 'steel', (m) => {
    const worn = m.clone();
    worn.color.setHex(0xc5b5a4);
    worn.metalness = 0.58;
    worn.roughness = 0.32;
    worn.roughnessMap = null;
    return worn;
  });
  b.derive('gallery-flangeway', 'steel', (m) => {
    const dark = m.clone();
    dark.color.setHex(0x120f0e);
    dark.metalness = 0.12;
    dark.roughness = 0.91;
    dark.envMapIntensity = 0.08;
    dark.roughnessMap = null;
    dark.metalnessMap = null;
    return dark;
  });
  const radius = (main - approach) / 2;
  const bend: Line = (t) => shift(point(crest, (main + approach) / 2), -t + crest, -radius);
  for (const s of [-1, 1]) {
    rail(
      b,
      p,
      sample((t) => incline(t, s * GAUGE), 0, last, last * 6),
    );
    rail(b, p, sample(parallel(bend, s * GAUGE), 0, Math.PI, 64));
    rail(
      b,
      p,
      sample((t) => point(t, main - s * GAUGE), crest, toe, 12),
    );
    rail(
      b,
      p,
      sample((t) => point(t, approach + s * GAUGE), -crest, -20.3 * rad, 10),
    );
    haulage(b, p, s);
    for (let j = 0; j < 13; j++)
      for (let k = 0; k < 3; k++) {
        const t = (s === 1 ? last : 0) - s * (j + (k + 0.5) / 3);
        for (const r of [66.56, 71.5]) {
          const a = crest * ((2 * t) / last - 1);
          const centre = incline(t);
          const d = r - Math.hypot(centre[0] + 43, centre[2] + 50.6);
          if (Math.abs(d) < 0.91) continue;
          const [x, y, z] = incline(t, d, true);
          p.add(
            'railSteel',
            box(0.068, 0.033, 0.83, 0.007)
              .rotateZ(s * 0.32)
              .rotateY(a)
              .translate(x, y, z),
            { shade: 0.5, shadow: false },
          );
        }
      }
  }
  p.merge(stop(), ...point(-20.3 * rad, approach), Math.PI - 20.3 * rad);
  turnout(b, p);
}
