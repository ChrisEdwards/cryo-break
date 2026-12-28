import { FREIGHT, loaderRoute, tunnel } from './layout';
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { TitanMotor } from '../../game/titan';
import { setLevelMeshShadows } from '../../render/lampshadows';
import { buildTitan, titanSkin } from '../../render/titan';
import { blockoutMaterial, checkerUV, type BlockoutSurface } from '../shared/blockout';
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
  workOrder(g, mount);
}

/** The repair's own paperwork: a clipboard on the cradle, a red tag on the open panel, and the same order on a scuffed terminal. */
function workOrder(g: Game, mount: THREE.Object3D) {
  const sheet = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  const form = (c: CanvasRenderingContext2D, w: number, h: number, paper: string, ink: string) => {
    c.fillStyle = paper;
    c.fillRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = ink;
    c.fillRect(w * 0.06, h * 0.05, w * 0.88, h * 0.1);
    c.fillStyle = paper;
    c.font = `600 ${h * 0.055}px Arial, sans-serif`;
    c.fillText('WORK ORDER 0412', w * 0.09, h * 0.12);
    c.fillStyle = ink;
    c.font = `${h * 0.042}px Arial, sans-serif`;
    c.fillText('Weather satellite. Returned for service.', w * 0.06, h * 0.21);
    // The satellite in outline: body, dish, one wing fitted and one off.
    c.lineWidth = h * 0.005;
    c.save();
    c.translate(w * 0.5, h * 0.35);
    c.scale(h / 256, h / 256);
    c.strokeRect(-22, -12, 44, 24);
    c.strokeRect(-80, -8, 50, 16);
    for (let x = -70; x < -30; x += 10) c.strokeRect(x, -8, 0.1, 16);
    c.setLineDash([4, 4]);
    c.strokeRect(30, -8, 50, 16);
    c.setLineDash([]);
    c.beginPath();
    c.arc(0, -24, 13, 0.25, Math.PI - 0.25);
    c.stroke();
    c.restore();
    c.lineWidth = h * 0.006;
    ['Drain propellant', 'Remove wing B', 'Replace sensor window', 'Test sensor', 'Refit wing B', 'Return to orbit'].forEach((job, i) => {
      const y = h * (0.52 + i * 0.075), s = h * 0.034;
      c.strokeRect(w * 0.07, y - s, s, s);
      c.fillText(job, w * 0.14, y);
      if (i > 3) return;
      c.beginPath();
      c.moveTo(w * 0.072, y - s * 0.55);
      c.lineTo(w * 0.07 + s * 0.42, y - s * 0.12);
      c.lineTo(w * 0.07 + s * 1.15, y - s * 1.2);
      c.stroke();
    });
  };
  // Clipboard, hung by its clip from the near side of the cradle.
  const board = new THREE.Group();
  part(g, board, new THREE.BoxGeometry(0.34, 0.46, 0.012), 'drum', 0, 0, 0);
  part(g, board, new THREE.BoxGeometry(0.13, 0.04, 0.03), 'cover', 0, 0.22, 0.012);
  const paper = new THREE.PlaneGeometry(0.3, 0.41, 6, 8), at = paper.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, 0.011 + 0.014 * Math.max(0, -at.getY(i) - 0.08) / 0.12 + 0.002 * Math.sin(at.getX(i) * 24));
  paper.computeVertexNormals();
  board.add(new THREE.Mesh(paper, new THREE.MeshStandardMaterial({ map: sheet(384, 512, (c) => form(c, 384, 512, '#d9d6cc', '#2b2f36')), roughness: 0.95, side: THREE.DoubleSide })));
  board.position.set(0.65, -0.36, 0.89);
  board.rotation.set(-0.06, 0, 0.05);
  mount.add(board);
  // A cloth tag tied to the panel that's off.
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.24, 1, 6), new THREE.MeshStandardMaterial({ color: 0x8f1f1a, roughness: 1, side: THREE.DoubleSide }));
  tag.position.set(1.1, 0.5, -1.42);
  tag.rotation.set(0.12, 0.2, 0.08);
  mount.add(tag);
  // A scuffed terminal on a tool trolley, dim, tilted back for someone standing at it.
  const bench = new THREE.Group();
  part(g, bench, new THREE.BoxGeometry(0.78, 0.8, 0.46), 'main', 0, 0.5, 0);
  part(g, bench, new THREE.BoxGeometry(0.84, 0.04, 0.52), 'drum', 0, 0.92, 0);
  for (const x of [-0.3, 0.3]) for (const z of [-0.15, 0.15])
    part(g, bench, new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), 'drum', x, 0.05, z).rotation.z = Math.PI / 2;
  const monitor = new THREE.Group();
  part(g, monitor, new THREE.BoxGeometry(0.56, 0.42, 0.05), 'drum', 0, 0, -0.03);
  monitor.add(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshBasicMaterial({ map: sheet(704, 512, (c) => form(c, 704, 512, '#8f989c', '#1d262c')), color: 0x9a9a9a })));
  monitor.position.set(0, 1.2, -0.06);
  monitor.rotation.x = -0.22;
  bench.add(monitor);
  bench.position.set(1.95, -2.46, 2.35);
  bench.rotation.y = Math.atan2(-7.2, 4.2);
  mount.add(bench);
  bench.updateWorldMatrix(true, false);
  g.physics.addStaticBox(bench.localToWorld(new V(0, 0.48, 0)), new V(0.42, 0.48, 0.26), bench.quaternion);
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
