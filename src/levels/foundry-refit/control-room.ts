import { coat } from './heat-coat';
import { bounceVolume } from '../../render/materials/bounce-volume';
import { steelDeck } from './deck-steel';
import { dispatchWall, writingDesk, services } from './dispatch-office';
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { deck } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { foundryLamp } from '../kit/foundry-fittings';
import { station, drape } from './dispatch-desk';
import { shade, model, shift, kitBench, visor } from './dispatch-shift';
import { control, windowEdge } from './layout';
import { lining, paddedRoof } from './lining';
const { PI } = Math;

// A dust transfer has a heel and a broken tread. Work in metres along each
// path so a print is continuous over the joints between rubber plates.
const wear = `
float bootTrail(vec2 world, vec2 start, vec2 end, float grit) {
  vec2 axis=normalize(end-start), q=world-start;
  float d=dot(q,axis), stride=.686, i=floor(d/stride);
  float seed=fract(sin(i*7.83+start.x)*2461.7);
  float foot=mod(i,2.)*2.-1.;
  vec2 uv=vec2(dot(q,vec2(-axis.y,axis.x))-.107*foot+.087*(seed-.5),d-stride*(i+.48)+.064*(seed-.5));
  uv.x+=uv.y*foot*.127;
  float heel=length((uv+vec2(0.,.104))*vec2(1.,1.26));
  float toe=length((uv-vec2(0.,.056))*vec2(1.,.59));
  float sole=1.-smoothstep(.042,.071,min(toe,heel)+.041*(grit-.5));
  float bar=smoothstep(-.6,.36,sin(uv.y*191.+abs(uv.x)*69.));
  return step(0.,d)*step(d,length(end-start))*sole*(.19+.81*bar)*(.14+.86*seed);
}
float caster(vec2 q) {
  float r=length(q);
  return (1.-smoothstep(.004,.022,min(abs(r-.394),abs(r-.512))))*smoothstep(-.24,.29,q.x+q.y);
}
`;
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
  p.add('dispatchHide', box(0.545, 0.106, 0.518, 0.042).translate(0, 0.519, 0));
  const back = new Part();
  back.add(
    'hullBlack',
    turn(
      [
        [1.48, -0.303],
        [1.496, -0.314],
        [1.51, -0.301],
        [1.51, 0.296],
        [1.494, 0.314],
        [1.48, 0.306],
        [1.48, -0.303],
      ],
      14,
      { from: -PI / 2 - 0.169, arc: 0.338 },
    ).translate(0, 0, -1.44),
    { wear: 0.72 },
  );
  back.add('dispatchHide', box(0.516, 0.613, 0.083, 0.039));
  for (const s of [-1, 1]) {
    back.add('dispatchSteel', box(0.045, 0.363, 0.037, 0.01).translate(s * 0.164, -0.242, 0.071));
    for (const y of [-0.163, -0.096, 0.247])
      back.add(
        'brass',
        rod(0.011, 0.013, 6)
          .rotateX(PI / 2)
          .translate(s * 0.164, y, y > 0 ? 0.062 : 0.085),
      );
  }
  const seam: [number, number, number][] = [];
  for (let k = 0; k < 4; k++)
    for (let j = 0; j <= 4; j++) {
      const a = (k * PI) / 2 + (j * PI) / 8;
      seam.push([(k === 0 || k === 3 ? 0.214 : -0.214) + 0.042 * Math.cos(a), (k < 2 ? 0.263 : -0.263) + 0.041 * Math.sin(a), 0.007]);
    }
  back.add('leatherDark', tube([...seam, seam[0]], 0.005, 6));
  for (let j = 0; j < 7; j++)
    back.add(
      'quiltTan',
      box(0.016, 0.016 + 0.005 * (j % 3), 0.009, 0.003)
        .rotateZ(j * 0.62)
        .translate(-0.218 + j * 0.009, 0.304 - 0.002 * j, -0.017),
    );
  for (let j = 0; j < 9; j++) {
    const x = -0.206 + 0.011 * j + 0.024 * Math.sin(id + j);
    p.add(
      'quiltTanDark',
      tube(
        [
          [x, 0.498, -0.259],
          [x + 0.009, 0.514, -0.26],
          [x + 0.006, 0.519, -0.26],
          [x + 0.012, 0.536, -0.259],
        ],
        0.0013,
        4,
      ),
    );
  }
  if (id === 5) {
    back.merge(drape(0.472, 0.632, true), 0, 0.313, 0.071);
    for (const side of [-1, 1])
      back.add(
        'jacketGrey',
        tube(
          [
            [side * 0.163, 0.328, 0.045],
            [side * 0.256, 0.277, 0.093],
            [side * 0.285, 0.028, 0.147],
            [side * 0.207, -0.221 + 0.082 * side, 0.182],
          ],
          (t) => 0.071 - 0.019 * t,
          12,
        ),
      );
    back.add(
      'jacketGrey',
      turn(
        [
          [0.092, 0],
          [0.106, 0.029],
          [0.084, 0.083],
          [0.079, 0.072],
          [0.09, 0.014],
        ],
        18,
      )
        .scale(1, 1, 0.71)
        .translate(0.036, 0.336, 0.025),
    );
  }
  p.merge(back, 0, 0.895, 0.256, 0, 0.154);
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
        0.013,
        8,
      ),
    );
    p.add('leather', box(0.052, 0.036, 0.38, 0.015).translate(s, 0.77, 0.012));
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
      side.add(i === 0 && x === 0 ? 'coldSage' : 'dispatchCream', box(0.9, 0.49, 0.052, 0.015).translate(x, 0.385, 1.46), { wear: 0.71 });
      side.add('black', box(0.28, 0.08, 0.023, 0.009).translate(x, 0.48, 1.492));
      side.add('railSteel', box(0.246, 0.019, 0.047, 0.006).translate(x, 0.505, 1.515));
      side.decal({ kind: 'scuff', w: 0.37, h: 0.175, seed: i + 2, strength: 0.8 }, x, 0.442, 1.49);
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
    side.add('dispatchSteel', box(2.96, 0.19, 0.06, 0.017).translate(0, 0.889, 1.465));
    side.add('rubber', box(2.95, 0.024, 0.078).translate(0, 0.985, 1.461));
    p.merge(side, 0, 0, 0, (i * PI) / 2);
  }
  model(p);
  p.place(b, new Matrix4().makeScale(1.6, 1, 1.6).setPosition(-7.6, 2, -4.8), 0, { shadow: false });
  b.physics.addStaticBox(new Vector3(-7.6, 2.5, -4.8), new Vector3(2.4, 0.5, 2.4));
}
export function controlRoom(b: LevelBuilder, gaps: Opening[]) {
  lining(b, 'control', control, 2, 5.6, gaps, 'clean', 0.79);

  services().place(b, [0, 0, 0], 0, { shadow: false });
  for (const [i, x, z] of [
    [0, -9.2, 1.65],
    [1, -11.95, 1.0],
  ]) {
    const desk = writingDesk(i);
    desk.merge(seat(i + 5), i ? 0.28 : -0.37, 0, i ? 1.24 : 1.07, i ? 0.51 : -0.38);
    desk.place(b, [x, 2, z], 0, { shadow: false });
    b.physics.addStaticBox(new Vector3(x, 2.418, z), new Vector3(1.16, 0.418, 0.51));
    b.physics.addStaticBox(new Vector3(x + (i ? 0.28 : -0.37), 2.575, z + (i ? 1.24 : 1.07)), new Vector3(0.39, 0.575, 0.4));
  }
  paddedRoof(b, control, 5.6);
  deck(
    b,
    steelDeck(b, {
      name: 'dispatch-floor',
      wet: { film: 0.21, rough: 0.56, reach: 10, even: 0.06 },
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
          shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', wear + '\nvoid main() {')
            .replace(
              '#include <lights_physical_fragment>',
              `
           {
             vec2 w=vDeckW.xz;
             float grit=glintNoise(w*88.);
             float dust=bootTrail(w,vec2(.9,-9.),vec2(-4.24,-4.61),grit)
               +bootTrail(w,vec2(-3.66,-5.14),vec2(-7.55,4.23),grit)
               +bootTrail(w,vec2(-7.55,4.23),vec2(-14.,6.24),grit)
               +bootTrail(w,vec2(.32,-8.05),vec2(-18.,-9.21),grit)
               +bootTrail(w,vec2(-10.94,-3.5),vec2(-17.93,-11.),grit);
             float arcs=caster(w+vec2(18.89,12.03))+caster(w+vec2(17.63,14.05))
               +caster(w+vec2(25.34,4.85))+caster(w+vec2(15.57,18.29))
               +caster(w+vec2(9.57,-2.72))+caster(w+vec2(11.67,-2.24));
             vec2 sweep=w+vec2(4.4,8.29);
             float wipe=(1.-smoothstep(.52,1.24,length(sweep*vec2(.44,1.))+.22*grit))
                         *(.6+.4*glintNoise(vec2(sweep.x*.62,(sweep.y+.12*sweep.x*sweep.x)*38.)));
             float printFade=1.-smoothstep(.018,.082,length(fwidth(w)));
             diffuseColor.rgb*=.74+.18*wipe;
             diffuseColor.rgb+=vec3(.29,.254,.214)*printFade*(dust+.24*arcs)*smoothstep(.24,.75,grit);
             metalnessFactor*=.08;
             roughnessFactor=clamp(.59+.13*(grit-.5)-.18*wipe+.1*glintNoise(w*1.48),.38,.88);
           }
           #include <lights_physical_fragment>`,
            )
            .replace(
              '#include <opaque_fragment>',
              `
            vec2 edgeTable=max(abs(vDeckW.xz+vec2(7.6,4.8))-vec2(2.38),vec2(0.));
            float belowDesk=length((vDeckW.xz+vec2(52.,30.))*vec2(1.,37./33.))-37.;
            float contactTable=exp(-5.*length(edgeTable));
            float contactDesk=1.-smoothstep(.82,1.74,belowDesk);
            float desks=min(length(max(abs(vDeckW.xz+vec2(9.2,-1.65))-vec2(1.08,.46),0.)),length(max(abs(vDeckW.xz+vec2(11.95,-1.0))-vec2(1.08,.46),0.)));
            outgoingLight*=1.-.76*max(exp(-4.*desks),max(contactTable,contactDesk));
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
      p.add('dispatchSteel', box(w + 0.028, 0.61, 0.13).translate(w / 2, 2.32, 0.14));
      if (r.edge === 0 || r.edge === 10) p.decal({ kind: 'frost', w: 0.53, h: 0.61, seed: 3 }, r.edge === 0 ? w - 0.28 : 0.28, 3, -0.063);
      {
        const rotation = new Quaternion().setFromRotationMatrix(r.matrix);
        const solid = (y: number, z: number, h: number, d: number) =>
          b.physics.addStaticBox(new Vector3(...r.at(w / 2, y, z)), new Vector3(w / 2 - 0.025, h / 2, d / 2), rotation);
        if ([1, 3, 7, 10].includes(r.edge)) p.merge(shade(), w / 2, 4.712, 1.31);
        for (const z of [0.31, 0.36, 0.418, 0.47, 0.52])
          p.add(
            'black',
            rod(0.021, w + 0.015, 10)
              .rotateZ(PI / 2)
              .translate(w, 5.19, z),
          );
        p.add('steelDark', box(0.053, 0.033, 0.32).translate(0.06, 5.15, 0.414));
        for (const z of [0.27, 0.563]) p.add('dispatchSteel', box(0.051, 0.285, 0.024).translate(0.06, 5.302, z));
        solid(2.47, 0.63, 0.94, 0.89);
        solid(3.14, 0.5, 0.4, 0.22);
        p.merge(station(w - 0.05, r.edge), w / 2, 2, 0);
        if ([1, 4, 8].includes(r.edge)) p.merge(seat(r.edge), w / 2, 2, 1.56, r.edge * 0.21 - 0.77);
        if (r.edge === 3) p.merge(seat(r.edge), w / 2 + 0.28, 2.34, 1.79, -0.34, 0, PI / 2);
      }
    } else if (r.edge === 13) {
      p.merge(shift(), 0, 2, 0);
      b.physics.addStaticBox(
        new Vector3(...r.at(6.22, 2.46, 0.44)),
        new Vector3(2.79, 0.46, 0.392),
        new Quaternion().setFromRotationMatrix(r.matrix),
      );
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
      if (r.edge === 12 || r.edge === 11) {
        p.merge(dispatchWall(r.edge === 12), 0.35, 2, 0);
        if (r.edge === 11)
          b.physics.addStaticBox(
            new Vector3(...r.at(3.28, 3.21, 1.01)),
            new Vector3(0.338, 1.14, 0.039),
            new Quaternion().setFromRotationMatrix(r.matrix).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -1.99)),
          );
        if (r.edge === 12)
          b.physics.addStaticBox(
            new Vector3(...r.at(2.73, 2.71, 1.129)),
            new Vector3(0.732, 0.086, 0.184),
            new Quaternion().setFromRotationMatrix(r.matrix),
          );
        b.physics.addStaticBox(
          new Vector3(...r.at(r.edge === 12 ? 3.5 : 2.66, r.edge === 12 ? 2.48 : 3.22, 0.45)),
          new Vector3(r.edge === 12 ? 3.04 : 2.18, r.edge === 12 ? 0.48 : 1.22, r.edge === 12 ? 0.46 : 0.27),
          new Quaternion().setFromRotationMatrix(r.matrix),
        );
      }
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

  for (const [x, z] of [
    [-11.9, 2.9],
    [-17, -11],
    [-26, 1],
    [-7, -10],
    [-18, 5],
    [0.8, -3],
  ]) {
    const p = new Part();
    p.add('steel', rod(0.26, 0.19, 24));
    p.lens(rod(0.194, 0.017, 20).translate(0, -0.011, 0), 0xffedcf, 1.65);
    p.place(b, [x, 5.338, z]);
    b.lamp([x, 4.91, z], 0xffe8d1, 11, 10);
  }
  b.lamp([-21.75, 4.68, -12.7], 0xe2edff, 11, 12);
}
