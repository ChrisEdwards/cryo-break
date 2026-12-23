// Hoarfrost as fur: needles a few centimetres long standing off an edge, worked out per pixel on two crossed ribbons, so a
// metre of it costs four triangles. Up close you see each needle; past the point where they are finer than a pixel they
// settle into the soft white line that says "frozen" from across a hall.
// `uv`: metres along the edge, and 0..1 up the ribbon. `color`: red = the ribbon's height / 0.25 m, green = a seed.
import * as THREE from 'three';
import type { V3 } from '../../game/level';

export const HOAR = 'hoar-feather';
/** Tallest ribbon, metres. */
const TALLEST = 0.25;

export function hoarMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xdfeaf4, roughness: 0.75, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  m.name = HOAR;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec4 vHoarAt; varying vec3 vHoarOut;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vHoarAt = vec4(uv, color.r * ${TALLEST.toFixed(3)}, color.g * 57.0); vHoarOut = (viewMatrix * vec4(normalize(mat3(modelMatrix) * normal + vec3(0.0, 0.35, 0.0)), 0.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vHoarAt; varying vec3 vHoarOut;
        vec3 furHash(float p) { vec3 q = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
        float furNoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(furHash(i).x, furHash(i + 1.0).x, f); }`)
      .replace('#include <color_fragment>', `
        float furX = vHoarAt.x + vHoarAt.w * 3.7, furH = vHoarAt.z, furY = vHoarAt.y * furH, furPx = max(length(vec2(dFdx(furX), dFdy(furX))), length(vec2(dFdx(furY), dFdy(furY)))) + 1e-5;
        // It grows in tufts: a hand's breadth thick, then nearly bare.
        float tuft = smoothstep(0.12, 0.8, furNoise(furX * 2.3) * 0.62 + furNoise(furX * 7.9 + 4.0) * 0.38);
        float fur = 0.0, tip = 0.0;
        for (int k = 0; k < 2; k++) {
          float w = k == 0 ? 0.017 : 0.0075, cell = floor(furX / w);
          for (int j = -1; j <= 1; j++) {
            float id = cell + float(j); vec3 r = furHash(id + float(k) * 513.0 + 91.0);
            float tall = furH * (0.15 + 0.85 * tuft) * (0.25 + 0.75 * r.y * r.y) * (k == 0 ? 1.0 : 0.62), up = furY / tall;
            float off = abs(furX - (id + r.x) * w - (r.z - 0.5) * 1.1 * furY), wide = (k == 0 ? 0.0032 : 0.0019) * (1.0 - up);
            float on = up < 1.0 ? clamp((wide - off) / furPx + 0.5, 0.0, 1.0) * min(1.0, 2.0 * wide / furPx + 0.15) : 0.0;
            fur = max(fur, on); tip = max(tip, on * up);
          }
        }
        // A crust at the root, crumbled along its top.
        float crust = furH * (0.05 + 0.17 * tuft * furNoise(furX * 31.0));
        fur = max(fur, clamp((crust - furY) / furPx + 0.5, 0.0, 1.0));
        // Finer than a pixel: what the needles come to on average.
        float mean = clamp(1.0 - furY / (furH * (0.14 + 0.66 * tuft)), 0.0, 1.0); mean = mean * mean * 0.75;
        fur = mix(fur, mean, smoothstep(0.0025, 0.009, furPx));
        if (fur < 0.01) discard;
        diffuseColor.rgb *= 0.72 + 0.28 * tip + 0.12 * tuft;
        diffuseColor.a = fur;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(vHoarOut);')
      // Needles pass light on from every side.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += reflectedLight.directDiffuse * 0.25 + diffuseColor.rgb * 0.02;');
  };
  m.customProgramCacheKey = () => HOAR;
  return m;
}

export interface FeatherOptions { /** Tallest needles, metres. */ h?: number; seed?: number; /** How far the two ribbons lean apart, radians each way. */ splay?: number }
const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _o = new THREE.Vector3(), _q = new THREE.Quaternion();
/** Two crossed ribbons along `path`, standing `out` from it. */
export function feather(path: readonly V3[], out: V3 | ((at: V3) => V3), { h = 0.08, seed = 1, splay = 0.6 }: FeatherOptions = {}): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], index: number[] = [], tint = [Math.min(255, h / TALLEST * 255), Math.abs(seed * 37.7) % 255, 0, 255];
  let run = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, c = path[i]!; _d.set(...c).sub(_a.set(...a)); const L = _d.length(); if (L < 1e-4) continue; _d.divideScalar(L);
    for (const s of [-1, 1]) {
      const n = pos.length / 3;
      for (const [at, x] of [[a, run], [c, run + L]] as const) {
        _o.set(...(typeof out === 'function' ? out(at) : out)).normalize().applyQuaternion(_q.setFromAxisAngle(_d, s * splay));
        pos.push(...at, at[0] + _o.x * h, at[1] + _o.y * h, at[2] + _o.z * h); nor.push(_o.x, _o.y, _o.z, _o.x, _o.y, _o.z); uv.push(x, 0, x, 1); col.push(...tint, ...tint);
      }
      index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    }
    run += L;
  }
  const g = new THREE.BufferGeometry().setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true));
  return g;
}
