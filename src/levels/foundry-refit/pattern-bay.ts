import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cbox, cyl, lathe } from '../../render/models';
import type { LevelBuilder } from '../../game/level';
import type { Run } from '../kit/run';
import type { G, V3 } from '../kit/shape';
import { blend, carve, roundBlock } from './pattern-field';
import { patternFinish, Stock } from './pattern-finish';

const { abs, min, max, sqrt, PI, sin, cos } = Math;
const radius = (x: number, y: number) => sqrt(x * x + y * y);
const pins = [
  [0, 0.147],
  [-0.087, 0],
  [0.087, 0],
];
// The same sweep cuts the core box and builds the positive, with a wall allowance.
export function branch(x: number, y: number, z: number, r: number) {
  // The stem's foot is rounded: a hard corner under the fillet left a jagged arc in the bore.
  return blend(radius(y, z) - r, -blend(r - radius(x, z), y - 0.034, 0.05), 0.065);
}
function tee(x: number, y: number, z: number) {
  const run = abs(x),
    end = max(run, y);
  let d = max(branch(x, y, z, 0.082), end - 0.172);
  const radial = end === run ? radius(y, z) : radius(x, z);
  const rim = roundBlock(radial - 0.119, abs(end - 0.174) - 0.011, -1, 0.005);
  d = blend(d, rim, 0.022);
  d = min(d, max(radial - 0.052, end - 0.218));
  return max(d, -z);
}
function sockets(x: number, y: number, z: number) {
  let d = tee(x, y, z);
  if (z < 0.034) for (const [u, v] of pins) d = max(d, min(0.012 - radius(x - u, y - v), 0.032 - z));
  return d;
}
function core(x: number, y: number, z: number) {
  const block = roundBlock(abs(x) - 0.237, abs(y - 0.067) - 0.198, abs(z + 0.077) - 0.077, 0.009);
  return -blend(-block, max(branch(x, y, z, 0.061), max(abs(x), y) - 0.218), 0.006);
}
function pedestal(x: number, y: number, z: number) {
  const base = roundBlock(abs(x) - 0.219, abs(y - 0.046) - 0.046, abs(z) - 0.132, 0.013);
  const arch = roundBlock(radius(x, min(0, 0.2 - y)) - 0.131, abs(z) - 0.105, 0.039 - y, 0.013);
  let d = blend(base, arch, 0.053);
  d = -blend(-d, radius(x, y - 0.2) - 0.079, 0.013);
  for (const s of [-1, 1]) d = max(d, 0.017 - radius(abs(x) - 0.173, z - s * 0.079));
  return d;
}

export function workshop(level: number, bay = 0) {
  const pieces: G[] = [];
  // Map each blank before mounting it. All pieces then share one draw.
  function put(g: G, stock: Stock, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, job = 0, spin = 0) {
    // Stable across detail changes, including when small plugs drop out.
    const lot = bay * 0.117 + spin * 0.8 + x * 17.1 + y * 8.3 + z * 9.1 + ry * 0.73 + stock * 0.61;
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      bend = g.getAttribute('bend');
    const grain = new Float32Array(p.count * 4),
      info = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const j = 4 * i;
      grain[j] = p.getX(i);
      grain[j + 1] = p.getY(i);
      grain[j + 2] = p.getZ(i);
      // On turned rims the small bevel is the only face tilted across the blank.
      const nz = abs(n.getZ(i));
      grain[j + 3] = bend?.getX(i) ?? (stock >= Stock.Oxide && nz > 0.45 && nz < 0.88 ? 0.65 : 0);
      info[j] = stock;
      info[j + 1] = lot;
      info[j + 2] = job;
      info[j + 3] = n.getZ(i);
    }
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i));
    g.setAttribute('grain', new T.BufferAttribute(grain, 4)).setAttribute('info', new T.BufferAttribute(info, 4));
    if (spin) g.rotateY(spin);
    if (rz) g.rotateZ(rz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    pieces.push(g.translate(x, y, z));
  }
  const tag = (x: number, y: number, z: number, job: number, rx = 0, size = 1) => {
    const ticket = cbox(0.073, 0.032, 0.006, 0.002);
    put(ticket, Stock.Brass, x, y, z, rx, 0, 0, job);
    if (size !== 1) ticket.translate(-x, -y, -z).scale(size, size, 1).translate(x, y, z);
  };
  const cord = (pts: V3[], r = 0.003) =>
    put(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))),
        pts.length * (level ? 2 : 5),
        r,
        level ? 4 : 8,
        false,
      ),
      Stock.String,
      0,
      0,
      0,
    );
  return { pieces, put, tag, cord };
}

function makeBay(level: number, width: number) {
  const h = [0.0065, 0.012, 0.019][level],
    sides = [56, 28, 16][level];
  const { pieces, put, tag, cord } = workshop(level);
  for (const y of [0, -0.58]) {
    put(cbox(width, 0.074, 0.52, 0.006), Stock.Deck, 0, y - 0.037, 0.273);
    put(cbox(width, 0.048, 0.059, 0.004), Stock.Lip, 0, y - 0.027, 0.53);
    put(cbox(width, 0.033, 0.046, 0.003), Stock.Lip, 0, y - 0.063, 0.52);
  }
  // Centre shelf. The flanges rest on chocks, with the split faces opposed.
  const left = -0.506,
    middle = -0.021,
    cy = 0.158;
  const bounds: [V3, V3] = [
    [-0.224, -0.128, -0.008],
    [0.224, 0.226, 0.128],
  ];
  put(carve(sockets, ...bounds, h), Stock.Tee, left, cy, 0.325);
  put(carve(tee, ...bounds, h), Stock.Tee, middle, cy, 0.435, 0, PI);
  for (const x of [left, middle])
    for (const s of [-1, 1]) {
      put(cbox(0.066, 0.047, 0.204, 0.004), Stock.Pine, x + s * 0.17, 0.023, 0.353);
      if (!level)
        for (const a of [-0.73, 0, 0.73]) {
          const plug = cyl(0.006, 0.012, 40).rotateX(PI / 2 - a);
          put(plug, Stock.Lime, x + s * 0.174, cy + 0.115 * sin(a), x === left ? 0.325 + 0.115 * cos(a) : 0.435 - 0.115 * cos(a));
        }
    }
  for (const [x, y] of pins)
    put(
      lathe(
        [
          [0, 0],
          [0.011, 0],
          [0.011, 0.031],
          [0.009, 0.034],
          [0, 0.034],
        ],
        sides,
      ),
      Stock.Lime,
      middle + x,
      cy + y,
      0.431,
      PI / 2,
    );
  tag(left, cy - 0.017, 0.417, 427, 0.17);
  tag(middle, cy - 0.046, 0.438, 427);
  const cx = 0.49;
  put(carve(core, [-0.245, -0.14, -0.16], [0.245, 0.27, 0.008], h), Stock.Core, cx, 0.131, 0.391);
  tag(cx, 0.038, 0.395, 427);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) put(cyl(0.007, 0.01, sides), Stock.Plug, cx + s * 0.212, 0.198 + t * 0.172, 0.389, PI / 2);
  // Removable semicircular cheek and a double loop of linen twine.
  const cheek = new T.Shape();
  cheek.absarc(0, 0, 0.111, -PI / 2, PI / 2, false);
  cheek.absarc(0, 0, 0.076, PI / 2, -PI / 2, true);
  cheek.closePath();
  for (const s of [-1, 1]) {
    const hole = new T.Path();
    hole.absarc(0.025, s * 0.09, 0.007, 0, 2 * PI, false);
    cheek.holes.push(hole);
  }
  put(
    new T.ExtrudeGeometry(cheek, {
      depth: 0.024,
      curveSegments: sides / 2,
      bevelSize: 0.002,
      bevelThickness: 0.002,
      bevelSegments: 2,
    }),
    Stock.Red,
    0.602,
    0.202,
    0.394,
  );
  for (const y of [0.19, 0.198])
    cord([
      [0.675, y, 0.302],
      [0.726, y, 0.318],
      [0.731, y, 0.391],
      [0.714, y, 0.419],
      [0.682, y, 0.425],
      [0.665, y, 0.418],
      [0.663, y, 0.372],
      [0.675, y, 0.302],
    ]);
  cord([
    [0.711, 0.192, 0.423],
    [0.729, 0.232, 0.427],
    [0.736, 0.214, 0.43],
    [0.71, 0.19, 0.426],
    [0.748, 0.136, 0.443],
  ]);
  cord([
    [0.74, 0.171, 0.436],
    [0.718, 0.192, 0.43],
    [0.699, 0.198, 0.432],
    [0.716, 0.187, 0.438],
    [0.726, 0.112, 0.449],
  ]);

  // Countersunk plugs close the assembly screws along the cheeks.
  for (const sign of [-1, 1])
    for (const t of [-0.105, 0.085]) {
      put(cyl(0.0045, 0.012, sides), Stock.Plug, cx + sign * 0.211, 0.19 + t, 0.389, PI / 2);
    }
  // The impeller leans on its back rim. Each curved vane has its own timber blank.
  const tilt = 0.88,
    wheelX = -0.48,
    wheelY = -0.362,
    wheelZ = 0.34;
  const wheel = (g: G, stock: Stock) => put(g.scale(0.92, 0.92, 0.92), stock, wheelX, wheelY, wheelZ, tilt);
  wheel(
    lathe(
      [
        [0.035, 0],
        [0.231, 0],
        [0.238, 0.006],
        [0.238, 0.031],
        [0.233, 0.036],
        [0.226, 0.036],
        [0.221, 0.024],
        [0.074, 0.024],
        [0.061, 0.038],
        [0.055, 0.116],
        [0.051, 0.123],
        [0.035, 0.123],
        [0.035, 0],
      ],
      sides,
    ),
    Stock.Red,
  );
  wheel(
    lathe(
      [
        [0.034, 0.112],
        [0.052, 0.112],
        [0.05, 0.126],
        [0.034, 0.126],
        [0.034, 0.112],
      ],
      sides,
    ),
    Stock.Brass,
  );
  function vane() {
    const path = new T.Shape();
    path.moveTo(0.046, 0);
    path.bezierCurveTo(0.133, -0.009, 0.202, 0.042, 0.185, 0.139);
    path.lineTo(0.171, 0.145);
    path.bezierCurveTo(0.174, 0.056, 0.128, 0.015, 0.046, 0.021);
    path.closePath();
    return new T.ExtrudeGeometry(path, {
      depth: 0.071,
      curveSegments: [18, 9, 5][level],
      bevelSegments: level ? 1 : 3,
      bevelSize: 0.003,
      bevelThickness: 0.003,
    }).rotateX(-PI / 2);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    wheel(cyl(0.004, 0.009, sides).translate(0.043 * cos(a), 0.124, 0.043 * sin(a)), Stock.Plug);
  }
  for (let i = 0; i < 8; i++) {
    const g = vane().scale(0.92, 0.92, 0.92).translate(0, 0.021, 0);
    put(g, Stock.Vane, wheelX, wheelY, wheelZ, tilt, 0, 0, 0, (i * PI) / 4);
  }
  // Three spares lying flat on the steel.
  for (const [x, z, a] of [
    [-0.219, 0.436, 0.38],
    [-0.067, 0.47, 0.62],
    [0.098, 0.454, 0.33],
  ])
    put(vane().scale(1, 0.74, 1), Stock.Vane, x, -0.578, z, 0, a);
  for (const s of [-1, 1]) put(cbox(0.06, 0.067, 0.267, 0.005), Stock.Pine, wheelX + s * 0.106, -0.547, 0.357);
  put(carve(pedestal, [-0.228, -0.01, -0.14], [0.228, 0.34, 0.14], h), Stock.Ochre, 0.5, -0.58, 0.324);
  for (const sign of [-1, 1]) {
    put(cyl(0.007, 0.021, sides), Stock.Plug, 0.5 + 0.1 * sign, -0.38, 0.424, PI / 2);
    put(cyl(0.007, 0.018, sides), Stock.Lime, 0.5 + 0.158 * sign, -0.49, 0.316);
  }
  tag(0.5, -0.527, 0.46, 518);
  return mergeGeometries(pieces);
}

export function patternBay(b: LevelBuilder, r: Run, width: number) {
  mount(b, r, r.length / 2, 'Pattern sets 427 and 518', (k) => makeBay(k, width));
}

export function mount(b: LevelBuilder, r: Run, x: number, name: string, build: (level: number) => G, material = patternFinish()) {
  // Static level workers discard b.live meshes. Keep them for the page and the node geometry checks.
  if (typeof self !== 'undefined' && typeof document === 'undefined') return;
  const at = r.at(x, 4.517, 0);
  // Keep all three index runs in the same GPU buffer. Only the active run draws.
  const tiers = [0, 1, 2].map(build);
  const counts = tiers.map((g) => g.index!.count);
  const mesh = new T.Mesh(mergeGeometries(tiers), material);
  mesh.position.set(...at);
  mesh.rotation.y = r.yaw;
  mesh.name = name;
  mesh.userData.noShadow = true;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const d = camera.position.distanceTo(mesh.position);
    const k = d < 5 ? 0 : d < 10 ? 1 : 2;
    mesh.geometry.setDrawRange(k === 0 ? 0 : k === 1 ? counts[0] : counts[0] + counts[1], counts[k]);
  };
  b.live(mesh, at);
}
