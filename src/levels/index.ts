// The campaign, in order. To add a level: make a folder with build.ts (geometry), script.ts (story beats) and
// index.ts (its LevelDef), then list it here. Mark it 'blockout' until the campaign can be played through it.
import type { LevelDef } from './types';
import { wakeCycle } from './wake-cycle';
import { hydroponics } from './hydroponics';
import { foundryCard } from './foundry-refit/card';
import { habitationCard } from './habitation/card';
import { campaignId } from './ids';

export type LevelCard = LevelDef | (typeof foundryCard & { load(): Promise<LevelDef> });
export const resolveLevel = (card: LevelCard) => 'load' in card ? card.load() : Promise.resolve(card);
const foundry = { ...foundryCard, load: async () => (await import('./foundry-refit')).foundryRefit };
const habitation = { ...habitationCard, load: async () => (await import('./habitation')).habitation };

export const LEVELS: LevelCard[] = [wakeCycle, hydroponics, foundry, habitation];

export function levelById(id: string): LevelCard | undefined { return LEVELS.find((l) => l.id === campaignId(id)); }

/** may this level be played? Blockouts only in dev mode */
export function reachable(l: LevelCard, dev: boolean) { return l.status === 'playable' || dev; }

/** the level after `id`, if there is one you may play */
export function nextLevel(id: string, dev: boolean): LevelCard | undefined {
  const i = LEVELS.findIndex((l) => l.id === campaignId(id));
  const n = i >= 0 ? LEVELS[i + 1] : undefined;
  return n && reachable(n, dev) ? n : undefined;
}

/** the next level in the list even if you may not play it yet (for "coming soon") */
export function upcoming(id: string): LevelCard | undefined { const i = LEVELS.findIndex((l) => l.id === campaignId(id)); return i >= 0 ? LEVELS[i + 1] : undefined; }
