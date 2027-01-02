// DEV SHOWROOM (npm run dev, open /showroom.html): a hero model on a turntable in studio light, to judge its skin up
// close. Not part of the game build. Keys: 1-5 light rigs, W advance, D sidestep, C charge, S slow motion, F frost, A show the skin atlas, R reset.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildPorter, buildAttendant } from '../render/robots-habitation';
import { createEnvironment, createMaterials, frostify } from '../render/materials';
import { buildTitan, titanSkin } from '../render/titan';
import { T } from '../tuning';
import { TitanMotor, chargeDistance } from '../game/titan';
import { ROBOT_SKINS, type SkinnedRobot } from '../render/robot-skins';
import { PRIME_SCALE } from '../render/robots';
import { pollinatorLights, type EelRig } from '../render/robots-hydro';
import { EelMotor, type EelPose } from './eel-show';
import { HarvesterBody } from '../game/harvester-body';
import { HarvesterReel } from './harvester-show';

const robot = new URLSearchParams(location.search).get('robot') as SkinnedRobot | 'porter' | 'attendant' | null;
/** the model's height, for the camera and the lights (the Titan's 8 m by default) */
const H = robot ? ({ porter: 2.2, attendant: 1.45, wasp: 1, bulwark: 2.3, prime: 5.4, strider: 3, crawler: 0.8, torch: 2.3, hauler: 2.6, eel: 1.6, pollinator: 0.3, harvester: 1.6 } as const)[robot] : 8;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0d10);
scene.environment = createEnvironment(renderer); scene.environmentIntensity = 0.6;
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 200);
const controls = new OrbitControls(camera, renderer.domElement);
const home = () => { const k = H / 8; camera.position.set(-6 * k, 6 * k, -11 * k); controls.target.set(0, 5 * k, 0); controls.update(); };
home();

// floor: a dark concrete disc
const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 64), new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.85 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// the model, wearing frost-capable clones of its skin (as the boss does)
function serviceMaterials() {
  const m = createMaterials(renderer);
  return { paint: m.robotArmor, frame: m.robotDark };
}
const skin = robot === 'porter' || robot === 'attendant' ? serviceMaterials() : robot ? ROBOT_SKINS[robot].materials() : titanSkin();
const paint = frostify(skin.paint), frame = frostify(skin.frame);
const eye = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xff8a2a, emissiveIntensity: 6, toneMapped: false });
const root = new THREE.Group(); root.rotation.y = 0; scene.add(root);
const mats = { armor: paint, dark: frame, steel: frame, rubber: frame, eye };
let motor: TitanMotor | null = null, eel: EelMotor | null = null, harvester: HarvesterBody | null = null, reel: HarvesterReel | null = null;
if (robot === 'porter') buildPorter(root, mats);
else if (robot === 'attendant') buildAttendant(root, mats).pose(0, 0, 0, 0, 0);
else if (robot === 'harvester') { harvester = new HarvesterBody(root, mats); harvester.show('stand'); reel = new HarvesterReel(harvester); reel.rail.visible = false; scene.add(reel.rail); root.traverse((o) => { o.frustumCulled = false; }); } else if (robot) {
  const rig = ROBOT_SKINS[robot].build(root, mats);
  // stand it on the floor: the bipeds hang from their hips at 1 m, the strider's hull at 2 m, the wasp hovers
  if (robot === 'bulwark' || robot === 'torch') root.position.y = 0.05;
  if (robot === 'prime') { root.scale.setScalar(PRIME_SCALE); root.position.y = 0.05; }
  if (robot === 'wasp') root.position.y = 0.8;
  if (robot === 'pollinator') { root.position.y = 0.15; root.add(new THREE.Mesh(pollinatorLights(), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc23a).multiplyScalar(2), toneMapped: false }))); }
  if (robot === 'eel') { root.position.set(0, 0.3, -0.6); eel = new EelMotor(root, rig as EelRig); }
  if (robot === 'strider') for (const c of root.children) if (c.userData.len) c.visible = false;
} else { motor = new TitanMotor(root, buildTitan(root, mats)); motor.settle(); }
root.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });

// light rigs: studio key/fill/rim, warm foundry, cold, raking, a single hard top light
const rigLights = new THREE.Group(); scene.add(rigLights);
const RIGS: { name: string; env: number; lights: [number, number, [number, number, number], boolean][] }[] = [
  { name: 'studio', env: 0.6, lights: [[0xffffff, 3.2, [-8, 14, -10], true], [0x9fb8ff, 1.0, [10, 6, -6], false], [0xffe0c0, 2.0, [4, 10, 12], false]] },
  { name: 'foundry', env: 0.25, lights: [[0xff9a50, 3.0, [-10, 4, -6], true], [0x4a6aa0, 0.6, [8, 12, 4], false]] },
  { name: 'cold', env: 0.4, lights: [[0xbfe0ff, 2.6, [6, 16, -8], true], [0x5fe3f0, 0.6, [-8, 3, -4], false]] },
  { name: 'raking', env: 0.15, lights: [[0xffffff, 4.0, [-14, 3, -2], true]] },
  { name: 'top', env: 0.1, lights: [[0xfff2e0, 4.0, [0, 20, -2], true]] },
];
function setRig(i: number) {
  rigLights.clear();
  const r = RIGS[i]!; scene.environmentIntensity = r.env;
  for (const [c, k, p, sh] of r.lights) {
    const l = new THREE.DirectionalLight(c, k); l.position.set(...p); l.target.position.set(0, H / 2, 0); rigLights.add(l, l.target);
    if (sh) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -10, right: 10, top: 12, bottom: -2, near: 1, far: 60 }); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03; }
  }
  stats(r.name);
}
const statsEl = document.getElementById('stats')!;
function stats(rigName: string) { statsEl.textContent = `light: ${rigName} · ${charge !== null ? 'charge' : walking ? lateral ? 'sidestep' : 'advance' : 'standing'} · ${slow ? '¼ speed' : 'full speed'} · frost ${frostOn ? 'on' : 'off'}`; }

// the atlas itself, on a board beside the model
const board = new THREE.Mesh(new THREE.PlaneGeometry(H, H), new THREE.MeshBasicMaterial({ map: skin.paint.map, toneMapped: false }));
board.position.set(H * 1.1, H * 0.6, 0); board.rotation.y = -Math.PI / 2; board.visible = false; scene.add(board);

let charge: number | null = null;
let lateral = false, slow = false, walking = false, frostOn = false, rigI = 0, frost = 0;
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '5') setRig(rigI = +k - 1);
  if (k === 'c' && motor) { charge = -T.titan.charge.wind; walking = false; }
  if (k === 'w' || k === 'd') charge = null;
  if (k === 'w') { walking = !walking || lateral; lateral = false; }
  if (k === 'd') { walking = !walking || !lateral; lateral = true; }
  if (k === 's') slow = !slow;
  if (k === 'f') frostOn = !frostOn;
  if (k === 'a') board.visible = !board.visible;
  if (k === 'r') home();
  stats(RIGS[rigI]!.name);
});
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
setRig(0);

// the debug hook for automated screenshots: __show.view(azimuthDeg, elevationDeg, distance, targetY)
(window as unknown as { __show: unknown }).__show = {
  view(az: number, el: number, dist: number, ty = 5) {
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    controls.target.set(0, ty, 0); camera.position.set(Math.sin(a) * Math.cos(e) * dist, ty + Math.sin(e) * dist, -Math.cos(a) * Math.cos(e) * dist); controls.update();
  },
  rig: (i: number) => setRig(rigI = i), walk: (on = true) => { walking = on; }, frost: (on = true) => { frostOn = on; }, atlas: (on = true) => { board.visible = on; },
  eel: (pose: string) => { eel?.set(pose as EelPose); 
    // 'stand', or 'swing@0.4': a moment of a run along a rail (harvester-show.ts)
    const [kind, seconds] = pose.split('@');
    if (reel) reel.rail.visible = seconds !== undefined;
    if (seconds !== undefined) document.getElementById('info')!.hidden = true;
    if (seconds !== undefined) reel?.run(kind as Parameters<HarvesterReel['run']>[0], Number(seconds)); else harvester?.show(pose as Parameters<HarvesterBody['show']>[0]);
  },
  renderer, scene, camera, motor,
};

const clock = new THREE.Clock();
const vel = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05) * (slow ? 0.25 : 1), t = clock.elapsedTime;
  // walking in place: the floor slides under it (the body stays at the origin for the camera)
  vel.set(walking && lateral ? T.titan.circle : 0, 0, walking && !lateral ? -T.titan.advance : 0);
  if (motor) {
    if (charge !== null) {
      const distance = chargeDistance(charge + dt) - chargeDistance(charge);
      charge += dt;
      vel.z = -distance / Math.max(dt, 1e-6);
    }
    motor.chargeTime = charge;
    motor.gripping = charge !== null;
    motor.legSpeed = charge !== null ? 1.35 : 1;
    for (const f of motor.feet) {
      f.plant.addScaledVector(vel, -dt);
      f.from.addScaledVector(vel, -dt);
      f.to.addScaledVector(vel, -dt);
    }
    motor.update(dt, vel, charge === null ? Math.sin(t * 0.4) * 0.15 : 0);
    if (charge !== null && charge >= T.titan.charge.duration) {
      charge = null;
      stats(RIGS[rigI]!.name);
    }
  }
  eel?.update(dt);
  motor?.lightAim.forEach((l, i) => { l.x.target = 0.35 + Math.sin(t * 0.7 + i) * 0.1; l.y.target = Math.sin(t * 0.3 + i * 1.3) * 0.4; });
  frost += ((frostOn ? 1 : 0) - frost) * Math.min(1, dt * 3);
  (paint.userData.uFrost as { value: number }).value = frost; (frame.userData.uFrost as { value: number }).value = frost;
  controls.update();
  renderer.render(scene, camera);
});
