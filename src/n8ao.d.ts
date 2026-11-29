declare module 'n8ao' {
  import type { Pass } from 'postprocessing';
  import type * as THREE from 'three';
  export class N8AOPostPass extends Pass {
    constructor(scene: THREE.Scene, camera: THREE.Camera, width?: number, height?: number);
    configuration: Record<string, unknown> & { aoRadius: number; distanceFalloff: number; intensity: number; aoSamples: number; denoiseSamples: number; halfRes: boolean; gammaCorrection: boolean };
    setSize(w: number, h: number): void;
  }
}
