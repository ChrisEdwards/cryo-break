import { buildTowerHall, HALL_AIR } from './tower-hall';
import { buildGardenAirlock } from './garden-airlock';
import { buildHeart } from './heart';
import { buildRiser } from './riser';
import { at, cbox, cyl, rod } from '../../render/models';
import type { LevelBuilder } from '../../game/level';
import { CAR_PANES, CAR_PANE_SIZE, HATCH_X, HATCH_Z } from '../shared/liftcar';
import { buildSpireShaft, SERVICE_RECESS, SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import { CAR_ROOF, LIFT_START_YAW, LOBBY_ENTRY_W, LOBBY_ENTRY_X, LOBBY_ENTRY_Z, SERVICE_CENTRE_Z, SERVICE_DOOR, SERVICE_DOOR_X, SERVICE_YAW, SHAFT_RUNG_X, SHAFT_RUNG_Z, STRANDED_Y } from './layout';
import { buildNursery } from './nursery';
import { buildQuarantine } from './quarantine';
import { buildPumpHall } from './pump-hall';
import { buildBrineGallery } from './brine-gallery';
import { buildCoilVault } from './coil-vault';
import { buildJacketLane } from './jacket-lane';
import { buildSeedArchive } from './seed-archive';
import { shaftStencil } from './shaft-stencil';

const ICE_LIGHT = 0x9ce8ff;
const AMBER = 0xffae65;

export function buildHydroponics(b: LevelBuilder) {
  b.localDoorFrames = true;
  const { data: d } = b;
  d.start = [SPIRE.x + HATCH_X, STRANDED_Y, SPIRE.z + HATCH_Z + 1.36];
  d.startYaw = LIFT_START_YAW;
  d.zones.push({
    id: 'spire-shaft', name: 'SPIRE LIFT', min: [-3.51, SPIRE.y0 - 0.5, -109.41], max: [SERVICE_DOOR_X + 0.30, SPIRE.top + 0.5, -101.5],
    checkpoint: d.start, yaw: LIFT_START_YAW, quiet: true, sees: [`spire-access@${SERVICE_DOOR}`],
    reverb: 'hall', fog: 0x14232e, fogDensity: 0.034, sky: 0x91b9d7, ground: 0x20282d, exposure: 1.08, amb: 0.26, cold: 0.94,
  }, {
    id: 'spire-access', name: 'HYDROPONICS', min: [SERVICE_DOOR_X + 0.30, SERVICE_SILL - 0.3, -104.95], max: [10.3, 23, -101.52],
    checkpoint: [6.65, SERVICE_SILL, SERVICE_CENTRE_Z], yaw: SERVICE_YAW, sees: [`spire-shaft@${SERVICE_DOOR}`, 'quarantine-lobby'],
    reverb: 'corridor', fog: 0x18252a, fogDensity: 0.021, sky: 0x97cdd2, ground: 0x293432, exposure: 1.11, amb: 0.40, cold: 0.80,
  });

  buildSpireShaft(b, CAR_ROOF);
  for (let i = 0; i < CAR_PANES.length; i++) {
    const { pos: [x, y, z], yaw } = CAR_PANES[i];
    b.condensation({
      pos: [SPIRE.x + x + Math.sin(yaw) * 0.024, STRANDED_Y + y, SPIRE.z + z + Math.cos(yaw) * 0.024],
      size: CAR_PANE_SIZE, yaw, amount: 0.68 + (i % 3) * 0.08, growSeconds: 4 + i * 0.8, seed: 7 + i * 29, tint: 0xb3d6e9,
    });
  }

  // Pressure-sealed below the only way out. The thaw-water manifold has frozen across the sill and the guide shoes.
  const sill = SPIRE.landing, wall = SPIRE.south, cap = SPIRE.top;
  // Shaft-facing flat of the shutter's chamfered lintel (see buildSpireShaft).
  shaftStencil(b, 'landing', SPIRE.destination, [SPIRE.x, sill + 3.51, wall - 0.35], Math.PI, 2.72, 0.27, 713);
  b.strip([-1.33, sill + 3.31, wall + 0.213], [1.33, sill + 3.36, wall + 0.231], 0xff6039, 2.7);
  b.lamp([0, sill + 3.18, wall - 0.57], 0xff723e, 10, 5);
  for (let i = 0; i < 25; i++) {
    const x = i < 15 ? -1.43 + i * 0.207 : (i % 2 ? -1 : 1) * (1.54 + (i % 5) * 0.138);
    const y = i < 15 ? sill + 0.17 + Math.sin(i * 2.1) * 0.11 : sill + 3.45 - (i % 4) * 0.11;
    const z = i < 15 ? wall + 0.02 - (i % 3) * 0.11 : wall - 0.31;
    const h = 0.18 + (i * 7 % 11) * 0.062;
    b.geo('ice', rod([x + 0.033, y, z], [x - 0.095, y - h, z - 0.05], 0.028 + (i % 3) * 0.013, 5));
    b.geo('ice', at(cyl(0.067 + (i % 3) * 0.022, 0.14, 6), x, y + 0.014, z, 0.32, i));
  }
  b.box([-1.36, sill + 0.008, wall - 0.23], [1.38, sill + 0.035, wall + 0.406], 'ice', false);
  b.data.sounds.push({ kind: 'ice', pos: [-2.27, sill + 1.08, wall - 0.26] });

  // An inspection grating spans the counterweight recess behind the cage. The roof catches the shaft climb.
  b.box([-1.39, CAR_ROOF - 0.31, -108.89], [1.39, CAR_ROOF - 0.14, SPIRE.z - 2.5], 'grate');
  b.geo('hullDark', rod([-1.32, CAR_ROOF - 1.13, -108.88], [-1.32, CAR_ROOF - 0.29, -107.63], 0.09, 8));
  b.geo('hullDark', rod([1.32, CAR_ROOF - 1.13, -108.88], [1.32, CAR_ROOF - 0.29, -107.63], 0.09, 8));
  b.floorInset([-1.30, -108.17], [1.30, -107.56], CAR_ROOF - 0.14, 'hazard', null);
  // The ladder tops out through the east wall's service recess.
  b.ladder([SHAFT_RUNG_X, CAR_ROOF, SHAFT_RUNG_Z], [SHAFT_RUNG_X, SERVICE_SILL, SHAFT_RUNG_Z], SERVICE_YAW, { iced: true });
  const [z0, z1] = SERVICE_RECESS;
  b.box([SHAFT_RUNG_X, SERVICE_SILL - 0.24, z0], [SERVICE_DOOR_X + 0.31, SERVICE_SILL, z1], 'grate');
  for (const z of [z0 + 0.12, z1 - 0.12]) {
    b.geo('steel~c', rod([3.0, SERVICE_SILL - 1.27, z], [4.87, SERVICE_SILL - 0.26, z], 0.12, 8));
    b.geo('gunmetal', at(cbox(0.21, 0.46, 0.28, 0.04), 3.0, SERVICE_SILL - 1.27, z));
  }
  b.box([3.5, SERVICE_SILL, z0 - 0.26], [SERVICE_DOOR_X + 0.31, cap, z0], 'gunmetal');
  b.box([3.5, SERVICE_SILL, z1], [SERVICE_DOOR_X + 0.31, cap, z1 + 0.27], 'hull');
  b.box([3, cap - 0.20, z0], [SERVICE_DOOR_X + 0.31, cap + 0.05, z1], 'hullDark');
  b.floorInset([3.03, z0 + 0.05], [3.24, z1 - 0.05], SERVICE_SILL, 'hazard');
  b.doorFrame([SERVICE_DOOR_X, SERVICE_SILL, SERVICE_CENTRE_Z], 'z', 2.46, 2.55, ICE_LIGHT, 2.1);
  // Bring the header out to the shaft-side frame so the paint shows from the ladder, between the light strip and the door's status lamp.
  const headerFace = SERVICE_DOOR_X - 0.61;
  b.box([headerFace, SERVICE_SILL + 2.69, z0], [SERVICE_DOOR_X + 0.20, cap - 0.20, z1], 'steel');
  shaftStencil(b, 'service', 'SERVICE ENTRANCE', [headerFace, SERVICE_SILL + 2.865, SERVICE_CENTRE_Z], SERVICE_YAW, 2.24, 0.31, 919);
  d.doors.push({ id: SERVICE_DOOR, pos: [SERVICE_DOOR_X, SERVICE_SILL + 1.27, SERVICE_CENTRE_Z], size: [0.27, 2.54, 2.46], axis: 'z', window: true });
  for (const y of [CAR_ROOF + 0.45, CAR_ROOF + 2.45, SERVICE_SILL + 0.30]) {
    b.box([2.87, y - 0.145, -104.13], [2.991, y + 0.15, -103.91], 'gunmetal', false);
    b.strip([2.842, y - 0.083, -104.11], [2.868, y + 0.083, -103.93], AMBER, 2.9);
  }
  b.lamp([2.34, CAR_ROOF + 0.43, -104.12], ICE_LIGHT, 17, 7);
  b.lamp([3.82, SERVICE_SILL + 2.54, -103.15], AMBER, 24, 8);
  b.lamp([-2.4, STRANDED_Y + 2.05, -106.0], ICE_LIGHT, 8, 7);
  for (const x of [-2.72, -2.38]) {
    b.pipe([x, 13.6, -102.50], [x, 20.3, -102.50], x < -2.5 ? 0.108 : 0.072, x < -2.5 ? 'pipe' : 'paintTeal');
    for (const y of [14.1, 16.45, 19.55]) b.geo('steel', at(cyl(0.14, 0.16, 12), x, y, -102.50));
  }
  b.geo('hullDark', at(cbox(0.80, 0.64, 0.32, 0.08), -2.56, 20.36, -102.24));
  b.lamp([-2.45, 18.1, -103.08], ICE_LIGHT, 11, 8);

  // The maintenance access opens onto the lobby's overhead service deck.
  const deck: [number, number][] = [
    [SERVICE_DOOR_X + 0.31, z0], [7.57, z0], [8.37, -104.94], [10.25, -104.94],
    [10.25, -102.43], [8.9, -101.62], [6.98, -101.62], [SERVICE_DOOR_X + 0.31, z1],
  ];
  b.shell(deck, SERVICE_SILL, {
    wall: 'hull', floor: 'grate', ceil: 'hullDark', ceilAt: (x) => 22.14 + Math.min(0.4, (x - 6.3) * 0.14),
    panels: ['paintTeal', 'gunmetal', 'deckPaint'], wainscot: 'steel', trimMat: 'steel', ribs: 2.2, conduit: true,
    concave: true, open: [{ at: [SERVICE_DOOR_X + 0.31, SERVICE_CENTRE_Z], w: 2.46, h: 2.55 },
      { at: [LOBBY_ENTRY_X, LOBBY_ENTRY_Z], w: LOBBY_ENTRY_W, h: 2.65 }],
  });
  b.box([SERVICE_DOOR_X + 0.28, SERVICE_SILL - 0.16, z0], [SERVICE_DOOR_X + 0.49, SERVICE_SILL, z1], 'grate');
  for (const [x, z] of [[7.13, -103.55], [9.73, -103.9]]) {
    b.geo('steel', at(cbox(0.88, 0.11, 0.20, 0.035), x, 21.67, z));
    b.strip([x - 0.34, 21.593, z - 0.065], [x + 0.34, 21.615, z + 0.065], ICE_LIGHT, 2.9);
    b.lamp([x, 21.48, z], ICE_LIGHT, 19, 7);
  }
  buildQuarantine(b);
  buildNursery(b);
  // These boxes overlap the hall's, and the garden's first two overlap the garden, so their zones come first.
  buildGardenAirlock(b, HALL_AIR);
  // The way out runs up the middle of the garden, inside its box.
  buildRiser(b);
  buildHeart(b);
  buildJacketLane(b);
  buildSeedArchive(b);
  buildTowerHall(b);
  buildPumpHall(b);
  buildBrineGallery(b);
  buildCoilVault(b);
}
