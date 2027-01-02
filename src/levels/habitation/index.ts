import type { LevelDef } from '../types';
import { build } from './build';
import { habitationCard } from './card';
import { Habitation } from './script';

export const habitation: LevelDef = { ...habitationCard, build, script: (g) => new Habitation(g) };
