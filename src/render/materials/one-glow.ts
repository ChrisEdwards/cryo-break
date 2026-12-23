// Every steady strip and lens of a level in one material: what `emi_<colour>_<strength>` looks like, with colour times
// strength on the vertices (LevelBuilder.gatherGlows).
import * as THREE from 'three';

export const ONE_GLOW = 'emi_all';

export function glowMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, roughness: 0.4, vertexColors: true });
  m.name = ONE_GLOW;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;');
  };
  m.customProgramCacheKey = () => ONE_GLOW;
  return m;
}
