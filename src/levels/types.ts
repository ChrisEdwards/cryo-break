// What a level is, to the rest of the game.
// A level is data (built by `build` into a LevelBuilder) plus a script (its story beats and set pieces, attached to the
// Game through the optional hooks below). The Game itself knows nothing about any particular level.
import type * as THREE from 'three';
import type { LevelBuilder, Zone, Card } from '../game/level';
import type { Game } from '../game/game';
import type { Enemy } from '../game/enemies';
import type { WeaponId } from '../game/weapons';
import type { CueId } from '../audio/score';

/** what you carry from one level into the next (health is not carried: it regenerates, and every level starts you whole) */
export interface Loadout {
  weapons: WeaponId[];
  current: WeaponId | null;
  cells: number;
  lanceAmmo: number;
  /** Nova Mortar shells (from the Foundry on; absent in older saves) */
  novaAmmo?: number;
  /** Quench gun coolant (absent in older saves) */
  coolant?: number;
  /** What is left of the Overcharge Shield (absent in older saves) */
  shield?: number;
}

/** playable: part of the campaign. blockout: work in progress, reachable only in dev mode (?dev or ?level=<id>) */
export type LevelStatus = 'playable' | 'blockout';
export type HeatReadoutEntry = 'off' | 'briefing' | 'unlocked';

export interface LevelDef {
  /** Edge samples a pixel for the world, on the high setting (none without it). It mends what is thinner than a pixel:
   *  gaps between panels, rails, far pipes. */
  samples?: 2 | 4;
  /** stable id used in saves and URLs (?level=foundry) */
  id: string;
  number: number;
  /** shown on the title button, pause screen and report: "WAKE CYCLE" */
  name: string;
  /** one line for the level-select card: where you are and what you're there to do */
  blurb: string;
  status: LevelStatus;
  /** par time in seconds (report and grade) */
  par: number;
  /** number of secrets placed in the level */
  secrets: number;
  /** SPARK explains Cryo-Breaks here (the first level). Later levels take them as known. */
  teachesCryo?: boolean;
  /** what you carry when starting here without having played the levels before it (dev jumps, a lost save) */
  coldLoadout: Loadout;
  /** Omit to carry the run's HUD unlock. The briefing level always starts with it off. */
  heatReadout?: HeatReadoutEntry;
  /** events the level script emits itself (not from a trigger volume or a wave): doors and pickups may wait on them */
  events?: string[];
  /** Fetch what the level can't be built without (the garden's leaf sheet). */
  preload?(renderer?: THREE.WebGLRenderer, keep?: Set<THREE.Texture>): Promise<unknown>;
  build(b: LevelBuilder): void;
  /** The same build, a section at a time, so that a loading page can draw in between. `sections`: how many. */
  buildBySections?: { sections: number; run(b: LevelBuilder): Iterable<void> };
  script(g: Game): LevelScript;
}

/**
 * A level's story and set pieces. Every hook is optional; the Game calls them at fixed points.
 * Keep generic mechanics in the Game and only this level's beats here.
 */
export interface LevelScript {
  /** after the level's entities exist, before the first frame (build set-piece props: the core array, the lift car) */
  init?(): void;
  /** release level-owned resources outside the scene, such as a running positional loop */
  dispose?(): void;
  /** the player has clicked start: cold open, arrival, opening lines, music */
  start?(): void;
  /** every frame while playing. dt = game time (slowed by slow-mo), real = wall-clock seconds */
  update?(dt: number, real: number): void;
  /** an event fired (trigger volume, wave finished, scripted). Return false to refuse it: it stays un-fired and can fire again */
  onEmit?(id: string): boolean | void;
  /** extra rule for a door on top of cards and lockedUntil: return false to keep it shut */
  doorAllowed?(doorId: string): boolean;
  /** what a door this script holds shut says to a player at it: a refusal, or null for none (it closed on purpose
   *  behind you, like the Spire Lift's landing door as the lift leaves). Unset: the lockdown's, while one runs */
  doorRefusal?(doorId: string): string | null;
  /** does something this level draws (fog, smoke) hide `at` from an eye at `eye`, though nothing solid is between?
   *  The wave watchdog counts a robot there as out of sight */
  obscures?(eye: THREE.Vector3, at: THREE.Vector3): boolean;
  /** the "what now" line on the pause screen */
  objective?(): string;
  /** music for a zone you just walked into (null: leave the music as it is) */
  musicCue?(zone: Zone): CueId | null;
  /** every track the level plays, soonest first, so each is here before it is wanted. Their combat tracks come with them */
  tracks?: readonly CueId[];
  /** the level opens in silence: starting the score is the script's job (audio.startMusic) */
  quietStart?: boolean;
  /** the music stays silent while this is true (before the player is awake) */
  musicHeld?(): boolean;
  /** HALCYON pauses robot attacks while a story beat plays out. */
  hostilitiesHeld?(): boolean;
  /** Block heat reinforcements only. Existing fights keep running. */
  squadsHeld?(): boolean;
  /** the Grav-Lifts are dead: they neither throw you nor glow (a scene that must not have you flung out of it) */
  gravLiftsHeld?(): boolean;
  /** Temporarily open scripted barriers for geometry-only route checks. */
  unlockTraversal?(): () => void;
  /** may entering this zone move your checkpoint? (default: not during a lockdown) */
  checkpointAllowed?(zone: Zone): boolean;
  onCard?(card: Card): void;
  /** after the player and world systems settle at the checkpoint */
  onRespawn?(): void;
  /** a weapon picked up for the first time */
  onWeapon?(id: WeaponId): void;
  /** robots still to beat in a fight the script runs without waves: the HUD counts them and marks the last three */
  roster?(): Enemy[] | null;
  onEnemySpawn?(e: Enemy): void;
  onEnemyDeath?(e: Enemy): void;
  /** something heavy hit the floor or a walkway in here (game/quake.ts). `power` 0..1; a boss's footfall is 0.06 */
  onQuake?(at: THREE.Vector3, power: number): void;
  /** a boss entered a new phase */
  onBossPhase?(e: Enemy, phase: number): void;
  /** after the player's camera is placed each frame: carry it with something that moves (a pod swinging upright) */
  camera?(cam: THREE.PerspectiveCamera): void;
  /** place SPARK for a story beat. Return true to suspend his normal following behavior. */
  placeSpark?(dt: number): boolean;
  /** may this fracturable take damage right now? (default yes; a pane the story holds shut says no) */
  fractAllowed?(id: string): boolean;
  /** A player projectile's unobstructed travel, up to and including its first impact. */
  onPlayerShot?(from: THREE.Vector3, to: THREE.Vector3): void;
  /** a wave advanced to stage `stage` (1 = first stage released) */
  onWaveStage?(waveId: string, stage: number): void;
}
