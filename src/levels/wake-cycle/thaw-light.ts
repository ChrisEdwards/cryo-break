// The corridor's light, and the vapour in its pit. The walk is on standby but for one warm lamp; the pit is lit from below;
// the shutter has one hard white bar. Screens, signs and canisters are built outside `inThaw`.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { bounceVolume, type BounceField } from '../../render/materials/bounce-volume';
import { RING, RING_FINE, ringMaterial, fineRing } from '../../render/materials/ring';
import { seconds, power } from '../kit/pulse';
import { half, lean, NEAR, SHUTTER } from './thaw-plan';

export const THAW_RING = 'ring-thaw';
export const WARM = 0xffd2a6, COLD = 0xc4dcff, WHITE = 0xf2f5ff, AMBER = 0xffb673;
/** The lamp that still works, and the bar under the shutter's lintel. */
export const PILOT = [0, 3.7, -31.3] as const, BAR = [0, 3.42, SHUTTER + 0.66] as const;
/** Lit strips in the pit's walls: heights, and how bright. */
export const STRIPS = [[-1.02, 0.7], [-4.1, 0.9], [-7.2, 1.3]] as const;

const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
let field: BounceField | null = null;
const thawBounce = () => field ??= bounceVolume({
  min: [-5.4, -8.6, -60.6], max: [5.4, 7.4, -24.6], cell: 0.75, color: 0xdfe6fb, strength: power,
  sample(x, y, z) {
    let light = 0.05, fx = 0, fy = 0.06, fz = 0;
    const take = (dx: number, dy: number, dz: number, k: number) => { const l = Math.hypot(dx, dy, dz) || 1; light += k; fx += dx / l * k; fy += dy / l * k; fz += dz / l * k; };
    if (y > -0.6) {
      // The walk: standby light down from the cornices, and what the pilot throws about.
      const walk = ease(NEAR - 1.4, NEAR + 0.8, z);
      if (walk) {
        take(0, 1, 0.1, walk * 0.95 * (0.72 + 0.28 * ease(0, 3, y)) * ease(-24.5, -27, z) + walk * 0.22);
        const [px, py, pz] = PILOT, d2 = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2; take(px - x, py - y, pz - z, walk * 1.15 / (0.6 + d2 * 0.32));
      }
      // Up out of the pit: strongest over its middle, and gone where the deck shades the walls low down.
      const wide = half(z) + lean(z), span = Math.max(0, 4 - Math.abs(z + 40)), over = ease(-31.5, -36.5, z) * ease(-49.5, -43.5, z);
      take(-x * 0.35, -2.4 - y, (-40 - z) * 0.7, over * 2.5 * (0.5 + 0.12 * span) / (1 + (y / 4.6) ** 2) * (0.72 + 0.28 * Math.min(1, Math.abs(x) / wide)));
      // Down off the crown again, or it would be black.
      take(0, 1, 0, over * (0.3 + 0.5 * ease(1.4, 0.2, y)));
      // The bar over the shutter.
      const [, by, bz] = BAR, front = ease(SHUTTER - 0.25, SHUTTER + 0.05, z), db = (Math.max(0, Math.abs(x) - 1.8)) ** 2 + (by - y) ** 2 + (bz - z) ** 2; take(-x * 0.2, by - y, bz - z, front * 3.4 / (0.8 + db * 0.42) * (0.12 + 0.88 * ease(3.95, 3.3, y)));
      // The dock: dim, even, cold from its canisters low down on both sides, with a little off the atrium's door.
      const dock = 1 - ease(SHUTTER - 0.6, SHUTTER + 0.2, z);
      take(0, 1, 0, dock * 1.5 * (0.6 + 0.4 * ease(0, 3, y)) + (1 - dock) * ease(-45.5, -48, z) * 0.45);
      take(0, 3.4 - y, -59.4 - z, dock * 1.1 / (1 + (z + 59.4) ** 2 * 0.22));
    } else {
      // Under the deck, each strip lights the wall opposite, and more comes up from below than down from above.
      for (const [sy, k] of STRIPS) for (const s of [-1, 1]) { const dx = s * 3.9 - x, dy = sy - y; take(dx, dy, 0, k * 0.5 / (0.35 + (dx * dx * 0.5 + dy * dy) * 0.55)); }
      take(0, -1, 0, 0.6 * ease(-3, -8.5, y));
    }
    const l = Math.hypot(fx, fy, fz) || 1, one = Math.min(0.94, l / light);
    return { light, from: [fx / l * one, fy / l * one, fz / l * one] };
  },
});

/** Slow billows for the vapour: 24³ of smooth noise that repeats. */
function billows() {
  const n = 24, P = [3, 6, 12], data = new Uint8Array(n ** 3), v = (i: number, j: number, k: number, p: number) => { const s = Math.sin((i % p) * 127.1 + (j % p) * 311.7 + (k % p) * 74.7 + p * 9.1) * 43758.5453; return s - Math.floor(s); };
  const mix = (a: number, b: number, t: number) => a + (b - a) * t, f = (t: number) => t * t * (3 - 2 * t);
  for (let z = 0, at = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, at++) {
    let sum = 0, amp = 0.57;
    for (const p of P) {
      const X = x / n * p, Y = y / n * p, Z = z / n * p, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), a = f(X - i), c = f(Y - j), d = f(Z - k);
      sum += amp * mix(mix(mix(v(i, j, k, p), v(i + 1, j, k, p), a), mix(v(i, j + 1, k, p), v(i + 1, j + 1, k, p), a), c), mix(mix(v(i, j, k + 1, p), v(i + 1, j, k + 1, p), a), mix(v(i, j + 1, k + 1, p), v(i + 1, j + 1, k + 1, p), a), c), d); amp *= 0.5;
    }
    data[at] = Math.round(255 * Math.min(1, sum));
  }
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}
let cloud: THREE.Data3DTexture | null = null;
/** The vapour, worked out by whatever is seen through it: a short march down the part of the view ray under its top. Nothing
 * reads the depth buffer and there is no pass. Everything below the deck must be drawn in this material. */
function vapour<M extends THREE.Material>(m: M): M {
  const before = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    before(s, r);
    Object.assign(s.uniforms, { cloudMap: { value: cloud ??= billows() }, cloudTime: seconds, cloudPower: power });
    s.fragmentShader = s.fragmentShader.replace('void main() {', /* glsl */`
      uniform mediump sampler3D cloudMap; uniform float cloudTime, cloudPower;
      vec3 pitGlow(vec3 p) {
        vec3 at = (p - bounceMin) / bounceSize; at.y = clamp(at.y, 0.02, 0.98); float g = texture(bounceMap, at).r;
        return bounceColor * g * g * cloudPower * vec3(0.62, 0.82, 1.12);
      }
      vec4 pitCloud(vec3 a, vec3 b) {
        const float TOP = -0.7, DEEP = -2.9; vec3 d = b - a;
        if (b.y > TOP || d.y > -0.001) return vec4(0.0, 0.0, 0.0, 1.0);
        float len = length(d), t0 = clamp((TOP - a.y) / d.y, 0.0, 1.0), t1 = clamp((-4.6 - a.y) / d.y, 0.0, 1.0), T = 1.0; vec3 L = vec3(0.0);
        // A thin bank that heaves about under the deck's lip: a short march.
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), dt = (t1 - t0) / 8.0;
        if (dt > 0.0) for (int i = 0; i < 8; i++) {
          vec3 p = a + d * (t0 + (float(i) + j) * dt); float h = TOP - p.y;
          float n = texture(cloudMap, p * vec3(0.15, 0.23, 0.15) + vec3(cloudTime * 0.012, cloudTime * -0.016, cloudTime * 0.007)).r * 0.65
                  + texture(cloudMap, p * vec3(0.41, 0.52, 0.41) + vec3(-cloudTime * 0.02, cloudTime * -0.03, 0.0)).r * 0.35;
          float k = smoothstep(0.1, 1.3, h + (n - 0.5) * 3.0) * smoothstep(3.9, 1.9, h) * smoothstep(0.42, 0.7, n) * 0.6, o = 1.0 - exp(-k * dt * len);
          L += T * o * pitGlow(p) * 0.17; T *= 1.0 - o;
        }
        // Under it the air thickens steadily all the way down. That has an exact answer, with no steps to see.
        float h1 = max(0.0, DEEP - b.y), tau = 0.5 * 0.2 * h1 * h1 * len / -d.y;
        if (tau > 0.001) {
          float D = exp(-tau), reach = min(1.0, 1.1 / tau); vec3 near = a + d * mix(clamp((DEEP - a.y) / d.y, 0.0, 1.0), 1.0, sqrt(reach) * 0.8);
          L += T * (1.0 - D) * (pitGlow(near) + pitGlow(mix(near, b, 0.4))) * 0.5 * 0.035; T *= D;
        }
        return vec4(L, T);
      }
      void main() {`)
      .replace('#include <opaque_fragment>', /* glsl */`{
          // Satin metal mirrors the way the light comes from as a broad streak. Lamps are too few and too small to do that.
          vec3 w = (-vViewPosition) * mat3(viewMatrix) + cameraPosition, at = (w - bounceMin) / bounceSize; vec4 q = texture(bounceMap, clamp(at, 0.0, 1.0)); vec3 from = q.gba * 2.0 - 1.0; float one = length(from);
          vec3 r = reflect(normalize(w - cameraPosition), inverseTransformDirection(normal, viewMatrix));
          float lobe = pow(max(0.0, dot(r, from / max(one, 0.01))), mix(26.0, 3.0, roughnessFactor)) * one;
          outgoingLight += diffuseColor.rgb * bounceColor * (q.r * q.r * bounceStrength * lobe * metalnessFactor * 1.7);
        }
        #include <opaque_fragment>
        { vec4 v = pitCloud(cameraPosition, (-vViewPosition) * mat3(viewMatrix) + cameraPosition); gl_FragColor.rgb = gl_FragColor.rgb * v.a + v.rgb; }`);
  };
  m.customProgramCacheKey = () => key() + 'pit-cloud';
  return m;
}

/** Draw what `build` makes in the room's own material. Only `casts` throws shadows. */
export function inThaw(b: LevelBuilder, build: () => void, casts = false) {
  const lit = (m: THREE.MeshStandardMaterial, name: string) => { vapour(thawBounce().apply(m, 'mix(1.25, 1.0, smoothstep(0.03, 0.065, dot(diffuseColor.rgb, vec3(0.3333))))')); m.name = name; return m; };
  b.derive(THAW_RING, 'steel', () => lit(ringMaterial(), THAW_RING)); b.derive(`${THAW_RING}-fine`, 'steel', () => lit(fineRing(ringMaterial()), `${THAW_RING}-fine`));
  const geo = b.geo;
  b.geo = (mat, g, o) => {
    if (mat !== RING && mat !== RING_FINE) return geo.call(b, mat, g, o);
    g.userData.skin = String(g.userData.skin ?? '').replace(RING, THAW_RING);
    const shade = casts && o?.castShadow !== false, shell = o?.batch === 'shadow-shell';
    geo.call(b, mat === RING ? THAW_RING : `${THAW_RING}-fine`, g, { nativeUV: true, batch: shell ? 'shadow-shell' : shade ? 'thaw-casts' : 'thaw', castShadow: shade || shell });
  };
  try { build(); } finally { b.geo = geo; }
}
export { thawBounce };

/** The lamps that light what moves, and put a highlight on the pleats. The walls have the bounce. */
export function thawLamps(b: LevelBuilder) {
  b.lamp([PILOT[0], PILOT[1] - 0.45, PILOT[2]], 0xffe9d2, 7, 5.2, { flicker: 'hum', seed: 3 });
  // The way back into the pod bay: its leaf is dark and nothing else reaches it.
  b.lamp([0, 3.35, -27.3], 0xffe9d2, 6, 3.4);
  for (const z of [-38, -42.2]) b.lamp([0, -2.2, z], COLD, 9, 6);
  // Its reach (1.4 times the range) ends short of the monitor over the shutter.
  b.lamp([0, 2.6, -46.2], WHITE, 9, 2.8);
  // Between the kerbs, for the shine on the bellows' folds.
  b.lamp([0, -0.5, -40], COLD, 17, 7);
  b.lamp([0, 4.2, -56], WHITE, 9, 5.5, { flicker: 'hum', seed: 9 });
}
