// Frost on the count's glass: ferns grown in from the corners, painted once and laid over both screens. It keeps clear
// of the figures, however far it has come.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { hash, pick } from '../kit/paint';

const FROST = 'decal-gallery-frost', PX = 420;

/** Stems from a corner, barbs off them at sixty degrees, barbs off those. */
function ferns(w: number, h: number) {
  const canvas = document.createElement('canvas'); canvas.width = Math.round(w * PX); canvas.height = Math.round(h * PX);
  const c = canvas.getContext('2d')!; c.lineCap = 'round'; c.strokeStyle = '#fff';
  const stem = (x: number, y: number, a: number, l: number, depth: number, k: number) => {
    const n = depth ? 5 : 15, bend = pick(-0.35, 0.35, k, 9);
    for (let i = 0; i < n; i++) {
      const t = i / n, A = a + bend * t, nx = x + Math.cos(A) * l / n, ny = y + Math.sin(A) * l / n;
      c.globalAlpha = (depth ? 0.2 : 0.42) * (1 - t * 0.75); c.lineWidth = (depth ? 1.1 : 2.2) * (1 - t * 0.6);
      c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
      if (depth < 2) for (const s of [-1, 1]) if (hash(k, i, s, depth) > 0.12) stem(x, y, A + s * Math.PI / 3, l * (1 - t * 0.8) * pick(0.18, 0.4, k, i, s), depth + 1, k * 3 + i + s);
      x = nx; y = ny;
    }
  };
  // Metres each corner's frost has reached: least where a figure stands near it.
  for (const [sx, sy, reach] of [[0, 0, 0.2], [1, 0, 0.46], [0, 1, 0.13], [1, 1, 0.12]] as const) {
    const X = sx * canvas.width, Y = sy * canvas.height, r = reach * PX, haze = c.createRadialGradient(X, Y, 0, X, Y, r * 0.95);
    haze.addColorStop(0, 'rgba(255,255,255,0.34)'); haze.addColorStop(0.5, 'rgba(255,255,255,0.1)'); haze.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = 1; c.fillStyle = haze; c.fillRect(X - r, Y - r, r * 2, r * 2);
    const inward = Math.atan2(sy ? -1 : 1, sx ? -1 : 1);
    for (let k = 0; k < 7; k++) { const off = k / 6 - 0.5; stem(X + (off < 0 ? (sx ? -1 : 1) * r * -off * 0.9 : 0), Y + (off > 0 ? (sy ? -1 : 1) * r * off * 0.9 : 0), inward + off * 0.5 * (sx === sy ? 1 : -1), r * pick(0.55, 1, k, sx, sy), 0, k + sx * 7 + sy * 31); }
  }
  // A rime of dust along the rubber all the way round.
  for (let i = 0; i < 1500; i++) { const e = hash(i, 71) * 2 * (w + h), d = hash(i, 72) ** 3 * 0.05, [x, y] = e < w ? [e, d] : e < w * 2 ? [e - w, h - d] : e < w * 2 + h ? [d, e - w * 2] : [w - d, e - w * 2 - h]; c.globalAlpha = 0.35 * hash(i, 73); c.fillStyle = '#fff'; c.fillRect(x * PX, y * PX, 2.2, 2.2); }
  const map = new THREE.CanvasTexture(canvas); map.anisotropy = 8; map.colorSpace = THREE.SRGBColorSpace; return map;
}

export function glassFrost(b: LevelBuilder, m: THREE.Matrix4, w: number, h: number, y: number, z: number) {
  b.derive(FROST, 'steel', () => new THREE.MeshStandardMaterial({ name: FROST, map: ferns(w - 0.05, h - 0.05), color: 0xdfeaec, emissive: 0x24302f, roughness: 0.85, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  b.geo(FROST, new THREE.PlaneGeometry(w - 0.05, h - 0.05).toNonIndexed().translate(0, y, z).applyMatrix4(m), { nativeUV: true, castShadow: false });
}
