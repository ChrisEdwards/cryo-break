import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { plantRandom } from '../../render/foliage-species';
import { at, cbox, cyl, Kit } from '../../render/models';
import { WaterEffects, type WaterFlowDef } from '../../render/water';
import { T } from '../../tuning';
import { BASIN_FLOOR, BASIN_ICE, HALL_FLOOR, TOWER_HALL, TOWER_TRANSFER } from './tower-layout';
import { towerGrips, towerPatrol } from './tower-rails';

const K = T.towerHall;
const ZONE_POINT = new THREE.Vector3(100, HALL_FLOOR, -111);

function fallingFrost(clock: THREE.Uniform<number>) {
  const random = plantRandom(95142);
  const positions: number[] = [], seeds: number[] = [];
  for (let i = 0; i < K.frostCount; i++) {
    // More particles below the overhead bridge and around the tray lights than against the hull.
    const channel = i < 26;
    positions.push(channel ? 116.6 + random() * 9.6 : 76 + random() * 52,
      channel ? HALL_FLOOR - 0.17 : HALL_FLOOR + 5 + random() * 19,
      channel ? -122.89 + random() * 3.65 : -135 + random() * 46);
    seeds.push(random(), channel ? 0.23 : 1);
  }
  const geometry = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    .setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 2));
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius += 12;
  const material = new THREE.ShaderMaterial({
    uniforms: { time: clock },
    vertexShader: /* glsl */ `
      uniform float time;
      attribute vec2 seed;
      varying float vAlpha;
      void main() {
        float age = fract(seed.x * 51.28 + time * mix(0.074, 0.13, seed.x));
        vec3 p = position + vec3(
          sin(seed.x * 252.0 + time * 0.71) * 0.31 * seed.y,
          -age * (2.6 + seed.x * 8.0) * seed.y,
          cos(seed.x * 198.0 + time * 0.52) * 0.41 * seed.y
        );
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float distance = -mv.z;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(12.0 / max(1.0, distance), 1.0, 4.5);
        vAlpha = sin(age * 3.141593) * (0.59 + sin(time * 2.47 + seed.x * 77.0) * 0.24)
          * smoothstep(0.7, 3.8, distance) * (1.0 - smoothstep(25.0, 43.0, distance));
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float a = 1.0 - smoothstep(0.14, 0.5, length(p));
        gl_FragColor = vec4(vec3(0.69, 0.88, 0.91) * a * vAlpha, 1.0);
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const frost = new THREE.Points(geometry, material);
  frost.name = 'Falling frost';
  return frost;
}

export function towerAir(g: Game, clock: THREE.Uniform<number>) {
  const frost = fallingFrost(clock);
  const crowns = g.scene.getObjectByName('Tower crown mist')!;
  const basin = g.scene.getObjectByName('Basin mist')!;
  const cable = new THREE.Group();
  cable.name = 'Hanging tray-carrier cable';
  cable.position.set(103.86, HALL_FLOOR + 9.95, -89.9);
  const loom = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(-0.12, -0.86, 0.06),
    new THREE.Vector3(0.24, -1.94, 0.48), new THREE.Vector3(0.30, -2.67, 0.49));
  const cableKit = new Kit();
  cableKit.add(g.mats.hullDark, new THREE.TubeGeometry(loom, 22, 0.043, 7, false));
  cableKit.add(g.mats.steel, at(cyl(0.089, 0.26, 10), 0, -0.109, 0),
    at(cbox(0.158, 0.34, 0.125, 0.034), 0.30, -2.72, 0.49, 0, 0, 0.13));
  cableKit.into(cable);

  // The upper trim is a loose keeper over the continuous rail. It can ring and flex while the grip stays fixed.
  const rail = new THREE.Group();
  rail.name = 'Tray rail spring keeper';
  const patrolGrip = towerPatrol[1];
  const railContact = new THREE.Vector3(...towerGrips.grips[patrolGrip]);
  rail.position.copy(railContact).y += 0.19;
  const railKit = new Kit();
  railKit.add(g.mats.steel, cbox(1.13, 0.095, 0.25, 0.023),
    ...[-0.46, 0.46].map((x) => at(cyl(0.052, 0.12, 8), x, 0.062, 0)));
  railKit.into(rail);

  g.scene.add(frost, cable, rail);
  for (const effect of [frost, cable, rail]) g.tagZone(effect, ZONE_POINT);
  let railImpulse = -10;
  let nextTick = 0;
  const tickSites = [
    new THREE.Vector3(91, BASIN_FLOOR + 2.8, -103),
    new THREE.Vector3(72, HALL_FLOOR + 5.6, -102),
    new THREE.Vector3(103, HALL_FLOOR + 8, -108),
    new THREE.Vector3(123, HALL_FLOOR + 1.1, -122.8),
  ];
  let lastTick = -1;
  let floorFog: WaterEffects | undefined;
  const floorFlows: WaterFlowDef[] = [
    { kind: 'mist', from: [81, HALL_FLOOR + 0.16, -114], to: [88, HALL_FLOOR + 0.7, -106], width: 2.7, phase: 1.5 },
    { kind: 'mist', from: [114, HALL_FLOOR + 0.16, -108], to: [123, HALL_FLOOR + 0.68, -113], width: 3.15, phase: 2.6 },
    { kind: 'mist', from: [93, HALL_FLOOR + 0.16, -128], to: [110, HALL_FLOOR + 0.82, -129], width: 3.1, phase: 4.1 },
    { kind: 'mist', from: [98, BASIN_ICE + 0.22, -118], to: [102, BASIN_ICE + 0.91, -107], width: 3.6, phase: 0.2 },
    // Along the rink's sides, where the air off the walls meets the ice.
    { kind: 'mist', from: [88.6, BASIN_ICE + 0.3, -116], to: [89.6, BASIN_ICE + 1.7, -98], width: 3.4, phase: 0.9 },
    { kind: 'mist', from: [111.2, BASIN_ICE + 0.3, -98], to: [110.4, BASIN_ICE + 1.7, -115], width: 3.4, phase: 2.1 },
    { kind: 'mist', from: [91, BASIN_ICE + 0.3, -96], to: [109, BASIN_ICE + 1.9, -96.6], width: 3.2, phase: 3.3 },
  ];
  return {
    returnVisit() {
      floorFog = new WaterEffects(g.scene, {
        tanks: [], panes: [], flows: floorFlows.map((flow) => ({
          ...flow, tint: 0xb8ccd2, opacity: 0.67, mistBatch: 'Return-floor fog',
        })),
      }, (object) => g.tagZone(object, ZONE_POINT), () => {});
    },
    onGrip(from: THREE.Vector3, to: THREE.Vector3) {
      const now = clock.value;
      if (g.zone?.id !== TOWER_HALL || now - railImpulse < K.railRest) return;
      if (railContact.distanceToSquared(from) > 3 && railContact.distanceToSquared(to) > 3) return;
      railImpulse = now;
      audio.play('harvest_rail_settle', { pos: railContact });
    },
    update(dt: number, iced: boolean) {
      const now = clock.value;
      const age = now - railImpulse;
      const ring = Math.exp(-age * 1.75);
      rail.rotation.z = Math.sin(age * 21) * ring * 0.058;
      basin.position.y = iced ? BASIN_ICE - BASIN_FLOOR : 0;
      crowns.position.y = Math.sin(now * 0.24) * 0.34;
      cable.rotation.x = Math.sin(now * 1.44) * 0.054 + Math.sin(age * 9.2) * ring * 0.026;
      cable.rotation.z = Math.cos(now * 0.87) * 0.037;
      const zone = g.zone?.id;
      if (zone !== TOWER_HALL && zone !== TOWER_TRANSFER) return;
      const eye = g.player.eye();
      floorFog?.update(dt, eye);
      if (now >= nextTick) {
        const candidates = tickSites.filter((site, i) => i !== lastTick && site.distanceToSquared(eye) < 32 ** 2);
        if (!candidates.length) return;
        const site = candidates[Math.floor(Math.random() * candidates.length)];
        lastTick = tickSites.indexOf(site);
        audio.play('tower_ice_tick', { pos: site, volume: iced ? 0.85 : 0.51 });
        nextTick = now + K.iceTickMin + Math.random() * K.iceTickSpread;
      }
    },
  };
}
