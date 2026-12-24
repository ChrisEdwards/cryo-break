// Moving casters supply a lightweight silhouette in model space. The lamp shader projects it using
// the exact transform being drawn, over the static shadow maps, without another shadow-map render.
import * as THREE from 'three';
import { T } from '../tuning';
import { MOST, MOST_THINGS, PATCH, PLAIN, now, patchUniforms, solidsDone, type Mover } from './moving-shadow-draws';

type XYZ = readonly [number, number, number];
export type ShadowShape = { halfSize: XYZ; center?: XYZ; box?: boolean };
type ShadowProfile = { shapes: readonly ShadowShape[]; bounds?: number; selfFade?: number; lightNear?: number; lightFade?: number };
type Caster = { root: THREE.Object3D; profile: Required<ShadowProfile>; world: THREE.Vector3; scale: number; distance: number; /** the silhouette's own radius, in model space */ body: number; mover: Mover };

const S = T.shadows.moving;
const MAX = S.maxCasters;
const PARTS = S.maxShapes;
const count = new Float32Array([0, 1024, 0, 0]);
const centers = new Float32Array(MAX * 4);
const fades = new Float32Array(MAX * 4);
const transforms = new Float32Array(MAX * 16);
const shapeCenters = new Float32Array(MAX * PARTS * 4);
const shapeSizes = new Float32Array(MAX * PARTS * 4);

// UniformsUtils shares typed arrays across the copies of the built-in material uniforms.
export const movingShadowUniforms = {
  movingShadowCount: { value: count },
  movingShadowCenter: { value: centers },
  movingShadowFade: { value: fades },
  viewToMovingShadow: { value: transforms },
  movingShadowShapeCenter: { value: shapeCenters },
  movingShadowShapeSize: { value: shapeSizes },
  ...patchUniforms,
};

export const movingShadowGLSL = /* glsl */ `
#if defined( USE_SHADOWMAP ) && ( NUM_POINT_LIGHT_SHADOWS > 0 || NUM_SPOT_LIGHT_SHADOWS > 0 ) && ! defined( ${PLAIN} )
  uniform vec4 movingShadowCount; // things, and lamps (more than there are: see lampshadows.ts)
  uniform vec4 movingShadowCenter[ ${MAX} ]; // view position and inverse squared scale
  uniform vec4 movingShadowFade[ ${MAX} ]; // squared bounds, self fade, near light and light fade
  uniform mat4 viewToMovingShadow[ ${MAX} ];
  uniform vec4 movingShadowShapeCenter[ ${MAX * PARTS} ]; // local center and shape kind
  uniform vec4 movingShadowShapeSize[ ${MAX * PARTS} ];

  // For a soft box, clip the ray to a slightly expanded box, then measure how deep it
  // passes through the feathered edge. This keeps thin plates rectangular at each angle.
  float movingBox( vec3 origin, vec3 ray ) {
    const float outer = 1.12;
    vec3 signRay = mix( vec3( -1.0 ), vec3( 1.0 ), greaterThanEqual( ray, vec3( 0.0 ) ) );
    vec3 invRay = signRay / max( abs( ray ), vec3( 0.000001 ) );
    vec3 a = ( -outer - origin ) * invRay;
    vec3 b = ( outer - origin ) * invRay;
    vec3 lo = min( a, b ), hi = max( a, b );
    float enter = max( 0.0, max( lo.x, max( lo.y, lo.z ) ) );
    float leave = min( 1.0, min( hi.x, min( hi.y, hi.z ) ) );
    if ( leave <= enter ) return 0.0;
    vec3 p = abs( origin + ( ( enter + leave ) * 0.5 ) * ray );
    return 1.0 - smoothstep( 0.88, outer, max( p.x, max( p.y, p.z ) ) );
  }

  float movingEllipsoid( vec3 origin, vec3 ray ) {
    float t = clamp( -dot( origin, ray ) / max( dot( ray, ray ), 0.000001 ), 0.0, 1.0 );
    vec3 closest = origin + t * ray;
    return 1.0 - smoothstep( ${S.edgeInner}, ${S.edgeOuter}, dot( closest, closest ) );
  }

  // Do the receiver-only rejection once, even when several lamps light the same pixel.
  uint movingShadowCandidates( vec3 receiver ) {
    uint candidates = 0u;
    for ( int i = 0; i < int( movingShadowCount.x ); i ++ ) {
      vec4 center = movingShadowCenter[ i ];
      vec3 offset = receiver - center.xyz;
      float d2 = dot( offset, offset ) * center.w;
      if ( d2 > movingShadowFade[ i ].x && d2 < ${(S.fadeTo ** 2).toFixed(2)} ) candidates |= 1u << uint( i );
    }
    return candidates;
  }

  #ifdef ${PATCH}
  uniform vec4 movingShadowThing[ ${2 * MOST_THINGS} ]; // each: where and squared reach; first lamp, the one past its last, squared body
  uniform vec4 movingShadowLamp[ ${2 * MOST} ]; // one thing's after another's: where and squared range; which way and the cosine of its cone
  // Whether one of the things that can darken this surface stands between a lamp and this point. Never yes where
  // moving-shadow-draws.ts says no to the piece the point is on: that piece isn't drawn again, and another at the same
  // depth would come out on top of it.
  bool movingShadowMayFall( vec3 receiver ) {
    for ( int i = 0; i < ${MOST_THINGS}; i ++ ) {
      vec4 thing = movingShadowThing[ i * 2 ], its = movingShadowThing[ i * 2 + 1 ];
      if ( its.y == 0.0 ) break;
      vec3 offset = thing.xyz - receiver;
      float distance2 = dot( offset, offset );
      if ( distance2 >= thing.w ) continue; // far from most things, and so from all their lamps' shadows
      for ( int k = int( its.x ); k < int( its.y ); k ++ ) {
        vec4 lamp = movingShadowLamp[ k * 2 ], cone = movingShadowLamp[ k * 2 + 1 ];
        vec3 ray = lamp.xyz - receiver, past = offset - ray;
        float along = dot( offset, ray ), far2 = dot( ray, ray );
        if ( along <= 0.0 || far2 > lamp.w || ( distance2 - its.z ) * far2 > along * along ) continue;
        if ( along > far2 && dot( past, past ) > its.z ) continue; // the thing is behind the lamp
        if ( - dot( cone.xyz, ray ) >= cone.w * sqrt( far2 ) ) return true;
      }
    }
    return false;
  }
  // The same for any point this near: never false where one of them would pass.
  bool movingShadowNear( vec3 receiver, float near ) {
    for ( int i = 0; i < ${MOST_THINGS}; i ++ ) {
      vec4 thing = movingShadowThing[ i * 2 ], its = movingShadowThing[ i * 2 + 1 ];
      if ( its.y == 0.0 ) break;
      vec3 offset = thing.xyz - receiver;
      float distance2 = dot( offset, offset ), reach = sqrt( thing.w ) + near;
      if ( distance2 >= reach * reach ) continue;
      float body2 = sqrt( its.z ) + near; body2 *= body2;
      for ( int k = int( its.x ); k < int( its.y ); k ++ ) {
        vec4 lamp = movingShadowLamp[ k * 2 ], cone = movingShadowLamp[ k * 2 + 1 ];
        vec3 ray = lamp.xyz - receiver, past = offset - ray;
        float along = dot( offset, ray ), far2 = dot( ray, ray ), range = sqrt( lamp.w ) + near;
        if ( far2 > range * range || ( distance2 > body2 && ( along <= 0.0 || ( distance2 - body2 ) * far2 > along * along ) ) ) continue;
        if ( along > far2 && dot( past, past ) > body2 ) continue;
        if ( 2.0 * near - dot( cone.xyz, ray ) >= cone.w * sqrt( far2 ) ) return true;
      }
    }
    return false;
  }
  #endif

  float getMovingShadow( vec3 viewLight, vec3 lightDirection, vec3 viewReceiver, uint candidates, float intensity ) {
    float visibility = 1.0;
    for ( int i = 0; i < int( movingShadowCount.x ) && candidates != 0u; i ++ ) {
      uint bit = 1u << uint( i );
      if ( ( candidates & bit ) == 0u ) continue;
      candidates &= ~bit;
      vec4 center = movingShadowCenter[ i ], fade = movingShadowFade[ i ];
      vec3 offset = viewReceiver - center.xyz;
      float distance2 = dot( offset, offset );
      float along = -dot( offset, lightDirection );
      if ( along <= 0.0 || ( distance2 - along * along ) * center.w > fade.x ) continue;
      mat4 local = viewToMovingShadow[ i ];
      vec3 light = ( local * vec4( viewLight, 1.0 ) ).xyz;
      float lightDistance2 = dot( light, light );
      if ( lightDistance2 <= fade.z ) continue;
      vec3 receiver = mat3( local ) * offset;
      vec3 ray = light - receiver;
      float coverage = 0.0;
      for ( int part = 0; part < ${PARTS}; part ++ ) {
        int slot = i * ${PARTS} + part;
        vec4 shape = movingShadowShapeCenter[ slot ];
        if ( shape.w == 0.0 ) break;
        vec3 size = movingShadowShapeSize[ slot ].xyz;
        vec3 origin = ( receiver - shape.xyz ) / size, segment = ray / size;
        coverage = max( coverage, shape.w == 1.0 ? movingEllipsoid( origin, segment ) : movingBox( origin, segment ) );
      }
      float d2 = distance2 * center.w;
      float weight = smoothstep( fade.x, fade.y, d2 )
        * ( 1.0 - smoothstep( ${(S.fadeFrom ** 2).toFixed(2)}, ${(S.fadeTo ** 2).toFixed(2)}, d2 ) )
        * smoothstep( fade.z, fade.w, lightDistance2 );
      visibility = min( visibility, 1.0 - intensity * weight * coverage );
    }
    return visibility;
  }
#endif
`;

export function shadowMaterialIsSolid(material: THREE.Material) {
  const m = material as THREE.MeshPhysicalMaterial;
  return m.isMeshStandardMaterial === true && !m.transparent && !(m.transmission > 0);
}

/** Owns one scene's casters. Register rigid props after building their meshes, or supply a fitted silhouette. */
export class MovingShadows {
  private casters = new Map<THREE.Object3D, Caster>();
  private active: Caster[] = [];
  private matrix = new THREE.Matrix4();
  private eye = new THREE.Vector3();
  private sphere = new THREE.Sphere();
  private frustum = new THREE.Frustum();

  constructor(private scene: THREE.Scene) { scene.add(solidsDone()); }

  add(root: THREE.Object3D, profile?: ShadowProfile) {
    const bounds = new THREE.Box3();
    root.updateWorldMatrix(true, true);
    const toModel = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const partBounds = new THREE.Box3(), partMatrix = new THREE.Matrix4();
    root.traverse((part) => {
      const mesh = part as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.userData.shadowSet = true;
      if (mesh.userData.noShadow || ![mesh.material].flat().every(shadowMaterialIsSolid)) return;
      mesh.receiveShadow = true;
      if (profile) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      partMatrix.multiplyMatrices(toModel, mesh.matrixWorld);
      bounds.union(partBounds.copy(mesh.geometry.boundingBox!).applyMatrix4(partMatrix));
    });
    if (!profile) {
      if (bounds.isEmpty()) return;
      const halfSize = bounds.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      halfSize.max(new THREE.Vector3().setScalar(S.minHalfSize));
      profile = { shapes: [{ center: bounds.getCenter(new THREE.Vector3()).toArray(), halfSize: halfSize.toArray(), box: true }] };
    }
    if (profile.shapes.length === 0 || profile.shapes.length > PARTS) throw new Error(`A moving shadow needs 1 to ${PARTS} shapes`);
    const body = Math.max(...profile.shapes.map(({ halfSize, center, box }) =>
      Math.hypot(...(center ?? [0, 0, 0])) + (box ? Math.hypot(...halfSize) * 1.12 : Math.max(...halfSize) * Math.sqrt(S.edgeOuter))));
    const radius = profile.bounds ?? body;
    this.casters.set(root, { root, profile: {
      shapes: profile.shapes, bounds: radius, selfFade: profile.selfFade ?? radius + S.selfFade,
      lightNear: profile.lightNear ?? radius, lightFade: profile.lightFade ?? radius + S.lightFade,
    }, world: new THREE.Vector3(), scale: 1, distance: 0, body, mover: { at: new THREE.Vector3(), reach: 0, body: 0 } });
  }

  update(camera: THREE.Camera, enabled: boolean) {
    count[0] = 0; now.scene = enabled ? this.scene : null; now.movers.length = 0; now.fresh = true;
    if (!enabled) return;
    camera.updateWorldMatrix(true, false);
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.active.length = 0;
    for (const [root, caster] of this.casters) {
      let obj: THREE.Object3D | null = root, visible = true;
      for (; obj && obj !== this.scene; obj = obj.parent) visible &&= obj.visible;
      if (!obj) { this.casters.delete(root); continue; }
      if (!visible || !root.layers.test(camera.layers)) continue;
      root.updateWorldMatrix(true, false);
      caster.scale = root.matrixWorld.getMaxScaleOnAxis();
      if (!caster.scale) continue;
      this.sphere.set(caster.world.setFromMatrixPosition(root.matrixWorld), S.fadeTo * caster.scale);
      // The caster can be offscreen while its shadow is on-screen.
      if (!this.frustum.intersectsSphere(this.sphere)) continue;
      caster.distance = this.eye.distanceTo(caster.world) - this.sphere.radius;
      this.active.push(caster);
    }
    this.active.sort((a, b) => a.distance - b.distance);
    const n = Math.min(this.active.length, MAX);
    for (let i = 0; i < n; i++) {
      const { root, world, scale, profile, body, mover } = this.active[i]!;
      mover.at.copy(world); mover.reach = S.fadeTo * scale; mover.body = body * scale; now.movers.push(mover);
      world.applyMatrix4(camera.matrixWorldInverse);
      centers.set([world.x, world.y, world.z, 1 / scale ** 2], i * 4);
      fades.set([profile.bounds ** 2, profile.selfFade ** 2, profile.lightNear ** 2, profile.lightFade ** 2], i * 4);
      transforms.set(this.matrix.copy(root.matrixWorld).invert().multiply(camera.matrixWorld).elements, i * 16);
      for (let j = 0; j < PARTS; j++) {
        const shape = profile.shapes[j], slot = (i * PARTS + j) * 4;
        if (!shape) { shapeCenters[slot + 3] = 0; break; }
        shapeCenters.set(shape.center ?? [0, 0, 0], slot);
        shapeCenters[slot + 3] = shape.box ? 2 : 1;
        shapeSizes.set(shape.halfSize, slot);
      }
    }
    count[0] = n;
  }
}
