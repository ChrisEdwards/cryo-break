// Habitation's checkerboard from the lift to the commons. No dressing (docs/level-4/blockout.md).
import { CylinderGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { deckSkin } from '../foundry-refit/freight-shaft';
import { FREIGHT } from '../foundry-refit/layout';
import { collidersOnly } from '../kit/paint';
import { blockMesh } from '../shared/blockout';
import { between, quads, railing, type Quad } from '../shared/blockout-round';
import * as L from './layout';
import { block, box, ceiling, COOL, feet, floor, light, radialRail, rail, slab, throat, walls, WARM, WORK, zone } from './shell';

const { facing } = L;
export function arrival(b: LevelBuilder) {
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

export function dining(b: LevelBuilder) {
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

export function commons(b: LevelBuilder) {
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
