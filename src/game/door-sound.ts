// What a door sounds like: the lock lets go, the leaves run, and they land. Each part plays when that part of the door moves, so
// a quick door and a slow one both end on their own thump.
import type { Vector3 } from 'three';
import { audio } from '../audio';

/** `leaf`: the doors of every level. `heavy`: the Foundry's paired steel slabs. `hatch`: a slow pressure hatch. */
export type DoorKind = 'leaf' | 'heavy' | 'hatch';
/** `run` is the pitch that makes the slide last as long as the travel; `floor` is how much of the landing comes up through your feet. */
const VOICE: Record<DoorKind, { level: number; run: number; pitch: number; floor: number; hiss: number }> = {
  leaf: { level: 0.8, run: 1.3, pitch: 1.12, floor: 0, hiss: 0 },
  heavy: { level: 1.25, run: 1, pitch: 0.92, floor: 0.4, hiss: 0 },
  hatch: { level: 1.1, run: 0.6, pitch: 0.86, floor: 0.3, hiss: 0.7 },
};

/** Told each frame how far open the door was and is, 0 to 1. */
export function doorSound(was: number, now: number, pos: Vector3, kind: DoorKind) {
  if (was === now) return;
  const { level, run, pitch, floor, hiss } = VOICE[kind];
  if (was === 0) {
    audio.play('door_unlock', { pos, volume: level, pitch });
    if (hiss) audio.play('pod_hiss', { pos, volume: hiss, pitch: 0.8 });
  }
  // On its way: from either end, but not each time somebody hesitates in the doorway.
  if (was === 0 || was === 1) audio.play('door_slide', { pos, volume: level * (was ? 0.85 : 1), pitch: run });
  if (now === 1) audio.play('door_stop', { pos, volume: level, pitch });
  if (now > 0) return;
  audio.play('door_shut', { pos, volume: level, pitch });
  if (floor) audio.play('impact_sub', { pos, volume: floor });
  if (hiss) audio.play('pod_hiss', { pos, volume: hiss * 0.6, pitch: 1.1 });
}
