import { floorPlan, type FloorOptions } from '../kit/floor';
import type { LevelBuilder } from '../../game/level';

// One plate finish across the plant. Only the casting wheel wears concentric paths.
export function steelDeck(b: LevelBuilder, options: Omit<FloorOptions, 'base' | 'colors'>, wheel = false) {
  return floorPlan(b, {
    ...options,
    base: 'slate',
    under: wheel ? undefined : 'slate',
    colors: { slate: 0x3a3a3b },
    wet: { reach: wheel ? 80 : 42, film: 0.72, rough: 0.235, sky: 0x696a6c, even: 0.19, ...options.wet },
    finish(m) {
      options.finish?.(m);
      // Stretch the slate's 2 by 4/3 metre plates to three metres, including their derivatives.
      const prepare = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = function (shader, renderer) {
        prepare.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          'vec3 cell = vec3(deckUV, layer);',
          `
          ${wheel ? '' : 'if (!plan) layer = uDeckUnder;'}
          vec2 scalePlate = vec2(2.0/3.0,4.0/9.0);
          deckUV *= scalePlate; deckUVdx *= scalePlate; deckUVdy *= scalePlate;
          vec3 cell = vec3(deckUV, layer);`,
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_physical_fragment>',
          `
          {
            vec2 pos = vGlintW.xz;
            vec2 q = deckUV * vec2(2.0,3.0);
            vec2 edge = min(fract(q),1.0-fract(q))*3.0;
            vec2 aa = max(fwidth(q)*1.5,vec2(0.001));
            vec2 joint = 1.0-smoothstep(vec2(0.012)-aa,vec2(0.012)+aa,edge);
            float seam = max(joint.x*min(1.0,0.023/aa.x),joint.y*min(1.0,0.023/aa.y));
            float d = length(edge-0.115);
            float da = clamp(fwidth(d)*0.5,0.002,0.09);
            float recess = 1.0-smoothstep(0.052-da,0.052+da,d);
            float head = 1.0-smoothstep(0.031-da,0.031+da,d);
            float lot = glintHash(floor(q));
            vec2 axis = lot>0.5 ? pos.yx : pos;
            float brush = glintNoise(axis*vec2(6.5,72.0)+lot*29.0);
            float fleck = glintNoise(pos*17.0);
            float spill = smoothstep(0.49,0.68,glintNoise(pos*0.83)+0.14*(fleck-0.5));
            ${wheel ? `float r = length(pos+vec2(52.0,30.0));
            float track = min(abs(r-16.8),min(abs(r-18.25),abs(r-21.9)));
            float polished = 1.0-smoothstep(0.055,0.23,track);` : 'float polished = 0.0;'}
            vec2 crossAxis = mat2(0.8,0.6,-0.6,0.8)*axis;
            float scratch = smoothstep(0.8,0.94,glintNoise(crossAxis*vec2(4.0,135.0)));
            float scuff = (0.42*(brush-0.5)+scratch*0.67)*(1.0-smoothstep(0.02,0.11,length(fwidth(pos))))+(fleck-0.5)*0.65;
            diffuseColor.rgb *= (0.72+lot*0.15+scuff*0.2+0.22*polished)*(1.0-seam*0.9)*(1.0-0.86*recess);
            diffuseColor.rgb += vec3(0.13*head);
            roughnessFactor = clamp(roughnessFactor+0.23*scuff+0.11*spill-0.065*polished+0.24*seam,0.11,0.82);
          }
          #include <lights_physical_fragment>`,
        );
        // Neutral oxide on the flats. Let bright lamp reflections keep their colour.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float plateLuma = dot(outgoingLight, vec3(0.2126,0.7152,0.0722));
           outgoingLight = mix(vec3(1.043,0.992,0.953)*plateLuma, outgoingLight, 0.18 + 0.82*smoothstep(0.32,1.5,plateLuma));
           // A flood mirrored head-on is a white hole in the floor. Past this knee it only grows by a quarter.
           outgoingLight *= plateLuma > 0.8 ? (0.8 + (plateLuma - 0.8) * 0.25) / plateLuma : 1.0;
           #include <opaque_fragment>`,
        );
      };
      m.customProgramCacheKey = () => key + (wheel ? ' casting plates, knee' : ' shop plates, knee');
    },
  });
}
