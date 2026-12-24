// One pixel that isn't a number blacks out the screen once bloom has spread it (src/render/bloom-guard.ts). With edge
// samples, a varying is read a little outside its triangle: one that runs 0 to 1 can come out below 0 or above 1, and a
// negative number put through pow() isn't a number. This follows a varying into pow(), straight or
// through other variables in the same file. Not through a function, another file, or a uniform, and not a division, a sqrt or
// a normalize: `npm run bad-pixels` finds those, by looking. A plain square, pow(x, 2.0), is let through: GLSL doesn't
// define it below 0 either, but the sweeps saw no bad pixels from the three here that go there. Only a Mac was tried.
import { BloomEffect } from 'postprocessing';
import { describe, expect, it } from 'vitest';
import { guardBloom } from '../src/render/bloom-guard';

/** the text from `at` to the first of `stops` outside any brackets, or to the bracket that closes it */
function until(text: string, at: number, stops: string) {
  let depth = 0, i = at;
  for (; i < text.length; i++) {
    const ch = text[i]!;
    if (!depth && stops.includes(ch)) break;
    if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch) && !depth--) break;
  }
  return text.slice(at, i);
}
/** calls whose answer doesn't stray with what they are given */
const TAMED = /\b(?:clamp|max|abs|saturate|smoothstep|step|length|distance|exp|fract|texture\w*)\s*\(/;
/** what an expression's value is made of: tamed calls and the question before a `?` left out */
function parts(expression: string) {
  let e = expression;
  for (let m = TAMED.exec(e); m; m = TAMED.exec(e)) { const inside = m.index + m[0].length; e = `${e.slice(0, m.index)}1.${e.slice(inside + until(e, inside, '').length + 1)}`; }
  return [...e.slice(e.indexOf('?') + 1).matchAll(/(?<![.\w])[A-Za-z_]\w*/g)].map(([name]) => name);
}
/** What reaches pow() from a varying with nothing keeping it at 0 or above, straight or through other variables of the file.
 *  Order is ignored, because shaders here are put together from pieces: clamp where the varying is read. */
function bare(source: string) {
  const glsl = source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  const loose = new Set([...glsl.matchAll(/\bvarying\s+(?:(?:low|medium|high)p\s+)?\w+\s+([\w\s,]+);/g)].flatMap((m) => m[1]!.split(',').map((n) => n.trim())));
  if (!loose.size) return [];
  const strays = (e: string) => parts(e).some((name) => loose.has(name));
  const sets = [...glsl.matchAll(/(?<![.\w])([A-Za-z_]\w*)(?:\.[xyzwrgba]+)?\s*[-+*/]?=(?![=>])\s*/g)].map((m) => ({ name: m[1]!, value: until(glsl, m.index + m[0].length, ',;') }));
  for (let known = 0; known !== loose.size;) { known = loose.size; for (const { name, value } of sets) if (strays(value)) loose.add(name); }
  return [...glsl.matchAll(/(?<![.\w])pow\s*\(/g)].map((m) => { const at = m.index + m[0].length, base = until(glsl, at, ','); return { base, power: until(glsl, at + base.length + 1, '') }; })
    .filter(({ base, power }) => !/^\s*2\.0*\s*$/.test(power) && strays(base)).map(({ base }) => base);
}
const sources = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('pixels that are not numbers', () => {
  it('sees a bare varying, and what makes one safe', () => {
    expect(bare('varying vec3 vN, vV; varying float vL; void main(){ float a = pow(1. - vL, 2.4); }')).toEqual(['1. - vL']); // the Eel's beam
    // the plants: through one variable, and used in another piece of the shader
    const plants = (openSky: string) => `const DEEP = 'if (isBloom < 0.5) openSky = pow(openSky, 2.8);'; varying vec4 vLeafLit; isLeaf = step(0.5, vLeafLit.y); openSky = ${openSky};`;
    expect(bare(plants('vLeafLit.y < -0.5 ? max(vLeafLit.x, 0.6) : vLeafLit.x'))).toEqual(['openSky']);
    expect(bare(plants('max(vLeafLit.x, vLeafLit.y < -0.5 ? 0.6 : 0.0)'))).toEqual([]);
    expect(bare('varying float vL; void main(){ float a = pow(1. - clamp(vL, 0., 1.), 2.4), b = pow(abs(dot(normalize(vL), 1.)), 2.); }')).toEqual([]);
  });
  it('no shader raises a varying that can stray below 0 to a power', () => {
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
