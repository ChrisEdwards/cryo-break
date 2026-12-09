// Marks every machine on the station carries, shared by the unique skins (titan-skin.ts, robots-skin.ts...).
import type { FacePaint } from './paint';

export const BLUE = '#2b5fc0', INK = '#16191c', WHITE = '#e2e5e0';
/** the AEGIS-9 station mark: a ring, a planet's limb rising, three orbit lines */
export function stationMark(p: FacePaint, x: number, y: number, s: number, color = BLUE) {
  const c = p.layer('col');
  c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = s * 0.09;
  c.beginPath(); c.arc(x, y, s * 0.5, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(x, y + s * 0.04, s * 0.24, Math.PI, 0); c.closePath(); c.fill();
  c.lineWidth = s * 0.06; for (let i = 0; i < 3; i++) { const yy = y + s * (0.14 + i * 0.1), hw = s * (0.36 - i * 0.07); c.beginPath(); c.moveTo(x - hw, yy); c.lineTo(x + hw, yy); c.stroke(); }
  c.restore();
}
/** bolts round a rectangle's border */
export function boltFrame(p: FacePaint, x: number, y: number, w: number, h: number, pitch = 0.22, r = 0.02) {
  const nx = Math.max(2, Math.round(w / pitch) + 1), ny = Math.max(2, Math.round(h / pitch) + 1);
  p.bolts(x, y, x + w, y, nx, r); p.bolts(x, y + h, x + w, y + h, nx, r);
  p.bolts(x, y + h / (ny - 1), x, y + h - h / (ny - 1), ny - 2, r); p.bolts(x + w, y + h / (ny - 1), x + w, y + h - h / (ny - 1), ny - 2, r);
}
/** general knocks and scrapes over a face, scaled to its size */
export function knocks(p: FacePaint, k = 1) {
  const a = p.w * p.h;
  p.scratches(Math.round(a * 9 * k), 0, 0, p.w, p.h, 0.1);
  for (let i = 0; i < Math.round(a * 1.5 * k); i++) p.scuff(p.r(0, p.w), p.r(p.h * 0.3, p.h), p.r(0.08, 0.22), p.r(0.03, 0.08), 0.22);
}
/** a stencilled lift point: shackle symbol and the words */
export function liftPoint(p: FacePaint, x: number, y: number, s: number) {
  const c = p.layer('col');
  c.save(); c.strokeStyle = INK; c.lineWidth = s * 0.08; c.beginPath(); c.arc(x, y - s * 0.12, s * 0.2, Math.PI, 0); c.lineTo(x + s * 0.2, y + s * 0.12); c.moveTo(x - s * 0.2, y - s * 0.12); c.lineTo(x - s * 0.2, y + s * 0.12); c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.14); c.lineTo(x + s * 0.3, y + s * 0.14); c.stroke(); c.restore();
  p.text('LIFT', x, y + s * 0.42, s * 0.3, INK, { align: 'center' });
}

