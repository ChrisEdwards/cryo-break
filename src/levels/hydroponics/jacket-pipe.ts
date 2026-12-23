// The drain line beside the lane, and what it shows. Dry, it is a frozen thing: rime along its back, ice beneath. Once
// water runs it thaws, sweats, trembles in its saddles, and one glass length opposite the archive shows the water
// itself. The script says what the line carries (`showDrain`); everything here follows.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { ringMaterial } from '../../render/materials/ring';
import { clearIceMaterial } from '../../render/materials/ring-extras';
import type { Outline } from '../shared/blockout';
import { DRAIN_KERB, DRAIN_LINE, LANE_FLOOR } from './jacket-layout';
import { fringe, icicle, rime } from '../kit/ice';
import { hash, pick, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { Pipe, wrapLabel } from '../kit/pipes';
import { box, join, plate, rod, tube, turn, type G, type V2 } from '../kit/shape';
import { bentPanel, drumWall, strip } from '../kit/surface';
import { JADE } from '../kit/fixtures';

const R = 0.4, KERB = 0.3, FLOOR = LANE_FLOOR, CENTRE = DRAIN_LINE[0]![1];
const LINE = new Pipe(DRAIN_LINE, R, 90);
/** Where the glass length is: opposite the archive's mouth. */
const GLASS = (() => { let best = 0, low = Infinity; for (let s = 5; s < LINE.length - 5; s += 0.1) { const d = Math.abs(LINE.station(s).at[2] + 60.2); if (d < low) { low = d; best = s; } } return best; })();
/** Its middle: the drum's foil is pulled flat behind it. */
export const GLASS_AT = LINE.station(GLASS).at;
const HALF = 0.52, BORE = 0.35;

export type DrainState = 'dry' | 'fed' | 'draining' | 'empty';
/** Each state's look: frost over all, frost on what faces up, sweat; how much ice hangs beneath; how full, how fast, how rough. */
const LOOK: Record<DrainState, { cold: [number, number, number]; ice: number; fill: number; speed: number; shake: number; needle: number }> = {
  dry: { cold: [0.36, 0.62, 0.1], ice: 1, fill: -0.4, speed: 0, shake: 0, needle: 0 },
  fed: { cold: [0, 0.03, 1.9], ice: 0, fill: 0.27, speed: 3.4, shake: 1, needle: 0.72 },
  draining: { cold: [0.05, 0.14, 1.5], ice: 0.12, fill: -0.02, speed: 2.3, shake: 0.5, needle: 0.3 },
  empty: { cold: [0.22, 0.45, 0.6], ice: 0.55, fill: -0.31, speed: 0.3, shake: 0, needle: 0.02 },
};
const now = { weather: { value: new THREE.Vector3(0.36, 0.62, 0.1) }, fill: { value: -0.4 }, slosh: { value: 0 }, travel: { value: 0 }, ice: 1, shake: 0, needle: 0, speed: 0, slug: 0, last: '' as DrainState | '', t: 0 };
/** What the line carries, every frame. `slug` 0..1 is how much of a slug of water is passing the glass. */
export function showDrain(dt: number, state: DrainState, slug = 0) {
  const to = LOOK[state], ease = (rate: number) => now.last === '' ? 1 : 1 - Math.exp(-dt * rate);
  // Water arrives at once; the thaw takes a while, and the frost longer to come back.
  now.weather.value.lerp(new THREE.Vector3(...to.cold), ease(to.speed > 1 ? 0.35 : 0.12));
  const k = ease(1.6);
  now.ice += (to.ice - now.ice) * ease(to.speed > 1 ? 0.45 : 0.1); now.fill.value += (to.fill - now.fill.value) * k; now.speed += (to.speed - now.speed) * k;
  now.shake += (to.shake - now.shake) * k; now.needle += (to.needle - now.needle) * ease(2.6); now.slosh.value += ((state === 'draining' ? 1 : state === 'fed' ? 0.35 : 0) - now.slosh.value) * k;
  now.slug = slug; now.last = state;
}

const orient = (s: number) => { const { at, dir } = LINE.station(s), y = new THREE.Vector3(...dir), side = new THREE.Vector3(0, 1, 0).cross(y).normalize(); return new THREE.Matrix4().makeBasis(side, y, side.clone().cross(y)).setPosition(...at); };
/** x along the flow, y up, z toward the lane. */
const upright = (s: number) => {
  const { at, dir } = LINE.station(s), x = new THREE.Vector3(dir[0], 0, dir[2]).normalize(), z = x.clone().cross(new THREE.Vector3(0, 1, 0));
  // The lane is on the hull's side, away from the drum's middle.
  if (z.x * (at[0] - 100) + z.z * (at[2] + 56) < 0) { z.negate(); x.negate(); }
  return new THREE.Matrix4().makeBasis(x, new THREE.Vector3(0, 1, 0), z).setPosition(...at);
};

function plinth(b: LevelBuilder) {
  const p = new Part(), n = DRAIN_KERB.findIndex(([x, z]) => Math.hypot(x - 72.37, z + 78.82) < 0.02), front: Outline = DRAIN_KERB.slice(n), coat = { slide: true as const, frost: 0.2 };
  let face = drumWall(front, FLOOR, KERB); const q = face.normal(20, 0.1), a = face.at(20, 0.1);
  if (q[0] * (a[0] - 100) + q[2] * (a[2] + 56) < 0) face = drumWall(front, FLOOR, KERB, { flip: true });
  p.add('galvDark', plate(DRAIN_KERB.map(([x, z]): V2 => [x, -z]).reverse(), 0.03, { c: 0.002 }).rotateX(-Math.PI / 2).translate(0, FLOOR + KERB - 0.004, 0), { ...coat, frost: 0.55 });
  const bays = Math.round(face.length / 2.4), step = face.length / bays;
  for (let i = 0; i < bays; i++) p.add('castSage', bentPanel(face, i * step, (i + 1) * step, 0, KERB - 0.012, { lift: 0.012, gap: 0.005 }), { slide: [i * 1.7, i], shade: pick(0.86, 1.06, i), frost: 0.24 * pick(0.5, 1.6, i, 2) });
  p.add('rubber', strip(face, 0, face.length, 0.018, 0.018, 0.02), coat); p.add('aluminium', strip(face, 0, face.length, KERB - 0.02, 0.026, 0.022), { ...coat, frost: 0.4 });
  for (let i = 1; i < bays - 1; i++) if (hash(i, 33) < 0.6) fringe(p, face.at(i * step + 0.1, KERB - 0.03, 0.03), face.at((i + 1) * step - 0.1, KERB - 0.03, 0.03), { max: 0.17, seed: i + 300, cover: 0.45 });
  for (let i = 0; i < bays; i++) if (hash(i, 31) < 0.8) rime(p, face.at(i * step + 0.05, KERB, 0.004), face.at((i + 1) * step - 0.05, KERB, 0.004), { r: 0.022, seed: i, cover: pick(0.45, 0.9, i, 3), needles: 7 });
  p.place(b, [0, 0, 0]);
}

/** Cast saddles: they are bolted down, and it is the pipe that moves. */
function saddles(b: LevelBuilder) {
  const p = new Part(), coat = { slide: true as const, frost: 0.26 };
  for (let s = 1.3; s < LINE.length - 0.6; s += 2.75) {
    if (Math.abs(s - GLASS) < 0.9) continue;
    const q = new Part();
    q.add('castTeal', box(0.2, 0.035, 1.02, 0.008).translate(0, KERB - CENTRE + FLOOR + 0.0175, 0), coat);
    const cheek: V2[] = [[-0.46, -0.41], [0.46, -0.41], [0.44, -0.3], [0.425, 0.03], [0.4, 0.03], ...Array.from({ length: 13 }, (_, i): V2 => { const a = -i / 12 * Math.PI; return [Math.cos(a) * (R + 0.006), Math.sin(a) * (R + 0.006)]; }), [-0.4, 0.03], [-0.425, 0.03], [-0.44, -0.3]];
    q.add('castTeal', plate(cheek, 0.13, { c: 0.008, back: true }).translate(0, 0, 0.065).rotateY(Math.PI / 2), coat);
    // The strap over the top, its ears bolted to the cheeks.
    q.add('castTeal', turn([[R + 0.006, -0.055], [R + 0.03, -0.055], [R + 0.036, -0.049], [R + 0.036, 0.049], [R + 0.03, 0.055], [R + 0.006, 0.055]], 22, { from: 0, arc: Math.PI }).rotateX(Math.PI / 2).rotateY(Math.PI / 2), coat);
    for (const k of [-1, 1]) {
      q.add('castTeal', box(0.14, 0.05, 0.12, 0.01).translate(0, 0.055, k * (R + 0.075)), coat); q.add('castTeal', box(0.14, 0.05, 0.12, 0.01).translate(0, -0.005, k * (R + 0.07)), coat);
      q.add('stainless', hexBolt(0.021, 0.024).rotateX(-Math.PI / 2).translate(0, 0.08, k * (R + 0.085)), { frost: 0.15 });
      for (const j of [-1, 1]) q.add('stainless', hexBolt(0.015).rotateX(-Math.PI / 2).translate(j * 0.075, KERB - CENTRE + FLOOR + 0.035, k * 0.47), {});
    }
    p.mergeAt(q, upright(s));
  }
  p.place(b, [0, 0, 0]);
}

/** The glass length: a barrel in a cage of tie rods, lit from behind, with a wheel for the water to turn. */
function glass(b: LevelBuilder) {
  const m = upright(GLASS), p = new Part(), cyl = (g: G) => g.rotateZ(-Math.PI / 2), coat = { slide: true as const, frost: 0.12 };
  for (const s of [-1, 1]) {
    p.add('castDark', cyl(turn([[R - 0.02, -0.035], [R + 0.028, -0.035], [R + 0.034, -0.028], [R + 0.034, 0.028], [R + 0.028, 0.035], [BORE, 0.035], [BORE, -0.035]], 32)).translate(s * HALF, 0, 0), coat);
    p.add('rubber', cyl(turn([[BORE, -0.008], [BORE + 0.024, -0.008], [BORE + 0.024, 0.008], [BORE, 0.008]], 30)).translate(s * (HALF - 0.042), 0, 0), {});
    p.add('black', cyl(turn([[BORE, 0], [0, 0]], 24)).translate(HALF * s, 0, 0), {}); p.add('black', cyl(turn([[0, 0], [BORE, 0]], 24)).translate(HALF * s, 0, 0), {});
  }
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + 0.22, y = Math.sin(a) * (R + 0.008), z = Math.cos(a) * (R + 0.008);
    p.add('stainless', rod(0.012, HALF * 2 + 0.1, 8).rotateZ(-Math.PI / 2).translate(-HALF - 0.05, y, z), {});
    for (const s of [-1, 1]) p.add('stainless', hexBolt(0.02).rotateY(s * Math.PI / 2).translate(s * (HALF + 0.035), y, z), {});
  }
  // Behind the glass a lit panel, wall to wall: everything in the barrel is read against it. It also keeps the drum's
  // foil, which bellies out as far as the pipe, from showing inside.
  p.add('castDark', box(HALF * 2 - 0.08, 0.54, 0.03, 0.004).translate(0, 0, -0.222), {});
  p.lens(box(HALF * 2 - 0.14, 0.5, 0.008, 0.002, { open: ['-z'] }).translate(0, 0, -0.202), 0x5fe0b4, 1.05);
  p.add('stainless', rod(0.012, BORE * 2 - 0.02, 8).translate(0, -BORE + 0.01, -0.17), {});
  p.lamp(0, 0.95, 0.95, 0xb8f5dc, 3.4, 4.5);
  // A gauge on a riser, for anyone who has to say a number.
  p.add('stainless', rod(0.014, 0.3, 10).translate(HALF + 0.17, R - 0.02, 0.05), {}); p.add('castDark', turn([[0, 0], [0.04, 0], [0.044, 0.02], [0.03, 0.05], [0, 0.05]], 12).translate(HALF + 0.17, R - 0.01, 0.05), {});
  p.add('copper', turn([[0, 0], [0.024, 0], [0.024, 0.03], [0, 0.03]], 6).translate(HALF + 0.17, R + 0.13, 0.05), {});
  p.add('castDark', turn([[0, -0.04], [0.108, -0.04], [0.118, -0.03], [0.118, 0.024], [0.111, 0.032], [0.103, 0.032], [0.1, 0.006], [0, 0.006]], 36).rotateX(Math.PI / 2).translate(...DIAL), {});
  p.decal({ kind: 'dial', unit: 'kPa', max: 400, w: 0.2 }, DIAL[0], DIAL[1], DIAL[2] + 0.006);
  p.place(b, m);
}
const DIAL: V3 = [HALF + 0.17, R + 0.37, 0.05];

/** Where the melt lets go: low on the pipe's flank, since the plinth is a hand's breadth under its belly. */
const FLANK = 1.05, HANG = R * (1 - Math.cos(FLANK));
const flank = (s: number, side: number): V3 => { const { at } = LINE.station(s), z = new THREE.Vector3().setFromMatrixColumn(upright(s), 2); return [at[0] + z.x * Math.sin(side) * R, 0, at[2] + z.z * Math.sin(side) * R]; };
/** Icicles in clumps, thickest where a joint weeps. One mesh, hung from its own top edge, so it can melt. */
function hanging(): THREE.BufferGeometry {
  const parts: G[] = [];
  for (let s = 0.5; s < LINE.length - 0.4; s += pick(0.035, 0.11, s)) {
    const joint = Math.abs(((s - 1.3 + 0.35) % 2.75) - 0.35), wet = 0.5 + 0.5 * Math.sin(s * 1.9) * Math.sin(s * 0.43 + 2);
    if (Math.abs(s - GLASS) < HALF + 0.1 || hash(s, 1) > 0.25 + wet * 0.6 + (joint < 0.3 ? 0.4 : 0)) continue;
    const l = Math.min(0.225, 0.02 + (0.04 + wet * 0.2) * hash(s, 4) ** 1.6), [x, , z] = flank(s, FLANK + pick(-0.05, 0.05, s, 2));
    parts.push(icicle(l, 0.0045 + l * 0.034, hash(s, 5), 6, 4).translate(x, 0.004, z));
  }
  const g = join(...parts), c = g.getAttribute('color').array as Uint8Array;
  for (let i = 0; i < c.length; i += 4) c.set([206, 228, 236, 132], i);
  return g;
}

/** Water behind the glass: a filled barrel whose every point above the surface is pressed down to it. */
function waterMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x053a33, roughness: 0.1, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uFill: now.fill, uSlosh: now.slosh, uTravel: now.travel });
    const head = /* glsl */`uniform float uFill, uSlosh, uTravel; varying vec3 vPipe; varying float vTop;
      float wave(float x) { return uSlosh * (0.03 * sin(x * 9.0 - uTravel * 6.0) + 0.018 * sin(x * 17.0 - uTravel * 11.0 + 1.0)); }`;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${head}`)
      .replace('#include <beginnormal_vertex>', 'float level = uFill + wave(position.x); vTop = step(level, position.y); vec3 objectNormal = vTop > 0.5 ? vec3(-2.0 * uSlosh * 0.12 * cos(position.x * 9.0 - uTravel * 6.0), 1.0, 0.0) : normal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y = min(transformed.y, level); vPipe = transformed;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${head}
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <emissivemap_fragment>', `
        vec2 run = vec2(vPipe.x * 3.0 - uTravel * 2.6, (vPipe.y + vPipe.z * 0.6) * 16.0);
        float streak = n2(run) * 0.6 + n2(run * vec2(2.3, 1.9) + 7.0) * 0.4, under = uFill - vPipe.y;
        float air = smoothstep(0.52, 0.8, streak) * exp(-max(under, 0.0) * mix(4.0, 9.0, uSlosh)), fizz;
        vec2 cell = vec2(vPipe.x * 34.0 - uTravel * 24.0, (vPipe.y + vPipe.z) * 34.0); float lot = h2(floor(cell));
        fizz = step(0.9, lot) * (1.0 - smoothstep(0.05, 0.12 + lot * 0.2, length(fract(cell) - 0.5))) * 0.5;
        air = air * 0.75 + fizz * exp(-max(under, 0.0) * 5.0);
        totalEmissiveRadiance += vec3(0.34, 0.56, 0.5) * air * 0.6 + vec3(0.004, 0.05, 0.042) * (0.5 + streak);
        // Clear near the surface, bottle green at the invert.
        diffuseColor.a = clamp(0.66 + max(under, 0.0) * 0.5 + (streak - 0.5) * 0.22 + air * 0.5 + vTop * 0.15, 0.0, 0.93);`);
  };
  m.customProgramCacheKey = () => 'drain-water';
  return m;
}

function moving(b: LevelBuilder) {
  const body = new Part(), group = new THREE.Group(), steel = ringMaterial(undefined, now.weather), sealed = ringMaterial(undefined, { value: new THREE.Vector3(0, 0, 0.4) }), run = (a: number, c: number) => LINE.sample(a, c);
  for (const [a, c] of [[0, GLASS - HALF], [GLASS + HALF, LINE.length]] as const) {
    body.add('teal', tube(run(a, c), R, 30, { swap: true }), { slide: [a, 0] });
    // Grooved couplings: two cast halves drawn together over a seal.
    for (let s = a + (a ? 3.1 : 2.7); s < c - 1; s += 5.5) {
      const q = new Part();
      q.add('castTeal', turn([[R, -0.085], [R + 0.022, -0.085], [R + 0.026, -0.078], [R + 0.026, -0.04], [R + 0.042, -0.032], [R + 0.042, 0.032], [R + 0.026, 0.04], [R + 0.026, 0.078], [R + 0.022, 0.085], [R, 0.085]], 30), { slide: true });
      for (const k of [-1, 1]) { q.add('castTeal', box(0.09, 0.1, 0.12, 0.012).translate(k * (R + 0.065), 0, 0), { slide: true }); q.add('stainless', rod(0.013, 0.19, 8).rotateX(Math.PI / 2).translate(k * (R + 0.075), 0, -0.095), {}); }
      body.mergeAt(q, orient(s));
    }
    for (let s = a + 5.45; s < c - 0.3; s += 5.5) body.mergeAt(new Part().add('tealGrey', turn([[R - 0.001, -0.009], [R + 0.004, -0.006], [R + 0.005, 0], [R + 0.004, 0.006], [R - 0.001, 0.009]], 30, { soft: true }), {}), orient(s));
  }
  const pipe = new THREE.Mesh(body.bake(), steel); pipe.name = 'drain line'; pipe.castShadow = pipe.receiveShadow = true;
  const ice = new THREE.Mesh(hanging(), clearIceMaterial({ normalMap: null } as THREE.MeshStandardMaterial)); ice.position.y = CENTRE - R + HANG; ice.name = 'drain line ice';

  const at = upright(GLASS), water = new THREE.Mesh(turn([[0, -HALF + 0.045], [BORE - 0.012, -HALF + 0.045], ...Array.from({ length: 18 }, (_, i): V2 => [BORE - 0.012, -HALF + 0.05 + (2 * HALF - 0.1) * i / 17]), [0, HALF - 0.045]], 40, { soft: true }).rotateZ(-Math.PI / 2), waterMaterial());
  // Red and white blades: you can tell from the archive's door whether it turns.
  const blades = new Part(); for (let i = 0; i < 6; i++) blades.add(i % 2 ? 'red' : 'white', box(0.014, 0.19, 0.22, 0.004).translate(0, 0.115, 0).rotateZ(i / 6 * Math.PI * 2), {}); blades.add('stainless', rod(0.034, 0.3, 14).rotateX(Math.PI / 2).translate(0, 0, -0.18), {});
  const wheel = new THREE.Mesh(blades.bake(), sealed); wheel.position.set(0, -0.05, 0.01);
  const hand = new Part(); hand.add('red', plate([[-0.004, -0.024], [0.004, -0.024], [0.0022, 0.074], [-0.0022, 0.074]], 0.002, { c: 0.0004 }), {}); hand.add('black', turn([[0, 0], [0.011, 0], [0.009, 0.006], [0, 0.007]], 12).rotateX(Math.PI / 2), {});
  const needle = new THREE.Mesh(hand.bake(), sealed); needle.position.set(DIAL[0], DIAL[1], DIAL[2] + 0.012);
  const barrel = turn([[BORE + 0.008, -HALF + 0.03], [BORE + 0.008, HALF - 0.03]], 40, { soft: true }).rotateZ(-Math.PI / 2);
  barrel.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(barrel.getAttribute('position').count * 4).map((_, i) => i % 4 === 3 ? 9 : 235), 4, true));
  const pane = new THREE.Mesh(barrel, ice.material); pane.name = 'sight glass'; pane.renderOrder = 2; water.renderOrder = 1; water.name = 'drain water';
  const cell = new THREE.Group(); cell.applyMatrix4(at); cell.add(water, wheel, needle, pane);

  // Drops off the belly once it sweats.
  const N = 34, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0055, 6, 5).scale(1, 2.1, 1), new THREE.MeshStandardMaterial({ color: 0xbfe6e0, roughness: 0.05, transparent: true, opacity: 0.75 }), N), m4 = new THREE.Matrix4();
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); drops.frustumCulled = false; drops.name = 'drain drops';
  const seeds = Array.from({ length: N }, (_, i) => { const [x, , z] = flank(1 + (LINE.length - 2) * hash(i, 60), FLANK); return { x, z, gap: pick(0.7, 2.6, i, 61), off: pick(0, 3, i, 62) }; });
  group.add(pipe, ice, cell, drops);
  const mid = LINE.station(LINE.length / 2).at;
  b.live(group, [mid[0] - 1, mid[1] + 0.5, mid[2]], (dt) => {
    now.t += dt; now.travel.value += dt * now.speed * (1 + 0.35 * now.slug);
    const t = now.t, shake = now.shake * (1 + 1.6 * now.slug);
    // Water hammer through steel: millimetres, and never quite regular.
    pipe.position.set(Math.sin(t * 47) * 0.0011 * shake, (Math.sin(t * 61 + 1) * 0.0009 + Math.sin(t * 7.3) * 0.0006) * shake, Math.sin(t * 53 + 2) * 0.0011 * shake);
    ice.visible = now.ice > 0.03; ice.scale.y = Math.max(0.03, now.ice);
    water.visible = now.fill.value > -BORE + 0.02; wheel.rotation.z = -now.travel.value * 2.4;
    needle.rotation.z = 2.36 - 4.72 * Math.max(0, now.needle + (Math.sin(t * 31) * 0.008 + Math.sin(t * 2.3) * 0.02 + now.slug * 0.08) * Math.min(1, now.speed));
    const sweat = Math.min(1, now.weather.value.z / 1.4); drops.visible = sweat > 0.3;
    if (drops.visible) { seeds.forEach(({ x, z, gap, off }, i) => { const k = ((t + off) % gap), fall = k * k * 4.9, y = CENTRE - R + HANG - 0.008 - fall; m4.makeTranslation(x, y > FLOOR + KERB ? y : -99, z); drops.setMatrixAt(i, m4); }); drops.instanceMatrix.needsUpdate = true; }
  });
}

/** The drain line, its plinth and saddles. Collision is the caller's: one smooth kerb. */
export function buildDrainLine(b: LevelBuilder) {
  plinth(b); saddles(b); glass(b); moving(b);
  const p = new Part();
  // Midway between saddles, every third bay, and never over a coupling.
  for (let s = 2.675; s < LINE.length - 1; s += 2.75) {
    const past = s < GLASS ? (s - 2.7) % 5.5 : (s - GLASS - HALF - 3.1) % 5.5;
    if (Math.abs(s - GLASS) < 1.6 || Math.min(Math.abs(past), 5.5 - Math.abs(past)) < 0.75 || Math.round((s - 2.675) / 2.75) % 3 !== 1) continue;
     const m = upright(s), z = new THREE.Vector3().setFromMatrixColumn(m, 2); wrapLabel(p, LINE.station(s), R + 0.007, { kind: 'flow', text: 'DRAIN MAIN', w: 1.15, h: 0.16, color: 0x14443f, back: true }, [z.x, 0.35, z.z]); }
  p.place(b, [0, 0, 0]);
}
