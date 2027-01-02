// The station's made daylight: strips in the ceiling that come on ahead of you and go out behind, on the way home only.
import { BoxGeometry, Color, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import { along, at, bearing } from './layout';

const DAY = new Color(0xffdca6);
interface Strip { pos: Vector3; mat: MeshStandardMaterial; lamp: ReturnType<Game['addLamp']>; level: number; leg: 0 | 1; s: number }

export class Morning {
  private strips: Strip[] = [];
  private mode: 'off' | 'home' | 'doors' = 'off';
  constructor(private g: Game) {
    // Leg 0: down your street to the door. Leg 1: back past the arch, up the ramp and round to the bridge.
    along(39, 246, 330, 16.9, 16.9, 7).forEach((p, i) => this.strip(p, 0, i * 7));
    const up: V3[] = [...along(24.8, 240, 260, 19.3, 19.3, 10), ...along(18.9, 264, 330, 18, 24.5, 13), ...along(25.5, 342, 390, 25.3, 25.3, 12)];
    up.forEach((p, i) => this.strip(p, 1, i));
  }
  private strip([x, y, z]: V3, leg: 0 | 1, s: number) {
    const mat = new MeshStandardMaterial({ color: 0x15120d, emissive: DAY, emissiveIntensity: 0.02 });
    const mesh = new Mesh(new BoxGeometry(3.4, 0.07, 0.7), mat);
    mesh.position.set(x, y, z); mesh.rotation.y = bearing(x, z) * Math.PI / 180;
    this.g.scene.add(mesh);
    const lamp = this.g.addLamp({ pos: [x, y - 0.5, z], color: DAY.getHex(), intensity: 0, dist: 12 });
    lamp.on = false;
    this.strips.push({ pos: new Vector3(x, y, z), mat, lamp, level: 0, leg, s });
  }
  /** `home`: leading you to your door. `doors`: leading you to the sealed doors. `off`: HALCYON has given up on you. */
  set(mode: 'off' | 'home' | 'doors') { this.mode = mode; }
  update(dt: number) {
    const p = this.g.player.pos, mine = bearing(p.x, p.z), high = p.y > 11, onStreet = high && Math.hypot(p.x, p.z) > 31;
    for (const s of this.strips) {
      let want = 0;
      if (this.mode === 'home' && s.leg === 0) { const ahead = bearing(s.pos.x, s.pos.z) - (onStreet ? mine : 238); want = ahead > -9 && ahead < 27 ? 1 : 0; }
      if (this.mode === 'doors') want = s.pos.distanceTo(p) < (s.leg ? 24 : 9) ? 1 : 0;
      if (this.mode === 'off' && s.level === 0) continue;
      s.level += (want - s.level) * (1 - Math.exp(-dt * (this.mode === 'off' ? 14 : 2.4)));
      if (s.level < 0.004 && !want) s.level = 0;
      s.mat.emissiveIntensity = 0.02 + s.level * 3.2;
      s.lamp.on = s.level > 0.02; s.lamp.def.intensity = 42 * s.level;
    }
  }
}
export const bunkView = at(52, 318.9, 13.4);
