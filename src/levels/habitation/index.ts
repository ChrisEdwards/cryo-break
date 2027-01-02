import type { LevelDef } from '../types';
import { build } from './build';
import { habitationCard } from './card';

export const habitation: LevelDef = { ...habitationCard, build, script: () => ({}) };
