// The canopy of an occupied sleep pod. The pane is opaque: the frost, the lamp behind the sleeper's head, the dark air and
// the sleeper's outline are all worked out in the one surface, so a pod with someone in it needs no inside, no sorting
// and no blending, and looks the same as an instance 40 m off as it does under your hand. The outline is a picture of the real suit
// (`silhouette`) laid 40 cm behind the glass, so it slides as you pass and never shows a face.
import * as THREE from 'three';
import { chore } from '../painters';

/** The pane, in metres. */
export const PANE = { w: 1, h: 1.92, corner: 0.18 };
/** What a pane's uv says beside where you are on it: whole numbers added to u. `lamp` is no pane but the lit bar on the pod's crown.
 * Multiples of `seed` give each pane its own clear patches. */
export const CanopyBit = { mirror: 1, child: 2, heavy: 4, lamp: 8, seed: 16 } as const;

let growth: THREE.Texture | null = null;
/** R: frost feathers grown in from the frame. G: loose crystals. Baked by scripts/canopy-frost.ts; bare glass until it has loaded. */
function canopyFrost() {
  if (growth) return growth;
  growth = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/ice/canopy.avif`);
  growth.format = THREE.RGFormat; // half the memory
  growth.anisotropy = 8;
  growth.name = 'Canopy frost';
  return growth;
}

const W = 128, H = 256;
/** How near the glass each spot of a sleeper comes (0..1 over 40 cm) and how much of the light it stops, seen square on through the
 * pane. `suit` stands in the pane's own space: x from its middle, y from its sill, -z toward you, and nobody deeper than 20 cm behind the middle. */
export function silhouette(suit: THREE.BufferGeometry[]): { near: Float32Array; cover: Float32Array } {
  const near = new Float32Array(W * H);
  for (const g of suit) {
    const p = g.getAttribute('position'), index = g.index, n = index ? index.count : p.count;
    for (let i = 0; i + 2 < n; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => { const v = index ? index.getX(i + k) : i + k; return [(p.getX(v) / PANE.w + 0.5) * W, p.getY(v) / PANE.h * H, (0.2 - p.getZ(v)) / 0.4] as const; }) as [Corner, Corner, Corner];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(area) < 1e-6) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)); y + 0.5 <= Math.min(H, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)); x + 0.5 <= Math.min(W, Math.max(a[0], b[0], c[0])); x++) {
        const u = ((b[0] - x - 0.5) * (c[1] - y - 0.5) - (b[1] - y - 0.5) * (c[0] - x - 0.5)) / area, v = ((c[0] - x - 0.5) * (a[1] - y - 0.5) - (c[1] - y - 0.5) * (a[0] - x - 0.5)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        near[y * W + x] = Math.max(near[y * W + x]!, Math.min(1, a[2] * u + b[2] * v + c[2] * (1 - u - v)));
      }
    }
  }
  const cover = near.map((v) => v > 0 ? 1 : 0);
  return { near: blur(near, 2), cover: blur(cover, 5) };
}
type Corner = readonly [number, number, number];
/** Gaussian, `s` texels wide. */
function blur(from: Float32Array, s: number) {
  const r = Math.ceil(s * 2.5), k = Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), sum = k.reduce((a, b) => a + b);
  let src = from;
  for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
    const out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) { const X = x + i * dx, Y = y + i * dy; if (X >= 0 && Y >= 0 && X < W && Y < H) v += src[Y * W + X]! * k[i + r]!; } out[y * W + x] = v / sum; }
    src = out;
  }
  return src;
}

const PARS = /* glsl */`
  uniform sampler2D uFrost, uSleeper;
  uniform float uMains;
  varying vec2 vPane;
  varying vec3 vPaneW;
  varying vec4 vPod; // its lamp, and a number of its own
  vec3 paneN = vec3(0.0); float paneIce = 0.0; vec3 paneLight = vec3(0.0);
  float paneHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float paneNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(paneHash(i), paneHash(i + vec2(1, 0)), f.x), mix(paneHash(i + vec2(0, 1)), paneHash(i + 1.0), f.x), f.y); }
`;
const SURFACE = /* glsl */`
  {
    float bits = floor(vPane.x + 0.0005), flip = mod(bits, 2.0), child = mod(floor(bits / 2.0), 2.0), heavy = mod(floor(bits / 4.0), 2.0), lamp = mod(floor(bits / 8.0), 2.0);
    vec2 pane = vec2(clamp(vPane.x - bits, 0.0, 1.0), vPane.y), size = vec2(${PANE.w.toFixed(3)}, ${PANE.h.toFixed(3)}), m = (pane - vec2(0.5, 0.0)) * size;
    vec2 at = vec2(mix(pane.x, 1.0 - pane.x, flip), pane.y);
    // Every pod its own patches of clear glass.
    float own = paneNoise(m * 2.6 + fract(vPod.a + floor(bits / 16.0) * 0.618) * 60.0) - 0.5;

    // The pane's frame: across is level, whatever way the pod is turned.
    vec3 N = inverseTransformDirection(normalize(vNormal), viewMatrix), T = normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(1e-5, 0.0, 0.0)), B = cross(N, T);
    vec3 sight = normalize(vPaneW - cameraPosition); vec2 slide = 0.72 * vec2(dot(sight, T), dot(sight, B)) / max(0.3, -dot(sight, N));

    // Frost: feathers and rime at the frame, a thin breath over the middle, loose crystals all over.
    vec2 grown = texture2D(uFrost, at).rg;
    // (on the coldest panes a second growth has crept in behind the first)
    vec2 again = 0.5 + (vec2(1.0 - at.x, at.y) - 0.5) * vec2(1.24, 1.13), within = step(abs(again - 0.5), vec2(0.5));
    if (heavy > 0.5) grown = max(grown, texture2D(uFrost, again).rg * vec2(0.8, 0.7) * within.x * within.y);
    vec2 in2 = max(abs(m - vec2(0.0, size.y * 0.5)) - (size * 0.5 - ${PANE.corner.toFixed(2)}), 0.0), in1 = abs(m - vec2(0.0, size.y * 0.5)) - (size * 0.5 - ${PANE.corner.toFixed(2)});
    float rim = ${PANE.corner.toFixed(2)} - length(in2) - min(max(in1.x, in1.y), 0.0);
    float low = 1.0 - pane.y, veil = exp(-rim * mix(mix(13.0, 8.0, low * low), 9.0, heavy)) * (1.0 + own * 0.9);
    float film = mix(0.12, 0.27, heavy) + own * mix(0.12, 0.3, heavy) + 0.1 * low;
    float ice = clamp(max(grown.r * mix(1.0, 1.25, heavy), veil * 0.6) + film + grown.g * mix(0.5, 0.8, heavy) * (1.0 - grown.r), 0.0, 1.0);
    paneIce = ice;
    // (its slope, from the picture's own: two more looks at it)
    vec2 texel = max(vec2(0.0015, 0.0008), fwidth(at) * 0.75); float here = grown.r + 0.5 * grown.g;
    vec2 gx = texture2D(uFrost, at + vec2(texel.x, 0.0)).rg, gy = texture2D(uFrost, at + vec2(0.0, texel.y)).rg;
    float fine = 1.0 - smoothstep(0.004, 0.02, max(fwidth(at.x), fwidth(at.y)));
    vec2 slope = vec2(here - gx.r - 0.5 * gx.g, here - gy.r - 0.5 * gy.g) * vec2(mix(1.0, -1.0, flip), 1.0) * 0.8 * fine;
    paneN = T * slope.x + B * slope.y;

    // Behind it: a lamp over the sleeper's head, dark teal air, and the sleeper between the two.
    const vec2 bar = vec2(0.0, 1.815);
    vec2 deep = m + slide * 0.5, body = (m + slide * 0.36) / size + vec2(0.5, 0.0);
    vec4 figure = texture2D(uSleeper, body), fx = texture2D(uSleeper, body + vec2(0.012, 0.0)), fy = texture2D(uSleeper, body + vec2(0.0, 0.0065));
    vec2 suit = mix(figure.rg, figure.ba, child), hill = vec2(suit.r - mix(fx.r, fx.b, child), suit.r - mix(fy.r, fy.b, child));
    vec2 off = deep - bar; float tube = length(vec2(max(abs(off.x) - 0.16, 0.0), off.y)), far = length(off * vec2(1.0, 0.8));
    float glow = exp(-far * 2.3), hush = exp(-tube * 34.0);
    vec3 air = vec3(0.02, 0.036, 0.075) + vec3(0.17, 0.3, 0.52) * glow;
    // Padding catches the lamp along its upper edges.
    vec2 up = normalize(bar - (m + slide * 0.36)); float lit = clamp(dot(hill, up) * 7.0, 0.0, 1.0);
    vec3 man = vec3(0.004, 0.012, 0.022) + vec3(0.13, 0.32, 0.46) * lit * (0.12 + glow);
    vec3 inside = mix(air, man, suit.g) + vec3(0.72, 0.88, 1.0) * (hush * 1.5 + exp(-tube * 9.0) * 0.34) * (1.0 - suit.g * 0.85);
    // The frost is what carries the lamp to the eye from across the hall. The sleeper's shadow falls on it from behind, and
    // is lost toward their feet, where the frost is thick.
    float shadow = suit.g * (1.0 - 0.75 * smoothstep(0.35, 0.95, ice)) * mix(0.35, 1.0, smoothstep(0.1, 0.62, pane.y));
    vec3 snow = vec3(0.6, 0.74, 1.0) * (0.2 + 0.85 * exp(-length((m - bar) * vec2(1.0, 0.72)) * 1.35)) * (1.0 - 0.72 * shadow);
    paneLight = mix(inside * (1.0 - 0.6 * ice), snow, ice) * (1.0 + (1.5 * grown.r - 0.4) * mix(0.3, 1.0, fine));
    paneLight *= mix(1.5, 0.9, heavy) * vec3(0.94, 1.0, 1.1); // (all that white under the bay's own lamps)
    paneLight = mix(paneLight, vec3(0.8, 0.95, 1.05) * 1.9, lamp);
    paneIce *= 1.0 - lamp;
    diffuseColor.rgb = vec3(0.62, 0.69, 0.76) * (0.03 + mix(0.97, 0.6, heavy) * ice * ice);
  }
`;
let pane: THREE.MeshStandardMaterial | null = null;
/** One material for every pane. `figures`: the grown sleeper's outline and the child's. In a batch, each
 * pod's colour is its lamp's: white asleep, black out. */
export function canopyMaterial(figures: () => [ReturnType<typeof silhouette>, ReturnType<typeof silhouette>]) {
  if (pane) return pane;
  const px = new Uint8Array(W * H * 4);
  const outline = new THREE.DataTexture(px, W, H); outline.minFilter = THREE.LinearMipmapLinearFilter; outline.magFilter = THREE.LinearFilter; outline.generateMipmaps = true; outline.name = 'Sleepers';
  chore(() => { const [a, c] = figures(); for (let i = 0; i < W * H; i++) px.set([a.near[i]! * 255, a.cover[i]! * 255, c.near[i]! * 255, c.cover[i]! * 255], i * 4); outline.needsUpdate = true; });
  const m = pane = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.9 });
  m.name = 'podCanopy';
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uFrost: { value: canopyFrost() }, uSleeper: { value: outline }, uMains: CANOPY_MAINS });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n  varying vec2 vPane;\n  varying vec3 vPaneW;\n  varying vec4 vPod;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vPane = uv; vPod = vec4(1.0, 1.0, 1.0, 0.0);
        vec4 paneAt = vec4(transformed, 1.0);
        #ifdef USE_BATCHING
          paneAt = batchingMatrix * paneAt;
          vPod.a = fract(dot(batchingMatrix[3].xyz, vec3(0.371, 0.573, 0.247)));
          #ifdef USE_BATCHING_COLOR
            vPod.rgb = getBatchingColor(getIndirectIndex(gl_DrawID)).rgb;
          #endif
        #endif
        vPaneW = (modelMatrix * paneAt).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <color_fragment>', SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.07, 0.74, smoothstep(0.05, 0.5, paneIce));')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(paneN, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', `
        totalEmissiveRadiance = paneLight * vPod.rgb * uMains;`);
  };
  m.customProgramCacheKey = () => 'podCanopy';
  return m;
}
/** The lamps in every pod run off the mains. */
export const CANOPY_MAINS = { value: 1 };
