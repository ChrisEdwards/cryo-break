// Frosted glass with a room behind it that isn't there. The wall is solid; what you see in the pane is the shadow the
// theatre's light throws on it: the ring, the table, two lamps on their arms. It shifts a little as you pass, so it has depth.
import * as THREE from 'three';

export const FROSTED = 'frosted-view';
export interface FrostedScene {
  /** The ring's middle on the pane, z and y, and how many of its metres go to one of the pane's. */
  at: [z: number, y: number]; scale: number; ring: [radius: number, half: number];
  level: { value: number };
}
export function frostedView({ at, scale, ring, level }: FrostedScene) {
  const m = new THREE.MeshBasicMaterial(); m.name = FROSTED;
  m.onBeforeCompile = (s) => {
    s.uniforms.uSeen = { value: new THREE.Vector3(scale, at[0], at[1]) }; s.uniforms.uSeenRing = { value: new THREE.Vector2(...ring) }; s.uniforms.uSeenLit = level;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaneW; varying vec2 vPane;').replace('#include <project_vertex>', '#include <project_vertex>\nvPaneW = (modelMatrix * vec4(transformed, 1.0)).xyz; vPane = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vPaneW; varying vec2 vPane; uniform vec3 uSeen; uniform vec2 uSeenRing; uniform float uSeenLit;
        float paneHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float paneNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(paneHash(i), paneHash(i + vec2(1, 0)), f.x), mix(paneHash(i + vec2(0, 1)), paneHash(i + 1.0), f.x), f.y); }
        float paneBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
        // Solid where d < 0, out of focus by w.
        float paneShade(float d, float w) { return 1.0 - smoothstep(-w, w, d); }`)
      .replace('#include <color_fragment>', `
        vec3 look = vPaneW - cameraPosition; float away = min(-0.05, look.x);
        // The frost scatters the ray a little: every shape behind it has a grainy edge.
        vec2 grain = vec2(paneNoise(vPaneW.zy * 90.0), paneNoise(vPaneW.zy * 90.0 + 31.0)) - 0.5;
        vec2 q = (vPaneW.zy - uSeen.yz) * uSeen.x + vec2(look.z / away * -0.35, 0.0) + grain * 0.11;
        vec2 seen = vec2(uSeen.y + q.x, q.y + 1.54); float blur = 0.2;
        // Light behind: the pool on the floor, the beam over it, and what they throw on the far wall.
        float beam = exp(-pow(abs(q.x) / (1.5 + 0.12 * max(0.0, 1.2 - seen.y)), 2.4));
        vec3 back = vec3(0.030, 0.038, 0.075) + vec3(0.55, 0.60, 0.74) * beam * (0.35 + 0.65 * smoothstep(6.5, 0.0, seen.y)) + vec3(0.9, 0.94, 1.0) * exp(-dot(q * vec2(0.5, 1.4) + vec2(0.0, 1.9), q * vec2(0.5, 1.4) + vec2(0.0, 1.9))) * 0.7;
        back = mix(back, back * 0.35, paneShade(paneBox(seen - vec2(uSeen.y, 2.2), vec2(9.0, 0.16)), 0.2)); // the gallery's edge
        back += vec3(0.30, 0.24, 0.62) * exp(-pow((seen.y - 4.9) / 0.16, 2.0)) * 0.5;
        // Dark against it: the ring, open on one side; the table; two lamps on their arms.
        float a = atan(q.y, q.x), c = abs(length(q) - uSeenRing.x) - uSeenRing.y; c = max(c, 1.05 - abs(a));
        float dark = paneShade(c, blur);
        dark = max(dark, paneShade(min(paneBox(q + vec2(-0.1, 0.62), vec2(0.5, 0.14)), paneBox(q + vec2(-0.1, 1.1), vec2(0.2, 0.44))), blur * 0.8));
        for (int i = 0; i < 2; i++) { float k = i == 0 ? 1.0 : -1.0; vec2 l = q - vec2(k * 0.8, 2.53 + k * 0.25); dark = max(dark, paneShade(paneBox(l, vec2(0.5, 0.05)) - 0.06, blur) * 0.9); dark = max(dark, paneShade(paneBox(l - vec2(0.0, 0.9), vec2(0.03, 0.8)), blur * 0.7) * 0.5); back += vec3(0.8, 0.85, 1.0) * exp(-dot(l + vec2(0.0, 0.32), (l + vec2(0.0, 0.32)) * vec2(3.0, 9.0))) * 0.5; }
        vec3 col = mix(back, vec3(0.018, 0.022, 0.05), dark * 0.9) * uSeenLit;
        // The pane itself: the ward's light lies on it, more toward its clear edge, over a fine tooth.
        float rim = min(min(vPane.x, 1.0 - vPane.x) * 3.0, min(vPane.y, 1.0 - vPane.y) * 2.6), tooth = paneNoise(vPaneW.zy * 420.0);
        float px = fwidth(vPaneW.y) * 420.0; tooth = mix(tooth, 0.5, smoothstep(0.4, 1.4, px));
        col += vec3(0.034, 0.038, 0.055) * uSeenLit * (0.75 + 0.35 * smoothstep(0.0, 1.0, vPane.y)) * (0.8 + 0.4 * tooth);
        col *= 0.75 + 0.25 * smoothstep(0.0, 0.25, rim);
        diffuseColor.rgb = col;`);
  };
  m.customProgramCacheKey = () => FROSTED;
  return m;
}
