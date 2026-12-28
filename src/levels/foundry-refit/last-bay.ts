import { glint } from '../kit/glints';
import { terminal, screenYaw, wingRack, clearance } from './inspection-layout';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn, plate } from '../kit/shape';
import { deck, floorPlan } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { backing, shadowShell } from '../kit/casting';
import { last } from './layout';
const { PI } = Math;

function solar(w: number, d: number) {
  const p = new Part();
  p.add('aluminium', box(w, 0.075, d, 0.015));
  for (let j = 0; j < 12; j++)
    for (let k = 0; k < 4; k++)
      p.add('ink', box(w / 12 - 0.012, 0.016, d / 4 - 0.011, 0.002).translate((w * (j - 5.5)) / 12, 0.043, (d * (k - 1.5)) / 4), {
        shade: 0.63 + 0.12 * ((k + j) % 3),
      });
  for (const s of [-1, 1]) p.add('gold', box(0.032, 0.082, d).translate((s * w) / 2, 0, 0));
  return p;
}

// The service order, paper and tag are carried by the inspection scene.
export function lastBay(b: LevelBuilder, openings: Opening[]) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'last')!,
    { amb: 1.93, sky: 0xe3ecff, ground: 0xd0c6be, exposure: 1.32, fogDensity: 0 },
  );
  const room = { outline: last, floor: -3, roof: 7, openings };
  backing(b, room);
  shadowShell(b, room);
  deck(
    b,
    floorPlan(b, {
      name: 'service-resin',
      outline: last,
      levels: [-3],
      base: 'epoxy',
      colors: { epoxy: 0xf1eff2 },
      // Use the physical grate below. A deck drain also paints dark tread inside it.
      stain: (x, z) => -0.55 * Math.max(0, Math.min(1, (1.73 - Math.abs(x + 64)) * 3, (1.31 - Math.abs(z + 117)) * 4)),
      flecks: 0.24,
      finish(m) {
        // Integrate the annulus as two broad lobes in the polished resin. At a
        // grazing angle the near and far arcs blend into a single long streak.
        const base = m.onBeforeCompile,
          key = m.customProgramCacheKey();
        m.customProgramCacheKey = () => key + ' inspection ring';
        m.onBeforeCompile = (shader, renderer) => {
          base.call(m, shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            vec3 eye=normalize(cameraPosition-vDeckW);
            vec2 offset=vDeckW.xz+vec2(64.,117.);
            vec2 hit=offset-eye.xz*6.46/max(.035,eye.y);
            vec2 longitudinal=normalize(eye.xz+vec2(.00001));
            float along=dot(hit,longitudinal);
            // A brushed clear coat spreads the ring towards the horizon.
            hit-=longitudinal*min(along,0.)*.56;
            float gap=abs(length(hit)-3.);
            float arc=1.-smoothstep(.1,1.4+1.55/max(.16,eye.y),gap);
            float seam=.7+.3*smoothstep(.04,.3,abs(sin(12.*atan(hit.y,hit.x))));
            outgoingLight+=vec3(.49,.5,.55)*arc*arc*seam*(.75+.25*deckN.z);
            vec2 footprint=abs(mat2(.887,-.462,.462,.887)*offset);
            float shade=1.-smoothstep(.1,.88,length(max(footprint-vec2(.88,.61),vec2(0.))));
            float contact=1.-smoothstep(.04,.24,length(footprint-vec2(1.125,.788)));
            outgoingLight*=1.-.42*shade-.38*contact;
            #include <opaque_fragment>`,
          );
        };
      },
      wet: { film: 0.47, even: 1, rough: 0.235, sky: 0xdde1ee },
    }),
    last,
    -3,
  );
  const p = new Part();
  for (const r of runs(last, { openings })) {
    const q = new Part(),
      w = r.length,
      low = r.gaps[0]?.top ?? -3;
    q.add('rubber', box(w + 0.035, 7 - low, 0.064).translate(w / 2, (low + 7) / 2, -0.116));
    const n = Math.ceil(w / 2.42),
      width = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * width;
      for (const [y0, y1] of [
        [low, 3.85],
        [Math.max(low, 3.85), 7],
      ]) {
        if (y1 <= y0) continue;
        q.add(
          (r.edge + i) % 3 ? 'pearlCool' : 'pearl',
          box(width - 0.035, y1 - y0 - 0.037, 0.127, 0.013).translate(x, (y0 + y1) / 2, -0.015),
        );
        for (const sign of [-1, 1])
          for (const y of [y0 + 0.096, y1 - 0.096])
            q.add(
              'steelDark',
              rod(0.018, 0.012, 8)
                .rotateX(PI / 2)
                .translate(x + sign * (width / 2 - 0.103), y, 0.049),
            );
      }
      if (!r.gaps.length) {
        q.add('rubber', box(width - 0.027, 0.315, 0.113, 0.029).translate(x, -2.683, 0.098));
        q.add('aluminiumDark', box(width - 0.018, 0.106, 0.114).translate(x, -2.941, 0.074));
      }
    }
    q.place(b, r.matrix, 0, { shadow: false });
  }
  p.add(
    'pearl',
    plate(last, 0.06)
      .rotateX(PI / 2)
      .translate(0, 6.97, 0),
  );
  clearance(b);
  // Suspended diffuser with a continuous black baffle between each pair of lenses.
  for (const [r, y, h] of [
    [3.57, 3.56, 0.81],
    [3.45, 4.37, 0.124],
    [0.694, 4.48, 2.51],
  ]) {
    p.add('aluminiumDark', rod(r, h, 80, 0.024).translate(-64, y, -117));
    for (const dy of [0.06, h - 0.06]) p.add('steelDark', rod(r + 0.011, 0.029, 80).translate(-64, y + dy, -117));
  }
  p.add('rubberGrey', rod(2.54, 0.067, 80, 0.014).translate(-64, 3.502, -117));
  const arc = PI / 12;
  for (let j = 0; j < 24; j++) {
    const a = j * arc;
    const segment = (r: number, R: number, y: number, h: number, gap: number) =>
      turn(
        [
          [r, y],
          [R, y],
          [R, y + h],
          [r, y + h],
          [r, y],
        ],
        6,
        { from: a + gap, arc: arc - gap * 2 },
      ).translate(-64, 0, -117);
    p.add('pearlCool', segment(3.56, 3.605, 3.697, 0.55, 0.004));
    p.add('rubber', segment(2.55, 3.44, 3.49, 0.082, 0.0001));
    p.lens(segment(2.782, 3.221, 3.458, 0.044, 0.009), 0xf5f6ff, 0.38);
    const point = (a: number, r: number, y: number): V3 => [-64 + Math.cos(a) * r, y, -117 - Math.sin(a) * r];
    glint(p, point(a + 0.01, 3, 3.45), point(a + arc - 0.01, 3, 3.45), 0xf7f6ff, 5);
    if (j % 4 === 1) p.lamp(...point(a, 3.04, 3.13), 0xfffcf8, 13, 13);
    p.add('steelDark', segment(4.55, 4.676, -2.996, 0.005, 0.002));
    for (let i = 0; i < 11; i++)
      p.add(
        'inkPad',
        turn(
          [
            [4.562, 0],
            [4.664, 0],
            [4.664, 0.003],
            [4.562, 0.003],
            [4.562, 0],
          ],
          1,
          { from: a + ((i + 0.18) * arc) / 11, arc: (arc * 0.41) / 11 },
        ).translate(-64, -2.991, -117),
      );
  }
  for (const [where, yaw, hasScreen] of [
    [terminal, screenYaw, true],
    [[-68.22, -3, -122.5], 0.13, false],
  ] as const) {
    const q = new Part();
    q.add('aluminiumDark', box(1.47, 0.939, 0.694, 0.032).translate(0, 0.649, 0));
    q.add('rubber', box(1.513, 0.051, 0.753, 0.012).translate(0, 1.138, 0));
    for (const x of [-0.615, 0.615])
      for (const z of [-0.24, 0.24]) {
        q.add(
          'rubber',
          rod(0.092, 0.072, 16)
            .rotateZ(PI / 2)
            .translate(x + 0.036, 0.094, z),
        );
        q.add('steel', box(0.092, 0.099, 0.13).translate(x, 0.158, z));
      }
    for (let i = 0; i < 6; i++) {
      const y = 0.279 + i * 0.149;
      q.add('pearlCool', box(1.364, 0.137, 0.04, 0.008).translate(0, y, 0.351));
      q.add('steelDark', box(1.262, 0.041, 0.056, 0.006).translate(0, y + 0.033, 0.39));
      q.add('aluminium', box(1.28, 0.02, 0.058, 0.005).translate(0, y + 0.049, 0.408));
    }
    if (hasScreen) {
      q.add('aluminium', box(0.973, 0.68, 0.127, 0.033).translate(-0.82, 1.87, 0));
      q.add('rubber', box(0.927, 0.634, 0.025, 0.012).translate(-0.82, 1.87, 0.063));
      for (const [x, y] of [
        [0, 1.2],
        [0, 1.454],
        [-0.367, 1.82],
      ])
        q.add(
          'steelDark',
          rod(0.076, 0.198, 16)
            .rotateX(PI / 2)
            .translate(x, y, -0.099),
        );
      for (const z of [-0.049, 0.049])
        q.add(
          'aluminium',
          tube(
            [
              [0, 1.149, z],
              [0, 1.478, z],
              [-0.368, 1.836, z],
            ],
            0.034,
          ),
        );
      wireLead(q);
    }
    p.merge(q, ...where, yaw);
  }
  const rack = new Part();
  rack.merge(solar(2.556, 1.253), 0, 1.476, 0, 0, 1.22);
  for (const x of [-1.003, 1.003]) {
    rack.add('steelDark', box(0.084, 0.075, 0.898).translate(x, 0.212, 0));
    for (const z of [-0.33, 0.33]) {
      rack.add(
        'rubber',
        rod(0.093, 0.083)
          .rotateZ(PI / 2)
          .translate(x + 0.042, 0.094, z),
      );
      rack.add(
        'aluminium',
        tube(
          [
            [x, 0.193, z],
            [x, 1.303, -0.078],
          ],
          0.041,
        ),
      );
    }
  }
  rack.add('steel', box(2.082, 0.069, 0.081).translate(0, 0.225, 0));
  p.merge(rack, ...wingRack, -0.18);
  // Inspection lights on the tool chest and wing stand rake the harness from opposite sides.
  for (const [x, z, target] of [
    [-59.83, -115.46, -1],
    [-68.22, -122.5, 1],
  ]) {
    p.add('steelDark', rod(0.034, 0.84).translate(x, -1.86, z));
    p.add('aluminium', box(0.53, 0.175, 0.162, 0.026).translate(x, -1.037, z));
    p.lens(box(0.465, 0.109, 0.014).translate(x, -1.041, z + 0.085), 0xfffbf4, 0.48);
    p.lamp(x + target * 0.22, -1.055, z + 0.19, 0xfff3dd, 6, 6);
  }
  p.place(b, [0, 0, 0]);
}
function wireLead(q: Part) {
  q.add(
    'rubber',
    tube(
      [
        [-0.641, 1.777, -0.071],
        [-0.558, 1.477, -0.176],
        [-0.208, 1.322, -0.176],
        [0, 1.373, -0.108],
        [0.15, 1.168, -0.113],
      ],
      0.014,
    ),
  );
}
