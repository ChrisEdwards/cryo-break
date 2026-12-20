// Cold Storage's crane and its local controls. The story can cue the same set-piece states.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { DamageInfo } from '../../game/enemies';
import type { Game, Pickup } from '../../game/game';
import { KEYS } from '../../game/keys';
import { G_WORLD, RAPIER, type Physics } from '../../game/physics';
import { cardPickup, CARD_SHADOW } from '../../game/pickups';
import { cyl } from '../../render/models';
import { brakeRime, cabDoors, cabModel, CONSOLE, CONSOLE_YAW, consoleModel, CRANE, dewarModel, DEWARS, plate, trolleyModel, VALVE, ventWheel } from './coldstorage-props';
import { ColdStorageFX } from './coldstorage-fx';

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
  private stalledDrive = false;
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
  private effects: ColdStorageFX;
  private readonly port = new THREE.Vector3(...VALVE);
  private readonly cloud = new THREE.Vector3(31.3, 0.45, -81.2);
  private readonly consoleApproach = new THREE.Vector3(0, 0, -1.5).applyAxisAngle(UP, CONSOLE_YAW).add(new THREE.Vector3(...CONSOLE));
  private readonly consoleMarker = new THREE.Vector3(...CONSOLE).addScaledVector(UP, 1.53);

  constructor(private game: Game) {
    const { mats, physics, scene } = game;
    this.effects = new ColdStorageFX(game, this.port, this.cloud);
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
    game.movingShadows.add(this.securedCard, CARD_SHADOW);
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
    const [title, note] = this.state === 'standby' && !this.game.flags.has('cold_clear')
      ? ['LOCAL INTERLOCK', 'CLEAR SECURITY UNITS TO ENABLE CONTROL'] : STATUS[this.state];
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
    const progress = THREE.MathUtils.clamp((this.trolley.position.x - CRANE.home) / (CRANE.dock - CRANE.home), 0, 1);
    c.fillStyle = ink; c.fillRect(54 + 631 * progress, 273, 27, 25);
    c.font = '23px monospace'; c.fillStyle = '#9fb9c3'; c.fillText('RAIL WEST', 35, 340);
    c.textAlign = 'right'; c.fillText('EAST GANTRY', 733, 340); c.textAlign = 'left';
    texture.needsUpdate = true;
  }

  describe() {
    return ({
      standby: this.game.flags.has('cold_clear') ? 'Take the east ramp to the crane console beside the cab dock.' : 'Clear the robots from Cold Storage and locate the amber keycard.',
      stalling: 'Watch Crane 2 attempt to move.',
      locked: 'Crane 2 is ice-locked. Hit the vent wheel on dewar A-02 under the crane.',
      vented: 'Back off and fire into the vapour under the crane.',
      thawing: 'Let the brakes clear, then return to the console.',
      ready: 'Return to the crane console on the east gantry to dock the cab.',
      running: 'Stand clear while Crane 2 docks at the east gantry.',
      docked: 'Take the amber keycard from the cab at the east gantry.',
    })[this.state];
  }

  private set(state: State) {
    this.state = state; this.elapsed = 0; this.draw();
  }

  private tryCrane() {
    const g = this.game, target = this.ice.position.clone().lerp(this.cab.position, 0.38);
    this.set('stalling');
    g.hud.objective(null);
    g.guided(target, [], {
      id: 'crane-stall', turn: 0.82, hold: 1.42, zoom: 0.075,
      onStart: () => g.after(0.68, () => {
        if (this.state !== 'stalling') return;
        this.stalledDrive = true;
        this.elapsed = 0;
        audio.play('crane_stall', { pos: this.ice.position, volume: 1.2 });
      }),
      onEnd: () => {
        if (this.state !== 'stalling') return;
        this.place(CRANE.home, CRANE.parkY);
        this.set('locked');
        g.hud.toast('CRANE 2  ·  BRAKES ICE-LOCKED', 2.5);
        g.hud.objective(this.port, '#ffb56a', 'VENT A-02');
        const opts = { priority: 'story' as const, valid: () => this.state === 'locked' && g.zone?.id === 'E' && !g.player.dead };
        g.say('spark', "It's frozen to its rail. That ice needs heat — a lot of it.", opts);
        g.say('spark', 'Okay. I know what I said about the orange tanks. Knock the vent open on one under the crane — then back off and light the cloud.', opts);
      },
    });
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
    audio.play('propellant_vent', { pos: this.port, volume: 1.22 });
    g.hud.objective(this.cloud, '#dbecff', 'VAPOUR');
    g.hud.toast('VENT A-02 OPEN  ·  BACK OFF AND IGNITE THE VAPOUR', 4);
    let warningStarted = false;
    g.say('halcyon', 'Please do not do that. It will be seen.', {
      key: 'crane-vent-warning', limit: 1, priority: 'urgent', maxWait: 4,
      valid: () => (this.state === 'vented' || warningStarted) && !g.player.dead && g.zone?.id === 'E',
      onStart: () => { warningStarted = true; },
    });
  }

  /** Only player fire calls this hook. The segment ends at the actual collision, including intervening cover. */
  shot(from: THREE.Vector3, to: THREE.Vector3) {
    if (this.state !== 'vented' || this.elapsed < 0.75) return;
    const at = this.effects.trace(from, to);
    if (!at) return;
    this.set('thawing');
    this.game.hud.objective(null);
    this.effects.ignite(at);
  }

  update(dt: number) {
    const g = this.game;
    if (!g.started) return;
    const p = g.player.pos;
    const before = this.elapsed;
    this.elapsed += dt;
    this.effects.update(dt);
    const a = this.consoleApproach;
    const byConsole = !g.player.dead && Math.abs(p.y - a.y) < 0.65 && Math.hypot(p.x - a.x, p.z - a.z) < 1.35;
    if (byConsole) {
      if (this.state === 'standby' && g.flags.has('cold_clear')) this.tryCrane();
      if (this.state === 'ready' && !this.atConsole) {
        this.set('running');
        g.hud.objective(null);
        audio.play('crane_drive', { pos: this.ice.position, volume: 1.05 });
      }
    }
    this.atConsole = byConsole;

    switch (this.state) {
      case 'stalling': {
        if (!this.stalledDrive) break;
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
        break;
      }
      case 'vented':
        this.effects.vent(this.elapsed, dt);
        // Reserve cells at the console so a spent magazine cannot strand the campaign.
        if (byConsole && g.weapons.cells < 4 && g.weapons.lanceAmmo === 0) {
          g.weapons.cells = 8;
          g.hud.toast('CRANE SERVICE CELLS  +8', 1.8);
          audio.play('pickup_ammo', { pos: g.player.pos });
        }
        break;
      case 'thawing':
        if (this.elapsed >= 0.32 && this.ice.visible) {
          this.ice.visible = false;
          this.effects.rail(this.ice.position);
        }
        if (this.elapsed > 0.97) {
          this.set('ready');
          g.hud.objective(this.consoleMarker, '#a9ece7', 'CRANE CONSOLE');
        }
        break;
      case 'running': {
        const t = this.elapsed;
        const x = THREE.MathUtils.lerp(CRANE.home, CRANE.dock, THREE.MathUtils.smootherstep(t, 0, 3.3));
        const y = THREE.MathUtils.lerp(CRANE.parkY, CRANE.dockY, THREE.MathUtils.smootherstep(t, 3.15, 5.4));
        const swing = 0.066 * Math.sin(t * 3.9) * Math.sin(Math.PI * THREE.MathUtils.clamp(t / 6.3, 0, 1));
        for (const joint of [36.15, 40.33]) if (this.trolley.position.x < joint && x >= joint) {
          audio.play('lift_clack', { pos: this.trolley.position, volume: 0.82, pitch: 0.72 });
        }
        this.place(x, y, 0, swing);
        const open = THREE.MathUtils.smootherstep(t, 5.4, 6.3);
        if (before < 5.4 && t >= 5.4) audio.play('crane_dock', { pos: this.cab.position });
        if (Math.floor(before * 10) !== Math.floor(t * 10)) this.draw();
        this.doors.forEach((door, i) => { door.position.z = (i === 0 ? -1 : 1) * (0.41 + 0.47 * open); });
        this.dockGate.position.y = 5 + 2.27 * open;
        if (t >= 6.3) {
          g.physics.world.removeCollider(this.dockBarrier, false);
          g.physics.world.removeCollider(this.cabBarrier, false);
          this.securedCard.visible = false;
          this.set('docked');
          audio.play('terminal_beep', { pos: this.consoleMarker, volume: 0.62 });
          g.emit('crane_docked');
        }
        break;
      }
    }
  }

  reveal() {
    if (this.state !== 'standby' || this.card.taken) return;
    const g = this.game;
    this.draw();
    g.hud.objective(this.card.pos, KEYS.amber.css, 'CRANE 2  ·  AMBER KEYCARD');
    g.say('spark', 'There — the amber keycard. In the crane cab, up top.', {
      priority: 'story', valid: () => this.state === 'standby' && g.zone?.id === 'E',
    });
    g.after(3.5, () => {
      if (this.state === 'standby' && !this.card.taken) g.hud.objective(this.consoleMarker, '#a9ece7', 'CRANE CONSOLE');
    });
  }

  dispose() { this.effects.dispose(); }
}
