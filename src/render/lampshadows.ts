// Shadows from the pooled point lamps. A material only has 16 texture slots and three.js spends one per shadow
// casting light, which leaves room for about three lamps. So every lamp's cube map is drawn by three.js as usual,
// into one shared cube, then copied into one atlas that the lit materials sample: one slot for all of them.
// It patches three.js's shader chunks (tests/lampshadows.test.ts fails if an upgrade moves what it patches).
import * as THREE from 'three';
import { T } from '../tuning';
import { movingShadowGLSL, movingShadowUniforms, shadowMaterialIsSolid } from './moving-shadows';
import { PATCH, PLAIN, installShadowDraws, patched } from './moving-shadow-draws';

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
for (const id of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const) {
  Object.assign(THREE.ShaderLib[id].uniforms, movingShadowUniforms, { lampShadowAtlas: { value: depth } });
}

function patch(chunk: 'shadowmap_pars_fragment' | 'lights_fragment_begin', find: RegExp, put: string) {
  const source = THREE.ShaderChunk[chunk];
  if (!find.test(source)) throw new Error(`lamp shadows: three.js changed ${chunk}`);
  THREE.ShaderChunk[chunk] = source.replace(find, put);
}
patch('shadowmap_pars_fragment', /#if defined\( SHADOWMAP_TYPE_PCF \)\s*uniform samplerCubeShadow pointShadowMap\[ NUM_POINT_LIGHT_SHADOWS \];[\s\S]*?#endif/,
  'uniform highp sampler2DShadow lampShadowAtlas;');
// The pool keeps every slot in the shader, including dark lamps and idle weapon flashes.
// Skip shadow sampling and the physical material calculation where irradiance is zero.
// Physical materials can still catch light on a clearcoat normal or through a leaf.
patch('lights_fragment_begin', /(get(?:Point|Spot)LightInfo\( [^;]+;)([\s\S]*?RE_Direct\( [^;]+;)/g, /* glsl */ `$1
  #if defined( STANDARD ) && ! defined( PHYSICAL )
    if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0 ) {
  #else
    if ( directLight.visible ) {
  #endif
    $2
  }`);
// A surface no moving shadow can reach is drawn without the code for them (moving-shadow-draws.ts).
const moving = (at: string, strength: string, slot: string) => `
    #ifdef ${PLAIN}
      1.0
    #elif defined( ${PATCH} )
      movingLit[ ${slot} ]
    #else
      getMovingShadow( ${at}, directLight.direction, geometryPosition, movingCandidates, ${strength} )
    #endif
    `;
// Combine visibility per lamp so the silhouette does not darken already shadowed surfaces a second time.
patch('lights_fragment_begin', /getPointShadow\( pointShadowMap\[ i \][^?]*?pointLightShadow\.shadowCameraFar \)/,
  /* glsl */ `min( getLampShadow( UNROLLED_LOOP_INDEX, pointLightShadow, vPointShadowCoord[ i ] ),
    ${moving('pointLight.position', 'pointLightShadow.shadowIntensity', 'UNROLLED_LOOP_INDEX')} )`);
patch('lights_fragment_begin', /getShadow\( spotShadowMap\[ i \][^?]*?vSpotLightCoord\[ i \] \)/,
  /* glsl */ `min( $&,
    ${moving('spotLight.position', 'spotLightShadow.shadowIntensity', 'NUM_POINT_LIGHT_SHADOWS + UNROLLED_LOOP_INDEX')} )`);
patch('lights_fragment_begin', /vec3 geometryPosition = - vViewPosition;/, /* glsl */ `$&
  #if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
    { float turn = interleavedGradientNoise( gl_FragCoord.xy ) * PI2; lampSpin = vec2( cos( turn ), sin( turn ) ); }
  #endif
  #if defined( USE_SHADOWMAP ) && ( NUM_POINT_LIGHT_SHADOWS > 0 || NUM_SPOT_LIGHT_SHADOWS > 0 ) && ! defined( ${PLAIN} )
    uint movingCandidates = receiveShadow ? movingShadowCandidates( geometryPosition ) : 0u;
    #ifdef ${PATCH}
      // Every lamp in one loop: a copy of the code for each makes the patch's shader slower to compile. The count comes from a
      // uniform as well, or Direct3D's compiler writes the loop out lamp by lamp: 4.7 s a shader, and 2.0 with it.
      float movingLit[ NUM_POINT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS ];
      for ( int k = 0; k < NUM_POINT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS && k < int( movingShadowCount.y ); k ++ ) {
        vec3 at = vec3( 0.0 ); float strength = 0.0, range = 0.0;
        #if NUM_POINT_LIGHT_SHADOWS > 0
          if ( k < NUM_POINT_LIGHT_SHADOWS ) { at = pointLights[ k ].position; strength = pointLightShadows[ k ].shadowIntensity; range = pointLights[ k ].distance; }
        #endif
        #if NUM_SPOT_LIGHT_SHADOWS > 0
          if ( k >= NUM_POINT_LIGHT_SHADOWS ) { at = spotLights[ k - NUM_POINT_LIGHT_SHADOWS ].position; strength = spotLightShadows[ k - NUM_POINT_LIGHT_SHADOWS ].shadowIntensity; range = spotLights[ k - NUM_POINT_LIGHT_SHADOWS ].distance; }
        #endif
        vec3 ray = at - geometryPosition;
        movingLit[ k ] = range > 0.0 && dot( ray, ray ) > range * range ? 1.0 : getMovingShadow( at, normalize( ray ), geometryPosition, movingCandidates, strength );
      }
    #endif
  #endif`);
// Five places on a disk, evenly spread (three.js's own vogelDiskSample): worked out here, not 50 times a pixel.
const DISK = [0, 1, 2, 3, 4].map((k) => { const r = Math.sqrt((k + 0.5) / 5), a = k * 2.399963229728653; return [(r * Math.cos(a)).toFixed(7), (r * Math.sin(a)).toFixed(7)] as const; });
THREE.ShaderChunk.shadowmap_pars_fragment += movingShadowGLSL + /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
  vec2 lampSpin; // this pixel's turn of the disk, the same for every lamp
  float lampTap( const in vec2 v, const in vec2 st, const in vec2 origin, const in float ref ) {
    vec2 q = vec2( v.x * lampSpin.x - v.y * lampSpin.y, v.x * lampSpin.y + v.y * lampSpin.x );
    vec2 p = clamp( st + q * ${(T.shadows.softness / FACE).toFixed(6)}, ${(0.5 / FACE).toFixed(6)}, ${(1 - 0.5 / FACE).toFixed(6)} );
    return textureLod( lampShadowAtlas, vec3( ( origin + p ) / ${TILES}.0, ref ), 0.0 );
  }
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
    float lit = ${DISK.map(([x, y]) => `lampTap( vec2( ${x}, ${y} ), st, origin, ref )`).join(' + ')};
    return mix( 1.0, lit * 0.2, s.shadowIntensity );
  }
#endif
`;

// First thing in a patch's shader: leave the plain surface as it is where no moving shadow can fall. Four neighbouring
// pixels go together, because the ones that stay need the others' texture coordinates. Those others are dropped last,
// not kept: where two faces lie at one depth, they could put the wrong one on top.
THREE.ShaderChunk.clipping_planes_fragment += /* glsl */ `
#ifdef ${PATCH}
  #if defined( USE_SHADOWMAP ) && ( NUM_POINT_LIGHT_SHADOWS > 0 || NUM_SPOT_LIGHT_SHADOWS > 0 )
    if ( ! movingShadowNear( - vViewPosition, length( dFdx( vViewPosition ) ) + length( dFdy( vViewPosition ) ) ) ) discard;
  #else
    discard;
  #endif
#endif
`;
THREE.ShaderChunk.opaque_fragment += /* glsl */ `
#if defined( ${PATCH} ) && defined( USE_SHADOWMAP ) && ( NUM_POINT_LIGHT_SHADOWS > 0 || NUM_SPOT_LIGHT_SHADOWS > 0 )
  if ( ! movingShadowMayFall( - vViewPosition ) ) discard;
#endif
`;

/** Set up a pooled point lamp for the cached atlas. */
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
  // Prewarm and title renders can bind the sampler before any pooled lamp has lit up.
  if (renderer.shadowMap.enabled) renderer.initRenderTarget(atlas);
  const cached = new WeakMap<THREE.PointLight, { tile: number; frame: number; visibility: number }>();
  const lightPosition = new THREE.Vector3(), eye = new THREE.Vector3();
  let frame = 0, calls = 0, triangles = 0;
  let frameScene: THREE.Scene | undefined, frameTime = -1, visibility = 0, refresh = false;
  const copy = (lamp: number, cube: THREE.RenderTarget) => {
    const target = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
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
  const draws = renderer.shadowMap.enabled ? installShadowDraws(renderer) : null;
  map.render = (lights, scene, camera) => {
    draws?.lamps(scene, lights, camera);
    if (!renderer.shadowMap.enabled || !lights.length) return;
    const start = renderer.info.render.calls, startTriangles = renderer.info.render.triangles;
    // in the order three.js hands them over, which is the order the shader counts them in
    const lamps = lights.filter((l): l is THREE.PointLight => (l as THREE.PointLight).isPointLight === true);
    draw(lamps.length ? lights.filter((l) => !lamps.includes(l as THREE.PointLight)) : lights, scene, camera);
    let cube = lamps.find((l) => l.shadow.map)?.shadow.map ?? null;
    const update = (lamp: THREE.PointLight, i: number) => {
      if (cube) lamp.shadow.map = cube;
      lamp.shadow.needsUpdate = true;
      draw([lamp], scene, camera);
      cube = lamp.shadow.map!;
      copy(i, cube);
      cached.set(lamp, { tile: i, frame, visibility });
    };
    // The AO pass also renders the scene with most casters hidden. Update on the main pass only.
    if (scene === frameScene && refresh) {
      refresh = false;
      frame++;
      eye.setFromMatrixPosition(camera.matrixWorld);
      const pending: { lamp: THREE.PointLight; tile: number; stale: boolean; score: number }[] = [];
      lamps.forEach((lamp, i) => {
        if (lamp.intensity <= 0) return;
        const shadow = lamp.shadow;
        const entry = cached.get(lamp);
        const moved = !shadow.camera.position.equals(lightPosition.setFromMatrixPosition(lamp.matrixWorld));
        if (!entry || entry.tile !== i || shadow.needsUpdate || moved || (lamp.distance > 0 && lamp.distance !== shadow.camera.far)) {
          update(lamp, i);
          return;
        }
        // Favor nearby motion shadows, while age keeps distant maps in rotation.
        const reach = lamp.distance > 0 ? Math.max(0, 1 - eye.distanceTo(lightPosition) / lamp.distance) : 0;
        pending.push({ lamp, tile: i, stale: entry.visibility !== visibility, score: (frame - entry.frame) * (1 + reach) });
      });
      pending.sort((a, b) => Number(b.stale) - Number(a.stale) || b.score - a.score);
      // Refresh one cached cube for motion. When a portal changes which walls are drawn,
      // refresh two stale cubes at a time to avoid redrawing the entire atlas on the doorway frame.
      for (const { lamp, tile } of pending.slice(0, pending[1]?.stale ? 2 : 1)) update(lamp, tile);
    }
    calls += renderer.info.render.calls - start;
    triangles += renderer.info.render.triangles - startTriangles;
  };
  return {
    beginFrame(scene: THREE.Scene, time: number, visibleVersion: number) {
      calls = triangles = patched.calls = patched.triangles = 0;
      refresh = scene !== frameScene || time !== frameTime || visibleVersion !== visibility;
      frameScene = scene;
      frameTime = time;
      visibility = visibleVersion;
    },
    /** all that shadows cost: the lamps' maps, and the surfaces drawn again where a moving one falls */
    get calls() { return calls + patched.calls; },
    get triangles() { return triangles + patched.triangles; },
  };
}

/**
 * Solid meshes under `root` default to casting and receiving shadows. A mesh marked
 * `userData.noShadow` is left out; a subtree marked `userData.ownShadows` looks after itself (robots, foliage,
 * a lamp's own housing). Each mesh is decided once, so later changes to it stand.
 */
export function castShadows(root: THREE.Object3D) {
  if (root.userData.ownShadows) return;
  const mesh = root as THREE.Mesh;
  if (mesh.isMesh && !mesh.userData.shadowSet) {
    mesh.userData.shadowSet = true;
    if (!mesh.userData.noShadow && [mesh.material].flat().every(shadowMaterialIsSolid)) mesh.castShadow = mesh.receiveShadow = true;
  }
  for (const child of root.children) castShadows(child);
}
/** Level batches know whether their source geometry opted out of casting. */
export function setLevelMeshShadows(mesh: THREE.Mesh, casts: boolean) {
  mesh.receiveShadow = [mesh.material].flat().every(shadowMaterialIsSolid);
  mesh.castShadow = mesh.receiveShadow && casts;
  mesh.userData.shadowSet = true;
}
