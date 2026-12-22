// Wedge-wire screen: a wall of fine horizontal wires with light coming through the slots. Drawn on a plain cylinder, so it
// costs nothing in triangles and never shimmers. Near, you see each wire, the rods behind and the slots close as you look
// along them; far off the shader averages all that to the same brightness instead of aliasing.
import * as THREE from 'three';
import { rippleDetail } from './ice-detail';
import { wetClock } from './wet-steel';

export interface WedgeScreenOptions {
  /** The cylinder's axis and radius. */
  x: number; z: number; r: number;
  /** Heights the light is strongest and gone, and its colour. */
  bright: number; dark: number; color?: THREE.ColorRepresentation; strength?: number;
  /** Metres between wires, and how much of that is open. */
  pitch?: number; open?: number;
}
export function wedgeScreen({ x, z, r, bright, dark, color = 0xffa04a, strength = 3, pitch = 0.0125, open = 0.44 }: WedgeScreenOptions) {
  const m = new THREE.MeshStandardMaterial({ color: 0x6b6f70, roughness: 0.34, metalness: 0.62, envMapIntensity: 0.8, name: 'wedge-screen' });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uScrAt: { value: new THREE.Vector4(x, z, r, strength) }, uScrBand: { value: new THREE.Vector4(bright, dark, pitch, open) }, uScrColor: { value: new THREE.Color(color) },
      uScrNoise: { value: rippleDetail() }, uScrTime: wetClock,
    });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vScrW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvScrW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vScrW; uniform vec4 uScrAt, uScrBand; uniform vec3 uScrColor; uniform sampler2D uScrNoise; uniform float uScrTime;
        float scrOpen = 0.0; vec3 scrLight = vec3(0.0);
        // Share of a pixel \`w\` wide that falls on the open part \`e\` of a repeating slot.
        float slots(float x, float e, float w) { w = max(w, 1e-3); vec2 q = vec2(x + w * 0.5, x - w * 0.5), i = floor(q) * e + min(fract(q), vec2(e)); return (i.x - i.y) / w; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 scrFrom = vScrW.xz - uScrAt.xy; vec3 scrR = normalize(vec3(scrFrom.x, 0.0, scrFrom.y)), scrT = vec3(-scrR.z, 0.0, scrR.x), scrV = normalize(cameraPosition - vScrW);
        float scrN = max(dot(scrV, scrR), 0.06), scrU = atan(scrFrom.y, scrFrom.x) * uScrAt.z; vec2 scrLean = vec2(dot(scrV, scrT), scrV.y) / scrN;
        float scrPx = max(length(fwidth(vScrW)), 1e-5), scrPitch = uScrBand.z;
        // Each wire is a wedge, wide at the face, so looking up or down closes the slots from behind.
        float shut = max(0.0, abs(scrLean.y) * 0.011 / scrPitch - 0.18), gap = max(0.0, uScrBand.w - shut);
        scrOpen = slots(vScrW.y / scrPitch, gap, scrPx / scrPitch);
        float rods = 1.0 - slots((scrU - scrLean.x * 0.016) / 0.052, 0.13, scrPx / 0.052);
        // The light stands well back inside the pipe, broken by water still running down the stack.
        vec2 deep = vec2(scrU - scrLean.x * 0.55, vScrW.y - scrLean.y * 0.55);
        float fall = texture2D(uScrNoise, vec2(deep.x / 0.9, deep.y * 0.11 + uScrTime * 0.19)).a, patchy = texture2D(uScrNoise, deep / 3.7 + 0.2).a;
        float lit = 1.0 - smoothstep(uScrBand.x, uScrBand.y, vScrW.y + 0.35 * (patchy - 0.5) - scrLean.y * 0.12);
        scrLight = uScrColor * uScrAt.w * (0.05 + lit * lit) * (0.35 + 1.1 * smoothstep(0.25, 0.75, fall)) * (0.7 + 0.6 * patchy) * scrOpen * rods;
        diffuseColor.rgb *= (1.0 - scrOpen * 0.93) * (0.75 + 0.5 * patchy);
        roughnessFactor = mix(0.24, 0.5, patchy);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float wireAt = clamp((fract(vScrW.y / scrPitch) - uScrBand.w) / (1.0 - uScrBand.w), 0.0, 1.0) * 2.0 - 1.0;
        normal = normalize(normal + (viewMatrix * vec4(0.0, wireAt * wireAt * wireAt * 0.9 * (1.0 - smoothstep(0.25, 0.8, scrPx / scrPitch)), 0.0, 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += scrLight;');
  };
  m.customProgramCacheKey = () => 'wedge-screen';
  return m;
}
