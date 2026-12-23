import * as THREE from 'three';
import type { V3 } from '../../game/level';
import { HALL_LIGHT, type hallLight } from './hall-ring';
import { BASIN_FLOOR, BASIN_ICE, CHANNEL_FLOOR } from './tower-layout';

// Reconstruct the reflections of the low tray lamps and channel fixtures analytically.
// The reflected ray is softened by roughness and the advancing sheet of runoff.
export function illuminateTowerIce(material: THREE.MeshStandardMaterial, clock: THREE.Uniform<number>,
  flow: THREE.Uniform<number>, surface: 'glaze' | 'ice' | 'channel',
  light?: ReturnType<typeof hallLight>) {
  const basin = surface === 'ice', channel = surface === 'channel';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTowerTime: clock, uTowerFlow: flow, ...light });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vIcePosition;${channel ? '\nattribute vec2 aRun;\nvarying vec2 vRun;' : ''}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIcePosition = (modelMatrix * vec4(position, 1.0)).xyz;' + (channel ? '\nvRun = aRun;' : ''));
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec3 vIcePosition;
      ${channel ? 'varying vec2 vRun; // metres downstream, and -1 to 1 across' : ''}
      uniform float uTowerTime, uTowerFlow;
      ${light ? HALL_LIGHT : ''}
      float iceSq(float x) { return x * x; }

      float fissure(vec2 p, vec2 scale, float frequency) {
        vec2 q = p * scale;
        float fault = abs(sin((q.x + q.y * 0.8 + sin(q.y * 1.6) * 0.29
          + sin(q.x * 1.73 + q.y * 0.79) * 0.21) * frequency));
        return (1.0 - smoothstep(0.014, max(0.075, fwidth(fault)), fault))
          * smoothstep(0.03, 0.46, sin(q.y * 2.47) * sin(q.x * 1.57));
      }

      ${channel ? `
      float foam = 0.0;
      float waterHash(vec2 c) { return fract(sin(dot(mod(c, 289.0), vec2(127.1, 311.7))) * 43758.5453); }
      float waterNoise(vec2 q) {
        vec2 c = floor(q), f = fract(q);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(waterHash(c), waterHash(c + vec2(1.0, 0.0)), f.x),
          mix(waterHash(c + vec2(0.0, 1.0)), waterHash(c + vec2(1.0, 1.0)), f.x), f.y);
      }
      ` : ''}

      float ringReflection(vec2 p, vec2 origin, float width) {
        float dist = abs(length(p - origin) - 1.48);
        return exp(-dist * dist / width) * 0.30;
      }
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 p = vIcePosition.xz;
      float sheet = ${basin
        ? 'uTowerFlow * (1.0 - smoothstep(-117.0, -102.0, p.y)) * exp(-iceSq((p.x - 100.0) * 0.154))'
        : channel ? 'uTowerFlow' : '0.0'};
      float rib = sin(p.x * 2.9 + p.y * 0.95) * sin(p.y * 2.17 - p.x * 0.77);
      float waves = sin(${channel ? 'vRun.x * 5.2 + vRun.y * vRun.y * 1.7' : 'length((p - vec2(100.0, -118.3)) * vec2(1.45, 1.0)) * 13.0'} - uTowerTime * 11.0 + rib);
      float veins = fissure(p, vec2(0.43, 0.34), 1.8) + fissure(p.yx + 24.0, vec2(0.91, 0.83), 2.6) * 0.48;
      float cloud = sin(p.x * 0.52 + sin(p.y * 1.8)) * cos(p.y * 0.69 + sin(p.x * 0.91));
      diffuseColor.rgb *= ${basin ? '0.73 + cloud * 0.13 + rib * 0.09 + veins * 0.86' : '1.0 + rib * 0.07'};
      ${channel ? `
        // Less water runs in a narrower film. Its edges wander, and it thins out where it starts.
        float reach = mix(0.46, 1.0, uTowerFlow) * (0.9 + 0.1 * sin(vRun.x * 1.9 + sin(vRun.x * 0.83) * 1.4));
        float film = (1.0 - smoothstep(reach - 0.2, reach, abs(vRun.y))) * smoothstep(0.0, 1.6, vRun.x);
        // Foam drawn out into threads by the current. It runs faster and breaks up more on the ramp.
        float chute = smoothstep(-119.2, -117.6, p.y) * (1.0 - smoothstep(-107.6, -106.2, p.y));
        float run = vRun.x - uTowerTime * mix(1.9, 4.6, chute), lane = vRun.y + 0.12 * sin(vRun.x * 0.9 + uTowerTime * 0.7);
        float threads = waterNoise(vec2(run * 0.85, lane * mix(6.5, 9.5, chute))) * 0.6
          + waterNoise(vec2(run * 2.7 + 7.0, lane * 15.0)) * 0.4;
        float bank = smoothstep(reach - 0.42, reach - 0.14, abs(vRun.y));
        foam = smoothstep(0.60 - 0.13 * chute - 0.07 * bank, 0.80, threads) * film;
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.42, vec3(0.80, 0.89, 0.90), foam);
        diffuseColor.a *= film * mix(0.5 + 0.12 * waves, 0.94, foam) * smoothstep(0.0, 0.5, uTowerFlow);
      ` : ''}
    `).replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      vec3 eyeRay = normalize(cameraPosition - vIcePosition);
      float fresnel = pow(1.0 - clamp(eyeRay.y, 0.0, 1.0), 1.9);
      vec2 ray = -eyeRay.xz / max(0.27, eyeRay.y);
      ray += vec2(rib * 0.15 + waves * sheet * 0.18, rib * 0.08);
      float y = vIcePosition.y;
      float reflection = 0.0;
      ${light ? `
        // The rink mirrors the lit towers standing in it, broken up by its ripples.
        vec3 mirrored = reflect(-eyeRay, normalize(vec3(rib * 0.022 + waves * sheet * 0.03 + cloud * 0.012, 1.0, rib * 0.017)));
        totalEmissiveRadiance += towerMirror(vIcePosition, mirrored, 0.42) * vec3(0.6, 1.0, 0.8) * (0.2 + 0.8 * fresnel) * 0.55 * (1.0 - 0.7 * veins);
      ` : channel ? '' : `
        for (int i = 0; i < 3; i++) {
          vec2 reflected = p + ray * (${BASIN_ICE.toFixed(2)} + 1.6 + float(i) * 2.2 - y);
          float width = 0.22 + float(i) * 0.23 + sheet * 0.27;
          reflection += ringReflection(reflected, vec2(94.0, -111.0), width);
          reflection += ringReflection(reflected, vec2(106.0, -111.0), width);
          reflection += ringReflection(reflected, vec2(94.0, -101.0), width);
          reflection += ringReflection(reflected, vec2(106.0, -101.0), width);
        }
      `}
      vec2 underGrate = p + ray * (14.5 - y);
      float lamp = (1.0 - smoothstep(-119.8, -116.0, underGrate.y)) * smoothstep(-124.6, -122.8, underGrate.y);
      float slats = cos(underGrate.x * 8.7) * (1.0 - smoothstep(0.4, 3.0, fwidth(underGrate.x) * 8.7));
      float exitLight = exp(-iceSq((underGrate.x - 132.15) * 0.47)) * lamp;
      float underChannel = (1.0 - smoothstep(-119.15, -117.8, p.y)) * smoothstep(-123.9, -122.6, p.y);
      totalEmissiveRadiance += fresnel * (vec3(0.56, 0.82, 0.73) * reflection * ${basin ? '0.91' : '0.69'}
        + underChannel * (vec3(0.40, 0.61, 0.51) * lamp * (0.32 + slats * 0.1) + vec3(0.79, 0.49, 0.20) * exitLight * 0.65));
      totalEmissiveRadiance += vec3(0.42, 0.56, 0.54) * sheet * (0.07 + 0.095 * waves);
      ${channel ? 'totalEmissiveRadiance += vec3(0.42, 0.52, 0.53) * foam * 0.16;' : ''}
      ${basin ? 'totalEmissiveRadiance += vec3(0.33, 0.48, 0.50) * veins * (0.07 + 0.10 * (1.0 - sheet));' : ''}
    `);
  };
  material.customProgramCacheKey = () => `tower-water-${surface}`;
  material.needsUpdate = true;
}

/** Metres from one cross-section of the film to the next. */
const FILM_STEP = 1;

/**
 * The water in the return channel: along it, round into its mouth, down the ramp and into the basin's floor drain.
 * `meetIce` ends it at the rink, once there is one.
 */
export function channelRunoff(clock: THREE.Uniform<number>, flow: THREE.Uniform<number>) {
  const ch = CHANNEL_FLOOR + 0.036, pit = BASIN_FLOOR + 0.048;
  // The film's two edges, in the order the water runs.
  const rails: [V3, V3][] = [
    [[131.7, ch, -121.89], [131.7, ch, -121.56]],
    [[123.4, ch, -121.98], [123.4, ch, -121.32]],
    [[108.2, ch, -122.04], [108.2, ch, -121.24]],
    [[102.9, ch, -122.09], [102.9, ch, -121.2]],
    [[101.2, ch, -121.97], [101.7, ch, -120.98]],
    [[99.85, ch, -121.3], [100.98, ch, -120.5]],
    [[99.12, ch, -120.2], [100.63, ch, -119.8]],
    [[98.91, ch, -119.03], [100.55, ch, -119.03]],
    [[98.59, BASIN_ICE + 0.04, -114.18], [100.94, BASIN_ICE + 0.04, -114.18]],
  ];
  const rink = rails.length - 1;
  rails.push(
    [[98.72, pit, -107], [100.62, pit, -107]],
    [[98.1, pit, -106.35], [99.3, pit, -105.5]],
    [[97.22, pit, -105.78], [97.5, pit, -104.98]],
  );
  const positions: number[] = [], run: number[] = [], indices: number[] = [];
  let along = 0, iceEnd = 0;
  const section = (a: THREE.Vector3, b: THREE.Vector3) => {
    const n = positions.length / 3;
    positions.push(...a.toArray(), ...b.toArray());
    run.push(along, -1, along, 1);
    if (n) indices.push(n - 2, n, n - 1, n - 1, n, n + 1);
  };
  const edges = rails.map(([a, b]) => [new THREE.Vector3(...a), new THREE.Vector3(...b)] as const);
  section(...edges[0]);
  for (let i = 1; i < edges.length; i++) {
    const [a0, b0] = edges[i - 1], [a1, b1] = edges[i];
    const length = (a0.distanceTo(a1) + b0.distanceTo(b1)) / 2, steps = Math.ceil(length / FILM_STEP);
    for (let j = 1; j <= steps; j++) {
      along += length / steps;
      section(a0.clone().lerp(a1, j / steps), b0.clone().lerp(b1, j / steps));
    }
    if (i === rink) iceEnd = indices.length;
  }
  const geometry = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    .setAttribute('aRun', new THREE.Float32BufferAttribute(run, 2))
    .setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    color: 0x879fa3, metalness: 0.3, roughness: 0.17, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true,
  });
  illuminateTowerIce(material, clock, flow, 'channel');
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Running return channel';
  mesh.visible = false;
  return { mesh, meetIce: () => geometry.setDrawRange(0, iceEnd) };
}
