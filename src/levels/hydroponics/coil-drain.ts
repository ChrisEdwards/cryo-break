// The length of glass beside the drain valve. Dry and dark until you turn the wheel; then the water climbs it as you turn,
// and at the end of the turn goes up past you with a roar. The vault's script says how full it is (`showGlass`).
import * as THREE from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder } from '../../game/level';
import { hexBolt } from '../kit/panels';
import { Part } from '../kit/paint';
import { flange } from '../kit/pipes';
import { box, rod, turn } from '../kit/shape';
import { DRAIN_GLASS, DRAIN_WHEEL } from './coil-layout';
import { WORK } from './coil-shell';

const { x: X, z: Z, y0, y1 } = DRAIN_GLASS, R = 0.25, H = y1 - y0;
const level = { value: 0 }, travel = { value: 0 }, force = { value: 0 };
let clock = 0;

/** How far up the glass the water stands, 0..1, and how hard it is running. */
export function showGlass(full: number, rush: number) { level.value = full; force.value = rush; }

export function buildDrainGlass(b: LevelBuilder) {
  const p = new Part();
  for (const y of [y0, y0 + H / 3, y0 + H * 2 / 3, y1]) {
    flange(p, { at: [X, y, Z], dir: [0, 1, 0] }, R + 0.02, { paint: 'castTeal', frost: 0.3 });
    for (let i = 0; i < 6; i++) p.add('stainless', hexBolt(0.018).rotateX(-Math.PI / 2).translate(X + Math.cos(i * 1.047) * (R + 0.09), y + 0.06, Z + Math.sin(i * 1.047) * (R + 0.09)), {});
  }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.78; p.add('stainless', rod(0.013, H, 8).translate(X + Math.cos(a) * (R + 0.07), y0, Z + Math.sin(a) * (R + 0.07)), { frost: 0.2 }); }
  // An amber scale up its back. From the gallery door the glass is what you see first, and it stands on the valve.
  p.add('castDark', box(0.09, H - 0.3, 0.05, 0.008).translate(X, y0 + H / 2, Z + R + 0.1), { frost: 0.2 });
  p.lens(box(0.05, H - 0.4, 0.02, 0.004).translate(X, y0 + H / 2, Z + R + 0.065), WORK, 1.7);
  p.add('rubber', turn([[R - 0.004, 0], [R + 0.02, 0], [R + 0.02, 0.04], [R - 0.004, 0.04]], 24).translate(X, y0 + 0.03, Z), {});
  p.place(b, [0, 0, 0]);
  b.lamp([X + 0.1, y0 + H * 0.55, Z - 0.75], WORK, 12, 6);

  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  material.name = 'drain-water';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uLevel: level, uTravel: travel, uForce: force });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vAt; varying float vFace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = position; vFace = abs(normalize(normalMatrix * normal).z);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt; varying float vFace; uniform float uLevel, uTravel, uForce;
      float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); i.x = mod(i.x, 12.); float n = mod(i.x + 1., 12.);
        vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(vec2(n, i.y), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(vec2(n, i.y + 1.), vec2(127.1, 311.7)))) * 43758.5453);
        return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float round = atan(vAt.z, vAt.x) / 6.2831853 * 12., up = vAt.y;
        float crest = uLevel * ${(H + 0.4).toFixed(2)} + (grain(vec2(round, uTravel * 1.3)) - .5) * .36 * uForce - .15;
        if (up > crest) discard;
        // long streaks tearing upward, white where air is dragged in
        float streak = grain(vec2(round, up * 1.4 - uTravel)) * .55 + grain(vec2(round * 2. + 3., up * 4.6 - uTravel * 2.3)) * .3 + grain(vec2(round * 4., up * 13. - uTravel * 5.)) * .15;
        float foam = smoothstep(.74 - .12 * uForce, .98, streak + .55 * exp(-(crest - up) * 5.) + .12 * uForce);
        diffuseColor.rgb = mix(mix(vec3(.012, .1, .075), vec3(.05, .42, .32), streak * vFace), vec3(.62, .95, .86), foam) * (.55 + .6 * vFace);`);
  };
  const water = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.02, H, 28, 1, true).translate(0, H / 2, 0), material);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 28, 1, true).translate(0, H / 2, 0),
    new THREE.MeshStandardMaterial({ color: 0xcfeee4, transparent: true, opacity: 0.09, roughness: 0.06, metalness: 0.1, depthWrite: false }));
  water.name = 'Drain water'; glass.name = 'Drain glass';
  const riser = new THREE.Group();
  riser.add(water, glass);
  riser.position.set(X, y0, Z);
  for (const m of [water, glass]) m.castShadow = m.receiveShadow = false;
  b.live(riser, [X, y0, Z - 0.6], (dt) => { clock += dt; travel.value += dt * (0.4 + 6.5 * force.value); riser.position.x = X + 0.006 * force.value * Math.sin(clock * 71); });
}

const rnd = (a: number, c: number) => a + Math.random() * (c - a), MIST = new THREE.Color(0.62, 0.8, 0.8), DROP = new THREE.Color(0x9fe8d4);
/** Every joint weeps as the pressure hits it. `k` 1..0 as it settles. */
export function spray(g: Game, k: number, dt: number) {
  g.fx.addTrauma(dt * 0.9 * k * Math.max(0, 1 - g.player.pos.distanceTo(_at.set(...DRAIN_WHEEL)) / 14));
  for (let n = dt * 130 * k; n > 0; n--) {
    if (n < 1 && Math.random() > n) break;
    const y = y0 + H / 3 * Math.floor(rnd(0, 4)), a = rnd(0, 6.28), c = Math.cos(a), s = Math.sin(a), v = rnd(1.5, 5) * (0.4 + k);
    g.fx.glow.spawn(new THREE.Vector3(X + c * 0.35, y, Z + s * 0.35), new THREE.Vector3(c * v, rnd(-0.4, 1.8), s * v), DROP, rnd(0.015, 0.04), rnd(0.3, 0.7), 12, 0.6);
    if (Math.random() < 0.12) g.fx.smoke.spawn(new THREE.Vector3(X + c * 0.4, y, Z + s * 0.4), new THREE.Vector3(c * v * 0.5, rnd(0, 0.8), s * v * 0.5), MIST, rnd(0.08, 0.2), rnd(0.5, 1.1), 0.3, 1.8, 0.8, 0.12);
  }
}
const _at = new THREE.Vector3();
