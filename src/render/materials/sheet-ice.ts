// Thin ice that ran or pooled and froze: a glaze down a wall, a puddle on a deck. The geometry only says roughly where
// it is; the shader breaks its outline into a ragged, rounded lip with rime along it, and hangs cracks and cloud at
// three depths inside, so it slides against itself as you pass. Uv in metres, with v up the wall.
//
// Vertex colour: r how far inside the outline (0 at the border, 1 well inside), g how thick, b how milky.
import * as THREE from 'three';
import { iceDetail, icePhoto, rimeDetail } from './ice-detail';

export const SHEET = 'ring-sheet-ice';

export function sheetIceMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0, transparent: true, depthWrite: false, vertexColors: true, envMapIntensity: 1.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.name = SHEET;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uIce: { value: iceDetail() }, uRime: { value: rimeDetail() }, uPhoto: { value: icePhoto() } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSheet;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvSheet = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vSheet; uniform sampler2D uIce, uRime, uPhoto;`)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', `
        if (!(dot(normal, normal) > 0.1)) normal = normalize(vViewPosition);
        vec3 toEye = normalize(vViewPosition);
        // The surface's own axes, from how uv runs across the screen.
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ux = dFdx(vSheet), uy = dFdy(vSheet);
        vec3 c0 = cross(py, normal), c1 = cross(normal, px);
        vec3 T = c0 * ux.x + c1 * uy.x, B = c0 * ux.y + c1 * uy.y; float iv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); T *= iv; B *= iv;
        float near = 1.0 - smoothstep(0.004, 0.02, length(fwidth(vSheet)));

        vec4 rimeAt = texture2D(uRime, vSheet / 0.85); float drift = texture2D(uRime, vSheet * 0.23 + 0.37).b, photo = texture2D(uPhoto, vSheet / 1.2).g;
        // Where it ends: the plan's outline, eaten into by drifts and crumbs.
        float inside = vColor.r + (drift - 0.5) * 0.55 + (rimeAt.b - 0.5) * 0.24;
        float there = smoothstep(0.16, 0.2 + fwidth(inside), inside);
        if (there < 0.01) discard;
        float lip = smoothstep(0.16, 0.42, inside);
        // Rime creeps in from the edge unevenly: wide in one place, gone in the next. An even border looks drawn.
        float creep = smoothstep(0.3, 0.72, texture2D(uRime, vSheet * 0.41 + 0.11).b);
        float white = clamp(1.0 - smoothstep(0.2, 0.26 + 0.75 * creep, inside + (photo - 0.4) * 0.3), 0.0, 1.0) * (0.25 + 0.75 * creep);
        white = max(white, smoothstep(0.62, 0.95, vColor.b + (drift - 0.5) * 0.9));

        // Look in: the same cracks at three depths, along the bent ray.
        vec3 ray = refract(-toEye, normal, 1.0 / 1.31); vec2 slant = vec2(dot(ray, T), dot(ray, B)) / max(0.25, -dot(ray, normal));
        float deep = 0.012 + 0.075 * vColor.g, line = 0.0, cloud = 0.0;
        for (int i = 0; i < 3; i++) {
          float k = (float(i) + 0.4) / 3.0; vec4 ice = texture2D(uIce, (vSheet + slant * deep * k) / (0.95 + 0.4 * float(i)) + 0.29 * float(i));
          line += (pow(ice.r, 7.0) * 0.95 + pow(ice.g, 5.0) * 0.42) * (1.0 - 0.6 * k); cloud += ice.b * 0.34;
        }
        cloud = smoothstep(0.2, 0.85, cloud * 0.7 + vColor.b * 0.5 + (vColor.g - 0.4) * 0.45 + (drift - 0.5) * 0.5);
        line = min(line, 1.0);
        float body = clamp(max(cloud * (0.35 + 0.65 * vColor.g), line), 0.0, 1.0);

        vec3 clear = vec3(0.10, 0.17, 0.18), milk = vec3(0.62, 0.75, 0.78), crust = vec3(0.86, 0.92, 0.94) * mix(0.7, 1.08, smoothstep(0.1, 0.8, photo)) * (0.72 + 0.4 * rimeAt.b);
        diffuseColor.rgb = mix(mix(clear, milk, body), crust, white);
        diffuseColor.a = there * mix(mix(0.34 + 0.3 * vColor.g, 0.9, body), 0.97, white);

        // A rounded lip where it ends, soft swells in the middle, crystals where it is white.
        vec2 lean = (rimeAt.rg - 0.5) * (0.35 + 1.5 * white) + (texture2D(uRime, vSheet * 0.31).rg - 0.5) * 0.7;
        vec2 fall = vec2(dFdx(lip), dFdy(lip)); float det = ux.x * uy.y - ux.y * uy.x;
        if (abs(det) > 1e-14) lean -= clamp(vec2(fall.x * uy.y - fall.y * ux.y, fall.y * ux.x - fall.x * uy.x) / det * 0.022, -0.8, 0.8);
        normal = normalize(normal + (T * lean.x + B * lean.y) * near);
        roughnessFactor = mix(0.07 + 0.2 * cloud, 0.8, white);`)
      .replace('#include <opaque_fragment>', `
        // Light scattered about inside: ice is never much darker than what it lies on. Highlights show whole.
        outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (0.3 * white + 0.55 * body);
        float shine = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.5));
        diffuseColor.a = clamp(max(diffuseColor.a, min(1.0, shine) * there), 0.0, 1.0);
        outgoingLight = min(outgoingLight, vec3(40.0));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => SHEET;
  return m;
}
