// The frozen ring's one hard-surface material. Every kit part (src/levels/kit/) in every paint draws with
// it, so a room's whole structure, pipework and machinery is one draw per zone.
//
// Geometry carries uv in metres and a byte colour: r = paint (ring-paints.ts), g = shade (tone, lot and baked shadow;
// 170 is neutral), b = how rubbed this edge is, a = cold (128 is dry; above it frost, below it wet).
//
// The surfaces are baked files (scripts/textures.ts), decoded off the main thread and copied to the GPU a layer at a
// time. A level loads only those its own paints are made of.
import * as THREE from 'three';
import { lensNow } from '../tiers';
import { macroNoise } from './macro';
import { RING_LAYERS, RING_LAYER_SIZE, type RingLayer } from './ring-layers';
import { RING_MEANS } from './ring-means';
import { RING_PAINTS, RING_PAINT_NAMES, paintIndex, paintTile, type RingPaintName } from './ring-paints';

export const RING = 'ring';
/** The same for thin tubes seen from far off (`fineRing`). */
export const RING_FINE = 'ring-fine';
/** The same material in the Heart: no frost, damp, and lit by the garden instead of the frozen farm. */
export const GARDEN_RING = 'ring-garden';
/** Neutral shade byte, and the cold byte of a dry surface. */
export const SHADE = 170, DRY = 128;

/** The surfaces on the GPU: only the ones this session's paints are made of, in RING_LAYERS' order. 11 MB each. Bare enamel
 * (ring-wet.ts looks for it in the first place) and frost are always there. */
let layers: RingLayer[] = [], graphics: THREE.WebGLRenderer | undefined, filling: Promise<void> = Promise.resolve(), asked = false;
const wanted = new Set<RingLayer>(['enamel', 'frost']);
const U = { color: { value: null as THREE.DataArrayTexture | null }, data: { value: null as THREE.DataArrayTexture | null }, paint: { value: [] as THREE.Vector4[] }, frost: { value: 0 } };

/** The byte that names a paint in a shape's colours. Asking for it is what gets the paint's surface loaded. */
export function paintByte(paint: RingPaintName) {
  const { layer } = RING_PAINTS[paint];
  if (!wanted.has(layer)) {
    wanted.add(layer);
    // The level is already dressed, and something new has come in: fetch the set again with this one in it.
    if (layers.length && !asked) { asked = true; filling = filling.then(() => { asked = false; return fill(); }); filling.catch((e) => console.error('ring surfaces', e)); }
  }
  return paintIndex[paint];
}

/** Load the surfaces the level's paints need, once its `build` has run. Await `ready` before the first frame, and `ringDry` after
 * the script has made its own parts. */
export function ringMaps(renderer?: THREE.WebGLRenderer) {
  if (renderer) graphics = renderer;
  if (!graphics) throw new Error('ringMaps: the first call needs the renderer');
  if (!layers.length) filling = fill();
  return { ready: filling };
}
/** What has been asked for so far, in the order it is stored. */
export const ringSurfaces = (): RingLayer[] => RING_LAYERS.filter((l) => wanted.has(l.name)).map((l) => l.name);
/** Every surface asked for so far is on the GPU. */
export const ringDry = async (): Promise<void> => { const now = filling; await now; if (now !== filling) await ringDry(); };

async function fill() {
  const list = ringSurfaces(), first = !layers.length;
  if (list.length === layers.length) return;
  if (first) layers = list;
  const color = arrayOf(list.length, true), data = arrayOf(list.length, false);
  const wear = () => {
    const old = [U.color.value, U.data.value]; layers = list;
    U.color.value = color; U.data.value = data; U.paint.value = paintTable(); U.frost.value = list.indexOf('frost');
    for (const t of old) t?.dispose();
  };
  // (the first set is worn while it loads, so that shaders can be compiled; a later one when it is whole)
  if (first) wear();
  await Promise.all([pour(color, list, 'color'), pour(data, list, 'data')]);
  if (!first) wear();
}
function arrayOf(depth: number, srgb: boolean) {
  const t = new THREE.DataArrayTexture(null, RING_LAYER_SIZE, RING_LAYER_SIZE, depth);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  t.source.dataReady = false; // room for the pictures and nothing to send yet: they are poured in one by one
  t.needsUpdate = true;
  return t;
}
async function picture(name: string, kind: 'color' | 'data') {
  const url = `${import.meta.env.BASE_URL}textures/ring/${name}.${kind}.avif`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}
/** One generateMipmap at the end, not one per layer. */
async function pour(t: THREE.DataArrayTexture, list: RingLayer[], kind: 'color' | 'data') {
  const renderer = graphics!;
  t.generateMipmaps = true;
  renderer.initTexture(t);
  t.generateMipmaps = false;
  const pictures = await Promise.all(list.map((name) => picture(name, kind)));
  pictures.forEach((p, i) => {
    const from = new THREE.Texture(p);
    t.generateMipmaps = i === pictures.length - 1;
    renderer.copyTextureToTexture(from, t, null, new THREE.Vector3(0, 0, i));
    from.dispose();
    p.close();
  });
}

/** The wear kind rides on the tile size's hundreds, a thousand more says that it's kept clean, and two thousand that it's trodden. */
const WEAR = { bare: 0, polish: 100, chalk: 200, slots: 300, stitch: 400, braid: 500, chipped: 600, blocks: 700 }, CLEAN = 1000, TRODDEN = 2000;
/** Wall blocks: the side of one, and half the width of the joint round it. Metres. */
const BLOCK = 1.2, JOINT = 0.015;
/** Quilting: a diamond's width and height, and how far across it is between two seams. Metres. */
const DIAMOND = [0.26, 0.3] as const, BETWEEN = 1 / Math.hypot(1 / DIAMOND[0], 1 / DIAMOND[1]);
const N = RING_PAINT_NAMES.length;
function paintTable() {
  const rows: THREE.Vector4[] = [], c = new THREE.Color();
  for (const name of RING_PAINT_NAMES) {
    const p = RING_PAINTS[name], mean = RING_MEANS[p.layer] ?? [0.3, 0.3, 0.3];
    c.set(p.tint);
    rows.push(new THREE.Vector4(c.r / mean[0]!, c.g / mean[1]!, c.b / mean[2]!, Math.max(0, layers.indexOf(p.layer)))); // (one still to come wears enamel)
    rows.push(new THREE.Vector4(p.metal, p.rough ?? 0, p.relief ?? 1, WEAR[p.wear ?? 'bare'] + (p.clean ? CLEAN : 0) + (p.trodden ? TRODDEN : 0) + paintTile(name)));
  }
  return rows;
}

const FROST_TILE = RING_LAYERS.find((l) => l.name === 'frost')!.tile;

const VERTEX_PARS = /* glsl */`
  attribute vec4 color;
  varying vec4 vRing;
  varying vec2 vRingUv;
  varying vec3 vRingW;
  varying vec3 vRingN;
  uniform vec3 uRingRide;
  #ifdef RING_LOTS
    attribute vec4 ringLot; // per instance: tone, rubbing, extra frost, and 0..1 which production lot
    uniform vec4 uRingNear; // instances this close are drawn by the detailed pool instead (w = metres)
    varying float vRingHue;
  #endif
  #ifdef RING_FINE
    attribute float fine; // a tube's radius, metres
    uniform float uRingLens;
  #endif
`;
const PARS = /* glsl */`
  uniform highp sampler2DArray uRingColor;
  uniform highp sampler2DArray uRingData;
  uniform sampler2D uRingMacro;
  uniform vec4 uRingPaint[${N * 2}];
  uniform float uRingFrost; // where the frost is among the surfaces
  uniform vec3 uRingCold; // extra frost everywhere, frost on what faces up, wet
  varying vec4 vRing;
  varying vec2 vRingUv;
  varying vec3 vRingW;
  varying vec3 vRingN;
  #ifdef RING_LOTS
    varying float vRingHue;
  #endif
  vec3 ringN = vec3(0.0, 0.0, 1.0);
  vec3 ringFrostN = vec3(0.0);
  float ringRough = 0.6, ringMetal = 0.0, ringShade = 1.0, ringIce = 0.0, ringOpen = 0.0;
  vec2 ringDx = vec2(0.0), ringDy = vec2(0.0);
  float ringHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  mat3 ringFrame(vec3 eye, vec3 n, vec2 dx, vec2 dy) {
    vec3 q0 = dFdx(eye), q1 = dFdy(eye), q1p = cross(q1, n), q0p = cross(n, q0);
    vec3 T = q1p * dx.x + q0p * dy.x, B = q1p * dx.y + q0p * dy.y;
    float det = max(dot(T, T), dot(B, B)), s = det == 0.0 ? 0.0 : inversesqrt(det);
    return mat3(T * s, B * s, n);
  }
`;
const SURFACE = /* glsl */`
  {
    int id = int(vRing.r * 255.0 + 0.5) * 2;
    vec4 A = uRingPaint[id], B = uRingPaint[id + 1];
    float trodden = step(${TRODDEN.toFixed(1)}, B.w); B.w -= trodden * ${TRODDEN.toFixed(1)};
    float clean = step(${CLEAN.toFixed(1)}, B.w); B.w -= clean * ${CLEAN.toFixed(1)};
    float kind = floor(B.w / 100.0), blocks = step(6.5, kind), chip = step(5.5, kind) - blocks, braid = step(4.5, kind) - chip - blocks, stitch = step(3.5, kind) - braid - chip - blocks, slots = step(2.5, kind) - stitch - braid - chip - blocks, polish = max(step(0.5, kind) * step(kind, 1.5), slots), chalk = step(1.5, kind) * (1.0 - slots) * (1.0 - chip);
    vec2 uv = vRingUv / (B.w - kind * 100.0);
    ringDx = dFdx(uv); ringDy = dFdy(uv);
    vec3 tex = texture(uRingColor, vec3(uv, A.w)).rgb;
    vec4 dat = texture(uRingData, vec3(uv, A.w));
    if (clean > 0.5) { tex = mix(tex, textureLod(uRingColor, vec3(0.5, 0.5, A.w), 12.0).rgb, 0.93); dat.b = mix(dat.b, textureLod(uRingData, vec3(0.5, 0.5, A.w), 12.0).b, 0.85); }
    vec3 albedo = tex * A.rgb;
    float rough = clamp(dat.b + B.y, 0.05, 1.0), metal = B.x;
    vec3 n = vec3((dat.rg * 2.0 - 1.0) * B.z, 1.0);

    float shade = vRing.g * 1.5, up = vRingN.y;
    vec3 W = vRingW;
    vec2 wall = vec2(W.x + W.z, W.y), pl = abs(up) > 0.6 ? W.xz : wall;
    vec4 M1 = texture2D(uRingMacro, pl * 0.043 + 0.37), M2 = texture2D(uRingMacro, pl * 0.31 + 0.11);
    // Eleven years: tone drifts across a room, damp has run down the walls, dirt sits where a cloth doesn't reach.
    albedo *= shade * (1.0 + (M1.r * 0.65 + M2.g * 0.35 - 0.5) * 0.42 * (1.0 - clean * 0.8));
    float corner = 1.0 - smoothstep(0.35, 0.95, shade);
    float dirt = corner * smoothstep(0.3, 0.7, M2.a * 0.6 + M1.g * 0.5) * (1.0 - clean * 0.7);
    float run = clean < 0.5 && abs(up) < 0.6 ? smoothstep(0.52, 0.78, texture2D(uRingMacro, vec2((W.x + W.z) * 0.83, W.y * 0.05)).b) * (0.4 + M2.g * 0.8) : 0.0;
    albedo = mix(albedo, albedo * vec3(0.5, 0.47, 0.4), clamp(dirt * 0.7 + run * 0.26, 0.0, 1.0));
    rough = clamp(rough + dirt * 0.2 + run * 0.12 + (M2.r - 0.5) * 0.14, 0.05, 1.0);

    // Rubbed edges: paint gone to bright metal, metal polished, plastic chalked.
    float grit = texture2D(uRingMacro, vec2(wall.x + W.x * 0.7, wall.y + W.z * 0.7) * 2.3).g * 0.6 + M2.b * 0.55;
    float worn = smoothstep(1.02, 1.18, vRing.b * 0.62 + grit * 0.95) * step(0.02, vRing.b);
    vec3 bare = chalk > 0.5 ? albedo * 1.22 + 0.02 : polish > 0.5 ? albedo * 1.35 : vec3(0.42, 0.43, 0.43) * shade;
    albedo = mix(albedo, bare, worn * 0.85);
    if (chalk < 0.5) { rough = mix(rough, 0.34, worn); metal = mix(metal, 0.6, worn); }
    n.xy *= 1.0 - worn * 0.6;
    if (chip > 0.5) {
      // Nicks gather in patches and along edges. Each has a rim of primer round its steel.
      float knocks = texture2D(uRingMacro, pl * 1.7 + 0.21).r * 0.55 + texture2D(uRingMacro, pl.yx * 5.3 + 0.63).g * 0.45;
      float gone = knocks + (M2.r - 0.5) * 0.28 + (M1.g - 0.5) * 0.16 + vRing.b * 0.3 + corner * 0.05;
      float primer = smoothstep(0.735, 0.765, gone), steel = smoothstep(0.785, 0.83, gone);
      albedo = mix(albedo, vec3(0.2, 0.075, 0.035) * shade, primer * 0.9);
      albedo = mix(albedo, vec3(0.3, 0.29, 0.28) * shade, steel);
      rough = mix(mix(rough, 0.82, primer), 0.42, steel); metal = mix(metal * (1.0 - primer), 0.55, steel);
    }

    // Water that is still there, or froze clear: darker and glassy.
    float cold = vRing.a * 255.0 / 128.0 - 1.0, wet = clamp(max(-cold, uRingCold.z * step(-0.01, cold) * (1.0 - clean) * 0.5), 0.0, 1.0);
    if (wet > 0.0) {
      // It lies in patches on what faces up, and runs down what doesn't.
      float lie = abs(up) > 0.6 ? M2.r * 0.6 + M1.a * 0.5 : texture2D(uRingMacro, vec2((W.x + W.z) * 1.4, W.y * 0.09)).g * 0.75 + M2.r * 0.3;
      float film = smoothstep(0.66 - wet * 0.52, 0.8 - wet * 0.3, lie);
      albedo *= 1.0 - film * (0.1 + 0.28 * wet);
      rough = mix(rough, 0.12, film * (0.35 + 0.5 * wet));
      n.xy *= 1.0 - film * 0.5;
    }

    // Hoarfrost, photographed: it grows out of the high points of its own relief, thickest on what faces up.
    float want = max(cold, 0.0) + (uRingCold.x + uRingCold.y * smoothstep(0.35, 0.95, up) * (0.45 + M1.g)) * (1.0 - trodden);
    if (want > 0.004) {
      vec3 an = abs(vRingN);
      vec2 f = (an.y > an.x && an.y > an.z ? W.xz : an.x > an.z ? W.zy : W.xy) / ${FROST_TILE.toFixed(2)};
      vec3 ice = texture(uRingColor, vec3(f, uRingFrost)).rgb;
      ice = mix(vec3(dot(ice, vec3(0.3, 0.5, 0.2))), ice, 0.45); // the photograph is bluer than our lamps
      vec4 iced = texture(uRingData, vec3(f, uRingFrost));
      // It starts where the cold comes through: joints, corners and thin edges.
      float height = dot(ice, vec3(0.33)) * 0.5 + M1.g * 0.35 + M1.b * 0.2 + (texture2D(uRingMacro, f * 1.7).r - 0.5) * 0.3 + corner * 0.42 + vRing.b * 0.12 - 0.06;
      float edge = 1.18 - want * 1.2;
      ringIce = smoothstep(edge - 0.05, edge + 0.16, height);
      // A breath of rime past the edge of the thick frost.
      float haze = smoothstep(edge - 0.3, edge + 0.05, height) * 0.22;
      albedo = mix(albedo, vec3(0.62, 0.72, 0.76), haze);
      albedo = mix(albedo, ice * vec3(1.0, 1.02, 1.03) * mix(1.0, shade, 0.5), ringIce);
      rough = mix(rough, iced.b, max(ringIce, haze)); metal *= 1.0 - max(ringIce, haze);
      n.xy *= 1.0 - ringIce * 0.85;
      vec2 fn = (iced.rg * 2.0 - 1.0) * ringIce;
      ringFrostN = (an.y > an.x && an.y > an.z ? vec3(fn.x, 0.0, fn.y) : an.x > an.z ? vec3(0.0, fn.y, fn.x) : vec3(fn, 0.0)) * 1.2;
    }
    if (blocks > 0.5) {
      // The joint is worked out here, not built: lines of geometry finer than a pixel break up into dashes across a hall.
      vec2 at = abs(fract(vRingUv / ${BLOCK.toFixed(2)}) - 0.5) * ${BLOCK.toFixed(2)}, gap = ${(BLOCK / 2).toFixed(2)} - at;
      vec2 px = max(fwidth(vRingUv), vec2(1e-4)), wide = max(vec2(${JOINT}), px * 0.5);
      // Never drawn thinner than a pixel, and fainter by as much as it is widened, but always there.
      vec2 line = (1.0 - smoothstep(wide - px * 0.5, wide + px * 0.5, gap)) * pow(${JOINT} / wide, vec2(0.6));
      float joint = max(line.x, line.y);
      vec2 lip = (1.0 - smoothstep(vec2(${JOINT}), vec2(${(JOINT + 0.012).toFixed(3)}), gap)) * (1.0 - line) * (1.0 - smoothstep(0.004, 0.012, px));
      n.xy += sign(fract(vRingUv / ${BLOCK.toFixed(2)}) - 0.5) * lip * 0.7;
      albedo *= 1.0 - 0.86 * joint; rough = mix(rough, 0.95, joint); ringOpen = joint * 0.7;
    }
    if (slots > 0.5) {
      // Rounded square holes, 34 mm on a 52 mm pitch, averaged out where they are finer than a pixel.
      vec2 cell = vRingUv / 0.052, at = abs(fract(cell) - 0.5), foot = max(fwidth(cell), vec2(1e-4));
      float px = max(foot.x, foot.y), hole = 1.0 - smoothstep(-px * 0.6, px * 0.6, length(max(at - 0.24, 0.0)) - 0.09);
      hole = mix(hole, 0.42, smoothstep(0.45, 1.0, px));
      albedo *= 1.0 - 0.9 * hole; rough = mix(rough, 0.95, hole); metal *= 1.0 - hole; ringOpen = hole;
    }
    if (stitch > 0.5) {
      // Two families of seams, a unit apart, and thin wadding between them: flat, with a narrow dip at the thread.
      vec2 seams = vRingUv / vec2(${DIAMOND[0].toFixed(3)}, ${DIAMOND[1].toFixed(3)}); seams = vec2(seams.x + seams.y, seams.x - seams.y);
      vec2 at = fract(seams) - 0.5, off = abs(at) * 2.0, foot = fwidth(seams);
      float px = max(foot.x, foot.y), seen = 1.0 - smoothstep(0.12, 0.5, px), close = 1.0 - smoothstep(0.004, 0.03, px);
      vec2 fall = sign(at) * (0.1 * off + 0.5 * pow(off, vec2(9.0)));
      // The cloth gathers at each stitch: short folds across the seam that die out within a few centimetres.
      vec2 gap = (1.0 - off) * ${(BETWEEN / 2).toFixed(4)}, alongSeam = seams.yx * ${BETWEEN.toFixed(4)};
      vec2 gather = sin(alongSeam * 210.0 + sin(alongSeam * 47.0 + floor(seams + 0.5) * 9.0) * 2.4) * exp(-gap * 42.0) * close * 0.12;
      vec2 lean = fall + gather.yx;
      n.xy = n.xy * 0.6 + vec2(lean.x + lean.y, lean.x - lean.y) * 0.4 * seen;
      float d = min(gap.x, gap.y), crease = 1.0 - smoothstep(0.0, 0.011, d), run = gap.x < gap.y ? alongSeam.x : alongSeam.y;
      float thread = (1.0 - smoothstep(0.0012, 0.0026, d)) * smoothstep(0.25, 0.4, abs(fract(run / 0.0085) - 0.5) * 2.0) * close;
      // A plain weave of 2.4 mm yarn, close up only: matt cloth, where a smooth skin would read as leather.
      vec2 yarn = vRingUv / 0.0024; float knit = sin(yarn.x * 3.1416) * sin(yarn.y * 3.1416) * (1.0 - smoothstep(0.25, 0.7, max(fwidth(yarn.x), fwidth(yarn.y))));
      float dark = mix(0.93, 1.0 - 0.4 * crease * crease, seen) * (1.0 + 0.14 * knit);
      albedo *= dark * (1.0 + thread * 2.2); rough = max(rough, 0.92); ringOpen = crease * 0.35 * seen;
    }
    if (braid > 0.5) {
      // Two sets of strands wound opposite ways, each passing over one and under the next. Averaged out where finer than a pixel.
      vec2 turns = vec2(vRingUv.x + vRingUv.y, vRingUv.x - vRingUv.y) / 0.012, id2 = floor(turns), in01 = fract(turns) - 0.5;
      float px = max(fwidth(turns.x), fwidth(turns.y)), seen = 1.0 - smoothstep(0.2, 0.7, px), over = mod(id2.x + id2.y, 2.0);
      float across = mix(in01.x, in01.y, over), along = mix(in01.y, in01.x, over), crown = 1.0 - 4.0 * across * across, dive = cos(along * 3.1416);
      vec2 tip = mix(vec2(1.0, 1.0), vec2(1.0, -1.0), over);
      n.xy += normalize(tip) * across * 1.7 * seen;
      float wire = 0.8 + 0.2 * cos(across * 37.7) * (1.0 - smoothstep(0.03, 0.12, px));
      albedo *= mix(0.72, (0.25 + 0.95 * crown * dive) * wire, seen); ringOpen = (1.0 - crown * dive) * 0.6 * seen;
    }
    #ifdef RING_LOTS
      albedo *= mix(vec3(0.9, 1.0, 1.03), vec3(1.12, 1.0, 0.86), vRingHue);
    #endif
    diffuseColor.rgb = albedo;
    ringN = normalize(n); ringRough = rough; ringMetal = metal;
    ringShade = clamp(shade, 0.0, 1.0);
  }
`;
const GLINT = /* glsl */`
  if (ringIce > 0.3) {
    vec3 cell = floor(vRingW * 90.0);
    float near = 1.0 - smoothstep(0.002, 0.006, length(fwidth(vRingW)));
    vec3 dir = normalize(vec3(ringHash(cell), ringHash(cell + 3.1), ringHash(cell + 7.7)) - 0.5);
    totalEmissiveRadiance += vec3(0.5, 0.62, 0.66) * pow(max(dot(dir, normalize(vViewPosition)), 0.0), 60.0) * step(0.93, ringHash(cell + 11.3)) * ringIce * near;
  }
`;

/** A zone's own weather for the whole material: x frost everywhere, y frost on what faces up, z damp. */
export const RING_COLD = { value: new THREE.Vector3(0, 0.12, 0.25) };

/** The ring material for an `InstancedMesh` whose instances each carry a `ringLot`, so thousands of one part still differ.
 * `near` leaves out the instances within `near.value.w` metres of a point, for a pool of detailed copies to draw.
 * Safe to make before the surfaces load. */
export function ringLots(near?: { value: THREE.Vector4 }) {
  const m = ringMaterial(undefined, RING_COLD, near ?? { value: new THREE.Vector4(0, 0, 0, -1) });
  m.name = `${RING}-lots`;
  return m;
}

/** Make a ring material draw tubes that carry `fine` (a coat's `fine`) never thinner than 1.3 pixels, and darker by as much as
 * they are widened. Finer than a pixel, a pale line breaks up into dashes that crawl as you move. */
export function fineRing<M extends THREE.MeshStandardMaterial>(m: M): M { m.defines = { ...m.defines, RING_FINE: '' }; m.name += '-fine'; return m; }

const STILL = { value: new THREE.Vector3() };
/** The same material for something that travels. Damp, rub and frost are laid out in the room, so on a moving piece they would
 * stay behind and seem to scroll over it: keep `ride` at how far it has gone. Shares the base's program. */
export function ridingRing(base: THREE.Material, ride: THREE.Vector3): THREE.Material {
  const m = base.clone(), own = { value: ride };
  m.name = base.name; m.defines = { ...base.defines };
  m.onBeforeCompile = (shader, renderer) => { base.onBeforeCompile(shader, renderer); shader.uniforms.uRingRide = own; };
  m.customProgramCacheKey = () => base.customProgramCacheKey();
  return m;
}

/** `weather` is RING_COLD, or your own for something whose frost comes and goes. */
export function ringMaterial(renderer?: THREE.WebGLRenderer, weather: { value: THREE.Vector3 } = RING_COLD, lots?: { value: THREE.Vector4 }) {
  if (!lots && weather === RING_COLD) ringMaps(renderer);
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.75 });
  m.name = RING;
  if (lots) m.defines = { ...m.defines, RING_LOTS: '' };
  m.onBeforeCompile = (shader) => {
    ringMaps(renderer);
    Object.assign(shader.uniforms, {
      uRingColor: U.color, uRingData: U.data, uRingFrost: U.frost, uRingMacro: { value: macroNoise() },
      uRingPaint: U.paint, uRingCold: weather, uRingRide: STILL, ...(lots ? { uRingNear: lots } : {}), ...(m.defines?.RING_FINE !== undefined ? { uRingLens: lensNow } : {}),
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRing = color; vRingUv = uv;
        #ifdef USE_INSTANCING
          mat4 ringM = modelMatrix * instanceMatrix;
        #elif defined(USE_BATCHING)
          mat4 ringM = modelMatrix * batchingMatrix;
        #else
          mat4 ringM = modelMatrix;
        #endif
        vRingW = (ringM * vec4(transformed, 1.0)).xyz;
        vRingN = normalize(mat3(ringM) * objectNormal);
        #ifdef RING_FINE
          float least = 0.65 * distance(vRingW, cameraPosition) / uRingLens;
          if (fine < least) { transformed += objectNormal * (least - fine); vRing.g *= max(0.3, fine / least); }
        #endif
        #ifdef RING_LOTS
          vRing.g = min(1.0, vRing.g * ringLot.x); vRing.b = min(1.0, vRing.b * ringLot.y); vRing.a = clamp(vRing.a + ringLot.z * 0.5, 0.0, 1.0);
          vRingUv += fract(ringLot.w * vec2(17.3, 41.7)) * 5.0;
          vRingHue = ringLot.w;
          if (distance(ringM[3].xyz, uRingNear.xyz) < uRingNear.w) transformed = vec3(0.0);
        #endif
        vRingW -= uRingRide;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ringRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = ringMetal;')
      .replace('#include <normal_fragment_maps>', `
        normal = normalize(ringFrame(-vViewPosition, normal, ringDx, ringDy) * ringN);
        if (ringIce > 0.0) normal = normalize(normal + (viewMatrix * vec4(ringFrostN, 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', GLINT)
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= mix(0.55, 1.0, ringShade);
        reflectedLight.indirectSpecular *= ringShade * ringShade * (1.0 - ringOpen); reflectedLight.directSpecular *= 1.0 - ringOpen;`);
  };
  m.customProgramCacheKey = () => lots ? `${RING}-lots` : RING;
  return m;
}
