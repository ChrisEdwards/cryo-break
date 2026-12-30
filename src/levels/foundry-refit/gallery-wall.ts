import { RING, ringMaterial } from '../../render/materials/ring';
import type { LevelBuilder } from '../../game/level';
import { casting } from '../kit/casting';

// Keep the kit joints, but register every run to its support in station space.
function stockLining() {
  const m = ringMaterial(),
    prepare = m.onBeforeCompile;
  m.name = 'stock-lining';
  m.customProgramCacheKey = () => m.name;
  m.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(/float run = clean <[^;]+;/, 'float run = 0.;').replace(
      'ringOpen = joint * 0.7;',
      `
      ringOpen = joint * 0.7;
      vec2 track = vec2(W.x+.51*W.z, W.y);
      vec2 radial=W.xz-vec2(-43.,-50.6);
      float arc=degrees(atan(radial.x,radial.y));
      float outer=step(77.9,length(radial));
      // Outer rear frame shoes at the top of bays 05, 17 and 33.
      // Inside, the flood brackets at x=-47 and -32 touch the lining.
      float shoe=min(abs(arc+14.46),min(abs(arc+3.54),abs(arc-13.54)))*1.37;
      float bracket=min(abs(W.x+47.87),abs(W.x+31.13));
      float dx=mix(bracket,shoe,outer);
      float drop=9.03-W.y;
      vec3 drips=texture2D(uRingMacro,track*vec2(2.63,.077)).rgb;
      float reach=1.-smoothstep(.14,.81+.12*max(0.,drop),dx+.23*(M2.r-.5));
      float streak=smoothstep(.29,.69,drips.b*.68+drips.g*.32+.28*M2.r-.065*drop);
      float leak=reach*smoothstep(-.07,.07,drop)*(1.-smoothstep(2.8,6.7,drop));
      float tarnish=leak*(.14+.86*streak);
      albedo*=mix(vec3(1.),vec3(.49,.188,.054),tarnish);
      float base=1.-smoothstep(2.,3.07,W.y+.42*(M2.r-.5));
      float behind=1.-smoothstep(.39,1.22,abs(mod(arc+21.,4.)-2.)+.34*(M1.g-.5));
      float soot=outer*behind*(1.-smoothstep(2.17,4.63,W.y+.68*(M2.g-.5)))*step(abs(arc+1.),19.);
      albedo*=1.-base*(.19+.29*M2.g)-soot*(.19+.21*M1.r);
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
