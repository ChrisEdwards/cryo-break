// The campaign, in order. To add a level: make a folder with build.ts (geometry), script.ts (story beats) and
// index.ts (its LevelDef), then list it here. Mark it 'blockout' until the campaign can be played through it, and
// `rough` while it plays through but its art is still blockout.
import type { LevelDef } from './types';
import { wakeCycle } from './wake-cycle';
import { hydroponics } from './hydroponics';
import { foundry } from './foundry';

export const LEVELS: LevelDef[] = [wakeCycle, hydroponics, foundry];

export function levelById(id: string): LevelDef | undefined { return LEVELS.find((l) => l.id === id); }

/** may this level be played? Blockouts only in dev mode */
export function reachable(l: LevelDef, dev: boolean) { return l.status === 'playable' || dev; }

/** the level after `id`, if there is one you may play */
export function nextLevel(id: string, dev: boolean): LevelDef | undefined {
  const i = LEVELS.findIndex((l) => l.id === id);
  const n = i >= 0 ? LEVELS[i + 1] : undefined;
  return n && reachable(n, dev) ? n : undefined;
}

/** the next level in the list even if you may not play it yet (for "coming soon") */
export function upcoming(id: string): LevelDef | undefined { const i = LEVELS.findIndex((l) => l.id === id); return i >= 0 ? LEVELS[i + 1] : undefined; }
