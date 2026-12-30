import type { LevelBuilder } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { bridge, railHead } from './layout';

import { ringBar, rect } from '../kit/round';

// Use the casting hall's existing steel batch. All dimensions on the
// flange are in metres, including the bolt pattern laid out below.
export function bridgeFinish(m: import('three').MeshStandardMaterial) {
  const prepare = m.onBeforeCompile,
    key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + '-bridge';
  m.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      'if (chip > 0.5) {',
      `
      float track=abs(abs(W.z+30.)-1.62);
      if(chip>.5 && up>.55 && abs(W.y-23.105)<.018 && track<.32 && abs(W.x+52.)<32.01){
        vec4 grain=texture2D(uRingMacro,pl*3.8);
        vec4 flake=texture2D(uRingMacro,pl*1.23+.14);
        float edge=.318-track;
        float bolt=length(vec2(mod(mod(W.x+84.,3.2)-.28+.265,.53)-.265,track-.234));
        float damage=1.-smoothstep(.008,.098,min(edge, min(bolt,abs(track-.045))));
        float flaked=.48*flake.r+.29*grain.g+.23*M2.b+.18*(M1.r-.5);
        float gritFine=texture2D(uRingMacro,pl*9.3).g;
        float sheltered=1.-smoothstep(.30,.47,M1.b*.6+M2.g*.4);
        float loss=flaked+damage*.106+.19*(grain.r-.5)+.34*(gritFine-.5)-.16*sheltered;
        float bareSteel=smoothstep(.618,.648,loss);
        float undercoat=smoothstep(.605,.624,loss)*smoothstep(.43,.63,grain.b);
        albedo=mix(albedo,vec3(.135,.052,.022),undercoat);
        albedo=mix(albedo,vec3(.18,.19,.204)*(.52+grain.b),bareSteel);
        float grease=1.-smoothstep(.009,.035,track+.041*(grain.b-.5)+.017*(M2.r-.5));
        grease*=smoothstep(.16,.51,flake.g)*(1.-.68*sheltered);
        albedo=mix(albedo,vec3(.078,.067,.059)*(.23+flake.a+grain.g),grease);
        rough=mix(rough,.39,bareSteel);
        rough=mix(rough,.22+.19*grain.a,grease);
        metal=mix(metal,.61,max(bareSteel,grease));
        float rime=(1.-smoothstep(.0,.057,edge+.09*(gritFine-.56)))*smoothstep(.414,.61,flake.b*.51+M2.g*.49);
        albedo=mix(albedo,vec3(.59,.66,.71),rime);
        rough=mix(rough,.81,rime);
        metal*=1.-rime;
      } else if (chip > 0.5) {
    `,
    );
  };
  return m;
}

export function castingCrane(b: LevelBuilder) {
  const frame = new Part(),
    detail = new Part();
  for (const [a, c, lo, hi, paint] of [
    [31.945, 32.055, 18.44, 18.56, 'rustChip'],
    [31.92, 32.08, 18.51, 18.58, 'hullBlack'],
    [31.929, 32.071, 18.568, 18.6, 'railSteel'],
  ] as const)
    frame.add(paint, ringBar(rect(a, c, lo, hi), 0, 360, { step: 1.5, bevel: 0.008 }).translate(-52, 0, -30), {
      wet: 0.18,
    });
  for (let t = 7.5; t < 360; t += 15) {
    const [x, , z] = railHead(t),
      a = (t * Math.PI) / 180;
    const reach = 1 / Math.hypot(Math.cos(a) / 37, Math.sin(a) / 33) - 32;
    frame.add(
      'steel',
      box(reach + 0.4, 0.54, 0.35, 0)
        .translate(reach / 2, 17.83, 0)
        .rotateY(-a)
        .translate(x, 0, z),
    );
  }
  // Panel points include the hoist feet, flood hangers and the four cab rods.
  const nodes = [
    -84, -81, -78, -76.6, -73.8, -71, -70.2, -67, -65, -62.66, -60.88, -58.15, -55.12, -53.36, -51, -49, -46, -43, -40,
    -37.35, -34.65, -32, -29, -26, -23, -20,
  ];
  const bottom = (x: number) => 21.09 - 0.93 * Math.min(1, (32 - Math.abs(x + 52)) / 22);
  for (const side of [-1, 1]) {
    const z = -30 + side * 1.62;
    // Drop the chord to bed height across the hoist and both approaches to the bypass.
    const high = (x: number) => (x >= -65 && x <= -51 ? 23 : 23 + 1.47 * Math.min(1, (32 - Math.abs(x + 52)) / 10));
    for (const [i, x] of nodes.entries()) {
      const lo = bottom(x),
        hi = high(x);
      const web = (
        a: number,
        h: number,
        c: number,
        k: number,
        w: number,
        d: number,
        dz = 0,
        paint: 'foundryOrange' | 'steel' = 'foundryOrange',
      ) =>
        frame.add(
          paint,
          box(Math.hypot(c - a, k - h), w, d, 0)
            .rotateZ(Math.atan2(k - h, c - a))
            .translate((a + c) / 2, (h + k) / 2, z + dz),
        );
      const angles = (a: number, h: number, c: number, k: number) => {
        for (const face of [-1, 1]) {
          web(a, h, c, k, 0.17, 0.038, face * 0.126);
          web(a, h + 0.062, c, k + 0.062, 0.046, 0.108, face * 0.181, 'steel');
        }
      };
      angles(x, lo, x, hi);
      for (const y of [lo, hi]) {
        web(x - 0.33, y, x + 0.33, y, 0.44, 0.056, side * 0.256);
        for (const dx of [-0.21, 0, 0.21])
          for (const dy of [-0.125, 0.125])
            detail.add(
              'steelDark',
              rod(0.032, 0.044, 6)
                .rotateX((side * Math.PI) / 2)
                .translate(x + dx, y + dy, z + side * 0.282),
            );
      }
      if (!i) continue;
      const a = nodes[i - 1],
        width = x - a,
        mid = (x + a) / 2;
      for (const level of [bottom, high]) {
        const h = level(a),
          k = level(x);
        web(a, h, x, k, 0.195, 0.12, 0, 'steel');
        for (const sign of [-1, 1]) {
          web(a, h + sign * 0.127, x, k + sign * 0.127, 0.052, 0.6);
          web(a, h, x, k, 0.18, 0.035, sign * 0.2);
        }
      }
      if (i === 1 || i === nodes.length - 1) {
        web(a, 22.04, x, 22.04, 1.94, 0.35);
        for (const dx of [-0.65, 0, 0.65]) web(mid + dx, 21.09, mid + dx, 23, 0.12, 0.55);
      } else if (x <= -52) angles(a, high(a), x, lo);
      else angles(a, bottom(a), x, hi);
      // Keep the two passages out to the winch bay clear above deck.
      b.physics_box([mid, 22.04, z], [width / 2, 1.04, 0.29]);
      if (Math.min(hi, high(a)) > 23.25)
        b.physics_box([mid, (hi + high(a) + 46) / 4, z], [width / 2, (hi + high(a) - 46) / 4, 0.21]);
      if (side < 0 && (x <= -76.6 || (a >= -73.8 && x <= -23))) {
        frame.add('steel', box(0.155, 0.21, 3.25, 0).translate(x, 22.91, -30));
        frame.add('steelDark', box(0.16, 0.148, 3.25, 0).translate(x, lo, -30));
        for (const sign of [-1, 1]) {
          frame.add(
            'steel',
            tube(
              [
                [x, lo, -30 + sign * 1.6],
                [x, 22.91, -30 - sign * 1.6],
              ],
              0.055,
              5,
            ),
          );
        }
        if (x < -63 || a > -53)
          frame.add(
            'steelDark',
            tube(
              [
                [a, bottom(a), -30 + 1.55 * (i % 2 ? 1 : -1)],
                [x, lo, -30 - 1.55 * (i % 2 ? 1 : -1)],
              ],
              0.068,
              5,
            ),
          );
      }
    }
  }
  for (const [x, y, z] of bridge) {
    const end = new Part();
    // Origin at the rail head, +x outboard. The equaliser cheeks straddle
    // each tyre. Only the axle passes through both the wheel and its carrier.
    end.add('foundryOrange', box(0.58, 0.93, 6.32, 0.025).translate(-0.06, 1.87, 0));
    for (const h of [1.42, 2.355]) end.add('steel', box(0.87, 0.106, 6.42, 0.01).translate(-0.06, h, 0));
    for (const side of [-1, 1]) {
      const centre = side * 1.66;
      for (const dz of [-0.36, 0.36])
        end.add('foundryOrange', box(0.81, 0.91, 0.083, 0).translate(-0.06, 1.87, centre + dz));
      end.add('steelDark', box(0.45, 0.42, 0.55, 0.045).translate(-0.04, 1.24, centre));
      end.add(
        'railSteel',
        rod(0.148, 0.97, 16)
          .rotateZ(-Math.PI / 2)
          .translate(-0.53, 1.09, centre),
      );
      for (const face of [-1, 1]) {
        const radial = -0.05 + face * 0.299;
        end.add('foundryOrange', box(0.092, 0.27, 2.08, 0.04).translate(radial, 0.9, centre));
        end.add('steel', box(0.112, 0.38, 0.54, 0.05).translate(radial, 1.065, centre));
        end.add(
          'hullBlack',
          rod(0.19, 0.07, 16)
            .rotateZ(-Math.PI / 2)
            .translate(radial - 0.035 + face * 0.081, 1.09, centre),
        );
        for (const offset of [-0.7, 0.7])
          end.add('foundryOrange', box(0.092, 0.44, 0.31, 0.02).translate(radial, 0.67, centre + offset));
      }
      for (const dz of [centre - 0.7, centre + 0.7]) {
        const wheel = new Part();
        wheel.add(
          'dispatchSteel',
          turn(
            [
              [0, -0.085],
              [0.34, -0.085],
              [0.36, -0.134],
              [0.51, -0.134],
              [0.51, -0.1],
              [0.45, -0.1],
              [0.45, 0.1],
              [0.51, 0.1],
              [0.51, 0.134],
              [0.36, 0.134],
              [0.34, 0.085],
              [0, 0.085],
            ],
            32,
          ).rotateZ(-Math.PI / 2),
        );
        wheel.add(
          'railSteel',
          rod(0.095, 0.98, 16)
            .rotateZ(-Math.PI / 2)
            .translate(-0.49, 0, 0),
        );
        for (const face of [-1, 1]) {
          wheel.add(
            'railSteel',
            rod(0.17, 0.13, 16)
              .rotateZ((-face * Math.PI) / 2)
              .translate(face * 0.081, 0, 0),
          );
          wheel.add('steelDark', box(0.147, 0.35, 0.41, 0.04).translate(face * 0.31, 0, 0));
          wheel.add(
            'galvDark',
            rod(0.133, 0.085, 16)
              .rotateZ((-face * Math.PI) / 2)
              .translate(face * 0.378, 0, 0),
          );
          for (const dy of [-0.119, 0.119])
            for (const du of [-0.148, 0.148])
              wheel.add(
                'railSteel',
                rod(0.027, 0.045, 6)
                  .rotateZ((-face * Math.PI) / 2)
                  .translate(face * 0.38, dy, du),
              );
        }
        const angle = Math.asin(dz / 32);
        end.merge(wheel, 32 * (Math.cos(angle) - 1), 0.45, dz, -angle);
      }
      end.add('steel', box(0.11, 1.36, 0.1, 0).translate(-0.15, 0.71, side * 3.04));
      end.add('hullBlack', box(0.31, 0.14, 0.081, 0).translate(-0.15, 0.1, side * 3.04));
      end.add(
        'rubber',
        rod(0.23, 0.29, 12)
          .rotateX((side * Math.PI) / 2)
          .translate(-0.08, 1.91, side * 3.15),
      );
    }
    // The outboard gearbox drops to the axle. Motor, brake and coupling lie along the truck.
    end.add('steel', box(0.36, 0.8, 0.56, 0.08).translate(0.54, 0.71, 0.96));
    for (const [start, length, radius, paint] of [
      [-1.6, 2.4, 0.07, 'railSteel'],
      [-1.55, 1.06, 0.27, 'galvDark'],
      [-0.38, 0.11, 0.29, 'railSteel'],
      [0.29, 0.24, 0.14, 'hullBlack'],
    ] as const)
      end.add(
        paint,
        rod(radius, length, 16)
          .rotateX(Math.PI / 2)
          .translate(0.55, 0.96, start),
      );
    end.add('foundryOrange', box(0.32, 0.23, 0.23, 0.03).translate(0.55, 1.21, -0.33));
    end.add('steelDark', box(0.43, 0.29, 0.6, 0).translate(0.49, 1.31, -1.04));
    frame.merge(end, x, y, z, x < -52 ? Math.PI : 0);
    b.physics_box([x, y + 1.91, z], [0.44, 0.49, 3.19]);
    b.physics_box([x, y + 0.67, z], [0.52, 0.66, 3.08]);
  }
  // Double-ended hoist. The east end carries the disc brake and reduction case.
  for (const z of [-31.46, -28.54]) frame.add('hullBlack', box(9.96, 0.28, 0.45, 0.04).translate(-58, 23.25, z));
  for (const x of [-62.66, -60.88, -55.12, -53.36]) {
    frame.add('foundryOrange', box(0.37, 0.23, 3.38, 0.035).translate(x, 23.48, -30), { wear: 1.7 });
    for (const z of [-31.31, -28.69]) detail.add('railSteel', rod(0.092, 0.085, 6).translate(x, 23.58, z));
  }
  const shaft = (x: number, length: number, r: number, paint: Parameters<Part['add']>[0]) =>
    detail.add(
      paint,
      rod(r, length, 28)
        .rotateZ(-Math.PI / 2)
        .translate(x, 24.58, -30),
      { wear: 1.45 },
    );
  shaft(-62.94, 9.88, 0.266, 'railSteel');
  shaft(-60.59, 5.18, 0.874, 'hullBlack');
  for (const x of [-60.66, -55.34]) {
    shaft(x - 0.071, 0.142, 1.058, 'foundryOrange');
    frame.add('steelDark', box(0.45, 1.04, 1.36, 0.105).translate(x + (x < -58 ? -0.32 : 0.32), 24.07, -30));
    shaft(x < -58 ? x - 0.51 : x + 0.12, 0.4, 0.55, 'galvDark');
  }
  for (let i = 0; i < 58; i++) {
    const x = -60.5 + i * 0.0875;
    detail.add(
      i % 6 ? 'steel' : 'runwaySteel',
      tube(
        Array.from({ length: 25 }, (_, j) => [
          x + (0.0875 * j) / 24,
          24.58 + 0.89 * Math.cos((j * Math.PI) / 12),
          -30 + 0.89 * Math.sin((j * Math.PI) / 12),
        ]),
        0.044,
        5,
      ),
      { shade: 0.72 + 0.19 * hash(i) },
    );
  }
  for (const x of [-60.28, -55.73]) {
    detail.add(
      'steelDark',
      tube(
        [
          [x, 24.58, -29.11],
          [x, 22.73, -29.11],
          [x, 21.1, -30],
        ],
        0.049,
        7,
      ),
    );
  }
  shaft(-62.85, 1.59, 0.62, 'foundryOrange');
  for (let i = 0; i < 12; i++) shaft(-62.68 + i * 0.11, 0.036, 0.67, 'steelDark');
  for (const x of [-54.78, -54.53]) shaft(x, 0.106, 0.73, 'railSteel');
  frame.add('foundryOrange', box(0.46, 0.5, 0.39, 0.07).translate(-54.63, 24.47, -29.36), { wear: 1.75 });
  frame.add('foundryOrange', box(1.25, 1.65, 1.87, 0.17).translate(-53.72, 24.41, -30), { wear: 1.85, shade: 0.8 });
  shaft(-53.21, 0.18, 0.61, 'hullBlack');
  shaft(-53.06, 0.047, 0.48, 'galvDark');
  shaft(-53.03, 0.06, 0.21, 'foundryOrange');
  for (let i = 0; i < 10; i++)
    detail.add(
      'cutSteel',
      rod(0.038, 0.058, 6)
        .rotateZ(-Math.PI / 2)
        .translate(-53.026, 24.58 + 0.4 * Math.cos((i * Math.PI) / 5), -30 + 0.4 * Math.sin((i * Math.PI) / 5)),
    );
  for (const x of [-62.65, -60.9, -55.08, -53.31]) {
    detail.add(
      'foundryOrange',
      tube(
        [
          [x, 23.52, -28.51],
          [x, 24.92, -28.51],
          [x, 25.43, -28.95],
        ],
        0.044,
        6,
      ),
    );
  }
  for (const y of [23.92, 24.36, 24.91]) detail.add('galvDark', box(9.41, 0.046, 0.048, 0).translate(-58, y, -28.49));
  detail.place(b, [0, 0, 0], 0, { shadow: false });
  b.physics_box([-58, 24.5, -30], [5, 1.4, 1.75]);
  frame.place(b, [0, 0, 0]);
}
