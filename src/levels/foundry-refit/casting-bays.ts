// A bay spans whole facets between uprights. In its chord frame +Z faces
// the wheel. The original curved collision wall stays in front of the plant.
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, Faces, plate, rod, tube, turn } from '../kit/shape';
import { handwheel } from '../kit/pipes';
import { shell } from './layout';

const pi = Math.PI;
function workLight(p: Part, x: number, y: number, z: number, color: number) {
  p.add('steelDark', box(1.54, 0.32, 0.33, 0.055).translate(x, y, z));
  p.lens(box(1.31, 0.16, 0.15, 0.034).translate(x, y - 0.06, z + 0.14), color, 1.91);
  for (const dx of [-0.55, -0.18, 0.18, 0.55]) p.add('railSteel', box(0.035, 0.25, 0.21).translate(x + dx, y - 0.04, z + 0.15));
  p.wash(color, 0.23, 3.65, 1.85, x, y - 0.25, z + 0.27);
  return [x, y, z + 0.26] as const;
}

// Two flights share a turn landing. A locked grille separates the service
// stair from the raised player walk. The upper door serves the pipe bridge.
function stair(p: Part, w: number) {
  const end = w / 2 - 0.77,
    run = 2 * end - 1.95;
  p.add('steelDark', box(w, 2.01, 2.86).translate(0, 0.995, -1.41));
  for (const s of [-1, 1]) {
    const y = s === 1 ? 2 : 5,
      z = s === 1 ? -0.87 : -2.03;
    const at = (t: number, dy = 0, dz = 0): V3 => [s * run * (t - 0.5), y + t * 3 + dy, z + dz];
    for (let i = 1; i <= 16; i++) {
      const [x, h] = at((i - 0.5) / 16);
      p.add('foundryDeck', box(run / 16 + 0.036, 0.083, 1.09, 0.012).translate(x, h + 0.041, z));
    }
    for (const e of [-1, 1]) {
      p.add(
        'foundryOrange',
        box(Math.hypot(run, 3) + 0.12, 0.26, 0.088, 0.015)
          .rotateZ(s * Math.atan2(3, run))
          .translate(0, y + 1.45, z + e * 0.535),
        { wear: 1.6 },
      );
      for (let j = 0; j <= 4; j++) p.add('railSteel', tube([at(j / 4, 0, e * 0.51), at(j / 4, 1.09, e * 0.51)], 0.042, 6));
      for (const h of [0.54, 1.09]) p.add('railSteel', tube([at(0, h, e * 0.51), at(1, h, e * 0.51)], 0.044, 6));
    }
    const tx = s * (run / 2 + 0.72);
    p.add('steel', box(1.45, 0.19, 2.41, 0.023).translate(tx, y + 2.905, -1.43));
    p.add('foundryOrange', box(1.47, 0.16, 0.086).translate(tx, y + 2.93, -0.214));
    for (const dx of [-0.68, 0.68]) p.add('steel', box(0.13, 9.2, 0.125).translate(tx + dx, 4.6, -0.23));
    for (const dy of [0.49, 1.04]) p.add('steel', box(1.48, 0.069, 0.064).translate(tx, y + 3 + dy, -0.22));
    p.add('steelDark', box(1.57, 2.44, 0.24, 0.054).translate(-run / 2 - 0.7, y === 2 ? 3.22 : 9.22, -2.79));
  }
  p.add('railSteel', box(w, 0.13, 0.33).translate(0, 9.24, -0.32));
  for (let j = 0; j < 32; j++) p.add('steelDark', box(0.026, 0.94, 0.034, 0).translate(((j - 15.5) * w) / 32, 2.59, -0.086));
  for (const y of [2.17, 3.04]) p.add('steelDark', box(w, 0.104, 0.14).translate(0, y, -0.077));
  for (let i = -4; i <= 4; i++) p.add('steel', box(0.081, 1.11, 0.09).translate((i * w) / 9, 2.54, -0.081));
  return workLight(p, -end + 0.32, 8.88, -0.26, 0xffbe66);
}

function hood(p: Part, w: number) {
  const r = w / 2 - 0.57;
  // Bell-mouth and inclined cheeks converge on a 1.2 m flue.
  p.add('hullBlack', box(2 * r, 2.87, 0.54, 0.074).translate(0, 4.97, -2.41));
  p.add(
    'steel',
    plate(
      [
        [-r, 5.42],
        [r, 5.42],
        [r, 6.22],
        [0.75, 8.04],
        [-0.75, 8.04],
        [-r, 6.22],
      ],
      1.95,
      { c: 0.069, back: true },
    ).translate(0, 0, -0.27),
    { slide: true },
  );
  p.add('foundryOrange', box(2 * r + 0.15, 0.32, 2.08, 0.03).translate(0, 5.58, -1.24), { wear: 2 });
  for (let j = 0; j < 8; j++)
    p.add(
      'sootBlack',
      box(r * 1.8, 0.086, 0.65, 0.008)
        .rotateX(-0.35)
        .translate(0, 3.74 + j * 0.213, -1.84),
    );
  for (const s of [-1, 1]) {
    p.add(
      'railSteel',
      tube(
        [
          [s * (r - 0.06), 6.08, -0.242],
          [s * 0.74, 7.99, -0.242],
        ],
        0.072,
        8,
      ),
    );
    p.add('steelDark', box(0.21, 5.57, 1.82, 0.027).translate(s * (r - 0.13), 2.78, -1.36));
    p.add('steel', box(0.37, 4.9, 0.23).translate(s * (r - 0.13), 2.45, -0.45));
  }
  const trunk: V3[] = [
    [0, 7.86, -1.24],
    [0, 12.6, -1.24],
    [0.12, 13.13, -1.24],
    [1.51, 15.02, -1.24],
    [1.64, 15.55, -1.24],
    [1.64, 28, -1.24],
  ];
  p.add('aluminium', tube(trunk, 0.6, 16), { slide: true, shade: 0.73 });
  for (const y of [8.19, 8.66, 11.83, 12.46, 15.67, 18.81, 22.04, 25.37, 27.73]) {
    const x = y > 13 ? 1.64 : 0;
    p.add('railSteel', rod(0.689, 0.185, 16).translate(x, y, -1.24));
    p.add('steelDark', box(0.39, 0.16, 1.34).translate(x, y + 0.089, -2.19));
  }
  for (const x of [-1.88, -1.42]) {
    p.add(
      'copper',
      tube(
        [
          [x, 6.44, -1.12],
          [x, 17.12, -1.12],
          [x, 17.61, -1.62],
          [x, 17.61, -2.94],
        ],
        0.126,
        8,
      ),
    );
    for (const y of [8.7, 12, 16.54]) p.add('steel', box(0.32, 0.13, 1.96).translate(x, y, -1.9));
  }
  return workLight(p, 0, 5.31, -0.27, 0xc4eaff);
}

function mains(p: Part, w: number) {
  for (const [i, paint] of (['pipeYellow', 'pipeBlue', 'copper'] as const).entries()) {
    const x = (i - 1) * 1.94,
      r = i === 1 ? 0.354 : 0.251,
      y = 1.56 + 0.31 * i,
      top = 7.64 - i * 1.46;
    p.add(
      paint,
      tube(
        [
          [x, 0, -1.56],
          [x, top - 0.52, -1.56],
          [x, top - 0.13, -1.69],
          [x, top, -2.07],
          [x, top, -2.91],
        ],
        r,
        12,
      ),
      { shade: 0.69 },
    );
    for (const h of [0.18, y - 0.55, y + 0.43, top - 0.98]) {
      p.add('steelDark', rod(r + 0.11, 0.14, 12).translate(x, h, -1.56));
      p.add('railSteel', rod(r + 0.08, 0.056, 12).translate(x, h + 0.125, -1.56));
    }
    p.add(
      'steel',
      turn(
        [
          [r, y - 0.43],
          [r + 0.176, y - 0.25],
          [r + 0.176, y + 0.25],
          [r, y + 0.43],
        ],
        12,
      ).translate(x, 0, -1.56),
    );
    p.add(
      'steel',
      rod(0.198, 1.18)
        .rotateX(pi / 2)
        .translate(x, y, -1.54),
    );
    p.merge(handwheel(0.444, 'foundryOrange', 0), x, y, -0.355);
    p.add(
      'railSteel',
      rod(0.232, 0.41, 14)
        .rotateX(pi / 2)
        .translate(x, y + 1.11, -1.41),
    );
    p.decal({ kind: 'dial', unit: i ? 'BAR' : 'KPA', max: i ? 25 : 800, w: 0.4 }, x, y + 1.11, -1);
    for (const dy of [y + 0.88, top - 1.42]) p.add('railSteel', box(0.29, 0.113, 1.28).translate(x, dy, -2.3));
  }
  for (const y of [3.83, 8.68]) p.add('steel', box(w, 0.19, 0.51).translate(0, y, -2.6));
  return workLight(p, -0.49, 3.75, -2.22, 0xffdd9b);
}

function store(p: Part, w: number) {
  p.add('steel', box(w, 0.28, 2.73, 0.028).translate(0, 4.58, -1.41));
  for (const [i, y] of [0.18, 1.63, 3.08].entries()) {
    p.add('steelDark', box(w - 0.32, 0.14, 2.53).translate(0, y, -1.53));
    for (let j = 0; j < 3; j++) {
      if ((i === 1 && j === 0) || (i === 2 && j === 2)) continue;
      const x = ((j - 1) * (w - 0.58)) / 3,
        r = 0.73 - 0.09 * i;
      p.add(
        'frozenMetal',
        turn(
          [
            [r, 0],
            [r, 0.16],
            [r - 0.12, 0.24],
            [r - 0.19, 0.88],
            [r - 0.08, 0.94],
            [r - 0.08, 1.08],
            [r - 0.32, 1.08],
            [r - 0.32, 0.67],
          ],
          12,
        ).translate(x, y + 0.07, -1.54),
        { slide: true },
      );
      for (const s of [-1, 1]) p.add('railSteel', box(0.15, 0.72, 0.25).translate(x + s * 0.33, y + 0.61, -1.54 + r * 0.76));
    }
  }
  // Welded wire on a sliding pair of guards. Thin flat strip keeps
  // the stored moulds readable at the far end of the hall.
  const screen = new Faces();
  const strip = (x: number, y: number, u: number, v: number) =>
    screen.flat(
      [x, y, -0.17],
      [u, y, -0.17],
      [u, v, -0.17],
      [x, v, -0.17],
      [
        [0, 0],
        [u - x, 0],
        [u - x, v - y],
        [0, v - y],
      ],
      0.46,
    );
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.17) strip(x, 0, x + 0.018, 4.49);
  for (let y = 0.13; y < 4.49; y += 0.146) strip(-w / 2, y, w / 2, y + 0.016);
  p.add('steel', screen.build());
  for (const x of [-w / 2 + 0.27, 0, w / 2 - 0.27]) p.add('foundryOrange', box(0.134, 4.51, 0.153, 0.016).translate(x, 2.25, -0.18));
  for (const y of [0.15, 2.44, 4.41]) p.add('railSteel', box(w, 0.126, 0.141).translate(0, y, -0.107));
  return workLight(p, 0.34, 4.34, -0.52, 0xc7efff);
}

function firebrick(p: Part, w: number) {
  const courses = new Faces();
  const bw = (w - 0.32) / 9;
  for (let row = 0; row < 29; row++)
    for (let col = 0; col < 10; col++) {
      const left = (col - (row % 2) * 0.5) * bw;
      if (left >= w - 0.33) continue;
      const x0 = Math.max(0, left) + 0.16 - w / 2,
        x1 = Math.min(w - 0.32, left + bw) + 0.136 - w / 2;
      const y = row * 0.432,
        v = y + 0.411;
      const u = hash(col, row) * 6,
        t = hash(row, 1, col) * 7;
      const patch = row < 12 && col > 4 && col < 8;
      const burn = Math.max(0, 1 - Math.abs(x0 + 1 + 0.4 * Math.sin(y)) * 0.32) * Math.min(1, (13 - y) / 4);
      const shade = (0.72 + 0.23 * hash(col, row, 4)) * (patch ? 1.15 : 1 - 0.84 * burn);
      courses.flat(
        [x0, y, -1.96],
        [x1, y, -1.96],
        [x1, v, -1.96],
        [x0, v, -1.96],
        [
          [u, t],
          [u + 0.92, t],
          [u + 0.92, t + 0.42],
          [u, t + 0.42],
        ],
        shade,
      );
    }
  p.add('scorchedCeramic', courses.build());
  for (const x of [-3.42, -0.46, 3.37]) p.add('steelDark', box(0.173, 12.62, 0.48).translate(x, 6.31, -1.8));
  for (const y of [1.52, 5.54, 12.61]) {
    p.add('steel', box(w, 0.21, 0.52, 0.019).translate(0, y, -1.53), { shade: 0.48 });
    for (const x of [-3.42, -0.46, 3.37]) p.add('railSteel', box(0.38, 0.41, 0.11, 0.023).translate(x, y, -1.24));
  }
  p.add('hullBlack', box(w, 3.06, 1.57).translate(0, 1.53, -1.15));
  for (let i = 0; i < 5; i++)
    p.add('scorchedCeramic', box((w - 0.49) / 5, 0.52, 1.62, 0.024).translate(((i - 2) * (w - 0.39)) / 5, 3.19, -1.17), {
      shade: 0.3 + hash(i) * 0.29,
    });
  return workLight(p, 2.4, 5.47, -1.14, 0xff9a39);
}

// Endpoints on the unmodified collision outline. The freight mechanism
// occupies the sixth bay between the refractory patch and the hood.
const shops = [
  [14, 18, stair, 9.6],
  [26, 29, mains, 9.06],
  [41, 44, store, 4.76],
  [59, 63, firebrick, 12.88],
  [69, 72, hood, 28],
] as const;

export function castingBays(b: LevelBuilder) {
  const skip: number[] = [],
    lights: V3[] = [];
  for (const [a, c, fit, top] of shops) {
    const [x, z] = shell[a],
      dx = shell[c][0] - x,
      dz = shell[c][1] - z,
      w = Math.hypot(dx, dz);
    const p = new Part();
    for (let i = a; i < c; i++) skip.push(i);
    // End walls lap the neighbouring lining. Close the recess beyond the
    // curved deck and roof, including the thin crescent under the sill.
    const depth = fit === firebrick ? 2.06 : 2.95;
    const back = new Part().add('sootBlack', box(w + 0.28, 28.4, 0.18, 0).translate(0, 14, -depth));
    for (const s of [-1, 1]) {
      p.add('hullBlack', box(0.18, 28.26, depth + 0.26, 0).translate((s * w) / 2, 14, -depth / 2 + 0.09));
      p.add('steel', box(0.32, 28, 0.42, 0.022).translate(s * (w / 2 - 0.071), 14, -0.08), { shade: 0.51 });
      p.add('railSteel', box(0.16, 28, 0.062).translate(s * (w / 2 - 0.071), 14, 0.146));
      for (const y of [1.2, top - 0.43, 19.41])
        p.add('steelDark', box(0.436, 0.45, 0.23, 0.016).translate(s * (w / 2 - 0.071), y, 0.121));
    }
    for (const y of [-0.092, 28.092]) p.add('steelDark', box(w + 0.34, 0.164, depth + 0.46, 0).translate(0, y, -depth / 2 + 0.095));
    if (top < 28) {
      p.add('hullBlack', box(w, 28 - top, depth - 0.46, 0).translate(0, (28 + top) / 2, -depth / 2 - 0.15));
      const n = Math.ceil((28 - top) / 5.4);
      for (let j = 0; j < n; j++) {
        const h = (28 - top) / n,
          y = top + j * h;
        p.add('steel', box(w - 0.23, h - 0.12, 0.097, 0.021, { border: 0.34 }).translate(0, y + h / 2, -0.341), {
          shade: 0.54,
          slide: true,
        });
        p.add('railSteel', box(w, 0.19, 0.41, 0.014).translate(0, y, -0.131), { shade: 0.66 });
        if (fit !== store)
          p.add(
            'steelDark',
            box(Math.hypot(w - 0.46, h), 0.22, 0.26, 0.014)
              .rotateZ((j % 2 ? 1 : -1) * Math.atan2(h, w - 0.46))
              .translate(0, y + h / 2, -0.14),
          );
      }
    }
    const [lx, ly, lz] = fit(p, w);
    const yaw = -Math.atan2(dz, dx);
    lights.push([x + dx / 2 + (dx * lx - dz * lz) / w, ly, z + dz / 2 + (dz * lx + dx * lz) / w]);
    // The service tray used to cantilever from the tiled wall. Support it
    // across the new recess even where its clips land between two posts.
    p.add('steelDark', box(w, 0.66, 0.28, 0.018).translate(0, 9.47, -0.038));
    back.place(b, [x + dx / 2, 0, z + dz / 2], yaw);
    p.place(b, [x + dx / 2, 0, z + dz / 2], yaw, { shadow: false });
  }
  return { skip, lights };
}
