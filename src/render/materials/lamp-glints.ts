// Lamp reflections on a wet floor, worked out instead of rendered. A lantern or a tube is too small and too many to be a
// real light, and a screen-space reflection loses it the moment it leaves the frame. Each one is handed to the floor as
// a glowing line instead: the point of the line nearest the mirror ray (Karis, "Real Shading in Unreal Engine 4", 2013)
// is lit through the usual GGX lobe, so the streak stretches toward you by itself. One material, no pass, no draw.
import * as THREE from 'three';

export interface Glint { a: THREE.Vector3; b: THREE.Vector3; color: THREE.Color; power: number; /** How bright it is now, 0..1, if that changes. */ level?: { value: number } }
export interface GlintOptions {
  /** How much of the floor is under a film of water, 0..1, and how rough that film is. */
  wet?: number; rough?: number;
  /** Lamps above this height don't reach floors below it, nor the other way: a slab lies between. */
  split?: number;
  /** GLSL, 0..1: where the surface can't hold a film (the holes of a grating). */
  mask?: string;
  /** The levels' shared environment has teal panels in it, and a smooth floor mirrors them. This takes its brightness only, in this
   * colour. */
  sky?: number;
  /** Brightness of every lamp that has no level of its own. */
  level?: { value: number };
  /** 0..1: how evenly the film lies. 1 is polished resin, not water left standing. */
  even?: number;
  /** A wall at this x: lamps on one side of it don't show in the floor on the other. */
  wall?: number;
  /** At most this many lamps, the strongest first. */
  max?: number;
  /** Fade out at this distance from a fixture, in metres. */
  reach?: number;
}


export function reflectLamps(material: THREE.MeshStandardMaterial, lamps: Glint[], { wet = 0.6, rough = 0.2, split = -1e4, mask = '1.0', max = 40, sky, level: lit, even = 0, wall, reach = 24 }: GlintOptions = {}) {
  const list = [...lamps].sort((p, q) => q.power - p.power).slice(0, max), n = list.length;
  // Three rows a lamp: one end, the way to the other, its colour. A lamp with a `level` is read again for every frame.
  const data = list.flatMap(({ a, b, color, power, level = lit }) => {
    const glow = new THREE.Vector4(color.r * power, color.g * power, color.b * power, 0);
    if (level) glow.toArray = ((to: number[] = [], at = 0) => { to[at] = glow.x * level.value; to[at + 1] = glow.y * level.value; to[at + 2] = glow.z * level.value; to[at + 3] = 0; return to; }) as typeof glow.toArray;
    return [new THREE.Vector4(a.x, a.y, a.z, 0), new THREE.Vector4(b.x - a.x, b.y - a.y, b.z - a.z, 0), glow];
  });
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uGlint = { value: data.length ? data : [new THREE.Vector4()] };
    shader.uniforms.uGlintSky = { value: new THREE.Color(sky ?? 0) };
    shader.uniforms.uGlintWet = { value: new THREE.Vector3(wet, rough, split) };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlintW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGlintW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vGlintW;
        uniform vec4 uGlint[${Math.max(1, data.length)}];
        uniform vec3 uGlintWet, uGlintSky;
        float glintFilm = 0.0;
        float glintHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float glintNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(glintHash(i), glintHash(i + vec2(1.0, 0.0)), f.x), mix(glintHash(i + vec2(0.0, 1.0)), glintHash(i + 1.0), f.x), f.y);
        }`)
      .replace('#include <lights_physical_fragment>', `
        vec3 glintUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        {
          float flatness = smoothstep(0.82, 0.97, dot(normal, glintUp));
          float lie = glintNoise(vGlintW.xz * 0.55) * 0.6 + glintNoise(vGlintW.xz * 1.9 + 7.0) * 0.4;
          glintFilm = flatness * uGlintWet.x * mix(0.45 + 0.55 * smoothstep(0.32, 0.62, lie), 1.0, ${even.toFixed(2)}) * clamp(${mask}, 0.0, 1.0);
          diffuseColor.rgb *= 1.0 - 0.6 * glintFilm;
          roughnessFactor = mix(roughnessFactor, uGlintWet.y, glintFilm);
          normal = normalize(mix(normal, glintUp, glintFilm * 0.6));
        }
        #include <lights_physical_fragment>`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        ${sky === undefined ? '' : 'radiance = dot(radiance, vec3(0.2126, 0.7152, 0.0722)) * uGlintSky;'}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if ${n} > 0
        if (glintFilm > 0.02) {
          vec3 N = inverseTransformDirection(normal, viewMatrix), V = normalize(cameraPosition - vGlintW), R = reflect(-V, N);
          float a2 = max(0.0025, roughnessFactor * roughnessFactor); a2 *= a2;
          float nv = max(0.05, dot(N, V)), sheen = 0.03 + 0.97 * pow(1.0 - nv, 5.0);
          bool low = vGlintW.y < uGlintWet.z;
          vec3 sum = vec3(0.0);
          for (int i = 0; i < ${n}; i++) {
            vec3 A = uGlint[i * 3].xyz, D = uGlint[i * 3 + 1].xyz;
            if ((A.y < uGlintWet.z) != low || A.y < vGlintW.y - 0.05) continue;${wall === undefined ? '' : `\n            if ((A.x < ${wall.toFixed(2)}) != (vGlintW.x < ${wall.toFixed(2)})) continue;`}
            vec3 L = A - vGlintW;
            float far = dot(L, L);
            if (far > ${(reach * reach).toFixed(1)}) continue;
            float rd = dot(R, D), dd = dot(D, D);
            L += D * clamp((dot(R, L) * rd - dot(L, D)) / max(1e-4, dd - rd * rd), 0.0, 1.0);
            float d2 = dot(L, L), nl = dot(N, L) * inversesqrt(d2);
            if (nl <= 0.0) continue;
            vec3 H = normalize(V + L * inversesqrt(d2));
            float nh = dot(N, H), q = nh * nh * (a2 - 1.0) + 1.0;
            float fade = 1.0 - far / ${(reach * reach).toFixed(1)};
            sum += uGlint[i * 3 + 2].rgb * (a2 / (3.14159 * q * q)) * nl / (4.0 * mix(nv, 1.0, 0.3) * max(nl, 0.1)) * fade * fade / (0.4 + d2);
          }
          reflectedLight.directSpecular += 2.6 * sum * sheen * glintFilm;
        }
        #endif`);
  };
  material.customProgramCacheKey = () => `${key} glints ${reach} ${n} ${mask} ${sky !== undefined} ${even} ${wall}`;
  return material;
}
