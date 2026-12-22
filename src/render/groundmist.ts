// GROUND MIST: low-lying fog rendered as a real volume, not as stacked transparent sheets.
//
// A post pass (it runs straight after the scene, before the first-person weapon) marches a bounded grid of view rays through
// a box the level gives it, stopping at the depth buffer, so the mist thickens with distance, swallows the floor and
// whatever stands in it, and thins where it is shallow. What it is made of comes from best practice for volumetric fog
// and clouds in shipped games:
//   density      the level's own field (a GLSL function) gives extinction per metre and how full the cover is there;
//                a tileable 3D noise volume carves that into billows (shape) and erodes their edges (detail), the way
//                cloud renderers do (Schneider, "The real-time volumetric cloudscapes of Horizon Zero Dawn")
//   motion       a two-phase flow map drags the billows along the level's flow (downhill, round a core) without the
//                pattern ever stretching out (Vlachos, "Water Flow in Portal 2")
//   light        Beer-Lambert extinction with energy-conserving integration per step (Hillaire, "Physically Based and
//                Unified Volumetric Rendering in Frostbite"); ambient from above dimmed by the mist overhead (a cheap
//                self-shadow: the top of a fog bank is bright and its underside dark); the nearest live lights scatter
//                into it with a forward-leaning Henyey-Greenstein phase, spots only inside their cones, so lamp pools,
//                muzzle flashes and blasts all light it up
//   disturbance  things moving through it push it aside and leave a wake that closes over a second or two (the way
//                Counter-Strike 2's smoke reacts to bodies and bullets): a small CPU field of how cleared each spot is
//                and which way the mist was shoved, which curls the noise round the mover
//   sampling     steps packed toward the camera (where detail shows) and dithered per pixel (interleaved gradient
//                noise), so a couple of dozen samples read as a smooth volume under the film grain
// Use: `new GroundMist(game.post, camera, { box, field })`, then `update()` every frame with the lights, and `stir()` /
// `carve()` for movers and shots. It costs nothing while `amount` is 0 (the pass is switched off).
import * as THREE from 'three';
import { BlendFunction, Effect, EffectAttribute, ShaderPass, type EffectPass } from 'postprocessing';
import { T } from '../tuning';
import type { Post } from './post';

const LIGHTS = 8;
const NOISE = 32;
const WAKE = 72;

// The expensive pass stores scattered HDR radiance and transmittance, never scene colour.
const MARCH = /* glsl */ `
uniform highp sampler2D sceneDepth;
uniform vec2 marchSize;
uniform highp sampler3D noiseVolume;
uniform sampler2D wakeField;
uniform mat4 projInverse;
uniform mat4 viewWorld;
uniform vec3 eyePos;
uniform vec3 boxMin;
uniform vec3 boxMax;
uniform float mistTime;
uniform float mistAge;
uniform float mistAmount;
uniform vec3 ambTop;
uniform vec3 ambLow;
uniform float lightGain;
uniform vec4 lightPos[LIGHTS];
uniform vec4 lightCol[LIGHTS];
uniform vec4 lightDir[LIGHTS];

FIELD_CODE

float mistDither(vec2 px) { return fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715)))); }

float mistPhase(float c) {
  const float g = 0.38;
  float k = 1.0 + g * g - 2.0 * g * c;
  return (1.0 - g * g) / (12.566 * k * sqrt(k));
}

/** extinction per metre at p: the level's field, its surface heaved up and down by the billows (so the top of a bank
 *  rolls and puts up tendrils), its body thickened and thinned by them, and parted wherever something moved through */
float mistDensity(vec3 p) {
  vec2 cell = (p.xz - boxMin.xz) / (boxMax.xz - boxMin.xz);
  vec4 wake = texture2D(wakeField, cell);
  vec2 push = (wake.gb - 0.5) * 2.0;
  vec2 flow = mistFlow(p);
  // flattened billows: fog banks are wider than they are tall
  vec3 q = vec3(p.x, p.y * 2.4, p.z) * 0.15;
  q.xz -= push * 0.22;
  float phase = fract(mistTime * 0.11), phase2 = fract(phase + 0.5);
  vec3 drift = vec3(flow.x, 0.0, flow.y) * 1.36;
  float a = texture(noiseVolume, q - drift * phase + vec3(0.0, mistTime * 0.009, 0.0)).r;
  float b = texture(noiseVolume, q - drift * phase2 + vec3(0.47, mistTime * 0.009 + 0.29, 0.13)).r;
  float shape = mix(a, b, abs(2.0 * phase - 1.0));
  float detail = texture(noiseVolume, q * 3.3 + vec3(mistTime * 0.043, mistTime * 0.021, -mistTime * 0.037) - vec3(push.x, 0.0, push.y) * 0.3).g;
  float n = shape * 0.72 + detail * 0.28;
  // where a mover shoved it, the surface is pushed down as well as parted
  vec3 base = mistBase(p - vec3(0.0, (n - 0.5) * HEAVE - wake.r * 0.35, 0.0));
  if (base.x < 0.002) return 0.0;
  float body = mix(0.22, 1.45, smoothstep(1.0 - base.y, 1.0, n));
  return base.x * body * (1.0 - wake.r * base.z) * mistAmount;
}

/** light scattered toward the eye at p, per unit of extinction (albedo folded in by the colours) */
vec3 mistLight(vec3 p, vec3 rd) {
  // the mist overhead shades what is under it
  float overhead = mistBase(p + vec3(0.0, 0.42, 0.0)).x * 0.42 + mistBase(p + vec3(0.0, 0.95, 0.0)).x * 0.5;
  float lit = exp(-overhead * mistAmount * 1.1);
  vec3 sum = mix(ambLow, ambTop, lit);
  for (int i = 0; i < LIGHTS; i++) {
    vec4 lp = lightPos[i];
    if (lp.w <= 0.0) continue;
    vec3 d = lp.xyz - p;
    float r2 = dot(d, d), range2 = lp.w * lp.w;
    if (r2 >= range2) continue;
    vec3 l = d * inversesqrt(max(r2, 1e-6));
    float ratio = r2 / range2;
    float window = 1.0 - ratio * ratio;
    window *= window;
    float cone = lightDir[i].w < -1.5 ? 1.0 : smoothstep(lightDir[i].w, lightDir[i].w + 0.05, dot(-l, lightDir[i].xyz));
    sum += lightCol[i].rgb * (window * cone / max(r2, 0.25)) * mistPhase(dot(l, rd)) * mix(1.0, lit, 0.65) * lightGain;
  }
  return sum;
}

void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  if (mistAmount <= 0.0) return;
  vec2 uv = gl_FragCoord.xy / marchSize;
  float depth = texture2D(sceneDepth, uv).r;
  vec4 view = projInverse * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  view /= view.w;
  vec3 world = (viewWorld * vec4(view.xyz, 1.0)).xyz;
  vec3 rd = world - eyePos;
  float dist = length(rd);
  rd /= dist;
  if (depth >= 0.99999) dist = 1e4;
  // clip the ray to the mist's box
  vec3 inv = 1.0 / rd;
  vec3 t0 = (boxMin - eyePos) * inv, t1 = (boxMax - eyePos) * inv;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  float near = max(max(tmin.x, tmin.y), max(tmin.z, 0.0));
  float far = min(min(tmax.x, tmax.y), min(tmax.z, dist));
  if (far <= near) return;
  float span = min(far - near, 42.0);
  float jitter = mistDither(gl_FragCoord.xy);
  float T = 1.0;
  vec3 light = vec3(0.0);
  float prev = 0.0;
  for (int i = 1; i <= STEPS; i++) {
    // steps packed toward the eye: s = x^1.7
    float x = (float(i) - jitter) / float(STEPS);
    float s = pow(x, 1.7);
    float dt = (s - prev) * span;
    prev = s;
    vec3 p = eyePos + rd * (near + s * span);
    // Evaluating the whole procedural field twice to predict empty space costs
    // more than sampling the noise. Reject only the guaranteed clear eye bubble.
    if (near + s * span <= 0.25) continue;
    // a clear bubble round the eye: walking down into a bank never blinds you outright
    float sigma = mistDensity(p) * smoothstep(0.25, NEAR_CLEAR, near + s * span);
    if (sigma < 0.002) continue;
    float through = exp(-sigma * dt);
    light += T * mistLight(p, rd) * (1.0 - through);
    T *= through;
    if (T < 0.015) break;
  }
  gl_FragColor = vec4(light, T);
}
`;

// Compare linear depths at exactly the four ray centres. A plain bilinear upscale
// puts the bright cloud behind a robot onto its silhouette. No frame history to
// smear a muzzle flash or leave the old camera pose behind during a dash.
const RESOLVE = /* glsl */ `
uniform highp sampler2D mistBuffer;
uniform vec2 marchSize;

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec2 grid = uv * marchSize - 0.5;
  vec2 f = fract(grid);
  float z = -getViewZ(depth);
  vec4 fog = vec4(0.0);
  float total = 0.0, best = 0.0;
  for (int i = 0; i < 4; ++i) {
    vec2 corner = vec2(i % 2, i / 2);
    vec2 tap = clamp(floor(grid) + corner + 0.5, vec2(0.5), marchSize - 0.5) / marchSize;
    vec2 spatial = mix(1.0 - f, f, corner);
    float dz = (z + getViewZ(readDepth(tap))) / max(0.1, z * 0.05);
    float matchDepth = 1.0 / (1.0 + dz * dz);
    best = max(best, matchDepth);
    float w = (spatial.x * spatial.y + 0.001) * matchDepth;
    fog += texture2D(mistBuffer, tap) * w;
    total += w;
  }
  fog /= total;
  // A subpixel foreground wire can miss all four rays. Keep it clear in that case.
  float confidence = smoothstep(0.001, 0.01, best);
  outputColor = vec4(mix(inputColor.rgb, inputColor.rgb * fog.a + fog.rgb, confidence), inputColor.a);
}
`;

export function mistSize(width: number, height: number) {
  const scale = Math.min(0.5, Math.sqrt(T.render.mistPixels / (width * height)));
  return [Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale))] as const;
}

/** a tileable noise volume: R a billowy fbm (the banks), G inverted Worley cells (the curls eating their edges) */
function bakeNoise(): THREE.Data3DTexture {
  const n = NOISE, data = new Uint8Array(n * n * n * 2), fbm = new Float32Array(n * n * n), cells = new Float32Array(n * n * n);
  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const lattice = (period: number) => { const a = new Float32Array(period ** 3); for (let i = 0; i < a.length; i++) a[i] = rand(); return a; };
  const octaves = [4, 8, 16].map((p) => ({ p, v: lattice(p) }));
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let sum = 0, amp = 1, norm = 0;
    for (const { p, v } of octaves) {
      const fx = (x / n) * p, fy = (y / n) * p, fz = (z / n) * p;
      const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz), tx = fade(fx - ix), ty = fade(fy - iy), tz = fade(fz - iz);
      const at = (i: number, j: number, k: number) => v[((i % p) + ((j % p) * p) + ((k % p) * p * p))]!;
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const c = lerp(
        lerp(lerp(at(ix, iy, iz), at(ix + 1, iy, iz), tx), lerp(at(ix, iy + 1, iz), at(ix + 1, iy + 1, iz), tx), ty),
        lerp(lerp(at(ix, iy, iz + 1), at(ix + 1, iy, iz + 1), tx), lerp(at(ix, iy + 1, iz + 1), at(ix + 1, iy + 1, iz + 1), tx), ty), tz);
      sum += c * amp; norm += amp; amp *= 0.5;
    }
    fbm[x + y * n + z * n * n] = sum / norm;
  }
  // Worley: one feature point per cell, 5 cells a side, wrapped
  const k = 5, pts = new Float32Array(k * k * k * 3);
  for (let i = 0; i < pts.length; i++) pts[i] = rand();
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = (x / n) * k, fy = (y / n) * k, fz = (z / n) * k, cx = Math.floor(fx), cy = Math.floor(fy), cz = Math.floor(fz);
    let best = 9;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const i = ((cx + dx + k) % k) + ((cy + dy + k) % k) * k + ((cz + dz + k) % k) * k * k;
      const px = cx + dx + pts[i * 3]!, py = cy + dy + pts[i * 3 + 1]!, pz = cz + dz + pts[i * 3 + 2]!;
      best = Math.min(best, (px - fx) ** 2 + (py - fy) ** 2 + (pz - fz) ** 2);
    }
    cells[x + y * n + z * n * n] = 1 - Math.min(1, Math.sqrt(best));
  }
  // stretch each channel to the full range (fbm bunches round the middle)
  const span = (a: Float32Array) => { let lo = 1, hi = 0; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi - lo || 1] as const; };
  const [flo, fs] = span(fbm), [clo, cs] = span(cells);
  for (let i = 0; i < fbm.length; i++) { data[i * 2] = Math.round(((fbm[i]! - flo) / fs) * 255); data[i * 2 + 1] = Math.round(((cells[i]! - clo) / cs) * 255); }
  const tex = new THREE.Data3DTexture(data, n, n, n);
  tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return tex;
}

/** where movers have pushed the mist aside: R how cleared (0..1), GB which way it was shoved (0.5 = still) */
export class MistWake {
  readonly clear = new Float32Array(WAKE * WAKE);
  readonly pushX = new Float32Array(WAKE * WAKE);
  readonly pushZ = new Float32Array(WAKE * WAKE);
  private readonly scratch = new Float32Array(WAKE * WAKE);
  private readonly bytes = new Uint8Array(WAKE * WAKE * 4);
  readonly texture = new THREE.DataTexture(this.bytes, WAKE, WAKE, THREE.RGBAFormat);
  private dirty = true;
  constructor(private min: THREE.Vector2, private size: THREE.Vector2) {
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = this.texture.wrapT = THREE.ClampToEdgeWrapping;
  }
  /** a body at (x, z) clears a disc of `radius` m by `amount` and shoves the mist outward (and along (vx, vz), m/s) */
  stamp(x: number, z: number, radius: number, amount: number, vx = 0, vz = 0) {
    const cw = this.size.x / WAKE, ch = this.size.y / WAKE;
    const gx = (x - this.min.x) / cw, gz = (z - this.min.y) / ch, rx = radius / cw, rz = radius / ch;
    const x0 = Math.max(0, Math.floor(gx - rx)), x1 = Math.min(WAKE - 1, Math.ceil(gx + rx));
    const z0 = Math.max(0, Math.floor(gz - rz)), z1 = Math.min(WAKE - 1, Math.ceil(gz + rz));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const dx = (i + 0.5 - gx) * cw, dz = (j + 0.5 - gz) * ch, d2 = (dx * dx + dz * dz) / (radius * radius);
      if (d2 >= 1) continue;
      const k = (1 - d2) * (1 - d2), at = i + j * WAKE, d = Math.sqrt(dx * dx + dz * dz) || 1;
      this.clear[at] = Math.max(this.clear[at]!, amount * k);
      // outward from the body, plus a share of its own motion: the mist parts round it and trails behind
      this.pushX[at] = THREE.MathUtils.clamp(this.pushX[at]! + (dx / d) * k * amount * 0.35 + vx * k * 0.05, -1, 1);
      this.pushZ[at] = THREE.MathUtils.clamp(this.pushZ[at]! + (dz / d) * k * amount * 0.35 + vz * k * 0.05, -1, 1);
    }
    this.dirty = true;
  }
  /** the wake refills (a cleared hole closes in a second or two) and spreads a little */
  update(dt: number) {
    const fill = Math.exp(-dt / 1.5), calm = Math.exp(-dt / 2.4), spread = Math.min(0.5, dt * 5);
    for (const [a, decay] of [[this.clear, fill], [this.pushX, calm], [this.pushZ, calm]] as const) {
      const s = this.scratch;
      for (let j = 0; j < WAKE; j++) for (let i = 0; i < WAKE; i++) {
        const at = i + j * WAKE, v = a[at]!;
        const n = (a[i > 0 ? at - 1 : at]! + a[i < WAKE - 1 ? at + 1 : at]! + a[j > 0 ? at - WAKE : at]! + a[j < WAKE - 1 ? at + WAKE : at]!) * 0.25;
        s[at] = (v + (n - v) * spread) * decay;
      }
      a.set(s);
    }
    this.dirty = true;
  }
  upload() {
    if (!this.dirty) return;
    this.dirty = false;
    const b = this.bytes;
    for (let i = 0; i < WAKE * WAKE; i++) {
      b[i * 4] = Math.round(Math.min(1, this.clear[i]!) * 255);
      b[i * 4 + 1] = Math.round((this.pushX[i]! * 0.5 + 0.5) * 255);
      b[i * 4 + 2] = Math.round((this.pushZ[i]! * 0.5 + 0.5) * 255);
      b[i * 4 + 3] = 255;
    }
    this.texture.needsUpdate = true;
  }
  dispose() { this.texture.dispose(); }
}

export interface GroundMistOpts {
  /** world box the mist can fill: rays are only marched inside it */
  box: THREE.Box3;
  /**
   * GLSL defining `vec3 mistBase(vec3 p)`: (extinction per metre before the noise carves it, how full the cover is
   * there 0..1, how much a mover clears it 0..1), and `vec2 mistFlow(vec3 p)`: its drift on the floor plane, m/s.
   * Both may read `mistTime` (s, always running) and `mistAge` (s since it started) and the extra `uniforms`.
   */
  field: string;
  uniforms?: Record<string, THREE.Uniform>;
  /** light reaching the top of the mist and its shaded underside (linear HDR, albedo included) */
  ambient: { top: THREE.ColorRepresentation; low: THREE.ColorRepresentation };
  /** how strongly lamps scatter into it */
  lightGain?: number;
  steps?: number;
  /** m the billows heave the field's surface up and down (default 0.8) */
  heave?: number;
  /** m round the eye kept clear, fading in beyond (default 1.6) */
  nearClear?: number;
}

class GroundMistEffect extends Effect {
  // Effect.dispose owns both the render target and the nested pass.
  private readonly target: THREE.WebGLRenderTarget;
  private readonly march: ShaderPass;
  private readonly field: Map<string, THREE.Uniform>;
  constructor(o: GroundMistOpts, noise: THREE.Data3DTexture, wake: THREE.Texture) {
    const vec4s = () => Array.from({ length: LIGHTS }, () => new THREE.Vector4());
    const uniforms = new Map<string, THREE.Uniform>([
      ['noiseVolume', new THREE.Uniform(noise)], ['wakeField', new THREE.Uniform(wake)],
      ['projInverse', new THREE.Uniform(new THREE.Matrix4())], ['viewWorld', new THREE.Uniform(new THREE.Matrix4())],
      ['eyePos', new THREE.Uniform(new THREE.Vector3())],
      ['boxMin', new THREE.Uniform(o.box.min.clone())], ['boxMax', new THREE.Uniform(o.box.max.clone())],
      ['mistTime', new THREE.Uniform(0)], ['mistAge', new THREE.Uniform(0)], ['mistAmount', new THREE.Uniform(0)],
      ['ambTop', new THREE.Uniform(new THREE.Color(o.ambient.top))], ['ambLow', new THREE.Uniform(new THREE.Color(o.ambient.low))],
      ['lightGain', new THREE.Uniform(o.lightGain ?? 1)],
      ['lightPos', new THREE.Uniform(vec4s())], ['lightCol', new THREE.Uniform(vec4s())], ['lightDir', new THREE.Uniform(vec4s())],
      ...Object.entries(o.uniforms ?? {}),
    ]);
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    });
    const size = new THREE.Uniform(new THREE.Vector2());
    super('GroundMist', RESOLVE, {
      attributes: EffectAttribute.DEPTH, blendFunction: BlendFunction.SET,
      uniforms: new Map<string, THREE.Uniform>([['mistBuffer', new THREE.Uniform(target.texture)], ['marchSize', size]]),
    });
    this.target = target;
    this.field = uniforms;
    uniforms.set('sceneDepth', new THREE.Uniform(null));
    uniforms.set('marchSize', size);
    this.march = new ShaderPass(new THREE.ShaderMaterial({
      uniforms: Object.fromEntries(uniforms),
      defines: { LIGHTS, STEPS: o.steps ?? 26, HEAVE: (o.heave ?? 0.8).toFixed(3), NEAR_CLEAR: (o.nearClear ?? 1.6).toFixed(3) },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: MARCH.replace('FIELD_CODE', o.field),
      depthWrite: false, depthTest: false, blending: THREE.NoBlending,
    }));
  }
  u<T>(name: string) { return this.field.get(name) as THREE.Uniform<T>; }
  override setDepthTexture(depth: THREE.Texture) { this.u<THREE.Texture>('sceneDepth').value = depth; }
  override setSize(width: number, height: number) {
    const size = mistSize(width, height);
    this.target.setSize(...size);
    this.u<THREE.Vector2>('marchSize').value.set(...size);
  }
  /** Read the current pose after the world pass, including guided camera motion. */
  camera?: THREE.Camera;
  override update(renderer: THREE.WebGLRenderer) {
    const cam = this.camera;
    if (!cam) return;
    this.u<THREE.Matrix4>('projInverse').value.copy(cam.projectionMatrixInverse);
    this.u<THREE.Matrix4>('viewWorld').value.copy(cam.matrixWorld);
    this.u<THREE.Vector3>('eyePos').value.setFromMatrixPosition(cam.matrixWorld);
    this.march.render(renderer, null, this.target);
  }
}

type SceneLight = THREE.PointLight | THREE.SpotLight;
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Vector3();

export class GroundMist {
  /** 0..1: how much of the mist there is (0 switches the pass off) */
  amount = 0;
  /** s since it started (its owner keeps it): the level's field reads it as `mistAge` */
  age = 0;
  readonly wake: MistWake;
  private readonly effect: GroundMistEffect;
  private readonly pass: EffectPass;
  private readonly noise = bakeNoise();
  private readonly box: THREE.Box3;
  private time = 0;
  private warm = 0;
  private picks: { l: SceneLight; score: number }[] = [];

  constructor(post: Post, private camera: THREE.Camera, o: GroundMistOpts) {
    this.box = o.box.clone();
    this.wake = new MistWake(new THREE.Vector2(o.box.min.x, o.box.min.z), new THREE.Vector2(o.box.max.x - o.box.min.x, o.box.max.z - o.box.min.z));
    this.effect = new GroundMistEffect(o, this.noise, this.wake.texture);
    this.effect.camera = camera;
    this.pass = post.addSceneEffect(this.effect);
  }

  /** a body moving through it: clears a disc and shoves the mist aside (only where it is low enough to touch) */
  stir(p: THREE.Vector3, radius: number, amount: number, vel?: THREE.Vector3) {
    if (p.y > this.box.max.y + 0.3 || p.y < this.box.min.y - 1 || !this.inside(p)) return;
    this.wake.stamp(p.x, p.z, radius, Math.min(1, amount), vel?.x ?? 0, vel?.z ?? 0);
  }
  /** a shot through it: a tunnel along the part of the line low enough to be in the mist */
  carve(from: THREE.Vector3, to: THREE.Vector3, radius = 0.35, amount = 0.8) {
    const len = from.distanceTo(to), n = Math.min(80, Math.ceil(len / (radius * 0.9)));
    _d.subVectors(to, from).divideScalar(Math.max(len, 1e-3));
    for (let i = 0; i <= n; i++) {
      _p.copy(from).addScaledVector(_d, (i / n) * len);
      if (_p.y < this.box.max.y && _p.y > this.box.min.y && this.inside(_p)) this.wake.stamp(_p.x, _p.z, radius, amount, _d.x * 6, _d.z * 6);
    }
  }
  private inside(p: THREE.Vector3) { return p.x > this.box.min.x && p.x < this.box.max.x && p.z > this.box.min.z && p.z < this.box.max.z; }

  /** every frame: the clock, the wake, the camera, and the lights near enough to glow in it */
  update(dt: number, lights: readonly SceneLight[]) {
    this.time += dt;
    const on = this.amount > 0.002;
    // compile it on the first frames (behind the level's fade-in), then switch it off until it is needed
    this.pass.enabled = on || this.warm < 2;
    this.warm++;
    if (!this.pass.enabled) return;
    this.wake.update(dt);
    this.wake.upload();
    const e = this.effect;
    e.u<number>('mistTime').value = this.time;
    e.u<number>('mistAge').value = this.age;
    e.u<number>('mistAmount').value = this.amount;
    this.pickLights(lights);
  }

  /** the brightest lights on the mist, nearest first: their colour, reach and cone go to the shader */
  private pickLights(lights: readonly SceneLight[]) {
    const eye = _c.setFromMatrixPosition(this.camera.matrixWorld);
    this.picks.length = 0;
    for (const l of lights) {
      if (!l.visible || l.intensity <= 0) continue;
      l.getWorldPosition(_p);
      const toBox = this.box.distanceToPoint(_p);
      if (l.distance > 0 && toBox > l.distance) continue;
      this.picks.push({ l, score: l.intensity / (1 + toBox * toBox) / (1 + 0.01 * _p.distanceToSquared(eye)) });
    }
    this.picks.sort((a, b) => b.score - a.score);
    const pos = this.effect.u<THREE.Vector4[]>('lightPos').value, col = this.effect.u<THREE.Vector4[]>('lightCol').value, dir = this.effect.u<THREE.Vector4[]>('lightDir').value;
    for (let i = 0; i < LIGHTS; i++) {
      const pick = this.picks[i];
      if (!pick) { pos[i]!.set(0, 0, 0, 0); continue; }
      const l = pick.l;
      l.getWorldPosition(_p);
      pos[i]!.set(_p.x, _p.y, _p.z, l.distance > 0 ? l.distance : 40);
      col[i]!.set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, 0);
      if ((l as THREE.SpotLight).isSpotLight) {
        const s = l as THREE.SpotLight;
        s.target.getWorldPosition(_d).sub(_p).normalize();
        dir[i]!.set(_d.x, _d.y, _d.z, Math.cos(s.angle));
      } else dir[i]!.set(0, -1, 0, -2);
    }
  }

  dispose() { this.noise.dispose(); this.wake.dispose(); }
}
