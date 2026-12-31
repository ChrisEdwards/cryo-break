// A warning painted on the floor where something heavy is about to land: a ring at the edge of the danger, and a second one
// closing on it that reaches it as the blow does. It is laid segment by segment on what is really there, so on a narrow
// walk it stops at the edge instead of floating out over the drop.
import * as THREE from 'three';
import { Q_WORLD, type Physics } from './physics';

const N = 48, RINGS = 3, DOWN = new THREE.Vector3(0, -1, 0);
const _p = new THREE.Vector3();

export class GroundMark {
  readonly mesh: THREE.Mesh;
  private pos: THREE.BufferAttribute; private col: THREE.BufferAttribute; private tint = new THREE.Color();
  private laid = new THREE.Vector3(Infinity, 0, 0); private floor = new Float32Array(N * RINGS).fill(-Infinity); private reach = new Float32Array(N); private laidAt = -1;
  constructor(private physics: Physics, scene: THREE.Object3D, public radius: number, private color = 0xff5a26) {
    const g = new THREE.BufferGeometry(), index: number[] = [];
    this.pos = new THREE.BufferAttribute(new Float32Array(N * RINGS * 12), 3); this.col = new THREE.BufferAttribute(new Float32Array(N * RINGS * 12), 3);
    for (let i = 0; i < N * RINGS; i++) { const a = i * 4; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.mesh.frustumCulled = false; this.mesh.userData.noShadow = true; this.mesh.userData.noDebris = true; this.mesh.renderOrder = 8;
    scene.add(this.mesh); // in view and black from the start, so its shader is compiled long before it is needed
  }
  /** for the next blow */
  aim(radius: number) { this.radius = radius; this.laid.set(Infinity, 0, 0); this.laidAt = -1; }
  hide() { this.mesh.visible = false; }
  /** `k` 0..1: how near the blow is. `locked`: it won't move again */
  update(at: THREE.Vector3, k: number, locked: boolean, now: number) {
    this.mesh.visible = true;
    const R = this.radius, closing = R * (1 + 0.9 * (1 - k) ** 1.4), moved = this.laid.distanceToSquared(at) > 0.0025;
    if (moved) this.laid.copy(at);
    const pulse = locked ? 0.75 + 0.25 * Math.sin(now * 38) : 0.6, rings = [
      [R - 0.07, R + 0.07, 1.5 * pulse, 0.86], // the edge of it, in dashes
      [closing - 0.045, closing + 0.045, 1.1 * k, 1],
      [R * 0.2, R - 0.12, (locked ? 0.12 : 0.06) * pulse, 1], // the ground inside, faintly lit
    ] as const;
    this.tint.set(this.color);
    // the closing ring is a new size every frame, so its floor is felt for every frame; the others only when it moves
    for (let r = 0; r < RINGS; r++) {
      const [inner, outer, bright, dash] = rings[r]!, feel = moved || r === 1 || this.laidAt < 0;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + dash) / N) * Math.PI * 2, n = r * N + i, am = (a0 + a1) / 2;
        if (feel) {
          // both edges of the piece have to be on the floor
          const y = (d: number) => {
            const f = this.physics.ray(_p.set(at.x + Math.cos(am) * d, at.y + 0.5, at.z + Math.sin(am) * d), DOWN, 0.95, Q_WORLD);
            return f && f.dist > 0.2 ? f.point.y : -Infinity; // starting inside a rail or a wall is no floor
          };
          if (r === 2) { // the lit ground runs out as far as there is ground
            let d: number = outer; while (d > inner + 0.1 && y(d) === -Infinity) d -= 0.12;
            this.reach[i] = d; this.floor[n] = y(d);
          } else { const o = y(outer), q = y(inner); this.floor[n] = Math.min(o, q) === -Infinity ? -Infinity : Math.max(o, q); }
        }
        const y = this.floor[n]!, on = y > -Infinity ? bright : 0;
        const far = r === 2 ? this.reach[i]! : outer;
        for (const [j, a, d] of [[0, a0, inner], [1, a0, far], [2, a1, inner], [3, a1, far]] as const) {
          const v = n * 4 + j, lit = on * (r === 2 ? (j % 2 ? 0.15 + 0.85 * far / outer : 0.15) : 1);
          this.pos.setXYZ(v, at.x + Math.cos(a) * d, on ? y + 0.035 : at.y, at.z + Math.sin(a) * d);
          this.col.setXYZ(v, this.tint.r * lit, this.tint.g * lit, this.tint.b * lit);
        }
      }
    }
    this.laidAt = now; this.pos.needsUpdate = this.col.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

/** The shadow of something big coming down: wide and faint while it is high, small and black as it arrives. Laid on whatever
 *  is under it, to the edge of a ledge and no further. The lamps' own shadows of it fall where the lamps put them; this one
 *  says where IT will be. */
export class FallShadow {
  readonly mesh: THREE.Mesh;
  private pos = new THREE.BufferAttribute(new Float32Array((N + 1) * 3), 3); private col = new THREE.BufferAttribute(new Float32Array((N + 1) * 4), 4);
  constructor(private physics: Physics, scene: THREE.Object3D) {
    const g = new THREE.BufferGeometry(), index: number[] = [];
    for (let i = 0; i < N; i++) index.push(0, 1 + (i + 1) % N, 1 + i);
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    this.mesh.frustumCulled = false; this.mesh.userData.noShadow = true; this.mesh.userData.noDebris = true; this.mesh.renderOrder = 9; // over the warning's glow: a dark core that closes in it
    scene.add(this.mesh);
  }
  /** `feet`: where its soles are; `size`: its half width, m */
  update(feet: THREE.Vector3, size: number) {
    const under = this.physics.ray(_p.copy(feet).setY(feet.y + 0.3), DOWN, 16, Q_WORLD);
    if (!under) { this.hide(); return; }
    this.mesh.visible = true;
    const h = Math.max(0, feet.y - under.point.y), y = under.point.y, near = Math.max(0, 1 - h / 11), R = size * (1 + 0.09 * h), dark = 0.1 + 0.86 * near ** 1.6;
    this.pos.setXYZ(0, feet.x, y + 0.045, feet.z); this.col.setXYZW(0, 0, 0, 0, dark);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      let d = R, floor = -Infinity;
      for (; d > 0.2; d -= R / 7) {
        const f = this.physics.ray(_p.set(feet.x + c * d, y + 0.5, feet.z + s * d), DOWN, 0.95, Q_WORLD);
        if (f && f.dist > 0.2) { floor = f.point.y; break; }
      }
      if (floor === -Infinity) { d = 0; floor = y; }
      this.pos.setXYZ(i + 1, feet.x + c * d, floor + 0.045, feet.z + s * d);
      this.col.setXYZW(i + 1, 0, 0, 0, dark * Math.min(1, 1.5 * Math.max(0, 1 - d / R))); // soft at its own edge, cut hard at a ledge's
    }
    this.pos.needsUpdate = this.col.needsUpdate = true;
  }
  hide() { this.mesh.visible = false; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
