// The Tower Hall's layered floor: six farm-deck finishes in one texture array, chosen texel by texel from the zone map
// in tower-floor-plan.ts. One material, so every floor, ramp, stair insert and landing in the hall stays in the draws
// the single MT4 floor used to take. Trim, drains round each tower, painted lines, stencils, wear and stains are all
// drawn here, not modelled.
import * as THREE from 'three';
import { DECK_TILE, deckFloorLayers } from '../../render/materials/deck-floor';
import { TENDING_DECK, TOWERS, towerFoot } from './tower-layout';
import {
  BOUNDARY_RANGE, PLAN_LEVELS, PLAN_ORIGIN, PLAN_RES, towerFloorPlan, type FloorPlan, type Mat, type Stencil,
} from './tower-floor-plan';

export const TOWER_FLOOR = 'tower-deck-floor';
/** Tread plate round each tower's foot, a ring of drain plate, and a polished coping at the edge. */
export const APRON = 2.45;

let layers: { albedo: THREE.DataArrayTexture; normal: THREE.DataArrayTexture; orm: THREE.DataArrayTexture } | null = null;
function finishes() {
  if (layers) return layers;
  const pixels = deckFloorLayers(512), size = pixels[0]!.size, depth = pixels.length;
  const stack = (key: 'albedo' | 'normal' | 'orm', srgb: boolean) => {
    const data = new Uint8Array(size * size * 4 * depth);
    pixels.forEach((p, i) => data.set(p[key], i * size * size * 4));
    const t = new THREE.DataArrayTexture(data, size, size, depth);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  };
  layers = { albedo: stack('albedo', true), normal: stack('normal', false), orm: stack('orm', false) };
  return layers;
}

/** Each distinct stencil text gets a cell in one canvas, sized to its world aspect. */
function stencilAtlas(stencils: Stencil[]) {
  const W = 1024, cell = 512, texts = [...new Map(stencils.map((s) => [s.text, s])).values()];
  const rects = new Map<string, [number, number, number, number]>();
  let x = 0, y = 0, row = 0;
  const placed = texts.map((s) => {
    const h = Math.round(cell * s.size[1] / s.size[0]);
    if (x + cell > W) { x = 0; y += row; row = 0; }
    const r: [number, number, number, number] = [x, y, cell, h];
    x += cell; row = Math.max(row, h);
    return [s, r] as const;
  });
  const H = THREE.MathUtils.ceilPowerOfTwo(y + row);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [s, [rx, ry, rw, rh]] of placed) {
    c.save();
    c.beginPath(); c.rect(rx + 4, ry + 4, rw - 8, rh - 8); c.clip();
    const size = rh * 0.74;
    c.font = `700 ${size}px "DIN Condensed", "Arial Narrow", "Roboto Condensed", Arial, sans-serif`;
    const measured = c.measureText(s.text).width, squeeze = Math.min(1, (rw * 0.9) / measured);
    c.translate(rx + rw / 2, ry + rh / 2 + size * 0.04);
    c.scale(squeeze, 1);
    c.fillText(s.text, 0, 0);
    c.restore();
    // Stencil bridges: the thin gaps a cut stencil leaves through each letter's bowls.
    c.save();
    c.globalCompositeOperation = 'destination-out';
    for (let k = rx + rh * 0.3; k < rx + rw - 10; k += rh * 0.83) c.fillRect(k, ry + rh * 0.47, Math.max(2, rh * 0.022), rh * 0.05);
    c.restore();
    rects.set(s.text, [rx / W, ry / H, (rx + rw) / W, (ry + rh) / H]);
  }
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.anisotropy = 8; atlas.colorSpace = THREE.NoColorSpace; atlas.flipY = false;
  // Three texels per stencil: centre and half size, its up direction, its rectangle in the atlas.
  const data = new Float32Array(Math.max(1, stencils.length) * 3 * 4);
  stencils.forEach((s, i) => {
    const r = rects.get(s.text)!;
    data.set([s.at[0], s.at[1], s.size[0] / 2, s.size[1] / 2], i * 4);
    data.set([s.up[0], s.up[1], 0, 0], (stencils.length + i) * 4);
    data.set(r, (stencils.length * 2 + i) * 4);
  });
  const table = new THREE.DataTexture(data, Math.max(1, stencils.length), 3, THREE.RGBAFormat, THREE.FloatType);
  table.needsUpdate = true;
  return { atlas, table };
}

function planTexture(data: Uint8Array, plan: FloorPlan, filtered: boolean) {
  const t = new THREE.DataTexture(data, plan.width, plan.height);
  t.magFilter = t.minFilter = filtered ? THREE.LinearFilter : THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

const GLSL_COMMON = /* glsl */`
  uniform highp sampler2DArray uDeckAlbedo;
  uniform highp sampler2DArray uDeckNormal;
  uniform highp sampler2DArray uDeckOrm;
  uniform highp sampler2D uDeckIndex;
  uniform highp sampler2D uDeckField;
  uniform highp sampler2D uDeckStencil;
  uniform highp sampler2D uDeckStencilData;
  uniform vec4 uDeckPlan;
  uniform vec2 uDeckSize;
  uniform vec4 uDeckLevels;
  uniform vec4 uDeckTowers[${TOWERS.length}];
  varying vec3 vDeckW;
  varying vec3 vDeckN;
  vec3 deckN = vec3(0.0, 0.0, 1.0);
  vec2 deckTilt = vec2(0.0);
  vec2 deckUV = vec2(0.0), deckUVdx = vec2(0.0), deckUVdy = vec2(0.0);
  float deckRough = 0.6, deckMetal = 0.0, deckAO = 1.0;

  float deckHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float deckNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(deckHash(i), deckHash(i + vec2(1.0, 0.0)), f.x),
      mix(deckHash(i + vec2(0.0, 1.0)), deckHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  vec2 deckTurn(vec2 v, float q) {
    return q < 0.5 ? v : q < 1.5 ? vec2(-v.y, v.x) : q < 2.5 ? -v : vec2(v.y, -v.x);
  }
  mat3 deckFrame(vec3 eyePos, vec3 n, vec2 uvdx, vec2 uvdy) {
    vec3 q0 = dFdx(eyePos), q1 = dFdy(eyePos);
    vec3 q1perp = cross(q1, n), q0perp = cross(n, q0);
    vec3 T = q1perp * uvdx.x + q0perp * uvdy.x, B = q1perp * uvdx.y + q0perp * uvdy.y;
    float det = max(dot(T, T), dot(B, B));
    float s = det == 0.0 ? 0.0 : inversesqrt(det);
    return mat3(T * s, B * s, n);
  }
`;

const GLSL_SURFACE = /* glsl */`
  {
    const float TILE = ${DECK_TILE.toFixed(1)};
    vec3 W = vDeckW;
    vec3 Ng = normalize(vDeckN);
    vec2 P = W.xz, Px = dFdx(P), Py = dFdy(P);
    float wy = W.y;
    // The zone map, read once for every pixel so its derivatives stay defined.
    vec2 tp = (P - uDeckPlan.xy) * uDeckPlan.z;
    ivec2 ti = ivec2(clamp(floor(tp), vec2(0.0), uDeckSize - 1.0));
    vec4 idx = floor(texelFetch(uDeckIndex, ti, 0) * 255.0 + 0.5);
    vec4 fld = texture(uDeckField, tp / uDeckSize);
    float paintWidth = max(fwidth(fld.g), 0.004);

    float layer = 1.0, turn = 0.0, lot = deckHash(floor(P / 2.0) + 11.1), dim = 1.0;
    float trim = 9.0, paint = 0.0, wear = 0.0, stain = 0.0, hatch = 0.0;
    vec2 trimDir = vec2(0.0);
    bool plan = false, polar = false;
    vec2 base = P / TILE, bdx = Px / TILE, bdy = Py / TILE;
    if (Ng.y > 0.985) {
      vec4 lv = abs(vec4(wy) - uDeckLevels);
      plan = min(min(lv.x, lv.y), min(lv.z, lv.w)) < 0.07;
      // Off the plan: deck plates, or the rubber inserts on the stair treads.
      if (!plan) layer = wy > ${(TENDING_DECK - 0.3).toFixed(2)} ? 1.0 : 3.0;
    } else if (Ng.y < 0.5) {
      // Edges of slabs, ramps and treads: the same plate seen end on, in shade.
      vec2 t = normalize(vec2(-Ng.z, Ng.x) + 1e-5);
      base = vec2(dot(P, t), -wy) / TILE;
      bdx = vec2(dot(Px, t), -dFdx(wy)) / TILE; bdy = vec2(dot(Py, t), -dFdy(wy)) / TILE;
      dim = 0.55;
    }
    if (plan) {
      float bd = (fld.r - 0.5) * ${(2 * BOUNDARY_RANGE).toFixed(2)};
      float zone = bd >= 0.0 ? idx.r : idx.g;
      if (mod(idx.r, 12.0) != mod(idx.g, 12.0)) {
        float ex = texture(uDeckField, (tp + vec2(0.35, 0.0)) / uDeckSize).r;
        float ez = texture(uDeckField, (tp + vec2(0.0, 0.35)) / uDeckSize).r;
        trim = abs(bd);
        trimDir = normalize(vec2(ex - fld.r, ez - fld.r) + 1e-6) * sign(bd);
      }
      layer = mod(zone, 6.0);
      bool alongZ = mod(floor(zone / 6.0), 2.0) > 0.5;
      hatch = step(11.5, zone);
      paint = smoothstep(0.5 - paintWidth, 0.5 + paintWidth, fld.g);
      wear = fld.b; stain = fld.a * 2.0 - 1.0;
      turn = layer > 3.5 ? (alongZ ? 1.0 : 0.0) : floor(deckHash(floor(P / 2.0) + 3.7) * 4.0);

      for (int i = 0; i < ${TOWERS.length}; i++) {
        vec4 t = uDeckTowers[i];
        if (abs(wy - t.z) > 0.2) continue;
        vec2 rel = P - t.xy;
        float r = length(rel);
        if (r > t.w + 1.2) continue;
        // Runoff off the trays dried to a white crust round the foot.
        stain = max(stain, 0.9 * (1.0 - smoothstep(1.7, t.w + 1.1, r)) * (0.45 + 0.55 * deckNoise(P * 3.1 + t.xy)));
        if (r >= t.w) {
          if (r - t.w < trim) { trim = r - t.w; trimDir = -rel / r; }
          continue;
        }
        float inner = t.w - 0.52, outer = t.w - 0.2;
        paint = 0.0; hatch = 0.0; turn = 0.0;
        trim = min(min(abs(r - inner), abs(r - outer)), t.w - r);
        trimDir = rel / r * (abs(r - inner) < abs(r - outer) ? sign(r - inner) : sign(r - outer));
        if (r > inner && r < outer) {
          // Radial slots: across the ring, every few centimetres round it.
          layer = 5.0; polar = true;
          float a = atan(rel.y, rel.x);
          base = vec2(a * outer, r - inner) / TILE;
          vec2 tang = vec2(-rel.y, rel.x) / r, rad = rel / r;
          bdx = vec2(dot(Px, tang) * outer / r, dot(Px, rad)) / TILE;
          bdy = vec2(dot(Py, tang) * outer / r, dot(Py, rad)) / TILE;
        } else layer = 1.0;
      }
    }
    deckUV = polar ? base : deckTurn(base, turn);
    deckUVdx = polar ? bdx : deckTurn(bdx, turn);
    deckUVdy = polar ? bdy : deckTurn(bdy, turn);
    vec3 cell = vec3(deckUV, layer);
    vec3 albedo = textureGrad(uDeckAlbedo, cell, deckUVdx, deckUVdy).rgb;
    vec3 n = textureGrad(uDeckNormal, cell, deckUVdx, deckUVdy).xyz * 2.0 - 1.0;
    vec3 orm = textureGrad(uDeckOrm, cell, deckUVdx, deckUVdy).rgb;
    float rough = orm.g, metal = orm.b, ao = orm.r;

    // Production lots: each two-metre panel was laid from a slightly different batch.
    albedo *= dim * (0.94 + lot * 0.12);
    rough = clamp(rough + (lot - 0.5) * 0.08, 0.05, 1.0);
    // Traffic polish.
    albedo = mix(albedo, albedo * 1.16 + 0.012, wear * 0.55);
    rough *= 1.0 - 0.32 * wear;
    n.xy *= 1.0 - 0.35 * wear;
    // Mineral crust where water dried, grime where it didn't reach.
    float grain = deckNoise(P * 7.3) * 0.6 + deckNoise(P * 23.0) * 0.4;
    float crust = clamp(stain, 0.0, 1.0) * smoothstep(0.3, 0.75, grain * 0.7 + stain * 0.5);
    albedo = mix(albedo, vec3(0.56, 0.6, 0.58), crust * 0.6);
    rough = mix(rough, 0.86, crust * 0.7);
    n.xy *= 1.0 - crust * 0.5;
    albedo *= 1.0 + min(stain, 0.0) * 0.5 * (0.6 + grain * 0.6);

    // Paint: lines, keep-clear hatching and stencils, worn off where the traffic ran.
    float stripes = hatch * smoothstep(0.42, 0.46, fract((P.x + P.y) * 2.2)) * (1.0 - smoothstep(0.9, 0.94, fract((P.x + P.y) * 2.2)));
    float stencil = 0.0;
    if (plan && idx.a > 0.5) {
      int id = int(idx.a) - 1;
      vec4 frame = texelFetch(uDeckStencilData, ivec2(id, 0), 0);
      vec2 up = texelFetch(uDeckStencilData, ivec2(id, 1), 0).xy;
      vec4 area = texelFetch(uDeckStencilData, ivec2(id, 2), 0);
      vec2 d = P - frame.xy;
      vec2 local = vec2(dot(d, vec2(-up.y, up.x)), dot(d, up)) / frame.zw;
      if (abs(local.x) < 1.0 && abs(local.y) < 1.0) {
        vec2 uv = vec2(mix(area.x, area.z, local.x * 0.5 + 0.5), mix(area.w, area.y, local.y * 0.5 + 0.5));
        stencil = texture(uDeckStencil, uv).a;
      }
    }
    float coat = max(max(paint, stripes), stencil);
    // Stencils are repainted; lines and hatching wear through where the traffic runs.
    float scuffed = deckNoise(P * 11.0) * 0.5 + deckNoise(P * 37.0) * 0.3 + 0.42 - crust * 0.3 - (stencil > 0.0 ? 0.08 : wear * 0.45);
    coat *= smoothstep(0.2, 0.5, scuffed);
    albedo = mix(albedo, vec3(0.6, 0.62, 0.6) * (0.92 + lot * 0.08), coat * 0.92);
    rough = mix(rough, 0.58, coat); metal = mix(metal, 0.0, coat);
    n.xy *= 1.0 - coat * 0.75;

    // Stainless trim on every seam between finishes, crowned so it catches the light.
    float tw = 0.026, aa = max(fwidth(trim), 0.002);
    float strip = 1.0 - smoothstep(tw - aa, tw + aa, trim);
    if (strip > 0.0) {
      float brush = deckNoise(vec2(dot(P, vec2(-trimDir.y, trimDir.x)) * 40.0, trim * 3.0));
      albedo = mix(albedo, vec3(0.46, 0.47, 0.48) * (0.9 + brush * 0.2), strip);
      rough = mix(rough, 0.3 + brush * 0.1, strip); metal = mix(metal, 0.92, strip);
      ao = mix(ao, 1.0, strip);
      n = mix(n, vec3(0.0, 0.0, 1.0), strip);
      deckTilt = trimDir * (trim / tw) * 0.55 * strip;
    }
    // The seam itself: a dark hairline either side of the strip.
    albedo *= 1.0 - 0.6 * (1.0 - smoothstep(0.0, aa * 1.5, abs(trim - tw)));

    diffuseColor.rgb = albedo;
    deckN = normalize(n);
    deckRough = rough; deckMetal = metal; deckAO = ao;
  }
`;

export function towerFloorMaterial(mats: Mat[]) {
  const plan = towerFloorPlan(mats);
  const { albedo, normal, orm } = finishes();
  const { atlas, table } = stencilAtlas(plan.stencils);
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.6 });
  material.name = TOWER_FLOOR;
  const uniforms = {
    uDeckAlbedo: { value: albedo }, uDeckNormal: { value: normal }, uDeckOrm: { value: orm },
    uDeckIndex: { value: planTexture(plan.index, plan, false) }, uDeckField: { value: planTexture(plan.fields, plan, true) },
    uDeckStencil: { value: atlas }, uDeckStencilData: { value: table },
    uDeckPlan: { value: new THREE.Vector4(PLAN_ORIGIN[0], PLAN_ORIGIN[1], PLAN_RES, 0) },
    uDeckSize: { value: new THREE.Vector2(plan.width, plan.height) },
    uDeckLevels: { value: new THREE.Vector4(...PLAN_LEVELS) },
    uDeckTowers: { value: TOWERS.map(([x, z], i) => new THREE.Vector4(x, z, towerFoot(i), APRON)) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDeckW;\nvarying vec3 vDeckN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDeckW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vDeckN = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_COMMON}`)
      .replace('#include <map_fragment>', GLSL_SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = deckRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = deckMetal;')
      .replace('#include <normal_fragment_maps>', `
        normal = normalize(deckFrame(-vViewPosition, normal, deckUVdx, deckUVdy) * deckN);
        normal = normalize(normal + (viewMatrix * vec4(deckTilt.x, 0.0, deckTilt.y, 0.0)).xyz);`)
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= deckAO;
        reflectedLight.indirectSpecular *= mix(1.0, deckAO, 0.7);`);
  };
  material.customProgramCacheKey = () => TOWER_FLOOR;
  material.userData.plan = plan;
  return material;
}

