// Run by the build, in Node (scripts/level-bake.ts): what each level's geometry comes to, for the game to load instead of
// working it out.
import { LevelBuilder } from '../game/level';
import type { Bake } from '../game/level-bake';
import { Physics } from '../game/physics';
import { CREWED } from '../levels/crewed';
import { EVERY_LEVEL } from './every-level';

export async function bakeLevel(id: string): Promise<Bake> {
  const physics = new Physics(); await physics.init();
  const b = new LevelBuilder(physics); let made: Bake;
  b.crewed = id in CREWED; b.bake = { from: null, keep: (bake) => { made = bake; } };
  EVERY_LEVEL.find((l) => l.id === id)!.build(b); b.prepare();
  return made!;
}
export async function bakeLevels() {
  const out: Record<string, string> = {};
  for (const { id } of EVERY_LEVEL) out[id] = JSON.stringify(await bakeLevel(id));
  return out;
}
