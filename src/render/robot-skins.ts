// Every robot's unique skin (render/skin/model.ts): its builder, the atlas laid out from it, the bake. The game builds
// each robot through its skin (`ROBOT_SKINS.wasp.build(root, mats)`) and dresses it in `.materials()`.
import type * as THREE from 'three';
import { ModelSkin } from './skin/model';
import { buildWasp, buildBiped, buildBulwarkTorso, buildPrimeExtras, buildPrimeCore, buildStrider, shedding, PRIME_HIP } from './robots';
import { buildCrawler, buildTorch, buildHauler } from './robots-foundry';
import { buildEel, buildPollinator } from './robots-hydro';
import { buildHarvester } from './robots-harvester';
import { BULWARK, PRIME } from './robots-skin';

export const ROBOT_SKINS = {
  wasp: new ModelSkin('wasp', 1024, buildWasp, { edge: 0.3 }),
  bulwark: new ModelSkin('bulwark', 1536, (root, m) => buildBiped(root, m, BULWARK, (t, mm, arms) => buildBulwarkTorso(t, mm, BULWARK, arms)), { edge: 0.45 }),
  prime: new ModelSkin('prime', 2048, (root, m) => buildBiped(root, m, PRIME, (t, mm, arms) => {
    const cell = buildBulwarkTorso(t, mm, PRIME, arms, shedding);
    buildPrimeExtras(t, mm, cell.material as THREE.Material, PRIME, shedding);
    buildPrimeCore(t, mm, PRIME);
    return cell;
  }, PRIME_HIP, shedding), { edge: 0.5 }),
  strider: new ModelSkin('strider', 1536, buildStrider, { edge: 0.45 }),
  crawler: new ModelSkin('crawler', 1024, buildCrawler, { edge: 0.25 }),
  torch: new ModelSkin('torch', 1536, buildTorch, { edge: 0.45 }),
  hauler: new ModelSkin('hauler', 2048, buildHauler, { edge: 0.6 }),
  eel: new ModelSkin('eel', 2048, buildEel, { edge: 0.24 }),
  harvester: new ModelSkin('harvester', 2048, buildHarvester, { edge: 0.5 }),
  pollinator: new ModelSkin('pollinator', 512, buildPollinator, { edge: 0.06 }),
};
export type SkinnedRobot = keyof typeof ROBOT_SKINS;
