import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { sweep, type GuideHandle, type Shot } from '../../game/guided';
import { impact, ImpactSystem } from '../../game/impact';
import { T } from '../../tuning';
import { STRIKE_LOSSES } from '../../game/sleepers';
import type { BoardFeed } from '../../render/sleeperboard';
import type { CoreArray } from './corearray';
import { CoolantPurge } from './coolant-purge';
import { boardGlow, hall } from './atrium-light';
import { VAULT_BOARD } from './atrium-ops';

/** The hall's own light through all this. The strike takes most of it, and the board's red has the room to itself; the purge
 * runs on what came back; it never quite recovers. `amb` is what the sky and the ground still give. */
const HALL = { idle: 1, incoming: 1, reaction: 0.24, board: 0.24, verdict: 0.24, purge: 0.72, done: 0.85 } as const;
const DARK_AMB = 0.2;
/** The board's red as a lamp. A shade under full: the game takes any purer red in a lockdown for a beacon, and pulses it. */
const LAMP_RED = 0xf0301c;
/** The board's light on the room, thrown back up off the floor. Higher, and the lamp shows as a spark in the board's own
 * glass; from here its reflection falls below the frame wherever you stand. */
const BOARD_LAMP: [number, number, number] = [0, 5.2, -95];
type LampDef = Game['lamps'][number]['def'];
const BULKHEADS = ['dCE', 'dCD', 'dB', 'dCG'];
/** SPARK's line as you take the amber card. HALCYON talks over it if you are already at the door. */
export const AMBER_CARD = 'amber-card';
const WARNING = 'cold-return';
const STORY = 'atrium-strike';
const BRACE = 'atrium-brace';
const HOLD = 'atrium-impact';
const COUNTDOWN = 4.35;
/** seconds after SPARK's "The board." that the count starts to fall: you have seen 2,184, and it stops as he says "seventy-two" */
const FALLS_AT = 1.1;
const onBoard = (x: number, y = 0): THREE.Vector3 => new THREE.Vector3(VAULT_BOARD[0] + x, VAULT_BOARD[1] + y, VAULT_BOARD[2]);
/** The board's own camera, in seconds from SPARK's "The board.": close on the count at 2,184, along the bays as they die, then
 * back until the whole board is in the frame for "Now it reads fourteen seventy-two", and a slow push in to the end. */
const BOARD_SHOT: readonly (Shot & { t: number })[] = [
  { t: 0.7, eye: onBoard(-5.6, -0.7).setZ(-95.9), at: onBoard(-3.4, 0.35) },
  { t: 3.3, eye: onBoard(1.6, -0.5).setZ(-95.6), at: onBoard(3.0, 0) },
  { t: 5.2, eye: onBoard(2.4, -0.5).setZ(-90.6), at: onBoard(0.2, -0.05) },
  { t: 12.5, eye: onBoard(0.4, -0.2).setZ(-91.9), at: onBoard(0, 0) },
];
/** where the satellite hits: below and off to the south-east, on the vault section under the atrium */
const ORIGIN = new THREE.Vector3(34, -24, -112);
const CENTRE = new THREE.Vector3(0, 4, -81);
/** the core array, which braces toward the hit (script.ts builds it here) */
const CORE = new THREE.Vector3(0, 8, -81);

/**
 * The strike, at the old lockdown trigger. It doesn't land out of nowhere: the collision alarm starts, the bulkheads
 * drop under red beacons, HALCYON's core array snaps round to face the thing coming in, your view is drawn to it, and
 * she says "Brace for impact, Engineer." as the alarm's pips close in. The room's sound sucks out a breath before it
 * lands. Then the hit (game/impact.ts), and the bank of the array that faced it dies. The score and the attack wait for
 * the reveal.
 */
export class AtriumLockdown {
  private phase: 'idle' | 'incoming' | 'reaction' | 'board' | 'verdict' | 'purge' | 'done' = 'idle';
  private elapsed = 0;
  /** the alarm is waiting for her to finish "It has been seen." */
  private due = false;
  private struckAt = 0;
  private reported = false;
  /** when SPARK began to read the board (game clock) */
  private readAt = Infinity;
  /** incoming: when her "Brace" started (s into the phase), the next alarm pip, whether the sound has sucked out */
  private braceAt = -1;
  private pipIn = 0;
  private hushed = false;
  private guide?: GuideHandle;
  private readonly coolant: CoolantPurge;
  private readonly board?: THREE.Object3D;
  /** the hall's own lamps, which dim with it, and what each gives on standby */
  private readonly lamps: [LampDef, number][];
  private readonly lamp: ReturnType<Game['addLamp']>;

  constructor(private g: Game, private core: CoreArray) {
    this.coolant = new CoolantPurge(g);
    hall.level.value = 1; boardGlow.value = 0;
    this.lamps = g.lamps.filter(({ pos }) => Math.hypot(pos.x, pos.z - CORE.z) < 21 && Math.hypot(pos.x, pos.z - CORE.z) > 1).map(({ def }) => [def, def.intensity]);
    this.lamp = g.addLamp({ pos: BOARD_LAMP, color: LAMP_RED, intensity: 0, dist: 30 });
    this.lamp.on = false;
    this.lamp.key = true; // while it burns it has a place among the ten, wherever you stand
    this.board = g.screens.find((s) => (s.root.userData.sleepers as BoardFeed | undefined)?.layout === 'board')?.root;
  }

  get revealing() { return this.phase === 'incoming' || this.phase === 'reaction' || this.phase === 'board' || this.phase === 'verdict'; }
  /** you are in the hall with the card, and she is still speaking */
  get waiting() { return this.due; }
  /** the alarm is sounding and it hasn't landed yet */
  get incoming() { return this.phase === 'incoming'; }

  warn() {
    const g = this.g;
    g.dialogue.cut(AMBER_CARD);
    g.dialogue.flush('story');
    g.say('halcyon', 'It has been seen.', { group: WARNING, volume: 0.53, cue: false });
  }

  /** the lockdown trigger. A sprint gets here before she has finished her warning, and the alarm must not come first */
  arrive() { this.due = true; }

  /** the collision alarm. The hit itself lands a few seconds later (hit) */
  private strike() {
    const g = this.g;
    this.due = false;
    this.phase = 'incoming';
    this.elapsed = 0;
    this.braceAt = -1;
    this.pipIn = 0;
    this.hushed = false;
    g.flags.add('lockdown_active');
    g.restraint.hold(HOLD, ['move', 'act']);
    // The checkpoint is in the atrium even if a dash crossed the zone boundary on the trigger frame.
    const room = g.level.zones.find((z) => z.id === 'C')!;
    g.checkpoint.pos.set(...room.checkpoint);
    g.checkpoint.yaw = room.yaw;
    g.projectiles.clearEnemy();
    for (const e of g.enemies) e.releaseToken();
    // The station isolates the compartment before it lands: the interlocks close at once, the beacons light in turn.
    g.seal(BULKHEADS);
    const impacts = g.system('impact', () => new ImpactSystem(g));
    BULKHEADS.forEach((id, i) => g.after(0.12 + i * 0.17, () => impacts.beacon(id, CENTRE)));
    this.core.brace(ORIGIN);
    g.hud.toast('COLLISION ALERT', 2.6);
    // Your eye goes where hers does: the array, and past it the side it is turning to.
    const look = CORE.clone().lerp(new THREE.Vector3(ORIGIN.x, 0, ORIGIN.z), 0.16).setY(5.6);
    this.guide = g.guided(look, [], {
      id: 'atrium-incoming', zoom: 0.12, turn: 0.55, hold: T.strikeWarning.max + 1, maxHold: T.strikeWarning.max + 1,
      skippable: false, breakOnDamage: false,
    });
    // straight on from "It has been seen.": the two lines are one thought
    g.say('halcyon', 'Brace for impact, Engineer.', { group: BRACE, priority: 'urgent', maxWait: T.strikeWarning.max, onStart: () => { this.braceAt = this.elapsed; } });
  }

  /** It lands. */
  private hit() {
    const g = this.g;
    this.phase = 'reaction';
    this.elapsed = 0;
    this.struckAt = g.stationHeat.t;
    this.guide?.cancel();
    this.guide = undefined;
    audio.stopMusic();
    // her warning plays out under the hit if it is already being said; one that never got its turn is dropped
    if (this.braceAt < 0) g.dialogue.cut(BRACE);
    g.dialogue.flush('story');
    const room = g.level.zones.find((z) => z.id === 'C')!;
    room.amb = DARK_AMB;
    if (g.zone === room) g.zoneAtmosphere(room);
    impact(g, { origin: ORIGIN, centre: CENTRE, reach: 28, alarm: 3, spare: [this.lamp] });
    this.core.loseBank(ORIGIN);
    const lines = { group: STORY, priority: 'story' as const, after: 1.25 };
    g.say('spark', "That wasn't us. That came from outside.", lines);
    g.say('halcyon', 'Seven hundred and twelve.', lines);
    g.say('player', 'Seven hundred and twelve… what?', lines);
  }

  /** the alarm's pips close in on the hit, the sound sucks out a breath before it, then it lands */
  private warning(dt: number) {
    const W = T.strikeWarning, t = this.elapsed;
    const due = Math.min(W.max, Math.max(W.min, this.braceAt < 0 ? W.max : this.braceAt + W.lineFor + W.afterLine));
    if ((this.pipIn -= dt) <= 0 && t < due - W.hush) {
      const k = THREE.MathUtils.clamp(t / due, 0, 1);
      this.pipIn = THREE.MathUtils.lerp(W.pipFrom, W.pipTo, k * k);
      audio.play('collision_warning', { volume: 0.55 + 0.4 * k });
    }
    if (!this.hushed && t >= due - W.hush) {
      this.hushed = true;
      audio.stopMusic();
      audio.setVacuum(0.6, W.hush * 0.8);
    }
    if (t >= due) this.hit();
  }

  /** The room answers the board: it reads how red the glass is and lights the walk, the wall and the floor to match. */
  private light(dt: number) {
    const g = this.g, feed = this.board?.userData.sleepers as BoardFeed | undefined, ease = 1 - Math.exp(-dt * 3);
    hall.level.value += (HALL[this.phase] - hall.level.value) * ease;
    if (HALL[this.phase] < 0.5) hall.level.value = Math.min(hall.level.value, g.mains);
    const red = feed && this.revealing ? Math.min(1, feed.alarm / 0.5) * feed.power.level : 0;
    boardGlow.value = red;
    for (const [def, full] of this.lamps) def.intensity = full * Math.min(1, 0.2 + hall.level.value * 1.12);
    this.lamp.on = red > 0.02;
    this.lamp.def.intensity = 130 * red;
  }

  update(dt: number) {
    const g = this.g;
    this.light(dt);
    const before = this.elapsed;
    this.elapsed += dt;
    this.coolant.update(dt);
    if (g.player.dead) return;
    if (this.due && g.zone?.id === 'C' && !g.dialogue.pending(WARNING)) this.strike();
    else if (this.phase === 'incoming') this.warning(dt);
    else if (this.phase === 'reaction') {
      if (before < 0.7 && this.elapsed >= 0.7) g.restraint.hold(HOLD, ['act']);
      const power = (this.board?.userData.sleepers as BoardFeed | undefined)?.power;
      if (!g.dialogue.pending(STORY) && (power?.state === 'on' || this.elapsed > 8)) this.showBoard();
    } else if (this.phase === 'board') {
      if (g.time.now - this.readAt >= FALLS_AT) this.reportLoss();
    } else if (this.phase === 'verdict' && !g.dialogue.pending(STORY)) {
      this.beginPurge();
    } else if (this.phase === 'purge' && this.elapsed >= 1.75 && !g.flags.has('lockdown_go')) {
      g.emit('lockdown_go');
    }
  }

  private showBoard() {
    const g = this.g;
    this.phase = 'board';
    const boardPos = this.board?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(...VAULT_BOARD);
    this.readAt = Infinity;
    this.guide = g.guided(boardPos, [{
      who: 'spark', text: 'The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people.',
      onStart: () => { this.readAt = g.time.now; },
    }], {
      // a cut: wherever the strike has left you, everyone sees the count fall
      id: 'atrium-sleeper-board', camera: () => sweep(BOARD_SHOT, g.time.now - this.readAt),
      hold: FALLS_AT + COUNTDOWN + 0.9, breakOnDamage: false,
      onEnd: (reason) => {
        this.reportLoss(true);
        if (reason === 'done') this.verdict();
        else if (reason !== 'died') this.beginPurge();
      },
    });
  }

  private reportLoss(settle = false) {
    const s = this.g.sleepers;
    if (!this.reported) {
      this.reported = true;
      // The side grids and main board read the same telemetry as it comes back up after the strike.
      s.lose(STRIKE_LOSSES, { duration: settle ? 0 : COUNTDOWN, stationTime: this.struckAt });
    }
    if (settle) s.finishRun();
  }

  private verdict() {
    this.phase = 'verdict';
    const g = this.g;
    g.say('halcyon', 'Your fire was seen. They will not wake.', { group: STORY, volume: 0.83, cue: false });
    g.say('halcyon', 'You have been given every opportunity to rest. I am withdrawing that option.', { group: STORY, cue: false, pause: T.verdictPause });
  }

  private beginPurge() {
    if (!this.revealing) return;
    this.phase = 'purge';
    this.elapsed = 0;
    const g = this.g;
    g.restraint.release(HOLD);
    g.flags.add('coolant_purge');
    this.coolant.start();
    g.hud.toast('COOLANT PURGE', 3);
    g.musicIntensity = 0.85;
    audio.setMusicIntensity(g.musicIntensity);
    audio.setMusicCue('purge');
    audio.startMusic();
  }

  respawn() {
    if (!this.revealing) return;
    if (this.phase === 'incoming') this.hit();
    this.reportLoss(true);
    this.g.dialogue.cut(WARNING);
    this.g.dialogue.cut(STORY);
    this.guide?.cancel();
    this.beginPurge();
  }

  finish() {
    this.phase = 'done';
    this.coolant.stop();
    this.g.flags.delete('coolant_purge');
    this.g.flags.delete('lockdown_active');
    this.g.unseal(BULKHEADS);
    this.g.hud.toast('BULKHEADS RELEASED', 2);
  }

  /** your shot through the purge's coolant leaves a tunnel in it */
  shot(from: THREE.Vector3, to: THREE.Vector3) { this.coolant.shot(from, to); }

  /** a blow on the hall's floor blows the coolant back in a ring */
  quake(at: THREE.Vector3, power: number) { this.coolant.blast(at, power); }

  dispose() { this.coolant.dispose(); }
}
