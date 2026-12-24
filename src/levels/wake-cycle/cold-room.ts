// Cold Storage (zone E): what you walk on, fight and pick up. The room round it: cold-*.ts. The crane: coldstorage*.ts.
import * as THREE from 'three';
import * as F from '../../game/furniture';
import { type LevelBuilder } from '../../game/level';
import { DECK } from './podbay';
import { collidersOnly } from '../kit/paint';
import { buildCanyon } from './cold-canyon';
import { buildColdFloor, ICE } from './cold-floor';
import { floods, inCold } from './cold-light';
import { buildColdCasters, buildColdGear, buildNook } from './cold-gear';
import { buildColdHoar } from './cold-hoar';
import { buildColdShell, HALL, saw, STEEL } from './cold-shell';
import { buildColdWalk, DECK as GANTRY, EDGE, POSTS, RAILS, RAMP } from './cold-walk';
import { buildCraneBay, CRANE } from './coldstorage-props';

export function buildColdRoom(b: LevelBuilder) {
  const D = b.data;
  // ---------------- E. COLD STORAGE ----------------
  D.zones.push({ id: 'E', name: 'COLD STORAGE', cold: 1, min: [21, 0, -94], max: [47, 10, -68], reverb: 'vault', fog: 0x141d30, fogDensity: 0.0085, checkpoint: [23, 0, -81], yaw: -Math.PI / 2, sees: ['C@dCE', 'D@dCD'], exposure: 1.32, rich: 0.35, sky: 0xd3def2, ground: 0x5d6c84, amb: 0.5 });
  // What stops bodies and shots is the plain warehouse; what you see is built over it: cold-shell.ts, cold-canyon.ts and
  // cold-floor.ts. The north wall is a mesh guard, and still a wall to a bullet.
  collidersOnly(b, () => {
    b.shell(HALL.map(([x, z]) => [x, z]), 0, { wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: (x) => saw(x), res: 0.5, open: [{ at: [21, -81], w: 3, h: 3.5 }, { at: [44, -68], w: 2.2, h: 2.6 }] });
    b.floorInset([21.6, -93.4], [26.5, -68.6], 0, 'floor'); b.floorInset([43.4, -93.4], [46.6, -68.6], 0, 'deckPaint');
    for (const x of STEEL) for (const z of [-68, -94]) b.column(x, z, 0, saw(x), 0.7, 'steel');
  });
  D.iceFloors.push({ min: [ICE[0], -0.1, ICE[1]], max: [ICE[2], 0.3, ICE[3]] });
  b.surface([ICE[0], 0, ICE[1]], [ICE[2], 0.06, ICE[3]], 'ice');
  inCold(b, () => { buildColdShell(b); buildCanyon(b); });
  buildColdFloor(b);
  collidersOnly(b, () => {
    b.box([EDGE, 4.7, -94], [47, GANTRY, -68], 'grate');
    // rails, not boxes: the Strider up there shoots out between the bars, and you shoot back
    for (const [from, to] of RAILS) b.physics.addRail(new THREE.Vector3(EDGE, GANTRY, from), new THREE.Vector3(EDGE, GANTRY, to), 1.08, 0.075);
    for (const z of POSTS) b.box([42.9, 0, z - 0.2], [43.3, 4.7, z + 0.2], 'steel');
    const { width, z, foot, top, rise } = RAMP, run = top - foot, slope = Math.atan2(rise, run), len = Math.hypot(run, rise);
    b.ramp([foot, 0, z], [top, rise, z], width, 'grate', 0.3, false, 'hullDark');
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), slope);
    for (const side of [-1, 1]) b.physics.addStaticBox(new THREE.Vector3((foot + top) / 2, rise / 2 + 0.55 / Math.cos(slope), z + side * (width / 2 + 0.05)), new THREE.Vector3(len / 2, 0.55, 0.05), q);
  });
  inCold(b, () => { buildColdWalk(b); buildColdGear(b); buildColdHoar(b); });
  inCold(b, () => buildColdCasters(b), true);
  buildCraneBay(b);
  D.pickups.push({ kind: 'card_amber', pos: [CRANE.home - 0.72, CRANE.parkY + 1.37, CRANE.z], lockedUntil: 'crane_docked' });
  // Accessible from the shield wall's near side with the starting Pulse Repeater.
  D.pickups.push({ kind: 'cells', pos: [24.2, 0.48, -76.5], amount: 40 });
  D.canisters.push([30, 0, -78], [35.1, 0, -87.1], [38.5, 0, -77.65], [28.5, 0, -86], [40, 0, -91], [44.5, 5, -78]);
  D.pickups.push({ kind: 'cells', pos: [46, 0.5, -70], amount: 60 }, { kind: 'health', pos: [46, 5.4, -92], amount: 25 });
  floods(b, saw);
  b.wallpack(46.98, 8, -80, Math.PI / 2, { color: 0xffc893, intensity: 6, dist: 7 });
  D.triggers.push({ id: 'enter_E', min: [22, 0, -94], max: [47, 10, -68], once: true });
  D.waves.push({ id: 'coldA', trigger: 'enter_E', onDone: 'cold_clear', waves: [
    [{ type: 'bulwark', pos: [38, 0, -82] }, { type: 'wasp', pos: [34, 4, -76] }, { type: 'wasp', pos: [34, 4, -86] }, { type: 'wasp', pos: [40, 4, -80] }],
    [{ type: 'strider', pos: [45, 5, -88] }, { type: 'bulwark', pos: [44, 0, -73] }, { type: 'wasp', pos: [28, 6, -90] }, { type: 'wasp', pos: [32.4, 6, -76] }],
  ] });
  // secret S3 behind frozen coolant
  D.fracts.push({ id: 'S3ice', min: [42.9, 0, -68.1], max: [45.1, 2.6, -67.4], kind: 'ice', hp: 40, secret: 'S3' });
  collidersOnly(b, () => b.room([41.5, 0, -67], [46.5, 2.8, -63], { wall: 'hull', floor: 'floor', ceil: 'hullDark', ribs: 0, open: [{ wall: 'n', c: 44, w: 2.2, h: 2.6 }] }));
  b.physics_box([44, -0.15, -67.75], [1.1, 0.15, 0.35]); // the sill between the hall's floor and the nook's
  inCold(b, () => buildNook(b));
  D.pickups.push({ kind: 'health', pos: [43, 0.5, -64], amount: 25 }, { kind: 'cells', pos: [45, 0.5, -64], amount: 60, flag: 'S3' });
  D.triggers.push({ id: 'secret_S3', min: [41.5, 0, -67], max: [46.5, 2.8, -63], once: true });
  b.bulb(44, 2.4, -63.02, 0, { intensity: 7, dist: 5, flicker: 'faulty' });
}

export function dressColdRoom(b: LevelBuilder) {
  // The manifest (two missing) and the cold warning.
  F.wallScreen(b, 46.98, 6.4, -86, Math.PI / 2, 'inventory', 1.0);
  F.sign(b, 21.02, 2.7, -84.2, -Math.PI / 2, 'hazardCold', 1.1);
  // hull monitors: a big one high on the west wall beside the door, between the rack lines so the ice sees it through
  // the fog; one on the gantry by the inventory
  F.hullMonitor(b, 21, 5.7, -84.6, -Math.PI / 2, 2.0, DECK, { conduit: 0.6 });
  F.hullMonitor(b, 47, 6.75, -75.5, Math.PI / 2, 1.0, DECK, { conduit: 0.4 });
}
