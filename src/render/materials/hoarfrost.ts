// Thick white frost laid over any lit material, and the ice that builds up under it. `frostify` (frost.ts) whitens a
// surface that a script freezes or thaws; this is for cold that has been there for years: it has depth, rounded clumps,
// blue hollows and a sparkle that stays put as you walk past.
import * as THREE from 'three';
import { capGloss } from '../scene-snapshot';
import { iceDetail, icePhoto, rimeDetail } from './ice-detail';
import { backLightGLSL } from './lake-ice';

export interface HoarOptions {
  /** How much of the surface it covers, 0..1, before `up` and the vertex amount are added. */
  cover?: number;
  /** More on faces that look up, where frost settles. */
  up?: number;
  /** More below a height, where cold air pools: full at `y0`, none at `y1`. Metres, world. */
  pool?: { y0: number; y1: number; amount: number };
  /** Read the amount from the geometry's `color` attribute as well (r: more frost, g: hollow 0..1, b: clear glassy ice). */
  vertex?: boolean;
  /** Relief of the frost itself. */
  relief?: number;
  /** Size of the pattern in metres: one repeat. */
  scale?: number;
  sparkle?: number;
  /** Grown ice instead of frost: lobes, runs and trapped bubbles from a photograph. `uv` must hold metres along and up. */
  grown?: boolean;
  /** Light that passes through it from behind: for thin ridges and hanging ice, 0 for frost on metal. */
  through?: number;
}

export const sparkleGLSL = /* glsl */ `
vec3 sparkHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
/** Crystals that catch the light. Each is a facet fixed in the world. Their size doubles with distance so none is ever
 *  smaller than a few pixels, and one size fades into the next, so they glint as you pass and never crawl. */
float crystalSparkle(vec3 at, vec3 eye, float pixel) {
  float level = max(0.0, log2(pixel * 2.6 / 0.0030)), base = floor(level), sum = 0.0;
  vec3 half_ = normalize(eye + vec3(0.12, 0.62, 0.21));
  for (int i = 0; i < 2; i++) {
    float cell = 0.0030 * exp2(base + float(i));
    vec3 q = at / cell, id = floor(q), h = sparkHash(id + base + float(i) * 7.0), k = sparkHash(id.zxy + 31.7);
    float disc = 1.0 - smoothstep(0.12, 0.42, length(fract(q) - 0.5 - (k - 0.5) * 0.3));
    float facet = smoothstep(0.978, 0.998, abs(dot(normalize(h - 0.5), half_)));
    sum += disc * facet * (0.4 + 0.6 * k.x) * (i == 0 ? 1.0 - fract(level) : fract(level));
  }
  return sum * (1.0 - smoothstep(0.03, 0.12, pixel));
}
`;

export function hoarfrost(material: THREE.MeshStandardMaterial, options: HoarOptions = {}) {
  const { cover = 0.5, up = 0.35, pool, vertex = false, relief = 1, scale = 1.6, sparkle = 1, through = 0, grown = false } = options;
  const uniforms = {
    uHoar: { value: new THREE.Vector4(cover, up, relief, sparkle) },
    uHoarPool: { value: new THREE.Vector4(pool?.y0 ?? 0, pool?.y1 ?? 1, pool?.amount ?? 0, through) },
  };
  material.userData.hoar = uniforms.uHoar.value;
  material.defines = { ...material.defines, ...(vertex ? { HOAR_VERTEX: 1 } : {}), ...(grown ? { HOAR_GROWN: 1 } : {}), ...(through ? { HOAR_THROUGH: 1 } : {}) };
  const before = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, uniforms, { uHoarMap: { value: rimeDetail() }, uHoarIce: { value: iceDetail() }, uHoarPhoto: { value: icePhoto() } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vHoarW, vHoarN, vHoarV; varying vec2 vHoarUv;
        #ifdef HOAR_VERTEX
          #if ! defined( USE_COLOR ) && ! defined( USE_COLOR_ALPHA )
            attribute vec3 color;
          #endif
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 hoarAt = vec4(transformed, 1.0); vec3 hoarN = objectNormal;
        #ifdef USE_INSTANCING
          hoarAt = instanceMatrix * hoarAt; hoarN = mat3(instanceMatrix) * hoarN;
        #endif
        vHoarW = (modelMatrix * hoarAt).xyz; vHoarN = mat3(modelMatrix) * hoarN;
        vHoarUv = uv;
        #ifdef HOAR_VERTEX
          vHoarV = color.rgb;
        #else
          vHoarV = vec3(0.0);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        varying vec3 vHoarW, vHoarN, vHoarV; varying vec2 vHoarUv;
        uniform sampler2D uHoarMap, uHoarIce, uHoarPhoto; uniform vec4 uHoar, uHoarPool;
        ${sparkleGLSL}${backLightGLSL}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // A sliver of geometry can come with no normal at all, and one NaN blacks out the frame.
        if (!(dot(normal, normal) > 0.1)) normal = normalize(vViewPosition);
        vec3 hoarFlat = (dot(vHoarN, vHoarN) > 1e-6 ? normalize(vHoarN) : vec3(0.0, 1.0, 0.0)) * faceDirection, hoarBlend = pow(abs(hoarFlat), vec3(5.0));
        hoarBlend /= hoarBlend.x + hoarBlend.y + hoarBlend.z;
        float hoarPx = length(fwidth(vHoarW)), hoarNear = 1.0 - smoothstep(0.012, 0.05, hoarPx);
        vec3 hoarP = vHoarW / ${scale.toFixed(3)};
        vec4 hoarX = texture2D(uHoarMap, hoarP.zy), hoarY = texture2D(uHoarMap, hoarP.xz + 0.31), hoarZ = texture2D(uHoarMap, hoarP.xy + 0.67);
        vec4 hoarS = hoarX * hoarBlend.x + hoarY * hoarBlend.y + hoarZ * hoarBlend.z;
        // The same frost again, five times larger: drifts, so it never lies evenly.
        vec3 hoarL = hoarP * 0.193;
        float hoarDrift = texture2D(uHoarMap, hoarL.zy + 0.17).b * hoarBlend.x + texture2D(uHoarMap, hoarL.xz + 0.53).b * hoarBlend.y + texture2D(uHoarMap, hoarL.xy + 0.29).b * hoarBlend.z;
        float hoarWant = uHoar.x + uHoar.y * max(0.0, hoarFlat.y) + vHoarV.r + uHoarPool.z * (1.0 - smoothstep(uHoarPool.x, uHoarPool.y, vHoarW.y));
        float hoarHeight = hoarWant * 1.7 - 0.72 + (hoarS.b - 0.5) * 0.85 + (hoarDrift - 0.5) * 1.5;
        float hoar = smoothstep(0.0, 0.42, hoarHeight) * step(0.001, hoarWant), hoarThick = smoothstep(0.25, 1.0, hoarHeight);
        float hoarGlass = vHoarV.b * (1.0 - hoar * 0.75), hoarHollow = clamp(vHoarV.g + (1.0 - hoarS.b) * 0.55 - 0.1, 0.0, 1.0);
        // Thin frost only hazes the surface; where it is thick it hides it and has a skin of its own.
        vec2 hoarG = (hoarX.rg * hoarBlend.x + hoarY.rg * hoarBlend.y + hoarZ.rg * hoarBlend.z - 0.5) * hoarNear * uHoar.z;
        vec3 hoarT = abs(hoarFlat.y) > 0.8 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(hoarFlat.z, 0.0, -hoarFlat.x)), hoarB = cross(hoarFlat, hoarT);
        vec3 hoarNw = hoarT * hoarG.x + hoarB * hoarG.y;
        normal = normalize(normal + (viewMatrix * vec4(hoarNw, 0.0)).xyz * (1.5 * hoar + 0.35 * hoarGlass));
        vec3 hoarCol = mix(vec3(0.40, 0.55, 0.64), vec3(0.90, 0.95, 0.97), smoothstep(0.15, 0.78, hoarS.b * 0.75 + 0.35 - hoarHollow * 0.62));
        vec3 hoarQ = vHoarW / 1.13;
        vec3 hoarFeather = texture2D(uHoarPhoto, hoarQ.zy).rgb * hoarBlend.x + texture2D(uHoarPhoto, hoarQ.xz).rgb * hoarBlend.y + texture2D(uHoarPhoto, hoarQ.xy).rgb * hoarBlend.z;
        // The photograph is all shadow and needle: it darkens the hollows between the crystals and whitens their tips.
        hoarCol *= mix(vec3(0.66, 0.76, 0.84), vec3(1.10, 1.09, 1.08), smoothstep(0.12, 0.85, hoarFeather.g));
        #ifdef HOAR_GROWN
          vec2 grownAt = vHoarUv / 2.2; float grownSide = 1.0 - smoothstep(0.35, 0.8, -hoarFlat.y), grownD = max(0.0022, hoarPx * 0.35);
          float grown = texture2D(uHoarPhoto, grownAt).b;
          vec2 grownG = vec2(grown - texture2D(uHoarPhoto, grownAt + vec2(grownD, 0.0)).b, grown - texture2D(uHoarPhoto, grownAt + vec2(0.0, grownD)).b) / grownD * 0.0085;
          grown = mix(hoarFeather.g, grown, grownSide); grownG *= grownSide;
          normal = normalize(normal + (viewMatrix * vec4(hoarT * grownG.x + hoarB * grownG.y, 0.0)).xyz * uHoar.z);
          float grownTop = smoothstep(0.2, 0.86, grown), grownDeep = clamp((1.0 - grownTop) * 0.75 + vHoarV.g * 0.55, 0.0, 1.0);
          vec3 grownCol = mix(vec3(0.95, 0.98, 1.0), vec3(0.27, 0.38, 0.46), grownDeep) * mix(0.86, 1.06, hoarFeather.g);
          hoarCol = grownCol; hoar = max(hoar, 0.0) * (1.0 - hoarGlass); hoarThick = 1.0; hoarHollow = grownDeep;
        #endif
        vec4 hoarCrack = texture2D(uHoarIce, (hoarBlend.x > 0.5 ? hoarP.zy : hoarBlend.y > 0.5 ? hoarP.xz : hoarP.xy) * 0.6);
        vec3 hoarIceCol = mix(vec3(0.30, 0.44, 0.50), vec3(0.74, 0.85, 0.89), clamp(hoarCrack.b * 0.7 + pow(hoarCrack.r, 6.0) * 0.6 + pow(hoarCrack.g, 3.0) * 0.4, 0.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, hoarIceCol, hoarGlass);
        diffuseColor.rgb = mix(diffuseColor.rgb, hoarCol, hoar * mix(0.62, 1.0, hoarThick));
        roughnessFactor = mix(mix(roughnessFactor, 0.13 + 0.25 * hoarCrack.b, hoarGlass), 0.88, hoar);
        #ifdef HOAR_GROWN
          roughnessFactor = mix(roughnessFactor, mix(0.82, 0.24, grownTop * grownSide), 0.85 * (1.0 - hoarGlass));
        #endif
        metalnessFactor *= 1.0 - max(hoar, hoarGlass);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${capGloss}
        // Glints need light to catch: they follow what the lamps put on this spot.
        float hoarLit = dot(reflectedLight.directDiffuse, vec3(0.33)) * 1.4 + dot(reflectedLight.indirectDiffuse, vec3(0.33)) * 0.25;
        totalEmissiveRadiance += vec3(0.86, 0.95, 1.0) * crystalSparkle(vHoarW, normalize(cameraPosition - vHoarW), hoarPx) * hoarLit * max(hoar, hoarGlass * 0.4) * uHoar.w * 7.0;
        #ifdef HOAR_THROUGH
          vec3 hoarBack = backIrradiance(geometryPosition, normalize((viewMatrix * vec4(hoarFlat, 0.0)).xyz), 0.5) * RECIPROCAL_PI;
          float hoarRim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.0);
          totalEmissiveRadiance += hoarBack * vec3(0.55, 0.80, 0.86) * uHoarPool.w * (0.18 + 0.5 * hoarGlass + 0.75 * hoarRim) * (1.0 - hoarHollow * 0.6);
        #endif`);
  };
  material.customProgramCacheKey = () => `${key()}+hoar-${scale}-${vertex}-${through > 0}-${grown}`;
  material.needsUpdate = true;
  return material;
}
