import type { BloomEffect } from 'postprocessing';

const READ = 'vec4 texel=texture2D(inputBuffer,vUv);';
/** Bloom blurs the picture over the whole screen, so a single pixel that isn't a number (NaN, or infinite) blacks all of it
 *  out. Leave such a pixel out of the blur and it stays one black dot. The cause still wants fixing where it is drawn:
 *  `scripts/playtests/bad-pixels.js` finds it. The bits are tested because Metal may optimize `isnan` away. */
export function guardBloom({ luminanceMaterial: m }: BloomEffect) {
  if (!m.fragmentShader.includes(READ)) throw new Error('Bloom guard: postprocessing changed its luminance shader');
  m.fragmentShader = m.fragmentShader.replace(READ, `${READ}
    if (any(equal(floatBitsToUint(texel.rgb) & 0x7f800000u, uvec3(0x7f800000u)))) texel = vec4(0.0);`);
}
