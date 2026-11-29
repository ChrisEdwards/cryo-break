import * as THREE from 'three';
import { RECIPES, type MatName } from './recipes';
import { clearNoiseCache, releaseSurfPool } from './noise';

export type { MatName };
export { frostify } from './frost';
export { createEnvironment } from './environment';

type Mat = THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;

/** 1 UV unit = 2 m; textures tile with RepeatWrapping. */
function makeTexture(data: Uint8ClampedArray, size: number, srgb: boolean, aniso: number): THREE.DataTexture {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const ENV = 0.6;

/**
 * Generates every procedural PBR set (albedo + normal + packed ORM: R=AO, G=roughness,
 * B=metalness) and builds the materials. Synchronous, roughly 1 s on an M1.
 * Material scalar roughness/metalness are 1 so the maps carry the real values.
 */
export function createMaterials(renderer: THREE.WebGLRenderer): Record<MatName, Mat> {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const out = {} as Record<MatName, Mat>;
  for (const name of Object.keys(RECIPES) as MatName[]) {
    const px = RECIPES[name]();
    const map = makeTexture(px.albedo, px.size, true, aniso);
    const normalMap = makeTexture(px.normal, px.size, false, aniso);
    const orm = makeTexture(px.orm, px.size, false, aniso);
    const common = { map, normalMap, normalScale: new THREE.Vector2(1, 1), envMapIntensity: ENV };
    const pbr = { ...common, roughness: 1, metalness: 1, roughnessMap: orm, metalnessMap: orm, aoMap: orm, aoMapIntensity: 1 };
    let m: Mat;
    switch (name) {
      case 'ice':
        m = new THREE.MeshPhysicalMaterial({
          ...common, roughness: 1, metalness: 0, roughnessMap: orm, aoMap: orm,
          ior: 1.31, specularIntensity: 1, clearcoat: 0.25, clearcoatRoughness: 0.12,
          transmission: 0, thickness: 0.6, attenuationColor: new THREE.Color(0x9ad8ff), attenuationDistance: 1.5,
          emissive: new THREE.Color(0x5fe3f0), emissiveIntensity: 0.03, envMapIntensity: 0.9,
        });
        break;
      case 'glass':
        m = new THREE.MeshPhysicalMaterial({
          ...common, roughness: 1, metalness: 0, roughnessMap: orm, color: new THREE.Color(0xd8ecff),
          transparent: true, opacity: 0.25, ior: 1.5, transmission: 0, depthWrite: false, envMapIntensity: 1.2,
        });
        break;
      default:
        m = new THREE.MeshStandardMaterial(pbr);
    }
    m.name = name;
    out[name] = m;
  }
  clearNoiseCache();
  releaseSurfPool();
  return out;
}
