import type * as THREE from 'three';

/**
 * Makes a frosted material's frost local to part of the model, on top of `frostify` and `energize`: `glsl` is a vertex
 * expression from 0 (clear) to 1 (all of uFrost). An Eel's ice runs along its body from where it was hit; every drone in
 * an instanced flock carries its own.
 */
export function localFrost(m: THREE.MeshStandardMaterial, key: string, declare: string, glsl: string, uniforms: Record<string, { value: unknown }> = {}) {
  const prev = m.onBeforeCompile.bind(m), prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (shader, renderer) => {
    prev(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying float vFrostLocal;\n${declare}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvFrostLocal = ${glsl};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFrostLocal;')
      .replace('float uFrostHere = uFrost;', 'float uFrostHere = uFrost * vFrostLocal;');
  };
  m.customProgramCacheKey = () => `${prevKey()}+local-${key}`;
  m.needsUpdate = true;
  return m;
}
