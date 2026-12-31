export type Vec3 = { x: number; y: number; z: number };

export type SfxName =
  | 'pulse_fire' | 'scatter_fire' | 'lance_fire' | 'lance_hit' | 'lance_wall' | 'wrench_swing' | 'wrench_hit' | 'wrench_charge' | 'wrench_ready' | 'wrench_hold' | 'wrench_fizzle' | 'wrench_release'
  | 'weapon_switch' | 'overheat' | 'impact_metal' | 'impact_wall' | 'impact_glass'
  | 'enemy_hit' | 'enemy_part_break' | 'enemy_die' | 'enemy_alert' | 'drone_alert' | 'cryo_break' | 'freeze' | 'canister_burst' | 'explosion'
  | 'glass_shatter' | 'light_pop' | 'pickup_health' | 'pickup_ammo' | 'pickup_key' | 'pickup_weapon'
  | 'door_unlock' | 'door_slide' | 'door_stop' | 'door_shut' | 'door_locked' | 'jump' | 'land' | 'land_heavy' | 'dash' | 'gravlift' | 'footstep'
  | 'player_hurt' | 'player_hurt_heavy' | 'player_die' | 'shield_hit' | 'shield_zap' | 'shield_crack' | 'shield_break'
  | 'wasp_charge' | 'wasp_fire' | 'bulwark_windup' | 'bulwark_slam' | 'bulwark_stomp' | 'strider_laser' | 'strider_fire' | 'enemy_projectile_impact'
  | 'chain_up' | 'overclock' | 'lockdown_alarm' | 'boss_slam' | 'prime_segment' | 'prime_shatter' | 'prime_surge' | 'prime_leap' | 'prime_fall' | 'prime_land' | 'prime_crash' | 'walk_ripple' | 'walk_punch' | 'body_fall' | 'ears_ring' | 'ui_click' | 'ui_confirm' | 'interact_focus' | 'focus_in' | 'focus_out' | 'spark_chirp' | 'halcyon_voice' | 'heartbeat' | 'exhale' | 'key_release' | 'access_granted' | 'heat_warn' | 'vent_close' | 'dry_fire' | 'low_ammo'
  | 'step_plate' | 'step_grate' | 'step_rubber' | 'step_tile' | 'step_concrete' | 'step_ice' | 'suit_foley' | 'jump_effort'
  | 'rung_metal' | 'rung_ice' | 'mantle_grab' | 'climb_breath' | 'gear_ratchet' | 'gear_latch' | 'button_slap' | 'gate_bolt' | 'gate_run' | 'gate_stop'
  | 'panel_break' | 'panel_crash' | 'spark_short'
  | 'valve_turn' | 'valve_stop' | 'pipe_shut' | 'pipe_gurgle' | 'pipe_drip'
  | 'lever_pull' | 'trolley_gate_swing' | 'trolley_gate_stop'
  | 'foliage_snap'
  | 'arc_crackle' | 'tube_zap' | 'drip' | 'steam_burst' | 'pod_hiss' | 'terminal_beep' | 'ice_creak' | 'explosion_tail'
  | 'lift_gate' | 'lift_klaxon' | 'lift_start' | 'lift_clack' | 'lift_pass' | 'lift_stop' | 'lift_brake' | 'rope_ring' | 'cable_creak' | 'frost_form' | 'crane_strain' | 'crane_stall'
  | 'propellant_vent' | 'propellant_hiss' | 'propellant_ignite' | 'propellant_fireball' | 'propellant_rail' | 'crane_drive' | 'crane_dock'
  | 'quench_fire' | 'quench_open' | 'quench_eject' | 'quench_spent' | 'quench_draw' | 'quench_shove' | 'quench_shut' | 'quench_charge' | 'quench_rupture'
  | 'nova_fire' | 'nova_bounce' | 'nova_blast' | 'nova_cycle' | 'slag_lob' | 'slag_sizzle' | 'slag_gurgle' | 'slag_freeze'
  | 'torch_ignite' | 'torch_sweep' | 'crawler_skitter' | 'crawler_rivet' | 'hauler_track'
  | 'harvester_grip' | 'harvester_warning'
  | 'eel_slither' | 'eel_rear' | 'eel_charge' | 'eel_strike' | 'eel_bite' | 'eel_spit' | 'eel_flinch' | 'eel_sever' | 'eel_crash' | 'ice_link'
  | 'ice_strain' | 'ice_report' | 'ice_collapse' | 'ice_slab' | 'ice_slush' | 'drain_surge'
  | 'swarm_hum' | 'swarm_wake' | 'swarm_gather' | 'swarm_dive' | 'drone_zip' | 'drone_sting' | 'drone_pop' | 'hail_tick'
  | 'pipe_rattle' | 'pipe_burst'
  | 'harvest_rail_settle' | 'tower_ice_tick'
  | 'titan_step' | 'titan_groan' | 'titan_pour' | 'titan_horn' | 'breaker_throw' | 'arc_ignite' | 'furnace_roar' | 'coolant_jet'
  | 'door_bang' | 'door_burst' | 'strike_impact' | 'decompress_rush' | 'curtain_inflate' | 'hull_alarm' | 'collision_warning'
  | 'cine_in' | 'cine_skip' | 'hull_tick' | 'hull_groan' | 'heat_meter_tick' | 'heat_meter_boot'
  | 'port_klaxon' | 'port_spool' | 'port_unlock' | 'port_open' | 'port_close' | 'squad_inbound'
  | 'impact_far' | 'impact_sub' | 'structure_strain' | 'debris_rain' | 'power_drop' | 'power_restore' | 'bulkhead_slam' | 'impact_klaxon' | 'fixture_short' | 'lamp_creak'
  | 'board_alert' | 'board_tick' | 'board_settle' | 'board_boot' | 'hull_caution' | 'core_gaze'
  | 'restraint_strain' | 'restraint_release' | 'thaw_chime' | 'pod_hydraulic';

export interface PlayOpts {
  pos?: Vec3;
  /** the live place of what makes the sound, instead of `pos`: it stays on the robot, the lift or the crane as that moves. Null leaves it where it was */
  follow?: () => Vec3 | null;
  volume?: number;
  /** s over which it grows from almost nothing to full: something coming at you */
  swell?: number;
  pitch?: number;
  /** skip the critical-health muffle (the heartbeat itself) */
  bypass?: boolean;
  /** return a stop function for a sound whose source can disappear before its tail ends */
  interruptible?: boolean;
}

export type ReverbKind = 'corridor' | 'hall' | 'vault' | 'ward';
