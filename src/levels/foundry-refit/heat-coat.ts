// Open patterns gathered at the hanging loop. Local +z faces the wearer, y down from the peg.
import { DoubleSide, Float32BufferAttribute, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import { tiered } from '../../render/tiers';
import { Part } from '../kit/paint';
import { Faces, rod, tube, type V3, type Vert } from '../kit/shape';

const { PI, sin, cos, exp } = Math;
type Pattern = (u: number, t: number) => V3;

function twill(locker: boolean) {
  const m = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, metalness: locker ? 0 : 0.46, roughness: locker ? 0.92 : 0.43 });
  if (typeof document !== 'undefined') {
    const map = new TextureLoader().load(import.meta.env.BASE_URL + 'textures/foundry-twill.webp');
    map.wrapS = map.wrapT = RepeatWrapping;
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    m.map = m.bumpMap = map;
    m.bumpScale = 0.0015;
    m.userData.owns = [map];
  }
  return m;
}

export function coat(id: number, locker = false) {
  const p = new Part(),
    slip = id === 1,
    width = locker ? 0.59 : 1,
    height = locker ? 1.02 : slip ? 1.17 : 1.04 + 0.07 * id;
  const drift = (t: number) => width * ((slip ? 0.114 : -0.031) * sin(2 * t) + 0.018 * sin(5 * t + id) * t);
  function panel(point: Pattern, sleeve: number, collar = false) {
    function cut(n: number, m: number) {
      const f = new Faces();
      function corner(i: number, j: number): Vert {
        const u = i / n,
          t = j / m,
          e = 0.0008;
        const delta = (a: number, b: number) => new Vector3(...point(u + a, t + b)).sub(new Vector3(...point(u - a, t - b)));
        const normal = delta(0, e).cross(delta(e, 0)).normalize();
        const worn =
          sleeve && Math.abs(t - 0.54 + 0.035 * sin(37 * u)) < 0.09 && Math.abs(u - (sleeve > 0 ? 0.36 : 0.64)) < 0.15 + 0.05 * sin(j * 7 + i);
        return {
          p: point(u, t),
          n: normal.toArray(),
          uv: [u * (sleeve ? 0.5 : collar ? 0.52 : 1.7) + id * 0.28, (collar ? 0.17 : sleeve ? 1 : 1.45) * t + id * 0.33],
          shade: worn ? 0.24 : 0.76 + 0.24 * normal.z + 0.1 * cos(42 * u + id),
          wear: worn ? 1 : 0,
        };
      }
      let row = Array.from({ length: n + 1 }, (_, i) => corner(i, 0));
      for (let j = 1; j <= m; j++) {
        const next = row.map((_, i) => corner(i, j));
        for (let i = 0; i < n; i++) f.quad(row[i], next[i], next[i + 1], row[i + 1]);
        row = next;
      }
      const g = f.build();
      {
        const attr = g.getAttribute('color'),
          rgb = [];
        for (let i = 0; i < attr.count; i++) {
          const v = attr.getY(i) * 1.38;
          rgb.push(v, attr.getZ(i) ? v * 0.58 : v, attr.getZ(i) ? v * 0.3 : v);
        }
        g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
      }
      return g;
    }
    const shell = tiered(cut(collar ? 28 : sleeve ? 28 : 60, collar ? 6 : 36), 0.009, () => cut(sleeve ? 10 : 24, 14));
    p.then((b, m) =>
      b.geo(
        b.derive(locker ? 'bay-twill' : 'foundry-twill', 'steel', () => twill(locker)),
        shell.applyMatrix4(m),
        { nativeUV: true, castShadow: false },
      ),
    );
    // Turned bindings, with a dark inner return visible through the opening.
    for (const t of [0, 1]) {
      const rim = Array.from({ length: 49 }, (_, i) => point(i / 48, t));
      p.add('leatherDark', tube(rim, 0.005, 6));
      p.add(
        locker ? 'linen' : 'pleat',
        tube(
          rim.map(([x, y, z]): V3 => [x, y + (t ? 0.005 : -0.005), z]),
          0.004,
          6,
        ),
      );
    }
  }
  const body: Pattern = (u, t) => {
    const a = (u - 0.5) * (2 * PI - 0.34 - 0.39 * t * t) + 0.1 * sin(6 * t + id);
    const spread = 1 - exp(-7 * t),
      fold =
        spread * (0.029 * sin(8 * a + 2 * t + id) + 0.016 * sin(13 * a - 3 * t) + 0.008 * cos(23 * a + 8 * t) + 0.003 * sin(49 * t + 10 * a + id));
    const r = 0.043 + 0.177 * spread + fold + 0.032 * t * t;
    return [
      drift(t) + width * r * sin(a),
      -height * t - (slip ? 0.12 : 0.034) * sin(a) * spread - 0.022 * t * cos(5 * a + id),
      -(0.04 + 0.074 * spread + fold) * cos(a) + 0.028 * sin(t * 4),
    ];
  };
  panel(body, 0);
  for (const s of [-1, 1]) {
    const seam = (t: number) => body(s < 0 ? 0 : 1, t);
    p.add(
      'leatherDark',
      tube(
        Array.from({ length: 32 }, (_, i) => seam(i / 31)),
        0.006,
        6,
      ),
    );
    for (let j = 1; j < 7; j++)
      p.add(
        'brass',
        rod(0.009, 0.008, 8)
          .rotateX(PI / 2)
          .translate(...seam(j / 7)),
      );
    const arm: Pattern = (u, t) => {
      const a = 2 * PI * u,
        bend = sin(t * PI),
        gathering = 0.012 * sin(5 * a + 4 * t + id) + 0.006 * cos(9 * a - t * 8) + 0.012 * sin(37 * t + 3 * sin(a) + id) * exp(-45 * (t - 0.53) ** 2);
      const r = 0.048 + 0.013 * sin(PI * t) + gathering * 0.67;
      return [
        drift(0.26 + t * 0.57) + width * (s * (0.115 + 0.153 * (1 - exp(-6 * t)) - 0.078 * t * t + 0.026 * s * t) + r * sin(a)),
        -0.112 - 0.708 * t - (slip ? 0.095 * s : 0.02 * s) - 0.018 * cos(a + id) - 0.025 * bend * sin(a),
        0.026 + 0.167 * t + 0.038 * s * bend - r * 0.54 * cos(a),
      ];
    };
    panel(arm, s);
    p.add(
      'brass',
      rod(0.01, 0.009, 8)
        .rotateX(PI / 2)
        .translate(...arm(0.5, 0.96)),
    );
  }
  const collar: Pattern = (u, t) => {
    const a = (u - 0.5) * 5.78;
    return [width * (0.056 + 0.046 * t) * sin(a), 0.015 - 0.105 * t - (0.036 * Math.abs(a)) / PI, -(0.048 + 0.046 * t) * cos(a) + 0.02 * t];
  };
  panel(collar, 0, true);
  p.add(
    'leather',
    tube(
      [
        [-0.034, -0.04, 0],
        [0, 0.053, 0],
        [0.034, -0.04, 0],
      ],
      0.009,
      6,
    ),
  );
  return p;
}
