// Light that has already been round the room once. A small box of samples over a whole room says how much of it there is
// at each point, and where most of it comes from; any lit material can add it. It costs one 3D texture read, so a room
// can have as many soft lamps as it likes, and walls a pooled lamp can't reach still stand bright behind what is in front.
import * as THREE from 'three';
import { chore } from '../painters';

/** Irradiance (the unit a point lamp's candelas over metres squared gives), and the way to its source; its length says how one-sided it is, 0..1. */
export interface BounceSample { light: number; from: readonly [number, number, number] }
export interface BounceField {
  uniforms: Record<string, THREE.IUniform>;
  /** Declares `vec3 bounceAt(vec3 world, vec3 normal)`. */
  glsl: string;
  /** Add it to a lit material, after whatever the material already does to its shader. `share` is GLSL: how much of it each pixel takes. */
  apply<M extends THREE.Material>(m: M, share?: string): M;
}

const VIEW_TO_WORLD = '(-vViewPosition) * mat3(viewMatrix) + cameraPosition';

export function bounceVolume({ min, max, cell, color, strength, sample, as = 'bounce' }: {
  min: readonly [number, number, number]; max: readonly [number, number, number]; cell: number; color: THREE.ColorRepresentation;
  /** 0..1, read every frame: a script can dim the room. */
  strength: { value: number };
  sample(x: number, y: number, z: number): BounceSample;
  /** Its name in the shader, when one material takes two: light for the pale things and light for the dark ones, say. */
  as?: string;
}): BounceField {
  const size = [0, 1, 2].map((i) => max[i]! - min[i]!) as [number, number, number], n = size.map((s) => Math.max(2, Math.round(s / cell))) as [number, number, number];
  const data = new Uint8Array(n[0] * n[1] * n[2] * 4), map = new THREE.Data3DTexture(data, ...n), shade = new THREE.Color(color);
  chore(() => {
    const all: BounceSample[] = [];
    let most = 1e-4;
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
      const s = sample(min[0] + (i + 0.5) / n[0] * size[0], min[1] + (j + 0.5) / n[1] * size[1], min[2] + (k + 0.5) / n[2] * size[2]);
      most = Math.max(most, s.light); all.push(s);
    }
    all.forEach(({ light, from }, i) => data.set([Math.sqrt(Math.max(0, light) / most) * 255, ...from.map((c) => 127.5 + 127.5 * c)], i * 4));
    shade.multiplyScalar(most); map.needsUpdate = true;
  });
  map.format = THREE.RGBAFormat; map.type = THREE.UnsignedByteType; map.minFilter = map.magFilter = THREE.LinearFilter; map.unpackAlignment = 1; map.name = 'Bounce volume';
  const own = (text: string) => as === 'bounce' ? text : text.replaceAll('bounce', as);
  const uniforms = Object.fromEntries(Object.entries({
    bounceMap: { value: map }, bounceMin: { value: new THREE.Vector3(...min) }, bounceSize: { value: new THREE.Vector3(...size) },
    bounceColor: { value: shade }, bounceStrength: strength,
  }).map(([k, v]) => [own(k), v]));
  const glsl = own(/* glsl */ `
    uniform mediump sampler3D bounceMap; uniform vec3 bounceMin, bounceSize, bounceColor; uniform float bounceStrength;
    vec3 bounceAt(vec3 world, vec3 n) {
      vec3 at = (world - bounceMin) / bounceSize;
      if (any(lessThan(at, vec3(0.0))) || any(greaterThan(at, vec3(1.0)))) return vec3(0.0);
      vec4 s = texture(bounceMap, at); vec3 from = s.gba * 2.0 - 1.0; float one = min(1.0, length(from));
      return bounceColor * (s.r * s.r * bounceStrength * mix(0.45, max(0.0, dot(n, from / max(one, 0.01)) * 0.7 + 0.3), one));
    }`);
  return {
    uniforms, glsl,
    apply(m, share = '1.0') {
      const before = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
      m.onBeforeCompile = (shader, renderer) => {
        before(shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${glsl}`)
          .replace('#include <lights_fragment_end>', `irradiance += ${as}At(${VIEW_TO_WORLD}, inverseTransformDirection(normal, viewMatrix)) * (${share});\n#include <lights_fragment_end>`);
        if (!shader.fragmentShader.includes(`irradiance += ${as}At`)) throw new Error('Bounce volume: this material has no lights to add to');
      };
      m.customProgramCacheKey = () => `${key()}|${as}`;
      return m;
    },
  };
}
export { VIEW_TO_WORLD as BOUNCE_WORLD };
