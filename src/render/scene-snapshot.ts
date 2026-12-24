// What is behind the water or the ice. The frame drawn so far (its colour, with blur levels, and its depth) is copied
// once, just before the first refracting surface is drawn, so water and ice can bend, tint and reflect the real room.
// two buffer copies and a mip chain. No second render of the scene, which is what three.js's own `transmission` costs.
import * as THREE from 'three';
import { T } from '../tuning';
import { outputLargerThan } from './output-size';

export type SurfaceQuality = 'high' | 'medium' | 'low';

const uniforms = {
  uSnapColor: { value: null as THREE.Texture | null },
  uSnapDepth: { value: null as THREE.Texture | null },
  /** the copy's size in pixels, and its deepest blur level; 0 levels: there is no copy to read */
  uSnapSize: { value: new THREE.Vector3(1, 1, 0) },
  /** the frame being drawn, in pixels: gl_FragCoord over this is where a fragment sits in the copy */
  uSnapFrame: { value: new THREE.Vector2(1, 1) },
  uSnapProjection: { value: new THREE.Matrix4() },
  uSnapUnproject: { value: new THREE.Matrix4() },
  uSnapView: { value: new THREE.Matrix4() },
  uSnapWorld: { value: new THREE.Matrix4() },
};
/** Shared by every material that reads the copy. */
export const snapshotUniforms = uniforms;

let quality: SurfaceQuality = 'high';
/** Called once at boot, before any level's materials compile. */
export function setSurfaceQuality(level: SurfaceQuality) { quality = level; }
export const surfaceQuality = () => quality;
/** Steps along a reflected ray. Low quality reflects only the lamps and the room's own colours. */
export const reflectionSteps = () => T.surfaces.reflectionSteps[quality];

let target: THREE.WebGLRenderTarget | null = null, taken = -1;
/** three.js keeps two for a multisampled target: the one being drawn into, and the plain one it is resolved to. */
type Buffers = { __webglFramebuffer?: WebGLFramebuffer; __webglMultisampledFramebuffer?: WebGLFramebuffer };

function ensure(renderer: THREE.WebGLRenderer, from: THREE.WebGLRenderTarget) {
  const k = outputLargerThan(T.surfaces.fullCopyPixels) ? 0.5 : 1;
  const w = Math.max(1, Math.floor(from.width * k)), h = Math.max(1, Math.floor(from.height * k)), like = from.depthTexture;
  if (target && target.width === w && target.height === h && target.depthTexture!.type === (like?.type ?? THREE.UnsignedIntType)) return target;
  target?.depthTexture?.dispose();
  target?.dispose();
  const depth = new THREE.DepthTexture(w, h, like?.type ?? THREE.UnsignedIntType);
  if (like) depth.format = like.format;
  target = new THREE.WebGLRenderTarget(w, h, {
    type: from.texture.type, format: from.texture.format as THREE.PixelFormat, colorSpace: from.texture.colorSpace as THREE.ColorSpace,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthTexture: depth,
  });
  target.texture.name = 'Scene snapshot';
  renderer.initRenderTarget(target);
  uniforms.uSnapColor.value = target.texture;
  uniforms.uSnapDepth.value = depth;
  uniforms.uSnapSize.value.set(w, h, Math.floor(Math.log2(Math.max(w, h))));
  return target;
}

function take(renderer: THREE.WebGLRenderer, _scene: THREE.Scene, camera: THREE.Camera) {
  // One copy a frame. `info.render.frame` moves on with every render() call, and the copy belongs to this one.
  const from = renderer.getRenderTarget() as THREE.WebGLRenderTarget | null, frame = renderer.info.render.frame;
  if (frame === taken || quality === 'low') return;
  // Prewarming draws to small targets of its own.
  if (!from || !from.depthBuffer || from.width < 64) return;
  taken = frame;
  const to = ensure(renderer, from), gl = renderer.getContext() as WebGL2RenderingContext;
  const buffer = (t: THREE.WebGLRenderTarget) => (renderer.properties.get(t) as Buffers).__webglFramebuffer!;
  const { state } = renderer, drawing = (from.samples > 0 && (renderer.properties.get(from) as Buffers).__webglMultisampledFramebuffer) || buffer(from);
  let source = drawing;
  if (drawing !== buffer(from) && (to.width !== from.width || to.height !== from.height)) {
    // Samples can only be resolved at the same size: into the target's own plain buffer first.
    source = buffer(from);
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, drawing); state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, source);
    gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, from.width, from.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  }
  state.bindFramebuffer(gl.READ_FRAMEBUFFER, source);
  state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, buffer(to));
  gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, drawing);
  const texture = (renderer.properties.get(to.texture) as { __webglTexture: WebGLTexture }).__webglTexture;
  state.bindTexture(gl.TEXTURE_2D, texture);
  gl.generateMipmap(gl.TEXTURE_2D);
  state.unbindTexture();
  uniforms.uSnapFrame.value.set(from.width, from.height);
  uniforms.uSnapProjection.value.copy(camera.projectionMatrix);
  uniforms.uSnapUnproject.value.copy(camera.projectionMatrixInverse);
  uniforms.uSnapView.value.copy(camera.matrixWorldInverse);
  uniforms.uSnapWorld.value.copy(camera.matrixWorld);
}

/** Refracting surfaces draw after everything solid and before smoke, sparks and beams, and hold their own depth. */
export const WATER_ORDER = -10;

/** Set a mesh up to read the copy. Its material must be `transparent` so it draws after the solid scene; it covers what
 *  is behind it completely (the shader has already mixed it in) and writes depth, so AO, mist and particles meet it. */
export function refracts<T extends THREE.Mesh>(mesh: T, order = 0): T {
  mesh.renderOrder = WATER_ORDER + order;
  mesh.onBeforeRender = take as THREE.Mesh['onBeforeRender'];
  mesh.userData.treatAsOpaque = true; // n8ao: no extra passes for it, and its own depth is shaded
  mesh.userData.shadowSet = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

/** GLSL for reading the copy: `snapBehind` for refraction and `snapReflect` for reflections. World space, metres. */
/** A lamp mirrored in something this smooth is brighter than a half-float buffer can hold, and one infinite pixel turns the
 *  whole frame black once bloom has spread it. Glossy materials cap it, right after the lights. */
export const capGloss = 'reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(14.0));';

export const snapshotGLSL = /* glsl */ `
uniform sampler2D uSnapColor;
uniform highp sampler2D uSnapDepth;
uniform vec3 uSnapSize;
uniform vec2 uSnapFrame;
uniform mat4 uSnapProjection, uSnapUnproject, uSnapView, uSnapWorld;

/** metres in front of the eye, along its axis */
float snapDepthAt(vec2 uv) {
  float z = textureLod(uSnapDepth, uv, 0.0).r * 2.0 - 1.0;
  return uSnapProjection[3][2] / (z + uSnapProjection[2][2]);
}
vec3 snapWorldAt(vec2 uv, float depth) {
  vec2 ndc = uv * 2.0 - 1.0;
  vec3 view = vec3(ndc.x * depth / uSnapProjection[0][0], ndc.y * depth / uSnapProjection[1][1], -depth);
  return (uSnapWorld * vec4(view, 1.0)).xyz;
}
vec3 snapProject(vec3 world) { // uv, metres in front of the eye
  vec4 clip = uSnapProjection * (uSnapView * vec4(world, 1.0));
  return vec3(clip.xy / clip.w * 0.5 + 0.5, clip.w);
}
vec3 snapColorAt(vec2 uv, float blur) {
  return min(textureLod(uSnapColor, uv, clamp(blur, 0.0, uSnapSize.z)).rgb, vec3(24.0));
}
/** A nudge that dies away at the border of the picture, where there is nothing further out to show. */
vec2 snapNudge(vec2 uv, vec2 nudge) {
  if (!(dot(nudge, nudge) < 1.0)) return uv;
  vec2 room = min(uv, 1.0 - uv) / max(abs(nudge), vec2(1e-4));
  return uv + nudge * smoothstep(0.0, 2.0, min(room.x, room.y));
}
/** The scene as it would be without the surface, at a nudged place. Falls back to the straight line where the nudge lands
 *  on something in front of the surface. xyz: colour; w: metres of water or ice between the surface and what is seen. */
vec4 snapBehind(vec2 uv, vec2 nudge, float surface, float blur) {
  vec2 at = snapNudge(uv, nudge);
  float d = snapDepthAt(at);
  if (d < surface) { at = uv; d = snapDepthAt(uv); }
  return vec4(snapColorAt(at, blur), max(0.0, d - surface));
}
/** March a reflected ray through the depth copy. Where the ray leaves the screen or passes behind something, the answer
 *  fades to a very blurred copy of the picture where it was lost: the room's own light, and never the wrong sky. */
float snapSure = 0.0; // how much of the last snapReflect was really found
vec4 snapReflect(vec3 origin, vec3 dir, float reach, float jitter, float blur) {
#if REFLECT_STEPS > 0
  vec3 found = vec3(0.0);
  vec2 seen = snapProject(origin).xy;
  float last = 0.0, sure = 0.0;
  for (int i = 0; i < REFLECT_STEPS; i++) {
    float s = (float(i) + jitter) / float(REFLECT_STEPS);
    float t = reach * (0.02 + 0.98 * s * s);
    vec3 at = snapProject(origin + dir * t);
    if (at.z < 0.05 || at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) break;
    seen = at.xy;
    float gap = at.z - snapDepthAt(at.xy);
    if (gap > 0.0 && gap < 0.35 + (t - last) * 1.6) {
      float lo = last, hi = t;
      for (int k = 0; k < 5; k++) {
        float mid = (lo + hi) * 0.5;
        vec3 q = snapProject(origin + dir * mid);
        if (q.z > snapDepthAt(q.xy)) hi = mid; else lo = mid;
      }
      vec3 q = snapProject(origin + dir * hi);
      vec2 edge = smoothstep(vec2(0.0), vec2(0.1), q.xy) * smoothstep(vec2(0.0), vec2(0.1), 1.0 - q.xy);
      found = snapColorAt(q.xy, blur * (0.35 + hi / reach * 2.4));
      sure = edge.x * edge.y * (1.0 - smoothstep(0.75, 1.0, hi / reach));
      seen = q.xy;
      break;
    }
    last = t;
  }
  snapSure = sure;
  vec3 lost = 0.8 * snapColorAt(clamp(seen, 0.08, 0.92), uSnapSize.z - 2.5);
  return vec4(mix(lost, found, sure), uSnapSize.z > 0.0 ? 1.0 : 0.0);
#else
  return vec4(0.0);
#endif
}
`;
