import * as THREE from 'three';
import type { V3 } from '../game/level';
import { segSegClosest } from '../game/assist';
import { bladeAtlas, bladeGeometry } from './foliage-leaves';
import { growPlant, hangs, PLANT_HEIGHT, plantRandom, type PlantPart, type PlantPartKind, type Species } from './foliage-species';
import { LivingPlants, type LivingDef } from './foliage-living/living';
import { HeroPool, type HeroInstance, type HeroKind, type HeroRef } from './foliage-hero';

interface FoliageClimate {
  frozen?: boolean;
  /** World-space airflow along X/Z, in metres of tip deflection. */
  wind?: [x: number, z: number];
}

export interface FoliageBedDef extends FoliageClimate {
  species: Species;
  /** Centre of the planting surface, at the roots. Moss spreads in the local XY plane, facing +Z. */
  pos: V3;
  size: [width: number, depth: number];
  layout: [columns: number, rows: number];
  height?: number;
  yaw?: number;
  seed?: number;
}

export interface FoliagePlanting {
  species: Species;
  pos: V3;
  /** Height for upright crops, drop length for a hanging crop. */
  height: number;
  yaw: number;
  seed: number;
  /** Horizontal growth relative to height, useful when hanging above service clearance. */
  spread?: number;
  /** An optional independently culled detail batch; all base blades still share the sector buffer. */
  detailBatch?: string;
}

export interface FoliageClusterDef extends FoliageClimate {
  /** A visibility-zone anchor for the whole cluster. */
  pos: V3;
  /** Explicit plant positions, sharing batches for all trays in this cluster. */
  plantings: FoliagePlanting[];
  /** Lightweight leaf and stem geometry for canopies drawn across a large space. */
  compact?: boolean;
  /** Frozen clusters only: stream full-detail plants (whole leaves, six-sided stems, tendrils, pods, blossoms) into a
   * shared pool near the eye, cross-faded with the base version (foliage-hero.ts). */
  hero?: boolean;
}

/** Crops of the original kit: a bed or a cluster of single plants. A `LivingDef` is a garden (foliage-living/). */
type CropDef = FoliageBedDef | FoliageClusterDef;
export type FoliageDef = CropDef | LivingDef;

export interface FoliageBody { pos: THREE.Vector3; centerY: number; halfH: number; radius: number }
type Uniform<T> = { value: T };
const NEAR = 12, FAR = 22, MOTION_PAD = 0.68;
const DEBRIS_CAPACITY = 144, FRAGMENTS_PER_FRAME = 84;
const KINDS: PlantPartKind[] = ['blade', 'stem', 'fruit'];
const UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const clamp = THREE.MathUtils.clamp;
const WIND_DEFAULT: [number, number] = [0.069, 0.026];

interface Batch {
  mesh: THREE.InstancedMesh;
  bend: THREE.InstancedBufferAttribute;
  health: THREE.InstancedBufferAttribute;
  detail: boolean;
}
interface Part extends PlantPart { batch?: Batch; normal?: THREE.Vector3; slot: number; cut: boolean; heroRef?: HeroRef }
interface Plant {
  root: THREE.Vector3; bounds: THREE.Box3; parts: Part[];
  span: number; phase: number; bend: THREE.Vector2;
  detailBatch?: string;
}
interface Bed {
  root: THREE.Group; def: CropDef; plants: Plant[]; batches: Batch[]; bounds: THREE.Box3; wind: THREE.Vector2;
}
interface Shard {
  pos: THREE.Vector3; vel: THREE.Vector3; spin: THREE.Vector3; angles: THREE.Euler;
  scale: THREE.Vector3; life: number; floor: number; frozen: boolean;
}

function patchMaterial(
  material: THREE.Material, kind: PlantPartKind, clock: Uniform<number>, pool: HeroPool | null, shadow = false, hero = false,
) {
  const blade = kind === 'blade';
  material.customProgramCacheKey = () => `hydroponics-${kind}-${shadow ? 'depth' : 'pbr'}${hero ? '-hero' : pool && !shadow ? '-yields' : ''}`;
  // Shadows always come from the base cards: in a depth pass the "eye" is the lamp, so distance means nothing there.
  const tiered = !!pool && !shadow;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.foliageTime = clock;
    if (tiered) shader.uniforms.foliageResidency = pool.residency;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      uniform float foliageTime;
      ${tiered ? `uniform sampler2D foliageResidency;
      varying float vHeroCover;` : ''}
      attribute vec4 plantAnchor;
      attribute vec4 plantStyle;
      attribute vec2 plantWind;
      attribute vec2 plantBend;
      attribute float plantHealth;
      varying vec4 vPlantStyle;
      varying float vPlantHealth;
      varying float vPlantDistance;
      varying vec3 vPlantSurface;`);
    if (blade) shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      float tile = plantStyle.x;
      vec2 atlasUV = (vec2(mod(tile, 4.0), floor(tile / 4.0)) + uv) / vec2(4.0, 8.0);
      vMapUv = atlasUV;
      #ifdef USE_NORMALMAP
        vNormalMapUv = atlasUV;
      #endif`);
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPlantStyle = plantStyle;
      vPlantHealth = plantHealth;
      vPlantDistance = distance(cameraPosition, plantAnchor.xyz);
      vPlantSurface = position;
      #if ${hero && blade ? 1 : 0}
        // Full leaves cup toward their midrib and ruffle at the margin; lettuce ruffles hardest, petals only cup.
        float leafKind = floor(plantStyle.x * 0.5 + 0.01);
        float across = clamp(abs(position.x) * 2.0, 0.0, 1.0), along = clamp(position.y, 0.0, 1.0);
        float ruffle = leafKind < 0.5 ? 0.15 : leafKind > 12.5 ? 0.0 : 0.035;
        float cup = leafKind > 12.5 ? 0.32 : leafKind > 10.5 ? 0.2 : 0.1;
        transformed.z += across * across * cup * sin(along * 3.14159)
          + ruffle * across * across * across * sin(along * 15.0 + plantStyle.w * 5.0 + position.x * 7.0) * (0.4 + along);
      #endif
      vec3 localWorld = (instanceMatrix * vec4(position, 1.0)).xyz;
      float flex = clamp((localWorld.y - plantAnchor.y) / plantAnchor.w, 0.0, 1.25);
      float phase = plantStyle.w;
      float wave = 0.62 * sin(foliageTime * 2.35 + phase + localWorld.y * 0.86)
                 + 0.38 * sin(foliageTime * 4.12 + phase * 0.67);
      vec2 sway = plantWind * wave * flex * (0.38 + flex * 0.65);
      if (plantStyle.y < 0.5) sway += plantBend * min(1.0, flex * 2.5);
      vec3 deflect = vec3(sway.x, 0.0, sway.y);
      transformed += vec3(
        dot(deflect, instanceMatrix[0].xyz) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz),
        dot(deflect, instanceMatrix[1].xyz) / dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz),
        dot(deflect, instanceMatrix[2].xyz) / dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz));
      if (plantHealth < 0.5) transformed = vec3(0.0);
      ${tiered ? `
        // How much of this plant the hero tier draws: how far its chunk has faded in.
        // plantStyle.z holds the detail bit, then the chunk number plus one (zero: no hero version).
        int heroChunk = int(floor(plantStyle.z * 0.5 + 0.01)) - 1;
        vHeroCover = heroChunk < 0 ? 0.0 : texelFetch(foliageResidency, ivec2(heroChunk, 0), 0).r;
        // Skip the work for a plant wholly in the other tier.
        if (${hero ? 'vHeroCover <= 0.0' : 'vHeroCover >= 1.0'}) transformed = vec3(0.0);` : ''}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      ${tiered ? 'varying float vHeroCover;' : ''}
      varying vec4 vPlantStyle;
      varying float vPlantHealth;
      varying float vPlantDistance;
      varying vec3 vPlantSurface;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      if (vPlantHealth < 0.5) discard;
      {
        // Screen-space ordered dithering keeps each transition stable as airflow animates the cards. The hero and
        // base tiers test the same threshold from opposite sides, so each pixel of a plant is drawn by exactly one.
        vec2 pixel = floor(gl_FragCoord.xy);
        float threshold = (mod(2.0 * pixel.x + 3.0 * pixel.y, 4.0) * 4.0
          + mod(floor(pixel.x / 2.0) + 2.0 * floor(pixel.y / 2.0), 4.0) + 0.5) / 16.0;
        ${hero ? 'if (vHeroCover <= threshold) discard;' : `
          if (mod(vPlantStyle.z, 2.0) > 0.5 && smoothstep(${NEAR}.0, ${FAR}.0, vPlantDistance) > threshold) discard;
          ${tiered ? 'if (vHeroCover > threshold) discard;' : ''}`}
      }`);
    if (shadow) return;
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, ${blade ? '0.29' : '0.49'}, vPlantStyle.y);`);
    if (blade) {
      const direct = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
      // Thin-leaf transmission uses the same light and shadow attenuation as the front of the leaf.
      const lights = THREE.ShaderChunk.lights_fragment_begin.replaceAll(direct, `${direct} {
        float throughLeaf = pow(max(0.0, dot(-geometryNormal, directLight.direction)), 1.6);
        reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb
          * throughLeaf * mix(0.31, 0.20, vPlantStyle.y);
      }`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lights);
    } else {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 p = vPlantSurface;
        float wood = ${kind === 'stem' ? 'smoothstep(0.026, 0.065, vPlantStyle.x)' : '0.0'};
        float grain = sin(p.x * 53.0 + 2.2 * sin(p.z * 45.0 + p.y * 3.6))
          * sin(p.z * 82.0 + sin(p.y * 8.0 - p.x * 14.0));
        float pores = sin(dot(p, vec3(127.0, 223.0, 174.0))) * sin(dot(p, vec3(233.0, -176.0, 64.0)));
        float mottling = sin(14.0 * (p.y + p.z) + 2.0 * sin(17.0 * p.x)) * sin(19.0 * (p.z - p.x));
        float cuticle = mix(0.045 * mottling + 0.045 * pores, 0.14 * grain + 0.08 * mottling, wood);
        diffuseColor.rgb *= 0.97 + cuticle;
        float sugarFrost = smoothstep(0.56, 0.98, pores * 0.55 + grain * 0.3 + mottling * 0.3);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.55, 0.57), sugarFrost * vPlantStyle.y * 0.74);`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Differentiate the surface relief in view space so bark grooves still catch low-angle light.
        float relief = cuticle * (mix(0.0011, 0.008, wood) + 0.003 * vPlantStyle.y);
        vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
        vec3 Rx = cross(dpdy, normal), Ry = cross(normal, dpdx);
        float det = dot(dpdx, Rx);
        normal = normalize(max(abs(det), 1e-10) * normal
          - sign(det) * (dFdx(relief) * Rx + dFdy(relief) * Ry));`);
    }
  };
}

function fruitGeometry(species: Species) {
  const grain = species === 'wheat' || species === 'rice' || species === 'bean';
  const shape = new THREE.SphereGeometry(0.5, grain ? 6 : 16, grain ? 4 : 10).translate(0, 0.5, 0);
  const pos = shape.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const angle = Math.atan2(x, z);
    const scale = species === 'fig' ? 0.65 + y * 0.68 : species === 'tomato' ? 1.02 + Math.cos(angle * 5) * 0.052 : 1;
    const dimple = species === 'tomato' || species === 'citrus' ? Math.max(0, 0.17 - y) ** 2 : 0;
    pos.setXYZ(i, x * scale, y + dimple * 1.5, z * scale);
  }
  shape.computeVertexNormals();
  return shape;
}

const hasHero = (def: CropDef) => 'plantings' in def && !!def.hero && !!def.frozen;

const AXIS_X = new THREE.Vector3(), AXIS_Y = new THREE.Vector3(), AXIS_Z = new THREE.Vector3(), SCALE = new THREE.Vector3(), BASE = new THREE.Vector3();
/** A part's instance matrix: a unit card or stem stretched from a to b, rolled about its length. Returns its face normal. */
function placePart(part: PlantPart, kind: PlantPartKind, out: THREE.Matrix4) {
  const length = AXIS_Y.subVectors(part.b, part.a).length();
  AXIS_Y.multiplyScalar(1 / length);
  AXIS_X.crossVectors(AXIS_Y, Math.abs(AXIS_Y.y) < 0.93 ? UP : Z).normalize().applyAxisAngle(AXIS_Y, part.roll);
  AXIS_Z.crossVectors(AXIS_X, AXIS_Y);
  // Sink the ends into their neighbours so the joins read as branches growing out of wood.
  const overlap = kind === 'stem' ? part.width * 0.29 : 0;
  BASE.copy(part.a).addScaledVector(AXIS_Y, -overlap);
  out.makeBasis(AXIS_X, AXIS_Y, AXIS_Z).scale(SCALE.set(part.width, length + 2 * overlap, part.width)).setPosition(BASE);
  return AXIS_Z.clone();
}

function expand(point: THREE.Vector3, end: THREE.Vector3, box: THREE.Box3, pad: number) {
  return Math.max(point.x, end.x) + pad >= box.min.x && Math.min(point.x, end.x) - pad <= box.max.x
    && Math.max(point.y, end.y) + pad >= box.min.y && Math.min(point.y, end.y) - pad <= box.max.y
    && Math.max(point.z, end.z) + pad >= box.min.z && Math.min(point.z, end.z) - pad <= box.max.z;
}

export class Foliage {
  private beds: Bed[] = [];
  private clock = { value: 0 };
  private depthMaterials: THREE.Material[] = [];
  private shards: Shard[] = [];
  private debris: THREE.InstancedMesh;
  private cursor = 0;
  private spawned = 0;
  private matrix = new THREE.Matrix4();
  private rotation = new THREE.Quaternion();
  private endA = new THREE.Vector3();
  private endB = new THREE.Vector3();
  private direction = new THREE.Vector3();
  private impact = new THREE.Vector3();
  private fragmentColor = new THREE.Color();
  private dirtyHealth = new Set<Batch>();
  private dirtyBend = new Set<Batch>();
  private contacts: FoliageBody[] = [];
  /** Full-detail plants near the eye, for beds that ask for them. */
  hero: HeroPool | null = null;

  /** Gardens of living plants, each one draw call. */
  living: LivingPlants[] = [];

  constructor(scene: THREE.Scene, all: FoliageDef[], tag: (root: THREE.Group, at: THREE.Vector3) => void,
    private floorBelow: (point: THREE.Vector3) => number,
    private snap: (point: THREE.Vector3, thickness: number) => void = () => {}) {
    for (const def of all) if ('garden' in def) {
      const garden = new LivingPlants(def);
      scene.add(garden.root);
      tag(garden.root, new THREE.Vector3(...def.pos));
      this.living.push(garden);
    }
    const defs = all.filter((def): def is CropDef => !('garden' in def));
    const atlas = bladeAtlas();
    const materials = {
      blade: new THREE.MeshPhysicalMaterial({ ...atlas, alphaTest: 0.43, side: THREE.DoubleSide, roughness: 0.43,
        normalScale: new THREE.Vector2(0.72, 0.72), clearcoat: 0.16, clearcoatRoughness: 0.32 }),
      stem: new THREE.MeshStandardMaterial({ roughness: 0.83 }),
      fruit: new THREE.MeshPhysicalMaterial({ roughness: 0.46, clearcoat: 0.24, clearcoatRoughness: 0.28 }),
    };
    const geometries = {
      wideBlade: bladeGeometry(false),
      narrowBlade: bladeGeometry(true),
      stem: new THREE.CylinderGeometry(0.43, 0.56, 1, 7, 1).translate(0, 0.5, 0),
      clusterStem: new THREE.CylinderGeometry(0.43, 0.56, 1, 4, 1, true).translate(0, 0.5, 0),
      compactBlade: bladeGeometry(true, true),
      compactStem: new THREE.CylinderGeometry(0.43, 0.56, 1, 3, 1, true).translate(0, 0.5, 0),
    };
    const fruits = new Map<Species, THREE.BufferGeometry>();
    // The pool comes first: base cards carry the number of the chunk that can stand in for them.
    if (defs.some(hasHero)) {
      // Sealed in clear ice: the near tier carries a heavier clearcoat than the cards it replaces.
      const heroBlade = materials.blade.clone();
      heroBlade.clearcoat = 0.42; heroBlade.clearcoatRoughness = 0.2;
      const heroStem = new THREE.MeshPhysicalMaterial({ roughness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.22 });
      this.hero = new HeroPool({
        // About 240k triangles when full: the budget left beside a hall's worth of base cards.
        blade: { geometry: bladeGeometry(false, false, [3, 4]), material: heroBlade, capacity: 7000 },
        stem: { geometry: new THREE.CylinderGeometry(0.43, 0.56, 1, 6, 1, true).translate(0, 0.5, 0), material: heroStem, capacity: 6000 },
      });
      patchMaterial(heroBlade, 'blade', this.clock, this.hero, false, true);
      patchMaterial(heroStem, 'stem', this.clock, this.hero, false, true);
    }
    for (const kind of KINDS) patchMaterial(materials[kind], kind, this.clock, this.hero);
    const depth = {
      blade: new THREE.MeshDepthMaterial({ map: atlas.map, side: THREE.DoubleSide, alphaTest: materials.blade.alphaTest }),
      stem: new THREE.MeshDepthMaterial(),
      fruit: new THREE.MeshDepthMaterial(),
    };
    for (const kind of KINDS) patchMaterial(depth[kind], kind, this.clock, null, true);
    this.beds = defs.map((def, index) => {
      const bed = this.plantBed(def, index);
      const cluster = 'plantings' in def;
      const compact = cluster && def.compact;
      const narrow = cluster || ['wheat', 'rice', 'moss', 'fern'].includes(def.species);
      const fruitSpecies = cluster ? 'tomato' : def.species;
      if (!fruits.has(fruitSpecies)) fruits.set(fruitSpecies, fruitGeometry(fruitSpecies));
      const sources = {
        blade: compact ? geometries.compactBlade : narrow ? geometries.narrowBlade : geometries.wideBlade,
        stem: compact ? geometries.compactStem : cluster ? geometries.clusterStem : geometries.stem,
        fruit: fruits.get(fruitSpecies)!,
      };
      const detailGroups = new Map<string | undefined, Plant[]>();
      for (const plant of bed.plants) {
        const group = detailGroups.get(plant.detailBatch);
        if (group) group.push(plant);
        else detailGroups.set(plant.detailBatch, [plant]);
      }
      for (const kind of KINDS) {
        const base = this.batch(bed, bed.plants, sources[kind], materials[kind], kind, false);
        if (base) {
          // The compact canopy casts for all tiers. Its fine stems still receive light and
          // shadows, but drawing them on six cube faces costs more than the leaves themselves.
          if (!(compact && kind === 'stem')) {
            base.mesh.castShadow = true;
            base.mesh.customDepthMaterial = depth[kind];
            if (!this.depthMaterials.includes(depth[kind])) this.depthMaterials.push(depth[kind]);
          }
          bed.batches.push(base);
          bed.root.add(base.mesh);
        }
        for (const [name, plants] of detailGroups) {
          const source = compact && kind === 'blade' ? geometries.narrowBlade : sources[kind];
          const batch = this.batch(bed, plants, source, materials[kind], kind, true);
          if (!batch) continue;
          bed.batches.push(batch);
          if (name === undefined) bed.root.add(batch.mesh);
          else {
            const detail = new THREE.Group();
            detail.userData.batch = name;
            detail.add(batch.mesh);
            bed.root.add(detail);
          }
        }
      }
      bed.root.userData.ownShadows = true;
      scene.add(bed.root);
      tag(bed.root, new THREE.Vector3(...def.pos));
      return bed;
    });
    if (this.hero) {
      const pool = this.hero, heroBeds = this.beds.filter((bed) => hasHero(bed.def));
      for (const bed of heroBeds) for (const plant of bed.plants) {
        // Stalks too short to show under their own leaves aren't worth a hero copy.
        const parts = plant.parts.filter((p) => p.kind !== 'fruit' && !p.base
          && (p.kind === 'blade' || p.hero || p.a.distanceToSquared(p.b) > 0.035 ** 2));
        const refs = pool.add(pool.chunkOf(plant.root), plant.bounds, parts.map((part) => this.heroInstance(bed, plant, part)));
        parts.forEach((part, i) => { part.heroRef = refs[i]; });
      }
      pool.seal();
      pool.root.userData.ownShadows = true;
      scene.add(pool.root);
      tag(pool.root, new THREE.Vector3(...heroBeds[0]!.def.pos));
    }
    for (const geo of [...Object.values(geometries), ...fruits.values()]) geo.dispose();
    for (const kind of KINDS) {
      if (!this.beds.some((bed) => bed.batches.some((batch) => batch.mesh.material === materials[kind]))) materials[kind].dispose();
    }
    // A folded chip can read as a torn blade, splinter or flake with a change in proportions and colour.
    const chip = new THREE.BufferGeometry();
    chip.setAttribute('position', new THREE.Float32BufferAttribute([
      -0.43, -0.39, 0, 0.11, -0.44, 0.06, 0.31, 0.06, -0.12, 0.07, 0.54, 0, -0.31, 0.25, -0.09, -0.11, 0.04, 0.21,
    ], 3));
    chip.setIndex([0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0, 5]);
    chip.computeVertexNormals();
    this.debris = new THREE.InstancedMesh(chip, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62 }), DEBRIS_CAPACITY);
    this.debris.name = 'Foliage debris';
    this.debris.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shards = Array.from({ length: this.debris.count }, (_, i) => {
      this.debris.setColorAt(i, new THREE.Color());
      return { pos: new THREE.Vector3(), vel: new THREE.Vector3(), spin: new THREE.Vector3(), angles: new THREE.Euler(),
        scale: new THREE.Vector3(), life: 0, floor: 0, frozen: false };
    });
    this.debris.count = 0; this.debris.frustumCulled = false;
    scene.add(this.debris);
  }

  private gridPlantings(def: FoliageBedDef, index: number): (FoliagePlanting & { phase: number })[] {
    const plantings: (FoliagePlanting & { phase: number })[] = [];
    const [columns, rows] = def.layout, [width, depth] = def.size, yaw = def.yaw ?? 0;
    const height = PLANT_HEIGHT[def.species];
    const random = plantRandom(def.seed ?? (index + 1) * 12917);
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      const x = ((i + 0.5 + (random() - 0.5) * 0.48) / columns - 0.5) * width;
      const trellised = def.species === 'tomato' || def.species === 'bean';
      const h = ((j + 0.5 + (random() - 0.5) * (trellised ? 0 : 0.48)) / rows - 0.5) * depth;
      const isMoss = def.species === 'moss';
      const at = new THREE.Vector3(x, isMoss ? h : 0, isMoss ? 0 : h).applyAxisAngle(UP, yaw).add(new THREE.Vector3(...def.pos));
      const size = (def.height ?? height) * (0.8 + random() * 0.4);
      const plantYaw = isMoss ? yaw : random() * Math.PI * 2;
      const seed = Math.floor(random() * 2 ** 32);
      const phase = random() * 8 + at.x * 0.47 + at.z * 0.52;
      plantings.push({ species: def.species, pos: at.toArray(), height: size, yaw: plantYaw, seed, phase });
    }
    return plantings;
  }

  private plantBed(def: CropDef, index: number): Bed {
    const root = new THREE.Group(), plants: Plant[] = [], bounds = new THREE.Box3();
    const plantings = 'plantings' in def ? def.plantings : this.gridPlantings(def, index);
    root.name = `${def.frozen ? 'Frozen' : 'Living'} ${'species' in def ? def.species : 'crop cluster'}`;
    const wind = new THREE.Vector2(...(def.wind ?? WIND_DEFAULT)).clampLength(0, 0.3);
    if (def.frozen) wind.set(0, 0);
    for (const planting of plantings) {
      const { species, pos, height, yaw, seed } = planting;
      const at = new THREE.Vector3(...pos), size = height / PLANT_HEIGHT[species];
      const parts = growPlant(species, seed, !!def.frozen, size, at, yaw, planting.spread, hasHero(def))
        .map((p) => ({ ...p, slot: -1, cut: false }));
      const pb = new THREE.Box3();
      let widthMax = 0;
      for (const p of parts) {
        pb.expandByPoint(p.a).expandByPoint(p.b);
        widthMax = Math.max(widthMax, p.width);
      }
      pb.expandByScalar(widthMax * 0.6); bounds.union(pb);
      const phase = 'phase' in planting ? Number(planting.phase) : plantRandom(seed)() * 8;
      plants.push({ root: at, bounds: pb, parts, span: hangs(species) ? -height : height, phase,
        bend: new THREE.Vector2(), detailBatch: planting.detailBatch });
    }
    return { root, def, plants, bounds, batches: [], wind };
  }

  private batch(bed: Bed, plants: Plant[], source: THREE.BufferGeometry, material: THREE.Material, kind: PlantPartKind, detail: boolean): Batch | undefined {
    const fineStem = kind === 'stem' && 'plantings' in bed.def;
    const parts = plants.flatMap((plant) => plant.parts.filter((p) => p.kind === kind && p.detail === detail && !p.hero
      && (!fineStem || p.width >= 0.014 || p.a.distanceToSquared(p.b) >= 0.011)).map((part) => ({ plant, part })));
    if (parts.length === 0) return;
    const geo = source.clone(), n = parts.length;
    const attr = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
    const anchors = attr(4), styles = attr(4), wind = attr(2);
    const bend = attr(2).setUsage(THREE.DynamicDrawUsage), health = attr(1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('plantAnchor', anchors); geo.setAttribute('plantStyle', styles);
    geo.setAttribute('plantWind', wind); geo.setAttribute('plantBend', bend); geo.setAttribute('plantHealth', health);
    const mesh = new THREE.InstancedMesh(geo, material, n);
    mesh.name = `${kind}${detail ? ' detail' : ''}`;
    mesh.receiveShadow = mesh.userData.reshapes = true;
    const batch = { mesh, bend, health, detail };
    const pool = hasHero(bed.def) && kind !== 'fruit' ? this.hero : null;
    for (let i = 0; i < n; i++) {
      const { plant, part } = parts[i];
      const normal = placePart(part, kind, this.matrix);
      if (kind === 'blade') part.normal = normal;
      mesh.setMatrixAt(i, this.matrix);
      mesh.setColorAt(i, part.color);
      anchors.setXYZW(i, plant.root.x, plant.root.y, plant.root.z, plant.span);
      const frozen = bed.def.frozen ? 1 : 0;
      styles.setXYZW(i, kind === 'blade' ? part.blade * 2 + frozen : part.width, frozen, (detail ? 1 : 0) + (pool ? 2 * (pool.chunkOf(plant.root) + 1) : 0), plant.phase);
      wind.setXY(i, bed.wind.x, bed.wind.y);
      health.setX(i, 1);
      part.batch = batch; part.slot = i;
    }
    mesh.computeBoundingSphere();
    mesh.boundingSphere!.radius += MOTION_PAD;
    return batch;
  }

  private heroInstance(bed: Bed, plant: Plant, part: Part): HeroInstance {
    const kind = part.kind as HeroKind, frozen = bed.def.frozen ? 1 : 0, matrix = new THREE.Matrix4();
    placePart(part, kind, matrix);
    return {
      kind, matrix, color: part.color,
      anchor: new THREE.Vector4(plant.root.x, plant.root.y, plant.root.z, plant.span),
      style: new THREE.Vector4(kind === 'blade' ? part.blade * 2 + frozen : part.width, frozen, 2 * (this.hero!.chunkOf(plant.root) + 1), plant.phase),
      wind: bed.wind.clone(),
    };
  }

  /** Upload and draw every batch once while the level is loading, including alpha-clipped shadow casters. */
  prewarm(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, spots: THREE.SpotLight[], like: THREE.WebGLRenderTarget) {
    const target = like.clone(); target.setSize(16, 16); // the game's own kind of buffer: a shader is finished for one kind at a time
    const previous = renderer.getRenderTarget();
    const meshes: THREE.Mesh[] = [...this.beds.flatMap((bed) => bed.batches.map((batch) => batch.mesh)), ...this.hero?.meshes ?? []];
    const heroState = this.hero?.meshes.map((m) => [m.visible, m.count] as const) ?? [];
    for (const m of this.hero?.meshes ?? []) { m.visible = true; m.count = Math.max(1, m.count); }
    const refresh = spots.map((light) => light.shadow.needsUpdate);
    try {
      for (const mesh of meshes) mesh.frustumCulled = false;
      for (const light of spots) light.shadow.needsUpdate = true;
      this.debris.count = 1;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    } finally {
      this.debris.count = 0;
      spots.forEach((light, i) => { light.shadow.needsUpdate = refresh[i]; });
      for (const mesh of meshes) mesh.frustumCulled = true;
      this.hero?.meshes.forEach((m, i) => { m.frustumCulled = false; [m.visible, m.count] = heroState[i]!; });
      renderer.setRenderTarget(previous);
      target.dispose();
    }
  }

  dispose() {
    for (const mat of this.depthMaterials) mat.dispose();
    for (const garden of this.living) garden.dispose();
  }

  update(dt: number, view: THREE.Vector3, bodies: FoliageBody[], forward: THREE.Vector3 | null = null) {
    this.clock.value += dt;
    if (this.hero?.root.layers.isEnabled(0)) this.hero.update(dt, view, forward);
    for (const garden of this.living) if (garden.root.layers.isEnabled(0)) garden.update(dt, view, bodies, forward);
    for (const bed of this.beds) {
      if (!bed.root.layers.isEnabled(0)) continue;
      const near = bed.bounds.distanceToPoint(view) < FAR + MOTION_PAD;
      for (const b of bed.batches) if (b.detail) b.mesh.visible = near;
      if (bed.def.frozen) continue;
      this.contacts.length = 0;
      for (const body of bodies) {
        const a = this.endA.copy(body.pos), b = this.endB.copy(body.pos);
        a.y += body.centerY - body.halfH; b.y += body.centerY + body.halfH;
        if (expand(a, b, bed.bounds, body.radius + 0.38)) this.contacts.push(body);
      }
      for (const plant of bed.plants) this.partLeaves(plant, dt);
    }
    for (const b of this.dirtyBend) b.bend.needsUpdate = true;
    this.dirtyBend.clear();
    for (const b of this.dirtyHealth) b.health.needsUpdate = true;
    this.dirtyHealth.clear();
    this.updateDebris(dt);
    this.spawned = 0;
  }

  private partLeaves(plant: Plant, dt: number) {
    if (!this.contacts.length && plant.bend.lengthSq() === 0) return;
    let pushX = 0, pushZ = 0;
    for (const body of this.contacts) {
      const y = body.pos.y + body.centerY, dx = plant.root.x - body.pos.x, dz = plant.root.z - body.pos.z;
      const reach = body.radius + Math.min(0.9, Math.max(0.23, (plant.bounds.max.x - plant.bounds.min.x) * 0.4));
      if (y + body.halfH + body.radius < plant.bounds.min.y || y - body.halfH - body.radius > plant.bounds.max.y) continue;
      const distance = Math.hypot(dx, dz);
      if (distance >= reach) continue;
      const force = Math.min(0.45, Math.abs(plant.span) * 0.59) * (1 - (distance / reach) ** 2);
      pushX += (distance > 0.001 ? dx / distance : Math.cos(plant.phase)) * force;
      pushZ += (distance > 0.001 ? dz / distance : Math.sin(plant.phase)) * force;
    }
    const ease = 1 - Math.exp(-dt * (pushX || pushZ ? 22 : 6));
    const x = THREE.MathUtils.lerp(plant.bend.x, clamp(pushX, -0.5, 0.5), ease);
    const z = THREE.MathUtils.lerp(plant.bend.y, clamp(pushZ, -0.5, 0.5), ease);
    const resting = x * x + z * z < 0.000001;
    if (resting && plant.bend.lengthSq() === 0) return;
    plant.bend.set(resting ? 0 : x, resting ? 0 : z);
    for (const p of plant.parts) if (!p.cut && p.batch) {
      p.batch.bend.setXY(p.slot, plant.bend.x, plant.bend.y);
      this.dirtyBend.add(p.batch);
    }
  }

  private bendEndpoint(target: THREE.Vector3, endpoint: THREE.Vector3, plant: Plant, bed: Bed) {
    const flex = clamp((endpoint.y - plant.root.y) / plant.span, 0, 1.25);
    const time = this.clock.value, phase = plant.phase;
    const wave = 0.62 * Math.sin(time * 2.35 + phase + endpoint.y * 0.86) + 0.38 * Math.sin(time * 4.12 + phase * 0.67);
    const air = wave * flex * (0.38 + flex * 0.65), touch = Math.min(1, flex * 2.5);
    return target.set(endpoint.x + bed.wind.x * air + plant.bend.x * touch, endpoint.y, endpoint.z + bed.wind.y * air + plant.bend.y * touch);
  }

  /** Cosmetic only: a shot can cut several blades on its way to its real physics hit. */
  shred(from: THREE.Vector3, to: THREE.Vector3, radius: number) {
    this.direction.subVectors(to, from).normalize();
    if (this.direction.lengthSq() === 0) return 0;
    let cuts = 0;
    for (const bed of this.beds) {
      if (!expand(from, to, bed.bounds, radius + MOTION_PAD)) continue;
      for (const plant of bed.plants) {
        if (!expand(from, to, plant.bounds, radius + MOTION_PAD)) continue;
        for (let i = 0; i < plant.parts.length; i++) {
          const p = plant.parts[i];
          if (p.cut || (p.kind === 'stem' && !bed.def.frozen)) continue;
          const a = this.bendEndpoint(this.endA, p.a, plant, bed), b = this.bendEndpoint(this.endB, p.b, plant, bed);
          if (p.kind === 'blade') { a.lerp(b, 0.20); b.lerp(a, 0.26); }
          const hit = segSegClosest(from, to, a, b);
          const range = radius + p.width * (p.normal ? 0.21 + Math.sin(hit.t * Math.PI) * 0.16 : 0.49);
          if (hit.d2 > range * range) continue;
          this.impact.copy(a).lerp(b, hit.t);
          if (p.normal && Math.abs(a.copy(from).lerp(to, hit.s).sub(this.impact).dot(p.normal)) > radius + p.width * 0.11) continue;
          this.cut(plant, i, !!bed.def.frozen);
          cuts++;
        }
      }
    }
    for (const garden of this.living) if (garden.root.layers.isEnabled(0)) cuts += garden.shred(from, to, radius, (at, tint, fruit) => {
      if (this.spawned >= FRAGMENTS_PER_FRAME) return;
      this.fragmentColor.setRGB(tint[0]! * (fruit ? 0.8 : 0.16), tint[1]! * (fruit ? 0.8 : 0.36), tint[2]! * (fruit ? 0.8 : 0.05));
      const floor = this.floorBelow(at);
      for (let i = 0; i < 4; i++) this.spawnShard(at, this.fragmentColor, floor, false, false);
    });
    return cuts;
  }

  private cut(plant: Plant, index: number, frozen: boolean) {
    const part = plant.parts[index];
    const burst = this.spawned < FRAGMENTS_PER_FRAME;
    const floor = burst ? this.floorBelow(this.impact) : 0;
    this.fragmentColor.set(frozen ? 0xb0c6cb : part.kind === 'fruit' ? part.color : 0x648641);
    const count = part.kind === 'stem' ? 9 : 4;
    if (part.kind === 'stem') this.snap(this.impact, part.width);
    if (burst) for (let i = 0; i < count; i++) this.spawnShard(this.impact, this.fragmentColor, floor, frozen, part.kind === 'stem' && i < 4);
    for (let i = index; i < plant.parts.length; i++) {
      const p = plant.parts[i];
      if (p.cut || (i !== index && (p.parent < 0 || !plant.parts[p.parent].cut))) continue;
      p.cut = true;
      if (p.batch) { p.batch.health.setX(p.slot, 0); this.dirtyHealth.add(p.batch); }
      if (p.heroRef) this.hero?.kill(p.heroRef);
      if (burst && i !== index && p.kind === 'blade' && i % 6 === 0) this.spawnShard(p.b, this.fragmentColor, floor, frozen, false);
    }
  }

  private spawnShard(point: THREE.Vector3, color: THREE.Color, floor: number, frozen: boolean, splinter: boolean) {
    if (this.spawned >= FRAGMENTS_PER_FRAME) return;
    this.spawned++;
    const i = this.cursor++ % this.shards.length, s = this.shards[i];
    const rnd = (min: number, max: number) => min + Math.random() * (max - min);
    s.pos.copy(point);
    s.vel.set(rnd(-1.4, 1.4), rnd(0.5, 2.9), rnd(-1.4, 1.4)).addScaledVector(this.direction, rnd(0.5, 3.7));
    s.angles.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); s.spin.set(rnd(-10, 10), rnd(-13, 13), rnd(-10, 10));
    const size = rnd(0.031, 0.088);
    s.scale.set(splinter ? size * 0.37 : size, splinter ? size * 2.7 : size * 1.45, size);
    s.life = rnd(0.72, 1.68); s.floor = Math.min(floor, point.y - 0.017);
    s.frozen = frozen;
    this.debris.setColorAt(i, color);
    this.debris.instanceColor!.needsUpdate = true;
  }

  private updateDebris(dt: number) {
    let count = 0;
    for (let i = 0; i < this.shards.length; i++) {
      const s = this.shards[i];
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life > 0) {
        count = i + 1;
        s.vel.multiplyScalar(Math.exp(-dt * (s.frozen ? 1.1 : 2.75))); s.vel.y -= dt * (s.frozen ? 9.8 : 6.9);
        s.pos.addScaledVector(s.vel, dt);
        if (s.pos.y < s.floor) {
          s.pos.y = s.floor; s.vel.y = Math.max(0, -s.vel.y * 0.18);
          s.vel.x *= 0.69; s.vel.z *= 0.69; s.spin.multiplyScalar(0.72);
        }
        s.angles.x += s.spin.x * dt; s.angles.y += s.spin.y * dt; s.angles.z += s.spin.z * dt;
      }
      this.rotation.setFromEuler(s.angles);
      this.matrix.compose(s.pos, this.rotation, s.scale).scale(this.endA.setScalar(clamp(s.life * 5, 0, 1)));
      this.debris.setMatrixAt(i, this.matrix);
    }
    this.debris.count = count;
    if (count > 0) this.debris.instanceMatrix.needsUpdate = true;
  }
}
