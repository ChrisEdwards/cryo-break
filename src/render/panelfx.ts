// The station's display panels, as a shader: the look every live screen shares (HULL ΔT, the sleeper board), so they
// read as the same hardware. Interference tearing when a big event lands, sub-pixel colour fringing, scanlines, a slow
// rolling refresh band, grain, an alarm wash in the dark areas, the edge falloff of a backlit panel, dropouts.
// Free on the CPU and animated every frame; fog and colour management as three's own materials do.
import * as THREE from 'three';

export const PANEL_VERT = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

/** uniforms and helpers: panelTear (the picture's uv), panelSample (the map, fringed), panelFinish (the glass) */
export const PANEL_PARS = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D map;
  uniform float uTime, uGlitch, uAlarm, uSeed, uBright;
  uniform vec3 uAlarmCol;
  uniform vec2 uRes;
  varying vec2 vUv;
  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // interference: bands of rows tear sideways, a few at a time, re-rolled 24 times a second
  vec2 panelTear(vec2 uv) {
    float row = floor(uv.y * uRes.y / 2.0);
    float tearBand = step(1.0 - uGlitch * 0.55, h21(vec2(floor(uv.y * 14.0), floor(uTime * 24.0) + uSeed)));
    uv.x += (h21(vec2(row, floor(uTime * 30.0))) - 0.5) * 0.07 * uGlitch * tearBand;
    uv.y += (h21(vec2(floor(uTime * 18.0), uSeed)) - 0.5) * 0.02 * uGlitch * uGlitch;
    return uv;
  }
  // sub-pixel colour fringing, stronger while it tears
  vec3 panelSample(vec2 uv) {
    float ca = 0.0007 + 0.006 * uGlitch;
    return vec3(texture2D(map, uv + vec2(ca, 0.0)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(ca, 0.0)).b);
  }
  vec3 panelFinish(vec3 c, vec2 uv) {
    // scanlines and a slow rolling refresh band
    c *= 0.86 + 0.14 * sin(uv.y * uRes.y * 3.14159);
    float roll = fract(uv.y + uTime * 0.11 + uSeed);
    c *= 1.0 + 0.07 * exp(-pow((roll - 0.5) * 9.0, 2.0));
    // grain
    c += (h21(uv * uRes + fract(uTime) * 91.7) - 0.5) * 0.028;
    // alarm: the panel's dark areas wash with the alarm colour, pulsing
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    c += uAlarmCol * uAlarm * (0.10 + 0.25 * (1.0 - clamp(lum, 0.0, 1.0)));
    // edge falloff of a backlit panel, and a dropout flicker while it tears
    vec2 d = abs(vUv - 0.5) * 2.0;
    c *= 1.0 - pow(max(d.x, d.y), 7.0) * 0.45;
    c *= 1.0 - uGlitch * 0.55 * step(0.9, h21(vec2(floor(uTime * 20.0), uSeed + 3.0)));
    return max(c, 0.0) * uBright;
  }`;

/** the closing lines every panel's main() ends with */
export const PANEL_OUT = /* glsl */ `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>`;

/** the uniforms PANEL_PARS declares, for a canvas texture of w × h */
export function panelUniforms(map: THREE.Texture, w: number, h: number) {
  return {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    map: { value: map }, uTime: { value: 0 }, uGlitch: { value: 0 }, uAlarm: { value: 0 }, uSeed: { value: Math.random() * 100 },
    uBright: { value: 1.05 }, uAlarmCol: { value: new THREE.Color() }, uRes: { value: new THREE.Vector2(w, h) },
  };
}

/** cover glass: picks up the room's reflections at a glance, without washing the picture out */
export function coverGlass(w: number, h: number, opacity = 0.16) {
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, transparent: true, opacity, depthWrite: false }));
  glass.position.z = 0.002;
  return glass;
}
