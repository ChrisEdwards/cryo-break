import { JUMP_HEADROOM, WALL_T, smoothRamp, type LevelBuilder, type V3 } from '../../game/level';
import { hullMonitor } from '../../game/furniture';
import { at, cbox, cyl, rod, torus } from '../../render/models';
import { T } from '../../tuning';
import { NURSERY, NURSERY_RELEASE } from './nursery';
import { lightBar, rail } from './fixtures';
import { portal } from './opening-parts';
import { SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import {
  BYPASS, GATE_W, GATE_X, GATE_Z, LEVER_POS, LOBBY_ENTRY_W, LOBBY_ENTRY_X, LOBBY_ENTRY_Z, LOBBY_FLOOR as FLOOR,
  NURSERY_HATCH, NURSERY_SILL, NURSERY_X, NURSERY_Z, SERVICE_YAW, TRANSFER_SHUTTER, TRANSFER_W, TRANSFER_X, TRANSFER_Z,
} from './layout';

const TEAL = 0x70dcd4;
const SODIUM = 0xffc387;
const HOLD = 0xff623b;
const DOOR_H = 2.73;
const RAMP_Z = -97.02, RAMP_W = 3.92, RAMP_START = 0.55;
const WALK_Z = RAMP_Z + RAMP_W / 2;
export const RACK: V3 = [12.35, FLOOR + 1.27, -89.42];
export const INSPECTION_Z = -94.69;
export const INSPECTION_Y = FLOOR + 1.32;
export const INSPECTION_FLANGE: V3 = [24.07, INSPECTION_Y, -95.62];

export function buildQuarantine(b: LevelBuilder) {
  b.data.zones.push({
    id: 'quarantine-lobby', name: 'DECK 3 · LIFT LOBBY', min: [-2.7, FLOOR - 0.2, -104.94], max: [TRANSFER_X, 23.7, -88.69],
    checkpoint: [1.05, FLOOR, -93.93], yaw: SERVICE_YAW,
    sees: ['spire-access', 'spire-shaft', `quarantine-lock@${TRANSFER_SHUTTER}`],
    reverb: 'hall', fog: 0x172827, fogDensity: 0.022, sky: 0x9ccbcb, ground: 0x40362d, exposure: 1.13, amb: 0.47, cold: 0.83,
  }, {
    id: 'quarantine-lock', name: 'QUARANTINE SALLY PORT', min: [TRANSFER_X, FLOOR - 0.2, -98.2], max: [GATE_X, 20.9, -88.64],
    checkpoint: [18.65, FLOOR, -92.84], yaw: SERVICE_YAW,
    sees: [`quarantine-lobby@${TRANSFER_SHUTTER}`, 'nursery-intake'],
    reverb: 'corridor', fog: 0x142324, fogDensity: 0.027, sky: 0xa6d1ca, ground: 0x3b2922, exposure: 1.10, amb: 0.48, cold: 0.91,
  }, {
    id: 'nursery-intake', name: 'PROPAGATION INTAKE', min: [GATE_X, FLOOR - 0.2, -92.05], max: [NURSERY_X, 19, -88.52],
    checkpoint: [31.1, NURSERY_SILL, NURSERY_Z], yaw: -Math.PI / 2, sees: ['quarantine-lock', `${NURSERY}@${NURSERY_HATCH}`],
    reverb: 'corridor', fog: 0x192829, fogDensity: 0.023, sky: 0xb0d5d0, ground: 0x34372c, exposure: 1.12, amb: 0.47, cold: 0.84,
  });
  buildLobby(b);
  buildTransferLock(b);
  buildIntake(b);
}

function buildLobby(b: LevelBuilder) {
  const wall = SPIRE.south + 0.63;
  // The freight mezzanine has its own roof well, so a running jump off either rail clears it: the soffit lifts to
  // JUMP_HEADROOM over the deck and out past both rails, then eases back down into the lobby's sloped roof.
  const roof = (x: number, z: number) => 22.15 + Math.max(0, 1.0 - Math.abs(x - 9.5) * 0.19) - Math.max(0, (z + 99) * 0.055);
  const well = (x: number, z: number) => smoothRamp(9.0, 10.6, x) * smoothRamp(17.2, 15.8, x) * smoothRamp(-92.2, -93.8, z);
  const lift = (x: number, z: number) => Math.max(0, SERVICE_SILL + JUMP_HEADROOM + 0.2 - roof(x, z)) * well(x, z);
  const ceilAt = (x: number, z: number) => roof(x, z) + lift(x, z);
  b.shell([
    [-2.45, wall], [LOBBY_ENTRY_X, wall], [LOBBY_ENTRY_X, -104.94], [14.5, -104.94], [14.5, -100.65],
    [TRANSFER_X, -96.9], [TRANSFER_X, -90.55], [15.25, -88.7], [3.7, -88.7], [-2.45, -92.02],
  ], FLOOR, {
    wall: 'concrete', floor: 'deckPaint', ceil: 'hullDark', ceilAt, concave: true, ribs: 3.25, res: 0.55,
    wainscot: 'copper2', panels: ['paintTeal', 'gunmetal', 'concrete'], stains: 18,
    open: [
      // The shared shaft shutter seals this opening. A solid wall here would hide its shaft-facing leaf.
      { at: [SPIRE.x, wall], w: 3, h: 3.5 },
      { at: [LOBBY_ENTRY_X, LOBBY_ENTRY_Z], y0: SERVICE_SILL - FLOOR, w: LOBBY_ENTRY_W, h: 2.65 },
      { at: [TRANSFER_X, TRANSFER_Z], w: TRANSFER_W, h: DOOR_H },
    ],
  });
  // The roof escape enters on the freight mezzanine. The long, trolley-grade ramp lands at the original lift sill.
  b.box([LOBBY_ENTRY_X - 0.04, SERVICE_SILL - 0.22, -104.94], [14.5, SERVICE_SILL, WALK_Z], 'grate');
  b.ramp([RAMP_START, FLOOR, RAMP_Z], [LOBBY_ENTRY_X, SERVICE_SILL, RAMP_Z], RAMP_W, 'grate', 0.25, false);
  for (const z of [RAMP_Z - RAMP_W / 2, WALK_Z]) rail(b, [RAMP_START + 0.03, FLOOR, z], [LOBBY_ENTRY_X, SERVICE_SILL, z]);
  rail(b, [LOBBY_ENTRY_X, SERVICE_SILL, WALK_Z], [14.45, SERVICE_SILL, WALK_Z]);
  rail(b, [14.45, SERVICE_SILL, WALK_Z], [14.45, SERVICE_SILL, -100.48]);
  rail(b, [LOBBY_ENTRY_X, SERVICE_SILL, wall], [LOBBY_ENTRY_X, SERVICE_SILL, RAMP_Z - RAMP_W / 2]);
  b.floorInset([LOBBY_ENTRY_X + 0.2, WALK_Z - 0.46], [14.15, WALK_Z - 0.18], SERVICE_SILL, 'hazard', null);
  b.floorInset([0.17, -98.65], [0.48, -95.41], FLOOR, 'hazard', null);
  for (const x of [4.2, 8.3]) {
    const top = FLOOR + (SERVICE_SILL - FLOOR) * (x - RAMP_START) / (LOBBY_ENTRY_X - RAMP_START);
    b.geo('gunmetal', rod([x, top - 0.25, -98.71], [x, top - 0.25, -95.33], 0.12, 8));
    b.geo('steel', rod([x, FLOOR + 0.11, -98.75], [x, top - 0.32, -96.98], 0.09, 8));
    b.geo('steel', rod([x, FLOOR + 0.11, -95.31], [x, top - 0.32, -96.98], 0.09, 8));
    for (const z of [-98.75, -95.31]) b.box([x - 0.19, FLOOR, z - 0.14], [x + 0.19, FLOOR + 0.09, z + 0.14], 'gunmetal', false);
  }
  for (const [x, z, y] of [[12.68, -102.18, 22.02], [12.82, -97.67, 22.33], [7.9, -95.2, 22.16], [2.47, -95.55, 21.86]]) {
    lightBar(b, [x, y + lift(x, z), z], 1.42, TEAL, 68, 10); // the bars ride up into the well with its soffit
  }
  for (const z of [-98.75, -96.42]) b.geo('steel', rod([7.77, SERVICE_SILL + 2.58, z], [7.77, ceilAt(7.77, z), z], 0.026, 8));
  // The sally port's wall stands 0.5 m proud of the lobby's east face and stops at its own roof (FLOOR + 5.57): a
  // shelf you could land on jumping from the mezzanine. Carry the face on up to the lobby roof as one upper panel
  // with a steel string course where they meet, so the wall reads as a single plane and nothing is left to perch on.
  // A full-height pilaster closes the corner where the sally port's walls meet the lobby's angled one.
  {
    const x0 = TRANSFER_X - WALL_T, z0 = -97.45, z1 = -90.6, y0 = FLOOR + 5.47, top = Math.max(ceilAt(16.8, z0), ceilAt(16.8, z1)) + 0.2;
    b.box([x0, y0, z0], [TRANSFER_X, top, z1], 'concrete', false);
    b.box([x0 - 0.05, y0 - 0.07, z0 + 0.7], [x0 + 0.02, y0 + 0.07, z1], 'steel', false, 0.02); // covers the seam
    // One collision face, a centimetre proud of the wall from over the door to the roof: a body sliding down it meets
    // no edge, not the wall's top corner nor the panel's
    const cy0 = FLOOR + DOOR_H + 0.4;
    b.physics_box([x0 - 0.01 + (TRANSFER_X - x0 + 0.01) / 2, (cy0 + top) / 2, (z0 + z1) / 2], [(TRANSFER_X - x0 + 0.01) / 2, (top - cy0) / 2, (z1 - z0) / 2]);
    const pz = -97.05;
    b.box([x0 - 0.26, FLOOR, pz - 0.5], [TRANSFER_X, top, pz + 0.5], 'concrete', true, 0.04);
    b.box([x0 - 0.3, FLOOR, pz - 0.54], [x0 - 0.12, FLOOR + 0.42, pz + 0.54], 'gunmetal', false, 0.03);
    b.strip([x0 - 0.275, FLOOR + 0.6, pz - 0.035], [x0 - 0.255, FLOOR + 3.4, pz + 0.035], TEAL, 1.1);
  }

  // Lobby side of the same pressure shutter visible from the shaft.
  b.box([-1.48, FLOOR + 0.015, wall + 0.018], [1.48, FLOOR + 3.35, wall + 0.16], 'gunmetal', false);
  for (let i = 0; i < 6; i++) {
    const y = FLOOR + 0.17 + i * 0.49;
    b.geo(i % 3 === 0 ? 'steel~c' : 'deckPaint', at(cbox(2.85, 0.42, 0.17, 0.045), 0, y + 0.23, wall + 0.19));
  }
  b.box([-0.07, FLOOR + 0.04, wall + 0.29], [0.07, FLOOR + 3.01, wall + 0.37], 'rubber', false);
  for (const side of [-1, 1]) {
    const x = side * 1.57;
    b.geo('steel~c', at(cbox(0.26, 3.42, 0.44, 0.045), x, FLOOR + 1.71, wall + 0.23));
    b.strip([x - 0.029, FLOOR + 0.32, wall + 0.47], [x + 0.029, FLOOR + 2.91, wall + 0.49], HOLD, 1.8);
  }
  b.geo('hullDark', at(cbox(3.57, 0.67, 0.40, 0.075), 0, FLOOR + 3.56, wall + 0.29));
  b.floorInset([-1.64, wall + 0.51], [1.64, wall + 0.78], FLOOR, 'hazard', null);
  lightBar(b, [0, FLOOR + 3.04, wall + 0.47], 2.75, HOLD, 16, 6);
  lightBar(b, [1.85, FLOOR + 3.35, wall + 0.49], 1.28, SODIUM, 39, 7);
  hullMonitor(b, 2.49, FLOOR + 1.83, wall + 0.05, Math.PI, 1.10, 'DECK 3', { conduit: 0.98 });

  // Weigh and tag plants off the freight lane. Services feed the closed lift and the scanner.
  for (const [y, mat] of [[FLOOR + 4.18, 'copper'], [FLOOR + 4.44, 'copper2']] as const) {
    b.pipe([-1.95, y, wall + 0.24], [9.89, y, wall + 0.24], 0.105, mat);
    for (const x of [-1.25, 2.98, 6.15, 8.7]) b.geo('steel', at(cbox(0.09, 0.30, 0.36, 0.02), x, y, wall + 0.13));
  }
  b.pipe([3.92, FLOOR + 0.17, wall + 0.25], [3.92, FLOOR + 4.16, wall + 0.25], 0.13, 'paintTeal');
  b.geo('gunmetal', at(cbox(0.81, 1.27, 0.36, 0.08), 4.03, FLOOR + 0.83, wall + 0.22));
  b.strip([3.85, FLOOR + 1.17, wall + 0.40], [4.20, FLOOR + 1.22, wall + 0.423], TEAL, 1.35);
  for (const x of [-1.04, 0.11, 1.32]) {
    b.decal('decalLeak', [x, FLOOR, wall + 1.1], 'y', 0.86, 1.32, x);
  }

  buildSecurityRack(b);
  buildTrayTrolley(b);
  b.doorFrame([TRANSFER_X, FLOOR, TRANSFER_Z], 'z', TRANSFER_W, DOOR_H, TEAL, 2.5);
  b.data.doors.push({ id: TRANSFER_SHUTTER, pos: [TRANSFER_X, FLOOR + DOOR_H / 2, TRANSFER_Z], size: [0.25, DOOR_H, TRANSFER_W], axis: 'z', window: true });
  for (const [x, z] of [[4.4, -92.7], [8.4, -92.7], [13.0, -92.7], [16.0, TRANSFER_Z]]) {
    b.floorInset([x - 0.84, z - 0.53], [x + 0.84, z + 0.53], FLOOR, 'grate', null);
    b.strip([x - 0.63, FLOOR + 0.004, z - 0.56], [x + 0.63, FLOOR + 0.026, z - 0.51], TEAL, 1.2);
  }
  lightBar(b, [16.05, FLOOR + 3.21, TRANSFER_Z], 2.54, TEAL, 37, 9, Math.PI / 2);
}

function buildTrayTrolley(b: LevelBuilder) {
  const x = 6.4, z = -89.85;
  b.box([x - 1.03, FLOOR + 0.18, z - 0.51], [x + 1.03, FLOOR + 0.54, z + 0.51], 'gunmetal', true, 0.085);
  b.geo('steel~c', at(cbox(1.98, 0.11, 0.91, 0.043), x, FLOOR + 0.55, z));
  for (const dx of [-0.77, 0.76]) for (const dz of [-0.36, 0.36]) {
    b.geo('steel', at(cbox(0.10, 0.28, 0.125, 0.025), x + dx, FLOOR + 0.21, z + dz));
    b.geo('rubber', at(cyl(0.111, 0.079, 14), x + dx, FLOOR + 0.11, z + dz, Math.PI / 2));
  }
  for (const dz of [-0.39, 0.39]) {
    b.geo('copper2', rod([x - 0.83, FLOOR + 0.44, z + dz], [x - 1.15, FLOOR + 1.12, z + dz], 0.037, 8));
    b.geo('rubber', rod([x - 1.11, FLOOR + 1.06, z + dz], [x - 1.15, FLOOR + 1.12, z + dz], 0.055, 8));
  }
  b.geo('copper2', rod([x - 1.15, FLOOR + 1.12, z - 0.39], [x - 1.15, FLOOR + 1.12, z + 0.39], 0.038, 8));
  for (const [dx, dz, w, h, seed] of [[-0.48, 0, 0.77, 0.69, 183], [0.44, 0.05, 0.79, 0.62, 206]]) {
    b.geo('rubber', at(cbox(w + 0.09, 0.14, h + 0.1, 0.038), x + dx, FLOOR + 0.664, z + dz));
    for (const side of [-1, 1]) {
      b.geo('ice', at(cbox(w + 0.12, 0.047, 0.049, 0.018), x + dx, FLOOR + 0.747, z + dz + side * h * 0.47));
    }
    b.foliage({ species: 'seedlings', pos: [x + dx, FLOOR + 0.738, z + dz], size: [w - 0.14, h - 0.15], layout: [4, 3], height: 0.14, seed, frozen: true });
  }
}

function buildSecurityRack(b: LevelBuilder) {
  const [x, y, z] = RACK;
  b.box([x - 1.19, FLOOR, z + 0.05], [x + 1.31, FLOOR + 2.65, -88.72], 'gunmetal', true, 0.10);
  b.geo('copper2', at(cbox(2.15, 1.20, 0.09, 0.049), x, y + 0.09, z + 0.04));
  b.geo('hullDark', at(cbox(1.95, 0.85, 0.08, 0.04), x, y + 0.07, z - 0.025));
  for (const dx of [-0.71, 0.58]) {
    b.geo('steel', at(cbox(0.1, 0.51, 0.31, 0.035), x + dx, y - 0.10, z - 0.09));
    b.geo('rubber', at(cbox(0.17, 0.08, 0.31, 0.021), x + dx, y - 0.24, z - 0.15));
    b.geo('steel', at(cyl(0.055, 0.047, 10), x + dx, y + 0.04, z - 0.255, Math.PI / 2));
  }
  b.geo('steel', at(cbox(1.98, 0.19, 0.62, 0.055), x, FLOOR + 0.68, z + 0.012));
  for (const dx of [-0.82, -0.55, -0.28, 0, 0.27, 0.54, 0.81]) {
    b.geo('gunmetal', at(cbox(0.12, 0.20, 0.035, 0.016), x + dx, FLOOR + 0.47, z + 0.014));
  }
  lightBar(b, [x, FLOOR + 2.04, z - 0.10], 1.88, SODIUM, 19, 6);
  b.data.pickups.push({ kind: 'scatter', pos: [x, y, z - 0.27], rackYaw: 0 },
    { kind: 'cells', pos: [x + 1.42, FLOOR + 0.55, z - 0.33], amount: 32 });
  b.box([x + 1.14, FLOOR, z - 0.49], [x + 1.81, FLOOR + 0.32, z + 0.26], 'deckPaint', true, 0.066);
}

function buildTransferLock(b: LevelBuilder) {
  const ceilAt = (x: number, z: number) => FLOOR + 4.75 - (x - TRANSFER_X) * 0.083 + Math.max(0, (-93.5 - z) * 0.18);
  b.shell([
    [TRANSFER_X, -96.9], [18.7, -98.05], [23.15, -97.75], [GATE_X, -92.69], [GATE_X, -88.67],
    [22.6, -88.67], [TRANSFER_X, -90.55],
  ], FLOOR, {
    wall: 'paintTeal', floor: 'concrete', ceil: 'gunmetal', ceilAt, concave: true, ribs: 2.6, res: 0.55,
    // nothing of this roof past its west wall: its skirt made a thin, invisible shelf in the lobby at 20 m
    ceilSkip: (x) => x < TRANSFER_X,
    wainscot: 'steel', panels: ['copper2', 'gunmetal', 'paintTeal'], stains: 16, conduit: false,
    open: [{ at: [TRANSFER_X, TRANSFER_Z], w: TRANSFER_W, h: DOOR_H }, { at: [GATE_X, GATE_Z], w: GATE_W, h: 2.51 }],
  });
  b.floorInset([17.35, -93.95], [20.26, -92.11], FLOOR, 'deckPaint');
  b.floorInset([21.2, -92.5], [23.35, -90.67], FLOOR, 'grate');
  b.floorInset([24.24, -91.28], [27.22, -89.49], FLOOR, 'deckPaint');
  const track: V3[] = [[17.46, FLOOR + 0.026, -93.15], [19.7, FLOOR + 0.026, -93.15],
    [24.07, FLOOR + 0.026, -90.35], [27.23, FLOOR + 0.026, -90.27]];
  for (const dz of [-0.48, 0.48]) for (let i = 1; i < track.length; i++) {
    const a = track[i - 1], c = track[i];
    b.geo('steel~c', rod([a[0], a[1], a[2] + dz], [c[0], c[1], c[2] + dz], 0.029, 6));
  }

  // The tray pass-through has its own pressure envelope and backed-up lighting.
  const z = INSPECTION_Z;
  b.box([17.6, FLOOR, z - 0.16], [24.08, FLOOR + 0.79, z + 0.19], 'gunmetal', true, 0.055);
  b.box([17.6, FLOOR + 2.18, z - 0.16], [24.08, FLOOR + 3.09, z + 0.17], 'paintTeal', true, 0.055);
  b.box([17.6, FLOOR + 0.77, z - 0.16], [18.31, FLOOR + 2.2, z + 0.19], 'steel');
  b.box([23.94, FLOOR + 0.77, z - 0.24], [24.18, FLOOR + 3.11, z + 0.21], 'steel');
  b.box([24.08, FLOOR, -96.6], [24.27, FLOOR + 3.24, z + 0.03], 'gunmetal');
  b.box([18.31, FLOOR + 0.79, z - 0.016], [21.86, FLOOR + 2.18, z + 0.021], 'glass');
  b.condensation({ pos: [20.085, FLOOR + 1.485, z + 0.028], size: [3.55, 1.39], yaw: 0, amount: 0.62, seed: 31, tint: 0x9fbfca });
  for (const x of [18.33, 21.83, 23.95]) b.geo('steel~c', at(cbox(0.13, 1.47, 0.31, 0.027), x, FLOOR + 1.49, z));
  for (const y of [FLOOR + 0.81, FLOOR + 2.17]) b.geo('steel~c', at(cbox(5.56, 0.12, 0.31, 0.027), 21.13, y, z));
  // The dry transfer opening has a fixed personnel grille. The Eel clears it behind the bars.
  b.physics_box([22.91, FLOOR + 1.48, z], [1.07, 0.70, 0.07]);
  for (let i = 0; i < 12; i++) {
    const x = 21.94 + i * 0.17;
    b.geo('gunmetal', rod([x, FLOOR + 0.84, z + 0.04], [x + 0.12, FLOOR + 2.15, z + 0.04], 0.022, 5));
  }
  b.box([17.45, FLOOR + 0.76, -96.25], [24.05, FLOOR + 1.09, z - 0.14], 'grate', false);
  for (const zz of [-95.97, -95.23]) b.geo('steel', rod([17.55, FLOOR + 1.11, zz], [24.10, FLOOR + 1.11, zz], 0.031, 8));
  b.geo('gunmetal', at(torus(0.47, 0.08, 8, 24), ...INSPECTION_FLANGE, 0, Math.PI / 2));
  b.geo('copper2', at(torus(0.57, 0.069, 8, 24), ...INSPECTION_FLANGE, 0, Math.PI / 2));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    b.geo('steel', at(cyl(0.037, 0.08, 6), 23.95, INSPECTION_Y + Math.cos(a) * 0.58, -95.62 + Math.sin(a) * 0.58, 0, 0, Math.PI / 2));
  }
  for (const [x, y, zz, r] of [[18.1, FLOOR + 3.28, -95.20, 0.15], [18.2, FLOOR + 3.58, -95.49, 0.112]]) {
    b.pipe([x, y, zz], [24.12, y, zz], r, 'copper2');
    b.pipe([24.12, y, zz], [24.12, FLOOR + 1.99, zz], r, 'pipe');
    for (const xx of [19.0, 22.45, 23.92]) b.geo('steel', at(cbox(0.08, 0.35, 0.37, 0.04), xx, y, zz));
  }
  lightBar(b, [20.36, FLOOR + 2.72, -95.93], 3.76, TEAL, 24, 5.5);
  lightBar(b, [22.92, FLOOR + 2.52, -95.80], 1.47, SODIUM, 22, 5.0);
  lightBar(b, [24.48, FLOOR + 3.22, -90.48], 1.85, TEAL, 27, 7.5);

  // A recessed operator station on the hinge side gives the cart and swinging leaf their full width.
  b.doorFrame([GATE_X, FLOOR, GATE_Z], 'z', GATE_W, 2.51, TEAL, 2.5);
  b.box([26.74, FLOOR, -92.48], [27.19, FLOOR + 1.77, -92.25], 'gunmetal', true, 0.048);
  b.pipe([27.11, FLOOR + 1.21, -92.28], [27.44, FLOOR + 1.21, -91.98], 0.043, 'copper');
  b.strip([26.725, FLOOR + 1.71, -92.46], [26.745, FLOOR + 1.76, -92.22], SODIUM, 2.6);
  b.handGear({
    kind: 'lever', pos: LEVER_POS, yaw: -1.16, label: 'PULL TROLLEY GATE RELEASE', signal: BYPASS,
    interaction: T.quarantine.leverInteraction,
    strokeSound: { cue: 'lever_pull', accentAt: T.quarantine.leverAccentAt },
  });
  lightBar(b, [26.93, FLOOR + 2.89, -91.99], 0.86, SODIUM, 22, 5.2, Math.PI / 2);
  b.waterFlow({ kind: 'mist', from: [19.22, FLOOR + 0.83, z + 0.23], to: [20.5, FLOOR + 0.3, z + 0.46], tint: 0xb1d3d6 });
  b.data.sounds.push({ kind: 'ice', pos: [21.04, FLOOR + 1.87, z] });
}

function buildIntake(b: LevelBuilder) {
  b.shell([[GATE_X, -92.11], [31.79, -92.11], [NURSERY_X, -91.72], [NURSERY_X, -88.72], [31.97, -88.53], [GATE_X, -88.65]], FLOOR, {
    wall: 'gunmetal', floor: 'grate', ceil: 'hullDark', ceilAt: (x) => FLOOR + 3.60 + (x - GATE_X) * 0.092,
    concave: true, wainscot: 'copper2', ribs: 2.65, res: 0.52,
    open: [{ at: [GATE_X, GATE_Z], w: GATE_W, h: 2.51 }, { at: [NURSERY_X, NURSERY_Z], w: 2.76, h: 2.66, y0: NURSERY_SILL - FLOOR }],
  });
  b.ramp([28.7, FLOOR, NURSERY_Z], [30.05, NURSERY_SILL, NURSERY_Z], 3.45, 'deckPaint', 0.27, false);
  b.box([30.035, FLOOR, -92.005], [NURSERY_X + 0.14, NURSERY_SILL, -88.56], 'deckPaint');
  portal(b, [NURSERY_X, NURSERY_SILL, NURSERY_Z], 'z', 2.76, 2.66, { front: 'QUARANTINE', strength: 2.0, frost: 0.2, ice: 0.22, leaf: { front: 3.45 + 2.66 + 0.12, reach: 0.27, paint: 'sageGrey' }, casing: { front: { side: 0.42, deep: 0.56, top: 3.3, paint: 'sageGrey' } } });
  b.data.doors.push({ id: NURSERY_HATCH, pos: [NURSERY_X, NURSERY_SILL + 1.33, NURSERY_Z], size: [0.29, 2.66, 2.76], axis: 'z', openOn: NURSERY_RELEASE, lampStays: true });
  lightBar(b, [30.54, NURSERY_SILL + 2.78, NURSERY_Z], 2.21, TEAL, 36, 7.3, Math.PI / 2);
  b.floorInset([31.91, NURSERY_Z - 1.19], [32.22, NURSERY_Z + 1.19], NURSERY_SILL, 'hazard', null);
}
