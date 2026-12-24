import { describe, expect, it } from 'vitest';
import { T } from '../src/tuning';
import { displayRatio, outputLargerThan, setOutputSize } from '../src/render/output-size';

const LIMITS = [T.render.fullResAoPixels, T.surfaces.fullCopyPixels];
const halved = (w: number, h: number, density = 1) => { setOutputSize(w, h, displayRatio('high', density)); return LIMITS.map(outputLargerThan); };

describe('what depends on the size of the screen', () => {
  it('keeps contact shadows and the refraction copy at full size up to 1440p', () => {
    expect(halved(1920, 1080)).toEqual([false, false]); expect(halved(2560, 1440)).toEqual([false, false]);
  });
  it('halves them on anything larger, high-density screens included', () => {
    expect(halved(3840, 2160)).toEqual([true, true]); expect(halved(2560, 1441)).toEqual([true, true]); expect(halved(1920, 1080, 2)).toEqual([true, true]);
  });
  it('counts whole pixels, as the canvas does, and no more of them than are drawn', () => {
    expect(halved(1707, 960, 1.5)).toEqual([false, false]);
    expect(displayRatio('high', 2)).toBe(1.5); expect(displayRatio('medium', 2)).toBe(1); expect(displayRatio('high', 1)).toBe(1);
  });
});
