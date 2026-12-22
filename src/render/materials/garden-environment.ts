// What shiny and shaded things in the Heart see round them: a warm padded dome with banks of rose-gold panels, a belt
// of leaves, dark soil and water below. The station's own environment is a cold corridor, and it greyed the whole garden.
import * as THREE from 'three';

/** Panel directions from the middle of the garden at head height, and how big each looks (radians). Written by the room. */
export interface SkyPanel { dir: [number, number, number]; size: number }
let sky: SkyPanel[] = [];
export const setGardenSky = (panels: SkyPanel[]) => { sky = panels; };

let env: THREE.Texture | null = null;
/** The baked environment, or null where nothing draws (tests). */
export const gardenEnvironment = () => env;

/** Bake it once. `keep` protects its texture when a level is torn down. */
export async function bakeGardenEnvironment(renderer?: THREE.WebGLRenderer, keep?: Set<THREE.Texture>) {
  if (env || !renderer) return;
  const scene = new THREE.Scene(), bin: { dispose(): void }[] = [], v = new THREE.Vector3();
  const ball = new THREE.SphereGeometry(20, 96, 64), p = ball.getAttribute('position'), col = new Float32Array(p.count * 3), c = new THREE.Color();
  const roof = new THREE.Color(0.46, 0.33, 0.235), low = new THREE.Color(0.17, 0.115, 0.08), leaf = new THREE.Color(0.085, 0.13, 0.022), deep = new THREE.Color(0.018, 0.034, 0.012), floor = new THREE.Color(0.05, 0.043, 0.03);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const a = Math.atan2(v.z, v.x), wave = 0.5 + 0.5 * Math.sin(a * 7 + Math.sin(a * 3) * 2), top = 0.26 + 0.1 * wave;
    if (v.y > top) c.copy(low).lerp(roof, THREE.MathUtils.smoothstep(v.y, top, 0.85));
    else if (v.y > -0.08) c.copy(deep).lerp(leaf, THREE.MathUtils.smoothstep(v.y, -0.08, top) * (0.55 + 0.45 * Math.sin(a * 23 + v.y * 31)));
    else c.copy(deep).lerp(floor, THREE.MathUtils.smoothstep(-v.y, 0.08, 0.6));
    col.set([c.r, c.g, c.b], i * 3);
  }
  ball.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const shell = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }); bin.push(ball, shell);
  scene.add(new THREE.Mesh(ball, shell));
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(15, 9.6, 5.6), side: THREE.DoubleSide, toneMapped: false }); bin.push(glow);
  for (const { dir, size } of sky) {
    const g = new THREE.PlaneGeometry(1, 0.5), m = new THREE.Mesh(g, glow); bin.push(g);
    m.position.set(...dir).normalize().multiplyScalar(17); m.scale.setScalar(size * 17); m.lookAt(0, 0, 0); scene.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer), rt = pmrem.fromScene(scene, 0.012, 0.1, 60);
  pmrem.dispose(); for (const b of bin) b.dispose();
  env = rt.texture; keep?.add(env);
}
