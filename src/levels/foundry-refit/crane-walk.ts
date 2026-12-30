import { cabInterior, switchPlate } from './crane-cab';
import { audio } from '../../audio';
import { Q_WORLD } from '../../game/physics';
import { T } from '../../tuning';
import { RING } from '../../render/materials/ring';
import { loose } from '../kit/live';
import { grating, rect, ringBar } from '../kit/round';
import { Mesh, Quaternion, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash, collidersOnly, type Paint } from '../kit/paint';
import { box, Faces, rod, tube, turn } from '../kit/shape';
import { startButton } from '../shared/start-button';
import { strip } from './shell';
import { cabSwitch, crushed, feet, span, stairPoint as stair, stairYaw, wheel } from './layout';

// Mounted high in the stair enclosure and on the outside guard of each open run.
export const workLamps: V3[] = [
  ...[
    [-7, 4.9, -2.6],
    [0, 9, -2.7],
    [7.3, 13, -2.1],
    [0, 17, -1],
    [-7, 21, -1],
  ].map(([u, y, d]) => stair(u, y, d)),
  ...[54, 36, 18, 5].map((a) => feet(wheel(a, 30.16), 19.43)),
  ...[-32, -43, -51, -65, -70.2].map((x): V3 => [x, 24.13, -31.91]),
];

const rad = Math.PI / 180;
const deck = 18.4,
  top = 23.1;
const at = (angle: number, radius: number, y = deck) => feet(wheel(angle, radius), y);

// Local x across the panel, z down the run. The thin cross rods sit below the bearing bars.
function lattice(width: number, length: number) {
  const part = new Part(),
    n = Math.ceil(length / 0.135);
  for (let i = 0; i <= n; i++) {
    const end = i === 0 || i === n;
    part.add(
      end ? 'railSteel' : 'dispatchSteel',
      box(width - 0.048, 0.026, end ? 0.024 : 0.013, 0).translate(0, -0.013, (length - 0.024) * (i / n - 0.5)),
      { shadow: false, frost: 0.07 + hash(i, length) * 0.16, wear: 1.8 },
    );
  }
  for (const s of [-1, 1]) {
    part.add('steel', box(0.024, 0.07, length, 0).translate(s * (width / 2 - 0.012), -0.035, 0), { shadow: false });
    for (const f of [0.12, 0.34])
      part.add('railSteel', box(0.011, 0.015, length, 0).translate(s * width * f, -0.025, 0), { shadow: false });
  }
  return part;
}

// The wire runs through eyes on dog-legged posts. Keep the bottom angle continuous between them.
function wire(b: LevelBuilder, p: Part, a: V3, c: V3, posts: Set<string>) {
  const start = new Vector3(...a),
    end = new Vector3(...c),
    n = Math.ceil(start.distanceTo(end) / 2.5);
  const point = (t: number, h: number): V3 =>
    start
      .clone()
      .lerp(end, t)
      .add(new Vector3(0, h, 0))
      .toArray();
  b.physics.addRail(start, end, 0.72, 0.012);
  p.add('foundryOrange', tube([point(0, 0.033), point(1, 0.033)], 0.035, 4), { shadow: false });
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      [x, y, z] = point(t, 0),
      lean = 0.044 * Math.sin(x * 7 + z);
    const key = [x, y, z].map((v) => v.toFixed(3)).join();
    const torn = a[0] === -51.55 && z === -29.55;
    if (!posts.has(key) && !(torn && i === 7)) {
      posts.add(key);
      p.add('steelDark', box(0.085, 0.145, 0.085, 0).translate(x, y + 0.042, z), { shadow: false });
      p.add(
        'railSteel',
        tube(
          [
            [x, y + 0.1, z],
            [x + lean, y + 0.69, z],
            [x, y + 0.94, z],
          ],
          0.022,
          6,
        ),
        { shadow: false },
      );
      p.add('foundryOrange', box(0.064, 0.095, 0.064, 0).translate(x, y + 0.925, z), { shadow: false });
      p.add('cutSteel', rod(0.035, 0.022, 6).translate(x, y + 0.975, z), { shadow: false });
    }
    if (i === n) break;
    const sag = 0.11 + 0.05 * Math.sin(x + z);
    p.add(
      'steel',
      tube(
        span(0, 1, 7).map((u) =>
          point(
            (i + u) / n,
            (torn && i === 6 ? 0.93 - 1.36 * u : torn && i === 7 ? -0.43 + 1.36 * u : 0.93) - 4 * u * (1 - u) * sag,
          ),
        ),
        0.013,
        5,
      ),
      { shadow: false },
    );
  }
}

// One collider and one pivot for this panel alone. Both outlive checkpoint respawns.
function loosePanel(b: LevelBuilder) {
  const angle = 13.5,
    yaw = -angle * rad,
    hinge = at(angle, 31.2);
  const mesh = new Mesh(loose(lattice(0.95, 1.59)).translate(-0.475, 0, 0));
  mesh.userData.mat = RING;
  mesh.userData.noShadow = true;
  mesh.name = 'Crane breakaway grate';
  mesh.position.set(...hinge);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = yaw;
  const [x, , z] = at(angle, 30.725);
  b.surface([x - 0.68, 18.3, z - 0.9], [x + 0.68, deck, z + 0.9], 'grate');
  const floor = b.physics.addStaticBox(
    new Vector3(...at(angle, 30.725, deck - 0.05)),
    new Vector3(0.475, 0.05, 0.8),
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
  );
  let loaded = false,
    elapsed = -1,
    landing = 0;
  b.live(mesh, hinge, (dt, pos) => {
    if (!mesh.visible) return;
    if (elapsed < 0) {
      const r = Math.hypot(pos.x + 52, pos.z + 30),
        t = Math.atan2(pos.z + 30, pos.x + 52) / rad;
      const here = Math.abs(pos.y - deck) < 0.12 && r > 30.2 && r < 31.2 && t >= 12 && t <= 15;
      if (here) {
        loaded = true;
        mesh.rotation.z = 0.012;
        return;
      }
      if (!loaded) return;
      loaded = false;
      mesh.rotation.z = 0;
      // A teleport off the run (death or restart) mustn't tear it loose.
      if (pos.distanceToSquared(mesh.position) > 4) return;
      floor.setEnabled(false);
      const hit = b.physics.ray(new Vector3(...at(angle, 29.75, deck - 0.4)), new Vector3(0, -1, 0), deck, Q_WORLD);
      landing = (hit?.point.y ?? 0) + 0.45;
      elapsed = 0;
      audio.play('panel_break', { pos: mesh.position.clone(), volume: 1.3 });
    }
    elapsed += dt;
    const swing = Math.min(1, elapsed / 0.46),
      fall = Math.max(0, elapsed - 0.46);
    const tip = 0.22 * Math.sin(swing * Math.PI);
    mesh.rotation.x = tip + fall * 2.3;
    mesh.rotation.z = 1.76 * swing * swing + fall * 3.1;
    mesh.position.set(
      ...at(angle, 31.2 - 1.35 * fall, deck - 0.79 * tip - 2 * fall - (T.player.gravity * fall * fall) / 2),
    );
    if (mesh.position.y <= landing) {
      mesh.visible = false;
      audio.play('panel_crash', { pos: mesh.position.clone(), volume: 3 });
      audio.play('impact_sub', { pos: mesh.position.clone(), volume: 2 });
    }
  });
}

function runway(b: LevelBuilder, p: Part, posts: Set<string>) {
  // The flange runs up to the rail's foot. Its inner 70 cm remain clear even where the brackets are empty.
  for (const [r0, r1, y0, y1, paint] of [
    [31.2, 32.18, 18.31, deck - 0.03, 'dispatchSteel'],
    [31.81, 31.93, 17.44, 18.31, 'steelDark'],
    [31.49, 32.2, 17.35, 17.44, 'steel'],
    [31.9, 32.1, deck, 18.45, 'hullBlack'],
  ] as const)
    p.add(paint, ringBar(rect(r0, r1, y0, y1), 0, 360, { step: 1.5, bevel: 0 }).translate(-52, 0, -30));
  // Roll the crown in one piece. The mill grain runs across the flange, the grease follows the track.
  const crown = new Faces();
  const bands = [
    [31.2, 1.4],
    [31.222, 0.94],
    [31.39, 0.85],
    [31.52, 0.78],
    [31.68, 0.81],
    [31.79, 0.96],
    [31.88, 0.31],
    [32.18, 0.5],
  ];
  for (let i = 0; i < 240; i++) {
    const v = (j: number, k: number) => {
      const [r, tone] = bands[j];
      return {
        p: at(1.5 * k, r, deck - 0.009), // clear of the grating's top, which lies flush with the deck
        n: [0, 1, 0] as V3,
        uv: [r * 0.6, k * 2.7],
        shade: tone * (0.91 + hash(k % 240, j) * 0.16),
        wear: 0,
      };
    };
    for (let j = 1; j < bands.length; j++) crown.quad(v(j - 1, i), v(j - 1, i + 1), v(j, i + 1), v(j, i));
  }
  p.add('runwaySteel', crown.build(), { wet: 0.29 });
  for (const r of [31.21, 32.17])
    p.add(
      'railSteel',
      ringBar(rect(r - 0.01, r + 0.01, 18.38, 18.414), 0, 360, { step: 1.5, bevel: 0 }).translate(-52, 0, -30),
      { frost: 0.35 },
    );
  for (let i = 0; i < 70; i++) {
    const t = hash(i, 7) * 68 - 3,
      r = 31.23 + hash(i, 3) * 0.55;
    p.add(
      i % 4 ? 'dispatchSteel' : 'railSteel',
      box(0.001 + hash(i) * 0.002, 0.009, 0.04 + hash(i, 9) * 0.31, 0)
        .rotateY(-t * rad + 0.24 * hash(i, 12))
        .translate(...at(t, r, deck - 0.012)),
      { shade: 0.94 },
    );
  }
  const surface = (lo: number, hi: number, inside: number, outside: number) => {
    const ribs = span(lo, hi, Math.ceil((hi - lo) / 1.5)).map((t) => ({
      left: wheel(t, inside),
      right: wheel(t, outside),
      y: deck,
    }));
    collidersOnly(b, () => strip(b, ribs, 18.3, 'floor', true));
  };
  surface(-4, 356, 31.2, 31.9);
  // The shallow rail head catches a drift away from the open edge.
  for (let t = -4; t < 356; t += 1.5) {
    if (t >= 59 && t < 65) continue; // cross at the stair landing
    b.physics.addRail(new Vector3(...at(t, 32)), new Vector3(...at(t + 1.5, 32)), 0.2, 0.086);
  }
  for (const [a, c] of [
    [-4, 12],
    [15, 39],
    [46.5, 65],
    [65, 356],
  ]) {
    surface(a, c, 30.25, 31.2);
    const grates = new Part();
    grating(grates, 30.25, 31.2, a, c, deck, {
      pitch: 0.082,
      barDrop: 0.009,
      paint: 'galv',
      cross: 0.22,
      depth: 0.045,
      panel: 3,
      frame: 'galv',
    });
    p.merge(grates, -52, 0, -30);
    p.add('foundryOrange', ringBar(rect(31.16, 31.19, deck, deck + 0.058), a, c, { bevel: 0 }).translate(-52, 0, -30), {
      shadow: false,
    });
    for (let t = a; t < c; t += 2) {
      const [x, , z] = at(t + 1, 30.725);
      b.surface([x - 0.83, 18.3, z - 0.83], [x + 0.83, deck, z + 0.83], 'grate');
    }
  }
  for (const [a, c] of [
    [-4, -1.85],
    [1.85, 39],
    [46.5, 65],
    [65, 356],
  ]) {
    const angles = span(a, c, Math.ceil((c - a) / 4.5));
    for (let i = 1; i < angles.length; i++) wire(b, p, at(angles[i - 1], 30.25), at(angles[i], 30.25), posts);
  }
  for (const t of [
    ...span(-4, 12, 5),
    ...span(15, 39, 8),
    41.5,
    44,
    ...span(46.5, 65, 6),
    ...span(65, 356, 97).slice(1, -1),
  ]) {
    const shoe = new Part();
    shoe.add('steelDark', box(1.64, 0.08, 0.075, 0).translate(-0.56, -0.115, 0));
    shoe.add('steel', box(1.51, 0.055, 0.047, 0).rotateZ(-0.44).translate(-0.45, -0.47, 0));
    shoe.add('steel', box(0.14, 0.59, 0.14, 0).translate(0.205, -0.45, 0));
    if (t >= 39 && t <= 46.5) {
      shoe.add('railSteel', box(1.32, 0.016, 0.083, 0.004).translate(-0.69, -0.07, 0), { frost: 0.36 });
      for (const x of [-1.24, -0.44]) {
        shoe.add('hullBlack', rod(0.044, 0.015, 10).translate(x, -0.064, 0));
        if (t === 41.5 && x === -0.44) continue;
        shoe.add('railSteel', rod(0.024, 0.026, 6).translate(x, -0.012, 0), { frost: 0.23 });
        shoe.add('cutSteel', rod(0.029, 0.064, 6).translate(x, -0.073, 0));
        shoe.add(
          'railSteel',
          box(0.109, 0.026, 0.14, 0)
            .rotateX(t * 0.72)
            .translate(x, -0.04, 0.045),
        );
        shoe.add(
          'foundryOrange',
          box(0.05, 0.22, 0.018, 0)
            .rotateX(t * 0.43)
            .translate(x, -0.15, 0.105),
        );
      }
    }
    p.merge(shoe, ...at(t, 31.6), -t * rad);
  }
  // One band is still caught on the angle at 44 degrees.
  p.merge(lattice(0.95, 1.22), ...at(44.31, 30.75, 17.69), -44 * rad, 1.29, -0.12);
  for (let i = 0; i < 22; i++) {
    const [x, , z] = at(44.31 + i * 0.024, 30.34 + i * 0.04);
    p.add(
      'whiteCool',
      turn(
        [
          [0, -0.04 - 0.16 * hash(i, 17)],
          [0.014, 0],
          [0, 0],
        ],
        5,
      ).translate(x, 17.13, z),
      { frost: 0.42 },
    );
  }
  for (const [x, y, z] of [at(41.5, 30.36), at(39, 30.27)]) {
    p.add(
      'steel',
      tube(
        [
          [x, y - 0.08, z],
          [x - 0.09, y, z],
          [x - 0.16, y - 0.11, z],
          [x - 0.21, y - 0.42, z],
        ],
        0.014,
        6,
      ),
      { frost: 0.25 },
    );
    for (let j = -2; j <= 2; j++)
      p.add(
        'railSteel',
        tube(
          [
            [x - 0.21, y - 0.42, z],
            [x - 0.22 + j * 0.015, y - 0.49 - hash(j) * 0.06, z + j * 0.01],
          ],
          0.004,
          4,
        ),
      );
  }
  for (const [i, t] of span(-4, 65, 53).entries()) {
    const clamp = new Part();
    clamp.add('hullBlack', box(0.17, 0.032, 0.15, 0.006).translate(0, 0.015, 0));
    clamp.add('rubber', rod(0.028, 0.009, 10).translate(-0.027, 0.031, 0));
    if (i !== 17 && i !== 35 && i !== 45) {
      clamp.add('rubber', box(0.045, 0.024, 0.073, 0).translate(0.084, 0.057, 0));
      clamp.add('galvDark', box(0.16, 0.037, 0.097, 0.007).rotateZ(0.23).translate(0.025, 0.057, 0), {
        frost: hash(i) * 0.28,
        wear: 1.6,
      });
      clamp.add('steelDark', rod(0.045, 0.018, 12).translate(-0.027, 0.067, 0));
      clamp.add('railSteel', rod(0.032, 0.033, 6).translate(-0.027, 0.083, 0), { shade: 0.68, frost: 0.13 });
      clamp.add('steel', rod(0.018, 0.009, 8).translate(-0.027, 0.116, 0));
    }
    p.merge(clamp, ...at(t, 31.84), -t * rad);
  }
  loosePanel(b);
}

export function craneWalk(b: LevelBuilder) {
  const p = new Part();
  const solid = (centre: V3, size: V3, paint: Paint, yaw = 0) => {
    const [w, h, d] = size;
    p.add(
      paint,
      box(w, h, d, 0)
        .rotateY(yaw)
        .translate(...centre),
    );
    b.physics.addStaticBox(
      new Vector3(...centre),
      new Vector3(w / 2, h / 2, d / 2),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
    );
  };
  const guard = (a: V3, c: V3) => {
    b.physics.addRail(new Vector3(...a), new Vector3(...c), 0.98);
    for (const h of [0.48, 0.98])
      p.add(
        'railSteel',
        tube(
          [a, c].map(([x, y, z]) => [x, y + h, z]),
          0.042,
          6,
        ),
      );
    const n = Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 2.4);
    for (const t of span(0, 1, n).slice(0, -1))
      p.add('steel', box(0.07, 1, 0.07, 0).translate(a[0] + (c[0] - a[0]) * t, a[1] + 0.5, a[2] + (c[2] - a[2]) * t));
  };
  const flight = (direction: number, base: number, depth: number, width: number) => {
    const run = 13.7,
      rise = 8.2,
      length = Math.hypot(run, rise);
    const end = (sign: number, offset = 0) =>
      stair((sign * direction * run) / 2, base + ((sign + 1) * rise) / 2, depth + offset);
    b.ramp(end(-1), end(1), width, null, 0.22, false, false);
    const steel = new Part();
    const pitch = direction * Math.atan2(rise, run);
    for (const side of [-1, 1]) {
      const z = side * (width / 2 - 0.025);
      const inset = direction === 1 && side === 1 ? 0.84 : 0;
      guard(stair(direction * (-run / 2 + inset), base + (rise * inset) / run, depth + z), end(1, z));
      steel.add(
        'foundryOrange',
        box(length, 0.24, 0.036, 0)
          .rotateZ(pitch)
          .translate(0, rise / 2 - 0.07, z),
      );
      for (const lip of [-1, 1])
        steel.add(
          'foundryOrange',
          box(length, 0.032, 0.1, 0)
            .rotateZ(pitch)
            .translate(0, rise / 2 - 0.07 + lip * 0.13, z + side * 0.023),
        );
    }
    const step = run / 46;
    for (let i = 0; i < 46; i++) {
      const x = direction * ((i + 0.5) * step - run / 2),
        y = ((i + 1) * rise) / 46;
      steel.merge(lattice(width - 0.077, step - 0.046), x + direction * 0.021, y, 0, Math.PI / 2);
      steel.add(
        'foundryOrange',
        box(0.044, 0.066, width - 0.04, 0).translate(x - direction * (step / 2 - 0.02), y - 0.026, 0),
      );
    }
    p.merge(steel, ...stair(0, base, depth), stairYaw);
  };
  // The lower flight runs west behind the upper. The east landing doubles as the doorway on both levels.
  const panel = (u: number, y: number, d: number, w: number, h: number, depth: number, paint: Paint = 'steelDark') =>
    solid(stair(u, y, d), [w, h, depth], paint, stairYaw);
  panel(0, 11.5, -3.9, 17.2, 20, 0.12);
  for (const s of [-1, 1]) panel(8.51 * s, 11.5, -1.75, 0.14, 20, 4.5);
  const tower = new Part();
  for (const u of [-8.43, -6.78, 0, 6.78, 8.43]) {
    for (const depth of [0.22, -3.77]) {
      if (u === -6.78 && depth > 0) continue;
      tower.add('steel', box(0.16, 19.5, 0.15, 0).translate(u, 11.75, depth));
      for (const side of [-1, 1])
        tower.add('foundryOrange', box(0.22, 19.5, 0.032, 0).translate(u, 11.75, depth + side * 0.084));
    }
    for (const y of [2, 10.2, 18.4]) {
      tower.add('steelDark', box(0.18, 0.19, 4.2, 0).translate(u, y - 0.13, -1.79));
      tower.add('steel', box(0.47, 0.58, 0.13, 0).translate(u, y, -3.79));
    }
  }
  for (const u of [-3.39, 3.39])
    for (const y of [6.1, 14.3])
      for (const sign of [-1, 1])
        tower.add(
          'steel',
          box(Math.hypot(6.78, 8.2), 0.13, 0.06, 0)
            .rotateZ(sign * Math.atan2(8.2, 6.78))
            .translate(u, y, -3.69 + sign * 0.04),
        );
  // Keep the foot inaccessible from the hall even at a running jump.
  for (let i = 0; i <= 68; i++) tower.add('steel', box(0.038, 3.4, 0.045, 0).translate(-6.15 + i * 0.214, 3.7, 0.15));
  for (const y of [2.08, 5.36]) tower.add('foundryOrange', box(14.7, 0.13, 0.1, 0).translate(1.16, y, 0.15));
  b.physics.addRail(new Vector3(...stair(-6.18, 2, 0.15)), new Vector3(...stair(8.46, 2, 0.15)), 3.4);
  p.merge(tower, ...stair(0, 0, 0), stairYaw);
  panel(0, 21.5, -1.8, 17.2, 0.18, 4);
  panel(-7.65, 1.87, -1.32, 1.8, 0.26, 5.02);
  panel(7.67, 10.07, -1.85, 1.68, 0.26, 4);
  panel(-7.65, 18.27, 0.1, 1.8, 0.26, 7.9);
  flight(1, 2, -2.87, 1.92);
  flight(-1, 10.2, -0.85, 1.94);
  guard(stair(6.85, 10.2, 0.095), stair(8.4, 10.2, 0.095));
  guard(stair(-8.4, 18.4, -1.79), stair(-6.85, 18.4, -1.79));
  for (const u of [-8.45, -6.35]) guard(stair(u, 18.4, 0.18), stair(u, 18.4, 2.44));
  for (const [x, y, z] of workLamps) {
    const cage = new Part();
    cage.lens(rod(0.079, 0.245, 12).translate(0, -0.12, 0), 0xff820e, 1.15);
    for (const h of [-0.15, 0.13]) cage.add('hullBlack', rod(0.118, 0.035, 12).translate(0, h, 0));
    for (const h of [-0.055, 0.05])
      cage.add(
        'black',
        turn(
          [
            [0.099, h],
            [0.099, h + 0.011],
          ],
          12,
        ),
      );
    for (let i = 0; i < 6; i++)
      cage.add(
        'black',
        rod(0.009, 0.29, 5)
          .translate(0.1, -0.14, 0)
          .rotateY((i * Math.PI) / 3),
      );
    const height = y > 23 ? 1.03 : y === 19.43 ? 1.09 : 0.25;
    cage.add('hullBlack', box(0.049, height + 0.18, 0.055, 0.005).translate(0, 0.09 - height / 2, 0.138));
    cage.add('galvDark', box(0.19, 0.06, 0.33, 0.009).translate(0, -height, 0.14));
    cage.add(
      'rubber',
      tube(
        [
          [0, 0.16, 0],
          [0, 0.23, 0.06],
          [0, 0.2, 0.19],
          [0, -height, 0.19],
        ],
        0.016,
        6,
      ),
    );
    if (y !== 19.43 && y < 23) {
      const depth = 3.92;
      const reach = depth + [-2.6, -2.7, -2.1, -1, -1][workLamps.findIndex((v) => v[1] === y)];
      cage.add('hullBlack', box(0.08, 0.08, reach).translate(0, -height, reach / 2));
    }
    p.merge(cage, x, y, z, y === 19.43 ? Math.atan2(-52 - x, -30 - z) : y < 23 ? stairYaw + Math.PI : 0);
  }

  p.place(b, [0, 0, 0]);
  const posts = new Set<string>();
  runway(b, p, posts);
  const grate = (x0: number, x1: number, z0: number, z1: number, y = top) => {
    const w = x1 - x0,
      d = z1 - z0,
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    b.surface([x0, y - 0.1, z0], [x1, y, z1], 'grate');
    b.physics_box([x, y - 0.05, z], [w / 2, 0.05, d / 2]);
    p.merge(lattice(Math.min(w, d), Math.max(w, d)), x, y, z, w > d ? Math.PI / 2 : 0);
  };
  // A short spur off the fixed ring reaches the hanging ladder. The grab plane
  // starts at deck height even though the steel stops 30 cm clear of it.
  grate(-22.9, -21.78, -30.98, -29.02, deck - 0.012);
  const ladder = b.ladder([-22.85, deck + 0.35, -30], [-22.85, top, -30], Math.PI / 2);
  ladder.base.y = deck;
  grate(-24.8, -22.95, -30.72, -29.28);
  for (const side of [-1, 1]) {
    const z = -30 + 0.98 * side;
    wire(b, p, [-21.75, deck, z], [-22.9, deck, z], posts);
    const edge = -30 + side * 0.68;
    guard([-24.8, top, edge], [-22.98, top, edge]);
    p.add(
      'foundryOrange',
      tube(
        [
          [-22.85, 23.35, -30 + side * 0.52],
          [-22.85, 24, edge],
          [-23.16, 24.08, edge],
        ],
        0.042,
        8,
      ),
    );
    p.add('steelDark', box(0.12, 4.41, 0.09, 0).translate(-23, 20.92, -30 + side * 0.52));
    p.add('foundryOrange', box(3.15, 0.21, 0.14, 0).translate(-21.52, 21.1, -30 + side * 0.52));
  }
  p.add('steel', box(0.23, 0.2, 3.24, 0).translate(-23.2, 22.89, -30));

  // Two square bends on each side of the drum. No floor beneath the machine or across the slots.
  grate(-52.45, -24.8, -30.45, -29.55);
  grate(-68, -63.55, -30.45, -29.55);
  grate(-84, -76.6, -30.45, -29.55);
  for (const x of [-64, -52]) grate(x - 0.45, x + 0.45, -29.55, -27.85);
  grate(-64.45, -51.55, -27.85, -26.95);
  for (const [a, c, z] of [
    [-52.45, -24.8, -30.45],
    [-51.55, -24.8, -29.55],
    [-68, -63.55, -30.45],
    [-68, -64.45, -29.55],
    [-64.45, -51.55, -26.95],
    [-63.55, -52.45, -27.85],
    [-84, -76.6, -30.45],
    [-84, -76.6, -29.55],
  ])
    wire(b, p, [a, top, z], [c, top, z], posts);
  for (const x of [-64.45, -51.55]) wire(b, p, [x, top, -29.55], [x, top, -26.95], posts);
  for (const x of [-63.55, -52.45]) wire(b, p, [x, top, -30.45], [x, top, -27.85], posts);
  for (const x of [-64, -61, -58, -55, -52]) {
    p.add('steel', box(0.088, 0.12, 1.35, 0).translate(x, 22.96, -27.58));
    p.add('steelDark', box(0.066, 0.09, 1.46, 0).rotateX(-0.7).translate(x, 22.46, -27.61));
  }
  // The grating and cables share the hall's non-casting steel batch.
  p.place(b, [0, 0, 0], 0, { shadow: false });
  solid([-71.45, 23.02, -30], [6.9, 0.16, 1.82], 'steel');
  b.ladder([-75.04, 16, -30], [-75.04, 23.1, -30], -Math.PI / 2);
  solid([-75.39, 15.89, -31.22], [3.18, 0.22, 1.62], 'steel');
  solid([-75.39, 15.89, -29.85], [3.18, 0.22, 1.12], 'steel');
  for (const z of [-32.03, -29.29]) {
    guard([-76.98, 16, z], [-73.8, 16, z]);
    p.add('steelDark', box(3.26, 0.19, 0.15, 0).translate(-75.39, 15.75, z));
    p.add(
      'steel',
      tube(
        [
          [-76.6, 15.73, z],
          [-76.6, 20.91, z < -30 ? -31.62 : -28.38],
        ],
        0.07,
        6,
      ),
    );
  }
  for (const z of [-30.52, -29.48]) {
    p.add('steelDark', box(0.11, 7.1, 0.09, 0).translate(-74.91, 19.55, z));
    p.add('steel', box(1.26, 0.12, 0.12, 0).translate(-74.34, 18.34, z));
  }
  for (const z of [-30.91, -29.09]) guard([-74.9, top, z], [-68, top, z]);
  guard([-73.8, 16, -32.03], [-73.8, 16, -30.57]);
  cabInterior(b, p);
  b.data.pickups.push({ kind: 'overcharge', pos: [-72.08, 16.82, -29.78] });
  const [x, y, z] = cabSwitch;
  p.add('steelDark', box(0.16, 1.2, 0.65, 0).translate(-73.74, 16.6, z));
  p.add(
    'railSteel',
    tube(
      [
        [x, 16.72, z],
        [x, 16.59, z - 0.24],
        [-73.76, 16.59, z - 0.24],
      ],
      0.041,
      6,
    ),
  );
  b.physics_box([x, y + 0.58, z], [0.28, 0.58, 0.31]);
  p.add('dispatchSteel', box(0.52, 0.112, 0.58, 0.021).translate(x, y + 0.053, z));
  p.add('hullBlack', box(0.294, 0.86, 0.34, 0.027).translate(x, y + 0.516, z));
  p.add('foundryOrange', box(0.539, 0.208, 0.594, 0.032).translate(x, y + 0.978, z), { wear: 1.93, shade: 0.69 });
  for (const side of [-1, 1]) {
    p.add(
      'railSteel',
      tube(
        [
          [x + 0.114, y + 0.15, z + side * 0.12],
          [x + 0.21, y + 0.26, z + side * 0.12],
          [x + 0.21, y + 0.88, z + side * 0.12],
        ],
        0.021,
        7,
      ),
    );
    for (let i = 0; i < 8; i++)
      p.add('steelDark', rod(0.027, 0.016, 8).translate(x + 0.21, y + 0.66 + i * 0.025, z + side * 0.12));
  }
  const def = startButton('freight_open', { x, y, z, yaw: Math.PI / 2 }, { at: [0, 1.17, 0.11], tilt: Math.PI / 2 });
  b.handGear({ ...def, label: 'OPEN FREIGHT DOOR' });
  const [u, h, v] = crushed;
  switchPlate(p, x, y + 1.16, z);
  // Splayed base, buckled post and an open switch case. The loose lid carries
  // the same door relief as the switch upstairs.
  const wreck = new Part();
  wreck.add(
    'steel',
    turn(
      [
        [0.93, 0.005],
        [0.79, 0.115],
        [0.58, 0.04],
        [0, 0.038],
      ],
      10,
      { flute: (a) => 1 + 0.12 * Math.sin(3 * a) },
    ).translate(-0.32, 0, 0),
  );
  wreck.add('steelDark', box(0.69, 0.12, 0.74, 0.03).rotateZ(-0.14).translate(-0.44, 0.118, 0));
  wreck.add('foundryOrange', box(0.31, 0.51, 0.36, 0.024).rotateZ(0.33).translate(-0.49, 0.39, 0));
  wreck.add('foundryOrange', box(0.88, 0.28, 0.34, 0.016).rotateZ(0.23).translate(-0.19, 0.68, 0));
  wreck.add('hullBlack', box(0.82, 0.129, 0.37, 0).rotateZ(0.23).translate(-0.19, 0.68, 0));
  for (const sign of [-1, 1]) {
    wreck.add(
      'railSteel',
      tube(
        [
          [-0.38, 0.13, sign * 0.19],
          [-0.62, 0.53, sign * 0.23],
          [-0.38, 0.61, sign * 0.22],
          [0.15, 0.73, sign * 0.16],
        ],
        0.033,
        6,
      ),
    );
    wreck.add(
      'foundryOrange',
      box(0.47, 0.12, 0.29, 0.018)
        .rotateX(sign * (sign > 0 ? 0.81 : 0.4))
        .rotateZ(sign > 0 ? -1.02 : -0.57)
        .translate(0.22, 0.71, sign * 0.244),
    );
    wreck.add(
      'steelDark',
      box(0.46, 0.056, 0.28, 0)
        .rotateX(sign * (sign > 0 ? 0.81 : 0.4))
        .rotateZ(sign > 0 ? -1.02 : -0.57)
        .translate(0.27, 0.79, sign * 0.244),
    );
    wreck.add(
      sign > 0 ? 'foundryOrange' : 'rubber',
      tube(
        [
          [0.19, 0.79, sign * 0.14],
          [0.48, 0.65, sign * 0.15],
          [0.63, 0.49, sign * 0.083],
          [0.59, 0.31, 0.07 + sign * 0.025],
        ],
        0.021,
        7,
      ),
    );
    const half = turn(
      [
        [0, -0.051],
        [0.142, -0.051],
        [0.142, 0.043],
        [0, 0.043],
      ],
      14,
      { from: sign > 0 ? 0 : Math.PI, arc: Math.PI },
    );
    wreck.add('foundryOrange', half.rotateZ(-1.23).translate(0.63, 0.321, 0.08 + sign * 0.026));
  }
  wreck.add('black', rod(0.175, 0.09, 16).rotateZ(-1.23).translate(0.51, 0.28, 0.08));
  wreck.lens(rod(0.082, 0.04, 12).rotateZ(-1.23).translate(0.67, 0.34, 0.08), 0xff6008, 2.6);
  wreck.add(
    'black',
    tube(
      [
        [0.68, 0.43, 0.052],
        [0.705, 0.368, 0.105],
        [0.72, 0.33, 0.061],
        [0.747, 0.264, 0.095],
      ],
      0.014,
      5,
    ),
  );
  const cover = new Part();
  switchPlate(cover, 0, 0.097, 0);
  wreck.merge(cover, 0.91, 0, 0.61, 0.58);
  // One corner of the anchor tray has peeled up with the post.
  wreck.add('foundryOrange', box(0.71, 0.045, 0.48, 0.01).rotateX(0.68).rotateY(-0.23).translate(-0.32, 0.19, -0.64));
  wreck.add('steelDark', box(0.59, 0.073, 0.16, 0.012).rotateZ(-0.68).translate(0.24, 0.68, 0));
  wreck.add(
    'railSteel',
    tube(
      [
        [-0.94, 0.2, 0.06],
        [-0.87, 0.56, 0.27],
        [-0.28, 0.47, 0.44],
        [0.1, 0.56, 0.22],
      ],
      0.036,
      6,
    ),
  );
  // Conduit torn clear of the wall saddles, conductors hanging out of the break.
  wreck.add(
    'steel',
    tube(
      [
        [-1.08, 3.46, -0.51],
        [-1.08, 2.48, -0.51],
        [-0.82, 1.93, -0.54],
        [-0.69, 1.68, -0.34],
      ],
      0.093,
      9,
    ),
  );
  wreck.add(
    'steel',
    tube(
      [
        [-0.67, 0.26, -0.14],
        [-1.02, 0.41, -0.43],
        [-1.04, 0.91, -0.49],
      ],
      0.087,
      9,
    ),
  );
  for (const height of [2.58, 3.41])
    wreck.add('steelDark', box(0.43, 0.14, 0.31, 0.026).translate(-1.19, height, -0.51));
  for (const sign of [-1, 1])
    wreck.add(
      sign === 1 ? 'rubber' : 'foundryOrange',
      tube(
        [
          [-0.69, 1.69, -0.34],
          [-0.55, 1.48, -0.34 + sign * 0.07],
          [-0.39, 1.18, -0.39 + sign * 0.21],
          [-0.26, 0.87, -0.17 + sign * 0.1],
        ],
        0.025,
        6,
      ),
    );
  p.merge(wreck, u, 0, v);
  b.lamp([u + 0.72, h + 0.36, v + 0.13], 0xff8620, 0.52, 2.2, { flicker: 'faulty', seed: 17 });
  p.lens(box(0.3, 0.06, 0.16).translate(-70.2, 23.22, -31.52), 0xffab42, 2);
  p.lamp(-69.6, 23.65, -31.5, 0xffbc68, 18, 5);
  p.place(b, [0, 0, 0]);
}
