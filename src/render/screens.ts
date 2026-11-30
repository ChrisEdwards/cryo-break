// Wall displays and holograms for the Core Hall. Canvas-drawn, HDR-bright so bloom picks them up.
import * as THREE from 'three';
import type { ScreenDef } from '../game/level';

const hdr = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k);

export interface Screen { root: THREE.Object3D; tint: THREE.MeshBasicMaterial[]; update(dt: number, alarm: boolean): void }

function canvas(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function lullabyBoard(w: number, h: number): Screen {
  const root = new THREE.Group();
  const bg = canvas(1024, 362, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 362); g.addColorStop(0, '#0b1830'); g.addColorStop(1, '#050a16');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 362);
    x.strokeStyle = 'rgba(150,190,255,0.35)'; x.lineWidth = 2;
    for (let i = 0; i < 1024; i += 32) { x.beginPath(); x.moveTo(i, 120); x.lineTo(i, 362); x.stroke(); }
    x.strokeStyle = 'rgba(169,199,255,0.9)'; x.lineWidth = 4; x.strokeRect(10, 10, 1004, 342);
    x.fillStyle = '#cfe0ff'; x.font = 'bold 44px "DIN Alternate", "Arial Narrow", sans-serif'; x.fillText('LULLABY  //  SLEEP CYCLE CONTROL', 36, 64);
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

/** miniature of the hall turning over the holo-table: terraces, core, bridges */
function hologram(w: number): Screen {
  const root = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: hdr(0x8fc8ff, 1.0), wireframe: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const model = new THREE.Group(); root.add(model);
  for (let k = 0; k < 4; k++) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(w * (0.5 - k * 0.08), w * (0.5 - k * 0.08), 0.02, 32, 1, true), m); ring.position.y = -k * 0.06; model.add(ring); }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.08, w * 0.1, 0.6, 12, 4, true), m); core.position.y = 0.2; model.add(core);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(w * 0.12, 1), m); orb.position.y = 0.6; model.add(orb);
  const br = new THREE.Mesh(new THREE.BoxGeometry(w * 0.1, 0.02, w * 1.1), m); model.add(br);
  const cm = new THREE.MeshBasicMaterial({ color: hdr(0x6f9fff, 0.25), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.55, w * 0.3, 0.9, 24, 1, true), cm); cone.position.y = -0.45; root.add(cone);
  let t = 0;
  return {
    root, tint: [m],
    update(dt, alarm) {
      t += dt; model.rotation.y += dt * 0.4; orb.rotation.x += dt;
      m.opacity = 0.55 + 0.15 * Math.sin(t * 9) * Math.sin(t * 2.3) + (Math.random() < 0.02 ? -0.4 : 0);
      m.color.lerp(alarm ? hdr(0xff4a3a, 1.1) : hdr(0x8fc8ff, 1.0), Math.min(1, dt * 3));
    },
  };
}

export function buildScreen(def: ScreenDef): Screen {
  const s = def.kind === 'lullaby' ? lullabyBoard(def.w, def.h) : def.kind === 'pods' ? podGrid(def.w, def.h) : hologram(def.w);
  s.root.position.set(...def.pos); s.root.rotation.y = def.yaw;
  return s;
}
