// Lighting language for the station. Real stations are lit by *practical* fixtures, each with its own colour
// temperature and character, not by neon. This module holds the palette (Kelvin -> RGB), the flicker patterns that make
// fixtures feel powered (and failing), and the volumetric beam + dust that let a spotlight read through fog.
import * as THREE from 'three';

/** blackbody colour temperature -> sRGB hex (Tanner Helland's fit, good from 1000 K to 40000 K) */
export function kelvin(k: number): number {
  const t = k / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
  return (c(r) << 16) | (c(g) << 8) | c(b);
}

/** the station's light sources. Each has a believable colour; neon is reserved for signage and machine status. */
export const LIGHT = {
  /** incandescent / tungsten work lamp: warm, homely, rare on a station (crew areas, workbenches) */
  tungsten: kelvin(2700),
  /** halogen task light */
  halogen: kelvin(3300),
  /** office fluorescent: slightly green-shifted 4100 K, the dominant light of any institution */
  fluoro: 0xe9f2df,
  /** medical / clean-room 6500 K panels */
  daylight: kelvin(6500),
  /** low-pressure sodium: deep orange, utility corridors and maintenance shafts */
  sodium: 0xff9330,
  /** mercury-vapour high-bay: cold blue-green, warehouses and cold storage */
  mercury: 0xbfe8e0,
  /** emergency lighting */
  emergency: 0xff2a1a,
  /** standby / night-cycle lighting, very dim blue */
  night: 0x4a6aa8,
} as const;

export type Flicker = 'steady' | 'hum' | 'faulty' | 'dying' | 'breathe' | 'beacon' | 'strobe';

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * 0..1 output of a fixture at time t. Seeded so neighbouring fixtures don't flicker in sync.
 * - hum: a powered fluorescent, near-imperceptible ripple
 * - faulty: on, then every few seconds the starter stutters (rapid on/off bursts), sometimes a long drop-out
 * - dying: mostly dark; sputters on in short, irregular bursts
 * - breathe: slow sine (standby screens, night lights)
 * - beacon: rotating emergency lamp, sharp periodic sweep
 * - strobe: hazard strobe double-flash
 */
export function flickerLevel(kind: Flicker, t: number, seed: number): number {
  switch (kind) {
    case 'steady': return 1;
    case 'hum': return 0.96 + 0.04 * Math.sin(t * 754 + seed);
    case 'faulty': {
      const slot = Math.floor(t / 0.9 + seed * 13), r = hash(slot + seed);
      if (r > 0.82) { // a stutter burst in this slot
        const f = Math.floor(t * 22 + seed), b = hash(f * 3.1 + seed);
        return b > 0.45 ? 1 : 0.05 + b * 0.3;
      }
      if (r < 0.03) return 0.12; // brief drop-out
      return 0.97 + 0.03 * Math.sin(t * 754 + seed);
    }
    case 'dying': {
      const slot = Math.floor(t / 0.35 + seed * 7), r = hash(slot * 1.7 + seed);
      if (r > 0.7) { const f = Math.floor(t * 30 + seed); return hash(f + seed) > 0.4 ? 0.9 : 0.15; }
      return 0.04;
    }
    case 'breathe': return 0.7 + 0.3 * Math.sin(t * 1.3 + seed);
    case 'beacon': { const a = ((t * 1.6 + seed) % 1); return 0.15 + 0.85 * Math.pow(Math.max(0, Math.cos(a * Math.PI * 2)), 6); }
    case 'strobe': { const a = (t + seed) % 1.4; return a < 0.05 || (a > 0.12 && a < 0.17) ? 1 : 0; }
  }
}

// ------------------------------------------------------------------------------------------------ volumetric beam
const beamVert = /* glsl */ `
  varying float vAlong; varying vec3 vN; varying vec3 vView; varying vec3 vWorld;
  #ifdef USE_INSTANCING
    attribute float beamStrength;
    varying vec4 vBeam;
  #endif
  void main() {
    vAlong = -position.y / LEN + 0.5; // 0 at the lamp, 1 at the far end (cone is built tip-up, then flipped)
    mat4 transform = modelMatrix;
    vec3 n = normal;
    #ifdef USE_INSTANCING
      transform *= instanceMatrix;
      mat3 basis = mat3(instanceMatrix);
      n /= vec3(dot(basis[0],basis[0]), dot(basis[1],basis[1]), dot(basis[2],basis[2]));
      vBeam = vec4(instanceColor, beamStrength);
    #endif
    vec4 wp = transform * vec4(position, 1.0); vWorld = wp.xyz;
    vN = normalize(mat3(transform) * n);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const beamFrag = /* glsl */ `
  uniform vec3 color; uniform float strength; uniform float time;
  varying float vAlong; varying vec3 vN; varying vec3 vView; varying vec3 vWorld;
  #ifdef BATCH
    varying vec4 vBeam;
  #endif
  float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
  void main() {
    #ifdef BATCH
      // Long cones have big faces, and the player walks through them: view direction per pixel, and nothing near the eye.
      vec3 toEye = cameraPosition - vWorld; float away = length(toEye), edge = abs(dot(normalize(vN), toEye / away)) * smoothstep(1.0, 7.0, away);
    #else
      float edge = abs(dot(normalize(vN), vView));         // 1 facing the camera (beam core), 0 at the silhouette
    #endif
    float soft = pow(edge, 2.2);
    float fall = pow(1.0 - clamp(vAlong, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.06, vAlong);
    float dust = 0.75 + 0.5 * n3(vWorld * 1.3 + vec3(0.0, -time * 0.12, time * 0.05));
    #ifdef BATCH
      gl_FragColor = vec4(vBeam.rgb * (soft * fall * dust * vBeam.a), 1.0);
    #else
      gl_FragColor = vec4(color * (soft * fall * dust * strength), 1.0);
    #endif
  }`;

/** a soft additive light cone from `pos` along `dir` (unit), half-angle `angle`, length `len`. Fog-friendly fake volumetrics. */
export function buildBeam(pos: THREE.Vector3, dir: THREE.Vector3, angle: number, len: number, color: number, strength = 0.22) {
  const r = Math.tan(angle) * len;
  const g = new THREE.CylinderGeometry(0.12, r, len, 28, 1, true);
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength }, time: { value: 0 } },
    defines: { LEN: len.toFixed(3) },
    vertexShader: beamVert, fragmentShader: beamFrag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
  const m = new THREE.Mesh(g, mat);
  // cylinder axis is +y with the narrow end on top; point the narrow end at the lamp and the wide end along dir
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  m.position.copy(pos).addScaledVector(dir.clone().normalize(), len / 2);
  m.renderOrder = 5; m.frustumCulled = true;
  m.userData.base = strength;
  m.userData.treatAsOpaque = true; // no second draw for ambient occlusion's sake: light in air covers nothing
  return m;
}

/** Steady fixtures with independent cone transforms, tints and brightness, drawn together. */
export function buildBeamBatch(beams: { pos: THREE.Vector3; dir: THREE.Vector3; len: number;
  angle: number; color: THREE.Color; strength: number }[]) {
  const geometry = new THREE.CylinderGeometry(0.022, 1, 1, 20, 1, true);
  geometry.setAttribute('beamStrength', new THREE.InstancedBufferAttribute(
    new Float32Array(beams.map((beam) => beam.strength)), 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } }, defines: { LEN: '1.0', BATCH: 1 },
    vertexShader: beamVert, fragmentShader: beamFrag, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, beams.length);
  const down = new THREE.Vector3(0, -1, 0), scale = new THREE.Vector3();
  const direction = new THREE.Vector3(), center = new THREE.Vector3();
  const turn = new THREE.Quaternion(), matrix = new THREE.Matrix4();
  beams.forEach(({ pos, dir, len, angle, color }, i) => {
    direction.copy(dir).normalize();
    center.copy(pos).addScaledVector(direction, len / 2);
    turn.setFromUnitVectors(down, direction);
    const radius = Math.tan(angle) * len;
    mesh.setMatrixAt(i, matrix.compose(center, turn, scale.set(radius, len, radius)));
    mesh.setColorAt(i, color);
  });
  mesh.name = 'Grow light shafts';
  mesh.renderOrder = 5;
  return mesh;
}

/** slow-drifting dust motes that only show inside a beam: sells the air as having volume */
export function buildMotes(pos: THREE.Vector3, dir: THREE.Vector3, angle: number, len: number, color: number, n = 90) {
  const d = dir.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
  const p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = Math.pow(Math.random(), 0.8) * len * 0.9 + len * 0.05, r = Math.tan(angle) * t * Math.sqrt(Math.random()) * 0.85, a = Math.random() * Math.PI * 2;
    const v = new THREE.Vector3(Math.cos(a) * r, -t, Math.sin(a) * r).applyQuaternion(q).add(pos);
    p.set([v.x, v.y, v.z], i * 3); s[i] = Math.random() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, time: { value: 0 }, strength: { value: 1 } },
    vertexShader: /* glsl */ `attribute float seed; uniform float time; varying float vA;
      void main() { vec3 p = position + vec3(sin(time * 0.3 + seed) * 0.25, sin(time * 0.17 + seed * 1.3) * 0.35, cos(time * 0.23 + seed * 0.7) * 0.25);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(14.0 / -mv.z, 1.0, 5.0); vA = 0.5 + 0.5 * sin(time * 0.9 + seed * 3.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 color; uniform float strength; varying float vA;
      void main() { vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)) * vA * strength; gl_FragColor = vec4(color * a * 0.9, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  // the drift above is at most 0.35 m on each axis
  g.computeBoundingSphere(); g.boundingSphere!.radius += 0.6;
  const motes = new THREE.Points(g, mat); motes.userData.treatAsOpaque = true; // as its beam
  return motes;
}
