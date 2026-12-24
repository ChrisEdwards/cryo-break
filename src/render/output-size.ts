// The size of picture the player's screen gets, whatever share of it the 3D world is drawn at. Costly choices that depend
// on size (contact shadows, the copy of the frame that glass and water bend) go by this, not by the size drawn: drawing
// fewer pixels must never switch one of them up to four times the work.
/** Canvas pixels to a page pixel at 100% render resolution. */
export const displayRatio = (quality: 'high' | 'medium' | 'low', density: number) => Math.min(density, quality === 'high' ? 1.5 : 1);

let pixels = 0;
export function setOutputSize(width: number, height: number, ratio: number) { pixels = Math.floor(width * ratio) * Math.floor(height * ratio); }
export const outputLargerThan = (limit: number) => pixels > limit;
