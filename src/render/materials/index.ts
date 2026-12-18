import * as THREE from 'three';
import { RECIPES, type MatName } from './recipes';
import { FOUNDRY_RECIPES, FOUNDRY_MACRO, type FoundryPixels } from './recipes-foundry';
import { FARM_RECIPES, QUILT_SPAN, type FarmMat } from './recipes-farm';
import { VAULT_RECIPES, VAULT_MACRO } from './recipes-vault';
import { frostify, FROST } from './frost';
import { clearNoiseCache, releaseSurfPool } from './noise';
import { applyMacro, type MacroOpts } from './macro';
import { createDecals } from './decals';
import { createAtlases } from './atlas';

export type { MatName };
export { frostify, FROST } from './frost';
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

/** which surfaces get world-space macro variation, and how much of each layer (tone, wall grime, floor wet, wear) */
const MACRO: Partial<Record<MatName, MacroOpts>> = {
  hull: { tone: 0.35, grime: 0.4, wet: 0 }, hullDark: { tone: 0.3, grime: 0.35, wet: 0 },
  floor: { tone: 0.3, grime: 0.3, wet: 0.7, wear: 0.3 }, grate: { tone: 0.25, grime: 0.2, wet: 0.3 },
  tileWhite: { tone: 0.18, grime: 0.3, wet: 0.5 }, concrete: { tone: 0.35, grime: 0.4, wet: 0.8 },
  rubberTile: { tone: 0.2, grime: 0.25, wet: 0.6, wear: 0.4 }, lino: { tone: 0.12, grime: 0.25, wet: 0.35, wear: 0.4 },
  deckPaint: { tone: 0.3, grime: 0.35, wet: 0.6, wear: 0.3 }, padded: { tone: 0.3, grime: 0.5, wet: 0 },
  vent: { tone: 0.25, grime: 0.4, wet: 0 }, paintTeal: { tone: 0.25, grime: 0.4, wet: 0 }, paintCream: { tone: 0.2, grime: 0.4, wet: 0 },
  steel: { tone: 0.15, grime: 0.2, wet: 0.2 },
  medPanel: { tone: 0.12, grime: 0.16, wet: 0 }, medEpoxy: { tone: 0.2, grime: 0.12, wet: 0.15, wear: 0.28 },
  medGrip: { tone: 0.23, grime: 0.16, wet: 0, wear: 0.28 },
  farmClad: { tone: 0.22, grime: 0.42, wet: 0 },
};

/**
 * Generates every procedural PBR set (albedo + normal + packed ORM: R=AO, G=roughness,
 * B=metalness) and builds the materials. Synchronous, roughly 1 s on an M1.
 * Material scalar roughness/metalness are 1 so the maps carry the real values.
 */
export function createMaterials(renderer: THREE.WebGLRenderer): Record<MatName, Mat> {
  aniso = renderer.capabilities.getMaxAnisotropy();
  const out = {} as Record<MatName, Mat>;
  for (const name of BASE) out[name] = makeMaterial(name);
  Object.assign(out, createDecals(), createAtlases());
  clearNoiseCache();
  releaseSurfPool();
  return out;
}

/** the station set every level shares, generated at boot. Everything else in RECIPES is made the first time a level asks. */
const BASE: MatName[] = ['hull', 'hullDark', 'floor', 'grate', 'steel', 'hazard', 'tileWhite', 'ice', 'glass', 'pipe', 'robotArmor', 'robotDark', 'rubber', 'concrete', 'rubberTile', 'lino', 'deckPaint', 'padded', 'vent', 'paintTeal', 'paintCream'];
let aniso = 8;

/**
 * Make sure every named material exists in the shared set (a level's own surfaces: firebrick, slag, cast iron...).
 * Generated once, on the level load that first needs them, then kept for the session. Returns the ones it made.
 */
export function ensureMaterials(mats: Record<string, THREE.Material>, names: Iterable<string>): THREE.Material[] {
  const made: THREE.Material[] = [];
  for (const n of names) {
    if (mats[n]) continue;
    // 'castIron~f': the furnace hall's frosted copy (thaws when the furnace is lit); '~c': frosted for good (cold zones)
    const [base, f] = n.split('~') as [string, string | undefined];
    if (f) {
      if (!mats[base]) ensureMaterials(mats, [base]);
      const src = mats[base] as THREE.MeshStandardMaterial | undefined;
      if (!src) continue;
      const m = frostify(src, f === 'f' ? FROST.hall : FROST.cold); m.name = n;
      mats[n] = m; made.push(m); continue;
    }
    if (n in RECIPES || n in FOUNDRY_RECIPES || n in VAULT_RECIPES || n in FARM_RECIPES) { const m = makeMaterial(n as MatName); mats[n] = m; made.push(m); }
  }
  if (made.length) { clearNoiseCache(); releaseSurfPool(); }
  return made;
}

function makeMaterial(name: MatName): Mat {
  {
    const px: FoundryPixels = name in FARM_RECIPES ? FARM_RECIPES[name as FarmMat]() : name in FOUNDRY_RECIPES ? FOUNDRY_RECIPES[name as keyof typeof FOUNDRY_RECIPES]() : name in VAULT_RECIPES ? VAULT_RECIPES[name as keyof typeof VAULT_RECIPES]() : RECIPES[name as keyof typeof RECIPES]();
    const map = makeTexture(px.albedo, px.size, true, aniso);
    const normalMap = makeTexture(px.normal, px.size, false, aniso);
    const orm = makeTexture(px.orm, px.size, false, aniso);
    if (name in FARM_RECIPES) {
      // The cladding is mapped by its own geometry: one repeat per four panels and one girt bay.
      const repeat = name === 'farmQuilt' ? 2 / QUILT_SPAN : name === 'farmFloor' ? 0.25 : name === 'farmClad' ? 1 : 0.5;
      for (const texture of [map, normalMap, orm]) texture.repeat.setScalar(repeat);
    }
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
        m = new THREE.MeshStandardMaterial(name === 'medTextile' ? { ...pbr, side: THREE.DoubleSide } : pbr);
    }
    m.name = name;
    if (px.emissive) { m.emissiveMap = makeTexture(px.emissive, px.size, true, aniso); m.emissive = new THREE.Color(1, 1, 1); m.emissiveIntensity = 2.2; }
    const macro = MACRO[name] ?? FOUNDRY_MACRO[name as keyof typeof FOUNDRY_MACRO] ?? VAULT_MACRO[name as keyof typeof VAULT_MACRO];
    if (macro && m instanceof THREE.MeshStandardMaterial) applyMacro(m, macro);
    return m;
  }
}
