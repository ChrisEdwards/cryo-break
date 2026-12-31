import { JUMP_HEADROOM, WALL_T, smoothRamp, type LevelBuilder, type V3 } from '../../game/level';
import { hullMonitor } from '../../game/furniture';
import { T } from '../../tuning';
import { NURSERY, NURSERY_RELEASE } from './nursery';
import { rail } from './fixtures';
import { collidersOnly } from '../kit/paint';
import { SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import { portal } from '../kit/portal';
import { DOOR_H, dressIntake, dressLobby, dressLock, quarantineFloor, RAMP_START, RAMP_W, RAMP_Z, WALK_Z } from './quarantine-dress';
import {
  BYPASS, GATE_W, GATE_X, GATE_Z, LEVER_POS, LOBBY_ENTRY_W, LOBBY_ENTRY_X, LOBBY_ENTRY_Z, LOBBY_FLOOR as FLOOR,
  NURSERY_HATCH, NURSERY_SILL, NURSERY_X, NURSERY_Z, SERVICE_YAW, TRANSFER_SHUTTER, TRANSFER_W, TRANSFER_X, TRANSFER_Z,
} from './layout';

export const RACK: V3 = [12.35, FLOOR + 1.27, -89.42];
export const INSPECTION_Z = -94.69;
export const INSPECTION_Y = FLOOR + 1.32;
export const INSPECTION_FLANGE: V3 = [24.07, INSPECTION_Y, -95.62];
/** The main the caged Eel leaves by: out through the end of the cage, into the wall, and down out of sight round a bend. */
export const INSPECTION_BORE = 0.42;
export const INSPECTION_LINE: V3[] = (() => {
  const [x, y, z] = INSPECTION_FLANGE, bend = 0.85, turnAt = x + 1.28;
  return [[x, y, z], [x + 0.64, y, z], ...Array.from({ length: 9 }, (_, i): V3 => { const a = i / 8 * Math.PI / 2; return [turnAt + Math.sin(a) * bend, y - bend + Math.cos(a) * bend, z]; }), [turnAt + bend, y - bend - 0.7, z]];
})();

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
    reverb: 'corridor', fog: 0x142324, fogDensity: 0.02, sky: 0xa6d1ca, ground: 0x3b2922, exposure: 1.10, amb: 0.48, cold: 0.91,
  }, {
    id: 'nursery-intake', name: 'PROPAGATION INTAKE', min: [GATE_X, FLOOR - 0.2, -92.05], max: [NURSERY_X, 19, -88.52],
    checkpoint: [31.1, NURSERY_SILL, NURSERY_Z], yaw: -Math.PI / 2, sees: ['quarantine-lock', `${NURSERY}@${NURSERY_HATCH}`],
    reverb: 'corridor', fog: 0x192829, fogDensity: 0.023, sky: 0xb0d5d0, ground: 0x34372c, exposure: 1.12, amb: 0.47, cold: 0.84,
  });
  quarantineFloor(b);
  b.claim('quarantine-lobby', () => buildLobby(b));
  b.claim('quarantine-lock', () => buildTransferLock(b));
  b.claim('nursery-intake', () => buildIntake(b));
}

const lobbyRoof = (() => {
  // The freight mezzanine has its own roof well, so a running jump off either rail clears it: the soffit lifts to
  // JUMP_HEADROOM over the deck and out past both rails, then eases back down into the lobby's sloped roof.
  const roof = (x: number, z: number) => 22.15 + Math.max(0, 1.0 - Math.abs(x - 9.5) * 0.19) - Math.max(0, (z + 99) * 0.055);
  const well = (x: number, z: number) => smoothRamp(9.0, 10.6, x) * smoothRamp(17.2, 15.8, x) * smoothRamp(-92.2, -93.8, z);
  const lift = (x: number, z: number) => Math.max(0, SERVICE_SILL + JUMP_HEADROOM + 0.2 - roof(x, z)) * well(x, z);
  return (x: number, z: number) => roof(x, z) + lift(x, z);
})();
function buildLobby(b: LevelBuilder) {
  collidersOnly(b, () => lobbyStructure(b));
  dressLobby(b, lobbyRoof);
  const [x, y, z] = RACK, wall = SPIRE.south + 0.63;
  hullMonitor(b, 2.56, FLOOR + 1.86, wall + 0.14, Math.PI, 0.94, 'DECK 3', { conduit: 0.98 });
  b.data.pickups.push({ kind: 'scatter', pos: [x, y, z - 0.27], rackYaw: 0 }, { kind: 'cells', pos: [x + 1.42, FLOOR + 0.55, z - 0.33], amount: 32 });
  b.data.doors.push({ id: TRANSFER_SHUTTER, pos: [TRANSFER_X, FLOOR + DOOR_H / 2, TRANSFER_Z], size: [0.25, DOOR_H, TRANSFER_W], axis: 'z', window: true, lampStays: true });
}

/** What you walk on and bump into. quarantine-dress.ts draws over it. */
function lobbyStructure(b: LevelBuilder) {
  const wall = SPIRE.south + 0.63, ceilAt = lobbyRoof;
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
  // The sally port's wall stands 0.5 m proud of the lobby's east face and stops at its own roof (FLOOR + 5.57): a
  // shelf you could land on jumping from the mezzanine. Carry the face on up to the lobby roof as one upper panel,
  // so nothing is left to perch on.
  // A full-height pilaster closes the corner where the sally port's walls meet the lobby's angled one.
  {
    const x0 = TRANSFER_X - WALL_T, z0 = -97.45, z1 = -90.6, y0 = FLOOR + 5.47, top = Math.max(ceilAt(16.8, z0), ceilAt(16.8, z1)) + 0.2;
    b.box([x0, y0, z0], [TRANSFER_X, top, z1], 'concrete', false);
    // One collision face, a centimetre proud of the wall from over the door to the roof: a body sliding down it meets
    // no edge, not the wall's top corner nor the panel's
    const cy0 = FLOOR + DOOR_H + 0.4;
    b.physics_box([x0 - 0.01 + (TRANSFER_X - x0 + 0.01) / 2, (cy0 + top) / 2, (z0 + z1) / 2], [(TRANSFER_X - x0 + 0.01) / 2, (top - cy0) / 2, (z1 - z0) / 2]);
    const pz = -97.05;
    b.box([x0 - 0.26, FLOOR, pz - 0.5], [TRANSFER_X, top, pz + 0.5], 'concrete', true, 0.04);
  }

  // The tray trolley, the security rack and the locker beside it.
  b.box([5.37, FLOOR + 0.18, -90.36], [7.43, FLOOR + 0.54, -89.34], 'gunmetal', true, 0.085);
  const [x, , z] = RACK;
  b.box([x - 1.19, FLOOR, z + 0.05], [x + 1.31, FLOOR + 2.65, -88.72], 'gunmetal', true, 0.10);
  b.box([x + 1.14, FLOOR, z - 0.49], [x + 1.81, FLOOR + 0.32, z + 0.26], 'deckPaint', true, 0.066);
}

const lockRoof = (x: number, z: number) => FLOOR + 4.75 - (x - TRANSFER_X) * 0.083 + Math.max(0, (-93.5 - z) * 0.18);
function buildTransferLock(b: LevelBuilder) {
  const z = INSPECTION_Z;
  collidersOnly(b, () => lockStructure(b));
  dressLock(b, lockRoof, z, { flange: INSPECTION_FLANGE, line: INSPECTION_LINE, bore: INSPECTION_BORE });
  // The tray pass-through has its own pressure envelope and backed-up lighting.
  b.box([18.31, FLOOR + 0.79, z - 0.016], [21.86, FLOOR + 2.18, z + 0.021], 'glass');
  b.condensation({ pos: [20.085, FLOOR + 1.485, z + 0.028], size: [3.55, 1.39], yaw: 0, amount: 0.26, seed: 31, tint: 0x9fbfca });
  b.handGear({
    kind: 'lever', pos: LEVER_POS, yaw: -1.16, label: 'PULL TROLLEY GATE RELEASE', signal: BYPASS,
    interaction: T.quarantine.leverInteraction,
    strokeSound: { cue: 'lever_pull', accentAt: T.quarantine.leverAccentAt },
  });
  b.waterFlow({ kind: 'mist', from: [19.22, FLOOR + 0.83, z + 0.23], to: [20.5, FLOOR + 0.3, z + 0.46], tint: 0xb1d3d6 });
  b.data.sounds.push({ kind: 'ice', pos: [21.04, FLOOR + 1.87, z] });
}

function lockStructure(b: LevelBuilder) {
  const ceilAt = lockRoof, z = INSPECTION_Z;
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
  b.box([17.6, FLOOR, z - 0.16], [24.08, FLOOR + 0.79, z + 0.19], 'gunmetal', true, 0.055);
  b.box([17.6, FLOOR + 2.18, z - 0.16], [24.08, FLOOR + 3.09, z + 0.17], 'paintTeal', true, 0.055);
  b.box([17.6, FLOOR + 0.77, z - 0.16], [18.31, FLOOR + 2.2, z + 0.19], 'steel');
  b.box([23.94, FLOOR + 0.77, z - 0.24], [24.18, FLOOR + 3.11, z + 0.21], 'steel');
  b.box([24.08, FLOOR, -96.6], [24.27, FLOOR + 3.24, z + 0.03], 'gunmetal');
  // The main runs on from the end of the cage into the wall. As high as the cage, so there is nothing to land on behind it.
  b.box([24.27, FLOOR, -96.5], [25.75, FLOOR + 3.24, INSPECTION_FLANGE[2] + 0.56], 'gunmetal');
  // The dry transfer opening has a fixed personnel grille. The Eel clears it behind the bars.
  b.physics_box([22.91, FLOOR + 1.48, z], [1.07, 0.70, 0.07]);
  // The post the release stands on. A recessed station on the hinge side gives the cart and swinging leaf their full width.
  b.box([26.74, FLOOR, -92.48], [27.19, FLOOR + 1.77, -92.25], 'gunmetal', true, 0.048);
}

const intakeRoof = (x: number) => FLOOR + 3.60 + (x - GATE_X) * 0.092;
function buildIntake(b: LevelBuilder) {
  collidersOnly(b, () => intakeStructure(b));
  dressIntake(b, intakeRoof);
  portal(b, [NURSERY_X, NURSERY_SILL, NURSERY_Z], 'z', 2.76, 2.66, { front: 'QUARANTINE', strength: 2.0, frost: 0.2, ice: 0.22, leaf: { front: 3.45 + 2.66 + 0.12, reach: 0.27, paint: 'sageGrey' }, casing: { front: { side: 0.42, deep: 0.56, top: 3.3, paint: 'sageGrey' } } });
  b.data.doors.push({ id: NURSERY_HATCH, pos: [NURSERY_X, NURSERY_SILL + 1.33, NURSERY_Z], size: [0.29, 2.66, 2.76], axis: 'z', openOn: NURSERY_RELEASE, lampStays: true });
}

function intakeStructure(b: LevelBuilder) {
  b.shell([[GATE_X, -92.11], [31.79, -92.11], [NURSERY_X, -91.72], [NURSERY_X, -88.72], [31.97, -88.53], [GATE_X, -88.65]], FLOOR, {
    wall: 'gunmetal', floor: 'grate', ceil: 'hullDark', ceilAt: intakeRoof,
    concave: true, wainscot: 'copper2', ribs: 2.65, res: 0.52,
    open: [{ at: [GATE_X, GATE_Z], w: GATE_W, h: 2.51 }, { at: [NURSERY_X, NURSERY_Z], w: 2.76, h: 2.66, y0: NURSERY_SILL - FLOOR }],
  });
  b.ramp([28.7, FLOOR, NURSERY_Z], [30.05, NURSERY_SILL, NURSERY_Z], 3.45, 'deckPaint', 0.27, false);
  b.box([30.035, FLOOR, -92.005], [NURSERY_X + 0.14, NURSERY_SILL, -88.56], 'deckPaint');
}
