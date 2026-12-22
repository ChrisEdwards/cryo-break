// Run by the build, in Node (scripts/level-bake.ts): every level's coplanar moves, for the game to load instead of search.
import { LevelBuilder } from '../game/level';
import { Physics } from '../game/physics';
import { bakeMoves } from '../game/coplanar-bake';
import { resolveCoplanar } from '../game/coplanar';
import { LEVELS } from '../levels';

export async function bakeLevel(id: string) {
  const physics = new Physics(); await physics.init();
  const b = new LevelBuilder(physics);
  LEVELS.find((l) => l.id === id)!.build(b);
  return bakeMoves(b.staticPieces(), (pieces, log) => { resolveCoplanar(pieces, undefined, log); });
}
export async function bakeLevels() {
  const out: Record<string, string> = {};
  for (const { id } of LEVELS) out[id] = JSON.stringify(await bakeLevel(id));
  return out;
}
