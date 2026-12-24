// Living plants for a whole garden in two draw calls. Every near plant is an instance in a BatchedMesh of grown specimens at
// four detail levels; the nearest is whole leaves and tendrils, the furthest a card (cards.ts), or a thin mesh for trees. The
// cards are one instanced quad: a browser makes a separate draw of everything in a batch, and most plants are far ones. A plant changes level by dissolving from one to the
// other on the same pixels over a third of a second, and a governor holds the triangles on screen under a cap by
// drawing the levels in when the view fills up. Shots leave wounds: leaves that start inside one are gone, at every level.
import * as THREE from 'three';
import type { V3 } from '../../game/level';
import { segSegClosest } from '../../game/assist';
import { clearPlantModels, plantModel, seeded, type PlantModel } from './mesh';
import type { BounceField } from '../materials/bounce-volume';
import { gardenEnvironment } from '../materials/garden-environment';
import { CARD_BASIS, CARD_FRAGMENT, CARD_VERTEX, PlantCards } from './cards';
import { CUT, layerIndex, leafSheet } from './sheet';
import { KINDS, kindOf, type LivingKind } from './species';

export interface LivingPlanting {
  kind: LivingKind;
  pos: V3;
  yaw: number;
  /** Times its natural size (`KINDS[kind].height`). */
  scale: number;
  seed: number;
  /** Colour on top of the photograph's, about 1. */
  tint?: readonly [number, number, number];
  /** Lean off upright (radians), toward its yaw. */
  tilt?: number;
}
export interface LivingDef {
  /** A visibility-zone anchor. */
  pos: V3;
  garden: LivingPlanting[];
  /** The room's bounced light, if it has any. */
  bounce?: BounceField;
  /** World-space airflow along X/Z, about 1 in a fan's draught. */
  wind?: [x: number, z: number];
  /** Frozen hard while still green, 0 to 1: how thickly rimed. Nothing moves, and a shot breaks off a fistful. */
  frozen?: number;
  /** Triangles in view to aim for, if not `LIVING_CAP`. Plants right beside the eye keep their detail whatever it says. */
  cap?: number;
}
export interface Body { pos: THREE.Vector3; centerY: number; halfH: number; radius: number }

/** Distances (m) at which a plant half a metre across steps down a level. Larger plants hold on for longer. */
const STEPS = [6.5, 12.5, 15.5];
/** Triangles the governor allows in view, and how far it may draw the levels in or let them out. */
export const LIVING_CAP = 420_000;
const PULL: [number, number] = [0.12, 1.25];
const LEVELS = 4, FADE = 0.34, GHOSTS = 512, WOUND_ROWS = 96, WOUNDS = 16, PUSHERS = 8;
const CUT_JUMP = 3;
/** What a shard's colour is worked out from (Foliage.shred), for one that comes out the colour of frosted ice. */
const ICE_SHARD = [2.7, 1.55, 11.5] as const;

const VERTEX_HEAD = /* glsl */ `
#ifdef LIVING_FAR
attribute vec3 farAt; // its row in livingState, its card, its place
uniform sampler2D cardTable;
uniform sampler2D livingPlaces;
const vec4 plantA = vec4(255.0, 0.0, 0.0, 0.0), plantB = vec4(0.0, 0.0, 0.0, 1.0);
mat4 farPlace(int i) {
  int wide = textureSize(livingPlaces, 0).x; ivec2 at = ivec2(i * 3 % wide, i * 3 / wide);
  return transpose(mat4(texelFetch(livingPlaces, at, 0), texelFetch(livingPlaces, at + ivec2(1, 0), 0), texelFetch(livingPlaces, at + ivec2(2, 0), 0), vec4(0.0, 0.0, 0.0, 1.0)));
}
#else
attribute vec4 plantA; // tile, open sky, sway, flutter
attribute vec4 plantB; // which way the mass it sits on faces; 1 leaf, 0 wood, -1 fruit
attribute vec4 plantC; // where the leaf starts; its phase, or -1
attribute vec4 plantT; // colour / 2, how far along the leaf
#endif
uniform sampler2D livingState;
uniform sampler2D livingWounds;
uniform vec4 livingPush[${PUSHERS}];
uniform vec4 livingPushAt[${PUSHERS}];
uniform int livingPushes;
uniform vec2 livingWind;
uniform float livingTime;
varying vec3 vLeafUv;
varying vec4 vLeafTint;
varying vec3 vLeafMass;
varying vec4 vLeafLit; // open sky, leaf or wood, fade, wetness seed
varying float vLeafOwn; // this leaf's own dice
uniform vec3 cardWarm;
flat varying vec4 vCardAt; // a card's block in the atlas, and a view's size
varying vec3 vCardAxis;
${CARD_BASIS}
`;
const VERTEX_BODY = /* glsl */ `
#include <begin_vertex>
{
  #ifdef LIVING_FAR
  int livingId = int(farAt.x) * 2;
  mat4 batchingMatrix = farPlace(int(farAt.z));
  #else
  int livingId = int(getIndirectIndex(gl_DrawID)) * 2;
  #endif
  int livingWidth = textureSize(livingState, 0).x;
  vec4 state = texelFetch(livingState, ivec2(livingId % livingWidth, livingId / livingWidth), 0); // fade, lean, height, wound row
  vec4 dress = texelFetch(livingState, ivec2(livingId % livingWidth + 1, livingId / livingWidth), 0); // colour, seed
  #ifdef LIVING_FAR
  {${CARD_VERTEX}}
  #endif
  mat3 turn = mat3(batchingMatrix);
  float size2 = dot(turn[0], turn[0]);
  vec3 root = batchingMatrix[3].xyz, world = turn * transformed + root;
  float up = clamp((world.y - root.y) / state.z, 0.0, 1.25);
  float t = livingTime, seed = dress.w * 6.28;
  // A gust crosses the garden, leaning whole plants, then the twigs answer it, then each leaf shivers on its stalk.
  float gust = 0.55 + 0.45 * sin(dot(root.xz, vec2(0.31, 0.23)) - t * 0.85 + sin(t * 0.29 + root.x * 0.13) * 1.4);
  vec3 move = vec3(livingWind.x, 0.0, livingWind.y) * state.y * up * up * (0.3 + gust * (0.7 + 0.35 * sin(t * 1.55 + seed)));
  #ifndef LIVING_FAR
  float at = dot(position, vec3(2.3, 1.4, 1.9)) + seed;
  move += vec3(sin(t * 1.85 + at), 0.45 * sin(t * 2.55 + at * 1.6), cos(t * 1.6 + at * 1.25)) * (plantA.z / 1500.0) * (0.35 + 0.65 * gust);
  vec3 mass = turn * plantB.xyz;
  move += normalize(mass + 1e-4) * sin(t * (4.2 + 3.1 * plantC.w) + plantC.w * 39.0) * (plantA.w / 6000.0) * plantT.w * plantT.w * (0.25 + gust);
  float give = state.z > 0.0 ? min(1.0, up * 3.0) : min(1.0, up * 2.2);
  for (int i = 0; i < livingPushes; i++) {
    vec4 body = livingPush[i], reach = livingPushAt[i]; // where and how wide; half height and strength
    if (abs(world.y - body.y) > reach.x + 0.35) continue;
    vec2 off = world.xz - body.xz;
    float d = length(off), k = 1.0 - d / body.w;
    if (k <= 0.0) continue;
    float shove = k * (1.6 - k * 0.6) * body.w * 0.62 * reach.y * give;
    move += vec3(off.x / max(d, 0.05) * shove, -abs(shove) * 0.32, off.y / max(d, 0.05) * shove);
  }
  #endif
  transformed += (move * turn) / size2;
  #ifndef LIVING_FAR
  if (state.w >= 0.0 && plantC.w >= 0.0) for (int i = 0; i < ${WOUNDS}; i++) {
    vec4 wound = texelFetch(livingWounds, ivec2(i, int(state.w)), 0);
    vec3 off = plantC.xyz - wound.xyz;
    if (dot(off, off) < wound.w) { transformed = plantC.xyz; break; }
  }
  vLeafUv = vec3(uv, plantA.x);
  vLeafTint = vec4(plantT.rgb * 2.0 * dress.rgb, plantT.w);
  vLeafMass = normalize((viewMatrix * vec4(mass, 0.0)).xyz);
  vLeafOwn = fract(plantC.w * 7.31 + dress.w * 3.17);
  #endif
  vLeafLit = vec4(plantA.y / 255.0, plantB.w, state.x, dress.w);
  #ifdef LIVING_FAR
  transformed = (batchingMatrix * vec4(transformed, 1.0)).xyz;
  #endif
}`;
const FRAGMENT_HEAD = /* glsl */ `
uniform highp sampler2DArray leafColor;
uniform highp sampler2DArray leafData;
varying vec3 vLeafUv;
varying vec4 vLeafTint;
varying vec3 vLeafMass;
varying vec4 vLeafLit;
varying float vLeafOwn;
uniform sampler2D cardColor;
uniform sampler2D cardData;
uniform vec2 cardSize;
flat varying vec4 vCardAt;
varying vec3 vCardAxis;
${CARD_BASIS}
`;
/** Cut the leaf out, and share each pixel between a plant's old and new level while it changes. */
const CUTOUT = /* glsl */ `
#ifdef LIVING_FAR
const bool isCard = true;
#else
const bool isCard = false;
#endif
vec4 leafTexel; vec3 cardFace = vec3(0.0, 0.0, 1.0); vec2 cardMore = vec2(1.0);
if (isCard) {${CARD_FRAGMENT}}
else {
  leafTexel = texture(leafColor, vec3(vLeafUv.xy, floor(vLeafUv.z + 0.5)));
  if (leafTexel.a < ${CUT.toFixed(2)} && vLeafLit.y > 0.5) discard;
}
if (abs(vLeafLit.z) < 1.0) {
  vec2 px = floor(gl_FragCoord.xy);
  float threshold = (mod(2.0 * px.x + 3.0 * px.y, 4.0) * 4.0 + mod(floor(px.x / 2.0) + 2.0 * floor(px.y / 2.0), 4.0) + 0.5) / 16.0;
  if (vLeafLit.z >= 0.0 ? threshold >= vLeafLit.z : threshold < -vLeafLit.z) discard;
}`;

/** A leaf's own colour, from its photograph, its tint and its dice. Cards are baked with the same words. */
const ALBEDO = /* glsl */ `
  // Petals and ears keep their own colour: they are what the eye counts from across the room.
  float tile = floor(vLeafUv.z + 0.5);
  isBloom = isLeaf * max(step(${layerIndex('petal')}.5, tile + 1.0) * step(tile, ${layerIndex('star')}.5), step(abs(tile - ${layerIndex('ear')}.0), 0.5));
  openSky = mix(openSky, max(openSky, 0.55), isBloom);
  diffuseColor.rgb *= leafTexel.rgb * vLeafTint.rgb;
  // A garden's warm tint is for its leaves: on a petal it turns yellow to rust.
  if (isBloom > 0.5) diffuseColor.rgb *= abs(tile - ${layerIndex('ear')}.0) < 0.5 ? vec3(1.04, 1.2, 0.42) : vec3(0.95, 1.34, 1.2);
  else if (isLeaf > 0.5) {
    // The film curve washes greens out: put the colour back, and leave room for the light to brighten it.
    diffuseColor.rgb = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, 1.8));
    // Saturation finds the rust in a green leaf's edge. Only what is truly red in the photograph (chard's veins) may be.
    if (leafTexel.g > leafTexel.r * 0.72 && vLeafTint.g > vLeafTint.r * 0.6) diffuseColor.r = min(diffuseColor.r, diffuseColor.g * 0.92);
    // No two leaves alike: most are old and deep, a few young and yellow. It is what lets you tell them apart from afar.
    float young = vLeafOwn * vLeafOwn * vLeafOwn;
    diffuseColor.rgb *= mix(vec3(0.24, 0.3, 0.11), vec3(1.6, 1.3, 0.34), young);
    // The leaf above shades where this one starts.
    diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(0.0, 0.55, vLeafTint.w));
    // Undersides are paler and duller.
    if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * vec3(0.82, 1.08, 0.6), 0.34) * 1.04;
  }`;

/** Rime: white along a leaf's edge, then on what faces up, in crystals and not a wash.
 * `livingFrost`: how much; the height it has climbed to; how much more there is below that. */
const RIME = /* glsl */ `
  float rime;
  {
    vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    // The mipmaps keep their coverage, so a blurred look-up is never thin at an edge: feel for it on four sides.
    float soft = 0.0;
    if (isLeaf > 0.5) for (int i = 0; i < 4; i++) {
      vec2 way = vec2(i < 2 ? float(i) * 2.0 - 1.0 : 0.0, i > 1 ? float(i) * 2.0 - 5.0 : 0.0);
      soft += 0.25 * (isCard ? textureLod(cardColor, (cardAt + way * 3.0) / cardSize, 0.0).a : textureLod(leafColor, vec3(vLeafUv.xy + way * 0.045, floor(vLeafUv.z + 0.5)), 1.0).a);
    }
    // A card's leaves are a few pixels wide: all edge, so all white. From across the hall the green has to win.
    float rim = isLeaf > 0.5 ? (1.0 - smoothstep(0.55, 1.0, soft)) * (isCard ? mix(0.6, 0.12, smoothstep(10.0, 30.0, length(vViewPosition))) : 1.0) : 0.35;
    vec3 face = isCard ? cardFace : normalize(vLeafMass);
    float top = smoothstep(-0.1, 0.9, dot(face, up)) * openSky;
    vec3 q = vFrostAt * 61.0;
    float crystals = sin(q.x + 1.7 * sin(q.y * 0.73)) * sin(q.y + 1.9 * sin(q.z * 0.61)) * sin(q.z + 2.1 * sin(q.x * 0.57));
    float climbed = livingFrost.z * (1.0 - smoothstep(livingFrost.y - 3.0, livingFrost.y + 0.6, vFrostAt.y + crystals * 0.7));
    float amount = livingFrost.x + climbed;
    diffuseColor.rgb *= 1.0 - 0.2 * climbed; // the leaf under the ice darkens, and the white reads against it
    rime = clamp(amount * (rim * (1.25 + 1.3 * climbed) + top * (0.14 + 0.3 * crystals) * (1.0 - 0.9 * climbed) + (vLeafOwn > 0.86 ? 0.3 : 0.0)), 0.0, 0.92);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.74, 0.76), vec3(0.66, 0.92, 1.0), climbed) * (0.72 + 0.28 * crystals), rime * rime * (3.0 - 2.0 * rime));
  }`;

/** Under the outer leaves it is nearly black: that is what the lit ones stand out against. */
const DEEP = 'if (isBloom < 0.5) openSky = pow(openSky, 2.8);';
/** Direct light on a leaf bends over above this, and stops at twice as much. */
const KNEE = '0.13';
/** How much of the garden's own sky the leaves take up. */
const LEAF_SKY = 0.12;
type Uniforms = Record<string, { value: unknown }>;
function material(uniforms: Uniforms, far: boolean, bounce?: BounceField, frozen = false) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, metalness: 0, envMap: gardenEnvironment(), envMapIntensity: LEAF_SKY });
  m.name = 'Living plants';
  if (far) m.defines = { ...m.defines, LIVING_FAR: '' };
  m.customProgramCacheKey = () => frozen ? 'living-plants-frozen' : 'living-plants';
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`).replace('#include <begin_vertex>', VERTEX_BODY);
    const direct = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
    const lights = THREE.ShaderChunk.lights_fragment_begin
      // The level's lamps skip surfaces that face away. A leaf glows when it is lit from behind.
      .replaceAll('defined( STANDARD ) && ! defined( PHYSICAL )', '0')
      .replaceAll(direct, `${direct} {
        float behind = dot(-geometryNormal, directLight.direction);
        float through = saturate(behind) * 0.7 + pow4(saturate(dot(geometryViewDir, -directLight.direction))) * 0.75;
        reflectedLight.directDiffuse += directLight.color * leafGlow * through * RECIPROCAL_PI;
      }`);
    if (!lights.includes('leafGlow')) throw new Error('Living plants: three.js changed how lights are applied');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
      .replace('#include <map_fragment>', `${CUTOUT}
        float isLeaf, openSky, isBloom = 0.0;
        vec4 leafMore = vec4(0.5, 0.5, 0.6, 0.5);
        if (isCard) {
          openSky = cardMore.x; isBloom = step(cardMore.y, 0.3); isLeaf = step(0.3, abs(cardMore.y - 0.5));
          diffuseColor.rgb = leafTexel.rgb * vLeafTint.rgb;
        } else {
          leafMore = texture(leafData, vec3(vLeafUv.xy, floor(vLeafUv.z + 0.5)));
          isLeaf = step(0.5, vLeafLit.y); openSky = max(vLeafLit.x, vLeafLit.y < -0.5 ? 0.6 : 0.0); // not below 0, where an edge sample can land: it goes through pow. Fruit is picked out, never lost in the shade
          ${ALBEDO}
          if (vLeafLit.y < -0.5) isBloom = 1.0;
        }
        ${DEEP}
        // Far off, one leaf stands for many, and the lit ones win.
        diffuseColor.rgb *= isBloom > 0.5 ? (isCard ? 0.9 : 1.0) * mix(1.0, 2.0, smoothstep(8.0, 30.0, length(vViewPosition))) : isLeaf > 0.5 ? mix(1.0, 1.15, smoothstep(12.0, 34.0, length(vViewPosition))) : 1.0;`)
      .replace('#include <roughnessmap_fragment>', `
        // A film of water: low-lying drops and veins shine, the flesh between them less.
        float roughnessFactor = isCard ? 0.52 : isLeaf > 0.5 ? mix(0.6, 0.37, smoothstep(0.45, 0.85, leafMore.a)) + (gl_FrontFacing ? 0.0 : 0.2) : vLeafLit.y < -0.5 ? 0.22 : 0.74;`)
      .replace('#include <normal_fragment_maps>', `if (isCard) normal = cardFace; else {
        vec3 p1 = dFdx(-vViewPosition), p2 = dFdy(-vViewPosition);
        vec2 u1 = dFdx(vLeafUv.xy), u2 = dFdy(vLeafUv.xy);
        vec3 q1 = cross(p2, normal), q0 = cross(normal, p1);
        vec3 along = q1 * u1.x + q0 * u2.x, over = q1 * u1.y + q0 * u2.y;
        float most = max(dot(along, along), dot(over, over));
        vec2 slope = (leafMore.xy * 2.0 - 1.0) * (isLeaf > 0.5 ? 0.85 : 1.25);
        if (most > 0.0) normal = normalize(normal + (along * slope.x + over * slope.y) * inversesqrt(most) * faceDirection);
        // Shade each leaf partly as itself, partly as a bit of the plant's outer surface, so a crown reads as one mass.
        float far = smoothstep(3.0, 22.0, length(vViewPosition));
        if (isLeaf > 0.5) normal = normalize(mix(normal, normalize(vLeafMass), mix(0.16, 0.38, far)));
      }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        // Light coming through a leaf loses its blue and keeps its yellow: that is the glow.
        vec3 leafGlow = isLeaf * leafMore.b * (0.35 + 0.65 * openSky) * pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.72)) * vec3(1.12, 1.16, 0.34);`)
      .replace('#include <lights_fragment_begin>', lights)
      .replace('#include <aomap_fragment>', `{
        // Inside a plant the light has bounced off other leaves: darker, and greener.
        vec3 inner = pow(vec3(openSky), vec3(0.86, 0.66, 1.2));
        reflectedLight.indirectDiffuse *= inner * mix(1.0, 2.0, isLeaf);
        reflectedLight.indirectDiffuse += leafGlow * inner * 0.85 * hemiThrough * RECIPROCAL_PI;
        reflectedLight.indirectSpecular *= openSky * openSky;
        reflectedLight.directDiffuse *= isLeaf > 0.5 ? inner * mix(0.55, 1.0, openSky) : mix(vec3(1.0), inner, 0.62);
        // Beside a lamp a leaf may be bright, never white, and a tomato red, never pink: a soft knee that keeps the hue.
        if (isLeaf + isBloom > 0.5) { float hot = max(reflectedLight.directDiffuse.r, reflectedLight.directDiffuse.g), knee = ${KNEE} * (1.0 + 1.6 * isLeaf * isBloom), over = max(0.0, hot - knee); reflectedLight.directDiffuse *= (hot - over + over / (1.0 + over / knee)) / max(hot, 1e-4); }
        reflectedLight.directSpecular *= mix(1.0, openSky, 0.8);
        // Lamps a few metres off would glaze every leaf and fruit white.
        reflectedLight.directSpecular /= 1.0 + 9.0 * max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.g);
      }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 hemiThrough = vec3(0.0);
        #if NUM_HEMI_LIGHTS > 0
          hemiThrough = getHemisphereLightIrradiance(hemisphereLights[0], -geometryNormal);
        #endif`);
  };
  if (frozen) {
    const thawed = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      thawed(shader, renderer);
      const put = (from: string, to: string) => {
        if (!shader.fragmentShader.includes(from)) throw new Error(`Living plants: nowhere to put frost (${from})`);
        shader.fragmentShader = shader.fragmentShader.replace(from, to);
      };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFrostAt;')
        .replace('vLeafLit = vec4(plantA.y', 'vFrostAt = (batchingMatrix * vec4(transformed, 1.0)).xyz;\n  vLeafLit = vec4(plantA.y');
      put('#include <common>', '#include <common>\nvarying vec3 vFrostAt; uniform vec3 livingFrost; vec2 cardAt;');
      put('vec2 dx = dFdx(vLeafUv.xy)', 'cardAt = at; vec2 dx = dFdx(vLeafUv.xy)');
      // No sun in here: far leaves aren't lifted, and the light is jade, so young ones are green and not yellow.
      put('mix(1.0, 1.15, smoothstep(12.0, 34.0, length(vViewPosition)))', 'mix(1.0, 1.25, smoothstep(12.0, 34.0, length(vViewPosition)))');
      put(DEEP, ''); // the drums light a tower's crops from inside
      put('float roughnessFactor = ', `if (isLeaf > 0.5 && isBloom < 0.5) diffuseColor.rgb = vec3(min(diffuseColor.r, diffuseColor.g * 0.34), diffuseColor.g, clamp(diffuseColor.b, diffuseColor.g * 0.24, diffuseColor.g * 0.42));
        ${RIME}\n        float roughnessFactor = rime > 0.45 ? 0.74 : isLeaf > 0.5 ? 0.26 : `);
      // A lit drum stands behind every leaf in here, and ice carries its light: more comes through than in the garden.
      put('vec3 leafGlow = isLeaf * ', 'vec3 leafGlow = (1.0 - 0.8 * rime) * vec3(0.8, 1.0, 1.75) * 2.1 * isLeaf * ');
    };
  }
  return bounce ? bounce.apply(m, '0.3 * openSky * openSky') : m; // on the outer leaves only, or the shade between them goes
}
function shadowMaterial(uniforms: Uniforms, point: boolean, far = false) {
  const m = point ? new THREE.MeshDistanceMaterial() : new THREE.MeshDepthMaterial();
  if (far) m.defines = { LIVING_FAR: '' };
  m.side = THREE.DoubleSide;
  m.customProgramCacheKey = () => `living-plants-${point ? 'distance' : 'depth'}`;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`).replace('#include <begin_vertex>', VERTEX_BODY);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`).replace('#include <map_fragment>', CUTOUT);
  };
  return m;
}

/** The plants that are near enough to be meshes. The cover is drawn from the same list, so it is sorted once. */
class NearPlants extends THREE.BatchedMesh {
  private sortedAt = -1;
  override onBeforeRender(...args: Parameters<THREE.BatchedMesh['onBeforeRender']>) {
    const { frame } = args[0].info.render;
    if (frame === this.sortedAt) return;
    this.sortedAt = frame; super.onBeforeRender(...args);
  }
}

/** Every plant that is a card just now: one quad, drawn as many times as there are. */
class FarPlants extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.Material> {
  /** Bakes the cards the first time it is drawn: that is the first moment there is a renderer. */
  first: ((renderer: THREE.WebGLRenderer) => void) | null = null;
  private at: THREE.InstancedBufferAttribute;
  private slots: Int32Array;
  constructor(most: number, material: THREE.Material) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0]), 3)); // which corner
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 3, 0, 3, 2]);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('farAt', at); g.instanceCount = 0;
    super(g, material);
    this.at = at; this.slots = new Int32Array(most).fill(-1);
    this.visible = false;
  }
  put(id: number, card: number, place: number) {
    if (this.slots[id]! >= 0) return;
    const slot = this.slots[id] = this.geometry.instanceCount++;
    (this.at.array as Float32Array).set([id, card, place], slot * 3);
    this.at.needsUpdate = true; this.visible = true;
  }
  drop(id: number) {
    const slot = this.slots[id]!, last = this.geometry.instanceCount - 1, a = this.at.array as Float32Array;
    if (slot < 0) return;
    a.copyWithin(slot * 3, last * 3, last * 3 + 3);
    this.slots[a[slot * 3]!] = slot; this.slots[id] = -1;
    this.geometry.instanceCount = last; this.at.needsUpdate = true; this.visible = last > 0;
  }
  override onBeforeRender(renderer: THREE.WebGLRenderer) { this.first?.(renderer); this.first = null; }
}

/** Lighting a leaf is dear, and most leaves stand behind others. The same plants again, drawn before everything else: cut
 * out but not coloured, and set a hair further back. What stands behind them is then never lit, leaves and walls alike. The
 * plants themselves draw as they would without it, so a card that rounds depth differently can't lose a leaf. */
function coverOf<M extends THREE.Mesh>(plants: M, uniforms: Uniforms): M {
  const material = shadowMaterial(uniforms, false, plants instanceof FarPlants), cover = Object.create(plants) as M; // whatever changes in the plants changes here
  material.colorWrite = false; material.polygonOffset = true; material.polygonOffsetFactor = 1; material.polygonOffsetUnits = 4;
  return Object.assign(cover, { parent: null, material, name: `${plants.name}: cover`, renderOrder: -5, onBeforeRender: plants.onBeforeRender.bind(plants) });
}

/** Stands in the scene only to be drawn into the lamps' shadow maps. */
class ShadowBatch extends THREE.BatchedMesh {
  override onBeforeRender() { (this as unknown as { _multiDrawCount: number })._multiDrawCount = 0; }
}

interface Plant {
  id: number; /** Its far card, or -1 for a tree. */ card: number; kind: LivingKind; model: PlantModel; ids: number[]; matrix: THREE.Matrix4; inverse: THREE.Matrix4;
  centre: THREE.Vector3; radius: number; reach: number; level: number; ghost: number; fade: number; wound: number; wounds: number;
}

/** The far plants of a level's first garden: a frozen one draws the same kinds from them. Two atlases would be 32 MB. */
let lent: { cards: PlantCards; of: Map<PlantModel, number>; kinds: Map<LivingKind, number>; warm: THREE.Color } | null = null;
/** Whose card a frozen plant may wear from afar when the first garden doesn't grow it. */
const LIKE: Partial<Record<LivingKind, LivingKind>> = { romaine: 'lettuce' };

export class LivingPlants {
  readonly root = new THREE.Group();
  readonly batch: NearPlants;
  readonly far: FarPlants;
  readonly cards: PlantCards;
  readonly shadows: ShadowBatch | null;
  readonly covers: THREE.Mesh[];
  /** Triangles in front of the camera at the last update, and how far the levels are drawn in. */
  triangles = 0;
  pull = 1;
  plants: Plant[] = [];
  private triangleCount: number[] = [];
  private state: THREE.DataTexture;
  private wounds: THREE.DataTexture;
  /** Where each plant stands: the top three rows of its matrix. */
  private places: THREE.DataTexture;
  private woundRow = 0;
  private free: number[] = [];
  private fading = new Set<Plant>();
  private last = new THREE.Vector3(Infinity, 0, 0);
  private uniforms;
  private trails: { pos: THREE.Vector3; centerY: number; halfH: number; radius: number; strength: number }[] = [];
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private bounds = new THREE.Box3();
  readonly frozen: boolean;
  private cap: number;
  private borrows: boolean;
  /** Called where a shot snaps a frozen plant, with how thick it was. */
  snap: ((at: THREE.Vector3, thickness: number) => void) | null = null;

  constructor(def: LivingDef) {
    this.root.name = def.frozen ? 'Frozen garden' : 'Living garden';
    this.frozen = !!def.frozen; this.cap = def.cap ?? LIVING_CAP;
    const plantings = def.garden, used = new Map<string, { kind: LivingKind; model: PlantModel; ids: number[]; shadow: number }>();
    const pick = (p: LivingPlanting) => {
      const variants = kindOf(p.kind).variants ?? 3, variant = Math.floor(seeded(p.seed)() * variants), key = `${p.kind} ${variant}`;
      let entry = used.get(key);
      if (!entry) used.set(key, entry = { kind: p.kind, model: plantModel(p.kind, variant), ids: [], shadow: -1 });
      return entry;
    };
    const chosen = plantings.map(pick), entries = [...used.values()];
    const total = (list: (THREE.BufferGeometry | null)[]) => list.reduce(([v, i], g) => [v + (g?.getAttribute('position').count ?? 0), i + (g?.index!.count ?? 0)], [0, 0]) as [number, number];
    const carded = entries.filter((e) => e.model.levels.length < LEVELS);
    const borrowed = def.frozen && lent && carded.every((e) => lent!.of.has(e.model) || lent!.kinds.has(LIKE[e.kind]!)) ? lent : null;
    this.borrows = !!borrowed;
    const cards = this.cards = borrowed?.cards ?? new PlantCards(carded.map((e) => ({ model: e.model, hangs: !!kindOf(e.kind).hangs })));
    const cardOf = new Map(carded.map((e, i) => [e.model, borrowed ? borrowed.of.get(e.model) ?? borrowed.kinds.get(LIKE[e.kind]!)! : i]));
    // Cards are baked in the garden's usual tint, and each plant's own is laid over it.
    const warm = borrowed?.warm ?? plantings.reduce((sum, { tint: [r, g, b] = [1, 1, 1] }) => sum.add(new THREE.Color(r, g, b)), new THREE.Color(0, 0, 0)).multiplyScalar(1 / Math.max(1, plantings.length));
    if (!borrowed) lent = { cards, of: cardOf, kinds: new Map(carded.map((e) => [e.kind, cardOf.get(e.model)!])), warm };
    const state = this.state = texture(2, plantings.length + GHOSTS), wounds = this.wounds = texture(1, WOUNDS * WOUND_ROWS, WOUNDS);
    const sheet = leafSheet();
    this.uniforms = {
      leafColor: { value: sheet.color }, leafData: { value: sheet.data }, livingState: { value: state }, livingWounds: { value: wounds }, livingTime: { value: 0 },
      livingWind: { value: new THREE.Vector2(...(def.frozen ? [0, 0] as const : def.wind ?? [0.8, 0.35])) }, livingFrost: { value: new THREE.Vector3(def.frozen ?? 0, -1e4, 0) }, livingPushes: { value: 0 },
      livingPlaces: { value: this.places = texture(3, plantings.length) }, cardTable: { value: cards.table },
      cardColor: { value: cards.color.texture }, cardData: { value: cards.data.texture }, cardSize: { value: cards.size }, cardWarm: { value: warm },
      livingPush: { value: Array.from({ length: PUSHERS }, () => new THREE.Vector4()) }, livingPushAt: { value: Array.from({ length: PUSHERS }, () => new THREE.Vector4()) },
    };
    this.batch = new NearPlants(plantings.length + GHOSTS, ...total(entries.flatMap((e) => e.model.levels)), material(this.uniforms, false, def.bounce, this.frozen));
    this.batch.name = 'Living plants';
    this.far = new FarPlants(plantings.length + GHOSTS, material(this.uniforms, true, def.bounce, this.frozen));
    this.far.name = 'Living plants (far)';
    this.far.first = (renderer) => cards.bake(renderer, { leafColor: this.uniforms.leafColor, leafData: this.uniforms.leafData }, ALBEDO, CUT, warm);
    for (const e of entries) for (const g of e.model.levels) { const id = this.batch.addGeometry(g); e.ids.push(id); this.triangleCount[id] = g.index!.count / 3; }
    const casting = entries.filter((e) => e.model.shadow), casters = chosen.filter((e) => e.model.shadow).length;
    this.shadows = casters ? new ShadowBatch(casters, ...total(casting.map((e) => e.model.shadow)), this.batch.material as THREE.Material) : null;
    for (const e of casting) e.shadow = this.shadows!.addGeometry(e.model.shadow!);
    const up = new THREE.Vector3(0, 1, 0), data = state.image.data as Float32Array;
    const position = new THREE.Vector3(), turn = new THREE.Quaternion(), lean = new THREE.Quaternion(), scale = new THREE.Vector3();
    plantings.forEach((p, i) => {
      const { model, ids, shadow } = chosen[i]!, kind = kindOf(p.kind), random = seeded(p.seed ^ 0x51f15e), height = model.height * p.scale;
      turn.setFromAxisAngle(up, p.yaw);
      if (p.tilt) turn.multiply(lean.setFromAxisAngle(this.a.set(0, 0, 1), -p.tilt));
      const matrix = new THREE.Matrix4().compose(position.set(...p.pos), turn, scale.setScalar(p.scale));
      const id = this.batch.addInstance(ids[3] ?? ids[0]!), card = cardOf.get(model) ?? -1, m = matrix.elements;
      if (id !== i) throw new Error('Living plants: instances must be numbered in order');
      this.batch.setMatrixAt(id, matrix);
      (this.places.image.data as Float32Array).set([m[0]!, m[4]!, m[8]!, m[12]!, m[1]!, m[5]!, m[9]!, m[13]!, m[2]!, m[6]!, m[10]!, m[14]!], i * 12);
      if (card >= 0) { this.batch.setVisibleAt(id, false); this.far.put(id, card, i); }
      const at = i * 8, tint = p.tint ?? [1, 1, 1];
      data.set([1, (kind.lean ?? 0.05) * height, kind.hangs ? -height : height, -1, tint[0], tint[1], tint[2], random()], at);
      if (this.shadows && shadow >= 0) this.shadows.setMatrixAt(this.shadows.addInstance(shadow), matrix);
      const centre = model.sphere.center.clone().applyMatrix4(matrix), radius = model.sphere.radius * p.scale;
      this.bounds.expandByPoint(this.a.copy(centre).addScalar(radius)).expandByPoint(this.a.copy(centre).addScalar(-radius));
      this.plants.push({ id, card, kind: p.kind, model, ids, matrix, inverse: matrix.clone().invert(), centre, radius, reach: THREE.MathUtils.clamp(Math.sqrt(radius / 0.5), 0.72, kind.hangs ? 1.05 : 1.9), level: 3, ghost: -1, fade: 1, wound: -1, wounds: 0 });
    });
    for (let i = 0; i < GHOSTS; i++) { const id = this.batch.addInstance(0); this.batch.setVisibleAt(id, false); this.free.push(id); }
    state.needsUpdate = wounds.needsUpdate = true;
    // (a frozen crop is thin and lit by one or two lamps: there it wins nothing)
    this.covers = (this.frozen ? [] : [this.batch, this.far]).map((plants) => coverOf<THREE.Mesh>(plants, this.uniforms));
    for (const mesh of [this.batch, this.far, this.shadows]) if (mesh) { mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; this.root.add(mesh); }
    this.batch.receiveShadow = this.far.receiveShadow = true; this.batch.castShadow = this.far.castShadow = false;
    if (this.covers.length) this.root.add(...this.covers);
    if (this.shadows) {
      this.shadows.name = 'Living plants (shadows)';
      this.shadows.castShadow = true; this.shadows.sortObjects = false;
      this.shadows.customDepthMaterial = shadowMaterial({ ...this.uniforms, livingState: { value: this.shadowState(plantings, chosen) }, livingPushes: { value: 0 } }, false);
      this.shadows.customDistanceMaterial = shadowMaterial({ ...this.uniforms, livingState: { value: this.shadowTexture! }, livingPushes: { value: 0 } }, true);
    }
    this.root.userData.ownShadows = true;
  }
  private shadowTexture: THREE.DataTexture | null = null;
  /** The shadow batch numbers its plants for itself. */
  private shadowState(plantings: LivingPlanting[], chosen: { model: PlantModel }[]) {
    const rows = plantings.map((_, i) => i).filter((i) => chosen[i]!.model.shadow), out = this.shadowTexture = texture(2, rows.length);
    const from = this.state.image.data as Float32Array, to = out.image.data as Float32Array;
    rows.forEach((i, k) => to.set(from.subarray(i * 8, i * 8 + 8), k * 8));
    out.needsUpdate = true;
    return out;
  }

  /** Frost that has climbed the plants from below: up to this height, and how much thicker there. */
  climb(height: number, more: number) { const f = this.uniforms.livingFrost.value; f.y = height; f.z = more; }

  /** Draws and vertices the whole garden holds, for tuning. */
  get size() { return { plants: this.plants.length, vertices: this.batch.geometry.getAttribute('position').count, triangles: this.batch.geometry.index!.count / 3 }; }

  private setState(id: number, fade: number) { (this.state.image.data as Float32Array)[id * 8] = fade; this.state.needsUpdate = true; }

  update(dt: number, view: THREE.Vector3, bodies: Body[], forward: THREE.Vector3 | null) {
    if (!this.frozen) { this.uniforms.livingTime.value += dt; this.push(dt, bodies); }
    const cut = !(view.distanceToSquared(this.last) < CUT_JUMP * CUT_JUMP);
    this.last.copy(view);
    // Settle the governor before a cut is seen; otherwise let it drift, so it never shows.
    for (let i = cut ? 24 : 1; i > 0; i--) {
      this.triangles = this.measure(view, forward, this.pull);
      const over = this.triangles / this.cap;
      if (over > 1) this.pull *= cut ? 0.9 : Math.max(0.93, 1 - (over - 1) * 0.5);
      else if (over < 0.86) this.pull *= cut ? 1.06 : 1.004;
      else break;
      this.pull = THREE.MathUtils.clamp(this.pull, ...PULL);
    }
    for (const p of this.plants) {
      if (p.ghost >= 0 && !cut) continue;
      const level = this.levelOf(p, p.centre.distanceTo(view) - p.radius * 0.6, this.pull);
      if (level === p.level) continue;
      this.change(p, level, cut);
    }
    for (const p of this.fading) {
      p.fade = cut ? 1 : Math.min(1, p.fade + dt / FADE);
      const id = p.ghost;
      this.setState(p.id, p.fade);
      if (p.fade < 1) { this.setState(id, -p.fade); continue; }
      this.batch.setVisibleAt(id, false); this.far.drop(id); this.free.push(id); p.ghost = -1; this.fading.delete(p);
    }
  }
  private change(p: Plant, level: number, cut: boolean) {
    const id = p.id;
    if (!cut) {
      if (!this.free.length) return; // wait its turn rather than pop
      const ghost = this.free.pop()!, data = this.state.image.data as Float32Array;
      this.batch.setMatrixAt(ghost, p.matrix); this.draw(ghost, p, p.level);
      data.copyWithin(ghost * 8, id * 8, id * 8 + 8);
      p.ghost = ghost; p.fade = 0; this.fading.add(p);
      this.setState(ghost, 0); this.setState(id, 0);
    }
    p.level = level;
    this.draw(id, p, level);
  }
  /** Draws one plant at a level under a number of its own: as a mesh in the batch, or as a card. */
  private draw(id: number, p: Plant, level: number) {
    const card = level === 3 && p.card >= 0;
    if (card) this.far.put(id, p.card, p.id); else { this.far.drop(id); this.batch.setGeometryIdAt(id, p.ids[level]!); }
    this.batch.setVisibleAt(id, !card);
  }
  private trianglesOf(p: Plant, level: number) { return level === 3 && p.card >= 0 ? 2 : this.triangleCount[p.ids[level]!]!; }

  private levelOf(p: Plant, distance: number, pull: number) {
    const d = distance / (p.reach * pull);
    // Holding on to the level it has keeps a plant at the border from flickering between two.
    for (let i = 0; i < 3; i++) if (d < STEPS[i]! * (p.level <= i ? 1.07 : 0.97)) return i;
    return 3;
  }
  private measure(view: THREE.Vector3, forward: THREE.Vector3 | null, pull: number) {
    let sum = 0;
    for (const p of this.plants) {
      const d = p.centre.distanceTo(view);
      if (forward && d > p.radius + 1 && this.a.subVectors(p.centre, view).dot(forward) < d * 0.62 - p.radius) continue;
      const level = this.levelOf(p, d - p.radius * 0.6, pull);
      sum += this.trianglesOf(p, level);
    }
    return sum;
  }

  /** Leaves give way to whoever wades through, and swing back after them. */
  private push(dt: number, bodies: Body[]) {
    for (const t of this.trails) t.strength *= Math.exp(-dt * 5.5);
    this.trails = this.trails.filter((t) => t.strength > 0.04);
    const near: Body[] = [];
    for (const b of bodies) if (this.bounds.distanceToPoint(this.a.copy(b.pos).setY(b.pos.y + b.centerY)) < 1.2) near.push(b);
    for (const b of near) {
      const last = this.trails.find((t) => t.strength > 0.5 && t.pos.distanceToSquared(b.pos) < 0.16);
      if (!last) this.trails.unshift({ pos: b.pos.clone(), centerY: b.centerY, halfH: b.halfH, radius: b.radius, strength: 0.75 });
    }
    const { livingPush, livingPushAt, livingPushes } = this.uniforms;
    let n = 0;
    const put = (b: Body, strength: number) => {
      if (n >= PUSHERS) return;
      livingPush.value[n]!.set(b.pos.x, b.pos.y + b.centerY, b.pos.z, b.radius + 0.42); livingPushAt.value[n++]!.set(b.halfH + b.radius, strength, 0, 0);
    };
    for (const b of near.slice(0, 5)) put(b, 1);
    for (const t of this.trails) put(t, t.strength);
    livingPushes.value = n;
  }

  /** Cut the leaves a shot passes through. `burst` throws the pieces. */
  shred(from: THREE.Vector3, to: THREE.Vector3, radius: number, burst: (at: THREE.Vector3, tint: readonly number[], fruit: boolean) => void) {
    let cuts = 0;
    const length = from.distanceTo(to);
    if (!length) return 0;
    for (const p of this.plants) {
      const k = THREE.MathUtils.clamp(this.a.subVectors(p.centre, from).dot(this.b.subVectors(to, from)) / (length * length), 0, 1);
      if (this.a.copy(from).lerp(to, k).distanceTo(p.centre) > p.radius + radius) continue;
      const a = this.a.copy(from).applyMatrix4(p.inverse), b = this.b.copy(to).applyMatrix4(p.inverse), size = p.matrix.getMaxScaleOnAxis(), found: { s: number; hit: PlantModel['hits'][number] }[] = [];
      for (const hit of p.model.hits) {
        const c = segSegClosest(a, b, hit.a, hit.b), reach = radius / size + hit.radius * (hit.fruit ? 1 : 0.55);
        if (c.d2 < reach * reach && !this.wounded(p, hit.a)) found.push({ s: c.s, hit });
      }
      found.sort((x, y) => x.s - y.s);
      let here = 0;
      for (const { hit } of found) {
        if (here >= (this.frozen ? 7 : 4)) break;
        if (this.wounded(p, hit.a)) continue; // the wound before it took this one too
        this.wound(p, hit.a, this.frozen ? 0.095 / size : 0.018 + 0.03 / size);
        const at = hit.b.clone().lerp(hit.a, 0.5).applyMatrix4(p.matrix);
        // Frozen leaves fly off as pale ice, and crack.
        burst(at, this.frozen ? ICE_SHARD : hit.tint, hit.fruit && !this.frozen);
        if (this.frozen && !cuts && !here) this.snap?.(at, hit.radius * size);
        here++;
      }
      cuts += here;
    }
    return cuts;
  }
  private wounded(p: Plant, at: THREE.Vector3) {
    if (p.wound < 0) return false;
    const data = this.wounds.image.data as Float32Array;
    for (let i = 0; i < WOUNDS; i++) {
      const o = (p.wound * WOUNDS + i) * 4, w = data[o + 3]!;
      if (w > 0 && (at.x - data[o]!) ** 2 + (at.y - data[o + 1]!) ** 2 + (at.z - data[o + 2]!) ** 2 < w) return true;
    }
    return false;
  }
  private wound(p: Plant, at: THREE.Vector3, radius: number) {
    const data = this.wounds.image.data as Float32Array;
    if (p.wound < 0) {
      const row = this.woundRow++ % WOUND_ROWS, old = this.plants.find((q) => q.wound === row);
      if (old) { old.wound = -1; old.wounds = 0; this.writeWoundRow(old); }
      data.fill(0, row * WOUNDS * 4, (row + 1) * WOUNDS * 4);
      p.wound = row;
      this.writeWoundRow(p);
    }
    if (p.wounds < WOUNDS) data.set([at.x, at.y, at.z, radius * radius], (p.wound * WOUNDS + p.wounds++) * 4);
    else {
      // No room for another: widen the nearest, so nothing that was cut grows back.
      let near = 0, best = Infinity;
      for (let i = 0; i < WOUNDS; i++) { const o = (p.wound * WOUNDS + i) * 4, d = Math.hypot(at.x - data[o]!, at.y - data[o + 1]!, at.z - data[o + 2]!); if (d < best) { best = d; near = o; } }
      data[near + 3] = Math.max(data[near + 3]!, (best + radius * 0.5) ** 2);
    }
    this.wounds.needsUpdate = true;
  }
  private writeWoundRow(p: Plant) {
    const data = this.state.image.data as Float32Array;
    for (const id of [p.id, p.ghost]) if (id >= 0) data[id * 8 + 3] = p.wound;
    this.state.needsUpdate = true;
  }

  dispose() {
    this.state.dispose(); this.wounds.dispose(); this.places.dispose(); this.shadowTexture?.dispose();
    this.shadows?.customDepthMaterial?.dispose(); this.shadows?.customDistanceMaterial?.dispose();
    this.shadows?.dispose(); this.batch.dispose(); for (const { material } of this.covers) (material as THREE.Material).dispose();
    // A borrower leaves the cards to the garden that made them.
    if (!this.borrows) { this.cards.dispose(); if (lent?.cards === this.cards) lent = null; }
    clearPlantModels();
  }
}

/** A float texture holding `texels` texels for each of `n` things. */
function texture(texels: number, n: number, width = 0) {
  const wide = width || Math.max(texels, Math.ceil(Math.sqrt(texels * n) / texels) * texels), high = Math.max(1, Math.ceil(texels * n / wide));
  const t = new THREE.DataTexture(new Float32Array(wide * high * 4), wide, high, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}
export { KINDS };
