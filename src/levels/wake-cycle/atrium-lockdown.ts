import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import type { GuideHandle } from '../../game/guided';
import { impact } from '../../game/impact';
import { STRIKE_LOSSES } from '../../game/sleepers';
import type { BoardFeed } from '../../render/sleeperboard';
import type { CoreArray } from './corearray';
import { CoolantPurge } from './coolant-purge';
import { VAULT_BOARD } from './atrium-ops';

const BULKHEADS = ['dCE', 'dCD', 'dB', 'dCG'];
const WARNING = 'cold-return';
const STORY = 'atrium-strike';
const HOLD = 'atrium-impact';
const COUNTDOWN = 4.35;

/** The shot lands at the old lockdown trigger. The score and the attack wait for the reveal. */
export class AtriumLockdown {
  private phase: 'idle' | 'reaction' | 'board' | 'verdict' | 'purge' | 'done' = 'idle';
  private elapsed = 0;
  private struckAt = 0;
  private reported = false;
  private guide?: GuideHandle;
  private readonly coolant: CoolantPurge;
  private readonly board?: THREE.Object3D;

  constructor(private g: Game, private core: CoreArray) {
    this.coolant = new CoolantPurge(g);
    this.board = g.screens.find((s) => (s.root.userData.sleepers as BoardFeed | undefined)?.layout === 'board')?.root;
  }

  get revealing() { return this.phase === 'reaction' || this.phase === 'board' || this.phase === 'verdict'; }

  warn() {
    const g = this.g;
    g.dialogue.cut('amber-card'); // a fast return can outrun the post-pickup banter
    g.dialogue.flush('story');
    g.say('halcyon', 'It has been seen.', { group: WARNING, volume: 0.53, cue: false });
  }

  strike() {
    const g = this.g;
    this.phase = 'reaction';
    this.elapsed = 0;
    this.struckAt = g.stationHeat.t;
    g.flags.add('lockdown_active');
    g.restraint.hold(HOLD, ['move', 'act']);
    // The checkpoint is in the atrium even if a dash crossed the zone boundary on the trigger frame.
    const room = g.level.zones.find((z) => z.id === 'C')!;
    g.checkpoint.pos.set(...room.checkpoint);
    g.checkpoint.yaw = room.yaw;
    audio.stopMusic();
    g.dialogue.flush('story');
    g.projectiles.clearEnemy();
    for (const e of g.enemies) e.releaseToken();
    // Close the door interlocks immediately. The impact runs the physical drops and their beacons.
    g.seal(BULKHEADS);
    const origin = new THREE.Vector3(34, -24, -112);
    impact(g, { origin, centre: new THREE.Vector3(0, 4, -81), reach: 28, bulkheads: BULKHEADS, alarm: 3 });
    this.core.loseBank(origin);
    const lines = { group: STORY, priority: 'story' as const, after: 1.25 };
    g.say('spark', "That wasn't us. That came from outside.", lines);
    g.say('halcyon', 'Seven hundred and twelve.', lines);
    g.say('player', 'Seven hundred and twelve… what?', lines);
  }

  update(dt: number) {
    const g = this.g;
    const before = this.elapsed;
    this.elapsed += dt;
    this.coolant.update(dt);
    if (g.player.dead) return;
    if (this.phase === 'reaction') {
      if (before < 0.7 && this.elapsed >= 0.7) g.restraint.hold(HOLD, ['act']);
      const power = (this.board?.userData.sleepers as BoardFeed | undefined)?.power;
      if (!g.dialogue.pending(STORY) && (power?.state === 'on' || this.elapsed > 8)) this.showBoard();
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
    const distance = g.player.eye().distanceTo(boardPos);
    this.guide = g.guided(boardPos, [{
      who: 'spark', text: 'The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people.',
      onStart: () => this.reportLoss(),
    }], {
      id: 'atrium-sleeper-board', zoom: THREE.MathUtils.smoothstep(distance, 12, 29) * 0.25,
      hold: COUNTDOWN + 0.9, breakOnDamage: false,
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
    g.say('halcyon', 'You have been given every opportunity to rest. I am withdrawing that option.', { group: STORY, cue: false });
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

  dispose() { this.coolant.dispose(); }
}
