import * as THREE from 'three';
import type { Game } from '../../game/game';
import { TENDING_DECK, VAULT_PANELS } from './tower-layout';
import { AIRLOCK } from './tower-architecture';

export const VAULT_DIFFUSER = 'tower-vault-diffuser';

export function towerBounceLight(g: Game, fixtures: readonly (readonly [number, number, number])[]) {
  // The high bays graze the vault even when their own lamps are outside the player's light-pool slots. (The steel and the
  // walls have this in their own material: hall-ring.ts.)
  const positions = fixtures.map((p) => new THREE.Vector3(...p));
  for (const key of [VAULT_DIFFUSER, AIRLOCK]) {
    const material = g.mats[key] as THREE.MeshStandardMaterial;
    const airlock = key === AIRLOCK;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uVaultPanels = { value: positions };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vHallPoint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHallPoint = (modelMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying vec3 vHallPoint;
          uniform vec3 uVaultPanels[${VAULT_PANELS.length}];
        `).replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          vec3 bounce = vec3(0.0);
          vec3 p = vHallPoint;
          ${airlock ? `
            vec3 light = (p - vec3(100.0, ${(TENDING_DECK + 4.26).toFixed(2)}, -83.78)) / vec3(1.66, 3.3, 1.8);
            bounce += exp(-dot(light,light)) * vec3(0.57, 0.31, 0.11);
          ` : `{
            float pool = 0.0;
            for (int i = 0; i < ${VAULT_PANELS.length}; i++) {
              vec3 d = (p - uVaultPanels[i]) / vec3(9.5, 3.1, 8.1);
              pool += exp(-dot(d,d) * 0.52);
            }
            bounce += vec3(0.30, 0.40, 0.42) * pool;
          }`}
          totalEmissiveRadiance += diffuseColor.rgb * bounce;
        `);
    };
    material.customProgramCacheKey = () => `tower-bounce-${key}`;
    material.needsUpdate = true;
  }
}
