import * as THREE from 'three';
import type { Game } from '../../game/game';
import { BRIDGE_MARKERS, TENDING_DECK, VAULT_PANELS } from './tower-layout';
import { SILVER, STEEL } from './tower-structure';
import { AIRLOCK } from './tower-architecture';

export const VAULT_DIFFUSER = 'tower-vault-diffuser';

export function towerBounceLight(g: Game, fixtures: readonly (readonly [number, number, number])[]) {
  // The high bays graze the vault and the markers wash the grate even when
  // their direct lamps are outside the player's light-pool slots.
  const positions = fixtures.map((p) => new THREE.Vector3(...p));
  for (const key of [VAULT_DIFFUSER, STEEL, SILVER, AIRLOCK]) {
    const material = g.mats[key] as THREE.MeshStandardMaterial;
    const vaultOnly = key === VAULT_DIFFUSER;
    const airlock = key === AIRLOCK;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uVaultPanels = { value: positions };
      shader.uniforms.uBridgeMarkers = { value: BRIDGE_MARKERS };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vHallPoint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHallPoint = (modelMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying vec3 vHallPoint;
          uniform vec3 uVaultPanels[${VAULT_PANELS.length}];
          uniform float uBridgeMarkers[${BRIDGE_MARKERS.length}];
        `).replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          vec3 bounce = vec3(0.0);
          vec3 p = vHallPoint;
          ${airlock ? `
            vec3 light = (p - vec3(100.0, ${(TENDING_DECK + 4.26).toFixed(2)}, -83.78)) / vec3(1.66, 3.3, 1.8);
            bounce += exp(-dot(light,light)) * vec3(0.57, 0.31, 0.11);
          ` : `if (${vaultOnly ? 'true' : 'p.y > 34.0'}) {
            float pool = 0.0;
            for (int i = 0; i < ${VAULT_PANELS.length}; i++) {
              vec3 d = (p - uVaultPanels[i]) / vec3(9.5, 3.1, 8.1);
              pool += exp(-dot(d,d) * 0.52);
            }
            bounce += vec3(0.30, 0.40, 0.42) * pool;
          }`}
          ${vaultOnly || airlock ? '' : `
            float across = abs(p.x - 100.0);
            float bridge = (1.0 - smoothstep(2.05, 2.35, across))
              * (1.0 - smoothstep(0.35, 0.55, abs(p.y - ${TENDING_DECK.toFixed(2)})))
              * smoothstep(-134.0,-131.0,p.z) * (1.0 - smoothstep(-91.5,-90.8,p.z));
            if (bridge > 0.0) {
              float pool = 0.0;
              for (int i = 0; i < ${BRIDGE_MARKERS.length}; i++) {
                float d = (p.z - uBridgeMarkers[i]) * 0.53;
                pool += exp(-d*d);
              }
              vec3 up = normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0));
              float top = max(0.0, dot(normal, up));
              bounce += bridge * (vec3(0.12, 0.22, 0.24) * (0.33 + top * 0.67)
                + vec3(0.52, 0.36, 0.17) * pool * (0.24 + 0.29 * across));
            }
            float channel = (1.0 - smoothstep(1.5, 2.8, abs(p.z + 121.0)))
              * exp(-abs(p.x - 134.5) * 0.25)
              * (1.0 - smoothstep(14.55, 15.3, p.y));
            bounce += vec3(0.25, 0.15, 0.07) * channel;
          `}
          totalEmissiveRadiance += diffuseColor.rgb * bounce;
        `);
    };
    material.customProgramCacheKey = () => `tower-bounce-${key}`;
    material.needsUpdate = true;
  }
}
