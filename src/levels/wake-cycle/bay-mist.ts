// What boils off the coolant in Cryo-Bay 2: a skin of cold vapour a hand deep, clinging to the daises, thickest round the pods'
// feet and gone before it reaches the walkway. Each bed is a shallow box, marched in its own surface from where you look into it down
// to the deck, so it has depth at a grazing angle and nothing to see edge-on. One draw, and no pass of its own. (A sheet with a
// pattern on it is a stain on the floor, however soft.) It does not know what stands in it: it is too shallow for that to show.
import * as THREE from 'three';

/** Middle x and z, half width and depth, deck height, and how thick. */
export type Bed = readonly [x: number, z: number, hw: number, hd: number, y: number, thick: number];
const DEEP = 0.5;

export function bayMist(beds: readonly Bed[]) {
  const parts = beds.map(([x, z, hw, hd, y, thick]) => {
    const g = new THREE.BoxGeometry(hw * 2, DEEP, hd * 2).translate(x, y + DEEP / 2 + 0.004, z), n = g.getAttribute('position').count;
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g.setAttribute('bed', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [x, z, hw, hd]).flat(), 4));
    g.setAttribute('deck', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [y, thick]).flat(), 2));
    return g;
  });
  const material = new THREE.ShaderMaterial({
    name: 'bay-mist',
    uniforms: { uTime: { value: 0 }, uMains: { value: 1 }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } },
    vertexShader: /* glsl */`attribute vec4 bed; attribute vec2 deck; varying vec3 vW; varying vec4 vBed; varying vec2 vDeck;
      void main() { vBed = bed; vDeck = deck; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uMains, fogDensity; uniform vec3 fogColor;
      varying vec3 vW; varying vec4 vBed; varying vec2 vDeck;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
      // How near the foot of a pod: three stand at the head of the bay, three down each side.
      float byPod(vec2 p) {
        float x = abs(p.x); vec2 head = vec2(x < 1.28 ? x : x - 2.55, p.y + 1.7), side = vec2(x - 5.4, p.y + 11.0 - 5.0 * clamp(floor((p.y + 11.0) / 5.0 + 0.5), -1.0, 1.0));
        return exp(-dot(head, head) * 0.55) + exp(-dot(side * vec2(0.62, 1.0), side * vec2(0.62, 1.0)) * 0.6);
      }
      void main() {
        vec3 ray = normalize(vW - cameraPosition);
        // Out through the deck or a side, whichever comes first.
        vec2 wall = abs(vBed.xy + sign(ray.xz) * vBed.zw - vW.xz) / (abs(ray.xz) + 1e-5);
        float far = min(min(wall.x, wall.y), ray.y < 0.0 ? (vW.y - vDeck.x) / -ray.y : 6.0); far = min(far, 9.0);
        float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), through = 1.0, lit = 0.0;
        for (int i = 0; i < 9; i++) {
          // Steps grow short towards the deck, where the vapour lies: evenly spaced, only the last one met it, and that showed as dots.
          float s = 1.0 - (float(i) + jitter) / 9.0, dt = far * 2.0 * s / 9.0; vec3 p = vW + ray * far * (1.0 - s * s); float h = max(0.0, p.y - vDeck.x);
          vec2 q = vBed.zw - abs(p.xz - vBed.xy); float in1 = smoothstep(0.0, 0.9, q.x) * smoothstep(0.0, 0.9, q.y);
          vec2 drift = vec2(uTime * 0.05, uTime * 0.034);
          // Long soft rolls that slide past each other; their tops lift and fall.
          float roll = noise(p.xz * 0.9 + drift) * 0.62 + noise(p.xz * 2.3 - drift * 1.7 + 9.0) * 0.38, curl = noise(p.xz * 6.0 + drift * 3.0 + h * 5.0);
          float near = byPod(p.xz), top = 0.02 + 0.085 * roll * (0.45 + near);
          float dense = vDeck.y * in1 * exp(-h / top) * (0.1 + 0.9 * near) * smoothstep(0.4, 0.86, roll + 0.3 * (curl - 0.5) + 0.1 * near);
          float gone = exp(-dense * dt); lit += through * (1.0 - gone) * (0.42 + 0.75 * near) * (0.6 + 0.4 * smoothstep(0.0, 0.12, h)); through *= gone;
        }
        float a = 1.0 - through, d = distance(vW, cameraPosition), haze = 1.0 - exp(-fogDensity * fogDensity * d * d);
        vec3 c = vec3(0.30, 0.38, 0.58) * lit * (0.3 + 0.7 * uMains);
        gl_FragColor = vec4(mix(c, fogColor * a, haze), a);
      }`,
    transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false,
  });
  const all = parts.length ? merge(parts) : new THREE.BufferGeometry(), mesh = new THREE.Mesh(all, material);
  mesh.name = 'bay-mist'; mesh.renderOrder = 9;
  return mesh;
}
function merge(parts: THREE.BufferGeometry[]) {
  const g = new THREE.BufferGeometry(), index: number[] = []; let base = 0;
  for (const p of parts) { for (const i of p.index!.array) index.push(i + base); base += p.getAttribute('position').count; }
  for (const name of ['position', 'bed', 'deck']) { const size = parts[0]!.getAttribute(name).itemSize; g.setAttribute(name, new THREE.Float32BufferAttribute(parts.flatMap((p) => [...p.getAttribute(name).array]), size)); }
  g.setIndex(index); return g;
}
