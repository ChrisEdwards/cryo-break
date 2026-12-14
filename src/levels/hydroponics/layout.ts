import { ROOF_Y } from '../shared/liftcar';
import { SERVICE_RECESS, SPIRE } from '../shared/spire-shaft';

export const STRANDED_Y = 12;
export const CAR_ROOF = STRANDED_Y + ROOF_Y;
export const SHAFT_RUNG_X = 2.82, SHAFT_RUNG_Z = -103.15;
export const SERVICE_CENTRE_Z = (SERVICE_RECESS[0] + SERVICE_RECESS[1]) / 2;
export const SERVICE_DOOR_X = 5.3;
export const SERVICE_DOOR = 'spire-maintenance';
export const SERVICE_YAW = -Math.PI / 2;
export const LIFT_START_YAW = Math.PI;
