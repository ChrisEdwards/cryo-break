// Run by the build, in Node (scripts/level-bake.ts): what each level's geometry comes to, for the game to load instead of
// working it out.
import { LevelBuilder } from '../game/level';
import type { Bake } from '../game/level-bake';
import { Physics } from '../game/physics';
import { LEVELS } from '../levels';
import { CREWED } from '../levels/crewed';
import { foundryRefit } from '../levels/foundry-refit';

/** Every level a player can open. The refit is reached by its address alone, so it isn't in the campaign's list. */
export const BAKED = [...LEVELS, foundryRefit];

export async function bakeLevel(id: string): Promise<Bake> {
  const physics = new Physics(); await physics.init();
  const b = new LevelBuilder(physics); let made: Bake;
  b.crewed = id in CREWED; b.bake = { from: null, keep: (bake) => { made = bake; } };
  BAKED.find((l) => l.id === id)!.build(b); b.prepare();
  return made!;
}
export async function bakeLevels() {
  const out: Record<string, string> = {};
  for (const { id } of BAKED) out[id] = JSON.stringify(await bakeLevel(id));
  return out;
}
