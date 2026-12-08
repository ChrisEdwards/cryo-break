// C. CASTING FLOOR: the heart of the old foundry. A 66 x 60 m hall under a sawtooth roof whose glazed faces now show
// only black and stars. Two casting pits sunk 3 m into the floor, a mould line on rollers, a 40 m bridge crane still
// holding two great pour ladles, a perimeter catwalk at +6 and the crane's cab platform at +16. In the west bay the
// one warm thing aboard: HALCYON's induction crucible, glowing orange beside its repair line.
import * as THREE from 'three';
import { at, cbox, cyl, lathe, rod, torus } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { Prop } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { CAST } from './layout';
import { door, snd, slab, rect, starQuad } from './kit';
import { ladle, flask, mouldLine, bundle, bridgeCrane, hookBlock, catwalk, stair, railing, rails, slagPot, skip, drum, mcc, ibeam, main, valve, weldArmParts, transformer } from './props';

const PIT1 = { x0: -70, x1: -56, z0: -46, z1: -32 }, PIT2 = { x0: -46, x1: -32, z0: -42, z1: -28 };
/** where HALCYON's crucible glows (the light the player saw from the lift at the end of Level 1) */
export const CRUCIBLE: V3 = [-74.5, 0, -13];

export function buildCasting(b: LevelBuilder) {
  const D = b.data, { x0, x1, z0, z1 } = CAST;
  D.zones.push({ id: 'C', sees: ['A', 'B', 'D@dCD', 'E@dCE'], name: 'CASTING FLOOR', min: [x0, -4, z0], max: [x1, 23, z1], reverb: 'hall', fog: 0x141a22, fogDensity: 0.018, checkpoint: [-70, 0, 1.5], yaw: 0, exposure: 1.25, sky: 0xa0b8d4, ground: 0x221a14, amb: 0.5 });
  const poly: [number, number][] = [[-78, z1], [-21, z1], [x1, 0], [x1, -51], [-22, z0], [-76, z0], [x0, -49], [x0, -1]];
  // the sawtooth: each 7.5 m tooth slopes up toward the south, then drops back with a glazed vertical face
  const TOOTH = 7.5, saw = (x: number, z: number) => { void x; const u = (z - z0) / TOOTH; return 17.5 + 4.5 * (u - Math.floor(u)); };
  b.shell(poly, 0, {
    wall: 'brick3', floor: 'concreteScorch', ceil: 'hullDark', ceilAt: saw, noFloor: true, res: 0.5, ribs: 5, panels: ['castIron2', 'brick2', 'vent', 'concrete'], wainscot: 'castIron', stains: 40,
    open: [{ at: [-70.04, z1], w: 3.2, h: 3.6 }, { at: [x1, -2], w: 8.4, h: 3.6, y0: 9.1 }, { at: [x0, -24], w: 3, h: 3.5 }, { at: [x0, -2], w: 3.4, h: 3.4 }, { at: [-30, z0], w: 8, h: 9 }],
  });
  // floor with the two pits cut out; pit liners, crusted slag beds, rim paint
  slab(b, poly, 0, 'concreteScorch', { holes: [rect(PIT1.x0, PIT1.z0, PIT1.x1, PIT1.z1), rect(PIT2.x0, PIT2.z0, PIT2.x1, PIT2.z1)] });
  for (const P of [PIT1, PIT2]) {
    b.box([P.x0, -3.5, P.z0], [P.x1, -3, P.z1], 'slag2');
    // liners stand L proud of the slab's cut edge: sharing its plane would z-fight along the rim
    const L = 0.03;
    b.box([P.x0 - 0.3, -3, P.z0 - 0.3], [P.x1 + 0.3, 0, P.z0 + L], 'castIron2'); b.box([P.x0 - 0.3, -3, P.z1 - L], [P.x1 + 0.3, 0, P.z1 + 0.3], 'castIron2');
    b.box([P.x0 - 0.3, -3, P.z0], [P.x0 + L, 0, P.z1], 'castIron2'); b.box([P.x1 - L, -3, P.z0], [P.x1 + 0.3, 0, P.z1], 'castIron2');
    for (const [a, c] of [[[P.x0, P.z0], [P.x1, P.z0]], [[P.x0, P.z1], [P.x1, P.z1]], [[P.x0, P.z0], [P.x0, P.z1]], [[P.x1, P.z0], [P.x1, P.z1]]] as const) b.box([Math.min(a[0], c[0]) - 0.32, -0.01, Math.min(a[1], c[1]) - 0.32], [Math.max(a[0], c[0]) + 0.32, 0.015, Math.max(a[1], c[1]) + 0.32], 'hazard', false);
    railing(b, [P.x0, 0, P.z0 - 0.25], [P.x1, 0, P.z0 - 0.25]);
    D.surfaces.push({ min: [P.x0, P.z0], max: [P.x1, P.z1], y0: -3.2, y1: -3, mat: 'slag2' });
    // moulds bedded in the pit: a cold casting still in its sand, a row of ingot moulds
    flask(3.2, 2.6, 1.1, { poured: true }).place(b, (P.x0 + P.x1) / 2 + 2, -3, (P.z0 + P.z1) / 2 - 2, 0.2);
    for (let k = 0; k < 4; k++) b.geo('castIron2', at(cbox(1.6, 0.4, 0.7, 0.05), P.x0 + 3 + k * 2.1, -2.8, P.z0 + 1.4));
    b.wallpack(P.x0 + 0.02, -1.2, (P.z0 + P.z1) / 2, -Math.PI / 2, { intensity: 6, dist: 8, flicker: P === PIT1 ? 'hum' : 'faulty' });
  }
  stair(b, [PIT1.x1 - 1.1, -3, -40], [PIT1.x1 - 1.1, 0, PIT1.z1], 1.8, { rails: 'r' });
  stair(b, [PIT2.x0 + 1.1, -3, -36], [PIT2.x0 + 1.1, 0, PIT2.z1], 1.8, { rails: 'l' });

  // roof: trusses on every tooth, glazed faces looking out at the stars, a valley gutter
  for (let k = 1; k * TOOTH < z1 - z0; k++) {
    const z = z0 + k * TOOTH;
    starQuad(b, [x0, 17.5, z + 0.25], [x1, 17.5, z + 0.25], [x1, 22, z + 0.25], [x0, 22, z + 0.25]);
    for (let x = x0 + 1; x < x1; x += 2.2) b.box([x - 0.06, 17.5, z - 0.05], [x + 0.06, 22, z + 0.12], 'hullDark', false); // glazing bars
    b.box([x0, 17.3, z - 0.3], [x1, 17.55, z + 0.3], 'castIron', false); // gutter
    b.ceilingRib(saw, [x0, z - TOOTH + 0.3], [x0, z - 0.2], 0.3, 0.5, 'hullDark');
    for (let x = x0 + 6; x < x1; x += 11) b.ceilingRib(saw, [x, z - TOOTH + 0.3], [x, z - 0.3], 0.35, 0.7, 'hullDark', 0.5);
  }
  starQuad(b, [x0, 17.5, z1 - 0.1], [x1, 17.5, z1 - 0.1], [x1, 22, z1 - 0.1], [x0, 22, z1 - 0.1]); // (behind the last tooth: never seen bare)
  // crane runway: two girders on columns at x -76 and -36; the bridge spans 40 m between them with two ladles hung
  for (const rx of [-76, -36]) {
    b.geo('paintYellow2', ibeam([rx, 13.9, z0 + 1], [rx, 13.9, z1 - 1], 1.2, 0.6));
    b.geo('heatSteel3', at(cbox(0.12, 0.12, z1 - z0 - 2, 0.01), rx, 14.56, (z0 + z1) / 2));
    for (let z = z0 + 5; z < z1; z += 10) if (!(rx === -36 && z > -44 && z < -26)) b.column(rx, z, 0, 13.3, 0.6, 'hullDark'); // first ones clear of the corner catwalk
  }
  const CZ = -22;
  bridgeCrane(40, { trolley: [-6, 8], mat: 'paintYellow' }).tint('~c').place(b, -56, 14.6, CZ, 0);
  for (const [tx, hookY] of [[-62, 11.2], [-48, 12.2]] as const) {
    for (const dz of [-0.25, 0.25]) b.geo('chain', rod([tx, 16.3, CZ + dz], [tx, hookY + 1.8, CZ + dz], 0.03, 6));
    hookBlock().tint('~c').place(b, tx, hookY + 1.8, CZ, 0);
    ladle({ fill: tx < -55 ? 'cold' : 'empty' }).tint('~c').place(b, tx, hookY - 6.1 + 0.05, CZ, tx < -55 ? 0.08 : -0.12);
  }
  // the cab platform on top of the west end truck: railed, a seat and controls, the S2 cache (reached by Grav-Lift)
  {
    const cx = -75, cy = 16.3;
    b.box([cx - 1.8, cy - 0.2, CZ - 2.4], [cx + 1.8, cy, CZ + 2.4], 'checker');
    for (const [a, c] of [[[cx - 1.8, CZ - 2.4], [cx + 1.8, CZ - 2.4]], [[cx - 1.8, CZ + 2.4], [cx + 1.8, CZ + 2.4]], [[cx + 1.8, CZ - 2.4], [cx + 1.8, CZ + 2.4]]] as const) railing(b, [a[0], cy, a[1]], [c[0], cy, c[1]]);
    b.geo('hullDark', at(cbox(1.2, 1.0, 0.8, 0.04), cx + 0.6, cy + 0.5, CZ + 1.5)); F.chair(b, cx + 0.6, cy, CZ + 0.6, Math.PI);
    D.pickups.push({ kind: 'lance', pos: [cx - 0.6, cy + 0.6, CZ - 1.2], flag: 'S2' }, { kind: 'cells', pos: [cx - 0.6, cy + 0.6, CZ + 0.4], amount: 60 });
    D.triggers.push({ id: 'secret_S2', min: [cx - 1.8, cy - 0.3, CZ - 2.4], max: [cx + 1.8, cy + 3, CZ + 2.4], once: true });
    b.bulb(cx + 1.75, cy + 1.6, CZ, Math.PI / 2, { intensity: 4, dist: 5, flicker: 'faulty' });
  }

  // catwalk at +6 round the west, north and east walls, following the chamfered corners 1.8 m off the wall; stairs up
  // from the floor at both ends, a Grav-Lift balcony to the crane cab. Railed both sides: the wall side is a 1 m drop
  // too. The rails open only where a landing or the balcony joins.
  const CW = 6;
  catwalk(b, [[-81.2, -6], [-81.2, -48.26], [-75.26, -54.2], [-22.74, -54.2], [-18.8, -50.26], [-18.8, -12]], CW, 1.6, {
    rails: 'lr', supports: 0, ends: true,
    gaps: [{ at: [-80.4, -21.5], w: 2 }, { at: [-80.4, -30], w: 3 }, { at: [-19.6, -23], w: 2 }],
  });
  for (let z = -46; z < -6; z += 6) b.geo('hullDark', at(cbox(1.4, 0.2, 0.2, 0.02), -81.9, CW - 0.35, z, 0, 0)); // wall brackets
  for (let x = -72; x < -24; x += 6) b.geo('hullDark', at(cbox(0.2, 0.2, 1.4, 0.02), x, CW - 0.35, -54.9));
  for (let z = -46; z < -12; z += 6) b.geo('hullDark', at(cbox(1.4, 0.2, 0.2, 0.02), -18.1, CW - 0.35, z));
  // stairs: railed both sides, their top landings railed round the open edges
  stair(b, [-78.6, 0, -6.5], [-78.6, CW, -20.5], 1.6, { rails: 'lr' });
  stair(b, [-21.4, 0, -8], [-21.4, CW, -22], 1.6, { rails: 'lr' });
  b.box([-80.4, CW - 0.2, -22.5], [-77.4, CW, -20.5], 'grate'); b.box([-22.6, CW - 0.2, -24], [-19.6, CW, -22], 'grate');
  railing(b, [-80.4, CW, -22.5], [-77.4, CW, -22.5]); railing(b, [-77.4, CW, -22.5], [-77.4, CW, -20.5]); railing(b, [-77.4, CW, -20.5], [-77.8, CW, -20.5]); railing(b, [-80.4, CW, -20.5], [-79.4, CW, -20.5]);
  railing(b, [-22.6, CW, -24], [-19.6, CW, -24]); railing(b, [-22.6, CW, -24], [-22.6, CW, -22]); railing(b, [-22.6, CW, -22], [-22.2, CW, -22]); railing(b, [-20.6, CW, -22], [-19.6, CW, -22]);
  {
    const L: V3 = [-78.8, CW, -30]; // the pad stands clear of the catwalk: walking past never launches you
    b.box([-80.4, CW - 0.2, L[2] - 1.6], [L[0] + 1.6, CW, L[2] + 1.6], 'grate'); // the lift balcony, off the catwalk
    railing(b, [L[0] + 1.6, CW, L[2] - 1.6], [L[0] + 1.6, CW, L[2] + 1.6]); railing(b, [-80.4, CW, L[2] - 1.6], [L[0] + 1.6, CW, L[2] - 1.6]); railing(b, [-80.4, CW, L[2] + 1.6], [L[0] + 1.6, CW, L[2] + 1.6]);
    b.gravLift(L, [-75, 16.3, CZ - 0.4]);
  }

  // the mould line down the east side, the ladle route across the floor with its rails and a slag pot
  mouldLine(b, -26, -31, 34, 0, '~c', 4);
  rails(b, [-77, -51], [-22, -51]); rails(b, [-50, -51], [-50, -6]);
  slagPot('~c').place(b, -50, 0, -16, 0);
  b.floorInset([-76.5, -53.5], [-23, -48.5], 0, 'concreteLane', null);
  F.sign(b, -50, 3.2, -55.75, 0, 'ladleRoute', 1.6); F.sign(b, x1 + -0.03, 2.8, -40, -Math.PI / 2, 'hotWork', 1.2); F.sign(b, -64, 3.4, z1 - 0.03, Math.PI, 'castFloor', 1.6);
  F.sign(b, x0 + 0.03, 2.8, -34, Math.PI / 2, 'molten', 1.0); F.sign(b, -26.5, 3, z1 - 0.03, Math.PI, 'ppe', 1.0);
  // stock and returns: flask stacks, bundles, skips, sand heaps, drums
  for (const [x, z, n] of [[-62, -8, 3], [-58.5, -9.4, 2], [-40, -6, 4], [-36.5, -47, 2]] as const) for (let k = 0; k < n; k++) flask(2.2, 1.6, 0.6, { top: k === n - 1 }).tint('~c').place(b, x, k * 0.6, z, 0.06 * k);
  for (const [x, z, r] of [[-66, -2, 0.2], [-44, -2.5, 1.1], [-30, -9, 2.4], [-71, -52, 0.4]] as const) bundle(6, 5, 'castIron').place(b, x, 0, z, r);
  skip('~c', 2).place(b, -54, 0, 0.5, 0.1); skip('', 5).place(b, -80.4, 0, -44, Math.PI / 2);
  for (const [x, z, r] of [[-64, -26, 2.2], [-41, -48, 1.6], [-27, -1, 1.4]] as const) b.solid('sand', at(lathe([[r, 0], [r * 0.85, 0.35], [r * 0.5, 0.75], [0, 0.95]], 16), x, 0, z), 'hull');
  drum('castIron2', false).place(b, -80.8, 0, -2.5, 0); drum('paintYellow2', true).place(b, -79.5, 0, -1.8, 0.7); drum('deckPaint', false).place(b, -22, 0, -50, 0);
  mcc(4, false).tint('~c').place(b, -18.7, 0, -30, -Math.PI / 2);
  // the cooling main hugs the walls 0.8 m out, round the chamfered corner, and dives into the north wall
  main(b, [[-82.2, 9.5, 2], [-82.2, 9.5, -48.66], [-75.66, 9.5, -55.2], [-24, 9.5, -55.2], [-24, 9.5, -56.6]], 0.35, {});
  // its drain-down: a branch from the main to an isolation valve at hand height, then into the floor; wheel to the room
  main(b, [[-82.2, 9.4, -47.2], [-82.2, 1.5, -47.2], [-82.2, 1.5, -44.8], [-82.2, -0.2, -44.8]], 0.12, { mat: 'pipe' });
  valve(0.3).place(b, -82.2, 1.5, -46, -Math.PI / 2);
  for (const y of [3.2, 8.2]) { b.geo('hullDark', at(cbox(0.8, 0.12, 0.3, 0.02), -82.6, y, -47.2)); b.geo('hullDark', at(cbox(0.04, 0.3, 0.34, 0.01), -82.98, y, -47.2)); }
  b.geo('castIron3', at(cyl(0.3, 0.05, 18), -82.2, 0.02, -44.8));
  // decals: a big oil-and-scale field round the pits, scorch where the ladles poured
  for (const [x, z, k, s, r] of [[-63, -28, 'decalOil', 4, 0.3], [-39, -24, 'decalScuff', 5, 1.2], [-52, -12, 'decalOil', 3, 2], [-70, -6, 'decalLeak', 3, 0.6], [-30, -40, 'decalScuff', 4, 0.2]] as const) b.decal(k, [x, 0.012, z], 'y', s, s * 0.8, r);

  // HALCYON's induction crucible: a small furnace in a copper coil, lid cracked, the only warm light in the Foundry
  {
    const [cx, , cz] = CRUCIBLE, p = new Prop();
    p.add('castIron', at(cbox(3.2, 0.9, 3.2, 0.06), 0, 0.45, 0));
    p.add('brick', lathe([[0, 0.9], [0.85, 0.9], [0.95, 1.1], [0.95, 2.5], [0.8, 2.6], [0.6, 2.6], [0.6, 1.2], [0, 1.2]], 28));
    for (let k = 0; k < 9; k++) p.add('emi_ff7a2a_2', at(torus(1.02, 0.045, 6, 32), 0, 1.15 + k * 0.15, 0, Math.PI / 2)); // the coil, glowing with eddy heat
    p.add('emi_ffa040_7', at(cyl(0.6, 0.04, 28), 0, 2.42, 0)); // the melt
    p.add('castIron3', at(cyl(0.9, 0.15, 28), 0.8, 2.95, 0, 0, 0, 0.6)); // the lid, swung half off
    for (const s of [-1, 1]) p.add('hullDark', at(cbox(0.25, 2.6, 0.4, 0.03), s * 1.4, 1.75, 0), at(cyl(0.2, 0.3, 14), s * 1.4, 2.0, 0, 0, 0, Math.PI / 2));
    p.add('copper', at(cbox(0.2, 0.2, 2.6, 0.02), -1.4, 0.8, -1.6), at(cbox(0.2, 0.2, 2.6, 0.02), -1.1, 0.8, -1.6));
    p.solid([0, 1.3, 0], [1.6, 1.3, 1.6]);
    p.place(b, cx, 0, cz, 0.4);
    transformer().place(b, cx - 3.5, 0, cz - 6, Math.PI / 2);
    b.lamp([cx, 3.6, cz], 0xff8a3a, 36, 18, { flicker: 'breathe', seed: 6 });
    b.lamp([cx + 2, 1.2, cz + 2], 0xff6a20, 10, 8, { flicker: 'breathe', seed: 2 });
    snd(b, 'transformer', [cx, 1.5, cz]); snd(b, 'spark', [cx + 0.6, 2.8, cz]);
    // a welding robot of the repair line, idle beside it
    const W = weldArmParts(), base = new Prop();
    for (const part of [W.base]) base.parts.push(...part.parts);
    base.place(b, cx + 3.2, 0, cz - 2.5, -1.2);
    const t = new Prop(); t.parts.push(...W.turret.parts); t.place(b, cx + 3.2, 0.6, cz - 2.5, -1.2);
  }
  // the dead-end bay through the north-east doorway: where the loader goes (a shutter closes it; see the script)
  b.shell([[-34, -56], [-26, -56], [-25, -66], [-35, -66]], 0, { wall: 'concrete', floor: 'concreteScorch2', ceil: 'hullDark', ceilAt: () => 10, open: [{ at: [-30, -56], w: 8, h: 9 }], stains: 6 });
  b.wallpack(-34.9, 6, -62, -Math.PI / 2, { intensity: 5, dist: 8, flicker: 'dying' });

  // the passage to the tool crib, and the cyan door to the repair line (the passage itself is built with zone D)
  door(b, 'dCE', [x0 - 0.5, 0, -2], 'z', { w: 3.4, h: 3.4 });
  // lighting: mercury high-bays from the trusses (three dead), sodium packs under the catwalk, the crucible's glow,
  // red beacons on the crane, a cold light falling through the hoist house window
  for (const [x, z, fl] of [[-70, -44, 'hum'], [-56, -44, 'dying'], [-42, -44, 'hum'], [-28, -44, 'hum'], [-70, -30, 'hum'], [-42, -30, 'faulty'], [-28, -30, 'hum'], [-70, -12, 'hum'], [-56, -12, 'hum'], [-42, -12, 'dying'], [-28, -12, 'hum']] as const) b.highbay(x, saw(x, z), z, 3.4, { intensity: 260, angle: 0.5, beam: 0.14, flicker: fl, color: LIGHT.mercury, fill: fl === 'hum' ? 6 : 0 });
  for (const z of [-48, -36, -24, -12]) b.wallpack(x0 + 0.02, 5.2, z, -Math.PI / 2, { intensity: 8, dist: 10, flicker: z === -36 ? 'faulty' : 'hum' });
  for (const z of [-44, -30, -16]) b.wallpack(x1 - 0.02, 5.2, z, Math.PI / 2, { intensity: 8, dist: 10 });
  for (const x of [-74, -38]) b.beacon(x, 14.2, CZ + 2.3, { intensity: 6, dist: 8, under: true });
  snd(b, 'fan', [-50, 20, -10], [-30, 20, -40], [-70, 20, -40]); snd(b, 'drip', [-62, 1, -38], [-38, 1, -34]); snd(b, 'ice', [-56, 10, CZ], [-26, 1, -31]);
  snd(b, 'buzz', [-70, 14, -44], [-28, 14, -12]);

  // ---------------- the fight: Torches and a Bulwark on the floor, crawlers coming up out of the pits, a Strider on the catwalk
  D.triggers.push({ id: 'casting', min: [-80, 0, -10], max: [-20, 8, 3.5], once: true });
  D.waves.push({ id: 'castingW', trigger: 'casting', onDone: 'casting_clear', waves: [
    [{ type: 'torch', pos: [-60, 0, -20] }, { type: 'torch', pos: [-40, 0, -18] }, { type: 'bulwark', pos: [-50, 0, -26] }, { type: 'crawler', pos: [-64, -3, -40] }, { type: 'crawler', pos: [-60, -3, -38] }, { type: 'crawler', pos: [-40, -3, -34] }, { type: 'wasp', pos: [-50, 7, -30] }],
    [{ type: 'strider', pos: [-60, CW, -54.2] }, { type: 'torch', pos: [-28, 0, -46] }, { type: 'bulwark', pos: [-68, 0, -50] }, { type: 'crawler', pos: [-66, -3, -44] }, { type: 'crawler', pos: [-36, -3, -40] }, { type: 'crawler', pos: [-44, -3, -30] }],
    [{ type: 'wasp', pos: [-60, 10, -40] }, { type: 'wasp', pos: [-40, 10, -40] }, { type: 'torch', pos: [-74, 0, -40] }, { type: 'crawler', pos: [-76, 12.4, -46], hang: true }, { type: 'crawler', pos: [-36, 12.4, -50], hang: true }, { type: 'strider', pos: [-18.8, CW, -40] }],
  ] });
  D.pickups.push({ kind: 'health', pos: [-81.2, CW + 0.5, -40], amount: 25 }, { kind: 'cells', pos: [-20, 0.5, -52], amount: 40 }, { kind: 'health', pos: [-63, -2.5, -44], amount: 25 }, { kind: 'cells', pos: [-66, 0.5, 0], amount: 40 });
  D.canisters.push([-52, 0, -36], [-38.5, 0, -22], [-66.5, 0, -24], [-24, CW, -40]);
  void THREE;
}
