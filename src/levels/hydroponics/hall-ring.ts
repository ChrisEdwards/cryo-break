// The Tower Hall's own version of the ring material: the same surfaces, with frost that climbs the room on the second
// visit, and the light its towers, bridge markers and high bays bounce onto everything round them. Lamps are few; this
// is what makes twelve glowing towers light a hall.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { DRY, RING, SHADE, ringMaterial } from '../../render/materials/ring';
import { BRIDGE_MARKERS, CHANNEL_FLOOR, CHANNEL_Z, HALL_FLOOR, TENDING_DECK, TOWERS, VAULT_PANELS, towerFoot } from './tower-layout';
import { Tiered, tiered } from '../../render/tiers';
import { put, useRing, type Coat, type Paint } from '../kit/paint';
import { DARK, FRAME, HULL, PALE, SAGE, SILVER, STEEL } from './tower-structure';

export const HALL_RING = 'ring-hall';
/** Frost everywhere, frost on what faces up, damp. */
const WEATHER = { value: new THREE.Vector3(0, 0.24, 0.22) };
/** The height the frost has climbed to, and how thick it is below that. */
export const HALL_FROST = { value: new THREE.Vector2(-1e4, 0) };
/** What the towers' light is worth on the walls and steel. */
export const TOWER_GLOW = { value: 1.4 };

/** What any surface in the hall needs to know of its light. `vault` is the height of the hull overhead. */
export const hallLight = (vaultPanels: THREE.Vector3[]) => ({
  uHallFrost: HALL_FROST, uTowerGlow: TOWER_GLOW, uVaultPanels: { value: vaultPanels },
  uTowers: { value: TOWERS.map(([x, z, h], i) => new THREE.Vector4(x, z, towerFoot(i) + 0.8, towerFoot(i) + h - 0.8)) },
});
export const vaultPanels = (vault: (x: number, z: number) => number) => VAULT_PANELS.map(([x, z]) => new THREE.Vector3(x, vault(x, z) - 1.11, z));
/** Its uniforms, and `towerMirror`: the towers and high bays as seen along `R` from `P` in a surface this rough. Each
 * lit drum is an upright streak: in the foil's creases, along the rails, and lying in the ice on the floor. */
export const HALL_LIGHT = /* glsl */`
  uniform vec2 uHallFrost; uniform float uTowerGlow; uniform vec4 uTowers[${TOWERS.length}]; uniform vec3 uVaultPanels[${VAULT_PANELS.length}];
  vec3 towerMirror(vec3 P, vec3 R, float rough) {
    float wide = 0.012 + 0.30 * rough * rough, streak = 0.0;
    for (int i = 0; i < ${TOWERS.length}; i++) {
      vec4 t = uTowers[i];
      vec2 to = t.xy - P.xz; float d = max(0.1, length(to)), run = dot(R.xz, to) / d;
      if (run < 0.05) continue;
      float off = abs(R.x * to.y - R.z * to.x) / d, at = P.y + R.y / run * d, slim = 1.4 / max(d, 2.0), low = max(t.z, P.y);
      streak += (1.0 - smoothstep(slim, slim + wide * 2.2, off / run)) * smoothstep(low - 0.6 - d * wide, low + d * wide, at) * (1.0 - smoothstep(t.w - d * wide, t.w + 2.0 + d * wide, at))
        * (0.55 + 0.45 * smoothstep(0.3, 0.8, fract((at - t.z) / 2.2))) * slim / (slim + wide);
    }
    for (int i = 0; i < ${VAULT_PANELS.length}; i++) streak += 0.8 * pow(max(0.0, dot(R, normalize(uVaultPanels[i] - P))), mix(220.0, 14.0, rough));
    return vec3(0.62, 0.86, 0.74) * streak;
  }
  /** Tower light broken up by the grating over the return channel, slanting down its walls and across its floor. */
  float channelBars(vec3 P) {
    if (abs(P.z - ${CHANNEL_Z.toFixed(2)}) > 2.25 || P.y > ${(HALL_FLOOR - 0.2).toFixed(2)} || P.y < ${(CHANNEL_FLOOR - 0.1).toFixed(2)}) return 0.0;
    float fall = ${HALL_FLOOR.toFixed(2)} - P.y, u = P.x + fall * 0.42 + (P.z - ${CHANNEL_Z.toFixed(2)}) * 0.3, v = P.z * 0.9 + fall;
    float pool = smoothstep(0.1, 0.75, sin(u * 1.55 + 0.6 * sin(u * 0.41)) * (0.75 + 0.25 * sin(u * 0.37 + 1.0)));
    float soft = 0.1 + 0.05 * fall, wide = max(fwidth(u) * 3.6, soft), slats = smoothstep(0.24 - wide * 0.5, 0.24 + wide, abs(fract(u * 3.6) - 0.5)), ties = smoothstep(0.06, 0.06 + soft, abs(fract(v * 1.25) - 0.5));
    return pool * slats * ties * (1.0 - 0.18 * fall);
  }
`;

export function hallRing(vaultPanels: THREE.Vector3[]) {
  const m = ringMaterial(undefined, WEATHER), ring = m.onBeforeCompile;
  m.name = HALL_RING;
  m.customProgramCacheKey = () => HALL_RING;
  m.onBeforeCompile = (shader, renderer) => {
    ring(shader, renderer);
    Object.assign(shader.uniforms, {
      ...hallLight(vaultPanels), uBridgeMarkers: { value: BRIDGE_MARKERS },
    });
    const swap = (from: string, to: string) => {
      if (!shader.fragmentShader.includes(from)) throw new Error(`Hall ring: ${from} is gone`);
      shader.fragmentShader = shader.fragmentShader.replace(from, to);
    };
    swap('uniform vec3 uRingCold;', `uniform vec3 uRingCold; uniform float uBridgeMarkers[${BRIDGE_MARKERS.length}];${HALL_LIGHT}`);
    // It settles on tops and drifts up from the floor. Upright faces keep their colour, or the hall turns to white noise. The decks
    // stay dark down the middle, where the cold falls through the bars.
    swap('float want = max(cold, 0.0)', `float settled = max(smoothstep(0.2, 0.8, up), 0.75 * (1.0 - smoothstep(0.0, 1.5, W.y - ${HALL_FLOOR.toFixed(1)} + M1.g * 0.8)) * step(${HALL_FLOOR.toFixed(1)}, W.y));
    settled *= 1.0 - 0.8 * (1.0 - smoothstep(0.06, 0.16, abs(W.y - ${TENDING_DECK.toFixed(1)}))) * (1.0 - smoothstep(1.35, 2.0, abs(W.x - 100.0) + M1.g * 0.5) * step(-132.6, W.z) * step(W.z, -91.0));
    float want = uHallFrost.y * (0.015 + 1.2 * settled) * (1.0 - smoothstep(uHallFrost.x - 3.5, uHallFrost.x + 0.4, W.y + M1.g * 3.0)) + max(cold, 0.0)`);
    // The farm's sage, seen under jade light: the yellow goes out of it.
    swap('diffuseColor.rgb = albedo;', `float green = smoothstep(0.01, 0.05, albedo.g - max(albedo.r, albedo.b)) * (1.0 - ringIce);
    diffuseColor.rgb = albedo * mix(vec3(1.0), vec3(0.84, 0.99, 0.94), green);`);
    swap('if (ringIce > 0.3) {', `{
      vec3 P = vRingW, N = normalize(vRingN), jade = vec3(0.0);
      for (int i = 0; i < ${TOWERS.length}; i++) {
        vec4 t = uTowers[i];
        vec3 to = vec3(t.x - P.x, clamp(P.y, t.z, t.w) - P.y, t.y - P.z);
        float d = max(1.1, length(to));
        jade += vec3(0.25, 0.50, 0.40) * (0.3 + 0.7 * max(0.0, dot(N, to / d))) / (1.0 + d * d * 0.105);
      }
      vec3 bounce = jade * uTowerGlow;
      // Bare metal mirrors the towers: each lit drum is an upright streak in the foil's creases and along the rails.
      float mirror = ringMetal * (1.0 - ringIce) * step(0.25, ringMetal);
      if (mirror > 0.0) {
        vec3 R = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
        totalEmissiveRadiance += diffuseColor.rgb * mirror * towerMirror(P, R, ringRough) * uTowerGlow * 1.7 * mix(0.3, 1.0, ringShade);
      }
      if (P.y > 34.0) for (int i = 0; i < ${VAULT_PANELS.length}; i++) { vec3 d = (P - uVaultPanels[i]) / vec3(9.5, 3.1, 8.1); bounce += vec3(0.30, 0.40, 0.42) * exp(-dot(d, d) * 0.52); }
      float across = abs(P.x - 100.0), onBridge = (1.0 - smoothstep(2.05, 2.35, across)) * (1.0 - smoothstep(0.35, 0.55, abs(P.y - ${TENDING_DECK.toFixed(2)})))
        * smoothstep(-134.0, -131.0, P.z) * (1.0 - smoothstep(-91.5, -90.8, P.z));
      if (onBridge > 0.0) {
        float warm = 0.0;
        for (int i = 0; i < ${BRIDGE_MARKERS.length}; i++) { float d = (P.z - uBridgeMarkers[i]) * 0.53; warm += exp(-d * d); }
        bounce += onBridge * vec3(0.52, 0.36, 0.17) * warm * (0.16 + 0.24 * across) * (0.4 + 0.6 * max(0.0, N.y));
      }
      bounce += vec3(0.42, 1.15, 0.72) * channelBars(P) * uTowerGlow;
      totalEmissiveRadiance += diffuseColor.rgb * bounce * mix(0.35, 1.0, ringShade);
    }
    if (ringIce > 0.3) {`);
  };
  return m;
}

/** The hall's first materials, and the kit paint each has become. Code that still asks for one by name gets the paint. */
const REPAINTED: Record<string, [Paint, Coat]> = {
  [HULL]: ['sage', {}], [STEEL]: ['steel', { frost: 0.12 }], [SILVER]: ['aluminium', { frost: 0.12 }], [DARK]: ['steelDark', { frost: 0.05 }], [SAGE]: ['sage', { frost: 0.06 }],
  [FRAME]: ['sageDark', { frost: 0.08 }], [PALE]: ['whiteCool', { frost: 0.32 }],
};

/** Everything the kit draws inside `build` wears the hall's version, and so does whatever asks for a first material. One
 * draw per zone, culled by its cells. */
export function hallSkin(b: LevelBuilder, vaultHeight: (x: number, z: number) => number, build: () => void) {
  b.derive(HALL_RING, 'steel', () => hallRing(vaultPanels(vaultHeight)));
  useRing(b);
  const sink = b as unknown as { push: (mat: string, g: THREE.BufferGeometry) => void }, own = Object.hasOwn(sink, 'push');
  const { geo } = b, push = sink.push;
  b.geo = (mat, g, o) => {
    const [paint, coat] = REPAINTED[mat] ?? [];
    if (!paint) return geo.call(b, mat === RING ? HALL_RING : mat, g, o);
    // Kit shapes come with a coat to paint on; plain ones get one.
    put(b, paint, g instanceof Tiered ? g : toRing(g), { ...coat, batch: o?.batch, shadow: o?.castShadow });
  };
  // Shells, slabs and boxes with colliders don't go through `geo`.
  sink.push = (mat, g) => {
    if (REPAINTED[mat]) b.geo(mat, g); else push.call(b, mat, g);
  };
  try { build(); } finally { b.geo = geo; if (own) sink.push = push; else delete (sink as { push?: unknown }).push; }
}

/** Any plain geometry made fit for a kit paint: loose triangles, uv in metres on the side each faces, and a neutral coat. */
export function toRing(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const from = g.index ? g.toNonIndexed() : g, out = new Tiered(), p = from.getAttribute('position');
  if (!from.getAttribute('normal')) from.computeVertexNormals();
  const n = from.getAttribute('normal'), uv = new Float32Array(p.count * 2), color = new Uint8Array(p.count * 4);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      const [u, v] = ny > nx && ny > nz ? [p.getX(k), p.getZ(k)] : nx > nz ? [p.getZ(k), p.getY(k)] : [p.getX(k), p.getY(k)];
      uv.set([u, v], k * 2); color.set([0, SHADE, 0, DRY], k * 4);
    }
  }
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.array), 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n.array), 3))
    .setAttribute('uv', new THREE.BufferAttribute(uv, 2)).setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  return tiered(out, 0.007);
}
