// Welded mesh you can see through: the wires are worked out per pixel, so they stay crisp at your nose and settle into an
// even veil where they are finer than a pixel, with no moire and one transparent quad. Its uv is in metres.
import * as THREE from 'three';

export const GUARD = 'mesh-guard';
/** Metres between wires, and half a wire's thickness. */
const PITCH = 0.1, WIRE = 0.0042;

export function guardMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x76828f, roughness: 0.5, metalness: 0.25, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, envMapIntensity: 0.6 });
  m.name = GUARD;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWire;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWire = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vWire;
      float guardHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float guardNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(guardHash(i), guardHash(i + vec2(1.0, 0.0)), f.x), mix(guardHash(i + vec2(0.0, 1.0)), guardHash(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `
        // Hoar grows out from the wires where the air is stillest: high up, along the foot, and in drifts between.
        float hoar = smoothstep(0.55, 1.05, guardNoise(vWire * 0.7) * 0.5 + guardNoise(vWire * 3.1) * 0.35 + 0.35 * smoothstep(5.5, 9.6, vWire.y) + 0.25 * smoothstep(1.4, 0.45, vWire.y));
        vec2 at = abs(fract(vWire / ${PITCH.toFixed(4)}) - 0.5) * ${PITCH.toFixed(4)}, px = max(fwidth(vWire), vec2(1e-5));
        float thick = ${WIRE.toFixed(4)} * (1.0 + 1.1 * hoar);
        // How much of this pixel each family of wires covers: a box as wide as the pixel laid over a line.
        vec2 on = clamp((thick - (${(PITCH / 2).toFixed(4)} - at)) / px + 0.5, 0.0, 1.0) * min(vec2(1.0), 2.0 * thick / px);
        vec2 even = vec2(2.0 * thick / ${PITCH.toFixed(4)});
        vec2 wires = mix(on, even, smoothstep(0.3, 0.8, px / ${PITCH.toFixed(4)}));
        float cover = 1.0 - (1.0 - wires.x) * (1.0 - wires.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.88, 0.94), 0.1 + 0.6 * hoar);
        diffuseColor.a = clamp(cover * 0.9 + hoar * 0.02, 0.0, 0.97);`);
  };
  m.customProgramCacheKey = () => GUARD;
  return m;
}
