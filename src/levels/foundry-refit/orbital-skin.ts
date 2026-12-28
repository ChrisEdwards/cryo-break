import { Kit, at, cbox, front } from '../../render/models';
import { rise } from './inspection-layout';
import { ModelSkin, P } from '../../render/skin/model';
import type { Finish, SkinSpec } from '../../render/skin';
import type { RobotMats } from '../../render/robots';
import type { Object3D } from 'three';

const alloy: Finish = {
  color: '#737578',
  metal: 0.69,
  rough: 0.44,
  paint: false,
  dirt: 0.19,
  wear: 0.2,
  rust: 0,
  grain: 0.024,
  roughVar: 0.08,
  primer: [0.22, 0.2, 0.17],
  bare: [0.66, 0.64, 0.62],
};
function finish(share: string, color = alloy.color): SkinSpec {
  return {
    share,
    finish: { ...alloy, color },
    decal(p) {
      const { w, h } = p;
      if (Math.min(w, h) < 0.035) return;
      p.brushed(0, 0, w, h, w > h, 83);
      if (share === 'sill' || share === 'end' || share === 'rail' || share === 'bracket') {
        const edge = 0.006;
        p.fill('col', 'rgba(19,21,26,.72)', 0, 0, w, edge);
        p.fill('col', 'rgba(19,21,26,.54)', 0, h - edge, w, edge);
        for (const x of [0, w]) p.scuff(x, h / 2, 0.048, h, 0.73);
      }
      p.scratches(7, 0, 0, w, h, 0.065, 0.04, 0.25);
      if (share.startsWith('leg') && h > 0.25) {
        p.scuff(0.05, 0.17, 0.08, 0.062, 0.54);
        p.scratches(12, 0.01, 0.1, w - 0.02, 0.14, 0.048, 0.3, 0.18);
        // Frost grains collect against the lower socket.
        for (let i = 0; i < 1400; i++) {
          const x = p.r(0, w),
            y = h - p.r() ** 2 * (0.072 + 0.014 * Math.sin(80 * x));
          p.fill('col', 'rgba(225,236,250,.72)', x, y, 0.003, 0.003);
          p.fill('mat', '#dc1000', x, y, 0.003, 0.003);
        }
      }
      if (w > 0.14 && h > 0.09) {
        p.panel(0.009, 0.009, w - 0.018, h - 0.018, { wd: 0.003, bolts: true });
        if (share.startsWith('card') && p.axis === '+z') {
          p.grille(0.02, 0.03, w * 0.4, h - 0.06, 6, true);
          p.plate(w * 0.52, h * 0.26, w * 0.4, h * 0.52, ['0412', share.slice(-2)]);
        }
      } else if (w > 0.28) p.bolts(0.025, h / 2, w - 0.025, h / 2, Math.ceil(w / 0.14), 0.008);
    },
  };
}
function build(root: Object3D, m: RobotMats) {
  const k = new Kit();
  function bar(id: string, w: number, h: number, d: number, x: number, y: number, z: number, color?: string) {
    k.add(m.armor, at(P(cbox(w, h, d, 0.006), finish(id, color)), x, y, z));
  }
  for (const s of [-1, 1]) {
    bar('sill', 2.38, 0.107, 0.1, 0, 0.614, s * 0.788);
    bar('end', 0.11, 0.107, 1.484, s * 1.125, 0.614, 0);
    bar('shoe', 0.14, 0.096, 1.51, s * 0.55, 0.713, 0, '#696a6e');
    for (const t of [-1, 1]) {
      bar('leg' + s + t, 0.114, 0.295 + rise, 0.114, s * 1.125, 0.435 - rise / 2, t * 0.788);
      bar('rail', 1.77, 0.053, 0.056, 0, 1.68 + 0.39 * t, 0.518 * s);
      bar('bracket', 0.057, 0.75, 0.069, 0.54 * t, 1.68, 0.505 * s);
    }
    const end = P(
      front(
        [
          [-0.505, -0.32],
          [-0.426, -0.405],
          [0.426, -0.405],
          [0.505, -0.32],
          [0.505, 0.32],
          [0.426, 0.405],
          [-0.426, 0.405],
          [-0.505, 0.32],
        ],
        0.063,
        0.009,
      ),
      finish('bulkhead'),
    );
    k.add(m.armor, at(end, 0.877 * s, 1.68, 0, 0, Math.PI / 2));
  }
  bar('keel', 1.42, 0.31, 0.767, 0, 1.07, 0);
  bar('crown', 1.76, 0.069, 0.95, 0, 2.047, 0);
  bar('card-01', 0.307, 0.177, 0.254, -0.162, 1.457, 0.224, '#bbbdbd');
  bar('card-02', 0.229, 0.218, 0.27, -0.228, 1.682, 0.252, '#ceccc6');
  bar('card-03', 0.211, 0.145, 0.25, -0.211, 1.89, 0.245, '#acaead');
  bar('card-04', 0.176, 0.381, 0.222, 0.033, 1.775, 0.237, '#c9c7c3');
  bar('terminal', 0.095, 0.19, 0.22, 0.018, 1.45, 0.23, '#636567');
  bar('fuse', 0.153, 0.306, 0.19, 0.353, 1.692, 0.236, '#727678');
  bar('cap', 0.347, 0.383, 0.065, -0.712, 1.68, 0.54);
  k.into(root);
}
export const orbitalSkin = new ModelSkin('Orbital 0412', 1536, build, { edge: 0.21 });
