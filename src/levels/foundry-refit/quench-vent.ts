import { SHEET } from '../../render/materials/sheet-ice';
import {
  PlaneGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  ConeGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  DoubleSide,
  AdditiveBlending,
} from 'three';
import { hash } from '../kit/paint';

// The effect follows the six 120 ms pulses in fitPipe. Restore the scar without replaying the blast.
export class Vent extends Group {
  flags?: Set<string>;
  private elapsed = 0;
  private broken = false;
  private patch: Mesh;
  private scar = new Group();
  private jets = new Group();
  private mist = new Group();
  constructor() {
    super();
    const dark = new MeshStandardMaterial({ color: 0x17191c, roughness: 0.9 });
    const edge = new MeshStandardMaterial({ color: 0x98b3bd, metalness: 0.48, side: DoubleSide });
    const mouth = new Mesh(new SphereGeometry(0.29, 14, 8), dark);
    mouth.position.set(0, -0.54, -0.31);
    mouth.scale.set(1, 0.39, 0.94);
    mouth.rotation.x = 0.5;
    this.scar.add(mouth);
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI * 2) / 11;
      const tooth = new Mesh(new ConeGeometry(0.095, 0.13 + 0.23 * hash(i), 4, 1, true), edge);
      tooth.position.set(0.24 * Math.cos(a), -0.62 + 0.1 * Math.sin(a), -0.33 + 0.158 * Math.sin(a));
      tooth.rotation.set(2.58, 0, Math.cos(a) * 0.85);
      this.scar.add(tooth);
    }
    // The same refracting ice as the drips. Feed its shader distance to the splashed edge, depth and milkiness.
    const fan = new PlaneGeometry(6, 6, 36, 36).rotateX(-Math.PI / 2);
    const { position, uv } = fan.attributes,
      colors = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i),
        a = Math.atan2(z, x);
      const r = Math.min(1, Math.hypot(x, z) / (2.43 + 0.21 * Math.sin(7 * a) + 0.18 * Math.cos(17 * a)));
      position.setY(i, 0.012 + 0.035 * (1 - r));
      uv.setXY(i, x, -z);
      colors.push(Math.min(1, 2.6 * (1 - r)), 0.86 - 0.51 * r, 0.29 + 0.38 * hash(i));
    }
    fan.setAttribute('color', new Float32BufferAttribute(colors, 3));
    this.patch = new Mesh(fan);
    this.patch.userData.mat = SHEET;
    this.patch.position.y = -4.5;
    this.scar.add(this.patch);
    const mist = new MeshBasicMaterial({ color: 0xb5eaff, transparent: true, opacity: 0.054, depthWrite: false, blending: AdditiveBlending });
    const drop = new SphereGeometry(1, 8, 6);
    for (let i = 0; i < 8; i++) this.mist.add(new Mesh(drop, mist));
    for (let i = 0; i < 13; i++) {
      const jet = new Mesh(
        drop,
        new MeshBasicMaterial({ color: 0xbfecff, transparent: true, opacity: 0.23, depthWrite: false, blending: AdditiveBlending }),
      );
      jet.scale.set(0.09, 0.58, 0.09);
      this.jets.add(jet);
    }
    this.add(this.scar, this.mist, this.jets);
    this.scar.visible = this.jets.visible = false;
    this.userData.noShadow = true;
    this.tick(0);
  }
  restore(flags: Set<string>) {
    this.flags = flags;
    this.broken = flags.has('pipe_burst');
    this.elapsed = 1;
    this.tick(0);
  }
  tick(dt: number) {
    this.elapsed += dt;
    if (this.flags?.has('pipe_burst') && !this.broken) {
      this.broken = true;
      this.elapsed = 0;
    }
    this.scar.visible = this.broken;
    this.patch.scale.setScalar(Math.min(1, Math.max(0.001, (this.elapsed - 0.14) * 1.92)));
    this.jets.visible = this.broken && this.elapsed < 0.72;
    this.mist.visible = !this.broken;
    if (this.mist.visible)
      this.mist.children.forEach((m, i) => {
        const t = (this.elapsed * 0.83 + i / 8) % 1;
        m.position.set(0.52 + t * 0.79, 0.36 + 0.74 * t, -0.51 - 0.13 * Math.sin(t * 7));
        m.scale.setScalar(0.158 * Math.sin(t * Math.PI));
      });
    if (this.jets.visible)
      this.jets.children.forEach((m, i) => {
        const t = (this.elapsed * 1.55 + i / 13) % 1;
        m.position.set((hash(i) - 0.5) * t, -0.77 - t * 3.22, -0.25 + (hash(3, i) - 0.5) * t);
        m.scale.y = Math.min(0.76, 4.47 + m.position.y);
      });
  }
}
