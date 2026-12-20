// Shadows from the pooled point lamps. A material only has 16 texture slots and three.js spends one per shadow
// casting light, which leaves room for about three lamps. So every lamp's cube map is drawn by three.js as usual,
// into one shared cube, then copied into one atlas that the lit materials sample: one slot for all of them.
// It patches three.js's shader chunks (tests/lampshadows.test.ts fails if an upgrade moves what it patches).
import * as THREE from 'three';
import { T } from '../tuning';

/** atlas tiles across and down: 6 faces per lamp, so room for 10 lamps */
const TILES = 8;
const FACE = T.shadows.faceSize;
const SPARK = T.shadows.spark;

const atlas = new THREE.WebGLRenderTarget(FACE * TILES, FACE * TILES, { format: THREE.RedFormat, depthBuffer: true, stencilBuffer: false });
const depth = new THREE.DepthTexture(FACE * TILES, FACE * TILES, THREE.UnsignedIntType);
depth.compareFunction = THREE.LessEqualCompare;
depth.minFilter = depth.magFilter = THREE.LinearFilter;
atlas.depthTexture = depth;
// every material's uniforms are a deep copy of ShaderLib's: this one texture has to stay the same object
depth.clone = () => depth;
// UniformsUtils shares typed arrays across copies of the built-in material uniforms.
const viewToSpark = new Float32Array(16);
const sparkShadowCenter = new Float32Array(4);
for (const id of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const) {
  THREE.ShaderLib[id].uniforms.lampShadowAtlas = { value: depth };
  THREE.ShaderLib[id].uniforms.viewToSpark = { value: viewToSpark };
  THREE.ShaderLib[id].uniforms.sparkShadowCenter = { value: sparkShadowCenter };
}

function patch(chunk: 'shadowmap_pars_fragment' | 'lights_fragment_begin', find: RegExp, put: string) {
  const source = THREE.ShaderChunk[chunk];
  if (!find.test(source)) throw new Error(`lamp shadows: three.js changed ${chunk}`);
  THREE.ShaderChunk[chunk] = source.replace(find, put);
}
patch('shadowmap_pars_fragment', /#if defined\( SHADOWMAP_TYPE_PCF \)\s*uniform samplerCubeShadow pointShadowMap\[ NUM_POINT_LIGHT_SHADOWS \];[\s\S]*?#endif/,
  'uniform highp sampler2DShadow lampShadowAtlas;');
// Combine visibility per lamp so the silhouette does not darken already shadowed surfaces a second time.
patch('lights_fragment_begin', /getPointShadow\( pointShadowMap\[ i \][^?]*?pointLightShadow\.shadowCameraFar \)/,
  /* glsl */ `min( getLampShadow( UNROLLED_LOOP_INDEX, pointLightShadow, vPointShadowCoord[ i ] ),
    getSparkShadow( pointLight.position, directLight.direction, sparkOffset, sparkDistance2, sparkWeight * pointLightShadow.shadowIntensity ) )`);
patch('lights_fragment_begin', /getShadow\( spotShadowMap\[ i \][^?]*?vSpotLightCoord\[ i \] \)/,
  /* glsl */ `min( $&,
    getSparkShadow( spotLight.position, directLight.direction, sparkOffset, sparkDistance2, sparkWeight * spotLightShadow.shadowIntensity ) )`);
patch('lights_fragment_begin', /vec3 geometryPosition = - vViewPosition;/, /* glsl */ `$&
  #if defined( USE_SHADOWMAP ) && ( NUM_POINT_LIGHT_SHADOWS > 0 || NUM_SPOT_LIGHT_SHADOWS > 0 )
    vec3 sparkOffset = geometryPosition - sparkShadowCenter.xyz;
    float sparkDistance2 = dot( sparkOffset, sparkOffset );
    float sparkWeight = 0.0;
    if ( receiveShadow && sparkShadowCenter.w > 0.0 ) {
      float d2 = sparkDistance2 * sparkShadowCenter.w;
      sparkWeight = smoothstep( ${SPARK.bounds ** 2}, ${SPARK.selfFade ** 2}, d2 )
        * ( 1.0 - smoothstep( ${(SPARK.fadeFrom ** 2).toFixed(2)}, ${(SPARK.fadeTo ** 2).toFixed(2)}, d2 ) );
    }
  #endif`);
THREE.ShaderChunk.shadowmap_pars_fragment += /* glsl */ `
#if defined( USE_SHADOWMAP ) && ( NUM_POINT_LIGHT_SHADOWS > 0 || NUM_SPOT_LIGHT_SHADOWS > 0 )
  uniform mat4 viewToSpark;
  uniform vec4 sparkShadowCenter; // view-space center and inverse squared model scale (0 disables the shadow)

  float segmentDistanceSquared( const in vec3 origin, const in vec3 ray ) {
    float t = clamp( -dot( origin, ray ) / max( dot( ray, ray ), 0.000001 ), 0.0, 1.0 );
    vec3 closest = origin + t * ray;
    return dot( closest, closest );
  }

  // Evaluate a soft silhouette by scaling each ellipsoid to a unit sphere.
  float sparkEllipsoid( const in vec3 origin, const in vec3 ray, const in vec3 radii ) {
    float d2 = segmentDistanceSquared( origin / radii, ray / radii );
    return 1.0 - smoothstep( ${SPARK.edgeInner}, ${SPARK.edgeOuter}, d2 );
  }

  float getSparkShadow( const in vec3 viewLight, const in vec3 lightDirection, const in vec3 offset, const in float distance2, const in float weight ) {
    if ( weight <= 0.0 ) return 1.0;
    // Most light rays miss the bounding sphere. Reject them before transforming to model space.
    float along = -dot( offset, lightDirection );
    if ( along <= 0.0 || ( distance2 - along * along ) * sparkShadowCenter.w > ${SPARK.bounds ** 2} ) return 1.0;
    vec3 receiver = mat3( viewToSpark ) * offset;
    vec3 light = ( viewToSpark * vec4( viewLight, 1.0 ) ).xyz;
    // A fixture almost inside SPARK should not project a room-sized silhouette.
    float lightDistance2 = dot( light, light );
    if ( lightDistance2 <= ${SPARK.lightNear ** 2} ) return 1.0;
    float lightFade = smoothstep( ${SPARK.lightNear ** 2}, ${SPARK.lightFade ** 2}, lightDistance2 );
    vec3 ray = light - receiver;
    vec3 pod = vec3( ${SPARK.podX}, 0.0, ${SPARK.podZ} );
    float coverage = sparkEllipsoid( receiver, ray, vec3( ${SPARK.body.join(', ')} ) );
    coverage = max( coverage, sparkEllipsoid( receiver - pod, ray, vec3( ${SPARK.pod.join(', ')} ) ) );
    coverage = max( coverage, sparkEllipsoid( receiver - vec3( -pod.x, pod.yz ), ray, vec3( ${SPARK.pod.join(', ')} ) ) );
    return 1.0 - weight * lightFade * coverage;
  }
#endif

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
  const sparkTransform = new THREE.Matrix4();
  const sparkCenter = new THREE.Vector3();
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
  map.render = (lights, scene, camera) => {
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
    beginFrame(scene: THREE.Scene, time: number, visibleVersion: number, camera: THREE.Camera, spark: THREE.Object3D) {
      calls = triangles = 0;
      refresh = scene !== frameScene || time !== frameTime || visibleVersion !== visibility;
      frameScene = scene;
      frameTime = time;
      visibility = visibleVersion;
      // Use the same pose and camera as the main view, even if the cached maps do not update this frame.
      sparkShadowCenter[3] = 0;
      if (renderer.shadowMap.enabled && spark.visible) {
        camera.updateWorldMatrix(true, false);
        spark.updateWorldMatrix(true, false);
        sparkCenter.setFromMatrixPosition(spark.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        // SPARK is uniformly scaled; the receiver and bounding sphere checks can stay in view space.
        sparkShadowCenter[0] = sparkCenter.x;
        sparkShadowCenter[1] = sparkCenter.y;
        sparkShadowCenter[2] = sparkCenter.z;
        sparkShadowCenter[3] = 1 / spark.matrixWorld.getMaxScaleOnAxis() ** 2;
        viewToSpark.set(sparkTransform.copy(spark.matrixWorld).invert().multiply(camera.matrixWorld).elements);
      }
    },
    get calls() { return calls; },
    get triangles() { return triangles; },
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
    if (!mesh.userData.noShadow && [mesh.material].flat().every(solid)) mesh.castShadow = mesh.receiveShadow = true;
  }
  for (const child of root.children) castShadows(child);
}
function solid(material: THREE.Material) {
  const m = material as THREE.MeshPhysicalMaterial;
  return m.isMeshStandardMaterial === true && !m.transparent && !(m.transmission > 0);
}

/** Level batches know whether their source geometry opted out of casting. */
export function setLevelMeshShadows(mesh: THREE.Mesh, casts: boolean) {
  mesh.receiveShadow = [mesh.material].flat().every(solid);
  mesh.castShadow = mesh.receiveShadow && casts;
  mesh.userData.shadowSet = true;
}
