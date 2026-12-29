import { Quaternion, Vector3 } from 'three';
import { shopFlood } from './shop-flood';
import { steelDeck } from './deck-steel';
import { Group, Mesh } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { loose } from '../kit/live';
import { RING } from '../../render/materials/ring';
import { box, rod, tube } from '../kit/shape';
import { toolBoard } from './tool-board';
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
  let bay = 0;
  for (const r of runs(crib)) {
    if (![1, 2, 18].includes(r.edge)) continue;
    const n = Math.floor(r.length / 1.8),
      w = r.length / n;
    for (let i = 0; i < n; i++) {
      // The floor slopes under them. Each chest stands level at its high end, on a plinth down to the low one.
      const ground = [0.02, 0.98].flatMap((t) => [0.3, 0.84].map((d) => Math.max(0, Math.min(2, (r.at((i + t) * w, 0, d)[2] - 1.2) / 2.86)))),
        y = Math.max(...ground),
        drop = y - Math.min(...ground) + 0.04;
      const [x, , z] = r.at((i + 0.5) * w, 0, 0.36); // clear of the lining's ribs
      b.physics.addStaticBox(
        new Vector3(...r.at((i + 0.5) * w, y + (0.91 - drop) / 2, 0.48)),
        new Vector3(w / 2, (0.91 + drop) / 2, 0.37),
        new Quaternion().setFromRotationMatrix(r.matrix),
      );
      p.merge(toolBoard(w - 0.06, 3.0, bay++, drop), x, y, z, r.yaw);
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
