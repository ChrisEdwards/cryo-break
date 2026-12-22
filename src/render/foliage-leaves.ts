import * as THREE from 'three';
import { ATLAS_HEIGHT, ATLAS_WIDTH } from './foliage-blades';
import { commission } from './painters';

export { BLADES, type Blade } from './foliage-blades';

/** Every blade, live and frozen, in one colour map and one of relief. */
export function bladeAtlas() {
  const texture = (colorSpace: string) => {
    const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    tex.colorSpace = colorSpace;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true; tex.anisotropy = 4;
    return tex;
  };
  const map = texture(THREE.SRGBColorSpace), normalMap = texture(THREE.NoColorSpace);
  commission({ kind: 'blades' }, [map, normalMap], ({ rgba, relief }) => {
    for (const [t, data] of [[map, rgba], [normalMap, relief]] as const) { Object.assign(t.image, { data, width: ATLAS_WIDTH, height: ATLAS_HEIGHT }); t.needsUpdate = true; }
  });
  return { map, normalMap };
}

/** Cambered grid with rolled edges. Local +Y runs from the petiole to the tip. */
export function bladeGeometry(narrow: boolean, compact = false, segments?: [across: number, along: number]) {
  const geometry = new THREE.PlaneGeometry(1, 1, segments?.[0] ?? (compact ? 1 : narrow ? 2 : 4),
    segments?.[1] ?? (compact ? 1 : narrow ? 4 : 6)).translate(0, 0.5, 0);
  const pos = geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, Math.sin(y * Math.PI) * (0.18 - x * x * 0.65) - y * y * 0.12 + x * Math.sin(y * 5) * 0.14);
  }
  geometry.computeVertexNormals();
  return geometry;
}
