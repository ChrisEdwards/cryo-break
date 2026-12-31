// Local x along the line, z across it. All three runs use the bogie's half gauge.
import type { LevelBuilder, V3 } from '../../game/level';
import { quads, type Quad } from '../shared/blockout-round';
import { Part, toRing } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { ingot, trench } from './layout';
import { CART, GAUGE, trenchCart } from './trench-cart';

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
  // On the west descent clear the ladder's foot before straightening
  // under the bogies. The east descent has the full incline for the slew.
  const length = theta < 0 ? 8 : 12;
  const delta = (Math.abs(t - last / 2) - 1.5) / length;
  const r = approach + (71.2 / Math.cos(theta) - approach) * (1 - smooth(delta));
  // A radial section cuts a slewing track obliquely. Widen that section
  // by secant of the slew angle to preserve gauge normal to the track.
  const dr =
    ((71.2 * Math.tan(theta)) / Math.cos(theta)) * (1 - smooth(delta)) -
    (delta > 0 && delta < 1
      ? (Math.sign(theta) * (71.2 / Math.cos(theta) - approach) * 6 * delta * (1 - delta) * last) / (2 * length * crest)
      : 0);
  const u = (r + d * (radial ? 1 : Math.hypot(1, dr / r)) - 66) / 6;
  const mix = (k: number) =>
    a.left[k] * (1 - u) * (1 - f) + a.right[k] * u * (1 - f) + b.left[k] * (1 - u) * f + b.right[k] * u * f;
  const across = 66 + 6 * u;
  const g = f * across <= 66 * (1 - u) ? (f * across) / 66 : 1 - ((1 - f) * across) / 72;
  return [mix(0), a.y + (b.y - a.y) * g, mix(1)];
}

// Leave the walk collider continuous over the narrow rope channel.
export function trenchDeck(b: LevelBuilder, floor: string) {
  const deck: Quad[] = [],
    channel: Quad[] = [];
  const section = (t: number) => {
    const a = incline(t, -0.144),
      c = incline(t, 0.144);
    const lower = ([x, y, z]: V3): V3 => [x, y - 0.084, z];
    const edge = (r: number) => {
      const i = Math.min(Math.floor(t), last - 1),
        f = t - i;
      const k = r === 66 ? 'left' : 'right';
      const p = trench[i],
        q = trench[i + 1];
      return [p[k][0] * (1 - f) + q[k][0] * f, p.y * (1 - f) + q.y * f, p[k][1] * (1 - f) + q[k][1] * f] as V3;
    };
    return [edge(66), a, lower(a), lower(c), c, edge(72)];
  };
  let prev = section(0);
  for (let k = 1; k <= last * 6; k++) {
    const row = section(k / 6);
    for (let i = 0; i < 5; i++) (i === 0 || i === 4 ? deck : channel).push([prev[i], prev[i + 1], row[i + 1], row[i]]);
    prev = row;
  }
  b.geo(floor, quads(deck), { floor: true });
  b.geo('gallery-flangeway', toRing(quads(channel)), { castShadow: false, batch: 'gallery-grooves' });
}

// Oriented hulls leave the aisle and doorway corners clear.
export function galleryHull(
  b: LevelBuilder,
  at: V3,
  angle: number,
  start: number,
  end: number,
  z: number,
  half: number,
  h: number,
) {
  const points = [];
  for (const x of [start, end])
    for (const d of [z - half, z + half])
      for (const y of [0, h])
        points.push(
          at[0] + x * Math.cos(angle) + d * Math.sin(angle),
          at[1] + y,
          at[2] - x * Math.sin(angle) + d * Math.cos(angle),
        );
  b.physics.addStaticHull(new Float32Array(points));
}
function stop(b: LevelBuilder, root: Part, at: V3, angle: number) {
  galleryHull(b, at, angle, -0.16, 0.52, 0, 0.59, 0.64);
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
  root.merge(p, ...at, angle);
}

const toe = 14 * rad,
  run = 8.4;
// Distance west from the points. The diverging stock rail follows the outside
// of the branch. Its blade and the straight blade cross just once.
const through: Line = (t) => point(toe - t / main, main);
const branch: Line = (t) => point(toe - t / main, main - (main - siding) * smooth(t / run));
function turnout(b: LevelBuilder, p: Part) {
  const end = (toe + 21.5 * rad) * main,
    park = (toe + 2.55 * rad) * main;
  const straight = parallel(through, GAUGE),
    curved = parallel(branch, -GAUGE);
  rail(b, p, sample(parallel(through, -GAUGE), 0, end, 116));
  rail(b, p, sample(parallel(branch, GAUGE), 0, park, 106));
  // The closed point kisses its stock rail. The other stands a flange clear.
  // The normal offset on the curved line also moves its head forward along
  // the straight. The two chainages below coincide to within 1 mm.
  const frog = 3.886,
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
  nose.add('castDark', box(1.46, 0.016, 0.54, 0.004).translate(0, -0.005, 0));
  for (const s of [-1, 1]) {
    for (const x of [-0.58, -0.36, 0.36, 0.58]) nose.add('steel', rod(0.024, 0.014, 6).translate(x, 0.008, s * 0.212));
  }
  p.merge(nose, ...straight(frog), yaw(through, frog) - halfAngle);
  p.merge(lever(), ...through(0.48), yaw(through, 0.48) + Math.PI);
  stop(b, p, through(end), yaw(through, end));
  stop(b, p, branch(park), yaw(branch, park));
}

// Keep the storage pocket between the pit lip and a short aisle guard.
// The bogie centres form a chord. Seat both pivots on the track centreline.
function storage(b: LevelBuilder, p: Part) {
  for (const [degrees, load] of [
    [-0.98, 'empty'],
    [1.61, 'half'],
  ] as const) {
    const a = degrees * rad,
      at = point(a, Math.sqrt(siding * siding - 0.82 ** 2));
    p.merge(trenchCart(load, siding), ...at, a);
    galleryHull(b, at, a, -CART.half[0], CART.half[0], 0, CART.half[2], load === 'empty' ? 0.73 : 1.34);
  }
  const guard: Line = (t) => point(t * rad, siding + 0.78);
  for (const y of [0.47, 0.94]) {
    const run = sample(guard, -2.4, 3, 12);

    run.forEach((v) => (v[1] += y));
    p.add('rustChip', tube(run, 0.039, 10), { wear: 0.55 });
  }
  for (const t of [-2.4, -0.6, 1.2, 3]) {
    const at = guard(t);
    p.add(
      'hullBlack',
      box(0.19, 0.068, 0.18)
        .rotateY(t * rad)
        .translate(at[0], 2.035, at[2]),
    );
    p.add(
      'foundryOrange',
      box(0.077, 0.905, 0.077)
        .rotateY(t * rad)
        .translate(at[0], 2.47, at[2]),
      { wear: 0.61 },
    );
    if (t < 3) galleryHull(b, guard(t + 0.9), (t + 0.9) * rad, -1.16, 1.16, 0, 0.042, 0.97);
  }
}

function lever() {
  const p = new Part();
  p.add('hullBlack', box(0.34, 0.014, 2.08).translate(0, -0.004, -0.5));
  p.add('railSteel', box(0.083, 0.016, 1.82).translate(0, 0.005, -0.54), { wear: 1 });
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
  galleryHull(b, incline(end), angle, 0, 1.96, z, 0.43, 0.82);
  const base = box(1.99, 0.105, 0.88, 0.022).rotateY(angle);
  const [bx, by, bz] = shift(incline(end), angle, z, 0.064);
  b.geo('gallery-flangeway', base.translate(bx + 0.97 * Math.cos(angle), by, bz - 0.97 * Math.sin(angle)), {
    castShadow: false,
    batch: 'gallery-grooves',
  });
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
  // Reduction case and keyed cover, finned motor with a fan guard.
  q.add('foundryOrange', box(0.31, 0.61, 0.61, 0.075).translate(1.046, 0.413, z), { wear: 1 });
  q.add('castGrey', drum(1.19, 0.245, 0.055));
  q.add('steel', drum(1.235, 0.138, 0.1));
  q.add('castDark', drum(1.3, 0.195, 0.54));
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    q.add('railSteel', box(0.42, 0.055, 0.016, 0.004).translate(0, 0.196, 0).rotateX(a).translate(1.56, 0.47, z), {
      shade: 0.54,
    });
    if (i % 2 === 0)
      q.add(
        'steel',
        rod(0.023, 0.023, 6)
          .rotateZ(-Math.PI / 2)
          .translate(1.24, 0.47 + 0.207 * Math.cos(a), z + 0.207 * Math.sin(a)),
      );
  }
  q.add('rustChip', drum(1.79, 0.222, 0.139), { wear: 1 });
  q.add('rubber', drum(1.925, 0.177, 0.024));
  for (let k = -3; k <= 3; k++)
    q.add('steel', box(0.014, 0.016, 2 * Math.sqrt(0.029 - (k * 0.044) ** 2), 0.004).translate(1.951, 0.47 + k * 0.044, z));
  q.add('castGrey', box(0.39, 0.21, 0.32, 0.025).translate(1.54, 0.213, z));
  // Band around the free end. One end pinned to the bed, one to the arm.
  q.add('railSteel', drum(0.018, 0.226, 0.18), { shade: 0.52 });
  q.add('steel', drum(0.002, 0.085, 0.025));
  q.add('rustChip', box(0.085, 0.32, 0.08).translate(0.113, 0.265, z - side * 0.22));
  const band: V3[] = [];
  for (let k = 0; k <= 25; k++) {
    const a = -0.45 + k * 0.215;
    band.push([0.113, 0.47 + 0.243 * Math.sin(a), z - side * 0.243 * Math.cos(a)]);
  }
  for (const dx of [-0.022, 0, 0.022]) q.add('hullBlack', tube(band, 0.017, 8).translate(dx, 0, 0));
  q.add('foundryOrange', tube([band[25], [0.11, 0.34, z + side * 0.25], [0.11, 0.87, z + side * 0.34]], 0.027));
  q.add(
    'rubber',
    tube(
      [
        [0.11, 0.84, z + side * 0.335],
        [0.11, 1.014, z + side * 0.367],
      ],
      0.044,
    ),
  );
  q.add(
    'steel',
    rod(0.053, 0.15)
      .rotateZ(-Math.PI / 2)
      .translate(0.038, 0.34, z + side * 0.25),
  );
  q.add('castGrey', box(0.075, 0.24, 0.08).translate(0.11, 0.219, z + side * 0.25));
  // Reversing contactor, two dead buttons and an armoured feed into the slab.
  q.add('hullBlack', box(0.303, 0.174, 0.26, 0.026).translate(1.048, 0.79, z));
  q.add('rustChip', box(0.32, 0.028, 0.28).translate(1.048, 0.882, z));
  for (const s of [-1, 1]) {
    q.add('steel', rod(0.049, 0.023).translate(1.048 + s * 0.072, 0.895, z));
    q.add(s > 0 ? 'rustChip' : 'coldSage', rod(0.036, 0.026).translate(1.048 + s * 0.072, 0.914, z));
  }
  q.add(
    'rubber',
    tube(
      [
        [1.048, 0.8, z],
        [1.048, 0.8, z - side * 0.31],
        [1.048, 0.72, z - side * 0.38],
        [1.048, 0.26, z - side * 0.38],
        [1.048, 0.2, z - side * 0.51],
        [1.048, 0.14, z - side * 0.55],
        [1.048, 0, z - side * 0.55],
      ],
      0.033,
    ),
  );
  q.add('steel', rod(0.074, 0.082, 8).translate(1.048, 0, z - side * 0.55));
  q.add(
    'railSteel',
    tube(
      [
        [1.17, 0.81, z],
        [1.4, 0.81, z],
        [1.51, 0.73, z],
        [1.51, 0.61, z],
      ],
      0.022,
    ),
  );
  // Both lips of the sheave fit within 280 mm of centre. Slot starts at 321 mm.
  q.add('castDark', rod(0.143, 0.01, 28).translate(0.39, 0.001, -0.14 * side));
  q.add('railSteel', rod(0.126, 0.009, 24).translate(0.39, 0.007, -0.14 * side), { shade: 0.46 });
  q.add('brass', rod(0.046, 0.009, 12).translate(0.39, 0.012, -0.14 * side), { shade: 0.48 });
  const lead: V3[] = [[0, 0.008, 0]];
  for (let i = 0; i <= 8; i++)
    lead.push([0.39 + 0.14 * Math.sin((i * Math.PI) / 16), 0.008, -side * 0.14 * (1 - Math.cos((i * Math.PI) / 16))]);
  lead.push(
    [0.53, -0.026, -side * 0.31],
    [0.53, -0.026, -side * 0.5],
    [0.53, -0.026, -side * 0.61],
    [0.53, -0.026, -side * 0.96],
    [0.53, 0.152, -side * 1.115],
    [0.53, 0.21, z],
  );
  // Bell mouth where the returning rope rises off the deck beside the bed.
  const eye = -side * 1.007;
  q.add('castGrey', turn([[.104,-.01],[.104,.018],[.093,.026],[.076,.026],[.07,.013]],24).scale(1,1,1.31).translate(.53,0,eye));
  q.add('railSteel', turn([[.085,.021],[.081,.036],[.073,.039],[.064,.031],[.061,.014]],24).scale(1,1,1.31).translate(.53,0,eye),{wear:1});
  const throat=rod(.068,.019,24).scale(1,1,1.31).translate(.53,0,eye).rotateY(angle);
  b.geo('gallery-flangeway',throat.translate(...incline(end)),{castShadow:false,batch:'gallery-grooves'});
  // The transverse return passes underneath the running face.
  q.add('steel', tube(lead, 0.014, 8), { shade: 0.58 });
  p.merge(q, ...incline(end), angle);
  const start = last / 2 + side * 2;
  const rope = sample((t) => incline(t), start, end, 90).map(([x, y, z], i): V3 => [
    x,
    y - 0.021 + 0.029 * smooth((i - 86) / 4),
    z,
  ]);
  p.add('railSteel', tube([[-43 + side * 1.43, -2.63, 20.6], ...rope], 0.014, 9), { shade: 0.8 });
  for (let k = 1; k <= 10; k++) {
    const t = end - side * (k * 1.5 - 0.02),
      a = yaw(incline, t),
      at = incline(t);
    const prev = incline(t - 0.03),
      next = incline(t + 0.03);
    const pitch = Math.atan2(next[1] - prev[1], Math.hypot(next[0] - prev[0], next[2] - prev[2]));
    const roller = new Part();
    roller.add(
      'railSteel',
      rod(0.029, 0.184, 14)
        .rotateX(Math.PI / 2)
        .translate(0, -0.061, -0.092),
    );
    for (const dz of [-0.107, 0.107]) {
      roller.add('rustChip', box(0.152, 0.078, 0.045).translate(0, -0.044, dz), { wear: 1 });
      roller.add('steel', rod(0.015, 0.01, 6).translate(0.047, -0.015, dz));
    }
    p.merge(roller, ...at, a, 0, pitch);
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
  // Ease the final half metre sideways to leave the booth throat open.
  const west: Line = (t) => point(-crest - t * 2.8 * rad, approach - 0.52 * smooth(t));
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
    rail(b, p, sample(parallel(west, -s * GAUGE), 0, 1, 20));
    haulage(b, p, s);
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 3; k++) {
        const t = (s === 1 ? last : 0) - s * (j + (k + 0.5) / 3);
        for (const r of [66.56, 71.5]) {
          const a = crest * ((2 * t) / last - 1);
          const centre = incline(t);
          const d = r - Math.hypot(centre[0] + 43, centre[2] + 50.6);
          if (Math.abs(d) < 0.91) continue;
          const [x, y, z] = incline(t, d, true);
          p.add(
            'cutSteel',
            box(0.047, 0.01, 0.31 + 0.05 * Math.cos(k + j), 0.004)
              .translate(0, 0.018, 0.04 * Math.sin(j))
              .rotateZ(s * 0.32)
              .rotateY(a)
              .translate(x, y, z),
            { wear: 1, shadow: false },
          );
          p.add(
            'railSteel',
            box(0.068, 0.038, 0.83, 0.007)
              .rotateZ(s * 0.32)
              .rotateY(a)
              .translate(x, y, z),
            { shade: 0.36, shadow: false },
          );
        }
      }
  }
  stop(b, p, west(1), yaw(west, 1));
  turnout(b, p);
  storage(b, p);
}
