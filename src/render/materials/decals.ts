// Grime decals: canvas-painted stains laid over walls and floors so no two stretches of surface look alike.
import * as THREE from 'three';

const rnd = (() => { let a = 77; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function blobs(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, n: number, col: string, a: number) {
  for (let i = 0; i < n; i++) {
    const rr = r * (0.2 + rnd() * 0.6), px = cx + (rnd() - 0.5) * r * 1.2, py = cy + (rnd() - 0.5) * r * 1.2;
    const g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill();
  }
}

export function createDecals(): Record<string, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> {
  const mk = (map: THREE.Texture, rough: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: rough, metalness: 0, ...extra,
  });
  // oil / coolant puddle: dark, glossy core with a rainbow-less rim
  const oil = canvasTex(256, 256, (x) => { blobs(x, 128, 128, 120, 14, '8,7,6', 0.55); blobs(x, 128, 128, 70, 8, '3,3,3', 0.7); });
  // rust/water run-off streak from a seam above
  const streak = canvasTex(128, 512, (x) => {
    for (let i = 0; i < 26; i++) {
      const px = 20 + rnd() * 88, w = 2 + rnd() * 9, len = 120 + rnd() * 380;
      const g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, `rgba(${70 + rnd() * 30 | 0},${36 + rnd() * 14 | 0},18,0.6)`); g.addColorStop(1, 'rgba(60,40,20,0)');
      x.fillStyle = g; x.fillRect(px, 0, w, len);
    }
    blobs(x, 64, 10, 50, 6, '60,34,16', 0.5);
  });
  // scuffs / tyre marks / boot traffic
  const scuff = canvasTex(256, 256, (x) => {
    x.lineCap = 'round';
    for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(10,10,10,${0.08 + rnd() * 0.2})`; x.lineWidth = 2 + rnd() * 10; x.beginPath(); const a = rnd() * 6.28, cx = 40 + rnd() * 176, cy = 40 + rnd() * 176, l = 20 + rnd() * 80; x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a + 1) * l * 0.5, cy + Math.sin(a + 1) * l * 0.5, cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.stroke(); }
    blobs(x, 128, 128, 110, 10, '20,18,16', 0.12);
  });
  // condensation / leak stain with a dried tide-line
  const leak = canvasTex(256, 256, (x) => {
    blobs(x, 128, 128, 110, 10, '40,46,44', 0.25);
    x.strokeStyle = 'rgba(70,62,48,0.35)'; x.lineWidth = 3; x.beginPath();
    for (let a = 0; a <= 6.3; a += 0.15) { const r = 92 + Math.sin(a * 5) * 10 + rnd() * 6; const px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r; a ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath(); x.stroke();
  });
  // A soft shelf footprint with tighter occlusion around the four casters.
  const cartShadow = canvasTex(128, 64, (x) => {
    x.scale(128 / 1.3, 64 / 0.85);
    x.translate(0.65, 0.425);
    const darken = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
      x.save();
      x.translate(cx, cy);
      x.scale(rx, ry);
      const falloff = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      falloff.addColorStop(0, `rgba(0,0,0,${alpha})`);
      falloff.addColorStop(0.45, `rgba(0,0,0,${alpha * 0.72})`);
      falloff.addColorStop(1, 'transparent');
      x.fillStyle = falloff;
      x.fillRect(-1, -1, 2, 2);
      x.restore();
    };
    darken(0, 0, 0.64, 0.4, 0.56);
    for (const cx of [-0.42, 0.42]) for (const cy of [-0.22, 0.22]) darken(cx, cy, 0.12, 0.11, 0.65);
  });
  const decalCartShadow = new THREE.MeshBasicMaterial({
    map: cartShadow, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  // living things and soft furnishings: no textures needed, colour does the work
  const plain = (c: number, rough: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0, ...extra });
  const soft = { leaf: plain(0x3d7a2e, 0.55, { side: THREE.DoubleSide }), leaf2: plain(0x86a83a, 0.6, { side: THREE.DoubleSide }), soil: plain(0x2a1d14, 0.95), brass: new THREE.MeshStandardMaterial({ color: 0xb8893a, roughness: 0.35, metalness: 1 }) };
  return { ...soft, decalOil: mk(oil, 0.08), decalStreak: mk(streak, 0.75), decalScuff: mk(scuff, 0.8), decalLeak: mk(leak, 0.5), decalCartShadow };
}
