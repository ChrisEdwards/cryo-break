// A picture goes to the graphics card when something wearing it is first drawn, all of its owner's pictures in that frame: the Titan's
// skin is three of 3072 x 3072, 113 MB, and cost 80 ms as it walked in. This sends a level's pictures ahead, one at a time.
import * as THREE from 'three';

const size = (t: THREE.Texture) => { const i = t.image as { width?: number; height?: number; depth?: number } | undefined; return (i?.width ?? 0) * (i?.height ?? 0) * (i?.depth ?? 1); };

/** The pictures a scene's materials wear that the card hasn't got, the biggest first: what is left for play is small. */
export function unsent(renderer: THREE.WebGLRenderer, scene: THREE.Scene): THREE.Texture[] {
  const all = new Map<unknown, THREE.Texture>();
  const look = (t: unknown) => {
    const p = t as THREE.Texture | null;
    if (!p?.isTexture || p.isRenderTargetTexture || !p.version || !p.source.dataReady || !size(p) || all.has(p.source)) return;
    if ((renderer.properties.get(p) as { __version?: number }).__version !== p.version) all.set(p.source, p);
  };
  scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) for (const v of Object.values(m)) look(v); });
  return [...all.values()].sort((a, b) => size(b) - size(a));
}

export class Uploads {
  private queue: THREE.Texture[];
  constructor(private renderer: THREE.WebGLRenderer, scene: THREE.Scene) { this.queue = unsent(renderer, scene); }
  get left() { return this.queue.length; }
  /** Send the next one. */
  step() {
    const t = this.queue.shift();
    if (t && (this.renderer.properties.get(t) as { __version?: number }).__version !== t.version) this.renderer.initTexture(t); // (it may have come into view first, or been thrown away with its owner)
  }
  dispose() { this.queue = []; }
}
