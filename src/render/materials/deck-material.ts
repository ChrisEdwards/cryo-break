// A layered deck: seven farm-deck finishes in one texture array, chosen texel by texel from a zone map
// (levels/shared/floor-plan.ts). One material and one draw for every floor, ramp, insert and landing of a room. Trim on
// the seams, drain rings, painted lines, stencils, wear and stains are all drawn here, not modelled.
import * as THREE from 'three';
import { DECK_LAYERS, DECK_TILE, type DeckLayer } from './deck-floor';
import { commission } from '../painters';
import { BOUNDARY_RANGE, type FloorPlan, type Stencil } from '../../levels/shared/floor-plan';

const LAYERS = DECK_LAYERS.length;
/** Bar grating, metres: clear pitch across and along, and how deep the bars are. */
const GRATING = { bar: 0.045, cross: 0.1, depth: 0.045 };

let layers: { albedo: THREE.DataArrayTexture; normal: THREE.DataArrayTexture; orm: THREE.DataArrayTexture } | null = null;
function finishes() {
  if (layers) return layers;
  const size = 512, layer = size * size * 4;
  const stack = (srgb: boolean) => {
    const t = new THREE.DataArrayTexture(new Uint8Array(layer * LAYERS), size, size, LAYERS);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  const made = layers = { albedo: stack(true), normal: stack(false), orm: stack(false) }; let left = LAYERS;
  // Each finish is painted by itself; the last one in sends them all to the GPU.
  DECK_LAYERS.forEach((name, i) => commission({ kind: 'deck', name, size }, Object.values(made), (px) => {
    left--;
    for (const key of ['albedo', 'normal', 'orm'] as const) { made[key].image.data!.set(px[key]!, i * layer); if (!left) made[key].needsUpdate = true; }
  }));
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
  const H = THREE.MathUtils.ceilPowerOfTwo(Math.max(1, y + row)); // a floor may have no stencils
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
  #if DECK_RINGS > 0
  uniform vec4 uDeckRings[DECK_RINGS];
  #endif
  uniform float uDeckUpper, uDeckUnder, uDeckRime;
  #ifdef DECK_COLORS
  uniform vec4 uDeckColors[${DECK_LAYERS.length}];
  #endif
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
    stain = uDeckRime * step(0.5, Ng.y); // ramps and landings; the plan has its own
    if (Ng.y > 0.985) {
      vec4 lv = abs(vec4(wy) - uDeckLevels);
      plan = min(min(lv.x, lv.y), min(lv.z, lv.w)) < 0.07;
      // Off the plan: deck plates, or whatever the stair treads are finished in.
      if (!plan) layer = wy > uDeckUpper ? 1.0 : uDeckUnder;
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
      if (mod(idx.r, ${(2 * LAYERS).toFixed(1)}) != mod(idx.g, ${(2 * LAYERS).toFixed(1)})) {
        float ex = texture(uDeckField, (tp + vec2(0.35, 0.0)) / uDeckSize).r;
        float ez = texture(uDeckField, (tp + vec2(0.0, 0.35)) / uDeckSize).r;
        // Where the map loses track of the far zone its distance jumps sign across one texel: a cliff, not a seam.
        vec2 slope = vec2(ex - fld.r, ez - fld.r) * uDeckPlan.z * ${(2 * BOUNDARY_RANGE / 0.35).toFixed(3)};
        if (dot(slope, slope) < 1.8) { // a true distance climbs a metre a metre
          trim = abs(bd);
          trimDir = normalize(vec2(ex - fld.r, ez - fld.r) + 1e-6) * sign(bd);
        } else zone = texelFetch(uDeckField, ti, 0).r >= 0.5 ? idx.r : idx.g; // and the blend across it means nothing
      }
      layer = mod(zone, ${LAYERS.toFixed(1)});
      bool alongZ = mod(floor(zone / ${LAYERS.toFixed(1)}), 2.0) > 0.5;
      hatch = step(${(2 * LAYERS - 0.5).toFixed(1)}, zone);
      paint = smoothstep(0.5 - paintWidth, 0.5 + paintWidth, fld.g);
      wear = fld.b; stain = fld.a * 2.0 - 1.0;
      turn = layer > 3.5 ? (alongZ ? 1.0 : 0.0) : floor(deckHash(floor(P / 2.0) + 3.7) * 4.0);

      #if DECK_RINGS > 0
      for (int i = 0; i < DECK_RINGS; i++) {
        vec4 t = uDeckRings[i];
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
      #endif
    }
    deckUV = polar ? base : deckTurn(base, turn);
    deckUVdx = polar ? bdx : deckTurn(bdx, turn);
    deckUVdy = polar ? bdy : deckTurn(bdy, turn);
    vec3 cell = vec3(deckUV, layer);
    vec3 albedo = textureGrad(uDeckAlbedo, cell, deckUVdx, deckUVdy).rgb;
    vec3 n = textureGrad(uDeckNormal, cell, deckUVdx, deckUVdy).xyz * 2.0 - 1.0;
    vec3 orm = textureGrad(uDeckOrm, cell, deckUVdx, deckUVdy).rgb;
    float rough = orm.g, metal = orm.b, ao = orm.r;
    #ifdef DECK_COLORS
    vec4 own = uDeckColors[int(layer)];
    if (own.a > 0.5) {
      float mean = dot(textureLod(uDeckAlbedo, vec3(0.5, 0.5, layer), 10.0).rgb, vec3(0.333));
      albedo = own.rgb * mix(1.0, dot(albedo, vec3(0.333)) / mean, 0.35); stain = min(stain, 0.0) * 0.4;
      if (layer > 1.5 && layer < 2.5) {
        // Flecks a few millimetres across, thrown in while it was wet; from afar, their average.
        float px = max(length(Px), length(Py));
        vec2 f = P * 46.0, at = fract(f) - 0.5 - 0.3 * (vec2(deckHash(floor(f)), deckHash(floor(f) + 7.7)) - 0.5);
        float kind = deckHash(floor(f) + 3.3), dot1 = 1.0 - smoothstep(0.12, 0.3, length(at * vec2(1.0, 1.0 + kind)));
        float fleck = mix(dot1 * step(0.8, kind), 0.03, smoothstep(0.006, 0.02, px));
        albedo = mix(albedo, kind > 0.93 ? vec3(0.2, 0.15, 0.24) : vec3(0.4, 0.43, 0.5), fleck * 0.55 * (own.a - 1.0)); rough = 0.34 + (rough - 0.4) * 0.35;
      }
    }
    #endif
    #ifdef DECK_GRATING
    if (layer > 5.5 && layer < 6.5 && Ng.y > 0.9) {
      // Real depth, worked out rather than modelled: follow the eye down into the cell to the first bar it meets.
      vec2 mesh = vec2(${GRATING.bar.toFixed(3)}, ${GRATING.cross.toFixed(3)}), q = deckUV * TILE;
      vec3 eye = normalize(W - cameraPosition);
      vec2 dir = deckTurn(eye.xz, turn) / max(0.08, -eye.y);
      vec2 cellAt = fract(q / mesh) * mesh, rim = mesh * vec2(0.09, 0.055), open = mesh - 2.0 * rim, in0 = cellAt - rim;
      float fine = max(length(deckUVdx), length(deckUVdy)) * TILE, sharp = 1.0 - smoothstep(0.006, 0.022, fine);
      vec2 slab = abs(fract(q / vec2(1.0, 2.0) + 0.5) - 0.5) * vec2(1.0, 2.0);
      if (min(slab.x, slab.y) < 0.034) {
        // The panel's own welded frame.
      } else if (in0.x > 0.0 && in0.y > 0.0 && in0.x < open.x && in0.y < open.y) {
        vec2 reach = mix(in0 / max(-dir, 1e-4), (open - in0) / max(dir, 1e-4), step(0.0, dir));
        float drop = min(reach.x, reach.y), deep = ${GRATING.depth.toFixed(3)};
        float lit = drop < deep ? mix(0.55, 0.12, drop / deep) : 0.0;
        vec3 hole = drop < deep ? albedo * lit : vec3(0.008, 0.012, 0.012);
        // Under the grating: a tray, wet and just catching the light.
        float seep = deckNoise((P + eye.xz / max(0.08, -eye.y) * 0.35) * 5.0);
        if (drop >= deep) hole += vec3(0.012, 0.018, 0.017) * smoothstep(0.35, 0.8, seep);
        vec3 avg = albedo * 0.42;
        albedo = mix(avg, hole, sharp); metal = mix(metal, metal * step(drop, deep), sharp); rough = mix(0.6, 0.7, sharp); ao = mix(0.6, 0.35, sharp);
        n = vec3(0.0, 0.0, 1.0);
      } else if (sharp < 1.0) albedo = mix(albedo * 0.42, albedo, sharp);
    }
    #endif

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
    float tw = 0.026, aa = max(min(fwidth(trim), length(fwidth(P)) * 1.5), 0.002);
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

    // Standing film: it lies in the hollows and stops at the crust, and keeps only a little of the relief under it.
    if (uDeckPlan.w > 0.0 && Ng.y > 0.6) {
      float lie = deckNoise(P * 0.55 + 3.1) * 0.5 + deckNoise(P * 1.9) * 0.28 + deckNoise(P * 6.7) * 0.14 + (1.0 - ao) * 0.3;
      float film = smoothstep(0.78 - uDeckPlan.w * 0.5, 0.9 - uDeckPlan.w * 0.42, lie) * (1.0 - crust) * (1.0 - coat * 0.5);
      albedo *= 1.0 - film * 0.34; rough = mix(rough, 0.13 + 0.1 * deckNoise(P * 13.0), film * 0.92); metal *= 1.0 - film * 0.5;
      n.xy *= 1.0 - film * 0.72;
    }
    diffuseColor.rgb = albedo;
    deckN = normalize(n);
    deckRough = rough; deckMetal = metal; deckAO = ao;
  }
`;

export interface DeckOptions {
  name: string;
  plan: FloorPlan;
  /** Up to four floor heights the plan applies to. Other level faces are deck plate or rubber inserts, others edges. */
  levels: readonly number[];
  /** Off the plan, plate above this height and `under` (rubber) below it. */
  upper?: number;
  under?: DeckLayer;
  /** 0..1: clear ice or water left standing on it in broad patches, dark and glossy, so lamps lie in it as long streaks. */
  film?: number;
  /** White crust on ramps and anything else off the plan, 0..1: match what `stain` puts on the flats. */
  rime?: number;
  /** Finishes in a colour of your own, kept clean: no bloom, no crust, and pale flecks in the resin. */
  colors?: Partial<Record<DeckLayer, number>>;
  /** How much those flecks show, 0..1 (1): under a low lamp on a dark floor they read as white specks. */
  flecks?: number;
  /** Drain rings round posts and columns: x, z, floor height, outer radius. */
  rings?: [number, number, number, number][];
}
export function deckMaterial(o: DeckOptions) {
  const { plan, rings = [] } = o, { albedo, normal, orm } = finishes(), { atlas, table } = stencilAtlas(plan.stencils);
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.6 });
  material.name = o.name;
  material.defines = { ...material.defines, DECK_RINGS: rings.length };
  const grating = plan.finishes.has('grating');
  if (grating) material.defines.DECK_GRATING = '';
  if (o.colors) material.defines.DECK_COLORS = '';
  const uniforms: Record<string, THREE.IUniform> = {
    uDeckColors: { value: DECK_LAYERS.map((name) => { const c = o.colors?.[name]; if (c === undefined) return new THREE.Vector4(); const { r, g, b } = new THREE.Color(c); return new THREE.Vector4(r, g, b, 1 + (o.flecks ?? 1)); }) },
    uDeckAlbedo: { value: albedo }, uDeckNormal: { value: normal }, uDeckOrm: { value: orm },
    uDeckIndex: { value: planTexture(plan.index, plan, false) }, uDeckField: { value: planTexture(plan.fields, plan, true) },
    uDeckStencil: { value: atlas }, uDeckStencilData: { value: table },
    uDeckPlan: { value: new THREE.Vector4(plan.origin[0], plan.origin[1], plan.res, o.film ?? 0) },
    uDeckSize: { value: new THREE.Vector2(plan.width, plan.height) },
    uDeckLevels: { value: new THREE.Vector4(...[0, 1, 2, 3].map((i) => o.levels[i] ?? -1e4)) },
    uDeckUpper: { value: o.upper ?? 1e4 }, uDeckUnder: { value: DECK_LAYERS.indexOf(o.under ?? 'rubber') }, uDeckRime: { value: o.rime ?? 0 },
    uDeckRings: { value: rings.map((r) => new THREE.Vector4(...r)) },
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
  material.customProgramCacheKey = () => `deck ${rings.length} ${grating} ${!!o.colors}`;
  material.userData.plan = plan;
  return material;
}

