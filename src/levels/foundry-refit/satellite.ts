// Service bench coordinates match inspection() in staging.ts. The yoke stays on the bench.
import * as T from 'three';
import { Kit, at, cbox, cyl, lathe, torus } from '../../render/models';
import { ModelSkin, P } from '../../render/skin/model';
import { FIN, paintFin, spec } from '../../render/robots-skin';
const h = Math.PI / 2;
const pearl = paintFin('#e5e2d5', { wear: 0.12, dirt: 0.16, rust: 0 });
const skin = new ModelSkin(
  'Weather 0412',
  1536,
  (root, m) => {
    const body = new Kit(),
      head = new Kit(),
      eye = new T.Group();
    eye.position.set(0.45, 0.1, 1.55);
    eye.rotation.order = 'YXZ';
    root.add(eye);
    const wrap = spec(FIN.zinc, undefined, { map: 'wrap' });
    body.add(m.dark, at(P(cyl(0.64, 2.56, 48), wrap), -0.4, 0, 0, 0, 0, h));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      if (i !== 0 && i !== 1) {
        body.add(
          m.armor,
          at(
            P(
              cbox(1.78, 0.343, 0.104, 0.024),
              spec(
                pearl,
                (p) => {
                  if (p.axis !== '+z') return;
                  p.bolts(0.065, 0.045, 1.715, 0.045, 8, 0.014);
                  p.bolts(0.065, 0.298, 1.715, 0.298, 8, 0.014);
                  p.band(0.21, 0.245, '#275968');
                  p.text('0412', 0.13, 0.133, 0.103, '#18333e');
                  p.grille(1.08, 0.07, 0.54, 0.11, 5);
                },
                { share: 'bus' },
              ),
            ),
            -0.35,
            -0.67 * Math.sin(a),
            0.67 * Math.cos(a),
            a,
          ),
        );
      }
      for (const x of [-1.32, 0.65]) body.add(m.steel, at(cyl(0.042, 0.08, 6), x, 0.8 * Math.sin(a), 0.8 * Math.cos(a), h - a));
    }
    for (const x of [-1.35, 0.65]) {
      body.add(m.dark, at(P(cyl(0.83, 0.18, 48), wrap), x, 0, 0, 0, 0, h));
      for (const d of [-0.09, 0.09]) body.add(m.steel, at(torus(0.785, 0.047, 8, 48), x + d, 0, 0, 0, h));
      for (const s of [-1, 1])
        body.add(m.armor, at(P(cbox(0.27, 0.97, 0.21, 0.046), spec(paintFin('#236070'))), x, -0.94, s * 0.49, s * 0.36));
      body.add(m.dark, at(cbox(0.48, 0.17, 1.78, 0.05), x, -1.42, 0));
    }
    for (const z of [-0.62, 0.62]) body.add(m.steel, at(cbox(3.16, 0.14, 0.19, 0.03), -0.37, -1.56, z));
    body.add(
      m.dark,
      at(
        P(
          lathe(
            [
              [0.24, 0],
              [0.28, 0.22],
              [0.47, 0.63],
              [0.63, 0.86],
              [0.59, 0.86],
              [0.39, 0.59],
              [0.19, 0.1],
              [0, 0.1],
            ],
            48,
          ),
          spec(FIN.frame, undefined, { map: 'wrap' }),
        ),
        -1.66,
        0,
        0,
        0,
        0,
        h,
      ),
    );
    for (let i = 0; i < 8; i++) body.add(m.steel, at(torus(0.265 + 0.022 * i, 0.017, 6, 36), -1.83 - 0.048 * i, 0, 0, 0, h));
    for (let i = 0; i < 6; i++) body.add(m.steel, at(P(cyl(0.046, 1.51, 16), wrap), -0.48, 0.055 * i, 0.682 - 0.01 * i, 0, 0, h));
    body.add(m.dark, at(cyl(0.31, 1, 32), 0.45, 0.1, 0.92, h));
    head.add(m.armor, P(new T.SphereGeometry(0.69, 48, 24), spec(pearl, undefined, { map: 'wrap' })));
    for (const [z, r] of [
      [0.32, 0.65],
      [0.43, 0.61],
      [0.51, 0.58],
      [0.57, 0.55],
    ])
      head.add(m.dark, at(P(cyl(r, 0.11, 48), spec(FIN.frame, undefined, { map: 'wrap' })), 0, 0, z, h));
    head.add(m.steel, at(torus(0.585, 0.024, 8, 64), 0, 0, 0.55));
    for (let i = 0; i < 16; i++)
      head.add(
        m.steel,
        at(cyl(0.016, 0.018, 6), 0.523 * Math.sin((i * Math.PI) / 8), 0.523 * Math.cos((i * Math.PI) / 8), 0.63, h),
      );
    // Exposed service harness loops underneath the missing access panels.
    const copper = new T.MeshStandardMaterial({ color: 0xb77438, metalness: 0.68, roughness: 0.38 });
    for (let i = 0; i < 3; i++) {
      const path = new T.CatmullRomCurve3(
        [
          [-1.09, -0.1, 0.68],
          [-1.02, -0.51, 0.86],
          [-0.62, -0.69 - i * 0.084, 0.91],
          [-0.24, -0.58, 0.93],
          [0.2, -0.17, 1.04],
        ].map(([x, y, z]) => new T.Vector3(x, y, z)),
      );
      body.add(i === 1 ? m.dark : copper, new T.TubeGeometry(path, 28, 0.033, 9));
    }
    for (const x of [-1.09, -0.94, -0.79]) body.add(m.dark, at(cyl(0.061, 0.24, 12), x, -0.12, 0.68, h));
    for (const side of [-1, 1]) {
      head.add(m.steel, at(cyl(0.21, 0.13, 24), side * 0.68, 0, 0, 0, 0, h));
      head.add(m.dark, at(cyl(0.14, 0.16, 24), side * 0.7, 0, 0, 0, 0, h));
    }
    head.add(m.dark, at(torus(0.687, 0.027, 8, 56), 0, 0, 0.038));
    body.into(root);
    head.into(eye);
    return eye;
  },
  { edge: 0.15 },
);
export function serviceSatellite() {
  const root = new T.Group(),
    { paint, frame } = skin.materials();
  const eye = skin.build(root, { armor: paint, steel: frame, dark: frame, eye: frame, rubber: frame });
  // A virtual inspection hood reflected in a spherical lens, fixed to the bench as the eye pans.
  const glass = new T.MeshStandardMaterial({ color: 0x020509, metalness: 0.42, roughness: 0.12 });
  glass.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float angle=atan(ray.y,ray.x);
 float lamps=smoothstep(.36,.58,cos(angle*12.));
 float band=1.-smoothstep(.036,.057,abs(ray.z-.52));
 outgoingLight=outgoingLight*.22+vec3(.76,.92,1.)*lamps*band*1.65;
 #include <opaque_fragment>`,
    );
  };
  const lens = new T.Mesh(new T.SphereGeometry(0.5, 64, 32), glass);
  lens.position.z = 0.49;
  eye.add(lens);
  return { root, eye };
}
