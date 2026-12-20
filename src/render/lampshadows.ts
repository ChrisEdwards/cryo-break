// Shadows from the pooled point lamps. A material only has 16 texture slots and three.js spends one per shadow
// casting light, which leaves room for about three lamps. So every lamp's cube map is drawn by three.js as usual,
// into one shared cube, then copied into one atlas that the lit materials sample: one slot for all of them.
// It patches three.js's shader chunks (tests/lampshadows.test.ts fails if an upgrade moves what it patches).
import * as THREE from 'three';
import { T } from '../tuning';

/** atlas tiles across and down: 6 faces per lamp, so room for 10 lamps */
const TILES = 8;
const FACE = T.shadows.faceSize;

const atlas = new THREE.WebGLRenderTarget(FACE * TILES, FACE * TILES, { format: THREE.RedFormat, depthBuffer: true, stencilBuffer: false });
const depth = new THREE.DepthTexture(FACE * TILES, FACE * TILES, THREE.UnsignedIntType);
depth.compareFunction = THREE.LessEqualCompare;
depth.minFilter = depth.magFilter = THREE.LinearFilter;
atlas.depthTexture = depth;
// every material's uniforms are a deep copy of ShaderLib's: this one texture has to stay the same object
depth.clone = () => depth;
for (const id of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const) THREE.ShaderLib[id].uniforms.lampShadowAtlas = { value: depth };

function patch(chunk: 'shadowmap_pars_fragment' | 'lights_fragment_begin', find: RegExp, put: string) {
  const source = THREE.ShaderChunk[chunk];
  if (!find.test(source)) throw new Error(`lamp shadows: three.js changed ${chunk}`);
  THREE.ShaderChunk[chunk] = source.replace(find, put);
}
patch('shadowmap_pars_fragment', /#if defined\( SHADOWMAP_TYPE_PCF \)\s*uniform samplerCubeShadow pointShadowMap\[ NUM_POINT_LIGHT_SHADOWS \];[\s\S]*?#endif/,
  'uniform highp sampler2DShadow lampShadowAtlas;');
patch('lights_fragment_begin', /getPointShadow\( pointShadowMap\[ i \][^?]*?pointLightShadow\.shadowCameraFar \)/,
  'getLampShadow( UNROLLED_LOOP_INDEX, pointLightShadow, vPointShadowCoord[ i ] )');
THREE.ShaderChunk.shadowmap_pars_fragment += /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
  float getLampShadow( const in int lamp, const in PointLightShadow s, const in vec4 coord ) {
    vec3 d = coord.xyz, a = abs( d ); // light to fragment, world axes
    float z = max( a.x, max( a.y, a.z ) );
    if ( z < s.shadowCameraNear || z > s.shadowCameraFar ) return 1.0;
    // the cube face this direction falls on and where on it, by the GL cube map convention
    int face; vec2 st;
    if ( a.x >= a.y && a.x >= a.z ) { face = d.x > 0.0 ? 0 : 1; st = vec2( d.x > 0.0 ? -d.z : d.z, -d.y ); }
    else if ( a.y >= a.z ) { face = d.y > 0.0 ? 2 : 3; st = vec2( d.x, d.y > 0.0 ? d.z : -d.z ); }
    else { face = d.z > 0.0 ? 4 : 5; st = vec2( d.z > 0.0 ? d.x : -d.x, -d.y ); }
    st = st / z * 0.5 + 0.5;
    // the bias is in metres, then turned into depth, so it is the same near the lamp and far from it
    float zb = z - ( ${T.shadows.bias.toFixed(4)} + z * ${T.shadows.slope.toFixed(4)} );
    float ref = s.shadowCameraFar / ( s.shadowCameraFar - s.shadowCameraNear ) * ( 1.0 - s.shadowCameraNear / zb );
    int tile = lamp * 6 + face;
    vec2 origin = vec2( float( tile % ${TILES} ), float( tile / ${TILES} ) );
    float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, lit = 0.0;
    for ( int k = 0; k < 5; k ++ ) {
      vec2 p = clamp( st + vogelDiskSample( k, 5, phi ) * ${(T.shadows.softness / FACE).toFixed(6)}, ${(0.5 / FACE).toFixed(6)}, ${(1 - 0.5 / FACE).toFixed(6)} );
      lit += texture( lampShadowAtlas, vec3( ( origin + p ) / ${TILES}.0, ref ) );
    }
    return mix( 1.0, lit * 0.2, s.shadowIntensity );
  }
#endif
`;

/** set up a pooled point lamp to cast; the game asks for redraws through `shadow.needsUpdate` */
export function castFrom(light: THREE.PointLight) {
  light.castShadow = true;
  light.shadow.mapSize.set(FACE, FACE);
  light.shadow.camera.near = T.shadows.near;
  light.shadow.normalBias = T.shadows.normalBias;
  light.shadow.intensity = T.shadows.strength;
  light.shadow.autoUpdate = false;
}

/** draw the point lamps one at a time into the shared cube, copying each into its place in the atlas */
export function installLampShadows(renderer: THREE.WebGLRenderer) {
  const map = renderer.shadowMap as unknown as { render(lights: THREE.Light[], scene: THREE.Scene, camera: THREE.Camera): void };
  const draw = map.render.bind(map);
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const buffers = (target: THREE.RenderTarget) => (renderer.properties.get(target) as { __webglFramebuffer: WebGLFramebuffer & WebGLFramebuffer[] }).__webglFramebuffer;
  let ready = false;
  const copy = (lamp: number, cube: THREE.RenderTarget) => {
    const target = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
    if (!ready) { renderer.setRenderTarget(atlas); renderer.clear(); ready = true; }
    const from = buffers(cube);
    renderer.state.setScissorTest(false);
    renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, buffers(atlas));
    for (let f = 0; f < 6; f++) {
      const tile = lamp * 6 + f, x = (tile % TILES) * FACE, y = Math.floor(tile / TILES) * FACE;
      renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, from[f]!);
      gl.blitFramebuffer(0, 0, FACE, FACE, x, y, x + FACE, y + FACE, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    }
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    renderer.setRenderTarget(target, face, mip);
  };
  map.render = (lights, scene, camera) => {
    // in the order three.js hands them over, which is the order the shader counts them in
    const lamps = lights.filter((l): l is THREE.PointLight => (l as THREE.PointLight).isPointLight === true);
    draw(lamps.length ? lights.filter((l) => !lamps.includes(l as THREE.PointLight)) : lights, scene, camera);
    let cube = lamps.find((l) => l.shadow.map)?.shadow.map ?? null;
    lamps.forEach((lamp, i) => {
      if (!lamp.shadow.needsUpdate) return;
      if (cube) lamp.shadow.map = cube;
      draw([lamp], scene, camera);
      cube = lamp.shadow.map!;
      copy(i, cube);
    });
  };
}

/**
 * Everything solid under `root` casts and receives shadows. Glass, glows and shader effects don't. A mesh marked
 * `userData.noShadow` is left out; a subtree marked `userData.ownShadows` looks after itself (robots, foliage,
 * a lamp's own housing). Each mesh is decided once, so later changes to it stand.
 */
export function castShadows(root: THREE.Object3D) {
  if (root.userData.ownShadows) return;
  const mesh = root as THREE.Mesh;
  if (mesh.isMesh && !mesh.userData.shadowSet) {
    mesh.userData.shadowSet = true;
    if (!mesh.userData.noShadow && [mesh.material].flat().every(solid)) mesh.castShadow = mesh.receiveShadow = true;
  }
  for (const child of root.children) castShadows(child);
}
function solid(material: THREE.Material) {
  const m = material as THREE.MeshPhysicalMaterial;
  return m.isMeshStandardMaterial === true && !m.transparent && !(m.transmission > 0);
}
