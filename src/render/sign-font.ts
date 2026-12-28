// The lettering on every sign, screen and plate is drawn on canvases in DIN Condensed, which only Macs have. Elsewhere the next
// family in the list was drawn instead, up to 1.7 times as wide: words ran off the lift's plate on Windows and SteamOS. There, this
// loads our own cut under the same name: Barlow Condensed (SIL Open Font License, beside the file), narrowed and seated to match DIN
// by scripts/sign-font.py. It has Latin letters, digits and common punctuation; other signs come from a system font.
const NAME = 'DIN Condensed';

let ready: Promise<void> | null = null;
/** Resolves once the sign lettering can be drawn. Every thread that letters a canvas waits for its own. Never rejects: without the
 *  font, signs shrink their words to fit (`fitText`). */
export function signFont(): Promise<void> { return ready ??= load(); }

async function load() {
  const fonts = (globalThis as { fonts?: FontFaceSet }).fonts ?? (typeof document === 'undefined' ? undefined : document.fonts);
  if (!fonts || typeof FontFace === 'undefined') return;
  try { await new FontFace('sign font probe', 'local("DIN Condensed Bold"), local("DINCondensed-Bold")').load(); return; } catch { /* not a Mac */ }
  try {
    const file = new URL('../assets/fonts/aegis-sign.woff2', import.meta.url).href;
    const face = new FontFace(NAME, `url("${file}") format("woff2")`, { weight: '100 900' });
    await face.load(); fonts.add(face);
  } catch (e) { console.warn('sign lettering: using a system font instead:', e); }
}

/** Set the font for `text`, smaller if need be so that it is no wider than `width`. `font` has SIZE where the pixels go. */
export function fitText(c: Pick<CanvasRenderingContext2D, 'font' | 'measureText'>, text: string, font: string, size: number, width: number) {
  c.font = font.replace('SIZE', `${size}px`);
  const wide = c.measureText(text).width;
  if (wide > width) c.font = font.replace('SIZE', `${size * width / wide}px`);
}
