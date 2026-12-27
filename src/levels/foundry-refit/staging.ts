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
    new V(-36, 0, -9),
    new V(-26, 0, -15),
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
      motor.update(dt, velocity, 0);
      at.copy(gate).lerp(pos.clone().setY(4.4), THREE.MathUtils.smoothstep(t, 1, 3.5));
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

// A stretched silhouette thrown from the loader bay across the return sill.
export function warning(g: Game) {
  const cast = new THREE.Group();
  cast.position.set(-73, 0.026, -54.3);
  cast.rotation.y = 0.59;
  const ink = new THREE.MeshBasicMaterial({ color: 0x060a11, transparent: true, opacity: 0.78, depthWrite: false });
  for (const [x, z, w, d] of [
    [0, 0, 3.8, 5],
    [0, 3.1, 1.7, 1.35],
    [-1.2, -5, 1.2, 5],
    [1.2, -5, 1.2, 5],
    [-2.45, 0.45, 1, 5],
    [2.45, 0.45, 1, 5],
  ]) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ink);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0, z);
    cast.add(patch);
  }
  // Two elongated feet on the slot's rising floor.
  for (const x of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 2.3), ink);
    foot.rotation.x = -Math.PI / 2 - 0.34;
    foot.position.set(x, -0.44, -3.55);
    cast.add(foot);
  }
  g.scene.add(cast);
  cast.visible = false;
  return (show: boolean) => {
    cast.visible = show;
    if (show) cast.position.x = -73 + Math.sin(g.time.now * 3.7) * 0.35;
  };
}
