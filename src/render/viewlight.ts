// Lighting for the first-person weapons. They render in their own scene (own FOV, never clip into walls), so they can't
// see the level's lights. Instead of a fixed studio rig, every frame this mirrors the lights that actually reach your
// eye into the weapon scene, at their true position relative to the camera: walk under a sodium lamp and the barrel
// picks up orange from above; a red lockdown beacon sweeps across the receiver; step behind a door and the light that
// was on the gun fades as the wall cuts it off. The zone's sky/ground fill comes along (re-aimed to camera space), and
// reflections dim in dark places so the gun doesn't glow in a black corridor.
import * as THREE from 'three';

const N = 6;                 // mirrored lights (fixed count: changing it would recompile every weapon shader)
const OCCLUDED = 0.18;       // how much of a light still reaches the gun round a corner (bounce, not black)
const MIN_FILL = 0.12;       // never pitch black: your eyes adapt, and you need to read your weapon
const _eye = new THREE.Vector3(), _inv = new THREE.Matrix4(), _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _t = new THREE.Vector3();

type Source = THREE.PointLight | THREE.SpotLight;
interface Pick { l: Source; cone: number; score: number }

export class ViewLight {
  private hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0);
  private lights: THREE.PointLight[] = [];
  private vis = new WeakMap<Source, number>();
  private picks: Pick[] = [];
  /** 0..~2: how much light is falling on the weapon right now (for anything else that wants to react to it) */
  level = 0;

  constructor(private scene: THREE.Scene, private envBase = 0.45) {
    scene.add(this.hemi);
    for (let i = 0; i < N; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); scene.add(l); this.lights.push(l); }
  }

  /**
   * cam: the world camera. sources: every light in the world that could matter. worldHemi: the zone's ambient fill.
   * los(a, b): true when nothing solid lies between a and b. skipNear: ignore lights closer than this (the muzzle flash,
   * which the weapon scene lights itself).
   */
  update(dt: number, cam: THREE.Camera, sources: Source[], worldHemi: THREE.HemisphereLight, los: (a: THREE.Vector3, b: THREE.Vector3) => boolean, skipNear = 0.9) {
    cam.updateMatrixWorld();
    cam.getWorldPosition(_eye);
    _inv.copy(cam.matrixWorld).invert();
    cam.getWorldQuaternion(_q).invert();

    // ambient: same sky/ground colours as the zone, with "up" expressed in camera space
    this.hemi.color.copy(worldHemi.color); this.hemi.groundColor.copy(worldHemi.groundColor);
    this.hemi.position.set(0, 1, 0).applyQuaternion(_q);

    // rank every lit source by the irradiance it puts on your eye (three.js' own punctual falloff + spot cone)
    this.picks.length = 0;
    for (const l of sources) {
      if (l.intensity <= 0 || !l.visible) continue;
      const dist = _d.copy(l.position).sub(_eye).length();
      if (dist < skipNear) continue;
      if (l.distance > 0 && dist >= l.distance) continue;
      const win = l.distance > 0 ? Math.max(0, 1 - (dist / l.distance) ** 4) ** 2 : 1;
      let cone = 1;
      if (l instanceof THREE.SpotLight) {
        _t.copy(l.target.position).sub(l.position).normalize();
        const c = -_d.normalize().dot(_t), outer = Math.cos(l.angle), inner = Math.cos(l.angle * (1 - l.penumbra));
        cone = THREE.MathUtils.smoothstep(c, outer, inner);
        if (cone <= 0) continue;
      }
      const k = win * cone / Math.max(dist * dist, 0.25);
      const lum = l.color.r * 0.3 + l.color.g * 0.59 + l.color.b * 0.11;
      this.picks.push({ l, cone, score: l.intensity * k * lum });
    }
    this.picks.sort((a, b) => b.score - a.score);

    let level = worldHemi.intensity * 0.5;
    for (let i = 0; i < N; i++) {
      const vm = this.lights[i], p = this.picks[i];
      if (!p) { vm.intensity = 0; continue; }
      const l = p.l;
      // a wall between you and the lamp: the light on the gun eases away rather than snapping off
      const want = los(_eye, l.position) ? 1 : OCCLUDED;
      const v0 = this.vis.get(l) ?? want, v = v0 + (want - v0) * Math.min(1, dt * 7);
      this.vis.set(l, v);
      vm.position.copy(l.position).applyMatrix4(_inv);
      vm.color.copy(l.color); vm.distance = l.distance; vm.decay = l.decay;
      // spots become points carrying their cone factor at the eye (the gun is too small for the cone edge to cross it)
      vm.intensity = l.intensity * v * p.cone;
      level += p.score * v;
    }
    this.hemi.intensity = Math.max(MIN_FILL, worldHemi.intensity);
    this.level += (level - this.level) * Math.min(1, dt * 6);
    // reflections follow how lit the place is: bright in a lit hall, a dull sheen in the dark
    this.scene.environmentIntensity = this.envBase * THREE.MathUtils.clamp(0.2 + this.level * 0.7, 0.2, 1);
  }
}
