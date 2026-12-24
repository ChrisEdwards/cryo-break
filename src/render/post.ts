import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect,
  ChromaticAberrationEffect, SMAAEffect, NoiseEffect, BlendFunction, KernelSize, ClearPass, Effect, Pass,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { T } from '../tuning';
import { guardBloom } from './bloom-guard';
import { outputLargerThan } from './output-size';

/** display gamma after tone mapping: the BRIGHTNESS setting (lifts shadows without washing out highlights) */
class GammaEffect extends Effect {
  constructor() {
    super('GammaEffect', /* glsl */ `uniform float gamma;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { outputColor = vec4(pow(max(inputColor.rgb, 0.0), vec3(1.0 / gamma)), inputColor.a); }`,
    { uniforms: new Map([['gamma', new THREE.Uniform(1)]]) });
  }
}

/** scene exposure before tone mapping: each zone sets its own (the med-deck is bright, the cold store misty-bright).
 *  `rich` gives back the colour and contrast that AgX takes from a warm, saturated place: 0 for none, 1 for a garden. */
class ExposureEffect extends Effect {
  constructor() {
    super('ExposureEffect', /* glsl */ `uniform float exposure, rich;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb * exposure; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(c, max(vec3(0.0), mix(vec3(l), c, 1.45)) * pow(max(l, 1e-4) / 0.18, 0.2), rich);
        outputColor = vec4(c, inputColor.a);
      }`,
    { uniforms: new Map([['exposure', new THREE.Uniform(1)], ['rich', new THREE.Uniform(0)]]) });
  }
}

/** near-death look: drains colour, darkens and reddens the edges, throbbing with the heartbeat */
class CriticalEffect extends Effect {
  constructor() {
    super('CriticalEffect', /* glsl */ `uniform float amount; uniform float pulse;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(c, vec3(l), amount * 0.75);
        vec2 d = uv - 0.5; float r = length(d * vec2(1.25, 1.0));
        float edge = smoothstep(0.25, 0.85, r);
        c *= 1.0 - edge * amount * (0.55 + 0.25 * pulse);
        c += vec3(0.42, 0.015, 0.02) * edge * edge * amount * (0.25 + 0.6 * pulse);
        outputColor = vec4(c, inputColor.a);
      }`,
    { uniforms: new Map([['amount', new THREE.Uniform(0)], ['pulse', new THREE.Uniform(0)]]) });
  }
}

export class Post {
  composer: EffectComposer;
  private ca: ChromaticAberrationEffect;
  private caAmt = 0;
  bloom: BloomEffect;
  private gamma = new GammaEffect();
  private critical = new CriticalEffect();
  private exposureFx = new ExposureEffect();
  private noise!: NoiseEffect;
  private caOn = true;
  private vig: VignetteEffect;
  private focusK = -1;
  ao: { configuration: Record<string, unknown>; setSize(w: number, h: number): void } | null = null;
  constructor(public renderer: THREE.WebGLRenderer, scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private quality: 'high' | 'medium' | 'low', vmScene?: THREE.Scene, vmCam?: THREE.Camera, samples = 0) {
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
    this.composer.addPass(new RenderPass(scene, camera));
    if (quality !== 'low') {
      const ao = new N8AOPostPass(scene, camera, innerWidth, innerHeight);
      ao.configuration.aoRadius = 1.6; ao.configuration.distanceFalloff = 0.6; ao.configuration.intensity = 2.6;
      ao.configuration.aoSamples = quality === 'high' ? 16 : 8; ao.configuration.denoiseSamples = 4; ao.configuration.halfRes = this.halfResAo();
      ao.configuration.gammaCorrection = false;
      this.composer.addPass(ao); this.ao = ao;
    }
    if (vmScene && vmCam) {
      // first-person weapons: own pass, own FOV, depth cleared so they never clip into walls
      this.composer.addPass(new ClearPass(false, true, false));
      const vp = new RenderPass(vmScene, vmCam); vp.clearPass.enabled = false; vp.ignoreBackground = true;
      this.composer.addPass(vp);
    }
    this.bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.2, intensity: 1.1, radius: 0.72, kernelSize: KernelSize.LARGE }); guardBloom(this.bloom);
    this.ca = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0, 0), radialModulation: true, modulationOffset: 0.25 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    const vig = new VignetteEffect({ offset: 0.3, darkness: 0.62 }); this.vig = vig;
    const noise = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SCREEN }); noise.blendMode.opacity.value = 0.18; this.noise = noise;
    this.composer.addPass(new EffectPass(camera, this.bloom, this.ca));
    this.composer.addPass(new EffectPass(camera, this.exposureFx, tone, this.critical, this.gamma, vig, noise, new SMAAEffect()));
    if (samples && quality === 'high') this.sample(samples);
  }
  private plain: THREE.WebGLRenderTarget | null = null;
  /** Several edge samples a pixel for the world, and for nothing else. The composer passes two buffers back and forth, so
   *  without this the passes after the world would write whole pictures into the sampled one and pay for its resolve again. */
  private sample(samples: number) {
    const world = this.composer.inputBuffer;
    world.samples = samples;
    const plain = this.plain = world.clone();
    plain.samples = 0; plain.depthTexture = null; plain.texture.name = 'EffectComposer.Plain';
    let moved = false; // the picture has left the sampled buffer this frame
    const wrap = (pass: Pass, first = false) => {
      const draw = pass.render.bind(pass);
      pass.render = (renderer, input, output, ...rest) => {
        if (first) moved = false;
        const back = output === world && pass.needsSwap && !pass.renderToScreen;
        draw(renderer, input === world && moved ? plain : input, back ? plain : output, ...rest);
        if (back) moved = true;
      };
    };
    this.composer.passes.forEach((pass, i) => wrap(pass, i === 0));
    const add = this.composer.addPass.bind(this.composer);
    this.composer.addPass = (pass: Pass, at?: number) => { wrap(pass); add(pass, at); };
  }
  /** an effect on the world itself (it sees the scene's depth), drawn before the first-person weapon and the bloom:
   *  ground mist (render/groundmist.ts). Returns its pass, to switch on and off */
  addSceneEffect(effect: Effect): EffectPass {
    const pass = new EffectPass(this.camera, effect);
    this.composer.addPass(pass, this.ao ? 2 : 1);
    return pass;
  }
  aberration(a: number) { if (this.caOn) this.caAmt = Math.min(1.5, this.caAmt + a); }
  configure(o: { gamma: number; bloom: number; grain: boolean; aberration: boolean; ao: boolean }) {
    (this.gamma.uniforms.get('gamma') as THREE.Uniform<number>).value = o.gamma;
    this.bloom.intensity = 1.1 * o.bloom;
    this.noise.blendMode.opacity.value = o.grain ? 0.18 : 0;
    this.caOn = o.aberration; if (!o.aberration) this.caAmt = 0;
    if (this.ao) (this.ao as unknown as { enabled: boolean }).enabled = o.ao;
  }
  setCritical(amount: number, pulse: number) {
    (this.critical.uniforms.get('amount') as THREE.Uniform<number>).value = amount;
    (this.critical.uniforms.get('pulse') as THREE.Uniform<number>).value = pulse;
  }
  /** a guided moment's focus: the edges of the frame sink a little further into shadow (0 = normal) */
  setFocus(k: number) {
    if (Math.abs(k - this.focusK) < 1e-3) return;
    this.focusK = k;
    this.vig.darkness = 0.62 + k * T.guided.focus; this.vig.offset = 0.3 - k * 0.06;
  }
  setExposure(e: number, rich = 0) { this.exposureFx.uniforms.get('exposure')!.value = e; this.exposureFx.uniforms.get('rich')!.value = rich; }
  private halfResAo() {
    return this.quality !== 'high' || outputLargerThan(T.render.fullResAoPixels);
  }
  setSize(w: number, h: number) {
    if (this.ao) this.ao.configuration.halfRes = this.halfResAo();
    this.composer.setSize(w, h);
    const { width, height } = this.composer.inputBuffer; this.plain?.setSize(width, height);
  }
  /** Start on the shaders of every pass, so that the first picture doesn't wait for them one after another. */
  async compile(pause: (left: number) => Promise<unknown>) {
    const { renderer } = this, found = new Set<THREE.ShaderMaterial>(), seen = new Set<unknown>(), last = this.composer.passes.at(-1);
    // Passes keep their materials (and passes of their own) in fields that differ from one to the next.
    const search = (o: unknown, deep: number) => {
      if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
      const m = o as { isShaderMaterial?: boolean; isObject3D?: boolean; isTexture?: boolean }; if (m.isShaderMaterial) { found.add(o as THREE.ShaderMaterial); return; }
      if (m.isObject3D) { search((o as THREE.Mesh).material, 1); return; }
      if (!deep || m.isTexture || ArrayBuffer.isView(o)) return;
      for (const v of o instanceof Map || Array.isArray(o) ? o.values() : Object.values(o)) search(v, deep - 1);
    };
    const triangle = new THREE.BufferGeometry(); triangle.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); triangle.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
    const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(), target = new THREE.WebGLRenderTarget(1, 1), was = renderer.getRenderTarget();
    for (const pass of this.composer.passes) search(pass, 4);
    const onScreen = (last as unknown as { fullscreenMaterial?: THREE.ShaderMaterial } | undefined)?.fullscreenMaterial;
    let left = found.size;
    for (const m of found) {
      const quad = new THREE.Mesh(triangle, m);
      renderer.setRenderTarget(m === onScreen ? null : target);
      try { renderer.compile(quad, camera, scene); } finally { renderer.setRenderTarget(was); }
      await pause(--left);
    }
    target.dispose(); triangle.dispose();
  }
  /** free the render targets and passes (a new level brings a new scene, and a new Post to draw it) */
  dispose() {
    this.composer.dispose(); this.plain?.dispose();
    // N8AO's dispose leaves its own textures (blue noise, AO targets) behind: free whatever it still holds
    // (duck-typed: n8ao may be bundled against its own copy of three, so instanceof can miss)
    type Disposable = { dispose?: () => void; isTexture?: boolean; isRenderTarget?: boolean; isWebGLRenderTarget?: boolean };
    const ao = this.ao as unknown as Record<string, Disposable | null> | null;
    if (ao) for (const [k, v] of Object.entries(ao)) if (v && typeof v.dispose === 'function' && (v.isTexture || v.isRenderTarget || v.isWebGLRenderTarget || k === 'depthMipAtlas')) v.dispose();
  }
  render(dt: number) {
    this.caAmt = Math.max(0, this.caAmt - dt * 3);
    const o = 0.0006 + this.caAmt * 0.006;
    this.ca.offset.set(o, o * 0.6);
    this.composer.render(dt);
  }
}
