// The player's own arms: a black pressure suit with red lettering. Joint angles come from `grip.ts`; this draws them.
import * as THREE from 'three';
import { at, cyl, Kit, lathe, sphere, torus } from './models';
import { HAND, type Fingers } from './grip';

const tau = 2 * Math.PI, { clamp, lerp, smoothstep } = THREE.MathUtils;

// Rings run up local Y. Each section has its own centre and bend angle so the
// cloth flows continuously over the finger joints, even in a closed fist.
function loft(rows: number, cols = 20) {
  const g = new THREE.BufferGeometry();
  const vertices = new THREE.Float32BufferAttribute(new Float32Array((cols + 1) * rows * 3), 3);
  const uv = new Float32Array((cols + 1) * rows * 2), indices: number[] = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) {
    const k = i * (cols + 1) + j, b = k + cols + 1;
    uv[2 * k] = j / cols; uv[2 * k + 1] = i / (rows - 1);
    if (i < rows - 1 && j < cols) indices.push(k, k + 1, b, b, k + 1, b + 1);
  }
  g.setAttribute('position', vertices);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(indices);
  /** `shape` scales the ring by angle: 0 is the back (+Z), ±π the palm side. `v` places it on the texture. */
  function ring(i: number, x: number, y: number, z: number, width: number, depth: number, bend = 0, shape?: (angle: number) => number, v?: number) {
    for (let j = 0; j <= cols; j++) {
      const a = tau * (j / cols - 0.5), r = shape?.(a) ?? 1, k = i * (cols + 1) + j;
      const h = Math.cos(a) * depth * r;
      vertices.setXYZ(k, x + Math.sin(a) * width * r, y + h * Math.sin(bend), z + h * Math.cos(bend));
      if (v !== undefined) uv[2 * k + 1] = v;
    }
  }
  function finish() {
    vertices.needsUpdate = true;
    g.computeVertexNormals();
    // The seam up the palm side is two columns of the same points: give both the same light.
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    for (let i = 0; i < rows; i++) {
      const p = i * (cols + 1), q = p + cols, x = n.getX(p) + n.getX(q), y = n.getY(p) + n.getY(q), z = n.getZ(p) + n.getZ(q), l = Math.hypot(x, y, z) || 1;
      n.setXYZ(p, x / l, y / l, z / l); n.setXYZ(q, x / l, y / l, z / l);
    }
    return g;
  }
  return { g, ring, finish };
}

// ---- What it is made of. A lamp at arm's length is bright enough to turn 4% grey into a brown sleeve and red ink into pink once
// the picture is tone mapped, so everything here returns very little: the cloth about 1.5% in all, sheen included. An ordinary
// matt surface has 4% of sheen alone. The rubber is as dark but glossier, and its highlights carry the shape in the dark.
// The ink is a deep red (13%), with a little light of its own to stay red under a blue lamp and in no light at all.
// Black is a little blue, sheen too: most lamps in the station are warm, and a neutral black under them is dark brown.
const BLACK = '#0d0e11', RUBBER = '#0b0c0f', SHEEN = 0xcbdaff, RED = '#650000', GLOW = 0x4c0000;

/** Three pictures of the same surface, painted together: colour, roughness (0 mirror, 255 matt) and height. */
function surface(w: number, h: number, draw: (paint: (colour: string, rough: number, height: number, shape: (c: CanvasRenderingContext2D) => void) => void) => void) {
  const make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d')!; };
  const colour = make(), rough = make(), height = make(), grey = (v: number) => `rgb(${v},${v},${v})`;
  draw((c, r, z, shape) => { for (const [ctx, style] of [[colour, c], [rough, grey(r)], [height, grey(z)]] as const) { ctx.fillStyle = ctx.strokeStyle = style; shape(ctx); } });
  const texture = (ctx: CanvasRenderingContext2D) => {
    const t = new THREE.CanvasTexture(ctx.canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return t;
  };
  const map = texture(colour); map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap: texture(rough), bumpMap: texture(height) };
}

type Paint = Parameters<Parameters<typeof surface>[2]>[0];
/** Ripstop: a plain black weave with a raised thread every few millimetres. All of it is in the height, none in the colour. */
function weave(paint: Paint, w: number, h: number, pitch: number) {
  paint(BLACK, 214, 120, (c) => c.fillRect(0, 0, w, h));
  paint('#0f1116', 206, 138, (c) => { for (let x = 0; x < w; x += pitch) c.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += pitch) c.fillRect(0, y, w, 2); });
}
const block = (x: number, y: number, w: number, h: number, r: number) => (c: CanvasRenderingContext2D) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

/** Across: the palm side at both edges, the back in the middle. Up: from the knuckle (0) to the tip (1), joints at `JOINT_V`. */
const JOINT_V = [0, 0.42, 0.72, 1];
const digitSkin = () => surface(256, 512, (paint) => {
  const W = 256, H = 512, y = (v: number) => H * (1 - v);
  weave(paint, W, H, 16);
  // Rubber palm side in pads, with ribs that bite, wrapping up over the tip.
  for (const [v0, v1] of [[0.06, 0.36], [0.48, 0.67], [0.77, 1]] as const) for (const x of [-46, W - 46]) {
    paint(RUBBER, 116, 178, block(x, y(v1), 92, y(v0) - y(v1), 14));
    paint('#090b0e', 150, 120, (c) => { for (let q = y(v1) + 10; q < y(v0) - 6; q += 11) c.fillRect(x + 6, q, 80, 3.5); });
  }
  // A guard over the back of the first two bones and the nail, and pleats over the joints between them.
  for (const [v0, v1, w] of [[0.1, 0.34, 86], [0.5, 0.66, 76], [0.79, 0.93, 62]] as const) {
    paint('#090a0d', 170, 96, block((W - w) / 2 - 5, y(v1) - 5, w + 10, y(v0) - y(v1) + 10, 20));
    paint(RUBBER, 92, 214, block((W - w) / 2, y(v1), w, y(v0) - y(v1), 16));
  }
  for (const v of [0.42, 0.72]) paint('#0b0d10', 200, 70, (c) => { for (const k of [-2, -1, 0, 1, 2]) c.fillRect(66, y(v) + k * 9, 124, 3.5); });
  // Side seams.
  for (const x of [58, W - 58]) { paint('#090b0e', 220, 70, (c) => c.fillRect(x, 0, 2.5, H)); paint('#14161b', 200, 150, (c) => { for (let q = 4; q < H; q += 11) c.fillRect(x + 4, q, 2, 6); }); }
});

const sleeveSkin = () => surface(512, 512, (paint) => {
  const S = 512;
  weave(paint, S, S, 14);
  for (const x of [112, 400]) {
    paint('#0b0d10', 190, 90, (c) => c.fillRect(x, 0, 12, S));
    paint('#15171c', 200, 150, (c) => { for (let q = 3; q < S; q += 10) { c.fillRect(x - 4, q, 2, 6); c.fillRect(x + 14, q, 2, 6); } });
  }
});

const TAG_W = 2048, TAG_H = 128;
const tagSkin = () => {
  const words = (c: CanvasRenderingContext2D) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * TAG_W / 4;
      c.font = '800 92px "DIN Condensed", "Arial Narrow", sans-serif'; c.fillText('2-07', x, 68);
    }
  };
  const skin = surface(TAG_W, TAG_H, (paint) => {
    weave(paint, TAG_W, TAG_H, 16);
    paint(RUBBER, 170, 170, (c) => c.fillRect(0, 10, TAG_W, TAG_H - 20));
    paint(RED, 190, 205, words);
  });
  const glow = document.createElement('canvas'); glow.width = TAG_W; glow.height = TAG_H;
  const c = glow.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, TAG_W, TAG_H); c.fillStyle = '#ff0000'; words(c);
  const emissiveMap = new THREE.CanvasTexture(glow); emissiveMap.wrapS = THREE.RepeatWrapping; emissiveMap.anisotropy = 8; emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { ...skin, emissiveMap };
};

export function suitMaterials() {
  const drawn = typeof document !== 'undefined';
  const cloth = (skin?: () => ReturnType<typeof surface>, more: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial(
    { ...(drawn && skin ? { ...skin(), color: 0xffffff, roughness: 1, bumpScale: 0.6 } : { color: BLACK, roughness: 0.84 }), specularIntensity: 0.3, specularColor: SHEEN, ...more });
  return {
    digit: cloth(digitSkin, { specularIntensity: 0.4 }), sleeve: cloth(sleeveSkin, { roughness: 0.8, specularIntensity: 0.13 }), cloth: cloth(),
    tag: cloth(tagSkin, { emissive: GLOW }),
    rubber: new THREE.MeshPhysicalMaterial({ color: RUBBER, roughness: 0.38, specularIntensity: 0.6, specularColor: SHEEN }),
    seal: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, metalness: 0.9, roughness: 0.36 }),
    piping: cloth(undefined, { color: RED, roughness: 0.7, emissive: GLOW, emissiveIntensity: 0.6 }),
  };
}

type Fabric = ReturnType<typeof suitMaterials>;

const ROWS = 52, COLS = 24, ROOT = 0.012;
/** One finger or thumb. `shapeTo` bends it: the bones turn at their joints, the glove rounds the corner. */
function digit(parent: THREE.Group, m: Fabric, bones: readonly number[], r: readonly number[]) {
  const skin = loft(ROWS, COLS), mesh = new THREE.Mesh(skin.g, m.digit), total = bones[0]! + bones[1]! + bones[2]!;
  const joint = [0, bones[0]!, bones[0]! + bones[1]!, total];
  parent.add(mesh);
  function shapeTo(bends: readonly number[]) {
    // Half the length of glove that takes up each bend.
    const soft = r.map((q) => q * 0.85);
    const angle = (s: number) => bends[0]! * smoothstep(s, -ROOT, soft[0]!) + bends[1]! * smoothstep(s, joint[1]! - soft[1]!, joint[1]! + soft[1]!) + bends[2]! * smoothstep(s, joint[2]! - soft[2]!, joint[2]! + soft[2]!);
    const step = (total + ROOT) / (ROWS - 1);
    // walk back from the joint to where the digit leaves the hand, so the joint itself never moves
    let y = 0, z = 0;
    for (let s = -step / 2; s > -ROOT; s -= step) { const a = angle(s); y -= step * Math.cos(a); z += step * Math.sin(a); }
    for (let i = 0; i < ROWS; i++) {
      const s = -ROOT + i * step, b = angle(s);
      if (i) { const mid = angle(s - step / 2); y += step * Math.cos(mid); z -= step * Math.sin(mid); }
      const k = s < joint[1]! ? 0 : s < joint[2]! ? 1 : 2, t = clamp((s - joint[k]!) / bones[k]!, 0, 1);
      const cap = Math.sqrt(Math.max(0, 1 - clamp((s - total + 0.0105) / 0.0105, 0, 1) ** 2));
      // full over each bone, drawn in at the joints
      const w = lerp(r[k]!, r[k + 1]!, t) * (s < 0 ? 1 : 1 + 0.03 * Math.sin(t * Math.PI)) * cap;
      const guard = smoothstep(t, 0.16, 0.26) * (1 - smoothstep(t, k === 2 ? 0.66 : 0.78, k === 2 ? 0.8 : 0.88)) * (s < 0 ? 0 : 1);
      const knuckle = (k > 0 || t > 0.5 ? 1 : 0) * Math.max(0, 1 - Math.abs(t < 0.5 ? t : 1 - t) * 7) * (k === 2 && t > 0.5 ? 0 : 1);
      skin.ring(i, 0, y, z, w, w * 1.02, b, (a) => {
        const back = Math.abs(a);
        return 1 + 0.085 * guard * (1 - smoothstep(back, 0.86, 1.08)) + 0.05 * knuckle * Math.max(0, Math.cos(a)) - 0.05 * smoothstep(back, 2.2, 2.9);
      }, lerp(JOINT_V[k]!, JOINT_V[k + 1]!, t));
    }
    skin.finish();
  }
  return { mesh, shapeTo };
}

/** Folds of a stiff cloth: a few long creases that lean, bunch where the arm bends, and die away between. */
function creases(t: number, a: number, bunch: number) {
  const lean = 0.55 * Math.sin(a + 1.3) + 0.35 * Math.sin(2 * a - 0.6);
  const fold = (n: number, k: number) => { const q = Math.sin(n * t + k * lean * 3 + 1.7 * Math.sin(5 * t + a)); return (q > 0 ? q * q : -0.3 * q * q); };
  return bunch * (0.105 * fold(34, 1) + 0.05 * fold(57, -0.8)) * (0.65 + 0.35 * Math.sin(a * 2 + 9 * t)) + 0.022 * Math.cos(3 * a + 4 * t);
}

const bump = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2));
/** How far round from `at` an angle is, 0 to π. */
const round = (a: number, at: number) => Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at)));
/** A strong man's forearm in a tight sleeve, from the elbow (0) to the wrist (1): half its width. Narrow at the wrist, it swells
 *  early, so that the taper shows in the hand's length of arm the player sees. */
const forearm = (t: number) => lerp(0.0395, 0.0615, 1 - smoothstep(t, 0.2, 0.97)) + 0.0075 * bump(t, 0.42, 0.24);
/** The upper arm, from the shoulder (0) to the elbow (1). */
const upperArm = (t: number) => lerp(0.092, 0.0625, smoothstep(t, 0, 0.98)) + 0.011 * bump(t, 0.52, 0.2);
/** Where muscle stands out of the round. `thumb` is the angle the thumb side faces; the back of the hand is 0. */
function muscle(t: number, a: number, thumb: number, upper: boolean) {
  if (upper) return 0.09 * bump(t, 0.54, 0.2) * bump(round(a, Math.PI), 0, 0.85) + 0.075 * bump(t, 0.42, 0.24) * bump(round(a, 0), 0, 0.8) - 0.035 * bump(t, 0.5, 0.25) * bump(round(a, thumb), 0, 0.35);
  // the long muscle over the thumb side, the flexors under the other, and the furrow between the first and the back of the arm
  return 0.085 * bump(t, 0.36, 0.22) * bump(round(a, thumb * 0.95), 0, 0.5) + 0.055 * bump(t, 0.42, 0.2) * bump(round(a, -thumb * 1.3), 0, 0.6)
    - 0.075 * bump(t, 0.45, 0.27) * (bump(round(a, thumb * 0.4), 0, 0.2) + 0.8 * bump(round(a, thumb * 1.55), 0, 0.22) + 0.7 * bump(round(a, -thumb * 0.62), 0, 0.2));
}

function sleeve(m: Fabric, upper: boolean, side: number) {
  const group = new THREE.Group(), fabric = loft(97, 48), thumb = -side * Math.PI / 2;
  for (let i = 0; i <= 96; i++) {
    const t = i / 96, r = upper ? upperArm(t) : forearm(t), elbow = upper ? t : 1 - t;
    // Taut over the muscle; the folds gather in the crook of the elbow and behind the cuff.
    const folds = 0.2 + 1.05 * elbow ** 5 + (upper ? 0.3 * (1 - t) ** 3 : 0.75 * smoothstep(t, 0.72, 0.88) - 0.85 * smoothstep(t, 0.9, 0.98));
    fabric.ring(i, 0, (t - 1) * 0.30, 0, r, r * 0.94, 0, (a) => 1 + creases(t + (upper ? 0.37 : 0), a, folds) + muscle(t, a, thumb, upper), t * 1.6);
  }
  group.add(new THREE.Mesh(fabric.finish(), m.sleeve));
  const k = new Kit();
  k.add(m.cloth, at(sphere(1, 28, 16), 0, -0.3, 0, 0, 0, 0, [0.0655, 0.066, 0.0625]));
  if (!upper) {
    // The wrist's ball, so that a bent wrist opens no gap under the cuff.
    k.add(m.cloth, at(sphere(0.0397, 32, 20), 0, 0, 0));
    // Rounded inset guard follows the taper of the outside of the sleeve.
    const onBack = (y: number) => forearm(1 + y / 0.3) * 0.94 + 0.001, slope = Math.atan((onBack(-0.18) - onBack(-0.088)) / 0.092);
    const plate = loft(25, 32);
    for (let i = 0; i <= 24; i++) {
      const t = i / 12 - 1, cap = Math.sqrt(1 - Math.max(0, (Math.abs(t) - 0.75) * 4) ** 2);
      plate.ring(i, 0, -0.134 + 0.062 * t, onBack(-0.134 + 0.062 * t), 0.03 * cap, 0.0105 * cap);
    }
    k.add(m.rubber, plate.finish());
    k.add(m.piping, at(sphere(1), 0, -0.134, onBack(-0.134) + 0.0103, -slope, 0, 0, [0.0022, 0.03, 0.0012]));
    for (const y of [-0.180, -0.088]) {
      const z = onBack(y) + 0.0101;
      k.add(m.seal, at(cyl(0.0048, 0.002, 12), 0, y, z, Math.PI / 2));
      k.add(m.rubber, at(cyl(0.0026, 0.002, 6), 0, y, z + 0.0006, Math.PI / 2));
    }
  }
  k.into(group);
  return group;
}

export function pressureArm(side: number, m: Fabric) {
  const hand = new THREE.Group(), lower = sleeve(m, false, side), upper = sleeve(m, true, side);
  // The palm: deep at the heel, broad and shallow at the knuckles, rounding off where the fingers leave it.
  const palm = loft(31, 64);
  for (let i = 0; i <= 30; i++) {
    const t = i / 30, y = lerp(-0.020, 0.0765, t), end = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.86) / 0.14) ** 2));
    const width = lerp(0.034, 0.0455, smoothstep(t, 0, 0.62)) * lerp(0.86, 1, end), depth = lerp(0.027, 0.0165, smoothstep(t, 0.05, 0.85)) * lerp(0.55, 1, end);
    palm.ring(i, 0, y, -0.002 * t, width, depth, 0, (a) => {
      // Tendons fan out to the knuckles across the back.
      const ridge = Math.cos(4.1 * Math.PI * Math.sin(a) * 0.5 * 1.95);
      return 1 - 0.06 * ridge * t * t * Math.max(0, Math.cos(a));
    });
  }
  hand.add(new THREE.Mesh(palm.finish(), m.cloth));
  const k = new Kit();
  // Heel and thumb muscle, then the rubber they grip with.
  k.add(m.cloth, at(sphere(1, 24, 16), -side * 0.022, 0.022, -0.0085, 0, 0, side * 0.42, [0.0185, 0.032, 0.0185]));
  k.add(m.cloth, at(sphere(1, 24, 16), side * 0.024, 0.024, -0.008, 0, 0, -side * 0.1, [0.0175, 0.036, 0.016]));
  k.add(m.rubber, at(sphere(1, 24, 12), 0, 0.053, -0.0105, 0, 0, 0, [0.043, 0.017, 0.0115]));
  // A guard across the back of the hand and a cap over each knuckle.
  const plate = loft(17, 32);
  for (let i = 0; i <= 16; i++) {
    const t = i / 8 - 1, cap = Math.sqrt(1 - Math.max(0, (Math.abs(t) - 0.6) * 2.5) ** 2);
    plate.ring(i, side * 0.001, 0.033 + 0.020 * t, 0.0155 - 0.0028 * t, (0.0235 + 0.0045 * t) * cap, 0.0062 * cap);
  }
  k.add(m.rubber, plate.finish());
  k.add(m.piping, at(sphere(1), side * 0.001, 0.033, 0.0216, -0.14, 0, 0, [0.0016, 0.012, 0.0008]));
  for (const f of HAND.fingers) k.add(m.rubber, at(sphere(1, 18, 12), side * f.x, f.y - 0.0015, 0.0068, -0.2, 0, 0, [0.0098, 0.0125, 0.0082]));
  k.add(m.seal, lathe([[0, -0.042], [0.0445, -0.042], [0.0462, -0.04], [0.0462, -0.030], [0.0445, -0.028], [0, -0.028]], 48));
  k.add(m.piping, at(torus(0.0436, 0.0012, 8, 48), 0, -0.0045, 0, Math.PI / 2));
  k.add(m.cloth, at(sphere(1, 32, 16), 0, -0.004, 0, 0, 0, 0, [0.0425, 0.018, 0.0425]));
  k.into(hand);
  const band = loft(5, 48);
  for (let i = 0; i <= 4; i++) band.ring(i, 0, -0.029 + i * 0.006, 0, 0.0446 - i * 0.0003, 0.0446 - i * 0.0003);
  hand.add(new THREE.Mesh(band.finish(), m.tag));

  const fingers = HAND.fingers.map(({ x, y, bones, r }) => {
    const finger = digit(hand, m, bones, r);
    finger.mesh.position.set(side * x, y, 0);
    return finger;
  });
  const thumb = digit(hand, m, HAND.thumb.bones, HAND.thumb.r);
  thumb.mesh.position.set(side * HAND.thumb.x, HAND.thumb.y, HAND.thumb.z);
  let shown = '';
  /** Bend the fingers and thumb. A planted grip only moves as a whole, so its buffers stay on the GPU. */
  function shapeTo(pose: Fingers) {
    const key = [...pose.fingers.flatMap((f) => [f.splay, ...f.bends]), pose.thumb.sweep, ...pose.thumb.bends].map((v) => v.toFixed(3)).join();
    if (key === shown) return;
    shown = key;
    fingers.forEach((f, i) => { f.mesh.rotation.z = side * pose.fingers[i]!.splay; f.shapeTo(pose.fingers[i]!.bends); });
    // The thumb bends the other way: it starts straight out of the palm and comes round toward the fingers.
    const { sweep, bends } = pose.thumb, out = new THREE.Vector3(-side * Math.sin(sweep), 0, -Math.cos(sweep)), up = new THREE.Vector3(0, -1, 0);
    thumb.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(out, up), out, up));
    thumb.shapeTo(bends);
  }
  for (const root of [hand, lower, upper]) root.traverse((o) => { o.frustumCulled = false; });
  return { hand, forearm: lower, upper, side, shapeTo };
}
