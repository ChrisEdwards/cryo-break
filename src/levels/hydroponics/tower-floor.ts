// The Tower Hall's floor: its plan (tower-floor-plan.ts) in the layered deck material, with a drain ring round each tower.
import { DECK_LAYER } from '../../render/materials/deck-floor';
import { deckMaterial } from '../../render/materials/deck-material';
import { TENDING_DECK, TOWERS, towerFoot } from './tower-layout';
import { HALL_LIGHT, hallLight, vaultPanels } from './hall-ring';
import { PLAN_LEVELS, towerFloorPlan, type Mat } from './tower-floor-plan';

export const TOWER_FLOOR = 'tower-deck-floor';
/** Tread plate round each tower's foot, a ring of drain plate, and a polished coping at the edge. */
export const APRON = 2.45;

export function towerFloorMaterial(mats: Mat[], vault: (x: number, z: number) => number) {
  const plan = towerFloorPlan(mats);
  const material = deckMaterial({ name: TOWER_FLOOR, plan, levels: PLAN_LEVELS, upper: TENDING_DECK - 0.3, film: 0.55, rime: 0.12,
    rings: TOWERS.map(([x, z], i) => [x, z, towerFoot(i), APRON]) });
  const lay = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    lay(shader, renderer);
    Object.assign(shader.uniforms, hallLight(vaultPanels(vault)));
    const put = (from: string, to: string) => {
      if (!shader.fragmentShader.includes(from)) throw new Error(`Tower floor: ${from} is gone`);
      shader.fragmentShader = shader.fragmentShader.replace(from, to);
    };
    put('#include <common>', `#include <common>${HALL_LIGHT}`);
    // The aisles are the same dark steel as the rest, worn paler only where the carts ran.
    put('diffuseColor.rgb = albedo;', `diffuseColor.rgb = albedo * (layer > ${(DECK_LAYER.plank - 0.5).toFixed(1)} && layer < ${(DECK_LAYER.plank + 0.5).toFixed(1)} ? 0.52 + 0.3 * wear : 1.0);`);
    // The second visit: hoarfrost over everything the climbing cold has reached.
    put('float crust = clamp(stain, 0.0, 1.0)', `stain = max(stain, uHallFrost.y * 1.5 * (1.0 - smoothstep(uHallFrost.x - 3.5, uHallFrost.x + 0.4, wy + grain * 3.0)) * (0.35 + 0.65 * deckNoise(P * 0.8)) * (1.0 - wear * 0.6));
    float crust = clamp(stain, 0.0, 1.0)`);
    // The towers' light, lying in the film of ice as long streaks and soaking into the dry plate between.
    put('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec3 eye = normalize(vViewPosition), R = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
        float grazing = pow(1.0 - clamp(dot(normal, eye), 0.0, 1.0), 5.0);
        vec3 soak = vec3(0.0);
        for (int i = 0; i < ${TOWERS.length}; i++) { vec2 to = uTowers[i].xy - vDeckW.xz; float d2 = dot(to, to); if (uTowers[i].w > vDeckW.y) soak += vec3(0.14, 0.34, 0.25) / (1.0 + max(0.0, d2 - 3.0) * 0.12); }
        totalEmissiveRadiance += (towerMirror(vDeckW, R, deckRough) * vec3(0.72, 1.0, 0.86) * (0.03 + 0.42 * grazing) * (1.0 - smoothstep(0.14, 0.52, deckRough)) * 0.75 + soak * diffuseColor.rgb) * uTowerGlow * deckAO * step(0.5, vDeckN.y);
      }`);
  };
  material.customProgramCacheKey = () => `${key} tower hall`;
  material.userData.plan = plan;
  return material;
}
