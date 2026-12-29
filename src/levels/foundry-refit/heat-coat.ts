// Open patterns gathered at the hanging loop. Local +z faces the wearer, y down from the peg.
import { DoubleSide, Float32BufferAttribute, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import { tiered } from '../../render/tiers';
import { Part } from '../kit/paint';
import { Faces, box, tube, type V3, type Vert } from '../kit/shape';

const { PI, sin, cos, exp } = Math;
type Pattern = (u: number, t: number) => V3;

function twill(locker: boolean) {
  const m = new MeshStandardMaterial({
    side: DoubleSide,
    vertexColors: true,
    metalness: locker ? 0.36 : 0.58,
    roughness: locker ? 0.5 : 0.39,
  });
  if (typeof document !== 'undefined') {
    const map = new TextureLoader().load(import.meta.env.BASE_URL + 'textures/foundry-twill.webp');
    map.wrapS = map.wrapT = RepeatWrapping;
    map.colorSpace = SRGBColorSpace;
    // Use the twill mip chain for weave. Broad highlights come from the cut, not the bump.
    map.repeat.set(3.8, 3.8);
    map.anisotropy = 2;
    m.map = m.bumpMap = map;
    m.bumpScale = 0.00029;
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
  const panel = cloth(p, id, locker);
  const body: Pattern = (u, t) => {
    const a = (u - 0.5) * (2 * PI + 0.24 - 0.61 * t ** 6) + 0.1 * sin(6 * t + id);
    const spread = 1 - exp(-7 * t),
      fold =
        spread *
        (0.029 * sin(8 * a + 2 * t + id) + 0.016 * sin(13 * a - 3 * t) + 0.008 * cos(23 * a + 8 * t) + 0.003 * sin(49 * t + 10 * a + id));
    const r = 0.043 + 0.177 * spread + fold + 0.032 * t * t;
    return [
      drift(t) + width * r * sin(a),
      -height * t - (slip ? 0.12 : 0.034) * sin(a) * spread - 0.022 * t * cos(5 * a + id),
      -(0.04 + 0.074 * spread + fold) * cos(a) + 0.028 * sin(t * 4) + 0.018 * exp(-65 * (u - 1) ** 2),
    ];
  };
  panel(body, 0);
  for (const t of [0.176, 0.334, 0.503, 0.685]) {
    const [x, y, z] = body(1, t);
    p.add('dispatchSteel', box(0.057 * width, 0.014, 0.009, 0.003).translate(x + 0.013 * width, y, z + 0.005), { shade: 0.56 });
    p.add('steelDark', box(0.017 * width, 0.024, 0.013, 0.003).translate(x - 0.003, y, z + 0.006));
  }
  for (const s of [-1, 1]) {
    const arm: Pattern = (u, t) => {
      const a = 2 * PI * u,
        bend = sin(t * PI),
        gathering =
          0.012 * sin(5 * a + 4 * t + id) + 0.006 * cos(9 * a - t * 8) + 0.012 * sin(37 * t + 3 * sin(a) + id) * exp(-45 * (t - 0.53) ** 2);
      const r = 0.048 + 0.013 * sin(PI * t) + gathering * 0.67;
      return [
        drift(0.26 + t * 0.57) +
          width * (s * (0.115 + 0.153 * (1 - exp(-6 * t)) - 0.078 * t * t + (0.013 + 0.046 * sin(id * 4)) * s * t) + r * sin(a)),
        -0.112 - (0.697 + 0.047 * cos(id + s)) * t - (slip ? 0.095 * s : 0.02 * s) - 0.018 * cos(a + id) - 0.025 * bend * sin(a),
        0.026 + 0.167 * t + (0.02 + 0.048 * cos(id)) * s * bend - r * 0.54 * cos(a),
      ];
    };
    panel(arm, s);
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

function cloth(p: Part, id: number, locker: boolean, cotton = false, stripeHem = false) {
  return function panel(point: Pattern, sleeve: number, collar = false) {
    function cut(n: number, m: number) {
      const f = new Faces();
      function corner(i: number, j: number): Vert {
        const u = i / n,
          t = j / m,
          e = 0.0008;
        const delta = (a: number, b: number) => new Vector3(...point(u + a, t + b)).sub(new Vector3(...point(u - a, t - b)));
        const normal = delta(0, e).cross(delta(e, 0)).normalize();
        const worn =
          !cotton &&
          sleeve &&
          Math.abs(t - 0.54 + 0.035 * sin(37 * u)) < 0.063 &&
          Math.abs(u - (sleeve > 0 ? 0.36 : 0.64)) < 0.09 + 0.048 * sin(j * 7 + i);
        return {
          p: point(u, t),
          n: normal.toArray(),
          uv: [u * (sleeve ? 0.5 : collar ? 0.52 : 1.7) + id * 0.28, (collar ? 0.17 : sleeve ? 1 : 1.45) * t + id * 0.33],
          shade:
            (j === m ? 0.62 : 1) *
            (worn ? 0.82 : cotton && !stripeHem ? 0.69 + 0.17 * normal.z : 0.71 + 0.23 * normal.z + 0.12 * cos(42 * u + id)),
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
          const v = attr.getY(i) * 1.59;
          if (cotton) {
            const t = (g.getAttribute('uv').getY(i) - id * 0.33) / 1.45;
            const stripe = stripeHem && Math.abs(t - 0.916) < 0.02;
            rgb.push(v * (stripe ? 0.57 : 1.26), v * (stripe ? 0.055 : 1.19), v * (stripe ? 0.033 : 1.04));
          } else rgb.push(attr.getZ(i) ? v * 1.14 : v * 0.86, attr.getZ(i) ? v * 0.94 : v * 0.935, attr.getZ(i) ? v * 0.64 : v * 1.04);
        }
        g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
      }
      return g;
    }
    const shell = tiered(cut(collar ? 28 : sleeve ? 28 : 60, collar ? 6 : 36), 0.009, () => cut(sleeve ? 10 : 24, 14));
    p.then((b, m) =>
      b.geo(
        b.derive(cotton ? (stripeHem ? 'dispatch-towel' : 'dispatch-cotton') : locker ? 'bay-twill' : 'foundry-twill', 'steel', () => {
          if (cotton && !stripeHem)
            return new MeshStandardMaterial({
              side: DoubleSide,
              vertexColors: true,
              metalness: 0,
              roughness: 0.95,
              color: 0xb8bcc1,
            });
          const m = twill(locker);
          if (cotton) {
            m.metalness = 0;
            m.roughness = 0.88;
          }
          return m;
        }),
        shell.applyMatrix4(m),
        { nativeUV: true, castShadow: false },
      ),
    );
    // Fold the last few millimetres back into the opening, with the same cloth on both faces.
    const rim = Array.from({ length: 49 }, (_, i) => point(i / 48, 1));
    p.add(cotton ? 'jacket' : 'dispatchSteel', tube(rim, 0.0019, 5), { shade: 0.46, wear: 0 });
  };
}

// Shoulder seam laid across the back rest, tails on the outside. The sleeves
// collapse around the sides and gather at different heights above each cuff.
export function chairCoat() {
  const p = new Part(),
    panel = cloth(p, 0, false, true);
  const body: Pattern = (u, t) => {
    const x = u - 0.5,
      bend = Math.min(PI, (PI * t) / 0.23);
    const fold = 0.031 * sin(18 * u + 3 * t) + 0.012 * sin(29 * u - 5 * t);
    return [
      0.53 * x + 0.026 * sin(4 * t) * t,
      0.269 + 0.069 * sin(bend) - 0.88 * Math.max(t - 0.23, 0) + 0.03 * t * sin(10 * u + 1),
      0.023 - (0.093 + fold) * cos(bend) + 0.038 * t + 0.043 * t * sin(t * 3 + u),
    ];
  };
  panel(body, 0);
  // Cut the pocket on the same folds as the front. The pen clips over its rolled edge.
  const pocket: Pattern = (u, t) => {
    const [x, y, z] = body(0.298 + 0.269 * u, 0.431 + 0.179 * t);
    return [x, y, z + 0.007 + 0.014 * sin(PI * u) * (1 - t)];
  };
  panel(pocket, 0, true);
  p.add(
    'jacket',
    tube(
      Array.from({ length: 21 }, (_, i) => pocket(i / 20, 0)),
      0.003,
      5,
    ),
    { shade: 0.75 },
  );
  const [x, y, z] = pocket(0.74, 0);
  p.add(
    'ink',
    tube(
      [
        [x, y - 0.028, z - 0.004],
        [x, y + 0.061, z + 0.009],
      ],
      0.007,
      8,
    ),
  );
  p.add(
    'brass',
    tube(
      [
        [x, y + 0.051, z + 0.009],
        [x, y + 0.052, z + 0.018],
        [x, y - 0.031, z + 0.012],
      ],
      0.0026,
      5,
    ),
  );
  for (const side of [-1, 1]) {
    panel(
      (u, t) => {
        const [x, y, z] = body(0.5 + side * (0.009 + 0.169 * u + 0.014 * t), 0.126 + t * (0.21 - 0.083 * u));
        return [x, y + 0.006 * sin(PI * t), z + 0.003 + t * (0.014 + 0.009 * sin(PI * u))];
      },
      0,
      true,
    );
  }

  for (const side of [-1, 1])
    panel((u, t) => {
      const a = 2 * PI * u,
        bend = sin(PI * t);
      const r = 0.076 - 0.026 * t + 0.009 * sin(4 * a + 6 * t) + 0.014 * cos(26 * t + 2 * sin(a)) * exp(-35 * (t - 0.57) ** 2);
      return [
        side * (0.188 + 0.11 * (1 - exp(-7 * t)) - 0.048 * t * t) + r * sin(a),
        0.305 - (0.587 + 0.044 * side) * t - 0.02 * cos(a + side) - 0.024 * bend * sin(a),
        0.038 + 0.14 * t + 0.061 * bend + 0.048 * side * bend - 0.48 * r * cos(a),
      ];
    }, side);
  panel(
    (u, t) => {
      const a = (u - 0.5) * 5.67;
      return [0.017 + (0.081 + 0.039 * t) * sin(a), 0.411 - 0.087 * t - 0.022 * Math.abs(a), 0.046 + (0.069 + 0.038 * t) * cos(a)];
    },
    0,
    true,
  );
  return p;
}

// Cut on the bias relative to the lip. A single low corner takes the weight.
export function towel() {
  const p = new Part(),
    panel = cloth(p, 0, false, true, true);
  panel((u, t) => {
    const x = (u - 0.5) * 0.35,
      z = 0.35 * (t - 0.59) + 0.58 * x;
    const a = Math.max(0, Math.min(PI / 2, z / 0.025));
    const crease = 0.007 * cos(13 * u + 3 * t) + 0.005 * sin(25 * u - 4 * t) + 0.009 * exp(-154 * (u - 0.7 * t) ** 2);
    return [
      x - 0.14 * (t - 0.5),
      (0.022 + crease) * cos(a) - Math.max(0, z - 0.039),
      Math.min(0, z) + (0.024 + crease) * sin(a) + 0.027 * Math.max(z, 0),
    ];
  }, 0);
  return p;
}
