import { CanvasTexture, CircleGeometry, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { hash, Part, type Paint } from '../kit/paint';
import { box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { sling } from './gallery-sling';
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
      bar('dispatchSteel', x, y, 0.309, 1.96, 0.096, 0.047, 0.011);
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
  // The room lining leaves this bay open to the substrate. Broken returns bridge the two depths.
  p.add('dispatchLino', box(3.52, 4.19, 0.072).translate(-34, 3.552, 0.046), { shade: .66, wear: 0 });
  for (const side of [-1, 1]) {
    const edge = -34 + side * 1.74;
    // Whole tiles missing here, a corner gone there: courses are even, breaks are not.
    for (let i = 0; i < 7; i++) {
      const y = 1.48 + i * (4.15 / 7), n = 5 + Math.floor(4 * hash(side, i, 51)), whole = hash(side, i, 52) < .3;
      const reach = whole ? .012 : 0.05 + 0.29 * hash(side, i, 22) ** 1.6;
      const broken: V2[] = [[0, 0], ...Array.from({ length: n }, (_, k): V2 => {
        const t = (k + .15 + .7 * hash(i, k, side + 60)) / n, bite = .25 + .75 * hash(side + 3, i, k);
        return [whole ? reach : reach * bite * (.45 + .9 * Math.sin(Math.PI * Math.min(1, t * (.6 + .8 * hash(side, i, 53))))), t * .571];
      }), [0, .571]];
      p.add(i % 4 === 1 ? 'dispatchCream' : 'warmGrey',
        plate(broken.map(([x, y]): V2 => [edge - side * x, y]), 0.076, { c: 0.003 })
          .translate(0, y, 0.236),
        { shade: 0.59 + hash(side, i, 19) * 0.23, slide: true });
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = -35.47 + i * 0.574;
    bar('dispatchSteel', x, 3.552, 0.118, 0.048, 4.128, 0.058, 0.003);
    bar('dispatchSteel', x - 0.023, 3.554, 0.151, 0.087, 4.124, 0.024, 0.004);
    for (let j = 0; j < 5; j++) {
      if (hash(i, j, 7) < .22 || (i + j) % 6 === 1) continue;
      const cx = x + .225 + .11 * (hash(i, j, 8) - .5), cy = 1.71 + j * .744 + .47 * hash(i, j, 9);
      const r = .03 + .13 * hash(i, j, 5) ** 1.8;
      const patch: V2[] = Array.from({ length: 8 }, (_, k): V2 => {
        const a = k * pi / 4, rr = r * (.66 + .58 * hash(i, j, k));
        return [Math.cos(a) * rr, Math.sin(a) * rr * .78];
      });
      p.add('warmGrey', plate(patch, .011, { c: .003 }).translate(cx, cy, .098), {
        shade: .35 + .24 * hash(i, j, 11), slide: true,
      });
    }
  }
  // Keep the fallen pieces in the wall's dead space, behind the working aisle.
  for (let i = 0; i < 12; i++) {
    const x = -34.25 + 2.72 * (hash(i, 44) - .5);
    const d = .405 + .43 * hash(i, 45);
    const r = .048 + .11 * hash(i, 46);
    const chip: V2[] = [[-r, -.37 * r], [.81 * r, -.73 * r], [r, .36 * r], [-.13 * r, r]];
    p.add(i % 3 ? 'warmGrey' : 'dispatchCream', plate(chip, .016, { c: .002 })
      .rotateX(-pi / 2 + (hash(i, 47) - .5) * .21)
      .rotateY(hash(i, 48) * pi)
      .translate(x, .025 + .014 * hash(i, 49), d),
    { shade: .56 + .26 * hash(i, 50), slide: true });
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
  const gauge = b.derive('weighbridge-face', 'steel', dialFace);
  b.geo(gauge, new CircleGeometry(0.411, 64).translate(scale, 3.68, 8.779), {
    nativeUV: true, castShadow: false,
  });
  p.add('fireOxide', box(0.012, 0.342, 0.009, 0.003).translate(0, 0.152, 0)
    .rotateZ(pi * .75).translate(scale, 1.68, 0.801));
  boss('castDark', scale, 1.68, 0.798, 0.047, 0.025, 16);
  const crystal = b.derive('weighbridge-crystal', 'steel', dialCrystal);
  b.geo(crystal, new CircleGeometry(0.418, 64).translate(scale, 3.68, 8.838), {
    nativeUV: true, castShadow: false,
  });
  p.add('dispatchSteel', turn([[.44, 0], [.443, .016], [.432, .025], [.411, .025], [.411, .008]], 64)
    .rotateX(pi / 2).translate(scale, 1.68, .837), { shade: .66 });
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
  const glass = b.derive('checker-glass', 'steel', hutGlass);
  const pane = (x: number, y: number, z: number, w: number, h: number, yaw = 0) => {
    b.geo(glass, new PlaneGeometry(w, h).rotateY(yaw).translate(x, 2 + y, 8 + z), {
      castShadow: false, nativeUV: true,
    });
    const bead = new Part();
    for (const side of [-1, 1]) {
      bead.add('rubber', box(w + 0.026, 0.029, 0.034, 0.006).translate(0, side * h / 2, 0));
      bead.add('rubber', box(0.024, h - 0.018, 0.034, 0.006).translate(side * w / 2, 0, 0));
    }
    p.merge(bead, x, y, z, yaw);
  };
  solid(hut, 3.54, 2.12, 2.78);
  bar('coldSageDeep', hut, 2.634, 1.043, 3.73, 0.266, 2.265, 0.036);
  bar('hullBlack', hut, 2.507, 1.04, 3.754, 0.063, 2.28, 0.01);
  bar('foundryOrange', hut, 2.64, 2.179, 3.666, 0.128, 0.032, 0.01);
  bar('warmGrey', hut, 1.254, 0.18, 3.469, 2.526, 0.143);
  for (const x of [-43.7, -40.3]) {
    bar('coldSage', x, 0.464, 1.124, 0.096, 0.928, 1.962);
    for (const z of [0.245, 1.059, 2.044]) bar('dispatchSteel', x, 1.27, z, 0.102, 2.56, 0.094, 0.012);
    for (const y of [0.093, 0.915, 2.279]) bar('steel', x, y, 1.15, 0.134, 0.074, 1.913);
    pane(x, 1.604, 0.661, 0.757, 1.285, pi / 2);
    pane(x, 1.604, 1.552, 0.929, 1.285, pi / 2);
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
    p.add(i === 2 ? 'dispatchCream' : 'dispatchSage',
      box(0.781, 0.666, 0.054, 0.017).translate(x, 0.496, 2.093),
      { wear: i === 2 ? 0.56 : 1.38, shade: i === 2 ? 0.82 : 0.94 + i * 0.025, slide: true });
    for (let mark = 0; mark < (i === 2 ? 3 : 11); mark++) {
      const width = 0.018 + 0.097 * hash(i, mark, 4);
      p.add(mark % 4 ? 'charcoal' : 'rustChip',
        box(width, 0.003 + 0.008 * hash(mark, 6), 0.002)
          .rotateZ(-0.62 + 0.44 * hash(i, mark, 7))
          .translate(x + 0.48 * (hash(i, mark) - 0.5), 0.225 + 0.15 * hash(i, mark, 3), 2.128),
        { shade: 0.77 + 0.2 * hash(mark, 11) });
    }
    for (const dx of [-0.321, 0.321]) for (const y of [0.224, 0.776]) boss('steel', x + dx, y, 2.119, 0.016, 0.012, 6);
  }
  for (const x of [-43.08, -41.038]) bar('dispatchSteel', x, 1.604, 2.047, 0.046, 1.387, 0.074, 0.004);
  pane(-43.388, 1.604, 2.047, 0.546, 1.285);
  pane(-42.059, 1.604, 2.047, 1.968, 1.285);
  pane(-40.695, 1.604, 2.047, 0.62, 1.285);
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
  // The strip's housing mounts against the pale folded soffit.
  bar('warmGrey', hut, 2.489, 1.067, 3.56, 0.089, 2.046, 0.012);
  for (const x of [-43.55, -42.79, -42, -41.21, -40.45])
    bar('dispatchCream', x, 2.428, 1.02, 0.058, 0.065, 1.948, 0.006);
  bar('dispatchSteel', -42.57, 1.177, 0.324, 0.89, 0.045, 0.326, 0.006);
  for (let i = 0; i < 7; i++) {
    const x = -42.92 + 0.102 * i, h = 0.211 + 0.092 * hash(i, 6);
    const color = (['dispatchSage', 'fireOxide', 'dispatchCream', 'hullBlack'] as const)[i % 4]!;
    bar(color, x, 1.201 + h / 2, 0.373, 0.079, h, 0.219, 0.009);
    bar('warmGrey', x, 1.168 + h, 0.486, 0.054, 0.044, 0.006, 0.004);
  }
  boss('dispatchSteel', -42.82, 1.86, 0.288, 0.138, 0.064, 28);
  boss('warmGrey', -42.82, 1.86, 0.354, 0.114, 0.008, 28);
  for (let i = 0; i < 12; i++) {
    const a = i * pi / 6;
    p.add('hullBlack', box(0.008, 0.014, 0.004).translate(0, 0.093, 0)
      .rotateZ(a).translate(-42.82, 1.86, 0.363));
  }
  line('hullBlack', 0.007, [-42.864, 1.885, 0.365], [-42.82, 1.86, 0.366], [-42.781, 1.928, 0.366]);
  p.wash(0xffd9ab, 0.21, 2.87, 1.93, hut, 2.432, 1.067, 0, pi / 2);
  // Fixed emergency work strip and its reflection on the tally board.
  bar('castDark', hut, 2.426, 1.367, 1.482, 0.143, 0.261, 0.02);
  p.lens(box(1.316, 0.05, 0.171).translate(hut, 2.348, 1.367), 0xffdfba, 2.15);
  p.wash(0xffd2a3, 0.145, 3.22, 2.21, -41.85, 1.713, 0.425);
  line('steel', 0.018, [-42, 2.401, 1.367], [-42, 2.401, 0.537], [-42, 2.401, 0.26], [-42, 2.285, 0.218], [-42, 2.24, 0.15]);
  // Sealed opening. Spreader rails terminate in paired shackle eyes.
  bar('hullBlack', -50, 2.124, 0.204, 7.973, 4.285, 0.255);
  for (const x of [-51.88, -48.12]) {
    bar('coldSageDeep', x, 2.067, 0.344, 3.694, 4.121, 0.088, 0.027);
    for (const y of [0.25, 2.363, 3.96]) bar('dispatchSteel', x, y, 0.417, 3.664, 0.122, 0.089);
    for (const dx of [-1.73, 1.73])
      for (let i = 0; i < 8; i++) boss('steel', x + dx, 0.319 + i * 0.503, 0.391, 0.036, 0.042, 6);
  }
  for (const x of [-53.833, -50, -46.167]) bar('dispatchSteel', x, 2.144, 0.431, 0.137, 4.301, 0.133);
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
  for (const x of [-49.68, -48.12, -46.56]) bar('dispatchSteel', x, 1.868, 0.613, 0.108, 0.132, 0.494);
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
    } else sling(b, p, x, h, j);

  }
  solid(-50, 8, 1.224, 2.05);
  b.physics_box([-50, 5.17, 8.25], [4, 1.123, 0.25]);
  p.place(b, [0, 2, 8], 0, { shadow: false });
}

function hutGlass() {
  const m = new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true });
  m.customProgramCacheKey = () => 'checker-glass';
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec2 paneUv; varying vec3 paneWorld;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\npaneUv=uv; paneWorld=(modelMatrix*vec4(position,1.)).xyz;',
    );
    s.fragmentShader = 'varying vec2 paneUv; varying vec3 paneWorld;\n' + s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec2 q=paneUv;
      vec2 sides=min(q,1.-q);
      float grain=.5+.5*sin(q.x*293.1+sin(q.y*181.4))*sin(q.y*237.8+cos(q.x*133.5));
      float rim=1.-smoothstep(.009,.25,min(sides.x,sides.y)+grain*.025);
      bool front=paneWorld.z>10.;
      float wipe=1.-smoothstep(.17,.205,abs(length((q-vec2(.43,.04))*vec2(.83,1.))-.405));
      float film=(.026+rim*.126+grain*.013)*(front ? 1.-wipe*.58 : 1.);
      vec3 sight=normalize(cameraPosition-paneWorld);
      float fresnel=pow(1.-abs(front ? sight.z : sight.x),2.);
      float run=q.y-.76+.055*(paneWorld.x+42.)+.12*sight.x;
      float lamp=(1.-smoothstep(.007,.022,abs(run)))*smoothstep(.08,.3,q.x)*(1.-smoothstep(.72,.97,q.x))*(front ? 1. : .12);
      float crack=0.;
      if(front && paneWorld.x > -41.035){
        vec2 hit=q-vec2(.79,.58);
        float spread=length(hit);
        vec2 a=vec2(.22,-.15);
        vec2 b=vec2(-.76,-.45);
        vec2 c=vec2(-.26,.50);
        float shard=min(length(hit-a*clamp(dot(hit,a)/dot(a,a),0.,1.)),
          min(length(hit-b*clamp(dot(hit,b)/dot(b,b),0.,1.)),length(hit-c*clamp(dot(hit,c)/dot(c,c),0.,1.))));
        shard=abs(shard+.0018*sin(hit.y*152.)+.001*sin(hit.x*211.));
        crack=(1.-smoothstep(.0008,.0038+fwidth(q.x),shard))*(.7+.3*sin(spread*24.));
      }
      diffuseColor=vec4(mix(vec3(.41,.415,.39),vec3(.96,.89,.71),lamp*.77+crack*.32),
        min(.55,film+fresnel*.13+lamp*.145+crack*.33));`,
    );
  };
  return m;
}

function dialFace() {
  const material = new MeshStandardMaterial({ color: 0xd9cfb6, roughness: .73 });
  if (typeof document === 'undefined') return material;
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
  const c = canvas.getContext('2d')!;
  const shade = c.createRadialGradient(256, 240, 188, 256, 256, 256);
  shade.addColorStop(0, '#f2ecd6');
  shade.addColorStop(.87, '#d8cfb7');
  shade.addColorStop(1, '#4c473e');
  c.fillStyle = shade;
  c.fillRect(0, 0, 512, 512);
  c.strokeStyle = '#3d3a35';
  c.fillStyle = '#252726';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 40px Arial, sans-serif';
  // Zero to five tonnes clockwise, with an open bottom quadrant for the unit.
  for (let i = 0; i <= 50; i++) {
    const a = (-.75 + i * .03) * Math.PI;
    const dx = Math.sin(a), dy = -Math.cos(a);
    const major = i % 10 === 0;
    const start = major ? 200 : i % 5 === 0 ? 211 : 220;
    c.beginPath();
    c.moveTo(256 + dx * start, 256 + dy * start);
    c.lineTo(256 + dx * 236, 256 + dy * 236);
    c.lineWidth = major ? 5 : 2.5;
    c.stroke();
    if (major) c.fillText(String(i / 10), 256 + dx * 168 + (i === 0 ? 19 : 0), 256 + dy * 168 - (i === 0 ? 19 : 0));
  }
  c.font = 'bold 26px Arial, sans-serif';
  c.fillText('t', 256, 337);
  material.color.set(0xffffff);
  material.map = new CanvasTexture(canvas);
  material.map.colorSpace = SRGBColorSpace;
  return material;
}

function dialCrystal() {
  const m = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  m.customProgramCacheKey = () => 'weighbridge-crystal';
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec2 crystalUv;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ncrystalUv=uv;',
    );
    s.fragmentShader = 'varying vec2 crystalUv;\n' + s.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 q=crystalUv-.5;
      float rim=smoothstep(.435,.502,length(q*vec2(1.,1.025)+vec2(.005,.009)));
      float strip=(1.-smoothstep(.008,.026,abs(q.y-.22-q.x*.24)))*(1.-smoothstep(.13,.35,abs(q.x+.03)));
      diffuseColor=vec4(mix(vec3(.86,.83,.75),vec3(.034,.031,.024),rim), .018+rim*.54+strip*.105);`,
    );
  };
  return m;
}
