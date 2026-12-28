import { bounceVolume } from '../../render/materials/bounce-volume';
import { steelDeck } from './deck-steel';
import { MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { deck } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { foundryLamp } from '../kit/foundry-fittings';
import { mug } from '../hydroponics/archive-props';
import { control, windowEdge } from './layout';
import { lining, paddedRoof } from './lining';
const { PI } = Math;

function seat() {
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
      'rubberGrey',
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
function station(w: number, i: number) {
  const p = new Part(),
    panel = new Part();
  p.add('charcoal', box(w, 0.85, 0.66, 0.04).translate(0, 0.45, 0.56));
  p.add('steel', box(w, 0.085, 0.88, 0.018).translate(0, 0.875, 0.62));
  p.add('rubber', box(w, 0.078, 0.072, 0.03).translate(0, 0.91, 1.04));
  for (const s of [-1, 1]) {
    const x = s * w * 0.245;
    p.add((i + s) % 3 ? 'cream' : 'foundryOrange', box(w * 0.475, 0.68, 0.05, 0.016).translate(x, 0.45, 0.904), { wear: 0.84 });
    p.add('hullBlack', box(0.16, 0.034, 0.046).translate(x, 0.73, 0.94));
    panel.add('warmGrey', box(w * 0.486, 0.43, 0.097, 0.022).translate(x, 0, 0), { wear: 0.73 });
    for (let k = -1; k <= 1; k++) {
      const u = x + k * 0.266;
      if (k === 0) {
        panel.add('rubber', box(0.251, 0.197, 0.04).translate(u, 0.049, 0.052));
        panel.add('black', box(0.221, 0.166, 0.014).translate(u, 0.049, 0.077));
      } else {
        panel.add(
          'steel',
          rod(0.111, 0.044, 16)
            .rotateX(PI / 2)
            .translate(u, 0.046, 0.047),
        );
        panel.decal({ kind: 'dial', unit: 'bar', max: 16, at: 0.01, w: 0.18 }, u, 0.046, 0.092);
      }
      for (const d of [-0.052, 0.052]) {
        panel.add(
          'black',
          rod(0.03, 0.03, 8)
            .rotateX(PI / 2)
            .translate(u + d, -0.135, 0.046),
        );
        panel.add(
          'cutSteel',
          rod(0.011, 0.064, 6)
            .rotateX(1.93)
            .translate(u + d, -0.135, 0.075),
        );
      }
    }
    p.add('rubber', box(0.43, 0.019, 0.16).translate(x, 0.925, 0.82));
    for (let k = 0; k < 5; k++)
      p.add(k === 4 ? 'foundryOrange' : 'warmGrey', box(0.062, 0.026, 0.086, 0.006).translate(x - 0.15 + 0.075 * k, 0.945, 0.82));
  }
  panel.add('hullBlack', box(w, 0.064, 0.22).translate(0, 0.226, 0.053));
  if (i % 3 === 1) {
    panel.lens(box(0.64, 0.013, 0.051).translate(0, 0.189, 0.116), 0xffe1ae, 2);
    panel.lamp(0, 0.04, 0.4, 0xffe6c7, 1.35, 2.7);
  }
  p.merge(panel, 0, 1.115, 0.49, 0, -0.37);
  for (const x of [-0.064, 0.064]) {
    p.add(
      'steel',
      tube(
        [
          [x, 0.9, 0.77],
          [x, 1.14, 0.926],
        ],
        0.017,
        9,
      ),
    );
    p.add(
      'rubber',
      rod(0.038, 0.091, 12)
        .rotateZ(PI / 2)
        .translate(x + 0.045, 1.14, 0.926),
    );
  }
  if (i === 2 || i === 8) {
    const cup = new Part();
    mug(cup);
    p.merge(cup, 0.28, 0.92, 0.89);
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
    side.add('cutSteel', box(2.96, 0.19, 0.06, 0.017).translate(0, 0.889, 1.465));
    side.add('rubber', box(2.95, 0.024, 0.078).translate(0, 0.985, 1.461));
    p.merge(side, 0, 0, 0, (i * PI) / 2);
  }
  p.add('foundryOrange', rod(1.14, 0.033, 48).translate(0, 0.806, 0));
  p.add('railSteel', rod(1.07, 0.038, 48).translate(0, 0.844, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    p.add(
      'hullBlack',
      turn(
        [
          [0.085, 0],
          [0.18, 0],
          [0.166, 0.084],
          [0.08, 0.084],
          [0.085, 0],
        ],
        12,
      )
        .translate(0, 0.88, 0.834)
        .rotateY(a),
    );
    p.add('cutSteel', box(0.1, 0.033, 0.57).translate(0, 0.89, 0.42).rotateY(a));
  }
  p.add('steel', rod(0.25, 0.086, 24).translate(0, 0.882, 0));
  p.decal({ kind: 'plate', title: 'INDEX  /  12', lines: ['CASTING WHEEL', 'AEGIS-9'], w: 0.57, h: 0.24 }, 1.28, 0.81, 0, -PI / 2, -PI / 2);
  p.place(b, [-11.5, 2, -3.5]);
  const glass = b.derive(
    'dispatch-glass',
    'glass',
    () => new MeshStandardMaterial({ color: 0xb3c7cc, transparent: true, opacity: 0.21, roughness: 0.23, depthWrite: false }),
  );
  b.geo(glass, box(2.88, 0.016, 2.88, 0.006).translate(-11.5, 2.982, -3.5), { castShadow: false });
}
export function controlRoom(b: LevelBuilder, gaps: Opening[]) {
  lining(b, 'control', control, 2, 5.6, gaps, 'clean', 0.56);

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
            return { light: 10 * Math.exp(-Math.max(0, distance) / 14), from: [-0.56, 0.66, -0.47] };
          },
        }).apply(m);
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
        solid(2.47, 0.63, 0.94, 0.89);
        solid(3.14, 0.5, 0.4, 0.22);
        p.merge(station(w - 0.05, r.edge), w / 2, 2, 0);
        if ([1, 4, 8].includes(r.edge)) p.merge(seat(), w / 2, 2, 1.56, 0.24);
        if (r.edge === 3) p.merge(seat(), w / 2 + 0.28, 2.34, 1.79, -0.34, 0, PI / 2);
      }
    } else if (r.edge === 13) {
      p.add('hullBlack', box(4.2, 1.54, 0.108, 0.04).translate(w / 2, 3.56, 0.17));
      for (let j = 0; j < 4; j++)
        p.decal(
          {
            kind: 'plate',
            title: ['MOULD', 'CHARGE', 'POUR', 'QUENCH'][j],
            lines: ['SHIFT  /  03', '01   02   03', '04   05   06'],
            w: 0.94,
            h: 1.28,
          },
          w / 2 - 1.5 + j,
          3.56,
          0.226,
        );
      p.merge(foundryLamp(), 0.56, 4.49, 0.2);
      p.lamp(0.72, 4.19, 1.54, 0xffc28a, 18, 8);
    } else if (!r.gaps.length) {
      if (r.edge === 15) {
        p.add('railSteel', box(3.2, 0.086, 0.08).translate(w / 2, 3.88, 0.14));
        for (const x of [w / 2 - 0.76, w / 2 + 0.14]) {
          p.add(
            'steel',
            tube(
              [
                [x, 3.88, 0.15],
                [x, 3.88, 0.33],
                [x, 3.96, 0.33],
              ],
              0.026,
            ),
          );
          const cloth = x < w / 2 ? 'leather' : 'rubberGrey';
          p.add(
            cloth,
            turn(
              [
                [0, 0],
                [0.27, 0.01],
                [0.245, 0.63],
                [0.33, 0.89],
                [0.11, 0.99],
                [0.12, 1.06],
                [0, 1.06],
              ],
              14,
            )
              .scale(1, 1, 0.45)
              .translate(x, 2.86, 0.297),
          );
          for (const side of [-1, 1]) {
            p.add(
              cloth,
              tube(
                [
                  [x + 0.206 * side, 3.76, 0.304],
                  [x + 0.31 * side, 3.51, 0.319],
                  [x + 0.284 * side, 3.11, 0.38],
                ],
                0.083,
                10,
              ),
            );
            p.add('cream', rod(0.086, 0.046, 10).translate(x + 0.29 * side, 3.22, 0.367));
          }
          p.add('steel', box(0.018, 0.85, 0.012).translate(x, 3.31, 0.42));
        }
      }
      for (let i = 0; i < w; i += 3.6) p.add('hullBlack', box(0.155, 3.53, 0.18).translate(i, 3.76, 0.083));
    }
    p.place(b, r.matrix);
  }
  for (const [x, z] of [
    [-12, -3],
    [-5, 1],
    [-17, -11],
    [-24, -3],
  ]) {
    const p = new Part();
    p.add('steel', rod(0.26, 0.083, 24).translate(0, -0.085, 0));
    p.lens(rod(0.194, 0.017, 20).translate(0, -0.098, 0), 0xffedcf, 1.5);
    p.place(b, [x, 5.36, z]);
    b.lamp([x, 4.68, z], 0xffe8d1, 11, 10);
  }
}
