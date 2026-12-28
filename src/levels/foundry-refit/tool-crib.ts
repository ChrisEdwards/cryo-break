import { Quaternion, Vector3 } from 'three';
import { shopFlood } from './shop-flood';
import { steelDeck } from './deck-steel';
import { Group, Mesh } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { loose } from '../kit/live';
import { RING } from '../../render/materials/ring';
import { box, rod, tube, turn } from '../kit/shape';
import { deck } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { quads } from '../shared/blockout-round';
import { lining } from './lining';
import { coldWisp } from './quench-vent';
import { crib, cribRim, arch } from './layout';
import type { strip } from './shell';
const { PI } = Math;
// Both jaws pivot at the brass trunnions. The issued loadout also opens them on re-entry.
export class Cradle extends Group {
  issued = () => false;
  private open = 0;
  private mist = coldWisp();
  private jaws: Mesh[] = [];
  constructor() {
    super();
    this.position.set(...arch);
    for (const s of [-1, 1]) {
      const jaw = new Part();
      jaw.add(
        'brass',
        rod(0.115, 0.22, 16)
          .rotateX(PI / 2)
          .translate(0, 0, -0.11),
      );
      jaw.add(
        'cutSteel',
        tube(
          [
            [0, 0, 0],
            [s * 0.1, -0.19, 0],
            [s * 0.08, -0.44, 0],
            [-s * 0.04, -0.56, 0],
          ],
          0.064,
          10,
        ),
        { frost: 0.32 },
      );
      jaw.add(
        'rubber',
        box(0.127, 0.18, 0.19, 0.033)
          .rotateZ(-s * 0.4)
          .translate(-s * 0.038, -0.52, 0),
      );
      const mesh = new Mesh(loose(jaw));
      mesh.userData.mat = RING;
      mesh.position.set(s * 0.33, 0.75, 0);
      this.jaws.push(mesh);
      this.add(mesh);
    }
    this.mist.rotation.z = PI;
    this.mist.scale.set(0.69, 0.61, 0.46);
    this.mist.position.y = 0.34;
    this.mist.userData.treatAsOpaque = true;
    this.add(this.mist);
  }
  tick(dt: number) {
    this.mist.material.uniforms.age.value += dt;
    this.open = Math.min(1, this.open + dt * (this.issued() ? 3.7 : 0));
    this.jaws.forEach((jaw, i) => (jaw.rotation.z = (2 * i - 1) * 0.94 * this.open * this.open * (3 - 2 * this.open)));
  }
}
function board(w: number, h: number) {
  const p = new Part();
  p.add('hullBlack', box(w, h, 0.16).translate(0, h / 2, 0));
  p.add('charcoal', box(w - 0.09, h - 0.88, 0.07).translate(0, h / 2 + 0.29, 0.101));
  for (let j = 0; j < 3; j++) {
    p.add('steel', box(w - 0.05, 0.196, 0.53).translate(0, 0.16 + 0.219 * j, 0.264));
    for (const s of [-1, 1]) {
      p.add('brass', box(0.26, 0.069, 0.046).translate((s * w) / 4, 0.16 + 0.219 * j, 0.55));
      p.add('rubber', box(0.18, 0.032, 0.016).translate((s * w) / 4, 0.16 + 0.219 * j, 0.576));
    }
  }
  p.add('railSteel', box(w, 0.083, 0.64).translate(0, 0.77, 0.29));
  p.add('steel', box(w, 0.118, 0.43).translate(0, h - 0.081, 0.145));
  p.lens(box(w * 0.87, 0.024, 0.079).translate(0, h - 0.15, 0.274), 0xffddb0, 1.8);
  for (let k = 0; k < 7; k++) {
    const x = ((k - 3) * w) / 8,
      y = h - 0.47 - (k % 3) * 0.061,
      len = 0.49 + (k % 4) * 0.11;
    p.add(
      'brass',
      rod(0.024, 0.133, 8)
        .rotateX(PI / 2)
        .translate(x, y, 0.136),
    );
    for (const outline of [true, false]) {
      if (!outline && k === 4) continue;
      const z = outline ? 0.143 : 0.2,
        paint = outline ? 'cream' : 'cutSteel',
        r = outline ? 0.033 : 0.023;
      p.add(
        paint,
        tube(
          [
            [x, y - 0.068, z],
            [x, y - len, z],
          ],
          r,
          8,
        ),
      );
      p.add(
        paint,
        turn(
          [
            [0.044, 0],
            [0.081, 0],
            [0.081, 0.018],
            [0.044, 0.018],
            [0.044, 0],
          ],
          12,
        )
          .rotateX(PI / 2)
          .translate(x, y, z),
      );
      for (const d of [-1, 1])
        p.add(
          paint,
          tube(
            [
              [x, y - len, z],
              [x + d * 0.058, y - len - 0.059, z],
              [x + d * 0.056, y - len - 0.143, z],
            ],
            r,
            7,
          ),
        );
    }
  }
  return p;
}
export function toolCrib(b: LevelBuilder, gaps: Opening[], surface: ReturnType<typeof strip>) {
  lining(b, 'crib', crib, 0, 6, gaps, 'clean', 0.4);
  const floor = steelDeck(b, {
    name: 'tool-floor',
    outline: crib,
    levels: [0, 2],
  });
  deck(b, floor, cribRim, 2, 2.3);
  b.geo(floor, quads([...surface.top, ...surface.ramps, ...surface.sides]));
  const p = new Part();
  for (const r of runs(crib)) {
    if (![1, 2, 18].includes(r.edge)) continue;
    const n = Math.floor(r.length / 1.8),
      w = r.length / n;
    for (let i = 0; i < n; i++) {
      const [x, , z] = r.at((i + 0.5) * w, 0, 0.12);
      const y = Math.max(0, Math.min(2, (z - 1.2) / 2.86));
      b.physics.addStaticBox(
        new Vector3(...r.at((i + 0.5) * w, y + 0.39, 0.42)),
        new Vector3(w / 2, 0.47, 0.31),
        new Quaternion().setFromRotationMatrix(r.matrix),
      );
      p.merge(board(w - 0.06, 3.16), x, y, z, r.yaw);
      if (i === 1) p.lamp(...r.at((i + 0.5) * w, y + 2.62, 1.36), 0xffd4a0, 19, 8);
    }
  }
  for (const s of [-1, 1]) {
    const x = -69 + s * 2;
    p.add('foundryOrange', box(0.32, 3.61, 0.34, 0.051).translate(x, 3.805, 8.45), { wear: 0.86 });
    for (const y of [2.15, 5.3]) p.add('railSteel', box(0.48, 0.24, 0.5, 0.04).translate(x, y, 8.45));
    p.add(
      'brass',
      tube(
        [
          [x, 4.2, 8.63],
          [x, 5, 8.63],
          [x - s * 0.61, 5.55, 8.63],
        ],
        0.039,
      ),
    );
  }
  {
    const z = 8.45,
      w = 2;
    p.add(
      'foundryOrange',
      tube(
        [
          [-69 - w, 5.15, z],
          [-69 - w * 0.72, 5.61, z],
          [-69, 5.77, z],
          [-69 + w * 0.72, 5.61, z],
          [-69 + w, 5.15, z],
        ],
        0.173,
        8,
      ),
    );
  }
  p.add('hullBlack', rod(0.64, 0.43, 32).translate(-69, 5.22, 8.45));
  p.lens(rod(0.52, 0.038, 32).translate(-69, 5.18, 8.45), 0xd3f6ff, 3);
  p.add('steel', rod(0.145, 1.28, 16).translate(-69, 3.88, 8.45), { frost: 0.37 });
  p.add('foundryOrange', box(0.95, 0.21, 0.27, 0.042).translate(-69, 3.91, 8.45));
  p.decal({ kind: 'plate', title: 'Q-10', lines: ['QUENCH'], w: 0.36, h: 0.16 }, -69, 3.91, 8.59);
  p.add(
    'hoseBraid',
    tube(
      Array.from({ length: 70 }, (_, i): V3 => [-69 + 0.42 * Math.cos(i * 0.39), 5.16 - i * 0.017, 8.45 + 0.39 * Math.sin(i * 0.39)]),
      0.036,
      8,
    ),
    { frost: 0.3 },
  );
  p.lamp(-69, 4.27, 9.21, 0xc8f5ff, 12, 5);
  p.place(b, [0, 0, 0]);
  shopFlood(b, [-76.25, 4.85, 5.3], [-69, 1.3, 4], 340, 0.51, 12, 6);
  shopFlood(b, [-67.45, 4.7, 1.6], [-74, 0, 2.6], 285, 0.47, 11, 6);
  const clamp = new Cradle();
  b.live(clamp, arch, (dt) => clamp.tick(dt));
}
