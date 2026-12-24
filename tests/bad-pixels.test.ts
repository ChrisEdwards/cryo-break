// One pixel that isn't a number blacks out the screen once bloom has spread it (src/render/bloom-guard.ts). With edge
// samples, a varying is read a little outside its triangle: one that runs 0 to 1 can come out below 0 or above 1, and a
// negative number put through pow() isn't a number. This catches a varying used bare inside pow(). It can't follow one
// through another variable: scripts/playtests/bad-pixels.js finds those, by looking.
import { BloomEffect } from 'postprocessing';
import { describe, expect, it } from 'vitest';
import { guardBloom } from '../src/render/bloom-guard';

/** the first argument of every pow( in a piece of GLSL */
function bases(glsl: string) {
  const out: string[] = [];
  for (const { index } of glsl.matchAll(/(?<![.\w])pow\s*\(/g)) {
    const from = glsl.indexOf('(', index) + 1;
    let depth = 0, i = from;
    for (; i < glsl.length && (depth || glsl[i] !== ','); i++) { if (glsl[i] === '(') depth++; if (glsl[i] === ')' && !depth--) break; }
    out.push(glsl.slice(from, i));
  }
  return out;
}
/** varyings that reach pow() with nothing keeping them at 0 or above */
function bare(glsl: string) {
  const varyings = new Set([...glsl.matchAll(/\bvarying\s+(?:(?:low|medium|high)p\s+)?\w+\s+([\w\s,]+);/g)].flatMap((m) => m[1]!.split(',').map((n) => n.trim())));
  return bases(glsl).filter((base) => {
    const open = base.replace(/\b(?:clamp|max|abs|saturate|smoothstep|step|length|exp)\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '1.');
    return [...open.matchAll(/[A-Za-z_]\w*/g)].some(([name]) => varyings.has(name));
  });
}
const sources = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('pixels that are not numbers', () => {
  it('sees a bare varying, and what makes one safe', () => {
    expect(bare('varying vec3 vN, vV; varying float vL; void main(){ float a = pow(1. - vL, 2.4); }')).toEqual(['1. - vL']); // the Eel's beam
    expect(bare('varying float vL; void main(){ float a = pow(1. - clamp(vL, 0., 1.), 2.4), b = pow(abs(dot(normalize(vL), 1.)), 2.); }')).toEqual([]);
  });
  it('no shader raises a bare varying to a power', () => {
    const found = Object.entries(sources).flatMap(([file, text]) => bare(text).map((base) => `${file}: pow(${base}, …)`));
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    expect(found).toEqual([]);
  });
  it("bloom leaves them out, and fails loudly if its shader has moved", () => {
    const bloom = new BloomEffect({ mipmapBlur: true });
    guardBloom(bloom);
    expect(bloom.luminanceMaterial.fragmentShader).toContain('texel = vec4(0.0)');
    bloom.luminanceMaterial.fragmentShader = 'void main() {}';
    expect(() => guardBloom(bloom)).toThrow('postprocessing changed');
  });
});
