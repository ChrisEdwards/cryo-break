import { PlaneGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, type Paint } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { placeGalleryPlates } from './gallery-plates';
import { coat } from './heat-coat';

// In metres above deck, measured south from the straight lining.
export function checking(b: LevelBuilder) {
  const p = new Part(),
    pi = Math.PI;
  const bar = (m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, c = 0) =>
    p.add(m, box(w, h, d, c).translate(x, y, z), { wear: 1 });
  const line = (m: Paint, r: number, ...v: V3[]) => p.add(m, tube(v, r, 8));
  const boss = (m: Paint, x: number, y: number, z: number, r: number, d: number, n = 8) =>
    p.add(
      m,
      rod(r, d, n)
        .rotateX(pi / 2)
        .translate(x, y, z),
    );
  const solid = (x: number, w: number, d: number, h: number) =>
    b.physics_box([x, 2 + h / 2, 8 + d / 2], [w / 2, h / 2, d / 2]);
  const plates = new Part();
  // Replaceable strike plates. Gouges concentrated along the rub rails.
  for (let i = 0; i < 7; i++) {
    const x = -25 - i * 2;
    const depth = i % 2 ? 0.166 : 0.141;
    plates.add('dispatchSteel', box(2.034, 1.438, depth, 0.009).translate(x, 0.738, 0.211));
    for (const y of [0.114, 0.657, 1.361])
      boss('dispatchSteel', x + 0.926, y, 0.291 + (i % 2 ? 0.012 : 0), 0.019, 0.016, 6);
    for (const y of [0.31, 1.067]) {
      bar('hullBlack', x, y, 0.268, 1.984, 0.167, 0.08);
      bar('castGrey', x, y, 0.309, 1.96, 0.096, 0.047, 0.011);
      for (const dx of [-0.873, 0.873]) boss('steel', x + dx, y, 0.328, 0.024, 0.021, 6);
      for (let k = 0; k < 4; k++)
        p.add(
          k === 0 ? 'rustChip' : 'railSteel',
          box(0.18 + 0.115 * k, 0.007 + 0.003 * k, 0.006)
            .rotateZ(0.051 * Math.sin(i * 11 + k))
            .translate(x + 0.52 * Math.sin(i * 5 + k * 9 + y), y + 0.026 * Math.cos(k + i), 0.334),
        );
    }
  }
  b.physics_box([-34, 5.541, 8.16], [1.85, 2.092, 0.16]);
  b.physics_box([-36, 6.46, 8.413], [4.157, 0.112, 0.418]);
  solid(-31, 14, 0.35, 1.46);
  // Torn-down bay. Backing with exposed channels and surviving corner tiles.
  bar('castDark', -34, 3.528, 0.082, 3.68, 4.202, 0.125);
  for (let k = 0; k < 6; k++) {
    const x = -35.51 + k * 0.603;
    bar('steel', x, 3.536, 0.186, 0.041, 4.15, 0.116);
    bar('railSteel', x, 3.536, 0.249, 0.097, 4.16, 0.021);
    for (let i = 0; i < 7; i++)
      if (i > 5 || i < [3, 1, 0, 0, 1, 2][k]! || (k === 5 && i > 3))
        bar('warmGrey', x, 1.749 + i * 0.596, 0.285, 0.589, 0.587, 0.066, 0.006);
  }
  // Cable tray hung from three ribs. The empty rib beyond it carries no tray.
  for (const x of [-40, -36, -32]) {
    bar('castGrey', x, 4.28, 0.38, 0.135, 0.145, 0.764);
    line('steel', 0.044, [x, 3.77, 0.175], [x, 4.234, 0.687]);
  }
  for (const z of [0.397, 0.812]) bar('dispatchSteel', -36, 4.454, z, 8.31, 0.198, 0.047);
  for (let i = 0; i < 31; i++) bar('steel', -40 + i * 0.266, 4.382, 0.54, 0.057, 0.04, 0.366);
  for (let i = 0; i < 3; i++) {
    const z = 0.425 + i * 0.098;
    line(
      i === 1 ? 'rustChip' : 'rubber',
      0.042,
      [-42, 2.61, z],
      [-42, 4.22, z],
      [-41.72, 4.492, z],
      [-31.5, 4.492, z],
      [-31.22, 4.22, z],
      [-31.22, 1.735, z],
      [-31.03, 1.55, z],
      [-30, 1.55, z],
    );
  }
  for (const x of [-41, -31.76]) line('castGrey', 0.034, [x, 4.377, 0.12], [x, 4.377, 0.761]);
  for (const x of [-41, -31.76]) bar('steel', x, 4.432, 0.54, 0.104, 0.071, 0.406);
  // Weigh deck, recessed border, corner access plugs and unloaded dial.
  const scale = -30;
  // The load cell lead enters the pedestal through the back edge.
  line('rubber', 0.031, [scale, 0.31, 0.536], [scale, 0.16, 0.698], [scale, 0.006, 0.72]);
  bar('rubber', scale, -0.025, 1.792, 3.38, 0.064, 2.27, 0.012);
  plates.add('dispatchSteel', box(3.282, 0.077, 2.172, 0.005).translate(scale, -0.019, 1.792));
  for (const x of [-31.615, -28.385])
    p.add('craneOrange', box(0.038, 0.019, 1.768, 0.003).translate(x, 0.013, 1.792), { wear: 1.85, shade: 0.77 });
  placeGalleryPlates(b, plates);
  bar('castDark', scale, 0.895, 0.443, 0.258, 1.762, 0.277, 0.022);
  bar('coldSage', scale, 1.636, 0.422, 1.023, 1.049, 0.39, 0.09);
  boss('hullBlack', scale, 1.68, 0.596, 0.492, 0.146, 48);
  boss('railSteel', scale, 1.68, 0.721, 0.449, 0.043, 48);
  boss('warmGrey', scale, 1.68, 0.759, 0.414, 0.021, 48);
  for (let k = 0; k <= 45; k++) {
    const a = (-k * pi) / 25;
    p.add(
      'hullBlack',
      box(k % 5 ? 0.009 : 0.022, k % 5 ? 0.041 : 0.081, 0.008)
        .translate(0, 0.357, 0)
        .rotateZ(a)
        .translate(scale, 1.68, 0.785),
    );
  }
  bar('rustChip', scale, 1.802, 0.801, 0.019, 0.422, 0.009);
  boss('castDark', scale, 1.68, 0.798, 0.051, 0.025, 16);
  p.decal({ kind: 'plate', title: '0', w: 0.082, h: 0.057 }, scale, 1.951, 0.792, 0);
  for (let k = 1; k <= 9; k++) {
    const a = (k * 5 * pi) / 25;
    p.decal(
      { kind: 'plate', title: String(k * 500), w: 0.129, h: 0.067 },
      scale + 0.26 * Math.sin(a),
      1.68 + 0.26 * Math.cos(a),
      0.794,
      0,
    );
  }
  solid(-30.46, 2.04, 0.816, 2.18);
  for (const y of [0.122, 0.607]) {
    bar('castDark', -27.26, y, 0.625, 1.321, 0.084, 0.553, 0.015);
    bar('foundryOrange', -27.26, y, 0.909, 1.33, 0.092, 0.046, 0.009);
    for (let j = 0; j < (y > 0.5 ? 2 : 4); j++) {
      const x = -27.748 + j * 0.324;
      p.add(
        'railSteel',
        turn(
          [
            [0.126, 0],
            [0.136, 0.021],
            [0.131, 0.199],
            [0.11, 0.222],
            [0, 0.222],
          ],
          16,
        ).translate(x, y + 0.042, 0.646),
        { shade: 0.46 },
      );
      line(
        'steel',
        0.021,
        [x - 0.072, y + 0.24, 0.646],
        [x - 0.072, y + 0.333, 0.646],
        [x + 0.072, y + 0.333, 0.646],
        [x + 0.072, y + 0.24, 0.646],
      );
    }
  }
  for (const x of [-27.899, -26.62]) for (const z of [0.411, 0.834]) bar('steel', x, 0.397, z, 0.053, 0.816, 0.062);
  solid(-27.26, 1.383, 0.94, 1.01);
  // Checker's hut. Sliding glazed door on the east, drawer desk facing the track.
  const hut = -42;
  solid(hut, 3.54, 2.12, 2.78);
  bar('coldSageDeep', hut, 2.634, 1.043, 3.73, 0.266, 2.265, 0.036);
  bar('hullBlack', hut, 2.507, 1.04, 3.754, 0.063, 2.28, 0.01);
  bar('foundryOrange', hut, 2.64, 2.179, 3.666, 0.128, 0.032, 0.01);
  bar('warmGrey', hut, 1.254, 0.18, 3.469, 2.526, 0.143);
  for (const x of [-43.7, -40.3]) {
    bar('coldSage', x, 0.464, 1.124, 0.096, 0.928, 1.962);
    for (const z of [0.245, 1.059, 2.044]) bar('dispatchSteel', x, 1.27, z, 0.102, 2.56, 0.094, 0.012);
    for (const y of [0.093, 0.915, 2.279]) bar('steel', x, y, 1.15, 0.134, 0.074, 1.913);
    b.geo('casting-window', new PlaneGeometry(1.811, 1.533).rotateY(pi / 2).translate(x, 3.7, 9.14), {
      castShadow: false,
    });
  }
  line(
    'railSteel',
    0.022,
    [-40.261, 1.204, 1.164],
    [-40.174, 1.204, 1.164],
    [-40.174, 0.918, 1.164],
    [-40.261, 0.918, 1.164],
  );
  bar('coldSageDeep', hut, 0.465, 2.031, 3.401, 0.95, 0.094);
  for (const y of [0.089, 0.923, 2.291]) bar('dispatchSteel', hut, y, 2.081, 3.492, 0.086, 0.109, 0.01);
  for (let i = 0; i < 4; i++) {
    const x = hut - 1.269 + i * 0.846;
    bar('coldSage', x, 0.496, 2.093, 0.781, 0.666, 0.054, 0.024);
    for (const dx of [-0.321, 0.321]) for (const y of [0.224, 0.776]) boss('steel', x + dx, y, 2.119, 0.016, 0.012, 6);
  }
  for (const x of [-43.08, -41.038]) bar('steel', x, 1.719, 2.047, 0.046, 1.537, 0.074);
  b.geo('casting-window', new PlaneGeometry(3.365, 1.59).translate(hut, 3.718, 10.046), { castShadow: false });
  bar('dispatchSteel', hut, 0.85, 1.698, 2.67, 0.077, 0.554, 0.016);
  for (const x of [-43.164, -40.85]) bar('castGrey', x, 0.413, 1.671, 0.29, 0.839, 0.432);
  for (let i = 0; i < 5; i++) bar('warmGrey', -41.837, 0.9 + i * 0.009, 1.625, 0.38, 0.008, 0.256);
  // One slip drawn aside, with the stamp still sitting on its pad.
  p.add('warmGrey', box(0.298, 0.006, 0.199).rotateY(-0.27).translate(-42.299, 0.893, 1.633));
  p.add('rustChip', box(0.025, 0.009, 0.114).rotateY(-0.27).translate(-42.391, 0.902, 1.652));
  bar('leather', -41.393, 0.91, 1.759, 0.193, 0.04, 0.144, 0.009);
  bar('rubber', -41.4, 0.944, 1.746, 0.12, 0.037, 0.087, 0.006);
  p.add(
    'rustChip',
    turn(
      [
        [0.038, 0],
        [0.017, 0.038],
        [0.021, 0.067],
        [0.047, 0.092],
        [0.038, 0.118],
        [0, 0.13],
      ],
      14,
    ).translate(-41.4, 0.955, 1.746),
  );
  // Adjustable desk lamp, cold and folded away from the paper.
  p.add('castDark', rod(0.133, 0.046).translate(-43.016, 0.884, 1.742));
  line('steel', 0.019, [-43.016, 0.915, 1.742], [-43.202, 1.25, 1.742], [-42.811, 1.479, 1.742]);
  boss('castGrey', -43.202, 1.25, 1.698, 0.047, 0.092);
  p.add(
    'coldSage',
    turn(
      [
        [0.141, 0],
        [0.144, 0.018],
        [0.065, 0.157],
        [0.046, 0.174],
        [0, 0.175],
      ],
      20,
    )
      .rotateZ(0.411)
      .translate(-42.744, 1.323, 1.742),
  );
  line(
    'rubber',
    0.009,
    [-43.016, 0.909, 1.742],
    [-43.194, 0.909, 1.565],
    [-43.243, 0.866, 1.4],
    [-43.243, 0.35, 1.401],
    [-43.245, 0.232, 0.183],
  );
  // Stool, foot ring, heater and peg.
  p.add(
    'castDark',
    turn(
      [
        [0.282, 0],
        [0.282, 0.038],
        [0.059, 0.094],
        [0.041, 0.588],
        [0.22, 0.624],
        [0, 0.624],
      ],
      22,
    ).translate(-42.27, 0, 1.014),
  );
  p.add('leather', rod(0.235, 0.092, 24).translate(-42.27, 0.611, 1.014));
  p.add(
    'steel',
    turn(
      [
        [0.185, 0],
        [0.185, 0.022],
        [0.163, 0.022],
        [0.163, 0],
      ],
      18,
    ).translate(-42.27, 0.23, 1.014),
  );
  bar('steel', -42.27, 0.239, 1.014, 0.338, 0.022, 0.021);
  bar('charcoal', -41.23, 0.434, 0.337, 1.13, 0.513, 0.188, 0.03);
  for (let i = 0; i < 12; i++) bar('castGrey', -41.695 + i * 0.085, 0.432, 0.444, 0.038, 0.476, 0.122, 0.014);
  line('rubber', 0.019, [-40.73, 0.46, 0.396], [-40.57, 0.311, 0.312], [-40.57, 0.283, 0.167]);
  boss('steel', -43.18, 2.012, 0.234, 0.024, 0.274);
  p.merge(coat(2), -43.18, 1.981, 0.444);
  bar('dispatchSteel', -41.585, 1.676, 0.297, 1.625, 1.034, 0.082, 0.012);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 8; i++) {
      const x = -42.25 + i * 0.19,
        y = 2.076 - j * 0.308;
      boss('steel', x, y, 0.331, 0.014, 0.09);
      if ((i + 3 * j) % 5 === 2) continue;
      bar((i + j) % 4 ? 'warmGrey' : 'foundryOrange', x, y - 0.099, 0.382, 0.145, 0.254, 0.014);
      for (const dy of [0.088, 0.137, 0.184]) bar('dispatchSteel', x, y - dy, 0.391, 0.101, 0.009, 0.005);
    }
  // Fixed emergency work strip and its reflection on the tally board.
  bar('castDark', hut, 2.426, 1.367, 1.482, 0.143, 0.261, 0.02);
  p.lens(box(1.316, 0.05, 0.171).translate(hut, 2.348, 1.367), 0xffdfba, 2.15);
  p.wash(0xffd2a3, 0.145, 3.22, 2.21, -41.85, 1.713, 0.425);
  line('steel', 0.018, [-42, 2.401, 1.367], [-42, 2.401, 0.537], [-42, 2.62, 0.537]);
  // Sealed opening. Spreader rails terminate in paired shackle eyes.
  bar('hullBlack', -50, 2.124, 0.204, 7.973, 4.285, 0.255);
  for (const x of [-51.88, -48.12]) {
    bar('coldSageDeep', x, 2.067, 0.344, 3.694, 4.121, 0.088, 0.027);
    for (const y of [0.25, 2.363, 3.96]) bar('dispatchSteel', x, y, 0.417, 3.664, 0.122, 0.089);
    for (const dx of [-1.73, 1.73])
      for (let i = 0; i < 8; i++) boss('steel', x + dx, 0.319 + i * 0.503, 0.391, 0.036, 0.042, 6);
  }
  for (const x of [-53.833, -50, -46.167]) bar('steel', x, 2.144, 0.431, 0.137, 4.301, 0.133);
  for (const y of [0.622, 1.403]) {
    const half = y < 1 ? 1.569 : 1.221;
    for (const dx of [-0.81, 0.81])
      line(
        'steel',
        0.044,
        [-51.862 + dx, y, 0.328],
        [-51.862 + dx, y - 0.15, 0.919],
        [-51.862 + dx, y - 0.15, 1.157],
        [-51.862 + dx, y, 1.166],
      );
    bar('foundryOrange', -51.862, y, 1.01, half * 2, 0.222, 0.107, 0.013);
    for (const dy of [-0.118, 0.118]) bar('castGrey', -51.862, y + dy, 1.01, half * 2, 0.036, 0.199);
    for (const x of [-half + 0.141, -0.21, 0.21, half - 0.141]) {
      bar('castGrey', -51.862 + x, y, 1.064, 0.052, 0.212, 0.077, 0.005);
      for (const dy of [-0.063, 0.063]) boss('railSteel', -51.862 + x, y + dy, 1.098, 0.019, 0.013, 6);
    }
    for (const dx of [-half + 0.118, 0, half - 0.118]) {
      const up = dx === 0 ? 1 : -1;
      p.add(
        'steel',
        turn(
          [
            [0.113, 0],
            [0.113, 0.068],
            [0.061, 0.068],
            [0.061, 0],
            [0.113, 0],
          ],
          16,
        )
          .rotateX(pi / 2)
          .translate(-51.862 + dx, y + 0.189 * up, 0.976),
      );
    }
  }
  for (const x of [-49.68, -48.12, -46.56]) bar('steel', x, 1.868, 0.613, 0.108, 0.132, 0.494);
  bar('dispatchSteel', -48.12, 1.868, 0.856, 3.52, 0.178, 0.19);
  for (let j = 0; j < 10; j++) {
    const x = -49.644 + j * 0.338;
    line('railSteel', 0.024, [x, 1.884, 0.91], [x, 1.844, 1.061], [x, 1.865, 1.12], [x, 1.916, 1.129]);
    if (j === 1 || j === 5 || j === 8) continue;
    const h = 0.267 + j * 0.102;
    if (j < 6) {
      for (let i = 0; i < Math.floor((1.86 - h) / 0.096); i++) {
        const path: V3[] = [];
        for (let k = 0; k <= 12; k++) {
          const a = (k * pi) / 6;
          path.push([
            x + 0.042 * Math.cos(a) * (i % 2 ? 0.15 : 1),
            1.798 - i * 0.096 + 0.074 * Math.sin(a),
            1.027 + 0.042 * Math.cos(a) * (i % 2 ? 1 : 0.1),
          ]);
        }
        p.add('railSteel', tube(path, 0.013, 6), { shade: 0.47 });
      }
    } else
      for (const dx of [-0.023, 0.023])
        line(
          j === 9 ? 'rustChip' : 'yellow',
          0.031,
          [x, 1.883, 1.01 + dx],
          [x - 0.089, 1.787, 1.01 + dx],
          [x - 0.078, h + 0.097, 1.01 + dx],
          [x, h, 1.01 + dx],
          [x + 0.071, h + 0.075, 1.01 + dx],
          [x + 0.091, 1.791, 1.01 + dx],
          [x, 1.883, 1.01 + dx],
        );
  }
  solid(-50, 8, 1.224, 2.05);
  b.physics_box([-50, 5.17, 8.25], [4, 1.123, 0.25]);
  p.place(b, [0, 2, 8], 0, { shadow: false });
}
