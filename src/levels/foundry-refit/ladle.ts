import { icicles, icicleRow } from '../../render/icicles';
import { makeRng } from '../../render/materials/noise';
import { hoarfrost } from '../../render/materials/hoarfrost';
// Local origin is the mould mouth, +Z points out of the spout. No level dependencies.
import * as THREE from 'three';
import { Kit, at, cbox, cyl, lathe, prof, torus } from '../../render/models';
import { FIN, paintFin, spec } from '../../render/robots-skin';
import { ModelSkin, P } from '../../render/skin/model';

const tau = 2 * Math.PI,
  half = Math.PI / 2;
const oxide = paintFin('#b0651f', { wear: 0.72, dirt: 0.63, rust: 0.59 });
const iron = { ...FIN.steel, color: '#54504c', rough: 0.56 };
const soot = paintFin('#100f0f', { rough: 0.88, grain: 0.024, wear: 0.1 });
const shell = new ModelSkin(
  'Casting ladle',
  1024,
  (root, m) => {
    const bowl = new THREE.Group(),
      k = new Kit(),
      frame = new Kit();
    bowl.position.set(0, 9.1, -2.4);
    bowl.rotation.x = 0.76;

    const steel = spec(iron, undefined, { map: 'wrap' });
    const orange = spec(oxide, undefined, { map: 'wrap' });
    k.add(
      m.armor,
      P(
        lathe(
          [
            [0, -3],
            [2.6, -3],
            [3.73, 3],
          ],
          64,
        ),
        spec(
          oxide,
          (p) => {
            if (p.axis === '-y') {
              for (let i = 0; i < 20; i++)
                p.bolt(p.w / 2 + 2.26 * Math.cos((tau * i) / 20), p.h / 2 + 2.26 * Math.sin((tau * i) / 20), 0.074);
            }
            if (p.axis !== 'wrap') return;
            for (let i = 0; i < 16; i++) {
              const x = (p.w * i) / 16;
              p.seam(x, 0, x, p.h, 0.018);
              p.bolts(x + 0.09, 0.23, x + 0.09, 5.79, 12, 0.026);
              p.soot(x, 0.24, 0.85, p.r(0.32, 1.25), 0.82);
            }
            for (const x of [0.24, 0.5, 0.76]) {
              p.text('07', p.w * x, 1.54, 0.97, '#f1dfbd', { align: 'center' });
              p.text('AEGIS-9    /    CASTING', p.w * x, 2.16, 0.19, '#271e18', { align: 'center' });
            }
            for (const v of [0.44, 2.52, 3.48, 5.48]) {
              p.band(v - 0.055, v + 0.055, '#643316');
              for (let i = 0; i < 14; i++) p.soot(p.r(0, p.w), v, 0.21, p.r(0.14, 0.59), 0.52);
            }
            p.band(4.64, 4.79, '#dfaf65');
          },
          { map: 'wrap' },
        ),
      ),
    );
    // Open refractory lining and rolled rim.
    k.add(
      m.dark,
      P(
        lathe(
          [
            [3.76, 3],
            [3.77, 3.22],
            [3.31, 3.22],
            [3.16, 3.06],
            [2.27, -2.68],
            [0, -2.68],
          ],
          64,
        ),
        spec(
          soot,
          (p) => {
            for (let i = 0; i < 32; i++) p.seam((p.w * i) / 32, 0, (p.w * i) / 32, p.h, 0.028);
            for (let y = 0.36; y < p.h; y += 0.42) p.seam(0, y, p.w, y, 0.018);
          },
          { map: 'wrap' },
        ),
      ),
    );
    for (const [y, r, t] of [
      [-2.89, 2.65, 0.16],
      [-2.52, 2.76, 0.09],
      [-0.48, 3.36, 0.14],
      [0.48, 3.45, 0.14],
      [2.55, 3.71, 0.09],
      [2.98, 3.78, 0.15],
    ]) {
      k.add(m.steel, at(torus(r, t, 6, 48), 0, y, 0, half));
    }
    k.add(
      m.dark,
      P(
        lathe(
          [
            [3.12, -0.38],
            [3.39, -0.38],
            [3.39, 0.38],
            [3.12, 0.38],
          ],
          56,
        ),
        steel,
      ),
    );
    k.add(m.dark, at(P(cyl(1.97, 0.18, 40), steel), 0, -3.07, 0));
    k.add(m.steel, at(torus(1.76, 0.1, 8, 40), 0, -3.17, 0, half));
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32,
        x = Math.sin(a),
        z = Math.cos(a);
      k.add(m.armor, at(P(cbox(0.32, 0.63, 0.19, 0.045), spec(oxide, undefined, { share: 'web' })), 3.4 * x, 0, 3.4 * z, 0, a));
      for (const y of [-0.23, 0.23]) k.add(m.steel, at(cyl(0.063, 0.12, 6), 3.51 * x, y, 3.51 * z, half, a));
      if (i % 4 === 0)
        k.add(
          m.dark,
          at(cbox(0.18, 0.19, 1.58, 0.04), 0, -3.1, 0)
            .rotateY(a)
            .translate(1.02 * x, 0, 1.02 * z),
        );
    }
    // One side carries the reduction drive. The opposite trunnion is an idler.
    frame.add(m.dark, at(P(cyl(0.77, 1.47, 32), steel), 4.17, 1.17, 0, 0, 0, half));
    frame.add(m.armor, at(P(cyl(0.64, 0.24, 32), orange), 4.92, 1.17, 0, 0, 0, half));
    frame.add(m.dark, at(P(cyl(0.46, 0.18, 32), steel), 5.08, 1.17, 0, 0, 0, half));
    frame.add(m.steel, at(P(cyl(0.39, 1.65, 24), steel), 4.53, 2.56, 0));
    for (let i = 0; i < 9; i++) frame.add(m.dark, at(cyl(0.475, 0.062, 24), 4.53, 1.98 + i * 0.145, 0));
    for (let i = 0; i < 10; i++)
      frame.add(m.steel, at(cyl(0.06, 0.12, 6), 5.05, 1.17 + 0.55 * Math.sin((tau * i) / 10), 0.55 * Math.cos((tau * i) / 10), 0, 0, half));
    frame.add(m.armor, at(P(cyl(0.44, 0.24, 24), orange), 4.53, 3.47, 0));
    for (const s of [-1, 1]) {
      const path = new THREE.CatmullRomCurve3(
        [
          [4.53, 3.4, 0],
          [4.56, 3.88, 0.32 * s],
          [4.34, 4.6, 0.55 * s],
          [4.33, 6.4, 0.55 * s],
          [4, 7.45, 0.4 * s],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      );
      frame.add(m.dark, new THREE.TubeGeometry(path, 17, 0.076, 8));
      for (let i = 0; i < 3; i++) frame.add(m.steel, at(cbox(0.61, 0.13, 0.17, 0.03), 4.2, 4.7 + 0.79 * i, 0.54 * s));
    }
    // The runner is split at the lip, with raised cheeks on either side.
    k.add(m.dark, at(P(cbox(1.8, 0.32, 1.28, 0.09), spec(soot)), 0, 3.06, 3.78));
    for (const s of [-1, 1]) {
      k.add(m.steel, at(P(cbox(0.21, 0.67, 1.35, 0.055), spec(iron)), 0.86 * s, 3.28, 3.8, 0, s * 0.1));
      const x = 3.99 * s;
      frame.add(m.dark, at(P(cyl(0.49, 1.96, 32), steel), 3.83 * s, 0, 0, 0, 0, half));
      frame.add(
        m.armor,
        at(
          P(
            prof(
              [
                [-0.82, 0.03],
                [-0.42, 1.53],
                [-0.36, 7.97],
                [0.36, 7.97],
                [0.42, 1.53],
                [0.82, 0.03],
              ],
              0.49,
              0.07,
            ),
            spec(oxide, (p) => {
              if (p.axis.endsWith('z')) {
                p.hazard(0, 0.57, p.w, 0.85, 0.15);
                p.bolts(p.w / 2, 1.64, p.w / 2, 6.74, 10, 0.048);
              }
            }),
          ),
          x,
          0,
          0,
        ),
      );
      for (const z of [-0.36, 0.36]) frame.add(m.dark, at(cbox(0.61, 6.48, 0.1, 0.02), x, 4.72, z));
      for (const [y, r] of [
        [0, 1.04],
        [7.54, 0.73],
      ]) {
        frame.add(m.armor, at(P(cyl(r, 0.85, 32), orange), x, y, 0, 0, 0, half));
        frame.add(m.steel, at(P(cyl(r * 0.78, 0.16, 32), steel), x + s * 0.45, y, 0, 0, 0, half));
        frame.add(m.dark, at(cyl(r * 0.49, 0.26, 24), x + s * 0.54, y, 0, 0, 0, half));
        for (let j = 0; j < 12; j++)
          frame.add(
            m.steel,
            at(cyl(0.069, 0.13, 6), x + s * 0.54, y + r * 0.65 * Math.cos((j * tau) / 12), r * 0.65 * Math.sin((j * tau) / 12), 0, 0, half),
          );
      }
    }
    frame.add(m.dark, at(P(cyl(0.35, 9.2, 32), steel), 0, 7.54, 0, 0, 0, half));
    // The stopped bowl is rigid with its hanger. Bake its tilt before batching
    // so the two icicle sizes fit in the same six draws as the dry study.
    for (const mesh of k.into()) frame.add(mesh.material as THREE.Material, mesh.geometry.rotateX(bowl.rotation.x));
    bowl.rotation.x = 0;
    root.add(bowl);
    frame.into(bowl);
  },
  { edge: 0.88 },
);

// One continuous surface. Twist the flutes as the stream necks down. Buckle it at impact.
function pouring() {
  const points: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const n = 96;
  for (let j = 0; j <= 78; j++) {
    const t = j / 84,
      y = 9.16 * t;
    const fold = Math.sin(y * 10) * Math.exp(-y * 1.4);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        u = a + 0.44 * Math.sin(y * 1.21) + 0.36 * y;
      const ridge = Math.sin(6 * u + 0.38 * Math.sin(4 * y)) + 0.52 * Math.cos(11 * u + y);
      const r =
        0.46 + 0.64 * t ** 5 + 0.75 * Math.exp(-y * 1.9) + 0.17 * fold + (0.063 + 0.13 * t ** 6) * ridge + 0.06 * Math.cos(3 * a - y);
      points.push(
        Math.cos(a) * r + 0.055 * Math.sin(y * 2),
        y - 0.09 + 0.07 * Math.sin(4 * a + y) * Math.exp(-y),
        r * Math.sin(a) + 2.56 * t ** 6,
      );
      const v = 0.26 + 0.08 * ridge + 0.9 * THREE.MathUtils.smoothstep(ridge, 0.74, 1.39);
      colors.push(v, v * 1.04, v * 1.12);
      if (j) {
        const k = (j - 1) * n + i,
          l = (j - 1) * n + ((i + 1) % n);
        indices.push(k, k + n, l, l, k + n, l + n);
      }
    }
  }
  // Turn the stream back over the runner, then widen it to the horizontal
  // section of the tipped refractory. Every ring shares the previous rim.
  const { sin, cos, abs, exp, sqrt } = Math;
  const rand = makeRng(357);
  for (let j = 1; j <= 128; j++) {
    const turn = Math.min(1, j / 18),
      u = 4.25 - Math.max(0, j - 18) * 0.076;
    const width = Math.max(0.71, sqrt(Math.max(0, (2.72 + 0.107 * u) ** 2 - (0.725 * u - 0.21) ** 2)) + 0.045);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        x = width * cos(a),
        z = u - 2.4;
      const edge = Math.hypot(x, 0.725 * u - 0.21) - (2.72 + 0.107 * u);
      const grain = rand() - 0.5;
      const slag =
        THREE.MathUtils.smoothstep(edge + 0.12 * sin(7 * z + 3 * x) + grain * 0.19, -0.63, -0.12) *
        THREE.MathUtils.smoothstep(4.1 - u, 0, 1);
      const flow = x / (1.25 + 0.25 * (4.25 - u)) + 0.036 * sin(4 * u + 2 * x);
      const ridge = sin(16 * flow + sin(6 * u + x)) + 0.55 * cos(37 * flow + u) + 0.37 * sin(19 * u + 9 * x);
      const crack = abs(sin(1.48 * u + 1.16 * x + 0.48 * sin(2 * u + x) + 0.34 * sin(4 * x + u) + 0.13 * sin(11 * x) + 0.1 * grain));
      const split = crack < 0.092 && sin(x * 2 - u) > -0.45;
      const h = 9.47 - 0.22 * exp(-((u - 2.6) ** 2)) + 0.033 * ridge + 0.045 * grain + slag * (0.13 + grain * 0.24) - (split ? 0.06 : 0);
      const v = split ? 0.042 : (0.56 + 0.19 * ridge + 0.21 * grain) * (1 - 0.89 * slag);
      const k = points.length / 3,
        prev = 78 * n + i;
      const t = turn * turn * (3 - 2 * turn);
      const blend = (c: number, target: number) => points[prev * 3 + c] * (1 - t) + target * t;
      points.push(
        blend(0, x),
        blend(1, h - 0.33 * (1 - sin(a))) + sin(turn * Math.PI) * 0.2,
        blend(2, z) + sin(turn * Math.PI) * (0.4 + 0.32 * sin(a)),
      );
      colors.push(v, v * (1.02 - 0.17 * slag), v * (1.06 - 0.29 * slag));
      const l = k + (i === n - 1 ? 1 - n : 1);
      indices.push(k - n, k, l - n, l - n, k, l);
    }
  }
  // Frozen high-water marks follow gravity across the sloping brickwork.
  for (const [height, radius] of [
    [0.52, 0.064],
    [0.73, 0.026],
    [1.18, 0.043],
    [1.24, 0.018],
  ]) {
    let last = -1;
    for (let i = 0; i <= 100; i++) {
      const a = -Math.PI + (tau * i) / 100,
        level = height + 0.023 * sin(18 * a) + 0.016 * rand();
      const y = (level + 0.689 * 2.685 * cos(a)) / (0.725 - 0.107 * cos(a));
      if (y > 3.05) {
        last = -1;
        continue;
      }
      const start = points.length / 3;
      for (let j = 0; j <= 4; j++) {
        const b = (j * Math.PI) / 4,
          r = 2.685 + 0.155 * y - radius * sin(b) * (0.7 + rand()),
          dy = y + radius * cos(b);
        points.push(r * sin(a), 9.1 + 0.725 * dy - 0.689 * r * cos(a), -2.4 + 0.689 * dy + 0.725 * r * cos(a));
        const v = (0.11 + rand() * 0.26) * (j === 1 ? 2 : 0.7);
        colors.push(v, v * 1.09, v * 1.21);
        if (last >= 0 && j) indices.push(last + j - 1, start + j - 1, start + j, last + j - 1, start + j, last + j);
      }
      last = start;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.48, roughness: 0.32, side: THREE.DoubleSide }),
  );
}

export function castingLadle() {
  const root = new THREE.Group(),
    // Headless physics builds may provide a text-only canvas.
    { paint, frame } =
      typeof window === 'undefined'
        ? { paint: new THREE.MeshStandardMaterial(), frame: new THREE.MeshStandardMaterial() }
        : shell.materials();
  for (const m of [paint, frame]) if (!m.userData.hoar) hoarfrost(m, { cover: 0.04, up: 0.38, scale: 1.2 });
  shell.build(root, { armor: paint, dark: frame, steel: frame, rubber: frame, eye: frame });
  const stream = pouring();
  hoarfrost(stream.material, { cover: 0.025, up: 0.09, scale: 1.3 });
  root.add(stream);
  const skin = new THREE.MeshStandardMaterial({ color: 0x67656a, metalness: 0.76, roughness: 0.38 });
  const splash = new Kit();
  splash.add(skin, at(new THREE.SphereGeometry(1, 32, 12), 0, -0.02, 0, 0, 0, 0, [1.26, 0.2, 1.21]));
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13,
      h = 0.21 + 0.34 * Math.sin(i * 7.39) ** 2;
    const path = new THREE.CatmullRomCurve3(
      [
        [0.53, 0.22],
        [0.93, 0.14],
        [1.13, h * 0.54],
        [1.31, h],
      ].map(([r, y]) => new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))),
    );
    const end = path.getPoint(1);
    splash.add(
      skin,
      new THREE.TubeGeometry(path, 6, 0.045 + 0.046 * h, 6),
      at(new THREE.SphereGeometry(0.09, 7, 4), end.x, end.y, end.z, 0, 0, 0, [1, 1.5, 1]),
    );
  }
  // Attach to the tilted rims in bowl space, then grow downwards in gravity space.
  const rand = makeRng(1827);
  const rim = (a: number, r: number, y: number): [number, number, number] => {
    const v = new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.76);
    return [v.x, v.y + 9.1, v.z - 2.4];
  };
  const fringe = [];
  for (const [r, y] of [
    [3.78, 2.92],
    [2.65, -2.95],
  ])
    for (const a of [0.24, 0.96, 2.04, 2.86, 3.75]) {
      fringe.push(
        ...icicleRow(rim(a, r, y), rim(a + 0.19, r, y), rand, {
          gap: [0.09, 0.21],
          length: [0.09, 0.33],
          big: 0.08,
          bigLength: [0.36, 0.64],
        }),
      );
    }
  root.add(icicles(fringe));
  splash.into(root);
  return root;
}
