// The light of the hatch's lamp on the airlock round it. The rest of the hall has its bounced light in its own material
// (hall-ring.ts), because the pooled lamps can't all be lit at once.
import * as THREE from 'three';
import type { Game } from '../../game/game';
import { TENDING_DECK } from './tower-layout';
import { AIRLOCK } from './tower-architecture';

export function airlockBounce(g: Game) {
  const material = g.mats[AIRLOCK] as THREE.MeshStandardMaterial;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHallPoint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHallPoint = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHallPoint;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 light = (vHallPoint - vec3(100.0, ${(TENDING_DECK + 4.26).toFixed(2)}, -83.78)) / vec3(1.66, 3.3, 1.8);
        totalEmissiveRadiance += diffuseColor.rgb * exp(-dot(light, light)) * vec3(0.57, 0.31, 0.11);`);
  };
  material.customProgramCacheKey = () => 'tower-airlock-bounce';
  material.needsUpdate = true;
}
