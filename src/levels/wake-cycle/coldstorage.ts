// Cold Storage's crane and its local controls. The story can cue the same set-piece states.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { DamageInfo } from '../../game/enemies';
import type { Game, Pickup } from '../../game/game';
import { KEYS } from '../../game/keys';
import { G_WORLD, RAPIER, type Physics } from '../../game/physics';
import { cardPickup, CARD_SHADOW } from '../../game/pickups';
import { cyl } from '../../render/models';
import { CRANE_FROST, cabDoors, cabModel, CONSOLE, CONSOLE_YAW, consoleModel, CRANE, CRANE_DRIVE, dewarModel, DEWARS, MASTER_LABEL, MASTER_MARKER, plate, trolleyModel, VALVE, ventWheel } from './coldstorage-props';
import { ColdStorageFX } from './coldstorage-fx';
import { CraneIce } from './coldstorage-ice';

type State = 'standby' | 'stalling' | 'locked' | 'vented' | 'thawing' | 'ready' | 'running' | 'docked';
const STATUS: Record<State, [string, string]> = {
  standby: ['LOCAL CONTROL', 'PULL DRIVE MASTER TO DOCK'],
  stalling: ['DRIVE STALLED', 'TRAVEL CURRENT LIMIT'],
  locked: ['BRAKES ICE-LOCKED', 'OPEN VENT A-02 BELOW CRANE'],
  vented: ['VENT A-02 OPEN', 'BACK OFF  /  IGNITE VAPOUR'],
  thawing: ['BRAKES RELEASING', 'THERMAL CUTOUT'],
  ready: ['BRAKES CLEAR', 'PULL DRIVE MASTER TO DOCK'],
  running: ['DOCKING', 'EAST GANTRY  /  STAND CLEAR'],
  docked: ['CAB DOCKED', 'ACCESS VIA EAST GANTRY'],
};
/** seconds into the crane's run that you cheer: it has visibly moved, and SPARK's answer still ends as the cab doors open */
const CHEER = 0.3;
const UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color(0.83, 0.92, 1);
const IVORY = '#e4edf1';
const TROLLEY_Y = CRANE.railY - 0.34;
/**
 * The drive surging against the ice: three surges, each a lurch into the ice and a judder, then the drive cuts out and
 * the crane recoils onto its brakes. Seconds from the start.
 */
const STRAIN = { surges: [0, 0.64, 1.24], surge: 0.46, cut: 1.78, end: 2.4 };
const SPARK = new THREE.Color(1, 0.6, 0.22);
const HOT = new THREE.Color(1.6, 1.05, 0.55);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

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
  /** seconds into a drive surge against the ice (negative while the camera turns to it), or null */
  private strain: number | null = null;
  private snowTimer = 0;
  /** the hanging cab and hook, swinging on the trolley */
  private cabLag = 0;
  private cabVel = 0;
  private hookAngle = 0;
  private hookVel = 0;
  private trolleyLast = CRANE.home;
  private trolleyVel = 0;
  private card: Pickup;
  private securedCard: THREE.Object3D;
  private cab: THREE.Group;
  private doors: THREE.Group[];
  private trolley: THREE.Group;
  private hook: THREE.Group;
  private frozen: CraneIce;
  /** where the trolley sits on the rail: the sounds and the camera aim at it */
  private readonly railPoint = new THREE.Vector3(CRANE.home, TROLLEY_Y, CRANE.z);
  private readonly aim = new THREE.Vector3();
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
  private readonly consoleMarker = new THREE.Vector3(...MASTER_MARKER);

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
    scene.add(this.cab, this.trolley);
    game.movingShadows.add(this.securedCard, CARD_SHADOW);
    const lineGeo = cyl(0.024, 1, 8);
    for (let i = 0; i < 4; i++) {
      const line = new THREE.Mesh(lineGeo, mats.steel);
      line.castShadow = true;
      this.lines.push(line);
      scene.add(line);
    }
    this.frozen = new CraneIce(game, { trolley: this.trolley, cab: this.cab, hook: this.hook, frost: [this.trolley, this.cab, ...this.lines], keepClear: [this.securedCard] });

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
    const master = plate(0.46, 0.15, [['DRIVE MASTER', 46, IVORY], ['CRANE 2  /  PULL TO RUN', 20, '#9fd6dd']], '#15262b', '#77949f', 0.4);
    master.position.set(...MASTER_LABEL.pos); master.rotation.y = MASTER_LABEL.yaw; scene.add(master);
    const temp = plate(1.75, 0.60, [['−60 °C', 89, '#d7f2ff'], ['DECK 2  /  COLD STORAGE', 27, '#a1c4d4']], '#122632', '#498093', 0.48);
    temp.rotation.y = Math.PI / 2; temp.position.set(21.09, 3.27, -77.3); scene.add(temp);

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
    const [title, status] = STATUS[this.state], note = this.fighting ? 'CAB PARKED' : status;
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

  /** Robots are still about: the lever isn't offered, so the crane's guided moment never lands in a fight. */
  private get fighting() { return this.state === 'standby' && !this.game.flags.has('cold_clear'); }

  describe() {
    return ({
      standby: this.fighting ? 'Clear the robots from Cold Storage and locate the amber keycard.' : 'Take the ramp up to the gantry and pull the drive master beside the crane console.',
      stalling: 'Watch Crane 2 attempt to move.',
      locked: 'Crane 2 is ice-locked. Hit the vent wheel on dewar A-02 under the crane.',
      vented: 'Back off and fire into the vapour under the crane.',
      thawing: 'Let the brakes clear, then return to the console.',
      ready: 'Return to the crane console on the east gantry and pull the drive master to dock the cab.',
      running: 'Stand clear while Crane 2 docks at the east gantry.',
      docked: 'Take the amber keycard from the cab at the east gantry.',
    })[this.state];
  }

  private set(state: State) {
    this.state = state; this.elapsed = 0; this.draw();
  }

  /**
   * The drive master was pulled (Level 2's hold-E control). Returns false to refuse it: the lever runs back with a
   * locked buzz. A pull that's taken keeps the lever down until the crane is ready to be tried again.
   */
  drive(): boolean {
    const g = this.game;
    switch (this.state) {
      case 'standby':
        this.tryCrane();
        return true;
      case 'locked': case 'vented':
        this.retry();
        return true;
      case 'ready':
        this.run();
        return true;
      default:
        g.hud.toast('CRANE 2  ·  ' + STATUS[this.state][0], 1.8);
        return false;
    }
  }

  /** frame the crane between the trolley and the cab, so the ice and the card are both in shot */
  private target = () => this.aim.copy(this.trolley.position).lerp(this.cab.position, 0.42).setY(this.cab.position.y + 1.7);

  private tryCrane() {
    const g = this.game;
    this.set('stalling');
    g.hud.objective(null);
    this.strain = -0.62;
    g.guided(this.target, [], {
      id: 'crane-stall', turn: 0.82, hold: 2.25, zoom: 0.16,
      onEnd: () => {
        if (this.state !== 'stalling') return;
        this.set('locked');
        this.rearm();
        g.hud.toast('CRANE 2  ·  BRAKES ICE-LOCKED', 2.5);
        g.hud.objective(this.port, '#ffb56a', 'VENT A-02');
        const opts = { priority: 'story' as const, valid: () => this.state === 'locked' && g.zone?.id === 'E' && !g.player.dead };
        g.say('spark', "It's frozen to its rail. That ice needs heat — a lot of it.", opts);
        g.say('spark', 'Okay. I know what I said about the orange tanks. Knock the vent open on one under the crane — then back off and light the cloud.', opts);
      },
    });
  }

  /** Pulled again while the brakes are still iced: the same surge, a shorter look, and the lever comes back after. */
  private retry() {
    const g = this.game;
    this.strain = -0.5;
    g.hud.toast('CRANE 2  ·  DRIVE STALLED  ·  BRAKES ICE-LOCKED', 2.6);
    g.guided(this.target, [], { id: 'crane-retry', turn: 0.7, hold: 1.85, zoom: 0.16 });
    this.draw();
  }

  /** The brakes are clear: drive down the rail to the gantry, with the view turned to follow the cab in. */
  private run() {
    const g = this.game;
    this.set('running');
    this.elapsed = -0.55;
    g.hud.objective(null);
    g.guided(this.target, [], { id: 'crane-dock', turn: 0.85, hold: 6.0, zoom: 0.06 });
  }

  /** Said while you watch the cab come in. Any later, and running off with the card cuts it short. */
  private cheer() {
    const g = this.game, opts = { priority: 'story' as const, valid: () => g.zone?.id === 'E' && !g.player.dead };
    g.say('player', 'Yeah, it worked! Good boy, Spark!', { ...opts, priority: 'urgent', maxWait: Infinity });
    g.say('spark', "Come on, I'm not a dog!", opts);
  }

  /** the lever can be pulled again once a surge has died away and the crane is waiting on the ice */
  private rearm() {
    if (this.strain === null && (this.state === 'locked' || this.state === 'vented')) this.game.handGear.rearm(CRANE_DRIVE);
  }

  /** x: the trolley on the rail; cab: how far the hanging cab trails it; roll: the cab's tilt; hook: the hook's swing */
  private place(x: number, y: number, cab = 0, roll = 0, hook = 0) {
    this.trolley.position.set(x, TROLLEY_Y, CRANE.z);
    this.cab.position.set(x + cab, y, CRANE.z); CRANE_FROST.cab.value.set(x + cab, y + 1.2, CRANE.z);
    this.cab.rotation.z = roll;
    this.hook.rotation.x = hook;
    this.body.setNextKinematicTranslation(this.cab.position);
    this.lines.forEach((mesh, i) => {
      const dx = (i & 1) ? 0.90 : -0.90;
      const dz = i > 1 ? 0.70 : -0.70;
      mesh.position.set(x + dx + cab * 0.5, (y + 2.34 + TROLLEY_Y - 0.17) / 2, CRANE.z + dz);
      mesh.scale.y = Math.max(0.04, TROLLEY_Y - 0.17 - y - 2.34);
    });
    if (this.card.taken) return;
    this.card.pos.set(x + cab - 0.72, y + 1.37, CRANE.z);
    this.card.baseY = this.card.pos.y;
    this.card.mesh.position.copy(this.card.pos);
  }

  /** The cab hangs short on four lines and lags the trolley; the hook swings on its long fall. */
  private swing(x: number, y: number, dt: number) {
    if (dt <= 0) return;
    const vel = (x - this.trolleyLast) / dt, accel = (vel - this.trolleyVel) / dt;
    this.trolleyLast = x; this.trolleyVel = vel;
    this.cabVel += (-260 * this.cabLag - 7 * this.cabVel - accel) * dt;
    this.cabLag += this.cabVel * dt;
    this.hookVel += (-(9.8 / 3.4) * this.hookAngle - 0.35 * this.hookVel - accel * 0.9 / 3.4) * dt;
    this.hookAngle += this.hookVel * dt;
    this.place(x, y, this.cabLag, -this.cabLag * 1.3, this.hookAngle);
  }

  /** The drive surging against the ice: lurch, judder, sparks off the locked wheels, then the cut-out. */
  private updateStrain(dt: number) {
    const g = this.game, before = this.strain!, t = (this.strain = before + dt);
    if (t < 0) return;
    const { surges, surge, cut, end } = STRAIN;
    let push = 0;
    for (const s of surges) {
      if (before < s && t >= s) this.surge(s === 0 ? 1 : 0.85);
      const u = t - s;
      if (u >= 0 && u <= surge) push = Math.max(push, THREE.MathUtils.smoothstep(u, 0, 0.07) * (1 - THREE.MathUtils.smoothstep(u, surge * 0.55, surge)));
    }
    let x = CRANE.home + push * 0.055 + push * (Math.sin(t * 232) * 0.011 + Math.sin(t * 383 + 1) * 0.005);
    if (t >= cut) x -= 0.03 * Math.exp(-(t - cut) * 8) * Math.cos((t - cut) * 34);
    if (before < cut && t >= cut) {
      audio.play('crane_stall', { pos: this.railPoint, volume: 1.25 });
      g.fx.flash(this.railPoint, 0xffb267, 26, 7, 0.12);
      this.frozen.shed(2);
    }
    this.swing(x, CRANE.parkY, dt);
    // Sparks pour off the locked wheels while the drive pushes.
    if (push > 0.2) for (const [wx, side] of [[-0.94, -1], [0.94, -1], [-0.94, 1], [0.94, 1]] as const) {
      for (let n = Math.round(push * 3 + Math.random()); n > 0; n--) this.spark(x + wx, side, push);
    }
    this.snowTimer -= dt;
    if (push > 0.3 && this.snowTimer <= 0) {
      this.snowTimer = 0.1;
      const dust = this.railPoint.clone().add(new THREE.Vector3(Math.random() * 2 - 1, -0.20, Math.random() > 0.5 ? 1.08 : -1.08));
      g.fx.shards(dust, 2, g.fx.iceMat, 0.048, 0.7, 0.14);
      g.fx.smoke.spawn(dust, new THREE.Vector3(0, -1.6, 0), WHITE, 0.33, 1.0, 0.6, 1.9, 0.4, 0.34);
    }
    if (t >= end) {
      this.strain = null;
      this.place(CRANE.home, CRANE.parkY, this.cabLag, -this.cabLag * 1.3, this.hookAngle);
      this.rearm();
    }
  }

  /** One surge: the contactor bangs in, the wheels flare, ice shakes loose. */
  private surge(power: number) {
    const g = this.game;
    audio.play('crane_strain', { follow: () => this.railPoint, volume: 1.3 * power, pitch: rnd(0.94, 1.06) });
    for (const side of [-1, 1]) {
      const p = new THREE.Vector3(CRANE.home + rnd(-0.94, 0.94), TROLLEY_Y + 0.12, CRANE.z + side * (CRANE.gauge + 0.2));
      g.fx.flash(p, 0xffa04a, 34 * power, 7.5, 0.16);
      g.fx.sparkBurst(p, { x: 0, y: -0.6, z: side * 0.8 }, 22, 0xffc27a, 7);
    }
    this.frozen.shed(power > 0.9 ? 2 : 1);
  }

  /** a spark off a locked wheel, flung back along the rail and falling all the way to the ice */
  private spark(x: number, side: number, push: number) {
    const g = this.game, back = Math.random() < 0.72 ? -1 : 1;
    const p = new THREE.Vector3(x + back * rnd(0.16, 0.3), TROLLEY_Y + rnd(0.08, 0.24), CRANE.z + side * (CRANE.gauge + rnd(0.02, 0.18)));
    const v = new THREE.Vector3(back * rnd(1.5, 6.5) * push, rnd(-2.2, 1.8), side * rnd(0.9, 3.4));
    g.fx.sparks.spawn(p, v, Math.random() < 0.25 ? HOT : SPARK, rnd(1.0, 1.9), 0.07);
    if (Math.random() < 0.3) g.fx.glow.spawn(p, v.multiplyScalar(0.3), HOT, rnd(0.03, 0.06), rnd(0.08, 0.18), 0, 2, 0, 0.9);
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
    this.game.after(0.1, () => this.frozen.thaw(this.cloud));
  }

  update(dt: number) {
    const g = this.game;
    if (!g.started) return;
    g.handGear.withhold(CRANE_DRIVE, this.fighting);
    const p = g.player.pos;
    const before = this.elapsed;
    this.elapsed += dt;
    this.effects.update(dt);
    this.frozen.update(dt);
    if (this.strain !== null) this.updateStrain(dt);
    else if (this.state !== 'running' && this.state !== 'docked') this.swing(CRANE.home, CRANE.parkY, dt);
    const a = this.consoleApproach;
    const byConsole = !g.player.dead && Math.abs(p.y - a.y) < 0.65 && Math.hypot(p.x - a.x, p.z - a.z) < 1.6;

    switch (this.state) {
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
        if (before < 0.32 && this.elapsed >= 0.32) this.effects.rail(this.railPoint);
        // The console holds on BRAKES RELEASING while the ice comes off the crane.
        if (this.elapsed > 3.1) {
          this.set('ready');
          g.handGear.rearm(CRANE_DRIVE);
          g.hud.objective(this.consoleMarker, '#a9ece7', 'CRANE 2  ·  DRIVE MASTER');
        }
        break;
      case 'running': {
        const t = this.elapsed;
        if (before < 0 && t >= 0) audio.play('crane_drive', { follow: () => this.railPoint, volume: 1.05 });
        if (before < CHEER && t >= CHEER) this.cheer();
        const x = THREE.MathUtils.lerp(CRANE.home, CRANE.dock, THREE.MathUtils.smootherstep(t, 0, 3.3));
        const y = THREE.MathUtils.lerp(CRANE.parkY, CRANE.dockY, THREE.MathUtils.smootherstep(t, 3.15, 5.4));
        for (const joint of [36.15, 40.33]) if (this.trolley.position.x < joint && x >= joint) {
          audio.play('lift_clack', { pos: this.trolley.position, volume: 0.82, pitch: 0.72 });
        }
        this.swing(x, y, dt);
        this.railPoint.x = x;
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
    const toLever = () => {
      if (this.state === 'standby' && !this.card.taken) g.hud.objective(this.consoleMarker, '#a9ece7', 'CRANE 2  ·  DRIVE MASTER');
    };
    const opts = { priority: 'story' as const, valid: () => this.state === 'standby' && g.zone?.id === 'E' };
    g.say('spark', 'There — the amber keycard. In the crane cab, up top.', opts);
    g.say('spark', 'That lever on the gantry runs the crane. Pull it, and bring the cab to us.', { ...opts, onStart: toLever });
    g.after(8, toLever); // the marker still gets there if the line is never said (you walked out)
  }

  dispose() { this.effects.dispose(); this.frozen.dispose(); }
}
