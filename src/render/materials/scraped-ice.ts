// A freezer's floor of ice: pale, scraped flat, thick enough to see into, with the tracks of whatever last drove over it
// frozen in. Opaque, so it costs one draw and no refraction, and it mirrors what is on the screen where it's clear.
// Where the shared melt front reaches the floor it turns to black water over ice, with a ragged, slushy rim.
import * as THREE from 'three';
import { capGloss, reflectionSteps, snapshotGLSL, snapshotUniforms, surfaceQuality } from '../scene-snapshot';
import { iceDetail, icePhoto, rimeDetail, rippleDetail } from './ice-detail';

/** Wheel tracks: a pair of tyres on an arc about x, z, between two angles (radians, x = cos, z = sin). */
export interface Track { x: number; z: number; r: number; from: number; to: number; gauge?: number }
export interface ScrapedIceOptions {
  /** The sheet, before its edge frays: x0, z0, x1, z1. */
  sheet: readonly [number, number, number, number];
  tracks: Track[];
  /** Lamps it mirrors as long smears, up to four: where they hang. */
  lamps?: THREE.Vector3[];
  /** One warm lamp that may move. It shows only as a long streak in the melt. */
  warm?: { value: THREE.Vector3 };
  /** The melt on the floor: middle and radius, metres. */
  melt?: { centre: { value: THREE.Vector3 }; radius: { value: number } };
}
const MAX = 10;

export function scrapedIce({ sheet, tracks, melt, lamps = [], warm }: ScrapedIceOptions) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0, transparent: true, depthWrite: true, envMapIntensity: 0.5 }), n = Math.min(MAX, tracks.length);
  m.name = 'scraped-ice';
  m.defines = { ...m.defines, REFLECT_STEPS: reflectionSteps(), TRACKS: Math.max(1, n) };
  const hung = Array.from({ length: 4 }, (_, i) => lamps[i] ?? new THREE.Vector3(0, -500, 0));
  const own = {
    uHung: { value: hung }, uWarm: warm ?? { value: new THREE.Vector3(0, -500, 0) },
    uSheet: { value: new THREE.Vector4(...sheet) },
    uTrack: { value: tracks.slice(0, MAX).map((t) => new THREE.Vector4(t.x, t.z, t.r, t.gauge ?? 0.5)) },
    uTrackArc: { value: tracks.slice(0, MAX).map((t) => new THREE.Vector2((t.from + t.to) / 2, Math.abs(t.to - t.from) / 2)) },
    uMeltAt: melt?.centre ?? { value: new THREE.Vector3(0, -500, 0) }, uMeltR: melt?.radius ?? { value: 0 },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, snapshotUniforms, own, { uIce: { value: iceDetail() }, uPhoto: { value: icePhoto() }, uRime: { value: rimeDetail() }, uRipple: { value: rippleDetail() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvIceW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        varying vec3 vIceW;
        uniform sampler2D uIce, uPhoto, uRime, uRipple;
        uniform vec4 uSheet, uTrack[TRACKS]; uniform vec2 uTrackArc[TRACKS];
        uniform vec3 uMeltAt, uHung[4], uWarm; uniform float uMeltR;
        ${snapshotGLSL}
        float iceDither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
        /** x: pressed clear by a tyre; y: the ridge it threw up beside itself; z: how far along the tyre, for its tread. */
        vec3 tyres(vec2 p) {
          vec3 sum = vec3(0.0);
          for (int i = 0; i < TRACKS; i++) {
            vec2 q = p - uTrack[i].xy; float r = length(q), across = abs(r - uTrack[i].z); if (across > 1.2) continue;
            float a = atan(q.y, q.x) - uTrackArc[i].x; a = abs(a - 6.28318 * floor(a / 6.28318 + 0.5));
            float seen = 1.0 - smoothstep(uTrackArc[i].y - 0.35, uTrackArc[i].y, a); if (seen <= 0.0) continue;
            float d = abs(across - uTrack[i].w);
            sum.x = max(sum.x, seen * (1.0 - smoothstep(0.085, 0.12, d)));
            sum.y = max(sum.y, seen * smoothstep(0.09, 0.12, d) * (1.0 - smoothstep(0.12, 0.17, d)));
            if (d < 0.13) sum.z = a * uTrack[i].z;
          }
          return sum;
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 iceV = normalize(cameraPosition - vIceW), iceR = refract(-iceV, vec3(0.0, 1.0, 0.0), 0.763);
        vec2 iceP = vIceW.xz, down = iceR.xz / max(0.3, -iceR.y);
        float px = max(length(dFdx(iceP)), length(dFdy(iceP))), close = 1.0 - smoothstep(0.006, 0.03, px);
        vec4 A = texture2D(uIce, iceP / 6.7), B = texture2D(uIce, iceP.yx * vec2(1.0, -1.0) / 2.3 + 0.37), M = texture2D(uIce, iceP / 19.0 + 0.21), F = texture2D(uIce, iceP / 0.83 + 0.11);
        float rimeH = texture2D(uRime, iceP / 1.9).b, rimeL = texture2D(uRime, iceP / 7.3 + 0.4).b;
        // The edge of the sheet: it ran out over the deck and froze where it stopped.
        vec2 mid = (uSheet.xy + uSheet.zw) * 0.5, halfway = (uSheet.zw - uSheet.xy) * 0.5, off = abs(iceP - mid) - halfway + 0.8;
        float inside = 0.8 - (length(max(off, 0.0)) + min(max(off.x, off.y), 0.0)) + (rimeL - 0.5) * 0.45 + (rimeH - 0.5) * 0.22;
        if (inside < -0.42) discard;
        float rim = 1.0 - smoothstep(-0.35, 0.65, inside);

        // Cracks: thin at the surface, and the same ones again deeper down, sliding as you walk.
        float thin = pow(A.r, 22.0) + pow(M.r, 34.0) * 0.9 + pow(B.r, 24.0) * 0.45 * close + smoothstep(0.3, 0.95, texture2D(uPhoto, iceP / 4.3).r) * 0.5;
        float under = 0.0;
        for (int i = 0; i < 3; i++) { float z = 0.05 + 0.09 * float(i); vec2 q = iceP + down * z; under += (pow(texture2D(uIce, q / 6.7).r, 11.0 - 2.0 * float(i)) + smoothstep(0.35, 1.0, texture2D(uPhoto, q.yx / 5.1 + 0.4).r) * 0.5) * exp(-4.0 * z); }
        under *= 0.33;
        // Blue where it's thick and clear, milk where it froze full of air.
        vec4 deep = texture2D(uIce, (iceP + down * 0.22).yx / 9.4 + 0.63);
        float milk = smoothstep(0.32, 0.78, deep.b * 0.55 + M.b * 0.5 + (texture2D(uIce, (iceP + down * 0.12) / 3.1 + 0.2).b - 0.5) * 0.4);
        // The blade that scrapes it leaves long shallow swathes, and fine scores along them.
        vec2 swathe = vec2(iceP.x * 0.16 + sin(iceP.y * 0.21) * 0.35, iceP.y * 1.3);
        float scored = texture2D(uIce, vec2(swathe.x, swathe.y * 0.9)).a * 0.6 + texture2D(uIce, vec2(iceP.y * 1.6, iceP.x * 0.12) + 0.4).a * 0.4;
        vec3 tyre = tyres(iceP + (vec2(rimeH, rimeL) - 0.5) * 0.05);
        float tread = smoothstep(0.2, 0.5, abs(fract(tyre.z / 0.11) - 0.5)) * tyre.x * (1.0 - smoothstep(0.01, 0.05, px));
        // Powder: blown off the wheels' path, piled at the rim.
        float powder = smoothstep(0.52, 0.9, M.g * 0.25 + rimeL * 0.42 + rimeH * 0.28 + 0.16 * scored + rim * 0.3 + tyre.y * 0.1 * smoothstep(0.4, 0.7, rimeH) - tyre.x * 0.4);

        // The thaw: as far as the fire's heat came, and slush where it stopped.
        float front = uMeltR < 0.01 ? -9.0 : uMeltR - length(iceP - uMeltAt.xz) + (rimeL - 0.5) * 2.6 + (rimeH - 0.5) * 0.9 + (M.b - 0.5) * 1.8;
        float wet = smoothstep(-0.05, 0.4, front), slush = smoothstep(-0.95, -0.2, front) * (1.0 - smoothstep(0.1, 0.7, front));
        powder *= 1.0 - wet; thin *= 1.0 - 0.75 * wet;

        // Scratches: skates of steel, dragged pallets, boots. Fine, white, and going every way but mostly round.
        float scratch = pow(F.r, 9.0) * 0.5 + pow(texture2D(uIce, mat2(0.8, 0.6, -0.6, 0.8) * iceP * vec2(0.28, 1.9)).r, 7.0) * 0.55 + pow(texture2D(uIce, mat2(0.5, -0.87, 0.87, 0.5) * iceP * vec2(0.22, 1.6) + 0.3).r, 7.0) * 0.55;
        scratch = mix(scratch, 0.22, smoothstep(0.02, 0.08, px)) * (0.35 + 1.1 * M.a + 0.4 * rimeL);
        vec3 body = mix(vec3(0.080, 0.140, 0.235), vec3(0.250, 0.345, 0.460), 0.15 + 0.7 * milk);
        body = mix(body, vec3(0.52, 0.64, 0.75), clamp(under * 0.7 + smoothstep(0.35, 0.8, scored) * 0.35 + scratch * 1.25, 0.0, 1.0));
        body = mix(body, vec3(0.72, 0.80, 0.86), clamp(thin * 0.85, 0.0, 1.0));
        body = mix(body, vec3(0.06, 0.12, 0.175), tyre.x * 0.62 * (1.0 - 0.5 * tread) * (0.5 + 0.7 * rimeL));
        body = mix(body, vec3(0.56, 0.66, 0.73), tyre.y * 0.5 * smoothstep(0.3, 0.75, rimeH + 0.3 * F.a));
        body = mix(body, vec3(0.74, 0.82, 0.87) * (0.72 + 0.4 * rimeH), clamp(powder, 0.0, 1.0));
        body = mix(body, mix(vec3(0.20, 0.29, 0.35), vec3(0.62, 0.71, 0.77), smoothstep(0.35, 0.8, rimeH)), slush * 0.75);
        body = mix(body, body * vec3(0.10, 0.14, 0.17) + vec3(0.004, 0.007, 0.010), wet * 0.93);
        diffuseColor.rgb = body;
        roughnessFactor = mix(clamp(0.2 + scratch * 0.25 + scored * 0.2 + thin * 0.2 + milk * 0.05 + tread * 0.2, 0.05, 1.0), 0.82, powder);
        roughnessFactor = mix(mix(roughnessFactor, 0.45, slush), 0.045, wet);
        diffuseColor.a = smoothstep(-0.42, -0.2, inside + (F.a - 0.5) * 0.12);

        // Nearly flat: it is a mirror first. Scores comb the light along the blade's path; powder has its own crumbs.
        vec2 heave = (texture2D(uRipple, iceP / 5.3).rg - 0.5) * mix(0.016, 0.022, wet) + (texture2D(uIce, swathe).ba - 0.5) * vec2(0.012, 0.05) * close * (1.0 - wet);
        vec2 crumbs = (texture2D(uRime, iceP / 1.9).rg - 0.5) * 0.9 * powder * close + (texture2D(uRime, iceP / 0.9).rg - 0.5) * slush * 0.8 * close;
        vec3 iceN = normalize(vec3(heave.x + crumbs.x + tyre.y * 0.04, 1.0, heave.y + crumbs.y));
        normal = normalize((viewMatrix * vec4(iceN, 0.0)).xyz);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${capGloss}
        // A little of what falls on it comes back out from under the surface.
        totalEmissiveRadiance += reflectedLight.directDiffuse * vec3(0.05, 0.10, 0.13) * (1.0 - powder) * (1.0 - wet);
        #if REFLECT_STEPS == 0
          reflectedLight.indirectSpecular *= 0.3;
        #else
          float gloss = (1.0 - powder) * (1.0 - 0.7 * slush) * (1.0 - smoothstep(0.35, 0.6, roughnessFactor));
          if (gloss > 0.02) {
            // The floods, smeared toward you: a scraped sheet is thousands of tiny ridges lying every way.
            vec3 smear = vec3(0.0), bent = reflect(-iceV, normalize(vec3(iceN.x * 2.2, 1.0, iceN.z * 2.2)));
            for (int i = 0; i < 4; i++) {
              vec3 to = uHung[i] - vIceW; vec2 way = normalize(to.xz + 1e-4), at = normalize(bent.xz + 1e-4);
              float side = way.x * at.y - way.y * at.x, ahead = dot(way, at), rise = atan(to.y, length(to.xz)) - atan(bent.y, length(bent.xz));
              side *= 3.0 * smoothstep(0.0, 6.0, length(to.xz));
              smear += exp(-side * side * mix(9.0, 60.0, wet)) * exp(-rise * rise * mix(9.0, 5.0, wet)) * step(0.0, ahead) * vec3(0.80, 0.90, 1.0);
            }
            vec3 amber = vec3(0.0);
            if (wet > 0.01) {
              vec3 to = uWarm - vIceW; vec2 way = normalize(to.xz + 1e-4), at = normalize(bent.xz + 1e-4);
              float side = (way.x * at.y - way.y * at.x) * length(to.xz), rise = atan(to.y, length(to.xz)) - atan(bent.y, length(bent.xz));
              amber = vec3(1.0, 0.50, 0.16) * 2.8 * exp(-side * side * 4.0) * exp(-rise * rise * 9.0) * step(0.0, dot(way, at)) * wet * gloss * (0.45 + 0.55 * smoothstep(0.35, 0.65, texture2D(uRipple, iceP * vec2(0.6, 1.7)).a));
            }
            smear *= (0.3 + 0.7 * smoothstep(0.25, 0.75, scratch + rimeH * 0.6 + tyre.y * 0.5)) * mix(0.42, 0.6, wet) * gloss;
            float facing = clamp(dot(iceV, iceN), 0.0, 1.0), fresnel = mix(0.04, 0.07, wet) + 0.93 * pow(1.0 - facing, 5.0);
            vec4 mirror = snapReflect(vIceW + vec3(0.0, 0.02, 0.0), reflect(-iceV, iceN), 30.0, iceDither(gl_FragCoord.xy), 1.0 + roughnessFactor * 11.0);
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular * 0.5, mirror.rgb * fresnel * mix(1.0, 2.3, wet), mirror.w * gloss);
            reflectedLight.indirectSpecular += smear * (0.35 + 0.65 * pow(1.0 - facing, 2.0)) + amber * (0.25 + 0.9 * pow(1.0 - facing, 2.0));
          }
        #endif`);
  };
  m.customProgramCacheKey = () => `scraped-ice-${reflectionSteps()}-${surfaceQuality()}-${n}`;
  return m;
}
