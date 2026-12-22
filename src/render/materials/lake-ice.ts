// Thick, slightly clear ice: a frozen pool you can stand on, look down into, look up through and break.
//
// What makes it read as deep rather than painted:
//   - the room behind it is really there, bent, blurred and tinted by the metres of ice in front of it (scene-snapshot.ts);
//   - cracks hang down into it as sheets, with cloud and strings of bubbles at their own depths, all sliding past each
//     other as the eye moves;
//   - lamps on the far side light it up from within, and whatever is frozen into it blocks that glow.
import * as THREE from 'three';
import { iceDetail, icePhoto, rimeDetail, rippleDetail } from './ice-detail';
import { capGloss, reflectionSteps, snapshotGLSL, snapshotUniforms, surfaceQuality } from '../scene-snapshot';

export interface LakeIceOptions {
  /** Light absorbed per metre. The default is bottle green. */
  absorb?: THREE.Vector3Like;
  /** What the ice itself looks like where it is clear, and where it is cloudy. Linear colour. */
  deep?: THREE.ColorRepresentation; pale?: THREE.ColorRepresentation;
  /** 0 clear, 1 cloudy throughout */
  milk?: number;
  /** Strength of the light that lamps behind it put into it. */
  glow?: number;
  /** Light that comes down through it whatever the lamps do: what makes it a glowing ceiling from below. */
  below?: THREE.ColorRepresentation;
  /** What is frozen into it, seen from below as dark shapes: middle, half size and turn. At most 24. */
  shadows?: { x: number; z: number; w: number; d: number; yaw: number }[];
}
const SHADOWS = 24;

/** Lamps on the far side of a sheet, without shadows: call after the normal lighting. World-independent (view space). */
export const backLightGLSL = /* glsl */ `
vec3 backIrradiance(vec3 position, vec3 normalView, float wrap) {
  vec3 sum = vec3(0.0);
  IncidentLight l;
  #if NUM_POINT_LIGHTS > 0
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
      getPointLightInfo(pointLights[i], position, l);
      sum += l.color * max(0.0, (dot(-normalView, l.direction) + wrap) / (1.0 + wrap));
    }
  #endif
  #if NUM_SPOT_LIGHTS > 0
    for (int i = 0; i < NUM_SPOT_LIGHTS; i++) {
      getSpotLightInfo(spotLights[i], position, l);
      sum += l.color * max(0.0, (dot(-normalView, l.direction) + wrap) / (1.0 + wrap));
    }
  #endif
  return sum;
}
`;

const HASH = /* glsl */ `
vec2 iceHash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float iceDither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

export function lakeIce(options: LakeIceOptions = {}) {
  const { absorb = { x: 3.4, y: 0.95, z: 1.7 }, deep = 0x0b2a20, pale = 0x3c806a, milk = 0.5, glow = 1, below = 0x000000, shadows = [] } = options;
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0, transparent: true, depthWrite: true });
  material.defines = { ...material.defines, REFLECT_STEPS: reflectionSteps(), SNAPSHOT: surfaceQuality() === 'low' ? 0 : 1 };
  const own = {
    uAbsorb: { value: new THREE.Vector3(absorb.x, absorb.y, absorb.z) }, uDeep: { value: new THREE.Color(deep) },
    uPale: { value: new THREE.Color(pale) }, uMilk: { value: milk }, uGlow: { value: glow }, uBelow: { value: new THREE.Color(below) }, uShadowCount: { value: Math.min(SHADOWS, shadows.length) },
    uShadowAt: { value: Array.from({ length: SHADOWS }, (_, i) => new THREE.Vector4(shadows[i]?.x ?? 0, shadows[i]?.z ?? 0, shadows[i]?.w ?? 0, shadows[i]?.d ?? 0)) },
    uShadowTurn: { value: Array.from({ length: SHADOWS }, (_, i) => new THREE.Vector2(Math.cos(shadows[i]?.yaw ?? 0), Math.sin(shadows[i]?.yaw ?? 0))) },
  };
  material.userData.uniforms = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, snapshotUniforms, own, {
      uIce: { value: iceDetail() }, uIcePhoto: { value: icePhoto() }, uRime: { value: rimeDetail() }, uRipple: { value: rippleDetail() },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aIce; // frost creeping in from an edge, metres of ice, how badly it is stressed, 1 on a broken face
        attribute vec3 aRest; // where this piece was before it broke, so its pattern goes with it
        varying vec4 vIce; varying vec3 vRest, vIceW, vIceN;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vIce = aIce; vRest = aRest;
        vec4 icePlaced = vec4(transformed, 1.0); vec3 iceTurned = objectNormal;
        #ifdef USE_INSTANCING
          icePlaced = instanceMatrix * icePlaced; iceTurned = mat3(instanceMatrix) * iceTurned; vRest += instanceMatrix[3].xyz;
        #endif
        vIceW = (modelMatrix * icePlaced).xyz;
        vIceN = mat3(modelMatrix) * iceTurned;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        varying vec4 vIce; varying vec3 vRest, vIceW, vIceN;
        uniform sampler2D uIce, uIcePhoto, uRime, uRipple;
        uniform vec3 uAbsorb, uDeep, uPale; uniform float uMilk, uGlow; uniform vec3 uBelow; uniform int uShadowCount; uniform vec4 uShadowAt[24]; uniform vec2 uShadowTurn[24];
        ${snapshotGLSL}${HASH}${backLightGLSL}
        /** How much of the light from above is blocked by what is frozen in here: ragged, because roots grew out of it. */
        float frozenShade(vec2 p, vec2 rag) {
          float shade = 0.0;
          for (int i = 0; i < 24; i++) {
            if (i >= uShadowCount) break;
            vec2 q = p - uShadowAt[i].xy, t = uShadowTurn[i], far = uShadowAt[i].zw;
            if (dot(q, q) > dot(far, far) + 1.6) continue;
            q = abs(vec2(q.x * t.x - q.y * t.y, q.x * t.y + q.y * t.x) + rag) - far;
            shade = max(shade, 1.0 - smoothstep(-0.10, 0.16, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)));
          }
          return shade;
        }
        /** Discs of trapped gas, stacked where they rose. */
        float bubbleStrings(vec2 p, vec2 travel, float depth, float cell, float chance, float size, float px) {
          float sum = 0.0;
          for (int j = 0; j < 6; j++) {
            float z = depth * (0.06 + 0.15 * float(j));
            vec2 q = p + travel * z, id = floor(q / cell), h = iceHash(id);
            if (h.x > chance) continue;
            vec2 k = iceHash(id + 17.3 * float(j + 1));
            if (k.y > 0.82) continue;
            vec2 c = (id + 0.5 + (h.yx - 0.5) * vec2(0.55, 0.5) + (k - 0.5) * 0.05) * cell;
            float r = size * mix(0.28, 1.0, k.x * k.x), d = length((q - c) * vec2(1.0, 0.86 + 0.3 * h.y)), aa = max(px, 0.0012);
            float disc = 1.0 - smoothstep(r - aa, r + aa, d);
            sum += disc * (0.32 + 0.68 * smoothstep(r * 0.45, r * 0.95, d)) * exp(-z * 1.5) * (1.0 - smoothstep(r * 0.6, r * 2.2, aa));
          }
          return sum;
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 iceN = normalize(vIceN), iceV = normalize(cameraPosition - vIceW);
        float iceRim = vIce.w, iceDepth = max(0.02, vIce.y);
        vec3 iceR = refract(-iceV, iceN, 1.0 / 1.31);
        vec3 iceU = abs(iceN.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(iceN.z, 0.0, -iceN.x));
        vec3 iceT = abs(iceN.y) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
        vec2 iceP = abs(iceN.y) > 0.5 ? vRest.xz : vec2(dot(vRest, iceU), vRest.y);
        float iceDown = max(0.3, -dot(iceR, iceN));
        vec2 iceTravel = vec2(dot(iceR, iceU), dot(iceR, iceT)) / iceDown;
        float icePx = max(length(dFdx(iceP)), length(dFdy(iceP)));
        float iceNear = 1.0 - smoothstep(0.006, 0.03, icePx);

        vec4 iceA = texture2D(uIce, iceP / 6.7), iceB = texture2D(uIce, iceP.yx * vec2(1.0, -1.0) / 2.3 + 0.37);
        vec4 iceM = texture2D(uIce, iceP / 21.0 + 0.21), iceF = texture2D(uIce, iceP / 0.83 + 0.11);
        float photo0 = smoothstep(0.24, 0.95, texture2D(uIcePhoto, iceP / 4.3).r), photo1 = smoothstep(0.2, 1.0, texture2D(uIcePhoto, (iceP + iceTravel * iceDepth * 0.42).yx / 6.1 + 0.43).r);
        // Fissures that reach the surface: a few long ones that carry across the hall, and the web between them.
        float fissure = pow(iceA.r, 20.0) + pow(iceA.r, 6.0) * 0.16 + pow(iceM.r, 34.0) * 0.9 + pow(iceB.r, 22.0) * 0.5 * iceNear
          + photo0 * 0.62;
        // The same fissures seen as sheets hanging down into the ice. Wider steps blur wider, so the sheet has no rungs.
        float veil = 0.0;
        for (int i = 0; i < 5; i++) {
          float k = (float(i) + 0.5) / 5.0, z = iceDepth * k;
          vec2 q = iceP + iceTravel * z + (iceM.ba - 0.5) * z * 0.7;
          veil += (pow(texture2D(uIce, q / 6.7).r, mix(9.0, 5.0, k)) + 0.6 * pow(texture2D(uIce, q / 21.0 + 0.21).r, mix(16.0, 9.0, k))) * exp(-1.7 * z);
        }
        veil *= 0.2;
        // Older cracks that never reached the top, each at one depth.
        vec4 iceC = texture2D(uIce, (iceP + iceTravel * iceDepth * 0.34).yx / 4.6 + 0.61);
        vec4 iceD = texture2D(uIce, (iceP + iceTravel * iceDepth * 0.72) / 9.4 + 0.83);
        float buried = photo1 * 0.5 * exp(-0.5 * iceDepth) + pow(iceD.r, 5.0) * 0.24 * exp(-1.1 * iceDepth);
        float cloud = smoothstep(0.46, 1.05, iceD.b * 0.62 + iceC.b * 0.5 + (iceM.b - 0.5) * 0.5);
        float iceMilk = clamp(cloud * (0.35 + uMilk), 0.0, 1.0);
        float strings = bubbleStrings(iceP, iceTravel, iceDepth, 0.62, 0.32 * smoothstep(0.25, 0.7, iceM.b + 0.15), 0.052, icePx)
          + (icePx < 0.012 ? 0.7 * bubbleStrings(iceP + 5.1, iceTravel, iceDepth, 0.17, 0.16, 0.011, icePx) : 0.0);

        // Frost lies where air reaches it: along every edge, over the stressed ice, and in drifts.
        float rimeH = texture2D(uRime, iceP / 1.9).b, rimeL = texture2D(uRime, iceP / 7.3 + 0.4).b;
        float drift = smoothstep(0.62, 0.9, iceM.b * 0.72 + rimeL * 0.42) * 0.7;
        // It has crept a long way in some places and hardly at all in others.
        float creep = smoothstep(0.30, 0.66, texture2D(uRime, iceP / 10.7 + 0.71).b * 0.5 + iceM.b * 0.5);
        float frost = smoothstep(0.50, 0.86, vIce.x * mix(0.52, 1.12, creep) + drift * 0.42 + (rimeH - 0.5) * 0.62 + (rimeL - 0.5) * 0.4 + fissure * 0.18 * vIce.z);
        float iceUnder = step(iceN.y, -0.5);
        frost *= (1.0 - 0.55 * iceRim) * (1.0 - 0.75 * iceUnder);
        float scuff = smoothstep(0.42, 0.95, iceA.a) * 0.5 + smoothstep(0.5, 1.0, iceF.a) * 0.4 * iceNear;
        scuff *= step(0.5, iceN.y) * smoothstep(0.2, 0.75, rimeL);

        // From below it is a glowing ceiling of melt-worn crystal: bright grains with dark seams, brighter in drifts.
        float grain = 0.0;
        if (iceUnder > 0.5) {
          float g1 = texture2D(uRime, iceP / 2.7 + iceTravel * 0.02).b, g2 = texture2D(uRime, iceP / 0.9 + 0.3).b;
          grain = clamp(pow(g1 * 0.75 + g2 * 0.42, 4.2) * 1.45 * (0.5 + iceM.b + 0.5 * iceC.b), 0.0, 1.4);
          iceMilk = clamp(iceMilk * 0.35 + grain * 0.6, 0.0, 1.0);
        }
        float shade = 0.0;
        if (iceUnder > 0.5) shade = 0.8 * frozenShade(iceP + iceTravel * 0.12, (vec2(rimeH, rimeL) - 0.5) * 0.38 + (iceF.ba - 0.5) * 0.06);
        float iceWhite = clamp(fissure * 0.85 + veil * 0.9 + buried + strings * 0.8 + scuff * 0.12, 0.0, 1.0);
        float strain = vIce.z * (0.62 + 0.5 * iceC.b) * (1.0 - 0.5 * iceUnder);
        vec3 iceBody = mix(uDeep, uPale, clamp(iceMilk * 0.62 + strain * 0.8, 0.0, 1.0));
        iceBody = mix(iceBody, vec3(0.34, 0.58, 0.51), smoothstep(0.5, 0.95, strain)); // about to go: pale right through
        // A broken face is bright and fibrous, clearest in the middle and crusted white along its top.
        float fibre = texture2D(uIce, vec2(iceP.x / 1.1, iceP.y / 0.34) + 0.17).b, chip = texture2D(uIce, iceP / 0.47 + 0.4).g;
        iceBody = mix(iceBody, mix(uPale * 1.25, vec3(0.62, 0.85, 0.75), fibre * 0.6 + chip * 0.5), iceRim);
        vec3 iceSnow = vec3(0.80, 0.90, 0.89);
        diffuseColor.rgb = mix(mix(iceBody, vec3(0.66, 0.84, 0.77), iceWhite), iceSnow * (0.72 + 0.4 * rimeH), frost);
        roughnessFactor = mix(clamp(0.055 + scuff * 0.34 + fissure * 0.3 + strain * 0.16 + iceRim * (0.12 + 0.3 * fibre), 0.05, 1.0), 0.86, frost);

        vec2 heave = (texture2D(uRipple, iceP / 5.3).rg - 0.5) * 0.030 + (texture2D(uRipple, iceP / 1.35).rg - 0.5) * 0.022 * iceNear;
        vec2 crisp = (texture2D(uRime, iceP / 1.9).rg - 0.5) * 1.25 * frost * iceNear + (texture2D(uRime, iceP / 0.7).rg - 0.5) * iceRim * 0.9 + (texture2D(uRime, iceP / 2.7).rg - 0.5) * iceUnder * 0.6;
        vec2 iceTilt = heave * (1.0 + 4.0 * strain) + crisp;
        vec3 iceNw = normalize(iceN + iceU * iceTilt.x + iceT * iceTilt.y);
        normal = normalize((viewMatrix * vec4(iceNw, 0.0)).xyz);

        // What is behind it, and how much ice is in the way.
        float iceEye = vViewPosition.z, iceGap = 40.0;
        vec3 iceSeen = vec3(0.0);
        #if SNAPSHOT
          vec2 iceUv = gl_FragCoord.xy / uSnapFrame;
          float straight = max(0.0, snapDepthAt(iceUv) - iceEye);
          vec3 iceTo = refract(-iceV, iceNw, 1.0 / 1.31);
          vec3 aim = snapProject(vIceW + iceTo * min(straight, iceDepth * 1.6));
          vec4 behind = snapBehind(iceUv, aim.xy - iceUv, iceEye, 0.7 + iceMilk * 3.4 + strain * 2.0 + frost * 3.0 + iceRim * 3.0);
          iceSeen = behind.rgb;
          iceGap = behind.w * length(vViewPosition) / max(0.05, vViewPosition.z);
        #endif
        // Seen from below, a floor resting on the ice doesn't darken it, and only what is well clear of it shows through.
        if (iceUnder > 0.5) { iceSeen *= smoothstep(0.15, 0.8, iceGap) * (1.0 - shade); iceGap = 40.0; }
        float icePath = min(iceDepth / iceDown, iceGap);
        // Something frozen in just under the surface leaves little ice to glow.
        float iceBulk = 1.0 - exp(-4.2 * icePath);
        diffuseColor.rgb *= mix(iceBulk, 1.0, max(frost, iceWhite));
        diffuseColor.rgb *= 1.0 - 0.9 * shade;
        vec3 iceClear = exp(-uAbsorb * icePath) * (1.0 - frost) * (1.0 - iceWhite * 0.8) * (1.0 - iceMilk * 0.55);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${capGloss}
        vec3 iceBack = backIrradiance(geometryPosition, normalize((viewMatrix * vec4(iceN, 0.0)).xyz), 0.35) * RECIPROCAL_PI;
        iceBack /= 1.0 + 0.55 * max(iceBack.r, max(iceBack.g, iceBack.b)); // a lamp close under it glows, and never burns out
        vec3 iceTint = exp(-uAbsorb * iceDepth * mix(0.55, 0.85, iceUnder));
        totalEmissiveRadiance += iceBack * iceTint * iceBulk * uGlow * (0.06 + 0.55 * iceMilk + 0.5 * grain * grain + 0.9 * iceWhite + 0.5 * frost + 0.55 * iceRim);
        totalEmissiveRadiance *= 1.0 - 0.95 * shade; reflectedLight.directSpecular *= 1.0 - 0.7 * shade;
        totalEmissiveRadiance += uBelow * iceUnder * (1.0 - 0.96 * shade) * (0.12 + 1.6 * grain * grain + 0.55 * iceMilk + 0.8 * iceWhite) * (0.45 + 0.9 * iceM.b);
        totalEmissiveRadiance += iceSeen * iceClear;
        #if REFLECT_STEPS == 0
          reflectedLight.indirectSpecular *= 0.22; // the room's sky colour, not the room
        #endif
        #if REFLECT_STEPS > 0
          float iceGloss = (1.0 - frost) * (1.0 - smoothstep(0.1, 0.5, roughnessFactor)) * (1.0 - iceRim * 0.6);
          if (iceGloss > 0.02) {
            float facing = clamp(dot(iceV, iceNw), 0.0, 1.0), fresnel = 0.028 + 0.972 * pow(1.0 - facing, 5.0);
            vec3 away = reflect(-iceV, iceNw);
            // The melt-worn underside fills the screen and only has a floor to mirror: the room's blurred light will do.
            vec4 mirror = iceN.y < -0.5 ? vec4(0.8 * snapColorAt(iceUv, uSnapSize.z - 2.5), 1.0)
              : snapReflect(vIceW + iceN * 0.02, away, 32.0, iceDither(gl_FragCoord.xy), 1.0 + roughnessFactor * 5.0);
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, mirror.rgb * fresnel, mirror.w * iceGloss) * (1.0 - 0.6 * shade);
          }
        #endif`);
  };
  material.customProgramCacheKey = () => `lake-ice-${reflectionSteps()}-${surfaceQuality()}`;
  material.name = 'lake-ice';
  return material;
}
