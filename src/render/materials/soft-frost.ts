// Frost lying loose on a floor: thick against the wall, then crumbs, then nothing. Drawn over the floor and dissolved by
// the rime photograph's own height, so it has no outline. Vertex colour red is how much lies there.
import * as THREE from 'three';
import { rimeDetail } from './ice-detail';

/** `decal`: it lies on what is under it, and is meant to share its plane. */
export const SOFT_FROST = 'decal-soft-frost';
export function softFrostMaterial() {
  const m = new THREE.MeshStandardMaterial({ name: SOFT_FROST, color: 0xffffff, roughness: 0.88, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRime = { value: rimeDetail() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying float vLies; varying vec3 vLieW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLies = color.r; vLieW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRime; varying float vLies; varying vec3 vLieW; vec2 lieSlope = vec2(0.0);')
      .replace('#include <map_fragment>', `
        vec2 q = vLieW.xz + vLieW.y * 0.6;
        vec4 big = texture2D(uRime, q * 0.31), mid = texture2D(uRime, q * 1.05 + 0.3), fine = texture2D(uRime, q * 3.6 + 0.7);
        float lies = vLies * 1.45 - 0.42 + (big.b - 0.5) * 0.95 + (mid.b - 0.5) * 0.62;
        // Solid where it is deep; at its edge only the high crumbs and single feathers are left.
        float crumbs = smoothstep(0.42, 0.78, fine.b * 0.62 + mid.a * 0.5);
        float cover = max(smoothstep(0.12, 0.62, lies), smoothstep(-0.3, 0.28, lies) * crumbs * 0.72) * smoothstep(0.0, 0.07, vLies);
        if (cover < 0.01) discard;
        lieSlope = (mid.rg - 0.5) * 1.1 + (fine.rg - 0.5) * 0.7;
        diffuseColor.rgb = vec3(0.50, 0.565, 0.58) * (0.62 + 0.42 * mid.b + 0.26 * fine.b);
        diffuseColor.a = cover * 0.95;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(lieSlope.x, 0.0, lieSlope.y, 0.0)).xyz);');
  };
  m.customProgramCacheKey = () => SOFT_FROST;
  return m;
}
