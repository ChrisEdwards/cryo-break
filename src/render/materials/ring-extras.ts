// What the ring kit needs beside its hard surfaces: lit lenses, clear ice, printed and grimy decals, and the soft
// wash that stands in for light bounced off a wall. Each is one material, coloured per vertex, so a zone pays one draw.
import * as THREE from 'three';

export const LENS = 'ring-lens', ICE = 'ring-ice', DECAL = 'decal-ring', WASH = 'decal-ring-wash';
/** A lens vertex's alpha times this is how hard it shines. */
export const LENS_GAIN = 8;

/** Ribbed polycarbonate over an emitter. Vertex rgb is the light's colour, alpha its strength. */
export function lensMaterial(diffuser: THREE.MeshStandardMaterial) {
  const m = new THREE.MeshStandardMaterial({ map: diffuser.map, normalMap: diffuser.normalMap, roughness: 0.42, metalness: 0, vertexColors: true, envMapIntensity: 0.6 });
  m.name = LENS;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `vec3 ribs = diffuseColor.rgb;
        diffuseColor = vec4(mix(vec3(0.5), vColor.rgb, 0.5) * ribs, 1.0);`)
      .replace('#include <emissivemap_fragment>', `
        float bright = dot(ribs, vec3(0.333));
        totalEmissiveRadiance = vColor.rgb * vColor.rgb * vColor.a * ${LENS_GAIN.toFixed(1)} * mix(0.55, 1.35, smoothstep(0.1, 0.75, bright));`);
  };
  m.customProgramCacheKey = () => LENS;
  return m;
}

/** Clear and milky ice: thin where you look straight through, bright at the edges. Vertex rgb tints, alpha thickens. */
export function clearIceMaterial(ice: THREE.MeshStandardMaterial) {
  const m = new THREE.MeshStandardMaterial({
    normalMap: ice.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), color: 0xe4eef2, roughness: 0.16, metalness: 0,
    transparent: true, depthWrite: false, vertexColors: true, envMapIntensity: 1.6,
  });
  m.name = ICE;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        float facing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        float edge = pow(1.0 - facing, 2.2);
        // Milk: air trapped in patches scatters what light there is, so ice is never darker than what it hangs on.
        float milk = smoothstep(0.25, 0.9, vColor.a) * clamp(0.6 + 0.5 * (normal.x + normal.y), 0.2, 1.0);
        outgoingLight += (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse) * 0.8 * milk + vec3(0.05, 0.068, 0.072) * (0.3 + edge) * vColor.a * vColor.b;
        diffuseColor.a = clamp(vColor.a * mix(0.35 + 0.45 * milk, 1.0, edge) + dot(reflectedLight.directSpecular, vec3(0.6)), 0.0, 1.0);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => ICE;
  return m;
}

/** Prints, plates and grime from one atlas (kit/labels.ts). Vertex rgb tints it, alpha fades it. */
export function decalMaterial(atlas: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({
    map: atlas, transparent: true, depthWrite: false, vertexColors: true, roughness: 0.62, metalness: 0.05,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 0.5,
  });
  m.name = DECAL; m.userData.owns = [atlas];
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec4 cell = texture2D(map, vMapUv);
      // Stored premultiplied so that mipmaps don't drag dark fringes into the print.
      diffuseColor *= vec4(pow(cell.rgb / max(cell.a, 0.004), vec3(2.2)), cell.a);`);
  };
  m.customProgramCacheKey = () => DECAL;
  return m;
}

/** Light a fixture leaves on the surface behind it, without spending a lamp. */
export function washMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.name = WASH;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWash;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWash = uv;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWash;')
      .replace('#include <color_fragment>', `
        float r = clamp(1.0 - length(vWash), 0.0, 1.0);
        diffuseColor = vec4(vColor.rgb * vColor.rgb, vColor.a * r * r * (1.6 - 0.6 * r));`);
  };
  m.customProgramCacheKey = () => WASH;
  return m;
}
