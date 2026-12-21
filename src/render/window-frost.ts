// Ice ferns growing across a window, in real time.
//
// The growth is simulated once: tips start at the cold frame and race inward, throwing off side branches at the sixty
// degrees ice prefers, those throw off barbs, and any tip that runs into another crystal stops. The texture keeps
// WHEN each spot froze, not whether it has, so the shader can play the whole growth back at any speed from one number
// (`grow`). A fine rime fills in behind the ferns, later the further it is from one.
//
// The material is a lit standard one: lamps in the room rake across the ice, and lamps behind the glass glow through it.
import * as THREE from 'three';
import { makeRng } from './materials/noise';

/** R: when the nearest crystal froze. G: when the rime between crystals does. B: thickness. A: which way the crystal lies. */
export interface FrostField { data: Uint8Array; width: number; height: number }

/** Metres each kind of tip covers in one unit of growth, and how far one can run. */
const STEM = { speed: 1, reach: [0.3, 1.5] }, BRANCH = { speed: 0.5, reach: [0.04, 0.24] }, BARB = { speed: 0.24, reach: [0.006, 0.03] };
const SIXTY = Math.PI / 3;

interface Tip { x: number; y: number; dir: number; bend: number; left: number; speed: number; level: 0 | 1 | 2; clan: number; age: number; next: number; side: number; lie: number }

/** Grow ferns on a pane `size` metres across. Pure, seeded, about a hundred milliseconds. */
export function growFrost(size: [number, number], width = 1280, seed = 1): FrostField {
  const rng = makeRng(seed), between = ([a, b]: readonly number[]) => a! + rng() * (b! - a!);
  const cell = size[0] / width, height = Math.round(size[1] / cell), n = width * height;
  const froze = new Float32Array(n).fill(Infinity), thick = new Uint8Array(n), lie = new Uint8Array(n), clan = new Uint16Array(n);
  let tips: Tip[] = [], clans = 0;
  const dt = cell / STEM.speed;

  // Seeds crowd the bottom rail and the corners, where the glass is coldest and the damp settles.
  const around = 2 * (size[0] + size[1]), count = Math.round(around * 6.5);
  for (let i = 0; i < count; i++) {
    let s = (i + rng() * 0.9) / count * around, x: number, y: number, inward: number;
    if (s < size[0]) { x = s; y = 0; inward = Math.PI / 2; }
    else if ((s -= size[0]) < size[1]) { x = size[0]; y = s; inward = Math.PI; }
    else if ((s -= size[1]) < size[0]) { x = size[0] - s; y = size[1]; inward = -Math.PI / 2; }
    else { x = 0; y = size[1] - (s - size[0]); inward = 0; }
    const low = 1 - y / size[1];
    tips.push({ x: Math.min(size[0] - cell, Math.max(cell, x)), y: Math.min(size[1] - cell, Math.max(cell, y)), dir: inward + (rng() - 0.5) * 1.5,
      bend: (rng() - 0.5) * 5.5, left: between(STEM.reach) * (0.6 + 0.4 * low), speed: STEM.speed * (0.7 + rng() * 0.3), level: 0, clan: ++clans,
      age: -(rng() * 0.3 + (1 - low) * 0.1), next: 0.012, side: 1, lie: Math.floor(rng() * 256) });
  }
  let t = 0, last = 0;
  while (tips.length && t < 3) {
    t += dt;
    const born: Tip[] = [];
    tips = tips.filter((p) => {
      if (p.age < 0) { p.age += dt; return true; }
      const d = p.speed * dt;
      p.x += Math.cos(p.dir) * d; p.y += Math.sin(p.dir) * d;
      p.dir += p.bend * d; p.age += d; p.left -= d;
      if (!p.level) p.bend += (rng() - 0.5) * 0.35; // a stem wanders; nothing in ice is ruled straight
      const px = Math.floor(p.x / cell), py = Math.floor(p.y / cell);
      if (p.left <= 0 || px < 0 || py < 0 || px >= width || py >= height) return false;
      const at = py * width + px, other = clan[at]!;
      if (other && other !== p.clan) return false; // it has run into another crystal
      if (!other) {
        froze[at] = last = t; clan[at] = p.clan; lie[at] = p.lie;
        thick[at] = [255, 190, 128][p.level]! * (0.75 + 0.25 * Math.min(1, p.left / 0.03));
      }
      if (p.level < 2 && p.age >= p.next) {
        const kind = p.level ? BARB : BRANCH;
        p.next += p.level ? 0.0042 + rng() * 0.0016 : 0.0085 + rng() * 0.006;
        // A stem's branches come in pairs, longest in its middle years, and lean the way it is bending.
        for (const side of p.level ? [p.side] : [1, -1]) {
          const reach = between(kind.reach) * (p.level ? 1 : Math.min(1, 0.25 + p.age * 5) * Math.min(1, 0.2 + p.left * 4));
          born.push({ x: p.x, y: p.y, dir: p.dir + side * SIXTY * (0.92 + rng() * 0.16), bend: p.level ? 0 : -side * (0.8 + rng() * 2.4),
            left: reach, speed: kind.speed * (0.85 + rng() * 0.3), level: (p.level + 1) as 1 | 2, clan: p.clan, age: 0, next: 0.005, side: 1,
            lie: (p.lie + side * 40 + 256) % 256 });
        }
        p.side = -p.side;
      }
      return true;
    });
    for (const p of born) tips.push(p);
  }

  // Carry each crystal's time outward (a chamfer distance transform), so the ice thickens and the rime creeps out from it.
  const near = new Float32Array(froze), from = new Float32Array(n).fill(1e3);
  for (let i = 0; i < n; i++) if (thick[i]) from[i] = 0;
  const relax = (i: number, j: number, d: number) => { if (from[j]! + d < from[i]!) { from[i] = from[j]! + d; near[i] = near[j]!; lie[i] = lie[j]!; } };
  for (let y = 1; y < height; y++) for (let x = 1, i = y * width + 1; x < width - 1; x++, i++) {
    relax(i, i - 1, 1); relax(i, i - width, 1); relax(i, i - width - 1, 1.41); relax(i, i - width + 1, 1.41);
  }
  for (let y = height - 2; y >= 0; y--) for (let x = width - 2, i = y * width + x; x > 0; x--, i--) {
    relax(i, i + 1, 1); relax(i, i + width, 1); relax(i, i + width + 1, 1.41); relax(i, i + width - 1, 1.41);
  }
  // the sweeps leave the outermost cells alone: they take their neighbours' values
  const copy = (i: number, j: number) => { near[i] = near[j]!; from[i] = from[j]!; lie[i] = lie[j]!; };
  for (let y = 0; y < height; y++) { copy(y * width, y * width + 1); copy(y * width + width - 1, y * width + width - 2); }
  for (let x = 0; x < width; x++) { copy(x, x + width); copy((height - 1) * width + x, (height - 2) * width + x); }
  const data = new Uint8Array(n * 4), span = last * 1.02, rime = new Float32Array(n);
  for (let i = 0; i < n; i++) rime[i] = Math.min(1.2, near[i]! / span) + 0.045 + Math.sqrt(from[i]! * cell) * 0.7;
  soften(rime, width, height, Math.round(0.022 / cell));
  for (let i = 0; i < n; i++) {
    data[i * 4] = Math.min(1, near[i]! / span) * 235;
    data[i * 4 + 1] = Math.min(255, rime[i]! * 235);
    data[i * 4 + 2] = thick[i]!;
    data[i * 4 + 3] = lie[i]!;
  }
  return { data, width, height };
}

/** two passes of a running mean each way */
function soften(f: Float32Array, w: number, h: number, r: number) {
  const line = new Float32Array(Math.max(w, h));
  const run = (start: number, step: number, len: number) => {
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += f[start + Math.max(0, Math.min(len - 1, i)) * step]!;
    for (let i = 0; i < len; i++) {
      line[i] = sum / (2 * r + 1);
      sum += f[start + Math.min(len - 1, i + r + 1) * step]! - f[start + Math.max(0, i - r) * step]!;
    }
    for (let i = 0; i < len; i++) f[start + i * step] = line[i]!;
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) run(y * w, 1, w);
    for (let x = 0; x < w; x++) run(x, w, h);
  }
}

export function frostTexture(field: FrostField) {
  const map = new THREE.DataTexture(field.data, field.width, field.height, THREE.RGBAFormat);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

export interface WindowFrost {
  material: THREE.MeshStandardMaterial;
  /** 0 clear glass, 1 frozen over */
  grow: { value: number };
  /** a breath on the glass: centre in the pane's own metres from its middle, radius, and how fresh it is (0..1) */
  breath: { value: THREE.Vector4 };
}

/** Frost for one pane. `flip` mirrors the shared texture so neighbouring panes don't match. */
export function windowFrost(map: THREE.Texture, size: [number, number], grow: { value: number }, flip: [number, number] = [1, 1]): WindowFrost {
  const breath = { value: new THREE.Vector4(0, 0, 0.2, 0) };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, envMapIntensity: 0.5 });
  const uniforms = { uIce: { value: map }, uGrow: grow, uBreath: breath, uPane: { value: new THREE.Vector4(size[0], size[1], flip[0], flip[1]) } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPane;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvPane = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
varying vec2 vPane;
uniform sampler2D uIce;
uniform float uGrow;
uniform vec4 uBreath, uPane;
float iceHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float iceNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(iceHash(i), iceHash(i + vec2(1, 0)), f.x), mix(iceHash(i + vec2(0, 1)), iceHash(i + vec2(1, 1)), f.x), f.y); }
/** how thick the ice stands here now */
float iceAt(vec2 at, float g) { vec4 c = texture2D(uIce, at); return c.b * smoothstep(0., .035, g - c.r * 1.085); }`)
      .replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
vec2 iceUv = (vPane - .5) * uPane.zw + .5, metres = (vPane - .5) * uPane.xy;
vec4 ice = texture2D(uIce, iceUv);
// damp breath feeds the crystals: they race through it
float mist = uBreath.w * (1. - smoothstep(.25, 1., length((metres - uBreath.xy) * vec2(1., 1.25)) / uBreath.z + (iceNoise(metres * 13.) - .5) * .5));
float g = uGrow + mist * .16;
float crystal = iceAt(iceUv, g);
float rime = smoothstep(0., .3, g - ice.g * 1.085) * (.55 + .45 * iceNoise(metres * 240.)) * (.6 + .4 * iceNoise(metres * 9.));
float film = max(rime * .62, mist * .5 * (.8 + .2 * iceNoise(metres * 90.)));
// the edge where water is turning to ice this moment
float front = crystal * (1. - smoothstep(0., .05, g - ice.r * 1.085)) * step(.02, g);
diffuseColor.rgb = mix(vec3(.50, .62, .70), vec3(.90, .96, 1.), clamp(crystal * 1.3, 0., 1.));
diffuseColor.a = clamp(.035 + film + crystal * .95, 0., .97);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.62, .26, crystal);')
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
{
  vec2 px = 1. / vec2(textureSize(uIce, 0));
  vec2 slope = vec2(iceAt(iceUv + vec2(px.x, 0.), g) - iceAt(iceUv - vec2(px.x, 0.), g), iceAt(iceUv + vec2(0., px.y), g) - iceAt(iceUv - vec2(0., px.y), g)) * uPane.zw;
  float lies = ice.a * 6.2831;
  slope += (vec2(cos(lies), sin(lies)) * .30 + (vec2(iceNoise(metres * 310.), iceNoise(metres * 310. + 7.)) - .5) * .5) * max(crystal, rime * .6);
  vec3 across = normalize(dFdx(vViewPosition) * dFdy(vPane.y) - dFdy(vViewPosition) * dFdx(vPane.y));
  vec3 up = cross(normal, across);
  if (dot(slope, slope) > 1e-6) normal = normalize(normal - (across * slope.x + up * slope.y) * 1.1);
}`)
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
{ // light from behind the pane comes through the ice
  vec3 through = vec3(0.);
  #if NUM_POINT_LIGHTS > 0
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
      vec3 to = pointLights[i].position - geometryPosition; float far = length(to);
      through += pointLights[i].color * getDistanceAttenuation(far, pointLights[i].distance, pointLights[i].decay) * max(0., -dot(normal, to / far));
    }
  #endif
  reflectedLight.directDiffuse += through * diffuseColor.rgb * RECIPROCAL_PI * (.55 * crystal + .35 * film);
}`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(.55, .8, 1.) * front * .05;`);
  };
  material.customProgramCacheKey = () => 'window-frost-1';
  return { material, grow, breath };
}
