import { Part, hash } from '../kit/paint';
import { box, plate, rod, tube, turn, type V2 } from '../kit/shape';

// Operator faces east. Keep the space between the ladder, pickup and west door clear.
export function cabInterior(p: Part) {
  for (const z of [-32.46, -27.54]) {
    for (const y of [15.94, 19.72, 20.77]) {
      p.add('foundryOrange', box(5.96, 0.132, 0.128, 0.016).translate(-72, y, z), { wear: 1.95 });
      p.add('black', box(5.86, 0.033, 0.08, 0).translate(-72, y - 0.072, z));
      for (let i = 0; i < 14; i++)
        p.add(
          'railSteel',
          rod(0.021, 0.17, 6)
            .rotateX(Math.PI / 2)
            .translate(-74.69 + i * 0.41, y, z - 0.085),
        );
    }
    for (const x of [-74.89, -72.08, -69.11]) {
      p.add('foundryOrange', box(0.106, 4.8, 0.127, 0.013).translate(x, 18.4, z), { wear: 1.8 });
      for (const dx of [-0.068, 0.068]) p.add('galv', box(0.022, 4.67, 0.085, 0).translate(x + dx, 18.36, z), { frost: 0.34 });
    }
  }
  for (const [x, z, w] of [
    [-74.97, -29.15, 3.3],
    [-69.03, -30, 4.93],
  ]) {
    for (const y of [16.035, 19.68, 20.74]) {
      if (x < -74 && y < 17) continue; // Frameless joint over the door.
      p.add('foundryOrange', box(0.124, 0.091, w, 0.014).translate(x, y, z), { wear: 1.9 });
      p.add('rubber', box(0.083, 0.025, w, 0).translate(x, y + 0.053, z));
      for (let j = 0; j < 19; j++)
        p.add('galv', box(0.087, 0.016 + hash(x, j) * 0.04, w / 19, 0).translate(x, y + 0.061, z - w / 2 + (w * (j + 0.5)) / 19), {
          frost: 0.37,
        });
    }
  }
  for (const z of [-30.8, -28.02]) {
    p.add('foundryOrange', box(0.109, 4.76, 0.097, 0.012).translate(-74.95, 18.38, z), { wear: 1.9 });
    p.add('rubber', box(0.071, 4.73, 0.128, 0).translate(-74.95, 18.38, z));
  }
  for (const z of [-31.63, -30.8, -28.02]) {
    p.add('dispatchSteel', box(3, 0.095, 0.056, 0.006).translate(-73.5, 15.969, z));
    for (let i = 0; i < 7; i++) p.add('railSteel', rod(0.015, 0.012, 6).translate(-74.86 + i * 0.442, 16.015, z));
  }
  for (const x of [-72.035]) {
    p.add('runwaySteel', box(0.08, 0.106, 4.94, 0.011).translate(x, 15.961, -30));
    for (let i = 0; i < 13; i++) p.add('railSteel', rod(0.019, 0.012, 6).translate(x, 16.014, -32.29 + i * 0.379));
  }
  // Park the blade against the outer return, away from the spout.
  p.add(
    'hullBlack',
    tube(
      [
        [-69.1, 19.67, -27.96],
        [-69.13, 18.28, -27.83],
        [-69.13, 17.66, -28.04],
      ],
      0.021,
      6,
    ),
  );
  p.add('rubber', box(0.044, 1.42, 0.038).rotateX(-0.14).translate(-69.111, 17.66, -28.04));
  const chair = new Part();
  chair.add('hullBlack', rod(0.345, 0.086, 16));
  chair.add('galvDark', rod(0.115, 0.41, 12).translate(0, 0.072, 0));
  chair.add('steel', box(0.63, 0.096, 0.66, 0.037).translate(0, 0.448, 0));
  for (const side of [-1, 1]) {
    chair.add('leatherDark', box(0.688, 0.163, 0.333, 0.061).translate(0, 0.561, side * 0.165), { wear: 1.8 });
    chair.add(
      'leather',
      box(0.14, 0.65, 0.12, 0.051)
        .rotateZ(0.13)
        .translate(-0.327, 0.893, side * 0.3),
      { shade: 0.6 },
    );
    chair.add(
      'hullBlack',
      rod(0.074, 0.088, 12)
        .rotateX((side * Math.PI) / 2)
        .translate(-0.23, 0.548, side * 0.31),
    );
    const z = side * 0.52;
    chair.add('foundryOrange', box(0.73, 0.74, 0.28, 0.036).translate(0.19, 0.378, z), { wear: 1.9, shade: 0.79 });
    chair.add('dispatchSteel', box(0.76, 0.081, 0.309, 0.02).translate(0.19, 0.769, z));
    for (const dx of [-0.14, 0.52])
      for (const dz of [-0.11, 0.11]) chair.add('railSteel', rod(0.013, 0.015, 6).translate(dx, 0.808, z + dz));
    for (let i = 0; i < 4; i++) chair.add('rubber', rod(0.106 - i * 0.014, 0.03, 14).translate(0.293, 0.805 + i * 0.027, z));
    chair.add(
      'railSteel',
      tube(
        [
          [0.293, 0.888, z],
          [0.293 + side * 0.042, 1.055, z],
        ],
        0.022,
        8,
      ),
    );
    chair.add(
      'black',
      turn(
        [
          [0, 0],
          [0.041, 0],
          [0.036, 0.09],
          [0.052, 0.144],
          [0.044, 0.164],
          [0, 0.17],
        ],
        14,
      )
        .rotateZ(-side * 0.14)
        .translate(0.293 + side * 0.039, 1.02, z),
    );
    const gauge = side > 0 ? 0.153 : 0.121;
    chair.add('steelDark', box(0.11, 0.41, 0.077).translate(0.53, 0.991, z));
    for (const [r, x] of [
      [gauge, 0.553],
      [gauge * 0.93, 0.479],
    ])
      chair.add(
        r === gauge ? 'black' : 'railSteel',
        rod(r, 0.082, 20)
          .rotateZ(Math.PI / 2)
          .translate(x, 1.224, z),
      );
    chair.decal(
      {
        kind: 'dial',
        dark: side > 0,
        unit: side > 0 ? 't' : 'bar',
        max: side > 0 ? 60 : 16,
        at: side > 0 ? 0.72 : 0.34,
        w: gauge * 1.71,
      },
      0.392,
      1.224,
      z,
      -Math.PI / 2,
    );
  }
  const back = new Part();
  const outline: V2[] = [
    [-0.21, -0.31],
    [-0.27, -0.22],
    [-0.306, 0.17],
    [-0.282, 0.258],
    [-0.205, 0.318],
    [0.205, 0.318],
    [0.282, 0.258],
    [0.306, 0.17],
    [0.27, -0.22],
    [0.21, -0.31],
  ];
  back.add('dispatchSteel', plate(outline, 0.046, { c: 0.012 }).rotateY(-Math.PI / 2), { wear: 1.95, shade: 0.76 });
  back.add(
    'railSteel',
    tube(
      [...outline, outline[0]].map(([z, y]) => [-0.023, y, z]),
      0.014,
      8,
    ),
    { wear: 1.8 },
  );
  back.add(
    'hullBlack',
    plate(
      outline.map(([z, y]) => [0.73 * z, 0.76 * y]),
      0.027,
    )
      .rotateY(-Math.PI / 2)
      .translate(-0.026, 0, 0),
  );
  for (const side of [-1, 1]) {
    const z = 0.227 * side;
    back.add(
      'galvDark',
      box(0.046, 0.58, 0.046, 0.012)
        .rotateX(0.083 * side)
        .translate(-0.037, -0.061, z),
    );
    for (const y of [-0.207, 0.142, 0.197])
      back.add(
        'railSteel',
        rod(0.016, 0.02, 6)
          .rotateZ(Math.PI / 2)
          .translate(-0.063, y, z + y * 0.083 * side),
      );
    for (const y of [-0.19, 0.013, 0.221])
      back.add('dispatchHide', box(0.158, 0.192, 0.268, 0.044).translate(0.092, y, side * 0.14), { wear: 1.83 });
  }
  for (let i = 0; i < 5; i++)
    back.add('dispatchSteel', box(0.03, 0.023, 0.27 - 0.012 * i, 0.008).translate(-0.044, 0.026 - i * 0.046, 0), { wear: 1.8 });
  back.add(
    'railSteel',
    tube(
      [
        [-0.049, 0.169, -0.24],
        [-0.122, 0.182, -0.223],
        [-0.143, 0.19, -0.186],
        [-0.143, 0.19, 0.186],
        [-0.122, 0.182, 0.223],
        [-0.049, 0.169, 0.24],
      ],
      0.016,
      10,
    ),
  );
  back.add(
    'rubber',
    rod(0.023, 0.21, 12)
      .rotateX(Math.PI / 2)
      .translate(-0.143, 0.19, 0),
  );
  // Webbing folds over the grab rail, through a steel adjuster.
  back.add('leather', box(0.017, 0.356, 0.051, 0.006).rotateZ(-0.084).translate(-0.153, 0.026, 0.144), { wear: 1.9 });
  back.add('leatherDark', box(0.016, 0.23, 0.05, 0.004).translate(-0.118, 0.085, 0.144));
  back.add('leather', box(0.058, 0.021, 0.052, 0.008).translate(-0.14, 0.207, 0.144));
  for (const y of [-0.071, -0.022]) back.add('railSteel', box(0.031, 0.01, 0.077, 0.003).translate(-0.162, y, 0.144));
  for (const z of [0.11, 0.178]) back.add('railSteel', box(0.028, 0.051, 0.009, 0.003).translate(-0.162, -0.046, z));
  chair.merge(back, -0.434, 0.9, 0, 0, 0, 0.13);
  for (let j = 0; j < 4; j++)
    chair.add(
      'leatherDark',
      box(0.066, 0.111, 0.514, 0.029)
        .rotateZ(0.13)
        .translate(-0.22 - j * 0.017, 0.743 + j * 0.129, 0),
    );
  chair.add('rubberGrey', box(0.11, 0.018, 0.29, 0.005).rotateY(0.26).translate(0.112, 0.644, 0.153));
  // Vacuum flask and a single gauntlet left on the armrests.
  for (const [y, r, h] of [
    [0.811, 0.068, 0.24],
    [1.049, 0.052, 0.022],
    [1.069, 0.061, 0.063],
  ])
    chair.add('railSteel', rod(r, h, 14).translate(-0.071, y, -0.52));
  chair.add('leather', box(0.129, 0.052, 0.12, 0.024).translate(-0.067, 0.835, 0.514));
  for (let i = 0; i < 5; i++)
    chair.add(
      'leatherDark',
      tube(
        [
          [-0.055, 0.844, 0.46 + 0.027 * i],
          [0.038, 0.851, 0.46 + 0.029 * i],
          [0.082 - 0.014 * Math.abs(i - 2), 0.824, 0.46 + 0.03 * i],
        ],
        0.014,
        6,
      ),
    );
  p.merge(chair, -70.31, 16, -28.51);
  for (const z of [-32.34, -27.66]) {
    p.add('hullBlack', box(1.07, 0.274, 0.17, 0.042).translate(-72.02, 19.48, z));
    p.lens(box(0.94, 0.167, 0.19, 0.037).translate(-72.02, 19.48, z), 0xff8514, 2.3);
    p.wash(0xff9032, 0.41, 2.62, 1.56, -72.02, 19.48, z + (z < -30 ? -0.21 : 0.21), z < -30 ? Math.PI : 0);
  }
}

export function switchPlate(p: Part, x: number, y: number, z: number) {
  p.add('runwaySteel', box(0.56, 0.089, 0.62, 0.022).translate(x, y - 0.044, z), { wear: 1.92 });
  p.add('galvDark', box(0.19, 0.021, 0.373, 0.008).translate(x - 0.121, y + 0.007, z));
  for (const a of [-1, 1])
    for (const c of [-1, 1]) p.add('railSteel', rod(0.022, 0.018, 6).translate(x + a * 0.227, y - 0.003, z + c * 0.254));
  for (const u of [-0.203, -0.038]) p.add('black', box(0.021, 0.018, 0.27, 0).translate(x + u, y + 0.019, z));
  for (let i = 0; i < 6; i++) p.add('dispatchSteel', box(0.012, 0.015, 0.226, 0).translate(x - 0.183 + i * 0.024, y + 0.02, z));
}
