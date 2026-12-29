// Every level there is a folder for, whether or not the campaign lists it: a level being built is opened by its address for
// months first. The build works each of these out ahead of loading (bake.ts) and the tests go through them all, so a new
// folder in src/levels needs no list to be in. For the build and the tests only: it imports every level.
import type { LevelDef } from '../levels/types';

const isLevel = (x: unknown): x is LevelDef => !!x && typeof x === 'object' && 'id' in x && 'build' in x && 'status' in x;
export const EVERY_LEVEL: LevelDef[] = Object.values(import.meta.glob<Record<string, unknown>>('../levels/*/index.ts', { eager: true })).flatMap((m) => Object.values(m)).filter(isLevel).sort((a, b) => a.number - b.number || a.id.localeCompare(b.id));
