// Habitation as a checkerboard: every room from the freight lift to the tram, joined up. No dressing (docs/level-4/blockout.md).
import { collidersOnly } from '../kit/paint';
import { deckSkin } from '../foundry-refit/freight-shaft';
import { FREIGHT } from '../foundry-refit/layout';
import { CylinderGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, ICE_WINDOW, registerBlockout } from '../shared/blockout';
import { between, quads, railing, type Quad } from '../shared/blockout-round';
import * as L from './layout';
import { block, box, ceiling, feet, floor, rail, slab, throat, walls, zone } from './shell';
import { fights } from './crews';

const WARM = 0xffd9a8, COOL = 0xcfe0ff, WORK = 0xfff0d8, RED = 0xff5a48;
const radialRail = (b: LevelBuilder, r0: number, r1: number, a: number, y: number) => railing(b, [L.at(r0, a, y), L.at(r1, a, y)], { parapet: 0 });
/** A strip of light in a ceiling, with the lamp that it stands for. */
function light(b: LevelBuilder, r: number, a: number, y: number, color = COOL, intensity = 26, dist = 15) {
  const [x, , z] = L.at(r, a, y);
  b.glow(new CylinderGeometry(0.5, 0.5, 0.06, 16).translate(x, y - 0.05, z), color, 2.4);
  b.lamp([x, y - 0.8, z], color, intensity, dist);
}

function arrival(b: LevelBuilder) {
  const { x, z } = L.LIFT, roof = FREIGHT.roof - FREIGHT.receiving;
  zone(b, 'lift', 'FREIGHT LIFT', L.shaft, -1, roof, [x, 0, z], facing([x, z], [9.8, 43.7]), ['receiving', 'dining'], { cold: 0.35 }, () => {
    deckSkin().place(b, [x, -0.288, z], Math.PI / 2);
    // The ride draws the shell and apron. One unbroken collider runs right to the throat.
    collidersOnly(b, () => {
      slab(b, L.shaft, 0);
      walls(b, L.shaft, 0, roof, [[L.GATE, 0, L.GATE_HEIGHT]]);
      ceiling(b, L.shaft, roof);
    });
    b.lamp([x, 4.8, z], WORK, 42, 18);
  });
  zone(b, 'receiving', 'RECEIVING', [...L.receiving, L.GATE[1], L.GATE[0]], 0, L.RECEIVING.roof, L.at(43, 21, 0), facing(L.P(43, 21), L.P(41, 42)), ['lift', 'dining'], {}, () => {
    const { roof, dock } = L.RECEIVING;
    slab(b, L.receiving, 0);
    ceiling(b, L.receiving, roof);
    walls(b, L.receiving, 0, roof, [[L.GATE_WALL, 0, L.GATE_HEIGHT], [L.TO_DINING[0], 0, 4]]);
    throat(b, L.GATE, L.GATE_WALL, 0, L.GATE_HEIGHT);
    throat(b, ...L.TO_DINING, 0, 4);
    // The loading platform along the hull, and the way up on to it.
    floor(b, { r0: 47.4, r1: 53, a: 20.5, b: 25.5, y0: 0, y1: dock, over: 0 });
    floor(b, { r0: 47.4, r1: 53, a: 25.5, b: 43, y0: dock, over: 0, role: 'stair' });
    // Luggage in cages, bedding on pallets, a scale and the queue rails.
    for (const [a, h] of [[29, 2.2], [33, 1.5], [37.5, 2.2]]) box(b, 'cover', 51, a, dock, 2.4, h, 2);
    box(b, 'cover', 33.2, 21, 0, 2.6, 1.1, 3.4); box(b, 'cover', 32.2, 35.5, 0, 2.4, 2, 2.4); box(b, 'drum', 44.6, 31, 0, 2.2, 0.35, 2.2);
    for (const a of [26, 30]) railing(b, [L.at(31.5, a, 0), L.at(36, a, 0)], { parapet: 0 });
    for (const a of [24, 36]) light(b, 42, a, roof, WORK);
  });
}

function dining(b: LevelBuilder) {
  const D = L.DINING;
  zone(b, 'dining', 'DINING HALL', L.dining, 0, D.roof, L.at(42.5, 47.2, 0), facing(L.P(42.5, 47.2), L.P(43, 60)), ['receiving', 'commons', 'lift'], { amb: 1.35 }, () => {
    slab(b, L.sector(30, 53.5, 45, 48), 0);
    floor(b, { r0: 29.9, r1: D.split0, a: 48, b: 96, y0: 0 });
    floor(b, { r0: 29.9, r1: D.split0, a: 96, b: 115, y0: 0, y1: 4, over: -0.35 });
    floor(b, { r0: D.split0, r1: D.walk, a: 48, b: 52, y0: 0, y1: 1, over: -0.35, step: 2 });
    floor(b, { r0: D.split0, r1: D.walk, a: 52, b: 100, y0: 1, over: -0.35 });
    floor(b, { r0: D.split0, r1: D.walk, a: 100, b: 115, y0: 1, y1: 4, over: -0.35 });
    floor(b, { r0: D.walk, r1: 53.6, a: 48, b: 62, y0: 0, y1: 4.5, over: -0.35 });
    floor(b, { r0: D.walk, r1: 53.6, a: 62, b: 112, y0: 4.5, thick: 4.85, role: 'stair' });
    floor(b, { r0: D.walk, r1: 53.6, a: 112, b: 115, y0: 4.5, y1: 4, thick: 4.5 });
    floor(b, { r0: 29.9, r1: 53.6, a: 115, b: 122, y0: 4, thick: 0.4 });
    ceiling(b, L.dining, D.roof);
    walls(b, L.dining, -0.3, D.roof, [[L.TO_DINING[1], 0, 4], [L.jambs(30, L.toCommons), 4, 8]]);
    throat(b, L.jambs(30, L.toCommons), L.jambs(L.COMMONS.r, L.toCommons), 4, 8);
    // Between galley and hall: a counter you can vault, piers, and the wall over the hatches.
    const pier = (a: number, c: number) => block(b, 'wall', D.split0, D.split1, a, c, 0, 4);
    let from = 52;
    for (const [a, c] of L.HATCHES) { pier(from, a); block(b, 'cover', D.split0, D.split1, a, c, 0, 1.12); from = c; }
    pier(from, 96);
    block(b, 'wall', D.split0, D.split1, 52, 96, 4, D.roof);
    slab(b, L.sector(30, D.split0, 50, 95), 4.5, 'ceiling', 0.5);
    for (const [a, c] of [[55, 64], [74, 84]]) block(b, 'cover', 33, 34.7, a, c, 0, 1.05);
    box(b, 'ice', 31.3, 90, 0, 3, 2.6, 2);
    for (const a of L.TABLES) for (const r of [40.3, 44.4]) block(b, 'cover', r, r + 1.25, a - 2.6, a + 2.6, 1, 1.85);
    rail(b, D.walk + 0.07, 54, 62, 4.5 * 6 / 14, 4.5); rail(b, D.walk + 0.07, 62, 112, 4.5);
    for (const a of [68, 84, 100]) box(b, 'main', 52.9, a, 4.5, 3.2, 1.05, 1);
    // The service rail the Attendants ride.
    for (let i = 1; i < L.SERVICE_RAIL.length; i++) blockMesh(b, 'interactive', between(L.SERVICE_RAIL[i - 1], L.SERVICE_RAIL[i], 0.08, 6), false);
    for (const a of [55, 71, 87, 104]) { light(b, 43, a, D.roof, WARM, 30, 14); if (a < 95) light(b, 34.4, a, 4, COOL, 14, 9); }
    light(b, 40, 118.5, D.roof, WARM, 22, 12);
  });
}

function commons(b: LevelBuilder) {
  const K = L.COMMONS;
  zone(b, 'commons', 'THE COMMONS', L.commons, K.low, K.roof, L.at(25, 118, K.plaza), facing(L.P(25, 118), [0, 0]), ['dining', 'street', 'walls'], { amb: 1.4, fogDensity: 0.005 }, () => {
    const all = { a: 0, b: 360, step: 5 };
    floor(b, { ...all, r0: K.sunk, r1: K.r + 0.1, y0: K.plaza, thick: 1.6 });
    floor(b, { ...all, r0: 4.8, r1: K.pit, y0: K.low, role: 'earth' });
    // The plaza dips to the middle all the way round: no step to catch on.
    const dish: Quad[] = L.bearings(0, 360).slice(1).map((t): Quad => [L.at(K.pit, t - 5, K.low), L.at(K.sunk, t - 5, K.plaza), L.at(K.sunk, t, K.plaza), L.at(K.pit, t, K.low)]);
    blockMesh(b, 'ramp', quads(dish));
    floor(b, { ...all, r0: K.ramp1, r1: K.r + 0.1, y0: K.track, thick: 0.5, role: 'path' });
    floor(b, { ...all, r0: K.terrace, r1: K.r + 0.1, y0: K.upper, thick: 0.5 });
    ceiling(b, L.commons, K.roof);
    walls(b, L.commons, K.low - 0.4, K.roof, [[L.jambs(K.r, L.toCommons), 4, 8], [L.jambs(K.r, L.arch), 12, 12 + L.arch.h], [L.jambs(K.r, L.serviceDoor), 20, 20 + L.serviceDoor.h]], 'lining');
    // The ramps, and the landing they share with the running track.
    const wide = { r0: K.ramp0, r1: K.ramp1 };
    floor(b, { ...wide, a: L.RAMP_A.a, b: L.RAMP_A.b, y0: 4, y1: 12, over: 4 });
    floor(b, { ...wide, a: L.LANDING.a, b: L.LANDING.b, y0: 12, thick: 0.5 });
    floor(b, { ...wide, a: L.RAMP_B.a, b: L.RAMP_B.b, y0: 12, y1: 20 });
    floor(b, { r0: K.ramp0, r1: K.terrace, a: L.APRON.a, b: L.APRON.b, y0: 20, thick: 0.5 });
    const inner = K.ramp0 + 0.07;
    rail(b, inner, 158, 235, 4 + 8 * 8 / 85, 12); rail(b, inner, 235, 250, 12); rail(b, inner, 250, 335, 12, 20); rail(b, inner, 335, 351, 20);
    radialRail(b, inner, K.terrace, 350.8, 20);
    rail(b, K.ramp1 + 0.07, 255, 594, 12);
    rail(b, K.terrace + 0.07, 351, 360 + L.BRIDGE_GAP.a, 20); rail(b, K.terrace + 0.07, L.BRIDGE_GAP.b, 335, 20);
    for (const a of L.COLUMNS) { const [x, y, z] = L.at(21.52, a, 4); blockMesh(b, 'main', new CylinderGeometry(0.45, 0.45, 7.6, 12).translate(x, y + 3.8, z)); }
    // The tram's core, named and shut, and the bridge out to it.
    blockMesh(b, 'main', new CylinderGeometry(K.core, K.core, K.roof - K.low + 0.5, 48).translate(0, (K.roof + K.low) / 2, 0));
    for (const y of [7.5, 15.5, 24]) b.glow(new CylinderGeometry(K.core + 0.06, K.core + 0.06, 0.25, 48, 1, true).translate(0, y, 0), 0xffb45a, 2.2);
    slab(b, L.bridge, 20, 'path', 0.5);
    const [p, q, s, t] = L.bridge;
    for (const [m, n] of [[p, q], [t, s]]) railing(b, [feet(m, 20), feet(n, 20)], { parapet: 0 });
    box(b, 'main', 5.4, L.BRIDGE.bearing, 19.5, 7, 5.4, 1.7); box(b, 'seal', 6.28, L.BRIDGE.bearing, 20, 4.4, 3.6, 0.2, false);
    // Town square: planters and benches you can jump, two stalls you can't see past, and the shut lift down to the vault.
    for (const [r0, r1, a, c] of [[17.6, 18.9, 84, 102], [17.6, 18.9, 22, 44], [17.6, 18.9, 272, 292], [25.3, 26.5, 48, 58], [25.3, 26.5, 2, 12], [25.3, 26.5, 312, 322], [25.3, 26.5, 262, 272]]) block(b, 'soil', r0, r1, a, c, 4, 5.1);
    for (const [r, a] of [[25.8, 88], [25.8, 30], [25.8, 205]]) box(b, 'cover', r, a, 4, 3.4, 2.5, 2.4);
    box(b, 'drum', 27.9, 285, 4, 4.6, 3.6, 1.2); box(b, 'seal', 27.25, 285, 4, 3.2, 2.9, 0.1, false);
    for (const [a, c] of [[18, 26], [98, 106], [168, 176], [292, 300]]) block(b, 'soil', 24.6, 25.6, a, c, 12, 13);
    for (const [a, c] of [[62, 68], [128, 134], [198, 204], [286, 292]]) block(b, 'soil', 26, 27, a, c, 20, 21);
    // Front doors, all the way round both terraces.
    for (let a = 5; a < 360; a += 15) for (const y of [12, 20]) if (!(y === 12 && Math.abs(a - 245) < 9) && !(y === 20 && Math.abs(a - 48.6) < 9)) box(b, 'main', 28.38, a, y, 1.7, 2.4, 0.1, false);
    for (let i = 1; i < L.TRACK_RAIL.length; i++) blockMesh(b, 'interactive', between(L.TRACK_RAIL[i - 1], L.TRACK_RAIL[i], 0.07, 6), false);
    for (let a = 20; a < 360; a += 40) { light(b, 14, a, K.roof, COOL, 60, 26); light(b, 25, a + 10, 11.5, COOL, 16, 11); light(b, 26, a + 25, 19.5, COOL, 14, 10); }
    for (const [from, to] of L.PADS.slice(0, 2)) b.gravLift(from, to);
  });
}

function street(b: LevelBuilder) {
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

function behind(b: LevelBuilder) {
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

function terminal(b: LevelBuilder) {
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
    b.gravLift(...L.PADS[2]);
    b.data.triggers.push({ id: 'exit', min: [-3.2, M.board - 0.5, -3.2], max: [3.2, M.board + 3, 3.2], once: true });
  });
}

/** The way you face looking from one place to another. */
export function facing([x, z]: readonly number[], [u, w]: readonly number[]) { return Math.atan2(x - u, z - w); }
export function build(b: LevelBuilder) {
  registerBlockout(b);
  b.data.start = [L.LIFT.x - 2, 0, L.LIFT.z + 0.5];
  b.data.startYaw = facing([L.LIFT.x - 2, L.LIFT.z + 0.5], [9.8, 43.7]);
  arrival(b);
  dining(b);
  commons(b);
  street(b);
  behind(b);
  terminal(b);
  fights(b);
}
