// The patterns inside ice, generated once and shared by every ice surface. Each channel is a separate layer, so a shader
// can lay them at different depths and slide them past each other as the eye moves. What is in each: ice-patterns.ts.
import * as THREE from 'three';
import { commission, fill } from '../painters';

const made = new Map<string, THREE.DataTexture>();
const pattern = (kind: 'ice' | 'rime' | 'ripple', n: number, name: string) => {
  const had = made.get(kind); if (had) return had;
  const t = new THREE.DataTexture(null, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.name = name;
  made.set(kind, t);
  commission({ kind: 'pattern', name: kind }, [t], ({ px }) => fill(t, px!));
  return t;
};
/** R: long branching cracks, as a distance. G: a web of hairlines, as a distance. B: milky cloud. A: scuffs and grain on the surface. */
export const iceDetail = () => pattern('ice', 1024, 'Ice detail');
/** Hoarfrost. RG: its slope. B: its height, with rounded clumps and deep hollows. A: feather crystals lying over it. */
export const rimeDetail = () => pattern('rime', 1024, 'Rime detail');
/** Still-water wavelets. RG: slope. B: caustic web, sharp where light gathers. A: soft noise. */
export const rippleDetail = () => pattern('ripple', 512, 'Ripple detail');

/** Order all three before the level is built. They are the longest jobs there are, and would else be asked for by the last shaders. */
export const orderIce = () => { iceDetail(); rimeDetail(); rippleDetail(); };

let photo: THREE.Texture | null = null;
/** Photographed patterns, baked by scripts/ice-photos.ts. R: cracks and cloud in lake ice (about 4 m a repeat). G: thick
 *  hoarfrost (1.5 m). B: ice on a cooling coil (2 m). Black until it has loaded: everything still works without it. */
export function icePhoto() {
  if (photo) return photo;
  photo = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/ice/photo.avif`);
  photo.wrapS = photo.wrapT = THREE.RepeatWrapping;
  photo.anisotropy = 8;
  photo.name = 'Ice photographs';
  return photo;
}
