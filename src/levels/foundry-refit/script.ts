import { ring } from './pursuit';
import { BoxGeometry, CylinderGeometry, Mesh, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import type { Enemy } from '../../game/enemies';
import type { Titan } from '../../game/titan';
import { blockoutMaterial, checkerUV } from '../shared/blockout';
import * as L from './layout';

// A shutter spans the actual chord, including the diagonal tunnel and freight sills.
function shutter(g: Game, [a, b]: L.Point[], height: number) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    width = Math.hypot(dx, dz);
  const mesh = new Mesh(checkerUV(new BoxGeometry(width, height, 0.24)), g.mats[blockoutMaterial('interactive')]);
  mesh.position.set(a[0] + dx / 2, height / 2, a[1] + dz / 2);
  mesh.rotation.y = -Math.atan2(dz, dx);
  g.scene.add(mesh);
  const body = g.physics.addStaticBox(mesh.position, new Vector3(width / 2, height / 2, 0.12), mesh.quaternion);
  return (closed: boolean) => {
    if (mesh.visible === closed) return;
    mesh.visible = closed;
    body.setEnabled(closed);
  };
}

export const approach = new Vector3(-75.425, -2.37, -63.721);
const yaw = -2.89;
export class Casting {
  titan?: Titan;
  private gate!: ReturnType<typeof shutter>;
  private seals: ReturnType<typeof shutter>[] = [];
  private lamps: ReturnType<Game['addLamp']>[] = [];
  private inside = false;
  /** over the pad up to the crane cab, which the Titan can't reach: no hiding there */
  private cap?: Mesh;
  private unlocked = false;
  private inbound = false;
  private readonly supplies: { pickup: Game['pickups'][number]; at: Vector3; wait: number }[] = [];
  private gun?: Game['pickups'][number];
  private crawlers: Enemy[] = [];
  private tried = 0;
  constructor(private g: Game) {}
  init() {
    const g = this.g;
    this.gate = shutter(g, L.gate, 12);
    this.seals = [shutter(g, L.returning, 4), shutter(g, L.blue, 5), shutter(g, L.issue, 4)];
    this.cap = new Mesh(checkerUV(new CylinderGeometry(1.34, 1.34, 0.2, 24)), g.mats[blockoutMaterial('interactive')]);
    this.cap.position.set(...L.cabPad[0]).y += 0.1;
    g.scene.add(this.cap);
    this.lock(false);
  }
  start() {
    if (new URLSearchParams(location.search).has('titan')) {
      this.g.player.teleport(approach, yaw);
      // what you would be carrying by now
      this.g.weapons.owned.add('quench');
      this.g.weapons.coolant = this.g.weapons.maxCoolant;
      this.inbound = true;
      this.checkpoint();
    }
  }
  /** The gun is put in your hands as you go under the arch, and again on the casting floor if you got there without it. */
  private issue() {
    const g = this.g,
      w = g.weapons,
      p = g.player.pos;
    if (!w.owned.has('quench')) {
      if (!this.gun) {
        g.addPickup('quench', new Vector3(...L.arch), 0, false);
        this.gun = g.pickups.at(-1)!;
      }
      const past = (g.zone?.id === 'crib' && p.z < L.arch[2] + 0.8) || g.zone?.id === 'cast';
      if (!past) return;
      g.collectPickup(this.gun);
    }
    if (this.gun) {
      this.gun.taken = true;
      this.gun.mesh.removeFromParent();
      g.pickups = g.pickups.filter((x) => x !== this.gun);
      this.gun = undefined;
      g.hud.toast('SPRAY TO FREEZE  ·  THEN SWITCH AND SHATTER', 4);
      if (this.inbound || this.titan) return; // the Titan is lesson enough
      this.crawlers.push(g.spawnEnemy('crawler', new Vector3(...L.firstFreeze[0]), false, undefined, false));
      this.tried = 1;
      g.addPickup('coolant', new Vector3(...L.refill), 50, false);
    }
    if (this.tried === 1 && this.crawlers[0].dead) {
      this.tried = 2;
      for (const at of L.firstFreeze.slice(1)) this.crawlers.push(g.spawnEnemy('crawler', new Vector3(...at), true, undefined, false));
    }
  }
  private checkpoint() {
    this.g.checkpoint.pos.copy(approach);
    this.g.checkpoint.yaw = yaw;
  }
  checkpointAllowed() {
    return !this.titan && !this.inbound;
  }
  private lock(closed: boolean) {
    this.inside = closed;
    for (const seal of this.seals) seal(closed);
    if (this.cap) this.cap.visible = closed;
    const [from] = L.cabPad, { level } = this.g;
    level.lifts = [...level.lifts.filter((l) => l.from !== from), ...(closed ? [] : [{ from, to: L.cabPad[1] }])];
  }
  unlockTraversal() {
    this.unlocked = true;
    this.gate(false);
    this.lock(false);
    return () => {
      this.unlocked = false;
      this.gate(!this.g.flags.has('titan_dead'));
    };
  }
  private deploy() {
    const g = this.g;
    for (const c of this.crawlers) if (!c.dead) g.removeEnemy(c); // until unit 5 clears the hall before you leave it
    this.crawlers.length = 0;
    this.tried = 3;
    const t = (this.titan = g.spawnEnemy('titan', new Vector3(-57, 0.06, -67), true, undefined, false) as Titan);
    t.casting = ring;
    t.hp = t.maxHp = Math.round(t.maxHp * 2.4);
    g.hud.boss('FOUNDRY TITAN', 'HX-8 HEAVY LOADER');
    if (!this.lamps.length) {
      this.lamps = t.rig.lights.map(() =>
        g.addLamp({
          pos: [-57, 7, -67],
          color: 0xffb95c,
          intensity: 200,
          dist: 32,
          spot: { dir: [0, -0.35, 1], angle: 0.36, len: 22 },
        }),
      );
      g.refreshLights();
    }
    t.mode = 'enter';
    t.yaw = Math.PI;
    t.root.rotation.y = t.yaw;
    t.motor.settle();
    audio.play('titan_horn', { pos: t.chest });
    audio.setMusicCue('titan');
    g.fx.addTrauma(0.42);
    for (const [i, feet] of L.stores.entries()) {
      const at = new Vector3(...feet);
      at.y += 0.8;
      const [kind, amount] = ([['cells', 70], ['coolant', 50], ['health', 25]] as const)[i % 3];
      g.addPickup(kind, at, amount, false);
      this.supplies.push({ pickup: g.pickups.at(-1)!, at, wait: 0 });
    }
  }
  update(dt: number) {
    const g = this.g,
      p = g.player.pos;
    if (this.unlocked || g.flags.has('titan_dead') || g.player.dead) return;
    this.issue();
    if (!this.inbound && g.zone?.id === 'tunnel' && p.z < -62 && p.x < -69) {
      this.inbound = true;
      this.checkpoint();
    }
    if (!this.titan && this.inbound && p.x < -68 && p.x > -80 && p.z >= -60 && p.z < -53 && p.y < 3) this.deploy();
    if (!this.titan) return;
    const t = this.titan;
    t.rig.lights.forEach((light, i) => {
      const lamp = this.lamps[i];
      light.lens.getWorldPosition(lamp.pos);
      lamp.def.pos = lamp.pos.toArray();
      lamp.zone = 'cast';
      lamp.def.spot!.dir = light.pivot.getWorldDirection(new Vector3()).negate().toArray();
      lamp.def.intensity = t.mode.endsWith('Wind') ? 480 : 130;
      lamp.on = t.frozen <= 0;
    });
    if (!this.inside && g.zone?.id === 'cast' && (p.x + 74.21) * 0.56 + (p.z + 56.3) * 0.83 > 0.72) this.lock(true);
    for (const s of this.supplies) {
      if (!s.pickup.taken || (s.wait += dt) < 24) continue;
      s.wait = 0;
      s.pickup.taken = false;
      s.pickup.pos.copy(s.at);
      s.pickup.mesh.position.copy(s.at);
      g.scene.add(s.pickup.mesh);
      g.pickups.push(s.pickup);
    }
  }
  onRespawn() {
    if (!this.titan) return;
    const g = this.g;
    g.hud.boss('', '', true);
    this.lamps.forEach((l) => (l.on = false));
    g.removeEnemy(this.titan);
    this.titan = undefined;
    this.lock(false);
    for (const s of this.supplies) {
      s.pickup.taken = true;
      s.pickup.mesh.removeFromParent();
    }
    g.pickups = g.pickups.filter((p) => !this.supplies.some((s) => s.pickup === p));
    this.supplies.length = 0;
    g.weapons.cells = 120;
    g.weapons.lanceAmmo = 6;
    g.weapons.coolant = g.weapons.maxCoolant;
    g.weapons.heat = g.weapons.overheated = 0;
  }
  onEnemyDeath(e: Enemy) {
    if (e !== this.titan) return;
    const g = this.g;
    this.titan = undefined;
    g.hud.boss('');
    this.lamps.forEach((l) => (l.on = false));
    g.fx.explosion(e.chest, 0x9fe8ff, 6);
    g.fx.addTrauma(0.8);
    this.inbound = false;
    g.emit('titan_dead');
    this.gate(false);
    this.lock(false);
    g.checkpoint.pos.set(-44, 0.08, -55);
    g.checkpoint.yaw = -0.9;
    audio.setMusicCue('aftermath');
    g.hud.toast('FREIGHT LIFT  ·  UNLOCKED', 3);
  }
  objective() {
    return this.g.flags.has('titan_dead')
      ? 'Enter the freight lift.'
      : this.titan
        ? 'Destroy the Titan to open the lift.'
        : 'Follow the repair line to the dispatch tunnel.';
  }
}
