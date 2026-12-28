// Shelf coordinates, y measured from the rubber mat. Keep the complete bearing
// rows when a bundle has been partly issued.
export interface StockPiece {
  kind: 'round' | 'billet' | 'plate' | 'bearer';
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  length: number;
  across: boolean;
}

export function stack(section: number, fill: number) {
  const pieces: StockPiece[] = [];
  if (section === 0) {
    const d = 0.32;
    for (let j = 0; j < 2 + Math.floor(fill * 2); j++)
      for (let k = 0; k < 6 - j; k++)
        pieces.push({
          kind: 'round',
          x: 0,
          y: d * (0.5 + (j * Math.sqrt(3)) / 2),
          z: (k - (5 - j) / 2) * d,
          width: d,
          height: d,
          length: 1.22 + 0.11 * Math.cos(j + k * 4),
          across: false,
        });
  } else if (section === 3) {
    for (let j = 0; j < 3 + Math.floor(fill * 5); j++)
      pieces.push({
        kind: 'plate',
        x: 0,
        y: 0.117 * (j + 0.5),
        z: 0,
        width: 1.89 - j * 0.039,
        height: 0.117,
        length: 1.33 - j * 0.03,
        across: false,
      });
  } else {
    for (const x of [-0.45, 0.45]) pieces.push({ kind: 'bearer', x, y: 0.045, z: 0, width: 0.14, height: 0.09, length: 2, across: true });
    for (let j = 0; j < 2 + Math.floor(fill * 3); j++) {
      const across = j % 2 === 1,
        n = across ? 5 : 7;
      for (let k = 0; k < n; k++) {
        const offset = (k - (n - 1) / 2) * 0.25;
        pieces.push({
          kind: 'billet',
          x: across ? offset : 0,
          y: 0.09 + 0.215 * (j + 0.5),
          z: across ? 0 : offset,
          width: 0.215,
          height: 0.215,
          length: across ? 1.92 : 1.32,
          across,
        });
      }
    }
  }
  return pieces;
}
