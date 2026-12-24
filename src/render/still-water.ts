// Standing water: ponds, puddles, the last of a drained tank. One mesh lies over its bed. Where the level is above the
// bed it is a pool; where the bed comes up through it the same mesh leaves films and puddles, so a tank can drain from a
// lake to wet steel without swapping anything.
//
// It bends and tints the real room under it, throws a net of light on its bed, mirrors what is on screen above it, and
// rings where something falls or wades. Built on scene-snapshot.ts; at low quality it is ordinary tinted glass.
import * as THREE from 'three';
import { rippleDetail } from './materials/ice-detail';
import { capGloss, reflectionSteps, refracts, snapshotGLSL, snapshotUniforms, surfaceQuality } from './scene-snapshot';

const RINGS = 14;
export interface StillWaterDef {
  name: string;
  /** Triangles of the plan, in world x and z. Finer where the bed is steep. `y` is ignored. */
  plan: THREE.BufferGeometry;
  /** Height of the bed under a point. */
  bed(x: number, z: number): number;
  level: number;
  /** Absorption per metre, and the colour of what floats in it. The default is clear pond water. */
  absorb?: THREE.Vector3Like; body?: THREE.ColorRepresentation; murk?: number;
  /** The room's own baked environment. Where a reflected ray finds nothing on screen, it shows this instead of a blur. */
  sky?: THREE.Texture | null;
  /** Where `sky` was seen from and the half-size of the room round it, so that lights reflect in the right places. */
  room?: { at: THREE.Vector3; size: THREE.Vector3 };
  /** Height of its own small waves: 1 is a room with moving air. */
  chop?: number;
  /** The net of light on the bed: strength and colour. */
  caustics?: number; causticColor?: THREE.ColorRepresentation;
  /** Puddles left where the bed stands clear: how much of it they cover, 0..1. */
  puddles?: number;
  /** Things that drip into it. */
  drips?: { x: number; z: number; period: number; phase?: number; strength?: number }[];
  /** A drain: everything on the surface winds in towards it. */
  drain?: { x: number; z: number };
}

export class StillWater {
  readonly mesh: THREE.Mesh;
  private rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0));
  private next = 0; private time = 0;
  private last = new THREE.Vector3(); private since = 0;
  private uniforms;

  constructor(private def: StillWaterDef) {
    const { plan, bed, level, absorb = { x: 1.5, y: 0.42, z: 0.6 }, body = 0x1c5548, murk = 1.1, chop = 0.5, caustics = 1, causticColor = 0xfff1cf, puddles = 0, drain } = def;
    this.uniforms = {
      uTime: { value: 0 }, uLevel: { value: level }, uRings: { value: this.rings },
      uAbsorb: { value: new THREE.Vector3(absorb.x, absorb.y, absorb.z) }, uBody: { value: new THREE.Color(body) },
      uLook: { value: new THREE.Vector4(murk, chop, caustics, puddles) }, uCausticColor: { value: new THREE.Color(causticColor) },
      uDrain: { value: new THREE.Vector4(drain?.x ?? 0, drain?.z ?? 0, 0, drain ? 1 : 0) },
    };
    const geometry = plan.clone(), p = geometry.getAttribute('position'), beds = new Float32Array(p.count), normal = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { beds[i] = bed(p.getX(i), p.getZ(i)); normal[i * 3 + 1] = 1; p.setY(i, 0); }
    geometry.setAttribute('aBed', new THREE.BufferAttribute(beds, 1));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.computeBoundingSphere();
    const middle = (geometry.boundingSphere as THREE.Sphere).center;
    geometry.boundingSphere!.set(new THREE.Vector3(middle.x, level, middle.z), geometry.boundingSphere!.radius + 2);
    this.mesh = refracts(new THREE.Mesh(geometry, this.material()));
    this.mesh.name = def.name; this.mesh.userData.reshapes = true;
  }

  get level() { return this.uniforms.uLevel.value; }
  set level(y: number) { this.uniforms.uLevel.value = y; }
  /** How far the surface is stirred up, 0 still to 1 churning, and how fast it winds in to the drain. */
  stir(chop: number, spin = 0) { this.uniforms.uLook.value.y = chop; this.uniforms.uDrain.value.z = spin; }

  /** A ring spreads from here. Strength 1 is a heavy drop, 3 a boot. */
  splash(x: number, z: number, strength = 1) {
    this.rings[this.next].set(x, z, this.time, strength);
    this.next = (this.next + 1) % RINGS;
  }
  update(dt: number, feet?: THREE.Vector3) {
    for (const { x, z, period, phase = 0, strength = 1 } of this.def.drips ?? []) {
      const at = (t: number) => Math.floor(t / period + phase);
      if (at(this.time + dt) !== at(this.time)) this.splash(x, z, strength);
    }
    this.uniforms.uTime.value = this.time += dt;
    // Whoever wades leaves a ring at each step.
    if (feet && feet.y < this.level && feet.y > this.level - 2) {
      this.since += Math.hypot(feet.x - this.last.x, feet.z - this.last.z);
      if (this.since > 0.55) { this.since = 0; if (this.def.bed(feet.x, feet.z) < this.level) this.splash(feet.x, feet.z, 2.2); }
    }
    if (feet) this.last.copy(feet);
  }

  private material() {
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, depthWrite: true, name: 'still-water' });
    const snapshot = surfaceQuality() !== 'low', { sky } = this.def;
    material.defines = { ...material.defines, REFLECT_STEPS: reflectionSteps(), SNAPSHOT: snapshot ? 1 : 0, RINGS, WATER_REACH: sky ? '12.0' : '26.0', ...(sky && { WATER_SKY: 1 }) }; // lamps far off are truer in the sky than on screen
    if (sky) { material.envMap = sky; material.envMapIntensity = 1; }
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, snapshotUniforms, this.uniforms, { uRipple: { value: rippleDetail() }, uSkyAt: { value: this.def.room?.at ?? new THREE.Vector3() }, uSkySize: { value: this.def.room?.size ?? new THREE.Vector3(1e3, 1e3, 1e3) } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aBed; uniform float uLevel;
          varying vec3 vWaterW; varying float vWaterD;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vWaterD = uLevel - aBed;
          transformed.y = max(uLevel, aBed + 0.004);`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWaterW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
          varying vec3 vWaterW; varying float vWaterD;
          uniform sampler2D uRipple; uniform float uTime; uniform vec4 uRings[RINGS], uLook, uDrain;
          uniform vec3 uAbsorb, uBody, uCausticColor, uSkyAt, uSkySize;
          ${snapshotGLSL}
          vec2 waveSlope(vec2 p, float t) {
            return (texture2D(uRipple, p / 2.9 + vec2(0.011, 0.007) * t).rg - 0.5) + (texture2D(uRipple, p.yx / 1.17 + vec2(-0.017, 0.013) * t).rg - 0.5) * 0.7
              + (texture2D(uRipple, p / 0.43 + vec2(0.05, -0.04) * t).rg - 0.5) * 0.35;
          }
          vec2 waterSlope(vec2 p) {
            if (uDrain.w < 0.5) return waveSlope(p, uTime);
            // Wound round the drain, faster near it. Two copies half a cycle apart, so the winding never stretches.
            vec2 from = p - uDrain.xy; float r = max(1.6, length(from)); vec2 sum = vec2(0.0);
            for (int i = 0; i < 2; i++) {
              float phase = fract(uTime * 0.21 + float(i) * 0.5), turn = (phase - 0.5) * uDrain.z * 9.0 / r, c = cos(turn), s = sin(turn);
              vec2 q = mat2(c, -s, s, c) * from * (1.0 + phase * uDrain.z * 0.22);
              vec2 k = waveSlope(q + float(i) * 3.7, uTime);
              sum += mat2(c, s, -s, c) * k * (1.0 - abs(phase * 2.0 - 1.0));
            }
            return sum;
          }
          float causticNet(vec2 p) {
            float a = texture2D(uRipple, p / 2.1 + vec2(0.013, 0.009) * uTime).b, b = texture2D(uRipple, p.yx / 1.73 - vec2(0.012, 0.017) * uTime).b;
            return min(a, b) * 2.0 + a * b * 1.4;
          }`)
        .replace('#include <normal_fragment_maps>', `
          vec3 waterV = normalize(cameraPosition - vWaterW);
          float waterPx = length(fwidth(vWaterW.xz)), calm = 1.0 - smoothstep(0.05, 0.5, waterPx);
          // Depth of water here. Above the level only puddles are left, in the low places of a noise.
          float hollow = texture2D(uRipple, vWaterW.xz / 6.1 + 0.3).a * 0.62 + texture2D(uRipple, vWaterW.zx / 1.9).a * 0.38;
          float puddle = smoothstep(1.0 - uLook.w, 1.0 - uLook.w + 0.10, hollow + 0.12 * smoothstep(-0.12, 0.0, vWaterD)) * step(0.001, uLook.w);
          float waterD = max(vWaterD, 0.0) + 0.012 * puddle, cover = clamp(max(vWaterD, 0.0) / 0.012, 0.0, 1.0);
          if (uDrain.w > 0.5) { // what still trickles down the dish to the drain
            vec2 from = vWaterW.xz - uDrain.xy; float r = length(from), turn = atan(from.y, from.x) / 6.2832;
            float run = texture2D(uRipple, vec2(turn * 3.0 + 0.012 * sin(r * 2.3) + 0.006 * sin(r * 5.7), r * 0.045 + uTime * 0.012)).b;
            run = smoothstep(0.42, 0.62, run) * smoothstep(-0.5, -0.02, vWaterD) * uLook.w;
            waterD += 0.008 * run; puddle = max(puddle, run);
          }
          cover = max(cover, puddle);
          vec2 slope = waterSlope(vWaterW.xz) * uLook.y * 0.16 * smoothstep(0.0, 0.10, waterD + 0.02 * uLook.y) * (0.25 + 0.75 * calm);
          for (int i = 0; i < RINGS; i++) {
            float age = uTime - uRings[i].z; vec2 off = vWaterW.xz - uRings[i].xy; float d = length(off);
            if (age > 3.2 || age < 0.0 || d > 2.6) continue;
            float front = d - age * 0.62, wave = sin(front * 34.0) * exp(-front * front * 46.0) * exp(-age * 1.35) / (0.55 + d);
            slope += off / max(d, 0.02) * wave * uRings[i].w * 0.17;
          }
          slope *= cover;
          vec3 waterN = normalize(vec3(-slope.x, 1.0, -slope.y));
          normal = normalize((viewMatrix * vec4(waterN, 0.0)).xyz);

          vec3 under = vec3(0.0); float through = waterD / max(0.25, waterV.y);
          #if SNAPSHOT
            vec2 waterUv = gl_FragCoord.xy / uSnapFrame;
            vec3 bent = refract(-waterV, waterN, 1.0 / 1.33);
            vec3 aim = snapProject(vWaterW + bent * (waterD / max(0.3, -bent.y)));
            vec2 at = snapNudge(waterUv, (aim.xy - waterUv) * cover);
            float away = snapDepthAt(at);
            if (away < vViewPosition.z - 0.02) { at = waterUv; away = snapDepthAt(at); }
            vec3 bedAt = snapWorldAt(at, away);
            float drop = clamp(vWaterW.y - bedAt.y, 0.0, 4.0);
            through = min(length(bedAt - vWaterW), waterD * 1.6 / max(0.25, waterV.y) + 0.05);
            under = snapColorAt(at, clamp(drop * 1.1, 0.0, 1.4));
            // Ripples focus the lamps on the bed. The net is sharpest a little way down.
            float net = causticNet(bedAt.xz + slope * 0.4);
            under *= 1.0 + (net - 0.55) * uLook.z * uCausticColor * smoothstep(0.0, 0.22, drop) * exp(-drop * 0.5) * 1.5;
            // Wet things are darker than dry ones.
            under *= mix(vec3(1.0), vec3(0.72, 0.75, 0.76), cover);
          #endif
          vec3 clear = exp(-uAbsorb * through);
          diffuseColor.rgb = uBody * (1.0 - exp(-uLook.x * through)) * cover;
          roughnessFactor = mix(0.2, 0.03 + 0.05 * uLook.y, cover);`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${capGloss}
          float waterF = (0.02 + 0.98 * pow(1.0 - clamp(dot(waterV, waterN), 0.0, 1.0), 5.0)) * cover;
          reflectedLight.directSpecular *= cover;
          reflectedLight.indirectSpecular *= cover;
          totalEmissiveRadiance += under * clear * (1.0 - waterF);
        #if REFLECT_STEPS == 0 && ! defined(WATER_SKY)
          reflectedLight.indirectSpecular *= 0.22; // the room's sky colour, not the room
        #endif
        #ifdef WATER_SKY
          { // The room it stands in, seen from this spot of the water and not from the middle of the room.
            vec3 ray = reflect(-waterV, normalize(vec3(-slope.x * 0.7, 1.0, -slope.y * 0.7))); ray.y = max(ray.y, 0.04);
            vec3 from = (vWaterW - uSkyAt) / uSkySize, along = ray / uSkySize;
            float a = dot(along, along), b = dot(from, along), c = dot(from, from) - 1.0, far = (-b + sqrt(max(0.0, b * b - a * c))) / a;
            reflectedLight.indirectSpecular = textureLod(envMap, envMapRotation * normalize(vWaterW + ray * far - uSkyAt), roughnessToMip(0.04)).rgb * envMapIntensity * waterF;
          }
        #endif
          #if REFLECT_STEPS > 0
            vec4 mirror = snapReflect(vWaterW + vec3(0.0, 0.01, 0.0), reflect(-waterV, normalize(vec3(-slope.x * 0.7, 1.0, -slope.y * 0.7))), WATER_REACH,
              fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), 0.6 + uLook.y * 2.0);
            #ifdef WATER_SKY
              mirror.w = max(snapSure, step(waterN.y, 0.0));
            #endif
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, mirror.rgb * waterF, mirror.w);
          #endif
          #if ! SNAPSHOT
            diffuseColor.a = clamp(1.0 - clear.g * 0.92 + waterF, 0.0, 1.0) * cover;
          #endif`);
    };
    material.customProgramCacheKey = () => `still-water-${reflectionSteps()}-${snapshot}-${!!sky}`;
    return material;
  }
}

/** Light thrown up off moving water onto whatever stands over it: a skin of `geometry`, drawn a finger's width off the
 *  surface it covers. It adds light, so it works over any material. `strength` can follow the water. */
export function waterLight(geometry: THREE.BufferGeometry, { y, reach, color = 0xfff0cc, strength = 0.4, scale = 1.5, soft = false, round }:
  { /** the water's height */ y: number; /** metres above it where the light has faded out */ reach: number; color?: THREE.ColorRepresentation; strength?: number; scale?: number; /** slow broad bands off deep or stirred water in the dark, instead of a net */ soft?: boolean; /** a wall built of flat facets round an axis: the light then runs unbroken across them */ round?: { x: number; z: number; r: number } }) {
  const uniforms = { uTime: { value: 0 }, uGlow: { value: new THREE.Color(color) }, uShape: { value: new THREE.Vector4(y, reach, strength, scale) }, uRipple: { value: null as THREE.Texture | null }, uRound: { value: new THREE.Vector3(round?.x, round?.z, round?.r) } };
  const material = new THREE.ShaderMaterial({
    name: 'water-light', uniforms, defines: { ...(soft && { SOFT: 1 }), ...(round && { ROUND: 1 }) }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vAt, vN; void main() { vAt = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }`,
    fragmentShader: `uniform sampler2D uRipple; uniform float uTime; uniform vec3 uGlow; uniform vec4 uShape; uniform vec3 uRound; varying vec3 vAt, vN;
      void main() {
        // Seen on a wall the net stretches upwards, because the light comes at a low angle.
        vec2 p = abs(vN.y) > 0.6 ? vAt.xz : vec2(dot(vAt.xz, normalize(vec2(vN.z, -vN.x) + 1e-5)), (vAt.y - uShape.x) * 0.62);
        #ifdef ROUND
          p.x = atan(vAt.z - uRound.y, vAt.x - uRound.x) * uRound.z;
        #endif
        p /= uShape.w;
        vec2 bend = (texture2D(uRipple, p * 0.31 + uTime * 0.013).rg - 0.5) * 0.35;
        float a = texture2D(uRipple, p * 0.62 + bend + vec2(0.021, 0.034) * uTime, 2.8).b, b = texture2D(uRipple, p.yx * 0.53 - bend + vec2(-0.027, 0.019) * uTime, 2.8).b;
        #ifdef SOFT
          vec2 slow = p * vec2(0.11, 0.42) + bend * 0.4;
          a = texture2D(uRipple, slow + vec2(0.004, 0.017) * uTime, 2.5).a; b = texture2D(uRipple, slow * 1.37 + 0.4 + vec2(-0.006, 0.011) * uTime, 2.5).a;
          float net = smoothstep(0.42, 0.78, (a + b) * 0.5);
        #else
          float net = pow(clamp((a + b) * 0.62, 0.0, 1.0), 1.5); // out of focus: a wall is far from the lens each ripple makes
        #endif
        float up = clamp((vAt.y - uShape.x) / uShape.y, 0.0, 1.0);
        float fade = (1.0 - up) * (1.0 - up) * smoothstep(-0.02, 0.06, vAt.y - uShape.x) * (0.35 + 0.65 * texture2D(uRipple, p * 0.09).a * 1.5);
        gl_FragColor = vec4(uGlow * net * fade * uShape.z * (vN.y > 0.6 ? 0.0 : 1.0), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Water light';
  mesh.userData.noShadow = mesh.userData.shadowSet = true;
  mesh.onBeforeRender = () => { uniforms.uRipple.value ??= rippleDetail(); };
  return { mesh, update: (dt: number) => { uniforms.uTime.value += dt; }, set strength(v: number) { uniforms.uShape.value.z = v; }, set level(v: number) { uniforms.uShape.value.x = v; } };
}

/** A flat plan for `StillWater`: rings from a hub out to an outline, closer together near the shore. */
export function waterPlan(outline: [number, number][], centre: [number, number], rings = 10, inner = 0) {
  const at: number[] = [], index: number[] = [], n = outline.length;
  for (let k = 0; k <= rings; k++) for (const [x, z] of outline) {
    const t = inner + (1 - inner) * (1 - (1 - k / rings) ** 1.6);
    at.push(centre[0] + (x - centre[0]) * t, 0, centre[1] + (z - centre[1]) * t);
  }
  const turn = outline.reduce((s, [x, z], i) => { const [u, w] = outline[(i + 1) % n]; return s + (x - centre[0]) * (w - centre[1]) - (u - centre[0]) * (z - centre[1]); }, 0) > 0;
  for (let k = 0; k < rings; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n;
    index.push(...(turn ? [a, b, d, a, d, c] : [a, d, b, a, c, d]));
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2)).setIndex(index);
}
