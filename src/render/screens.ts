// Live wall displays and holograms. The kinds: 'halcyon' the atrium's sleeper board, 'pods' a vault occupancy map,
// 'status' the vault's status terminal (all three read the count: src/render/sleeperboard.ts), 'hullDT' the HULL ΔT
// panel (src/render/hullscreen.ts), 'pod' / 'podVitals' the cryo pods' displays (src/render/podscreen.ts), 'holo' the
// planning table's hologram.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ScreenDef } from '../game/level';
import type { StationHeat } from '../game/heat';
import { hullScreen } from './hullscreen';
import { residentCountScreen, sleeperScreen } from './sleeperboard';
import { podScreen } from './podscreen';
import type { Sleepers } from '../game/sleepers';

const hdr = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k);

/** what a live screen can read about the world each frame (built once a frame by the Game) */
export interface ScreenWorld {
  heat: StationHeat;
  /** the player's eye and the camera's view frustum: screens out of sight skip their redraw */
  eye: THREE.Vector3;
  frustum: THREE.Frustum;
  /** wall-clock seconds (throttles and shader time) and a frame counter (shared feeds tick once a frame) */
  now: number;
  frame: number;
  /** the vault's count (the sleeper board, the occupancy maps, the status terminals) */
  sleepers: Sleepers;
  /** the room's power, 0..1 (an impact's brownout drops it): live panels die and boot with it */
  mains: number;
}
export interface Screen { root: THREE.Object3D; tint: THREE.MeshBasicMaterial[]; update(dt: number, alarm: boolean, world?: ScreenWorld): void; track?(p: THREE.Vector3): void }

/**
 * Flat holographic plan of the deck hovering over the planning table: every room's outline, the reactor well, the
 * doors, a sweeping scan line, and a blip that tracks you. Layered slightly in height so it reads as a projection.
 */
const PLAN: { pts: [number, number][]; label?: string }[] = [
  { pts: [[-8, -3], [-5.5, 0], [5.5, 0], [8, -2.6], [8, -21], [5, -24], [-5, -24], [-8, -21]], label: 'CRYO-BAY 2' },
  { pts: [[-2.5, -25], [2.5, -25], [2.5, -33], [4, -35.5], [4, -44.5], [2.5, -47], [2.5, -60], [-2.5, -60], [-2.5, -47], [-4, -44.5], [-4, -35.5], [-2.5, -33]] },
  { pts: [[-16, -61], [16, -61], [20, -65], [20, -97], [16, -101], [-16, -101], [-20, -97], [-20, -65]], label: 'ATRIUM' },
  { pts: [[-46, -93], [-21, -93], [-21, -69], [-46, -69]], label: 'MED' },
  { pts: [[25, -68], [47, -68], [47, -94], [25, -94], [21, -90], [21, -72]], label: 'COLD' },
  { pts: [[-3, -108], [3, -108], [3, -102], [-3, -102]], label: 'SPIRE' },
];
function hologram(w: number, d: number): Screen {
  const root = new THREE.Group();
  const xs = PLAN.flatMap((r) => r.pts.map((p) => p[0])), zs = PLAN.flatMap((r) => r.pts.map((p) => p[1]));
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const k = Math.min(w / (Math.max(...xs) - Math.min(...xs)), d / (Math.max(...zs) - Math.min(...zs))) * 0.95;
  // the plan is rotated so the map's "north" (the spire) points away from someone standing at the front of the table
  const map = (x: number, z: number) => new THREE.Vector3((x - cx) * k, 0, (z - cz) * k);
  const lineMat = new THREE.LineBasicMaterial({ color: hdr(0x8fd0ff, 1.4), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fillMat = new THREE.MeshBasicMaterial({ color: hdr(0x2a6aa0, 0.6), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  // (all the rooms in one mesh, all their outlines in another: two tables stand in the heaviest fight of the level)
  const lines: THREE.Vector3[] = [], fills: THREE.BufferGeometry[] = [];
  for (const [i, r] of PLAN.entries()) {
    const y = 0.02 * (i % 3);
    const pts = r.pts.map(([x, z]) => map(x, z).setY(y));
    pts.forEach((p, n) => lines.push(p, pts[(n + 1) % pts.length]!));
    const sh = new THREE.Shape(r.pts.map(([x, z]) => { const v = map(x, z); return new THREE.Vector2(v.x, -v.z); }));
    fills.push(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, y - 0.005, 0));
  }
  root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), lineMat), new THREE.Mesh(mergeGeometries(fills)!, fillMat));
  // the reactor well and core, as rings
  const ringMat = new THREE.MeshBasicMaterial({ color: hdr(0xa9c7ff, 1.4), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const well = map(0, -81);
  root.add(new THREE.Mesh(mergeGeometries([11, 6, 3].map((r) => new THREE.RingGeometry(r * k - 0.004, r * k, 48).rotateX(-Math.PI / 2).translate(well.x, 0.01, well.z)))!, ringMat));
  // grid floor of the projection
  const grid = new THREE.GridHelper(Math.max(w, d), 24, 0x4f88c0, 0x2a4a70); (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.18; grid.position.y = -0.03; root.add(grid);
  // scan line sweeping across
  const scanMat = new THREE.MeshBasicMaterial({ color: hdr(0x9fe8ff, 1.0), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), scanMat); scan.rotation.x = -Math.PI / 2; scan.position.y = 0.04; root.add(scan);
  // you-are-here blip with a ping ring
  const blipMat = new THREE.MeshBasicMaterial({ color: hdr(0xffd36a, 3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const blip = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), blipMat); blip.rotation.x = -Math.PI / 2; root.add(blip);
  const ping = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.04, 24), blipMat.clone()); ping.rotation.x = -Math.PI / 2; root.add(ping);
  root.rotation.x = 0.6; // tilted toward whoever stands at the front of the table, like a drafting display
  let t = 0;
  const base = lineMat.color.clone();
  return {
    root, tint: [lineMat as unknown as THREE.MeshBasicMaterial],
    track(p: THREE.Vector3) { const v = map(p.x, p.z); blip.position.set(v.x, 0.06, v.z); ping.position.set(v.x, 0.06, v.z); },
    update(dt, alarm) {
      t += dt;
      scan.position.z = ((t * 0.25) % 1 - 0.5) * d;
      lineMat.opacity = 0.75 + 0.1 * Math.sin(t * 7) * Math.sin(t * 2.3) + (Math.random() < 0.02 ? -0.4 : 0);
      lineMat.color.lerp(alarm ? hdr(0xff4a3a, 1.4) : base, Math.min(1, dt * 3));
      fillMat.color.lerp(alarm ? hdr(0x802020, 0.6) : hdr(0x2a6aa0, 0.6), Math.min(1, dt * 3));
      const pk = (t % 1.4) / 1.4; ping.scale.setScalar(1 + pk * 3); (ping.material as THREE.MeshBasicMaterial).opacity = 1 - pk;
    },
  };
}

/** `feeds`: shared per level (the Game's), so screens showing the same data draw it once; `sleepers`: the count */
export function buildScreen(def: ScreenDef, feeds: Map<string, unknown>, sleepers: Sleepers): Screen {
  const s = def.kind === 'halcyon' ? sleeperScreen(feeds, sleepers, 'board', def.w, def.h, def.brightness)
    : def.kind === 'pods' ? sleeperScreen(feeds, sleepers, 'wall', def.w, def.h, def.brightness)
      : def.kind === 'status' ? sleeperScreen(feeds, sleepers, 'status', def.w, def.h, def.brightness)
      : def.kind === 'resident-count' ? residentCountScreen(feeds, sleepers, def.w, def.h)
        : def.kind === 'hullDT' ? hullScreen(feeds, def.deck ?? 'DECK', def.w, def.h)
          : def.kind === 'pod' || def.kind === 'podVitals' ? podScreen(feeds, def.kind, def.deck ?? 'POD', def.w, def.h) : hologram(def.w, def.h);
  s.root.position.set(...def.pos);
  if (def.quat) s.root.quaternion.set(...def.quat); else s.root.rotation.y = def.yaw;
  return s;
}
