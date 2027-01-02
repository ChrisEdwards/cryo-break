import type { EnemyType } from '../../game/enemies';
import type { LevelBuilder, SpawnDef, V3 } from '../../game/level';

export const unit = (type: EnemyType, pos: V3): SpawnDef => ({ type, pos });
/** Lays pickups at waist height over a floor. */
export const picker = (b: LevelBuilder) => (kind: string, amount: number, p: V3) => b.data.pickups.push({ kind, amount, pos: [p[0], p[1] + 0.8, p[2]] });
