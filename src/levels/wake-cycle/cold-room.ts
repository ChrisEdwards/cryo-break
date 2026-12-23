// Cold Storage (zone E): the ice, the gantry and its ramp. The crane and what it does: coldstorage*.ts.
import * as THREE from 'three';
import { cbox, at, cyl, rod } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { type LevelBuilder } from '../../game/level';
import { DECK } from './podbay';
import { buildCraneBay, CRANE } from './coldstorage-props';

export function buildColdRoom(b: LevelBuilder) {
  const D = b.data;
  const AMB = 0xffa030;
  // ---------------- E. COLD STORAGE ----------------
  D.zones.push({ id: 'E', name: 'COLD STORAGE', cold: 1, min: [21, 0, -94], max: [47, 10, -68], reverb: 'vault', fog: 0x496784, fogDensity: 0.033, checkpoint: [23, 0, -81], yaw: -Math.PI / 2, sees: ['C@dCE', 'D@dCD'], exposure: 1.27, sky: 0xd8ecff, ground: 0x46596e, amb: 0.72 });
  // a warehouse: chamfered west corners, a sawtooth roof whose steep faces are glazed light panels
  const saw = (x: number, z: number) => { void z; const u = (x - 21) / 6.5; return 10 + 1.8 * (u - Math.floor(u)); };
  // The freight racks' roof steel runs north-south on two lines, wall to wall; four pylons set into the north and
  // south walls carry it, so the ice is open floor.
  const rackX = [30.6, 37.4], pylonZ = [-68, -94];
  b.shell([[25, -68], [47, -68], [47, -94], [25, -94], [21, -90], [21, -72]], 0, {
    wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: saw, res: 0.5, ribs: 4, panels: ['padded', 'padded', 'vent', 'padded'], wainscot: 'hullDark', stains: 12,
    open: [{ at: [21, -81], w: 3, h: 3.5 }, { at: [44, -68], w: 2.2, h: 2.6 }], ribSkip: rackX.flatMap((x) => pylonZ.map((z): [number, number] => [x, z])) });
  for (const x of [27.5, 34, 40.5]) {
    for (let z = -92; z > -69; z -= 3) {
      b.strip([x - 0.07, 10.28, z - 1.35], [x - 0.014, 11.51, z + 1.35], LIGHT.mercury, 0.69);
      b.box([x - 0.14, 10, z - 1.5], [x, 11.8, z - 1.34], 'gunmetal', false);
      b.box([x - 0.15, 10.04, z - 1.34], [x, 10.24, z + 1.37], 'steel', false);
      b.box([x - 0.12, 11.52, z - 1.34], [x, 11.68, z + 1.37], 'gunmetal', false);
    }
  }
  D.iceFloors.push({ min: [28, -0.1, -90], max: [40, 0.3, -72] });
  b.surface([28, 0, -90], [40, 0.06, -72], 'ice');
  b.box([28, 0, -90], [40, 0.06, -72], 'ice', false);
  b.floorInset([21.6, -93.4], [26.5, -68.6], 0, 'floor'); b.floorInset([43.4, -93.4], [46.6, -68.6], 0, 'deckPaint');
  // The ramp climbs the north wall into the gantry, off the ice. You reach its foot along the west aisle and it lands
  // at the gantry's north end, beside the S3 coolant wall.
  const rampWidth = 3.2, rampZ = -68.55 - rampWidth / 2, rampFoot = 28, rampTop = 43;
  b.box([43, 4.7, -94], [47, 5, -68], 'grate');
  for (const [from, to] of [[-94, -83.56], [-81.24, rampZ - rampWidth / 2 - 0.09]]) {
    b.physics_box([43, 5.54, (from + to) / 2], [0.075, 0.54, (to - from) / 2]);
    for (const y of [5.16, 5.57, 6.04]) b.geo(y === 6.04 ? 'steel' : 'gunmetal', at(cbox(0.087, 0.085, to - from, 0.012), 43, y, (from + to) / 2));
    const count = Math.ceil((to - from) / 2);
    for (let i = 0; i <= count; i++) b.geo('steel', at(cbox(0.11, 1.05, 0.12, 0.016), 43, 5.56, from + (to - from) * i / count));
  }
  for (let z = -92; z > -69; z -= 6) b.box([42.9, 0, z - 0.2], [43.3, 4.7, z + 0.2], 'steel');
  b.ramp([rampFoot, 0, rampZ], [rampTop, 5, rampZ], rampWidth, 'grate', 0.3, false, 'hullDark');
  // Its guards match the gantry's: posts, a kick rail, a mid rail and a handrail, set to the slope.
  {
    const run = rampTop - rampFoot, rise = 5, slope = Math.atan2(rise, run), len = Math.hypot(run, rise);
    const deckY = (x: number) => rise * (x - rampFoot) / run;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), slope);
    for (const side of [-1, 1]) {
      const z = rampZ + side * (rampWidth / 2 + 0.05), x0 = rampFoot + 0.1, x1 = rampTop - 0.06;
      for (const [y, r, mat] of [[0.16, 0.032, 'gunmetal'], [0.57, 0.032, 'gunmetal'], [1.04, 0.042, 'steel']] as const) {
        b.geo(mat, rod([x0, deckY(x0) + y, z], [x1, deckY(x1) + y, z], r, 8));
      }
      const posts = Math.ceil((x1 - x0) / 1.9);
      for (let i = 0; i <= posts; i++) { const x = x0 + (x1 - x0) * i / posts; b.geo('steel', at(cbox(0.11, 1.05, 0.12, 0.016), x, deckY(x) + 0.56, z)); }
      b.physics.addStaticBox(new THREE.Vector3((rampFoot + rampTop) / 2, rise / 2 + 0.55 / Math.cos(slope), z), new THREE.Vector3(len / 2, 0.55, 0.05), q);
    }
    // The fill under the low end is a framed, plated skirt: stiffeners on the face the ice sees.
    const face = rampZ - rampWidth / 2 + 0.04 - 0.035, fillEnd = rampFoot + 2.5 / Math.tan(slope);
    for (let x = rampFoot + 1.3; x < fillEnd - 0.2; x += 1.5) b.geo('gunmetal', at(cbox(0.13, deckY(x) - 0.36, 0.06, 0.012), x, (deckY(x) - 0.36) / 2, face));
    b.geo('steel', at(cbox(fillEnd - rampFoot - 0.6, 0.12, 0.07, 0.015), (rampFoot + fillEnd) / 2 + 0.3, 0.06, face));
  }
  b.geo('hazard', at(cbox(0.24, 0.013, rampWidth, 0.005), rampFoot - 0.14, 0.072, rampZ));
  for (const side of [-1, 1]) {
    const z = rampZ + side * (rampWidth / 2 + 0.06);
    b.geo('gunmetal', at(cbox(0.27, 0.64, 0.19, 0.031), rampFoot - 0.13, 0.33, z));
    b.glow(at(cbox(0.11, 0.06, 0.12, 0.012), rampFoot - 0.20, 0.66, z), AMB, 1.6);
  }
  // The pylons: I-section steel from the floor into the sawtooth, half buried in the wall, a knee brace to each beam.
  for (const x of rackX) for (const wz of pylonZ) {
    const inward = wz > -81 ? -1 : 1, top = saw(x, wz);
    b.column(x, wz, 0, top, 0.7, 'steel');
    for (const y of [2.4, 6.1]) b.geo('gunmetal', at(cbox(0.84, 0.12, 0.84, 0.02), x, y, wz));
    b.geo('steel', rod([x, 7.3, wz + inward * 0.35], [x, 9.4, wz + inward * 2.2], 0.07, 8));
    b.geo('gunmetal', at(cbox(0.1, 0.62, 0.3, 0.012), x, 9.1, wz + inward * 0.5));
  }
  // The ramp is hung where it clears its own fill: a cantilever off the east pylon and a tension rod to the beam above.
  {
    const x = rackX[1]!, deck = 5 * (x - rampFoot) / (rampTop - rampFoot) - 0.34, outer = rampZ - rampWidth / 2 - 0.18;
    b.geo('gunmetal', at(cbox(0.3, 0.2, -68.35 - outer, 0.02), x, deck - 0.1, (outer - 68.35) / 2));
    b.geo('steel', rod([x, deck - 1.25, -68.38], [x, deck - 0.2, rampZ], 0.06, 8));
    b.geo('steel', rod([x, deck, outer + 0.05], [x, 9.4, outer + 0.05], 0.032, 8));
    b.geo('gunmetal', at(cyl(0.07, 0.16, 10), x, deck + 0.02, outer + 0.05));
  }
  // Freight cassettes hang over the ice from the roof steel, clear of the floor and the ramp.
  for (const x of rackX) for (const hangingZ of [-78.67, -85.53, -89.03]) {
    F.cassette(b, x, 3.2, hangingZ, 2.4, x < 35 ? 0x71b9ff : 0x5fe3f0);
    b.cylinder([x, 8.25, hangingZ], 0.12, 2.3, 'steel', false, 8);
  }
  for (const x of rackX) for (const [start, end] of [[-94, -85.1], [-79, -68]]) {
    b.box([x - 0.2, 9.4, start], [x + 0.2, 9.8, end], 'steel', false);
  }
  buildCraneBay(b);
  D.pickups.push({ kind: 'card_amber', pos: [CRANE.home - 0.72, CRANE.parkY + 1.37, CRANE.z], lockedUntil: 'crane_docked' });
  // Accessible from the shield wall's near side with the starting Pulse Repeater.
  D.pickups.push({ kind: 'cells', pos: [24.2, 0.48, -76.5], amount: 40 });
  D.canisters.push([30, 0, -78], [35.1, 0, -87.1], [38.5, 0, -77.65], [28.5, 0, -86], [40, 0, -91], [44.5, 5, -78]);
  D.pickups.push({ kind: 'cells', pos: [46, 0.5, -70], amount: 60 }, { kind: 'health', pos: [46, 5.4, -92], amount: 25 });
  // lights: cold white spotlights through fog
  // mercury-vapour high-bays: cold shafts through the freezing fog. One is dying. A sodium pack lights the gantry.
  for (const [x, z, fl] of [[28, -74, 'hum'], [40, -74, 'hum'], [28, -88, 'dying'], [40, -88, 'hum']] as const) b.highbay(x, saw(x, z), z, saw(x, z) - 8.6, { intensity: 320, angle: 0.48, beam: 0.2, flicker: fl, fill: 10 });
  b.wallpack(46.98, 8, -80, Math.PI / 2, { intensity: 12, dist: 10 });
  b.flood([35, 9.2, -93.5], [0, -0.75, 0.66], { mount: saw(35, -93.5), color: LIGHT.halogen, intensity: 110, angle: 0.25, len: 6, beam: 0.12 });
  D.triggers.push({ id: 'enter_E', min: [22, 0, -94], max: [47, 10, -68], once: true });
  D.waves.push({ id: 'coldA', trigger: 'enter_E', onDone: 'cold_clear', waves: [
    [{ type: 'bulwark', pos: [38, 0, -82] }, { type: 'wasp', pos: [34, 4, -76] }, { type: 'wasp', pos: [34, 4, -86] }, { type: 'wasp', pos: [40, 4, -80] }],
    [{ type: 'strider', pos: [45, 5, -88] }, { type: 'bulwark', pos: [44, 0, -73] }, { type: 'wasp', pos: [28, 6, -90] }, { type: 'wasp', pos: [32.4, 6, -76] }],
  ] });
  // secret S3 behind frozen coolant
  D.fracts.push({ id: 'S3ice', min: [42.9, 0, -68.1], max: [45.1, 2.6, -67.4], kind: 'ice', hp: 40, secret: 'S3' });
  b.room([41.5, 0, -67], [46.5, 2.8, -63], { wall: 'hull', floor: 'floor', ceil: 'hullDark', ribs: 0, stains: 3, open: [{ wall: 'n', c: 44, w: 2.2, h: 2.6 }] });
  D.pickups.push({ kind: 'health', pos: [43, 0.5, -64], amount: 25 }, { kind: 'cells', pos: [45, 0.5, -64], amount: 60, flag: 'S3' });
  D.triggers.push({ id: 'secret_S3', min: [41.5, 0, -67], max: [46.5, 2.8, -63], once: true });
  b.bulb(44, 2.4, -63.02, 0, { intensity: 7, dist: 5, flicker: 'faulty' });
}

export function dressColdRoom(b: LevelBuilder) {
  // E. racks of cryo cassettes, the manifest (two missing), cold warning
  F.shelving(b, 21.4, 0, -74.4, -Math.PI / 2, 2.4, 3); F.shelving(b, 21.4, 0, -77.3, -Math.PI / 2, 2.4, 5); F.shelving(b, 21.4, 0, -86.8, -Math.PI / 2, 2.4, 7);
  F.wallScreen(b, 46.98, 6.4, -86, Math.PI / 2, 'inventory', 1.0);
  F.chair(b, 45.6, 5, -84.6, 1.2, true);
  F.sign(b, 21.02, 2.7, -84.2, -Math.PI / 2, 'hazardCold', 1.1);
  F.toolCart(b, 45.2, 0, -90.5, 1.4);
  // hull monitors: a big one high on the west wall beside the door, between the rack lines so the ice sees it through
  // the fog; one on the gantry by the inventory
  F.hullMonitor(b, 21, 5.7, -84.6, -Math.PI / 2, 2.0, DECK, { conduit: 0.6 });
  F.hullMonitor(b, 47, 6.75, -75.5, Math.PI / 2, 1.0, DECK, { conduit: 0.4 });
}
