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
          paintFin('#88827a', { rough: 0.86, grain: 0.04, wear: 0.68, dirt: 0.36 }),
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
  const n = 48;
  for (let j = 0; j <= 52; j++) {
    const t = j / 56,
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
  const { sin, cos, sqrt } = Math;

  for (let j = 1; j <= 72; j++) {
    const turn = Math.min(1, j / 10),
      u = 4.25 - Math.max(0, j - 10) * 0.136;
    const width = Math.max(0.71, sqrt(Math.max(0, (2.72 + 0.107 * u) ** 2 - (0.725 * u - 0.21) ** 2)) + 0.045);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        x = width * cos(a),
        z = u - 2.4;
      const edge = Math.hypot(x, 0.725 * u - 0.21) - (2.72 + 0.107 * u);
      const throat = THREE.MathUtils.smoothstep(u, 1.15, 4.1);
      const flow = (x + 0.065 * sin(2.2 * u + x)) / (1.03 + 0.69 * (4.25 - u));
      const folds = sin(13 * flow) + 0.42 * sin(24 * flow + 1.6) + 0.31 * sin(32 * flow - 0.6);
      const slag =
        THREE.MathUtils.smoothstep(edge + 0.082 * sin(11 * x + 6 * z) + 0.044 * cos(21 * z - 17 * x), -0.31, -0.02) * (1 - throat);
      const h = 9.47 + 0.004 * sin(2 * x + z) + 0.003 * cos(3 * z - x) + throat * (0.051 * folds - 0.17) + slag * 0.046;
      const v = (0.49 + 0.024 * sin(x * 2 + z) + 0.035 * throat * folds) * (1 - 0.77 * slag);
      const k = points.length / 3,
        prev = 52 * n + i;
      const t = turn * turn * (3 - 2 * turn);
      const blend = (c: number, target: number) => points[prev * 3 + c] * (1 - t) + target * t;
      points.push(
        blend(0, x),
        blend(1, h - (0.31 * (1 - sin(a)) ** 7) / 64) + sin(turn * Math.PI) * 0.2,
        blend(2, z) + sin(turn * Math.PI) * (0.4 + 0.32 * sin(a)),
      );
      colors.push(v, v * (1.02 - 0.17 * slag), v * (1.06 - 0.29 * slag));
      const l = k + (i === n - 1 ? 1 - n : 1);
      indices.push(k - n, k, l - n, l - n, k, l);
    }
  }
  // Duplicate corners only on the crust. The stream keeps its smooth normals
  // while each fractured face gets one normal and one value, even at distance.
  const rimStart = points.length / 3;
  const rand = makeRng(357);
  type Corner = [number, number, number];
  function face(tone: number, ...vertices: Corner[]) {
    const start = points.length / 3;
    for (const v of vertices) {
      points.push(...v);
      colors.push(tone, tone * 0.975, tone * 0.95);
    }
    for (let j = 2; j < vertices.length; j++) indices.push(start, start + j - 1, start + j);
  }

  // Lengths along the lining, in metres. Leave the runner and three
  // stretches of exposed lip between the remaining banks of slag.
  const radius = 3.39;
  for (const [from, to] of [
    [0.89, 3.4],
    [4.21, 8.79],
    [10.05, 15.48],
    [16.13, tau * radius - 0.91],
  ]) {
    for (let at = from; to - at >= 0.15;) {
      const length = Math.min(to - at, 0.15 + 0.45 * rand()),
        angle = (at + length / 2) / radius;
      at += length + 0.008 + 0.042 * rand() ** 3;
      const mass = 0.5 + 0.26 * sin(3 * angle + 1.7) + 0.24 * sin(7 * angle - 0.3);
      const inner = 3.27 - 0.19 * mass + 0.12 * (rand() - 0.5);
      const width = 0.16 + 0.24 * mass + 0.19 * rand();
      const height = 0.04 + 0.136 * mass + 0.065 * rand();
      const rake = 0.133 * (rand() - 0.5),
        slope = 0.17 * (rand() - 0.5);
      // Cut the top from one inclined plane in the local tangent frame.
      const corner = (u: number, v: number, drop = 0): Corner => {
        const x = length * (u - 0.5) + rake * (v - 0.5),
          r = inner + width * v;
        const y = 3.22 + height + slope * (u - 0.5) - 0.042 * v - drop;
        const z = r * cos(angle) - x * sin(angle);
        return [r * sin(angle) + x * cos(angle), 9.1 + 0.725 * y - 0.689 * z, -2.4 + 0.689 * y + 0.725 * z];
      };
      const cut = 0.13 + 0.45 * rand(),
        bite = 0.12 + 0.41 * rand();
      const a = corner(0, cut),
        b = corner(bite, 0.03),
        c = corner(1, 0.08 + 0.22 * rand()),
        d = corner(1, 0.41 + 0.43 * rand()),
        e = corner(0.37 + 0.49 * rand(), 1, 0.018 + 0.063 * rand()),
        f = corner(0, 0.77 + 0.23 * rand(), 0.055 * rand());
      const g = corner(0.01, -0.08, 0.095 + height * 0.39),
        h = corner(0.97, -0.13, 0.065 + height * 0.26);
      const left = corner(0.04, 0.25, height + 0.24),
        right = corner(0.96, 0.22, height + 0.24);
      const back = corner(0.98, 1, height + 0.12),
        heel = corner(0, 0.96, height + 0.12);
      const fresh = 0.32 + 0.32 * rand(),
        char = 0.038 + 0.041 * rand();
      // A second shear across the top exposes a lighter, chipped shoulder.
      const chip = corner(0.14 + 0.26 * rand(), 0.57 + 0.23 * rand());
      face(0.123 + 0.155 * rand(), a, b, c, d, chip);
      face(fresh * 0.76, d, e, chip);
      face(char * 1.66, chip, e, f);
      face(fresh * 0.56, chip, f, a);
      face(fresh, a, g, b);
      face(fresh * 0.67, b, g, h);
      face(0.12 + 0.16 * rand(), b, h, c);
      face(char, g, left, right);
      face(char * 1.4, g, right, h);
      face(fresh * 0.83, c, h, d);
      face(char, h, right, back);
      face(char, h, back, d);
      face(fresh, d, back, e);
      face(char, e, back, heel);
      face(char * 0.86, e, heel, f);
      face(char, f, heel, a);
      face(fresh * 0.7, a, heel, g);
      face(char, g, heel, left);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const crust = new Float32Array(points.length / 3);
  crust.fill(1, rimStart);
  g.setAttribute('crust', new THREE.BufferAttribute(crust, 1));
  g.setIndex(indices);
  g.computeVertexNormals();
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.48, roughness: 0.34, side: THREE.DoubleSide });
  metal.customProgramCacheKey = () => 'ladle-skin';
  metal.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float crust; varying float vCrust; varying vec3 vCast;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCrust=crust; vCast=position;');
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n roughnessFactor+=.56*vCrust;',
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      '#include <metalnessmap_fragment>\n metalnessFactor*=1.-vCrust;',
    );
    shader.fragmentShader =
      `
      varying float vCrust; varying vec3 vCast;
      float splitDistance(vec2 p, vec2 a, vec2 b){
        vec2 d=b-a;
        return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=vCast.xz+vec2(0.,2.4);
      float px=max(.001,length(fwidth(p))*.38);
      // Narrow glints follow the same converging folds as the surface.
      if(vCrust<.5 && vCast.y>9.13 && p.y>1.15 && p.y<4.85){
        float flow=(p.x+.065*sin(2.2*p.y+p.x))/(1.03+.69*(4.25-min(4.25,p.y)));
        float glint=.5+.5*cos(28.*flow+1.5*sin(9.*flow)+.44*sin(3.*p.y+7.*flow)+.16*sin(17.*p.y+17.*flow));
        float neck=smoothstep(1.15,3.65,p.y)*(1.-smoothstep(4.21,4.82,p.y));
        diffuseColor.rgb+=vec3(.58,.59,.61)*pow(max(0.,glint),7.)*neck*(.72+.28*cos(17.*flow+p.y));
      }
      if(vCrust<.5 && vCast.y>9.30 && vCast.y<9.62 && p.y<2.){
        vec2 q=p+ .059*sin(p.yx*9.+p*3.)+.021*sin(p.yx*27.-p*7.)+.008*sin(p.yx*69.);
        float d=splitDistance(q,vec2(-2.76,-.8),vec2(-1.3,-.28));
        d=min(d,splitDistance(q,vec2(-1.3,-.28),vec2(-.46,1.84)));
        d=min(d,splitDistance(q,vec2(-1.3,-.28),vec2(-.7,-2.6))+.004);
        d=min(d,splitDistance(q,vec2(.6,1.5),vec2(1.3,.32)));
        d=min(d,splitDistance(q,vec2(1.3,.32),vec2(1.03,-1.03)));
        d=min(d,splitDistance(q,vec2(1.03,-1.03),vec2(2.43,-2.2)));
        d=min(d,splitDistance(q,vec2(1.3,.32),vec2(2.68,.85))+.005);
        float edge=length(vec2(p.x,.725*p.y-.21))-(2.72+.107*p.y);
        float grit=fract(sin(dot(floor(p*115.),vec2(41.7,16.1)))*3549.7);
        float scale=smoothstep(-.33,-.04,edge+.094*sin(23.*q.x+16.*q.y)+.12*(grit-.5));
        diffuseColor.rgb*=1.-scale*.63;
        diffuseColor.rgb+=vec3(.24,.29,.32)*scale*step(.81,grit)*smoothstep(.6,2.4,-p.x);
        diffuseColor.rgb*=.051+.949*smoothstep(.014-px,.014+px,d);
      }
    `,
      );
  };
  return new THREE.Mesh(g, metal);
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
