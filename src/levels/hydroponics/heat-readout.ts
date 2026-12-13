import type { Game } from '../../game/game';
import type { GuideLine } from '../../game/guided';

/** Insert the cue into the stranded lift's guided moment and call settle from the scene's onEnd. */
export function heatReadoutBeat(g: Pick<Game, 'unlockHeatReadout'>) {
  const settle = () => g.unlockHeatReadout();
  const line: GuideLine = { who: 'spark', text: 'I just put a readout on your HUD. See it?', onStart: settle };
  return { line, settle };
}
