// Cold Storage's crane and its local controls. The story can cue the same set-piece states.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { DamageInfo } from '../../game/enemies';
import type { Game, Pickup } from '../../game/game';
import { KEYS } from '../../game/keys';
import { G_WORLD, RAPIER, type Physics } from '../../game/physics';
import { cardPickup } from '../../game/pickups';
import { cyl } from '../../render/models';
import { T } from '../../tuning';
import { brakeRime, cabDoors, cabModel, CONSOLE, CONSOLE_YAW, consoleModel, CRANE, dewarModel, DEWARS, plate, trolleyModel, VALVE, ventWheel } from './coldstorage-props';

type State = 'standby' | 'stalling' | 'locked' | 'vented' | 'thawing' | 'ready' | 'running' | 'docked';
const STATUS: Record<State, [string, string]> = {
  standby: ['LOCAL CONTROL', 'APPROACH TO REQUEST DOCKING'],
  stalling: ['DRIVE STALLED', 'TRAVEL CURRENT LIMIT'],
  locked: ['BRAKES ICE-LOCKED', 'OPEN VENT A-02 BELOW CRANE'],
  vented: ['VENT A-02 OPEN', 'BACK OFF  /  IGNITE VAPOUR'],
  thawing: ['BRAKES RELEASING', 'THERMAL CUTOUT'],
  ready: ['BRAKES CLEAR', 'APPROACH TO DOCK AT EAST GANTRY'],
  running: ['DOCKING', 'EAST GANTRY  /  STAND CLEAR'],
  docked: ['CAB DOCKED', 'ACCESS VIA EAST GANTRY'],
};
const UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color(0.83, 0.92, 1);
const IVORY = '#e4edf1';
const TROLLEY_Y = CRANE.railY - 0.34;

export function createCraneCabBody({ world }: Physics) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(CRANE.home, CRANE.parkY, CRANE.z));
  for (const [x, y, z, hx, hy, hz] of [
    [0, -0.17, 0, 1.48, 0.17, 1.18], [0, 2.23, 0, 1.48, 0.10, 1.18],
    [-1.48, 1.07, 0, 0.07, 1.07, 0.89], [0, 1.07, -1.18, 1.30, 1.07, 0.07],
    [0, 1.07, 1.18, 1.30, 1.07, 0.07], [1.39, 1.08, -0.91, 0.10, 1.08, 0.11],
    [1.39, 1.08, 0.91, 0.10, 1.08, 0.11],
  ]) {
    world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setCollisionGroups(G_WORLD), body);
  }
  // The cab is sealed during travel. Only the dock-side doors and the gantry interlock open.
  const door = world.createCollider(RAPIER.ColliderDesc.cuboid(0.07, 1.03, 0.81).setTranslation(1.46, 1.03, 0).setCollisionGroups(G_WORLD), body);
  return { body, door };
}

export class ColdStorage {
  private state: State = 'standby';
  private elapsed = 0;
  private atConsole = false;
  private snowTimer = 0;
  private card: Pickup;
  private securedCard: THREE.Object3D;
  private cab: THREE.Group;
  private doors: THREE.Group[];
  private trolley: THREE.Group;
  private hook: THREE.Group;
  private ice: THREE.Group;
  private wheel: THREE.Group;
  private lines: THREE.Mesh[] = [];
  private screen: { canvas: CanvasRenderingContext2D; texture: THREE.CanvasTexture };
  private body: RAPIER.RigidBody;
  private cabBarrier: RAPIER.Collider;
  private dockGate: THREE.Group;
  private dockBarrier: RAPIER.Collider;
  private vent: RAPIER.Collider;
  private readonly ray = new THREE.Ray();
  private readonly shotPoint = new THREE.Vector3();
  private readonly vapour = new THREE.Box3();
  private readonly port = new THREE.Vector3(...VALVE);
  private readonly cloud = new THREE.Vector3(31.3, 0.45, -81.2);
  private readonly consoleApproach = new THREE.Vector3(0, 0, -1.5).applyAxisAngle(UP, CONSOLE_YAW).add(new THREE.Vector3(...CONSOLE));
  private readonly consoleMarker = new THREE.Vector3(...CONSOLE).addScaledVector(UP, 1.53);

  constructor(private game: Game) {
    const { mats, physics, scene } = game;
    this.card = game.pickups.find((p) => p.lockedUntil === 'crane_docked')!;
    this.cab = cabModel(mats);
    // The unpowered card is legible behind the glass. Its standard pickup beacon turns on when the cab docks.
    this.securedCard = cardPickup(KEYS.amber, false);
    this.securedCard.position.set(-0.72, 1.37, 0);
    this.securedCard.rotation.set(0, -Math.PI / 2, -0.09);
    this.securedCard.scale.setScalar(1.15);
    this.cab.add(this.securedCard);
    this.doors = cabDoors(mats);
    this.cab.add(...this.doors);
    const { trolley, suspended } = trolleyModel(mats);
    this.trolley = trolley;
    this.hook = suspended;
    this.ice = brakeRime(mats);
    this.ice.position.set(CRANE.home, TROLLEY_Y, CRANE.z);
    scene.add(this.cab, this.trolley, this.ice);
    const lineGeo = cyl(0.024, 1, 8);
    for (let i = 0; i < 4; i++) {
      const line = new THREE.Mesh(lineGeo, mats.steel);
      line.castShadow = true;
      this.lines.push(line);
      scene.add(line);
    }

    const { world } = physics;
    const { body, door } = createCraneCabBody(physics);
    this.body = body;
    this.cabBarrier = door;

    const console = consoleModel(mats);
    scene.add(console);
    const display = document.createElement('canvas');
    display.width = 768; display.height = 384;
    const texture = new THREE.CanvasTexture(display);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    this.screen = { canvas: display.getContext('2d')!, texture };
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.51), new THREE.MeshStandardMaterial({
      map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.87, roughness: 0.55,
    }));
    panel.rotation.set(-0.31, Math.PI, 0, 'YXZ');
    panel.position.set(0, 1.51, -0.490);
    console.add(panel);
    physics.addStaticBox(console.position.clone().addScaledVector(UP, 0.92), new THREE.Vector3(0.68, 0.92, 0.54), console.quaternion);
    const temp = plate(1.75, 0.60, [['−60 °C', 89, '#d7f2ff'], ['DECK 2  /  COLD STORAGE', 27, '#a1c4d4']], '#122632', '#498093', 0.48);
    temp.rotation.y = Math.PI / 2; temp.position.set(21.025, 3.27, -79.03); scene.add(temp);

    for (const spec of DEWARS) {
      const model = dewarModel(mats, spec);
      scene.add(model);
      const ring = RAPIER.ColliderDesc.cylinder((spec.h - 0.17) / 2, spec.r)
        .setTranslation(spec.base[0], spec.h / 2 + 0.08, spec.base[2]).setCollisionGroups(G_WORLD);
      const body = world.createCollider(ring);
      physics.owners.set(body.handle, { onHit: (d: DamageInfo, n: THREE.Vector3) => {
        audio.play('impact_metal', { pos: d.point, pitch: 1.28, volume: 0.8 });
        game.fx.sparkBurst(d.point, n, 12, 0xffdb9d, 8);
      } });
    }
    this.wheel = ventWheel(mats); scene.add(this.wheel);
    this.vent = physics.addStaticBox(this.port, new THREE.Vector3(0.095, 0.20, 0.20), undefined, {
      onHit: (d: DamageInfo, n: THREE.Vector3) => this.hitVent(d, n),
    });

    this.dockGate = new THREE.Group();
    this.dockGate.position.set(43, 5, CRANE.z);
    for (const y of [0.22, 0.60, 0.98]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 2.23), mats.hazard);
      bar.position.y = y; bar.castShadow = true; this.dockGate.add(bar);
    }
    const gatePlate = plate(0.96, 0.30, [['CRANE 2', 68, IVORY], ['CAB DOCK', 32, '#acc9d1']], '#15262b', '#77949f');
    gatePlate.position.set(0.062, 0.72, 0); gatePlate.rotation.y = Math.PI / 2;
    this.dockGate.add(gatePlate); scene.add(this.dockGate);
    for (const z of [-1.14, 1.14]) {
      const track = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.36, 0.11), mats.gunmetal);
      track.position.set(43.02, 6.65, CRANE.z + z);
      track.castShadow = true; track.receiveShadow = true; scene.add(track);
    }
    this.dockBarrier = physics.addStaticBox(new THREE.Vector3(43, 5.54, CRANE.z), new THREE.Vector3(0.07, 0.54, 1.16));
    this.place(CRANE.home, CRANE.parkY);
    this.draw();
  }

  private draw() {
    const { canvas: c, texture } = this.screen;
    const [title, note] = STATUS[this.state];
    const alarm = this.state === 'locked' || this.state === 'stalling' || this.state === 'vented';
    const ink = alarm ? '#ffbc7a' : '#9fe8e4';
    c.fillStyle = '#081419'; c.fillRect(0, 0, 768, 384);
    for (let y = 2; y < 384; y += 6) { c.fillStyle = '#12242b'; c.fillRect(0, y, 768, 1); }
    c.strokeStyle = '#37606b'; c.lineWidth = 4; c.strokeRect(12, 12, 744, 360);
    c.fillStyle = '#24444d'; c.fillRect(12, 12, 744, 63);
    c.textBaseline = 'middle'; c.fillStyle = '#d0e8ed'; c.font = 'bold 38px monospace'; c.fillText('CRANE 2', 32, 46);
    c.textAlign = 'right'; c.fillStyle = '#9fb9c3'; c.font = '24px monospace'; c.fillText('D2 / CONTROL', 733, 46); c.textAlign = 'left';
    c.fillStyle = ink; c.font = 'bold 49px monospace'; c.fillText(title, 35, 143, 699);
    c.font = '25px monospace'; c.fillText(note, 35, 205, 698);
    c.strokeStyle = '#41606a'; c.lineWidth = 7; c.beginPath(); c.moveTo(54, 286); c.lineTo(714, 286); c.stroke();
    for (let i = 0; i < 18; i++) { c.fillStyle = '#506a73'; c.fillRect(54 + i * 38.8, 296, 2, i % 17 ? 8 : 16); }
    c.fillStyle = ink; c.fillRect(this.state === 'docked' ? 686 : 165, 273, 27, 25);
    c.font = '23px monospace'; c.fillStyle = '#9fb9c3'; c.fillText('RAIL WEST', 35, 340);
    c.textAlign = 'right'; c.fillText('EAST GANTRY', 733, 340); c.textAlign = 'left';
    texture.needsUpdate = true;
  }

  describe() {
    return ({
      standby: 'The amber keycard is in Crane 2. Take the ramp to the console beside the cab dock.',
      stalling: 'Check the crane console.',
      locked: 'Crane 2 is ice-locked. Hit the vent wheel on dewar A-02 under the crane.',
      vented: 'Back off and fire into the vapour under the crane.',
      thawing: 'Let the brakes clear, then return to the console.',
      ready: 'Return to the crane console on the east gantry to dock the cab.',
      running: 'Take the ramp to the east gantry while Crane 2 docks.',
      docked: 'Take the amber keycard from the cab at the east gantry.',
    })[this.state];
  }

  private set(state: State) {
    this.state = state; this.elapsed = 0; this.draw();
  }

  private place(x: number, y: number, shake = 0, sway = 0) {
    this.cab.position.set(x + shake, y, CRANE.z);
    this.cab.rotation.z = shake * 0.52;
    this.trolley.position.set(x + shake * 0.50, TROLLEY_Y, CRANE.z);
    this.hook.rotation.x = sway + shake * 0.48;
    this.body.setNextKinematicTranslation(this.cab.position);
    this.lines.forEach((mesh, i) => {
      const dx = (i & 1) ? 0.90 : -0.90;
      const dz = i > 1 ? 0.70 : -0.70;
      mesh.position.set(x + dx + shake * 0.67, (y + 2.34 + TROLLEY_Y - 0.17) / 2, CRANE.z + dz);
      mesh.scale.y = Math.max(0.04, TROLLEY_Y - 0.17 - y - 2.34);
    });
    if (this.card.taken) return;
    this.card.pos.set(x - 0.72 + shake, y + 1.37, CRANE.z);
    this.card.baseY = this.card.pos.y;
    this.card.mesh.position.copy(this.card.pos);
  }

  private hitVent(d: DamageInfo, n: THREE.Vector3) {
    const g = this.game;
    if (this.state !== 'locked' || d.kind === 'blast' || d.kind === 'shard') {
      audio.play('impact_metal', { pos: d.point, volume: 0.5 });
      g.fx.sparkBurst(d.point, n, 5, 0xffcb87, 6);
      return;
    }
    this.set('vented');
    this.wheel.rotation.x = -0.9;
    this.wheel.rotation.y = 0.35;
    g.physics.owners.delete(this.vent.handle);
    g.physics.world.removeCollider(this.vent, false);
    g.fx.sparkBurst(d.point, n, 16, 0xffcf8f, 8);
    audio.play('breaker_throw', { pos: this.port });
    audio.play('steam_burst', { pos: this.port, volume: 0.8 });
    g.hud.objective(this.cloud, '#dbecff', 'VAPOUR');
    g.hud.toast('VENT A-02 OPEN  ·  BACK OFF AND IGNITE THE VAPOUR', 4);
  }

  /** The current cloud is sampled along the actual player shot, clipped to its first collision. */
  shot(from: THREE.Vector3, to: THREE.Vector3) {
    if (this.state !== 'vented' || this.elapsed < 0.35) return;
    const direction = this.shotPoint.subVectors(to, from);
    const distance = direction.length();
    if (distance < 0.0001) return;
    const h = this.ray.set(from, direction.divideScalar(distance)).intersectBox(this.vapour, this.shotPoint);
    if (!this.vapour.containsPoint(from) && (!h || h.distanceToSquared(from) > distance * distance)) return;
    const g = this.game;
    this.set('thawing');
    audio.play('nova_blast', { pos: this.cloud });
    audio.play('steam_burst', { pos: this.ice.position, volume: 0.85 });
    g.fx.explosion(this.cloud, 0xff8936, 5.0);
    g.fx.flash(this.cloud, 0xffb161, 320, 23, 0.65);
    g.fx.shards(this.ice.position, 24, g.fx.iceMat, 0.12, 5, 1.6);
    g.fx.frostCloud(this.ice.position, 2.3);
    g.stationHeat.add(T.heat.max, 'fireball');
    const distanceToPlayer = g.player.eye().distanceTo(this.cloud);
    if (distanceToPlayer < 4.2) g.player.damage(55 * (1 - distanceToPlayer / 5.5), this.cloud);
  }

  private vapourTick(dt: number) {
    const radius = Math.min(3.3, this.elapsed * 2.7);
    this.vapour.min.set(this.cloud.x - radius, 0, this.cloud.z - radius * 0.78);
    this.vapour.max.set(this.cloud.x + radius * 0.48, Math.min(1.5, 0.55 + radius * 0.3), this.cloud.z + radius * 0.78);
    this.snowTimer -= dt;
    if (this.snowTimer > 0) return;
    this.snowTimer += 0.052;
    const { smoke } = this.game.fx;
    smoke.spawn(this.port, new THREE.Vector3(-2.5, -1.2, 0), WHITE, 0.30, 0.70, 0, 1.5, 0.8, 0.45);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Vector3(this.cloud.x - Math.random() * radius * 0.86, 0.25 + Math.random() * 0.39, this.cloud.z + (Math.random() - 0.5) * radius * 1.42);
      smoke.spawn(p, new THREE.Vector3(-0.33, 0.04, (Math.random() - 0.5) * 0.65), WHITE, 0.68 + Math.random() * 0.50, 1.25, 0, 0.8, 0.6, 0.35);
    }
  }

  update(dt: number) {
    const g = this.game;
    if (!g.started) return;
    const p = g.player.pos;
    this.elapsed += dt;
    const a = this.consoleApproach;
    const byConsole = !g.player.dead && Math.abs(p.y - a.y) < 0.65 && Math.hypot(p.x - a.x, p.z - a.z) < 1.35;
    if (byConsole && !this.atConsole) {
      if (this.state === 'standby') {
        this.set('stalling');
        g.hud.objective(null);
        audio.play('crane_stall', { pos: this.ice.position });
        g.hud.toast('CRANE 2  ·  BRAKES ICE-LOCKED', 3);
      } else if (this.state === 'ready') {
        this.set('running');
        g.hud.objective(null);
        audio.play('lift_start', { pos: this.ice.position, pitch: 1.5, volume: 0.65 });
      }
    }
    this.atConsole = byConsole;

    switch (this.state) {
      case 'stalling': {
        const t = this.elapsed;
        this.place(CRANE.home, CRANE.parkY, Math.sin(t * 74) * 0.035 * Math.sin(Math.PI * Math.min(t, 1)));
        if (t > 0.18 && t < 0.95) {
          this.snowTimer -= dt;
          if (this.snowTimer <= 0) {
            this.snowTimer = 0.115;
            const dust = this.ice.position.clone().add(new THREE.Vector3(Math.random() * 2 - 1, -0.20, Math.random() > 0.5 ? 1.08 : -1.08));
            g.fx.shards(dust, 2, g.fx.iceMat, 0.048, 0.7, 0.14);
            g.fx.smoke.spawn(dust, new THREE.Vector3(0, -1.6, 0), WHITE, 0.33, 1.0, 0.6, 1.9, 0.4, 0.34);
          }
        }
        if (t >= 1.15) {
          this.place(CRANE.home, CRANE.parkY);
          this.set('locked');
          g.hud.objective(this.port, '#ffb56a', 'VENT A-02');
        }
        break;
      }
      case 'vented':
        this.vapourTick(dt);
        // Reserve cells at the console so a spent magazine cannot strand the campaign.
        if (byConsole && g.weapons.cells < 4 && g.weapons.lanceAmmo === 0) {
          g.weapons.cells = 8;
          g.hud.toast('CRANE SERVICE CELLS  +8', 1.8);
          audio.play('pickup_ammo', { pos: g.player.pos });
        }
        break;
      case 'thawing':
        this.ice.scale.y = Math.max(0.05, 1 - this.elapsed / 0.58);
        if (this.elapsed > 0.65) {
          this.ice.visible = false;
          this.set('ready');
          g.hud.objective(this.consoleMarker, '#a9ece7', 'CRANE CONSOLE');
        }
        break;
      case 'running': {
        const t = this.elapsed;
        const x = THREE.MathUtils.lerp(CRANE.home, CRANE.dock, THREE.MathUtils.smootherstep(t, 0, 3.3));
        const y = THREE.MathUtils.lerp(CRANE.parkY, CRANE.dockY, THREE.MathUtils.smootherstep(t, 3.15, 5.4));
        const swing = 0.066 * Math.sin(t * 3.9) * Math.sin(Math.PI * THREE.MathUtils.clamp(t / 6.3, 0, 1));
        this.place(x, y, 0, swing);
        const open = THREE.MathUtils.smootherstep(t, 5.4, 6.3);
        this.doors.forEach((door, i) => { door.position.z = (i === 0 ? -1 : 1) * (0.41 + 0.47 * open); });
        this.dockGate.position.y = 5 + 2.27 * open;
        if (t >= 6.3) {
          g.physics.world.removeCollider(this.dockBarrier, false);
          g.physics.world.removeCollider(this.cabBarrier, false);
          this.securedCard.visible = false;
          this.set('docked');
          audio.play('lift_stop', { pos: this.cab.position, volume: 0.56 });
          g.emit('crane_docked');
        }
        break;
      }
    }
  }

  mark() {
    if (this.state !== 'standby' || this.card.taken) return;
    const g = this.game;
    g.hud.objective(this.card.pos, KEYS.amber.css, 'CRANE 2  ·  AMBER KEYCARD');
    g.after(3.5, () => {
      if (this.state === 'standby' && !this.card.taken) g.hud.objective(this.consoleMarker, '#a9ece7', 'CRANE CONSOLE');
    });
  }
}
