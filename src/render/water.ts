import * as THREE from 'three';
import type { V3 } from '../game/level';
import { condensationFragment, tankFragment, waterFlowFragment, waterFlowVertex, wetSurfaceVertex } from './water-shaders';

export interface WaterTankDef {
  id: string;
  /** Centre of the fill plane. Outline is a simple polygon in local X/Z, in metres. */
  pos: V3;
  outline: [number, number][];
  depth: number;
  yaw?: number;
  frozen?: boolean;
  tint?: number;
  seed?: number;
  /** Position of the overhead strip relative to the fill plane, in tank space. */
  light?: V3;
  lightColor?: number;
}

export interface WaterFlowDef {
  kind: 'drip' | 'trickle' | 'mist';
  /** World-space endpoints. For mist, the endpoint controls the drift. */
  from: V3;
  to: V3;
  /** Diameter of a drop or stream, or the scale of a mist plume, in metres. */
  width?: number;
  tint?: number;
  opacity?: number;
  /** Landing tank, if it should show ripples at to. */
  tank?: string;
  period?: number;
  phase?: number;
  /** Mist plumes that share a visibility zone and can be drawn together. */
  mistBatch?: string;
}

export interface CondensationDef {
  /** Centre of the glass. Local +Z faces the cold side. Add physical glazing collision separately. */
  pos: V3;
  size: [number, number];
  yaw?: number;
  amount?: number;
  /** Seconds for film to spread from the edges after this level starts. Omit for existing film. */
  growSeconds?: number;
  tint?: number;
  seed?: number;
}

export interface WaterEffectsDef {
  tanks: WaterTankDef[];
  flows: WaterFlowDef[];
  panes: CondensationDef[];
}

function material(
  vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>,
  options: THREE.ShaderMaterialParameters = {},
) {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms },
    ...options,
  });
}

function fillGeometry(outline: WaterTankDef['outline']) {
  return new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))))
    .rotateX(-Math.PI / 2);
}

function linerGeometry(fill: THREE.BufferGeometry, outline: WaterTankDef['outline'], depth: number) {
  const bottom = fill.toNonIndexed().translate(0, -depth, 0);
  const src = bottom.getAttribute('position');
  const xyz = Array.from(src.array);
  for (let i = 0; i < outline.length; i++) {
    const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % outline.length];
    xyz.push(ax, 0, az, bx, 0, bz, bx, -depth, bz, ax, 0, az, bx, -depth, bz, ax, -depth, az);
  }
  bottom.dispose();
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(xyz.length / 3 * 2), 2));
}

/** Drops and their sound and impact rings share an impact phase. Fall time follows gravity unless the cadence is faster. */
function flowTiming(flow: WaterFlowDef) {
  const period = flow.period ?? (flow.kind === 'trickle' ? .53 : 1.58);
  const flight = Math.min(period * .88, Math.sqrt(Math.max(0, flow.from[1] - flow.to[1]) * (2 / 9.81)));
  const phase = flow.phase ?? .37;
  return { period, flight, phase };
}

function flowGeometry(kind: WaterFlowDef['kind'], end: THREE.Vector3, width: number) {
  let geometry: THREE.BufferGeometry;
  if (kind === 'mist') {
    const xyz: number[] = [], uv: number[] = [], indices: number[] = [];
    for (let i = 0; i < 10; i++) {
      const k = i * 4, seed = (i + .5) / 10;
      xyz.push(seed, 0, 0, seed, 0, 0, seed, 0, 0, seed, 0, 0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    geometry = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
      .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      .setIndex(indices);
  } else {
    geometry = new THREE.PlaneGeometry(1, 1, 1, kind === 'trickle' ? 16 : 1);
  }
  // The vertex shader expands the particles and streams past their static vertex positions.
  geometry.boundingSphere = new THREE.Sphere(end.clone().multiplyScalar(.5), end.length() * .5 + width * 1.8 + .6);
  return geometry;
}

type Tank = { root: THREE.Group; inlets: THREE.Vector4[]; used: number; frozen?: boolean };
type AudibleDrop = { mesh: THREE.Mesh; end: THREE.Vector3; period: number; phase: number };

function mistBatch(defs: WaterFlowDef[], clock: THREE.Uniform<number>) {
  const zero = new THREE.Vector3();
  const geometry = flowGeometry('mist', zero, 1);
  const ends: number[] = [], tints: number[] = [], styles: number[] = [];
  const bounds = new THREE.Box3(), matrix = new THREE.Matrix4(), color = new THREE.Color();
  const mesh = new THREE.InstancedMesh(geometry, material(waterFlowVertex, waterFlowFragment, { uTime: clock }, {
    defines: { MIST: 1, MIST_BATCH: 1 }, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true,
  }), defs.length);
  defs.forEach((def, i) => {
    const from = new THREE.Vector3(...def.from), to = new THREE.Vector3(...def.to);
    const width = def.width ?? 1.2;
    ends.push(...to.clone().sub(from).toArray());
    color.set(def.tint ?? 0xc1f4ee);
    tints.push(color.r, color.g, color.b, def.opacity ?? 1);
    styles.push(def.phase ?? 0.37, width);
    mesh.setMatrixAt(i, matrix.makeTranslation(...def.from));
    bounds.union(new THREE.Box3().setFromPoints([from, to]).expandByScalar(width * 1.8 + 0.6));
  });
  geometry.setAttribute('mistEnd', new THREE.InstancedBufferAttribute(new Float32Array(ends), 3));
  geometry.setAttribute('mistTint', new THREE.InstancedBufferAttribute(new Float32Array(tints), 4));
  geometry.setAttribute('mistStyle', new THREE.InstancedBufferAttribute(new Float32Array(styles), 2));
  mesh.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
  mesh.name = defs[0].mistBatch!;
  return mesh;
}

/** Level-owned effects. Meshes share a clock, then use the regular zone culling and scene disposal. */
export class WaterEffects {
  private clock = new THREE.Uniform(0);
  private panes: { coverage: THREE.IUniform<number>; amount: number; seconds: number }[] = [];
  private drops: AudibleDrop[] = [];

  constructor(
    scene: THREE.Scene, defs: WaterEffectsDef, tagZone: (mesh: THREE.Object3D, at: THREE.Vector3) => void,
    private onDrip: (at: THREE.Vector3) => void,
  ) {
    const tanks = new Map<string, Tank>();
    for (const def of defs.tanks) {
      const root = new THREE.Group();
      root.name = def.id;
      root.position.set(...def.pos);
      root.rotation.y = def.yaw ?? 0;
      const inlets = Array.from({ length: 4 }, () => new THREE.Vector4());
      const uniforms = {
        uTime: this.clock, uInlets: { value: inlets }, uDepth: { value: def.depth }, uSeed: { value: def.seed ?? 1 },
        uTint: { value: new THREE.Color(def.tint ?? (def.frozen ? 0x6ea9bf : 0x53ad91)) },
        uLight: { value: new THREE.Vector3(...(def.light ?? [0, 2.5, 0])) },
        uLightColor: { value: new THREE.Color(def.lightColor ?? 0xe3f5e0) },
      };
      const fill = fillGeometry(def.outline);
      if (!def.frozen) {
        const liner = new THREE.Mesh(linerGeometry(fill, def.outline, def.depth), material(wetSurfaceVertex, tankFragment, uniforms, {
          defines: { LINER: 1 }, side: THREE.DoubleSide,
        }));
        liner.name = 'Caustic liner';
        root.add(liner);
      }
      const surface = new THREE.Mesh(fill, material(wetSurfaceVertex, tankFragment, uniforms, def.frozen
        ? { defines: { FROZEN: 1 } } : { transparent: true, depthWrite: false }));
      surface.name = def.frozen ? 'Ice' : 'Water';
      root.add(surface);
      scene.add(root);
      tagZone(root, root.position);
      tanks.set(def.id, { root, inlets, used: 0, frozen: def.frozen });
    }

    const mist = new Map<string, WaterFlowDef[]>();
    for (const def of defs.flows) {
      if (def.kind === 'mist' && def.mistBatch && def.tank === undefined) {
        const batch = mist.get(def.mistBatch);
        if (batch) batch.push(def);
        else mist.set(def.mistBatch, [def]);
        continue;
      }
      const { flight, period, phase } = flowTiming(def);
      const from = new THREE.Vector3(...def.from), to = new THREE.Vector3(...def.to);
      const end = to.clone().sub(from);
      const width = def.width ?? (def.kind === 'mist' ? 1.2 : def.kind === 'trickle' ? .029 : .020);
      const mesh = new THREE.Mesh(flowGeometry(def.kind, end, width), material(waterFlowVertex, waterFlowFragment, {
        uEnd: { value: end }, uTime: this.clock, uPeriod: { value: period }, uPhase: { value: phase },
        uFlight: { value: flight }, uWidth: { value: width }, uOpacity: { value: def.opacity ?? 1 },
        uTint: { value: new THREE.Color(def.tint ?? 0xc1f4ee) },
      }, {
        defines: def.kind === 'mist' ? { MIST: 1 } : def.kind === 'trickle' ? { TRICKLE: 1 } : {},
        transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      }));
      mesh.name = def.kind;
      mesh.position.copy(from);
      scene.add(mesh);
      tagZone(mesh, from);
      if (def.kind === 'drip') this.drops.push({ mesh, end: to, period, phase });
      if (def.tank !== undefined) {
        const tank = tanks.get(def.tank);
        if (!tank || tank.frozen || def.kind === 'mist' || tank.used >= tank.inlets.length) {
          throw new Error(`Invalid ripple inlet for water tank ${def.tank}`);
        }
        const local = tank.root.worldToLocal(to.clone());
        tank.inlets[tank.used++].set(local.x, local.z, period, phase);
      }
    }
    for (const batch of mist.values()) {
      const mesh = mistBatch(batch, this.clock);
      scene.add(mesh);
      tagZone(mesh, new THREE.Vector3(...batch[0].from));
    }

    for (const def of defs.panes) {
      const amount = def.amount ?? .86;
      const coverage = { value: def.growSeconds ? 0 : amount };
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...def.size), material(wetSurfaceVertex, condensationFragment, {
        uCoverage: coverage, uSeed: { value: def.seed ?? 1 },
        uSize: { value: new THREE.Vector2(...def.size) }, uTint: { value: new THREE.Color(def.tint ?? 0xb8dce2) },
      }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
      mesh.name = 'Condensation';
      mesh.position.set(...def.pos);
      mesh.rotation.y = def.yaw ?? 0;
      scene.add(mesh);
      tagZone(mesh, mesh.position);
      if (def.growSeconds) this.panes.push({ amount, coverage, seconds: def.growSeconds });
    }
  }

  update(dt: number, listener: THREE.Vector3) {
    const before = this.clock.value, now = before + dt;
    this.clock.value = now;
    for (const p of this.panes) p.coverage.value = p.amount * Math.min(1, now / p.seconds);
    for (const { mesh, end, period, phase } of this.drops) {
      if (!mesh.layers.isEnabled(0) || listener.distanceToSquared(end) > 64) continue;
      const impact = Math.floor((now + phase) / period) > Math.floor((before + phase) / period);
      if (impact) this.onDrip(end);
    }
  }
}
