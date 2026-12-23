// The fog of the second visit. Cold air comes off the new ice and lies: in a bank along the rink's sides, thin over its
// middle, spilling onto the deck and gathering against the hall's walls. Thin wherever a robot has to be read.
import * as THREE from 'three';
import type { Game } from '../../game/game';
import { GroundMist } from '../../render/groundmist';
import { BASIN_ICE, HALL_FLOOR, TOWER_HALL, TOWER_TRANSFER } from './tower-layout';

const f = (n: number) => n.toFixed(2);
const FIELD = /* glsl */`
  // How far inside the rink: 0 on its sides, negative outside.
  float rink(vec2 p) { vec2 q = abs(p - vec2(100.0, -106.75)); return min(min(13.0 - q.x, 12.25 - q.y), (22.75 - q.x - q.y) * 0.707); }
  vec3 mistBase(vec3 p) {
    float in0 = rink(p.xz), well = smoothstep(-0.1, 0.3, in0);
    float low = max(0.0, p.y - ${f(BASIN_ICE)}), h = p.y - ${f(HALL_FLOOR)};
    float side = 1.0 - smoothstep(0.5, 5.5, in0);
    float pool = well * (0.012 + 0.17 * side * side) * exp(-low / (0.35 + 1.1 * side));
    if (h < -0.05) return vec3(pool, 0.55 + 0.35 * side, 0.9);
    vec2 q = (p.xz - vec2(102.0, -112.0)) / vec2(43.0, 27.0);
    float wall = smoothstep(0.62, 1.0, length(q)), lip = (1.0 - well) * (1.0 - smoothstep(0.0, 2.2, -in0));
    float deck = (1.0 - well) * (0.005 + 0.085 * wall + 0.03 * lip) * exp(-max(h, 0.0) / (0.26 + 0.5 * wall));
    return vec3(deck + pool, 0.5 + 0.4 * max(wall, lip), 1.0);
  }
  vec2 mistFlow(vec3 p) { vec2 q = p.xz - vec2(100.0, -106.75); return vec2(-q.y, q.x) * 0.012 + q * 0.006; }
`;

export function towerFog(g: Game) {
  const mist = new GroundMist(g.post, g.camera, {
    box: new THREE.Box3(new THREE.Vector3(60, BASIN_ICE - 0.05, -139), new THREE.Vector3(144, HALL_FLOOR + 2.4, -85)),
    field: FIELD, ambient: { top: new THREE.Color(0.34, 0.5, 0.45), low: new THREE.Color(0.07, 0.12, 0.1) }, lightGain: 1.3, heave: 0.7,
  });
  const lights = [...g.lightPool, ...g.spotPool, ...g.fx.lights.map((l) => l.light)];
  return {
    update(dt: number, iced: boolean) {
      const zone = g.zone?.id, here = iced && (zone === TOWER_HALL || zone === TOWER_TRANSFER);
      mist.amount = THREE.MathUtils.lerp(mist.amount, here ? 1 : 0, 1 - Math.exp(-dt * 2));
      if (!here && mist.amount < 0.003) mist.amount = 0;
      if (mist.amount > 0) {
        const p = g.player, v = Math.hypot(p.vel.x, p.vel.z);
        if (!p.dead && v > 0.4) mist.stir(p.pos, 0.8 + Math.min(0.8, v * 0.07), Math.min(1, 0.3 + v / 9), p.vel);
        for (const e of g.enemies) if (!e.dead && !e.flying) { const s = Math.hypot(e.vel.x, e.vel.z); if (s > 0.3) mist.stir(e.pos, e.radius * 1.5 + 0.4, Math.min(1, 0.35 + s / 6), e.vel); }
      }
      mist.age += dt;
      mist.update(dt, lights);
    },
    dispose() { mist.dispose(); },
  };
}
