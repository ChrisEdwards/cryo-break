// Your street, and home.
import { CylinderGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import * as L from './layout';
import { block, box, ceiling, COOL, slab, throat, walls, WARM, zone } from './shell';

const { facing } = L;
export function street(b: LevelBuilder) {
  const S = L.STREET, H = L.HOME;
  zone(b, 'home', 'HOME', L.home, H.y, H.roof, L.at(44.4, 316.75, 12), facing(L.P(44.4, 316.75), L.P(50, 316.75)), ['street'], { quiet: true, amb: 1.1, sky: 0xffe2bd, ground: 0xa08468, cold: 0.25, rich: 0.25 }, () => {
    slab(b, L.home, H.y, 'path'); ceiling(b, L.home, H.roof);
    walls(b, L.home, H.y, H.roof, [[L.jambs(H.r0, L.homeDoor), 12, 12 + L.homeDoor.h]], 'lining');
    const y = H.y;
    // By the door: three spare suits on hooks, the last one small, over three empty cradles.
    for (const [r, h] of [[43.6, 1.7], [44.5, 1.7], [45.4, 1.05]]) { block(b, 'main', r - 0.3, r + 0.3, 313.75, 314.1, y + 2 - h, y + 2, false); block(b, 'drum', r - 0.35, r + 0.35, 313.7, 314.5, y, y + 0.3); }
    // Table, and the terminal's desk on the other wall.
    block(b, 'cover', 46, 47.2, 314.1, 315.5, y, y + 0.75);
    block(b, 'cover', 45.6, 47.6, 319.1, 319.85, y, y + 0.8); block(b, 'interactive', 46.3, 46.95, 319.62, 319.78, y + 0.95, y + 1.45, false);
    // A half wall, the parents' bed, and the bunk close enough to climb out of.
    block(b, 'lining', 48.9, 49.1, 313.6, 315.3, y, y + 1.2);
    block(b, 'soil', 50.6, 52.7, 313.8, 315.9, y, y + 0.5);
    block(b, 'interactive', 51, 53.1, 318.5, 319.8, y, y + 0.35); block(b, 'interactive', 51, 53.1, 318.5, 319.8, y + 1.45, y + 1.65);
    const m = L.at(52, 319.1, y + 2.3);
    blockMesh(b, 'cover', new CylinderGeometry(0.07, 0.07, 0.5, 10).translate(...m), false); blockMesh(b, 'cover', new CylinderGeometry(0.24, 0.24, 0.06, 16).translate(m[0], m[1], m[2]), false);
    b.lamp(L.at(48, 316.8, y + 2.7), 0xffc98a, 15, 9); b.lamp(L.at(52, 318.4, y + 1.4), 0xffb870, 5, 4);
  });
  const plan = [...L.arc(L.COMMONS.r, L.arch.a, L.arch.b), ...L.arc(S.r0, L.arch.b, S.b), ...L.arc(46.6, S.a, S.b, [], 2).reverse()] as L.Outline;
  zone(b, 'street', 'YOUR STREET', plan, S.y, S.roof, L.at(39, 246, 12), facing(L.P(39, 246), L.P(39, 258)), ['commons', 'home'], { amb: 0.75, fogDensity: 0.01, sky: 0xcfd6e6 }, () => {
    slab(b, L.street, S.y, 'path'); ceiling(b, L.street, S.roof);
    walls(b, L.street, S.y, S.roof, [
      [L.jambs(S.r0, L.arch), 12, 12 + L.arch.h], [L.jambs(S.r1, L.homeDoor), 12, 12 + L.homeDoor.h],
      ...L.ALCOVES.map(({ d }) => [L.jambs(S.r1, d), 12, 12 + d.h] as [[L.Point, L.Point], number, number]),
    ], 'lining');
    throat(b, L.jambs(S.r0, L.arch), L.jambs(L.COMMONS.r, L.arch), 12, 12 + L.arch.h);
    throat(b, L.jambs(S.r1, L.homeDoor), L.jambs(H.r0, L.homeDoor), 12, 12 + L.homeDoor.h);
    for (const { d, deep } of L.ALCOVES) {
      const room = L.sector(S.r1, S.r1 + deep, d.a, d.b, [d.a, d.b]);
      slab(b, room, 12, 'path'); ceiling(b, room, 12 + d.h);
      walls(b, room, 12, 12 + d.h, [[L.jambs(S.r1, d), 12, 12 + d.h]], 'lining');
    }
    for (const a of [263, 264.6, 266.2]) box(b, 'drum', 45.4, a, 12, 1, 1.1, 0.9);
    box(b, 'interactive', 44.2, 285, 12, 0.7, 0.45, 0.7); box(b, 'blueCard', 43.6, 287.4, 12, 0.5, 0.35, 0.5); box(b, 'cover', 44.9, 287, 12, 1.6, 0.6, 0.8);
    for (let a = 253; a < 331; a += 6) for (const r of [S.r0 + 0.22, S.r1 - 0.22]) if (!(r > 40 && [264.5, 286, 316.7].some((t) => Math.abs(t - a) < 5))) box(b, 'main', r, a, 12, 1.5, 2.4, 0.12, false);
    b.lamp(L.at(43.6, 264.5, 14.4), COOL, 5, 5); b.lamp(L.at(43.4, 286, 14.4), WARM, 5, 5);
  });
}
