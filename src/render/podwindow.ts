// The window of your cryo pod, seen from inside, and the first thing anyone sees of this game. Plumes of hoar grow in from the
// frame, thick and white at the edges, clear in the middle where the pod's warmth reaches; your breath fogs a patch in front of
// your face; each blow knocks frost off around the impact and cracks the pane, until it gives. All of it is one surface.
import * as THREE from 'three';

/** The cracks are drawn on a canvas this size, times `TEX_SCALE`. Red: the bright face of a crack. Green: its dark edge. Blue: where the frost is knocked off. */
const W = 512, H = 784, TEX_SCALE = 1.5;
type Point = [number, number];

/** The hoar on the pane: one grey picture, plumes grown in from the frame (scripts/pod-frost.ts). */
function hoar(ready: () => void) {
  const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/ice/pod.avif`, ready, undefined, ready);
  t.format = THREE.RedFormat; // a quarter of the memory
  t.anisotropy = 4; t.name = 'Pod frost';
  return t;
}

/** A hairline crack has a dark edge next to the face that catches light. */
function glassCrack(x: CanvasRenderingContext2D, points: Point[], width: number, alpha: number) {
  x.beginPath();
  x.moveTo(...points[0]!);
  for (const p of points.slice(1)) x.lineTo(...p);
  x.strokeStyle = `rgba(0,255,0,${alpha * 0.64})`;
  x.lineWidth = width + 0.6;
  x.stroke();
  x.strokeStyle = `rgba(255,0,0,${alpha})`;
  x.lineWidth = width;
  x.stroke();
}

/** Radial fractures split into smaller branches and join along irregular arcs around the crushed glass. */
function crackImpact(x: CanvasRenderingContext2D, u: number, v: number, severity: number) {
  const r = Math.random, n = 7 + 2 * severity, spread = 2 * Math.PI / n, rotation = r() * 2 * Math.PI;
  const spokes: Point[][] = [];
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const heading = rotation + (i + (r() - 0.5) * 0.6) * spread;
    const reach = 65 + r() * (60 + 42 * severity);
    const spoke: Point[] = [[u, v]];
    for (let j = 1; j <= 12; j++) {
      const a = heading + (r() - 0.5) * spread * 0.64;
      const d = (j - r() * 0.65) * reach / 12;
      spoke.push([u + Math.cos(a) * d, v + Math.sin(a) * d]);
    }
    spokes.push(spoke);
    glassCrack(x, spoke.slice(0, 5), 1.15, 0.88);
    glassCrack(x, spoke.slice(4, 9), 0.94, 0.75);
    glassCrack(x, spoke.slice(8), 0.68, 0.6);

    const root = spoke[4 + Math.floor(r() * 4)]!;
    const a = heading + (i % 2 ? -1 : 1) * (0.33 + r() * 0.42);
    const d = reach * (0.16 + r() * 0.22);
    glassCrack(x, [root, [root[0] + Math.cos(a) * d * 0.44, root[1] + Math.sin(a) * d * 0.44],
      [root[0] + Math.cos(a + 0.14) * d, root[1] + Math.sin(a + 0.14) * d]], 0.65, 0.56);
  }

  for (let i = 0; i < n; i++) {
    const a = spokes[i]!, b = spokes[(i + 1) % n]!;
    for (const j of [2, 4, 6]) {
      if (r() < 0.08 + j * 0.085) continue;
      const from = a[j]!, to = b[j + (r() < 0.4 ? 1 : 0)]!;
      const mid: Point = [(from[0] + to[0]) * 0.5, (from[1] + to[1]) * 0.5];
      const bulge = (r() - 0.25) * 0.28;
      mid[0] += (mid[0] - u) * bulge;
      mid[1] += (mid[1] - v) * bulge;
      glassCrack(x, [from, mid, to], 0.9 - j * 0.048, 0.86 - j * 0.048);
    }
  }

  // The laminate clouds where it is crushed. Keep individual chips visible through the haze.
  const core = 6 + severity * 2;
  const haze = x.createRadialGradient(u, v, 0, u, v, core);
  haze.addColorStop(0, 'rgba(255,0,0,0.5)');
  haze.addColorStop(1, 'rgba(255,0,0,0)');
  x.fillStyle = haze;
  x.fillRect(u - core, v - core, 2 * core, 2 * core);
  for (let i = 0; i < 20 + severity * 9; i++) {
    const a = r() * 2 * Math.PI, d = Math.sqrt(r()) * core, size = 0.25 + r() * 1.15;
    const px = u + Math.cos(a) * d, py = v + Math.sin(a) * d;
    x.fillStyle = `rgba(255,0,0,${0.29 + r() * 0.62})`;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + size, py + size * 0.34); x.lineTo(px - size * 0.17, py + size); x.closePath(); x.fill();
  }
}

/** a w × h pane with rounded corners, centred, uv 0..1 over its bounds (as a PlaneGeometry's) */
function roundedPane(w: number, h: number, r: number) {
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, s = new THREE.Shape();
  s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const g = new THREE.ShapeGeometry(s, 10), pos = g.getAttribute('position'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / w, (pos.getY(i) - y0) / h);
  return g;
}

const FRAG = /* glsl */`
  uniform sampler2D uHoar, uCracks;
  uniform float uThaw, uBreath, uTime, uCracked, uLight;
  varying vec2 vUv; varying vec3 vSight; varying vec2 vSize;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
  float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.4 + 13.0) * 0.2; }
  void main() {
    vec2 m = (vUv - 0.5) * vSize; // metres from the middle
    vec2 in1 = abs(m) - (vSize * 0.5 - CORNER), in2 = max(in1, 0.0);
    float rim = CORNER - length(in2) - min(max(in1.x, in1.y), 0.0);
    vec2 slide = vSight.xy / max(0.35, abs(vSight.z)) / vSize;

    // The hoar in front, on the inner face of the glass; behind it, on the outer, the same growth the other way round and out of focus.
    float cloud = fbm(m * 5.0 + 3.0);
    float front = texture2D(uHoar, vUv).r;
    vec2 other = 0.5 + (vec2(1.0 - vUv.x, vUv.y) - 0.5 - slide * vec2(-1.0, 1.0) * 0.03) * vec2(0.93, 0.965);
    float back = textureLod(uHoar, other, 2.2).r * 0.8;
    // As the pod warms the frost lets go from the middle out, tips first, and what is left thins.
    float melt = uThaw * (0.16 + 0.2 * cloud), hold = 1.0 - smoothstep(0.4 - melt, 0.56 - melt, rim + (cloud - 0.5) * 0.16);
    front = smoothstep(0.04 + 0.1 * uThaw, 1.0, front) * mix(1.0, 0.86, uThaw) * mix(hold, 1.0, 0.25 * (1.0 - uThaw));
    back *= mix(1.0, 0.62, uThaw) * hold;
    // A breath of rime over the open glass, and your own breath in front of your face.
    float veil = (0.012 + 0.1 * exp(-rim * 9.0)) * (0.6 + 0.8 * cloud) * (1.0 - 0.55 * uThaw) + 0.5 * exp(-rim * rim * 140.0); // (thick enough at the edge to hide the frame's own depth behind it)
    vec2 face = (m - vec2(0.0, 0.3)) / vec2(0.3, 0.24);
    float fogged = uBreath * exp(-dot(face, face) * 1.7) * (0.65 + 0.7 * fbm(m * 11.0 + vec2(0.0, uTime * 0.05)));
    float edge = exp(-rim * 30.0) * (0.55 + 0.6 * fbm(m * 60.0)); // packed solid where it meets the seal
    vec4 crack = uCracked > 0.5 ? texture2D(uCracks, vUv) : vec4(0.0);
    float bare = 1.0 - crack.b;

    float ice = clamp(max(pow(front, 0.8), back * 0.55) + edge * 0.6, 0.0, 1.0) * bare, haze = clamp(veil + fogged * 0.22, 0.0, 1.0) * mix(1.0, bare, 0.7);
    // Light comes through it from the bay and falls on it from the pod's own bar, above your head.
    float over = 0.62 + 0.55 * smoothstep(-0.7, 0.96, m.y);
    vec3 deep = vec3(0.20, 0.27, 0.45), pale = vec3(0.60, 0.72, 0.94);
    vec3 col = mix(deep, pale, smoothstep(0.12, 1.0, front * 0.95 + edge * 0.3 + back * 0.1)) * over;
    float a = ice * 0.93;
    col = mix(vec3(0.20, 0.27, 0.42), col, a / max(1e-4, a + haze * (1.0 - a))); a += haze * (1.0 - a);
    vec3 pre = col * a * uLight;
    // Glass: a cool sheen where you look along it.
    float graze = 1.0 - abs(normalize(vSight).z); pre += vec3(0.05, 0.075, 0.13) * graze * graze * graze * uLight;
    pre = mix(pre, vec3(0.006, 0.013, 0.02), crack.g * 0.8); a = max(a, crack.g * 0.8);
    pre = mix(pre, vec3(0.72, 0.85, 1.0) * uLight, crack.r); a = max(a, crack.r);
    gl_FragColor = vec4(pre, a);
  }`;

/** What light there is in the pod, for the frost to carry. */
const LIGHT = 0.62;

export class PodWindow {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** the frost's picture is here (or never will be): it is the first thing you see, so the level waits for it */
  ready: Promise<void>;
  private cracks: { x: CanvasRenderingContext2D; tex: THREE.CanvasTexture } | null = null;
  private breath = 0;
  private t = 0;
  private w: number; private h: number;
  /** `radius`: round the pane's corners to fit a moulded frame (0: a plain rectangle) */
  constructor(center: THREE.Vector3, w: number, h: number, radius = 0) {
    this.w = w; this.h = h;
    let here = () => {}; this.ready = new Promise((r) => { here = r; });
    const mat = new THREE.ShaderMaterial({
      uniforms: { uHoar: { value: hoar(() => here()) }, uCracks: { value: null }, uThaw: { value: 0 }, uBreath: { value: 0 }, uTime: { value: 0 }, uCracked: { value: 0 }, uLight: { value: LIGHT } },
      vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vSight; varying vec2 vSize;
        void main() { vUv = uv; vSize = vec2(${w.toFixed(4)}, ${h.toFixed(4)}); vSight = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: FRAG.replaceAll('CORNER', Math.max(radius, 0.001).toFixed(4)),
      transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    mat.name = 'pod-window';
    this.mesh = new THREE.Mesh(radius > 0 ? roundedPane(w, h, radius) : new THREE.PlaneGeometry(w, h), mat);
    this.mesh.position.copy(center); this.mesh.renderOrder = 20; // in front of everything else you see through
  }
  /** the pane warming as the pod thaws: the frost lets go from the middle outward (0 frozen solid .. 1 only the frame's own) */
  thaw(k: number) { this.mesh.material.uniforms.uThaw!.value = Math.max(0, Math.min(1, k)); }
  /** a blow at a world point: frost knocked off around it, cracks radiating out. `severity` grows with each hit */
  hit(p: THREE.Vector3, severity: number) {
    const local = this.mesh.worldToLocal(p.clone()), w = this.w, h = this.h;
    const u = (local.x / w + 0.5) * W, v = (0.5 - local.y / h) * H;
    const { x, tex } = this.cracks ??= this.crackSheet();
    x.globalCompositeOperation = 'lighter'; // three pictures in one, each its own colour
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 2 * Math.PI, d = Math.random() * 24 * severity;
      const px = u + Math.cos(a) * d, py = v + Math.sin(a) * d, radius = 18 + Math.random() * 27;
      const patch = x.createRadialGradient(px, py, 0, px, py, radius);
      patch.addColorStop(0, 'rgba(0,0,255,0.4)'); patch.addColorStop(1, 'rgba(0,0,255,0)');
      x.fillStyle = patch;
      x.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    }
    crackImpact(x, u, v, severity);
    tex.needsUpdate = true;
  }
  private crackSheet() {
    const c = document.createElement('canvas'); c.width = W * TEX_SCALE; c.height = H * TEX_SCALE;
    const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.scale(TEX_SCALE, TEX_SCALE);
    const tex = new THREE.CanvasTexture(c); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.name = 'Pod cracks';
    const u = this.mesh.material.uniforms; u.uCracks!.value = tex; u.uCracked!.value = 1;
    return { x, tex };
  }
  /** It's gone: give the pictures back. */
  dispose() { this.cracks?.tex.dispose(); this.cracks = null; (this.mesh.material.uniforms.uHoar!.value as THREE.Texture).dispose(); this.mesh.material.dispose(); }
  update(dt: number) {
    this.t += dt;
    // a breath every ~3.2 s: fog swells quickly, evaporates slowly
    const ph = (this.t % 3.2) / 3.2;
    const target = ph < 0.18 ? ph / 0.18 : Math.max(0, 1 - (ph - 0.18) / 0.6);
    this.breath += (target - this.breath) * Math.min(1, dt * 6);
    const u = this.mesh.material.uniforms; u.uBreath!.value = this.breath; u.uTime!.value = this.t;
  }
}
