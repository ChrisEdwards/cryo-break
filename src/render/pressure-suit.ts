import * as THREE from 'three';
import { at, cyl, Kit, lathe, sphere, torus } from './models';

const tau = 2 * Math.PI;

// Rings run up local Y. Each section has its own centre and bend angle so the
// cloth flows continuously over the finger joints, even in a closed fist.
function loft(rows: number, cols = 20, weave = 1) {
  const g = new THREE.BufferGeometry();
  const vertices = new THREE.Float32BufferAttribute(new Float32Array((cols + 1) * rows * 3), 3);
  const uv: number[] = [], indices: number[] = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) {
    uv.push(j / cols, i / (rows - 1) * weave);
    const k = i * (cols + 1) + j, b = k + cols + 1;
    if (i < rows - 1 && j < cols) indices.push(k, k + 1, b, b, k + 1, b + 1);
  }
  g.setAttribute('position', vertices);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  function ring(i: number, y: number, z: number, width: number, depth: number, bend = 0,
    fold?: (angle: number) => number) {
    for (let j = 0; j <= cols; j++) {
      const a = tau * (j / cols - 0.5), r = 1 + (fold?.(a) ?? 0);
      const h = Math.cos(a) * depth * r;
      vertices.setXYZ(i * (cols + 1) + j, Math.sin(a) * width * r,
        y + h * Math.sin(bend), z + h * Math.cos(bend));
    }
  }
  function finish() {
    vertices.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }
  return { g, ring, finish };
}

function textile(label = false) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x333439, roughness: 0.86 });
  if (typeof document === 'undefined') return mat;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = label ? 128 : 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#303136'; ctx.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y += 4) for (let x = 0; x < c.width; x += 4) {
    ctx.fillStyle = (x + y) % 8 ? '#18191c' : '#47494c';
    ctx.fillRect(x, y, 3, 3);
  }
  if (label) {
    ctx.font = 'bold 84px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5214'; ctx.fillText('2-07', 512, 96);
  }
  mat.color.set(0xffffff);
  mat.map = new THREE.CanvasTexture(c);
  mat.map.colorSpace = THREE.SRGBColorSpace;
  mat.map.anisotropy = 4;
  mat.map.wrapT = THREE.RepeatWrapping;
  mat.bumpMap = mat.map; mat.bumpScale = 0.00012;
  return mat;
}

export function suitMaterials() {
  return {
    cloth: textile(), cuff: textile(true),
    seal: new THREE.MeshStandardMaterial({ color: 0x606573, metalness: 0.82, roughness: 0.34 }),
    grip: new THREE.MeshStandardMaterial({ color: 0x17191e, roughness: 0.58 }),
    piping: new THREE.MeshStandardMaterial({ color: 0xff4710, emissive: 0x621000 }),
    ice: new THREE.MeshStandardMaterial({ color: 0x56dcff, emissive: 0x097398 }),
  };
}

type Fabric = ReturnType<typeof suitMaterials>;

function digit(parent: THREE.Group, m: Fabric, length: number, radius: number) {
  const skin = loft(25, 16);
  const mesh = new THREE.Mesh(skin.g, m.cloth);
  parent.add(mesh);
  function flex(base: number, middle: number, tip: number) {
    let y = 0, z = 0;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const bend = base + middle * THREE.MathUtils.smoothstep(t, 0.29, 0.57)
        + tip * THREE.MathUtils.smoothstep(t, 0.63, 0.85);
      if (i) { y += length / 24 * Math.cos(bend); z -= length / 24 * Math.sin(bend); }
      const end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.85) / 0.15), 2)));
      const r = radius * (1 - 0.19 * t + 0.055 * Math.cos((t - 0.42) * 18)) * end;
      skin.ring(i, y, z, r, r * 1.06, bend);
    }
    skin.finish();
  }
  return { mesh, flex };
}

function sleeve(m: Fabric, upper: boolean) {
  const group = new THREE.Group(), fabric = loft(97, 36, 2);
  for (let i = 0; i <= 96; i++) {
    const t = i / 96, r = upper ? 0.067 + 0.021 * t : 0.042 + 0.019 * Math.sin((1 - t) * 2);
    fabric.ring(i, (t - 1) * 0.30, 0, r, r * 0.94, 0, a => {
      const phase = 70 * t + 3.6 * Math.sin(a + 10 * t) + 1.7 * Math.sin(3 * a - 8 * t);
      const compression = 0.66 + 0.23 * Math.sin(2 * a + t * 14) + 0.1 * Math.sin(31 * t);
      return compression * (0.065 * Math.sin(phase) + 0.025 * Math.sin(2 * phase)) + 0.016 * Math.cos(6 * a);
    });
  }
  group.add(new THREE.Mesh(fabric.finish(), m.cloth));
  const k = new Kit();
  k.add(m.cloth, at(sphere(1, 28, 16), 0, -0.3, 0, 0, 0, 0, [0.068, 0.067, 0.065]));
  if (!upper) {
    // Rounded inset guard follows the taper of the outside of the sleeve.
    const plate = loft(25, 32);
    for (let i = 0; i <= 24; i++) {
      const t = i / 12 - 1, cap = Math.sqrt(1 - Math.max(0, (Math.abs(t) - 0.75) * 4) ** 2);
      plate.ring(i, -0.134 + 0.058 * t, 0.055 - 0.005 * t, 0.025 * cap, 0.01 * cap);
    }
    k.add(m.grip, plate.finish());
    k.add(m.piping, at(sphere(1), 0, -0.134, 0.065, -0.086, 0, 0, [0.002, 0.031, 0.0016]));
    for (const y of [-0.176, -0.092]) {
      const z = 0.065 - (y + 0.134) * 0.086;
      k.add(m.seal, at(cyl(0.0048, 0.002, 12), 0, y, z, Math.PI / 2));
      k.add(m.grip, at(cyl(0.0026, 0.002, 6), 0, y, z + 0.0006, Math.PI / 2));
    }
  }
  k.into(group);
  return group;
}

export function pressureArm(side: number, m: Fabric) {
  const hand = new THREE.Group(), forearm = sleeve(m, false), upper = sleeve(m, true);
  const palm = loft(25, 64);
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const round = Math.sqrt(1 - Math.max(0, (i - 19) / 5) ** 2);
    palm.ring(i, -0.018 + 0.104 * t, 0, (0.034 + 0.016 * Math.sin(1.9 * t)) * round,
      (0.027 - 0.008 * t) * round, 0, a => {
        // Four metacarpal ridges fade into the cuff.
        const ridge = Math.cos(4 * Math.PI * Math.sin(a));
        return -0.075 * ridge * t * Math.max(0, Math.cos(a));
      });
  }
  hand.add(new THREE.Mesh(palm.finish(), m.cloth));
  const k = new Kit();
  k.add(m.cloth, at(sphere(1), -side * 0.031, 0.037, -0.012, 0, 0, side * 0.28, [0.025, 0.041, 0.022]));
  k.add(m.grip, at(sphere(1), 0, 0.064, -0.016, 0, 0, 0, [0.045, 0.025, 0.009]));
  k.add(m.seal, lathe([[0, -0.042], [0.046, -0.042], [0.048, -0.04], [0.048, -0.028],
    [0.046, -0.026], [0, -0.026]], 48));
  k.add(m.ice, at(torus(0.047, 0.0009, 6, 48), 0, -0.027, 0, Math.PI / 2));
  k.add(m.piping, at(torus(0.044, 0.002, 8, 48), 0, 0.006, 0, Math.PI / 2));
  k.add(m.cloth, at(sphere(1), 0, 0, 0, 0, 0, 0, [0.044, 0.022, 0.044]));
  k.into(hand);
  const band = loft(5, 48);
  for (let i = 0; i <= 4; i++) band.ring(i, -0.027 + i * 0.0085, 0, 0.046 - i * 0.0004, 0.046 - i * 0.0004);
  hand.add(new THREE.Mesh(band.finish(), m.cuff));

  const fingers = [0.091, 0.099, 0.093, 0.076].map((len, i) => {
    const finger = digit(hand, m, len, i === 3 ? 0.011 : 0.0126);
    finger.mesh.position.set(side * (i - 1.5) * 0.023, [0.067, 0.071, 0.067, 0.061][i], 0);
    return finger;
  });
  const thumb = digit(hand, m, 0.085, 0.016);
  thumb.mesh.position.set(-side * 0.039, 0.028, -0.012);
  let lastCurl = -1, lastRadius = -1;
  function curl(amount: number, radius: number) {
    // A planted grip only moves as a whole. Leave its buffers on the GPU.
    if (Math.abs(lastCurl - amount) < 0.001 && lastRadius === radius) return;
    lastCurl = amount; lastRadius = radius;
    const tight = THREE.MathUtils.clamp((0.051 - radius) / 0.03, 0, 1);
    fingers.forEach((f, i) => {
      f.mesh.rotation.z = -side * (i - 1.5) * (0.12 - 0.105 * amount);
      f.flex(0.12 + amount * (0.34 + 0.21 * tight + i * 0.026),
        0.16 + amount * (0.64 + 0.55 * tight), 0.09 + amount * (0.48 + 0.34 * tight));
    });
    thumb.mesh.rotation.set(0, -side * amount * 0.18, side * (0.82 - amount * 0.57), 'ZXY');
    thumb.flex(0.35 + amount * 1.04, 0.25 + 0.37 * amount, 0.32 * amount);
  }
  for (const root of [hand, forearm, upper]) root.traverse(o => { o.frustumCulled = false; });
  return { hand, forearm, upper, side, curl };
}
