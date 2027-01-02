// Habitation's checkerboard past the yellow line: behind the walls, the terminal and the tube.
import { CylinderGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, ICE_WINDOW } from '../shared/blockout';
import { between, quads, railing, type Quad } from '../shared/blockout-round';
import * as L from './layout';
import { block, box, ceiling, COOL, floor, light, radialRail, rail, RED, slab, throat, walls, WARM, WORK, zone } from './shell';

const { facing } = L;
export function behind(b: LevelBuilder) {
  const W = L.WALLS;
  zone(b, 'walls', 'BEHIND THE WALLS', L.walls, W.low, W.roof1, L.at(36, 49, 20), facing(L.P(36, 49), L.P(37, 60)), ['commons', 'terminal'], { amb: 0.85, fogDensity: 0.012, fog: 0x2b3038, cold: 0.6 }, () => {
    throat(b, L.jambs(W.r0, L.serviceDoor), L.jambs(L.COMMONS.r, L.serviceDoor), 20, 20 + L.serviceDoor.h);
    floor(b, { r0: 30.9, r1: 47.1, a: 46, b: 58, y0: 20, thick: 2.4, role: 'drum' });
    floor(b, { r0: 30.9, r1: W.split, a: 58, b: 65, y0: 20, y1: 18, thick: 0.4 });
    const [c0, c1, c2, c3] = [L.C(39.5, -17), L.C(39.5, 17), L.C(43.1, 17), L.C(43.1, -17)];
    slab(b, [...L.arc(30.9, 65, 66), L.C(30.9, -17), L.C(30.9, 17), ...L.arc(30.9, 122, 121).reverse(), ...L.arc(W.split, L.bearing(...c1), 121).reverse(), c1, c0, ...L.arc(W.split, 65, L.bearing(...c0)).reverse()], 18, 'drum', 0.4);
    // The raised walk: along the outer side, past the fans.
    slab(b, [...L.arc(W.split, 58, L.bearing(...c0)), c1, ...L.arc(W.split, L.bearing(...c1), 128.8), ...L.arc(47.1, L.bearing(...c2), 128.8).reverse(), c2, c3, ...L.arc(47.1, 58, L.bearing(...c3)).reverse()], 20, 'stair', 2.4);
    floor(b, { r0: 30.9, r1: W.split, a: 121, b: 160, y0: 18, y1: 28, thick: 0.5 });
    floor(b, { r0: W.split, r1: 47.1, a: 128.8, b: 160, y0: 20, y1: 28, thick: 0.5 });
    floor(b, { r0: 30.9, r1: 47.1, a: 160, b: 171, y0: 28, thick: 0.5, role: 'drum' });
    throat(b, L.jambs(W.r0, L.toTerminal), L.jambs(L.TERMINAL.r, L.toTerminal), 28, 32);
    walls(b, L.walls, 17.5, W.roof1, [[L.jambs(W.r0, L.serviceDoor), 20, 20 + L.serviceDoor.h], [L.jambs(W.r0, L.toTerminal), 28, 32]], 'tank');
    // The roof follows the climb.
    const near: L.Outline = [...L.arc(30.9, 46, 66), L.C(30.9, -17), L.C(30.9, 17), ...L.arc(30.9, 122, 121).reverse(), ...L.arc(47.1, 46, 121).reverse()];
    ceiling(b, near, W.roof0);
    floor(b, { r0: 30.9, r1: 47.1, a: 121, b: 160, y0: W.roof0 + 0.25, y1: W.roof1 + 0.25, thick: 0.25, role: 'ceiling' });
    ceiling(b, L.sector(30.9, 47.1, 160, 171), W.roof1);
    const railAt: V3[] = [...L.bearings(60, L.bearing(...c0), [], 4).map((a) => L.at(W.split + 0.07, a, 20)), L.chamberAt(39.57, 0, 20), ...L.bearings(L.bearing(...c1), 126, [], 4).map((a) => L.at(W.split + 0.07, a, 20))];
    railing(b, railAt, { parapet: 0 });
    // The yellow line, just past the door.
    block(b, 'amberCard', L.YELLOW_LINE, L.YELLOW_LINE + 0.35, 46.2, 52.5, 20, 20.012, false);
    // Fans, face on to the walk, and one ahead at the chamber's far end.
    for (const s of [-12, -4, 4, 12]) {
      const g = new CylinderGeometry(2.2, 2.2, 0.35, 28).rotateZ(Math.PI / 2).rotateY(-4 * Math.PI / 180).translate(...L.chamberAt(42.8, s, 23.2));
      blockMesh(b, 'drum', g, false);
    }
    for (const [out, s, h] of [[33, -9, 2.2], [37, -3, 1.1], [33, 4, 2.2], [37.2, 10, 1.1]]) { const [x, y, z] = L.chamberAt(out, s, 18); blockMesh(b, 'cover', new CylinderGeometry(1, 1, h, 10).translate(x, y + h / 2, z)); }
    for (const a of [134, 148]) block(b, 'cover', 38.6, 39.6, a, a + 2, L.climb(a) - 0.3, L.climb(a + 2) + 1);
    for (const [r, a, y] of [[37, 52, 26], [38, 78, 26], [38, 94, 26], [38, 110, 26], [39, 126, 27], [39, 142, 30.5], [39, 156, 33], [38, 166, 33.6]]) light(b, r, a, y, WORK, 20, 13);
  });
}

export function terminal(b: LevelBuilder) {
  const M = L.TERMINAL, drum = L.circle(M.skylight);
  zone(b, 'terminal', 'TRAM TERMINAL', L.terminal, M.floor, 80, L.at(21.5, 165.5, 28), facing(L.P(21.5, 165.5), [0, 0]), ['walls'], { amb: 1.25, fogDensity: 0.005 }, () => {
    const all = { a: 0, b: 360, step: 5 };
    floor(b, { ...all, r0: 4.8, r1: M.r + 0.1, y0: 28, thick: 0.6 });
    floor(b, { r0: M.in0, r1: M.in1, a: 175, b: 232, y0: 28, y1: 33, over: 28 });
    floor(b, { r0: M.in0, r1: M.r + 0.1, a: 232, b: 420, y0: 33, thick: 0.5, role: 'path' });
    floor(b, { r0: M.land0, r1: M.in0, a: 246, b: 262, y0: 33, thick: 0.5, role: 'path' });
    floor(b, { r0: M.land0, r1: M.in0, a: 262, b: 345, y0: 33, y1: 37, thick: 0.45 });
    floor(b, { r0: M.ring, r1: M.in0, a: 345, b: 363, y0: 37, thick: 0.5, role: 'stair' });
    floor(b, { ...all, r0: 4.9, r1: M.ring, y0: 37, thick: 0.5, role: 'stair' });
    ceiling(b, L.terminal, M.roof, [drum]);
    walls(b, L.terminal, 28, M.roof, [[L.jambs(M.r, L.toTerminal), 28, 32]], 'lining');
    // Rails: the climb, the gallery, the second climb and the boarding ring.
    rail(b, M.in0 + 0.07, 187, 232, 28 + 5 * 12 / 57, 33); rail(b, M.in1 - 0.07, 187, 232, 28 + 5 * 12 / 57, 33);
    radialRail(b, M.in1, M.r - 0.2, 232.2, 33);
    rail(b, M.in0 + 0.07, 232, 246, 33); rail(b, M.in0 + 0.07, 265, 419.8, 33); radialRail(b, M.in0, M.r - 0.2, 419.8, 33);
    rail(b, M.land0 + 0.07, 246, 262, 33); radialRail(b, M.land0, M.in0, 246.2, 33); rail(b, M.land0 + 0.07, 262, 345, 33, 37);
    radialRail(b, M.ring, M.land0, 345.2, 37); rail(b, M.in0 - 0.07, 345, 363, 37); radialRail(b, M.ring, M.in0, 362.8, 37); rail(b, M.ring - 0.07, 363, 705, 37);
    // The tube, clear glass from the floor up through the roof, and its doorway on the platform.
    const { doors } = L.TRAM, glass = (y0: number, y1: number, a: number, c: number) => {
      const g: Quad[] = [];
      for (const list of [L.bearings(a, c)]) for (let i = 1; i < list.length; i++) g.push([L.at(M.tube, list[i - 1], y0), L.at(M.tube, list[i], y0), L.at(M.tube, list[i], y1), L.at(M.tube, list[i - 1], y1)]);
      blockMesh(b, ICE_WINDOW, quads(g.flatMap((f) => [f, [f[3], f[2], f[1], f[0]] as Quad])));
    };
    glass(28, 37, 0, 360); glass(37, 41, doors.b, doors.a + 360); glass(41, 80, 0, 360);
    for (const a of [doors.a, doors.b]) box(b, 'main', M.tube, a, 37, 0.4, 4.1, 0.5);
    for (let a = 15; a < 360; a += 45) { const [x, y, z] = L.at(10, a, 28); blockMesh(b, 'main', new CylinderGeometry(0.4, 0.4, 8.5, 12).translate(x, y + 4.25, z)); }
    for (let a = 250; a < 420; a += 28) { const [x, y, z] = L.at(18.6, a, 28); blockMesh(b, 'main', new CylinderGeometry(0.4, 0.4, 4.5, 12).translate(x, y + 2.25, z)); }
    // The drum in the roof: you watch the tram's lights come down it.
    walls(b, drum, M.roof, 80, [], 'vault'); ceiling(b, drum, 80, [L.circle(M.tube - 0.2)]);
    // Ticket hall: benches, two kiosks, a luggage counter.
    for (const [r, a, c] of [[14, 150, 162], [14, 200, 212], [19.6, 100, 110], [14, 100, 112], [14, 320, 332]]) block(b, 'cover', r, r + 1, a, c, 28, 29);
    for (const [r, a] of [[19, 130], [20, 80], [20, 265], [19.5, 330]]) box(b, 'cover', r, a, 28, 3, 2.6, 2.2);
    for (const a of [270, 310, 400]) block(b, 'cover', 21.6, 22.6, a, a + 5, 33, 34);
    for (let i = 1; i < L.GALLERY_RAIL.length; i++) blockMesh(b, 'interactive', between(L.GALLERY_RAIL[i - 1], L.GALLERY_RAIL[i], 0.07, 6), false);
    for (let a = 30; a < 360; a += 60) light(b, 19, a, M.roof, COOL, 44, 18);
    for (const a of [80, 200, 320]) b.lamp(L.at(15, a, 32), WARM, 20, 14);
    b.lamp([0, 40.4, 0], RED, 8, 9);
    b.gravLift(...L.TERMINAL_PADS[0]);
    b.data.triggers.push({ id: 'exit', min: [-3.2, M.board - 0.5, -3.2], max: [3.2, M.board + 3, 3.2], once: true });
  });
}
/** Everything past the service door's wall, in the order it is walked. */
export function high(b: LevelBuilder) {
  behind(b);
  terminal(b);
}
