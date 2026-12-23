// The air in the Coil Vault: fine frost sifting off the coils, a thin cold mist lying in the pit, and the flurry that
// shakes loose when the drain opens.
import * as THREE from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder } from '../../game/level';
import { GroundMist } from '../../render/groundmist';
import { COIL_PIT, COIL_VAULT, DRAIN_WHEEL, RACKS } from './coil-layout';
import { DRAIN_OPEN } from './ring-valves';
import { hash } from '../kit/paint';

const FROST = { count: 900, name: 'Coil frost fall' };
const clock = { value: 0 }, flurry = { value: 0 };

/** Frost falls from under each rack and, thinner, through the whole shaft. One draw. */
export function buildFrostFall(b: LevelBuilder) {
  const at: number[] = [], seed: number[] = [];
  for (let i = 0; i < FROST.count; i++) {
    const r = (k: number) => hash(i, k, 611), rack = RACKS[i % 4];
    if (rack) {
      const n = rack.plan.length, k = Math.floor(r(1) * n), t = r(2), a = rack.plan[k]!, c = rack.plan[(k + 1) % n]!, mx = rack.hanger[0], mz = rack.hanger[1], o = 1.12 - r(3) * 0.4;
      at.push(mx + (a[0] + (c[0] - a[0]) * t - mx) * o, rack.bottom + r(4) * 3 - 0.4, mz + (a[1] + (c[1] - a[1]) * t - mz) * o); seed.push(r(5), rack.bottom - COIL_PIT);
    } else { at.push(48 + r(1) * 30, COIL_PIT + 14 + r(4) * 8, -30 + r(3) * 34); seed.push(r(5), 13); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('seed', new THREE.Float32BufferAttribute(seed, 2));
  g.computeBoundingSphere(); g.boundingSphere!.radius += 10;
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { time: clock, flurry },
    vertexShader: /* glsl */`
      uniform float time, flurry; attribute vec2 seed; varying float vA;
      void main() {
        float age = fract(seed.x * 51.3 + time * mix(0.035, 0.075, fract(seed.x * 7.7)));
        vec3 p = position + vec3(sin(seed.x * 252.0 + time * 0.6) * 0.35, -age * seed.y, cos(seed.x * 198.0 + time * 0.47) * 0.35);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = -mv.z;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((15.0 + 9.0 * flurry) / max(1.0, d), 1.0, 5.0);
        // Flakes turn as they fall, and flash when they catch the light.
        float glint = pow(0.5 + 0.5 * sin(time * (1.4 + seed.x * 3.0) + seed.x * 90.0), 6.0);
        vA = sin(age * 3.1416) * (0.2 + 0.8 * glint + 0.7 * flurry) * smoothstep(0.7, 3.0, d) * (1.0 - smoothstep(26.0, 44.0, d));
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main() { float a = 1.0 - smoothstep(0.1, 0.5, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vec3(0.78, 0.92, 1.0) * a * vA, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  points.name = FROST.name;
  b.live(points, [62, COIL_PIT + 1, -14], (dt) => { clock.value += dt; });
}

const f = (n: number) => n.toFixed(2);
// Cold air spills off the coils and lies in the pit: thickest at the walls and round the sump, thin where you walk.
const FIELD = /* glsl */`
  vec3 mistBase(vec3 p) {
    float h = p.y - ${f(COIL_PIT)};
    if (h < -0.05 || h > 1.9) return vec3(0.0);
    vec2 q = p.xz - vec2(62.0, -14.0);
    float rim = smoothstep(9.0, 19.0, length(q * vec2(0.95, 0.85)));
    float lie = (0.05 + 0.12 * rim) * exp(-max(h, 0.0) / 0.34);
    return vec3(lie, 0.62 + 0.3 * rim, 1.0);
  }
  vec2 mistFlow(vec3 p) { vec2 q = p.xz - vec2(${f(DRAIN_WHEEL[0])}, -13.0); return vec2(-q.y, q.x) * 0.02 - q * 0.012; }
`;

export function coilAir(g: Game) {
  const mist = new GroundMist(g.post, g.camera, {
    box: new THREE.Box3(new THREE.Vector3(42, COIL_PIT - 0.1, -35.2), new THREE.Vector3(82, COIL_PIT + 1.9, 8)),
    field: FIELD, ambient: { top: new THREE.Color(0.3, 0.42, 0.48), low: new THREE.Color(0.06, 0.09, 0.11) }, lightGain: 1.6, heave: 0.5,
  });
  const lights = [...g.lightPool, ...g.spotPool, ...g.fx.lights.map((l) => l.light)];
  let shaken = g.flags.has(DRAIN_OPEN);
  return {
    update(dt: number) {
      const here = g.zone?.id === COIL_VAULT;
      mist.amount = THREE.MathUtils.lerp(mist.amount, here ? 1 : 0, 1 - Math.exp(-dt * 3));
      if (!here && mist.amount < 0.003) mist.amount = 0;
      if (!shaken && g.flags.has(DRAIN_OPEN)) { shaken = true; flurry.value = 1; }
      flurry.value = Math.max(0, flurry.value - dt * 0.16);
      if (mist.amount > 0) {
        const p = g.player, v = Math.hypot(p.vel.x, p.vel.z);
        if (!p.dead && v > 0.4) mist.stir(p.pos, 0.7 + Math.min(0.8, v * 0.07), Math.min(1, 0.3 + v / 9), p.vel);
        for (const e of g.enemies) if (!e.dead && !e.flying) { const s = Math.hypot(e.vel.x, e.vel.z); if (s > 0.3) mist.stir(e.pos, e.radius * 1.5 + 0.3, Math.min(1, 0.35 + s / 6), e.vel); }
      }
      mist.age += dt;
      mist.update(dt, lights);
    },
    dispose() { mist.dispose(); flurry.value = 0; },
  };
}
