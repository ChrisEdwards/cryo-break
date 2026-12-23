// The Tower Hall's floor: its plan (tower-floor-plan.ts) in the layered deck material, with a drain ring round each tower.
import { DECK_LAYER } from '../../render/materials/deck-floor';
import { deckMaterial } from '../../render/materials/deck-material';
import { HALL, TENDING_DECK, TOWERS, towerFoot } from './tower-layout';
import { HALL_LIGHT, hallLight, vaultPanels } from './hall-ring';
import { PLAN_LEVELS, towerFloorPlan, type Mat } from './tower-floor-plan';

export const TOWER_FLOOR = 'tower-deck-floor';
/** Tread plate round each tower's foot, a ring of drain plate, and a polished coping at the edge. */
export const APRON = 2.45;

const HALL_WEST = Math.min(...HALL.map(([x]) => x!));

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
    // Dark steel and dark coatings, wet all over: what you see in this floor is the towers. Only the crust is dry.
    // The aisles are the same steel, worn paler where the carts ran.
    put('diffuseColor.rgb = albedo;', `diffuseColor.rgb = albedo * (layer > ${(DECK_LAYER.plank - 0.5).toFixed(1)} && layer < ${(DECK_LAYER.plank + 0.5).toFixed(1)} ? 0.4 + 0.22 * wear : layer > 1.5 && layer < 2.5 ? 0.42 : layer < 0.5 ? 0.5 : 0.66);
    float wetness = (1.0 - crust) * (1.0 - 0.5 * coat) * step(0.9, Ng.y);
    rough = mix(rough, min(rough, 0.17 + 0.2 * deckNoise(P * 1.3) * deckNoise(P * 0.37 + 5.0) + 0.1 * grain), wetness * 0.9); metal *= 1.0 - 0.6 * wetness;
    if (layer > ${(DECK_LAYER.plank - 0.5).toFixed(1)} && layer < ${(DECK_LAYER.plank + 0.5).toFixed(1)}) rough += 0.2; // ribbed: it drains, and mirrors less
    // Frost sits on the crowns of the tread in loose drifts: speckled, never a solid patch.
    float shore = deckNoise(P * 0.55 + 3.1) * 0.5 + deckNoise(P * 1.9) * 0.28 + deckNoise(P * 6.7) * 0.22;
    float lace = smoothstep(0.6, 0.95, shore) * smoothstep(0.3, 0.95, deckNoise(P * 31.0) * 0.55 + deckNoise(P * 83.0) * 0.45) * wetness * (1.0 - 0.8 * wear);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.57, 0.57), lace * 0.5); rough = mix(rough, 0.75, lace);`);
    // The second visit: hoarfrost over everything the climbing cold has reached.
    put('float crust = clamp(stain, 0.0, 1.0)', `stain = max(stain * (stain > 0.0 ? 0.3 : 1.0), uHallFrost.y * 1.5 * (1.0 - smoothstep(uHallFrost.x - 3.5, uHallFrost.x + 0.4, wy + grain * 3.0)) * (0.35 + 0.65 * deckNoise(P * 0.8)) * (1.0 - wear * 0.6));
    float crust = clamp(stain, 0.0, 1.0)`);
    // The towers' light, lying in the film of ice as long streaks and soaking into the dry plate between.
    put('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec3 eye = normalize(vViewPosition), plate = normalize((viewMatrix * vec4(vDeckN, 0.0)).xyz), film = normalize(mix(plate, normal, 0.22)), R = inverseTransformDirection(reflect(-eye, film), viewMatrix); // the film lies flat over the tread
        float grazing = pow(1.0 - clamp(dot(film, eye), 0.0, 1.0), 4.0);
        vec3 soak = vec3(0.0);
        float inHall = smoothstep(${(HALL_WEST - 1.5).toFixed(1)}, ${(HALL_WEST + 1).toFixed(1)}, vDeckW.x); // the passage sees no towers but at its mouth
        for (int i = 0; i < ${TOWERS.length}; i++) { vec2 to = uTowers[i].xy - vDeckW.xz; float d2 = dot(to, to); if (uTowers[i].w > vDeckW.y) soak += vec3(0.07, 0.18, 0.13) / (1.0 + max(0.0, d2 - 3.0) * 0.12); }
        // Only the heart of each reflection: its skirts, added up over twelve towers, painted the whole floor green.
        vec3 seen = towerMirror(vDeckW, R, deckRough); seen *= smoothstep(0.12, 0.75, seen.g);
        totalEmissiveRadiance += (seen * vec3(0.42, 0.92, 0.62) * (0.08 + 0.22 * grazing) * (1.0 - smoothstep(0.3, 0.75, deckRough)) * (0.62 + 0.38 * deckNoise(vDeckW.xz * 2.3)) * inHall + vec3(0.10, 0.31, 0.18) * channelBars(vDeckW) + soak * diffuseColor.rgb) * uTowerGlow * deckAO * step(0.5, vDeckN.y);
      }`);
  };
  material.customProgramCacheKey = () => `${key} tower hall`;
  material.userData.plan = plan;
  return material;
}
