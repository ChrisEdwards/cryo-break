import { ROOF_Y } from '../shared/liftcar';
import { SERVICE_RECESS, SPIRE } from '../shared/spire-shaft';

export const STRANDED_Y = 12;
export const CAR_ROOF = STRANDED_Y + ROOF_Y;
export const SHAFT_RUNG_X = 2.82, SHAFT_RUNG_Z = -103.15;
export const SERVICE_CENTRE_Z = (SERVICE_RECESS[0] + SERVICE_RECESS[1]) / 2;
export const SERVICE_DOOR_X = 5.3;
export const SERVICE_DOOR = 'spire-maintenance';
/** Still in the lift shaft. The lobby runs alongside it, through the wall, at the same x. */
export const inShaft = (p: { x: number; z: number }) => p.x < SERVICE_DOOR_X + 0.45 && p.z < SPIRE.south + 0.5;
export const SERVICE_YAW = -Math.PI / 2;
export const LIFT_START_YAW = 0;
/** SPARK's green, on every marker he leads you by. */
export const SPARK_GREEN = '#3dffb0';

export const LOBBY_FLOOR = SPIRE.landing;
export const LOBBY_ENTRY_X = 10.25;
export const LOBBY_ENTRY_Z = -103.65;
export const LOBBY_ENTRY_W = 2.24;
/** SPARK has said why the way out is up, through the Foundry. */
export const FREIGHT_LIFT_HEARD = 'hydroponics:freight-lift-heard';
export const TRANSFER_X = 17, TRANSFER_Z = -93.15, TRANSFER_W = 2.86;
export const TRANSFER_SHUTTER = 'quarantine-outer-shutter';
export const BYPASS = 'quarantine-manual-release';
export const GATE_X = 27.6, GATE_Z = -90.27, GATE_W = 3.12;
export const GATE_HINGE_Z = GATE_Z - GATE_W / 2 + 0.06;
export const LEVER_POS: [number, number, number] = [26.77, LOBBY_FLOOR + 1.42, -92.35];
export const NURSERY_SILL = LOBBY_FLOOR + 0.32;
export const NURSERY_X = 33.45, NURSERY_Z = -90.2;
export const NURSERY_HATCH = 'nursery-isolation';
