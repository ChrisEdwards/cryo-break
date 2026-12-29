import { coat } from './heat-coat';
import { bounceVolume } from '../../render/materials/bounce-volume';
import { steelDeck } from './deck-steel';
import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { deck } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { foundryLamp } from '../kit/foundry-fittings';
import { station } from './dispatch-desk';
import { shade, model, shift, kitBench, visor } from './dispatch-shift';
import { control, windowEdge } from './layout';
import { lining, paddedRoof } from './lining';
const { PI } = Math;

function seat(id: number) {
  const p = new Part();
  for (let i = 0; i < 5; i++) {
    const a = (2 * i * PI) / 5;
    p.add('cutSteel', box(0.065, 0.047, 0.37).translate(0, 0.092, 0.16).rotateY(a));
    p.add(
      'rubber',
      rod(0.05, 0.07, 10)
        .rotateZ(PI / 2)
        .translate(0.035, 0.05, 0.3)
        .rotateY(a),
    );
  }
  p.add('steel', rod(0.057, 0.35).translate(0, 0.094, 0));
  p.add('hullBlack', box(0.54, 0.085, 0.51, 0.036).translate(0, 0.43, 0));
  p.add('leather', box(0.56, 0.125, 0.52, 0.055).translate(0, 0.525, 0));
  p.add('steel', box(0.34, 0.78, 0.074, 0.025).rotateX(0.13).translate(0, 0.84, 0.31));
  for (let j = 0; j < 3; j++)
    p.add(
      id === 1 ? 'creamPad' : id === 4 ? 'leatherDark' : 'rubberGrey',
      box(0.51, 0.232, 0.14, 0.058)
        .rotateX(0.13)
        .translate(0, 0.69 + 0.235 * j, 0.202 + 0.03 * j),
    );
  for (const s of [-0.287, 0.287]) {
    p.add(
      'steel',
      tube(
        [
          [s, 0.44, -0.15],
          [s, 0.73, -0.18],
          [s, 0.755, 0.18],
          [s, 0.53, 0.21],
        ],
        0.018,
        8,
      ),
    );
    p.add('leather', box(0.072, 0.06, 0.38, 0.025).translate(s, 0.77, 0.012));
  }
  return p;
}
function planningTable(b: LevelBuilder) {
  const p = new Part();
  p.add('hullBlack', box(2.92, 0.78, 2.92, 0.12).translate(0, 0.39, 0));
  p.add('warmGreyDark', box(2.99, 0.13, 2.99, 0.061).translate(0, 0.74, 0));
  for (let i = 0; i < 4; i++) {
    const side = new Part();
    for (const x of [-0.92, 0, 0.92]) {
      side.add('warmGrey', box(0.9, 0.49, 0.052, 0.015).translate(x, 0.385, 1.46), { wear: 0.71 });
      side.add('steel', box(0.29, 0.05, 0.066).translate(x, 0.488, 1.5));
    }
    for (const x of [-1.31, -0.5, 0.49, 1.31]) {
      side.add(
        'black',
        rod(0.017, 0.021, 6)
          .rotateX(PI / 2)
          .translate(x, 0.891, 1.488),
      );
      side.decal({ kind: 'drip', w: 0.12, h: 0.54, seed: i, strength: 0.55 }, x, 0.34, 1.488);
    }
    side.decal({ kind: 'scuff', w: 1.42, h: 0.32, seed: i, strength: 0.72 }, 0.22, 0.312, 1.489);
    side.add('cutSteel', box(2.96, 0.19, 0.06, 0.017).translate(0, 0.889, 1.465));
    side.add('rubber', box(2.95, 0.024, 0.078).translate(0, 0.985, 1.461));
    p.merge(side, 0, 0, 0, (i * PI) / 2);
  }
  model(p);
  p.place(b, [-11.5, 2, -3.5], 0, { shadow: false });
}
export function controlRoom(b: LevelBuilder, gaps: Opening[]) {
  lining(b, 'control', control, 2, 5.6, gaps, 'clean', 0.79);

  const services = new Part();
  for (const z of [-3.5, 2.72]) {
    for (const [j, x] of [-0.15, 0, 0.15].entries())
      services.add(
        j === 1 ? 'black' : 'steel',
        rod(j === 1 ? 0.045 : 0.059, 20, 10)
          .rotateZ(PI / 2)
          .translate(0.8, 5.245, z + x),
      );
    for (let i = 0; i < 12; i++) {
      const x = -0.2 - i * 1.69;
      services.add('railSteel', box(0.076, 0.051, 0.561).translate(x, 5.158, z));
      for (const a of [-0.25, 0.25]) services.add('steel', rod(0.016, 0.374, 6).translate(x, 5.157, z + a));
    }
    for (const x of [-19.18, 0.8]) services.add('steelDark', box(0.32, 0.37, 0.69, 0.037).translate(x, 5.324, z));
  }
  services.place(b, [0, 0, 0], 0, { shadow: false });
  paddedRoof(b, control, 5.6);
  deck(
    b,
    steelDeck(b, {
      name: 'dispatch-floor',
      wet: { film: 0.48, rough: 0.45 },
      finish(m) {
        // Cool return from the sill, strongest beside the desks.
        bounceVolume({
          min: [-32, 1, -24],
          max: [7, 4, 9],
          cell: 1.2,
          color: 0xc7dafa,
          strength: { value: 1 },
          sample(x, _y, z) {
            const distance = Math.hypot(x + 52, ((z + 30) * 37) / 33) - 37;
            return { light: 6 * Math.exp(-Math.max(0, distance) / 14), from: [-0.56, 0.66, -0.47] };
          },
        }).apply(m);
        const apply = m.onBeforeCompile;
        m.onBeforeCompile = function (shader, renderer) {
          apply.call(this, shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            vec2 edgeTable=max(abs(vDeckW.xz+vec2(11.5,3.5))-vec2(1.44),vec2(0.));
            float belowDesk=length((vDeckW.xz+vec2(52.,30.))*vec2(1.,37./33.))-37.;
            float contactTable=exp(-5.*length(edgeTable));
            float contactDesk=1.-smoothstep(.82,1.74,belowDesk);
            outgoingLight*=1.-.76*max(contactTable,contactDesk);
            #include <opaque_fragment>`,
          );
        };
        m.customProgramCacheKey = () => 'dispatch contact';
      },
      outline: control,
      levels: [2],
      zones: [{ shape: { band: [0, 0.55] }, finish: 'drain', why: 'Cable access under the instrument bank' }],
      traffic: [
        {
          path: [
            [1, -9],
            [-4, -4],
            [-10, 3],
            [-10, 8],
          ],
          width: 2,
          weight: 0.85,
        },
      ],
    }),
    control,
    2,
  );
  planningTable(b);
  const tracks = new Part();
  for (const [i, x, z, a] of [
    [0, -8.5, -4.32, 0.12],
    [1, -9, -2, 0.46],
    [2, -13, -0.6, 0.54],
    [1, -15, -4.1, 1.19],
    [0, -4.12, -6.3, 0.63],
    [2, -9.67, 4.92, -0.25],
  ])
    tracks.decal({ kind: 'scuff', w: 2.34, h: 1.07, seed: i, strength: 0.83, color: 0xd8c9b1 }, x, 2.004, z, a, -PI / 2);
  tracks.place(b, [0, 0, 0]);
  for (const r of runs(control, { openings: gaps })) {
    const p = new Part(),
      w = r.length;
    if (r.edge < windowEdge.length - 1) {
      p.add('warmGrey', box(w + 0.028, 0.61, 0.13).translate(w / 2, 2.32, 0.14));
      if (r.edge === 0 || r.edge === 10) p.decal({ kind: 'frost', w: 0.53, h: 0.61, seed: 3 }, r.edge === 0 ? w - 0.28 : 0.28, 3, -0.063);
      if (r.edge !== 5) {
        const rotation = new Quaternion().setFromRotationMatrix(r.matrix);
        const solid = (y: number, z: number, h: number, d: number) =>
          b.physics.addStaticBox(new Vector3(...r.at(w / 2, y, z)), new Vector3(w / 2 - 0.025, h / 2, d / 2), rotation);
        if ([1, 3, 7, 10].includes(r.edge)) p.merge(shade(), w / 2, 4.712, 1.31);
        for (const z of [0.344, 0.471, 0.591])
          p.add(
            'railSteel',
            rod(0.048, w + 0.015, 10)
              .rotateZ(PI / 2)
              .translate(w, 5.19, z),
          );
        p.add('steelDark', box(0.075, 0.43, 0.55).translate(0.06, 5.3, 0.469));
        solid(2.47, 0.63, 0.94, 0.89);
        solid(3.14, 0.5, 0.4, 0.22);
        p.merge(station(w - 0.05, r.edge), w / 2, 2, 0);
        if ([1, 4, 8].includes(r.edge)) p.merge(seat(r.edge), w / 2, 2, 1.56, r.edge * 0.21 - 0.77);
        if (r.edge === 3) p.merge(seat(r.edge), w / 2 + 0.28, 2.34, 1.79, -0.34, 0, PI / 2);
      }
    } else if (r.edge === 13) {
      p.merge(shift(), 0, 2, 0);
      p.merge(kitBench(3.08), 0.26, 2, 0);
      for (const x of [1.25, 3.16]) {
        p.add(
          'railSteel',
          tube(
            [
              [x, 4.1, 0.15],
              [x, 4.1, 0.38],
              [x, 4.19, 0.38],
            ],
            0.014,
            7,
          ),
        );
        p.merge(visor(), x, 3.88, 0.43, x * 0.28 - 0.61);
      }
      p.merge(shade(), 6.79, 4.712, 1.24);

      p.add('railSteel', box(3.4, 0.085, 0.08).translate(2, 4.09, 0.15));
      for (const [id, x] of [0.72, 1.72, 2.66].entries()) {
        p.add(
          'steel',
          tube(
            [
              [x, 4.09, 0.15],
              [x, 4.09, 0.4],
              [x, 4.18, 0.42],
            ],
            0.018,
          ),
        );
        p.merge(coat(id), x, 4.06, 0.37, id === 1 ? -0.27 : 0.08);
      }
      p.lamp(2.8, 4.57, 1.55, 0xffefd9, 10, 6);
      p.merge(foundryLamp(), 0.56, 4.49, 0.2);
      p.lamp(0.72, 4.19, 1.54, 0xffc28a, 11, 8);
    } else if (!r.gaps.length) {
      if (r.edge === 21) {
        p.add('steel', box(w - 0.36, 0.084, 0.08).translate(w / 2, 4.17, 0.179));
        for (const [i, x] of [0.48, 0.98, 1.54, 2.14, 2.89].entries()) {
          p.add(
            'railSteel',
            tube(
              [
                [x, 4.17, 0.17],
                [x, 4.17, 0.415],
                [x, 4.24, 0.429],
              ],
              0.016,
              7,
            ),
          );
          if (i === 0 || i === 2) p.merge(visor(), x, 3.95, 0.452, i * 0.26 - 0.22);
          else p.merge(coat(i + 3), x, 4.146, 0.387, 0.28 - i * 0.09);
        }
        p.merge(kitBench(2.84), 0.37, 2, 0);
        p.merge(foundryLamp(), 1.14, 4.87, 0.17);
        p.lamp(1.14, 4.5, 1.476, 0xffdfad, 13, 6);
      }
      for (let i = 0; i < w; i += 3.6) p.add('hullBlack', box(0.155, 3.53, 0.18).translate(i, 3.76, 0.083));
    }
    p.place(b, r.matrix, 0, { shadow: false });
  }
  shade().place(b, [-11.5, 4.712, -3.5]);
  for (const [x, z] of [
    [-5, 1],
    [-17, -11],
    [-24, -3],
    [-7, -10],
    [-18, 4],
    [0.8, -3],
  ]) {
    const p = new Part();
    p.add('steel', rod(0.26, 0.19, 24));
    p.lens(rod(0.194, 0.017, 20).translate(0, -0.011, 0), 0xffedcf, 1.65);
    p.place(b, [x, 5.338, z]);
    b.lamp([x, 4.91, z], 0xffe8d1, 11, 10);
  }
  b.lamp([-21.75, 4.68, -12.7], 0xe2edff, 36, 16);
}
