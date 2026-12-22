// World-space macro variation for level surfaces. A tiling 2 m texture repeated across a 40 m hall reads as wallpaper;
// this layers large-scale, non-repeating variation on top of every level material, driven by world position:
//  - tonal blotches (paint fade, discolouration) on everything
//  - grime streaks running down walls, heavier toward the floor
//  - on floors: worn traffic paths, dirt in low-traffic areas, and wet patches (dark, mirror-smooth puddles that
//    catch the lights)
import * as THREE from 'three';
import { fbm } from './noise';

let tex: THREE.DataTexture | null = null;
export function macroNoise() {
  if (tex) return tex;
  const n = 256, a = fbm(n, 4, 4, 5, 9101), b = fbm(n, 8, 8, 4, 9102), c = fbm(n, 3, 24, 4, 9103), d = fbm(n, 6, 6, 4, 9104);
  const px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { px[i * 4] = a[i] * 255; px[i * 4 + 1] = b[i] * 255; px[i * 4 + 2] = c[i] * 255; px[i * 4 + 3] = d[i] * 255; }
  tex = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

export interface MacroOpts { tone?: number; grime?: number; wet?: number; wear?: number }

export function applyMacro(m: THREE.MeshStandardMaterial, o: MacroOpts = {}) {
  const u = { macroTex: { value: macroNoise() }, macroK: { value: new THREE.Vector4(o.tone ?? 0.3, o.grime ?? 0.35, o.wet ?? 0.6, o.wear ?? 0.25) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMacroW; varying vec3 vMacroN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMacroW = (modelMatrix * vec4(transformed, 1.0)).xyz; vMacroN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D macroTex; uniform vec4 macroK; varying vec3 vMacroW; varying vec3 vMacroN; float macroWet = 0.0; float macroWorn = 0.0;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 w = vMacroW; float up = vMacroN.y;
          vec2 pl = abs(up) > 0.6 ? w.xz : vec2(w.x + w.z, w.y);
          vec4 A = texture2D(macroTex, pl * 0.021 + 0.37);
          vec4 B = texture2D(macroTex, pl * 0.071 + 0.11);
          float tone = A.r * 0.65 + B.g * 0.35;
          diffuseColor.rgb *= 1.0 + (tone - 0.5) * 1.6 * macroK.x;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, 1.0, 0.92), smoothstep(0.55, 0.75, A.a) * macroK.x); // yellowed patches
          if (abs(up) < 0.6) {
            float streak = texture2D(macroTex, vec2((w.x + w.z) * 0.37, w.y * 0.028)).b;
            float s = smoothstep(0.52, 0.8, streak) * (0.6 + 0.4 * B.a);
            diffuseColor.rgb *= 1.0 - s * macroK.y;
          } else if (up > 0.6) {
            float wet = smoothstep(0.66, 0.72, A.g * 0.6 + B.r * 0.4) ;
            macroWet = wet * macroK.z;
            macroWorn = smoothstep(0.55, 0.75, B.b) * macroK.w;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55, macroWet);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.7 + 0.04, smoothstep(0.6, 0.8, A.b) * macroK.y);
          }
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.06, macroWet * 0.9);
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.7, macroWorn);`);
  };
  m.customProgramCacheKey = () => 'macro';
}
