import type { Game } from '../../game/game';
import type { GuideLine } from '../../game/guided';

/** The words the meter boots on, and how far into the recording SPARK says them. */
export const CHECK_YOUR_HUD = { clip: 1.65, length: 4.8 };

/** Insert the cue into the stranded lift's guided moment and call settle from the scene's onEnd. */
export function heatReadoutBeat(g: Pick<Game, 'unlockHeatReadout'>) {
  const settle = () => g.unlockHeatReadout();
  const line: GuideLine = { who: 'spark', text: "…Then we stay cold. Check your HUD. That's how hot we look from out there.", onStart: settle };
  return { line, settle };
}
