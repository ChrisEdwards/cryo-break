// Level 2 — FOUNDRY: BLOCKOUT script. Only what the plumbing needs: fade in on arrival, a fight, fade out at the exit.
// No dialogue yet: the Foundry's lines are still being written (docs/STORY.md Part 12).
import type { Game } from '../../game/game';
import type { Zone } from '../../game/level';
import type { CueId } from '../../audio/score';
import type { LevelScript } from '../types';

const ZONE_MUSIC: Record<string, CueId> = { A: 'lift', B: 'atrium', C: 'lift', D: 'lift' };

export class Foundry implements LevelScript {
  private fadeIn = -1;
  private fadeOut = -1;
  constructor(private g: Game) {}

  start() {
    this.fadeIn = 0; this.g.hud.fade(1);
    this.g.hud.caption(['AEGIS-9  ·  DECK 6', 'FOUNDRY', 'BLOCKOUT — WORK IN PROGRESS']);
  }

  update(_dt: number, real: number) {
    const g = this.g;
    if (this.fadeIn >= 0) { this.fadeIn += real; g.hud.fade(Math.max(0, 1 - this.fadeIn / 1.5)); if (this.fadeIn > 1.5) this.fadeIn = -1; }
    if (this.fadeOut >= 0) { this.fadeOut += real; g.hud.fade(Math.min(1, this.fadeOut / 1.2)); if (this.fadeOut > 1.6) { this.fadeOut = -1; g.finishLevel(); } }
  }

  onEmit(id: string): boolean | void {
    if (id === 'exit') { const g = this.g; g.inputEnabled = false; g.stats.end = g.time.now; this.fadeOut = 0; }
  }

  objective() {
    const f = this.g.flags;
    if (f.has('hall_clear')) return 'The north door beside the furnace is open. Leave the Foundry.';
    if (f.has('zone:B')) return 'Clear the furnace hall.';
    return 'Follow the corridor into the Foundry.';
  }

  musicCue(z: Zone) { return ZONE_MUSIC[z.id] ?? 'lift'; }
}
