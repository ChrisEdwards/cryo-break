import { sheetIceMaterial } from '../../render/materials/sheet-ice';
import {
  ShaderMaterial,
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

export const coldWisp = () => new Mesh(new SphereGeometry(1, 16, 12), new ShaderMaterial({
    uniforms: { age: { value: 0 } },
    transparent: true, blending: AdditiveBlending, depthWrite: false,
    vertexShader: `
      varying vec3 local, eye;
      void main() {
        local = position;
        eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float age;
      varying vec3 local, eye;
      void main() {
        vec3 ray = normalize(local-eye);
        float stepSize = max(0., -2.*dot(local,ray))/12.;
        float fog = 0.;
        for(int i=0;i<12;i++) {
          vec3 q = local + ray * ((float(i)+.5)*stepSize);
          float t = (q.y+1.)*.5;
          float phase = t*11. - age*3.;
          vec2 offset = q.xz - vec2(.16*sin(phase)+.36*t, .2*cos(phase*1.4))*t;
          float eddy = sin(phase+q.z*7.)*cos(q.x*9.-age);
          float r = .09+t*(.46+.23*eddy);
          fog += exp(-dot(offset,offset)/(r*r)) * max(0.,1.-dot(q,q))*(1.-t);
        }
        gl_FragColor = vec4(.48,.82,1.,min(.68,fog*stepSize*2.4));
      }`,
  }));

// The effect follows the six 120 ms pulses in fitPipe. Restore the scar without replaying the blast.
export class Vent extends Group {
  flags?: Set<string>;
  private elapsed = 0;
  private broken = false;
  private patch: Mesh;
  private scar = new Group();
  private jets = new Group();
  private mist = coldWisp();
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
    this.patch = new Mesh(fan, sheetIceMaterial());
    this.patch.position.y = -4.5;
    this.scar.add(this.patch);
    this.mist.position.set(0.56, 1.03, -0.51);
    this.mist.scale.set(0.77, 0.76, 0.62);
    this.mist.userData.treatAsOpaque = true;
    const drop = new SphereGeometry(1, 8, 6);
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
    this.mist.material.uniforms.age.value = this.elapsed;
    if (this.jets.visible)
      this.jets.children.forEach((m, i) => {
        const t = (this.elapsed * 1.55 + i / 13) % 1;
        m.position.set((hash(i) - 0.5) * t, -0.77 - t * 3.22, -0.25 + (hash(3, i) - 0.5) * t);
        m.scale.y = Math.min(0.76, 4.47 + m.position.y);
      });
  }
}
