// Pickup models. Each reads at a glance: HEALTH = white medkit + green cross, AMMO = dark energy-cell pack + amber bolt,
// KEYCARD = big glowing card with a light beam and orbiting rings (nothing else in the level looks like it).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../render/models';
import type { ShadowShape } from '../render/moving-shadows';

const emi = (c: number, k = 3) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: k, toneMapped: false });
const hdr = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k);

let glowTex: THREE.CanvasTexture | null = null;
function radial() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}
export function halo(color: number, size: number, k = 2, opacity = 0.55) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(), color: hdr(color, k), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity, toneMapped: false }));
  s.scale.setScalar(size); s.userData.treatAsOpaque = true; return s; // light in air covers nothing: no second draw for ambient occlusion
}
function icon(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, color: number, k = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  x.fillStyle = x.strokeStyle = '#fff'; draw(x);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: hdr(color, k), transparent: true, depthWrite: false, toneMapped: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
/** put a decal on both faces of a spinning object */
function bothFaces(g: THREE.Group, mk: () => THREE.Mesh, z: number) {
  const a = mk(), back = a.geometry.clone().rotateY(Math.PI).translate(0, 0, -z);
  a.geometry = mergeGeometries([a.geometry.translate(0, 0, z), back]); g.add(a);
  a.userData.treatAsOpaque = true; // it lies on the case and is shaded with it
}

const healthBody = [0.42, 0.3, 0.26] as const;
const healthHandle = [0.16, 0.05, 0.06] as const;
const healthHandleY = 0.17;
const ammoBody = [0.4, 0.22, 0.28] as const;
const shadowBox = ([x, y, z]: readonly [number, number, number], yOffset = 0): ShadowShape => ({
  halfSize: [x / 2, y / 2, z / 2], center: [0, yOffset, 0], box: true,
});
export const LOOT_SHADOWS = {
  health: { shapes: [shadowBox(healthBody), shadowBox(healthHandle, healthHandleY)] },
  cells: { shapes: [shadowBox(ammoBody)] },
};

export function healthPickup(steel: THREE.Material): THREE.Object3D {
  const g = new THREE.Group();
  const GREEN = 0x2cff8a;
  const body = new THREE.Mesh(new RoundedBoxGeometry(...healthBody, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0xe9eff2, roughness: 0.35, metalness: 0.05 }));
  g.add(body);
  const handle = new THREE.Mesh(new RoundedBoxGeometry(...healthHandle, 2, 0.02), steel); handle.position.y = healthHandleY; g.add(handle);
  bothFaces(g, () => icon(0.22, 0.22, (x) => { x.fillRect(46, 14, 36, 100); x.fillRect(14, 46, 100, 36); }, GREEN, 4), 0.135);
  g.add(halo(GREEN, 1.15, 2, 0.5));
  return g;
}

export function ammoPickup(steel: THREE.Material): THREE.Object3D {
  const g = new THREE.Group();
  const AMBER = 0xffb020;
  const body = new THREE.Mesh(new RoundedBoxGeometry(...ammoBody, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x23282e, roughness: 0.5, metalness: 0.7 }));
  g.add(body);
  const bandMaterial = emi(AMBER, 3);
  g.add(new THREE.Mesh(mergeGeometries([-0.14, 0.14].map((x) => new THREE.BoxGeometry(0.04, 0.23, 0.29).translate(x, 0, 0))), bandMaterial));
  g.add(new THREE.Mesh(mergeGeometries([-0.07, 0, 0.07].map((x) => new THREE.CylinderGeometry(0.025, 0.025, 0.07, 8).translate(x, 0.145, 0))), steel));
  bothFaces(g, () => icon(0.14, 0.18, (x) => { x.beginPath(); x.moveTo(74, 6); x.lineTo(30, 70); x.lineTo(62, 70); x.lineTo(50, 122); x.lineTo(100, 52); x.lineTo(66, 52); x.closePath(); x.fill(); }, AMBER, 4), 0.145);
  g.add(halo(AMBER, 1.05, 2, 0.5));
  return g;
}

/** A weapon on show: its viewmodel at rest, one mesh per material. Nothing on it moves, so nothing needs a draw of its own. */
export function restingWeapon(viewmodel: THREE.Object3D): THREE.Group {
  const kit = new Kit(), home = viewmodel.matrixWorld.clone().invert();
  const walk = (o: THREE.Object3D) => {
    if (o !== viewmodel && !o.visible) return;
    if (o instanceof THREE.Mesh) kit.add(o.material, o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(home));
    o.children.forEach(walk);
  };
  walk(viewmodel);
  return kit.group(null);
}

export const batchableDrop = (kind: string): kind is 'health' | 'cells' => kind === 'health' || kind === 'cells';
type DropPose = { kind: string; drop: boolean; mesh: THREE.Object3D };
type DropPart = { mesh: THREE.InstancedMesh; billboardSize?: number };
type DropBatch = { parts: DropPart[]; capacity: number; count: number };

/** Shared medkit and cell meshes for combat drops. The simulated pickup still owns its independent pose and lifetime. */
export class DropModels {
  private batches = new Map<string, DropBatch>();
  private matrix = new THREE.Matrix4();
  private scale = new THREE.Vector3();

  constructor(private scene: THREE.Scene, private steel: THREE.Material) {}

  private instance(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], capacity: number) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.name = 'Combat loot';
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(mesh);
    return mesh;
  }

  private create(kind: 'health' | 'cells') {
    const model = kind === 'health' ? healthPickup(this.steel) : ammoPickup(this.steel);
    const capacity = 32, kit = new Kit(), parts: DropPart[] = [];
    model.updateMatrixWorld(true);
    for (const part of model.children) {
      if (part instanceof THREE.Sprite) {
        const { color, map, opacity, blending, depthWrite, toneMapped } = part.material;
        const material = new THREE.MeshBasicMaterial({ color, map, opacity, blending, depthWrite, toneMapped, transparent: true });
        parts.push({ mesh: this.instance(new THREE.PlaneGeometry(1, 1), material, capacity), billboardSize: part.scale.x });
        parts.at(-1)!.mesh.userData.treatAsOpaque = true;
      } else if (part instanceof THREE.Mesh) kit.add(part.material, part.geometry.clone().applyMatrix4(part.matrixWorld));
    }
    for (const piece of kit.into()) {
      const mesh = this.instance(piece.geometry, piece.material, capacity); parts.push({ mesh });
      mesh.userData.treatAsOpaque = (piece.material as THREE.Material).transparent;
    }
    const batch = { parts, capacity, count: 0 };
    this.batches.set(kind, batch);
    return batch;
  }

  /** Make both before the first one drops: their shaders are then ready with the level's. */
  rehearse() { for (const kind of ['health', 'cells'] as const) if (!this.batches.has(kind)) this.create(kind); }

  update(pickups: DropPose[], camera: THREE.Camera) {
    for (const batch of this.batches.values()) batch.count = 0;
    for (const { kind, drop, mesh: pose } of pickups) {
      if (!drop || !batchableDrop(kind) || !pose.visible) continue;
      const batch = this.batches.get(kind) ?? this.create(kind);
      if (batch.count === batch.capacity) {
        batch.capacity *= 2;
        for (const part of batch.parts) {
          const old = part.mesh;
          part.mesh = this.instance(old.geometry, old.material, batch.capacity);
          part.mesh.instanceMatrix.array.set(old.instanceMatrix.array);
          old.removeFromParent();
          old.dispose();
        }
      }
      pose.updateMatrix();
      for (const { mesh, billboardSize } of batch.parts) {
        const matrix = billboardSize === undefined ? pose.matrix : this.matrix.compose(pose.position, camera.quaternion,
          this.scale.copy(pose.scale).multiplyScalar(billboardSize));
        mesh.setMatrixAt(batch.count, matrix);
      }
      batch.count++;
    }
    for (const { count, parts } of this.batches.values()) for (const { mesh } of parts) {
      mesh.count = count;
      if (count) mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

/** NOVA SHELLS: a squat hazard-striped cradle with three fat shells standing in it, cores glowing ice-blue */
export function shellsPickup(steel: THREE.Material, hazard: THREE.Material): THREE.Object3D {
  const g = new THREE.Group(), BLUE = 0x9fd8ff;
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.1, 0.2, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x23282e, roughness: 0.5, metalness: 0.7 }));
  base.position.y = -0.1; g.add(base);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.03, 0.205), hazard); stripe.position.y = -0.07; g.add(stripe);
  const core = emi(BLUE, 4);
  for (const x of [-0.14, 0, 0.14]) {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 12), steel); shell.position.set(x, 0.05, 0); g.add(shell);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), core); cap.position.set(x, 0.15, 0); g.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 12), core); band.position.set(x, 0.02, 0); g.add(band);
  }
  g.add(halo(BLUE, 1.05, 2, 0.5));
  return g;
}

/** COOLANT: a frosted flask in a steel frame, for the quench gun */
export function coolantPickup(steel: THREE.Material): THREE.Object3D {
  const g = new THREE.Group(), ICE = 0xbfeeff;
  const flask = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.2, 6, 16), emi(ICE, 1.6)); g.add(flask);
  for (const y of [-0.14, 0.14]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.04, 16), steel); band.position.y = y; g.add(band); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.1, 12), steel); neck.position.y = 0.24; g.add(neck);
  g.add(halo(ICE, 1.05, 2, 0.5));
  return g;
}

let beamTex: THREE.CanvasTexture | null = null;
function beamTexture() {
  if (beamTex) return beamTex;
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  return (beamTex = new THREE.CanvasTexture(c));
}

const cardFrame = [0.56, 0.36, 0.03] as const;
const cardInset = [0.48, 0.28, 0.04] as const;
export const CARD_SHADOW = { shapes: [shadowBox(cardFrame), shadowBox(cardInset)] };

export function cardPickup(key: { color: number; glyph: string }, beacon = true): THREE.Object3D {
  const g = new THREE.Group();
  const col = key.color, which = key.glyph === '●' ? 'circle' : 'triangle';
  const frame = new THREE.Mesh(new RoundedBoxGeometry(...cardFrame, 3, 0.02), emi(col, 1.8)); g.add(frame);
  const inset = new THREE.Mesh(new RoundedBoxGeometry(...cardInset, 3, 0.015), new THREE.MeshStandardMaterial({ color: 0x06090c, roughness: 0.3, metalness: 0.6 })); g.add(inset);
  // glyph + colour match the door it opens (blue = circle, amber = triangle)
  bothFaces(g, () => icon(0.24, 0.24, (x) => {
    x.lineWidth = 12; x.beginPath();
    if (which === 'circle') x.arc(64, 64, 42, 0, Math.PI * 2); else { x.moveTo(64, 18); x.lineTo(108, 102); x.lineTo(20, 102); x.closePath(); }
    x.stroke();
  }, col, 1.6), 0.022);
  if (!beacon) return g;
  for (const [tilt, r] of [[1.2, 0.5], [-1.2, 0.62]] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 48), emi(col, 1.8)); ring.rotation.x = tilt; g.add(ring);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({ map: beamTexture(), color: hdr(col, 1.6), transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false }));
  g.add(beam);
  g.add(halo(col, 2.4, 2.2, 0.6));
  g.scale.setScalar(1.35);
  return g;
}
