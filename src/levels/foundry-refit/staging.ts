import { FREIGHT, loaderRoute, tunnel } from './layout';
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { TitanMotor } from '../../game/titan';
import { setLevelMeshShadows } from '../../render/lampshadows';
import { buildTitan, titanSkin } from '../../render/titan';
import { blockoutMaterial, checkerUV, type BlockoutSurface } from '../shared/blockout';
import { plateTexture } from '../shared/liftcar';
import { T } from '../../tuning';

const V = THREE.Vector3;
function part(
  g: Game,
  root: THREE.Object3D,
  geo: THREE.BufferGeometry,
  role: BlockoutSurface,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new THREE.Mesh(checkerUV(geo), g.mats[blockoutMaterial(role)]);
  mesh.position.set(x, y, z);
  root.add(mesh);
  return mesh;
}

// The window looks down the east aisle. Cross the sightline to the gate before turning north into the bay.
export function crossing(g: Game) {
  const root = new THREE.Group();
  const { paint, frame } = titanSkin();
  const eye = new THREE.MeshStandardMaterial({
    color: 0x050505,
    emissive: 0x9fd8ff,
    emissiveIntensity: 4,
    toneMapped: false,
  });
  const rig = buildTitan(root, { armor: paint, dark: frame, steel: frame, rubber: frame, eye });
  rig.lensMat.emissive.setHex(0x9fd8ff);
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) setLevelMeshShadows(o, false);
  });
  const path = new THREE.CatmullRomCurve3(loaderRoute.map(p => new V(...p)));
  const motor = new TitanMotor(root, rig);
  motor.ground = () => 0;
  motor.onStep = (pos) => {
    audio.play('titan_step', { pos });
    g.fx.addTrauma(Math.max(0, 0.15 - 0.003 * pos.distanceTo(g.player.pos)));
  };
  let t = -1;
  const gate = new V(-36, 4.4, -59);
  const at = gate.clone();
  return {
    begin() {
      t = 0;
      root.position.copy(path.getPointAt(0));
      const dir = path.getTangentAt(0);
      root.rotation.y = Math.atan2(-dir.x, -dir.z);
      motor.settle();
      g.scene.add(root);
    },
    shot: () => ({ eye: new V(-19, 3.6, -9.5), at }),
    tick(dt: number) {
      if (t < 0) return;
      t += dt;
      const u = Math.min(1, t / T.foundry.crossing);
      const pos = path.getPointAt(u);
      const velocity = pos.clone().sub(root.position).divideScalar(Math.max(dt, 0.0001));
      const dir = path.getTangentAt(u);
      root.rotation.y = Math.atan2(-dir.x, -dir.z);
      root.position.copy(pos);
      const glance = THREE.MathUtils.smoothstep(t, 0.4, 1.65) * (1 - THREE.MathUtils.smoothstep(t, 2.35, 3.65));
      motor.lookYaw = -1.03 * glance;
      motor.lookPitch = -0.22 * glance;
      motor.update(dt, velocity, -0.62 * glance);
      // It leads the eye across to the gate, then walks on into its bay while the view stays there.
      at.copy(gate).lerp(pos.clone().setY(4.4 + glance * 2.45), THREE.MathUtils.smoothstep(t, 0, 1.1) * (1 - THREE.MathUtils.smoothstep(t, 8.2, 10)));
    },
    end() {
      root.removeFromParent();
      t = -1;
      at.copy(gate);
    },
  };
}

export function inspection(g: Game) {
  const mount = new THREE.Group();
  mount.position.set(-64, -0.54, -117);
  g.scene.add(mount);
  // Open service cradle. The satellite lies along it: engine bell left, sensor nose right, one panel folded and one off.
  for (const x of [-1.35, 0.65]) {
    part(g, mount, new THREE.BoxGeometry(0.3, 1.25, 1.1), 'interactive', x, -0.55, 0);
    part(g, mount, new THREE.CylinderGeometry(0.86, 0.86, 0.23, 12), 'cover', x, 0, 0).rotation.z = Math.PI / 2;
  }
  part(g, mount, new THREE.BoxGeometry(2.5, 1.25, 1.25), 'cover', -0.4, 0.05, 0); // the foil-wrapped body
  part(g, mount, new THREE.CylinderGeometry(0.63, 0.25, 0.86, 12), 'drum', -2.06, 0.05, 0).rotation.z = Math.PI / 2;
  part(g, mount, new THREE.CylinderGeometry(0.4, 0.55, 0.5, 16), 'cover', 1.1, 0.05, 0).rotation.z = -Math.PI / 2;
  part(g, mount, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20), 'tank', 1.37, 0.05, 0).rotation.z = Math.PI / 2; // a flat sensor window
  for (let i = 0; i < 3; i++) part(g, mount, new THREE.BoxGeometry(1.5, 0.05, 1), 'blueCard', -0.4, 0.86 + i * 0.09, 0); // folded wing
  const wing = part(g, mount, new THREE.BoxGeometry(3.4, 1.15, 0.05), 'blueCard', -0.4, 0.55, -1.75); // the other, on its stand
  wing.rotation.x = -0.2;
  const dish = part(g, mount, new THREE.SphereGeometry(0.62, 20, 8, 0, Math.PI * 2, 0, 0.95), 'cover', 0.35, 1.72, 0.1);
  dish.rotation.x = Math.PI + 0.5;
  part(g, mount, new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), 'drum', 0.35, 1.25, 0);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 1.1),
    new THREE.MeshBasicMaterial({
      map: plateTexture([
        ['WEATHER SAT · UNIT 0412', 35, '#eefaff'],
        ['RETURNED FOR SERVICE', 29, '#ffbe45'],
      ]),
    }),
  );
  screen.position.set(-0.45, -1.48, 2.44);
  mount.add(screen);
  return heatScreen(g, mount);
}

/** What its sensor sees: a cold grey room, and the one warm thing in it. SPARK never shows. */
function heatScreen(g: Game, mount: THREE.Object3D) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!,
    map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bench = new THREE.Group();
  part(g, bench, new THREE.BoxGeometry(1.32, 0.92, 0.08), 'drum', 0, 0, -0.06);
  part(g, bench, new THREE.BoxGeometry(0.08, 1.7, 0.08), 'drum', 0, -1.2, -0.08);
  bench.add(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ map, toneMapped: false })));
  bench.position.set(1.15, 0.45, 2.35);
  bench.rotation.y = Math.atan2(-7.2, 4.2);
  mount.add(bench);
  // The Engineer in a suit, seen as heat: hottest at the visor, the chest and the hands.
  const person = new Path2D('M-9 -92 Q0 -104 9 -92 Q15 -78 8 -68 L24 -60 Q34 -34 38 -4 L29 0 L18 -32 L17 0 L20 66 L6 66 L0 14 L-6 66 L-20 66 L-17 0 L-18 -32 L-29 0 L-38 -4 Q-34 -34 -24 -60 L-8 -68 Q-15 -78 -9 -92 Z');
  const at = new V(),
    p = new V();
  let due = 0,
    time = 0;
  const draw = () => {
    const room = ctx.createLinearGradient(0, 0, 0, 256);
    room.addColorStop(0, '#0b0f14');
    room.addColorStop(0.62, '#1a2129');
    room.addColorStop(1, '#0e1319');
    ctx.fillStyle = room;
    ctx.fillRect(0, 0, 384, 256);
    ctx.strokeStyle = '#2a343e';
    ctx.lineWidth = 7;
    for (const x of [-20, 62, 322, 404]) ctx.strokeRect(x, 26, 1, 142); // the bay's frames, all one cold grey
    ctx.strokeRect(-9, 168, 402, 1);
    bench.getWorldPosition(at);
    p.copy(g.player.pos).sub(at);
    const away = Math.max(1.6, Math.hypot(p.x, p.z));
    const side = Math.atan2(p.x, p.z) - bench.rotation.y;
    const x = 192 + 190 * Math.sin(side),
      size = Math.min(2.1, 5.6 / away);
    ctx.save();
    ctx.translate(x, 150);
    ctx.scale(size, size);
    ctx.shadowColor = '#ff5a1e';
    ctx.shadowBlur = 26 + 4 * Math.sin(time * 2.4); // breathing
    const heat = ctx.createRadialGradient(0, -44, 4, 0, -30, 96);
    heat.addColorStop(0, '#fffbe0');
    heat.addColorStop(0.3, '#ffd05a');
    heat.addColorStop(0.62, '#ff6a24');
    heat.addColorStop(1, '#8a1e3c');
    ctx.fillStyle = heat;
    ctx.fill(person);
    ctx.restore();
    ctx.strokeStyle = '#f4f7f8';
    ctx.lineWidth = 1.5;
    const w = 46 * size,
      h = 92 * size;
    ctx.strokeRect(x - w, 150 - 1.1 * h, 2 * w, 1.85 * h);
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    for (let y = (time * 30) % 4; y < 256; y += 4) ctx.fillRect(0, y, 384, 1.4);
    map.needsUpdate = true;
  };
  return (dt: number) => {
    time += dt;
    if ((due -= dt) > 0) return;
    due = 0.08;
    draw();
  };
}

export function freight(g: Game) {
  const deck = part(g, g.scene, new THREE.CylinderGeometry(5.6, 5.6, 0.5, 32), 'stair', -31.5, -0.16, -70.5);
  // The control pedestal and its button ride with the deck. The script holds you still through the ride, so the pedestal's body stays below.
  const [x, y, z] = FREIGHT.pedestal, at = new THREE.Vector3(x, y + 0.55, z);
  part(g, deck, new THREE.BoxGeometry(0.56, 1.1, 0.38), 'interactive', x + 31.5, at.y + 0.16, z + 70.5);
  g.physics.addStaticBox(at, new THREE.Vector3(0.28, 0.55, 0.19), new THREE.Quaternion());
  g.handGear.carry(FREIGHT.signal, deck);
  const weight = new THREE.Group();
  g.scene.add(weight);
  for (let i = 0; i < 6; i++)
    part(g, weight, new THREE.BoxGeometry(7, 0.62, 1.5), i % 2 ? 'drum' : 'cover', 0, i * 0.69, 0);
  weight.position.set(-31.5, 19, -78);
  return (height: number) => {
    deck.position.y = height - 0.16;
    weight.position.y = 19 - height;
  };
}

// Project a single soft silhouette onto the last three panels of the rising passage.
// Match the ribbon's actual triangles, including the skewed chord at the mouth.
export function warning(g: Game) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'blur(9px)';
  ctx.fillStyle = '#030710';
  ctx.fill(
    new Path2D(
      'M205 70 L220 42 H292 L307 70 V120 L415 158 L441 305 L425 321 L460 431 L408 475 L371 393 L355 284 L333 338 L346 434 L381 526 L372 685 L400 742 H289 L276 548 L256 465 L232 531 L214 716 H108 L141 653 L128 522 L174 422 L180 338 L154 273 L133 399 L86 493 L44 434 L81 312 L67 292 L100 152 L205 120 Z',
    ),
  );
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const end = tunnel.slice(-4);
  end.forEach(({ left, right, y }, i) => {
    for (const [x, z] of [left, right]) vertices.push(x, y + 0.024, z);
    const v = 1 - i / (end.length - 1);
    uv.push(0, v, 1, v);
    const n = 2 * i;
    if (i) indices.push(n - 2, n, n + 1, n - 2, n + 1, n - 1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const cast = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  g.scene.add(cast);
  cast.visible = false;
  return (show: boolean) => {
    cast.visible = show;
  };
}
