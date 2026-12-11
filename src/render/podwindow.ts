// The window of your cryo pod, seen from inside. Frost grows in fern-like crystals from the frame inwards, densest at
// the edges, thinner in the middle where the pod's warmth reaches; your breath fogs a patch in front of your face; each
// blow knocks frost off around the impact and cracks the pane, until it gives.
import * as THREE from 'three';

const W = 512, H = 784;

function frostCanvas() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  let seed = 207; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // base haze: dense at the edges, thinner at the centre
  const g = x.createRadialGradient(W / 2, H * 0.55, 40, W / 2, H * 0.55, Math.max(W, H) * 0.62);
  g.addColorStop(0, 'rgba(225,240,250,0.08)'); g.addColorStop(0.45, 'rgba(225,240,250,0.3)'); g.addColorStop(0.8, 'rgba(232,244,252,0.75)'); g.addColorStop(1, 'rgba(240,248,253,0.97)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // speckle of frozen droplets
  for (let i = 0; i < 9000; i++) { const px = r() * W, py = r() * H, e = Math.min(px, W - px, py, H - py) / (W / 2); x.fillStyle = `rgba(245,252,255,${(0.05 + r() * 0.35) * (1.1 - e)})`; x.fillRect(px, py, 1 + r() * 2, 1 + r() * 2); }
  // fern crystals growing from the frame: recursive branching strokes
  x.lineCap = 'round';
  const fern = (px: number, py: number, a: number, len: number, w: number, depth: number) => {
    if (depth <= 0 || len < 3) return;
    const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
    x.strokeStyle = `rgba(250,253,255,${0.18 + depth * 0.12})`; x.lineWidth = w;
    x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
    const n = 3 + Math.floor(r() * 3);
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1), bx = px + (ex - px) * t, by = py + (ey - py) * t, bl = len * (0.35 + r() * 0.25) * (1 - t * 0.5);
      fern(bx, by, a + 1.05, bl, w * 0.6, depth - 1); fern(bx, by, a - 1.05, bl, w * 0.6, depth - 1);
    }
    fern(ex, ey, a + (r() - 0.5) * 0.4, len * 0.7, w * 0.8, depth - 1);
  };
  for (let i = 0; i < 170; i++) {
    const side = Math.floor(r() * 4), t = r(), inset = r() * r() * 70;
    const [px, py, a] = side === 0 ? [t * W, inset, Math.PI / 2] : side === 1 ? [t * W, H - inset, -Math.PI / 2] : side === 2 ? [inset, t * H, 0] : [W - inset, t * H, Math.PI];
    fern(px, py, a + (r() - 0.5) * 1.6, 14 + r() * 38, 1.3, 3);
  }
  // a few long feathers reaching toward the middle
  for (let i = 0; i < 10; i++) { const left = r() < 0.5; fern(left ? 0 : W, H * (0.2 + r() * 0.6), (left ? 0 : Math.PI) + (r() - 0.5) * 0.8, 40 + r() * 40, 1.1, 3); }
  return c;
}

/** a w × h pane with rounded corners, centred, uv 0..1 over its bounds (as a PlaneGeometry's) */
function roundedPane(w: number, h: number, r: number) {
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, s = new THREE.Shape();
  s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const g = new THREE.ShapeGeometry(s, 10), pos = g.getAttribute('position'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / w, (pos.getY(i) - y0) / h);
  return g;
}

export class PodWindow {
  mesh: THREE.Mesh;
  private c = frostCanvas();
  private x = this.c.getContext('2d')!;
  private tex: THREE.CanvasTexture;
  private breath = 0;
  private t = 0;
  private fog: THREE.Mesh;
  private w: number; private h: number;
  /** `radius`: round the pane's corners to fit a moulded frame (0: a plain rectangle) */
  constructor(center: THREE.Vector3, w: number, h: number, radius = 0) {
    this.w = w; this.h = h;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, roughness: 0.35, metalness: 0, color: 0xeaf6ff, emissive: 0x2a4a5a, emissiveMap: this.tex, emissiveIntensity: 0.4, depthWrite: false });
    this.mesh = new THREE.Mesh(radius > 0 ? roundedPane(w, h, radius) : new THREE.PlaneGeometry(w, h), mat);
    this.mesh.position.copy(center);
    // a faint clear glass layer so the pane reads as glass even where the frost is thin
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: 0xcfe8f8, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false }));
    glass.position.z = -0.01; this.mesh.add(glass);
    // breath fog: a soft blob in front of your face that swells on each exhale
    const bc = document.createElement('canvas'); bc.width = bc.height = 128; const bx = bc.getContext('2d')!;
    const bg = bx.createRadialGradient(64, 64, 4, 64, 64, 62); bg.addColorStop(0, 'rgba(235,245,250,0.85)'); bg.addColorStop(1, 'rgba(235,245,250,0)'); bx.fillStyle = bg; bx.fillRect(0, 0, 128, 128);
    const bt = new THREE.CanvasTexture(bc);
    this.fog = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.6), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0, depthWrite: false, color: 0xbfd8e4 }));
    this.fog.position.set(0, 0.3, 0.012); this.mesh.add(this.fog);
  }
  /** the pane warming as the pod thaws: the frost thins (0 frozen solid .. 1 as thin as it gets) */
  thaw(k: number) { const m = this.mesh.material as THREE.MeshStandardMaterial; m.opacity = 1 - 0.42 * Math.max(0, Math.min(1, k)); }
  /** a blow at a world point: frost knocked off around it, cracks radiating out. `severity` grows with each hit */
  hit(p: THREE.Vector3, severity: number) {
    const local = this.mesh.worldToLocal(p.clone()), w = this.w, h = this.h;
    const u = (local.x / w + 0.5) * W, v = (0.5 - local.y / h) * H;
    const x = this.x;
    // knock the frost off in a ragged patch
    x.save(); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, d = Math.random() * 40 * severity; x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.arc(u + Math.cos(a) * d, v + Math.sin(a) * d, 12 + Math.random() * 26, 0, 7); x.fill(); }
    x.restore();
    // cracks: jagged radial lines + a ring, brighter (crazed glass catches light)
    x.lineCap = 'round';
    const n = 6 + severity * 4;
    for (let i = 0; i < n; i++) {
      let a = (i / n) * 6.28 + Math.random() * 0.4, px = u, py = v; const L = 60 + Math.random() * 120 * severity;
      x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1.0; x.beginPath(); x.moveTo(px, py);
      for (let s = 0; s < L; s += 14) { a += (Math.random() - 0.5) * 0.5; px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); }
      x.stroke();
    }
    x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 1.2; x.beginPath(); x.arc(u, v, 18 + severity * 14, 0, 7); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.arc(u, v, 5 + severity * 2, 0, 7); x.fill();
    this.tex.needsUpdate = true;
  }
  update(dt: number) {
    this.t += dt;
    // a breath every ~3.2 s: fog swells quickly, evaporates slowly
    const ph = (this.t % 3.2) / 3.2;
    const target = ph < 0.18 ? ph / 0.18 : Math.max(0, 1 - (ph - 0.18) / 0.6);
    this.breath += (target - this.breath) * Math.min(1, dt * 6);
    (this.fog.material as THREE.MeshBasicMaterial).opacity = this.breath * 0.55;
    this.fog.scale.setScalar(0.8 + this.breath * 0.35);
  }
}
