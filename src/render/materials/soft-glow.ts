// A luminous ceiling: cloth stretched over a lit void. It is a shape that shines by itself, brightest where the lamps are
// thickest behind it and greyer toward its hem, so a big one has a middle and an edge instead of being a white hole.
import * as THREE from 'three';

export const SOFT_GLOW = 'soft-glow';
/** Vertex colour squared, times this, is what it gives off. */
export const GLOW_GAIN = 2;
export function softGlowMaterial(name = SOFT_GLOW, level: { value: number } = { value: 1 }) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.name = name;
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = level;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlowW;').replace('#include <project_vertex>', '#include <project_vertex>\nvGlowW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vGlowW; uniform float uGlow;
        float glowHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `
        // Rows of lamps behind the cloth, and its open weave from close to.
        float rows = 0.5 + 0.5 * cos(vGlowW.x * 6.2832 / 0.62) * cos(vGlowW.z * 6.2832 / 0.62);
        vec2 w = fract(vGlowW.xz / 0.034) - 0.5; float px = max(fwidth(vGlowW.x), fwidth(vGlowW.z));
        float weave = mix(1.0, 0.86 + 0.28 * smoothstep(0.46, 0.2, length(w)), smoothstep(0.02, 0.006, px));
        diffuseColor.rgb = vColor.rgb * vColor.rgb * (${GLOW_GAIN.toFixed(1)} * uGlow * (0.94 + 0.1 * rows) * weave) * (1.0 + (glowHash(gl_FragCoord.xy) - 0.5) * 0.02);`);
  };
  m.customProgramCacheKey = () => name;
  return m;
}
/** A sheet of it over a grid of points; `bright` 0..1 at each. */
export function glowSheet(points: (readonly [number, number, number])[][], bright: number[][], color: number, strength: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], c = new THREE.Color(color), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3();
  const put = (i: number, j: number) => {
    const p = points[i]![j]!, k = strength * bright[i]![j]! / GLOW_GAIN;
    pos.push(...p); uv.push(p[0], p[2]); col.push(...[c.r, c.g, c.b].map((v) => Math.round(255 * Math.sqrt(Math.min(1, v * k)))), 255);
  };
  for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < points[0]!.length - 1; j++) {
    o.fromArray(points[i]![j]! as unknown as number[]); a.fromArray(points[i + 1]![j]! as unknown as number[]).sub(o); b.fromArray(points[i + 1]![j + 1]! as unknown as number[]).sub(o);
    const n = a.cross(b), down = n.y < 0; n.normalize().multiplyScalar(down ? 1 : -1);
    for (const [x, y] of down ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { put(i + x!, j + y!); nor.push(n.x, n.y, n.z); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true));
  return g;
}
