// Every fight in the level.
import type { LevelBuilder } from '../../game/level';
import { highFights } from './high-crews';
import { lowFights } from './low-crews';

export function fights(b: LevelBuilder) { lowFights(b); highFights(b); }
