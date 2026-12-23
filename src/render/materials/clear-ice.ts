// Clear ice you can see through: a dark body, a bright rim, cracks inside, white only where it froze on. For icicles and
// poured lumps that hang against something. It draws once, writes depth and needs no copy of the frame (`refracts` does).
// The mesh's `color.r` says how white it is: 1 at the root, 0 where it is clear.
import * as THREE from 'three';
import { iceDetail, rimeDetail } from './ice-detail';

export function clearIce(name: string, { body = 0.3, cracks = 1 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.09, metalness: 0, ior: 1.31, specularIntensity: 1,
    clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2, transparent: true, depthWrite: true });
  m.name = name;
  m.forceSinglePass = true;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uIceIn: { value: iceDetail() }, uIceRime: { value: rimeDetail() } });
    // Measured from the piece's own root, in metres, so the pattern falls with it.
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceAt;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vIceAt = transformed;
        #ifdef USE_INSTANCING
          vIceAt = mat3(instanceMatrix) * transformed + instanceMatrix[3].xyz * vec3(0.37, 0.0, 0.61);
        #endif`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceAt; uniform sampler2D uIceIn, uIceRime;')
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 iceEye = normalize(vViewPosition);
        float iceRim = pow(1.0 - clamp(abs(dot(normal, iceEye)), 0.0, 1.0), 2.0);
        vec2 iceUv = vec2(vIceAt.x + vIceAt.z, vIceAt.y);
        vec4 iceA = texture2D(uIceIn, iceUv * 1.3 - normal.xy * 0.05), iceB = texture2D(uIceIn, iceUv * 0.7 + 0.31 - normal.xy * 0.16), iceR = texture2D(uIceRime, iceUv * 2.3);
        float iceCracks = ((1.0 - smoothstep(0.0, 0.09, iceA.r)) * 0.7 + (1.0 - smoothstep(0.0, 0.14, iceB.r)) * 0.4 + iceB.b * 0.3) * ${cracks.toFixed(2)};
        float iceMilk = smoothstep(0.25, 0.85, vColor.r * 1.15 + (iceR.b - 0.5) * 0.7 * step(0.02, vColor.r));
        float iceWhite = clamp(iceMilk + iceCracks * 0.45 + iceRim * 0.55, 0.0, 1.0);
        diffuseColor.rgb = mix(vec3(0.16, 0.27, 0.34), vec3(0.86, 0.93, 0.98), iceWhite);
        diffuseColor.a = clamp(${body.toFixed(2)} + iceWhite * 0.75, 0.0, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.7, iceMilk);
        normal = normalize(normal + vec3(iceR.rg - 0.5, 0.0) * (0.12 + 0.7 * iceMilk));`)
      // A highlight sits on the surface: it covers what is behind, however clear the ice.
      .replace('#include <opaque_fragment>', `diffuseColor.a = min(1.0, diffuseColor.a + dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.5)));
        // Light carried down inside from wherever the piece is lit.
        outgoingLight += vec3(0.10, 0.19, 0.24) * (0.35 + 0.65 * iceRim) * (1.0 - iceMilk);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `clear-ice-${body}-${cracks}`;
  return m;
}
