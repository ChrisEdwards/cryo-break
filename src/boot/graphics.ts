// The canvas and its WebGL2 context, made before the game has been downloaded: the graphics process starts up meanwhile, and a
// machine that can't draw the game hears it at once instead of freezing later.
export type Health = 'fine' | 'none' | 'software' | 'integrated';
export interface Graphics { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext | null; name: string; health: Health }

/** What the graphics card's name says about it. */
export function judge(name: string): Health {
  if (/swiftshader|llvmpipe|softpipe|lavapipe|basic render|software/i.test(name)) return 'software';
  // Intel's are built into the processor, but for Arc cards. AMD calls its own "Radeon(TM) Graphics", with no model, or Vega.
  if (/\bintel\b/i.test(name) && !/\barc\b/i.test(name) || /radeon(\(tm\))? (vega \d+ )?graphics/i.test(name)) return 'integrated';
  return 'fine';
}

export function openGraphics(): Graphics {
  const canvas = document.createElement('canvas');
  // As three.js would ask for it.
  const gl = canvas.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  if (!gl) return { canvas, gl, name: 'no WebGL2', health: 'none' };
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return { canvas, gl, name, health: judge(name) };
}
