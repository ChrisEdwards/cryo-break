import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { makeRng } from '../../render/materials/noise';
import { at } from '../../render/models';

/** Where a letter's bridge runs: across its width, then from and to a height (0 baseline, 1 cap). */
const BRIDGES: Record<string, [number, number, number]> = {
  A: [0.48, -0.05, 0.45], D: [0.48, -0.05, 1.05], O: [0.48, -0.05, 1.05], P: [0.50, 0.25, 1.05], R: [0.47, 0.30, 1.05],
};

/** Matte stencil paint on the existing steel. Chips reveal the face underneath. */
export function shaftStencil(b: LevelBuilder, id: string, text: string, face: V3, yaw: number, w: number, h: number, seed: number) {
  const material = b.derive(`decalSpireStencil-${id}`, 'steel', () => {
    const canvas = document.createElement('canvas');
    const width = canvas.width = 1024;
    const height = canvas.height = Math.round(width * h / w);
    const ctx = canvas.getContext('2d')!;
    const rand = makeRng(seed);
    ctx.font = '900 100px "Arial Black", Arial, sans-serif';
    const cap = ctx.measureText('H').actualBoundingBoxAscent;
    const letters = [...text].map((char) => ({ char, advance: ctx.measureText(char).width + 5 }));
    const line = letters.reduce((sum, letter) => sum + letter.advance, 0) - 5;

    ctx.save();
    ctx.translate(width * 0.035, height * 0.91);
    ctx.scale(width * 0.93 / line, height * 0.82 / cap);
    ctx.fillStyle = '#a0967f';
    let x = 0;
    for (const { char, advance } of letters) {
      ctx.fillText(char, x, 0);
      // Bridge each counter to the sheet so the letter could be cut from one piece. The gaps run up through the
      // strokes above and below the counter: a gap in the side turns an O into a C and a P into an F.
      const gap = BRIDGES[char];
      if (gap) ctx.clearRect(x + advance * (gap[0] - 0.04), -cap * gap[2], advance * 0.08, cap * (gap[2] - gap[1]));
      x += advance;
    }
    ctx.restore();

    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 2000; i++) {
      ctx.globalAlpha = 0.2 + rand() * 0.55;
      ctx.fillRect(rand() * width, rand() * height, 0.7 + rand() * 2.4, 0.7 + rand() * 1.6);
    }
    // Local abrasion leaves larger flakes and short scratches in the paint.
    for (let i = 0; i < 14; i++) {
      const x = rand() * width, y = height * (0.12 + rand() * 0.76);
      for (let j = 0; j < 17; j++) {
        ctx.globalAlpha = 0.36 + rand() * 0.64;
        ctx.fillRect(x + (rand() - 0.5) * 46, y + (rand() - 0.5) * 14, 1 + rand() * 11, 1 + rand() * 3.5);
      }
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return new THREE.MeshStandardMaterial({
      map, roughness: 0.91, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
  });
  b.geo(material, at(new THREE.PlaneGeometry(w, h), ...face, 0, yaw), { nativeUV: true, castShadow: false });
}
