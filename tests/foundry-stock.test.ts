import { expect, it } from 'vitest';
import { stack, type StockPiece } from '../src/levels/foundry-refit/stock-stack';
import { hash } from '../src/levels/kit/paint';

const halfX = (p: StockPiece) => (p.across ? p.width : p.length) / 2;
const halfZ = (p: StockPiece) => (p.across ? p.length : p.width) / 2;

it('supports every piece in all sixty shelves within 5 mm and seats each upper round on two bars', () => {
  const totals = [0, 0];
  for (let a = -19; a <= 19; a += 4)
    for (let j = 0; j < 6; j++) {
      const pieces = stack(Math.floor(hash(a, j) * 4), hash(a, j, 2));
      for (const p of pieces) {
        const round = p.kind === 'round';
        totals[round ? 0 : 1]++;
        expect(p.y + p.height / 2).toBeLessThan(1.12 - 0.1045 - 0.059);
        expect(Math.abs(p.x) + halfX(p)).toBeLessThanOrEqual(0.67);
        expect(Math.abs(p.z) + halfZ(p)).toBeLessThanOrEqual(1.105);
        const bottom = p.y - p.height / 2;
        if (Math.abs(bottom) <= 0.005) continue;
        const contacts = pieces.filter((q) => {
          if (q.y >= p.y || Math.abs(p.x - q.x) >= halfX(p) + halfX(q)) return false;
          if (round) return Math.abs(Math.hypot(p.z - q.z, p.y - q.y) - (p.height + q.height) / 2) <= 0.005;
          return Math.abs(p.z - q.z) < halfZ(p) + halfZ(q) && Math.abs(bottom - q.y - q.height / 2) <= 0.005;
        });
        expect(contacts.length).toBeGreaterThanOrEqual(round ? 2 : 1);
      }
    }
  for (const count of totals) expect(count).toBeGreaterThan(0);
  expect(Math.max(...totals)).toBeLessThanOrEqual(840);
});
