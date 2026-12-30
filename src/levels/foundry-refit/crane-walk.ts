import { audio } from '../../audio';
import { Q_WORLD } from '../../game/physics';
import { T } from '../../tuning';
import { RING } from '../../render/materials/ring';
import { loose } from '../kit/live';
import { grating, rect, ringBar } from '../kit/round';
import { Mesh, Quaternion, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, collidersOnly, type Paint } from '../kit/paint';
import { box, rod, tube } from '../kit/shape';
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
  ...[-33, -43, -51, -65, -69].map((x): V3 => [x, 24.13, -31.91]),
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
      end ? 'railSteel' : 'galv',
      box(width - 0.048, 0.042, end ? 0.024 : 0.013, 0).translate(0, -0.021, (length - 0.024) * (i / n - 0.5)),
      { shadow: false },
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
    if (!posts.has(key)) {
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
        span(0, 1, 7).map((u) => point((i + u) / n, 0.93 - 4 * u * (1 - u) * sag)),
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
      audio.play('gate_bolt', { pos: mesh.position.clone(), pitch: 0.78 });
    }
    elapsed += dt;
    const swing = Math.min(1, elapsed / 0.46),
      fall = Math.max(0, elapsed - 0.46);
    const tip = 0.22 * Math.sin(swing * Math.PI);
    mesh.rotation.x = tip + fall * 2.3;
    mesh.rotation.z = 1.76 * swing * swing + fall * 3.1;
    mesh.position.set(...at(angle, 31.2 - 1.35 * fall, deck - 0.79 * tip - 2 * fall - (T.player.gravity * fall * fall) / 2));
    if (mesh.position.y <= landing) {
      mesh.visible = false;
      audio.play('gate_stop', { pos: mesh.position.clone(), pitch: 1.24, volume: 3 });
    }
  });
}

function runway(b: LevelBuilder, p: Part, posts: Set<string>) {
  // The flange runs up to the rail's foot. Its inner 70 cm remain clear even where the brackets are empty.
  for (const [r0, r1, y0, y1, paint] of [
    [31.2, 32.18, 18.31, deck, 'steel'],
    [31.81, 31.93, 17.44, 18.31, 'steelDark'],
    [31.49, 32.2, 17.35, 17.44, 'steel'],
    [31.9, 32.1, deck, 18.45, 'hullBlack'],
  ] as const)
    p.add(paint, ringBar(rect(r0, r1, y0, y1), 0, 360, { step: 1.5, bevel: 0 }).translate(-52, 0, -30));
  const surface = (lo: number, hi: number, inside: number, outside: number) => {
    const ribs = span(lo, hi, Math.ceil((hi - lo) / 1.5)).map((t) => ({
      left: wheel(t, inside),
      right: wheel(t, outside),
      y: deck,
    }));
    collidersOnly(b, () => strip(b, ribs, 18.3, 'floor', true));
  };
  surface(-4, 65, 31.2, 31.9);
  // The shallow rail head catches a drift away from the open edge.
  for (let t = -4; t < 65; t += 1.5) {
    b.physics.addRail(new Vector3(...at(t, 32)), new Vector3(...at(t + 1.5, 32)), 0.2, 0.086);
  }
  for (const [a, c] of [
    [-4, 12],
    [15, 39],
    [46.5, 65],
  ]) {
    surface(a, c, 30.25, 31.2);
    const grates = new Part();
    grating(grates, 30.25, 31.2, a, c, deck, { pitch: 0.103, cross: 0.22, depth: 0.045, panel: 3, frame: 'railSteel' });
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
    [-4, -0.86],
    [0.86, 39],
    [46.5, 65],
  ]) {
    const angles = span(a, c, Math.ceil((c - a) / 4.5));
    for (let i = 1; i < angles.length; i++) wire(b, p, at(angles[i - 1], 30.25), at(angles[i], 30.25), posts);
  }
  for (const t of [...span(-4, 12, 5), ...span(15, 39, 8), 41.5, 44, ...span(46.5, 65, 6)]) {
    const shoe = new Part();
    shoe.add('steelDark', box(1.64, 0.08, 0.075, 0).translate(-0.56, -0.115, 0));
    shoe.add('steel', box(1.51, 0.055, 0.047, 0).rotateZ(-0.44).translate(-0.45, -0.47, 0));
    shoe.add('steel', box(0.14, 0.59, 0.14, 0).translate(0.205, -0.45, 0));
    if (t >= 39 && t <= 46.5) {
      for (const x of [-1.24, -0.44]) {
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
  for (const t of span(37, 48, 8)) {
    const clamp = new Part();
    clamp.add('steelDark', box(0.16, 0.025, 0.15, 0).translate(0, 0.013, 0));
    clamp.add('cutSteel', box(0.11, 0.035, 0.074, 0).rotateZ(0.25).translate(0.04, 0.045, 0));
    clamp.add('railSteel', rod(0.032, 0.048, 6).translate(-0.027, 0.025, 0));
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
  const flight = (a: V3, c: V3, w: number, yaw: number) => {
    b.ramp(a, c, w, null, 0.22, false, false);
    const count = Math.round((c[1] - a[1]) / 0.18),
      rise = (c[1] - a[1]) / count,
      run = Math.hypot(c[0] - a[0], c[2] - a[2]) / count;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      p.add(
        'foundryOrange',
        box(run + 0.005, rise + 0.08, w, 0)
          .rotateY(yaw)
          .translate(a[0] + (c[0] - a[0]) * t, a[1] + t * (c[1] - a[1]) - 0.04, a[2] + (c[2] - a[2]) * t),
      );
    }
  };
  // The lower flight runs west behind the upper. The east landing doubles as the doorway on both levels.
  const panel = (u: number, y: number, d: number, w: number, h: number, depth: number, paint: Paint = 'steelDark') =>
    solid(stair(u, y, d), [w, h, depth], paint, stairYaw);
  panel(0, 11.5, -3.9, 17.2, 20, 0.12);
  for (const s of [-1, 1]) panel(8.51 * s, 11.5, -1.75, 0.14, 20, 4.5);
  panel(1.2, 11.7, 0.14, 14.8, 19.4, 0.16, 'foundryOrange');
  panel(-7.35, 11.9, 0.14, 2.3, 13, 0.16);
  panel(0, 21.5, -1.8, 17.2, 0.18, 4);
  panel(-7.65, 1.87, -1.32, 1.8, 0.26, 5.02);
  panel(7.67, 10.07, -1.85, 1.68, 0.26, 4);
  panel(-7.65, 18.27, 0.1, 1.8, 0.26, 7.9);
  panel(0, 10.2, -1.87, 13.36, 16.42, 0.09);
  flight(stair(-6.85, 2, -2.87), stair(6.85, 10.2, -2.87), 1.92, stairYaw);
  flight(stair(6.85, 10.2, -0.85), stair(-6.85, 18.4, -0.85), 1.94, stairYaw);
  for (const u of [-8.45, -6.35]) guard(stair(u, 18.4, 0.18), stair(u, 18.4, 2.44));
  for (const [x, y, z] of workLamps) {
    p.lens(box(0.54, 0.08, 0.16).translate(x, y, z), 0xffce87, 1.6);
    if (y > 19 && z < -3) {
      p.add('steelDark', box(0.61, 0.065, 0.21, 0.01).translate(x, y + 0.069, z), { shadow: false });
      const postX = y > 23 ? x + 0.29 : x - 0.27;
      p.add('steel', box(0.045, 1.08, 0.045, 0).translate(postX, y - 0.49, z), { shadow: false });
      if (y < 23) p.add('steelDark', box(0.49, 0.065, 0.38, 0).translate(x - 0.06, 18.34, z), { shadow: false });
    }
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
  grate(-23.5, -21.75, -30.45, -29.55, deck);
  b.ramp([-23.5, deck, -30], [-31.4, top, -30], 0.9, null, 0.13, false, false);
  for (let i = 0; i < 26; i++) {
    const x = -23.5 - ((i + 0.5) * 7.9) / 26,
      y = deck + ((i + 1) * 4.7) / 26;
    p.merge(lattice(0.9, 7.9 / 26 - 0.005), x, y, -30, Math.PI / 2);
    p.add('foundryOrange', box(0.034, 0.062, 0.9, 0).translate(x + 0.13, y - 0.027, -30));
  }
  for (const z of [-30.45, -29.55]) {
    wire(b, p, [-21.75, deck, z], [-23.5, deck, z], posts);
    wire(b, p, [-23.5, deck, z], [-31.4, top, z], posts);
    p.add('steel', box(Math.hypot(7.9, 4.7), 0.14, 0.056, 0).rotateZ(-Math.atan2(4.7, 7.9)).translate(-27.45, 20.62, z));
  }

  // Two square bends on each side of the drum. No floor beneath the machine or across the slots.
  grate(-52.45, -31.4, -30.45, -29.55);
  grate(-68, -63.55, -30.45, -29.55);
  grate(-84, -73.5, -30.45, -29.55);
  for (const x of [-64, -52]) grate(x - 0.45, x + 0.45, -29.55, -27.85);
  grate(-64.45, -51.55, -27.85, -26.95);
  for (const [a, c, z] of [
    [-52.45, -31.4, -30.45],
    [-51.55, -31.4, -29.55],
    [-68, -63.55, -30.45],
    [-68, -64.45, -29.55],
    [-64.45, -51.55, -26.95],
    [-63.55, -52.45, -27.85],
    [-84, -73.5, -30.45],
    [-84, -73.5, -29.55],
  ])
    wire(b, p, [a, top, z], [c, top, z], posts);
  for (const x of [-64.45, -51.55]) wire(b, p, [x, top, -29.55], [x, top, -26.95], posts);
  for (const x of [-63.55, -52.45]) wire(b, p, [x, top, -30.45], [x, top, -27.85], posts);
  for (let x = -32; x > -84; x -= 2.5) {
    if ((x < -53 && x > -63) || (x < -69 && x > -73)) continue;
    p.add('steelDark', box(0.085, 0.11, 2.7, 0).translate(x, 22.972, -30));
  }
  for (const x of [-64, -61, -58, -55, -52]) {
    p.add('steel', box(0.088, 0.12, 1.35, 0).translate(x, 22.96, -27.58));
    p.add('steelDark', box(0.066, 0.09, 1.46, 0).rotateX(-0.7).translate(x, 22.46, -27.61));
  }
  // The grating and cables share the hall's non-casting steel batch.
  p.place(b, [0, 0, 0], 0, { shadow: false });
  solid([-69, 23.02, -30], [2, 0.16, 2.66], 'steel');
  solid([-73, 23.02, -30], [1, 0.16, 2.66], 'steel');
  b.ladder([-70.12, 16, -30], [-70.12, 23.1, -30], -Math.PI / 2);

  // The floor glazing continues into the west screen. The north-west door leads onto the jumping step.
  b.box([-75, 15.77, -32.5], [-72, 16, -27.5], 'casting-window');
  solid([-70.5, 15.88, -30], [3, 0.24, 5], 'steel');
  b.box([-75, 16, -30.8], [-74.94, 21, -27.5], 'casting-window');
  b.box([-69.06, 16, -32.5], [-69, 21, -27.5], 'casting-window');
  for (const z of [-32.5, -27.5]) {
    b.box([-75, 16, z - 0.03], [-69, 21, z + 0.03], 'casting-window');
    for (const x of [-74.92, -69.08]) solid([x, 18.5, z], [0.14, 5, 0.14], 'foundryOrange');
  }
  for (const x of [-73.75, -69.5]) solid([x, 20.9, -30], [x < -72 ? 2.5 : 1, 0.2, 5], 'steelDark');
  for (const z of [-31.92, -28.08]) solid([-71.25, 20.9, z], [2.5, 0.2, 1.16], 'steelDark');
  solid([-75.94, 15.88, -31.65], [1.88, 0.24, 1.94], 'steel');
  for (const z of [-32.62, -30.68]) guard([-76.88, 16, z], [-75, 16, z]);
  p.lens(box(1.2, 0.08, 0.26).translate(-73.5, 20.74, -30), 0xffbd64, 2.5);
  p.lamp(-73.5, 19.75, -30, 0xffb35e, 40, 8);
  b.data.pickups.push({ kind: 'overcharge', pos: [-71.4, 16.8, -30] });
  const [x, y, z] = cabSwitch;
  solid([x, y + 0.58, z], [0.56, 1.16, 0.62], 'steelDark');
  const def = startButton('freight_open', { x, y, z, yaw: Math.PI / 2 }, { at: [0, 1.17, 0.11], tilt: Math.PI / 2 });
  b.handGear({ ...def, label: 'OPEN FREIGHT DOOR' });
  const [u, h, v] = crushed;
  p.add(
    'steel',
    box(1.65, 0.12, 0.86)
      .rotateZ(0.08)
      .translate(u - 0.26, 0.06, v),
  );
  for (const [cx, cy, cz] of [
    [x, y + 1.16, z],
    [u, h, v],
  ]) {
    p.add('steel', box(0.56, 0.09, 0.62).translate(cx, cy - 0.04, cz));
    for (let i = 0; i < 3; i++) p.add('hullBlack', box(0.03, 0.01, 0.24, 0).translate(cx - 0.2 + i * 0.05, cy + 0.013, cz));
  }
  p.add('foundryOrange', box(0.18, 0.06, 0.18).translate(u + 0.11, h + 0.03, v));
  p.add('steelDark', box(0.84, 0.13, 0.44).translate(u - 0.16, 0.125, v));
  b.lamp([u + 0.18, h + 0.26, v], 0xffa347, 4, 2.2, { flicker: 'faulty', seed: 17 });
  p.lens(box(0.3, 0.06, 0.16).translate(-69.6, 23.22, -31.52), 0xffab42, 2);
  p.lamp(-69.6, 23.65, -31.5, 0xffbc68, 18, 5);
  p.place(b, [0, 0, 0]);
}
