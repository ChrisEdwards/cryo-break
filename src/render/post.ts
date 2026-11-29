import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect,
  ChromaticAberrationEffect, SMAAEffect, NoiseEffect, BlendFunction, KernelSize, ClearPass,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

export class Post {
  composer: EffectComposer;
  private ca: ChromaticAberrationEffect;
  private caAmt = 0;
  bloom: BloomEffect;
  ao: { configuration: Record<string, unknown>; setSize(w: number, h: number): void } | null = null;
  constructor(public renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, quality: 'high' | 'medium' | 'low', vmScene?: THREE.Scene, vmCam?: THREE.Camera) {
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
    this.composer.addPass(new RenderPass(scene, camera));
    if (quality !== 'low') {
      const ao = new N8AOPostPass(scene, camera, innerWidth, innerHeight);
      ao.configuration.aoRadius = 1.6; ao.configuration.distanceFalloff = 0.6; ao.configuration.intensity = 2.6;
      ao.configuration.aoSamples = quality === 'high' ? 16 : 8; ao.configuration.denoiseSamples = 4; ao.configuration.halfRes = quality !== 'high';
      ao.configuration.gammaCorrection = false;
      this.composer.addPass(ao); this.ao = ao;
    }
    if (vmScene && vmCam) {
      // first-person weapons: own pass, own FOV, depth cleared so they never clip into walls
      this.composer.addPass(new ClearPass(false, true, false));
      const vp = new RenderPass(vmScene, vmCam); vp.clearPass.enabled = false; vp.ignoreBackground = true;
      this.composer.addPass(vp);
    }
    this.bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.85, luminanceSmoothing: 0.2, intensity: 1.35, radius: 0.72, kernelSize: KernelSize.LARGE });
    this.ca = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0, 0), radialModulation: true, modulationOffset: 0.25 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    const vig = new VignetteEffect({ offset: 0.3, darkness: 0.62 });
    const noise = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SCREEN }); noise.blendMode.opacity.value = 0.18;
    this.composer.addPass(new EffectPass(camera, this.bloom, this.ca));
    this.composer.addPass(new EffectPass(camera, tone, vig, noise, new SMAAEffect()));
  }
  aberration(a: number) { this.caAmt = Math.min(1.5, this.caAmt + a); }
  setSize(w: number, h: number) { this.composer.setSize(w, h); }
  render(dt: number) {
    this.caAmt = Math.max(0, this.caAmt - dt * 3);
    const o = 0.0006 + this.caAmt * 0.006;
    this.ca.offset.set(o, o * 0.6);
    this.composer.render(dt);
  }
}
