// What each sound is, as far as the walls and your ears are concerned: how big, and how much a wall may take from it.
// A name that isn't here is an ordinary sound: a point under a metre across, held back by whatever is in the way.
import { T } from '../tuning';
import type { SfxName } from './types';

const S = T.sound;
const set = (...n: SfxName[]) => new Set<SfxName>(n);

/** through the deck and the frames as much as the air: a wall hardly holds it */
const SHAKES = set('lockdown_alarm', 'hull_alarm', 'impact_klaxon', 'lift_klaxon', 'port_klaxon', 'collision_warning', 'squad_inbound',
  'impact_far', 'impact_sub', 'strike_impact', 'structure_strain', 'debris_rain', 'decompress_rush', 'door_burst', 'bulkhead_slam', 'curtain_inflate',
  'hull_tick', 'hull_groan', 'power_drop', 'power_restore', 'walk_ripple', 'walk_punch', 'boss_slam', 'titan_step', 'titan_groan', 'titan_horn', 'titan_pour',
  'prime_leap', 'prime_fall', 'prime_land', 'prime_crash', 'prime_surge', 'prime_shatter', 'crane_strain', 'crane_stall', 'crane_drive', 'crane_dock',
  'furnace_roar', 'breaker_throw', 'arc_ignite', 'drain_surge', 'pipe_burst', 'pipe_rattle', 'propellant_fireball', 'propellant_ignite', 'propellant_rail', 'propellant_vent');
/** it tells you something: a robot about to strike, or the door your lever opened */
const WARNS = set('wasp_charge', 'wasp_fire', 'bulwark_windup', 'bulwark_stomp', 'strider_laser', 'strider_fire', 'torch_ignite', 'torch_sweep', 'crawler_skitter',
  'eel_rear', 'eel_charge', 'eel_spit', 'swarm_wake', 'swarm_gather', 'swarm_dive', 'harvester_warning', 'slag_lob', 'hauler_track', 'enemy_alert', 'drone_alert',
  'port_spool', 'port_open', 'port_unlock');
const TELLS = set('door_unlock', 'door_slide', 'door_stop', 'door_shut', 'door_bang', 'door_locked', 'gate_bolt', 'gate_run', 'gate_stop', 'trolley_gate_swing', 'trolley_gate_stop',
  'lift_gate', 'lift_start', 'lift_stop', 'lift_brake', 'pipe_shut', 'key_release', 'pickup_key', 'access_granted', 'board_alert');
/** a blast is seen before it is heard */
const LATE = set('explosion', 'nova_blast', 'canister_burst', 'cryo_break', 'boss_slam', 'bulwark_slam', 'glass_shatter', 'enemy_die');
const SIZE: Partial<Record<SfxName, number>> = {
  explosion: 3, nova_blast: 3, cryo_break: 2, canister_burst: 2, boss_slam: 4, prime_land: 3, prime_crash: 3, titan_step: 4, titan_groan: 6, titan_horn: 5, titan_pour: 4,
  strike_impact: 12, impact_far: 12, decompress_rush: 10, structure_strain: 8, furnace_roar: 5, debris_rain: 5, propellant_fireball: 6, door_slide: 1.6, door_shut: 1.6, bulkhead_slam: 4, hull_groan: 6, swarm_hum: 1.6, gravlift: 1.5,
};

export const warns = (name: SfxName) => WARNS.has(name);
export const sizeOf = (name: SfxName) => SIZE[name];
export function wallOf(name: SfxName): { wall?: number; wallHz?: number } {
  if (SHAKES.has(name)) return { wall: S.shakes, wallHz: 1400 };
  if (WARNS.has(name) || TELLS.has(name)) return { wall: S.warns, wallHz: 2200 };
  return {};
}
/** seconds after the flash that a blast `d` metres off is heard */
export const lateBy = (name: SfxName, d: number) => LATE.has(name) && d > S.lateFrom ? Math.min(d, 90) / S.speed : 0;
