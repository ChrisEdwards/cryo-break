import { tunnel } from './layout';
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
  const path = new THREE.CatmullRomCurve3([
    new V(-40, 0, -22),
    new V(-29, 0, -18),
    new V(-25, 0, -25),
    new V(-31, 0, -39),
    new V(-41, 0, -51),
    new V(-54, 0, -55),
    new V(-57, 0, -68),
  ]);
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
      at.copy(gate).lerp(pos.clone().setY(4.4 + glance * 2.45), THREE.MathUtils.smoothstep(t, 0, 1.1));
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
  // Open service cradle, booster bell on the left, seeker on a gimbal on the right.
  for (const x of [-1.35, 0.65]) {
    part(g, mount, new THREE.BoxGeometry(0.3, 1.25, 1.1), 'interactive', x, -0.55, 0);
    part(g, mount, new THREE.CylinderGeometry(0.86, 0.86, 0.23, 12), 'cover', x, 0, 0).rotation.z = Math.PI / 2;
  }
  part(g, mount, new THREE.CylinderGeometry(0.72, 0.72, 2.55, 12), 'main', -0.4, 0, 0).rotation.z = Math.PI / 2;
  part(g, mount, new THREE.CylinderGeometry(0.63, 0.25, 0.86, 12), 'drum', -2.06, 0, 0).rotation.z = Math.PI / 2;
  const eye = new THREE.Group();
  eye.position.set(0.45, 0.1, 1.55);
  part(g, mount, new THREE.BoxGeometry(0.52, 0.52, 1.4), 'drum', 0.45, 0, 0.88);
  mount.add(eye);
  part(g, eye, new THREE.SphereGeometry(0.69, 24, 16), 'cover', 0, 0, 0);
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 24, 16),
    new THREE.MeshStandardMaterial({
      color: 0x061425,
      metalness: 0.65,
      roughness: 0.12,
      emissive: 0x082c46,
    }),
  );
  lens.position.z = 0.41;
  eye.add(lens);
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffab44 }),
  );
  pupil.position.z = 0.87;
  eye.add(pupil);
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
  return () => {
    const p = g.player.eye();
    const d = p.sub(eye.getWorldPosition(new V()));
    eye.rotation.order = 'YXZ';
    eye.rotation.y = Math.atan2(d.x, d.z);
    eye.rotation.x = -Math.atan2(d.y, Math.hypot(d.x, d.z));
  };
}

export function freight(g: Game) {
  const deck = part(g, g.scene, new THREE.CylinderGeometry(5.6, 5.6, 0.5, 32), 'stair', -31.5, -0.16, -70.5);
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
