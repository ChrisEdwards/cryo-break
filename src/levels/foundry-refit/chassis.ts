import { stand } from './load-test';
import { type BufferGeometry, Group, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { Kit, at, cbox, cyl, front, lathe, torus } from '../../render/models';
import { ModelSkin, P } from '../../render/skin/model';
import type { Finish, SkinSpec } from '../../render/skin';
import type { RobotMats } from '../../render/robots';
import { repair, feet, span } from './layout';

const { PI, cos, sin } = Math;
const enamel: Finish = {
  color: '#9e5120',
  rough: 0.76,
  metal: 0.12,
  paint: true,
  wear: 0.76,
  dirt: 0.6,
  rust: 0.46,
  grain: 0.015,
  roughVar: 0.1,
  primer: [0.28, 0.12, 0.06],
  bare: [0.63, 0.62, 0.59],
};
const iron: Finish = { ...enamel, color: '#4d5051', paint: false, metal: 0.59, rough: 0.56 };
const chrome: Finish = { ...iron, color: '#c4c7c7', metal: 0.81, rough: 0.61, dirt: 0.25 };
const hose: Finish = { ...iron, color: '#202125', metal: 0.06, rough: 0.66 };
function casting(share: string, finish = enamel): SkinSpec {
  return {
    share,
    finish: share === 'sill' || share === 'bed' ? { ...finish, color: '#81401c', dirt: 0.97, wear: 0.87 } : finish,
    decal(p) {
      if (Math.min(p.w, p.h) < 0.08) return;
      if ((share === 'sill' || share === 'bed') && p.side) {
        for (let i = 0; i < 11; i++)
          p.oil(p.w * (0.12 + (0.75 * (i % 4)) / 4) + 0.014 * sin(i), p.h * (0.86 - 0.06 * (i % 3)), 0.018 + 0.012 * cos(i), 0.56);
      }
      p.scratches(9, 0, 0, p.w, p.h, 0.085, 0.12, 0.65);
      if (p.w > 0.55) {
        p.weld(0.072, 0.01, 0.072, p.h - 0.01, 0.009);
        p.bolts(0.12, 0.045, p.w - 0.12, 0.045, Math.ceil(p.w / 0.23), 0.017);
        if (share === 'sill' && p.side) p.text('HX-8  /  07', p.w / 2, p.h / 2, 0.067, '#27221d', { align: 'center' });
      }
      if (p.h > 0.26) {
        p.oil(0.05, 0.045, 0.016, 0.45);
        p.bolts(p.w / 2, 0.05, p.w / 2, p.h - 0.05, 3, 0.021);
      }
    },
  };
}
function round(share: string, finish = iron): SkinSpec {
  return {
    share,
    finish: share === 'sill' || share === 'bed' ? { ...finish, color: '#81401c', dirt: 0.97, wear: 0.87 } : finish,
    map: 'wrap',
    decal(p) {
      if (p.axis === 'wrap') p.brushed(0, 0, p.w, p.h, true);
      else if (p.w > 0.25)
        for (let i = 0; i < 10; i++) p.bolt(p.w * (0.5 + 0.4 * cos((i * PI) / 5)), p.h * (0.5 + 0.4 * sin((i * PI) / 5)), 0.019);
    },
  };
}
export const stations = span(174, 214, 5);
export const loads = [
  ...stations.map((a, i) => ({
    a: a === 190 ? 188.5 : a,
    r: a === 190 ? 53.5 : 56,
    y: a === 190 ? 2.15 : [5.43, 4.05, 0, 5.12, 4.34, 4.82][i],
    stage: [2, 1, 1, 0, 2, 0][i],
  })),
  // Two waiting loads over clear deck. Even the lowest hook clears a full jump.
  { a: 166, r: 56, y: 4.19, stage: 1 },
  { a: 202, r: 51, y: 2.85, stage: 2 },
];
// Local X across the line, Y up, Z along the track. The pins stay in the
// same sockets whether a frame is stripped, plumbed or carrying its jaws.
function assemble(_root: Object3D, m: RobotMats) {
  const frame = new Kit(),
    hydraulics = new Kit(),
    jaws = new Kit();
  const add = (...gs: BufferGeometry[]) => frame.add(m.armor, ...gs);
  for (const s of [-1, 1]) {
    add(
      at(P(cbox(2.29, 0.26, 0.25, 0.05), casting('sill')), 0, -0.48, s * 0.78),
      at(P(cbox(1.96, 0.19, 0.2, 0.035), casting('crown')), 0, 0.76, s * 0.76),
      at(P(cbox(0.38, 0.36, 2.04, 0.065), casting('bed')), s * 1.03, -0.59, 0),
      at(P(cbox(0.19, 0.2, 1.62, 0.035), casting('lintel')), s * 0.79, 0.74, 0),
      at(P(torus(0.116, 0.045, 6, 16), { share: 'eye', finish: iron }), s * 0.78, 0.9, 0),
    );
    for (const t of [-1, 1]) {
      add(
        at(P(cbox(0.21, 1.32, 0.22, 0.039), casting('post')), s * 0.935, 0.12, t * 0.765, 0, 0, s * 0.2),
        at(
          P(
            front(
              [
                [-0.22, -0.2],
                [0.22, -0.2],
                [0.21, 0.1],
                [0.07, 0.32],
                [-0.13, 0.32],
              ],
              0.11,
              0.023,
            ),
            casting('gusset'),
          ),
          s * 1.02,
          -0.43,
          t * 0.91,
        ),
        at(P(cyl(0.245, 0.44, 20), round('socket', enamel)), s * 1.138, -0.49, t * 0.78, 0, 0, PI / 2),
        at(
          P(
            lathe(
              [
                [0.15, 0],
                [0.24, 0],
                [0.24, 0.055],
                [0.15, 0.055],
                [0.15, 0],
              ],
              24,
            ),
            round('ring'),
          ),
          s * 1.35,
          -0.49,
          t * 0.78,
          0,
          0,
          (-s * PI) / 2,
        ),
        at(P(cyl(0.14, 0.045, 16), round('plug', hose)), s * 1.36, -0.49, t * 0.78, 0, 0, PI / 2),
      );
      for (const [x, y] of [
        [1.06, -0.48],
        [0.81, 0.75],
      ]) {
        add(
          at(P(cyl(0.078, 0.087, 12), round('boss')), s * x, y, t * (y > 0 ? 0.89 : 0.96), PI / 2),
          at(P(cyl(0.051, 0.034, 6), { share: 'nut', finish: chrome }), s * x, y, t * (y > 0 ? 0.948 : 1.011), PI / 2),
        );
      }
      hydraulics.add(
        m.armor,
        at(P(cbox(0.42, 0.15, 0.26, 0.035), casting('cylinder-seat', iron)), s * 0.68, 0.645, t * 0.56),
        at(P(cbox(0.41, 0.16, 0.27, 0.028), casting('cylinder-base')), s * 0.75, -0.4, t * 0.57),
        at(P(cyl(0.085, 0.12), round('gland')), s * 0.657, 0.205, t * 0.57, 0, 0, s * 0.13),
        at(P(cyl(0.106, 0.56), round('sleeve')), s * 0.7, -0.11, t * 0.57, 0, 0, s * 0.13),
        at(P(cyl(0.064, 0.55), round('shaft', chrome)), s * 0.64, 0.415, t * 0.57, 0, 0, s * 0.13),
        at(P(cyl(0.12, 0.09), round('seal', enamel)), s * 0.675, 0.14, t * 0.57),
      );
    }
    add(at(P(cbox(0.16, 0.18, 1.54, 0.021), casting('manifold', iron)), s * 0.087, -0.59, 0));
    for (let i = 0; i < 4; i++) {
      const cable = torus(0.39, 0.036, 6, 14, PI).scale(1, 0.57 + i * 0.085, 1);
      hydraulics.add(m.armor, at(P(cable, { finish: hose, share: 'loom' + i }), s * 0.48, -0.59, 0.47 - i * 0.26, 0, 0, PI));
    }
    jaws.add(
      m.armor,
      at(
        P(
          front(
            [
              [-0.17, 0.21],
              [0.14, 0.21],
              [0.38, -0.16],
              [0.48, -0.49],
              [0.42, -0.89],
              [0.25, -1.18],
              [0.01, -1.29],
              [0.19, -0.86],
              [0.21, -0.5],
              [-0.14, -0.1],
            ],
            0.17,
            0.027,
          ),
          casting('jaw', iron),
        ),
        s * 0.84,
        -0.42,
        1.12,
        0,
        s < 0 ? PI : 0,
      ),
      at(P(cyl(0.184, 0.28, 16), round('jaw-pin', chrome)), s * 0.84, -0.42, 1.13, PI / 2),
    );
  }
  add(at(P(cbox(0.8, 0.09, 1.65, 0.019), casting('belly', iron)), 0.36, -0.79, 0));
  for (const z of [-0.55, 0.55]) add(at(P(cbox(2.06, 0.14, 0.18, 0.017), casting('cross', iron)), 0, -0.68, z));
  return [frame, hydraulics, jaws];
}
export const chassisSkin = new ModelSkin('HX carrier', 1536, assemble, { edge: 0.51 });
export class StrippedLoaders extends Group {
  constructor() {
    super();
    const d = new MeshStandardMaterial(),
      pose = new Object3D();
    const kits = chassisSkin.build(this, { armor: d, dark: d, steel: d, rubber: d, eye: d });
    for (const [stage, kit] of kits.entries()) {
      const mesh = kit.into()[0],
        batch = new InstancedMesh(mesh.geometry, d, loads.length + 1);
      batch.count = 0;
      for (const load of [...loads, stand]) {
        if (load.stage < stage) continue;
        const { a, r, y } = load;
        pose.position.set(...feet(repair(a, r), y));
        pose.rotation.y = (-a * PI) / 180 + (load === stand ? PI / 2 : load.stage === 2 ? PI : 0);
        pose.updateMatrix();
        batch.setMatrixAt(batch.count++, pose.matrix);
      }
      batch.castShadow = batch.receiveShadow = true;
      this.add(batch);
    }
  }
  dress() {
    const { paint } = chassisSkin.materials();
    // Bare chips and fasteners share the atlas. Roll off their specular
    // peaks together without flattening the shadows inside the frame.
    paint.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float excess=max(0.,peak-.32);
      outgoingLight*=(peak-excess+excess/(1.+excess*2.35))/max(peak,.00001);
      #include <opaque_fragment>`,
      );
    };
    for (const batch of this.children) if (batch instanceof InstancedMesh) batch.material = paint;
  }
}
