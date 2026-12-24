import { buildTowerHall, HALL_AIR } from './tower-hall';
import { buildGardenAirlock } from './garden-airlock';
import { buildHeart } from './heart';
import { buildRiser } from './riser';
import type { LevelBuilder } from '../../game/level';
import { HATCH_X, HATCH_Z } from '../shared/liftcar';
import { buildSpireShaft, SERVICE_RECESS, SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import { CAR_ROOF, LIFT_START_YAW, LOBBY_ENTRY_W, LOBBY_ENTRY_X, LOBBY_ENTRY_Z, SERVICE_CENTRE_Z, SERVICE_DOOR, SERVICE_DOOR_X, SERVICE_YAW, SHAFT_RUNG_X, SHAFT_RUNG_Z, STRANDED_Y } from './layout';
import { buildNursery } from './nursery';
import { buildQuarantine } from './quarantine';
import { buildPumpHall } from './pump-hall';
import { buildBrineGallery } from './brine-gallery';
import { buildCoilVault } from './coil-vault';
import { buildJacketLane } from './jacket-lane';
import { buildSeedArchive } from './seed-archive';
import { collidersOnly } from '../kit/paint';
import { dressShaft } from '../shared/shaft-dress';
import { dressAccess, dressRecess } from './access-dress';
import { shaftStencil } from './shaft-stencil';

const ICE_LIGHT = 0x9ce8ff;
const AMBER = 0xffae65;

export function buildHydroponics(b: LevelBuilder) { for (const _ of hydroponicsSections(b)); }
export const SECTIONS = 13;
export function* hydroponicsSections(b: LevelBuilder): Iterable<void> {
  b.localDoorFrames = true;
  const { data: d } = b;
  d.start = [SPIRE.x + HATCH_X, STRANDED_Y, SPIRE.z + HATCH_Z + 1.36];
  d.startYaw = LIFT_START_YAW;
  d.coldCanisters = true;
  d.zones.push({
    id: 'spire-shaft', name: 'SPIRE LIFT', min: [-3.51, SPIRE.y0 - 0.5, -109.41], max: [SERVICE_DOOR_X + 0.30, SPIRE.top + 0.5, -101.5],
    checkpoint: d.start, yaw: LIFT_START_YAW, quiet: true, sees: [`spire-access@${SERVICE_DOOR}`],
    reverb: 'hall', fog: 0x14232e, fogDensity: 0.034, sky: 0x91b9d7, ground: 0x20282d, exposure: 1.08, amb: 0.26, cold: 0.94,
  }, {
    id: 'spire-access', name: 'HYDROPONICS', min: [SERVICE_DOOR_X + 0.30, SERVICE_SILL - 0.3, -104.95], max: [10.3, 23, -101.52],
    checkpoint: [6.65, SERVICE_SILL, SERVICE_CENTRE_Z], yaw: SERVICE_YAW, sees: [`spire-shaft@${SERVICE_DOOR}`, 'quarantine-lobby'],
    reverb: 'corridor', fog: 0x18252a, fogDensity: 0.021, sky: 0x97cdd2, ground: 0x293432, exposure: 1.11, amb: 0.40, cold: 0.80,
  });

  b.claim('spire-shaft', () => { collidersOnly(b, () => { buildSpireShaft(b, CAR_ROOF); shaftStructure(b); }); buildShaft(b); }); yield;
  b.claim('spire-access', () => { collidersOnly(b, () => accessStructure(b)); dressAccess(b, ACCESS, accessRoof); }); yield;
  buildQuarantine(b); yield;
  buildNursery(b); yield;
  // These boxes overlap the hall's, and the garden's first two overlap the garden, so their zones come first.
  buildGardenAirlock(b, HALL_AIR); yield;
  // The way out runs up the middle of the garden, inside its box.
  buildRiser(b); yield;
  buildHeart(b); yield;
  buildJacketLane(b); yield;
  buildSeedArchive(b); yield;
  buildTowerHall(b); yield;
  buildPumpHall(b); yield;
  buildBrineGallery(b); yield;
  buildCoilVault(b); yield;
}

/** The shaft's colliders beyond the shared well: the way from the car's roof to the lobby. access-dress.ts draws over them. */
function shaftStructure(b: LevelBuilder) {
  const cap = SPIRE.top, [z0, z1] = SERVICE_RECESS;
  // An inspection grating spans the counterweight recess behind the cage. The roof catches the shaft climb.
  b.box([-1.39, CAR_ROOF - 0.31, -108.89], [1.39, CAR_ROOF - 0.14, SPIRE.z - 2.5], 'grate');
  b.box([SHAFT_RUNG_X, SERVICE_SILL - 0.24, z0], [SERVICE_DOOR_X + 0.31, SERVICE_SILL, z1], 'grate');
  b.box([3.5, SERVICE_SILL, z0 - 0.26], [SERVICE_DOOR_X + 0.31, cap, z0], 'gunmetal');
  b.box([3.5, SERVICE_SILL, z1], [SERVICE_DOOR_X + 0.31, cap, z1 + 0.27], 'hull');
  b.box([3, cap - 0.20, z0], [SERVICE_DOOR_X + 0.31, cap + 0.05, z1], 'hullDark');
  b.box([SERVICE_DOOR_X - 0.61, SERVICE_SILL + 2.69, z0], [SERVICE_DOOR_X + 0.20, cap - 0.20, z1], 'steel');
}

/** Paler than the fittings it comes from: steel under a true amber turns to wood. */
const WARM = 0xffd2a6;
function buildShaft(b: LevelBuilder) {
  const { data: d } = b, sill = SPIRE.landing, wall = SPIRE.south;
  dressShaft(b, CAR_ROOF);
  dressRecess(b);
  // Pressure-sealed below the only way out. The thaw-water manifold has frozen across the sill and the guide shoes.
  shaftStencil(b, 'landing', SPIRE.destination, [SPIRE.x, sill + 3.51, wall - 0.352], Math.PI, 2.72, 0.27, 713);
  shaftStencil(b, 'service', 'SERVICE ENTRANCE', [SERVICE_DOOR_X - 0.612, SERVICE_SILL + 2.865, SERVICE_CENTRE_Z], SERVICE_YAW, 2.24, 0.31, 919);
  b.lamp([0, sill + 3.18, wall - 0.57], 0xff8a5c, 5, 4.5);
  d.sounds.push({ kind: 'ice', pos: [-2.27, sill + 1.08, wall - 0.26] });
  // The ladder tops out through the east wall's service recess.
  b.ladder([SHAFT_RUNG_X, CAR_ROOF, SHAFT_RUNG_Z], [SHAFT_RUNG_X, SERVICE_SILL, SHAFT_RUNG_Z], SERVICE_YAW, { iced: true });
  d.doors.push({ id: SERVICE_DOOR, pos: [SERVICE_DOOR_X, SERVICE_SILL + 1.27, SERVICE_CENTRE_Z], size: [0.27, 2.54, 2.46], axis: 'z', window: true });
  b.lamp([2.34, CAR_ROOF + 0.43, -104.12], ICE_LIGHT, 17, 7);
  b.lamp([3.82, SERVICE_SILL + 2.54, -103.15], WARM, 17, 8);
  b.lamp([-2.74, STRANDED_Y + 2.05, -106.0], ICE_LIGHT, 5, 7); // behind the car's frosted glass
  b.lamp([-2.45, 18.1, -103.08], ICE_LIGHT, 11, 8);
}

// The maintenance access opens onto the lobby's overhead service deck.
const ACCESS: [number, number][] = [
  [SERVICE_DOOR_X + 0.31, SERVICE_RECESS[0]], [7.57, SERVICE_RECESS[0]], [8.37, -104.94], [10.25, -104.94],
  [10.25, -102.43], [8.9, -101.62], [6.98, -101.62], [SERVICE_DOOR_X + 0.31, SERVICE_RECESS[1]],
];
const accessRoof = (x: number) => 22.14 + Math.min(0.4, (x - 6.3) * 0.14);
function accessStructure(b: LevelBuilder) {
  b.shell(ACCESS, SERVICE_SILL, {
    wall: 'hull', floor: 'grate', ceil: 'hullDark', ceilAt: accessRoof, concave: true,
    open: [{ at: [SERVICE_DOOR_X + 0.31, SERVICE_CENTRE_Z], w: 2.46, h: 2.55 },
      { at: [LOBBY_ENTRY_X, LOBBY_ENTRY_Z], w: LOBBY_ENTRY_W, h: 2.65 }],
  });
  b.box([SERVICE_DOOR_X + 0.28, SERVICE_SILL - 0.16, SERVICE_RECESS[0]], [SERVICE_DOOR_X + 0.49, SERVICE_SILL, SERVICE_RECESS[1]], 'grate');
}
