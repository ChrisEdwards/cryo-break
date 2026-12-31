import { CatmullRomCurve3, DoubleSide, MeshStandardMaterial, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { hash, type Part } from '../kit/paint';
import { box, Faces, tube } from '../kit/shape';

export function sling(b: LevelBuilder, hardware: Part, x: number, low: number, slot: number) {
  const offset = slot === 9 ? -.042 : slot === 7 ? .043 : -.014;
  const knots: V3[] = [
    [0, 1.912, 1.096], [-.014, 1.882, 1.159], [-.039, 1.731, 1.172],
    [-.058 + offset, low + .23, 1.142], [-.049 + offset, low + .058, 1.093],
    [offset, low, 1.039], [.051 + offset, low + .076, .984], [.064 + offset, low + .24, .98],
    [.044, 1.719, .997], [.018, 1.869, 1.039],
  ];
  const curve = new CatmullRomCurve3(knots.map((point) => new Vector3(...point)), true);
  const web = new Faces();
  const count = 76;
  const pair = (i: number) => {
    const t = i / count, here = curve.getPoint(t), tangent = curve.getTangent(t);
    const yaw = -.23 + .81 * Math.sin(t * 2 * Math.PI + slot * .57);
    const across = new Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    across.addScaledVector(tangent, -across.dot(tangent)).normalize();
    const width = .048 - .016 * Math.pow(Math.abs(2 * t - 1), 8);
    here.x += x;
    return [-1, 1].map((side) => here.clone().addScaledVector(across,
      side * (width + .0016 * (hash(i % count, side, slot) - .5))).toArray());
  };
  for (let i = 0; i < count; i++) {
    const a = pair(i), z = pair(i + 1);
    const u = i / count, v = (i + 1) / count;
    web.flat(a[0]!, a[1]!, z[1]!, z[0]!, [[u, slot], [u, slot + .8], [v, slot + .8], [v, slot]]);
    if (i > 26 && i < 53 && hash(slot, i) > .68) {
      const side = i % 2, p0 = a[side]!;
      const fiber: V3 = [p0[0] + (side ? 1 : -1) * (.004 + hash(i, slot, 6) * .011), p0[1] - .009, p0[2] + .006];
      hardware.add('dispatchCream', tube([p0, fiber], .0012, 4), { shade: .57 });
    }
  }
  const fabric = b.derive('gallery-webbing', 'steel', webbing);
  b.geo(fabric, web.build().translate(0, 2, 8), { nativeUV: true, castShadow: false });
  const tag = x - .062;
  hardware.add('dispatchCream', box(.053, .103, .006, .004).rotateZ(-.20).translate(tag, 1.648, 1.172), {
    shade: .75, wear: .3,
  });
  hardware.decal({ kind: 'plate', title: slot === 9 ? '1 T' : '2 T', w: .043, h: .025 }, tag, 1.665, 1.178, 0);
}

function webbing() {
  const m = new MeshStandardMaterial({ roughness: .91, side: DoubleSide });
  m.customProgramCacheKey = () => 'gallery-webbing';
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec2 fabricUv;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nfabricUv=uv;',
    );
    s.fragmentShader = 'varying vec2 fabricUv;\n' + s.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 q = vec2(fabricUv.x,fract(fabricUv.y)/.8);
      vec2 grain = q*vec2(676.,37.);
      float seen = 1.-smoothstep(.28,.57,max(fwidth(grain.x),fwidth(grain.y)));
      float weave = cos(grain.y*6.283)*(.57+.43*cos(grain.x*6.283+floor(grain.y)*3.1416));
      float oil = smoothstep(.23,.87,.53+.27*sin(q.x*39.+q.y*4.+floor(fabricUv.y))+.22*sin(q.x*27.-q.y*9.));
      oil *= smoothstep(.15,.28,q.x)*(1.-smoothstep(.68,.84,q.x));
      float edge=1.-smoothstep(.02,.105,min(q.y,1.-q.y));
      float reinforced=1.-smoothstep(.09,.14,min(q.x,1.-q.x));
      float eye=1.-smoothstep(.010,.027,abs(abs(q.y-.5)-.31));
      float sewing=eye*reinforced*smoothstep(.33,.58,fract(q.x*245.));
      vec3 base = fabricUv.y>9. ? vec3(.215,.078,.042) : vec3(.39,.26,.073);
      base *= (1.-oil*.77)*(1.-edge*.39)*(1.-reinforced*.46)*(1.+weave*seen*.28);
      diffuseColor.rgb = mix(base,vec3(.49,.42,.27),sewing*.62);`,
    );
  };
  return m;
}
