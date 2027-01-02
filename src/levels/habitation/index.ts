import type { LevelDef } from '../types';
import { build } from './build';
import { habitationCard } from './card';
import { Habitation } from './script';

export const habitation: LevelDef = {
  ...habitationCard, build, script: (g) => new Habitation(g),
  events: ['arrived', 'cold_live', 'galley_live', 'dining_live', 'divider_up', 'sports_live', 'commons_live', 'crossed', 'chamber', 'climbing', 'terminal_in', 'gallery_live', 'board_live', 'filter_release'],
};
