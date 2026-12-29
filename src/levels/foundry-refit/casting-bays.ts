// A bay spans whole facets between uprights. In its chord frame +Z faces
// the wheel. The original curved collision wall stays in front of the plant.
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, Faces, plate, rod, tube, turn } from '../kit/shape';
import { cabinet } from '../kit/machines';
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
    for (let i = 1; i <= 32; i++) {
      const [x, h] = at((i - 0.5) / 32);
      p.add('foundryDeck', box(run / 32 + 0.036, 0.083, 1.09, 0.012).translate(x, h + 0.041, z));
    }
    for (const e of [-1, 1]) {
      p.add(
        'foundryOrange',
        box(Math.hypot(run, 3) + 0.12, 0.37, 0.12, 0.015)
          .rotateZ(s * Math.atan2(3, run))
          .translate(0, y + 1.45, z + e * 0.535),
        { wear: 1.6 },
      );
      for (let j = 0; j <= 8; j++) p.add('railSteel', tube([at(j / 8, 0, e * 0.51), at(j / 8, 1.09, e * 0.51)], 0.042, 6));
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
  for (let k = 0; k < 5; k++) {
    const x = ((k - 2) * w) / 5;
    p.add('steel', box(w / 5 - 0.044, 9.32, 0.054, 0).translate(x, 6.67, -2.82), { slide: true, shade: 0.76 });
    p.add('railSteel', box(0.133, 9.32, 0.18, 0).translate(x + w / 10, 6.67, -2.72));
  }
  const door = -run / 2 - 0.7;
  p.add('foundryOrange', box(1.34, 2.29, 0.11, 0.04).translate(door, 9.17, -2.62), { wear: 1.6 });
  p.add('railSteel', box(0.83, 0.68, 0.11, 0.07).translate(door, 9.63, -2.54));
  p.lens(box(0.69, 0.54, 0.05, 0.04).translate(door, 9.63, -2.47), 0xffb559, 1.1);
  p.add('steel', box(0.26, 0.07, 0.17).translate(door + 0.4, 8.98, -2.48));
  for (const x of [-run * 0.31, run * 0.31]) {
    const h = 6.5 - (3 * x) / run;
    p.add('steelDark', box(0.21, 11.4 - h, 0.21).translate(x, (11.4 + h) / 2, -2.63));
    workLight(p, x, h - 0.29, -1.92, 0xff9d32);
    p.wash(0xffad59, 0.2, 7.2, 5.4, x, h - 0.5, -2.78);
  }
  p.wash(0xff9824, 0.34, 3, 3, door, 9.5, -2.77);
  return workLight(p, door, 10.61, -2.53, 0xff982c);
}

function hood(p: Part, w: number) {
  const r = 3.12;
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
    [0, 8.1, -1.24],
    [0, 8.35, -0.88],
    [0, 8.36, 2.26],
    [0, 8.65, 2.8],
    [0, 12.6, 2.8],
    [0.12, 13.13, 2.8],
    [1.51, 15.02, 2.8],
    [1.64, 15.55, 2.8],
    [1.64, 28, 2.8],
  ];
  p.add('aluminium', tube(trunk, 0.6, 16), { slide: true, shade: 0.73 });
  for (const y of [10.49, 11.28, 11.83, 12.46, 15.67, 18.81, 22.04, 25.37, 27.73]) {
    const x = y > 13 ? 1.64 : 0;
    const z = 2.8;
    p.add('railSteel', rod(0.689, 0.185, 16).translate(x, y, z));
    p.add('steelDark', box(0.39, 0.16, z + 2.65).translate(x, y + 0.089, (z - 3.15) / 2));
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
  for (const x of [-1.84, 1.84]) workLight(p, x, 5.31, -0.28, 0xc2eaff);
  p.wash(0x96cdff, 0.48, 5.9, 3.2, 0, 4, -2.11);
  return workLight(p, 0, 5.31, -0.27, 0xc4eaff);
}

function mains(p: Part, w: number) {
  for (const [i, paint] of (['foundryAmber', 'foundryBlue', 'copper'] as const).entries()) {
    const x = (i - 1) * 4.76,
      r = i === 1 ? 0.354 : 0.251,
      y = 1.56 + 0.31 * i,
      top = 9.01 - i * 0.92;
    p.add(
      paint,
      tube(
        [
          [x, 0, -1.56],
          [x, top - 0.52, -1.56],
          [x + 0.16, top - 0.16, -1.56],
          [x + 0.52, top, -1.56],
          [w / 2 - 0.55, top, -1.56],
          [w / 2 - 0.18, top, -1.69],
          [w / 2 + 0.17, top, -2.17],
        ],
        r,
        12,
      ),
      { shade: i === 1 ? 1.28 : 0.76, wear: 1.84, slide: true },
    );
    // Bolted spool joints on both the risers and the header beyond the elbow.
    const last = top - 0.94;
    const count = Math.ceil((last - y - 0.43) / 2.95);
    for (const h of [0.06, y - 0.59, ...Array.from({ length: count + 1 }, (_, j) => y + 0.43 + ((last - y - 0.43) * j) / count)]) {
      p.add('steelDark', rod(r + 0.11, 0.14, 12).translate(x, h, -1.56));
      p.add('railSteel', rod(r + 0.08, 0.056, 12).translate(x, h + 0.125, -1.56));
    }
    for (let u = x + 1.32; u < w / 2 - 0.7; u += 2.46) {
      p.add(
        'steelDark',
        rod(r + 0.094, 0.18, 12)
          .rotateZ(-pi / 2)
          .translate(u, top, -1.56),
      );
      p.add(
        'railSteel',
        rod(r + 0.103, 0.045, 12)
          .rotateZ(-pi / 2)
          .translate(u + 0.07, top, -1.56),
      );
      p.add('steel', box(0.16, 0.21, 1.19, 0.014).translate(u + 0.08, top, -2.32));
    }
    const title = ['GAS', 'AIR', 'RETURN'][i];
    p.add('steelDark', box(0.24, 1.06, 0.085, 0.012).translate(x, 5.18, -1.56 + r));
    p.decal({ kind: 'flow', text: title, w: 0.96, h: 0.17, color: 0x373a35, back: i === 2 }, x, 5.18, -1.51 + r, 0, 0, pi / 2);
    p.decal({ kind: 'tag', title: 'V-0' + (i + 1), w: 0.19, red: i === 0 }, x + 0.31, y - 0.47, -0.317);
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
      rod(0.198, 0.68)
        .rotateX(pi / 2)
        .translate(x, y, -1.54),
    );
    p.add(
      'cutSteel',
      rod(0.083, 0.49, 10)
        .rotateX(pi / 2)
        .translate(x, y, -0.91),
    );
    p.merge(handwheel(0.444, 'foundryOrange', 0), x, y, -0.355);
    p.add(
      'railSteel',
      rod(0.232, 0.41, 14)
        .rotateX(pi / 2)
        .translate(x, y + 1.11, -1.41),
    );
    p.decal({ kind: 'dial', unit: i ? 'BAR' : 'KPA', max: i ? 25 : 800, w: 0.4 }, x, y + 1.11, -0.994);
    for (const dy of [y + 0.88, top - 1.42]) p.add('railSteel', box(0.29, 0.113, 1.28).translate(x, dy, -2.3));
  }
  p.merge(cabinet(1.65, 2.27, 0.82, { paint: 'sageGrey', frost: 0, lamps: [0xb8dbc6, 0xebae5a] }), 2.35, 0, -2.75);
  // Pressure pickups feed the three dials above a local isolator rail.
  p.add('steel', box(2.72, 1.51, 0.23, 0.064).translate(-2.43, 2.15, -2.76));
  p.add('steelDark', box(2.52, 1.32, 0.09, 0.036).translate(-2.43, 2.15, -2.61));
  for (let i = 0; i < 3; i++) {
    const x = -3.21 + 0.78 * i;
    p.add(
      'railSteel',
      rod(0.307, 0.19, 16)
        .rotateX(pi / 2)
        .translate(x, 2.32, -2.58),
    );
    p.decal({ kind: 'dial', unit: i ? 'BAR' : 'KPA', max: i ? 25 : 800, w: 0.55 }, x, 2.32, -2.382);
    p.add('brass', rod(0.089, 0.25, 8).translate(x, 1.71, -2.54));
    p.add(
      'copper',
      tube(
        [
          [x, 1.8, -2.53],
          [x, 0.78 - i * 0.18, -2.53],
          [x + 0.12, 0.64 - i * 0.18, -2.53],
          [2.01, 0.64 - i * 0.18, -2.53],
        ],
        0.043,
        7,
      ),
    );
    p.add(
      'steelDark',
      tube(
        [
          [2.08 + i * 0.21, 2.21, -2.43],
          [2.08 + i * 0.21, 3.87, -2.43],
        ],
        0.059,
        8,
      ),
    );
  }
  for (const x of [-3.63, -1.26, 1.47, 3.23]) {
    p.add('steelDark', box(0.26, 6.31, 0.24).translate(x, 6.22, -2.79));
    for (const h of [3.84, 6.68, 8.76]) p.add('steel', box(0.42, 0.39, 0.12, 0.023).translate(x, h, -2.34));
  }
  p.wash(0xffce88, 0.26, 5.5, 4.2, -2.27, 3.25, -2.83);
  for (const x of [-4.76, 0, 4.76]) {
    p.add('steel', box(0.24, 3.31, 0.32).translate(x, 8.56, -2.04));
    p.add('steel', box(0.28, 0.13, 1.63).translate(x, 6.71, -2.16));
    if (x !== 0) workLight(p, x, 3.75, -2.22, 0xffdfac);
  }
  for (const y of [3.83, 8.68]) p.add('steel', box(w, 0.19, 0.51).translate(0, y, -2.6));
  return workLight(p, -0.49, 3.75, -2.22, 0xffdd9b);
}

function store(p: Part, w: number) {
  p.add('steel', box(w, 0.28, 2.73, 0.028).translate(0, 8.35, -1.41));
  for (const [i, y] of [0.18, 1.81, 3.44, 5.07, 6.7].entries()) {
    p.add('steelDark', box(w - 0.32, 0.14, 2.53).translate(0, y, -1.53));
    for (let j = 0; j < 3; j++) {
      if ((i === 1 && j === 0) || (i === 2 && j === 2)) continue;
      const x = ((j - 1) * (w - 0.58)) / 3,
        r = 0.75 - 0.056 * i;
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
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.17) strip(x, 0, x + 0.018, 8.22);
  for (let y = 0.13; y < 8.22; y += 0.146) strip(-w / 2, y, w / 2, y + 0.016);
  p.add('steel', screen.build());
  for (const x of [-w / 2 + 0.27, 0, w / 2 - 0.27])
    p.add('foundryOrange', box(0.134, 8.25, 0.153, 0.016).translate(x, 4.13, -0.18));
  for (const y of [0.15, 3.39, 6.64, 8.17]) p.add('railSteel', box(w, 0.126, 0.141).translate(0, y, -0.107));
  for (const x of [-w / 2 + 0.27, w / 2 - 0.27]) {
    p.add('steel', box(0.19, 8.38, 0.26).translate(x, 4.19, -2.59));
    workLight(p, x * 0.66, 8.13, -0.62, 0x58efbd);
    p.wash(0x1ec99c, 0.74, 3.2, 4, x * 0.57, 6.71, -2.78);
  }
  return workLight(p, 0, 4.86, -0.52, 0x54d7b1);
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
  // Projecting refractory breast, with a newly keyed patch in the old courses.
  p.add('steelDark', box(w, 0.21, 1.72).translate(0, 0.113, -1.09));
  // The brick faces sit ahead of dark bedding. Run a broken bond
  // around the breast and shear off the exposed arrises near the hooks.
  p.add('sootBlack', box(w - 0.29, 1.37, 1.14, 0).translate(0, 0.92, -1.36));
  const breastPitch = (w - 0.32) / 10;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i <= 10; i++) {
      const start = (i - 0.5 * (j % 2)) * breastPitch;
      const left = Math.max(0, start),
        right = Math.min(10 * breastPitch, start + breastPitch);
      if (right - left < 0.1) continue;
      const q = hash(i, j, 5),
        width = right - left - 0.012 - 0.025 * q;
      const chip = 0.014 + 0.109 * q * q,
        h = 0.348 - 0.023 * hash(j, i, 3);
      const x = left - 5 * breastPitch;
      const soot = Math.exp(-(((x + 2.3) / 1.85) ** 2));
      p.add(
        'scorchedCeramic',
        plate(
          [
            [0, 0.018],
            [0.05, 0],
            [width - chip, 0],
            [width, chip * 0.56],
            [width, h - 0.028],
            [width - 0.04, h],
            [chip, h],
            [0, h - chip],
          ],
          1.22,
          { c: 0.006 },
        ).translate(x, 0.218 + j * 0.357, -0.615 - 0.046 * q),
        { shade: (0.44 + 0.31 * hash(i, j)) * (1 - 0.74 * soot), slide: true, wear: 1.9 },
      );
    }
  for (const x of [-3.02, -2.37, -1.72]) {
    p.add('steel', box(0.23, 0.33, 1.42).translate(x, 3.51, -1.26));
    p.add(
      'railSteel',
      tube(
        [
          [x, 3.86, -0.48],
          [x, 2.48, -0.48],
          [x + 0.07, 2.29, -0.48],
          [x + 0.26, 2.26, -0.48],
          [x + 0.38, 2.37, -0.48],
          [x + 0.41, 2.56, -0.48],
        ],
        0.072,
        9,
      ),
    );
  }
  const ram = new Part();
  ram.add('railSteel', rod(0.054, 1.84).translate(0, 1.12, 0));
  ram.add('foundryOrange', rod(0.123, 0.68).translate(0, 0.55, 0));
  ram.add('steel', rod(0.186, 0.18).translate(0, 0.105, 0));
  ram.add('rubber', box(0.62, 0.085, 0.11).translate(0, 2.06, 0));
  p.merge(ram, 0.14, 0.228, -0.42, 0, 0, -0.09);
  p.add('steel', box(2.4, 0.14, 0.64).translate(2.53, 0.29, -0.32));
  p.add('foundryOrange', box(2.43, 0.68, 0.07, 0.019).translate(2.53, 0.63, -0.04), { wear: 2 });
  for (const x of [1.36, 3.7]) p.add('steelDark', box(0.11, 0.79, 0.61).translate(x, 0.63, -0.36));
  p.add('scorchedCeramic', box(2.23, 0.48, 0.48, 0.014).translate(2.53, 0.6, -0.34), { shade: 0.32 });
  for (let i = 0; i < 17; i++) {
    const q = hash(i, 23),
      x = 1.57 + (i % 9) * 0.234;
    const h = 0.13 + 0.26 * q,
      radius = 0.08 + 0.089 * hash(9, i);
    p.add(
      'scorchedCeramic',
      plate(
        [
          [-radius, 0],
          [radius, 0],
          [radius, h * 0.47],
          [radius * 0.37, h],
          [-radius, h * 0.79],
        ],
        0.18,
        { c: 0.007 },
      )
        .rotateZ(hash(41, i) * 1.37 - 0.62)
        .translate(x, 0.79 + 0.08 * Math.sin(i) + 0.07 * q, -0.15 - (i > 8 ? 0.23 : 0)),
      { slide: true, shade: 0.21 + 0.59 * hash(3, i) },
    );
  }
  p.wash(0xff9a39, 0.17, 3, 3, 2.35, 5.33, -1.92);
  return workLight(p, 2.4, 5.47, -1.14, 0xff9a39);
}

// Endpoints on the unmodified collision outline. The freight mechanism
// occupies the sixth bay between the refractory patch and the hood.
const shops = [
  [12, 19, stair, 11.4],
  [27, 32, mains, 10.5], // one length clear of the Crib's doorway: from 26 its end wall stood in the Crib
  [41, 44, store, 8.96],
  [59, 63, firebrick, 12.88],
  [69, 73, hood, 28],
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
          shade: 0.92,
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
    // Recess a wide chord by its greatest departure from the oval.
    const inset = Math.max(...shell.slice(a, c + 1).map(([u, v]) => ((u - x) * dz - (v - z) * dx) / w));
    const centre: V3 = [x + dx / 2 + (dz * inset) / w, 0, z + dz / 2 - (dx * inset) / w];
    const light = (u: number, h: number, d: number) =>
      lights.push([centre[0] + (dx * u - dz * d) / w, h, centre[2] + (dz * u + dx * d) / w]);
    light(lx, ly, lz);
    if (fit === stair) {
      light(-4, 7, 0.16);
      light(4, 6, 0.16);
      light(0, 6, 0.16);
    }
    if (fit === mains) {
      light(-4.76, 4, -1);
      light(4.76, 4, -1);
    }
    if (fit === store) light(0, 8, -0.3);
    // The service tray used to cantilever from the tiled wall. Support it
    // across the new recess even where its clips land between two posts.
    p.add('steelDark', box(w, 0.66, 0.28, 0.018).translate(0, 9.47, -0.038));
    for (const side of [-1, 1])
      p.add('steelDark', box(0.24, 28.1, inset + 0.44, 0).translate((side * w) / 2, 14, inset / 2 + 0.05));
    for (const y of [-0.072, 28.072]) p.add('steelDark', box(w + 0.16, 0.12, inset + 0.32, 0).translate(0, y, inset / 2 + 0.13));
    back.place(b, centre, yaw);
    p.place(b, centre, yaw, { shadow: false });
  }
  return { skip, lights };
}
