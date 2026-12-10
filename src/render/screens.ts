// Wall displays and holograms for the Core Hall. Canvas-drawn, HDR-bright so bloom picks them up.
import * as THREE from 'three';
import type { ScreenDef } from '../game/level';
import type { StationHeat } from '../game/heat';
import { hullScreen } from './hullscreen';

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
}
export interface Screen { root: THREE.Object3D; tint: THREE.MeshBasicMaterial[]; update(dt: number, alarm: boolean, world?: ScreenWorld): void; track?(p: THREE.Vector3): void }

function canvas(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function halcyonBoard(w: number, h: number): Screen {
  const root = new THREE.Group();
  const bg = canvas(1024, 362, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 362); g.addColorStop(0, '#0b1830'); g.addColorStop(1, '#050a16');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 362);
    x.strokeStyle = 'rgba(150,190,255,0.35)'; x.lineWidth = 2;
    for (let i = 0; i < 1024; i += 32) { x.beginPath(); x.moveTo(i, 120); x.lineTo(i, 362); x.stroke(); }
    x.strokeStyle = 'rgba(169,199,255,0.9)'; x.lineWidth = 4; x.strokeRect(10, 10, 1004, 342);
    x.fillStyle = '#cfe0ff'; x.font = 'bold 44px "DIN Alternate", "Arial Narrow", sans-serif'; x.fillText('HALCYON  //  CRYOSTASIS MANAGEMENT', 36, 64);
    x.font = '26px "DIN Alternate", "Arial Narrow", sans-serif'; x.fillStyle = '#8fb0e8';
    x.fillText('RESIDENTS IN CRYOSLEEP   2,184', 36, 104); x.fillText('CYCLE 0447   ·   STATE: NOMINAL', 560, 104);
    x.fillStyle = '#ff5a4a'; x.fillText('▲ UNSCHEDULED WAKE EVENT — POD 2-07', 36, 340);
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: bg, color: hdr(0xffffff, 0.85), toneMapped: false }));
  root.add(panel);
  // scrolling delta-wave trace across the lower half
  const wave = canvas(1024, 128, (x) => {
    x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath();
    for (let i = 0; i <= 1024; i += 2) { const t = i / 1024 * Math.PI * 2; const y = 64 + Math.sin(t * 3) * 30 + Math.sin(t * 11 + 1) * 10 + (i > 600 && i < 640 ? Math.sin(i) * 26 : 0); i ? x.lineTo(i, y) : x.moveTo(i, y); }
    x.stroke();
  });
  wave.wrapS = THREE.RepeatWrapping;
  const wm = new THREE.MeshBasicMaterial({ map: wave, color: hdr(0x7fd8ff, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const trace = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.42), wm); trace.position.set(0, -h * 0.1, 0.02); root.add(trace);
  const tint = [panel.material as THREE.MeshBasicMaterial, wm];
  const base = tint.map((m) => m.color.clone());
  return {
    root, tint,
    update(dt, alarm) {
      wave.offset.x += dt * (alarm ? 0.5 : 0.08);
      tint.forEach((m, i) => m.color.lerp(alarm ? hdr(0xff3a30, i ? 1.4 : 0.9) : base[i], Math.min(1, dt * 3)));
    },
  };
}

function podGrid(w: number, h: number): Screen {
  const root = new THREE.Group();
  const cols = 36, rows = 12;
  const tex = canvas(1024, 410, (x) => {
    x.fillStyle = '#04101a'; x.fillRect(0, 0, 1024, 410);
    x.fillStyle = '#9fe8ff'; x.font = 'bold 26px "DIN Alternate", "Arial Narrow", sans-serif'; x.fillText('CRYO-BAY OCCUPANCY', 24, 36);
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = r();
      x.fillStyle = v < 0.04 ? '#ff4a3a' : v < 0.12 ? '#1c3242' : v < 0.2 ? '#5cf0a0' : '#5fe3f0';
      x.fillRect(24 + i * 27.5, 56 + j * 28.5, 22, 22);
    }
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: hdr(0xffffff, 0.8), toneMapped: false }));
  root.add(panel);
  const sm = new THREE.MeshBasicMaterial({ color: hdr(0x9fe8ff, 1.2), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.03, h * 0.96), sm); scan.position.z = 0.02; root.add(scan);
  let t = 0; const tint = [panel.material as THREE.MeshBasicMaterial];
  return {
    root, tint,
    update(dt, alarm) {
      t += dt * (alarm ? 1.2 : 0.25); scan.position.x = ((t % 1) - 0.5) * w * 0.95;
      tint[0].color.lerp(alarm ? hdr(0xff6050, 0.9) : hdr(0xffffff, 0.8), Math.min(1, dt * 3));
    },
  };
}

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
  for (const [i, r] of PLAN.entries()) {
    const y = 0.02 * (i % 3);
    const pts = r.pts.map(([x, z]) => map(x, z).setY(y));
    root.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    const sh = new THREE.Shape(r.pts.map(([x, z]) => { const v = map(x, z); return new THREE.Vector2(v.x, -v.z); }));
    const fg = new THREE.ShapeGeometry(sh); fg.rotateX(-Math.PI / 2); fg.translate(0, y - 0.005, 0);
    root.add(new THREE.Mesh(fg, fillMat));
  }
  // the reactor well and core, as rings
  const ringMat = new THREE.MeshBasicMaterial({ color: hdr(0xa9c7ff, 1.4), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (const r of [11, 6, 3]) { const c = map(0, -81); const ring = new THREE.Mesh(new THREE.RingGeometry(r * k - 0.004, r * k, 48), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.copy(c).setY(0.01); root.add(ring); }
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

/** `feeds`: shared per level (the Game's), so screens showing the same data draw it once */
export function buildScreen(def: ScreenDef, feeds: Map<string, unknown> = new Map()): Screen {
  const s = def.kind === 'halcyon' ? halcyonBoard(def.w, def.h) : def.kind === 'pods' ? podGrid(def.w, def.h) : def.kind === 'hullDT' ? hullScreen(feeds, def.deck ?? 'DECK', def.w, def.h) : hologram(def.w, def.h);
  s.root.position.set(...def.pos);
  if (def.quat) s.root.quaternion.set(...def.quat); else s.root.rotation.y = def.yaw;
  return s;
}
