// Far plants as pictures of themselves: one quad facing the eye, two triangles in place of fifty. On the first frame each
// specimen's nearest level is drawn from a few sides and heights into one small atlas: its colour, and the way each leaf
// faces, so a card still takes the room's lamps. (Impostors after Brucks's octahedral ones, with fewer, uneven views:
// plants stand at any turn, so a coarse ring is enough, and the texels go to size instead.)
import * as THREE from 'three';
import type { PlantModel } from './mesh';

/** Sides a card is drawn from, and the heights the eye may look from (radians above the level). */
const SIDES = 4, UPRIGHT = [0.16, 0.86], HANGING = [-0.75, 0, 0.75];
/** The atlas is this wide (texels), and at most as high. Colour at full size and facing at half: 16 MB with its mipmaps. */
const WIDE = 1536, HIGH = 1536, PAD = 2;
/** How many times larger the views are drawn before they are averaged down. */
const SUPER = 2;
/** Texels under this coverage are cut away. */
export const CARD_CUT = 0.4;

export interface CardModel { model: PlantModel; hangs: boolean }
interface Fit { radius: number; low: number; high: number; x: number; z: number }
interface Block extends Fit { source: CardModel; at: [number, number]; size: [number, number]; heights: readonly number[] }

function fit({ model }: CardModel): Fit {
  const g = model.levels[0]!, box = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
  const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2, p = g.getAttribute('position');
  let radius = 0;
  for (let i = 0; i < p.count; i++) radius = Math.max(radius, Math.hypot(p.getX(i) - x, p.getZ(i) - z));
  return { radius: radius * 1.02, low: box.min.y, high: box.max.y, x, z };
}

/** Give every specimen its block of views, as large as the atlas allows. Larger plants get more texels, but fewer per metre. */
function lay(all: CardModel[]) {
  const fits = all.map((source) => ({ source, ...fit(source), heights: source.hangs ? HANGING : UPRIGHT }));
  const attempt = (k: number) => {
    const side = (m: number) => Math.max(20, Math.min(168, Math.round(k * m ** 0.62 / 4) * 4));
    const blocks = fits.map((f): Block => ({ ...f, at: [0, 0], size: [side(f.radius * 2), side(Math.max(f.high - f.low, f.radius))] }));
    let x = 0, y = 0, row = 0;
    for (const b of [...blocks].sort((a, c) => c.size[1] * c.heights.length - a.size[1] * a.heights.length)) {
      const w = (b.size[0] + PAD * 2) * SIDES, h = (b.size[1] + PAD * 2) * b.heights.length;
      if (x + w > WIDE) { x = 0; y += row; row = 0; }
      b.at = [x, y]; x += w; row = Math.max(row, h);
    }
    return { blocks, high: y + row };
  };
  let lo = 8, hi = 260;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (attempt(mid).high <= HIGH) lo = mid; else hi = mid; }
  const best = attempt(lo);
  return { blocks: best.blocks, high: Math.ceil(best.high / 16) * 16 };
}

/** The quad. Everything the shader needs to place it and find its views is in its attributes, the same on all four corners. */
function quad(b: Block) {
  const g = new THREE.BufferGeometry(), four = (values: number[]) => Array.from({ length: 4 }, () => values).flat();
  const floats = (name: string, size: number, values: number[]) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(values), size));
  floats('position', 3, [0, 1, 2, 3].flatMap((corner) => [corner, b.x, b.z]));
  floats('uv', 2, four([b.at[0], b.at[1]]));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(four([b.size[0] / 2, b.size[1] / 2, b.source.hangs ? 127 : 0, 0])), 4, true));
  g.setAttribute('plantA', new THREE.BufferAttribute(new Uint8Array(four([255, 0, 0, 0])), 4));
  g.setAttribute('plantB', new THREE.BufferAttribute(new Int8Array(four([0, 0, 0, 127])), 4, true));
  floats('plantC', 4, four([b.radius, b.low, b.high, -1]));
  g.setAttribute('plantT', new THREE.BufferAttribute(new Uint8Array(four([127, 127, 127, 255])), 4, true));
  g.setIndex([0, 1, 3, 0, 3, 2]);
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index!.array), 1));
  g.boundingSphere = b.source.model.sphere.clone();
  g.boundingBox = b.source.model.sphere.getBoundingBox(new THREE.Box3());
  return g;
}

/** Which way a view looks, in the plant's own space: `side` counts round from +X, `height` is in radians. */
export const CARD_BASIS = /* glsl */ `
mat3 cardBasis(float turn, float height) { // right, up, toward the eye
  float c = cos(height), s = sin(height), a = cos(turn), b = sin(turn);
  return mat3(b, 0.0, -a, -s * a, c, -s * b, c * a, s, c * b);
}`;

/** In place of the leaf's own varyings, when `plantA.x` is 255: they carry the corner, the view it wants and the plant's axes. */
export const CARD_VERTEX = /* glsl */ `
  vec3 eye = (cameraPosition - batchingMatrix[3].xyz) * mat3(batchingMatrix) / dot(batchingMatrix[0].xyz, batchingMatrix[0].xyz);
  vec3 middle = vec3(position.y, (plantC.y + plantC.z) * 0.5, position.z);
  vec3 to = normalize(eye - middle);
  float turn = atan(to.z, to.x), height = asin(clamp(to.y, -1.0, 1.0)), tall = (plantC.z - plantC.y) * 0.5;
  mat3 basis = cardBasis(turn, height);
  vec2 corner = vec2(mod(position.x, 2.0), floor(position.x / 2.0)) * 2.0 - 1.0;
  transformed = middle + basis[0] * corner.x * plantC.x + basis[1] * corner.y * (tall * cos(height) + plantC.x * abs(sin(height)));
  vCardAt = vec4(uv, floor(normal.xy * 127.0 + 0.5) * 2.0); vCardAxis = normalize(mat3(viewMatrix) * batchingMatrix[2].xyz);
  // Sides from 0 to ${SIDES}, then rows: between two, only the middle of the way is shared.
  float rows = normal.z > 0.5 ? clamp((height + ${(-HANGING[0]!).toFixed(2)}) / ${HANGING[2]!.toFixed(2)}, 0.0, 2.0) : clamp((height - ${UPRIGHT[0]!.toFixed(2)}) / ${(UPRIGHT[1]! - UPRIGHT[0]!).toFixed(2)}, 0.0, 1.0);
  vLeafUv = vec3(corner * 0.5 + 0.5, 255.0); vLeafMass = normalize(mat3(viewMatrix) * batchingMatrix[0].xyz);
  vLeafTint = vec4(dress.rgb / cardWarm, fract(turn / 6.2831853 + 1.0) * ${SIDES}.0); vLeafOwn = normal.z > 0.5 ? rows + 8.0 : rows;`;

/** Reads a card's texel: `leafTexel` (colour, coverage), and `cardFace` (which way it faces, in view space) and `cardMore`. */
export const CARD_FRAGMENT = /* glsl */ `
  vec2 pixel = floor(gl_FragCoord.xy);
  float dice = fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
  bool hangs = vLeafOwn > 7.5; float row = hangs ? vLeafOwn - 8.0 : vLeafOwn;
  float side = mod(floor(vLeafTint.w) + step(dice, smoothstep(0.36, 0.64, fract(vLeafTint.w))), ${SIDES}.0);
  float shelf = floor(row) + step(dice, smoothstep(0.36, 0.64, fract(row)));
  vec2 tile = vCardAt.zw, at = vCardAt.xy + vec2(side, shelf) * (tile + ${(PAD * 2).toFixed(1)}) + ${PAD.toFixed(1)} + clamp(vLeafUv.xy, 0.0, 1.0) * tile;
  // The derivatives come from the card, not the view it picked: that jumps from pixel to pixel.
  vec2 dx = dFdx(vLeafUv.xy) * tile / cardSize, dy = dFdy(vLeafUv.xy) * tile / cardSize;
  vec4 texel = textureGrad(cardColor, at / cardSize, dx, dy), more = textureGrad(cardData, at / cardSize, dx, dy);
  // Averaging thins leaves with distance: harden the coverage as the levels go down.
  float level = max(0.0, log2(max(length(dx * cardSize), length(dy * cardSize))));
  if (texel.a * (1.0 + level * 0.3) < ${CARD_CUT.toFixed(2)}) discard;
  leafTexel = vec4(texel.rgb / max(texel.a, 0.02), 1.0); leafTexel.rgb *= leafTexel.rgb;
  cardMore = more.ba;
  vec3 facing = vec3(more.rg * 2.0 - 1.0, 0.0); facing.z = sqrt(max(0.02, 1.0 - dot(facing.xy, facing.xy)));
  float height = hangs ? (shelf - 1.0) * ${HANGING[2]!.toFixed(2)} : shelf > 0.5 ? ${UPRIGHT[1]!.toFixed(2)} : ${UPRIGHT[0]!.toFixed(2)};
  vec3 local = cardBasis(side * ${(Math.PI * 2 / SIDES).toFixed(7)}, height) * facing;
  cardFace = normalize(vLeafMass * local.x + cross(vCardAxis, vLeafMass) * local.y + vCardAxis * local.z);`;

export class PlantCards {
  readonly quads: THREE.BufferGeometry[];
  readonly size: THREE.Vector2;
  readonly color: THREE.WebGLRenderTarget;
  readonly data: THREE.WebGLRenderTarget;
  private blocks: Block[];
  private baked = false;

  constructor(all: CardModel[]) {
    const { blocks, high } = lay(all);
    this.blocks = blocks; this.quads = blocks.map(quad);
    this.size = new THREE.Vector2(WIDE, Math.max(16, high));
    const target = (k: number, name: string) => {
      const t = new THREE.WebGLRenderTarget(this.size.x / k, this.size.y / k, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 });
      t.texture.name = name;
      return t;
    };
    this.color = target(1, 'Plant cards'); this.data = target(2, 'Plant cards (facing)');
  }
  get bytes() { return Math.round(this.size.x * this.size.y * 4 * 1.25 * 4 / 3); }

  /** Draw the views, once. `albedo` is the leaves' own colour code, so a card can't drift from the plant it stands for. */
  bake(renderer: THREE.WebGLRenderer, leaves: Record<string, THREE.IUniform>, albedo: string, cut: number, warm: THREE.Color) {
    if (this.baked) return;
    this.baked = true;
    const scene = new THREE.Scene(), camera = new THREE.Camera(), made: { dispose(): void }[] = [], { x: wide, y: high } = this.size;
    const pass = { value: 0 };
    const views = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...leaves, pass, warm: { value: warm } },
      vertexShader: /* glsl */ `
        in vec4 plantA; in vec4 plantB; in vec4 plantC; in vec4 plantT;
        in vec4 tileAt; in vec2 tileLook; in vec4 bodyA; in vec2 bodyB;
        uniform vec3 warm;
        out vec3 vLeafUv; out vec4 vLeafTint; out vec3 vLeafMass; out vec4 vLeafLit; out float vLeafOwn; out vec3 vAt; out vec3 vFacing; flat out mat3 vBasis;
        ${CARD_BASIS}
        void main() {
          vBasis = cardBasis(tileLook.x, tileLook.y);
          float radius = bodyA.w, tall = bodyB.x, height = tileLook.y;
          vec3 p = (position - bodyA.xyz) * vBasis;
          vec2 flat2 = p.xy / vec2(radius, tall * cos(height) + radius * abs(sin(height)));
          gl_Position = vec4(tileAt.xy + (flat2 * 0.5 + 0.5) * tileAt.zw, -p.z / (radius + tall) * 0.5, 1.0);
          vLeafUv = vec3(uv, plantA.x); vLeafTint = vec4(plantT.rgb * 2.0 * warm, plantT.w); vLeafMass = plantB.xyz;
          vLeafOwn = fract(plantC.w * 7.31 + 0.37); vLeafLit = vec4(plantA.y / 255.0, plantB.w, 1.0, 0.5);
          vAt = position; vFacing = normal;
        }`,
      fragmentShader: /* glsl */ `
        precision highp sampler2DArray;
        uniform sampler2DArray leafColor; uniform sampler2DArray leafData; uniform float pass;
        in vec3 vLeafUv; in vec4 vLeafTint; in vec3 vLeafMass; in vec4 vLeafLit; in float vLeafOwn; in vec3 vAt; in vec3 vFacing; flat in mat3 vBasis;
        out vec4 result;
        void main() {
          vec4 leafTexel = texture(leafColor, vec3(vLeafUv.xy, floor(vLeafUv.z + 0.5))), diffuseColor = vec4(1.0);
          if (leafTexel.a < ${cut.toFixed(2)} && vLeafLit.y > 0.5) discard;
          vec4 leafMore = texture(leafData, vec3(vLeafUv.xy, floor(vLeafUv.z + 0.5)));
          float isLeaf = step(0.5, vLeafLit.y), openSky = vLeafLit.y < -0.5 ? max(vLeafLit.x, 0.6) : vLeafLit.x, isBloom = 0.0;
          ${albedo}
          if (pass < 0.5) { result = vec4(sqrt(clamp(diffuseColor.rgb, 0.0, 1.0)), 1.0); return; }
          vec3 toward = vBasis[2], n = normalize(vFacing); if (dot(n, toward) < 0.0) n = -n;
          vec3 p1 = dFdx(vAt), p2 = dFdy(vAt); vec2 u1 = dFdx(vLeafUv.xy), u2 = dFdy(vLeafUv.xy);
          vec3 q1 = cross(p2, n), q0 = cross(n, p1), along = q1 * u1.x + q0 * u2.x, over = q1 * u1.y + q0 * u2.y;
          float most = max(dot(along, along), dot(over, over)); vec2 slope = (leafMore.xy * 2.0 - 1.0) * 0.85;
          if (most > 0.0) n = normalize(n + (along * slope.x + over * slope.y) * inversesqrt(most));
          if (isLeaf > 0.5) n = normalize(mix(n, normalize(vLeafMass), 0.34));
          n = n * vBasis;
          // Leaf, fruit or flower, and wood keep different company with the light.
          result = vec4(n.xy * 0.5 + 0.5, openSky, isBloom > 0.5 || vLeafLit.y < -0.5 ? 0.0 : isLeaf > 0.5 ? 1.0 : 0.5);
        }`,
    });
    made.push(views);
    for (const b of this.blocks) {
      const from = b.source.model.levels[0]!, g = new THREE.InstancedBufferGeometry(), at: number[] = [], look: number[] = [], bodyA: number[] = [], bodyB: number[] = [];
      for (const name of ['position', 'normal', 'uv', 'plantA', 'plantB', 'plantC', 'plantT']) g.setAttribute(name, from.getAttribute(name));
      g.setIndex(from.index);
      b.heights.forEach((height, row) => {
        for (let side = 0; side < SIDES; side++) {
          at.push((b.at[0] + side * (b.size[0] + PAD * 2) + PAD) / wide * 2 - 1, (b.at[1] + row * (b.size[1] + PAD * 2) + PAD) / high * 2 - 1, b.size[0] / wide * 2, b.size[1] / high * 2);
          look.push(side / SIDES * Math.PI * 2, height); bodyA.push(b.x, (b.low + b.high) / 2, b.z, b.radius); bodyB.push((b.high - b.low) / 2, 0);
        }
      });
      const each = (name: string, values: number[], n: number) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), n));
      each('tileAt', at, 4); each('tileLook', look, 2); each('bodyA', bodyA, 4); each('bodyB', bodyB, 2);
      g.instanceCount = look.length / 2;
      const mesh = new THREE.Mesh(g, views);
      mesh.frustumCulled = false; scene.add(mesh); made.push(g);
    }
    const work = new THREE.WebGLRenderTarget(wide * SUPER, high * SUPER, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const down = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { big: { value: work.texture }, step2: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `varying vec2 vAt; uniform sampler2D big; uniform vec2 step2;
        void main() { gl_FragColor = 0.25 * (texture2D(big, vAt + step2) + texture2D(big, vAt - step2) + texture2D(big, vAt + vec2(step2.x, -step2.y)) + texture2D(big, vAt + vec2(-step2.x, step2.y))); }`,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), down), flat = new THREE.Scene();
    sheet.frustumCulled = false; flat.add(sheet); made.push(work, down, sheet.geometry);

    const before = { target: renderer.getRenderTarget(), face: renderer.getActiveCubeFace(), mip: renderer.getActiveMipmapLevel(), auto: renderer.autoClear, shadows: renderer.shadowMap.autoUpdate, needs: renderer.shadowMap.needsUpdate, alpha: renderer.getClearAlpha(), info: renderer.info.autoReset };
    const clear = renderer.getClearColor(new THREE.Color());
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; renderer.info.autoReset = false; renderer.autoClear = true;
    for (const [value, to, k] of [[0, this.color, 1], [1, this.data, 2]] as const) {
      pass.value = value;
      // Empty texels: no colour and no coverage, or facing the eye in the open.
      renderer.setClearColor(value ? new THREE.Color().setRGB(0.5, 0.5, 0.6, THREE.LinearSRGBColorSpace) : 0x000000, value);
      renderer.setRenderTarget(work); renderer.render(scene, camera);
      const reach = SUPER * k / 4 / SUPER;
      (down.uniforms.step2!.value as THREE.Vector2).set(reach / wide, reach / high);
      renderer.setRenderTarget(to); renderer.render(flat, camera);
    }
    renderer.setClearColor(clear, before.alpha); renderer.autoClear = before.auto; renderer.info.autoReset = before.info;
    renderer.shadowMap.autoUpdate = before.shadows; renderer.shadowMap.needsUpdate = before.needs;
    renderer.setRenderTarget(before.target, before.face, before.mip);
    for (const m of made) m.dispose();
  }

  dispose() { this.color.dispose(); this.data.dispose(); for (const q of this.quads) q.dispose(); }
}
