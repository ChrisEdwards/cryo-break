import { RING, ringMaterial } from '../../render/materials/ring';
import type { LevelBuilder } from '../../game/level';
import { casting } from '../kit/casting';

// Keep the ring kit's joint UVs and shade. Rust begins at the grout above
// each block. The long stains continue down the wall in station space.
function stockLining() {
  const m = ringMaterial(),
    prepare = m.onBeforeCompile;
  m.name = 'stock-lining';
  m.customProgramCacheKey = () => m.name;
  m.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      'ringOpen = joint * 0.7;',
      `
      ringOpen = joint * 0.7;
      vec2 tile = fract(vRingUv/1.2);
      vec2 track = vec2(W.x+.51*W.z, W.y);
      vec3 drips=texture2D(uRingMacro,track*vec2(3.25,.083)).rgb;
      float heightLeft=1.-tile.y;
      float streak=smoothstep(.47,.68,drips.b*.76+drips.g*.24+M2.r*.26-heightLeft*.20);
      float edgeDirt=1.-smoothstep(.014,.15,gap.x+.07*(drips.r-.5));
      float base=1.-smoothstep(2.,2.57,W.y+.18*(M2.r-.5));
      float tarnish=clamp((.47+.48*edgeDirt)*streak+base*.37+edgeDirt*.14,0.,1.);
      albedo*=mix(vec3(1.),vec3(.56,.24,.093),tarnish);
      albedo*=1.-base*(.26+.44*M2.g);
      rough=mix(rough,.31+.23*M2.b,.65*(1.-joint));
      // Impact fracture in a single block beside the loaded rack.
      vec2 hit=W.xy-vec2(-50.55,3.31);
      float zig=.045*(texture2D(uRingMacro,track*5.7).r-.5)+.042*(M2.g-.5)+.012*sin(hit.y*61.);
      float split=abs(hit.x+.48*hit.y+abs(hit.y)*.39+zig);
      if(hit.x<.0)split=min(split,abs(hit.y-.43*hit.x+zig+.009*sin(hit.x*62.)));
      float crack=(1.-smoothstep(.0004,.0018+px.x*.47,split))*(1.-smoothstep(.144,.217,length(hit)))*step(25.,W.z);
      albedo*=1.-.91*crack;
    `,
    );
  };
  return m;
}

export function galleryLining(b: LevelBuilder, build: () => void) {
  const mat = b.derive('stock-lining', 'steel', stockLining);
  casting(b, false, () => {
    const geo = b.geo;
    b.geo = (name, g, o) => {
      if (name !== RING || o?.batch === 'shadow-shell') return geo.call(b, name, g, o);
      geo.call(b, mat, g, { ...o, batch: 'stock-wall', castShadow: false });
    };
    try {
      build();
    } finally {
      b.geo = geo;
    }
  });
}
