import { BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { pins } from './high-layout';
import { at, rad } from './polar';

/** The slab fills the well below the exit. Only the projecting portion of
 * the carriage needs a moving collider. It retracts down, away from feet. */
export class FilterBay {
  private cassette = new Mesh(new BoxGeometry(2.6, 6, 7.1), new MeshStandardMaterial({ color: 0x567479 }));
  private body;
  private catches;
  private fall = 0;
  constructor(private g: Game) {
    const m = this.cassette;
    m.rotation.y = rad(163.4);
    m.position.set(...at(43.5, 163.4, 27));
    // The tread stands proud of the receiving slab after the drop.
    const tread = new Mesh(new BoxGeometry(2.6, .035, 7), new MeshStandardMaterial({color:0xd69a4b}));
    tread.position.y=3;
    m.add(tread);
    const slat = new MeshStandardMaterial({ color: 0xd69a4b });
    for (let y = -2.7; y < 3; y += 0.55) {
      const rib = new Mesh(new BoxGeometry(2.7, 0.13, 6.8), slat);
      rib.position.y = y;
      m.add(rib);
    }
    g.scene.add(m);
    g.tagZone(m, m.position);
    this.body = g.physics.addStaticBox(m.position, new Vector3(1.35, 3, 3.6), m.quaternion);
    this.catches = pins.map((pos, i) => {
      const latch = new Mesh(new BoxGeometry(0.72, 1.1, 1.1), new MeshStandardMaterial({ color: 0xff6720, emissive: 0xff5500, emissiveIntensity: 2 }));
      latch.position.set(...pos);
      latch.rotation.y = rad(i ? 161 : 155);
      g.scene.add(latch);
      g.tagZone(latch, latch.position);
      const collider = g.physics.addStaticBox(latch.position, new Vector3(0.36, 0.55, 0.55), latch.quaternion, {
        onHit: () => {
          if (!g.flags.has('walls_a_clear') || !g.flags.has('walls_b_clear') || g.flags.has('pin' + i)) return;
          g.flags.add('pin' + i);
          g.emit('filter_release');
          audio.play('canister_burst', { pos: latch.position, pitch: 1.5, volume: 0.5 });
          latch.material.emissiveIntensity = 0;
          latch.material.color.setHex(0x283338);
          collider.setEnabled(false);
        },
      });
      return { latch, collider };
    });
  }
  get target() {
    return pins.findIndex((_, i) => !this.g.flags.has('pin' + i));
  }
  get down() {
    return this.fall === 1;
  }
  tick(dt: number) {
    if (this.down || this.target !== -1 || !this.g.flags.has('filter_clear')) return;
    this.lay(Math.min(1, this.fall + dt * 1.1));
    if (this.down) {
      audio.play('gate_stop', { pos: this.cassette.position });
      this.g.fx.addTrauma(0.28);
    }
  }
  lay(f: number) {
    this.fall = f;
    this.cassette.position.y = 27 - 6.008 * f * f;
    this.body.setTranslation(this.cassette.position);
    this.body.setEnabled(f < 1);
    for (const { latch, collider } of this.catches) {
      latch.visible = f === 0;
      collider.setEnabled(f === 0 && latch.material.emissiveIntensity > 0);
    }
  }
  unlock() {
    const old = this.fall;
    this.lay(1);
    return () => this.lay(old);
  }
}
