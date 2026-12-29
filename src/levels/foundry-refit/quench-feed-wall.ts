import { ringWet } from '../../render/materials/ring-wet';
import { rime, skirt } from '../kit/ice';
import { hexBolt } from '../kit/panels';
import { hash, type Part } from '../kit/paint';
import { box } from '../kit/shape';
import { MOUTH, WATERLINE } from './layout';

/** The drain runs behind the bolted kerb. Only the mouth of each slot is open. */
export function feedKerb(p: Part, x: number, bay: number) {
  const y = MOUTH.y, z = -73.79;
  p.add('hullBlack', box(2.18, 0.78, 0.16).translate(x, y + 0.34, z - 0.12));
  for (const side of [-1, 1]) {
    const u = x + side * 0.52;
    p.add('castDark', box(1.022, 0.65, 0.17, 0.044).translate(u, y + 0.351, z), { wear: 0.76, slide: true, shade: 0.74 + hash(u) * 0.34 });
    p.add('railSteel', box(1.02, 0.068, 0.21, 0.009).translate(u, y + 0.69, z - 0.009), { slide: true });
    p.add('rubber', box(0.72, 0.127, 0.024, 0.011).translate(u, y + 0.22, z + 0.087));
    for (let i = -3; i <= 3; i++)
      p.add('steel', box(0.019, 0.134, 0.037, 0.004).translate(u + i * 0.093, y + 0.22, z + 0.102));
    for (const dx of [-0.398, 0.398]) for (const h of [0.155, 0.55])
      p.add('cutSteel', hexBolt(0.038).translate(u + dx, y + h, z + 0.085));
  }
  skirt(p, x - 1.07, x + 1.07, y + 0.012, z + 0.06, { seed: bay + 8, height: 0.17, reach: 0.35 });
  rime(p, [x - 1, y + 0.72, z + 0.06], [x + 1, y + 0.72, z + 0.06], { seed: bay, r: 0.052 });
  if (!bay) {
    p.add('railSteel', box(1.86, 0.69, 0.09, 0.035).translate(x, 2.64, -73.82));
    p.add('hullBlack', box(1.77, 0.61, 0.04).translate(x, 2.64, -73.76));
    p.decal({ kind: 'stencil', text: 'QUENCH FEED', size: 0.176, color: 0xffce76, worn: 0.17 }, x, 2.73, -73.728);
    p.decal({ kind: 'stencil', text: 'FROM HYDROPONICS', size: 0.102, color: 0xdde3dc, worn: 0.25 }, x, 2.49, -73.728);
    for (const dx of [-0.817, 0.817]) for (const h of [2.41, 2.87])
      p.add('stainless', hexBolt(0.021).translate(x + dx, h, -73.74));
  }
}

/** Reuse the film's noise so the oxidised streaks sit under the clear coat. */
export function glazedTiles() {
  const m = ringWet({ wet: 0.97, runs: 0.98, drops: 0.93, soak: 0.57, chips: 0.36, lines: [WATERLINE], crust: 0.78 });
  const prepare = m.onBeforeCompile;
  m.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('crusty *= uWetSkin[0];', `
      float depthBelow = max(0., uWetSkin[2] + wander - skinP.y);
      float plume = smoothstep(.32, .69, sweep * .55 + drip * .29 + grit * .16);
      float tideBand = exp(-depthBelow / (.22 + 1.31 * plume + .5 * thick));
      float oxide = clamp((.33 + .78 * plume + .38 * thick) * tideBand + .18 * sweep, 0., 1.);
      diffuseColor.rgb *= mix(vec3(1.05), vec3(1.68,.74,.32), oxide);
      crusty *= uWetSkin[0];`);
  };
  m.customProgramCacheKey = () => 'quench-glaze';
  return m;
}
