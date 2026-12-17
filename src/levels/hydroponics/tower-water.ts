import * as THREE from 'three';
import type { V3 } from '../../game/level';
import { BASIN_ICE, CHANNEL_FLOOR } from './tower-layout';

// Reconstruct the reflections of the low tray lamps and channel fixtures analytically.
// The reflected ray is softened by roughness and the advancing sheet of runoff.
export function illuminateTowerIce(material: THREE.MeshStandardMaterial, clock: THREE.Uniform<number>,
  flow: THREE.Uniform<number>, surface: 'glaze' | 'ice' | 'channel') {
  const basin = surface === 'ice';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTowerTime: clock, uTowerFlow: flow });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIcePosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIcePosition = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec3 vIcePosition;
      uniform float uTowerTime, uTowerFlow;
      float iceSq(float x) { return x * x; }

      float fissure(vec2 p, vec2 scale, float frequency) {
        vec2 q = p * scale;
        float fault = abs(sin((q.x + q.y * 0.8 + sin(q.y * 1.6) * 0.29
          + sin(q.x * 1.73 + q.y * 0.79) * 0.21) * frequency));
        return (1.0 - smoothstep(0.014, max(0.075, fwidth(fault)), fault))
          * smoothstep(0.03, 0.46, sin(q.y * 2.47) * sin(q.x * 1.57));
      }

      float ringReflection(vec2 p, vec2 origin, float width) {
        float dist = abs(length(p - origin) - 1.48);
        return exp(-dist * dist / width) * 0.30;
      }
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 p = vIcePosition.xz;
      float sheet = ${basin
        ? 'uTowerFlow * (1.0 - smoothstep(-117.0, -102.0, p.y)) * exp(-iceSq((p.x - 100.0) * 0.154))'
        : surface === 'channel' ? 'uTowerFlow' : '0.0'};
      float rib = sin(p.x * 2.9 + p.y * 0.95) * sin(p.y * 2.17 - p.x * 0.77);
      float waves = sin(length((p - vec2(100.0, -118.3)) * vec2(1.45, 1.0)) * 13.0 - uTowerTime * 11.0 + rib);
      float veins = fissure(p, vec2(0.43, 0.34), 1.8) + fissure(p.yx + 24.0, vec2(0.91, 0.83), 2.6) * 0.48;
      float cloud = sin(p.x * 0.52 + sin(p.y * 1.8)) * cos(p.y * 0.69 + sin(p.x * 0.91));
      diffuseColor.rgb *= ${basin ? '0.73 + cloud * 0.13 + rib * 0.09 + veins * 0.86' : '1.0 + rib * 0.07'};
      ${surface === 'channel' ? `
        float current = sin(p.x * 3.3 + uTowerTime * 7.0 + sin(p.y * 14.0)) * sin(p.y * 17.0 + uTowerTime * 2.0);
        diffuseColor.a *= (0.40 + 0.24 * current + 0.20 * waves) * uTowerFlow;
      ` : ''}
    `).replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      vec3 eyeRay = normalize(cameraPosition - vIcePosition);
      float fresnel = pow(1.0 - clamp(eyeRay.y, 0.0, 1.0), 1.9);
      vec2 ray = -eyeRay.xz / max(0.27, eyeRay.y);
      ray += vec2(rib * 0.15 + waves * sheet * 0.18, rib * 0.08);
      float y = vIcePosition.y;
      float reflection = 0.0;
      ${surface === 'channel' ? '' : `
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
      ${basin ? 'totalEmissiveRadiance += vec3(0.33, 0.48, 0.50) * veins * (0.07 + 0.10 * (1.0 - sheet));' : ''}
    `);
  };
  material.customProgramCacheKey = () => `tower-water-${surface}`;
  material.needsUpdate = true;
}

export function channelRunoff(clock: THREE.Uniform<number>, flow: THREE.Uniform<number>) {
  // Shallow film follows the channel edge, bends toward the basin, then sheets down its ramp.
  const rails: [V3, V3][] = [
    [[131.7, CHANNEL_FLOOR + 0.037, -121.89], [131.7, CHANNEL_FLOOR + 0.037, -121.56]],
    [[123.4, CHANNEL_FLOOR + 0.037, -121.98], [123.4, CHANNEL_FLOOR + 0.037, -121.32]],
    [[108.2, CHANNEL_FLOOR + 0.035, -122.04], [108.2, CHANNEL_FLOOR + 0.035, -121.24]],
    [[101.8, CHANNEL_FLOOR + 0.035, -122.1], [100.7, CHANNEL_FLOOR + 0.035, -120.88]],
    [[98.91, CHANNEL_FLOOR + 0.035, -119.03], [100.55, CHANNEL_FLOOR + 0.035, -119.03]],
    [[98.59, BASIN_ICE + 0.04, -114.18], [100.94, BASIN_ICE + 0.04, -114.18]],
  ];
  const indices: number[] = [];
  for (let i = 2; i < rails.length * 2; i += 2) indices.push(i - 2, i, i - 1, i - 1, i, i + 1);
  const geometry = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(rails.flat(2), 3))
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
  return mesh;
}
