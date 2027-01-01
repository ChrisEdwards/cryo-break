import { craneStairs } from './crane-stairs';
import { cabLanding, craneCab } from './crane-cab';
import { BUTTON_SEAT } from './crane-cab-gear';
import { craneWreck } from './crane-wreck';
import { audio } from '../../audio';
import { Q_WORLD } from '../../game/physics';
import { T } from '../../tuning';
import { RING } from '../../render/materials/ring';
import { loose } from '../kit/live';
import { grating, rect, ringBar } from '../kit/round';
import { Mesh, Quaternion, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash, collidersOnly, type Paint } from '../kit/paint';
import { box, Faces, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { startButton } from '../shared/start-button';
import { blockMesh } from '../shared/blockout';
import { quads, type Quad } from '../shared/blockout-round';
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
  ...[54, 36, 18, 5, 84, 103, 122, 141, 160, 175].map((a) => feet(wheel(a, 30.16), 19.43)),
  ...[-32, -43, -51, -65, -70.2, -78.6].map((x): V3 => [x, 24.13, -31.91]),
];

const rad = Math.PI / 180;
const deck = 18.4,
  top = 23.1;
const at = (angle: number, radius: number, y = deck) => feet(wheel(angle, radius), y);

// Local x across the panel, z down the run. The thin cross rods sit below the bearing bars.
function lattice(width: number, length: number, paint?: Paint) {
  const part = new Part(),
    n = Math.ceil(length / 0.135);
  for (let i = 0; i <= n; i++) {
    const end = i === 0 || i === n;
    part.add(
      paint ?? (end ? 'railSteel' : 'dispatchSteel'),
      box(width - 0.048, 0.026, end ? 0.024 : 0.013, 0).translate(0, -0.013, (length - 0.024) * (i / n - 0.5)),
      { shadow: false, frost: 0.07 + hash(i, length) * 0.16, wear: 1.8 },
    );
  }
  for (const s of [-1, 1]) {
    part.add(paint ?? 'steel', box(0.024, 0.07, length, 0).translate(s * (width / 2 - 0.012), -0.035, 0), { shadow: false });
    for (const f of [0.12, 0.34])
      part.add('railSteel', box(0.011, 0.015, length, 0).translate(s * width * f, -0.025, 0), { shadow: false });
  }
  return part;
}

/** What carries the step under the ladder: flat hangers from the crane's own ties, braced, with its guards on them. From the
 * middle of the step's top, x toward the walkway. */
function craneStep() {
  const p = new Part(), orange = { wear: 1.35, shade: 0.95 }, head = 2.62, W = 0.965, xs = [-0.47, 0.43] as const;
  for (const x of xs) {
    // A bearer under the grating, and a cross head under the ties.
    p.add('craneOrange', box(0.075, 0.1, 2 * W, 0.006).translate(x, -0.125, 0), orange);
    p.add('craneOrange', box(0.11, 0.1, 2 * W + 0.12, 0.008).translate(x, head, 0), orange);
    for (const s of [-1, 1]) for (const e of [-0.03, 0.03]) p.add('cutSteel', rod(0.017, 0.022, 6).translate(x + e, head + 0.048, s * (0.52 + 0.11)));
  }
  for (const s of [-1, 1]) {
    p.add('craneOrange', box(1.06, 0.14, 0.02, 0.003).translate(-0.02, -0.07, s * (W + 0.022)), orange);
    for (const [k, x] of xs.entries()) {
      const way = k ? -1 : 1, z = s * (W + 0.006);
      p.add('craneOrange', box(0.095, head + 0.14, 0.02, 0.003).translate(x, (head - 0.14) / 2, z), orange);
      // Foot plate and head gusset, each bolted through.
      p.add('craneOrange', plate([[-0.085, -0.12], [0.085, -0.12], [0.085, 0.07], [0.05, 0.15], [-0.05, 0.15], [-0.085, 0.07]], 0.014, { back: true, c: 0.003 }).translate(x, 0, s * (W + 0.032) + 0.007), orange);
      for (const [dx, y] of [[-0.05, -0.085], [0.05, -0.085], [0, 0.0], [0, 0.09]] as const) p.add('cutSteel', rod(0.015, 0.014, 6).rotateX((s * Math.PI) / 2).translate(x + dx, y, s * (W + 0.038)));
      p.add('craneOrange', plate([[0, 0], [0, -0.3], [0.05, -0.3], [0.24, -0.04], [0.24, 0]].map(([u, v]): V2 => [u * way, v])[way > 0 ? 'slice' : 'reverse'](), 0.014, { back: true, c: 0.002 }).translate(x, head - 0.05, s * (W - 0.014) + 0.007), orange);
      // The brace from half-way up the hanger down to the step's middle.
      const long = Math.hypot(0.4, 0.72);
      p.add('craneOrange', box(0.05, long, 0.016, 0.002).rotateZ(way * Math.atan2(0.4, 0.72)).translate(x + way * 0.2, 0.39, s * (W - 0.013)), orange);
      for (const [dx, y] of [[0.012, 0.73], [0.385, 0.05]] as const) p.add('cutSteel', rod(0.015, 0.016, 6).rotateX((s * Math.PI) / 2).translate(x + way * dx, y, s * (W - 0.004) - s * 0.022));
    }
    // Hand and knee rails go hanger to hanger: nothing of the step touches the ring.
    for (const y of [0.52, 1.02]) p.add('railSteel', tube([[-0.5, y, s * (W - 0.03)], [0.46, y, s * (W - 0.03)]], 0.019, 8), { wear: 1.4 });
  }
  // A moving edge is painted.
  p.add('craneOrange', box(0.024, 0.13, 2 * W + 0.03, 0.003).translate(0.545, -0.063, 0), orange);
  p.decal({ kind: 'hazard', w: 1.9, h: 0.075 }, 0.49, 0.0035, 0, Math.PI / 2, -Math.PI / 2);
  return p;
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

/** What use has left on the crown, from one angle to another: scratches along it, and the clips that hold the rail down. */
function wornTrack(p: Part, from: number, to: number, clips: number, scratches: number) {
  for (let i = 0; i < scratches; i++) {
    const t = from + 1 + hash(i, 7) * (to - from - 1),
      r = 31.23 + hash(i, 3) * 0.55;
    if (gone(t)) continue;
    p.add(
      i % 4 ? 'dispatchSteel' : 'railSteel',
      box(0.001 + hash(i) * 0.002, 0.009, 0.04 + hash(i, 9) * 0.31, 0)
        .rotateY(-t * rad + 0.24 * hash(i, 12))
        .translate(...at(t, r, deck - 0.012)),
      { shade: 0.94 },
    );
  }
  // The first length has its last clip at the stair head, so the next starts one along.
  const gap = (to - from) / clips;
  for (const [i, t] of span(from < 0 ? from : from + gap, to, clips - (from < 0 ? 0 : 1)).entries()) {
    const clamp = new Part();
    clamp.add('hullBlack', box(0.17, 0.032, 0.15, 0.006).translate(0, 0.015, 0));
    clamp.add('rubber', rod(0.028, 0.009, 10).translate(-0.027, 0.031, 0));
    // Here and there one has sheared off.
    if (i !== 17 && i !== 35 && i !== 45 && i !== 74) {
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
}

/** Where the west side has lost its floor: no grating and no flange between the rail's beam and the edge wire. In the crown's
 * steps of 1.5 degrees, and between the work lamps, so each far side is lit. */
const GAPS = [[90, 96], [127.5, 133.5], [147, 153]] as const;
const gone = (t: number) => GAPS.some(([a, c]) => t > a && t < c);
/** What is left of a stretch once the gaps are out of it. */
function floored(a: number, c: number): [number, number][] {
  const out: [number, number][] = [];
  for (const [lo, hi] of GAPS) if (lo > a && hi < c) { out.push([a, lo]); a = hi; }
  return [...out, [a, c]];
}
/** A gap's ends: sawn bearers, a painted nosing, the two lamps the crew hung there, and the beams that still cross. */
function gaps(b: LevelBuilder, p: Part) {
  for (const [n, [lo, hi]] of GAPS.entries()) {
    // The side beam that carried the gratings' inner edge, still whole; the rail's own beam is behind you.
    p.add('dispatchSteel', ringBar(rect(30.19, 30.31, 18.2, deck - 0.01), lo - 0.4, hi + 0.4, { step: 1.5, bevel: 0 }).translate(-52, 0, -30), { wear: 1.5 });
    p.add('steelDark', ringBar(rect(30.15, 30.35, 18.17, 18.2), lo - 0.4, hi + 0.4, { step: 1.5, bevel: 0 }).translate(-52, 0, -30));
    for (const [t, way] of [[lo, 1], [hi, -1]] as const) {
      const q = new Part();
      // Local x is outward, z the way the angle grows; the gap is on the `way` side.
      q.add('foundryOrange', box(1.3, 0.085, 0.035, 0.004).translate(0.02, -0.052, way * 0.02), { wear: 1.8 });
      q.decal({ kind: 'hazard', w: 0.92, h: 0.08 }, -0.1, 0.0045, -way * 0.06, 0, -Math.PI / 2);
      for (const x of [-0.5, -0.18, 0.14, 0.46]) q.add('cutSteel', rod(0.018, 0.018, 6).rotateX((way * Math.PI) / 2).translate(x, -0.05, way * 0.038));
      // Bearers cut back at different lengths, with the clips that held the grating still on them.
      for (const [k, x] of [-0.28, 0.3].entries()) { const long = 0.1 + 0.34 * hash(n, k, way); q.add('steelDark', box(0.05, 0.06, long, 0.004).translate(x, -0.13, way * (long / 2)), { wear: 1.5 }); if (long > 0.2) q.add('galvDark', box(0.1, 0.02, 0.05, 0.003).rotateZ(0.3).translate(x, -0.09, way * (long - 0.07))); }
      for (const x of [-0.5, 0.56]) {
        q.add('hullBlack', box(0.085, 0.05, 0.085, 0.008).translate(x, 0.025, -way * 0.055));
        q.lens(turn([[0, 0.05], [0.028, 0.05], [0.032, 0.07], [0.032, 0.125], [0.022, 0.15], [0, 0.155]], 14, { soft: true }).translate(x, 0, -way * 0.055), 0xffb55c, 1.5);
        q.add('hullBlack', turn([[0.02, 0.148], [0.044, 0.15], [0.04, 0.164], [0.014, 0.18], [0, 0.18]], 14).translate(x, 0, -way * 0.055));
        for (let k = 0; k < 4; k++) q.add('steelDark', tube([[0.041, 0.045, 0], [0.041, 0.152, 0]], 0.0045, 5).rotateY((k * Math.PI) / 2 + 0.4).translate(x, 0, -way * 0.055));
        q.add('rubber', tube([[x, 0.02, -way * 0.1], [x, 0.012, -way * 0.3], [x > 0 ? 0.6 : -0.47, 0.01, -way * 0.6]], 0.008, 5));
      }
      p.merge(q, ...at(t, 30.725 + 0.0), -t * rad);
    }
    // You can't stand on the crane's rail where the floor beside it is missing: a slope no one sees sets you down in the gap.
    const shy = [[lo + 0.05, 32.15], [lo + 1.3, 31.72], [hi - 1.3, 31.72], [hi - 0.05, 32.15]] as const, faces: Quad[] = [];
    for (let i = 1; i < shy.length; i++) { const [[t, r], [u, v]] = [shy[i - 1]!, shy[i]!]; faces.push([at(t, r, 22), at(u, v, 22), at(u, v, 17.3), at(t, r, 17.3)], [at(u, v, 22), at(t, r, 22), at(t, r, 17.3), at(u, v, 17.3)]); }
    collidersOnly(b, () => blockMesh(b, 'cover', quads(faces)));
  }
  // One grating still hangs in the second gap by a corner.
  const hung = new Part();
  hung.merge(lattice(0.9, 1.5, 'galvDark'), 0.4, -0.72, 0, 0, Math.PI / 2 - 0.08, 0);
  hung.add('steel', tube([[-0.02, 0.1, 0.02], [0.0, 0.02, 0.05], [0.02, -0.03, 0.02]], 0.011, 6));
  p.merge(hung, ...at(128.1, 30.5, deck - 0.14), -128.1 * rad - Math.PI / 2 + 0.3, 0, -0.42);
}

function runway(b: LevelBuilder, p: Part, posts: Set<string>) {
  // The flange runs up to the rail's foot. Its inner 70 cm remain clear even where the brackets are empty.
  for (const [r0, r1, y0, y1, paint] of [
    [31.79, 32.18, 18.31, deck - 0.03, 'dispatchSteel'],
    [31.81, 31.93, 17.44, 18.31, 'steelDark'],
    [31.49, 32.2, 17.35, 17.44, 'steel'],
    [31.9, 32.1, deck, 18.45, 'hullBlack'],
  ] as const)
    p.add(paint, ringBar(rect(r0, r1, y0, y1), 0, 360, { step: 1.5, bevel: 0 }).translate(-52, 0, -30));
  for (const [a, c] of floored(0, 360)) p.add('dispatchSteel', ringBar(rect(31.2, 31.79, 18.31, deck - 0.03), a, c, { step: 1.5, bevel: 0 }).translate(-52, 0, -30));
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
    for (let j = gone(1.5 * i + 0.75) ? bands.findIndex(([r]) => r === 31.79) + 1 : 1; j < bands.length; j++) crown.quad(v(j - 1, i), v(j - 1, i + 1), v(j, i + 1), v(j, i));
  }
  p.add('dispatchSteel', crown.build(), { shade: 0.9 });
  for (const [r, a, c] of [...floored(0, 360).map(([a, c]) => [31.21, a, c] as const), [32.17, 0, 360] as const, ...GAPS.map(([a, c]) => [31.795, a, c] as const)])
    p.add(
      'railSteel',
      ringBar(rect(r - 0.01, r + 0.01, 18.38, 18.414), a, c, { step: 1.5, bevel: 0 }).translate(-52, 0, -30),
      { frost: 0.35 },
    );
  const surface = (lo: number, hi: number, inside: number, outside: number) => {
    const ribs = span(lo, hi, Math.ceil((hi - lo) / 1.5)).map((t) => ({
      left: wheel(t, inside),
      right: wheel(t, outside),
      y: deck,
    }));
    collidersOnly(b, () => strip(b, ribs, 18.3, 'floor', true));
  };
  for (const [a, c] of floored(-4, 356)) surface(a, c, 31.2, 31.9);
  // The shallow rail head catches a drift away from the open edge.
  for (let t = -4; t < 356; t += 1.5) {
    if (t >= 59 && t < 65) continue; // cross at the stair landing
    b.physics.addRail(new Vector3(...at(t, 32)), new Vector3(...at(t + 1.5, 32)), 0.2, 0.086);
  }
  for (const [a, c] of [
    [-4, 12],
    [15, 39],
    [46.5, 65],
    ...floored(65, 356),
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
      const [x, , z] = at(Math.min(t + 1, c - 1), 30.725);
      b.surface([x - 0.83, 18.3, z - 0.83], [x + 0.83, deck, z + 0.83], 'grate');
    }
  }
  for (const [a, c] of [
    [-4, -1.85],
    [1.85, 39],
    [46.5, 65],
    [65, 178.15],
    [181.85, 356],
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
    // In a gap the bracket went with the floor, sheared off short.
    if (gone(t)) shoe.add('steelDark', box(0.26 + 0.14 * hash(t), 0.08, 0.075, 0).rotateZ(0.05).translate(0.12, -0.115, 0));
    else {
      shoe.add('steelDark', box(1.64, 0.08, 0.075, 0).translate(-0.56, -0.115, 0));
      shoe.add('steel', box(1.51, 0.055, 0.047, 0).rotateZ(-0.44).translate(-0.45, -0.47, 0));
    }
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
  gaps(b, p);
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
  wornTrack(p, -4, 65, 53, 70);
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
  craneStairs(b);
  for (const [x, y, z] of workLamps) {
    const cage = new Part();
    // A glass jar in a steel basket, hung under a spun hood.
    cage.lens(turn([[0, -0.128], [0.05, -0.126], [0.071, -0.108], [0.076, -0.07], [0.076, 0.1], [0.06, 0.122]], 20, { soft: true }), 0xffa040, 1.15);
    cage.add('hullBlack', turn([[0.064, 0.108], [0.112, 0.112], [0.15, 0.106], [0.155, 0.112], [0.118, 0.14], [0.06, 0.168], [0.045, 0.2], [0, 0.205]], 26, { soft: true }), { wear: 1.6 });
    cage.add('hullBlack', turn([[0.03, -0.168], [0.062, -0.162], [0.066, -0.148], [0.03, -0.14]], 18), { wear: 1.5 });
    for (const h of [-0.085, 0, 0.082]) cage.add('steelDark', turn([[0.093, h - 0.005], [0.099, h], [0.093, h + 0.005]], 22));
    for (let i = 0; i < 8; i++)
      cage.add('steelDark', tube([[0.096, 0.12, 0], [0.096, -0.1, 0], [0.085, -0.135, 0], [0.055, -0.155, 0]], 0.0046, 6).rotateY((i * Math.PI) / 4));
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
  const grate = (x0: number, x1: number, z0: number, z1: number, y = top, paint?: Paint) => {
    const w = x1 - x0,
      d = z1 - z0,
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    b.surface([x0, y - 0.1, z0], [x1, y, z1], 'grate');
    b.physics_box([x, y - 0.05, z], [w / 2, 0.05, d / 2]);
    p.merge(lattice(Math.min(w, d), Math.max(w, d), paint), x, y, z, w > d ? Math.PI / 2 : 0);
  };
  // Both ends of the bridge are boarded the same way, half a turn apart. The step under the ladder hangs from the crane and
  // goes round with it, 5 cm clear of the fixed walkway. The grab plane starts at deck height even though the steel stops 30 cm clear of it.
  const board = (end: 1 | -1) => {
    const on = (x: number) => (end > 0 ? x : -104 - x);
    const across = (x0: number, x1: number): [number, number] => (end > 0 ? [x0, x1] : [on(x1), on(x0)]);
    grate(...across(-22.9, -21.82), -30.98, -29.02, deck - 0.012, 'craneOrange');
    p.merge(craneStep(), on(-22.36), deck - 0.012, -30, end > 0 ? 0 : Math.PI);
    const ladder = b.ladder([on(-22.85), deck + 0.35, -30], [on(-22.85), top, -30], (end * Math.PI) / 2);
    ladder.base.y = deck;
    grate(...across(-24.8, -22.95), -30.72, -29.28);
    for (const side of [-1, 1]) {
      const z = -30 + 0.98 * side;
      b.physics.addRail(new Vector3(on(-21.75), deck, z), new Vector3(on(-22.9), deck, z), 0.72, 0.012);
      const edge = -30 + side * 0.68;
      guard([on(-24.8), top, edge], [on(-22.98), top, edge]);
      p.add(
        'foundryOrange',
        tube(
          [
            [on(-22.85), 23.35, -30 + side * 0.52],
            [on(-22.85), 24, edge],
            [on(-23.16), 24.08, edge],
          ],
          0.042,
          8,
        ),
      );
      p.add('steelDark', box(0.12, 4.41, 0.09, 0).translate(on(-23), 20.92, -30 + side * 0.52));
      p.add('foundryOrange', box(3.15, 0.21, 0.14, 0).translate(on(-21.52), 21.1, -30 + side * 0.52));
    }
    p.add('steel', box(0.23, 0.2, 3.24, 0).translate(on(-23.2), 22.89, -30));
  };
  board(1);

  // Two square bends on each side of the drum. No floor beneath the machine or across the slots.
  grate(-52.45, -24.8, -30.45, -29.55);
  grate(-68, -63.55, -30.45, -29.55);
  grate(-79.2, -76.6, -30.45, -29.55);
  for (const x of [-64, -52]) grate(x - 0.45, x + 0.45, -29.55, -27.85);
  grate(-64.45, -51.55, -27.85, -26.95);
  for (const [a, c, z] of [
    [-52.45, -24.8, -30.45],
    [-51.55, -24.8, -29.55],
    [-68, -63.55, -30.45],
    [-68, -64.45, -29.55],
    [-64.45, -51.55, -26.95],
    [-63.55, -52.45, -27.85],
    [-79.2, -76.6, -30.45],
    [-79.2, -76.6, -29.55],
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
  // In a batch of its own: one more piece in the first makes the coplanar pass settle the stair head's gratings differently.
  board(-1);
  wornTrack(p, 65, 184.75, 92, 120);
  p.place(b, [0, 0, 0], 0, { shadow: false });
  solid([-71.45, 23.02, -30], [6.9, 0.16, 1.82], 'steel');
  b.ladder([-75.04, 16, -30], [-75.04, 23.1, -30], -Math.PI / 2);
  cabLanding(b);
  for (const z of [-30.52, -29.48]) {
    p.add('steelDark', box(0.11, 7.1, 0.09, 0).translate(-74.91, 19.55, z));
    p.add('steel', box(1.26, 0.12, 0.12, 0).translate(-74.34, 18.34, z));
  }
  for (const z of [-30.91, -29.09]) guard([-74.9, top, z], [-68, top, z]);
  craneCab(b);
  b.data.pickups.push({ kind: 'overcharge', pos: [-76.4, 16.82, -29.95] });
  const [x, y, z] = cabSwitch;
  const def = startButton('freight_open', { x, y, z, yaw: Math.PI / 2 }, BUTTON_SEAT);
  b.handGear({ ...def, label: 'OPEN FREIGHT DOOR' });
  const [u, h, v] = crushed;
  p.merge(craneWreck(), u, h - 0.2, v);
  // The short never quite dies: a cold stutter on the wreck that shows from across the hall between sparks.
  b.lamp([u + 0.45, h + 1.05, v + 0.75], 0xbfd6ff, 5, 4.2, { flicker: 'faulty', seed: 17 });
  p.lens(box(0.3, 0.06, 0.16).translate(-70.2, 23.22, -31.52), 0xffab42, 2);
  p.lamp(-69.6, 23.65, -31.5, 0xffbc68, 18, 5);
  p.place(b, [0, 0, 0]);
}
