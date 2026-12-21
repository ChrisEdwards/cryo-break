import type { Game } from '../../game/game';

/** Things a scene times to the words inside a line, not only to its start. Call `update` every frame. */
export function lineCues(g: Pick<Game, 'dialogue' | 'time'>) {
  let cues: { at: number; run: () => void }[] = [];
  return {
    /** From a line's onStart: `clip` seconds into its recording, or that far through the subtitle without one. */
    during(text: string, clip: number, length: number, run: () => void) {
      cues.push({ at: g.time.now + (g.dialogue.current?.voiced ? clip : clip / length * g.dialogue.readTime(text)), run });
    },
    update() {
      const due = cues.filter(({ at }) => at <= g.time.now);
      cues = cues.filter(({ at }) => at > g.time.now);
      for (const { run } of due) run();
    },
    clear() { cues = []; },
  };
}
