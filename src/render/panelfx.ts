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
  uniform float uTime, uGlitch, uAlarm, uSeed, uBright, uFogK;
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

/** the closing lines every panel's main() ends with: three's fog, scaled by uFogK (a backlit panel cuts through haze
 *  better than a lit surface reads through it: 1 = fogged like everything else) */
export const PANEL_OUT = /* glsl */ `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #ifdef USE_FOG
      #ifdef FOG_EXP2
        float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      #else
        float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
      #endif
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor * uFogK);
    #endif`;

/** the uniforms PANEL_PARS declares, for a canvas texture of w × h */
export function panelUniforms(map: THREE.Texture, w: number, h: number) {
  return {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    map: { value: map }, uTime: { value: 0 }, uGlitch: { value: 0 }, uAlarm: { value: 0 }, uSeed: { value: Math.random() * 100 },
    uBright: { value: 1.05 }, uFogK: { value: 1 }, uAlarmCol: { value: new THREE.Color() }, uRes: { value: new THREE.Vector2(w, h) },
  };
}

/** cover glass: picks up the room's reflections at a glance, without washing the picture out */
export function coverGlass(w: number, h: number, opacity = 0.16) {
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, transparent: true, opacity, depthWrite: false }));
  glass.position.z = 0.002;
  return glass;
}

// ------------------------------------------------------------------ power: every live panel on the room's mains

export type PowerState = 'on' | 'dying' | 'off' | 'boot';
export interface PowerCfg {
  /** mains below this: the panel dies */
  offBelow: number;
  /** ...and boots once mains is back above this */
  onAbove: number;
  /** s of steady mains before it boots */
  bootHold: number;
  /** s from power-on to fully live */
  bootFor: number;
}

/**
 * A panel on the room's mains (an impact's brownout drops them): it dies in a stutter of the backlight, waits for the
 * supply to hold steady, then boots. Pure (tests/panelfx.test.ts). `level` is the backlight 0..1; `boot` the boot's
 * progress (0..1, 1 once live). step() says what changed this frame, so a panel can play its own boot sound.
 */
export class PanelPower {
  state: PowerState = 'on';
  /** s in the current state */
  t = 0;
  level = 1;
  private stable = 0;
  constructor(readonly cfg: PowerCfg, private rand: () => number = Math.random) {}
  get live() { return this.state === 'on'; }
  /** nothing on the glass at all */
  get dark() { return this.state === 'off' || (this.state === 'dying' && this.level === 0); }
  get boot() { return this.state === 'on' ? 1 : this.state === 'boot' ? Math.min(1, this.t / this.cfg.bootFor) : 0; }
  step(mains: number, dt: number): 'dying' | 'boot' | 'on' | null {
    const C = this.cfg;
    this.t += dt;
    switch (this.state) {
      case 'on':
        this.level = 1;
        if (mains < C.offBelow) return this.go('dying');
        return null;
      case 'dying': { // the backlight stutters twice and goes
        const t = this.t;
        this.level = t < 0.05 ? 0.25 : t < 0.09 ? 0.9 : t < 0.16 ? 0.1 : t < 0.2 ? 0.55 : 0;
        if (t >= 0.2) { this.go('off'); this.stable = 0; }
        return null;
      }
      case 'off':
        this.level = 0;
        this.stable = mains > C.onAbove ? this.stable + dt : 0;
        return this.stable >= C.bootHold ? this.go('boot') : null;
      case 'boot': {
        // the backlight strikes with a flicker, then holds
        this.level = this.t / C.bootFor < 0.04 ? (this.rand() < 0.5 ? 0.3 : 1) : 1;
        if (mains < C.offBelow) return this.go('dying');
        return this.t >= C.bootFor ? this.go('on') : null;
      }
    }
  }
  private go<S extends PowerState>(s: S): S { this.state = s; this.t = 0; if (s === 'on') this.level = 1; return s; }
}
