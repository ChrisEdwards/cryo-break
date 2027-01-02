// Habitation's checkerboard from the lift to the commons. No dressing (docs/level-4/blockout.md).
import { BoxGeometry, CylinderGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { deckSkin } from '../foundry-refit/freight-shaft';
import { FREIGHT } from '../foundry-refit/layout';
import { collidersOnly } from '../kit/paint';
import { blockMesh } from '../shared/blockout';
import { between, quads, railing, type Quad } from '../shared/blockout-round';
import * as L from './layout';
import { block, box, ceiling, COOL, feet, floor, light, radialRail, rail, slab, throat, wallRun, walls, WARM, WORK, zone } from './shell';

const { facing } = L;
export function arrival(b: LevelBuilder) {
  const { x, z } = L.LIFT, roof = FREIGHT.roof - FREIGHT.receiving;
  zone(b, 'lift', 'FREIGHT LIFT', L.shaft, -1, roof, [x, 0, z], facing([x, z], [9.8, 43.7]), ['receiving', 'cold'], { cold: 0.35 }, () => {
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
    walls(b, L.receiving, 0, roof, [[L.GATE_WALL, 0, L.GATE_HEIGHT], [L.TO_COLD[0], 0, 4]]);
    throat(b, L.GATE, L.GATE_WALL, 0, L.GATE_HEIGHT);
    throat(b, ...L.TO_COLD, 0, 4);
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

/** A wall standing on a bearing, from r0 to r1, with its doors. */
const across = (b: LevelBuilder, a: number, r0: number, r1: number, lo: number, hi: number, ways: L.Way[] = [], surface: 'wall' | 'lining' = 'wall') =>
  wallRun(b, [L.P(r0, a), L.P(r1, a)], lo, hi, ways.filter((w) => w.r0 < r1 && w.r1 > r0).map((w) => [0, w.r0 - r0, w.r1 - r0, w.y, w.y + w.h]), surface);
/** The commons' own wall, seen from the rooms round its foot. */
const drumWall = (b: LevelBuilder, a: number, end: number, top: number) => wallRun(b, L.arc(L.MESS.drum, a, end), L.MESS.under + 0.05, top, [], 'lining');
function solids(b: LevelBuilder, list: L.Solid[], floorY: number) {
  for (const s of list) {
    const y = s.y ?? floorY;
    if (!s.table) { box(b, s.role, s.r, s.a, y - 0.02, s.w, s.h + 0.02, s.d); continue; }
    // You can run straight over a table.
    box(b, 'soil', s.r, s.a, y, s.w, 0.42, s.d, false);
    box(b, 'cover', s.r, s.a, y + 0.42, 0.9, s.h - 0.42, s.d - 1.2, false);
    // What you feel is a low hump, a little wider than the benches: two box steps stopped a runner dead.
    const [x, , z] = L.at(s.r, s.a, y), turn = s.a * Math.PI / 180, hull: number[] = [];
    for (const [w, d, h] of [[1.25, s.d / 2 + 0.25, 0], [0.45, s.d / 2 - 0.6, s.h]]) for (const i of [-1, 1]) for (const k of [-1, 1]) hull.push(x + Math.cos(turn) * w * i + Math.sin(turn) * d * k, y + h, z - Math.sin(turn) * w * i + Math.cos(turn) * d * k);
    b.physics.addStaticHull(new Float32Array(hull));
  }
}
const railOver = (b: LevelBuilder, points: V3[]) => { for (let i = 1; i < points.length; i++) blockMesh(b, 'interactive', between(points[i - 1], points[i], 0.08, 6), false); };
/** What holds the commons up, standing just outside its wall's foot. */
const pillars = (b: LevelBuilder, from: number, to: number) => {
  for (const a of L.PILLARS) if (a > from && a < to) { const [x, y, z] = L.at(28.9, a, (L.MESS.y + L.MESS.under) / 2); blockMesh(b, 'main', new CylinderGeometry(0.55, 0.55, L.MESS.under - L.MESS.y + 0.1, 14).translate(x, y, z)); }
};

export function cold(b: LevelBuilder) {
  const M = L.MESS, top = L.ROOF.cold;
  zone(b, 'cold', 'COLD STORE', L.cold, M.y, top, L.at(41, 47.5, 0), facing(L.P(41, 47.5), L.P(36, 66)), ['receiving', 'galley'], { cold: 0.9, fogDensity: 0.012, amb: 1.2, sky: 0xd8ecff }, () => {
    floor(b, { r0: 29.9, r1: 53.1, a: 45, b: 50, y0: 0, thick: 0.35 });
    floor(b, { r0: 29.9, r1: (a) => L.coldHull(a) + 0.1, a: 50, b: 68, y0: 0, y1: M.y, thick: 0.35 });
    floor(b, { r0: 29.9, r1: 48.1, a: 68, b: 77, y0: M.y, thick: 0.35 });
    ceiling(b, L.cold, top);
    wallRun(b, L.arc(30, 45, 77), M.y - 0.4, top);
    wallRun(b, L.bearings(45, 77, [50, 68]).map((a) => L.P(L.coldHull(a), a)), M.y - 0.4, top);
    wallRun(b, [L.P(30, 45), ...L.TO_COLD[1], L.P(53, 45)], -0.4, top, [[1, 0, 6, 0, 4]]);
    across(b, M.galley, 30, M.r1, M.y - 0.4, top, [L.toGalley]);
    solids(b, L.COLD, M.y);
    // The freezer's door, lit, on the side you come down.
    const [x, , z] = L.at(43.4, 61, 0);
    b.glow(new BoxGeometry(3, 2.6, 0.08).rotateY(61 * Math.PI / 180).translate(x, -0.6, z), 0xbfe4ff, 2.2);
    railOver(b, L.COLD_RAIL);
    light(b, 41, 48, top, WORK, 30, 14); light(b, 36, 59, top, COOL, 60, 18); light(b, 37, 72, top, COOL, 46, 15);
  });
}

export function galley(b: LevelBuilder) {
  const M = L.MESS, low = M.under, top = L.ROOF.galley;
  zone(b, 'galley', 'GALLEY', L.galley, M.y, top, L.at(34, 79.8, M.y), facing(L.P(34, 79.8), L.P(30, 104)), ['cold', 'dining'], { amb: 1.25, cold: 0.5 }, () => {
    slab(b, L.sector(M.r0 - 0.1, M.r1 + 0.1, M.galley, M.hall), M.y);
    ceiling(b, L.sector(M.r0, M.drum, M.galley, M.hall), low); ceiling(b, L.sector(M.drum, M.r1, M.galley, M.hall), top);
    wallRun(b, L.arc(M.r0, M.galley, M.hall), M.y - 0.3, low + 0.1); wallRun(b, L.arc(M.r1, M.galley, M.hall), M.y - 0.3, top);
    across(b, M.galley, M.r0, 30, M.y - 0.3, low + 0.1);
    drumWall(b, M.galley, M.hall, top);
    solids(b, L.GALLEY, M.y); pillars(b, M.galley, M.hall);
    // Extraction over each island, high enough to jump under.
    for (const s of L.GALLEY) if (s.h < 1.1) { const roof = s.r > 30 ? top : low, y = Math.max(M.y + 3.9, roof - 2.4); box(b, 'main', s.r, s.a, y, 2.6, roof - y, s.d + 0.4, s.r > 30); }
    light(b, 34, 82, top, COOL, 46, 17); light(b, 43, 92, top, COOL, 46, 17); light(b, 36, 104, top, COOL, 46, 17); light(b, 20, 90, low, COOL, 26, 13); light(b, 20, 105, low, WARM, 30, 13);
  });
}

export function hall(b: LevelBuilder) {
  const M = L.MESS, low = M.under, top = L.ROOF.hall, D = L.DAIS;
  zone(b, 'dining', 'DINING HALL', L.hall, M.y, top, L.at(21, 115.5, M.y), facing(L.P(21, 115.5), L.P(36, 138)), ['galley', 'sports'], { amb: 1.15, fogDensity: 0.005, sky: 0xe0e4f4 }, () => {
    slab(b, L.sector(M.r0 - 0.1, M.r1 + 0.1, M.hall, M.sports), M.y);
    ceiling(b, L.sector(M.r0, M.drum, M.hall, M.sports), low); ceiling(b, L.sector(M.drum, M.r1, M.hall, M.sports), top);
    wallRun(b, L.arc(M.r0, M.hall, M.sports), M.y - 0.3, low + 0.1); wallRun(b, L.arc(M.r1, M.hall, M.sports), M.y - 0.3, top);
    drumWall(b, M.hall, M.sports, top);
    // The pass: the kitchen's wall, its way through and its long hatch.
    across(b, M.hall, M.r0, M.drum, M.y - 0.3, low + 0.1, [L.pass]); across(b, M.hall, M.drum, M.r1, M.y - 0.3, top, [L.hatch]);
    across(b, M.sports, M.r0, M.drum, M.y - 0.3, low + 0.1); across(b, M.sports, M.drum, M.r1, M.y - 0.3, top, [L.toSports]);
    // The divider: dish lifts and a wall under the drum, then the leaf, and the beam it rolls into. The hall goes on above it.
    across(b, M.divider, M.r0, M.drum, M.y, low + 0.1); across(b, M.divider, L.divider.r1, M.r1, M.y, 4.3);
    const [bx, , bz] = L.at((M.drum + M.r1) / 2, M.divider, 0);
    blockMesh(b, 'main', new BoxGeometry(M.r1 - M.drum, 1.6, 1.3).rotateY((M.divider - 90) * Math.PI / 180).translate(bx, L.divider.y + L.divider.h + 0.8, bz));
    solids(b, L.HALL, M.y); pillars(b, M.hall, M.sports);
    // The dais, with a ramp up each of two sides.
    const up = M.y + D.h;
    floor(b, { r0: D.r0, r1: D.r1, a: D.up, b: D.a, y0: M.y, y1: up, over: M.y, step: 2 });
    floor(b, { r0: D.r0, r1: D.r1, a: D.a, b: D.b, y0: up, over: M.y, step: 2.5, role: 'path' });
    const rise: Quad[] = [], side: Quad[] = [], stops = L.bearings(D.in0, D.in1, [], 2.5);
    for (let i = 1; i < stops.length; i++) rise.push([L.at(D.in, stops[i - 1], M.y), L.at(D.r0, stops[i - 1], up), L.at(D.r0, stops[i], up), L.at(D.in, stops[i], M.y)]);
    for (const a of [D.in0, D.in1]) { const f: Quad = [L.at(D.in, a, M.y), L.at(D.r0, a, up), L.at(D.r0, a, M.y), L.at(D.in + 0.01, a, M.y)]; side.push(f, [f[3], f[2], f[1], f[0]]); }
    blockMesh(b, 'ramp', quads(rise)); blockMesh(b, 'wall', quads(side));
    railOver(b, L.HALL_RAIL); railOver(b, L.FAR_RAIL);
    // Tall windows, set deep, dark: nothing but stars, and only looking up.
    for (let a = 118; a < 236; a += 6) if (Math.abs(a - M.divider) > 2) box(b, 'main', 47.75, a, 2, 2.6, 11, 0.1, false);
    // The near half is lit. The far half's lamps are the script's: they come on when the divider goes up.
    light(b, 40, 120, top, WARM, 90, 26); light(b, 40, 138, top, WARM, 110, 28); light(b, 40, 157, top, WARM, 110, 28); light(b, 20, 122, low, WARM, 26, 13); light(b, 20, 146, low, WARM, 26, 13);
    light(b, 39, 198, top, WARM, 24, 24);
  });
}

export function sports(b: LevelBuilder) {
  const M = L.MESS, S = L.STAND, top = L.ROOF.sports;
  zone(b, 'sports', 'SPORTS HALL', L.sports, M.y, top, L.at(41.5, 240.5, M.y), facing(L.P(41.5, 240.5), L.P(39, 270)), ['dining', 'commons'], { amb: 1.3 }, () => {
    slab(b, L.sector(29.9, M.r1 + 0.1, M.sports, S.a), M.y, 'path');
    floor(b, { r0: 29.9, r1: M.r1 + 0.1, a: S.a, b: S.b, y0: M.y, y1: S.top, over: M.y, step: 2 });
    floor(b, { r0: 29.9, r1: M.r1 + 0.1, a: S.b, b: M.end, y0: S.top, thick: 0.5, role: 'stair' });
    ceiling(b, L.sports, top);
    const inner = L.arc(30, M.sports, M.end, [L.toCommons.a, L.toCommons.b]), gap = inner.findIndex((p) => L.bearing(...p) > L.toCommons.a - 0.1), wide = Math.hypot(inner[gap + 1][0] - inner[gap][0], inner[gap + 1][1] - inner[gap][1]);
    wallRun(b, inner, M.y - 0.3, top, [[gap, 0, wide, L.toCommons.y, L.toCommons.y + L.toCommons.h]], 'lining');
    wallRun(b, L.arc(M.r1, M.sports, M.end), M.y - 0.3, top, [], 'lining');
    across(b, M.end, 30, M.r1, M.y - 0.3, top, [], 'lining');
    throat(b, L.jambs(30, L.toCommons), L.jambs(L.COMMONS.r, L.toCommons), 4, 8);
    solids(b, L.SPORTS, M.y); railOver(b, L.SPORTS_RAIL);
    // The court's lines.
    for (const r of [34, 43]) block(b, 'cover', r, r + 0.12, 244, 284, M.y, M.y + 0.012, false);
    const [x, , z] = L.at(38.5, 264, 0); blockMesh(b, 'cover', new CylinderGeometry(3, 3, 0.012, 32).translate(x, M.y + 0.014, z), false);
    light(b, 39, 246, top, COOL, 90, 24); light(b, 39, 268, top, COOL, 100, 26); light(b, 39, 292, top, COOL, 70, 22); light(b, 37, 322, top, WARM, 44, 14);
  });
}

export function commons(b: LevelBuilder) {
  const K = L.COMMONS;
  zone(b, 'commons', 'THE COMMONS', L.commons, K.low, K.roof, L.at(25, 323, K.plaza), facing(L.P(25, 323), [0, 0]), ['sports', 'street', 'walls'], { amb: 1.4, fogDensity: 0.005 }, () => {
    const all = { a: 0, b: 360, step: 5 };
    floor(b, { ...all, r0: K.sunk, r1: K.r + 0.1, y0: K.plaza, thick: 1.6 });
    floor(b, { ...all, r0: 4.8, r1: K.pit, y0: K.low, role: 'earth' });
    // The plaza dips to the middle all the way round: no step to catch on.
    const dish: Quad[] = L.bearings(0, 360).slice(1).map((t): Quad => [L.at(K.pit, t - 5, K.low), L.at(K.sunk, t - 5, K.plaza), L.at(K.sunk, t, K.plaza), L.at(K.pit, t, K.low)]);
    blockMesh(b, 'ramp', quads(dish));
    // One way up, and nothing that runs round beside it: the landing in front of your street, and the terrace to the bridge.
    floor(b, { r0: K.ramp1, r1: K.r + 0.1, a: L.LANDING.wide0, b: L.LANDING.wide1, y0: K.landing, thick: 0.5, role: 'path' });
    floor(b, { r0: K.terrace, r1: K.r + 0.1, a: L.APRON.a, b: L.APRON.end, y0: K.upper, thick: 0.5 });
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
    const { wide0, wide1 } = L.LANDING, back = K.r - 0.2;
    rail(b, K.ramp1 + 0.07, wide0, 231, 12); radialRail(b, K.ramp1, back, wide0 + 0.2, 12); rail(b, K.ramp1 + 0.07, 254, wide1, 12); radialRail(b, K.ramp1, back, wide1 - 0.2, 12);
    rail(b, K.terrace + 0.07, 351, 360 + L.BRIDGE_GAP.a, 20); rail(b, K.terrace + 0.07, 360 + L.BRIDGE_GAP.b, L.APRON.end, 20);
    radialRail(b, K.terrace, back, L.APRON.end - 0.2, 20); radialRail(b, K.ramp1, back, L.APRON.a + 0.2, 20);
    for (const a of L.COLUMNS) { const [x, , z] = L.at(22.3, a, 4); blockMesh(b, 'main', new CylinderGeometry(0.45, 0.45, K.roof - 4, 12).translate(x, 4 + (K.roof - 4) / 2, z)); }
    // The tram's core, named and shut, and the bridge out to it.
    blockMesh(b, 'main', new CylinderGeometry(K.core, K.core, K.roof - K.low + 0.5, 48).translate(0, (K.roof + K.low) / 2, 0));
    for (const y of [7.5, 15.5, 24]) b.glow(new CylinderGeometry(K.core + 0.06, K.core + 0.06, 0.25, 48, 1, true).translate(0, y, 0), 0xffb45a, 2.2);
    slab(b, L.bridge, 20, 'path', 0.5);
    const [p, q, s, t] = L.bridge;
    for (const [m, n] of [[p, q], [t, s]]) railing(b, [feet(m, 20), feet(n, 20)], { parapet: 0 });
    box(b, 'main', 5.4, L.BRIDGE.bearing, 19.5, 7, 5.4, 1.7); box(b, 'seal', 6.28, L.BRIDGE.bearing, 20, 4.4, 3.6, 0.2, false);
    // Town square: planters and benches you can jump, two stalls you can't see past, and the shut lift down to the vault.
    for (const [r0, r1, a, c] of [[17.6, 18.9, 84, 102], [17.6, 18.9, 22, 44], [17.6, 18.9, 272, 292], [25.3, 26.5, 48, 58], [25.3, 26.5, 2, 12], [25.3, 26.5, 262, 272]]) block(b, 'soil', r0, r1, a, c, 4, 5.1);
    for (const [r, a] of [[25.8, 88], [25.8, 30], [25.8, 205]]) box(b, 'cover', r, a, 4, 3.4, 2.5, 2.4);
    box(b, 'drum', 27.9, 285, 4, 4.6, 3.6, 1.2); box(b, 'seal', 27.25, 285, 4, 3.2, 2.9, 0.1, false);
    for (const [a, c] of [[358, 366]]) block(b, 'soil', 27, 28, a, c, 20, 21);
    // Front doors where there is a floor to stand on, and the windows of homes everywhere else.
    for (let a = 5; a < 360; a += 15) for (const y of [12, 20]) {
      const t = y === 20 && a < 180 ? a + 360 : a, door = y === 12 ? t > L.LANDING.wide0 && t < L.LANDING.wide1 : t > L.APRON.a && t < L.APRON.end;
      if ((y === 12 && Math.abs(a - 245) < 9) || (y === 20 && Math.abs(a - 48.6) < 9)) continue;
      box(b, 'main', 28.38, a, door ? y : y + 1, 1.7, door ? 2.4 : 1.3, 0.1, false);
    }
    for (let i = 1; i < L.BOWL_RAIL.length; i++) blockMesh(b, 'interactive', between(L.BOWL_RAIL[i - 1], L.BOWL_RAIL[i], 0.07, 6), false);
    for (let a = 15; a < 360; a += 45) { const [x, , z] = L.at(14, a, 0); blockMesh(b, 'interactive', new CylinderGeometry(0.04, 0.04, K.roof - 10.8, 6).translate(x, (K.roof + 10.8) / 2, z), false); }
    for (let a = 20; a < 360; a += 40) { light(b, 14, a, K.roof, COOL, 60, 26); }
    for (const a of [30, 100, 170, 285, 335]) b.lamp(L.at(26, a, 8.5), COOL, 26, 15);
    for (const a of [232, 255]) light(b, 25.5, a, 19, COOL, 18, 12);
    for (const a of [345, 378, 408]) light(b, 26, a, K.roof, COOL, 20, 12);
    for (const [from, to] of L.PADS) b.gravLift(from, to);
  });
}
