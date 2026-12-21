// D. REPAIR LINE ("the Cathedral") and E. TOOL CRIB. HALCYON's robot repair line runs the length of a 90 m nave under
// pointed-arch trusses: rows of welding robots either side of the centre aisle, and overhead the power-and-free
// conveyor carrying chassis on hooks (the moving ones are the script's; some on the hooks are not chassis but dormant
// robots, and they drop). At the north end the QA test bay with the Nova Mortar in its rig and a short range.
// Off the casting floor's west wall, the tool crib: cages, a counter, and an empty fabrication cradle.
import { at, cbox, cyl, rod } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { Prop } from '../../game/furniture';
import * as THREE from 'three';
import { insidePoly, type LevelBuilder, type V3 } from '../../game/level';
import { REPAIR as R, CRIB } from './layout';
import { door, snd, rect, slab } from './kit';
import { weldArm, toolCage, gasCage, catwalk, railing, drum, mcc, ibeam, hoseReel, fabCradle, chassis, bundle, skip, main } from './props';

/** the conveyor track: overhead along the nave's centre line */
export const TRACK = { x: -93, y: 9.2, z0: -101, z1: -16 };
/** dormant robots hanging on the conveyor hooks (each is a spawn in the gauntlet below) */
const HUNG: { type: 'bulwark' | 'torch'; z: number }[] = [
  { type: 'bulwark', z: -26 }, { type: 'torch', z: -34.8 }, { type: 'bulwark', z: -43.6 },
  { type: 'torch', z: -54.6 }, { type: 'bulwark', z: -63.4 }, { type: 'torch', z: -72.2 }, { type: 'torch', z: -83.2 },
];
export const hangSpots = () => HUNG.map((h) => ({ ...h, pos: [TRACK.x, TRACK.y - 3.7, h.z] as V3 }));

export function buildRepair(b: LevelBuilder) {
  const D = b.data, MID = (R.x0 + R.x1) / 2, HW = (R.x1 - R.x0) / 2;
  D.zones.push({ id: 'D', sees: ['C@dCD', 'Q', 'G@dDG'], name: 'REPAIR LINE', min: [R.x0, -1, R.z0], max: [R.x1, 27, R.z1], reverb: 'vault', fog: 0x10161e, fogDensity: 0.02, checkpoint: [-88, 0, -24], yaw: Math.PI / 2, exposure: 1.3, sky: 0xa8c0dc, ground: 0x1c1e24, amb: 0.5 });
  // a pointed (gothic) arch: two arcs of radius 10 springing at 16.5 from the walls, meeting at the 26 m crown
  const ARCH_R = 10, spring = R.crown - Math.sqrt(ARCH_R ** 2 - (ARCH_R - HW) ** 2);
  const arch = (x: number, z: number) => { void z; const d = Math.min(HW, Math.abs(x - MID)); return spring + Math.sqrt(Math.max(0, ARCH_R ** 2 - (d + ARCH_R - HW) ** 2)); };
  const poly: [number, number][] = [[R.x0 + 2, R.z1], [R.x1 - 2, R.z1], [R.x1, R.z1 - 2], [R.x1, R.z0 + 2], [R.x1 - 2, R.z0], [R.x0 + 2, R.z0], [R.x0, R.z0 + 2], [R.x0, R.z1 - 2]];
  b.shell(poly, 0, {
    wall: 'brick', floor: 'checker', ceil: 'hullDark', ceilAt: arch, res: 0.5, ribs: 6, panels: ['brick2', 'robotDark', 'vent', 'brick3'], wainscot: 'castIron', stains: 30,
    open: [{ at: [R.x1, -24], w: 3, h: 3.5 }, { at: [R.x1, -95], w: 6, h: 4.5 }, { at: [-93, R.z0], w: 3, h: 3.5 }],
  });
  // the trusses: an arched top chord on every bay, a tie beam at the springing, posts and diagonals between
  for (let z = R.z1 - 3; z > R.z0 + 1; z -= 6) {
    b.ceilingRib(arch, [R.x0, z], [R.x1, z], 0.4, 0.8, 'hullDark', 0.4);
    b.geo('hullDark', ibeam([R.x0, spring - 0.4, z], [R.x1, spring - 0.4, z], 0.5, 0.3));
    for (const dx of [-4.5, -2.2, 0, 2.2, 4.5]) { const x = MID + dx; b.geo('hullDark', rod([x, spring - 0.15, z], [x, arch(x, z) - 0.7, z], 0.07, 8)); }
    for (const s of [-1, 1]) { b.geo('hullDark', rod([MID + s * 4.5, spring - 0.15, z], [MID + s * 2.2, arch(MID + s * 2.2, z) - 0.7, z], 0.06, 8)); b.geo('hullDark', rod([MID, spring - 0.15, z], [MID + s * 2.2, arch(MID + s * 2.2, z) - 0.7, z], 0.06, 8)); }
  }
  b.ceilingRib(arch, [MID, R.z1], [MID, R.z0], 0.5, 0.4, 'hullDark', 0.6);
  // floor: checker plate aisles, painted work cells under each robot, a worn centre lane
  b.floorInset([MID - 2.4, R.z0 + 2], [MID + 2.4, R.z1 - 1], 0, 'concreteLane', null);
  // the conveyor: an I-beam track hung from the tie beams, the hooks, and a drive station at the south end
  b.geo('paintYellow2', ibeam([TRACK.x, TRACK.y, TRACK.z0], [TRACK.x, TRACK.y, TRACK.z1], 0.36, 0.2));
  b.geo('hullDark', ibeam([TRACK.x, TRACK.y + 0.5, TRACK.z0], [TRACK.x, TRACK.y + 0.5, TRACK.z1], 0.24, 0.14)); // the "power" rail above the "free" track
  for (let z = R.z1 - 3; z > R.z0 + 1; z -= 6) b.geo('hullDark', rod([TRACK.x, TRACK.y + 0.2, z], [TRACK.x, spring - 0.6, z], 0.04, 6));
  b.geo('hullDark', at(cbox(2.2, 1.6, 2.4, 0.05), TRACK.x, TRACK.y + 1.2, R.z1 + 2)); b.geo('castIron3', at(cyl(0.7, 0.3, 24), TRACK.x, TRACK.y + 1.2, R.z1 + 3.4, Math.PI / 2));
  // the dormant robots: each hangs from a hook trolley by a rod to its shoulders
  for (const h of HUNG) { b.geo('steel', rod([TRACK.x, TRACK.y, h.z], [TRACK.x, TRACK.y - 1.4, h.z], 0.035, 6)); chassis(2).parts.slice(0, 2).forEach((p) => b.geo(p.mat, p.g.clone().translate(TRACK.x, TRACK.y, h.z))); }
  // welding stations either side of the centre aisle: plinths, robots frozen mid-weld, cable festoons, work lights
  let k = 0;
  for (let z = R.z1 - 5; z > R.z0 + 14; z -= 7.4, k++) for (const s of [-1, 1]) {
    const x = MID + s * 3.4, pose: [number, number, number, number] = [s > 0 ? 1.7 + (k % 3) * 0.2 : -1.5 - (k % 2) * 0.3, 0.35 + (k % 3) * 0.12, 1.1 - (k % 2) * 0.25, 0.4];
    b.box([x - 0.8, 0, z - 0.8], [x + 0.8, 0.35, z + 0.8], 'castIron', true, 0.03);
    weldArm(pose).tint('~c').place(b, x, 0.35, z, 0);
    b.box([x - 0.9, 0.35, z - 0.9], [x + 0.9, 0.36, z + 0.9], 'hazard', false);
    mcc(1, k % 3 !== 1).place(b, MID + s * 5.9, 0, z + 1.6, s > 0 ? Math.PI / 2 : -Math.PI / 2); // lamps and gauge to the aisle
    b.geo('rubber', rod([MID + s * 5.8, 2.6, z + 1.6], [x, 0.9, z + 0.3], 0.03, 6));
  }
  // side aisles: parts racks, spare panels leaning on the walls, skips of scrap plating
  for (let z = R.z1 - 8; z > R.z0 + 16; z -= 15) { F.shelving(b, R.x0 + 0.45, 0, z, Math.PI / 2, 2.6, Math.abs(z)); F.shelving(b, R.x1 - 0.45, 0, z - 6, -Math.PI / 2, 2.6, Math.abs(z) + 3); }
  for (const z of [-30, -58, -82]) for (let i = 0; i < 4; i++) b.geo(i % 2 ? 'robotWhite' : 'robotDark', at(cbox(1.1, 1.6, 0.06, 0.03), R.x0 + 0.25 + i * 0.08, 0.8, z + i * 0.3, 0, Math.PI / 2, -0.18 + i * 0.02));
  skip('', 7).place(b, R.x1 - 1.5, 0, -48, Math.PI / 2); skip('', 9).place(b, R.x0 + 1.5, 0, -70, Math.PI / 2);
  drum('castIron2', false).place(b, R.x1 - 0.7, 0, -36, 0); drum('paintYellow2', true).place(b, R.x0 + 0.9, 0, -88, 0.3);
  main(b, [[R.x0 + 0.5, 13.5, R.z1 - 1], [R.x0 + 0.5, 13.5, R.z0 + 1]], 0.3, {}); main(b, [[R.x1 - 0.5, 12.8, R.z1 - 1], [R.x1 - 0.5, 12.8, R.z0 + 1]], 0.25, {});
  F.sign(b, MID, 5.2, R.z1 - 0.03, Math.PI, 'repairLine', 2.4); F.sign(b, R.x1 - 0.03, 2.8, -28, -Math.PI / 2, 'hotWork', 1.1);
  F.wallScreen(b, MID - 4, 3.2, R.z0 + 0.05, 0, 'qa', 1.4); F.sign(b, MID + 4, 3.2, R.z0 + 0.03, 0, 'ppe', 1.1);
  // a gallery along the west wall at +6 for a flanking route (Torches below, you above)
  // the ramp at the north end climbs to the gallery's end (the gallery stops where the ramp arrives), railed on the aisle
  // side; the wall side is flush to the brick
  catwalk(b, [[R.x0 + 0.9, -20], [R.x0 + 0.9, -86]], 6, 1.6, { rails: 'l' });
  railing(b, [R.x0 + 0.1, 6, -20], [R.x0 + 1.7, 6, -20]);
  for (let z = -22; z > -86; z -= 6) b.geo('hullDark', at(cbox(1.4, 0.2, 0.2, 0.02), R.x0 + 0.5, 5.65, z));
  b.ramp([R.x0 + 0.9, 0, -97], [R.x0 + 0.9, 6, -86], 1.6, 'grate', 0.3, { pos: 0, neg: 0 });

  // secret S3: one hook carries a loader's chest casing, hung low over the south aisle, its front wide open: the chest
  // plate has torn off its hinges and dangles by one corner down the casing's side. Climb the welding robot's base on
  // the plinth below and jump in; walk out the same way (the whole front is open, nothing to get stuck behind).
  {
    const z = -40, y = 2.2, x = MID + 3.4, p = new Prop();
    p.add('robotWhite', at(cbox(2.6, 0.12, 2.2, 0.03), 0, 0, 0), at(cbox(0.12, 2.2, 2.2, 0.03), -1.3, 1.1, 0), at(cbox(0.12, 2.2, 2.2, 0.03), 1.3, 1.1, 0), at(cbox(2.6, 2.2, 0.12, 0.03), 0, 1.1, 1.1), at(cbox(2.6, 0.12, 2.2, 0.03), 0, 2.2, 0));
    // the torn hinge line along the open front: two bent tabs where the plate hung, a scorched lip, the paint stripe
    p.add('hullDark', at(cbox(2.6, 0.1, 0.06, 0.01), 0, 2.12, -1.1), at(cbox(2.6, 0.05, 0.05, 0.01), 0, 0.08, -1.1));
    for (const hx of [-0.7, 0.7]) p.add('steel', at(cbox(0.22, 0.05, 0.16, 0.01), hx, 2.08, -1.17, -0.7, 0, hx * 0.3));
    // the plate itself, hung from its top corner (its centre of mass falls under the pivot), twisted against the side
    {
      const rot = new THREE.Euler(0, 1.4, -0.96), q = new THREE.Quaternion().setFromEuler(rot), c = new THREE.Vector3(-1.5, 0.95, -0.25);
      p.add('hullDark', at(cbox(2.0, 1.4, 0.1, 0.03), c.x, c.y, c.z, rot.x, rot.y, rot.z));
      p.add('robotWhite', at(cbox(1.6, 0.12, 0.02, 0.005), c.x, c.y, c.z, rot.x, rot.y, rot.z).translate(...new THREE.Vector3(0, 0.45, 0.06).applyQuaternion(q).toArray())); // its paint stripe
      const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, bb]) => new THREE.Vector3(a! * 1.0, bb! * 0.7, 0).applyQuaternion(q).add(c));
      const top = corners.reduce((m, v) => (v.y > m.y ? v : m));
      p.add('chain', rod([top.x, top.y, top.z], [-1.34, 2.15, -1.05], 0.03, 6));
    }
    p.solid([0, -0.05, 0], [1.3, 0.1, 1.1]); p.solid([-1.3, 1.1, 0], [0.06, 1.1, 1.1]); p.solid([1.3, 1.1, 0], [0.06, 1.1, 1.1]); p.solid([0, 1.1, 1.1], [1.3, 1.1, 0.06]); p.solid([0, 2.2, 0], [1.3, 0.06, 1.1]);
    p.place(b, x, y, z, 0);
    for (const dx of [-1, 1]) b.geo('chain', rod([x + dx, y + 2.2, z], [TRACK.x + dx * 0.4, TRACK.y, z], 0.03, 6));
    D.pickups.push({ kind: 'health', pos: [x - 0.6, y + 0.5, z + 0.2], amount: 25 }, { kind: 'cells', pos: [x + 0.6, y + 0.5, z + 0.2], amount: 60, flag: 'S3' });
    D.triggers.push({ id: 'secret_S3', min: [x - 1.2, y, z - 1], max: [x + 1.2, y + 2, z + 1], once: true });
    b.bulb(x + 1.22, y + 1.9, z, -Math.PI / 2, { intensity: 3, dist: 4, flicker: 'dying' });
  }

  // lighting: cold battens along both aisles (many dead), halogen floods over a few work cells, red beacons on the
  // conveyor drive, the QA bay's lights spilling through its doorway
  for (let z = R.z1 - 6; z > R.z0 + 4; z -= 12) for (const s of [-1, 1]) b.batten(MID + s * 5.5, spring - 0.5, z + (s > 0 ? 3 : 0), 2.4, 'z', { drop: 3.2, color: LIGHT.fluoro, intensity: 9, dist: 11, flicker: (z + s * 7) % 3 === 0 ? 'dying' : (Math.round(z) % 2 ? 'faulty' : 'hum') });
  for (const z of [-27, -49, -71, -93]) b.flood([MID, 7.4, z], [0, -0.85, 0.5], { mount: spring - 0.4, color: LIGHT.halogen, intensity: 160, angle: 0.4, len: 9, beam: 0.12, flicker: z === -71 ? 'faulty' : 'steady' });
  b.beacon(TRACK.x, TRACK.y + 2.05, R.z1 + 2, { intensity: 6, dist: 8 });
  snd(b, 'fan', [MID, 20, -30], [MID, 20, -60], [MID, 20, -90]); snd(b, 'spark', [MID + 3.4, 2.2, -42], [MID - 3.4, 2, -64]); snd(b, 'transformer', [TRACK.x, TRACK.y + 1, R.z1 + 2]);
  snd(b, 'ice', [MID, 8, -50]); snd(b, 'drip', [R.x0 + 1, 6, -70]);

  // passage from the casting floor, and the cyan door that guards it
  b.box([R.x1 - 0.1, -0.5, -25.6], [-82.9, 0, -22.4], 'checker');
  b.box([R.x1 - 0.1, 3.6, -25.6], [-82.9, 4.0, -22.4], 'hullDark');
  for (const zz of [-25.6, -22.4]) b.box([R.x1 - 0.1, 0, zz - 0.25], [-82.9, 3.6, zz + 0.25], 'concrete');
  door(b, 'dCD', [-84.5, 0, -24], 'z', { card: 'cyan' });
  // north to the furnace hall: the amber door (the corridor beyond is part of the hall's outline, ./hall.ts)
  door(b, 'dDG', [-93, 0, R.z0 - 0.25], 'x', { card: 'amber' });

  // ---------------- QA TEST BAY: the Nova Mortar on its proof rig, a 20 m range, the supervisor's desk
  {
    const qx0 = R.x1, qx1 = -64, qz0 = -101, qz1 = -89;
    D.zones.push({ id: 'Q', sees: ['D'], name: 'QA TEST BAY', min: [qx0 + 0.2, -1, qz0], max: [qx1, 8, qz1], reverb: 'ward', fog: 0x141820, fogDensity: 0.02, checkpoint: [-83, 0, -95], yaw: -Math.PI / 2, exposure: 1.3, sky: 0xc8d4e4, ground: 0x24262a, amb: 0.6 });
    const qPoly: [number, number][] = [[qx0, qz1], [qx1 - 3, qz1], [qx1, qz1 - 3], [qx1, qz0 + 3], [qx1 - 3, qz0], [qx0, qz0]];
    b.shell(qPoly, 0, {
      wall: 'concrete', floor: 'concreteScorch2', ceil: 'hullDark', ceilAt: (x: number) => (x < -78 ? 5.5 : 7), ribs: 4, panels: ['padded', 'castIron2', 'padded'], wainscot: 'brick3', stains: 10,
      open: [{ at: [qx0, -95], w: 6, h: 4.5 }],
    });
    door(b, 'dQA', [qx0 + 0.6, 0, -95], 'z', { lockedUntil: 'repair_clear', w: 6, h: 4.5, window: true });
    // the proof rig: a heavy cradle with clamp arms, a blast shield, the launcher waiting in it
    const p = new Prop();
    p.add('castIron', at(cbox(1.6, 1.0, 1.2, 0.05), 0, 0.5, 0)); p.add('hullDark', at(cbox(1.7, 0.1, 1.3, 0.02), 0, 1.05, 0));
    for (const s of [-1, 1]) p.add('steel', at(cbox(0.1, 0.5, 0.9, 0.02), s * 0.6, 1.35, 0), rod([s * 0.7, 1.1, -0.4], [s * 0.5, 1.6, -0.2], 0.03, 6));
    p.add('emi_5fe3f0_1.2', at(cbox(1.2, 0.02, 0.8, 0.005), 0, 1.11, 0));
    p.add('glass', at(cbox(0.04, 1.6, 2.4, 0.01), 1.4, 1.7, 0)); p.add('hullDark', at(cbox(0.1, 0.12, 2.5, 0.02), 1.4, 2.55, 0), at(cbox(0.1, 0.12, 2.5, 0.02), 1.4, 0.9, 0));
    p.solid([0, 0.55, 0], [0.85, 0.55, 0.65]);
    p.place(b, -82, 0, -95, 0);
    D.pickups.push({ kind: 'nova', pos: [-82, 1.55, -95] }, { kind: 'shells', pos: [-81.2, 0.5, -98.6], amount: 6 }, { kind: 'shells', pos: [-82.8, 0.5, -98.6], amount: 6 });
    // the range: a berm of sand at the far end, target frames, distance boards, a lane line
    for (const [x, z] of [[-73, -92.5], [-70.6, -97], [-69.3, -93.5]] as const) { // in front of the berm's toe
      b.box([x - 0.08, 0, z - 0.6], [x + 0.08, 1.6, z - 0.5], 'steel'); b.box([x - 0.08, 0, z + 0.5], [x + 0.08, 1.6, z + 0.6], 'steel');
      D.fracts.push({ id: `qaTarget${x}`, min: [x - 0.1, 0.5, z - 0.5], max: [x + 0.1, 2.2, z + 0.5], kind: 'panel', hp: 25 });
    }
    rangeBerm(b, qPoly, qx1, qz0, qz1);
    for (const x of [-79, -74, -69]) b.box([x - 0.04, 0, -100.9], [x + 0.04, 0.01, -89.1], 'paintYellow', false);
    // the supervisor's desk with the amber card, and a terminal logging the proof shots
    F.terminal(b, -84.6, 0, -99.6, Math.PI, ['qa', 'shift'], { chair: 'tipped' });
    D.pickups.push({ kind: 'card_amber', pos: [-84.6, 1.3, -99.9] });
    F.sign(b, -76, 3.6, qz1 - 0.03, Math.PI, 'qaBay', 1.4);
    b.troffer(-80, 5.5, -95, 2.4, 'x', { color: LIGHT.daylight, intensity: 9, dist: 9 });
    b.troffer(-72, 7, -95, 2.4, 'x', { color: LIGHT.daylight, intensity: 8, dist: 9, flicker: 'faulty' });
    b.flood([-66.6, 6.4, -90], [-0.6, -0.55, -0.55], { mount: 7, color: LIGHT.halogen, intensity: 110, angle: 0.35, len: 9, beam: 0.1 });
    hoseReel().place(b, -78, 0, -89.05, Math.PI);
  }

  // ---------------- E. TOOL CRIB (an L off the casting floor's west wall)
  D.zones.push({ id: 'E', sees: ['C@dCE'], name: 'TOOL CRIB', min: [CRIB.x0, -1, CRIB.z0], max: [CRIB.x1 + 0.6, 4.5, CRIB.z1], reverb: 'ward', fog: 0x12161c, fogDensity: 0.025, checkpoint: [-86, 0, -2], yaw: Math.PI / 2, exposure: 1.3, sky: 0xb0c4dc, ground: 0x20222a, amb: 0.6 });
  const crib: [number, number][] = [[CRIB.x0, CRIB.z0], [-91, CRIB.z0], [-91, -5], [CRIB.x1, -5], [CRIB.x1, CRIB.z1], [CRIB.x0, CRIB.z1]];
  b.shell(crib, 0, { wall: 'concrete', floor: 'checker', ceil: 'hullDark', ceilAt: () => 3.8, noFloor: true, concave: true, ribs: 3, panels: ['castIron2', 'padded'], wainscot: 'brick3', stains: 10, open: [{ at: [CRIB.x1, -2], w: 3.4, h: 3.4 }] });
  slab(b, crib, 0, 'checker2');
  b.box([CRIB.x1, -0.5, -3.8], [-82.9, 0, -0.2], 'checker'); // the threshold between the walls
  // the counter with its hatch, a check-out board, cages behind
  b.box([-92, 0, -5], [-91.2, 1.05, 3.8], 'hullDark', true, 0.03); b.box([-92.1, 1.05, -5], [-91.1, 1.12, 3.8], 'castIron3', false);
  F.wallScreen(b, -87.4, 1.8, 3.95, Math.PI, 'crib', 0.9);
  toolCage(2.6).place(b, -97.6, 0, 3.4, Math.PI); toolCage(2.6, { open: true }).place(b, -94.6, 0, 3.4, Math.PI); toolCage(2.4).place(b, -99.5, 0, -0.5, -Math.PI / 2);
  gasCage(6).place(b, -95.5, 0, -9.5, 0);
  bundle(3, 'castIron3').place(b, -97.8, 0, -7.6, 0.4);
  // STORY TODO: what the Foundry gives you. The cradle takes any pickup; place it here when the story decides
  fabCradle().place(b, -96.5, 0, -3.2, 0);
  b.lamp([-96.5, 2.2, -3.2], 0x5fe3f0, 4, 4, { flicker: 'breathe', seed: 3 });
  D.pickups.push({ kind: 'cells', pos: [-91.6, 1.6, -3], amount: 60 }, { kind: 'health', pos: [-91.6, 1.6, 1], amount: 25 }, { kind: 'health', pos: [-89, 0.5, 2.8], amount: 25 });
  F.sign(b, CRIB.x1 + 0.03, 3.0, 1.2, Math.PI / 2, 'toolCrib', 1.0);
  for (const [x, z, fl] of [[-88, -1, 'hum'], [-96, 1, 'faulty'], [-95.5, -7, 'hum']] as const) b.troffer(x, 3.8, z, 1.2, 'x', { intensity: 7, dist: 7, flicker: fl });
  snd(b, 'buzz', [-88, 3.6, -1]); snd(b, 'terminal', [-87.4, 1.8, 3.8]);

  // ---------------- the gauntlet: HALCYON wakes the units on the hooks, in stages; a Bulwark anchors the last
  // (the Slag Hauler is parked: decision 194)
  D.triggers.push({ id: 'repair', min: [R.x0, 0, -30], max: [R.x1, 8, -18], once: true });
  const hung = hangSpots();
  D.waves.push({ id: 'repairW', trigger: 'repair', onDone: 'repair_clear', waves: [
    [{ type: hung[0]!.type, pos: hung[0]!.pos, hang: true }, { type: hung[1]!.type, pos: hung[1]!.pos, hang: true }, { type: 'crawler', pos: [MID - 2, 0, -50] }, { type: 'crawler', pos: [MID + 2, 0, -52] }, { type: 'crawler', pos: [MID, 0, -56] }],
    [{ type: hung[2]!.type, pos: hung[2]!.pos, hang: true }, { type: hung[3]!.type, pos: hung[3]!.pos, hang: true }, { type: hung[4]!.type, pos: hung[4]!.pos, hang: true }, { type: 'wasp', pos: [MID, 10, -60] }, { type: 'strider', pos: [R.x0 + 0.9, 6, -70] }],
    [{ type: 'bulwark', pos: [MID, 0, -96] }, { type: hung[5]!.type, pos: hung[5]!.pos, hang: true }, { type: hung[6]!.type, pos: hung[6]!.pos, hang: true }, { type: 'crawler', pos: [MID - 2, 0, -86] }, { type: 'crawler', pos: [MID + 2, 0, -88] }],
  ] });
  D.pickups.push({ kind: 'health', pos: [R.x0 + 1, 0.5, -45], amount: 25 }, { kind: 'cells', pos: [R.x1 - 1, 0.5, -66], amount: 40 }, { kind: 'cells', pos: [R.x0 + 0.9, 6.5, -60], amount: 40 }, { kind: 'health', pos: [R.x1 - 1, 0.5, -86], amount: 25 });
  D.canisters.push([MID - 1.5, 0, -46], [MID + 1.5, 0, -68], [R.x1 - 1, 0, -78], [R.x0 + 1.2, 0, -32]);
  void rect; void railing;
}

/**
 * The range's bullet trap: sand banked against the end walls at its angle of repose (~35 degrees), crest against the
 * brick, lumpy, cratered where the proof rounds struck behind each target. A steel kick plate at the toe, an angled
 * deflector baffle hung over the crest, and a flood grazing the face so its shape reads.
 */
function rangeBerm(b: LevelBuilder, poly: [number, number][], xEnd: number, z0: number, z1: number) {
  const H = 2.7, RUN = 3.9, step = 0.2, x0 = xEnd - 6;
  // distance to the end walls only (the flat end and its two chamfers)
  const ends = poly.filter(([x]) => x > xEnd - 3.5);
  const segs: [[number, number], [number, number]][] = [];
  for (let i = 0; i < poly.length; i++) { const a = poly[i]!, c = poly[(i + 1) % poly.length]!; if (ends.includes(a) && ends.includes(c)) segs.push([a, c]); }
  const dist = (x: number, z: number) => Math.min(...segs.map(([a, c]) => { const dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); }));
  const craters: [number, number, number][] = [[-64.6, 1.6, -92.6], [-64.6, 1.3, -97.1], [-64.6, 1.9, -93.7], [-64.6, 1.1, -95.4], [-64.6, 2.1, -96.2]];
  const lump = (x: number, z: number) => Math.sin(x * 2.3 + z * 1.1) * Math.sin(z * 3.1 - x * 0.7) * 0.05 + Math.sin(x * 7.9 + z * 5.3) * 0.015;
  const h = (x: number, z: number) => {
    const d = dist(x, z), u = Math.max(0, Math.min(1, (d - 0.5) / RUN));
    let y = H * (1 - u * u * (3 - 2 * u)) * (1 - 0.06 * Math.max(0, 1 - d / 0.5)) - 0.05 + lump(x, z) * (1 - u * 0.4);
    // each crater: a dished hit in the face at the height the rounds struck it
    for (const [, cy, cz] of craters) { const ex = xEnd - 0.5 - (H - cy) * (RUN / H) * 0.62; const r2 = ((x - ex) ** 2) + ((z - cz) ** 2); y -= 0.16 * Math.exp(-r2 / 0.09) - 0.05 * Math.exp(-r2 / 0.4); }
    return y;
  };
  const nx = Math.ceil((xEnd - x0) / step), nz = Math.ceil((z1 - z0) / step), pos: number[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const xa = x0 + i * step, xb = xa + step, za = z0 + j * step, zb = za + step;
    if (!insidePoly(poly, (xa + xb) / 2, (za + zb) / 2)) continue;
    const A = [xa, h(xa, za), za], B = [xb, h(xb, za), za], C = [xb, h(xb, zb), zb], D = [xa, h(xa, zb), zb];
    if (A[1]! < 0 && B[1]! < 0 && C[1]! < 0 && D[1]! < 0) continue;
    pos.push(...A, ...D, ...C, ...A, ...C, ...B);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  b.solid('sand', g, 'mesh');
  // the kick plate along the toe of the flat face, and the baffle: a bolted steel plate angled down over the crest
  const toe = xEnd - 0.5 - RUN - 0.15;
  b.box([toe - 0.04, 0, z0 + 3.4], [toe + 0.04, 0.32, z1 - 3.4], 'castIron2', true, 0.01);
  for (let z = z0 + 3.6; z < z1 - 3.4; z += 0.8) b.geo('steel', at(cyl(0.025, 0.03, 8), toe - 0.05, 0.22, z, 0, 0, Math.PI / 2));
  const baffle = at(cbox(0.06, 1.6, z1 - z0 - 4.2, 0.01), xEnd - 1.6, 5.6, (z0 + z1) / 2, 0, 0, -0.75);
  b.geo('castIron2', baffle);
  for (const z of [z0 + 3, (z0 + z1) / 2, z1 - 3]) b.geo('hullDark', rod([xEnd - 1.2, 6.2, z], [xEnd - 1.2, 7, z], 0.035, 6));
  b.flood([xEnd - 9, 6.6, (z0 + z1) / 2], [0.85, -0.5, 0], { mount: 7, color: LIGHT.halogen, intensity: 60, angle: 0.5, len: 7, beam: 0.06, flicker: 'hum' });
}

